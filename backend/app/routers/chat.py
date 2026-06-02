from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy import select, or_, and_, func, update
from sqlalchemy.orm import Session
from typing import List, Dict
import json
from ..database import get_session
from ..models import ChatMessage, User, PushSubscription
from ..dependencies import get_current_user
import asyncio
from pywebpush import webpush, WebPushException

router = APIRouter(prefix="/chat", tags=["chat"])

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: int):
        if user_id in self.active_connections:
            if websocket in self.active_connections[user_id]:
                self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, user_id: int):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                await connection.send_text(json.dumps(message))

    async def broadcast(self, message: dict):
        for user_connections in self.active_connections.values():
            for connection in user_connections:
                await connection.send_text(json.dumps(message))

manager = ConnectionManager()

from jose import jwt, JWTError
import os

JWT_SECRET = os.getenv("JWT_SECRET", "change-me")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

async def get_user_from_token(token: str, db: Session) -> User:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if user_id is None:
            return None
    except JWTError:
        return None
    
    user = db.execute(select(User).where(User.id == user_id)).scalars().first()
    return user

def send_chat_push_notifications(db: Session, sender_id: int, sender_name: str, content: str, recipient_id: int = None):
    try:
        stmt = select(PushSubscription).where(PushSubscription.user_id != sender_id)
        if recipient_id:
            stmt = stmt.where(PushSubscription.user_id == recipient_id)
        subscriptions = db.execute(stmt).scalars().all()
        
        vapid_private_key = os.getenv("VAPID_PRIVATE_KEY")
        if vapid_private_key and subscriptions:
            vapid_claims = {"sub": "mailto:admin@example.com"}
            payload_data = json.dumps({
                "title": f"New message from {sender_name}",
                "message": content,
                "url": "/chat"
            })
            
            for sub in subscriptions:
                try:
                    sub_info = {
                        "endpoint": sub.endpoint,
                        "keys": {
                            "p256dh": sub.p256dh,
                            "auth": sub.auth
                        }
                    }
                    webpush(
                        subscription_info=sub_info,
                        data=payload_data,
                        vapid_private_key=vapid_private_key,
                        vapid_claims=vapid_claims
                    )
                except WebPushException as ex:
                    if ex.response and ex.response.status_code == 410:
                        db.delete(sub)
            db.commit()
    except Exception as e:
        print("Error sending chat push:", e)

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str, db: Session = Depends(get_session)):
    user = await get_user_from_token(token, db)
    if not user:
        await websocket.close(code=1008)
        return
        
    await manager.connect(websocket, user.id)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                payload = json.loads(data)
                action = payload.get("action", "send")
                
                if action == "send":
                    content = payload.get("content", "")
                    recipient_id = payload.get("recipient_id")
                    
                    if content:
                        msg = ChatMessage(sender_id=user.id, recipient_id=recipient_id, content=content)
                        db.add(msg)
                        db.commit()
                        db.refresh(msg)
                        
                        response_msg = {
                            "action": "send",
                            "id": msg.id,
                            "sender_id": msg.sender_id,
                            "recipient_id": msg.recipient_id,
                            "content": msg.content,
                            "is_read": msg.is_read,
                            "is_edited": msg.is_edited,
                            "is_deleted": msg.is_deleted,
                            "timestamp": msg.timestamp.isoformat(),
                            "sender_name": user.full_name or user.email
                        }
                        
                        if recipient_id:
                            await manager.send_personal_message(response_msg, recipient_id)
                            if recipient_id != user.id:
                                await manager.send_personal_message(response_msg, user.id)
                        else:
                            await manager.broadcast(response_msg)
                            
                        # Send push notification in background
                        sender_name = user.full_name or user.email
                        await asyncio.to_thread(send_chat_push_notifications, db, user.id, sender_name, content, recipient_id)
                
                elif action == "edit":
                    msg_id = payload.get("message_id")
                    new_content = payload.get("content", "")
                    if msg_id and new_content:
                        msg = db.execute(select(ChatMessage).where(ChatMessage.id == msg_id, ChatMessage.sender_id == user.id)).scalars().first()
                        if msg and not msg.is_deleted:
                            msg.content = new_content
                            msg.is_edited = True
                            db.commit()
                            db.refresh(msg)
                            
                            update_msg = {
                                "action": "update",
                                "id": msg.id,
                                "content": msg.content,
                                "is_edited": msg.is_edited,
                                "is_deleted": msg.is_deleted,
                            }
                            if msg.recipient_id:
                                await manager.send_personal_message(update_msg, msg.recipient_id)
                                if msg.recipient_id != user.id:
                                    await manager.send_personal_message(update_msg, user.id)
                            else:
                                await manager.broadcast(update_msg)
                                
                elif action == "delete":
                    msg_id = payload.get("message_id")
                    if msg_id:
                        msg = db.execute(select(ChatMessage).where(ChatMessage.id == msg_id, ChatMessage.sender_id == user.id)).scalars().first()
                        if msg:
                            msg.is_deleted = True
                            msg.content = "This message was deleted"
                            db.commit()
                            db.refresh(msg)
                            
                            update_msg = {
                                "action": "update",
                                "id": msg.id,
                                "content": msg.content,
                                "is_edited": msg.is_edited,
                                "is_deleted": msg.is_deleted,
                            }
                            if msg.recipient_id:
                                await manager.send_personal_message(update_msg, msg.recipient_id)
                                if msg.recipient_id != user.id:
                                    await manager.send_personal_message(update_msg, user.id)
                            else:
                                await manager.broadcast(update_msg)
            except Exception as e:
                print("WS Parse Error", e)
    except WebSocketDisconnect:
        manager.disconnect(websocket, user.id)

@router.get("/history")
def get_chat_history(recipient_id: int = None, db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    if recipient_id:
        stmt = select(ChatMessage).where(
            or_(
                and_(ChatMessage.sender_id == current_user.id, ChatMessage.recipient_id == recipient_id),
                and_(ChatMessage.sender_id == recipient_id, ChatMessage.recipient_id == current_user.id)
            )
        ).order_by(ChatMessage.timestamp.asc()).limit(100)
    else:
        stmt = select(ChatMessage).where(ChatMessage.recipient_id == None).order_by(ChatMessage.timestamp.asc()).limit(100)
        
    messages = db.execute(stmt).scalars().all()
    results = []
    for m in messages:
        sender_name = m.sender.full_name or m.sender.email if m.sender else "Unknown"
        results.append({
            "id": m.id,
            "sender_id": m.sender_id,
            "recipient_id": m.recipient_id,
            "content": m.content,
            "is_read": m.is_read,
            "is_edited": m.is_edited,
            "is_deleted": m.is_deleted,
            "timestamp": m.timestamp.isoformat(),
            "sender_name": sender_name
        })
    return results

@router.get("/users")
def get_chat_users(db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    stmt = select(User).where(User.id != current_user.id)
    if current_user.role.lower() == "student":
        stmt = stmt.where(func.lower(User.role) != "student")
        
    users = db.execute(stmt).scalars().all()
    
    unread_counts = {}
    unread_stmt = select(ChatMessage.sender_id, func.count(ChatMessage.id)).where(
        and_(ChatMessage.recipient_id == current_user.id, ChatMessage.is_read == False)
    ).group_by(ChatMessage.sender_id)
    
    for sender_id, count in db.execute(unread_stmt):
        unread_counts[sender_id] = count

    return [{"id": u.id, "name": u.full_name or u.email, "role": u.role, "unread": unread_counts.get(u.id, 0)} for u in users]

@router.put("/read/{sender_id}")
def mark_chat_read(sender_id: int, db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    stmt = update(ChatMessage).where(
        and_(ChatMessage.sender_id == sender_id, ChatMessage.recipient_id == current_user.id, ChatMessage.is_read == False)
    ).values(is_read=True)
    db.execute(stmt)
    db.commit()
    return {"status": "ok"}

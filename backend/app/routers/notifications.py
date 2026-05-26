from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..database import get_session
from ..models import Notification
from ..schemas import NotificationRead
from ..dependencies import get_current_user

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("/", response_model=list[NotificationRead])
def list_notifications(current_user = Depends(get_current_user), db: Session = Depends(get_session)):
    stmt = select(Notification)
    notifications = db.execute(stmt).scalars().all()
    return notifications

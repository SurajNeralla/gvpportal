import { createFileRoute } from '@tanstack/react-router'
import { DashboardShell } from '@/components/DashboardShell'
import { useState, useEffect, useRef } from 'react'
import { getSession } from '@/lib/mock'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { API_BASE, apiFetch } from '@/lib/api'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'

export const Route = createFileRoute('/chat')({
  component: ChatRoute,
})

interface ChatUser {
  id: number;
  name: string;
  role: string;
  unread: number;
}

function ChatRoute() {
  const session = getSession()
  const [users, setUsers] = useState<ChatUser[]>([])
  const [selectedUser, setSelectedUser] = useState<number | null>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState('')
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null)
  const [editInput, setEditInput] = useState('')
  const ws = useRef<WebSocket | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!session) return
    apiFetch('/chat/users')
      .then(res => Array.isArray(res) ? res : [])
      .then(data => setUsers(data))
      .catch(console.error)

    const wsUrl = API_BASE.replace('http', 'ws') + `/chat/ws?token=${session.token}`
    ws.current = new WebSocket(wsUrl)

    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data)
      
      setSelectedUser(currentSelected => {
        if (data.action === "update") {
          setMessages(prev => prev.map(m => m.id === data.id ? { ...m, ...data } : m))
          return currentSelected;
        }

        const isCurrentChat = data.sender_id === currentSelected || data.recipient_id === currentSelected;
        const isToMe = data.recipient_id === Number(session.id) || !data.recipient_id;

        if (isCurrentChat) {
          setMessages(prev => {
            if (prev.find(m => m.id === data.id)) return prev;
            return [...prev, data];
          });
          
          if (data.sender_id === currentSelected && data.sender_id !== Number(session.id)) {
            apiFetch(`/chat/read/${currentSelected}`, { method: 'PUT' }).catch(console.error);
          }
        } else if (isToMe && data.sender_id !== Number(session.id)) {
          toast.info(`New message from ${data.sender_name}`);
          setUsers(prevUsers => prevUsers.map(u => 
            u.id === data.sender_id ? { ...u, unread: u.unread + 1 } : u
          ));
        }

        return currentSelected;
      });
    }

    ws.current.onerror = (e) => console.error('WebSocket Error', e)

    return () => {
      ws.current?.close()
    }
  }, [session?.token, session?.id])

  useEffect(() => {
    if (!selectedUser) {
      setMessages([])
      return
    }

    // Mark as read locally and in backend
    setUsers(prev => prev.map(u => u.id === selectedUser ? { ...u, unread: 0 } : u))
    apiFetch(`/chat/read/${selectedUser}`, { method: 'PUT' }).catch(console.error)

    apiFetch(`/chat/history?recipient_id=${selectedUser}`)
      .then(res => Array.isArray(res) ? res : [])
      .then(data => setMessages(data))
      .catch(err => {
        console.error(err);
        setMessages([]);
      })
  }, [selectedUser])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ws.current || !selectedUser) return

    if (editingMessageId) {
      if (!editInput.trim()) return
      ws.current.send(JSON.stringify({ action: "edit", message_id: editingMessageId, content: editInput }))
      setEditingMessageId(null)
      setEditInput('')
    } else {
      if (!input.trim()) return
      ws.current.send(JSON.stringify({ action: "send", content: input, recipient_id: selectedUser }))
      setInput('')
    }
  }

  const selectedUserName = users.find(u => u.id === selectedUser)?.name ?? "Select a chat"

  return (
    <DashboardShell title="Messages" subtitle="1-on-1 Chats">
      <div className="flex h-[70vh] overflow-hidden rounded-xl border bg-card text-card-foreground shadow">
        
        {/* Left Sidebar: Contacts */}
        <div className="w-1/3 border-r flex flex-col bg-muted/20">
          <div className="p-4 border-b font-semibold text-sm text-muted-foreground">Contacts</div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {users.map(u => (
                <button
                  key={u.id}
                  onClick={() => setSelectedUser(u.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                    selectedUser === u.id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                  }`}
                >
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className={`text-xs ${selectedUser === u.id ? 'bg-primary-foreground text-primary' : 'bg-primary text-primary-foreground'}`}>
                      {u.name?.[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
                    <div className="text-sm font-medium">{u.name}</div>
                    <div className="text-xs opacity-80 capitalize">{u.role}</div>
                  </div>
                  {u.unread > 0 && (
                    <Badge variant={selectedUser === u.id ? "secondary" : "destructive"} className="shrink-0">
                      {u.unread}
                    </Badge>
                  )}
                </button>
              ))}
              {users.length === 0 && (
                <div className="p-4 text-center text-sm text-muted-foreground">No contacts found</div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Right Pane: Chat Window */}
        <div className="flex-1 flex flex-col min-w-0">
          {selectedUser ? (
            <>
              <div className="p-4 border-b font-semibold bg-muted/10 shadow-sm z-10 flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                    {selectedUserName[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {selectedUserName}
              </div>
              <ScrollArea className="flex-1 p-4 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-opacity-50">
                <div className="space-y-4">
                  {messages.map((msg, idx) => {
                    const isMe = String(msg.sender_id) === String(session?.id)
                    return (
                      <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} group`}>
                        <div className={`flex max-w-[70%] items-start gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                          <div className={`rounded-xl px-4 py-2 shadow-sm relative ${isMe ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-white border rounded-bl-none'}`}>
                            {msg.is_deleted ? (
                              <div className="text-sm italic opacity-70">🚫 This message was deleted</div>
                            ) : (
                              <>
                                <div className="text-sm break-words">{msg.content}</div>
                                {msg.is_edited && <div className="text-[10px] opacity-60 text-right mt-1">(edited)</div>}
                              </>
                            )}
                          </div>
                          
                          {/* Actions menu */}
                          {isMe && !msg.is_deleted && (
                            <div className="hidden group-hover:flex items-center gap-1 opacity-50 hover:opacity-100 transition-opacity self-center">
                              <button onClick={() => { setEditingMessageId(msg.id); setEditInput(msg.content); }} className="p-1 hover:bg-muted rounded text-xs" title="Edit">
                                ✏️
                              </button>
                              <button onClick={() => { if (ws.current) ws.current.send(JSON.stringify({ action: "delete", message_id: msg.id })) }} className="p-1 hover:bg-muted rounded text-xs text-red-500" title="Delete">
                                🗑️
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>
              <div className="border-t p-4 bg-muted/10">
                {editingMessageId && (
                  <div className="flex items-center justify-between mb-2 text-sm text-primary bg-primary/10 px-3 py-1 rounded-md">
                    <span>Editing message...</span>
                    <button onClick={() => { setEditingMessageId(null); setEditInput(''); }} className="hover:underline font-semibold">Cancel</button>
                  </div>
                )}
                <form onSubmit={sendMessage} className="flex items-center gap-2">
                  <Input
                    value={editingMessageId ? editInput : input}
                    onChange={(e) => editingMessageId ? setEditInput(e.target.value) : setInput(e.target.value)}
                    placeholder={editingMessageId ? "Edit message..." : `Message ${selectedUserName}...`}
                    className="flex-1 rounded-full shadow-sm"
                  />
                  <Button type="submit" className="rounded-full px-6 shadow-sm">
                    {editingMessageId ? "Save" : "Send"}
                  </Button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground bg-muted/10">
              <div className="text-center">
                <div className="text-4xl mb-4">💬</div>
                <div className="font-medium text-lg">Select a contact to start messaging</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  )
}

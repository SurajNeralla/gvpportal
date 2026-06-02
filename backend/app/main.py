import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .database import init_db
from .routers import auth, students, drives, applications, admin, notifications, chat, alumni
from .dependencies import get_current_user

app = FastAPI(title="GVP Placement Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()

app.include_router(auth.router)
app.include_router(students.router)
app.include_router(drives.router)
app.include_router(applications.router)
app.include_router(admin.router)
app.include_router(notifications.router)
app.include_router(chat.router)
app.include_router(alumni.router)

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/health")
def health():
    return {"status": "ok"}

import os
from fastapi import HTTPException

def ensure_upload_dir(path: str):
    os.makedirs(path, exist_ok=True)

def validate_email_domain(email: str):
    if not email.endswith("@gvpcdpgc.edu.in"):
        raise HTTPException(status_code=400, detail="Email must be an official college email")

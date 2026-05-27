from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..database import get_session
from ..models import User, Dean
from ..schemas import Token, UserCreate, UserRead
from ..auth import hash_password, verify_password, create_access_token
from ..utils import validate_email_domain
from ..dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserRead)
def register(payload: UserCreate, db: Session = Depends(get_session)):
    validate_email_domain(payload.email)
    statement = select(User).where(User.email == payload.email)
    if db.execute(statement).scalars().first():
        raise HTTPException(status_code=400, detail="Email already registered")

    if payload.role in ("TPO", "Faculty"):
        raise HTTPException(status_code=403, detail="TPO and Faculty accounts must be created by a Dean")

    if payload.role == "Dean":
        if payload.program_id is None:
            raise HTTPException(status_code=400, detail="Dean must belong to a program")
        existing_dean = db.execute(select(User).where(User.role == "Dean", User.program_id == payload.program_id)).scalars().first()
        if existing_dean:
            raise HTTPException(status_code=400, detail="A dean already exists for this program")

    user = User(email=payload.email, hashed_password=hash_password(payload.password), full_name=payload.full_name, role=payload.role, department_id=payload.department_id, program_id=payload.program_id)
    db.add(user)
    db.commit()
    db.refresh(user)

    if user.role == "Dean":
        dean = Dean(user_id=user.id)
        db.add(dean)
        db.commit()

    return UserRead.from_orm(user)


@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_session)):
    statement = select(User).where(User.email == form_data.username)
    user = db.execute(statement).scalars().first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token_data = {"user_id": user.id, "role": user.role, "department_id": user.department_id, "program_id": user.program_id}
    token = create_access_token(token_data)
    return {"access_token": token, "token_type": "bearer"}


@router.get("/me", response_model=UserRead)
def me(current_user: User = Depends(get_current_user)):
    return UserRead.from_orm(current_user)

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from typing import List
from ..database import get_session
from ..models import User, Student
from ..dependencies import require_roles, get_current_user
from ..schemas import UserCreate, UserRead
from ..auth import hash_password

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/create-user", dependencies=[Depends(require_roles("Dean"))])
def create_user(payload: UserCreate, db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    # ensure dean can only create users in their program
    if current_user.program_id != payload.program_id:
        raise HTTPException(status_code=403, detail="Cannot create users outside your program")
    stmt = select(User).where(User.email == payload.email)
    if db.execute(stmt).scalars().first():
        raise HTTPException(status_code=400, detail="Email exists")
    user = User(email=payload.email, hashed_password=hash_password(payload.password), full_name=payload.full_name, role=payload.role, department_id=payload.department_id, program_id=payload.program_id)
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id}


@router.get("/students", dependencies=[Depends(require_roles("Dean"))])
def students_of_program(db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    stmt = select(Student).where(Student.program_id == current_user.program_id)
    students = db.execute(stmt).scalars().all()
    return students


@router.get("/users", response_model=List[UserRead], dependencies=[Depends(require_roles("Dean"))])
def list_users(db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    stmt = select(User).where(User.program_id == current_user.program_id)
    users = db.execute(stmt).scalars().all()
    return users


@router.get("/analytics", dependencies=[Depends(require_roles("Dean"))])
def dean_analytics(db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    # simple analytics for dean's program
    stmt = select(Student).where(Student.program_id == current_user.program_id)
    students = db.execute(stmt).scalars().all()
    total = len(students)
    eligible = len([s for s in students if s.cgpa is not None])
    # placed where any application has status 'placed'
    from ..models import Application
    placed_count = 0
    for s in students:
        stmt2 = select(Application).where(Application.student_id == s.id, Application.status == "placed")
        if db.execute(stmt2).scalars().first():
            placed_count += 1
    percentage = (placed_count / total * 100) if total else 0
    return {"total_students": total, "eligible_students": eligible, "placed_students": placed_count, "placement_percentage": round(percentage, 2)}

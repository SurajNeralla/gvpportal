from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from typing import List, Dict
from pydantic import BaseModel
from ..database import get_session
from ..models import Student, InterviewExperience, User
from ..dependencies import get_current_user

router = APIRouter(prefix="/alumni", tags=["alumni"])

@router.get("/directory")
def get_alumni_directory(db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    stmt = select(Student).where(Student.is_alumni == True)
    alumni = db.execute(stmt).scalars().all()
    results = []
    for a in alumni:
        user = a.user
        results.append({
            "id": a.id,
            "name": user.full_name or user.email,
            "department": a.department.name if a.department else None,
            "photoUrl": a.photo_path,
        })
    return results

class ExperienceCreate(BaseModel):
    company_name: str
    job_role: str
    experience_content: str
    tips: str = None

@router.get("/experiences")
def get_experiences(db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    stmt = select(InterviewExperience).order_by(InterviewExperience.created_at.desc())
    exps = db.execute(stmt).scalars().all()
    results = []
    for e in exps:
        alumni_user = e.alumni.user if e.alumni and e.alumni.user else None
        results.append({
            "id": e.id,
            "alumni_name": alumni_user.full_name if alumni_user else "Unknown",
            "company_name": e.company_name,
            "job_role": e.job_role,
            "experience_content": e.experience_content,
            "tips": e.tips,
            "created_at": e.created_at.isoformat()
        })
    return results

@router.post("/experiences")
def post_experience(experience: ExperienceCreate, db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    student = db.execute(select(Student).where(Student.user_id == current_user.id)).scalars().first()
    if not student or not student.is_alumni:
        raise HTTPException(status_code=403, detail="Only alumni can post interview experiences.")
    
    exp = InterviewExperience(
        alumni_id=student.id,
        company_name=experience.company_name,
        job_role=experience.job_role,
        experience_content=experience.experience_content,
        tips=experience.tips
    )
    db.add(exp)
    db.commit()
    return {"status": "success"}

@router.post("/promote/{student_id}")
def promote_to_alumni(student_id: int, db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    if current_user.role != "tpo":
        raise HTTPException(status_code=403, detail="Only TPOs can promote students to alumni.")
    
    student = db.execute(select(Student).where(Student.id == student_id)).scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
    
    student.is_alumni = True
    db.commit()
    return {"status": "success", "message": f"Student {student_id} promoted to alumni"}

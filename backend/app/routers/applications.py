from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload
from ..database import get_session
from ..models import Application, Student, RecruitmentDrive, DriveDepartmentLink
from ..schemas import ApplicationCreate, ApplicationRead
from ..dependencies import get_current_user, require_roles
from datetime import datetime

router = APIRouter(prefix="/applications", tags=["applications"])


@router.post("/apply")
def apply(payload: ApplicationCreate, current_user = Depends(get_current_user), db: Session = Depends(get_session)):
    # must be student
    if current_user.role != "Student":
        raise HTTPException(status_code=403, detail="Only students can apply")
    # find student record
    stmt = select(Student).where(Student.user_id == current_user.id)
    student = db.execute(stmt).scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile missing")
    drive = db.get(RecruitmentDrive, payload.drive_id)
    if not drive:
        raise HTTPException(status_code=404, detail="Drive not found")
    # check last date
    if drive.last_date and drive.last_date < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Drive closed")
    # check CGPA
    if drive.min_cgpa and (student.cgpa is None or student.cgpa < drive.min_cgpa):
        raise HTTPException(status_code=400, detail="CGPA below minimum requirement")
    # check program
    if drive.program_ids:
        allowed = list(map(int, drive.program_ids.split(',')))
        if student.program_id not in allowed:
            raise HTTPException(status_code=400, detail="Program not eligible")
    # check department
    stmt2 = select(DriveDepartmentLink).where(DriveDepartmentLink.drive_id == drive.id)
    links = db.execute(stmt2).scalars().all()
    dep_ids = [l.department_id for l in links]
    if dep_ids and student.department_id not in dep_ids:
        raise HTTPException(status_code=400, detail="Department not eligible")
    # check duplicate application
    stmt3 = select(Application).where(Application.student_id == student.id, Application.drive_id == drive.id)
    if db.execute(stmt3).scalars().first():
        raise HTTPException(status_code=400, detail="Already applied")
    app = Application(student_id=student.id, drive_id=drive.id)
    db.add(app)
    db.commit()
    db.refresh(app)
    return {"id": app.id, "status": app.status}


@router.get("/mine", response_model=List[ApplicationRead])
def my_applications(current_user = Depends(get_current_user), db: Session = Depends(get_session)):
    if current_user.role != "Student":
        raise HTTPException(status_code=403, detail="Only students have applications")
    stmt = select(Student).where(Student.user_id == current_user.id)
    student = db.execute(stmt).scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile missing")
    stmt2 = select(Application).where(Application.student_id == student.id).options(selectinload(Application.student).selectinload(Student.user), selectinload(Application.drive))
    apps = db.execute(stmt2).scalars().all()
    return [
        {
            "id": app.id,
            "student_id": app.student_id,
            "drive_id": app.drive_id,
            "applied_at": app.applied_at,
            "status": app.status,
            "student_name": app.student.user.full_name if app.student and app.student.user else None,
            "drive_company": app.drive.company_name if app.drive else None,
            "drive_role": app.drive.job_role if app.drive else None,
        }
        for app in apps
    ]


@router.get("/", response_model=List[ApplicationRead], dependencies=[Depends(require_roles("TPO", "Faculty", "Dean"))])
def list_applications(db: Session = Depends(get_session)):
    stmt = select(Application).options(selectinload(Application.student).selectinload(Student.user), selectinload(Application.drive))
    apps = db.execute(stmt).scalars().all()
    return [
        {
            "id": app.id,
            "student_id": app.student_id,
            "drive_id": app.drive_id,
            "applied_at": app.applied_at,
            "status": app.status,
            "student_name": app.student.user.full_name if app.student and app.student.user else None,
            "drive_company": app.drive.company_name if app.drive else None,
            "drive_role": app.drive.job_role if app.drive else None,
        }
        for app in apps
    ]

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload
from typing import List
from ..database import get_session
from ..models import RecruitmentDrive, Department, DriveDepartmentLink
from ..schemas import DriveCreate, DriveRead
from ..dependencies import require_roles, get_current_user
from datetime import datetime
import os
import json
from pywebpush import webpush, WebPushException

router = APIRouter(prefix="/drives", tags=["drives"])


@router.post("/", dependencies=[Depends(require_roles("TPO"))])
def create_drive(payload: DriveCreate, db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    if current_user.role != "TPO":
        raise HTTPException(status_code=403, detail="Only TPOs can create drives")
    if not current_user.department_id:
        raise HTTPException(status_code=400, detail="TPO must be assigned to a department")

    eligible_department_ids = payload.eligible_department_ids or [current_user.department_id]
    if not eligible_department_ids:
        eligible_department_ids = [current_user.department_id]

    program_ids = payload.program_ids if payload.program_ids else ([current_user.program_id] if current_user.program_id is not None else None)

    drive = RecruitmentDrive(
        company_name=payload.company_name,
        job_role=payload.job_role,
        salary_package=payload.salary_package,
        min_cgpa=payload.min_cgpa,
        program_ids=",".join(map(str, program_ids)) if program_ids else None,
        last_date=datetime.fromisoformat(payload.last_date) if payload.last_date else None,
        application_link=payload.application_link,
    )
    db.add(drive)
    db.commit()
    db.refresh(drive)

    for dept_id in eligible_department_ids:
        link = DriveDepartmentLink(drive_id=drive.id, department_id=dept_id)
        db.add(link)
    db.commit()

    # --- Push notification logic ---
    try:
        from ..models import Student, PushSubscription
        
        stmt = select(Student)
        if eligible_department_ids:
            stmt = stmt.where(Student.department_id.in_(eligible_department_ids))
        if program_ids:
            stmt = stmt.where(Student.program_id.in_(program_ids))
        if payload.min_cgpa is not None:
            stmt = stmt.where(Student.cgpa >= payload.min_cgpa)
            
        eligible_students = db.execute(stmt).scalars().all()
        user_ids = [student.user_id for student in eligible_students]
        
        if user_ids:
            subs_stmt = select(PushSubscription).where(PushSubscription.user_id.in_(user_ids))
            subscriptions = db.execute(subs_stmt).scalars().all()
            
            vapid_private_key = os.getenv("VAPID_PRIVATE_KEY")
            if vapid_private_key and subscriptions:
                vapid_claims = {"sub": "mailto:admin@example.com"}
                payload_data = json.dumps({
                    "title": f"New Drive: {drive.company_name}",
                    "message": f"Role: {drive.job_role}. Apply before {drive.last_date.date() if drive.last_date else 'deadline'}.",
                    "url": "/notifications"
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
                        print("Web push failed:", ex)
                        if ex.response and ex.response.status_code == 410:
                            db.delete(sub)
                db.commit()
    except Exception as e:
        print("Error sending push notifications:", e)

    return {"id": drive.id}


@router.get("/", response_model=List[DriveRead])
def list_drives(db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    stmt = select(RecruitmentDrive).options(selectinload(RecruitmentDrive.department_links))
    drives = db.execute(stmt).scalars().all()
    results = []
    now = datetime.utcnow()
    for drive in drives:
        dep_ids = [link.department_id for link in drive.department_links] if drive.department_links else []
        program_ids = [int(pid) for pid in drive.program_ids.split(",") if pid.strip()] if drive.program_ids else None
        if current_user.role == "Student":
            if program_ids and current_user.program_id is not None and current_user.program_id not in program_ids:
                continue
            if dep_ids and current_user.department_id not in dep_ids:
                continue
        status = "open"
        if drive.last_date and drive.last_date < now:
            status = "closed"
        results.append({
            "id": drive.id,
            "company_name": drive.company_name,
            "job_role": drive.job_role,
            "salary_package": drive.salary_package,
            "min_cgpa": drive.min_cgpa,
            "program_ids": program_ids,
            "eligible_department_ids": dep_ids,
            "last_date": drive.last_date,
            "application_link": drive.application_link,
            "status": status,
        })
    return results

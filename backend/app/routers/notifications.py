from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload
from ..database import get_session
from ..models import Notification, Student, RecruitmentDrive, PushSubscription
from ..schemas import NotificationRead, PushSubscriptionCreate
from ..dependencies import get_current_user

router = APIRouter(prefix="/notifications", tags=["notifications"])


def _student_is_eligible_for_drive(student: Student, drive: RecruitmentDrive) -> bool:
    if not student:
        return False

    if drive.last_date and drive.last_date < datetime.utcnow():
        return False

    department_ids = [link.department_id for link in drive.department_links] if drive.department_links else []
    if department_ids and student.department_id not in department_ids:
        return False

    program_ids = [int(pid) for pid in drive.program_ids.split(",") if pid.strip()] if drive.program_ids else None
    if program_ids and student.program_id not in program_ids:
        return False

    if drive.min_cgpa and (student.cgpa is None or student.cgpa < drive.min_cgpa):
        return False

    return True


@router.get("/", response_model=list[NotificationRead])
def list_notifications(current_user = Depends(get_current_user), db: Session = Depends(get_session)):
    if current_user.role != "Student":
        stmt = select(Notification)
        notifications = db.execute(stmt).scalars().all()
        return notifications

    student_stmt = select(Student).where(Student.user_id == current_user.id)
    student = db.execute(student_stmt).scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile missing")

    stmt = select(RecruitmentDrive).options(selectinload(RecruitmentDrive.department_links))
    drives = db.execute(stmt).scalars().all()

    notifications: list[dict] = []
    now = datetime.utcnow()
    for drive in drives:
        if not _student_is_eligible_for_drive(student, drive):
            continue

        if drive.last_date:
            days_remaining = (drive.last_date.date() - now.date()).days
            if 0 <= days_remaining <= 3:
                notifications.append({
                    "id": drive.id,
                    "title": f"{drive.company_name} deadline approaching",
                    "message": f"Apply for {drive.job_role} before {drive.last_date.date().isoformat()}",
                    "type": "deadline",
                    "date": drive.last_date.date().isoformat(),
                    "unread": True,
                })
                continue

        notifications.append({
            "id": drive.id,
            "title": f"New drive available: {drive.company_name}",
            "message": f"A new drive for {drive.job_role} is open for your department.",
            "type": "drive",
            "date": (drive.last_date.date().isoformat() if drive.last_date else now.date().isoformat()),
            "unread": True,
        })

    notifications.sort(key=lambda item: item["date"], reverse=True)
    return notifications

@router.post("/subscribe")
def subscribe_to_push(subscription: PushSubscriptionCreate, current_user = Depends(get_current_user), db: Session = Depends(get_session)):
    stmt = select(PushSubscription).where(PushSubscription.endpoint == subscription.endpoint)
    existing = db.execute(stmt).scalars().first()
    if existing:
        existing.user_id = current_user.id
        existing.p256dh = subscription.keys.p256dh
        existing.auth = subscription.keys.auth
    else:
        new_sub = PushSubscription(
            user_id=current_user.id,
            endpoint=subscription.endpoint,
            p256dh=subscription.keys.p256dh,
            auth=subscription.keys.auth
        )
        db.add(new_sub)
    db.commit()
    return {"status": "subscribed"}

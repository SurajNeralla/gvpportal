import re
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy import select, func
from sqlalchemy.orm import Session, selectinload
from typing import List, Optional
from ..database import get_session
from ..models import User, Student, Department, Program
from ..schemas import StudentCreate, StudentRead, StudentUpdate, DepartmentRead, ProgramRead
from ..auth import hash_password
from ..dependencies import require_roles, get_current_user
from ..utils import ensure_upload_dir, validate_email_domain
import os
import csv

router = APIRouter(prefix="/students", tags=["students"])

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
PHOTO_DIR = os.path.join(UPLOAD_DIR, "photos")
RESUME_DIR = os.path.join(UPLOAD_DIR, "resumes")
ensure_upload_dir(UPLOAD_DIR)
ensure_upload_dir(PHOTO_DIR)
ensure_upload_dir(RESUME_DIR)


def build_upload_url(path: Optional[str]):
    if not path:
        return None
    try:
        relative = os.path.relpath(path, UPLOAD_DIR)
    except ValueError:
        return None
    return f"/uploads/{relative.replace(os.path.sep, "/")}" if relative and not relative.startswith("..") else None


def build_student_response(student: Student):
    return {
        "id": student.id,
        "user_id": student.user_id,
        "roll_number": student.roll_number,
        "cgpa": student.cgpa,
        "phone": student.phone,
        "date_of_birth": student.date_of_birth,
        "tenth_percentage": student.tenth_percentage,
        "twelfth_percentage": student.twelfth_percentage,
        "semester": student.semester,
        "backlogs": student.backlogs,
        "skills": student.skills,
        "projects": student.projects,
        "photo_path": student.photo_path,
        "photo_url": build_upload_url(student.photo_path),
        "resume_path": student.resume_path,
        "resume_url": build_upload_url(student.resume_path),
        "department_id": student.department_id,
        "program_id": student.program_id,
        "email": student.user.email if student.user else None,
        "full_name": student.user.full_name if student.user else None,
        "is_alumni": student.is_alumni,
    }


@router.post("/", dependencies=[Depends(require_roles("TPO", "Dean"))])
def create_student(payload: StudentCreate, db: Session = Depends(get_session)):
    validate_email_domain(payload.email)
    stmt = select(User).where(User.email == payload.email)
    if db.execute(stmt).scalars().first():
        raise HTTPException(status_code=400, detail="Email already exists")
    user = User(email=payload.email, hashed_password=hash_password(payload.password), full_name=payload.full_name, role="Student", department_id=payload.department_id, program_id=payload.program_id)
    db.add(user)
    db.commit()
    db.refresh(user)
    student = Student(user_id=user.id, roll_number=payload.roll_number, cgpa=payload.cgpa, department_id=payload.department_id, program_id=payload.program_id)
    db.add(student)
    db.commit()
    db.refresh(student)
    return {"id": student.id}


@router.get("/", response_model=List[StudentRead], dependencies=[Depends(require_roles("TPO", "Faculty", "Dean"))])
def list_students(department_id: int = None, db: Session = Depends(get_session)):
    stmt = select(Student).options(selectinload(Student.user))
    if department_id:
        stmt = stmt.where(Student.department_id == department_id)
    students = db.execute(stmt).scalars().all()
    return [build_student_response(student) for student in students]


@router.get("/me", response_model=StudentRead)
def get_my_student(current_user: User = Depends(get_current_user), db: Session = Depends(get_session)):
    stmt = select(Student).where(Student.user_id == current_user.id).options(selectinload(Student.user))
    student = db.execute(stmt).scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile missing")
    return build_student_response(student)


@router.patch("/me", response_model=StudentRead)
def update_my_student(payload: StudentUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_session)):
    stmt = select(Student).where(Student.user_id == current_user.id).options(selectinload(Student.user))
    student = db.execute(stmt).scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile missing")
    if payload.full_name is not None:
        if student.user:
            student.user.full_name = payload.full_name
    if payload.phone is not None:
        student.phone = payload.phone
    if payload.cgpa is not None:
        student.cgpa = payload.cgpa
    if payload.date_of_birth is not None:
        student.date_of_birth = payload.date_of_birth
    if payload.tenth_percentage is not None:
        student.tenth_percentage = payload.tenth_percentage
    if payload.twelfth_percentage is not None:
        student.twelfth_percentage = payload.twelfth_percentage
    if payload.semester is not None:
        student.semester = payload.semester
    if payload.backlogs is not None:
        student.backlogs = payload.backlogs
    if payload.skills is not None:
        student.skills = payload.skills
    if payload.projects is not None:
        student.projects = payload.projects
    db.add(student)
    if student.user:
        db.add(student.user)
    db.commit()
    db.refresh(student)
    return build_student_response(student)


@router.post("/bulk", dependencies=[Depends(require_roles("TPO"))])
def bulk_upload(csv_file: UploadFile = File(...), db: Session = Depends(get_session), current_user = Depends(get_current_user)):
    if csv_file.content_type not in ("text/csv", "application/vnd.ms-excel"):
        raise HTTPException(status_code=400, detail="Upload a CSV file")
    data = csv_file.file.read().decode("utf-8").splitlines()
    reader = csv.DictReader(data)
    results = {"created": 0, "errors": [], "created_students": []}

    def normalize_key(value: str) -> str:
        cleaned = re.sub(r"[^A-Za-z0-9]", "", value).strip().lower()
        return cleaned

    def resolve_department(value: Optional[str]) -> int:
        if not value:
            raise ValueError("department_id is required")
        value = value.strip()
        if value.isdigit():
            dept = db.get(Department, int(value))
        else:
            normalized = normalize_key(value)
            stmt = select(Department).where(func.lower(func.replace(func.replace(func.replace(Department.name, ' ', ''), '-', ''), '&', '')) == normalized)
            dept = db.execute(stmt).scalars().first()
            if not dept:
                stmt = select(Department).where(func.lower(Department.name).like(f"%{value.lower()}%"))
                dept = db.execute(stmt).scalars().first()
            if not dept and normalized in ("cse", "computer science", "cs"):
                stmt = select(Department).where(func.lower(Department.name).like("%computer science%"))
                dept = db.execute(stmt).scalars().first()
            if not dept and normalized in ("ece", "electronics"):
                stmt = select(Department).where(func.lower(Department.name).like("%electronics%"))
                dept = db.execute(stmt).scalars().first()
            if not dept and normalized in ("mech", "mechanical"):
                stmt = select(Department).where(func.lower(Department.name).like("%mechanical%"))
                dept = db.execute(stmt).scalars().first()
            if not dept and normalized in ("civil",):
                stmt = select(Department).where(func.lower(Department.name).like("%civil%"))
                dept = db.execute(stmt).scalars().first()
            if not dept and normalized in ("eee", "electrical"):
                stmt = select(Department).where(func.lower(Department.name).like("%electrical%"))
                dept = db.execute(stmt).scalars().first()
        if not dept:
            raise ValueError(f"Department not found: {value}")
        return dept.id

    def resolve_program(value: Optional[str]) -> int:
        if not value:
            raise ValueError("program_id is required")
        value = value.strip()
        if value.isdigit():
            prog = db.get(Program, int(value))
        else:
            normalized = normalize_key(value)
            stmt = select(Program).where(func.lower(func.replace(Program.name, ' ', '')) == normalized)
            prog = db.execute(stmt).scalars().first()
            if not prog:
                stmt = select(Program).where(func.lower(Program.name).like(f"%{normalized}%"))
                prog = db.execute(stmt).scalars().first()
        if not prog:
            raise ValueError(f"Program not found: {value}")
        return prog.id

    for i, row in enumerate(reader, start=1):
        try:
            email = (row.get("email") or "").strip()
            password = row.get("password") or "ChangeMe123!"
            if not email:
                raise ValueError("email is required")
            validate_email_domain(email)

            stmt = select(User).where(User.email == email)
            if db.execute(stmt).scalars().first():
                results["errors"].append({"row": i, "error": "duplicate email"})
                continue

            department_id = resolve_department(row.get("department_id"))
            program_id = resolve_program(row.get("program_id"))

            user = User(
                email=email,
                hashed_password=hash_password(password),
                full_name=row.get("full_name"),
                role="Student",
                department_id=department_id,
                program_id=program_id,
            )
            db.add(user)
            db.commit()
            db.refresh(user)

            student = Student(
                user_id=user.id,
                roll_number=row.get("roll_number"),
                cgpa=float(row.get("cgpa")) if row.get("cgpa") else None,
                department_id=department_id,
                program_id=program_id,
            )
            db.add(student)
            db.commit()
            db.refresh(student)
            results["created"] += 1
            results["created_students"].append({
                "id": student.id,
                "user_id": student.user_id,
                "roll_number": student.roll_number,
                "cgpa": student.cgpa,
                "department_id": student.department_id,
                "program_id": student.program_id,
                "email": user.email,
                "full_name": user.full_name,
            })
        except Exception as e:
            results["errors"].append({"row": i, "error": str(e)})
    return results


@router.post("/{student_id}/resume")
def upload_resume(student_id: int, file: UploadFile = File(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_session)):
    stmt = select(Student).where(Student.id == student_id)
    student = db.execute(stmt).scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    # ensure ownership or proper role
    if current_user.role == "Student" and current_user.id != student.user_id:
        raise HTTPException(status_code=403, detail="Not allowed")
    # validate PDF
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Resume must be a PDF")
    MAX = int(os.getenv("MAX_RESUME_SIZE", "5242880"))
    contents = file.file.read()
    if len(contents) > MAX:
        raise HTTPException(status_code=400, detail="Resume too large")
    path = os.path.join(RESUME_DIR, f"resume_student_{student_id}.pdf")
    with open(path, "wb") as f:
        f.write(contents)
    student.resume_path = path
    db.add(student)
    db.commit()
    return {"resume_path": path, "resume_url": build_upload_url(path)}


@router.delete("/{student_id}/resume")
def delete_resume(student_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_session)):
    stmt = select(Student).where(Student.id == student_id)
    student = db.execute(stmt).scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if current_user.role == "Student" and current_user.id != student.user_id:
        raise HTTPException(status_code=403, detail="Not allowed")
    if student.resume_path:
        try:
            os.remove(student.resume_path)
        except FileNotFoundError:
            pass
        student.resume_path = None
        db.add(student)
        db.commit()
    return {"detail": "Resume deleted"}


@router.post("/{student_id}/photo")
def upload_photo(student_id: int, file: UploadFile = File(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_session)):
    stmt = select(Student).where(Student.id == student_id)
    student = db.execute(stmt).scalars().first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if current_user.role == "Student" and current_user.id != student.user_id:
        raise HTTPException(status_code=403, detail="Not allowed")
    if file.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(status_code=400, detail="Photo must be a JPEG, PNG, or WEBP image")
    MAX = int(os.getenv("MAX_PHOTO_SIZE", "2097152"))
    contents = file.file.read()
    if len(contents) > MAX:
        raise HTTPException(status_code=400, detail="Photo too large")
    ext = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
    }[file.content_type]
    path = os.path.join(PHOTO_DIR, f"student_photo_{student_id}{ext}")
    with open(path, "wb") as f:
        f.write(contents)
    student.photo_path = path
    db.add(student)
    db.commit()
    return {"photo_path": path, "photo_url": build_upload_url(path)}


@router.get("/programs", response_model=List[ProgramRead])
def list_programs(db: Session = Depends(get_session)):
    programs = db.execute(select(Program)).scalars().all()
    return programs


@router.get("/departments", response_model=List[DepartmentRead])
def list_departments(db: Session = Depends(get_session)):
    departments = db.execute(select(Department)).scalars().all()
    return departments

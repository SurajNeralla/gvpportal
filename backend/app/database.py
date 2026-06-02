import os
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "..", ".env"))
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./dev.db")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL not set in environment")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, echo=False, future=True, connect_args=connect_args)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
Base = declarative_base()

# Debug helper: print the resolved SQLAlchemy URL for local development
print('Backend DB URL:', DATABASE_URL)

PROGRAMS = [
    {"name": "EGT"},
    {"name": "MBA"},
    {"name": "PG"},
    {"name": "UG"},
    {"name": "Diploma"},
]

DEPARTMENTS = [
    {"name": "EGT - Computer Science", "program_index": 0},
    {"name": "EGT - Electronics", "program_index": 0},
    {"name": "EGT - Mechanical", "program_index": 0},
    {"name": "EGT - Civil", "program_index": 0},
    {"name": "EGT - Electrical", "program_index": 0},
    {"name": "MBA - General", "program_index": 1},
    {"name": "MCA", "program_index": 2},
    {"name": "M.Sc Computer Science", "program_index": 2},
    {"name": "M.Com", "program_index": 2},
    {"name": "BCA", "program_index": 3},
    {"name": "BBA", "program_index": 3},
    {"name": "B.Com General", "program_index": 3},
    {"name": "B.Com Computer Apps", "program_index": 3},
    {"name": "B.Sc Computer Science", "program_index": 3},
    {"name": "B.Sc MPC", "program_index": 3},
    {"name": "B.Sc MECS", "program_index": 3},
    {"name": "BA English", "program_index": 3},
    {"name": "BA Economics", "program_index": 3},
    {"name": "B.Sc Biotech", "program_index": 3},
]

DEFAULT_ACCOUNTS = [
    {"email": "dean@gvpcdpgc.edu.in", "password": "Dean1234!", "full_name": "Dean User", "role": "Dean", "department_name": "BCA", "program_name": "UG"},
    {"email": "tpo@gvpcdpgc.edu.in", "password": "Tpo1234!", "full_name": "TPO User", "role": "TPO", "department_name": "BCA", "program_name": "UG"},
    {"email": "faculty@gvpcdpgc.edu.in", "password": "Faculty123!", "full_name": "Faculty User", "role": "Faculty", "department_name": "BCA", "program_name": "UG"},
    {"email": "student1@gvpcdpgc.edu.in", "password": "Student123!", "full_name": "Student One", "role": "Student", "department_name": "BCA", "program_name": "UG", "roll_number": "2024BCA001", "cgpa": 8.2},
    {"email": "alumni@gvpcdpgc.edu.in", "password": "Alumni123!", "full_name": "Alumni User", "role": "Student", "department_name": "BCA", "program_name": "UG", "roll_number": "2020BCA001", "cgpa": 8.5, "is_alumni": True},
]

DRIVE_SAMPLE = {
    "company_name": "Infosys",
    "job_role": "Systems Engineer",
    "salary_package": "4.5",
    "min_cgpa": 6.5,
    "program_ids": "1,2,3,4,5",
    "last_date": None,
    "eligible_department_ids": [],
}

NOTIFICATION_SAMPLES = [
    {"title": "New drive published", "message": "Infosys drive is now open for eligible students.", "type": "drive", "date": "2026-05-14", "unread": True},
    {"title": "Application received", "message": "Your application for Infosys has been submitted.", "type": "result", "date": "2026-05-13", "unread": False},
    {"title": "Resume reminder", "message": "Upload your resume to complete your profile.", "type": "deadline", "date": "2026-05-12", "unread": True},
]


def init_db():
    from . import models
    from .auth import hash_password

    Base.metadata.create_all(engine)

    with SessionLocal() as session:
        programs = session.execute(select(models.Program)).scalars().all()
        if not programs:
            program_objs = [models.Program(name=data["name"]) for data in PROGRAMS]
            session.add_all(program_objs)
            session.commit()
        else:
            program_objs = programs

        departments = session.execute(select(models.Department)).scalars().all()
        if not departments:
            dept_objs = []
            for data in DEPARTMENTS:
                program = program_objs[data["program_index"]]
                dept_objs.append(models.Department(name=data["name"], program_id=program.id))
            session.add_all(dept_objs)
            session.commit()
        else:
            dept_objs = departments

        for account in DEFAULT_ACCOUNTS:
            stmt = select(models.User).where(models.User.email == account["email"])
            existing = session.execute(stmt).scalars().first()
            if existing:
                continue
            program = session.execute(select(models.Program).where(models.Program.name == account["program_name"])) .scalars().first()
            department = session.execute(select(models.Department).where(models.Department.name == account["department_name"])) .scalars().first()
            user = models.User(
                email=account["email"],
                hashed_password=hash_password(account["password"]),
                full_name=account["full_name"],
                role=account["role"],
                department_id=department.id if department else None,
                program_id=program.id if program else None,
            )
            session.add(user)
            session.commit()
            session.refresh(user)
            if account["role"] == "Student":
                student = models.Student(
                    user_id=user.id,
                    roll_number=account.get("roll_number"),
                    cgpa=account.get("cgpa"),
                    department_id=department.id if department else None,
                    program_id=program.id if program else None,
                    is_alumni=account.get("is_alumni", False)
                )
                session.add(student)
                session.commit()
            elif account["role"] == "Dean":
                dean = models.Dean(user_id=user.id)
                session.add(dean)
                session.commit()
            elif account["role"] == "TPO":
                tpo = models.TPO(user_id=user.id)
                session.add(tpo)
                session.commit()
            elif account["role"] == "Faculty":
                faculty = models.Faculty(user_id=user.id)
                session.add(faculty)
                session.commit()

        if not session.execute(select(models.RecruitmentDrive).where(models.RecruitmentDrive.company_name == DRIVE_SAMPLE["company_name"])) .scalars().first():
            drive = models.RecruitmentDrive(
                company_name=DRIVE_SAMPLE["company_name"],
                job_role=DRIVE_SAMPLE["job_role"],
                salary_package=DRIVE_SAMPLE["salary_package"],
                min_cgpa=DRIVE_SAMPLE["min_cgpa"],
                program_ids=DRIVE_SAMPLE["program_ids"],
            )
            session.add(drive)
            session.commit()
            session.refresh(drive)
            eligible = session.execute(select(models.Department).where(models.Department.name == "BCA")).scalars().first()
            if eligible:
                link = models.DriveDepartmentLink(drive_id=drive.id, department_id=eligible.id)
                session.add(link)
                session.commit()

        notifications = session.execute(select(models.Notification)).scalars().all()
        if not notifications:
            for data in NOTIFICATION_SAMPLES:
                notification = models.Notification(
                    title=data["title"],
                    message=data["message"],
                    type=data["type"],
                    date=data["date"],
                    unread=data["unread"],
                )
                session.add(notification)
            session.commit()


def get_session():
    with SessionLocal() as session:
        yield session

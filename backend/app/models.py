from __future__ import annotations

from typing import List, Optional
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from .database import Base


class Program(Base):
    __tablename__ = "program"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    departments = relationship("Department", back_populates="program")


class Department(Base):
    __tablename__ = "department"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    program_id = Column(Integer, ForeignKey("program.id"), nullable=True)
    program = relationship("Program", back_populates="departments")
    students = relationship("Student", back_populates="department")
    drive_links = relationship("DriveDepartmentLink", back_populates="department")


class User(Base):
    __tablename__ = "user"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, nullable=False, unique=True, index=True)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    role = Column(String, nullable=False)
    department_id = Column(Integer, ForeignKey("department.id"), nullable=True)
    program_id = Column(Integer, ForeignKey("program.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    student = relationship("Student", back_populates="user", uselist=False)


class Student(Base):
    __tablename__ = "student"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    roll_number = Column(String, index=True, nullable=True)
    cgpa = Column(Float, nullable=True)
    phone = Column(String, nullable=True)
    date_of_birth = Column(String, nullable=True)
    tenth_percentage = Column(Float, nullable=True)
    twelfth_percentage = Column(Float, nullable=True)
    semester = Column(Integer, nullable=True)
    backlogs = Column(Integer, nullable=True)
    skills = Column(String, nullable=True)
    projects = Column(String, nullable=True)
    photo_path = Column(String, nullable=True)
    resume_path = Column(String, nullable=True)
    is_alumni = Column(Boolean, default=False)
    user = relationship("User", back_populates="student")
    department_id = Column(Integer, ForeignKey("department.id"), nullable=True)
    program_id = Column(Integer, ForeignKey("program.id"), nullable=True)
    department = relationship("Department")
    program = relationship("Program")


class Faculty(Base):
    __tablename__ = "faculty"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    user = relationship("User")


class TPO(Base):
    __tablename__ = "tpo"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    user = relationship("User")


class Dean(Base):
    __tablename__ = "dean"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    user = relationship("User")


class DriveDepartmentLink(Base):
    __tablename__ = "drive_department_link"

    drive_id = Column(Integer, ForeignKey("recruitment_drive.id"), primary_key=True)
    department_id = Column(Integer, ForeignKey("department.id"), primary_key=True)
    drive = relationship("RecruitmentDrive", back_populates="department_links")
    department = relationship("Department", back_populates="drive_links")


class RecruitmentDrive(Base):
    __tablename__ = "recruitment_drive"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String, nullable=False)
    job_role = Column(String, nullable=False)
    salary_package = Column(String, nullable=True)
    min_cgpa = Column(Float, nullable=True)
    program_ids = Column(String, nullable=True)
    last_date = Column(DateTime, nullable=True)
    application_link = Column(String, nullable=True)
    department_links = relationship("DriveDepartmentLink", back_populates="drive")


class Application(Base):
    __tablename__ = "application"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("student.id"), nullable=False)
    drive_id = Column(Integer, ForeignKey("recruitment_drive.id"), nullable=False)
    applied_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="applied")

    student = relationship("Student")
    drive = relationship("RecruitmentDrive")


class Notification(Base):
    __tablename__ = "notification"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    type = Column(String, nullable=False)
    date = Column(String, nullable=False)
    unread = Column(Boolean, nullable=True)


class PushSubscription(Base):
    __tablename__ = "push_subscription"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    endpoint = Column(String, nullable=False, unique=True)
    p256dh = Column(String, nullable=False)
    auth = Column(String, nullable=False)

    user = relationship("User")


class ChatMessage(Base):
    __tablename__ = "chat_message"

    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    recipient_id = Column(Integer, ForeignKey("user.id"), nullable=True)
    content = Column(String, nullable=False)
    is_read = Column(Boolean, default=False)
    is_edited = Column(Boolean, default=False)
    is_deleted = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

    sender = relationship("User", foreign_keys=[sender_id])
    recipient = relationship("User", foreign_keys=[recipient_id])


class InterviewExperience(Base):
    __tablename__ = "interview_experience"

    id = Column(Integer, primary_key=True, index=True)
    alumni_id = Column(Integer, ForeignKey("student.id"), nullable=False)
    company_name = Column(String, nullable=False)
    job_role = Column(String, nullable=False)
    experience_content = Column(String, nullable=False)
    tips = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    alumni = relationship("Student")

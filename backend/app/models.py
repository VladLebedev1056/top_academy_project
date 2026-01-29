from sqlalchemy import Column, Integer, String, Date, Text, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base

class Faculty(Base):

    __tablename__ = "faculties"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    

    students = relationship("Student", back_populates="faculty")
    
    def __repr__(self):
        return f"<Faculty {self.name}>"


class Student(Base):

    __tablename__ = "students"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(50), nullable=False)
    last_name = Column(String(50), nullable=False)
    email = Column(String(100), unique=True, nullable=False, index=True)
    phone = Column(String(20), nullable=True)
    birth_date = Column(Date, nullable=False)
    address = Column(Text, nullable=True)
    enrollment_year = Column(Integer, nullable=False)
    course = Column(Integer, nullable=False)
    notes = Column(Text, nullable=True)
    
    faculty_id = Column(Integer, ForeignKey("faculties.id"), nullable=False)
    
    faculty = relationship("Faculty", back_populates="students")
    
    def to_dict(self):
        """
        Преобразует объект студента в словарь
        """
        return {
            "id": self.id,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "email": self.email,
            "phone": self.phone,
            "birth_date": str(self.birth_date) if self.birth_date else None,
            "address": self.address,
            "enrollment_year": self.enrollment_year,
            "course": self.course,
            "notes": self.notes,
            "faculty_id": self.faculty_id,
            "faculty_name": self.faculty.name if self.faculty else None
        }
    
    def __repr__(self):
        return f"<Student {self.first_name} {self.last_name}>"
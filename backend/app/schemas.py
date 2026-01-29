from pydantic import BaseModel, EmailStr, Field, validator
from datetime import date, datetime
from typing import Optional


class FacultyBase(BaseModel):

    name: str = Field(..., min_length=2, max_length=100, description="Название факультета")
    description: Optional[str] = Field(None, description="Описание факультета")

class FacultyCreate(FacultyBase):

    pass

class FacultyResponse(FacultyBase):

    id: int
    student_count: Optional[int] = 0
    
    class Config:
        from_attributes = True 



class StudentBase(BaseModel):
    """Базовая схема студента"""
    first_name: str = Field(..., min_length=2, max_length=50, description="Имя студента")
    last_name: str = Field(..., min_length=2, max_length=50, description="Фамилия студента")
    email: EmailStr = Field(..., description="Email студента")
    phone: Optional[str] = Field(None, description="Номер телефона")
    birth_date: date = Field(..., description="Дата рождения")
    address: Optional[str] = Field(None, description="Адрес")
    enrollment_year: int = Field(..., ge=2000, le=datetime.now().year, description="Год поступления")
    course: int = Field(..., ge=1, le=6, description="Курс (1-6)")
    notes: Optional[str] = Field(None, description="Дополнительные заметки")
    faculty_id: int = Field(..., ge=1, description="ID факультета")



class StudentCreate(StudentBase):

    pass

class StudentUpdate(BaseModel):

    first_name: Optional[str] = Field(None, min_length=2, max_length=50)
    last_name: Optional[str] = Field(None, min_length=2, max_length=50)
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    course: Optional[int] = Field(None, ge=1, le=6)
    notes: Optional[str] = None
    faculty_id: Optional[int] = Field(None, ge=1)

class StudentResponse(StudentBase):

    id: int
    faculty_name: Optional[str] = None
    
    class Config:
        from_attributes = True
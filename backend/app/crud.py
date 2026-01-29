from . import models
from sqlalchemy.orm import Session


def get_faculty(db, faculty_id):
    """Получить факультет по ID"""
    return db.query(models.Faculty).filter(models.Faculty.id == faculty_id).first()


def get_all_faculties(db):
    """Получить все факультеты"""
    return db.query(models.Faculty).all()


def create_faculty(db, name, description=None):
    """Создать новый факультет"""
    new_faculty = models.Faculty(name=name, description=description)
    db.add(new_faculty)
    db.commit()
    db.refresh(new_faculty)
    return new_faculty


def get_student(db, student_id):
    """Получить студента по ID"""
    return db.query(models.Student).filter(models.Student.id == student_id).first()


def get_all_students(db):
    """Получить всех студентов"""
    return db.query(models.Student).all()


def search_students(db, search_text=None, faculty_id=None, course=None):
    """Поиск студентов с фильтрами"""
    query = db.query(models.Student)
    
    if search_text:
        query = query.filter(
            models.Student.first_name.contains(search_text) |
            models.Student.last_name.contains(search_text) |
            models.Student.email.contains(search_text)
        )
    
    if faculty_id:
        query = query.filter(models.Student.faculty_id == faculty_id)
    
    if course:
        query = query.filter(models.Student.course == course)
    
    return query.all()


def create_student(db, student_data):
    """Создать нового студента"""
    new_student = models.Student(
        first_name=student_data['first_name'],
        last_name=student_data['last_name'],
        email=student_data['email'],
        phone=student_data.get('phone'),
        birth_date=student_data.get('birth_date'),
        address=student_data.get('address'),
        enrollment_year=student_data['enrollment_year'],
        course=student_data['course'],
        notes=student_data.get('notes'),
        faculty_id=student_data['faculty_id']
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)
    return new_student


def update_student(db, student_id, update_data):
    """Обновить данные студента"""
    student = get_student(db, student_id)
    if not student:
        return None
    

    for key, value in update_data.items():
        if value is not None:
            setattr(student, key, value)
    
    db.commit()
    db.refresh(student)
    return student


def delete_student(db, student_id):
    """Удалить студента"""
    student = get_student(db, student_id)
    if not student:
        return False
    
    db.delete(student)
    db.commit()
    return True


def count_students(db):
    """Посчитать всех студентов"""
    return db.query(models.Student).count()


def get_students_by_faculty(db, faculty_id):
    """Получить студентов по факультету"""
    return db.query(models.Student).filter(
        models.Student.faculty_id == faculty_id
    ).all()
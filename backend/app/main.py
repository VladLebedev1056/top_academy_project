from fastapi import FastAPI, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from . import crud, models, schemas
from typing import List, Optional
from .database import SessionLocal, engine, create_tables

create_tables()


app = FastAPI(
    title="University Panel API",
    description="API для управления студентами университета",
    version="1.0.0"
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()



@app.post("/faculties/", response_model=schemas.FacultyResponse, tags=["Факультеты"])
def create_faculty(faculty: schemas.FacultyCreate, db: Session = Depends(get_db)):
    """Создать новый факультет"""
    return crud.create_faculty(db=db, faculty=faculty)


@app.get("/faculties/", response_model=List[schemas.FacultyResponse], tags=["Факультеты"])
def read_faculties(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):

    faculties = crud.get_faculties(db, skip=skip, limit=limit)
    

    for faculty in faculties:
        faculty.student_count = len(faculty.students)
    
    return faculties



@app.post("/students/", response_model=schemas.StudentResponse, tags=["Студенты"])
def create_student(student: schemas.StudentCreate, db: Session = Depends(get_db)):

    return crud.create_student(db=db, student=student)


@app.get("/students/", response_model=List[schemas.StudentResponse], tags=["Студенты"])
def read_students(
    skip: int = 0,
    limit: int = 100,
    faculty_id: Optional[int] = Query(None, description="Фильтр по факультету"),
    course: Optional[int] = Query(None, description="Фильтр по курсу", ge=1, le=6),
    search: Optional[str] = Query(None, description="Поиск по имени/фамилии/email"),
    db: Session = Depends(get_db)
):
    students = crud.get_students(
        db, 
        skip=skip, 
        limit=limit,
        faculty_id=faculty_id,
        course=course,
        search=search
    )
    return students


@app.get("/students/{student_id}", response_model=schemas.StudentResponse, tags=["Студенты"])
def read_student(student_id: int, db: Session = Depends(get_db)):
    db_student = crud.get_student(db, student_id=student_id)
    if db_student is None:
        raise HTTPException(status_code=404, detail="Студент не найден")
    return db_student


@app.put("/students/{student_id}", response_model=schemas.StudentResponse, tags=["Студенты"])
def update_student(
    student_id: int, 
    student_update: schemas.StudentUpdate, 
    db: Session = Depends(get_db)
):
    db_student = crud.update_student(db, student_id=student_id, student_update=student_update)
    if db_student is None:
        raise HTTPException(status_code=404, detail="Студент не найден")
    return db_student


@app.delete("/students/{student_id}", tags=["Студенты"])
def delete_student(student_id: int, db: Session = Depends(get_db)):
    success = crud.delete_student(db, student_id=student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Студент не найден")
    return {"message": "Студент удален"}



@app.get("/stats/", tags=["Статистика"])
def get_statistics(db: Session = Depends(get_db)):
    total_students = crud.get_student_count(db)
    faculties = crud.get_faculties(db)
    
    faculty_stats = []
    for faculty in faculties:
        students = crud.get_students_by_faculty(db, faculty.id)
        faculty_stats.append({
            "faculty_name": faculty.name,
            "student_count": len(students),
            "courses": list(set([s.course for s in students]))
        })
    
    return {
        "total_students": total_students,
        "faculty_stats": faculty_stats
    }



@app.get("/", tags=["Информация"])
def read_root():
    return {
        "message": "Добро пожаловать в University Panel API!",
        "version": "1.0.0",
        "docs": "/docs",
        "endpoints": {
            "students": "/students/",
            "faculties": "/faculties/",
            "stats": "/stats/"
        }
    }



@app.post("/init-test-data/", tags=["Тестирование"])
def init_test_data(db: Session = Depends(get_db)):

    faculties_data = [
        {"name": "Информатика", "description": "Программирование и IT"},
        {"name": "Экономика", "description": "Экономика и финансы"},
        {"name": "Юриспруденция", "description": "Право и законы"},
        {"name": "Медицина", "description": "Врачи и медицинское дело"},
        {"name": "Лингвистика", "description": "Изучение языков"}
    ]
    
    faculty_ids = {}
    for fac_data in faculties_data:
        faculty = models.Faculty(**fac_data)
        db.add(faculty)
        db.commit()
        db.refresh(faculty)
        faculty_ids[fac_data["name"]] = faculty.id
    

    import datetime
    
    students_data = [
        {
            "first_name": "Иван",
            "last_name": "Иванов",
            "email": "ivan@example.com",
            "phone": "+79161234567",
            "birth_date": datetime.date(2000, 5, 15),
            "address": "Москва, ул. Пушкина, д. 10",
            "enrollment_year": 2019,
            "course": 4,
            "faculty_id": faculty_ids["Информатика"],
            "notes": "Отличник, активист"
        },
        {
            "first_name": "Мария",
            "last_name": "Петрова",
            "email": "maria@example.com",
            "phone": "+79162345678",
            "birth_date": datetime.date(2001, 8, 20),
            "address": "Санкт-Петербург, Невский пр., д. 25",
            "enrollment_year": 2020,
            "course": 3,
            "faculty_id": faculty_ids["Экономика"],
            "notes": "Занимается научной работой"
        },
        {
            "first_name": "Алексей",
            "last_name": "Смирнов",
            "email": "aleksey@example.com",
            "phone": "+79163456789",
            "birth_date": datetime.date(2000, 3, 10),
            "address": "Новосибирск, ул. Гагарина, д. 15",
            "enrollment_year": 2019,
            "course": 4,
            "faculty_id": faculty_ids["Информатика"],
            "notes": "Занимается робототехникой"
        },
        {
            "first_name": "Екатерина",
            "last_name": "Васильева",
            "email": "ekaterina@example.com",
            "phone": "+79164567890",
            "birth_date": datetime.date(2001, 7, 22),
            "address": "Екатеринбург, ул. Мамина-Сибиряка, д. 30",
            "enrollment_year": 2020,
            "course": 3,
            "faculty_id": faculty_ids["Экономика"],
            "notes": "Стажировалась в банке"
        },
        {
            "first_name": "Дмитрий",
            "last_name": "Попов",
            "email": "dmitry@example.com",
            "phone": "+79165678901",
            "birth_date": datetime.date(1999, 11, 5),
            "address": "Казань, ул. Баумана, д. 5",
            "enrollment_year": 2018,
            "course": 5,
            "faculty_id": faculty_ids["Юриспруденция"],
            "notes": "Победитель олимпиад по праву"
        },
        {
            "first_name": "Анна",
            "last_name": "Соколова",
            "email": "anna@example.com",
            "phone": "+79166789012",
            "birth_date": datetime.date(2002, 2, 18),
            "address": "Ростов-на-Дону, ул. Большая Садовая, д. 40",
            "enrollment_year": 2021,
            "course": 2,
            "faculty_id": faculty_ids["Медицина"],
            "notes": "Хочет стать хирургом"
        },
        {
            "first_name": "Михаил",
            "last_name": "Михайлов",
            "email": "mikhail@example.com",
            "phone": "+79167890123",
            "birth_date": datetime.date(2000, 9, 30),
            "address": "Волгоград, пр. Ленина, д. 50",
            "enrollment_year": 2019,
            "course": 4,
            "faculty_id": faculty_ids["Лингвистика"],
            "notes": "Владеет 4 языками"
        }
    ]
    
    for stud_data in students_data:
        student = models.Student(**stud_data)
        db.add(student)
    
    db.commit()
    
    return {"message": f"Создано {len(faculties_data)} факультетов и {len(students_data)} студентов"}
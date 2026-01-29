const API_BASE_URL = 'http://localhost:8000';
let currentStudents = [];
let faculties = [];

// ====================
// ИНИЦИАЛИЗАЦИЯ
// ====================

// Проверка подключения к API при загрузке
document.addEventListener('DOMContentLoaded', function() {
    checkApiConnection();
    loadFaculties();
    loadStudents();
    loadStats();
    setupEventListeners();
});

// Проверка доступности API
async function checkApiConnection() {
    const statusElement = document.getElementById('apiStatus');
    
    try {
        const response = await fetch(API_BASE_URL);
        if (response.ok) {
            statusElement.textContent = '✅ API подключен';
            statusElement.className = 'connected';
            // Создаем тестовые данные при первом запуске
            initTestData();
        } else {
            statusElement.textContent = '❌ API не отвечает';
            statusElement.className = 'disconnected';
        }
    } catch (error) {
        statusElement.textContent = '❌ Ошибка подключения';
        statusElement.className = 'disconnected';
        console.error('Ошибка подключения к API:', error);
    }
}

// Инициализация тестовых данных
async function initTestData() {
    try {
        const response = await fetch(`${API_BASE_URL}/init-test-data/`);
        if (response.ok) {
            console.log('✅ Тестовые данные созданы');
        }
    } catch (error) {
        // Игнорируем ошибку, если данные уже существуют
        console.log('Тестовые данные уже существуют или произошла ошибка');
    }
}

// ====================
// УПРАВЛЕНИЕ ВКЛАДКАМИ
// ====================

function setupEventListeners() {
    // Переключение вкладок
    document.querySelectorAll('.tab-btn').forEach(button => {
        button.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            switchTab(tabId);
        });
    });

    // Закрытие модального окна
    document.querySelector('.close').addEventListener('click', function() {
        document.getElementById('editModal').style.display = 'none';
    });

    // Закрытие модального при клике вне его
    window.addEventListener('click', function(event) {
        const modal = document.getElementById('editModal');
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });

    // Поиск студентов
    document.getElementById('searchInput').addEventListener('input', debounce(loadStudents, 300));
    document.getElementById('facultyFilter').addEventListener('change', loadStudents);
    document.getElementById('courseFilter').addEventListener('change', loadStudents);

    // Форма добавления студента
    document.getElementById('studentForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addStudent();
    });

    // Предотвращение отправки формы по Enter
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
        }
    });
}

function switchTab(tabId) {
    // Обновляем активные кнопки
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });

    // Показываем активную вкладку
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.toggle('active', content.id === tabId);
    });

    // Загружаем данные для активной вкладки
    if (tabId === 'students') {
        loadStudents();
    } else if (tabId === 'faculties') {
        loadFaculties();
    } else if (tabId === 'stats') {
        loadStats();
    }
}

// ====================
// РАБОТА С СТУДЕНТАМИ
// ====================

// Загрузка списка студентов
async function loadStudents() {
    const container = document.getElementById('studentsList');
    container.innerHTML = '<p><i class="fas fa-spinner fa-spin"></i> Загрузка данных...</p>';

    try {
        // Собираем параметры фильтрации
        const params = new URLSearchParams();
        const search = document.getElementById('searchInput').value;
        const facultyId = document.getElementById('facultyFilter').value;
        const course = document.getElementById('courseFilter').value;

        if (search) params.append('search', search);
        if (facultyId) params.append('faculty_id', facultyId);
        if (course) params.append('course', course);

        const url = `${API_BASE_URL}/students/?${params.toString()}`;
        const response = await fetch(url);
        
        if (!response.ok) throw new Error(`HTTP ошибка ${response.status}`);
        
        const students = await response.json();
        currentStudents = students;
        displayStudents(students);

    } catch (error) {
        container.innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-triangle"></i>
                Ошибка при загрузке студентов: ${error.message}
            </div>
        `;
    }
}

// Отображение списка студентов
function displayStudents(students) {
    const container = document.getElementById('studentsList');
    
    if (!students || students.length === 0) {
        container.innerHTML = `
            <div class="info">
                <i class="fas fa-info-circle"></i>
                Студенты не найдены. Попробуйте изменить параметры поиска.
            </div>
        `;
        return;
    }

    let html = `
        <div class="student-grid">
    `;

    students.forEach(student => {
        const birthDate = new Date(student.birth_date).toLocaleDateString('ru-RU');
        
        html += `
            <div class="student-card" data-id="${student.id}">
                <div class="student-header">
                    <div class="student-name">
                        ${student.first_name} ${student.last_name}
                    </div>
                    <div class="student-id">ID: ${student.id}</div>
                </div>
                
                <div class="student-info">
                    <i class="fas fa-envelope"></i>
                    ${student.email}
                </div>
                
                <div class="student-info">
                    <i class="fas fa-phone"></i>
                    ${student.phone || 'Не указан'}
                </div>
                
                <div class="student-info">
                    <i class="fas fa-graduation-cap"></i>
                    ${student.faculty_name || 'Не указан'}
                </div>
                
                <div class="student-info">
                    <i class="fas fa-book"></i>
                    ${student.course} курс
                </div>
                
                <div class="student-info">
                    <i class="fas fa-calendar"></i>
                    Поступил в ${student.enrollment_year}
                </div>
                
                <div class="student-info">
                    <i class="fas fa-birthday-cake"></i>
                    ${birthDate}
                </div>
                
                ${student.notes ? `
                <div class="student-info">
                    <i class="fas fa-sticky-note"></i>
                    ${student.notes}
                </div>` : ''}
                
                <div class="student-actions">
                    <button class="action-btn edit-btn" onclick="editStudent(${student.id})">
                        <i class="fas fa-edit"></i> Редактировать
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteStudent(${student.id})">
                        <i class="fas fa-trash"></i> Удалить
                    </button>
                </div>
            </div>
        `;
    });

    html += `</div>`;
    container.innerHTML = html;
}

// Добавление нового студента
async function addStudent() {
    try {
        const studentData = {
            first_name: document.getElementById('firstName').value,
            last_name: document.getElementById('lastName').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value || null,
            birth_date: document.getElementById('birthDate').value,
            address: document.getElementById('address').value || null,
            enrollment_year: parseInt(document.getElementById('enrollmentYear').value),
            course: parseInt(document.getElementById('course').value),
            notes: document.getElementById('notes').value || null,
            faculty_id: parseInt(document.getElementById('faculty').value)
        };

        const response = await fetch(`${API_BASE_URL}/students/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(studentData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Ошибка при создании студента');
        }

        // Показываем успешное сообщение
        const form = document.getElementById('studentForm');
        form.insertAdjacentHTML('afterbegin', `
            <div class="success">
                <i class="fas fa-check-circle"></i>
                Студент успешно добавлен!
            </div>
        `);

        // Очищаем форму
        form.reset();

        // Обновляем списки
        setTimeout(() => {
            loadStudents();
            loadStats();
            switchTab('students');
        }, 1500);

    } catch (error) {
        alert(`Ошибка: ${error.message}`);
    }
}

// Редактирование студента
async function editStudent(studentId) {
    try {
        // Получаем данные студента
        const response = await fetch(`${API_BASE_URL}/students/${studentId}`);
        if (!response.ok) throw new Error('Студент не найден');
        
        const student = await response.json();
        
        // Создаем форму редактирования
        const formHtml = `
            <input type="hidden" id="editStudentId" value="${student.id}">
            
            <div class="form-row">
                <div class="form-group">
                    <label for="editFirstName">Имя *</label>
                    <input type="text" id="editFirstName" value="${student.first_name}" required>
                </div>
                <div class="form-group">
                    <label for="editLastName">Фамилия *</label>
                    <input type="text" id="editLastName" value="${student.last_name}" required>
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="editEmail">Email *</label>
                    <input type="email" id="editEmail" value="${student.email}" required>
                </div>
                <div class="form-group">
                    <label for="editPhone">Телефон</label>
                    <input type="text" id="editPhone" value="${student.phone || ''}">
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="editCourse">Курс *</label>
                    <select id="editCourse" required>
                        ${[1,2,3,4,5,6].map(i => 
                            `<option value="${i}" ${i === student.course ? 'selected' : ''}>${i} курс</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label for="editFaculty">Факультет *</label>
                    <select id="editFaculty" required>
                        <option value="">Выберите факультет</option>
                        ${faculties.map(f => 
                            `<option value="${f.id}" ${f.id === student.faculty_id ? 'selected' : ''}>${f.name}</option>`
                        ).join('')}
                    </select>
                </div>
            </div>
            
            <div class="form-group">
                <label for="editNotes">Заметки</label>
                <textarea id="editNotes" rows="3">${student.notes || ''}</textarea>
            </div>
            
            <div class="form-actions">
                <button type="button" class="btn btn-primary" onclick="saveStudentChanges()">
                    <i class="fas fa-save"></i> Сохранить изменения
                </button>
                <button type="button" class="btn btn-secondary" onclick="closeModal()">
                    <i class="fas fa-times"></i> Отмена
                </button>
            </div>
        `;
        
        document.getElementById('editForm').innerHTML = formHtml;
        document.getElementById('editModal').style.display = 'flex';
        
    } catch (error) {
        alert(`Ошибка: ${error.message}`);
    }
}

// Сохранение изменений студента
async function saveStudentChanges() {
    try {
        const studentId = document.getElementById('editStudentId').value;
        const updateData = {
            first_name: document.getElementById('editFirstName').value,
            last_name: document.getElementById('editLastName').value,
            email: document.getElementById('editEmail').value,
            phone: document.getElementById('editPhone').value || null,
            course: parseInt(document.getElementById('editCourse').value),
            faculty_id: parseInt(document.getElementById('editFaculty').value),
            notes: document.getElementById('editNotes').value || null
        };

        const response = await fetch(`${API_BASE_URL}/students/${studentId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updateData)
        });

        if (!response.ok) throw new Error('Ошибка при обновлении');

        // Закрываем модальное окно и обновляем данные
        closeModal();
        loadStudents();
        showNotification('Студент успешно обновлен!', 'success');

    } catch (error) {
        alert(`Ошибка: ${error.message}`);
    }
}

// Удаление студента
async function deleteStudent(studentId) {
    if (!confirm('Вы уверены, что хотите удалить этого студента?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/students/${studentId}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Ошибка при удалении');

        // Удаляем карточку студента из DOM
        document.querySelector(`.student-card[data-id="${studentId}"]`)?.remove();
        showNotification('Студент успешно удален!', 'success');
        
        // Обновляем статистику
        loadStats();

    } catch (error) {
        alert(`Ошибка: ${error.message}`);
    }
}

// ====================
// РАБОТА С ФАКУЛЬТЕТАМИ
// ====================

// Загрузка факультетов
async function loadFaculties() {
    try {
        const response = await fetch(`${API_BASE_URL}/faculties/`);
        if (!response.ok) throw new Error('Ошибка при загрузке факультетов');
        
        faculties = await response.json();
        displayFaculties(faculties);
        updateFacultyFilters();

    } catch (error) {
        document.getElementById('facultiesList').innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-triangle"></i>
                ${error.message}
            </div>
        `;
    }
}

// Отображение факультетов
function displayFaculties(facultiesList) {
    const container = document.getElementById('facultiesList');
    
    if (!facultiesList || facultiesList.length === 0) {
        container.innerHTML = '<div class="info">Факультеты не найдены</div>';
        return;
    }

    let html = '';
    facultiesList.forEach(faculty => {
        html += `
            <div class="faculty-card">
                <div class="faculty-name">
                    <i class="fas fa-graduation-cap"></i>
                    ${faculty.name}
                </div>
                <div class="faculty-description">
                    ${faculty.description || 'Описание отсутствует'}
                </div>
                <div class="student-count">
                    <i class="fas fa-users"></i>
                    Студентов: ${faculty.student_count || 0}
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// Обновление фильтров с факультетами
function updateFacultyFilters() {
    const facultyFilter = document.getElementById('facultyFilter');
    const facultySelect = document.getElementById('faculty');
    
    // Очищаем опции (кроме первой)
    while (facultyFilter.options.length > 1) facultyFilter.remove(1);
    while (facultySelect.options.length > 1) facultySelect.remove(1);
    
    // Добавляем факультеты
    faculties.forEach(faculty => {
        const option1 = new Option(faculty.name, faculty.id);
        const option2 = new Option(faculty.name, faculty.id);
        facultyFilter.add(option1);
        facultySelect.add(option2);
    });
}

// ====================
// СТАТИСТИКА
// ====================

// Загрузка статистики
async function loadStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/stats/`);
        if (!response.ok) throw new Error('Ошибка при загрузке статистики');
        
        const stats = await response.json();
        displayStats(stats);

    } catch (error) {
        document.getElementById('statsContent').innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-triangle"></i>
                ${error.message}
            </div>
        `;
    }
}

// Отображение статистики
function displayStats(stats) {
    const container = document.getElementById('statsContent');
    
    let html = `
        <div class="stats-grid">
            <div class="stat-card">
                <i class="fas fa-users fa-2x"></i>
                <div class="stat-value">${stats.total_students}</div>
                <div class="stat-label">Всего студентов</div>
            </div>
    `;

    // Добавляем статистику по факультетам
    stats.faculty_stats.forEach(faculty => {
        html += `
            <div class="stat-card" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
                <i class="fas fa-graduation-cap fa-2x"></i>
                <div class="stat-value">${faculty.student_count}</div>
                <div class="stat-label">${faculty.faculty_name}</div>
            </div>
        `;
    });

    html += `</div>`;
    container.innerHTML = html;
}

// ====================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ====================

// Дебаунс для поиска
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Закрытие модального окна
function closeModal() {
    document.getElementById('editModal').style.display = 'none';
}

// Показ уведомлений
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        ${message}
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'success' ? '#10b981' : '#3b82f6'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Добавляем анимации для уведомлений
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);
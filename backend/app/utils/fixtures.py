"""
Database Fixtures Utility

Responsibilities:
1. Load initial sample data for development/testing
2. Create default admin/user accounts
3. Generate realistic test cases for AI models
"""

from faker import Faker
from werkzeug.security import generate_password_hash
from app import db
from app.models import (
    Student,
    Teacher,
    Hod,
    Counselor,
    Admin,
    Course,
    RiskAssessment
)

fake = Faker()

def load_sample_data():
    """Main function to load all sample data"""
    try:
        print("🗃️  Loading sample data...")
        
        # Clear existing data (optional)
        db.drop_all()
        db.create_all()
        
        # Create essential records
        admin = create_admin()
        hod = create_hod()
        counselor = create_counselor()
        teachers = create_teachers(5)
        courses = create_courses(3)
        students = create_students(20, courses)
        
        # Generate risk assessments
        create_risk_assessments(students)
        
        db.session.commit()
        print("✅ Sample data loaded successfully")
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error loading sample data: {str(e)}")
        raise

# --------------------------------------------------
# Entity Creation Helpers
# --------------------------------------------------

def create_admin():
    """Create default admin account"""
    admin = Admin(
        email="admin@edushield.edu",
        password=generate_password_hash("Admin@123"),
        full_name="System Administrator",
        role="superadmin"
    )
    db.session.add(admin)
    return admin

def create_hod():
    """Create sample HOD account"""
    hod = Hod(
        email="hod@edushield.edu",
        password=generate_password_hash("Hod@123"),
        full_name=fake.name(),
        department="Computer Science"
    )
    db.session.add(hod)
    return hod

def create_counselor():
    """Create sample counselor account"""
    counselor = Counselor(
        email="counselor@edushield.edu",
        password=generate_password_hash("Counselor@123"),
        full_name=fake.name(),
        specialization="Student Mental Health"
    )
    db.session.add(counselor)
    return counselor

def create_teachers(count=5):
    """Generate multiple teacher records"""
    teachers = []
    for _ in range(count):
        teacher = Teacher(
            email=fake.unique.email(),
            password=generate_password_hash("Teacher@123"),
            full_name=fake.name(),
            subject=fake.random_element([
                "Mathematics",
                "Physics",
                "Computer Science",
                "Literature"
            ]),
            qualification=fake.random_element([
                "PhD",
                "Masters",
                "Bachelors"
            ])
        )
        db.session.add(teacher)
        teachers.append(teacher)
    return teachers

def create_courses(count=3):
    """Generate sample courses"""
    courses = []
    for _ in range(count):
        course = Course(
            code=fake.unique.bothify("??###"),
            name=fake.catch_phrase(),
            credit_hours=fake.random_int(1, 4)
        )
        db.session.add(course)
        courses.append(course)
    return courses

def create_students(count=20, courses=None):
    """Generate realistic student records"""
    students = []
    for _ in range(count):
        student = Student(
            student_id=fake.unique.bothify("STU####"),
            email=fake.unique.email(),
            password=generate_password_hash("Student@123"),
            full_name=fake.name(),
            gender=fake.random_element(["M", "F", "O"]),
            enrollment_date=fake.date_this_decade(),
            gpa=round(fake.random.uniform(2.0, 4.0), 2),
            attendance=round(fake.random.uniform(60.0, 100.0), 2)
        )
        
        # Enroll in random courses
        if courses:
            student.courses = fake.random_elements(
                elements=courses,
                unique=True,
                length=fake.random_int(1, len(courses)))
                 
        db.session.add(student)
        students.append(student)
    return students

def create_risk_assessments(students):
    """Generate risk assessment records"""
    for student in students:
        assessment = RiskAssessment(
            student_id=student.id,
            risk_score=round(fake.random.uniform(0.0, 1.0), 2),
            risk_factors=fake.random_elements(
                elements=[
                    "Low Attendance",
                    "Falling Grades",
                    "Behavioral Issues",
                    "Financial Problems",
                    "Family Issues"
                ],
                length=fake.random_int(0, 3)),
            last_updated=fake.date_this_year()
        )
        db.session.add(assessment)

# --------------------------------------------------
# CLI Integration
# --------------------------------------------------
def init_app(app):
    @app.cli.command('load-fixtures')
    def load_fixtures_command():
        with app.app_context():
            load_sample_data()
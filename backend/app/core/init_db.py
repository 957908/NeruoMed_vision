from sqlalchemy.orm import Session
from backend.app.core.database import Base, engine
from backend.app.models.user import User
from backend.app.core.security import get_password_hash

def init_db(db: Session) -> None:
    """
    Initializes the database by creating tables and seeding an admin user.
    """
    # Create all tables defined in models
    Base.metadata.create_all(bind=engine)
    
    # Check if admin user exists, if not create one
    admin = db.query(User).filter(User.email == "admin@neuromed.local").first()
    if not admin:
        admin_user = User(
            email="admin@neuromed.local",
            hashed_password=get_password_hash("admin123"),
            full_name="NeuroMed Administrator",
            role="admin",
            is_active=True
        )
        db.add(admin_user)
        db.commit()
        print("Database seeded: default admin account (admin@neuromed.local / admin123) created.")
    else:
        print("Database already initialized and seeded.")

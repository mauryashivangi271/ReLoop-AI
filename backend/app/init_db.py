
from app.database import Base, engine
from app.models.user import User
from app.models.product import Product

Base.metadata.create_all(bind=engine)

print("ReLoop AI database created successfully!")


from fastapi import FastAPI
from app.routes.auth import router as auth_router
from app.routes.products import router as product_router

app = FastAPI(
    title="ReLoop AI",
    description="Intelligent ReCommerce Marketplace",
    version="1.0.0"
)

app.include_router(auth_router)
app.include_router(product_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to ReLoop AI",
        "status": "Backend is running"
    }

@app.get("/health")
def health():
    return {"status": "healthy"}

from fastapi.staticfiles import StaticFiles
from app.routes.upload import router as upload_router, UPLOAD_DIR
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
app.include_router(upload_router)

from app.routes.orders import router as orders_router, Order
from app.database import Base, engine
Base.metadata.create_all(bind=engine)
app.include_router(orders_router)

from app.routes.intelligence import router as intelligence_router
app.include_router(intelligence_router)

from app.routes.workspace import router as workspace_router, Deal
from app.database import Base, engine
Base.metadata.create_all(bind=engine)
app.include_router(workspace_router)

from app.routes.account import router as account_router
app.include_router(account_router)

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
import uuid

# Configuration
SECRET_KEY = "your-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

app = FastAPI(title="Product Site API")

# CORS middleware for Vue frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# In-memory database (replace with actual DB in production)
users_db = {}
products_db = {}

# Pydantic models
class UserCreate(BaseModel):
    username: str
    password: str
    email: str

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class ProductCreate(BaseModel):
    title: str
    description: str
    price: float
    image_url: str
    latitude: float
    longitude: float
    details: Optional[str] = ""

class Product(ProductCreate):
    id: str
    created_at: datetime

class ProductList(BaseModel):
    products: List[Product]
    total: int

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(lambda: None)):
    # Simplified for demo - implement proper token extraction
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return username
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Auth endpoints
@app.post("/api/auth/register", response_model=dict)
async def register(user: UserCreate):
    if user.username in users_db:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    users_db[user.username] = {
        "username": user.username,
        "password": get_password_hash(user.password),
        "email": user.email
    }
    return {"message": "User registered successfully"}

@app.post("/api/auth/login", response_model=Token)
async def login(user: UserLogin):
    if user.username not in users_db:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    db_user = users_db[user.username]
    if not verify_password(user.password, db_user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username},
        expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

# Product endpoints
@app.post("/api/products", response_model=Product)
async def create_product(product: ProductCreate, current_user: str = Depends(get_current_user)):
    product_id = str(uuid.uuid4())
    new_product = Product(
        id=product_id,
        **product.dict(),
        created_at=datetime.utcnow()
    )
    products_db[product_id] = new_product
    return new_product

@app.get("/api/products", response_model=ProductList)
async def get_products():
    products = list(products_db.values())
    return {"products": products, "total": len(products)}

@app.get("/api/products/{product_id}", response_model=Product)
async def get_product(product_id: str):
    if product_id not in products_db:
        raise HTTPException(status_code=404, detail="Product not found")
    return products_db[product_id]

# Initialize with some sample data
@app.on_event("startup")
async def startup_event():
    sample_products = [
        Product(
            id=str(uuid.uuid4()),
            title="Wireless Bluetooth Headphones",
            description="High-quality wireless headphones with noise cancellation",
            price=299.99,
            image_url="https://via.placeholder.com/400x400?text=Headphones",
            latitude=39.9042,
            longitude=116.4074,
            details="Premium sound quality with 30-hour battery life. Comfortable over-ear design.",
            created_at=datetime.utcnow()
        ),
        Product(
            id=str(uuid.uuid4()),
            title="Smart Watch Pro",
            description="Advanced fitness tracking and notifications",
            price=599.99,
            image_url="https://via.placeholder.com/400x400?text=SmartWatch",
            latitude=39.9142,
            longitude=116.4174,
            details="Water-resistant, heart rate monitor, GPS tracking, and 7-day battery life.",
            created_at=datetime.utcnow()
        ),
        Product(
            id=str(uuid.uuid4()),
            title="Portable Power Bank",
            description="20000mAh fast charging power bank",
            price=89.99,
            image_url="https://via.placeholder.com/400x400?text=PowerBank",
            latitude=39.8942,
            longitude=116.3974,
            details="Charge multiple devices simultaneously. LED display shows remaining power.",
            created_at=datetime.utcnow()
        )
    ]
    
    for product in sample_products:
        products_db[product.id] = product

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

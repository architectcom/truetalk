# Product Site - Full Stack Application

A full-stack web application with FastAPI backend and Vue 3 + Element Plus frontend, featuring JWT authentication, product listings, map integration with AMap (高德地图), and Taobao-style product detail pages.

## Features

- **JWT Authentication**: User registration, login, and token-based authentication
- **Product Listing**: Display products in a grid layout on the homepage
- **AMap Integration**: Interactive map showing product locations with clickable markers
- **Product Detail Page**: Taobao-style detailed product view with images, specifications, and location map
- **Responsive Design**: Works on desktop and mobile devices

## Project Structure

```
/workspace
├── backend/
│   ├── main.py              # FastAPI application
│   └── requirements.txt     # Python dependencies
└── frontend/
    ├── src/
    │   ├── api/             # API client
    │   ├── router/          # Vue Router configuration
    │   ├── store/           # Pinia state management
    │   ├── views/           # Page components
    │   ├── App.vue          # Root component
    │   └── main.js          # Application entry
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
```bash
cd /workspace/backend
```

2. Create a virtual environment and install dependencies:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

3. Run the FastAPI server:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`
API documentation at `http://localhost:8000/docs`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd /workspace/frontend
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## Configuration

### AMap (高德地图) Configuration

Before using the map features, you need to:

1. Register for an AMap API key at [https://console.amap.com/](https://console.amap.com/)
2. Replace `YOUR_AMAP_KEY_HERE` in the following files:
   - `frontend/src/views/HomeView.vue`
   - `frontend/src/views/ProductDetailView.vue`

Example:
```javascript
script.src = 'https://webapi.amap.com/maps?v=2.0&key=YOUR_ACTUAL_KEY'
```

### JWT Secret Key

For production, change the `SECRET_KEY` in `backend/main.py`:
```python
SECRET_KEY = "your-production-secret-key"
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login and get JWT token

### Products
- `GET /api/products` - Get all products
- `GET /api/products/{id}` - Get product by ID
- `POST /api/products` - Create a new product (requires authentication)

## Usage Flow

1. **Register/Login**: Create an account or login
2. **Browse Products**: View products on the homepage list or map
3. **View Details**: Click any product card or map marker to see details
4. **Navigate**: Use the header navigation to move between pages

## Tech Stack

### Backend
- FastAPI
- Pydantic
- Python-JOSE (JWT)
- Passlib (password hashing)
- Uvicorn (ASGI server)

### Frontend
- Vue 3 (Composition API)
- Vue Router
- Pinia (state management)
- Element Plus (UI components)
- Axios (HTTP client)
- AMap (map integration)
- Vite (build tool)

## Sample Data

The backend initializes with 3 sample products located in Beijing area when it starts.

## Notes

- This is a demo application using in-memory storage. For production, replace with a proper database.
- CORS is configured to allow requests from `http://localhost:5173` and `http://localhost:3000`.
- The map integration requires a valid AMap API key to function properly.

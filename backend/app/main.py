import socket
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError
from app.config import get_settings
from app.routers import admin, attendance, auth, community, public, uploads

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description='Backend API for NAMITRA — Prof. Namita Tiwari Academic Universe',
    version='0.2.0',
)


@app.exception_handler(socket.gaierror)
@app.exception_handler(OperationalError)
async def db_network_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=503,
        content={
            'detail': 'Database is temporarily unreachable (DNS/network error). Please check your internet connection and try again.',
        },
    )

cors_origins = [o.strip().rstrip('/') for o in settings.frontend_url.split(',') if o.strip()]
if 'http://localhost:5173' not in cors_origins:
    cors_origins.append('http://localhost:5173')

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(auth.router)
app.include_router(public.router)
app.include_router(admin.router)
app.include_router(community.router)
app.include_router(uploads.router)
app.include_router(attendance.router)


@app.get('/api/health')
async def health_check():
    return {
        'status': 'ok',
        'service': settings.app_name,
        'database_configured': bool(settings.database_url),
        'brevo_configured': bool(settings.brevo_api_key),
        'cloudinary_configured': bool(
            settings.cloudinary_cloud_name
            and settings.cloudinary_api_key
            and settings.cloudinary_api_secret
        ),
    }

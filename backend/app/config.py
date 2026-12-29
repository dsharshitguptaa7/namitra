from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = 'NAMITRA API'
    app_env: str = 'development'
    frontend_url: str = 'http://localhost:5173'
    secret_key: str = 'dev-secret-change-in-production'

    # Neon PostgreSQL connection string (postgresql+asyncpg://...)
    database_url: str = ''

    # Brevo Transactional Email API
    brevo_api_key: str = ''
    brevo_sender_email: str = 'noreply@namitra.edu'
    brevo_sender_name: str = 'NAMITRA - Prof. Namita Tiwari'

    # Cloudinary Signed Upload
    cloudinary_cloud_name: str = ''
    cloudinary_api_key: str = ''
    cloudinary_api_secret: str = ''

    model_config = SettingsConfigDict(
        env_file='.env',
        env_file_encoding='utf-8',
        extra='ignore',
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()

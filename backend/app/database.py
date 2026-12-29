from collections.abc import AsyncGenerator
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase
from app.config import get_settings

settings = get_settings()


def _normalize_async_database_url(raw_url: str) -> str:
    """Normalize Neon/Postgres URLs to use asyncpg cleanly across OSes."""
    if not raw_url:
        return ''
    url = raw_url.strip()
    if url.startswith('postgres://'):
        url = 'postgresql+asyncpg://' + url[len('postgres://'):]
    elif url.startswith('postgresql://'):
        url = 'postgresql+asyncpg://' + url[len('postgresql://'):]
    elif url.startswith('postgresql+psycopg://'):
        url = 'postgresql+asyncpg://' + url[len('postgresql+psycopg://'):]

    parsed = urlparse(url)
    query = parse_qs(parsed.query, keep_blank_values=True)
    # asyncpg uses ssl=require instead of sslmode=require and does not accept channel_binding
    if 'sslmode' in query:
        sslmode = query.pop('sslmode')[0]
        if sslmode in ('require', 'verify-ca', 'verify-full'):
            query['ssl'] = ['require']
    query.pop('channel_binding', None)

    new_query = urlencode({k: v[0] for k, v in query.items()})
    return urlunparse(parsed._replace(query=new_query))


class Base(DeclarativeBase):
    pass


normalized_url = _normalize_async_database_url(settings.database_url)

engine = (
    create_async_engine(
        normalized_url,
        echo=settings.app_env == 'development',
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=5,
        max_overflow=10,
        connect_args={'timeout': 15},
    )
    if normalized_url
    else None
)

AsyncSessionLocal = (
    async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    if engine is not None
    else None
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    if AsyncSessionLocal is None:
        raise RuntimeError('DATABASE_URL is not configured. Add your Neon PostgreSQL URL to backend/.env')
    async with AsyncSessionLocal() as session:
        yield session

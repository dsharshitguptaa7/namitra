from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.core import Invite, User
from app.schemas import AcceptInviteRequest, LoginRequest, TokenResponse, UserOut
from app.services.auth import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix='/api/auth', tags=['Authentication'])


@router.post('/login', response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    user = await db.scalar(select(User).where(User.email == payload.email.lower(), User.is_active.is_(True)))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid email or password')

    token = create_access_token(user.id, user.role, user.email)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.get('/me', response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.get('/invites/{token}')
async def check_invite(token: str, db: AsyncSession = Depends(get_db)):
    invite = await db.scalar(select(Invite).where(Invite.token == token))
    if not invite or invite.accepted_at is not None or invite.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Invite is invalid or expired')
    return {
        'email': invite.email,
        'full_name': invite.full_name,
        'role': invite.role,
        'batch_id': invite.batch_id,
    }


@router.post('/accept-invite', response_model=TokenResponse)
async def accept_invite(payload: AcceptInviteRequest, db: AsyncSession = Depends(get_db)):
    invite = await db.scalar(select(Invite).where(Invite.token == payload.token))
    if not invite or invite.accepted_at is not None or invite.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Invite is invalid or expired')

    existing = await db.scalar(select(User).where(User.email == invite.email.lower()))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail='Account already exists for this email')

    user = User(
        email=invite.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name or invite.full_name,
        role=invite.role,
        batch_id=invite.batch_id,
        bio=payload.bio,
        consent_public=payload.consent_public,
    )
    db.add(user)
    invite.accepted_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(user.id, user.role, user.email)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))

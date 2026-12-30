from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.config import get_settings
from app.database import get_db
from app.models.core import Invite, User
from app.schemas import AcceptInviteRequest, LoginRequest, TokenResponse, UserOut
from app.services.auth import (
    create_access_token,
    create_password_reset_token,
    get_current_user,
    hash_password,
    verify_password,
    verify_password_reset_token,
)
from app.services.email import send_transactional_email

router = APIRouter(prefix='/api/auth', tags=['Authentication'])


@router.post('/login', response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    user = await db.scalar(select(User).where(User.email == payload.email.lower(), User.is_active.is_(True)))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid email or password')

    token = create_access_token(user.id, user.role, user.email)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str
    new_password: str


@router.post('/forgot-password')
async def forgot_password(payload: ForgotPasswordIn, db: AsyncSession = Depends(get_db)):
    user = await db.scalar(select(User).where(User.email == payload.email.lower(), User.is_active.is_(True)))
    if user:
        settings = get_settings()
        reset_token = create_password_reset_token(user.id, user.email)
        reset_link = f"{settings.frontend_url.rstrip('/')}/portal?reset_token={reset_token}"
        html = f"""
        <div style="font-family:Georgia,serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#14213D;margin-bottom:8px;">NAMITRA Password Reset</h2>
          <p>Hello {user.full_name},</p>
          <p>We received a request to reset your NAMITRA portal password. Click below to set a new password (valid for 30 minutes):</p>
          <p style="margin:24px 0;">
            <a href="{reset_link}" style="background:#14213D;color:#FAF7F2;padding:12px 20px;text-decoration:none;border-radius:6px;font-weight:bold;">
              Reset Password
            </a>
          </p>
          <p style="font-size:12px;color:#64748B;">Or copy this link: {reset_link}</p>
        </div>
        """
        await send_transactional_email(
            to_email=user.email,
            to_name=user.full_name,
            subject='Reset Your NAMITRA Portal Password',
            html_content=html,
        )
    return {'sent': True, 'message': 'If an account exists for that email, a reset link has been sent.'}


@router.post('/reset-password')
async def reset_password(payload: ResetPasswordIn, db: AsyncSession = Depends(get_db)):
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail='Password must be at least 6 characters')
    user_id, email = verify_password_reset_token(payload.token)
    user = await db.scalar(select(User).where(User.id == user_id, User.email == email, User.is_active.is_(True)))
    if not user:
        raise HTTPException(status_code=404, detail='Account not found')
    user.password_hash = hash_password(payload.new_password)
    await db.commit()
    return {'reset': True}


@router.get('/me', response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


class AccountUpdateIn(BaseModel):
    current_password: str
    new_email: EmailStr | None = None
    new_password: str | None = None


@router.patch('/account', response_model=TokenResponse)
async def update_account_credentials(
    payload: AccountUpdateIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Current password is incorrect')

    if payload.new_email:
        normalized_email = payload.new_email.lower().strip()
        if normalized_email != current_user.email:
            existing = await db.scalar(select(User).where(User.email == normalized_email))
            if existing:
                raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail='This email is already in use')
            current_user.email = normalized_email

    if payload.new_password:
        if len(payload.new_password) < 6:
            raise HTTPException(status_code=400, detail='New password must be at least 6 characters')
        current_user.password_hash = hash_password(payload.new_password)

    await db.commit()
    await db.refresh(current_user)
    token = create_access_token(current_user.id, current_user.role, current_user.email)
    return TokenResponse(access_token=token, user=UserOut.model_validate(current_user))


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

import hashlib
import time
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from app.config import get_settings
from app.models.core import User
from app.services.auth import get_current_user

router = APIRouter(prefix='/api/uploads', tags=['Cloudinary Uploads'])

ADMIN_ONLY_FOLDERS = {'portraits', 'notes', 'initiatives'}
ALL_ALLOWED_FOLDERS = {'portraits', 'notes', 'initiatives', 'presentations'}


class SignUploadRequest(BaseModel):
    folder: Literal['portraits', 'notes', 'initiatives', 'presentations']
    resource_type: Literal['image', 'raw', 'auto'] = 'auto'


@router.post('/sign')
async def sign_cloudinary_upload(
    payload: SignUploadRequest,
    current_user: User = Depends(get_current_user),
):
    settings = get_settings()
    if not (
        settings.cloudinary_cloud_name
        and settings.cloudinary_api_key
        and settings.cloudinary_api_secret
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Cloudinary is not configured on the server.',
        )

    if payload.folder in ADMIN_ONLY_FOLDERS and current_user.role != 'admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Only Faculty Admin can upload to this folder.',
        )

    if payload.folder not in ALL_ALLOWED_FOLDERS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Invalid folder')

    timestamp = int(time.time())
    full_folder = f'namitra/{payload.folder}'

    # Cloudinary signature: alphabetically sorted params + api_secret
    params_to_sign = f'folder={full_folder}&timestamp={timestamp}{settings.cloudinary_api_secret}'
    signature = hashlib.sha1(params_to_sign.encode('utf-8')).hexdigest()

    return {
        'cloud_name': settings.cloudinary_cloud_name,
        'api_key': settings.cloudinary_api_key,
        'timestamp': timestamp,
        'signature': signature,
        'folder': full_folder,
        'resource_type': payload.resource_type,
    }

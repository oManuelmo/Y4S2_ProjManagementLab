from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile
import asyncpg
from datetime import date
from database import get_db
from routers.auth import UserService
from pydantic import BaseModel, EmailStr
from typing import Optional, Union
import asyncpg
from routers.auth import UserService
from fastapi import HTTPException, Depends, status

router = APIRouter(prefix="/users", tags=["users"])

class UserProfileResponse(BaseModel):
    id: int
    name: str
    email: str
    phone_number: str
    location: Optional[str] = None
    registered_date: Optional[str] = None
    user_kind: str
    photo: Optional[str] = None

class PublicUserProfileResponse(BaseModel):
    id: int
    name: str
    location: Optional[str] = None
    registered_date: Optional[str] = None
    user_kind: str

class UserUpdateRequest(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None

class BreederProfileDetailResponse(BaseModel):
    id: int
    name: str
    email: str
    phone_number: str
    description: Optional[str] = None
    website: Optional[str] = None
    instagram: Optional[str] = None
    facebook: Optional[str] = None
    whatsapp: Optional[str] = None
    location: Optional[str] = None
    certification_status: Optional[str] = None
    certification_score: Optional[int] = None
    completed_adoptions: int = 0
    active_litters: int = 0
    user_kind: str

@router.get("/profile", response_model=UserProfileResponse)
async def get_current_user_profile(
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    """Get the current authenticated user's profile"""
    user = await conn.fetchrow(
        '''
        SELECT 
            u.id,
            u.name,
            u.email,
            u.phone_number,
            u.registered_date,
                        u.photo,
            COALESCE(CONCAT_WS(', ', a.district, a.city), 'Location unavailable') AS location
        FROM "user" u
        LEFT JOIN address a ON a.id = u.address_id
        WHERE u.id = $1
        ''',
        user_id
    )
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_kind = await UserService.get_user_kind(conn, user_id)
    
    return UserProfileResponse(
        id=user['id'],
        name=user['name'],
        email=user['email'],
        phone_number=user['phone_number'],
        location=user['location'],
        registered_date=str(user['registered_date']) if user['registered_date'] else None,
            photo=user['photo'],
        user_kind=user_kind
    )

@router.get("/{user_id}/profile", response_model=Union[UserProfileResponse, PublicUserProfileResponse])
async def get_user_profile(
    user_id: int,
    requester_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    """Get a user's profile by ID"""
    user = await conn.fetchrow(
        '''
        SELECT 
            u.id,
            u.name,
            u.email,
            u.phone_number,
            u.registered_date,
            u.photo,
            COALESCE(CONCAT_WS(', ', a.district, a.city), 'Location unavailable') AS location
        FROM "user" u
        LEFT JOIN address a ON a.id = u.address_id
        WHERE u.id = $1
        ''',
        user_id
    )

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user_kind = await UserService.get_user_kind(conn, user_id)

    if requester_id != user_id:
        return PublicUserProfileResponse(
            id=user['id'],
            name=user['name'],
            location=user['location'],
            registered_date=str(user['registered_date']) if user['registered_date'] else None,
            user_kind=user_kind
        )

    return UserProfileResponse(
        id=user['id'],
        name=user['name'],
        email=user['email'],
        phone_number=user['phone_number'],
        location=user['location'],
        registered_date=str(user['registered_date']) if user['registered_date'] else None,
        photo=user['photo'],
        user_kind=user_kind
    )

@router.get("/me/breeder", response_model=BreederProfileDetailResponse)
async def get_current_user_breeder_profile(
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    """Get the current user's breeder profile (if they are a breeder)"""
    breeder = await conn.fetchrow(
        '''
        SELECT
            b.id,
            b.description,
            b.website,
            b.instagram,
            b.facebook,
            b.whatsapp,
            u.name,
            u.email,
            u.phone_number,
            COALESCE(CONCAT_WS(', ', a.district, a.city), 'Location unavailable') AS location,
            c.status AS certification_status,
            c.score AS certification_score,
            COALESCE((
                SELECT COUNT(*)
                FROM adoption ad
                                JOIN pet p ON p.id = ad.pet_id
                                JOIN litter l ON l.id = p.litter_id
                WHERE l.breeder_id = b.id
                  AND ad.status = 'COMPLETED'
            ), 0) AS completed_adoptions,
            COALESCE((
                SELECT COUNT(*)
                FROM litter l
                WHERE l.breeder_id = b.id
                  AND l.status = 'AVAILABLE'
            ), 0) AS active_litters
        FROM breeder b
        JOIN "user" u ON u.id = b.id
        LEFT JOIN address a ON a.id = u.address_id
        LEFT JOIN certification c ON c.breeder_id = b.id
        WHERE b.id = $1
        ''',
        user_id
    )
    
    if not breeder:
        raise HTTPException(status_code=404, detail="Breeder profile not found")
    
    return BreederProfileDetailResponse(
        id=breeder['id'],
        name=breeder['name'],
        email=breeder['email'],
        phone_number=breeder['phone_number'],
        description=breeder['description'],
        website=breeder['website'],
        instagram=breeder['instagram'],
        facebook=breeder['facebook'],
        whatsapp=breeder['whatsapp'],
        location=breeder['location'],
        certification_status=breeder['certification_status'],
        certification_score=breeder['certification_score'],
        completed_adoptions=breeder['completed_adoptions'],
        active_litters=breeder['active_litters'],
        user_kind='breeder'
    )

@router.get("/{user_id}/breeder", response_model=BreederProfileDetailResponse)
async def get_user_breeder_profile(
    user_id: int,
    conn: asyncpg.Connection = Depends(get_db)
):
    """Get any user's breeder profile by user ID"""
    breeder = await conn.fetchrow(
        '''
        SELECT
            b.id,
            b.description,
            b.website,
            b.instagram,
            b.facebook,
            b.whatsapp,
            u.name,
            u.email,
            u.phone_number,
            COALESCE(CONCAT_WS(', ', a.district, a.city), 'Location unavailable') AS location,
            c.status AS certification_status,
            c.score AS certification_score,
            COALESCE((
                SELECT COUNT(*)
                FROM adoption ad
                                JOIN pet p ON p.id = ad.pet_id
                                JOIN litter l ON l.id = p.litter_id
                WHERE l.breeder_id = b.id
                  AND ad.status = 'COMPLETED'
            ), 0) AS completed_adoptions,
            COALESCE((
                SELECT COUNT(*)
                FROM litter l
                WHERE l.breeder_id = b.id
                  AND l.status = 'AVAILABLE'
            ), 0) AS active_litters
        FROM breeder b
        JOIN "user" u ON u.id = b.id
        LEFT JOIN address a ON a.id = u.address_id
        LEFT JOIN certification c ON c.breeder_id = b.id
        WHERE b.id = $1
        ''',
        user_id
    )
    
    if not breeder:
        raise HTTPException(status_code=404, detail="Breeder profile not found")
    
    return BreederProfileDetailResponse(
        id=breeder['id'],
        name=breeder['name'],
        email=breeder['email'],
        phone_number=breeder['phone_number'],
        description=breeder['description'],
        website=breeder['website'],
        instagram=breeder['instagram'],
        facebook=breeder['facebook'],
        whatsapp=breeder['whatsapp'],
        location=breeder['location'],
        certification_status=breeder['certification_status'],
        certification_score=breeder['certification_score'],
        completed_adoptions=breeder['completed_adoptions'],
        active_litters=breeder['active_litters'],
        user_kind='breeder'
    )

@router.put("/profile", status_code=status.HTTP_200_OK)
async def update_user_profile(
    update_data: UserUpdateRequest,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    """Update the current user's profile"""
    # Check if user exists
    user = await conn.fetchrow('SELECT id FROM "user" WHERE id = $1', user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Validate email uniqueness if updating email
    if update_data.email:
        existing = await conn.fetchrow(
            'SELECT id FROM "user" WHERE email = $1 AND id != $2',
            update_data.email,
            user_id
        )
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
    
    # Validate phone uniqueness if updating phone
    if update_data.phone_number:
        existing = await conn.fetchrow(
            'SELECT id FROM "user" WHERE phone_number = $1 AND id != $2',
            update_data.phone_number,
            user_id
        )
        if existing:
            raise HTTPException(status_code=400, detail="Phone number already in use")
    
    # Build update query
    updates = []
    params = []
    param_count = 1
    
    if update_data.name:
        updates.append(f'name = ${param_count}')
        params.append(update_data.name)
        param_count += 1
    
    if update_data.email:
        updates.append(f'email = ${param_count}')
        params.append(update_data.email)
        param_count += 1
    
    if update_data.phone_number:
        updates.append(f'phone_number = ${param_count}')
        params.append(update_data.phone_number)
        param_count += 1
    
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    params.append(user_id)
    update_query = f'UPDATE "user" SET {", ".join(updates)} WHERE id = ${param_count}'
    
    await conn.execute(update_query, *params)
    
    return {"message": "Profile updated successfully"}


class FavoriteItem(BaseModel):
    litter_id: int
    name: str
    species: str
    breed: str
    status: Optional[str] = None
    age: str
    number_of_puppies: int


@router.get('/me/favorites', response_model=list[FavoriteItem])
async def get_my_favorites(
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    sql = '''
        SELECT
            f.litter_id AS litter_id,
            l.name,
            s.name AS species,
            r.name AS breed,
            l.status,
            l.birth_date,
            COALESCE(COUNT(p.id), 0) AS number_of_puppies
        FROM favorite f
        JOIN litter l ON l.id = f.litter_id
        JOIN race r ON r.id = l.race_id
        JOIN species s ON s.id = l.species_id
        LEFT JOIN pet p ON p.litter_id = l.id
        WHERE f.user_id = $1
        GROUP BY f.litter_id, l.name, s.name, r.name, l.status, l.birth_date
        ORDER BY MAX(f.created_at) DESC
    '''

    rows = await conn.fetch(sql, user_id)
    today = date.today()
    result = []
    for row in rows:
        birth_date = row['birth_date']
        age_months = (today.year - birth_date.year) * 12 + (today.month - birth_date.month)
        result.append(FavoriteItem(
            litter_id=row['litter_id'],
            name=row['name'],
            species=row['species'],
            breed=row['breed'],
            status=str(row['status']) if row['status'] is not None else None,
            age=f"{max(age_months,0)} meses",
            number_of_puppies=row['number_of_puppies']
        ))

    return result


@router.post('/me/favorites/{litter_id}', status_code=status.HTTP_201_CREATED)
async def add_favorite(
    litter_id: int,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    # Ensure litter exists
    exists = await conn.fetchval('SELECT 1 FROM litter WHERE id = $1', litter_id)
    if not exists:
        raise HTTPException(status_code=404, detail='Litter not found')

    await conn.execute('INSERT INTO favorite (user_id, litter_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', user_id, litter_id)
    return {'message': 'Added to favorites'}


@router.delete('/me/favorites/{litter_id}', status_code=status.HTTP_200_OK)
async def remove_favorite(
    litter_id: int,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    await conn.execute('DELETE FROM favorite WHERE user_id = $1 AND litter_id = $2', user_id, litter_id)
    return {'message': 'Removed from favorites'}

@router.post("/profile/photo", status_code=status.HTTP_200_OK)
async def upload_profile_photo(
    file: UploadFile = File(...),
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    """Upload or update user's profile photo"""
    # Validate file type
    if not file.content_type or not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Read file content
    content = await file.read()
    
    # Validate file size (max 5MB)
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be less than 5MB")
    
    # Create a data URL to store in database
    import base64
    data_url = f"data:{file.content_type};base64,{base64.b64encode(content).decode()}"
    
    # Update user photo
    await conn.execute(
        'UPDATE "user" SET photo = $1 WHERE id = $2',
        data_url,
        user_id
    )
    
    return {"message": "Photo uploaded successfully"}

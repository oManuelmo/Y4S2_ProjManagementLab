from fastapi import APIRouter, Depends, HTTPException, status
import asyncpg
from typing import List
from routers.auth import UserService
from database import get_db
from pydantic import BaseModel
import random
import string
from enum import StrEnum

router = APIRouter(prefix="/coupons", tags=["coupons"])

class CouponType(StrEnum):
    CONSULTA = "Consulta veterinária"
    RACAO = "Ração 3kg"
    BRINQUEDO = "Brinquedo"

class CouponResponse(BaseModel):
    id: int
    user_id: int
    type: str
    granted_date: str
    code: str
    used: bool

@router.get("/user/{user_id}", response_model=List[CouponResponse])
async def get_user_coupons(
    user_id: int,
    session_user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    session_user_kind = await UserService.get_user_kind(conn, session_user_id)
    if session_user_id != user_id and session_user_kind != 'admin':
        raise HTTPException(status_code=403, detail="Not authorized to access this user's coupons")

    rows = await conn.fetch(
        '''
        SELECT
            uc.id AS id,
            uc.user_id AS user_id,
            c.type AS type,
            uc.granted_date AS granted_date,
            uc.code AS code,
            uc.used AS used
        FROM user_coupon uc
        JOIN coupon c ON c.id = uc.coupon_id
        WHERE uc.user_id = $1
        ORDER BY uc.used DESC, uc.coupon_id ASC
        ''',
        user_id
    )
    return [
        CouponResponse(
            id=row['id'],
            user_id=row['user_id'],
            type=row['type'],
            granted_date=row['granted_date'].isoformat(),
            code=row['code'],
            used=row['used']
        ) for row in rows
    ]

class UseCouponRequest(BaseModel):
    code: str

@router.post("/use", status_code=status.HTTP_204_NO_CONTENT)
async def use_coupon(
    payload: UseCouponRequest,
    session_user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    code = payload.code.strip()
    session_user_kind = await UserService.get_user_kind(conn, session_user_id)
    if session_user_kind != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can mark coupons as used")

    result = await conn.execute(
        '''
        UPDATE user_coupon
        SET used = TRUE
        WHERE code = $1 AND used = FALSE
        ''',
        code
    )

    if result == "UPDATE 0":
        row = await conn.fetchrow('SELECT used FROM coupon WHERE code = $1', code)
        if not row:
            raise HTTPException(status_code=404, detail="Coupon not found")
        raise HTTPException(status_code=400, detail="Coupon already used")

def generate_random_code(length=10):
    letters = string.ascii_uppercase + string.digits
    return ''.join(random.choice(letters) for _ in range(length))

async def create_coupon(
    user_id: int,
    coupon_type: str,
    conn: asyncpg.Connection
) -> bool:
    code = generate_random_code(10)
    async with conn.transaction():
        while True:
            existing = await conn.fetchrow('SELECT 1 FROM user_coupon WHERE code = $1', code)
            if not existing:
                break
            code = generate_random_code(10)
        
        result = await conn.execute(
            '''
            INSERT INTO user_coupon (user_id, coupon_id, granted_date, code, used)
            VALUES ($1, (SELECT id FROM coupon WHERE type = $2), NOW(), $3, FALSE)
            ''',
            user_id,
            coupon_type,
            code
        )
    return result == "INSERT 1"

@router.get("/get/{code}", response_model=(CouponResponse))
async def get_coupon_by_code(
    code: str,
    session_user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
): 
    session_user_kind = await UserService.get_user_kind(conn, session_user_id)
    if session_user_kind != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can search coupons by code")

    result = await conn.fetchrow(
        '''
        SELECT
            uc.id AS id,
            uc.user_id AS user_id,
            c.type AS type,
            uc.granted_date AS granted_date,
            uc.code AS code,
            uc.used AS used
        FROM user_coupon uc
        JOIN coupon c ON c.id = uc.coupon_id
        WHERE uc.code = $1 AND used = FALSE
        ''',
        code
    )

    if not result:
        raise HTTPException(status_code=404, detail="Coupon not found")
    
    return CouponResponse(
        id=result['id'],
        user_id=result['user_id'],
        type=result['type'],
        granted_date=result['granted_date'].isoformat(),
        code=result['code'],
        used=result['used']
    )

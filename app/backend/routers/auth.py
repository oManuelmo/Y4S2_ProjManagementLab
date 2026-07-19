from fastapi import APIRouter, HTTPException, Depends, Response, status, Request, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
import asyncpg
import bcrypt
import jwt
import os
from datetime import datetime, timedelta, timezone

from schemas import UserCreate, UserResponse, UserLogin, UserLoginResponse
from database import get_db
from email_service import email_service

auth_router = APIRouter()

ACCESS_TOKEN_EXPIRY_SECONDS = 60 * 60 * 24 * 7 # 7 days

class UserService:
    @staticmethod
    async def get_user_by_email(conn: asyncpg.Connection, email: str):
        return await conn.fetchrow('SELECT * FROM "user" WHERE email = $1', email)

    @staticmethod
    async def get_user_by_phone_number(conn: asyncpg.Connection, phone_number: str):
        return await conn.fetchrow('SELECT * FROM "user" WHERE phone_number = $1', phone_number)

    @staticmethod
    async def get_user_kind(conn: asyncpg.Connection, user_id: int) -> str:
        if await conn.fetchval('SELECT 1 FROM "user" WHERE id = $1 AND admin = TRUE', user_id):
            return 'admin'
        if await conn.fetchval('SELECT 1 FROM breeder WHERE id = $1', user_id):
            return 'breeder'
        return 'user'

    @staticmethod
    def create_access_token(user_id: int, user_kind: str):
        payload = {
            "user_id": user_id,
            "user_kind": user_kind,
            "exp": int((datetime.now(timezone.utc) + timedelta(seconds=ACCESS_TOKEN_EXPIRY_SECONDS)).timestamp())
        }

        return jwt.encode(payload, os.getenv("JWT_SECRET"), algorithm=os.getenv("JWT_ALGORITHM"))

    @staticmethod
    def decode_token(token: str):
        try:
            return jwt.decode(token, os.getenv("JWT_SECRET"), algorithms=[os.getenv("JWT_ALGORITHM")])
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Token expired")
        except jwt.InvalidTokenError:
            raise HTTPException(status_code=401, detail="Invalid token")

    @staticmethod
    def get_user_id_from_token(request: Request, credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer(auto_error=False))):
        # Try Authorization header (Bearer) first, then fallback to cookie named 'auth'
        token = None
        if credentials:
            token = credentials.credentials
        else:
            token = request.cookies.get('auth')

        if not token:
            raise HTTPException(status_code=401, detail="Not Authenticated")

        decoded = UserService.decode_token(token)
        return decoded.get("user_id")

    @staticmethod
    async def create_user(conn: asyncpg.Connection, user: UserCreate):
        salt = bcrypt.gensalt()
        password_hash = bcrypt.hashpw(user.password.encode('utf-8'), salt).decode('utf-8')
        address_id = None
        
        async with conn.transaction():
            if user.address:
                address_id = await conn.fetchval(
                    """
                    INSERT INTO address (street, city, postal_code, district)
                    VALUES ($1, $2, $3, $4)
                    RETURNING id
                    """,
                    user.address.street, user.address.city, user.address.postal_code, user.address.district
                )
                
            await conn.execute(
                """
                INSERT INTO "user" (name, email, phone_number, password_hash, address_id, continente_id, registered_date)
                VALUES ($1, $2, $3, $4, $5, $6, CURRENT_DATE)
                """,
                user.name, user.email, user.phone_number, password_hash, address_id, user.continente_id
            )

    @staticmethod
    async def get_user(identifier: str, conn: asyncpg.Connection):
        return await conn.fetchrow('SELECT * FROM "user" WHERE email = $1 OR phone_number = $1', identifier)

@auth_router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(user: UserCreate, background_tasks: BackgroundTasks, conn: asyncpg.Connection = Depends(get_db)):
    if await UserService.get_user_by_email(conn, user.email) is not None:
        raise HTTPException(status_code=400, detail="Email already registered")

    if await UserService.get_user_by_phone_number(conn, user.phone_number) is not None:
        raise HTTPException(status_code=400, detail="Phone number already registered")

    await UserService.create_user(conn, user)
    
    welcome_subject = "Bem-vindo ao WannaPet!"
    welcome_body = f"""
    <!DOCTYPE html>
    <html lang="pt">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>WannaPet - Bem-vindo</title>
        <style>
            /* Reset styles */
            body, table, td, a {{ -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }}
            table, td {{ mso-table-lspace: 0pt; mso-table-rspace: 0pt; }}
            img {{ border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }}
            table {{ border-collapse: collapse !important; }}
            body {{ height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; }}
            
            /* Mobile styles */
            @media screen and (max-width: 600px) {{
                .email-container {{ width: 100% !important; margin: auto !important; }}
            }}
        </style>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f4f4f4; font-family: Arial, sans-serif;">
        <center style="width: 100%; background-color: #f4f4f4;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f4f4f4;">
                <tr>
                    <td align="center">
                        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" class="email-container" style="background-color: #ffffff; margin: auto;">
                            <!-- Header -->
                            <tr>
                                <td align="center" style="padding: 20px 0; background-color: #4CAF50;">
                                    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">WannaPet</h1>
                                </td>
                            </tr>
                            
                            <!-- Hero Image (Optional) -->
                            <tr>
                                <td align="center" style="padding: 20px;">
                                    <img src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Pets running" border="0" style="width: 100%; max-width: 560px; height: auto; border-radius: 8px; display: block;">
                                </td>
                            </tr>
                            
                            <!-- Main Body -->
                            <tr>
                                <td style="padding: 0 30px 20px 30px; color: #333333; line-height: 1.6; font-size: 16px;">
                                    <h2 style="color: #333333; font-size: 22px; margin-top: 0;">Bem-vindo ao WannaPet, {user.name}!</h2>
                                    <p style="margin: 0 0 15px 0;">Estamos muito felizes por te ter connosco.</p>
                                    <p style="margin: 0 0 25px 0;">Explora a nossa plataforma para encontrares o teu novo melhor amigo ou para acompanhares todas as novidades do mundo animal.</p>
                                    
                                    <!-- CTA Button -->
                                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                                        <tr>
                                            <td align="center" style="border-radius: 6px; background-color: #4CAF50;">
                                                <a href="#" style="font-size: 16px; font-family: Arial, sans-serif; color: #ffffff; text-decoration: none; border-radius: 6px; padding: 14px 30px; border: 1px solid #4CAF50; display: inline-block; font-weight: bold;">Começar a Explorar</a>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td align="center" style="padding: 20px; background-color: #eeeeee; color: #777777; font-size: 12px; line-height: 1.5;">
                                    <p style="margin: 0;">&copy; 2026 WannaPet. Todos os direitos reservados.</p>
                                    <p style="margin: 10px 0;">Recebeste este e-mail porque te registaste na nossa plataforma.</p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </center>
    </body>
    </html>
    """
    background_tasks.add_task(
        email_service.send_email, 
        to_email=user.email, 
        subject=welcome_subject, 
        body=welcome_body,
        is_html=True
    )
    
    return Response(status_code=status.HTTP_201_CREATED)

@auth_router.post("/login", response_model=UserLoginResponse)
async def login(login: UserLogin, conn: asyncpg.Connection = Depends(get_db)):
    user = await UserService.get_user(login.identifier, conn)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    #if not bcrypt.checkpw(login.password.encode('utf-8'), user['password_hash'].encode('utf-8')):
    #    raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_kind = await UserService.get_user_kind(conn, user['id'])
    token = UserService.create_access_token(user['id'], user_kind)
    
    response = JSONResponse(content=UserLoginResponse(
        id=user['id'],
        name=user['name'],
        user_kind=user_kind
    ).model_dump())
    response.set_cookie(
        key='auth',
        value=token,
        httponly=True,
        max_age=ACCESS_TOKEN_EXPIRY_SECONDS,
        samesite='None',
        secure=True
    )

    return response

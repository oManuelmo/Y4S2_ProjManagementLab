from __future__ import annotations

from datetime import datetime
from typing import Optional

import asyncpg
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from pydantic import BaseModel

from database import get_db
from routers.auth import UserService
from email_service import email_service

from .coupons import create_coupon, CouponType

router = APIRouter(prefix="/adoptions", tags=["adoptions"])


class AdoptionRequestCreate(BaseModel):
    pet_id: int


class AdoptionRequestItem(BaseModel):
    id: int
    pet_id: int
    pet_name: str
    litter_id: int
    litter_name: str
    species: str
    breed: str
    status: str
    requested_at: Optional[str] = None
    completion: Optional[str] = None
    breeder_id: int
    breeder_name: str


class BreederAdoptionRequestItem(BaseModel):
    id: int
    pet_id: int
    pet_name: str
    litter_id: int
    litter_name: str
    species: str
    breed: str
    requester_id: int
    requester_name: str
    requester_phone: str
    status: str
    requested_at: Optional[str] = None


async def _get_pet_or_404(conn: asyncpg.Connection, pet_id: int):
    pet = await conn.fetchrow(
        """
        SELECT
            p.id,
            p.name,
            p.status AS pet_status,
            l.id AS litter_id,
            l.name AS litter_name,
            l.breeder_id,
            l.status AS litter_status,
            r.name AS breed,
            s.name AS species,
            u.name AS breeder_name,
            u.email AS breeder_email
        FROM pet p
        JOIN litter l ON l.id = p.litter_id
        JOIN race r ON r.id = l.race_id
        JOIN species s ON s.id = l.species_id
        JOIN "user" u ON u.id = l.breeder_id
        WHERE p.id = $1
        """,
        pet_id,
    )
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")
    return pet


@router.get("/me/requests", response_model=list[AdoptionRequestItem])
async def get_my_adoption_requests(
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db),
):
    rows = await conn.fetch(
        """
        SELECT
            a.id,
            a.pet_id,
            a.status,
            a.requested_at,
            a.completion,
            p.name AS pet_name,
            l.id AS litter_id,
            l.name AS litter_name,
            s.name AS species,
            r.name AS breed,
            l.breeder_id,
            b.name AS breeder_name
        FROM adoption a
        JOIN pet p ON p.id = a.pet_id
        JOIN litter l ON l.id = p.litter_id
        JOIN species s ON s.id = l.species_id
        JOIN race r ON r.id = l.race_id
        JOIN breeder br ON br.id = l.breeder_id
        JOIN "user" b ON b.id = br.id
        WHERE a.user_id = $1
        ORDER BY a.requested_at DESC NULLS LAST, a.id DESC
        """,
        user_id,
    )

    return [
        AdoptionRequestItem(
            id=row["id"],
            pet_id=row["pet_id"],
            pet_name=row["pet_name"],
            litter_id=row["litter_id"],
            litter_name=row["litter_name"],
            species=row["species"],
            breed=row["breed"],
            status=str(row["status"]),
            requested_at=row["requested_at"].isoformat() if row["requested_at"] else None,
            completion=row["completion"].isoformat() if row["completion"] else None,
            breeder_id=row["breeder_id"],
            breeder_name=row["breeder_name"],
        )
        for row in rows
    ]


@router.post("/requests", status_code=status.HTTP_201_CREATED)
async def create_adoption_request(
    request: AdoptionRequestCreate,
    background_tasks: BackgroundTasks,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db),
):
    pet = await _get_pet_or_404(conn, request.pet_id)

    if pet["breeder_id"] == user_id:
        raise HTTPException(status_code=400, detail="Breeders cannot request adoption for their own pets")

    if str(pet["pet_status"]) != "AVAILABLE":
        raise HTTPException(status_code=400, detail="This pet is not available for adoption")

    async with conn.transaction():
        adoption_id = await conn.fetchval(
            """
            INSERT INTO adoption (user_id, pet_id, status)
            VALUES ($1, $2, 'PENDING')
            RETURNING id
            """,
            user_id,
            request.pet_id,
        )

        litter = await conn.fetchrow(
            """
            SELECT l.id, l.name, l.breeder_id, b.name AS breeder_name, b.email AS breeder_email
            FROM litter l
            JOIN "user" b ON b.id = l.breeder_id
            WHERE l.id = $1
            """,
            pet["litter_id"],
        )

        requester_info = await conn.fetchrow('SELECT name, email FROM "user" WHERE id = $1', user_id)

        subject = f"Novo Pedido de Adoção para {litter['name']}"
        body = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: Arial, sans-serif; color: #333; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }}
                .container {{ width: 100%; max-width: 600px; margin: 20px auto; background-color: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }}
                .header {{ background-color: #4CAF50; color: #ffffff; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; margin: -30px -30px 20px -30px; }}
                h1 {{ margin: 0; font-size: 24px; }}
                h2 {{ color: #4CAF50; font-size: 20px; border-bottom: 2px solid #eee; padding-bottom: 5px; }}
                .form-data {{ background: #f9f9f9; padding: 15px; border-left: 4px solid #4CAF50; margin-top: 20px; }}
                .form-data p {{ margin: 5px 0; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>WannaPet</h1>
                </div>
                <h2>Novo Pedido de Adoção!</h2>
                <p>Olá {litter['breeder_name']},</p>
                <p>Recebeu um novo pedido de adoção para a sua ninhada <strong>{litter['name']}</strong>.</p>
                
                <div class="form-data">
                    <h3>Detalhes do Pedido:</h3>
                    <p><strong>Nome do Requerente:</strong> {requester_info['name']}</p>
                    <p><strong>E-mail do Requerente:</strong> {requester_info['email']}</p>
                </div>

                <p>Inicie sessão na sua conta WannaPet para rever e gerir este pedido.</p>
                
                <p style="margin-top: 30px; font-size: 14px; color: #777;">&copy; 2026 WannaPet. Todos os direitos reservados.</p>
            </div>
        </body>
        </html>
        """
        background_tasks.add_task(
            email_service.send_email,
            to_email=litter["breeder_email"],
            subject=subject,
            body=body,
            is_html=True
        )

    return {
        "message": "Adoption request created",
        "id": adoption_id,
        "pet_id": request.pet_id,
        "litter_id": pet["litter_id"],
    }


@router.delete("/requests/{request_id}", status_code=status.HTTP_200_OK)
async def cancel_adoption_request(
    request_id: int,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db),
):
    result = await conn.execute(
        """
        UPDATE adoption
        SET status = 'CANCELLED'
        WHERE id = $1 AND user_id = $2 AND status = 'PENDING'
        """,
        request_id,
        user_id,
    )

    if result == "UPDATE 0":
        raise HTTPException(status_code=404, detail="Pending adoption request not found")

    return {"message": "Adoption request cancelled"}


@router.post("/breeders/me/requests/{request_id}/reject", status_code=status.HTTP_200_OK)
async def reject_adoption_request(
    request_id: int,
    background_tasks: BackgroundTasks,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db),
):
    async with conn.transaction():
        request_row = await conn.fetchrow(
            """
            SELECT
                a.id,
                a.status,
                a.pet_id,
                l.breeder_id,
                l.name AS litter_name,
                p.name AS pet_name,
                u.email AS requester_email,
                u.name AS requester_name
            FROM adoption a
            JOIN pet p ON p.id = a.pet_id
            JOIN litter l ON l.id = p.litter_id
            JOIN "user" u ON u.id = a.user_id
            WHERE a.id = $1
            """,
            request_id,
        )

        if not request_row:
            raise HTTPException(status_code=404, detail="Adoption request not found")

        if request_row["breeder_id"] != user_id:
            raise HTTPException(status_code=403, detail="You can only reject requests for your own litters")

        if str(request_row["status"]) != "PENDING":
            raise HTTPException(status_code=400, detail="Only pending requests can be rejected")

        await conn.execute(
            """
            UPDATE adoption
            SET status = 'CANCELLED'
            WHERE id = $1
            """,
            request_id,
        )

        subject = f"Pedido de Adoção Rejeitado: {request_row['litter_name']}"
        body = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: Arial, sans-serif; color: #333; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }}
                .container {{ width: 100%; max-width: 600px; margin: 20px auto; background-color: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }}
                .header {{ background-color: #dc2626; color: #ffffff; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; margin: -30px -30px 20px -30px; }}
                h1 {{ margin: 0; font-size: 24px; }}
                h2 {{ color: #dc2626; font-size: 20px; border-bottom: 2px solid #eee; padding-bottom: 5px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>WannaPet</h1>
                </div>
                <h2>Pedido de Adoção Rejeitado</h2>
                <p>Olá {request_row['requester_name']},</p>
                <p>Lamentamos informar que o seu pedido de adoção para <strong>{request_row['pet_name']}</strong> da ninhada <strong>{request_row['litter_name']}</strong> foi rejeitado pelo criador.</p>
                <p>Pode continuar a procurar outros animais disponíveis na plataforma WannaPet.</p>
                <p style="margin-top: 30px; font-size: 14px; color: #777;">&copy; 2026 WannaPet. Todos os direitos reservados.</p>
            </div>
        </body>
        </html>
        """
        background_tasks.add_task(
            email_service.send_email,
            to_email=request_row["requester_email"],
            subject=subject,
            body=body,
            is_html=True
        )

    return {"message": "Adoption request rejected", "request_id": request_id}


@router.get("/breeders/me/requests", response_model=list[BreederAdoptionRequestItem])
async def get_breeder_adoption_requests(
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db),
):
    if not await conn.fetchval('SELECT 1 FROM breeder WHERE id = $1', user_id):
        raise HTTPException(status_code=403, detail="Only breeders can view adoption requests")

    rows = await conn.fetch(
        """
        SELECT
            a.id,
            a.pet_id,
            a.status,
            a.requested_at,
            p.name AS pet_name,
            l.id AS litter_id,
            l.name AS litter_name,
            s.name AS species,
            r.name AS breed,
            u.id AS requester_id,
            u.name AS requester_name,
            u.phone_number AS requester_phone
        FROM adoption a
        JOIN pet p ON p.id = a.pet_id
        JOIN litter l ON l.id = p.litter_id
        JOIN species s ON s.id = l.species_id
        JOIN race r ON r.id = l.race_id
        JOIN "user" u ON u.id = a.user_id
        WHERE l.breeder_id = $1 AND a.status = 'PENDING'
        ORDER BY a.requested_at ASC NULLS LAST, a.id ASC
        """,
        user_id,
    )

    return [
        BreederAdoptionRequestItem(
            id=row["id"],
            pet_id=row["pet_id"],
            pet_name=row["pet_name"],
            litter_id=row["litter_id"],
            litter_name=row["litter_name"],
            species=row["species"],
            breed=row["breed"],
            requester_id=row["requester_id"],
            requester_name=row["requester_name"],
            requester_phone=row["requester_phone"],
            status=str(row["status"]),
            requested_at=row["requested_at"].isoformat() if row["requested_at"] else None,
        )
        for row in rows
    ]


@router.post("/breeders/me/requests/{request_id}/accept", status_code=status.HTTP_200_OK)
async def accept_adoption_request(
    request_id: int,
    background_tasks: BackgroundTasks,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db),
):
    async with conn.transaction():
        request_row = await conn.fetchrow(
            """
            SELECT
                a.id,
                a.status,
                a.pet_id,
                p.status AS pet_status,
                l.id AS litter_id,
                l.breeder_id,
                l.name AS litter_name,
                l.status AS litter_status,
                l.number_of_puppies,
                l.number_adopted,
                u.id AS requester_id,
                u.email AS requester_email,
                u.name AS requester_name
            FROM adoption a
            JOIN pet p ON p.id = a.pet_id
            JOIN litter l ON l.id = p.litter_id
            JOIN "user" u ON u.id = a.user_id
            WHERE a.id = $1
            FOR UPDATE OF a, p, l
            """,
            request_id,
        )

        if not request_row:
            raise HTTPException(status_code=404, detail="Adoption request not found")

        if request_row["breeder_id"] != user_id:
            raise HTTPException(status_code=403, detail="You can only accept requests for your own litters")

        if str(request_row["status"]) != "PENDING":
            raise HTTPException(status_code=400, detail="Only pending requests can be accepted")

        if str(request_row["pet_status"]) != "AVAILABLE":
            raise HTTPException(status_code=400, detail="This pet is not available for adoption")

        await conn.execute(
            """
            UPDATE adoption
            SET status = 'COMPLETED', completion = CURRENT_TIMESTAMP
            WHERE id = $1
            """,
            request_id,
        )

        await conn.execute(
            """
            UPDATE pet
            SET status = 'ADOPTED'
            WHERE id = $1
            """,
            request_row["pet_id"],
        )

        total_pets = await conn.fetchval(
            "SELECT COUNT(*) FROM pet WHERE litter_id = $1",
            request_row["litter_id"],
        )
        adopted_pets = await conn.fetchval(
            "SELECT COUNT(*) FROM pet WHERE litter_id = $1 AND status = 'ADOPTED'",
            request_row["litter_id"],
        )
        all_adopted = adopted_pets >= total_pets if total_pets else False

        await conn.execute(
            """
            UPDATE litter 
            SET number_adopted = $1, status = $2
            WHERE id = $3
            """,
            adopted_pets or 0,
            'ADOPTED' if all_adopted else 'AVAILABLE',
            request_row["litter_id"],
        )

        if all_adopted:
            await conn.execute(
                """
                UPDATE adoption a
                SET status = 'CANCELLED'
                FROM pet p
                WHERE a.pet_id = p.id
                AND p.litter_id = $1
                AND a.status = 'PENDING'
                AND a.id <> $2
                """,
                request_row["litter_id"],
                request_id,
            )
            
        # Send notification to the adopter
        subject = f"Pedido de Adoção Aceite: {request_row['litter_name']}"
        body = f"""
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
                                        <h2 style="color: #333333; font-size: 22px; margin-top: 0;">O Seu Pedido de Adoção Foi Aceite!</h2>
                                        <p style="margin: 0 0 15px 0;">Parabéns, {request_row['requester_name']}!</p>
                                        <p style="margin: 0 0 25px 0;">Temos o prazer de informar que o seu pedido de adoção para {request_row['litter_name']} foi aprovado.</p>
                                        
                                        <!-- CTA Button -->
                                        <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                                            <tr>
                                                <td align="center" style="border-radius: 6px; background-color: #4CAF50;">
                                                    <a href="#" style="font-size: 16px; font-family: Arial, sans-serif; color: #ffffff; text-decoration: none; border-radius: 6px; padding: 14px 30px; border: 1px solid #4CAF50; display: inline-block; font-weight: bold;">Ver Detalhes da Adoção</a>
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
            to_email=request_row["requester_email"],
            subject=subject,
            body=body,
            is_html=True
        )

        await conn.execute(
            """
            UPDATE adoption
            SET status = 'CANCELLED'
            WHERE pet_id = $1 AND status = 'PENDING' AND id <> $2
            """,
            request_row["pet_id"],
            request_id,
        )

        await create_coupon(request_row["requester_id"], CouponType.CONSULTA, conn)
        await create_coupon(request_row["requester_id"], CouponType.BRINQUEDO, conn)

    return {
        "message": "Adoption request accepted",
        "request_id": request_id,
        "litter_id": request_row["litter_id"],
        "pet_id": request_row["pet_id"],
        "total_adopted": adopted_pets or 0,
        "total_puppies": total_pets or 0
    }


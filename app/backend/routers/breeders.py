from pydantic import BaseModel
from database import get_db, get_db_context
import bcrypt
from datetime import date
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse
import asyncpg
from schemas import BreederCreate, OfficialRecognitionCreate, BreederReviewCreate
from routers.auth import UserService
from email_service import email_service
from pathlib import Path
import uuid


router = APIRouter(prefix="/breeders", tags=["breeders"])

class BreederUpdateRequest(BaseModel):
    description: str | None = None
    website: str | None = None
    instagram: str | None = None
    facebook: str | None = None
    whatsapp: str | None = None

def get_password_hash(password: str) -> str:
    # bcrypt requires bytes, so we encode the password
    # we decode the resulting hash to store it as a string in the db
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

class RecognitionInput(BaseModel):
    title: str
    description: str | None = None

class BreederApplicationRequest(BaseModel):
    description: str | None = None
    website: str | None = None
    instagram: str | None = None
    facebook: str | None = None
    whatsapp: str | None = None
    street: str
    city: str
    postalCode: str
    district: str
    recognitions: list[RecognitionInput] | None = None


class BreederApplicationUpdateRequest(BaseModel):
    description: str | None = None
    website: str | None = None
    instagram: str | None = None
    facebook: str | None = None
    whatsapp: str | None = None
    street: str | None = None
    city: str | None = None
    postalCode: str | None = None
    district: str | None = None

@router.post("/apply")
async def apply_for_breeder(
    app_data: BreederApplicationRequest, 
    background_tasks: BackgroundTasks,
    user_id: int = Depends(UserService.get_user_id_from_token)
):
    """
    Submits a new breeder application for the authenticated user.
    Creates address, links it to the user, creates a breeder row and a pending certification request.
    """
    created_recognitions: list[dict] = []

    async with get_db_context() as conn:
        # Get user info for email
        user_info = await conn.fetchrow('SELECT name, email FROM "user" WHERE id = $1', user_id)
        if not user_info:
            raise HTTPException(status_code=404, detail="User not found")

        # Ensure user is not already a breeder
        if await conn.fetchval('SELECT 1 FROM breeder WHERE id = $1', user_id):
            raise HTTPException(status_code=400, detail="User is already a breeder")

        async with conn.transaction():
            # 1. Create address
            address_id = await conn.fetchval(
                """
                INSERT INTO address (street, city, postal_code, district)
                VALUES ($1, $2, $3, $4)
                RETURNING id
                """,
                app_data.street, app_data.city, app_data.postalCode, app_data.district
            )

            # 2. Link address to existing user
            await conn.execute(
                'UPDATE "user" SET address_id = $1 WHERE id = $2',
                address_id, user_id
            )


            # 3. Create breeder profile for the authenticated user
            await conn.execute(
                '''
                INSERT INTO breeder (id, description, website, instagram, facebook, whatsapp)
                VALUES ($1, $2, $3, $4, $5, $6)
                ''',
                user_id,
                app_data.description,
                app_data.website,
                app_data.instagram,
                app_data.facebook,
                app_data.whatsapp,
            )

            # 4. Create certification application tracking (status APPLICANT)
            await conn.execute(
                """
                INSERT INTO certification (breeder_id, admin_id, application_date, status)
                VALUES ($1, 1, $2, 'APPLICANT')
                """,
                user_id, date.today()
            )

            # 5. Create recognitions if provided
            if app_data.recognitions:
                for recognition in app_data.recognitions:
                    result = await conn.fetchrow(
                        """
                        INSERT INTO recognitions (breeder_id, title, description)
                        VALUES ($1, $2, $3)
                        RETURNING id, title, description
                        """,
                        user_id, recognition.title, recognition.description
                    )
                    created_recognitions.append(
                        {
                            "id": result["id"],
                            "title": result["title"],
                            "description": result["description"],
                        }
                    )

        # Send confirmation email
        recognitions_html = ""
        if created_recognitions:
            recognitions_html = "<h3>Reconhecimentos:</h3><ul>"
            for rec in created_recognitions:
                rec_desc = f" - {rec['description']}" if rec['description'] else ""
                recognitions_html += f"<li><strong>{rec['title']}</strong>{rec_desc}</li>"
            recognitions_html += "</ul>"
            
        subject = "Candidatura de Criador Recebida - Em Análise"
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
                <h2>Candidatura Recebida!</h2>
                <p>Olá {user_info['name']},</p>
                <p>Obrigado por se candidatar a criador certificado na WannaPet! A sua candidatura foi submetida com sucesso e está atualmente <strong>em análise</strong>.</p>
                <p>A nossa equipa irá avaliar cuidadosamente os seus dados e notificá-lo assim que uma decisão for tomada.</p>
                
                <div class="form-data">
                    <h3>Detalhes da Candidatura:</h3>
                    <p><strong>Descrição:</strong> {app_data.description or 'N/A'}</p>
                    <p><strong>Website:</strong> {app_data.website or 'N/A'}</p>
                    <p><strong>Morada:</strong> {app_data.street}, {app_data.postalCode} {app_data.city}, {app_data.district}</p>
                    {recognitions_html}
                </div>
                
                <p style="margin-top: 30px; font-size: 14px; color: #777;">&copy; 2026 WannaPet. Todos os direitos reservados.</p>
            </div>
        </body>
        </html>
        """
        
        background_tasks.add_task(
            email_service.send_email,
            to_email=user_info["email"],
            subject=subject,
            body=body,
            is_html=True
        )

    return {
        "message": "Application submitted successfully!",
        "user_id": user_id,
        "recognitions": created_recognitions,
    }

@router.put("/profile", status_code=status.HTTP_200_OK)
async def update_breeder_profile(
    update_data: BreederUpdateRequest,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    """Update the current authenticated breeder's profile (description and website)"""
    # Check if user is a breeder
    breeder = await conn.fetchval('SELECT id FROM breeder WHERE id = $1', user_id)
    if not breeder:
        raise HTTPException(status_code=403, detail="User is not a breeder")
    
    # Build update query
    updates = []
    params = []
    param_count = 1
    
    if update_data.description is not None:
        updates.append(f'description = ${param_count}')
        params.append(update_data.description)
        param_count += 1
    
    if update_data.website is not None:
        updates.append(f'website = ${param_count}')
        params.append(update_data.website)
        param_count += 1

    if update_data.instagram is not None:
        updates.append(f'instagram = ${param_count}')
        params.append(update_data.instagram)
        param_count += 1

    if update_data.facebook is not None:
        updates.append(f'facebook = ${param_count}')
        params.append(update_data.facebook)
        param_count += 1

    if update_data.whatsapp is not None:
        updates.append(f'whatsapp = ${param_count}')
        params.append(update_data.whatsapp)
        param_count += 1
    
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    params.append(user_id)
    update_query = f'UPDATE breeder SET {", ".join(updates)} WHERE id = ${param_count}'
    
    await conn.execute(update_query, *params)
    
    return {"message": "Breeder profile updated successfully"}

breeders_router = APIRouter()


def _serialize_breeder_profile(row: asyncpg.Record) -> dict:
    return {
        "id": row["id"],
        "description": row["description"],
        "website": row["website"],
        "instagram": row["instagram"],
        "facebook": row["facebook"],
        "whatsapp": row["whatsapp"],
        "name": row["name"],
        "email": row["email"],
        "phone_number": row["phone_number"],
        "location": row["location"],
        "certification_status": row["certification_status"],
        "certification_score": row["certification_score"],
        "completed_adoptions": row["completed_adoptions"],
        "active_litters": row["active_litters"],
        "user_rating": float(row["user_rating"]) if row.get("user_rating") else 0.0,
        "review_count": row.get("review_count", 0),
    }


@router.get("/me/application")
async def get_my_application(
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    """Get current breeder application details for editing."""
    row = await conn.fetchrow(
        """
        SELECT
            b.id,
            b.description,
            b.website,
            b.instagram,
            b.facebook,
            b.whatsapp,
            c.status AS certification_status,
            c.rejection_reason,
            a.street,
            a.city,
            a.postal_code,
            a.district
        FROM breeder b
        LEFT JOIN certification c ON c.breeder_id = b.id
        LEFT JOIN "user" u ON u.id = b.id
        LEFT JOIN address a ON a.id = u.address_id
        WHERE b.id = $1
        """,
        user_id,
    )

    if not row:
        raise HTTPException(status_code=404, detail="Application not found")

    return {
        "description": row["description"],
        "website": row["website"],
        "instagram": row["instagram"],
        "facebook": row["facebook"],
        "whatsapp": row["whatsapp"],
        "street": row["street"],
        "city": row["city"],
        "postalCode": row["postal_code"],
        "district": row["district"],
        "certification_status": row["certification_status"],
        "rejection_reason": row["rejection_reason"],
    }


@router.put("/me/application")
async def update_my_application(
    update_data: BreederApplicationUpdateRequest,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    """Update breeder application details unless status is REJECTED."""
    status_row = await conn.fetchrow(
        "SELECT status FROM certification WHERE breeder_id = $1",
        user_id,
    )
    if not status_row:
        raise HTTPException(status_code=404, detail="Application not found")

    if str(status_row["status"]) == "REJECTED":
        raise HTTPException(status_code=403, detail="Rejected applications cannot be edited")

    async with conn.transaction():
        if any(
            value is not None
            for value in [
                update_data.description,
                update_data.website,
                update_data.instagram,
                update_data.facebook,
                update_data.whatsapp,
            ]
        ):
            updates = []
            params = []
            param_count = 1

            if update_data.description is not None:
                updates.append(f'description = ${param_count}')
                params.append(update_data.description)
                param_count += 1

            if update_data.website is not None:
                updates.append(f'website = ${param_count}')
                params.append(update_data.website)
                param_count += 1

            if update_data.instagram is not None:
                updates.append(f'instagram = ${param_count}')
                params.append(update_data.instagram)
                param_count += 1

            if update_data.facebook is not None:
                updates.append(f'facebook = ${param_count}')
                params.append(update_data.facebook)
                param_count += 1

            if update_data.whatsapp is not None:
                updates.append(f'whatsapp = ${param_count}')
                params.append(update_data.whatsapp)
                param_count += 1

            params.append(user_id)
            update_query = f'UPDATE breeder SET {", ".join(updates)} WHERE id = ${param_count}'
            await conn.execute(update_query, *params)

        if any(
            value is not None
            for value in [
                update_data.street,
                update_data.city,
                update_data.postalCode,
                update_data.district,
            ]
        ):
            address_id = await conn.fetchval('SELECT address_id FROM "user" WHERE id = $1', user_id)
            if address_id is None:
                address_id = await conn.fetchval(
                    """
                    INSERT INTO address (street, city, postal_code, district)
                    VALUES ($1, $2, $3, $4)
                    RETURNING id
                    """,
                    update_data.street or "",
                    update_data.city or "",
                    update_data.postalCode or "",
                    update_data.district or "",
                )
                await conn.execute('UPDATE "user" SET address_id = $1 WHERE id = $2', address_id, user_id)
            else:
                await conn.execute(
                    """
                    UPDATE address
                    SET street = COALESCE($1, street),
                        city = COALESCE($2, city),
                        postal_code = COALESCE($3, postal_code),
                        district = COALESCE($4, district)
                    WHERE id = $5
                    """,
                    update_data.street,
                    update_data.city,
                    update_data.postalCode,
                    update_data.district,
                    address_id,
                )

    # If application was in NEEDS_IMPROVEMENT, mark as updated by breeder instead of resetting to APPLICANT
    if str(status_row["status"]) == "NEEDS_IMPROVEMENT":
        await conn.execute(
            """
            UPDATE certification 
            SET rejection_reason = COALESCE(rejection_reason, '{}'::jsonb) || '{"_updated": "true"}'::jsonb
            WHERE breeder_id = $1
            """,
            user_id,
        )

    return {"message": "Application updated successfully"}


@breeders_router.get("/certified-featured")
async def get_featured_certified_breeder(conn: asyncpg.Connection = Depends(get_db)):
    breeder = await conn.fetchrow(
        """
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
            ), 0) AS active_litters,
            (SELECT COALESCE(AVG(rating), 0) FROM breeder_review WHERE breeder_id = b.id) AS user_rating,
            (SELECT COUNT(*) FROM breeder_review WHERE breeder_id = b.id) AS review_count
        FROM breeder b
        JOIN "user" u ON u.id = b.id
        LEFT JOIN address a ON a.id = u.address_id
        LEFT JOIN certification c ON c.breeder_id = b.id
        WHERE c.status = 'APPROVED'
        ORDER BY c.score DESC NULLS LAST, c.application_date DESC NULLS LAST, b.id ASC
        LIMIT 1
        """
    )

    if not breeder:
        raise HTTPException(status_code=404, detail="No approved certified breeder found")

    return _serialize_breeder_profile(breeder)


@breeders_router.get("/{breeder_id}/profile")
async def get_breeder_profile(breeder_id: int, conn: asyncpg.Connection = Depends(get_db)):
    breeder = await conn.fetchrow(
        """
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
            ), 0) AS active_litters,
            (SELECT COALESCE(AVG(rating), 0) FROM breeder_review WHERE breeder_id = b.id) AS user_rating,
            (SELECT COUNT(*) FROM breeder_review WHERE breeder_id = b.id) AS review_count
        FROM breeder b
        JOIN "user" u ON u.id = b.id
        LEFT JOIN address a ON a.id = u.address_id
        LEFT JOIN certification c ON c.breeder_id = b.id
        WHERE b.id = $1
        """,
        breeder_id,
    )

    if not breeder:
        raise HTTPException(status_code=404, detail="Breeder not found")

    return _serialize_breeder_profile(breeder)


@breeders_router.get("/{breeder_id}")
async def get_breeder(breeder_id: int, conn: asyncpg.Connection = Depends(get_db)):
    """Get breeder profile by ID (alias for /profile endpoint)"""
    breeder = await conn.fetchrow(
        """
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
            ), 0) AS active_litters,
            (SELECT COALESCE(AVG(rating), 0) FROM breeder_review WHERE breeder_id = b.id) AS user_rating,
            (SELECT COUNT(*) FROM breeder_review WHERE breeder_id = b.id) AS review_count
        FROM breeder b
        JOIN "user" u ON u.id = b.id
        LEFT JOIN address a ON a.id = u.address_id
        LEFT JOIN certification c ON c.breeder_id = b.id
        WHERE b.id = $1
        """,
        breeder_id,
    )

    if not breeder:
        raise HTTPException(status_code=404, detail="Breeder not found")

    return _serialize_breeder_profile(breeder)

@breeders_router.post("/setup", status_code=status.HTTP_201_CREATED)
async def setup_breeder(breeder: BreederCreate, user_id: int = Depends(UserService.get_user_id_from_token), conn: asyncpg.Connection = Depends(get_db)):
    existing = await conn.fetchrow('SELECT id FROM breeder WHERE id = $1', user_id)
    if existing:
        raise HTTPException(status_code=400, detail="User is already a breeder")
        
    await conn.execute(
        'INSERT INTO breeder (id, description, website, instagram, facebook, whatsapp) VALUES ($1, $2, $3, $4, $5, $6)',
        user_id,
        breeder.description,
        breeder.website,
        breeder.instagram,
        breeder.facebook,
        breeder.whatsapp,
    )
    return {"message": "Breeder profile created successfully"}

@breeders_router.post("/{breeder_id}/reviews", status_code=status.HTTP_201_CREATED)
async def create_breeder_review(
    breeder_id: int,
    review: BreederReviewCreate,
    user_id: int = Depends(UserService.get_user_id_from_token),
    conn: asyncpg.Connection = Depends(get_db)
):
    # Check if user has a completed adoption with this breeder
    has_adopted = await conn.fetchval(
        """
        SELECT 1 FROM adoption a
        JOIN pet p ON p.id = a.pet_id
        JOIN litter l ON l.id = p.litter_id
        WHERE a.user_id = $1 AND l.breeder_id = $2 AND a.status = 'COMPLETED'
        LIMIT 1
        """,
        user_id, breeder_id
    )
    if not has_adopted:
        raise HTTPException(status_code=403, detail="You can only review a breeder after a completed adoption.")
    
    # Insert or update review (assuming 1 review per user)
    try:
        inserted_id = await conn.fetchval(
            """
            INSERT INTO breeder_review (user_id, breeder_id, rating, comment)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (user_id, breeder_id) DO UPDATE
            SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = CURRENT_TIMESTAMP
            RETURNING id
            """,
            user_id, breeder_id, review.rating, review.comment
        )
    except asyncpg.exceptions.CheckViolationError:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
        
    return {"message": "Review submitted successfully", "review_id": inserted_id}

@breeders_router.get("/{breeder_id}/reviews")
async def get_breeder_reviews(breeder_id: int, conn: asyncpg.Connection = Depends(get_db)):
    rows = await conn.fetch(
        """
        SELECT br.id, br.user_id, u.name as user_name, br.breeder_id, br.rating, br.comment, br.created_at
        FROM breeder_review br
        JOIN "user" u ON u.id = br.user_id
        WHERE br.breeder_id = $1
        ORDER BY br.created_at DESC
        """,
        breeder_id
    )
    return [dict(row) for row in rows]


@breeders_router.get("/me/litters")
async def get_breeder_litters(user_id: int = Depends(UserService.get_user_id_from_token), conn: asyncpg.Connection = Depends(get_db)):
	"""Get list of litters owned by the authenticated breeder"""
	sql = """
		SELECT
			l.id,
			l.name,
			l.birth_date,
			COALESCE(COUNT(p.id), 0) AS number_of_puppies,
			l.status,
			l.description,
			r.name AS breed,
			s.name AS species,
			u.name AS breeder_name,
			u.id AS breeder_id
		FROM litter l
		JOIN race r ON r.id = l.race_id
		JOIN species s ON s.id = l.species_id
		JOIN "user" u ON u.id = l.breeder_id
		LEFT JOIN pet p ON p.litter_id = l.id
		WHERE l.breeder_id = $1
		GROUP BY l.id, l.name, l.birth_date, l.status, l.description, r.name, s.name, u.name, u.id
		ORDER BY l.id DESC
	"""
	rows = await conn.fetch(sql, user_id)
	return [
		{
			"id": row["id"],
			"name": row["name"],
			"species": row["species"],
			"breed": row["breed"],
			"status": str(row["status"]) if row["status"] else None,
			"number_of_puppies": row["number_of_puppies"],
			"description": row["description"],
			"birth_date": row["birth_date"].isoformat() if row["birth_date"] else None,
		}
		for row in rows
	]


@breeders_router.get("/me/history")
async def get_breeder_adoption_history(user_id: int = Depends(UserService.get_user_id_from_token), conn: asyncpg.Connection = Depends(get_db)):
	"""Get adoption history for litters owned by the authenticated breeder"""
	sql = """
		SELECT
			a.id,
			p.id AS pet_id,
			p.name AS pet_name,
			l.id AS litter_id,
			a.status,
			a.completion,
			u.name AS adopted_by,
			l.name AS litter_name,
			s.name AS species
		FROM adoption a
		JOIN pet p ON p.id = a.pet_id
		JOIN litter l ON l.id = p.litter_id
		JOIN species s ON s.id = l.species_id
		JOIN "user" u ON u.id = a.user_id
		WHERE l.breeder_id = $1
		ORDER BY a.completion DESC NULLS LAST
	"""
	rows = await conn.fetch(sql, user_id)
	return [
		{
			"id": row["id"],
			"pet_id": row["pet_id"],
			"pet_name": row["pet_name"],
			"litter_id": row["litter_id"],
			"litter_name": row["litter_name"],
			"species": row["species"],
			"adopted_by": row["adopted_by"],
			"status": str(row["status"]) if row["status"] else None,
			"completion": row["completion"].isoformat() if row["completion"] else None,
		}
		for row in rows
	]

# Official Recognitions endpoints

@router.post("/me/official-recognitions", status_code=status.HTTP_201_CREATED)
async def create_recognition(
	recognition: OfficialRecognitionCreate,
	user_id: int = Depends(UserService.get_user_id_from_token),
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Create a new official recognition for the authenticated breeder"""
	# Check if user is a breeder
	breeder = await conn.fetchval('SELECT id FROM breeder WHERE id = $1', user_id)
	if not breeder:
		raise HTTPException(status_code=403, detail="User is not a breeder")
	
	# Insert the recognition
	result = await conn.fetchrow(
		"""
		INSERT INTO recognitions (breeder_id, title, description)
		VALUES ($1, $2, $3)
		RETURNING id, breeder_id, title, description, file_id, created_at
		""",
		user_id, recognition.title, recognition.description
	)
	
	return {
		"id": result["id"],
		"breeder_id": result["breeder_id"],
		"title": result["title"],
		"description": result["description"],
		"file_id": result["file_id"],
		"created_at": result["created_at"]
	}


@router.get("/me/official-recognitions")
async def get_my_recognitions(
	user_id: int = Depends(UserService.get_user_id_from_token),
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Get all official recognitions for the authenticated breeder"""
	# Check if user is a breeder
	breeder = await conn.fetchval('SELECT id FROM breeder WHERE id = $1', user_id)
	if not breeder:
		raise HTTPException(status_code=403, detail="User is not a breeder")
	
	rows = await conn.fetch(
		"""
		SELECT id, breeder_id, title, description, file_id, created_at
		FROM recognitions
		WHERE breeder_id = $1
		ORDER BY created_at DESC
		""",
		user_id
	)
	
	return [
		{
			"id": row["id"],
			"breeder_id": row["breeder_id"],
			"title": row["title"],
			"description": row["description"],
			"file_id": row["file_id"],
			"created_at": row["created_at"]
		}
		for row in rows
	]


@breeders_router.get("/{breeder_id}/official-recognitions")
async def get_breeder_recognitions(
	breeder_id: int,
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Get all official recognitions for a specific breeder"""
	rows = await conn.fetch(
		"""
		SELECT id, breeder_id, title, description, file_id, created_at
		FROM recognitions
		WHERE breeder_id = $1
		ORDER BY created_at DESC
		""",
		breeder_id
	)
	
	return [
		{
			"id": row["id"],
			"breeder_id": row["breeder_id"],
			"title": row["title"],
			"description": row["description"],
			"file_id": row["file_id"],
			"created_at": row["created_at"]
		}
		for row in rows
	]


@router.put("/me/official-recognitions/{recognition_id}", status_code=status.HTTP_200_OK)
async def update_recognition(
	recognition_id: int,
	update_data: OfficialRecognitionCreate,
	user_id: int = Depends(UserService.get_user_id_from_token),
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Update an official recognition for the authenticated breeder"""
	# Verify ownership
	recognition = await conn.fetchval(
		'SELECT breeder_id FROM recognitions WHERE id = $1',
		recognition_id
	)
	
	if not recognition:
		raise HTTPException(status_code=404, detail="Recognition not found")
	
	if recognition != user_id:
		raise HTTPException(status_code=403, detail="Not authorized to update this recognition")
	
	# Update the recognition
	await conn.execute(
		"""
		UPDATE recognitions
		SET title = $1, description = $2
		WHERE id = $3
		""",
		update_data.title, update_data.description, recognition_id
	)
	
	return {"message": "Recognition updated successfully"}


@router.delete("/me/official-recognitions/{recognition_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_recognition(
	recognition_id: int,
	user_id: int = Depends(UserService.get_user_id_from_token),
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Delete an official recognition for the authenticated breeder"""
	# Verify ownership
	recognition = await conn.fetchval(
		'SELECT breeder_id FROM recognitions WHERE id = $1',
		recognition_id
	)
	
	if not recognition:
		raise HTTPException(status_code=404, detail="Recognition not found")
	
	if recognition != user_id:
		raise HTTPException(status_code=403, detail="Not authorized to delete this recognition")
	
	# Delete the recognition
	await conn.execute(
		'DELETE FROM recognitions WHERE id = $1',
		recognition_id
	)
	
	return None


@router.post("/me/official-recognitions/{recognition_id}/upload-file")
async def upload_recognition_file(
	recognition_id: int,
	file: UploadFile = File(...),
	user_id: int = Depends(UserService.get_user_id_from_token),
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Upload a file for an official recognition"""
	# Verify ownership
	recognition = await conn.fetchval(
		'SELECT breeder_id FROM recognitions WHERE id = $1',
		recognition_id
	)
	
	if not recognition:
		raise HTTPException(status_code=404, detail="Recognition not found")
	
	if recognition != user_id:
		raise HTTPException(status_code=403, detail="Not authorized to upload file to this recognition")
	
	upload_dir = Path("/app/uploads/recognitions")
	
	# Get file extension
	if not file.filename:
		raise HTTPException(status_code=400, detail="Invalid file")

	safe_name = Path(file.filename).name
	file_ext = Path(safe_name).suffix.lower()
	allowed_extensions = {'.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.gif'}
	
	if file_ext not in allowed_extensions:
		raise HTTPException(status_code=400, detail=f"File type not allowed. Allowed: {', '.join(allowed_extensions)}")
	
	# Save file
	contents = await file.read()
	max_size = 10 * 1024 * 1024
	if len(contents) > max_size:
		raise HTTPException(status_code=400, detail="File size must be 10MB or less")

	server_filename = f"{user_id}_{recognition_id}_{uuid.uuid4().hex}{file_ext}"
	file_path = f"recognitions/{server_filename}"
	full_path = upload_dir / server_filename
	
	with open(full_path, "wb") as f:
		f.write(contents)
	
	# Store file record in database
	file_id = await conn.fetchval(
		"""
		INSERT INTO file (path, ext, breeder_id)
		VALUES ($1, $2, $3)
		RETURNING id
		""",
		file_path, file_ext, user_id
	)
	
	# Link file to recognition
	await conn.execute(
		'UPDATE recognitions SET file_id = $1 WHERE id = $2',
		file_id, recognition_id
	)
	
	return {
		"message": "File uploaded successfully",
		"file_id": file_id,
		"file_path": file_path
	}


@router.get("/official-recognitions/{recognition_id}/download-file")
async def download_recognition_file(
	recognition_id: int,
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Download a file attached to a recognition"""
	# Get recognition with file info
	recognition = await conn.fetchrow(
		'SELECT file_id FROM recognitions WHERE id = $1',
		recognition_id
	)
	
	if not recognition or not recognition['file_id']:
		raise HTTPException(status_code=404, detail="File not found")
	
	# Get file path from database
	file_info = await conn.fetchrow(
		'SELECT path, ext FROM file WHERE id = $1',
		recognition['file_id']
	)
	
	if not file_info:
		raise HTTPException(status_code=404, detail="File metadata not found")
	
	# Construct full path
	full_path = Path("/app/uploads") / file_info['path']
	
	if not full_path.exists():
		raise HTTPException(status_code=404, detail="File not found on server")
	
	# Extract filename from path for download
	filename = full_path.name

	# Determine media type from extension so browsers can open images/pdfs inline when possible
	ext = file_info['ext'].lower() if file_info.get('ext') else ''
	media_type_map = {
		'.pdf': 'application/pdf',
		'.jpg': 'image/jpeg',
		'.jpeg': 'image/jpeg',
		'.png': 'image/png',
		'.gif': 'image/gif',
		'.doc': 'application/msword',
		'.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
	}

	media_type = media_type_map.get(ext, 'application/octet-stream')

	return FileResponse(
		path=full_path,
		filename=filename,
		media_type=media_type
	)
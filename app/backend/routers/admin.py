"""
Admin CRM Router — Breeder Application Management

State machine for certification applications:
  APPLICANT (Pendente) → IN_REVIEW (Em Análise)
  IN_REVIEW → NEEDS_IMPROVEMENT (A Melhorar) | APPROVED | REJECTED
  NEEDS_IMPROVEMENT → NEEDS_IMPROVEMENT | APPROVED | REJECTED

Endpoints for admin users to list, view, and transition breeder
certification applications through the workflow states.
"""

from fastapi import APIRouter, BackgroundTasks, HTTPException
from database import get_db, get_db_context
from schemas import (
    CertificationApplicationResponse,
    CertificationDetailResponse,
    ApproveApplicationRequest,
    RejectApplicationRequest,
    StartReviewRequest,
    NeedsImprovementRequest,
    SuspendApplicationRequest,
    RevokeApplicationRequest,
    CertificationStatusEnum,
    DashboardStatsResponse,
)
import json
from datetime import date
from email_service import email_service

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/overview")
async def get_overview():
    """Aggregated overview data for the admin dashboard landing page."""
    async with get_db_context() as conn:
        # Summary cards
        total_breeders = await conn.fetchval(
            "SELECT COUNT(*) FROM breeder"
        )
        active_litters = await conn.fetchval(
            "SELECT COUNT(*) FROM litter WHERE status = 'AVAILABLE'"
        )
        approved_certs = await conn.fetchval(
            "SELECT COUNT(*) FROM certification WHERE status = 'APPROVED'"
        )
        pending_count = await conn.fetchval(
            "SELECT COUNT(*) FROM certification WHERE status IN ('APPLICANT', 'IN_REVIEW', 'NEEDS_IMPROVEMENT')"
        )

        # ── Platform KPIs ─────────────────────────────────
        # Tutors = users who are NOT admin AND NOT breeder
        total_tutors = await conn.fetchval(
            """SELECT COUNT(*) FROM "user" u
               WHERE u.admin = FALSE
               AND u.id NOT IN (SELECT id FROM breeder)"""
        )
        tutors_with_purchase = await conn.fetchval(
            """SELECT COUNT(DISTINCT a.user_id) FROM adoption a
               WHERE a.status = 'COMPLETED'
               AND a.user_id IN (
                   SELECT u.id FROM "user" u
                   WHERE u.admin = FALSE
                   AND u.id NOT IN (SELECT id FROM breeder)
               )"""
        )
        total_coupons_given = await conn.fetchval(
            "SELECT COUNT(*) FROM user_coupon"
        )
        total_coupons_redeemed = await conn.fetchval(
            "SELECT COUNT(*) FROM user_coupon WHERE used = TRUE"
        )
        completed_sales = await conn.fetchval(
            "SELECT COUNT(*) FROM adoption WHERE status = 'COMPLETED'"
        )
        total_animals = await conn.fetchval(
            "SELECT COUNT(*) FROM pet"
        )

        # Pending breeders (awaiting approval) — latest 5
        pending_rows = await conn.fetch("""
            SELECT
                c.id AS cert_id,
                u.name,
                u.email,
                b.description,
                c.application_date,
                c.status
            FROM certification c
            JOIN breeder b ON c.breeder_id = b.id
            JOIN "user" u  ON b.id = u.id
            WHERE c.status IN ('APPLICANT', 'IN_REVIEW', 'NEEDS_IMPROVEMENT')
            ORDER BY c.application_date DESC
            LIMIT 5
        """)

        # Recent certifications — latest 5 decided
        recent_certs = await conn.fetch("""
            SELECT
                c.id AS cert_id,
                u.name,
                b.description,
                c.status,
                c.decision_date,
                c.score
            FROM certification c
            JOIN breeder b ON c.breeder_id = b.id
            JOIN "user" u  ON b.id = u.id
            WHERE c.status IN ('APPROVED', 'REJECTED')
            ORDER BY c.decision_date DESC NULLS LAST
            LIMIT 5
        """)

        # Monthly activity — certifications per month (last 6 months)
        activity_rows = await conn.fetch("""
            SELECT
                TO_CHAR(c.application_date, 'YYYY-MM') AS month,
                COUNT(*) AS count
            FROM certification c
            WHERE c.application_date >= (CURRENT_DATE - INTERVAL '6 months')
            GROUP BY TO_CHAR(c.application_date, 'YYYY-MM')
            ORDER BY month ASC
        """)

        return {
            "total_breeders": total_breeders,
            "active_litters": active_litters,
            "approved_certifications": approved_certs,
            "pending_count": pending_count,
            "total_tutors": total_tutors,
            "tutors_with_purchase": tutors_with_purchase,
            "total_coupons_given": total_coupons_given,
            "total_coupons_redeemed": total_coupons_redeemed,
            "completed_sales": completed_sales,
            "total_animals": total_animals,
            "sales_percentage": round((completed_sales / total_animals) * 100, 1) if total_animals > 0 else 0.0,
            "pending_breeders": [
                {
                    "cert_id": r["cert_id"],
                    "name": r["name"],
                    "email": r["email"],
                    "description": r["description"],
                    "application_date": str(r["application_date"]) if r["application_date"] else None,
                    "status": r["status"],
                }
                for r in pending_rows
            ],
            "recent_certifications": [
                {
                    "cert_id": r["cert_id"],
                    "name": r["name"],
                    "description": r["description"],
                    "status": r["status"],
                    "decision_date": str(r["decision_date"]) if r["decision_date"] else None,
                    "score": r["score"],
                }
                for r in recent_certs
            ],
            "monthly_activity": [
                {"month": r["month"], "count": r["count"]}
                for r in activity_rows
            ],
        }


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats():
    """Get aggregated statistics for the admin dashboard."""
    async with get_db_context() as conn:
        stats = await conn.fetchrow("""
            SELECT
                COUNT(*) FILTER (WHERE status = 'APPLICANT')          AS pending,
                COUNT(*) FILTER (WHERE status = 'IN_REVIEW')          AS in_review,
                COUNT(*) FILTER (WHERE status = 'NEEDS_IMPROVEMENT')  AS needs_improvement,
                COUNT(*) FILTER (WHERE status = 'APPROVED')           AS approved,
                COUNT(*) FILTER (WHERE status = 'REJECTED')           AS rejected,
                COUNT(*)                                               AS total
            FROM certification
        """)
        return DashboardStatsResponse(
            pending=stats["pending"],
            in_review=stats["in_review"],
            needs_improvement=stats["needs_improvement"],
            approved=stats["approved"],
            rejected=stats["rejected"],
            total=stats["total"],
        )


@router.get("/applications", response_model=list[CertificationApplicationResponse])
async def list_applications(status: str | None = None):
    """
    List all breeder certification applications.
    Optionally filter by status: APPLICANT, IN_REVIEW, NEEDS_IMPROVEMENT, APPROVED, REJECTED
    """
    async with get_db_context() as conn:
        query = """
            SELECT
                c.id,
                c.breeder_id,
                c.admin_id,
                c.application_date,
                c.score,
                c.status,
                c.rejection_reason,
                c.decision_date,
                u.name  AS breeder_name,
                u.email AS breeder_email,
                u.phone_number AS breeder_phone,
                u.photo AS breeder_photo,
                u.registered_date
            FROM certification c
            JOIN breeder b ON c.breeder_id = b.id
            JOIN "user" u  ON b.id = u.id
        """
        params = []
        if status:
            query += " WHERE c.status = $1"
            params.append(status.upper())
        query += " ORDER BY c.application_date DESC"

        rows = await conn.fetch(query, *params)
        results = []
        for row in rows:
            rejection = row["rejection_reason"]
            if isinstance(rejection, str):
                rejection = json.loads(rejection)
            results.append(
                CertificationApplicationResponse(
                    id=row["id"],
                    breeder_id=row["breeder_id"],
                    admin_id=row["admin_id"],
                    application_date=row["application_date"],
                    score=row["score"],
                    status=row["status"],
                    rejection_reason=rejection,
                    decision_date=row["decision_date"],
                    breeder_name=row["breeder_name"],
                    breeder_email=row["breeder_email"],
                    breeder_phone=row["breeder_phone"],
                    breeder_photo=row["breeder_photo"],
                    registered_date=row["registered_date"],
                )
            )
        return results


@router.get("/applications/{application_id}", response_model=CertificationDetailResponse)
async def get_application_detail(application_id: int):
    """Get full detail of a single breeder application."""
    async with get_db_context() as conn:
        row = await conn.fetchrow(
            """
            SELECT
                c.id,
                c.breeder_id,
                c.admin_id,
                c.application_date,
                c.score,
                c.status,
                c.rejection_reason,
                c.decision_date,
                b.description AS description,
                b.website     AS website,
                b.instagram  AS instagram,
                b.facebook   AS facebook,
                b.whatsapp   AS whatsapp,
                u.name        AS breeder_name,
                u.email       AS breeder_email,
                u.phone_number AS breeder_phone,
                u.photo       AS breeder_photo,
                u.registered_date,
                a.street,
                a.city,
                a.postal_code,
                a.district
            FROM certification c
            JOIN breeder b  ON c.breeder_id = b.id
            JOIN "user" u   ON b.id = u.id
            LEFT JOIN address a ON u.address_id = a.id
            WHERE c.id = $1
            """,
            application_id,
        )
        if not row:
            raise HTTPException(status_code=404, detail="Application not found")

        rejection = row["rejection_reason"]
        if isinstance(rejection, str):
            rejection = json.loads(rejection)

        address = None
        if row["street"]:
            address = {
                "street": row["street"],
                "city": row["city"],
                "postal_code": row["postal_code"],
                "district": row["district"],
            }

        return CertificationDetailResponse(
            id=row["id"],
            breeder_id=row["breeder_id"],
            admin_id=row["admin_id"],
            application_date=row["application_date"],
            score=row["score"],
            status=row["status"],
            rejection_reason=rejection,
            decision_date=row["decision_date"],
            description=row["description"],
            website=row["website"],
            instagram=row["instagram"],
            facebook=row["facebook"],
            whatsapp=row["whatsapp"],
            breeder_name=row["breeder_name"],
            breeder_email=row["breeder_email"],
            breeder_phone=row["breeder_phone"],
            breeder_photo=row["breeder_photo"],
            registered_date=row["registered_date"],
            address=address,
        )


# ── State Transitions ─────────────────────────────────────────


@router.put("/applications/{application_id}/start-review")
async def start_review(application_id: int, body: StartReviewRequest):
    """
    APPLICANT → IN_REVIEW
    Admin starts reviewing the application.
    """
    async with get_db_context() as conn:
        row = await conn.fetchrow(
            "SELECT id, status FROM certification WHERE id = $1", application_id
        )
        if not row:
            raise HTTPException(status_code=404, detail="Application not found")
        if row["status"] != "APPLICANT":
            raise HTTPException(
                status_code=400,
                detail=f"Can only start review from APPLICANT status (current: '{row['status']}')"
            )

        await conn.execute(
            """
            UPDATE certification
            SET status = 'IN_REVIEW',
                admin_id = $1
            WHERE id = $2
            """,
            body.admin_id,
            application_id,
        )
        return {"message": "Application moved to review", "id": application_id}


@router.put("/applications/{application_id}/needs-improvement")
async def needs_improvement(application_id: int, body: NeedsImprovementRequest):
    """
    IN_REVIEW | NEEDS_IMPROVEMENT → NEEDS_IMPROVEMENT
    Admin sends per-field feedback for the breeder to improve.
    """
    async with get_db_context() as conn:
        row = await conn.fetchrow(
            "SELECT id, status FROM certification WHERE id = $1", application_id
        )
        if not row:
            raise HTTPException(status_code=404, detail="Application not found")
        if row["status"] not in ("IN_REVIEW", "NEEDS_IMPROVEMENT"):
            raise HTTPException(
                status_code=400,
                detail=f"Can only request improvements from IN_REVIEW or NEEDS_IMPROVEMENT (current: '{row['status']}')"
            )

        rejection_json = json.dumps(body.rejection_reason)

        await conn.execute(
            """
            UPDATE certification
            SET status = 'NEEDS_IMPROVEMENT',
                rejection_reason = $1::jsonb,
                decision_date = $2,
                admin_id = $3
            WHERE id = $4
            """,
            rejection_json,
            date.today(),
            body.admin_id,
            application_id,
        )
        return {"message": "Application marked as needs improvement", "id": application_id}


@router.put("/applications/{application_id}/approve")
async def approve_application(application_id: int, body: ApproveApplicationRequest, background_tasks: BackgroundTasks):
    """
    IN_REVIEW | NEEDS_IMPROVEMENT → APPROVED
    Approve a breeder certification application.
    """
    async with get_db_context() as conn:
        row = await conn.fetchrow(
            """
            SELECT c.id, c.status, c.breeder_id, u.email, u.name 
            FROM certification c
            JOIN "user" u ON u.id = c.breeder_id
            WHERE c.id = $1
            """,
            application_id,
        )
        if not row:
            raise HTTPException(status_code=404, detail="Application not found")
        if row["status"] not in ("IN_REVIEW", "NEEDS_IMPROVEMENT"):
            raise HTTPException(
                status_code=400,
                detail=f"Can only approve from IN_REVIEW or NEEDS_IMPROVEMENT (current: '{row['status']}')"
            )

        await conn.execute(
            """
            UPDATE certification
            SET status = 'APPROVED',
                score = $1,
                rejection_reason = NULL,
                decision_date = $2,
                admin_id = $3
            WHERE id = $4
            """,
            body.score,
            date.today(),
            body.admin_id,
            application_id,
        )

        subject = "Candidatura de Criador Aprovada!"
        email_body = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: Arial, sans-serif; color: #333; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }}
                .container {{ width: 100%; max-width: 600px; margin: 20px auto; background-color: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }}
                .header {{ background-color: #4CAF50; color: #ffffff; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; margin: -30px -30px 20px -30px; }}
                h1 {{ margin: 0; font-size: 24px; }}
                h2 {{ color: #4CAF50; font-size: 20px; border-bottom: 2px solid #eee; padding-bottom: 5px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>WannaPet</h1>
                </div>
                <h2>Candidatura Aprovada!</h2>
                <p>Olá {row['name']},</p>
                <p>Parabéns! A sua candidatura de criador na WannaPet foi <strong>aprovada</strong>.</p>
                <p>Já pode iniciar sessão na plataforma para começar a gerir as suas ninhadas e conectar-se com potenciais adotantes.</p>
                <p style="margin-top: 30px; font-size: 14px; color: #777;">&copy; 2026 WannaPet. Todos os direitos reservados.</p>
            </div>
        </body>
        </html>
        """
        
        background_tasks.add_task(
            email_service.send_email,
            to_email=row["email"],
            subject=subject,
            body=email_body,
            is_html=True
        )

        return {"message": "Application approved successfully", "id": application_id}


@router.put("/applications/{application_id}/reject")
async def reject_application(application_id: int, body: RejectApplicationRequest, background_tasks: BackgroundTasks):
    """
    IN_REVIEW | NEEDS_IMPROVEMENT → REJECTED
    Reject a breeder certification application with per-field comments.
    """
    async with get_db_context() as conn:
        row = await conn.fetchrow(
            """
            SELECT c.id, c.status, c.breeder_id, u.email, u.name 
            FROM certification c
            JOIN "user" u ON u.id = c.breeder_id
            WHERE c.id = $1
            """,
            application_id,
        )
        if not row:
            raise HTTPException(status_code=404, detail="Application not found")
        if row["status"] not in ("IN_REVIEW", "NEEDS_IMPROVEMENT"):
            raise HTTPException(
                status_code=400,
                detail=f"Can only reject from IN_REVIEW or NEEDS_IMPROVEMENT (current: '{row['status']}')"
            )

        rejection_json = json.dumps(body.rejection_reason)

        await conn.execute(
            """
            UPDATE certification
            SET status = 'REJECTED',
                rejection_reason = $1::jsonb,
                decision_date = $2,
                admin_id = $3
            WHERE id = $4
            """,
            rejection_json,
            date.today(),
            body.admin_id,
            application_id,
        )

        reasons_html = "<ul>"
        for field, reason in body.rejection_reason.items():
            reasons_html += f"<li><strong>{field.replace('_', ' ').title()}:</strong> {reason}</li>"
        reasons_html += "</ul>"

        subject = "Atualização da Candidatura - Ação Necessária"
        email_body = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: Arial, sans-serif; color: #333; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }}
                .container {{ width: 100%; max-width: 600px; margin: 20px auto; background-color: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }}
                .header {{ background-color: #f44336; color: #ffffff; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; margin: -30px -30px 20px -30px; }}
                h1 {{ margin: 0; font-size: 24px; }}
                h2 {{ color: #f44336; font-size: 20px; border-bottom: 2px solid #eee; padding-bottom: 5px; }}
                .reasons {{ background: #fef0f0; padding: 15px; border-left: 4px solid #f44336; margin-top: 20px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>WannaPet</h1>
                </div>
                <h2>Atualização do Estado da Candidatura</h2>
                <p>Olá {row['name']},</p>
                <p>Analisámos a sua candidatura de criador. Infelizmente, não podemos aprová-la neste momento porque necessitamos de algumas alterações ou informações adicionais.</p>
                
                <div class="reasons">
                    <h3>Feedback sobre a sua candidatura:</h3>
                    {reasons_html}
                </div>
                
                <p>Inicie sessão na sua conta WannaPet, reveja as alterações solicitadas e atualize os detalhes da sua candidatura.</p>
                <p style="margin-top: 30px; font-size: 14px; color: #777;">&copy; 2026 WannaPet. Todos os direitos reservados.</p>
            </div>
        </body>
        </html>
        """
        
        background_tasks.add_task(
            email_service.send_email,
            to_email=row["email"],
            subject=subject,
            body=email_body,
            is_html=True
        )

        return {"message": "Application rejected successfully", "id": application_id}


@router.put("/applications/{application_id}/suspend")
async def suspend_application(application_id: int, body: SuspendApplicationRequest):
    """
    APPROVED → APPLICANT
    Suspend a breeder's badge. The breeder loses access but the application
    goes back to pending and can be re-approved in the future.
    """
    async with get_db_context() as conn:
        row = await conn.fetchrow(
            "SELECT id, status FROM certification WHERE id = $1", application_id
        )
        if not row:
            raise HTTPException(status_code=404, detail="Application not found")
        if row["status"] != "APPROVED":
            raise HTTPException(
                status_code=400,
                detail=f"Can only suspend an APPROVED application (current: '{row['status']}')"
            )

        reason_json = None
        if body.reason:
            reason_json = json.dumps({"suspension": body.reason})

        await conn.execute(
            """
            UPDATE certification
            SET status = 'APPLICANT',
                score = NULL,
                rejection_reason = $1::jsonb,
                decision_date = $2,
                admin_id = $3
            WHERE id = $4
            """,
            reason_json,
            date.today(),
            body.admin_id,
            application_id,
        )
        return {"message": "Breeder badge suspended — moved to pending", "id": application_id}


@router.put("/applications/{application_id}/revoke")
async def revoke_application(application_id: int, body: RevokeApplicationRequest):
    """
    APPROVED → REJECTED
    Revoke a breeder's badge permanently with per-field justification.
    """
    async with get_db_context() as conn:
        row = await conn.fetchrow(
            "SELECT id, status FROM certification WHERE id = $1", application_id
        )
        if not row:
            raise HTTPException(status_code=404, detail="Application not found")
        if row["status"] != "APPROVED":
            raise HTTPException(
                status_code=400,
                detail=f"Can only revoke an APPROVED application (current: '{row['status']}')"
            )

        rejection_json = json.dumps(body.rejection_reason)

        await conn.execute(
            """
            UPDATE certification
            SET status = 'REJECTED',
                score = NULL,
                rejection_reason = $1::jsonb,
                decision_date = $2,
                admin_id = $3
            WHERE id = $4
            """,
            rejection_json,
            date.today(),
            body.admin_id,
            application_id,
        )
        return {"message": "Breeder badge revoked permanently", "id": application_id}


# ── Read-only views ───────────────────────────────────────────


@router.get("/breeders")
async def list_breeders():
    """List approved breeders with litter count and sales metrics."""
    async with get_db_context() as conn:
        rows = await conn.fetch("""
            SELECT
                b.id,
                b.description,
                b.website,
                u.name,
                u.email,
                u.phone_number,
                u.photo,
                u.registered_date,
                a.street,
                a.city,
                a.postal_code,
                a.district,
                c.id     AS certification_id,
                c.status AS certification_status,
                c.score  AS certification_score,
                COALESCE(lc.litter_count, 0) AS litter_count,
                COALESCE(sales.completed_sales, 0) AS completed_sales,
                COALESCE(sales.total_animals, 0)   AS total_animals,
                (SELECT COALESCE(AVG(rating), 0) FROM breeder_review WHERE breeder_id = b.id) AS user_rating,
                (SELECT COUNT(*) FROM breeder_review WHERE breeder_id = b.id) AS review_count
            FROM breeder b
            JOIN "user" u ON b.id = u.id
            LEFT JOIN address a ON u.address_id = a.id
            LEFT JOIN certification c ON c.breeder_id = b.id
            LEFT JOIN LATERAL (
                SELECT COUNT(*) AS litter_count
                FROM litter l
                WHERE l.breeder_id = b.id
            ) lc ON TRUE
            LEFT JOIN LATERAL (
                SELECT
                    COUNT(*)                                          AS total_animals,
                    COUNT(*) FILTER (WHERE ad.status = 'COMPLETED')   AS completed_sales
                FROM pet p
                JOIN litter l2 ON p.litter_id = l2.id
                LEFT JOIN adoption ad ON ad.pet_id = p.id
                WHERE l2.breeder_id = b.id
            ) sales ON TRUE
            WHERE c.status = 'APPROVED'
            ORDER BY u.registered_date DESC
        """)
        results = []
        for row in rows:
            address = None
            if row["street"]:
                address = {
                    "street": row["street"],
                    "city": row["city"],
                    "postal_code": row["postal_code"],
                    "district": row["district"],
                }
            total_animals = row["total_animals"]
            completed_sales = row["completed_sales"]
            sales_percentage = round((completed_sales / total_animals) * 100, 1) if total_animals > 0 else 0.0
            results.append({
                "id": row["id"],
                "description": row["description"],
                "website": row["website"],
                "name": row["name"],
                "email": row["email"],
                "phone_number": row["phone_number"],
                "photo": row["photo"],
                "registered_date": str(row["registered_date"]) if row["registered_date"] else None,
                "address": address,
                "certification_id": row["certification_id"],
                "certification_status": row["certification_status"],
                "certification_score": row["certification_score"],
                "litter_count": row["litter_count"],
                "completed_sales": completed_sales,
                "total_animals": total_animals,
                "sales_percentage": sales_percentage,
                "user_rating": row["user_rating"],
                "review_count": row["review_count"],
            })
        return results


@router.get("/litters")
async def list_litters():
    """List all litters with breeder info, species and race."""
    async with get_db_context() as conn:
        rows = await conn.fetch("""
            SELECT
                l.id,
                l.name,
                l.birth_date,
                COALESCE(COUNT(p.id), 0) AS number_of_puppies,
                l.description,
                l.status,
                s.name  AS species_name,
                r.name  AS race_name,
                u.name  AS breeder_name
            FROM litter l
            JOIN species s ON l.species_id = s.id
            JOIN race r    ON l.race_id = r.id
            JOIN breeder b ON l.breeder_id = b.id
            JOIN "user" u  ON b.id = u.id
            LEFT JOIN pet p ON p.litter_id = l.id
            GROUP BY l.id, l.name, l.birth_date, l.description, l.status, s.name, r.name, u.name
            ORDER BY l.birth_date DESC
        """)
        results = []
        for row in rows:
            results.append({
                "id": row["id"],
                "name": row["name"],
                "birth_date": str(row["birth_date"]) if row["birth_date"] else None,
                "number_of_puppies": row["number_of_puppies"],
                "description": row["description"],
                "status": row["status"],
                "species_name": row["species_name"],
                "race_name": row["race_name"],
                "breeder_name": row["breeder_name"],
            })
        return results

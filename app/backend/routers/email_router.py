import asyncio
from fastapi import APIRouter, HTTPException
from database import get_db_context
from schemas import ScheduleEmailRequest, EmailHistoryResponse
from email_service import email_service
from typing import List
from datetime import datetime

router = APIRouter(prefix="/admin/emails", tags=["emails"])

@router.get("/users")
async def list_users_for_email():
    """Get all users to display in the email selection list."""
    async with get_db_context() as conn:
        rows = await conn.fetch("SELECT id, name, email FROM \"user\" WHERE email IS NOT NULL ORDER BY name ASC")
        return [{"id": row["id"], "name": row["name"], "email": row["email"]} for row in rows]

@router.post("/schedule")
async def schedule_emails(request: ScheduleEmailRequest):
    """
    Schedule or send emails. Currently sends immediately if scheduled for now,
    or logs properties for future background workers execution (e.g. celery / apscheduler) for later periods.
    """
    if not request.emails:
        raise HTTPException(status_code=400, detail="No emails provided")
    
    if request.scheduled_at:
        now = datetime.now(request.scheduled_at.tzinfo) if request.scheduled_at.tzinfo else datetime.utcnow()
    else:
        now = datetime.utcnow()
        
    # Simple logic: If it's scheduled for the past, or very close to now, just send it now.
    # A true scheduler needs async workers (Celery/APScheduler)
    if not request.scheduled_at or request.scheduled_at <= now:
        try:
            # We use bcc so recipients don't see each other's emails
            success = await asyncio.wait_for(
                asyncio.to_thread(
                    email_service.send_email,
                    to_email="admin@wannapet.com", # Admin copy
                    bcc=request.emails,
                    subject=request.subject,
                    body=request.body,
                    is_html=request.is_html
                ),
                timeout=30
            )
            if success:
                async with get_db_context() as conn:
                    await conn.execute(
                        """
                        INSERT INTO email_history (subject, body, recipients, is_html, scheduled_at, period, status)
                        VALUES ($1, $2, $3, $4, $5, $6, 'SENT')
                        """,
                        request.subject, request.body, request.emails, request.is_html, now.replace(tzinfo=None), request.period
                    )
                return {"message": "Email sent successfully", "is_scheduled": False, "recurrence": request.period}
            else:
                raise HTTPException(status_code=500, detail="Failed to send email.")
        except asyncio.TimeoutError:
            raise HTTPException(status_code=504, detail="Email send timed out.")
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
    else:
        # Save to DB for a background worker to pick up eventually.
        async with get_db_context() as conn:
            await conn.execute(
                """
                INSERT INTO email_history (subject, body, recipients, is_html, scheduled_at, period, status)
                VALUES ($1, $2, $3, $4, $5, $6, 'SCHEDULED')
                """,
                request.subject, request.body, request.emails, request.is_html, request.scheduled_at.replace(tzinfo=None), request.period
            )
        return {"message": f"Email successfully scheduled for {request.scheduled_at}", "is_scheduled": True, "recurrence": request.period}

@router.get("/history", response_model=List[EmailHistoryResponse])
async def get_email_history():
    """Retrieve history of sent and scheduled emails."""
    async with get_db_context() as conn:
        rows = await conn.fetch("SELECT * FROM email_history ORDER BY created_at DESC")
        return [dict(row) for row in rows]

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from database import init_db, close_db, get_db, get_db_context
from email_service import email_service
import asyncio
from routers.admin import router as admin_router
from routers.breeders import router as breeders_apply_router
from routers.breeders import breeders_router
from routers.litters import router as litters_router
from routers.users import router as users_router
from routers.species import router as species_router
from routers.races import router as races_router
from routers.races import sync_public_dog_breeds
from routers.adoptions import router as adoptions_router
from routers.email_router import router as email_router
from routers.coupons import router as coupons_router
import os
from routers.auth import auth_router
from routers.benefits import router as benefits_router
from routers.geocoding import close_geocoding_http_client, router as geocoding_router

async def email_scheduler_task():
    while True:
        try:
            async with get_db_context() as conn:
                # Find scheduled emails whose time has passed
                rows = await conn.fetch("SELECT id, subject, body, recipients, is_html, period FROM email_history WHERE status = 'SCHEDULED' AND scheduled_at <= timezone('UTC', now())")
                for row in rows:
                    # Send email
                    success = email_service.send_email(
                        to_email="admin@wannapet.com",
                        bcc=row['recipients'],
                        subject=row['subject'],
                        body=row['body'],
                        is_html=row['is_html']
                    )
                    
                    if success:
                        if row['period'] == 'once':
                            await conn.execute("UPDATE email_history SET status = 'SENT' WHERE id = $1", row['id'])
                        else:
                            # Update next scheduled_at
                            period_to_interval = {
                                'daily': '1 day',
                                'weekly': '1 week',
                                'monthly': '1 month',
                            }
                            interval = period_to_interval.get(row['period'])
                            if interval is None:
                                await conn.execute("UPDATE email_history SET status = 'FAILED' WHERE id = $1", row['id'])
                                continue

                            await conn.execute(
                                "UPDATE email_history SET scheduled_at = scheduled_at + $1::interval WHERE id = $2",
                                interval,
                                row['id'],
                            )
                    else:
                        await conn.execute("UPDATE email_history SET status = 'FAILED' WHERE id = $1", row['id'])
        except Exception as e:
            print(f"Error in background email scheduler: {e}")
            
        await asyncio.sleep(60)

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    try:
        async with get_db_context() as conn:
            await sync_public_dog_breeds(conn)
    except Exception as exc:
        print(f"Error syncing public dog breeds: {exc}")
    scheduler = asyncio.create_task(email_scheduler_task())
    try:
        yield
    finally:
        scheduler.cancel()
        await close_geocoding_http_client()
        await close_db()

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[f"http://{os.getenv('APP_HOST', 'localhost:3000')}"] ,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin_router)
app.include_router(benefits_router, prefix="/admin")
app.include_router(litters_router)
app.include_router(users_router)
app.include_router(species_router)
app.include_router(races_router)
app.include_router(email_router)


@app.get("/")
async def root():
    return {"message": "Hello, Wannapet!"}

app.include_router(auth_router, prefix="/auth", tags=["auth"])
app.include_router(adoptions_router)
app.include_router(breeders_apply_router)
app.include_router(breeders_router, prefix="/breeders")
app.include_router(geocoding_router, tags=["geocoding"])
app.include_router(coupons_router)

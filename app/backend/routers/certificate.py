from fastapi import APIRouter
from fastapi.responses import FileResponse

certificate_router = APIRouter(prefix="/certificate", tags=["certificate"])


@certificate_router.get("/info")
async def get_certificate_info():
    """Serve the certified badge info page"""
    return FileResponse("static/certified-badge-info.html")
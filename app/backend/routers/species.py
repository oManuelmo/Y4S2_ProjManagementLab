from typing import List, Optional

import asyncpg
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from database import get_db

router = APIRouter(tags=["species"])


class SpeciesResponse(BaseModel):
	id: int
	name: str


@router.get("/species", response_model=List[SpeciesResponse])
async def list_species(conn: asyncpg.Connection = Depends(get_db)):
	sql = "SELECT id, name FROM species ORDER BY name"
	rows = await conn.fetch(sql)
	return [SpeciesResponse(id=row["id"], name=row["name"]) for row in rows]

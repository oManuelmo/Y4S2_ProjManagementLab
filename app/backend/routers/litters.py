from datetime import date
from typing import List, Optional
from pathlib import Path

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Request, File, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel

from database import get_db
from routers.auth import UserService

from .coupons import create_coupon, CouponType

router = APIRouter(prefix="/litters", tags=["litters"])


class LitterResponse(BaseModel):
	id: int
	name: str
	species: str
	breed: str
	status: Optional[str] = None
	age: str
	birth_date: Optional[str] = None
	number_of_puppies: int
	number_adopted: int = 0
	description: Optional[str] = None
	breeder_name: str
	breeder_id: int
	address_street: str
	address_city: str
	address_postal_code: str
	address_district: str
	race_color: Optional[str] = None


class LitterPetResponse(BaseModel):
	id: int
	name: str
	species: str
	breed: str
	status: str
	photo: Optional[str] = None


class PetInput(BaseModel):
	name: str
	photo: Optional[str] = None


class CreateLitterRequest(BaseModel):
	name: str
	species_id: int
	race_id: int
	birth_date: str
	number_of_puppies: Optional[int] = None
	description: str
	address_street: str
	address_city: str
	address_postal_code: str
	address_district: str
	pets: List[PetInput]


class UpdateLitterRequest(BaseModel):
	name: str
	description: str
	status: Optional[str] = None
	birth_date: Optional[str] = None


class UpdatePetRequest(BaseModel):
	name: str
	status: Optional[str] = None
	photo: Optional[str] = None


@router.get("/", response_model=List[LitterResponse])
async def list_litters(conn: asyncpg.Connection = Depends(get_db)):
	sql = """
		SELECT
			l.id,
			l.name,
			l.birth_date,
			COALESCE(COUNT(p.id), 0) AS number_of_puppies,
			COALESCE(SUM(CASE WHEN p.status = 'ADOPTED' THEN 1 ELSE 0 END), 0) AS number_adopted,
			l.status,
			l.description,
			r.name AS breed,
 			r.color AS race_color,
			s.name AS species,
			u.name AS breeder_name,
			u.id AS breeder_id,
			a.street AS address_street,
			a.city AS address_city,
			a.postal_code AS address_postal_code,
			a.district AS address_district
		FROM litter l
		JOIN race r ON r.id = l.race_id
		JOIN species s ON s.id = l.species_id
		JOIN "user" u ON u.id = l.breeder_id
		JOIN address a ON a.id = l.address_id
		LEFT JOIN pet p ON p.litter_id = l.id
		GROUP BY
			l.id,
			l.name,
			l.birth_date,
			l.status,
			l.description,
			r.name,
			r.color,
			s.name,
			u.name,
			u.id,
			a.street,
			a.city,
			a.postal_code,
			a.district
		ORDER BY l.id
	"""

	rows = await conn.fetch(sql)
	today = date.today()

	litters: List[LitterResponse] = []
	for row in rows:
		birth_date = row["birth_date"]
		age_months = (today.year - birth_date.year) * 12 + (today.month - birth_date.month)

		litters.append(
			LitterResponse(
				id=row["id"],
				name=row["name"],
				species=row["species"],
				breed=row["breed"],
				status=str(row["status"]) if row["status"] is not None else None,
				age=f"{max(age_months, 0)} meses",
				birth_date=birth_date.isoformat() if birth_date is not None else None,
				number_of_puppies=row["number_of_puppies"],
				number_adopted=row["number_adopted"] or 0,
				description=row["description"],
				breeder_name=row["breeder_name"],
				breeder_id=row["breeder_id"],
				address_street=row["address_street"],
				address_city=row["address_city"],
				address_postal_code=row["address_postal_code"],
				address_district=row["address_district"],
				race_color=row["race_color"] if row["race_color"] is not None else None,
			)
		)

	return litters


@router.get("/{litter_id}", response_model=LitterResponse)
async def get_litter(litter_id: int, conn: asyncpg.Connection = Depends(get_db)):
	sql = """
		SELECT
			l.id,
			l.name,
			l.birth_date,
			COALESCE(COUNT(p.id), 0) AS number_of_puppies,
			COALESCE(SUM(CASE WHEN p.status = 'ADOPTED' THEN 1 ELSE 0 END), 0) AS number_adopted,
			l.status,
			l.description,
			r.name AS breed,
            r.color AS race_color,
			s.name AS species,
			u.name AS breeder_name,
			u.id AS breeder_id,
			a.street AS address_street,
			a.city AS address_city,
			a.postal_code AS address_postal_code,
			a.district AS address_district
		FROM litter l
		JOIN race r ON r.id = l.race_id
		JOIN species s ON s.id = l.species_id
		JOIN "user" u ON u.id = l.breeder_id
		JOIN address a ON a.id = l.address_id
		LEFT JOIN pet p ON p.litter_id = l.id
		WHERE l.id = $1
		GROUP BY
			l.id,
			l.name,
			l.birth_date,
			l.status,
			l.description,
			r.name,
			r.color,
			s.name,
			u.name,
			u.id,
			a.street,
			a.city,
			a.postal_code,
			a.district
	"""

	row = await conn.fetchrow(sql, litter_id)
	if not row:
		raise HTTPException(status_code=404, detail="Litter not found")

	birth_date = row["birth_date"]
	today = date.today()
	age_months = (today.year - birth_date.year) * 12 + (today.month - birth_date.month)

	return LitterResponse(
		id=row["id"],
		name=row["name"],
		species=row["species"],
		breed=row["breed"],
		status=str(row["status"]) if row["status"] is not None else None,
		age=f"{max(age_months, 0)} meses",
		birth_date=birth_date.isoformat() if birth_date is not None else None,
		number_of_puppies=row["number_of_puppies"],
		number_adopted=row["number_adopted"] or 0,
		description=row["description"],
		breeder_name=row["breeder_name"],
		breeder_id=row["breeder_id"],
		address_street=row["address_street"],
		address_city=row["address_city"],
		address_postal_code=row["address_postal_code"],
		address_district=row["address_district"],
		race_color=row["race_color"] if row["race_color"] is not None else None,
	)


@router.get("/{litter_id}/images")
async def get_litter_images(litter_id: int, conn: asyncpg.Connection = Depends(get_db)):
	"""Get all images for a litter"""
	sql = "SELECT id, path FROM file WHERE litter_id = $1 ORDER BY id"
	rows = await conn.fetch(sql, litter_id)
	result = []
	for row in rows:
		path = row["path"]
		if isinstance(path, str):
			if path.startswith("data:"):
				url = path
			elif path.startswith("http://") or path.startswith("https://"):
				url = path
			else:
				url = f"/api/litters/images/{row['id']}"
		else:
			url = f"/api/litters/images/{row['id']}"
		result.append({"id": row["id"], "path": path, "url": url})
	return result


@router.get("/{litter_id}/pets", response_model=List[LitterPetResponse])
async def get_litter_pets(litter_id: int, conn: asyncpg.Connection = Depends(get_db)):
	"""Get pets associated with a single litter."""
	litter_exists = await conn.fetchval("SELECT 1 FROM litter WHERE id = $1", litter_id)
	if not litter_exists:
		raise HTTPException(status_code=404, detail="Litter not found")

	sql = """
		SELECT
			p.id,
			p.name,
			s.name AS species,
			r.name AS breed,
 			r.color AS race_color,
			p.status,
			p.photo
		FROM pet p
		JOIN litter l ON l.id = p.litter_id
		JOIN species s ON s.id = l.species_id
		JOIN race r ON r.id = l.race_id
		WHERE p.litter_id = $1
		ORDER BY p.id
	"""

	rows = await conn.fetch(sql, litter_id)

	return [
		LitterPetResponse(
			id=row["id"],
			name=row["name"],
			species=row["species"],
			breed=row["breed"],
			status=str(row["status"]),
			photo=row["photo"],
		)
		for row in rows
	]


@router.get("/images/{image_id}")
async def get_litter_image_file(image_id: int, conn: asyncpg.Connection = Depends(get_db)):
	"""Serve a litter image file stored on disk (legacy records)."""
	row = await conn.fetchrow("SELECT path, ext FROM file WHERE id = $1", image_id)
	if not row:
		raise HTTPException(status_code=404, detail="Image not found")

	stored_path = row["path"]
	if not isinstance(stored_path, str) or stored_path.startswith("data:"):
		raise HTTPException(status_code=400, detail="Image is not a file path")

	ext = (row["ext"] or "")
	if isinstance(ext, str):
		ext = ext.strip()
	else:
		ext = ""
	if ext and not ext.startswith("."):
		ext = f".{ext}"

	# Support legacy values like '/uploads/litters/x.jpg' and relative values like 'uploads/litters/x.jpg'
	relative_path = stored_path.lstrip("/")
	if relative_path.startswith("app/"):
		relative_path = relative_path[4:]

	# If the stored path has no suffix but ext is available, append it.
	if ext and Path(relative_path).suffix == "":
		relative_path = f"{relative_path}{ext}"

	full_path = (Path("/app") / relative_path).resolve()
	app_root = Path("/app").resolve()
	if app_root not in full_path.parents and full_path != app_root:
		raise HTTPException(status_code=400, detail="Invalid image path")

	if not full_path.exists() or not full_path.is_file():
		raise HTTPException(status_code=404, detail="Image file not found")

	ext = (ext or "").lower()
	media_type_map = {
		'.jpg': 'image/jpeg',
		'.jpeg': 'image/jpeg',
		'.png': 'image/png',
		'.gif': 'image/gif',
		'.webp': 'image/webp',
	}
	media_type = media_type_map.get(ext, 'application/octet-stream')

	return FileResponse(path=full_path, media_type=media_type)


@router.post("/", response_model=LitterResponse)
async def create_litter(
	request: Request,
	litter: CreateLitterRequest,
	conn: asyncpg.Connection = Depends(get_db),
	user_id: int = Depends(UserService.get_user_id_from_token)
):
	# Only APPROVED breeders can announce/create litters
	breeder_row = await conn.fetchrow(
		"""
		SELECT b.id, c.status AS certification_status
		FROM breeder b
		LEFT JOIN certification c ON c.breeder_id = b.id
		WHERE b.id = $1
		""",
		user_id,
	)
	if not breeder_row:
		raise HTTPException(status_code=403, detail="Only breeders can create litters")

	cert_status = breeder_row["certification_status"]
	if str(cert_status) != "APPROVED":
		raise HTTPException(
			status_code=403,
			detail="Only APPROVED breeders can create litters",
		)

	# Parse birth_date string to date object
	from datetime import datetime
	try:
		birth_date = datetime.strptime(litter.birth_date, "%Y-%m-%d").date()
	except ValueError:
		raise HTTPException(
			status_code=400,
			detail="birth_date must be in YYYY-MM-DD format",
		)

	if not litter.pets or len(litter.pets) == 0:
		raise HTTPException(status_code=400, detail="At least one pet is required")

	for pet in litter.pets:
		if not pet.name or not pet.name.strip():
			raise HTTPException(status_code=400, detail="Pet name cannot be empty")

	pet_count = len(litter.pets)

	async with conn.transaction():
		address_id = await conn.fetchval(
			"""INSERT INTO address (street, city, postal_code, district)
			   VALUES ($1, $2, $3, $4) RETURNING id""",
			litter.address_street,
			litter.address_city,
			litter.address_postal_code,
			litter.address_district,
		)

		result = await conn.fetchval(
			"""INSERT INTO litter (breeder_id, name, species_id, race_id, birth_date, number_of_puppies, description, status, address_id)
			   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			   RETURNING id""",
			user_id,
			litter.name,
			litter.species_id,
			litter.race_id,
			birth_date,
			pet_count,
			litter.description,
			"AVAILABLE",
			address_id,
		)

		await conn.executemany(
			"""
			INSERT INTO pet (litter_id, name, status, photo)
			VALUES ($1, $2, 'AVAILABLE', $3)
			""",
			[(result, pet.name, pet.photo) for pet in litter.pets],
		)

	if not result:
		raise HTTPException(status_code=400, detail="Failed to create litter")

	for _ in range(len(litter.pets)):
		await create_coupon(user_id, CouponType.RACAO, conn) # One for the breeder
		await create_coupon(user_id, CouponType.RACAO, conn) # Another to give to the tutor
	for _ in range(2):
		await create_coupon(user_id, CouponType.CONSULTA, conn) # Two for the reproductive animals

	# Fetch the created litter
	return await get_litter(result, conn)


@router.put("/{litter_id}", response_model=LitterResponse)
async def update_litter(
	litter_id: int,
	litter: UpdateLitterRequest,
	conn: asyncpg.Connection = Depends(get_db),
	user_id: int = Depends(UserService.get_user_id_from_token)
):
	# Verify the litter belongs to the authenticated user
	owner = await conn.fetchval("SELECT breeder_id FROM litter WHERE id = $1", litter_id)
	if owner != user_id:
		raise HTTPException(status_code=403, detail="Not authorized to update this litter")

	# Get the current status if not provided
	current_status = None
	if litter.status is None:
		current_status = await conn.fetchval("SELECT status FROM litter WHERE id = $1", litter_id)

	status_to_use = litter.status if litter.status is not None else current_status

	# Handle optional birth_date update
	if litter.birth_date is not None:
		from datetime import datetime as _dt
		try:
			_bd = _dt.strptime(litter.birth_date, "%Y-%m-%d").date()
		except ValueError:
			raise HTTPException(status_code=400, detail="birth_date must be in YYYY-MM-DD format")
		await conn.execute(
			"""
			UPDATE litter
			SET name = $1, description = $2, status = $3, birth_date = $4
			WHERE id = $5
			""",
			litter.name,
			litter.description,
			status_to_use,
			_bd,
			litter_id
		)
	else:
		await conn.execute(
			"""
			UPDATE litter
			SET name = $1, description = $2, status = $3
			WHERE id = $4
			""",
			litter.name,
			litter.description,
			status_to_use,
			litter_id
		)

	# Fetch the updated litter
	return await get_litter(litter_id, conn)



@router.put("/{litter_id}/pets/{pet_id}")
async def update_pet(
	litter_id: int,
	pet_id: int,
	pet: UpdatePetRequest,
	user_id: int = Depends(UserService.get_user_id_from_token),
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Update a pet's name, status, and photo. Only the litter owner can do this."""
	owner = await conn.fetchval("SELECT breeder_id FROM litter WHERE id = $1", litter_id)
	if owner != user_id:
		raise HTTPException(status_code=403, detail="Not authorized to update pets in this litter")

	pet_litter = await conn.fetchval("SELECT litter_id FROM pet WHERE id = $1", pet_id)
	if pet_litter != litter_id:
		raise HTTPException(status_code=404, detail="Pet not found in this litter")

	await conn.execute(
		"UPDATE pet SET name = $1, status = $2, photo = $3 WHERE id = $4",
		pet.name,
		pet.status or 'AVAILABLE',
		pet.photo,
		pet_id
	)
	return {"message": "Pet updated successfully"}


@router.post("/{litter_id}/upload-images", status_code=status.HTTP_200_OK)
async def upload_litter_images(
	litter_id: int,
	files: List[UploadFile] = File(...),
	user_id: int = Depends(UserService.get_user_id_from_token),
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Upload images for a litter"""
	# Verify the litter belongs to the authenticated user
	owner = await conn.fetchval("SELECT breeder_id FROM litter WHERE id = $1", litter_id)
	if owner != user_id:
		raise HTTPException(status_code=403, detail="Not authorized to upload images for this litter")

	if not files or len(files) == 0:
		raise HTTPException(status_code=400, detail="No files provided")

	import base64
	uploaded_count = 0

	for file in files:
		try:
			# Validate file type
			if not file.content_type or not file.content_type.startswith('image/'):
				raise HTTPException(status_code=400, detail=f"File {file.filename} must be an image")

			# Read file content
			content = await file.read()

			# Validate file size (max 10MB)
			if len(content) > 10 * 1024 * 1024:
				raise HTTPException(status_code=400, detail=f"File {file.filename} is too large (max 10MB)")

			# Create a data URL to store in database
			data_url = f"data:{file.content_type};base64,{base64.b64encode(content).decode()}"

			# Get file extension
			ext = file.filename.split('.')[-1].lower() if file.filename else ''
			if ext and not ext.startswith('.'):
				ext = f".{ext}"

			# Store file record in database
			await conn.execute(
				'INSERT INTO file (path, ext, litter_id) VALUES ($1, $2, $3)',
				data_url,
				ext,
				litter_id
			)
			uploaded_count += 1
		except HTTPException:
			raise
		except Exception as e:
			print(f"Error uploading file {file.filename}: {str(e)}")
			raise HTTPException(status_code=400, detail=f"Error uploading {file.filename}: {str(e)}")

	return {"message": f"{uploaded_count} image(s) uploaded successfully", "count": uploaded_count}


@router.delete("/{litter_id}/images/{image_id}", status_code=status.HTTP_200_OK)
async def delete_litter_image(
	litter_id: int,
	image_id: int,
	user_id: int = Depends(UserService.get_user_id_from_token),
	conn: asyncpg.Connection = Depends(get_db)
):
	"""Delete an image from a litter"""
	# Verify the litter belongs to the authenticated user
	owner = await conn.fetchval("SELECT breeder_id FROM litter WHERE id = $1", litter_id)
	if owner != user_id:
		raise HTTPException(status_code=403, detail="Not authorized to delete images from this litter")

	# Verify the image belongs to this litter
	image_owner = await conn.fetchval("SELECT litter_id FROM file WHERE id = $1", image_id)
	if image_owner != litter_id:
		raise HTTPException(status_code=404, detail="Image not found")

	# Delete the image
	await conn.execute("DELETE FROM file WHERE id = $1", image_id)

	return {"message": "Image deleted successfully"}

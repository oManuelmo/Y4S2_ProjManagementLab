from typing import List, Optional, Dict

import asyncpg
import httpx
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from database import get_db

router = APIRouter(tags=["races"])

DOG_SPECIES_NAME = "Cão"
DOG_BREEDS_URL = "https://dog.ceo/api/breeds/list/all"

# Mapeamento de raças de cão para português (pode ter erros)
DOG_BREED_TRANSLATIONS_PT_PT: Dict[str, str] = {
    "Affenpinscher": "Affenpinscher",
    "Afghan Hound": "Galgo Afegão",
    "African Hunting Dog": "Cão de Caça Africano",
    "Airedale Terrier": "Terrier Airedale",
    "Akita": "Akita",
    "Alaskan Malamute": "Alaskan Malamute",
    "American Bulldog": "Bulldog Americano",
    "American Pit Bull Terrier": "Pit Bull Terrier Americano",
    "American Staffordshire Terrier": "Staffordshire Terrier Americano",
    "Australian Cattle Dog": "Boiadeiro Australiano",
    "Australian Shepherd": "Pastor Australiano",
    "Australian Terrier": "Terrier Australiano",
    "Basenji": "Basenji",
    "Basset Hound": "Basset Hound",
    "Beagle": "Beagle",
    "Bearded Collie": "Collie Barbudo",
    "Beauceron": "Beauceron",
    "Bedlington Terrier": "Terrier Bedlington",
    "Belgian Malinois": "Pastor Belga Malinois",
    "Belgian Shepherd Dog": "Pastor Belga",
    "Bernese Mountain Dog": "Boiadeiro Bernês",
    "Bichon Frise": "Bichon Frisé",
    "Black And Tan Coonhound": "Coonhound Preto e Castanho",
    "Bloodhound": "Bloodhound",
    "Bluetick Coonhound": "Bluetick Coonhound",
    "Border Collie": "Border Collie",
    "Border Terrier": "Border Terrier",
    "Borzoi": "Borzoi",
    "Boston Terrier": "Boston Terrier",
    "Bouvier Des Flandres": "Bouvier Des Flandres",
    "Boxer": "Boxer",
    "Boykin Spaniel": "Boykin Spaniel",
    "Brittany": "Bretão",
    "Brussels Griffon": "Griffon de Bruxelas",
    "Bulldog": "Bulldog",
    "Bull Terrier": "Bull Terrier",
    "Cairn Terrier": "Cairn Terrier",
    "Cane Corso": "Cane Corso",
    "Cardigan Welsh Corgi": "Corgi Galês Cardigan",
    "Cavalier King Charles Spaniel": "Cavalier King Charles Spaniel",
    "Chesapeake Bay Retriever": "Chesapeake Bay Retriever",
    "Chihuahua": "Chihuahua",
    "Chinese Crested": "Crista Chinês",
    "Chow Chow": "Chow Chow",
    "Clumber Spaniel": "Clumber Spaniel",
    "Cocker Spaniel": "Cocker Spaniel",
    "Collie": "Collie",
    "Coton De Tulear": "Coton De Tulear",
    "Dachshund": "Dachshund",
    "Dalmatian": "Dálmata",
    "Doberman Pinscher": "Dobermann",
    "Dogo Argentino": "Dogo Argentino",
    "Dutch Shepherd": "Pastor Holandês",
    "English Cocker Spaniel": "Cocker Spaniel Inglês",
    "English Setter": "Setter Inglês",
    "English Springer Spaniel": "Springer Spaniel Inglês",
    "English Toy Spaniel": "Toy Spaniel Inglês",
    "Entlebucher Mountain Dog": "Boiadeiro de Entlebuch",
    "Eskimo Dog": "Cão Esquimó",
    "Finnish Lapphund": "Lapphund Finlandês",
    "Finnish Spitz": "Spitz Finlandês",
    "Flat Coated Retriever": "Flat Coated Retriever",
    "Foxhound": "Foxhound",
    "Fox Terrier": "Fox Terrier",
    "French Bulldog": "Bulldog Francês",
    "German Pinscher": "Pinscher Alemão",
    "German Shepherd": "Pastor Alemão",
    "German Shorthaired Pointer": "Pointer Alemão de Pelo Curto",
    "German Wirehaired Pointer": "Pointer Alemão de Pelo Duro",
    "Giant Schnauzer": "Schnauzer Gigante",
    "Glen Of Imaal Terrier": "Glen Of Imaal Terrier",
    "Golden Retriever": "Golden Retriever",
    "Gordon Setter": "Gordon Setter",
    "Great Dane": "Grande Dinamarquês",
    "Great Pyrenees": "Grande Pirinéus",
    "Greyhound": "Galgo Inglês",
    "Harrier": "Harrier",
    "Havanese": "Havanês",
    "Ibizan Hound": "Ibizan Hound",
    "Icelandic Sheepdog": "Cão de Pastor Islandês",
    "Irish Red And White Setter": "Setter Irlandês Vermelho e Branco",
    "Irish Setter": "Setter Irlandês",
    "Irish Terrier": "Terrier Irlandês",
    "Irish Water Spaniel": "Water Spaniel Irlandês",
    "Irish Wolfhound": "Wolfhound Irlandês",
    "Italian Greyhound": "Galgo Italiano",
    "Japanese Chin": "Chin Japonês",
    "Japanese Spitz": "Spitz Japonês",
    "Keeshond": "Keeshond",
    "Kerry Blue Terrier": "Kerry Blue Terrier",
    "Komondor": "Komondor",
    "Kuvasz": "Kuvasz",
    "Labrador Retriever": "Labrador Retriever",
    "Lakeland Terrier": "Lakeland Terrier",
    "Lancashire Heeler": "Lancashire Heeler",
    "Leonberger": "Leonberger",
    "Lhasa Apso": "Lhasa Apso",
    "Lowchen": "Lowchen",
    "Maltese": "Maltês",
    "Manchester Terrier": "Manchester Terrier",
    "Mastiff": "Mastim",
    "Miniature Bull Terrier": "Bull Terrier Miniatura",
    "Miniature Pinscher": "Pinscher Miniatura",
    "Miniature Schnauzer": "Schnauzer Miniatura",
    "Neapolitan Mastiff": "Mastim Napolitano",
    "Newfoundland": "Terra Nova",
    "Norfolk Terrier": "Norfolk Terrier",
    "Norwegian Buhund": "Buhund Norueguês",
    "Norwegian Elkhound": "Elkhound Norueguês",
    "Norwegian Lundehund": "Lundehund Norueguês",
    "Norwich Terrier": "Norwich Terrier",
    "Nova Scotia Duck Tolling Retriever": "Nova Scotia Duck Tolling Retriever",
    "Old English Sheepdog": "Old English Sheepdog",
    "Otterhound": "Otterhound",
    "Papillon": "Papillon",
    "Parson Russell Terrier": "Parson Russell Terrier",
    "Pekingese": "Pequinês",
    "Pembroke Welsh Corgi": "Corgi Galês Pembroke",
    "Petit Basset Griffon Vendeen": "Petit Basset Griffon Vendeen",
    "Pharaoh Hound": "Pharaoh Hound",
    "Plott": "Plott",
    "Pointer": "Pointer Inglês",
    "Polish Lowland Sheepdog": "Cão de Pastor da Planície Polaca",
    "Pomeranian": "Pomerânia",
    "Poodle": "Caniche",
    "Portuguese Water Dog": "Cão de Água Português",
    "Pug": "Pug",
    "Puli": "Puli",
    "Pyrenean Shepherd": "Pastor dos Pirinéus",
    "Rat Terrier": "Rat Terrier",
    "Redbone Coonhound": "Redbone Coonhound",
    "Rhodesian Ridgeback": "Rhodesian Ridgeback",
    "Rottweiler": "Rottweiler",
    "Russian Toy": "Toy Russo",
    "Saint Bernard": "São Bernardo",
    "Saluki": "Saluki",
    "Samoyed": "Samoyedo",
    "Schipperke": "Schipperke",
    "Schnauzer": "Schnauzer",
    "Scottish Deerhound": "Deerhound Escocês",
    "Scottish Terrier": "Scottish Terrier",
    "Sealyham Terrier": "Sealyham Terrier",
    "Shetland Sheepdog": "Shetland Sheepdog",
    "Shiba Inu": "Shiba Inu",
    "Shih Tzu": "Shih Tzu",
    "Siberian Husky": "Husky Siberiano",
    "Silky Terrier": "Silky Terrier",
    "Skye Terrier": "Skye Terrier",
    "Sloughi": "Sloughi",
    "Small Munsterlander Pointer": "Pequeno Munsterländer",
    "Soft Coated Wheaten Terrier": "Soft Coated Wheaten Terrier",
    "Spanish Water Dog": "Cão de Água Espanhol",
    "Spinone Italiano": "Spinone Italiano",
    "Staffordshire Bull Terrier": "Staffordshire Bull Terrier",
    "Standard Schnauzer": "Schnauzer Standard",
    "Sussex Spaniel": "Sussex Spaniel",
    "Swedish Vallhund": "Vallhund Sueco",
    "Tibetan Mastiff": "Mastim Tibetano",
    "Tibetan Spaniel": "Tibetan Spaniel",
    "Tibetan Terrier": "Tibetan Terrier",
    "Toy Fox Terrier": "Toy Fox Terrier",
    "Treeing Walker Coonhound": "Treeing Walker Coonhound",
    "Vizsla": "Vizsla",
    "Weimaraner": "Weimaraner",
    "Welsh Springer Spaniel": "Springer Spaniel Galês",
    "Welsh Terrier": "Terrier Galês",
    "West Highland White Terrier": "West Highland White Terrier",
    "Whippet": "Whippet",
    "Wirehaired Pointing Griffon": "Griffon de Pelo Duro",
    "Xoloitzcuintli": "Xoloitzcuintli",
    "Yorkshire Terrier": "Yorkshire Terrier",
}

SUBBREED_TRANSLATIONS_PT_PT: Dict[str, str] = {
    "Australian": "Australiano",
    "Belgian": "Belga",
    "Brazilian": "Brasileiro",
    "British": "Britânico",
    "Canadian": "Canadiano",
    "Chinese": "Chinês",
    "Czech": "Checo",
    "Danish": "Dinamarquês",
    "Dutch": "Holandês",
    "Finnish": "Finlandês",
    "French": "Francês",
    "German": "Alemão",
    "Icelandic": "Islandês",
    "Indian": "Indiano",
    "Irish": "Irlandês",
    "Italian": "Italiano",
    "Japanese": "Japonês",
    "Mexican": "Mexicano",
    "Norwegian": "Norueguês",
    "Polish": "Polaco",
    "Portuguese": "Português",
    "Russian": "Russo",
    "Scottish": "Escocês",
    "Spanish": "Espanhol",
    "Swedish": "Sueco",
    "Swiss": "Suíço",
    "Welsh": "Galês",
    "American": "Americano",
    "English": "Inglês",
    "Blue": "Azul",
    "Red": "Vermelho",
    "Black": "Preto",
    "White": "Branco",
    "Toy": "Miniatura",
    "Miniature": "Miniatura",
    "Giant": "Gigante",
    "Standard": "Standard",
    "Cattle": "Boiadeiro",
    "Shepherd": "Pastor",
    "Terrier": "Terrier",
    "Hound": "Galgo",
    "Retriever": "Retriever",
    "Spaniel": "Spaniel",
    "Setter": "Setter",
    "Pointer": "Pointer",
}

def translate_breed_to_pt_pt(breed_name: str) -> str:
    """Traduz o nome da raça do inglês para português de Portugal"""
    if breed_name in DOG_BREED_TRANSLATIONS_PT_PT:
        return DOG_BREED_TRANSLATIONS_PT_PT[breed_name]
    
    words = breed_name.split()
    translated_words = []
    
    for word in words:
        if word in SUBBREED_TRANSLATIONS_PT_PT:
            translated_words.append(SUBBREED_TRANSLATIONS_PT_PT[word])
        elif word in ["And", "Of", "The"]:
            if word == "And":
                translated_words.append("e")
            elif word == "Of":
                translated_words.append("de")
            elif word == "The":
                translated_words.append("o")
        else:
            translated_words.append(word)
    
    return " ".join(translated_words)


def _format_breed_name(breed: str, subbreed: Optional[str] = None) -> str:
    """Formata o nome da raça em inglês"""
    parts = []
    if subbreed:
        parts.append(subbreed.replace("-", " ").title())
    parts.append(breed.replace("-", " ").title())
    return " ".join(parts)


async def sync_public_dog_breeds(conn: asyncpg.Connection) -> None:
    row = await conn.fetchrow("SELECT id FROM species WHERE name = $1", DOG_SPECIES_NAME)
    if row is None:
        return

    dog_species_id = row["id"]
    existing_rows = await conn.fetch("SELECT name FROM race WHERE species_id = $1", dog_species_id)
    existing_names = {row["name"].strip().casefold() for row in existing_rows}

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(DOG_BREEDS_URL)
            response.raise_for_status()
            payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        print(f"Failed to sync public dog breeds: {exc}")
        return

    if payload.get("status") != "success":
        print("Failed to sync public dog breeds: unexpected response status")
        return

    breed_map = payload.get("message", {})
    public_breeds = []
    
    for breed, subbreeds in breed_map.items():
        breed_en = _format_breed_name(breed)
        breed_pt = translate_breed_to_pt_pt(breed_en)
        public_breeds.append(breed_pt)
        
        for subbreed in subbreeds:
            subbreed_en = _format_breed_name(breed, subbreed)
            subbreed_pt = translate_breed_to_pt_pt(subbreed_en)
            public_breeds.append(subbreed_pt)

    new_breeds = [breed for breed in public_breeds if breed.strip().casefold() not in existing_names]
    if not new_breeds:
        return

    await conn.executemany(
        "INSERT INTO race (name, species_id, color) VALUES ($1, $2, NULL)",
        [(breed, dog_species_id) for breed in sorted(set(new_breeds), key=str.casefold)],
    )


class RaceResponse(BaseModel):
    id: int
    name: str


@router.get("/races", response_model=List[RaceResponse])
async def list_races(species_id: Optional[int] = None, conn: asyncpg.Connection = Depends(get_db)):
    if species_id:
        sql = "SELECT id, name FROM race WHERE species_id = $1 ORDER BY name"
        rows = await conn.fetch(sql, species_id)
    else:
        sql = "SELECT id, name FROM race ORDER BY name"
        rows = await conn.fetch(sql)
    return [RaceResponse(id=row["id"], name=row["name"]) for row in rows]
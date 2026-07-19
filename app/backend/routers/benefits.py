from fastapi import APIRouter, Depends, HTTPException
from database import get_db
from .coupons import CouponType

router = APIRouter(prefix="/benefits", tags=["admin-benefits"])


# ── Coupon type labels and metadata ────────────────────────
COUPON_META = {
    CouponType.CONSULTA: {
        "label": "Consulta Gratuita",
        "description": "Consulta veterinária gratuita",
        "category": "health",
        "estimated_value": 45.00,
    },
    CouponType.RACAO: {
        "label": "Ração 3kg",
        "description": "Saco de ração de 3kg",
        "category": "food",
        "estimated_value": 12.50,
    },
    CouponType.BRINQUEDO: {
        "label": "Primeira Adoção 10%",
        "description": "Desconto para adotantes de primeira vez",
        "category": "toys",
        "estimated_value": 8.00,
    },
}


@router.get("/analysis")
async def get_benefits_analysis(db=Depends(get_db)):
    """Aggregate analytics for all user coupons."""

    # Total assignments
    total_assignments = await db.fetchval(
        "SELECT COUNT(*) FROM user_coupon"
    )

    # Distinct coupon types in use
    active_types = await db.fetchval(
        "SELECT COUNT(DISTINCT c.type) FROM user_coupon uc JOIN coupon c ON c.id = uc.coupon_id"
    )

    # Distinct users with coupons
    user_count = await db.fetchval(
        "SELECT COUNT(DISTINCT user_id) FROM user_coupon"
    )

    # Coupon type breakdown
    type_rows = await db.fetch("""
        SELECT c.type, COUNT(*) AS count
        FROM user_coupon uc
        JOIN coupon c ON c.id = uc.coupon_id
        GROUP BY c.type
        ORDER BY count DESC
    """)

    # Compute totals using metadata
    total_cost = 0.0
    cost_by_category: dict[str, dict] = {}
    for r in type_rows:
        meta = COUPON_META.get(r["type"], {})
        value = meta.get("estimated_value", 0.0) * r["count"]
        total_cost += value
        cat = meta.get("category", "other")
        if cat not in cost_by_category:
            cost_by_category[cat] = {"category": cat, "total_cost": 0.0, "count": 0}
        cost_by_category[cat]["total_cost"] += value
        cost_by_category[cat]["count"] += r["count"]

    avg_cost = total_cost / user_count if user_count > 0 else 0.0

    return {
        "total_cost": round(total_cost, 2),
        "total_assignments": total_assignments,
        "active_benefits_count": active_types,
        "avg_cost_per_breeder": round(avg_cost, 2),
        "cost_by_category": sorted(
            [
                {"category": v["category"], "total_cost": round(v["total_cost"], 2), "count": v["count"]}
                for v in cost_by_category.values()
            ],
            key=lambda x: x["total_cost"],
            reverse=True,
        ),
        "cost_by_month": await _get_monthly_trend(db),
    }


async def _get_monthly_trend(db):
    """Monthly coupon assignment trend using granted_date."""
    rows = await db.fetch("""
        SELECT
            TO_CHAR(uc.granted_date, 'YYYY-MM') AS month,
            c.type,
            COUNT(*) AS cnt
        FROM user_coupon uc
        JOIN coupon c ON c.id = uc.coupon_id
        GROUP BY TO_CHAR(uc.granted_date, 'YYYY-MM'), c.type
        ORDER BY month ASC
    """)

    # Aggregate per-month totals in Python
    months: dict[str, dict] = {}
    for r in rows:
        month = r["month"]
        if month not in months:
            months[month] = {"month": month, "total_cost": 0.0, "count": 0}
        meta = COUPON_META.get(r["type"], {})
        months[month]["total_cost"] += meta.get("estimated_value", 0.0) * r["cnt"]
        months[month]["count"] += r["cnt"]

    return [
        {"month": m["month"], "total_cost": round(m["total_cost"], 2), "count": m["count"]}
        for m in months.values()
    ]


@router.get("/breeders")
async def get_breeders_benefits(db=Depends(get_db)):
    """Per-breeder coupon summary (only APPROVED breeders)."""

    rows = await db.fetch("""
        SELECT
            br.id AS breeder_id,
            u.name AS breeder_name,
            cert.status AS certification_status,
            c.id AS coupon_id,
            c.type AS coupon_type,
            uc.granted_date,
            uc.id AS user_coupon_id
        FROM breeder br
        JOIN "user" u ON u.id = br.id
        LEFT JOIN certification cert ON cert.breeder_id = br.id
        LEFT JOIN user_coupon uc ON uc.user_id = br.id
        LEFT JOIN coupon c ON c.id = uc.coupon_id
        WHERE cert.status = 'APPROVED'
        ORDER BY u.name, uc.granted_date DESC
    """)

    breeders: dict[int, dict] = {}
    for r in rows:
        bid = r["breeder_id"]
        if bid not in breeders:
            breeders[bid] = {
                "breeder_id": bid,
                "breeder_name": r["breeder_name"],
                "certification_status": r["certification_status"],
                "total_benefits_count": 0,
                "total_cost": 0.0,
                "benefits": [],
            }
        if r["coupon_id"] is not None:
            meta = COUPON_META.get(r["coupon_type"], {})
            breeders[bid]["benefits"].append({
                "id": r["user_coupon_id"],
                "benefit_name": meta.get("label", r["coupon_type"]),
                "benefit_cost": meta.get("estimated_value", 0.0),
                "benefit_category": meta.get("category", "other"),
                "granted_date": r["granted_date"],
                "notes": meta.get("description"),
            })
            breeders[bid]["total_benefits_count"] += 1
            breeders[bid]["total_cost"] += meta.get("estimated_value", 0.0)

    for b in breeders.values():
        b["total_cost"] = round(b["total_cost"], 2)

    return sorted(breeders.values(), key=lambda x: x["total_cost"], reverse=True)


@router.get("/breeders/{breeder_id}")
async def get_breeder_benefits(breeder_id: int, db=Depends(get_db)):
    """Coupon list for a single breeder."""

    breeder_info = await db.fetchrow("""
        SELECT
            br.id AS breeder_id,
            u.name AS breeder_name,
            cert.status AS certification_status
        FROM breeder br
        JOIN "user" u ON u.id = br.id
        LEFT JOIN certification cert ON cert.breeder_id = br.id
        WHERE br.id = $1
    """, breeder_id)

    if not breeder_info:
        raise HTTPException(status_code=404, detail="Breeder not found")

    coupon_rows = await db.fetch("""
        SELECT c.id, c.type, uc.granted_date
        FROM user_coupon uc
        JOIN coupon c ON c.id = uc.coupon_id
        WHERE uc.user_id = $1
        ORDER BY uc.granted_date DESC
    """, breeder_id)

    benefits = []
    total_cost = 0.0
    for r in coupon_rows:
        meta = COUPON_META.get(r["type"], {})
        cost = meta.get("estimated_value", 0.0)
        benefits.append({
            "id": r["id"],
            "benefit_name": meta.get("label", r["type"]),
            "benefit_cost": cost,
            "benefit_category": meta.get("category", "other"),
            "granted_date": r["granted_date"],
            "notes": meta.get("description"),
        })
        total_cost += cost

    return {
        "breeder_id": breeder_info["breeder_id"],
        "breeder_name": breeder_info["breeder_name"],
        "certification_status": breeder_info["certification_status"],
        "total_benefits_count": len(benefits),
        "total_cost": round(total_cost, 2),
        "benefits": benefits,
    }


@router.get("/catalog")
async def get_benefits_catalog(db=Depends(get_db)):
    """List all available coupon types."""
    rows = await db.fetch("SELECT id, type FROM coupon ORDER BY type")
    return [
        {
            "id": r["id"],
            "name": COUPON_META.get(r["type"], {}).get("label", r["type"]),
            "description": COUPON_META.get(r["type"], {}).get("description"),
            "cost": COUPON_META.get(r["type"], {}).get("estimated_value", 0.0),
            "category": COUPON_META.get(r["type"], {}).get("category", "other"),
            "active": True,
        }
        for r in rows
    ]

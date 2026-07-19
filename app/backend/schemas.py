from pydantic import BaseModel, EmailStr
from datetime import date, datetime
from typing import Optional, List
from enum import Enum

class CertificationStatusEnum(str, Enum):
    APPLICANT = "APPLICANT"
    IN_REVIEW = "IN_REVIEW"
    NEEDS_IMPROVEMENT = "NEEDS_IMPROVEMENT"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"

class AdoptionStatusEnum(str, Enum):
    PENDING = "PENDING"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"

class LitterStatusEnum(str, Enum):
    AVAILABLE = "AVAILABLE"
    ADOPTED = "ADOPTED"

# Address
class AddressBase(BaseModel):
    street: str
    city: str
    postal_code: str
    district: str

class AddressCreate(AddressBase):
    pass

class AddressResponse(AddressBase):
    id: int
    
    class Config:
        from_attributes = True

# User
class UserBase(BaseModel):
    name: str
    email: EmailStr
    phone_number: str
    continente_id: Optional[str] = None

class UserCreate(UserBase):
    password: str
    address: Optional[AddressCreate] = None

class UserResponse(UserBase):
    id: int
    registered_date: Optional[date] = None
    photo: Optional[str] = None
    address: Optional[AddressResponse] = None

class UserLogin(BaseModel):
    identifier: str
    password: str

class UserLoginResponse(BaseModel):
    id: int
    name: str
    user_kind: str

# Breeder Review
class BreederReviewCreate(BaseModel):
    rating: int
    comment: Optional[str] = None

class BreederReviewResponse(BaseModel):
    id: int
    user_id: int
    user_name: str
    breeder_id: int
    rating: int
    comment: Optional[str] = None
    created_at: datetime

# Breeder
class BreederCreate(BaseModel):
    description: Optional[str] = None
    website: Optional[str] = None
    instagram: Optional[str] = None
    facebook: Optional[str] = None
    whatsapp: Optional[str] = None

class BreederResponse(BaseModel):
    id: int
    description: Optional[str] = None
    website: Optional[str] = None
    instagram: Optional[str] = None
    facebook: Optional[str] = None
    whatsapp: Optional[str] = None
    user: UserResponse

class BreederProfileResponse(BaseModel):
    id: int
    description: Optional[str] = None
    website: Optional[str] = None
    name: str
    email: str
    phone_number: str
    location: str
    certification_status: Optional[str] = None
    certification_score: Optional[int] = None
    completed_adoptions: Optional[int] = None
    active_litters: Optional[int] = None
    user_rating: Optional[float] = None
    review_count: Optional[int] = None

# Species & Race
class SpeciesBase(BaseModel):
    name: str

class SpeciesResponse(SpeciesBase):
    id: int

class RaceBase(BaseModel):
    name: str
    species_id: int

class RaceResponse(RaceBase):
    id: int

# Litter
class LitterCreate(BaseModel):
    name: str
    species_id: int
    race_id: int
    birth_date: date
    number_of_puppies: int
    description: str

class LitterResponse(BaseModel):
    id: int
    breeder_id: int
    name: str
    species_id: int
    race_id: int
    birth_date: date
    number_of_puppies: int
    description: str
    status: LitterStatusEnum

# Adoption
class AdoptionCreate(BaseModel):
    pet_id: int

class AdoptionResponse(BaseModel):
    id: int
    user_id: int
    pet_id: int
    status: AdoptionStatusEnum
    completion: Optional[datetime] = None

# Auth
class LoginRequest(BaseModel):
    phone_number: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user_id: int
    role: str

# Admin CRM — Breeder Application Management
class DashboardStatsResponse(BaseModel):
    pending: int
    in_review: int
    needs_improvement: int
    approved: int
    rejected: int
    total: int

class CertificationApplicationResponse(BaseModel):
    id: int
    breeder_id: int
    admin_id: int
    application_date: Optional[date] = None
    score: Optional[int] = None
    status: Optional[CertificationStatusEnum] = None
    rejection_reason: Optional[dict] = None
    decision_date: Optional[date] = None
    breeder_name: str
    breeder_email: Optional[str] = None
    breeder_phone: str
    breeder_photo: Optional[str] = None
    registered_date: Optional[date] = None

class CertificationDetailResponse(CertificationApplicationResponse):
    description: Optional[str] = None
    website: Optional[str] = None
    instagram: Optional[str] = None
    facebook: Optional[str] = None
    whatsapp: Optional[str] = None
    address: Optional[dict] = None

class ApproveApplicationRequest(BaseModel):
    admin_id: int
    score: Optional[int] = None

class RejectApplicationRequest(BaseModel):
    admin_id: int
    rejection_reason: dict  # e.g. {"description": "Description too generic", "website": "Link broken"}

class StartReviewRequest(BaseModel):
    """Move APPLICANT → IN_REVIEW."""
    admin_id: int

class NeedsImprovementRequest(BaseModel):
    """Move IN_REVIEW or NEEDS_IMPROVEMENT → NEEDS_IMPROVEMENT with per-field feedback."""
    admin_id: int
    rejection_reason: dict  # per-field improvement comments

class SuspendApplicationRequest(BaseModel):
    """Suspend badge — APPROVED → APPLICANT. Breeder loses access but can be re-approved."""
    admin_id: int
    reason: Optional[str] = None

class RevokeApplicationRequest(BaseModel):
    """Revoke badge — APPROVED → REJECTED permanently with per-field justification."""
    admin_id: int
    rejection_reason: dict

# Admin CRM — Breeder Benefits Analysis
class BenefitResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    cost: float
    category: str
    active: bool

class BreederBenefitDetail(BaseModel):
    id: int
    benefit_name: str
    benefit_cost: float
    benefit_category: str
    granted_date: date
    notes: Optional[str] = None

class BreederBenefitSummary(BaseModel):
    breeder_id: int
    breeder_name: str
    certification_status: Optional[str] = None
    total_benefits_count: int
    total_cost: float
    benefits: List[BreederBenefitDetail]

class CategoryCost(BaseModel):
    category: str
    total_cost: float
    count: int

class MonthlyCost(BaseModel):
    month: str
    total_cost: float
    count: int

class BenefitsCostAnalysis(BaseModel):
    total_cost: float
    total_assignments: int
    active_benefits_count: int
    avg_cost_per_breeder: float
    cost_by_category: List[CategoryCost]
    cost_by_month: List[MonthlyCost]
# Official Recognitions
class OfficialRecognitionBase(BaseModel):
    title: str
    description: Optional[str] = None

class OfficialRecognitionCreate(OfficialRecognitionBase):
    pass

class OfficialRecognitionResponse(OfficialRecognitionBase):
    id: int
    breeder_id: int
    file_id: Optional[int] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class ScheduleEmailRequest(BaseModel):
    emails: List[str]
    subject: str
    body: str
    is_html: bool = False
    scheduled_at: Optional[datetime] = None
    period: Optional[str] = "once" # e.g. "once", "weekly", "monthly"

class EmailHistoryResponse(BaseModel):
    id: int
    subject: str
    body: str
    recipients: List[str]
    is_html: bool
    scheduled_at: Optional[datetime] = None
    period: str
    status: str
    created_at: datetime

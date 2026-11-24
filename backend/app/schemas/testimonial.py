import re
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


def strip_html(v: str) -> str:
    return re.sub(r'<[^>]*>', '', v)


class TestimonialCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    # Either an email typed by the reviewer, or a Google sign-in credential
    # (ID token) from which the backend takes the verified email and photo.
    email: Optional[EmailStr] = None
    google_credential: Optional[str] = Field(None, max_length=4096)
    location: Optional[str] = Field(None, max_length=255)
    rating: int = Field(..., ge=1, le=5)
    message: str = Field(..., min_length=10)
    tour_id: Optional[int] = None

    @field_validator("name", "location", "message")
    @classmethod
    def sanitize(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        return strip_html(v)

    @model_validator(mode="after")
    def email_or_google(self):
        if not self.email and not self.google_credential:
            raise ValueError("Please enter your email or continue with Google")
        return self


class TestimonialAdminUpdate(BaseModel):
    is_approved: Optional[bool] = None
    is_featured: Optional[bool] = None


class TestimonialResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    tour_id: Optional[int] = None
    name: str
    location: Optional[str] = None
    rating: int
    message: str
    avatar_url: Optional[str] = None
    is_approved: bool
    is_featured: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TestimonialAdminResponse(TestimonialResponse):
    """Includes the reviewer's private email — only for admin endpoints."""
    email: Optional[str] = None


class PaginatedTestimonials(BaseModel):
    items: list[TestimonialResponse]
    total: int
    page: int
    per_page: int
    pages: int


class PaginatedAdminTestimonials(PaginatedTestimonials):
    items: list[TestimonialAdminResponse]

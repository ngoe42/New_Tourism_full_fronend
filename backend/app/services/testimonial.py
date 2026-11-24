import hashlib
import re
from typing import Optional

import httpx
from fastapi import HTTPException, status

from app.core.config import settings
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.testimonial import Testimonial
from app.models.user import User
from app.repositories.testimonial import TestimonialRepository
from app.services.tour import TourService
from app.schemas.testimonial import TestimonialCreate, TestimonialAdminUpdate, PaginatedTestimonials


GRAVATAR_BASE = "https://gravatar.com/avatar"


async def find_gravatar(email: str) -> Optional[str]:
    """Return the Gravatar photo URL for this email, or None if they have none.

    `d=404` makes Gravatar answer 404 instead of a default image, so we only
    store a URL when a real photo exists; the frontend falls back to initials.
    """
    digest = hashlib.sha256(email.strip().lower().encode()).hexdigest()
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            r = await client.head(f"{GRAVATAR_BASE}/{digest}", params={"d": "404", "s": "200"})
        if r.status_code == 200:
            return f"{GRAVATAR_BASE}/{digest}?s=200"
    except httpx.HTTPError:
        pass  # Gravatar unreachable — never block a review over a photo
    return None


GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
GOOGLE_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


async def verify_google_credential(credential: str) -> dict:
    """Verify a Google Identity Services ID token with Google and return its claims.

    Google checks the signature and expiry; we check it was issued for *our*
    client ID and that the email is verified. Raises 400 on any failure.
    """
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=400, detail="Google sign-in is not enabled")
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(GOOGLE_TOKENINFO_URL, params={"id_token": credential})
    except httpx.HTTPError:
        raise HTTPException(status_code=503, detail="Could not reach Google. Please try again.")
    claims = r.json() if r.status_code == 200 else {}
    if (
        claims.get("aud") != settings.GOOGLE_CLIENT_ID
        or claims.get("iss") not in GOOGLE_ISSUERS
        or str(claims.get("email_verified")).lower() != "true"
        or not claims.get("email")
    ):
        raise HTTPException(
            status_code=400,
            detail="Your Google sign-in has expired. Please click \"Continue with Google\" again.",
        )
    return claims


def google_photo_url(picture: Optional[str]) -> Optional[str]:
    """Google returns a small (s96) photo; ask for a sharper 200px square."""
    if not picture or not picture.startswith("https://"):
        return None
    return re.sub(r"=s\d+(-c)?$", "=s200-c", picture)


class TestimonialService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = TestimonialRepository(db)

    async def create(self, data: TestimonialCreate, user: Optional[User] = None) -> Testimonial:
        if data.google_credential:
            claims = await verify_google_credential(data.google_credential)
            email = claims["email"].strip().lower()
            avatar_url = google_photo_url(claims.get("picture")) or await find_gravatar(email)
        else:
            email = str(data.email).strip().lower()
            avatar_url = await find_gravatar(email)

        testimonial = Testimonial(
            user_id=user.id if user else None,
            tour_id=data.tour_id,
            name=data.name,
            email=email,
            location=data.location,
            rating=data.rating,
            message=data.message,
            avatar_url=avatar_url,
            is_approved=False,
        )
        return await self.repo.create(testimonial)

    async def get(self, testimonial_id: int) -> Testimonial:
        t = await self.repo.get(testimonial_id)
        if not t:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Testimonial not found")
        return t

    async def list_approved(self, page: int = 1, per_page: int = 12) -> PaginatedTestimonials:
        skip = (page - 1) * per_page
        items = await self.repo.get_approved(skip=skip, limit=per_page)
        total = await self.repo.count_approved()
        return PaginatedTestimonials(
            items=items, total=total, page=page, per_page=per_page,
            pages=max(1, -(-total // per_page)),
        )

    async def list_all(self, page: int = 1, per_page: int = 20) -> PaginatedTestimonials:
        skip = (page - 1) * per_page
        items = await self.repo.get_all_paginated(skip=skip, limit=per_page)
        total = await self.repo.count()
        return PaginatedTestimonials(
            items=items, total=total, page=page, per_page=per_page,
            pages=max(1, -(-total // per_page)),
        )

    async def admin_update(self, testimonial_id: int, data: TestimonialAdminUpdate) -> Testimonial:
        t = await self.get(testimonial_id)
        t = await self.repo.update(t, data.model_dump(exclude_none=True))
        await TourService(self.db).recalculate_rating(t.tour_id)
        return t

    async def delete(self, testimonial_id: int) -> None:
        t = await self.get(testimonial_id)
        tour_id = t.tour_id
        await self.repo.delete(t)
        await TourService(self.db).recalculate_rating(tour_id)

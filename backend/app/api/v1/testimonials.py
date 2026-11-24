from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.api.v1.tours import _invalidate_tours
from app.dependencies.auth import get_current_user_optional, require_permission
from app.models.user import User
from app.schemas.testimonial import (
    TestimonialCreate, TestimonialResponse, TestimonialAdminUpdate, PaginatedTestimonials,
    TestimonialAdminResponse, PaginatedAdminTestimonials,
)
from app.services.testimonial import TestimonialService

router = APIRouter(tags=["Testimonials"])


@router.get("/config")
async def testimonial_form_config():
    """Public settings the review form needs (no secrets — a Client ID is public)."""
    return {"google_client_id": settings.GOOGLE_CLIENT_ID or None}


@router.post("", response_model=TestimonialResponse, status_code=201)
async def create_testimonial(
    data: TestimonialCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    service = TestimonialService(db)
    return await service.create(data, user=current_user)


@router.get("", response_model=PaginatedTestimonials)
async def list_testimonials(
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    service = TestimonialService(db)
    return await service.list_approved(page=page, per_page=per_page)


@router.get("/all", response_model=PaginatedAdminTestimonials, dependencies=[Depends(require_permission("manage_testimonials"))])
async def list_all_testimonials(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    service = TestimonialService(db)
    return await service.list_all(page=page, per_page=per_page)


@router.put("/{testimonial_id}/approve", response_model=TestimonialAdminResponse, dependencies=[Depends(require_permission("manage_testimonials"))])
async def approve_testimonial(testimonial_id: int, db: AsyncSession = Depends(get_db)):
    service = TestimonialService(db)
    result = await service.admin_update(testimonial_id, TestimonialAdminUpdate(is_approved=True))
    await _invalidate_tours()  # tour ratings changed
    return result


@router.put("/{testimonial_id}", response_model=TestimonialAdminResponse, dependencies=[Depends(require_permission("manage_testimonials"))])
async def admin_update_testimonial(
    testimonial_id: int,
    data: TestimonialAdminUpdate,
    db: AsyncSession = Depends(get_db),
):
    service = TestimonialService(db)
    result = await service.admin_update(testimonial_id, data)
    await _invalidate_tours()
    return result


@router.delete("/{testimonial_id}", status_code=204, dependencies=[Depends(require_permission("manage_testimonials"))])
async def delete_testimonial(testimonial_id: int, db: AsyncSession = Depends(get_db)):
    service = TestimonialService(db)
    await service.delete(testimonial_id)
    await _invalidate_tours()

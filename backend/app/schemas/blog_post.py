import re
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def _strip_html(v: Optional[str]) -> Optional[str]:
    return re.sub(r"<[^>]*>", "", v) if v is not None else v


def _check_slug(v: Optional[str]) -> Optional[str]:
    if v in (None, ""):
        return None
    v = v.strip().lower()
    if not SLUG_RE.match(v):
        raise ValueError("Slug may only contain lowercase letters, numbers and single hyphens")
    return v


class BlogPostBase(BaseModel):
    excerpt: Optional[str] = Field(None, max_length=600)
    content: Optional[str] = Field(None, max_length=100_000)
    category: Optional[str] = Field(None, min_length=2, max_length=100)
    cover_image_url: Optional[str] = Field(None, max_length=1000)
    cover_image_alt: Optional[str] = Field(None, max_length=255)
    author_name: Optional[str] = Field(None, min_length=2, max_length=255)
    is_published: Optional[bool] = None
    is_featured: Optional[bool] = None
    published_at: Optional[datetime] = None

    @field_validator("excerpt", "content", "category", "cover_image_alt", "author_name")
    @classmethod
    def sanitize(cls, v: Optional[str]) -> Optional[str]:
        return _strip_html(v)


class BlogPostCreate(BlogPostBase):
    title: str = Field(..., min_length=3, max_length=255)
    slug: Optional[str] = Field(None, max_length=255)
    excerpt: str = Field(..., min_length=10, max_length=600)

    @field_validator("slug")
    @classmethod
    def valid_slug(cls, v: Optional[str]) -> Optional[str]:
        return _check_slug(v)

    @field_validator("title")
    @classmethod
    def clean_title(cls, v: str) -> str:
        return _strip_html(v).strip()


class BlogPostUpdate(BlogPostBase):
    title: Optional[str] = Field(None, min_length=3, max_length=255)
    slug: Optional[str] = Field(None, max_length=255)

    @field_validator("slug")
    @classmethod
    def valid_slug(cls, v: Optional[str]) -> Optional[str]:
        return _check_slug(v)

    @field_validator("title")
    @classmethod
    def clean_title(cls, v: Optional[str]) -> Optional[str]:
        return _strip_html(v).strip() if v else v


class BlogPostSummary(BaseModel):
    """List view — no article body."""
    id: int
    title: str
    slug: str
    excerpt: str
    category: str
    cover_image_url: Optional[str] = None
    cover_image_alt: Optional[str] = None
    author_name: str
    read_time_minutes: int
    is_published: bool
    is_featured: bool
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class BlogPostResponse(BlogPostSummary):
    content: str

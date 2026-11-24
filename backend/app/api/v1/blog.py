import math
import re
import unicodedata
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache_get, cache_set, cache_delete, cache_delete_pattern, TTL_MEDIUM
from app.core.database import get_db
from app.dependencies.auth import require_permission
from app.models.blog_post import BlogPost
from app.schemas.blog_post import BlogPostCreate, BlogPostUpdate, BlogPostResponse, BlogPostSummary

router = APIRouter(tags=["Blog"])

_KEY_LIST = "blog:list"
_KEY_POST = "blog:post:{}"
WORDS_PER_MINUTE = 200


async def _invalidate() -> None:
    await cache_delete(_KEY_LIST)
    await cache_delete_pattern("blog:post:*")


def _slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    text = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return text[:200] or "post"


def _read_time(content: str) -> int:
    words = len(re.findall(r"\w+", content or ""))
    return max(1, math.ceil(words / WORDS_PER_MINUTE))


async def _unique_slug(db: AsyncSession, base: str, exclude_id: Optional[int] = None) -> str:
    slug, n = base, 2
    while True:
        q = select(BlogPost.id).where(BlogPost.slug == slug)
        if exclude_id is not None:
            q = q.where(BlogPost.id != exclude_id)
        if (await db.execute(q)).scalar_one_or_none() is None:
            return slug
        slug, n = f"{base}-{n}", n + 1


async def _get_or_404(db: AsyncSession, post_id: int) -> BlogPost:
    post = await db.get(BlogPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    return post


async def _apply_rules(db: AsyncSession, post: BlogPost) -> None:
    """Derived fields: read time, first-publish date, single featured post."""
    post.read_time_minutes = _read_time(post.content)
    if post.is_published and post.published_at is None:
        post.published_at = datetime.now(timezone.utc)
    if post.is_featured:
        q = update(BlogPost).where(BlogPost.is_featured.is_(True))
        if post.id is not None:
            q = q.where(BlogPost.id != post.id)
        await db.execute(q.values(is_featured=False))


def _published_order():
    return (BlogPost.published_at.desc().nulls_last(), BlogPost.id.desc())


# ── Public ────────────────────────────────────────────────────────────────────

@router.get("", response_model=List[BlogPostSummary])
async def list_published_posts(db: AsyncSession = Depends(get_db)):
    cached = await cache_get(_KEY_LIST)
    if cached is not None:
        return JSONResponse(content=cached)
    rows = await db.execute(
        select(BlogPost).where(BlogPost.is_published.is_(True)).order_by(*_published_order())
    )
    data = [BlogPostSummary.model_validate(p) for p in rows.scalars().all()]
    await cache_set(_KEY_LIST, jsonable_encoder(data), TTL_MEDIUM)
    return data


# ── Admin (declared before /{slug} so "admin" is never read as a slug) ───────

@router.get("/admin/all", response_model=List[BlogPostSummary],
            dependencies=[Depends(require_permission("manage_blog"))])
async def list_all_posts(db: AsyncSession = Depends(get_db)):
    rows = await db.execute(select(BlogPost).order_by(BlogPost.updated_at.desc()))
    return rows.scalars().all()


@router.get("/admin/{post_id}", response_model=BlogPostResponse,
            dependencies=[Depends(require_permission("manage_blog"))])
async def get_post_admin(post_id: int, db: AsyncSession = Depends(get_db)):
    return await _get_or_404(db, post_id)


@router.post("", response_model=BlogPostResponse, status_code=201,
             dependencies=[Depends(require_permission("manage_blog"))])
async def create_post(data: BlogPostCreate, db: AsyncSession = Depends(get_db)):
    fields = data.model_dump(exclude_none=True)
    fields["slug"] = await _unique_slug(db, fields.get("slug") or _slugify(data.title))
    post = BlogPost(**fields)
    post.content = post.content or ""
    await _apply_rules(db, post)
    db.add(post)
    await db.commit()
    await db.refresh(post)
    await _invalidate()
    return post


@router.put("/{post_id}", response_model=BlogPostResponse,
            dependencies=[Depends(require_permission("manage_blog"))])
async def update_post(post_id: int, data: BlogPostUpdate, db: AsyncSession = Depends(get_db)):
    post = await _get_or_404(db, post_id)
    fields = data.model_dump(exclude_unset=True)
    # Nullable fields may be cleared explicitly; required ones may not.
    for key in ("title", "excerpt", "category", "author_name", "content", "is_published", "is_featured"):
        if key in fields and fields[key] is None:
            fields.pop(key)
    if "slug" in fields:
        fields["slug"] = await _unique_slug(db, fields["slug"] or _slugify(fields.get("title", post.title)), exclude_id=post.id)
    for key, value in fields.items():
        setattr(post, key, value)
    post.updated_at = datetime.now(timezone.utc)
    await _apply_rules(db, post)
    await db.commit()
    await db.refresh(post)
    await _invalidate()
    return post


@router.delete("/{post_id}", status_code=204,
               dependencies=[Depends(require_permission("manage_blog"))])
async def delete_post(post_id: int, db: AsyncSession = Depends(get_db)):
    post = await _get_or_404(db, post_id)
    await db.delete(post)
    await db.commit()
    await _invalidate()


# ── Public single post ────────────────────────────────────────────────────────

@router.get("/{slug}", response_model=BlogPostResponse)
async def get_published_post(slug: str, db: AsyncSession = Depends(get_db)):
    key = _KEY_POST.format(slug)
    cached = await cache_get(key)
    if cached is not None:
        return JSONResponse(content=cached)
    post = (await db.execute(
        select(BlogPost).where(BlogPost.slug == slug, BlogPost.is_published.is_(True))
    )).scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    data = BlogPostResponse.model_validate(post)
    await cache_set(key, jsonable_encoder(data), TTL_MEDIUM)
    return data

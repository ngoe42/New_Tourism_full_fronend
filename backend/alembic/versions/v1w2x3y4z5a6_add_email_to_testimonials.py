"""add private email to testimonials; stop exposing emails as avatar_url

Earlier code stored the logged-in reviewer's email in avatar_url, which the
public API returned. Move any such values into the new email column.

Revision ID: v1w2x3y4z5a6
Revises: u1v2w3x4y5z6
Create Date: 2026-11-24
"""
from alembic import op
import sqlalchemy as sa

revision: str = 'v1w2x3y4z5a6'
down_revision = 'u1v2w3x4y5z6'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('testimonials', sa.Column('email', sa.String(255), nullable=True))
    op.execute("""
        UPDATE testimonials
        SET email = LOWER(avatar_url), avatar_url = NULL
        WHERE avatar_url LIKE '%@%' AND avatar_url NOT LIKE 'http%'
    """)


def downgrade() -> None:
    op.drop_column('testimonials', 'email')

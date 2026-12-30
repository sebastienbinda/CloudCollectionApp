# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Ajoute le stockage global des images de jeux."""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261230_0021"
down_revision: Union[str, None] = "20260803_0020"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Cree la table des images de jeux proposees et validees."""
    schema_name = op.get_context().opts["schema_name"]
    op.execute(sa.schema.CreateSequence(sa.Sequence("s_game_image", schema=schema_name)))
    op.create_table(
        "t_game_image",
        sa.Column("id", sa.BigInteger(), server_default=sa.text(_nextval(schema_name)), nullable=False),
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column("path", sa.String(length=1024), nullable=False),
        sa.Column("file_size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("type", sa.String(length=16), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("creation_date", sa.DateTime(), nullable=False),
        sa.CheckConstraint("type IN ('MAIN', 'OTHER')", name="ck_t_game_image_type"),
        sa.CheckConstraint("status IN ('WAITING_VALIDATION', 'ACCEPTED')", name="ck_t_game_image_status"),
        sa.CheckConstraint("file_size_bytes >= 0", name="ck_t_game_image_file_size_bytes"),
        sa.ForeignKeyConstraint(["game_id"], [f"{schema_name}.t_game.id"]),
        sa.ForeignKeyConstraint(["user_id"], [f"{schema_name}.t_user.id"]),
        sa.PrimaryKeyConstraint("id"),
        schema=schema_name,
    )
    for name, columns in (
        ("ix_t_game_image_game", ["game_id"]),
        ("ix_t_game_image_status", ["status"]),
        ("ix_t_game_image_user_id", ["user_id"]),
    ):
        op.create_index(name, "t_game_image", columns, schema=schema_name)
    op.create_index(
        "uq_t_game_image_single_main", "t_game_image", ["game_id"], unique=True,
        schema=schema_name, postgresql_where=sa.text("type = 'MAIN'")
    )


def downgrade() -> None:
    """Supprime le stockage des images de jeux."""
    schema_name = op.get_context().opts["schema_name"]
    op.drop_index("uq_t_game_image_single_main", table_name="t_game_image", schema=schema_name)
    for name in ("ix_t_game_image_user_id", "ix_t_game_image_status", "ix_t_game_image_game"):
        op.drop_index(name, table_name="t_game_image", schema=schema_name)
    op.drop_table("t_game_image", schema=schema_name)
    op.execute(sa.schema.DropSequence(sa.Sequence("s_game_image", schema=schema_name)))


def _nextval(schema_name: str) -> str:
    """Construit l'expression PostgreSQL de sequence."""
    return f'''nextval('"{schema_name}".s_game_image'::regclass)'''

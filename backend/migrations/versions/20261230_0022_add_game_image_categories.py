# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Ajoute la categorie obligatoire des images de jeux acceptees."""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261230_0022"
down_revision: Union[str, None] = "20261230_0021"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Ajoute la colonne de categorie et classe les images deja acceptees.

    Args:
        Aucun.

    Returns:
        None: La migration modifie le schema courant.
    """

    schema_name = op.get_context().opts["schema_name"]
    op.add_column(
        "t_game_image",
        sa.Column("category", sa.String(length=32), nullable=True),
        schema=schema_name,
    )
    op.execute(sa.text(
        f'UPDATE "{schema_name}".t_game_image '
        "SET category = 'OTHER' WHERE status = 'ACCEPTED' AND category IS NULL"
    ))
    op.create_check_constraint(
        "ck_t_game_image_category",
        "t_game_image",
        "category IS NULL OR category IN ('BOX_COVER', 'CARTRIDGE_DISC', 'IN_GAME', 'OTHER')",
        schema=schema_name,
    )
    op.create_check_constraint(
        "ck_t_game_image_accepted_category",
        "t_game_image",
        "status <> 'ACCEPTED' OR category IS NOT NULL",
        schema=schema_name,
    )


def downgrade() -> None:
    """Supprime la categorie des images de jeux.

    Args:
        Aucun.

    Returns:
        None: La migration annule la colonne et ses contraintes.
    """

    schema_name = op.get_context().opts["schema_name"]
    op.drop_constraint("ck_t_game_image_accepted_category", "t_game_image", schema=schema_name)
    op.drop_constraint("ck_t_game_image_category", "t_game_image", schema=schema_name)
    op.drop_column("t_game_image", "category", schema=schema_name)


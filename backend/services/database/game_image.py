# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Modele ORM des images globales de jeux."""

from datetime import datetime
from typing import Optional

from sqlalchemy import BigInteger, CheckConstraint, DateTime, ForeignKey, Index, Sequence, String, text
from sqlalchemy.orm import Mapped, mapped_column

from .database_model_base import DatabaseModelBase


class GameImage(DatabaseModelBase):
    """Represente une image partagee associee a un jeu de la bibliotheque."""

    __tablename__ = "t_game_image"
    __table_args__ = (
        CheckConstraint("type IN ('MAIN', 'OTHER')", name="ck_t_game_image_type"),
        CheckConstraint("status IN ('WAITING_VALIDATION', 'ACCEPTED')", name="ck_t_game_image_status"),
        CheckConstraint("file_size_bytes >= 0", name="ck_t_game_image_file_size_bytes"),
        Index("ix_t_game_image_game", "game_id"),
        Index("ix_t_game_image_status", "status"),
        Index("ix_t_game_image_user_id", "user_id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Sequence("s_game_image"), primary_key=True)
    game_id: Mapped[int] = mapped_column(ForeignKey("t_game.id"), nullable=False)
    path: Mapped[str] = mapped_column(String(1024), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    type: Mapped[str] = mapped_column(String(16), nullable=False, server_default=text("'OTHER'"))
    status: Mapped[str] = mapped_column(String(32), nullable=False, server_default=text("'WAITING_VALIDATION'"))
    user_id: Mapped[int] = mapped_column(ForeignKey("t_user.id"), nullable=False)
    creation_date: Mapped[datetime] = mapped_column(DateTime, nullable=False)

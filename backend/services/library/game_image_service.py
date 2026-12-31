# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Service metier des images globales de jeux."""

from datetime import datetime, timezone
import mimetypes
from pathlib import Path
import re
import unicodedata
from typing import Any, Sequence
from math import ceil

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from werkzeug.datastructures import FileStorage

from services.database.database_configuration import DatabaseConfiguration
from services.database.game_image_repository import SqlAlchemyGameImageRepository
from services.database.user_repository import SqlAlchemyUserRepository
from .game_image_category import GameImageCategory
from .game_image_moderation_query import GameImageModerationQueryParser
from .image_metadata_sanitizer import ImageMetadataSanitizer
from .platform_image_configuration import PlatformImageConfiguration
from .platform_image_storage_guard import (
    PlatformImageStorageGuard,
    PlatformImageStorageLimitExceededError,
)


class GameImageError(ValueError):
    """Erreur metier generale d'image de jeu."""


class GameImagePermissionError(GameImageError):
    """Erreur indiquant que l'utilisateur ne possède pas l'image."""


class GameImageCategoryError(GameImageError):
    """Erreur indiquant qu'une categorie admin est absente ou invalide."""


class GameImageService:
    """Valide, stocke et modere les images liees aux jeux."""

    ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp", "gif", "heic", "heif"}
    ALLOWED_MIME_TYPES = {
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/heic",
        "image/heif",
        "image/heic-sequence",
        "image/heif-sequence",
    }

    def __init__(self, database_configuration: DatabaseConfiguration,
                 image_configuration: PlatformImageConfiguration,
                 image_repository=None, user_repository=None, engine: Engine | None = None):
        """Initialise le service avec ses dependances injectables."""
        database_configuration.validate()
        image_configuration.validate()
        self.configuration = database_configuration
        self.image_configuration = image_configuration
        self.engine = engine or create_engine(database_configuration.database_url)
        self.repository = image_repository or SqlAlchemyGameImageRepository(database_configuration.schema_name)
        self.user_repository = user_repository or SqlAlchemyUserRepository(database_configuration)
        self.storage_guard = PlatformImageStorageGuard(image_configuration)
        self.image_sanitizer = ImageMetadataSanitizer()

    @classmethod
    def from_environment(cls) -> "GameImageService":
        """Construit le service a partir de l'environnement."""
        return cls(DatabaseConfiguration.from_environment(), PlatformImageConfiguration.from_environment())

    def upload_image(self, game_id: int, uploaded_file: FileStorage | None, user_email: str) -> dict[str, Any]:
        """Stocke une proposition d'image en attente de validation."""
        result = self.upload_images(game_id, [uploaded_file], user_email)
        return result["images"][0]

    def upload_images(self, game_id: int, uploaded_files: Sequence[FileStorage | None], user_email: str) -> dict[str, Any]:
        """Stocke plusieurs propositions d'images en attente de validation.

        Args:
            game_id (int): Identifiant du jeu cible.
            uploaded_files (Sequence[FileStorage | None]): Fichiers multipart recus.
            user_email (str): Email de l'utilisateur proposant les images.

        Returns:
            dict[str, Any]: Liste des images creees.

        Raises:
            GameImageError: Si un fichier est absent, invalide ou trop volumineux.
        """
        files = list(uploaded_files or [])
        if not files or any(uploaded_file is None or not uploaded_file.filename for uploaded_file in files):
            raise GameImageError("Le champ multipart image est requis.")
        filenames = [self._validate_uploaded_file(uploaded_file) for uploaded_file in files]
        user_id = self.user_repository.find_user_id_by_email(str(user_email or "").strip().lower())
        if user_id is None:
            raise GameImageError("Utilisateur connecte introuvable.")
        created_paths = []
        with self.engine.begin() as connection:
            game = self.repository.find_game(connection, game_id)
            if game is None:
                raise GameImageError("Jeu inconnu.")
            try:
                usage = self.storage_guard.usage_from_mapping(
                    self.repository.get_storage_usage(connection, int(user_id))
                )
                self.storage_guard.validate_existing_usage(usage)
                self.storage_guard.validate_uploaded_count(len(files), usage)
            except PlatformImageStorageLimitExceededError as exc:
                raise GameImageError(str(exc)) from exc
            root = self.image_configuration.ensure_image_directory()
            directory = root / "games" / self._slugify(str(game["name"]), game_id)
            directory.mkdir(parents=True, exist_ok=True)
            try:
                images = []
                for uploaded_file, filename in zip(files, filenames):
                    target = self._available_path(directory, filename)
                    size = self._copy(uploaded_file, target)
                    created_paths.append(target)
                    images.append(self.repository.create_waiting_image(
                        connection, game_id, str(target), size, int(user_id),
                        datetime.now(timezone.utc).replace(tzinfo=None)
                    ))
            except Exception:
                for path in created_paths:
                    path.unlink(missing_ok=True)
                raise
        return {"images": [self._payload(image) for image in images], "count": len(images)}

    def accepted_file(self, game_id: int, image_id: int):
        """Retourne le fichier d'une image acceptee."""
        with self.engine.connect() as connection:
            image = self.repository.find_image(connection, game_id, image_id, True)
        return self._file(image, "Image acceptee introuvable.")

    def moderation_file(self, game_id: int, image_id: int):
        """Retourne le fichier d'une image pour l'administration."""
        with self.engine.connect() as connection:
            image = self.repository.find_image(connection, game_id, image_id)
        return self._file(image, "Image de jeu introuvable.")

    def list_moderation_images(self, query_parameters=None) -> dict[str, Any]:
        """Liste une page d'images de jeux a moderer."""
        raw_query = {"status": query_parameters} if isinstance(query_parameters, str) else (query_parameters or {})
        criteria = GameImageModerationQueryParser().parse(raw_query)
        with self.engine.connect() as connection:
            total_elements = self.repository.count_moderation_images(connection, criteria.status, criteria.game)
            if not isinstance(total_elements, int):
                total_elements = 0
            rows = self.repository.list_moderation_images(
                connection, criteria.status, criteria.page_request, criteria.game
            )
            game_options = self.repository.list_moderation_game_names(connection, criteria.status)
            storage_summary = self.repository.get_global_storage_summary(connection)
        return {
            "images": [self._moderation_payload(row) for row in rows],
            "game_options": game_options if isinstance(game_options, list) else [],
            "page": {
                "page": criteria.page_request.page,
                "size": criteria.page_request.size,
                "totalElements": total_elements,
                "totalPages": ceil(total_elements / criteria.page_request.size) if total_elements else 0,
            },
            "storage_summary": {
                "total_images": int(storage_summary.get("total_images") or 0),
                "total_size_bytes": int(storage_summary.get("total_size_bytes") or 0),
            },
        }

    def update_status(self, game_id: int, image_id: int, status: str,
                      category: str | None = None) -> dict[str, Any]:
        """Accepte ou refuse une image avec une categorie admin.

        Args:
            game_id (int): Identifiant du jeu.
            image_id (int): Identifiant de l'image.
            status (str): Statut cible, ``accepted`` ou ``refused``.
            category (str | None): Categorie obligatoire lors de l'acceptation.

        Returns:
            dict[str, Any]: Image modifiee ou supprimee.

        Raises:
            GameImageError: Si le statut ou la categorie est invalide.
        """
        normalized = str(status or "").strip().lower()
        with self.engine.begin() as connection:
            if normalized == "accepted":
                normalized_category = str(category or "").strip().upper()
                if not GameImageCategory.is_valid(normalized_category):
                    raise GameImageCategoryError("Une categorie est obligatoire pour accepter l'image.")
                image = self.repository.update_status(
                    connection, game_id, image_id, "ACCEPTED", normalized_category
                )
            elif normalized == "refused":
                image = self.repository.delete_image(connection, game_id, image_id)
            else:
                raise GameImageError("Statut de moderation invalide.")
        if image is None:
            raise GameImageError("Image de jeu introuvable.")
        if normalized == "refused":
            Path(str(image["path"])).unlink(missing_ok=True)
        return {"image": self._payload(image), "deleted": normalized == "refused"}

    def update_type(self, game_id: int, image_id: int, image_type: str) -> dict[str, Any]:
        """Definit l'image principale du jeu."""
        normalized = str(image_type or "").strip().upper()
        if normalized not in {"MAIN", "OTHER"}:
            raise GameImageError("Type d'image invalide.")
        with self.engine.begin() as connection:
            image = self.repository.set_type(connection, game_id, image_id, normalized)
        if image is None:
            raise GameImageError("Image de jeu introuvable.")
        return {"image": self._payload(image)}

    def delete_image(self, game_id: int, image_id: int, user_email: str, is_admin: bool = False) -> dict[str, Any]:
        """Supprime une image autorisée et promeut automatiquement la suivante.

        Args:
            game_id (int): Identifiant du jeu.
            image_id (int): Identifiant de l'image.
            user_email (str): Email porté par le token demandeur.
            is_admin (bool): Indique si le demandeur est administrateur.

        Returns:
            dict[str, Any]: Image supprimée et éventuelle image principale de remplacement.

        Raises:
            GameImagePermissionError: Si le demandeur n'est pas le proposant.
            GameImageError: Si l'image est introuvable.
        """
        requester_id = None if is_admin else self.user_repository.find_user_id_by_email(
            str(user_email or "").strip().lower()
        )
        with self.engine.begin() as connection:
            image = self.repository.find_image(connection, game_id, image_id)
            if image is None:
                raise GameImageError("Image de jeu introuvable.")
            if not is_admin and (requester_id is None or int(image["user_id"]) != int(requester_id)):
                raise GameImagePermissionError("Vous ne pouvez supprimer que vos propres images.")
            deleted = self.repository.delete_image(connection, game_id, image_id)
            replacement = (
                self.repository.promote_next_accepted_image(connection, game_id)
                if deleted and deleted["type"] == "MAIN" else None
            )
        Path(str(deleted["path"])).unlink(missing_ok=True)
        return {
            "image": self._payload(deleted),
            "deleted": True,
            "replacement_image": self._payload(replacement) if replacement else None,
        }

    def _copy(self, uploaded_file: FileStorage, target: Path) -> int:
        sanitizer = getattr(self, "image_sanitizer", None)
        if sanitizer is not None:
            try:
                content = sanitizer.sanitize(
                    uploaded_file,
                    self.image_configuration.max_upload_bytes,
                    self.image_configuration.max_display_dimension,
                )
            except ValueError as exc:
                raise GameImageError(str(exc)) from exc
            target.write_bytes(content)
            return len(content)
        size = 0
        with target.open("wb") as destination:
            while chunk := uploaded_file.stream.read(1024 * 1024):
                size += len(chunk)
                if size > self.image_configuration.max_upload_bytes:
                    target.unlink(missing_ok=True)
                    raise GameImageError("Image trop volumineuse.")
                destination.write(chunk)
        if size == 0:
            target.unlink(missing_ok=True)
            raise GameImageError("Image vide.")
        return size

    def _validate_uploaded_file(self, uploaded_file: FileStorage) -> str:
        """Valide le nom et le type MIME d'un fichier uploadé."""
        filename = Path(uploaded_file.filename).name
        extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
        if extension not in self.ALLOWED_EXTENSIONS or not self._is_allowed_mime_type(
            extension, uploaded_file.mimetype
        ):
            raise GameImageError("Format d'image invalide.")
        if extension in {"heic", "heif"}:
            return f"{Path(filename).stem}.jpg"
        return filename

    @classmethod
    def _is_allowed_mime_type(cls, extension: str, mimetype: str) -> bool:
        """Accepte les MIME HEIC generiques emis par certains navigateurs.

        Args:
            extension (str): Extension normalisee du fichier.
            mimetype (str): MIME fourni par le navigateur.

        Returns:
            bool: ``True`` si le MIME est compatible avec l'extension.
        """
        if extension in {"heic", "heif"}:
            return True
        return mimetype in cls.ALLOWED_MIME_TYPES

    @staticmethod
    def _available_path(directory: Path, filename: str) -> Path:
        candidate = directory / filename
        counter = 1
        while candidate.exists():
            candidate = directory / f"{Path(filename).stem}-{counter}{Path(filename).suffix}"
            counter += 1
        return candidate

    @staticmethod
    def _slugify(name: str, game_id: int) -> str:
        ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
        return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", ascii_name).strip("-")) or f"game-{game_id}"

    @staticmethod
    def _file(image: dict[str, Any] | None, error: str):
        if image is None or not Path(str(image["path"])).is_file():
            raise GameImageError(error)
        path = Path(str(image["path"]))
        return path, mimetypes.guess_type(path.name)[0] or "application/octet-stream"

    @staticmethod
    def _payload(image: dict[str, Any]) -> dict[str, Any]:
        return {"id": int(image["id"]), "game_id": int(image["game_id"]), "file_size_bytes": int(image.get("file_size_bytes") or 0),
                "type": str(image["type"]), "status": str(image["status"]),
                "category": image.get("category"), "user_id": int(image["user_id"])}

    def _moderation_payload(self, image: dict[str, Any]) -> dict[str, Any]:
        payload = self._payload(image)
        payload.update({"game_name": str(image.get("game_name") or ""), "user_email": str(image.get("user_email") or ""),
                        "creation_date": str(image.get("creation_date") or ""),
                        "image_url": f"/api/library/games/{image['game_id']}/image/{image['id']}",
                        "moderation_image_url": f"/api/library/games/{image['game_id']}/image/{image['id']}/moderation"})
        return payload

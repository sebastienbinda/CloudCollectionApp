# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Repository SQL des images partagees de jeux."""

from datetime import datetime
from typing import Any

from sqlalchemy import text
from sqlalchemy.engine import Connection



class SqlAlchemyGameImageRepository:
    """Persiste les images rattachees aux jeux globaux."""

    def __init__(self, schema_name: str):
        """Initialise le repository.

        Args:
            schema_name (str): Schema PostgreSQL applicatif.
        """
        self.schema_name = schema_name

    def find_game(self, connection: Connection, game_id: int) -> dict[str, Any] | None:
        """Retourne le jeu cible ou `None`."""
        row = connection.execute(text(
            f'SELECT id, name FROM "{self.schema_name}".t_game WHERE id = :game_id'
        ), {"game_id": game_id}).mappings().first()
        return None if row is None else dict(row)

    def create_waiting_image(self, connection: Connection, game_id: int, path: str,
                             file_size_bytes: int, user_id: int,
                             creation_date: datetime) -> dict[str, Any]:
        """Insere une image en attente de validation."""
        row = connection.execute(text(
            f'INSERT INTO "{self.schema_name}".t_game_image '
            '(game_id, path, file_size_bytes, type, status, category, user_id, creation_date) '
            "VALUES (:game_id, :path, :file_size_bytes, 'OTHER', 'WAITING_VALIDATION', NULL, :user_id, :creation_date) "
            "RETURNING id, game_id, path, file_size_bytes, type, status, category, user_id, creation_date"
        ), {"game_id": game_id, "path": path, "file_size_bytes": file_size_bytes,
            "user_id": user_id, "creation_date": creation_date}).mappings().one()
        return dict(row)

    def list_accepted_images(self, connection: Connection, game_id: int) -> list[dict[str, Any]]:
        """Liste les images acceptees d'un jeu, avec la principale en premier."""
        rows = connection.execute(text(
            f'SELECT id, game_id, path, file_size_bytes, type, status, category, user_id, creation_date '
            f'FROM "{self.schema_name}".t_game_image WHERE game_id = :game_id AND status = \'ACCEPTED\' '
            "ORDER BY CASE WHEN type = 'MAIN' THEN 0 ELSE 1 END, creation_date, id"
        ), {"game_id": game_id}).mappings().all()
        return [dict(row) for row in rows]

    def count_waiting_validation_images(self, connection: Connection) -> int:
        """Compte les images de jeux en attente de validation.

        Args:
            connection (Connection): Connexion SQL active.

        Returns:
            int: Nombre d'images en attente.
        """
        count = connection.execute(text(
            f'SELECT COUNT(*) FROM "{self.schema_name}".t_game_image '
            "WHERE status = 'WAITING_VALIDATION'"
        )).scalar_one()
        return int(count)

    def get_storage_usage(self, connection: Connection, user_id: int) -> dict[str, int]:
        """Retourne les quotas communs aux images de plateformes et de jeux.

        Args:
            connection (Connection): Connexion SQL active.
            user_id (int): Identifiant de l'utilisateur proposant les images.

        Returns:
            dict[str, int]: Compteurs des images en attente et stockees.
        """
        row = connection.execute(text(
            "SELECT COALESCE(SUM(pending_image_count), 0) AS pending_image_count, "
            "COALESCE(SUM(pending_image_bytes), 0) AS pending_image_bytes, "
            "COALESCE(SUM(total_image_bytes), 0) AS total_image_bytes FROM ("
            "SELECT COUNT(*) FILTER (WHERE user_id = :user_id AND status = 'WAITING_VALIDATION') "
            "AS pending_image_count, COALESCE(SUM(file_size_bytes) FILTER "
            "(WHERE user_id = :user_id AND status = 'WAITING_VALIDATION'), 0) AS pending_image_bytes, "
            "COALESCE(SUM(file_size_bytes), 0) AS total_image_bytes "
            f'FROM "{self.schema_name}".t_platform_image UNION ALL SELECT '
            "COUNT(*) FILTER (WHERE user_id = :user_id AND status = 'WAITING_VALIDATION'), "
            "COALESCE(SUM(file_size_bytes) FILTER (WHERE user_id = :user_id AND status = 'WAITING_VALIDATION'), 0), "
            "COALESCE(SUM(file_size_bytes), 0) "
            f'FROM "{self.schema_name}".t_game_image) AS image_usage'
        ), {"user_id": user_id}).mappings().one()
        return {key: int(row[key] or 0) for key in (
            "pending_image_count", "pending_image_bytes", "total_image_bytes"
        )}

    def get_global_storage_summary(self, connection: Connection) -> dict[str, int]:
        """Retourne le nombre et la taille totale des images de jeux.

        Args:
            connection (Connection): Connexion SQL active.

        Returns:
            dict[str, int]: Nombre d'images et taille totale en octets.
        """
        row = connection.execute(text(
            f'SELECT COUNT(*) AS total_images, '
            f'COALESCE(SUM(file_size_bytes), 0) AS total_size_bytes '
            f'FROM "{self.schema_name}".t_game_image'
        )).mappings().one()
        return {
            "total_images": int(row["total_images"] or 0),
            "total_size_bytes": int(row["total_size_bytes"] or 0),
        }

    def find_image(self, connection: Connection, game_id: int, image_id: int,
                   accepted_only: bool = False) -> dict[str, Any] | None:
        """Retourne une image rattachee au jeu."""
        accepted_clause = " AND status = 'ACCEPTED'" if accepted_only else ""
        row = connection.execute(text(
            f'SELECT id, game_id, path, file_size_bytes, type, status, category, user_id, creation_date '
            f'FROM "{self.schema_name}".t_game_image WHERE game_id = :game_id AND id = :image_id{accepted_clause}'
        ), {"game_id": game_id, "image_id": image_id}).mappings().first()
        return None if row is None else dict(row)

    def count_moderation_images(self, connection: Connection, status: str | None = None,
                                game: str = "") -> int:
        """Compte les images correspondant aux filtres de moderation."""
        where, parameters = self._moderation_where(status, game)
        return int(connection.execute(text(
            f'SELECT COUNT(*) FROM "{self.schema_name}".t_game_image image '
            f'JOIN "{self.schema_name}".t_game game ON game.id = image.game_id {where}'
        ), parameters).scalar_one())

    def list_moderation_game_names(self, connection: Connection, status: str | None = None) -> list[str]:
        """Liste les jeux disponibles dans le filtre de moderation."""
        where = "WHERE 1 = 1"
        parameters: dict[str, Any] = {}
        if status:
            where += " AND image.status = :status"
            parameters["status"] = status
        rows = connection.execute(text(
            f'SELECT DISTINCT game.name FROM "{self.schema_name}".t_game_image image '
            f'JOIN "{self.schema_name}".t_game game ON game.id = image.game_id {where} '
            'ORDER BY game.name'
        ), parameters).scalars().all()
        return [str(name) for name in rows if name]

    def list_moderation_images(self, connection: Connection, status: str | None = None,
                               page_request: Any | None = None,
                               game: str = "") -> list[dict[str, Any]]:
        """Liste les images avec les informations utiles a l'administration."""
        where, parameters = self._moderation_where(status, game)
        pagination = ""
        if page_request is not None:
            pagination = " LIMIT :limit OFFSET :offset"
            parameters.update({"limit": page_request.size, "offset": page_request.offset})
        rows = connection.execute(text(
            f'SELECT image.id, image.game_id, game.name AS game_name, image.path, image.file_size_bytes, '
            f'image.type, image.status, image.category, image.user_id, app_user.email AS user_email, image.creation_date '
            f'FROM "{self.schema_name}".t_game_image image '
            f'JOIN "{self.schema_name}".t_game game ON game.id = image.game_id '
            f'JOIN "{self.schema_name}".t_user app_user ON app_user.id = image.user_id {where} '
            'ORDER BY image.creation_date DESC, image.id DESC'
            f'{pagination}'
        ), parameters).mappings().all()
        return [dict(row) for row in rows]

    def _moderation_where(self, status: str | None, game: str) -> tuple[str, dict[str, Any]]:
        where = "WHERE 1 = 1"
        parameters: dict[str, Any] = {}
        if status:
            where += " AND image.status = :status"
            parameters["status"] = status
        if game:
            where += " AND game.name = :game"
            parameters["game"] = game
        return where, parameters

    def update_status(self, connection: Connection, game_id: int, image_id: int, status: str,
                      category: str | None = None) -> dict[str, Any] | None:
        """Met a jour le statut et la categorie d'une image."""
        row = connection.execute(text(
            f'UPDATE "{self.schema_name}".t_game_image SET status = :status, category = :category '
            'WHERE game_id = :game_id AND id = :image_id '
            'RETURNING id, game_id, path, file_size_bytes, type, status, category, user_id, creation_date'
        ), {"status": status, "category": category, "game_id": game_id, "image_id": image_id}).mappings().first()
        return None if row is None else dict(row)

    def set_type(self, connection: Connection, game_id: int, image_id: int, image_type: str) -> dict[str, Any] | None:
        """Met une image en principale et remet les autres en secondaire."""
        if image_type == "MAIN":
            connection.execute(text(
                f'UPDATE "{self.schema_name}".t_game_image SET type = \'OTHER\' '
                'WHERE game_id = :game_id AND id <> :image_id AND type = \'MAIN\''
            ), {"game_id": game_id, "image_id": image_id})
        row = connection.execute(text(
            f'UPDATE "{self.schema_name}".t_game_image SET type = :image_type '
            'WHERE game_id = :game_id AND id = :image_id '
            'RETURNING id, game_id, path, file_size_bytes, type, status, category, user_id, creation_date'
        ), {"image_type": image_type, "game_id": game_id, "image_id": image_id}).mappings().first()
        return None if row is None else dict(row)

    def delete_image(self, connection: Connection, game_id: int, image_id: int) -> dict[str, Any] | None:
        """Supprime une image et retourne sa ligne precedente."""
        image = self.find_image(connection, game_id, image_id)
        if image is None:
            return None
        connection.execute(text(
            f'DELETE FROM "{self.schema_name}".t_game_image WHERE game_id = :game_id AND id = :image_id'
        ), {"game_id": game_id, "image_id": image_id})
        return image

    def promote_next_accepted_image(self, connection: Connection, game_id: int) -> dict[str, Any] | None:
        """Sélectionne la prochaine image acceptée comme image principale.

        Args:
            connection (Connection): Connexion SQL active.
            game_id (int): Identifiant du jeu concerné.

        Returns:
            dict[str, Any] | None: Image promue, ou `None` si aucune image ne reste.
        """
        row = connection.execute(text(
            f'SELECT id FROM "{self.schema_name}".t_game_image '
            "WHERE game_id = :game_id AND status = 'ACCEPTED' "
            "ORDER BY creation_date, id LIMIT 1"
        ), {"game_id": game_id}).mappings().first()
        if row is None:
            return None
        promoted = connection.execute(text(
            f'UPDATE "{self.schema_name}".t_game_image SET type = \'MAIN\' '
            'WHERE game_id = :game_id AND id = :image_id '
            'RETURNING id, game_id, path, file_size_bytes, type, status, category, user_id, creation_date'
        ), {"game_id": game_id, "image_id": row["id"]}).mappings().one()
        return dict(promoted)

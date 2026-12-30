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
            '(game_id, path, file_size_bytes, type, status, user_id, creation_date) '
            "VALUES (:game_id, :path, :file_size_bytes, 'OTHER', 'WAITING_VALIDATION', :user_id, :creation_date) "
            "RETURNING id, game_id, path, file_size_bytes, type, status, user_id, creation_date"
        ), {"game_id": game_id, "path": path, "file_size_bytes": file_size_bytes,
            "user_id": user_id, "creation_date": creation_date}).mappings().one()
        return dict(row)

    def list_accepted_images(self, connection: Connection, game_id: int) -> list[dict[str, Any]]:
        """Liste les images acceptees d'un jeu, avec la principale en premier."""
        rows = connection.execute(text(
            f'SELECT id, game_id, path, file_size_bytes, type, status, user_id, creation_date '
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

    def find_image(self, connection: Connection, game_id: int, image_id: int,
                   accepted_only: bool = False) -> dict[str, Any] | None:
        """Retourne une image rattachee au jeu."""
        accepted_clause = " AND status = 'ACCEPTED'" if accepted_only else ""
        row = connection.execute(text(
            f'SELECT id, game_id, path, file_size_bytes, type, status, user_id, creation_date '
            f'FROM "{self.schema_name}".t_game_image WHERE game_id = :game_id AND id = :image_id{accepted_clause}'
        ), {"game_id": game_id, "image_id": image_id}).mappings().first()
        return None if row is None else dict(row)

    def list_moderation_images(self, connection: Connection, status: str | None = None) -> list[dict[str, Any]]:
        """Liste les images avec les informations utiles a l'administration."""
        where = "WHERE 1 = 1"
        parameters: dict[str, Any] = {}
        if status:
            where += " AND image.status = :status"
            parameters["status"] = status
        rows = connection.execute(text(
            f'SELECT image.id, image.game_id, game.name AS game_name, image.path, image.file_size_bytes, '
            f'image.type, image.status, image.user_id, app_user.email AS user_email, image.creation_date '
            f'FROM "{self.schema_name}".t_game_image image '
            f'JOIN "{self.schema_name}".t_game game ON game.id = image.game_id '
            f'JOIN "{self.schema_name}".t_user app_user ON app_user.id = image.user_id {where} '
            'ORDER BY image.creation_date DESC, image.id DESC'
        ), parameters).mappings().all()
        return [dict(row) for row in rows]

    def update_status(self, connection: Connection, game_id: int, image_id: int, status: str) -> dict[str, Any] | None:
        """Met a jour le statut d'une image."""
        row = connection.execute(text(
            f'UPDATE "{self.schema_name}".t_game_image SET status = :status '
            'WHERE game_id = :game_id AND id = :image_id '
            'RETURNING id, game_id, path, file_size_bytes, type, status, user_id, creation_date'
        ), {"status": status, "game_id": game_id, "image_id": image_id}).mappings().first()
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
            'RETURNING id, game_id, path, file_size_bytes, type, status, user_id, creation_date'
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
            'RETURNING id, game_id, path, file_size_bytes, type, status, user_id, creation_date'
        ), {"game_id": game_id, "image_id": row["id"]}).mappings().one()
        return dict(promoted)

# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Tests unitaires du service des images de jeux."""

from io import BytesIO
import tempfile
import unittest
from unittest.mock import Mock
from pathlib import Path

from werkzeug.datastructures import FileStorage

from services.library.game_image_service import GameImageError, GameImagePermissionError, GameImageService


class GameImageServiceTest(unittest.TestCase):
    """Verifie les transformations metier independantes de la base."""

    def test_slugify_produces_a_safe_game_directory(self):
        """Les noms accentues produisent un chemin stable et lisible."""
        self.assertEqual("zelda-ete-2026", GameImageService._slugify("Zelda : Été 2026", 12))

    def test_payload_exposes_shared_game_image_metadata(self):
        """Le payload ne contient pas de chemin de fichier prive."""
        payload = GameImageService._payload({
            "id": 4, "game_id": 9, "file_size_bytes": 128,
            "type": "MAIN", "status": "ACCEPTED", "user_id": 2,
            "path": "/private/path/image.png",
        })
        self.assertEqual({
            "id": 4, "game_id": 9, "file_size_bytes": 128,
            "type": "MAIN", "status": "ACCEPTED", "user_id": 2,
        }, payload)

    def test_owner_can_delete_main_image_and_promote_next_accepted_image(self):
        """Le proposant peut supprimer une image principale et promouvoir la suivante."""
        repository = Mock()
        repository.find_image.return_value = {
            "id": 4, "game_id": 9, "path": "/tmp/image.png", "file_size_bytes": 128,
            "type": "MAIN", "status": "ACCEPTED", "user_id": 2,
        }
        repository.delete_image.return_value = repository.find_image.return_value
        replacement = {
            "id": 5, "game_id": 9, "path": "/tmp/next.png", "file_size_bytes": 64,
            "type": "MAIN", "status": "ACCEPTED", "user_id": 3,
        }
        repository.promote_next_accepted_image.return_value = replacement
        service = GameImageService.__new__(GameImageService)
        service.repository = repository
        service.user_repository = Mock(find_user_id_by_email=Mock(return_value=2))
        service.engine = _TransactionEngine()

        result = service.delete_image(9, 4, "owner@example.com")

        self.assertEqual(4, result["image"]["id"])
        self.assertEqual(5, result["replacement_image"]["id"])
        repository.delete_image.assert_called_once()
        repository.promote_next_accepted_image.assert_called_once()

    def test_non_owner_cannot_delete_game_image(self):
        """Un autre utilisateur ne peut pas supprimer l'image proposée."""
        repository = Mock()
        repository.find_image.return_value = {"id": 4, "game_id": 9, "path": "/tmp/image.png", "type": "OTHER", "user_id": 2}
        service = GameImageService.__new__(GameImageService)
        service.repository = repository
        service.user_repository = Mock(find_user_id_by_email=Mock(return_value=7))
        service.engine = _TransactionEngine()

        with self.assertRaises(GameImagePermissionError):
            service.delete_image(9, 4, "other@example.com")

    def test_upload_copy_rejects_file_over_configured_limit(self):
        """Le stockage des images de jeux refuse un fichier trop volumineux."""
        service = GameImageService.__new__(GameImageService)
        service.image_configuration = Mock(max_upload_bytes=10)
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "too-large.png"
            uploaded_file = FileStorage(
                stream=BytesIO(b"01234567890"), filename="too-large.png", content_type="image/png"
            )
            with self.assertRaises(GameImageError):
                service._copy(uploaded_file, target)
            self.assertFalse(target.exists())


class _TransactionEngine:
    """Moteur factice fournissant une transaction contextuelle."""

    def begin(self):
        return self

    def __enter__(self):
        return Mock()

    def __exit__(self, exc_type, exc_value, traceback):
        return False

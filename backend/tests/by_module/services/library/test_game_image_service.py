# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Tests unitaires du service des images de jeux."""

from io import BytesIO
import tempfile
import unittest
from unittest.mock import ANY, Mock
from pathlib import Path

from werkzeug.datastructures import FileStorage

from services.library.game_image_service import GameImageError, GameImagePermissionError, GameImageService
from services.library.platform_image_storage_guard import PlatformImageStorageGuard


class GameImageServiceTest(unittest.TestCase):
    """Verifie les transformations metier independantes de la base."""

    def test_slugify_produces_a_safe_game_directory(self):
        """Les noms accentues produisent un chemin stable et lisible."""
        self.assertEqual("zelda-ete-2026", GameImageService._slugify("Zelda : Été 2026", 12))

    def test_heic_extension_is_validated_by_content_not_browser_mime(self):
        """Un MIME HEIC variable ne bloque pas un fichier dont le contenu sera decode."""
        self.assertTrue(GameImageService._is_allowed_mime_type("heic", "image/x-heic"))

    def test_payload_exposes_shared_game_image_metadata(self):
        """Le payload ne contient pas de chemin de fichier prive."""
        payload = GameImageService._payload({
            "id": 4, "game_id": 9, "file_size_bytes": 128,
            "type": "MAIN", "status": "ACCEPTED", "category": "BOX_COVER", "user_id": 2,
            "path": "/private/path/image.png",
        })
        self.assertEqual({
            "id": 4, "game_id": 9, "file_size_bytes": 128,
            "type": "MAIN", "status": "ACCEPTED", "category": "BOX_COVER", "user_id": 2,
        }, payload)

    def test_accept_requires_a_valid_category(self):
        """L'acceptation refuse une categorie absente ou inconnue."""
        service = GameImageService.__new__(GameImageService)
        service.repository = Mock()
        service.engine = _TransactionEngine()

        with self.assertRaises(GameImageError):
            service.update_status(9, 4, "accepted")
        service.repository.update_status.assert_not_called()

        with self.assertRaises(GameImageError):
            service.update_status(9, 4, "accepted", "UNKNOWN")
        service.repository.update_status.assert_not_called()

    def test_accept_persists_the_selected_category(self):
        """L'acceptation transmet la categorie choisie au repository."""
        repository = Mock()
        repository.update_status.return_value = {
            "id": 4, "game_id": 9, "file_size_bytes": 128,
            "type": "OTHER", "status": "ACCEPTED", "category": "IN_GAME", "user_id": 2,
        }
        service = GameImageService.__new__(GameImageService)
        service.repository = repository
        service.engine = _TransactionEngine()

        result = service.update_status(9, 4, "accepted", "in_game")

        self.assertEqual("IN_GAME", result["image"]["category"])
        repository.update_status.assert_called_once_with(
            ANY, 9, 4, "ACCEPTED", "IN_GAME"
        )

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

    def test_upload_images_stores_all_selected_files(self):
        """Plusieurs fichiers valides sont stockes dans une seule operation metier."""
        repository = Mock()
        repository.find_game.return_value = {"id": 9, "name": "Zelda"}
        repository.get_storage_usage.return_value = {
            "pending_image_count": 0, "pending_image_bytes": 0, "total_image_bytes": 0,
        }
        repository.create_waiting_image.side_effect = [
            {"id": 4, "game_id": 9, "file_size_bytes": 3, "type": "OTHER", "status": "WAITING_VALIDATION", "user_id": 2},
            {"id": 5, "game_id": 9, "file_size_bytes": 4, "type": "OTHER", "status": "WAITING_VALIDATION", "user_id": 2},
        ]
        service = GameImageService.__new__(GameImageService)
        service.repository = repository
        service.user_repository = Mock(find_user_id_by_email=Mock(return_value=2))
        service.engine = _TransactionEngine()
        service.image_configuration = Mock(max_upload_bytes=100)
        service.storage_guard = PlatformImageStorageGuard(
            Mock(max_pending_images_per_user=100, max_pending_bytes_per_user=1000, max_total_bytes=10000)
        )

        with tempfile.TemporaryDirectory() as directory:
            service.image_configuration.ensure_image_directory.return_value = Path(directory)
            files = [
                FileStorage(stream=BytesIO(b"one"), filename="front.png", content_type="image/png"),
                FileStorage(stream=BytesIO(b"four"), filename="back.jpg", content_type="image/jpeg"),
            ]
            result = service.upload_images(9, files, "owner@example.com")

        self.assertEqual([4, 5], [image["id"] for image in result["images"]])
        self.assertEqual(2, repository.create_waiting_image.call_count)

    def test_upload_images_rejects_user_quota_before_writing_files(self):
        """Le quota commun bloque un envoi de jeu avant toute ecriture."""
        repository = Mock()
        repository.find_game.return_value = {"id": 9, "name": "Zelda"}
        repository.get_storage_usage.return_value = {
            "pending_image_count": 100, "pending_image_bytes": 0, "total_image_bytes": 0,
        }
        service = GameImageService.__new__(GameImageService)
        service.repository = repository
        service.user_repository = Mock(find_user_id_by_email=Mock(return_value=2))
        service.engine = _TransactionEngine()
        service.image_configuration = Mock(max_upload_bytes=100)
        service.storage_guard = PlatformImageStorageGuard(
            Mock(max_pending_images_per_user=100, max_pending_bytes_per_user=1000, max_total_bytes=10000)
        )

        with self.assertRaises(GameImageError) as context:
            service.upload_images(9, [FileStorage(
                stream=BytesIO(b"one"), filename="front.png", content_type="image/png"
            )], "owner@example.com")

        self.assertIn("quota maximal", str(context.exception))
        repository.create_waiting_image.assert_not_called()

    def test_list_moderation_images_returns_game_storage_summary(self):
        """La moderation expose le nombre et la taille globale des images de jeux."""
        repository = Mock()
        repository.list_moderation_images.return_value = [{
            "id": 4, "game_id": 9, "file_size_bytes": 128, "type": "OTHER",
            "status": "WAITING_VALIDATION", "category": None, "user_id": 2,
            "game_name": "Zelda", "user_email": "owner@example.com",
            "creation_date": "2026-12-30", "path": "/tmp/image.png",
        }]
        repository.get_global_storage_summary.return_value = {
            "total_images": 3, "total_size_bytes": 512,
        }
        service = GameImageService.__new__(GameImageService)
        service.repository = repository
        service.engine = _ConnectionEngine()

        result = service.list_moderation_images("WAITING_VALIDATION")

        self.assertEqual(3, result["storage_summary"]["total_images"])
        self.assertEqual(512, result["storage_summary"]["total_size_bytes"])


class _TransactionEngine:
    """Moteur factice fournissant une transaction contextuelle."""

    def begin(self):
        return self

    def __enter__(self):
        return Mock()

    def __exit__(self, exc_type, exc_value, traceback):
        return False


class _ConnectionEngine:
    """Moteur factice fournissant une connexion contextuelle."""

    def connect(self):
        return self

    def __enter__(self):
        return Mock()

    def __exit__(self, exc_type, exc_value, traceback):
        return False

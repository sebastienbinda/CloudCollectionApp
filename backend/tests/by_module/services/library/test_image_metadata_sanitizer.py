# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Tests du nettoyage des metadonnees d'images importees."""

from io import BytesIO
import unittest

from PIL import Image
from pillow_heif import register_heif_opener
from werkzeug.datastructures import FileStorage

from services.library.image_metadata_sanitizer import ImageMetadataSanitizer


register_heif_opener()


class ImageMetadataSanitizerTest(unittest.TestCase):
    """Verifie la suppression des informations privees des images."""

    def test_sanitize_removes_exif_and_preserves_visible_image(self):
        """Le nettoyage retire les EXIF tout en conservant les pixels."""
        source = BytesIO()
        image = Image.new("RGB", (3, 2), (25, 50, 75))
        exif = image.getexif()
        exif[306] = "Logiciel prive"
        exif[36867] = "2026:12:30 13:00:00"
        image.save(source, format="JPEG", exif=exif)

        result = ImageMetadataSanitizer.sanitize(
            FileStorage(stream=BytesIO(source.getvalue()), filename="photo.jpg", content_type="image/jpeg"),
            1024 * 1024,
        )

        with Image.open(BytesIO(result)) as sanitized:
            self.assertEqual((3, 2), sanitized.size)
            self.assertEqual({}, dict(sanitized.getexif()))
            self.assertNotIn("exif", sanitized.info)

    def test_sanitize_rejects_invalid_image(self):
        """Un fichier non image est refuse avant stockage."""
        with self.assertRaisesRegex(ValueError, "illisible ou invalide"):
            ImageMetadataSanitizer.sanitize(
                FileStorage(stream=BytesIO(b"not-an-image"), filename="photo.png", content_type="image/png"),
                1024,
            )

    def test_sanitize_rejects_result_above_size_limit(self):
        """Le resultat reencode reste soumis a la limite d'upload."""
        source = BytesIO()
        Image.new("RGB", (20, 20), (10, 20, 30)).save(source, format="PNG")

        with self.assertRaisesRegex(ValueError, "trop volumineuse"):
            ImageMetadataSanitizer.sanitize(
                FileStorage(stream=BytesIO(source.getvalue()), filename="photo.png", content_type="image/png"),
                10,
            )

    def test_sanitize_reduces_large_images_to_display_resolution(self):
        """Le nettoyage reduit le plus grand cote sans changer les proportions."""
        source = BytesIO()
        Image.new("RGB", (4000, 1000), (10, 20, 30)).save(source, format="JPEG")

        result = ImageMetadataSanitizer.sanitize(
            FileStorage(
                stream=BytesIO(source.getvalue()),
                filename="large-photo.jpg",
                content_type="image/jpeg",
            ),
            1024 * 1024,
            max_display_dimension=800,
        )

        with Image.open(BytesIO(result)) as sanitized:
            self.assertEqual((800, 200), sanitized.size)

    def test_sanitize_does_not_upscale_small_images(self):
        """Le nettoyage conserve la resolution des petites images."""
        source = BytesIO()
        Image.new("RGB", (320, 240), (10, 20, 30)).save(source, format="JPEG")

        result = ImageMetadataSanitizer.sanitize(
            FileStorage(
                stream=BytesIO(source.getvalue()),
                filename="small-photo.jpg",
                content_type="image/jpeg",
            ),
            1024 * 1024,
            max_display_dimension=800,
        )

        with Image.open(BytesIO(result)) as sanitized:
            self.assertEqual((320, 240), sanitized.size)

    def test_sanitize_converts_heic_to_jpeg_without_private_metadata(self):
        """Le nettoyage convertit un HEIC en JPEG et supprime ses metadonnees."""
        source = BytesIO()
        image = Image.new("RGB", (3, 2), (25, 50, 75))
        image.save(source, format="HEIF")

        result = ImageMetadataSanitizer.sanitize(
            FileStorage(
                stream=BytesIO(source.getvalue()),
                filename="IMG_2369.HEIC",
                content_type="image/heic",
            ),
            1024 * 1024,
        )

        with Image.open(BytesIO(result)) as sanitized:
            self.assertEqual("JPEG", sanitized.format)
            self.assertEqual((3, 2), sanitized.size)
            self.assertEqual({}, dict(sanitized.getexif()))

    def test_sanitize_converts_avif_content_named_heic_to_jpeg(self):
        """Un codec AVIF porte par un fichier HEIC est converti en JPEG."""
        source = BytesIO()
        Image.new("RGB", (3, 2), (25, 50, 75)).save(source, format="AVIF")

        result = ImageMetadataSanitizer.sanitize(
            FileStorage(
                stream=BytesIO(source.getvalue()),
                filename="IMG_2349.HEIC",
                content_type="image/heic",
            ),
            1024 * 1024,
        )

        with Image.open(BytesIO(result)) as sanitized:
            self.assertEqual("JPEG", sanitized.format)
            self.assertEqual((3, 2), sanitized.size)

    def test_sanitize_converts_decoded_unknown_codec_to_jpeg(self):
        """Un codec decode mais non nomme est converti en JPEG plutot que refuse."""
        image = Image.new("RGB", (3, 2), (25, 50, 75))
        image.format = "UNKNOWN_CODEC"

        result = ImageMetadataSanitizer._reencode(image, "IMG_2349.HEIC")

        with Image.open(BytesIO(result)) as sanitized:
            self.assertEqual("JPEG", sanitized.format)
            self.assertEqual((3, 2), sanitized.size)


if __name__ == "__main__":
    unittest.main()

# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Nettoyage des metadonnees privees des images importees."""

from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps, ImageSequence
from PIL.Image import DecompressionBombError, UnidentifiedImageError
from pillow_heif import register_heif_opener


register_heif_opener()


class ImageMetadataSanitizer:
    """Reencode les images sans conserver leurs metadonnees privees."""

    @classmethod
    def sanitize(cls, uploaded_file, max_upload_bytes: int) -> bytes:
        """Reencode une image en supprimant ses metadonnees.

        Args:
            uploaded_file (FileStorage): Fichier multipart a nettoyer.
            max_upload_bytes (int): Taille maximale du resultat en octets.

        Returns:
            bytes: Contenu reencode sans EXIF, GPS, IPTC, XMP ni commentaires.

        Raises:
            ValueError: Si le fichier n'est pas une image lisible ou depasse la limite.
        """
        source = uploaded_file.stream.read(max_upload_bytes + 1)
        if len(source) > max_upload_bytes:
            raise ValueError("Image trop volumineuse.")
        try:
            with Image.open(BytesIO(source)) as image:
                image.load()
                output = cls._reencode(image, uploaded_file.filename)
        except (DecompressionBombError, OSError, UnidentifiedImageError) as exc:
            raise ValueError("Le fichier image est illisible ou invalide.") from exc
        if len(output) > max_upload_bytes:
            raise ValueError("Image trop volumineuse apres nettoyage.")
        return output

    @classmethod
    def _reencode(cls, image: Image.Image, original_filename: str = "") -> bytes:
        image_format = str(image.format or "").upper()
        if image_format == "JPEG":
            sanitized = ImageOps.exif_transpose(image).convert("RGB")
            return cls._save(sanitized, "JPEG", quality=95, optimize=True)
        if image_format == "PNG":
            sanitized = ImageOps.exif_transpose(image)
            return cls._save(sanitized, "PNG", optimize=True)
        if image_format == "WEBP":
            sanitized = ImageOps.exif_transpose(image)
            return cls._save(sanitized, "WEBP", quality=95, method=6)
        if image_format == "GIF":
            return cls._reencode_gif(image)
        if image_format in {"HEIC", "HEIF", "AVIF"} or Path(
            str(original_filename or "")
        ).suffix.lower() in {".heic", ".heif"}:
            sanitized = ImageOps.exif_transpose(image).convert("RGB")
            return cls._save(sanitized, "JPEG", quality=95, optimize=True)
        if image_format not in {"", "JPEG", "PNG", "WEBP", "GIF"}:
            sanitized = ImageOps.exif_transpose(image).convert("RGB")
            return cls._save(sanitized, "JPEG", quality=95, optimize=True)
        raise ValueError("Format d'image non pris en charge.")

    @classmethod
    def _reencode_gif(cls, image: Image.Image) -> bytes:
        frames = []
        durations = []
        for frame in ImageSequence.Iterator(image):
            sanitized_frame = ImageOps.exif_transpose(frame.copy()).convert(
                "RGBA"
            ).convert("P", palette=Image.Palette.ADAPTIVE)
            frames.append(sanitized_frame)
            durations.append(frame.info.get("duration", 0))
        if not frames:
            raise ValueError("Le fichier image est vide.")
        output = BytesIO()
        frames[0].save(
            output,
            format="GIF",
            save_all=True,
            append_images=frames[1:],
            duration=durations,
            loop=image.info.get("loop", 0),
            optimize=True,
        )
        return output.getvalue()

    @staticmethod
    def _save(image: Image.Image, image_format: str, **options) -> bytes:
        output = BytesIO()
        image.save(output, format=image_format, **options)
        return output.getvalue()

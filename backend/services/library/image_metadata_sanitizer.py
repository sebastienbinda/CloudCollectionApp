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

    DEFAULT_MAX_DISPLAY_DIMENSION = 2048

    @classmethod
    def sanitize(
        cls,
        uploaded_file,
        max_upload_bytes: int,
        max_display_dimension: int = DEFAULT_MAX_DISPLAY_DIMENSION,
    ) -> bytes:
        """Reencode une image en supprimant ses metadonnees.

        Args:
            uploaded_file (FileStorage): Fichier multipart a nettoyer.
            max_upload_bytes (int): Taille maximale du resultat en octets.
            max_display_dimension (int): Taille maximale du plus grand cote en pixels.

        Returns:
            bytes: Contenu reencode sans EXIF, GPS, IPTC, XMP ni commentaires.

        Raises:
            ValueError: Si le fichier n'est pas lisible, depasse une limite ou si la
                dimension maximale est invalide.
        """
        if max_display_dimension <= 0:
            raise ValueError("La dimension maximale d'image doit etre positive.")
        source = uploaded_file.stream.read(max_upload_bytes + 1)
        if len(source) > max_upload_bytes:
            raise ValueError("Image trop volumineuse.")
        try:
            with Image.open(BytesIO(source)) as image:
                image.load()
                output = cls._reencode(
                    image,
                    uploaded_file.filename,
                    max_display_dimension,
                )
        except (DecompressionBombError, OSError, UnidentifiedImageError) as exc:
            raise ValueError("Le fichier image est illisible ou invalide.") from exc
        if len(output) > max_upload_bytes:
            raise ValueError("Image trop volumineuse apres nettoyage.")
        return output

    @classmethod
    def _reencode(
        cls,
        image: Image.Image,
        original_filename: str = "",
        max_display_dimension: int = DEFAULT_MAX_DISPLAY_DIMENSION,
    ) -> bytes:
        if max_display_dimension <= 0:
            raise ValueError("La dimension maximale d'image doit etre positive.")
        image_format = str(image.format or "").upper()
        if image_format == "JPEG":
            sanitized = cls._prepare_image(image, max_display_dimension).convert("RGB")
            return cls._save(sanitized, "JPEG", quality=95, optimize=True)
        if image_format == "PNG":
            sanitized = cls._prepare_image(image, max_display_dimension)
            return cls._save(sanitized, "PNG", optimize=True)
        if image_format == "WEBP":
            sanitized = cls._prepare_image(image, max_display_dimension)
            return cls._save(sanitized, "WEBP", quality=95, method=6)
        if image_format == "GIF":
            return cls._reencode_gif(image, max_display_dimension)
        if image_format in {"HEIC", "HEIF", "AVIF"} or Path(
            str(original_filename or "")
        ).suffix.lower() in {".heic", ".heif"}:
            sanitized = cls._prepare_image(image, max_display_dimension).convert("RGB")
            return cls._save(sanitized, "JPEG", quality=95, optimize=True)
        if image_format not in {"", "JPEG", "PNG", "WEBP", "GIF"}:
            sanitized = cls._prepare_image(image, max_display_dimension).convert("RGB")
            return cls._save(sanitized, "JPEG", quality=95, optimize=True)
        raise ValueError("Format d'image non pris en charge.")

    @classmethod
    def _reencode_gif(cls, image: Image.Image, max_display_dimension: int) -> bytes:
        frames = []
        durations = []
        for frame in ImageSequence.Iterator(image):
            sanitized_frame = cls._prepare_image(
                frame.copy(), max_display_dimension
            ).convert("RGBA").convert("P", palette=Image.Palette.ADAPTIVE)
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
    def _prepare_image(image: Image.Image, max_display_dimension: int) -> Image.Image:
        """Oriente et reduit une image sans jamais l'agrandir.

        Args:
            image (Image.Image): Image source.
            max_display_dimension (int): Taille maximale du plus grand cote.

        Returns:
            Image.Image: Image orientee et eventuellement redimensionnee.

        Raises:
            ValueError: Si la dimension maximale est invalide.
        """
        if max_display_dimension <= 0:
            raise ValueError("La dimension maximale d'image doit etre positive.")
        prepared = ImageOps.exif_transpose(image)
        if max(prepared.size) <= max_display_dimension:
            return prepared
        prepared.thumbnail(
            (max_display_dimension, max_display_dimension),
            Image.Resampling.LANCZOS,
        )
        return prepared

    @staticmethod
    def _save(image: Image.Image, image_format: str, **options) -> bytes:
        output = BytesIO()
        image.save(output, format=image_format, **options)
        return output.getvalue()

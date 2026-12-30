# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Catalogue des categories fonctionnelles des images de jeux."""


class GameImageCategory:
    """Expose les categories autorisees pour une image de jeu."""

    BOX_COVER = "BOX_COVER"
    CARTRIDGE_DISC = "CARTRIDGE_DISC"
    IN_GAME = "IN_GAME"
    OTHER = "OTHER"

    VALUES = frozenset({BOX_COVER, CARTRIDGE_DISC, IN_GAME, OTHER})
    LABELS = {
        BOX_COVER: "Boite & Jaquette",
        CARTRIDGE_DISC: "Cartouche & Disques",
        IN_GAME: "Image en jeu",
        OTHER: "Autres",
    }

    @classmethod
    def is_valid(cls, value: str | None) -> bool:
        """Indique si une valeur appartient au catalogue.

        Args:
            value (str | None): Valeur de categorie a verifier.

        Returns:
            bool: ``True`` si la categorie est autorisee.
        """

        return str(value or "").strip().upper() in cls.VALUES


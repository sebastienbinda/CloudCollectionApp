# Projet : CloudCollectionApp
# Date de creation : 2026-12-31
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Parsing des requetes de moderation des images de jeux."""

from dataclasses import dataclass
from typing import Any, Mapping

from .library_query_contract import LibraryPageRequest


@dataclass(frozen=True)
class GameImageModerationCriteria:
    """Regroupe les criteres normalises de moderation des images de jeux."""

    page_request: LibraryPageRequest
    status: str
    game: str


class GameImageModerationQueryParser:
    """Normalise les parametres HTTP de la liste des images de jeux."""

    DEFAULT_SIZE = 50
    MAX_SIZE = 50

    def parse(self, query_parameters: Mapping[str, Any]) -> GameImageModerationCriteria:
        """Parse les criteres de pagination et de filtrage.

        Args:
            query_parameters (Mapping[str, Any]): Parametres HTTP bruts.

        Returns:
            GameImageModerationCriteria: Criteres normalises.
        """
        return GameImageModerationCriteria(
            page_request=LibraryPageRequest(
                page=self._positive_int(query_parameters.get("page"), 0),
                size=self._size(query_parameters.get("size")),
            ),
            status=str(query_parameters.get("status") or "").strip().upper(),
            game=str(query_parameters.get("game") or "").strip(),
        )

    def _size(self, value: Any) -> int:
        parsed = self._positive_int(value, self.DEFAULT_SIZE)
        return parsed if 0 < parsed <= self.MAX_SIZE else self.DEFAULT_SIZE

    @staticmethod
    def _positive_int(value: Any, default: int) -> int:
        try:
            parsed = int(value)
        except (TypeError, ValueError):
            return default
        return parsed if parsed >= 0 else default

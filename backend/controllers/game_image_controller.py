# Projet : CloudCollectionApp
# Date de creation : 2026-12-30
# Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
# Licence : Apache 2.0

"""Controleur HTTP des images globales de jeux."""

from functools import wraps

from flask import Flask, jsonify, request, send_file

from services import AuthGuard, UserProfile
from services.library.game_image_service import (
    GameImageCategoryError,
    GameImageError,
    GameImagePermissionError,
    GameImageService,
)


class GameImageController:
    """Expose l'upload, la lecture et la moderation des images de jeux."""

    PUBLIC_ENDPOINTS = frozenset({"get_library_game_image"})

    def __init__(self, auth_guard: AuthGuard, service_factory=None):
        """Initialise le controleur."""
        self.auth_guard = auth_guard
        self.service_factory = service_factory or GameImageService.from_environment

    def register_routes(self, flask_app: Flask) -> None:
        """Enregistre les routes Flask du domaine."""
        admin = self.auth_guard.require_profile(UserProfile.ADMIN.value)
        user = self.auth_guard.require_profile(UserProfile.USER.value)
        flask_app.add_url_rule("/api/library/games/images", endpoint="list_library_game_images", view_func=admin(self._as_view(self.list_images)), methods=["GET"])
        flask_app.add_url_rule("/api/library/games/<int:game_id>/image", endpoint="upload_library_game_image", view_func=user(self._as_view(self.upload_image)), methods=["POST"])
        flask_app.add_url_rule("/api/library/games/<int:game_id>/image/<int:image_id>", endpoint="get_library_game_image", view_func=self._as_view(self.get_image), methods=["GET"])
        flask_app.add_url_rule("/api/library/games/<int:game_id>/image/<int:image_id>/moderation", endpoint="get_library_game_moderation_image", view_func=admin(self._as_view(self.get_moderation_image)), methods=["GET"])
        flask_app.add_url_rule("/api/library/games/<int:game_id>/image/<int:image_id>/status/<status>", endpoint="update_library_game_image_status", view_func=admin(self._as_view(self.update_status)), methods=["PUT"])
        flask_app.add_url_rule("/api/library/games/<int:game_id>/image/<int:image_id>/type/<image_type>", endpoint="update_library_game_image_type", view_func=admin(self._as_view(self.update_type)), methods=["PUT"])
        flask_app.add_url_rule("/api/library/games/<int:game_id>/image/<int:image_id>", endpoint="delete_library_game_image", view_func=user(self._as_view(self.delete_image)), methods=["DELETE"])

    def get_public_endpoint_names(self) -> set[str]:
        """Retourne les endpoints publics."""
        return set(self.PUBLIC_ENDPOINTS)

    def upload_image(self, game_id: int):
        """Reçoit une ou plusieurs propositions multipart."""
        try:
            payload = self.auth_guard.get_current_token_payload()
            result = self.service_factory().upload_images(
                game_id, request.files.getlist("image"), payload.get("sub")
            )
            return jsonify({**result, "image": result["images"][0]}), 201
        except GameImageError as exc:
            return jsonify({"error": str(exc)}), 422

    def list_images(self):
        """Liste les images pour la moderation."""
        return jsonify(self.service_factory().list_moderation_images(request.args.get("status")))

    def get_image(self, game_id: int, image_id: int):
        """Retourne une image acceptee."""
        try:
            path, mimetype = self.service_factory().accepted_file(game_id, image_id)
            return send_file(path, mimetype=mimetype, max_age=0)
        except GameImageError as exc:
            return jsonify({"error": str(exc)}), 404

    def get_moderation_image(self, game_id: int, image_id: int):
        """Retourne une image pour l'administration."""
        try:
            path, mimetype = self.service_factory().moderation_file(game_id, image_id)
            return send_file(path, mimetype=mimetype, max_age=0)
        except GameImageError as exc:
            return jsonify({"error": str(exc)}), 404

    def update_status(self, game_id: int, image_id: int, status: str):
        """Modifie le statut d'une image."""
        try:
            payload = request.get_json(silent=True) or {}
            return jsonify(self.service_factory().update_status(
                game_id, image_id, status, payload.get("category")
            ))
        except GameImageCategoryError as exc:
            return jsonify({"error": str(exc)}), 422
        except GameImageError as exc:
            return jsonify({"error": str(exc)}), 404

    def update_type(self, game_id: int, image_id: int, image_type: str):
        """Modifie le type fonctionnel d'une image."""
        try:
            return jsonify(self.service_factory().update_type(game_id, image_id, image_type))
        except GameImageError as exc:
            return jsonify({"error": str(exc)}), 404

    def delete_image(self, game_id: int, image_id: int):
        """Supprime une image appartenant au demandeur ou à un administrateur."""
        try:
            payload = self.auth_guard.get_current_token_payload()
            is_admin = str(payload.get("profile") or "").upper() == UserProfile.ADMIN.value
            return jsonify(self.service_factory().delete_image(
                game_id, image_id, payload.get("sub"), is_admin
            ))
        except GameImagePermissionError as exc:
            return jsonify({"error": str(exc)}), 403
        except GameImageError as exc:
            return jsonify({"error": str(exc)}), 404

    @staticmethod
    def _as_view(route_handler):
        """Adapte une methode liee a Flask."""
        @wraps(route_handler)
        def view_function(*args, **kwargs):
            return route_handler(*args, **kwargs)
        return view_function

#   ____ _                 _  ____      _ _           _   _             ___
#  / ___| | ___  _   _  __| |/ ___|___ | | | ___  ___| |_(_) ___  _ __ / _ \ _ __  _ __
# | |   | |/ _ \| | | |/ _` | |   / _ \| | |/ _ \/ __| __| |/ _ \| `_ \| | | | `_ \| `_ |
# | |___| | (_) | |_| | (_| | |__| (_) | | |  __/ (__| |_| | (_) | | | | |_| | |_) | |_) |
#  \____|_|\___/ \__,_|\__,_|\____\___/|_|_|\___|\___|\__|_|\___/|_| |_|\___/| .__/| .__/
#                                                                            |_|   |_|
# Projet : CloudCollectionApp
# Date de creation : 2026-05-03
# Auteurs : Codex et Binda Sébastien
# Licence : Apache 2.0
#
# Description : point d'entree Flask du backend CloudCollectionApp.

import os

from flask import Flask
from flask_cors import CORS

from controllers import (
    AuthenticationController,
    CollectionController,
    CollectionShareController,
    FeedbackController,
    GameController,
    GameImageController,
    LibraryController,
    PlatformController,
    PlatformImageController,
    RouteController,
    StudioController,
    UserCollectionImportController,
    UserCollectionImportHelpController,
    UserController,
)
from services import (
    AuthGuard,
    AuthTokenService,
    BackendLoggingService,
    CollectionShareGuestAuthenticationService,
    DatabaseConfiguration,
    DatabaseSchemaService,
    GameDuplicateDailyNotificationScheduler,
    GameValidationDailyNotificationScheduler,
    LibraryResetJobCoordinator,
    LibraryServiceProvider,
    PlatformImageConfiguration,
    SqlAlchemyCollectionShareRepository,
    SqlAlchemyUserRepository,
    UserCollectionImportConfiguration,
)
from services.collection.collection_share_management_service import (
    CollectionShareManagementService,
)

# 1. Configure les services transverses avant de creer l'application Flask.
BackendLoggingService.configure_from_environment()

# 2. Cree l'application HTTP et active les preflights CORS.
app = Flask(__name__)
CORS(app)
BackendLoggingService.register_http_request_logging(app)
user_collection_import_configuration = UserCollectionImportConfiguration.from_environment()
platform_image_configuration = PlatformImageConfiguration.from_environment()
try:
    platform_image_configuration.ensure_image_directory()
except OSError as exc:
    app.logger.warning("Repertoire d'images de plateformes indisponible au demarrage: %s", exc)
app.config["MAX_CONTENT_LENGTH"] = max(
    user_collection_import_configuration.max_upload_bytes,
    platform_image_configuration.max_upload_bytes,
)
app.config["USER_COLLECTION_WORKSPACE_PATH"] = (
    user_collection_import_configuration.workspace_path
)

# 3. Prepare le schema SQL avant d'instancier les composants applicatifs.
DatabaseSchemaService.initialize_database_schema_on_startup(app.logger)

# 4. Instancie les services et controleurs partages par les routes.
auth_token_service = AuthTokenService()
database_configuration = DatabaseConfiguration.from_environment()
collection_share_repository = SqlAlchemyCollectionShareRepository(
    database_configuration.schema_name,
)
collection_share_authentication_service = CollectionShareGuestAuthenticationService(
    database_configuration,
    auth_token_service,
    collection_share_repository,
)
auth_guard = AuthGuard(auth_token_service, collection_share_authentication_service)
authentication_controller = AuthenticationController(
    auth_token_service,
    collection_share_authentication_service,
)
route_controller = RouteController(auth_guard)
collection_share_user_repository = (
    SqlAlchemyUserRepository(database_configuration)
    if database_configuration.is_database_enabled()
    else None
)
collection_share_management_service = CollectionShareManagementService(
    database_configuration,
    collection_share_repository,
    collection_share_user_repository,
    collection_share_authentication_service,
    os.getenv(
        "FRONTEND_PUBLIC_URL",
        os.getenv("BACKEND_PUBLIC_URL", "http://localhost:7777"),
    ),
)
collection_share_controller = CollectionShareController(
    auth_guard,
    collection_share_management_service,
)
feedback_controller = FeedbackController(auth_guard)
user_controller = UserController(auth_guard)
collection_controller = CollectionController(auth_guard)
library_reset_job_coordinator = LibraryResetJobCoordinator()
user_collection_import_controller = UserCollectionImportController(
    auth_guard,
    reset_job_coordinator=library_reset_job_coordinator,
)
user_collection_import_help_controller = UserCollectionImportHelpController(auth_guard)
library_service_provider = LibraryServiceProvider()
library_controller = LibraryController(
    auth_guard,
    library_reset_job_coordinator,
    library_service_provider=library_service_provider,
)
platform_controller = PlatformController(auth_guard, library_service_factory=library_service_provider)
platform_image_controller = PlatformImageController(auth_guard)
studio_controller = StudioController(library_service_factory=library_service_provider)
game_controller = GameController(auth_guard, library_service_factory=library_service_provider)
game_image_controller = GameImageController(auth_guard)

game_duplicate_daily_notification_scheduler = None
game_validation_daily_notification_scheduler = None
if database_configuration.is_database_enabled() and (
    __name__ != "__main__" or os.getenv("WERKZEUG_RUN_MAIN") == "true"
):
    try:
        game_duplicate_daily_notification_scheduler = (
            GameDuplicateDailyNotificationScheduler.from_environment()
        )
        game_duplicate_daily_notification_scheduler.start()
    except Exception as exc:
        app.logger.exception(
            "Planification de la notification quotidienne des doublons impossible: %s",
            exc,
        )
    try:
        game_validation_daily_notification_scheduler = (
            GameValidationDailyNotificationScheduler.from_environment()
        )
        game_validation_daily_notification_scheduler.start()
    except Exception as exc:
        app.logger.exception(
            "Planification de la notification quotidienne des jeux a valider impossible: %s",
            exc,
        )

# 5. Enregistre les routes avant de les marquer avec la protection globale.
authentication_controller.register_routes(app)
route_controller.register_routes(app)
collection_share_controller.register_routes(app)
feedback_controller.register_routes(app)
user_controller.register_routes(app)
user_collection_import_controller.register_routes(app)
user_collection_import_help_controller.register_routes(app)
collection_controller.register_routes(app)
library_controller.register_routes(app)
platform_controller.register_routes(app)
platform_image_controller.register_routes(app)
studio_controller.register_routes(app)
game_controller.register_routes(app)
game_image_controller.register_routes(app)

# 6. Protege toutes les routes non publiques apres leur enregistrement.
auth_guard.protect_all_routes(
    app,
    exempt_endpoints=(
        authentication_controller.get_public_endpoint_names()
        | platform_controller.get_public_endpoint_names()
        | platform_image_controller.get_public_endpoint_names()
        | studio_controller.get_public_endpoint_names()
        | game_controller.get_public_endpoint_names()
        | game_image_controller.get_public_endpoint_names()
    ),
)

if __name__ == "__main__":
    # 7. Lance le serveur Flask uniquement en execution directe.
    backend_port = int(os.getenv("BACKEND_PORT", "7777"))
    app.run(debug=True, host="0.0.0.0", port=backend_port)

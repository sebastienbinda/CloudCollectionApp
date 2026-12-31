/*
 *   ____ _                 _  ____      _ _           _   _             ___
 *  / ___| | ___  _   _  __| |/ ___|___ | | | ___  ___| |_(_) ___  _ __ / _ \ _ __  _ __
 * | |   | |/ _ \| | | |/ _` | |   / _ \| | |/ _ \/ __| __| |/ _ \| `_ \| | | | `_ \| `_ |
 * | |___| | (_) | |_| | (_| | |__| (_) | | |  __/ (__| |_| | (_) | | | | |_| | |_) | |_) |
 *  \____|_|\___/ \__,_|\__,_|\____\___/|_|_|\___|\___|\__|_|\___/|_| |_|\___/| .__/| .__/
 *                                                                            |_|   |_|
 * Projet : CloudCollectionApp
 * Date de creation : 2026-06-11
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 *
 * Description : client frontend dedie aux actions admin Bibliotheque.
 */
import AuthApi from "./AuthApi.js";
import BackendAvailabilityGuard from "./BackendAvailabilityGuard.js";

/**
 * Represente une erreur exploitable par l'interface admin Bibliotheque.
 */
class LibraryAdminApiError extends Error {
  /**
   * Construit une erreur API d'administration Bibliotheque.
   *
   * @param {string} message - Message lisible par l'interface.
   * @param {number} status - Statut HTTP retourne par le backend.
   * @param {Object} details - Corps JSON backend complementaire.
   * @returns {LibraryAdminApiError} Instance d'erreur typee.
   * @throws {void} Ne leve pas d'exception.
   */
  constructor(message, status = 0, details = {}) {
    super(message);
    this.name = "LibraryAdminApiError";
    this.status = status;
    this.details = details;
  }
}

/**
 * Regroupe les appels admin lies a la Bibliotheque globale.
 */
class LibraryAdminApi {
  /**
   * Liste les images de plateformes a moderer.
   *
   * @param {Object} criteria - Pagination, filtres et tri de la liste.
   * @returns {Promise<Object>} Images et informations de page.
   * @throws {LibraryAdminApiError} Si la liste est refusee ou impossible.
   */
  static async listPlatformImages(criteria = {}) {
    const requestOptions = {
      method: "GET",
      headers: AuthApi.getAuthorizationHeaders(),
    };
    const fallbackMessage = "Impossible de charger les images de plateformes.";
    const response = await BackendAvailabilityGuard.fetch(
      this.buildPlatformImagesUrl(criteria),
      requestOptions
    );
    const data = await this.parseJsonResponse(response, fallbackMessage);

    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Liste les images de jeux a moderer.
   *
   * @param {Object} criteria - Filtres de moderation.
   * @returns {Promise<Object>} Images de jeux retournees par le backend.
   * @throws {LibraryAdminApiError} Si la lecture est refusee.
   */
  static async listGameImages(criteria = {}) {
    const parameters = new URLSearchParams();
    parameters.set("page", String(criteria.page || 0));
    parameters.set("size", String(criteria.size || 50));
    if (criteria.status) parameters.set("status", criteria.status);
    if (criteria.game) parameters.set("game", criteria.game);
    const query = `?${parameters.toString()}`;
    const requestOptions = { method: "GET", headers: AuthApi.getAuthorizationHeaders() };
    const response = await BackendAvailabilityGuard.fetch(`/api/library/games/images${query}`, requestOptions);
    const data = await this.parseJsonResponse(response, "Impossible de charger les images de jeux.");
    if (!response.ok) throw this.createErrorFromResponse(response, data, "Impossible de charger les images de jeux.", requestOptions);
    return data;
  }

  /**
   * Applique une action de moderation sur une image de jeu.
   *
   * @param {number} gameId - Identifiant du jeu.
   * @param {number} imageId - Identifiant de l'image.
   * @param {string} action - Statut ou type cible.
   * @param {string} value - Valeur cible.
   * @returns {Promise<Object>} Image modifiee.
   * @throws {LibraryAdminApiError} Si l'action est refusee.
   */
  static async updateGameImage(gameId, imageId, action, value, payload = {}) {
    const headers = AuthApi.getAuthorizationHeaders();
    const requestOptions = { method: "PUT", headers };
    if (Object.keys(payload).length) {
      headers["Content-Type"] = "application/json";
      requestOptions.body = JSON.stringify(payload);
    }
    const response = await BackendAvailabilityGuard.fetch(
      `/api/library/games/${encodeURIComponent(gameId)}/image/${encodeURIComponent(imageId)}/${action}/${encodeURIComponent(value)}`,
      requestOptions
    );
    const data = await this.parseJsonResponse(response, "Impossible de modifier l'image de jeu.");
    if (!response.ok) throw this.createErrorFromResponse(response, data, "Impossible de modifier l'image de jeu.", requestOptions);
    return data;
  }

  /**
   * Charge un fichier image de moderation protege.
   *
   * @param {string} imageUrl - URL protegee de l'image de moderation.
   * @returns {Promise<Blob>} Contenu binaire de l'image.
   * @throws {LibraryAdminApiError} Si le fichier est refuse ou indisponible.
   */
  static async fetchPlatformImageBlob(imageUrl) {
    const requestOptions = {
      method: "GET",
      headers: AuthApi.getAuthorizationHeaders(),
    };
    const response = await BackendAvailabilityGuard.fetch(imageUrl, requestOptions);
    if (!response.ok) {
      throw this.createErrorFromResponse(
        response,
        {},
        "Impossible de charger l'image de plateforme.",
        requestOptions
      );
    }
    return response.blob();
  }

  /**
   * Charge une image de jeu pour la moderation admin.
   *
   * @param {string} imageUrl - URL protegee de l'image de jeu.
   * @returns {Promise<Blob>} Contenu binaire de l'image.
   * @throws {LibraryAdminApiError} Si le fichier est refuse ou indisponible.
   */
  static async fetchGameImageBlob(imageUrl) {
    const requestOptions = {
      method: "GET",
      headers: AuthApi.getAuthorizationHeaders(),
    };
    const response = await BackendAvailabilityGuard.fetch(imageUrl, requestOptions);
    if (!response.ok) {
      throw this.createErrorFromResponse(
        response,
        {},
        "Impossible de charger l'image de jeu.",
        requestOptions
      );
    }
    return response.blob();
  }

  /**
   * Lance un reset asynchrone de la Bibliotheque globale.
   *
   * @returns {Promise<Object>} Payload de job retourne par le backend.
   * @throws {LibraryAdminApiError} Si le reset est refuse ou impossible.
   */
  static async resetLibrary() {
    const requestOptions = {
      method: "POST",
      headers: AuthApi.getAuthorizationHeaders(),
    };
    const fallbackMessage = "Impossible de lancer le reset de la Bibliotheque.";
    const response = await BackendAvailabilityGuard.fetch("/api/library/reset", requestOptions);
    const data = await this.parseJsonResponse(response, fallbackMessage);

    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Charge le resume des jeux en attente de validation.
   *
   * @returns {Promise<Object>} Resume admin retourne par le backend.
   * @throws {LibraryAdminApiError} Si la lecture est refusee ou impossible.
   */
  static async fetchGameValidationSummary() {
    const requestOptions = {
      method: "GET",
      headers: AuthApi.getAuthorizationHeaders(),
    };
    const fallbackMessage = "Impossible de charger le resume de validation des jeux.";
    const response = await BackendAvailabilityGuard.fetch(
      "/api/library/games/validation/summary",
      requestOptions
    );
    const data = await this.parseJsonResponse(response, fallbackMessage);
    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Valide une selection de jeux en attente.
   *
   * @param {Array<number|string>} gameIds - Identifiants de jeux a valider.
   * @returns {Promise<Object>} Resultat de validation retourne par le backend.
   * @throws {LibraryAdminApiError} Si la validation echoue.
   */
  static async validateGames(gameIds) {
    return this.manageGameValidationSelection(
      "/api/library/games/validation",
      gameIds,
      "Impossible de valider les jeux selectionnes."
    );
  }

  /**
   * Refuse une selection de jeux en attente.
   *
   * @param {Array<number|string>} gameIds - Identifiants de jeux a refuser.
   * @returns {Promise<Object>} Resultat de refus retourne par le backend.
   * @throws {LibraryAdminApiError} Si le refus echoue.
   */
  static async refuseGames(gameIds) {
    return this.manageGameValidationSelection(
      "/api/library/games/refusal",
      gameIds,
      "Impossible de refuser les jeux selectionnes."
    );
  }

  /**
   * Synchronise le catalogue plateformes SQL depuis les CSV backend.
   *
   * @returns {Promise<Object>} Compteurs de plateformes et alias ajoutes.
   * @throws {LibraryAdminApiError} Si la synchronisation est refusee ou impossible.
   */
  static async syncPlatformCatalog() {
    const requestOptions = {
      method: "POST",
      headers: AuthApi.getAuthorizationHeaders(),
    };
    const fallbackMessage = "Impossible de mettre a jour le catalogue plateformes.";
    const response = await BackendAvailabilityGuard.fetch(
      "/api/library/platform-catalog/sync",
      requestOptions
    );
    const data = await this.parseJsonResponse(response, fallbackMessage);

    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Importe un CSV admin dans la Bibliotheque globale.
   *
   * @param {File} csvFile - Fichier CSV selectionne dans l'IHM.
   * @returns {Promise<Object>} Compteurs d'import retournes par le backend.
   * @throws {LibraryAdminApiError} Si l'import est refuse ou impossible.
   */
  static async importLibraryCsv(csvFile) {
    const formData = new FormData();
    formData.append("library_file", csvFile);
    const requestOptions = {
      method: "POST",
      headers: AuthApi.getAuthorizationHeaders(),
      body: formData,
    };
    const fallbackMessage = "Impossible d'importer le CSV dans la Bibliotheque.";
    const response = await BackendAvailabilityGuard.fetch(
      "/api/library/import/csv",
      requestOptions
    );
    const data = await this.parseJsonResponse(response, fallbackMessage);

    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Charge le jeu signale comme doublon pour correction admin.
   *
   * @param {string|number} gameId - Identifiant du jeu signale.
   * @returns {Promise<Object>} Objet contenant `game`.
   * @throws {LibraryAdminApiError} Si la lecture est refusee ou impossible.
   */
  static async fetchDuplicateGame(gameId) {
    const requestOptions = {
      method: "GET",
      headers: AuthApi.getAuthorizationHeaders(),
    };
    const fallbackMessage = "Impossible de charger le doublon.";
    const response = await BackendAvailabilityGuard.fetch(
      `/api/library/games/${encodeURIComponent(gameId)}/doublon`,
      requestOptions
    );
    const data = await this.parseJsonResponse(response, fallbackMessage);
    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Recherche les jeux candidats a la fusion d'un doublon.
   *
   * @param {string|number} gameId - Identifiant du jeu signale.
   * @param {string} name - Filtre de nom optionnel.
   * @returns {Promise<Object>} Objet contenant `candidates`.
   * @throws {LibraryAdminApiError} Si la recherche est refusee ou impossible.
   */
  static async searchDuplicateCandidates(gameId, name = "") {
    const requestOptions = {
      method: "GET",
      headers: AuthApi.getAuthorizationHeaders(),
    };
    const parameters = new URLSearchParams();
    if (String(name || "").trim()) {
      parameters.set("name", String(name).trim());
    }
    const suffix = parameters.toString() ? `?${parameters.toString()}` : "";
    const fallbackMessage = "Impossible de rechercher les jeux candidats.";
    const response = await BackendAvailabilityGuard.fetch(
      `/api/library/games/${encodeURIComponent(gameId)}/doublon/candidates${suffix}`,
      requestOptions
    );
    const data = await this.parseJsonResponse(response, fallbackMessage);
    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Refuse un signalement de doublon.
   *
   * @param {string|number} duplicateGameId - Identifiant du jeu signale.
   * @returns {Promise<Object>} Resultat backend.
   * @throws {LibraryAdminApiError} Si le refus echoue.
   */
  static async rejectDuplicateGame(duplicateGameId) {
    return this.manageDuplicateGame({
      action: "reject",
      duplicate_game_id: duplicateGameId,
    });
  }

  /**
   * Fusionne un jeu signale dans un jeu conserve.
   *
   * @param {Object} payload - Payload de fusion admin.
   * @returns {Promise<Object>} Resultat backend.
   * @throws {LibraryAdminApiError} Si la fusion echoue.
   */
  static async mergeDuplicateGame(payload) {
    return this.manageDuplicateGame({
      action: "merge",
      ...payload,
    });
  }

  /**
   * Execute une action admin sur un doublon de jeu.
   *
   * @param {Object} payload - Action et parametres de correction.
   * @returns {Promise<Object>} Resultat backend.
   * @throws {LibraryAdminApiError} Si l'action echoue.
   */
  static async manageDuplicateGame(payload) {
    const requestOptions = {
      method: "POST",
      headers: {
        ...AuthApi.getAuthorizationHeaders(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    };
    const fallbackMessage = "Impossible de corriger le doublon.";
    const response = await BackendAvailabilityGuard.fetch(
      "/api/library/games/doublon",
      requestOptions
    );
    const data = await this.parseJsonResponse(response, fallbackMessage);
    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Execute une action admin sur une selection de jeux en validation.
   *
   * @param {string} url - URL backend de validation ou refus.
   * @param {Array<number|string>} gameIds - Identifiants de jeux selectionnes.
   * @param {string} fallbackMessage - Message de repli pour l'interface.
   * @returns {Promise<Object>} Resultat JSON de l'action.
   * @throws {LibraryAdminApiError} Si l'action echoue.
   */
  static async manageGameValidationSelection(url, gameIds, fallbackMessage) {
    const requestOptions = {
      method: "POST",
      headers: {
        ...AuthApi.getAuthorizationHeaders(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ game_ids: gameIds }),
    };
    const response = await BackendAvailabilityGuard.fetch(url, requestOptions);
    const data = await this.parseJsonResponse(response, fallbackMessage);
    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Modifie le statut d'une image de plateforme.
   *
   * @param {string|number} platformId - Identifiant de plateforme.
   * @param {string|number} imageId - Identifiant d'image.
   * @param {string} status - Statut cible accepte par le backend.
   * @returns {Promise<Object>} Image moderee retournee par le backend.
   * @throws {LibraryAdminApiError} Si la mise a jour est refusee ou impossible.
   */
  static async updatePlatformImageStatus(platformId, imageId, status) {
    return this.updatePlatformImage(
      `/api/library/platforms/${encodeURIComponent(platformId)}/image/` +
        `${encodeURIComponent(imageId)}/status/${encodeURIComponent(status)}`,
      "Impossible de modifier le statut de l'image de plateforme."
    );
  }

  /**
   * Modifie le type d'une image de plateforme.
   *
   * @param {string|number} platformId - Identifiant de plateforme.
   * @param {string|number} imageId - Identifiant d'image.
   * @param {string} imageType - Type cible accepte par le backend.
   * @returns {Promise<Object>} Image moderee retournee par le backend.
   * @throws {LibraryAdminApiError} Si la mise a jour est refusee ou impossible.
   */
  static async updatePlatformImageType(platformId, imageId, imageType) {
    return this.updatePlatformImage(
      `/api/library/platforms/${encodeURIComponent(platformId)}/image/` +
        `${encodeURIComponent(imageId)}/type/${encodeURIComponent(imageType)}`,
      "Impossible de modifier le type de l'image de plateforme."
    );
  }

  /**
   * Appelle un endpoint de mise a jour d'image de plateforme.
   *
   * @param {string} url - URL backend a appeler.
   * @param {string} fallbackMessage - Message de repli pour l'interface.
   * @returns {Promise<Object>} Payload JSON de mise a jour.
   * @throws {LibraryAdminApiError} Si la mise a jour est refusee ou impossible.
   */
  static async updatePlatformImage(url, fallbackMessage) {
    const requestOptions = {
      method: "PUT",
      headers: AuthApi.getAuthorizationHeaders(),
    };
    const response = await BackendAvailabilityGuard.fetch(url, requestOptions);
    const data = await this.parseJsonResponse(response, fallbackMessage);

    if (!response.ok) {
      throw this.createErrorFromResponse(response, data, fallbackMessage, requestOptions);
    }
    return data;
  }

  /**
   * Construit l'URL de liste admin des images de plateformes.
   *
   * @param {Object} criteria - Criteres de liste a encoder.
   * @returns {string} URL backend avec chaine de requete.
   * @throws {void} Ne leve pas d'exception.
   */
  static buildPlatformImagesUrl(criteria = {}) {
    const parameters = new URLSearchParams();
    parameters.set("page", String(criteria.page || 0));
    parameters.set("size", String(criteria.size || 50));
    if (criteria.status) {
      parameters.set("status", criteria.status);
    }
    if (criteria.platform) {
      parameters.set("platform", criteria.platform);
    }
    if (criteria.sort) {
      parameters.append("sort", criteria.sort);
    }
    return `/api/library/platforms/images?${parameters.toString()}`;
  }

  /**
   * Decode une reponse JSON backend.
   *
   * @param {Response} response - Reponse HTTP retournee par `fetch`.
   * @param {string} fallbackMessage - Message utilise si le corps est inexploitable.
   * @returns {Promise<Object>} Corps JSON decode ou objet vide.
   * @throws {LibraryAdminApiError} Si une reponse de succes ne contient pas de JSON.
   */
  static async parseJsonResponse(response, fallbackMessage) {
    try {
      return await response.json();
    } catch (error) {
      if (!response.ok) {
        return {};
      }
      throw new LibraryAdminApiError(fallbackMessage, response.status);
    }
  }

  /**
   * Cree une erreur typee depuis une reponse backend.
   *
   * @param {Response} response - Reponse HTTP en erreur.
   * @param {Object} data - Corps JSON backend deja decode.
   * @param {string} fallbackMessage - Message de repli.
   * @param {RequestInit} requestOptions - Options utilisees par la requete.
   * @returns {LibraryAdminApiError} Erreur exploitable par le hook.
   * @throws {void} Ne leve pas d'exception.
   */
  static createErrorFromResponse(response, data = {}, fallbackMessage = "", requestOptions = {}) {
    if (AuthApi.isExpiredAuthenticatedResponse(response, requestOptions)) {
      AuthApi.handleExpiredSession(response);
    }
    return new LibraryAdminApiError(
      data.error || fallbackMessage,
      response.status,
      data
    );
  }
}

export { LibraryAdminApiError };
export default LibraryAdminApi;

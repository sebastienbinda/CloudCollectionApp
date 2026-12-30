/*
 * Projet : CloudCollectionApp
 * Date de creation : 2026-12-30
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 *
 * Description : contrat frontend commun des formats d'images uploadables.
 */

/** Formats affiches dans les parcours d'upload d'images. */
export const SUPPORTED_IMAGE_FORMATS_TEXT = "JPEG, PNG, WebP, GIF, HEIC et HEIF";

/**
 * Ajoute la liste des formats pris en charge à une erreur d'upload.
 *
 * @param {Error|unknown} error - Erreur renvoyee par l'API.
 * @param {string} fallbackMessage - Message utilise si l'erreur est vide.
 * @returns {string} Message d'erreur explique a l'utilisateur.
 */
export function getImageUploadErrorMessage(error, fallbackMessage) {
  const message = error?.message || fallbackMessage;
  return `${message} Formats pris en charge : ${SUPPORTED_IMAGE_FORMATS_TEXT}.`;
}

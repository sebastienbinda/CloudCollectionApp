/*
 *   ____ _                 _  ____      _ _           ___
 *  / ___| | ___  _   _  __| |/ ___|___ | | | ___  ___| |_(_) ___  _ __
 * | |   | |/ _ \| | | |/ _` | |   / _ \| | |/ _ \/ __| __| |/ _ \| `_ \
 * | |___| | (_) | |_| | (_| | |__| (_) | | |  __/ (__| |_| | (_) | | | | | |
 *  \____|_|\___/ \__,_|\____\___|_|\___|\___|\__|_|\___|\___|\___/|_| |_|
 * Projet : CloudCollectionApp
 * Date de creation : 2026-12-31
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 *
 * Description : modale persistante de suivi des uploads d'images.
 */
import ProgressBar from "./ProgressBar";

/**
 * Affiche l'etat d'un upload d'image jusqu'a fermeture explicite.
 *
 * @param {Object} props - Etat de l'upload et callback de fermeture.
 * @param {boolean} props.isOpen - Indique si la modale est visible.
 * @param {boolean} props.isUploading - Indique si l'upload est en cours.
 * @param {string} props.successMessage - Message de succes a afficher.
 * @param {string} props.errorMessage - Message d'erreur a afficher.
 * @param {Function} props.onClose - Callback appele a la fermeture.
 * @returns {import("react").JSX.Element|null} Modale ou absence de rendu.
 * @throws {void} Ne leve pas d'exception pendant le rendu React.
 */
function ImageUploadStatusDialog({
  isOpen,
  isUploading,
  successMessage,
  errorMessage,
  onClose,
}) {
  if (!isOpen) {
    return null;
  }

  const hasError = Boolean(errorMessage);
  const title = isUploading
    ? "Upload en cours..."
    : hasError
      ? "Erreur pendant l'upload"
      : "Upload terminé";
  const titleId = "image-upload-status-title";

  return (
    <div className="imageUploadStatusOverlay" role="presentation">
      <section
        className={`imageUploadStatusDialog${hasError ? " isError" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId}>{title}</h2>
        {isUploading ? <ProgressBar label="Upload en cours..." /> : null}
        {!isUploading && successMessage ? (
          <p className="imageUploadStatusSuccess">{successMessage}</p>
        ) : null}
        {!isUploading && errorMessage ? (
          <p className="imageUploadStatusError">{errorMessage}</p>
        ) : null}
        <div className="imageUploadStatusActions">
          <button type="button" className="primaryButton" onClick={onClose} disabled={isUploading}>
            Fermer
          </button>
        </div>
      </section>
    </div>
  );
}

export default ImageUploadStatusDialog;

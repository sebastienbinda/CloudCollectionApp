/*
 *   ____ _                 _  ____      _ _           _   _             ___
 *  / ___| | ___  _   _  __| |/ ___|___ | | | ___  ___| |_(_) ___  _ __ / _ \ _ __  _ __
 * | |   | |/ _ \| | | |/ _` | |   / _ \| | |/ _ \/ __| __| |/ _ \| `_ \| | | | `_ \| `_ |
 * | |___| | (_) | |_| | (_| | |__| (_) | | |  __/ (__| |_| | (_) | | | | |_| | |_) | |_) |
 *  \____|_|\___/ \__,_|\__,_|\____\___/|_|_|\___|\___|\__|_|\___/|_| |_|\___/| .__/| .__/
 *                                                                            |_|   |_|
 * Projet : CloudCollectionApp
 * Date de creation : 2026-12-30
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 *
 * Description : encart d'information sur la protection des metadonnees d'images.
 */
import { SUPPORTED_IMAGE_FORMATS_TEXT } from "../services/imageUploadFormat";

/**
 * Informe l'utilisateur du nettoyage applique aux images avant leur stockage.
 *
 * @returns {import("react").JSX.Element} Information de confidentialite.
 */
function ImagePrivacyNotice({ isOpen, onConfirm, onCancel }) {
  if (!isOpen) return null;

  return (
    <div className="imagePrivacyDialogOverlay" role="presentation">
      <section className="imagePrivacyDialog" role="dialog" aria-modal="true" aria-labelledby="image-privacy-title">
        <h2 id="image-privacy-title">Respect de votre vie privée</h2>
        <p>
          Avant le stockage, l'image est réenregistrée et ses métadonnées privées sont supprimées :
          localisation GPS, date et heure de prise de vue, modèle de l'appareil, données EXIF/IPTC/XMP
          et commentaires intégrés.
        </p>
        <p>Formats pris en charge : {SUPPORTED_IMAGE_FORMATS_TEXT}.</p>
        <p>Seul le visuel est conservé et l'image reste soumise à validation administrateur.</p>
        <div className="imagePrivacyDialogActions">
          <button type="button" className="secondaryButton" onClick={onCancel}>Annuler</button>
          <button type="button" className="primaryButton" onClick={onConfirm}>Continuer vers la sélection</button>
        </div>
      </section>
    </div>
  );
}

export default ImagePrivacyNotice;

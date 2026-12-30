/*
 *   ____ _                 _  ____      _ _           _   _             ___
 *  / ___| | ___  _   _  __| |/ ___|___ | | | ___  ___| |_(_) ___  _ __ / _ \ _ __  _ __
 * | |   | |/ _ \| | | |/ _` | |   / _ \| | |/ _ \/ __| __| |/ _ \| `_ \| | | | `_ \| `_ |
 * | |___| | (_) | |_| | (_| | |__| (_) | | |  __/ (__| |_| | (_) | | | | |_| | |_) | |_) |
 *  \____|_|\___/ \__,_|\__,_|\____\___|_|_|\___|\___|\__|_|\___/|_| |_|\___/| .__/| .__/
 *                                                                            |_|   |_|
 * Projet : CloudCollectionApp
 * Date de creation : 2026-06-19
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 *
 * Description : section admin de moderation des images de plateformes.
 */
import { useState } from "react";
import ProgressBar from "./ProgressBar";
import TableComponent from "./TableComponent";

const COLUMNS = [
  "selection",
  "platform_name",
  "status",
  "type",
  "thumbnail",
  "file_size_bytes",
  "user_id",
  "user_email",
  "creation_date",
];
const COLUMN_LABELS = {
  selection: "Selection",
  platform_name: "Plateforme",
  status: "Statut",
  type: "Type",
  thumbnail: "Miniature",
  file_size_bytes: "Taille",
  user_id: "User ID",
  user_email: "Utilisateur",
  creation_date: "Creation",
};
const STATUS_LABELS = {
  WAITING_VALIDATION: "En attente",
  ACCEPTED: "Acceptee",
};
const SORTABLE_COLUMNS = ["platform_name", "status", "type", "creation_date"];

/**
 * Affiche les filtres, le tableau et les actions de moderation d'images.
 *
 * @param {Object} props - Etat du hook de moderation des images.
 * @returns {import("react").JSX.Element|null} Section admin ou absence.
 * @throws {void} Ne leve pas d'exception pendant le rendu React.
 */
function PlatformImageModerationSection({ moderation }) {
  const [selectedImageIds, setSelectedImageIds] = useState([]);
  const [validationImages, setValidationImages] = useState(null);
  const [validationType, setValidationType] = useState("OTHER");
  const [validationMode, setValidationMode] = useState("validate");
  if (!moderation?.enabled) {
    return null;
  }

  const selectedImages = moderation.images.filter((image) => selectedImageIds.includes(image.id));
  const selectedWaitingImages = selectedImages.filter((image) => image.status === "WAITING_VALIDATION");
  const selectedAcceptedImages = selectedImages.filter((image) => image.status === "ACCEPTED");
  const toggleImage = (image) => setSelectedImageIds((current) => current.includes(image.id)
    ? current.filter((id) => id !== image.id) : [...current, image.id]);
  const toggleAll = () => setSelectedImageIds(
    selectedImageIds.length === moderation.images.length ? [] : moderation.images.map((image) => image.id)
  );
  const openValidation = (images) => {
    setValidationImages(images);
    setValidationType("OTHER");
    setValidationMode("validate");
  };
  const openModification = (images) => {
    setValidationImages(images);
    setValidationType(images[0]?.type === "MAIN" ? "MAIN" : "OTHER");
    setValidationMode("modify");
  };
  const validateImages = async () => {
    if (validationMode === "modify") {
      await moderation.modifyImages(validationImages, validationType);
    } else {
      await moderation.acceptImages(validationImages, validationType);
    }
    setValidationImages(null);
    setSelectedImageIds([]);
  };
  const refuseSelectedImages = async () => {
    if (!selectedWaitingImages.length || !window.confirm(`Refuser ${selectedWaitingImages.length} image(s) ?`)) return;
    await moderation.refuseImages(selectedWaitingImages);
    setSelectedImageIds([]);
  };

  return (
    <section className="platformImageModerationSection" aria-label="Moderation des images">
      <div className="platformImageModerationHeader">
        <div>
          <span>Images</span>
          <h2>Images de plateformes</h2>
        </div>
        <button type="button" onClick={moderation.refresh} disabled={moderation.isLoading}>
          Actualiser
        </button>
      </div>

      <form className="platformImageModerationFilters">
        <label>
          <span>Statut</span>
          <select
            value={moderation.statusFilter}
            onChange={(event) => moderation.setStatusFilter(event.target.value)}
            disabled={moderation.isLoading}
          >
            <option value="">Tous les statuts</option>
            <option value="WAITING_VALIDATION">En attente</option>
            <option value="ACCEPTED">Acceptees</option>
          </select>
        </label>
        <label>
          <span>Plateforme</span>
          <select
            value={moderation.platformFilter}
            onChange={(event) => moderation.setPlatformFilter(event.target.value)}
            disabled={moderation.isLoading}
          >
            <option value="">Toutes les plateformes</option>
            {moderation.platformOptions.map((platformName) => (
              <option key={platformName} value={platformName}>
                {platformName}
              </option>
            ))}
          </select>
        </label>
      </form>

      <div className="platformImageStorageSummary" aria-label="Stockage des images">
        <div>
          <span>Images totales</span>
          <strong>{formatInteger(moderation.storageSummary.totalImages)}</strong>
        </div>
        <div>
          <span>Taille totale</span>
          <strong>{formatMegabytes(moderation.storageSummary.totalSizeBytes)}</strong>
        </div>
      </div>

      <div className="imageModerationBulkActions">
        <label className="imageModerationSelectionToggle">
          <input type="checkbox" checked={moderation.images.length > 0 && selectedImageIds.length === moderation.images.length} onChange={toggleAll} />
          Sélectionner les images affichées
        </label>
        <span>{selectedImages.length} sélectionnée(s)</span>
        <button type="button" onClick={() => openValidation(selectedWaitingImages)} disabled={!selectedWaitingImages.length || moderation.isLoading}>Valider la sélection</button>
        <button type="button" className="dangerButton" onClick={refuseSelectedImages} disabled={!selectedWaitingImages.length || moderation.isLoading}>Refuser la sélection</button>
        <button type="button" onClick={() => openModification(selectedAcceptedImages)} disabled={!selectedAcceptedImages.length || !moderation.canUpdateType || moderation.isLoading}>Modifier la sélection</button>
      </div>

      {moderation.isLoading ? <ProgressBar label="Chargement des images a moderer" /> : null}
      {moderation.error ? <p className="error">{moderation.error}</p> : null}
      {moderation.message ? <p className="success">{moderation.message}</p> : null}
      {!moderation.isLoading && moderation.images.length === 0 ? (
        <p>Aucune image a moderer.</p>
      ) : null}

      {moderation.images.length > 0 ? (
        <TableComponent
          rows={moderation.images}
          sortedRows={moderation.images}
          columns={COLUMNS}
          columnLabels={COLUMN_LABELS}
          sortableColumns={SORTABLE_COLUMNS}
          sortConfig={moderation.sortConfig}
          onToggleSort={moderation.toggleSort}
          tableClassName="platformImageModerationTable"
          mobileVisibleColumns={["platform_name", "thumbnail", "file_size_bytes", "status"]}
          getRowKey={(image) => image.id}
          getCellValue={(image, column) => image[column]}
          formatCellValue={(column, value, image) =>
            formatCellValue(column, value, image, moderation, selectedImageIds, toggleImage)
          }
          renderRowActions={(image) => renderRowActions(image, moderation, openValidation, openModification)}
          pagination={{
            page: moderation.pageInfo.page,
            size: moderation.pageInfo.size,
            totalElements: moderation.pageInfo.totalElements,
            totalPages: moderation.pageInfo.totalPages,
            sizeOptions: moderation.pageSizeOptions,
            isLoading: moderation.isLoading,
            onPageChange: moderation.setPage,
            onSizeChange: moderation.setSize,
          }}
        />
      ) : null}

      {moderation.selectedPreviewImage ? (
        <ImagePreviewDialog
          image={moderation.selectedPreviewImage}
          onClose={moderation.closePreview}
        />
      ) : null}
      {validationImages ? (
        <ValidationDialog
          imageCount={validationImages.length}
          mode={validationMode}
          validationType={validationType}
          setValidationType={setValidationType}
          onCancel={() => setValidationImages(null)}
          onConfirm={validateImages}
        />
      ) : null}
    </section>
  );
}

/**
 * Formate une cellule du tableau de moderation.
 *
 * @param {string} column - Colonne en cours de rendu.
 * @param {unknown} value - Valeur brute de la cellule.
 * @param {Object} image - Ligne image complete.
 * @param {Object} moderation - Etat et actions de moderation.
 * @returns {string|import("react").JSX.Element} Cellule formatee.
 * @throws {void} Ne leve pas d'exception.
 */
function formatCellValue(column, value, image, moderation, selectedImageIds, toggleImage) {
  if (column === "selection") {
    return (
      <input
        type="checkbox"
        checked={selectedImageIds.includes(image.id)}
        onChange={() => toggleImage(image)}
        aria-label={`Sélectionner l'image ${image.id}`}
      />
    );
  }
  if (column === "thumbnail") {
    if (!image.moderation_preview_url) {
      return <span className="platformImageThumbnailUnavailable">Miniature indisponible</span>;
    }
    return (
      <button
        type="button"
        className="platformImageThumbnailButton"
        onClick={() => moderation.openPreview(image)}
        aria-label={`Voir l'image ${image.id} en grand`}
      >
        <img src={image.moderation_preview_url} alt="" loading="lazy" />
      </button>
    );
  }
  if (column === "status") {
    return (
      <span className={`platformImageStatusBadge ${String(value || "").toLowerCase()}`}>
        {STATUS_LABELS[value] || value || "-"}
      </span>
    );
  }
  if (column === "creation_date") {
    return formatDate(value);
  }
  if (column === "file_size_bytes") {
    return formatMegabytes(value);
  }
  return value || "-";
}

/**
 * Formate un nombre entier avec la locale francaise.
 *
 * @param {number|string} value - Valeur numerique a formater.
 * @returns {string} Entier formate.
 * @throws {void} Ne leve pas d'exception.
 */
function formatInteger(value) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Number(value || 0));
}

/**
 * Formate une taille en octets vers des Mo avec deux decimales.
 *
 * @param {number|string} value - Taille en octets.
 * @returns {string} Taille formatee en Mo.
 * @throws {void} Ne leve pas d'exception.
 */
function formatMegabytes(value) {
  const megabytes = Number(value || 0) / (1024 * 1024);
  return `${new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(megabytes)}Mo`;
}

/**
 * Rend les boutons d'action d'une ligne d'image.
 *
 * @param {Object} image - Image de plateforme a moderer.
 * @param {Object} moderation - Etat et actions de moderation.
 * @returns {import("react").JSX.Element} Boutons d'action de moderation.
 * @throws {void} Ne leve pas d'exception.
 */
function renderRowActions(image, moderation, openValidation, openModification) {
  const isUpdating = moderation.updatingImageId === image.id;
  const isAccepted = image.status === "ACCEPTED";

  return (
    <div className="platformImageModerationActions">
      <button
        type="button"
        onClick={() => openValidation([image])}
        disabled={!moderation.canUpdateStatus || isUpdating || isAccepted}
      >
        Valider
      </button>
      {isAccepted ? (
        <button
          type="button"
          onClick={() => openModification([image])}
          disabled={!moderation.canUpdateType || isUpdating}
        >
          Modifier
        </button>
      ) : null}
      <button
        type="button"
        className="dangerButton"
        onClick={() => {
          const actionLabel = isAccepted ? "Supprimer cette image ?" : "Refuser cette image ?";
          if (window.confirm(actionLabel)) moderation.refuseImage(image);
        }}
        disabled={!moderation.canUpdateStatus || isUpdating}
      >
        {isAccepted ? "Supprimer l'image" : "Refuser"}
      </button>
    </div>
  );
}

function ValidationDialog({ imageCount, mode, validationType, setValidationType, onCancel, onConfirm }) {
  return (
    <div className="imageModerationDialogOverlay" role="presentation">
      <div className="imageModerationDialog" role="dialog" aria-modal="true" aria-labelledby="platform-validation-title">
        <h3 id="platform-validation-title">{mode === "modify" ? "Modifier" : "Valider"} {imageCount} image(s)</h3>
        <label>
          <span>Type</span>
          <select value={validationType} onChange={(event) => setValidationType(event.target.value)}>
            <option value="OTHER">Image secondaire</option>
            <option value="MAIN">Image principale</option>
          </select>
        </label>
        <p>Le type choisi sera appliqué à toutes les images sélectionnées.</p>
        <div className="imageModerationDialogActions">
          <button type="button" className="secondaryButton" onClick={onCancel}>Annuler</button>
          <button type="button" onClick={onConfirm}>{mode === "modify" ? "Modifier" : "Valider"}</button>
        </div>
      </div>
    </div>
  );
}

/**
 * Affiche une image de plateforme dans une modale.
 *
 * @param {Object} props - Image et callback de fermeture.
 * @returns {import("react").JSX.Element} Dialogue d'aperçu.
 * @throws {void} Ne leve pas d'exception pendant le rendu React.
 */
function ImagePreviewDialog({ image, onClose }) {
  return (
    <div className="platformImagePreviewOverlay" role="presentation" onClick={onClose}>
      <div
        className="platformImagePreviewDialog"
        role="dialog"
        aria-modal="true"
        aria-label={`Image de plateforme ${image.platform_name || image.platform_id}`}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" onClick={onClose} aria-label="Fermer l'aperçu">
          Fermer
        </button>
        <img src={buildImageUrl(image)} alt="" />
      </div>
    </div>
  );
}

/**
 * Construit l'URL d'affichage avec cache-busting local.
 *
 * @param {Object} image - Image de plateforme.
 * @returns {string} URL exploitable par une balise image.
 * @throws {void} Ne leve pas d'exception.
 */
function buildImageUrl(image) {
  return image.moderation_preview_url || image.image_url || "";
}

/**
 * Formate une date ISO en libelle local.
 *
 * @param {string} value - Date brute retournee par le backend.
 * @returns {string} Date lisible ou tiret.
 * @throws {void} Ne leve pas d'exception.
 */
function formatDate(value) {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString("fr-FR");
}

export default PlatformImageModerationSection;

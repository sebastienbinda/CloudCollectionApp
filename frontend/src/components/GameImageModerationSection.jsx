/* Projet : CloudCollectionApp | Date : 2026-12-30 | Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien | Licence : Apache 2.0 */
import { useState } from "react";
import ProgressBar from "./ProgressBar";
import ListPagination from "./ListPagination";

const GAME_IMAGE_CATEGORIES = [
  ["BOX_COVER", "Boite & Jaquette"],
  ["CARTRIDGE_DISC", "Cartouche & Disques"],
  ["IN_GAME", "Image en jeu"],
  ["OTHER", "Autres"],
];

/** Affiche les propositions d'images de jeux et les actions administrateur. */
function GameImageModerationSection({ moderation }) {
  const [selectedImageIds, setSelectedImageIds] = useState([]);
  const [validationImages, setValidationImages] = useState(null);
  const [validationCategory, setValidationCategory] = useState("");
  const [setAsMain, setSetAsMain] = useState(false);
  const [validationMode, setValidationMode] = useState("validate");
  if (!moderation?.enabled) return null;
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
    setValidationCategory("");
    setSetAsMain(false);
    setValidationMode("validate");
  };
  const openModification = (images) => {
    setValidationImages(images);
    setValidationCategory(images[0]?.category || "OTHER");
    setSetAsMain(images[0]?.type === "MAIN");
    setValidationMode("modify");
  };
  const validateImages = async () => {
    if (!validationCategory) return;
    if (validationMode === "modify") {
      await moderation.modifyImages(validationImages, validationCategory, setAsMain);
    } else {
      await moderation.acceptImages(validationImages, validationCategory, setAsMain);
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
    <section className="platformImageModerationSection" aria-label="Moderation des images de jeux">
      <div className="platformImageModerationHeader"><div><span>Images</span><h2>Images de jeux</h2></div><button type="button" onClick={moderation.refresh}>Actualiser</button></div>
      <form className="platformImageModerationFilters">
        <label>
          <span>Statut</span>
          <select value={moderation.statusFilter} onChange={(event) => moderation.setStatusFilter(event.target.value)}>
            <option value="WAITING_VALIDATION">En attente</option>
            <option value="ACCEPTED">Acceptees</option>
          </select>
        </label>
        <label>
          <span>Jeu</span>
          <select value={moderation.gameFilter} onChange={(event) => moderation.setGameFilter(event.target.value)}>
            <option value="">Tous les jeux</option>
            {moderation.gameOptions.map((gameName) => <option key={gameName} value={gameName}>{gameName}</option>)}
          </select>
        </label>
      </form>
      <div className="platformImageStorageSummary" aria-label="Stockage des images de jeux">
        <div><span>Images totales</span><strong>{formatInteger(moderation.storageSummary?.totalImages)}</strong></div>
        <div><span>Taille totale</span><strong>{formatMegabytes(moderation.storageSummary?.totalSizeBytes)}</strong></div>
      </div>
      <div className="imageModerationBulkActions">
        <label className="imageModerationSelectionToggle">
          <input type="checkbox" checked={moderation.images.length > 0 && selectedImageIds.length === moderation.images.length} onChange={toggleAll} />
          Sélectionner les images affichées
        </label>
        <span>{selectedImages.length} sélectionnée(s)</span>
        <button type="button" onClick={() => openValidation(selectedWaitingImages)} disabled={!selectedWaitingImages.length || moderation.isLoading}>Valider la sélection</button>
        <button type="button" className="dangerButton" onClick={refuseSelectedImages} disabled={!selectedWaitingImages.length || moderation.isLoading}>Refuser la sélection</button>
        <button type="button" onClick={() => openModification(selectedAcceptedImages)} disabled={!selectedAcceptedImages.length || moderation.isLoading}>Modifier la sélection</button>
      </div>
      {moderation.isLoading ? <ProgressBar label="Chargement des images de jeux" /> : null}
      {moderation.error ? <p className="error">{moderation.error}</p> : null}
      {!moderation.isLoading && !moderation.images.length ? <p>Aucune image de jeu.</p> : null}
      {moderation.images.length ? (
        <table><thead><tr><th>Sélection</th><th>Jeu</th><th>Miniature</th><th>Statut</th><th>Type</th><th>Actions</th></tr></thead><tbody>
          {moderation.images.map((image) => {
            return <tr key={image.id}><td><input type="checkbox" checked={selectedImageIds.includes(image.id)} onChange={() => toggleImage(image)} aria-label={`Sélectionner l'image ${image.id}`} /></td><td>{image.game_name}</td><td>{image.moderation_preview_url ? <img className="gameImageModerationThumbnail" src={image.moderation_preview_url} alt={`Visuel de ${image.game_name}`} loading="lazy" /> : <span>Indisponible</span>}</td><td>{image.status}</td><td>{image.type}</td><td>
            <button
              type="button"
              onClick={() => openValidation([image])}
              disabled={image.status === "ACCEPTED"}
            >Valider</button>{" "}
            {image.status === "ACCEPTED" ? <button type="button" onClick={() => openModification([image])} disabled={moderation.isLoading}>Modifier</button> : null}{" "}
            <button
              type="button"
              className="dangerButton"
              onClick={() => {
                const actionLabel = image.status === "ACCEPTED"
                  ? "Supprimer cette image ?"
                  : "Refuser cette image ?";
                if (window.confirm(actionLabel)) moderation.refuseImages([image]);
              }}
            >
              {image.status === "ACCEPTED" ? "Supprimer l'image" : "Refuser"}
            </button>
          </td></tr>;
          })}
        </tbody></table>
      ) : null}
      <ListPagination
        pagination={{
          page: moderation.pageInfo?.page,
          size: moderation.pageInfo?.size,
          totalElements: moderation.pageInfo?.totalElements,
          totalPages: moderation.pageInfo?.totalPages,
          sizeOptions: moderation.pageSizeOptions,
          isLoading: moderation.isLoading,
          onPageChange: moderation.setPage,
          onSizeChange: moderation.setSize,
        }}
        rowCount={moderation.images.length}
        ariaLabel="Pagination des images de jeux"
      />
      {validationImages ? (
        <GameValidationDialog
          imageCount={validationImages.length}
          mode={validationMode}
          category={validationCategory}
          setCategory={setValidationCategory}
          setAsMain={setAsMain}
          setSetAsMain={setSetAsMain}
          onCancel={() => setValidationImages(null)}
          onConfirm={validateImages}
        />
      ) : null}
    </section>
  );
}

export default GameImageModerationSection;

/** Formate un nombre entier avec la locale francaise.
 * @param {number|string} value - Valeur a formater.
 * @returns {string} Nombre formate.
 */
function formatInteger(value) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Number(value || 0));
}

/** Formate une taille en octets vers des Mo.
 * @param {number|string} value - Taille a formater.
 * @returns {string} Taille formatee.
 */
function formatMegabytes(value) {
  return `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0) / (1024 * 1024))}Mo`;
}

function GameValidationDialog({ imageCount, mode, category, setCategory, setAsMain, setSetAsMain, onCancel, onConfirm }) {
  return (
    <div className="imageModerationDialogOverlay" role="presentation">
      <div className="imageModerationDialog" role="dialog" aria-modal="true" aria-labelledby="game-validation-title">
        <h3 id="game-validation-title">{mode === "modify" ? "Modifier" : "Valider"} {imageCount} image(s)</h3>
        <label>
          <span>Type</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Choisir un type</option>
            {GAME_IMAGE_CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="imageModerationCheckboxLabel">
          <input type="checkbox" checked={setAsMain} onChange={(event) => setSetAsMain(event.target.checked)} />
          Définir comme image principale {imageCount > 1 ? "(la première sélectionnée)" : ""}
        </label>
        <div className="imageModerationDialogActions">
          <button type="button" className="secondaryButton" onClick={onCancel}>Annuler</button>
          <button type="button" onClick={onConfirm} disabled={!category}>{mode === "modify" ? "Modifier" : "Valider"}</button>
        </div>
      </div>
    </div>
  );
}

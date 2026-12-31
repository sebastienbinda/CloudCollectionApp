/*
 *   ____ _                 _  ____      _ _           _   _             ___
 *  / ___| | ___  _   _  __| |/ ___|___ | | | ___  ___| |_(_) ___  _ __ / _ \ _ __  _ __
 * | |   | |/ _ \| | | |/ _` | |   / _ \| | |/ _ \/ __| __| |/ _ \| `_ \| | | | `_ \| `_ |
 * | |___| | (_) | |_| | (_| | |__| (_) | | |  __/ (__| |_| | (_) | | | | |_| | |_) | |_) |
 *  \____|_|\___/ \__,_|\__,_|\____\___/|_|_|\___|\___|\__|_|\___/|_| |_|\___/| .__/| .__/
 *                                                                            |_|   |_|
 * Projet : CloudCollectionApp
 * Date de creation : 2026-06-13
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 *
 * Description : page React de detail d'un jeu.
 */
import { formatCellValue } from "../collectionUtils";
import { useRef, useState } from "react";
import { buildGameDetailOwnershipIndicator } from "../gameDetailOwnershipIndicator";
import { buildGameMarketplaceSearchLinks } from "../gameMarketplaceSearchLinks";
import TableColumnFormatService from "../services/TableColumnFormatService.jsx";
import LibraryApi from "../services/LibraryApi";
import ImagePrivacyNotice from "./ImagePrivacyNotice";
import ImageUploadStatusDialog from "./ImageUploadStatusDialog";
import { getImageUploadErrorMessage } from "../services/imageUploadFormat";
import PageLayout from "./PageLayout";
import ProgressBar from "./ProgressBar";

const EMPTY_VALUE = "-";
const GAME_IMAGE_CATEGORY_LABELS = {
  BOX_COVER: "Boite & Jaquette",
  CARTRIDGE_DISC: "Cartouche & Disques",
  IN_GAME: "Image en jeu",
  OTHER: "Autres",
};

/**
 * Affiche la page dediee au detail d'un jeu selectionne.
 *
 * @param {Object} props - Donnees de jeu, session et callbacks de navigation.
 * @returns {import("react").JSX.Element} Vue detail jeu.
 */
function GameDetailView({
  gameDetailPage,
  gameResultNavigation,
  selectedGameSource,
  isAuthenticated,
  canUseCollectionViews,
  canViewCollection,
  canViewWishlist,
  canViewStatistics,
  canAccessConfiguration,
  authenticatedUsername,
  authenticatedProfile,
  onOpenAbout,
  onOpenAuth,
  onOpenHome,
  onOpenLibrary,
  onOpenFeedback,
  onOpenWishlist,
  onOpenStatistics,
  onOpenConfiguration,
  onOpenGameDuplicateAdmin,
  onLogout,
  onBack,
}) {
  const game = gameDetailPage?.gameDetail;
  const isCollectionSource = selectedGameSource === "collection";
  const title = getGameName(game) || "Jeu";
  const platformName = getGamePlatform(game);
  const fields = buildGameFields(game, isCollectionSource);
  const marketplaceSearchLinks = buildGameMarketplaceSearchLinks(
    getGameName(game),
    getGameMarketplacePlatformName(game),
    getGamePlatformEndDate(game),
    new Date(),
    getGameMarketplaceRegion(game, isCollectionSource)
  );
  const ownershipIndicator = buildGameDetailOwnershipIndicator(
    Boolean(gameDetailPage?.isInCurrentUserCollection),
    Boolean(gameDetailPage?.isInCurrentUserWishlist)
  );
  const [imageUploadMessage, setImageUploadMessage] = useState("");
  const [imageUploadError, setImageUploadError] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isImageUploadStatusDialogOpen, setIsImageUploadStatusDialogOpen] = useState(false);
  const [deletingImageId, setDeletingImageId] = useState(null);
  const [imageDeleteError, setImageDeleteError] = useState("");
  const [isImagePrivacyDialogOpen, setIsImagePrivacyDialogOpen] = useState(false);
  const imageInputRef = useRef(null);
  const gameImages = Array.isArray(game?.images) ? game.images : [];
  const mainImage = gameImages.find((image) => image.type === "MAIN") || gameImages[0];
  const orderedGameImages = mainImage
    ? [mainImage, ...gameImages.filter((image) => image.id !== mainImage.id)]
    : [];
  const canUploadGameImage = isAuthenticated &&
    String(authenticatedProfile || "").toUpperCase() !== "GUEST";
  const canDeleteGameImage = isAuthenticated &&
    String(authenticatedProfile || "").toUpperCase() !== "GUEST";
  const uploadGameImage = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length || !game?.id) return;
    try {
      setIsUploadingImage(true);
      setIsImageUploadStatusDialogOpen(true);
      setImageUploadError("");
      setImageUploadMessage("");
      await LibraryApi.uploadGameImages(game.id, files);
      setImageUploadMessage(
        "Upload terminé en succès. Vos images seront visibles après validation par un administrateur."
      );
    } catch (error) {
      setImageUploadError(
        getImageUploadErrorMessage(error, "Impossible d'envoyer l'image du jeu.")
      );
    } finally {
      setIsUploadingImage(false);
    }
  };
  const deleteGameImage = async (image) => {
    if (!game?.id || !image?.id || !window.confirm("Supprimer cette image du jeu ?")) return;
    try {
      setDeletingImageId(image.id);
      setImageDeleteError("");
      await LibraryApi.deleteGameImage(game.id, image.id);
      gameDetailPage?.reloadGameDetail?.();
    } catch (error) {
      setImageDeleteError(error.message || "Impossible de supprimer l'image du jeu.");
    } finally {
      setDeletingImageId(null);
    }
  };

  return (
    <PageLayout
      shellClassName="appShell gameDetailShell"
      eyebrow={isCollectionSource ? "Collection" : "Bibliotheque"}
      title={title}
      subtitle={platformName ? `Plateforme : ${platformName}` : "Detail du jeu"}
      isAuthenticated={isAuthenticated}
      canUseCollectionViews={canUseCollectionViews}
      canViewCollection={canViewCollection}
      canViewWishlist={canViewWishlist}
      canViewStatistics={canViewStatistics}
      canAccessConfiguration={canAccessConfiguration}
      authenticatedUsername={authenticatedUsername}
      authenticatedProfile={authenticatedProfile}
      onOpenAbout={onOpenAbout}
      onOpenAuth={onOpenAuth}
      onOpenHome={onOpenHome}
      onOpenLibrary={onOpenLibrary}
      onOpenFeedback={onOpenFeedback}
      onOpenWishlist={onOpenWishlist}
      onOpenStatistics={onOpenStatistics}
      onOpenConfiguration={onOpenConfiguration}
      onLogout={onLogout}
    >
      <div className="gameDetailTopActions">
        <button className="backButton" type="button" onClick={onBack}>
          Retour
        </button>
        <div className="gameResultNavigationActions" aria-label="Navigation entre les jeux">
          <button
            className="secondaryButton"
            type="button"
            disabled={
              !gameResultNavigation?.canOpenPreviousGame ||
              gameResultNavigation?.isLoadingAdjacentGame
            }
            onClick={gameResultNavigation?.openPreviousGame}
          >
            Precedent
          </button>
          {gameResultNavigation?.positionLabel ? (
            <span>{gameResultNavigation.positionLabel}</span>
          ) : null}
          <button
            className="secondaryButton"
            type="button"
            disabled={
              !gameResultNavigation?.canOpenNextGame ||
              gameResultNavigation?.isLoadingAdjacentGame
            }
            onClick={gameResultNavigation?.openNextGame}
          >
            Suivant
          </button>
        </div>
        {gameDetailPage?.canReportDuplicate ? (
          <button
            className="secondaryButton gameDuplicateReportTopButton"
            type="button"
            disabled={gameDetailPage.isReportingDuplicate}
            onClick={gameDetailPage.reportDuplicate}
          >
            Indiquer un doublon
          </button>
        ) : null}
      </div>

      {gameDetailPage?.isLoadingGameDetail ? <ProgressBar label="Chargement du jeu" /> : null}
      {gameDetailPage?.gameDetailError ? <p className="error">{gameDetailPage.gameDetailError}</p> : null}
      {gameDetailPage?.duplicateReportMessage ? (
        <p className="success">{gameDetailPage.duplicateReportMessage}</p>
      ) : null}
      {gameDetailPage?.duplicateReportError ? (
        <p className="error">{gameDetailPage.duplicateReportError}</p>
      ) : null}

      {!gameDetailPage?.isLoadingGameDetail && game ? (
        <section className="gameDetailContent" aria-label="Informations du jeu">
          <div className="gameDetailSummary">
            <div className="gameDetailTitleBlock">
              <span>{platformName || EMPTY_VALUE}</span>
              <strong>{title}</strong>
            </div>
            {ownershipIndicator ? (
              <div className={ownershipIndicator.className} aria-label={ownershipIndicator.ariaLabel}>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d={ownershipIndicator.icon === "star"
                    ? "m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.9 6.6 19.8l1-6.1-4.4-4.3 6.1-.9L12 3Z"
                    : "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"}
                  />
                </svg>
                <span>{ownershipIndicator.label}</span>
              </div>
            ) : null}
          </div>
          {mainImage ? (
            <section className="gameImagesSection" aria-label="Images du jeu">
              <div className="gameImageCarousel" aria-label="Galerie des images du jeu">
                {orderedGameImages.map((image, index) => (
                  <div key={image.id} className="gameImageCarouselItem">
                    {canDeleteGameImage ? (
                      <button
                        type="button"
                        className="gameImageDeleteButton"
                        aria-label={`Supprimer l'image de ${title}`}
                        title="Supprimer cette image"
                        onClick={() => deleteGameImage(image)}
                        disabled={deletingImageId === image.id}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24">
                          <path d="M4 7h16m-10 4v6m4-6v6M9 7V4h6v3m-9 0 1 13h10l1-13" />
                        </svg>
                      </button>
                    ) : null}
                    <img
                      className="gameMainImage"
                      src={LibraryApi.buildGameImageUrl(game.id, image.id)}
                      alt={index === 0 ? `Illustration de ${title}` : `Visuel complémentaire de ${title}`}
                      loading={index === 0 ? "eager" : "lazy"}
                    />
                    <span className="gameImageCategory">{GAME_IMAGE_CATEGORY_LABELS[image.category] || "Autres"}</span>
                  </div>
                ))}
              </div>
              {imageDeleteError ? <p className="error">{imageDeleteError}</p> : null}
            </section>
          ) : (
            <section className="gameImagePlaceholder" aria-label="Aucun visuel pour le jeu">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <circle cx="8.5" cy="9" r="1.5" />
                <path d="m4 17 5-5 3.5 3.5 2.5-2.5 5 5" />
              </svg>
              <strong>Aucun visuel</strong>
              <span>{canUploadGameImage ? "Proposez une image pour illustrer ce jeu." : "Aucune image n'est disponible pour ce jeu."}</span>
            </section>
          )}
          {canUploadGameImage ? (
            <section className="gameImageUploadSection" aria-label="Proposer une image">
              <ImageUploadStatusDialog
                isOpen={isImageUploadStatusDialogOpen}
                isUploading={isUploadingImage}
                successMessage={imageUploadMessage}
                errorMessage={imageUploadError}
                onClose={() => setIsImageUploadStatusDialogOpen(false)}
              />
              <ImagePrivacyNotice
                isOpen={isImagePrivacyDialogOpen}
                onCancel={() => setIsImagePrivacyDialogOpen(false)}
                onConfirm={() => {
                  setIsImagePrivacyDialogOpen(false);
                  imageInputRef.current?.click();
                }}
              />
              <button className="gameImageUploadButton" type="button" onClick={() => setIsImagePrivacyDialogOpen(true)}>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M12 16V4m0 0L7 9m5-5 5 5M5 14v5h14v-5" />
                </svg>
                <span>{isUploadingImage ? "Envoi en cours..." : "Proposer des images"}</span>
              </button>
              <input ref={imageInputRef} className="gameImageFileInput" id="game-image-upload" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif" onChange={uploadGameImage} disabled={isUploadingImage} />
            </section>
          ) : null}
          <dl className="gameDetailGrid">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || EMPTY_VALUE}</dd>
              </div>
            ))}
          </dl>
          {marketplaceSearchLinks.length ? (
            <section className="gamePurchaseSection" aria-labelledby="game-purchase-title">
              <h2 id="game-purchase-title">Acheter ce jeu</h2>
              <div className="gameMarketplaceActions">
                {marketplaceSearchLinks.map((link) => (
                  <a
                    key={link.key}
                    className="secondaryButton gameMarketplaceSearchButton"
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <img src={link.iconUrl} alt="" aria-hidden="true" loading="lazy" />
                    {link.label}
                  </a>
                ))}
              </div>
            </section>
          ) : null}
          <div className="gameDetailActions">
            {gameDetailPage.canCorrectDuplicate ? (
              <button
                className="primaryAction"
                type="button"
                onClick={() => onOpenGameDuplicateAdmin(game)}
              >
                Corriger un doublon
              </button>
            ) : null}
          </div>
        </section>
      ) : null}
    </PageLayout>
  );
}

function getGameName(game) {
  return game?.["Nom du jeu"] || game?.name || "";
}

function getGamePlatform(game) {
  return game?.Plateforme || game?.platform || game?.platform_name || "";
}

function getGamePlatformEndDate(game) {
  return game?.platform_end_date || game?.["Date de fin plateforme"] || "";
}

function getGameMarketplacePlatformName(game) {
  return game?.platform_common_alias || game?.["Alias courant plateforme"] || getGamePlatform(game);
}

function getGameMarketplaceRegion(game, isCollectionSource) {
  return isCollectionSource ? game?.Region || game?.region || "" : "";
}

function buildGameFields(game, isCollectionSource) {
  if (!game) {
    return [];
  }
  if (isCollectionSource) {
    return [
      ["Plateforme", formatCellValue("Plateforme", game.Plateforme)],
      ["Studio", formatCellValue("Studio", game.Studio)],
      ["Date de sortie", formatCellValue("Date", game["Date de sortie"])],
      ["Prix d'achat", formatPurchasePrice(game["Prix d'achat"], game.priceUnit)],
      ["Date d'achat", formatCellValue("Date", game["Date d'achat"])],
      ["Lieu d'achat", formatCellValue("Texte", game["Lieu d'achat"])],
      ["Note", formatCellValue("Note", game.Note)],
      ["Etat", formatCondition(game.Etat)],
      ["Notice", formatBoolean(game.Notice)],
      ["Collector", formatBoolean(game.Collector)],
      ["Steelbook", formatBoolean(game.Steelbook)],
      ["Version digitale", formatBoolean(game["Version digitale"])],
      ["Region", TableColumnFormatService.formatVersionValue(game.Region)],
      ["Description", game.Description],
    ].filter(([, value]) => value !== null && value !== undefined && value !== "");
  }
  return [
    ["Plateforme", formatCellValue("Plateforme", game.platform)],
    ["Developpeur", formatCellValue("Studio", game.developer)],
    ["Editeur", formatCellValue("Studio", game.editor)],
    ["Date de sortie", formatCellValue("Date", game.release_date)],
    ["Statut", formatCellValue("Statut", game.status)],
  ];
}

function formatPurchasePrice(value, priceUnit) {
  if (value === null || value === undefined || value === "" || !priceUnit) {
    return null;
  }
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: priceUnit,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function formatCondition(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  return ["Mauvais", "Correct", "Bon", "Très bon", "Neuf"][Number(value)] || null;
}

function formatBoolean(value) {
  if (value === null || value === undefined) {
    return null;
  }
  return value ? "Oui" : "Non";
}

export default GameDetailView;

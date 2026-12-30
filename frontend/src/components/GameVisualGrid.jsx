/*
 * Projet : CloudCollectionApp
 * Date de creation : 2026-12-30
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 * Description : galerie visuelle des jeux utilisant leur image principale.
 */
import LibraryApi from "../services/LibraryApi";

function getGameName(game, source) {
  return source === "collection" ? game["Nom du jeu"] : game.name;
}

function getPlatformName(game, source) {
  return source === "collection" ? game.Plateforme : game.platform;
}

function getReleaseDate(game, source) {
  return source === "collection" ? game["Date de sortie"] : game.release_date;
}

function getMainImage(game) {
  const images = Array.isArray(game.images) ? game.images : [];
  return images.find((image) => String(image.type).toUpperCase() === "MAIN") || images[0];
}

/**
 * Affiche une galerie de jeux sous forme de cartes artistiques.
 *
 * @param {Object} props - Proprietes de la galerie.
 * @param {Array<Object>} props.games - Jeux a afficher.
 * @param {"collection"|"library"} props.source - Origine des jeux.
 * @param {Function} props.onOpenGameDetail - Callback d'ouverture du detail.
 * @param {Function|null} props.renderCardActions - Actions optionnelles de carte.
 * @returns {import("react").JSX.Element} Galerie visuelle des jeux.
 */
function GameVisualGrid({ games, source, onOpenGameDetail, renderCardActions = null }) {
  return (
    <div className="gameVisualGrid" aria-label="Galerie visuelle des jeux">
      {games.map((game, index) => {
        const name = String(getGameName(game, source) || "Jeu sans nom");
        const platform = String(getPlatformName(game, source) || "Plateforme inconnue");
        const releaseDate = getReleaseDate(game, source);
        const mainImage = getMainImage(game);
        const imageUrl = mainImage?.id
          ? LibraryApi.buildGameImageUrl(game.id, mainImage.id)
          : "";
        const isInCollection = source === "library" && game.in_current_user_collection;
        const isInWishlist = source === "library" && game.in_current_user_wishlist;

        return (
          <article
            className={`gameVisualCard${imageUrl ? " hasImage" : ""}`}
            key={`${game.id || name}-${index}`}
            role="button"
            tabIndex={0}
            onClick={() => onOpenGameDetail(game)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onOpenGameDetail(game);
              }
            }}
          >
            <div className="gameVisualArtwork">
              {imageUrl ? (
                <img src={imageUrl} alt={`Visuel de ${name}`} loading="lazy" />
              ) : (
                <div className="gameVisualPlaceholder" aria-label="Aucun visuel">
                  <span>{name}</span>
                </div>
              )}
              <div className="gameVisualArtworkShade" />
              <div className="gameVisualBadges">
                {isInCollection ? <span title="Dans votre collection">★</span> : null}
                {isInWishlist ? <span title="Dans votre liste de souhaits">♥</span> : null}
              </div>
            </div>
            <div className="gameVisualCardContent">
              <span className="gameVisualPlatform">{platform}</span>
              <h3>{name}</h3>
              <p>{releaseDate ? `Sortie ${releaseDate}` : "Date de sortie inconnue"}</p>
              {renderCardActions ? (
                <div
                  className="gameVisualCardActions"
                  onClick={(event) => event.stopPropagation()}
                  onKeyDown={(event) => event.stopPropagation()}
                >
                  {renderCardActions(game)}
                </div>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default GameVisualGrid;

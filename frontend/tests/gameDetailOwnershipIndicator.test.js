/*
 * Projet : CloudCollectionApp
 * Date de creation : 2026-07-05
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 * Description : tests de l'indicateur de detail d'un jeu associe a l'utilisateur.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildGameDetailOwnershipIndicator } from "../src/gameDetailOwnershipIndicator.js";
import VideoGamesApi from "../src/services/VideoGamesApi.js";
import {
  getImageUploadErrorMessage,
  SUPPORTED_IMAGE_FORMATS_TEXT,
} from "../src/services/imageUploadFormat.js";

test("affiche l'indicateur wishlist quand le jeu associe est dans la liste de souhaits", () => {
  const indicator = buildGameDetailOwnershipIndicator(true, true);

  assert.equal(indicator.label, "Dans votre liste de souhaits");
  assert.equal(indicator.ariaLabel, "Jeu dans votre liste de souhaits");
  assert.equal(indicator.icon, "heart");
  assert.match(indicator.className, /Wishlist/);
});

test("conserve l'indicateur collection quand le jeu associe n'est pas en wishlist", () => {
  const indicator = buildGameDetailOwnershipIndicator(true, false);

  assert.equal(indicator.label, "Vous possedez ce jeu");
  assert.equal(indicator.icon, "star");
  assert.equal(indicator.className, "gameCollectionOwnershipIndicator");
});

test("masque l'indicateur quand le jeu n'est pas associe a l'utilisateur", () => {
  assert.equal(buildGameDetailOwnershipIndicator(false, true), null);
});

test("normalise l'attribut wishlist des jeux de collection", () => {
  const [wishlistedGame, ownedGame] = VideoGamesApi.normalizeCollectionGames([
    { id: 7, name: "Chrono", wishlist: true },
    { id: 8, name: "Sonic", wishlist: false },
  ]);

  assert.equal(wishlistedGame.wishlist, true);
  assert.equal(ownedGame.wishlist, false);
});

test("conserve les informations de plateforme utilisees par les boutons d'achat", () => {
  const [game] = VideoGamesApi.normalizeCollectionGames([
    {
      id: 7,
      name: "Ridge Racer",
      platform_name: "PlayStation",
      platform_end_date: "2006-03-23",
      platform_common_alias: "PS1",
    },
  ]);

  assert.equal(game.platform_end_date, "2006-03-23");
  assert.equal(game.platform_common_alias, "PS1");
});

test("conserve les images acceptees dans le detail de collection", () => {
  const [game] = VideoGamesApi.normalizeCollectionGames([{
    id: 7,
    name: "Ridge Racer",
    images: [{ id: 12, type: "MAIN", category: "BOX_COVER" }],
  }]);

  assert.deepEqual(game.images, [{ id: 12, type: "MAIN", category: "BOX_COVER" }]);
});

test("aligne les couleurs du detail avec les marqueurs de liste", () => {
  const styleSource = readFileSync(new URL("../src/styles/game-detail.css", import.meta.url), "utf8");

  assert.equal(styleSource.includes(".gameCollectionOwnershipIndicator svg"), true);
  assert.equal(styleSource.includes("fill: #16a34a"), true);
  assert.equal(styleSource.includes(".gameCollectionOwnershipIndicatorWishlist svg"), true);
  assert.equal(styleSource.includes("fill: #ec4899"), true);
});

test("differencie l'etoile collection et le coeur wishlist dans le detail", () => {
  const componentSource = readFileSync(
    new URL("../src/components/GameDetailView.jsx", import.meta.url),
    "utf8"
  );

  assert.equal(componentSource.includes('ownershipIndicator.icon === "star"'), true);
  assert.equal(componentSource.includes("m12 3 2.7 5.5"), true);
  assert.equal(componentSource.includes("M12 20s-7-4.4-7-10"), true);
});

test("autorise la proposition de plusieurs images depuis le detail du jeu", () => {
  const componentSource = readFileSync(
    new URL("../src/components/GameDetailView.jsx", import.meta.url),
    "utf8"
  );
  const libraryApiSource = readFileSync(
    new URL("../src/services/LibraryApi.js", import.meta.url),
    "utf8"
  );

  assert.equal(componentSource.includes('type="file" multiple'), true);
  assert.equal(componentSource.includes("LibraryApi.uploadGameImages(game.id, files)"), true);
  assert.equal(libraryApiSource.includes('imageFiles.forEach((imageFile) => formData.append("image", imageFile))'), true);
});

test("affiche l'information de confidentialite avant la selection d'image", () => {
  const gameSource = readFileSync(new URL("../src/components/GameDetailView.jsx", import.meta.url), "utf8");
  const platformSource = readFileSync(new URL("../src/components/LibraryPlatformDetailView.jsx", import.meta.url), "utf8");
  const privacySource = readFileSync(new URL("../src/components/ImagePrivacyNotice.jsx", import.meta.url), "utf8");

  assert.equal(gameSource.includes("<ImagePrivacyNotice"), true);
  assert.equal(platformSource.includes("<ImagePrivacyNotice"), true);
  assert.equal(privacySource.includes("isOpen, onConfirm, onCancel"), true);
  assert.equal(privacySource.includes("localisation GPS"), true);
  assert.equal(privacySource.includes("EXIF/IPTC/XMP"), true);
  assert.equal(privacySource.includes("validation administrateur"), true);
  assert.equal(privacySource.includes("SUPPORTED_IMAGE_FORMATS_TEXT"), true);
});

test("explique les formats pris en charge dans les erreurs d'upload", () => {
  assert.match(
    getImageUploadErrorMessage(new Error("Format d'image non pris en charge."), "Erreur"),
    new RegExp(SUPPORTED_IMAGE_FORMATS_TEXT)
  );
});

test("affiche toutes les images dans un carrousel horizontal de taille uniforme", () => {
  const componentSource = readFileSync(
    new URL("../src/components/GameDetailView.jsx", import.meta.url),
    "utf8"
  );
  const styleSource = readFileSync(new URL("../src/styles/game-images.css", import.meta.url), "utf8");

  assert.equal(componentSource.includes("orderedGameImages.map"), true);
  assert.equal(componentSource.includes('aria-label="Galerie des images du jeu"'), true);
  assert.equal(styleSource.includes("overflow-x: auto"), true);
  assert.equal(styleSource.includes("flex: 0 0 20rem"), true);
  assert.equal(styleSource.includes("height: 28rem"), true);
});

test("affiche la suppression des images comme une icone de poubelle superposee", () => {
  const componentSource = readFileSync(
    new URL("../src/components/GameDetailView.jsx", import.meta.url),
    "utf8"
  );
  const styleSource = readFileSync(new URL("../src/styles/game-images.css", import.meta.url), "utf8");

  assert.equal(componentSource.includes('className="gameImageDeleteButton"'), true);
  assert.equal(componentSource.includes('title="Supprimer cette image"'), true);
  assert.equal(componentSource.includes('<path d="M4 7h16'), true);
  assert.equal(styleSource.includes("position: absolute"), true);
  assert.equal(styleSource.includes("background: #dc2626"), true);
  assert.equal(styleSource.includes("right: .45rem"), true);
  assert.equal(styleSource.includes("top: .45rem"), true);
});

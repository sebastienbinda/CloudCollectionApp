/*
 * Projet : CloudCollectionApp
 * Date de creation : 2026-12-30
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 * Description : tests de la galerie visuelle des jeux.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const visualGridSource = readFileSync(
  new URL("../src/components/GameVisualGrid.jsx", import.meta.url),
  "utf8",
);
const displayToggleSource = readFileSync(
  new URL("../src/components/GameDisplayModeToggle.jsx", import.meta.url),
  "utf8",
);

test("la galerie visuelle utilise prioritairement l'image MAIN du jeu", () => {
  assert.equal(visualGridSource.includes('String(image.type).toUpperCase() === "MAIN"'), true);
  assert.equal(visualGridSource.includes("LibraryApi.buildGameImageUrl(game.id, mainImage.id)"), true);
  assert.equal(visualGridSource.includes('aria-label="Aucun visuel"'), true);
  assert.equal(visualGridSource.includes("<span>{name}</span>"), true);
  assert.equal(visualGridSource.includes("getInitials"), false);
});

test("la liste de jeux propose les modes galerie et tableau", () => {
  assert.equal(displayToggleSource.includes('value === "visual"'), true);
  assert.equal(displayToggleSource.includes('value === "table"'), true);
  assert.equal(displayToggleSource.includes('aria-pressed={value === "visual"}'), true);
});

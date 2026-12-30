/*
 * Projet : CloudCollectionApp
 * Date de creation : 2026-12-30
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 * Description : vérifie les contrôles de sélection et de validation des images admin.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("les images de plateformes proposent une validation et un refus groupés", () => {
  const source = readFileSync(new URL("../src/components/PlatformImageModerationSection.jsx", import.meta.url), "utf8");

  assert.equal(source.includes("Sélectionner les images affichées"), true);
  assert.equal(source.includes("Valider la sélection"), true);
  assert.equal(source.includes("Refuser la sélection"), true);
  assert.equal(source.includes("Modifier la sélection"), true);
  assert.equal(source.includes('mode === "modify"'), true);
  assert.equal(source.includes("Modifier"), true);
  assert.equal(source.includes("Supprimer l'image"), true);
  assert.equal(source.includes("Modifier la sélection"), true);
});

test("les images de jeux demandent le type et l'image principale", () => {
  const source = readFileSync(new URL("../src/components/GameImageModerationSection.jsx", import.meta.url), "utf8");

  assert.equal(source.includes("Sélectionner les images affichées"), true);
  assert.equal(source.includes("setAsMain"), true);
  assert.equal(source.includes("Définir comme image principale"), true);
  assert.equal(source.includes('mode === "modify"'), true);
  assert.equal(source.includes("Modifier"), true);
  assert.equal(source.includes("disabled={!category}"), true);
  assert.equal(source.includes("moderation_preview_url"), true);
  assert.equal(source.includes("moderation.gameOptions"), true);
  assert.equal(source.includes("value={moderation.gameFilter}"), true);
  assert.equal(source.includes("Supprimer l'image"), true);
});

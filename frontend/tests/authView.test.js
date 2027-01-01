/*
 * Projet : CloudCollectionApp
 * Date de creation : 2027-01-01
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 * Description : tests frontend du rendu de la page d'authentification.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("la session active ne masque pas un message d'erreur de connexion USER", () => {
  const source = readFileSync(
    new URL("../src/components/AuthView.jsx", import.meta.url),
    "utf8"
  );

  assert.equal(source.includes("const canDisplayActiveSession = !isSubmitting && !error && !message;"), true);
  assert.equal(source.includes("if (canDisplayActiveSession && isRequestedUserAlreadyConnected)"), true);
  assert.equal(source.includes("if (canDisplayActiveSession && isAuthenticated)"), true);
});

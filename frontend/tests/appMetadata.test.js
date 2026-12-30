/*
 * Projet : CloudCollectionApp
 * Date de creation : 2026-12-30
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 * Description : tests des metadonnees de release du footer.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const appMetadataSource = readFileSync(
  new URL("../src/appMetadata.js", import.meta.url),
  "utf8",
);

test("les metadonnees du footer utilisent la date de release injectee au build", () => {
  assert.equal(
    appMetadataSource.includes("import.meta.env.VITE_APP_RELEASE_DATE"),
    true,
  );
  assert.equal(appMetadataSource.includes("releaseDate: AppMetadata.releaseDate"), true);
});

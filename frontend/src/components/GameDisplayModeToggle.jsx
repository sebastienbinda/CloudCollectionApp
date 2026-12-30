/*
 * Projet : CloudCollectionApp
 * Date de creation : 2026-12-30
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 * Description : selection du mode d'affichage des listes de jeux.
 */

/**
 * Affiche le choix entre la liste tabulaire et la galerie visuelle.
 *
 * @param {Object} props - Proprietes de selection du mode.
 * @param {"table"|"visual"} props.value - Mode actuellement selectionne.
 * @param {Function} props.onChange - Callback appele avec le nouveau mode.
 * @returns {import("react").JSX.Element} Controle de mode d'affichage.
 */
function GameDisplayModeToggle({ value, onChange }) {
  return (
    <div className="gameDisplayModeToggle" aria-label="Mode d'affichage des jeux">
      <button
        type="button"
        className={value === "visual" ? "isActive" : ""}
        aria-pressed={value === "visual"}
        onClick={() => onChange("visual")}
      >
        <span aria-hidden="true">▦</span>
        Galerie
      </button>
      <button
        type="button"
        className={value === "table" ? "isActive" : ""}
        aria-pressed={value === "table"}
        onClick={() => onChange("table")}
      >
        <span aria-hidden="true">☷</span>
        Tableau
      </button>
    </div>
  );
}

export default GameDisplayModeToggle;

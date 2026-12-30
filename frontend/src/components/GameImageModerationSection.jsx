/* Projet : CloudCollectionApp | Date : 2026-12-30 | Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien | Licence : Apache 2.0 */
import ProgressBar from "./ProgressBar";

/** Affiche les propositions d'images de jeux et les actions administrateur. */
function GameImageModerationSection({ moderation }) {
  if (!moderation?.enabled) return null;
  return (
    <section className="platformImageModerationSection" aria-label="Moderation des images de jeux">
      <div className="platformImageModerationHeader"><div><span>Images</span><h2>Moderation des images de jeux</h2></div><button type="button" onClick={moderation.refresh}>Actualiser</button></div>
      <label>Statut <select value={moderation.statusFilter} onChange={(event) => moderation.setStatusFilter(event.target.value)}><option value="WAITING_VALIDATION">En attente</option><option value="ACCEPTED">Acceptees</option></select></label>
      {moderation.isLoading ? <ProgressBar label="Chargement des images de jeux" /> : null}
      {moderation.error ? <p className="error">{moderation.error}</p> : null}
      {!moderation.isLoading && !moderation.images.length ? <p>Aucune image de jeu.</p> : null}
      {moderation.images.length ? (
        <table><thead><tr><th>Jeu</th><th>Statut</th><th>Type</th><th>Actions</th></tr></thead><tbody>
          {moderation.images.map((image) => <tr key={image.id}><td>{image.game_name}</td><td>{image.status}</td><td>{image.type}</td><td>
            <button type="button" onClick={() => moderation.update(image, "status", "accepted")} disabled={image.status === "ACCEPTED"}>Accepter</button>{" "}
            <button type="button" onClick={() => moderation.update(image, "status", "refused")}>Refuser</button>{" "}
            <button type="button" onClick={() => moderation.update(image, "type", "MAIN")} disabled={image.type === "MAIN"}>Image principale</button>
          </td></tr>)}
        </tbody></table>
      ) : null}
    </section>
  );
}

export default GameImageModerationSection;

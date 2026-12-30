/* Projet : CloudCollectionApp | Date : 2026-12-30 | Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien | Licence : Apache 2.0 */
import { useCallback, useEffect, useState } from "react";
import LibraryAdminApi from "../../services/LibraryAdminApi";

/** Orchestre la moderation des images globales de jeux. */
function useGameImageModeration({ enabled = false } = {}) {
  const [images, setImages] = useState([]);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("WAITING_VALIDATION");
  const [isLoading, setIsLoading] = useState(false);
  const refresh = useCallback(async () => {
    if (!enabled) return;
    setIsLoading(true); setError("");
    try { setImages((await LibraryAdminApi.listGameImages({ status: statusFilter })).images || []); }
    catch (loadError) { setError(loadError.message || "Impossible de charger les images de jeux."); }
    finally { setIsLoading(false); }
  }, [enabled, statusFilter]);
  useEffect(() => { refresh(); }, [refresh]);
  const update = async (image, action, value) => {
    try {
      await LibraryAdminApi.updateGameImage(image.game_id, image.id, action, value);
      await refresh();
    } catch (updateError) { setError(updateError.message || "Impossible de modifier l'image de jeu."); }
  };
  return { enabled, images, error, statusFilter, setStatusFilter, isLoading, refresh, update };
}

export default useGameImageModeration;

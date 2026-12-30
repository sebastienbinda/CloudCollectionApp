/* Projet : CloudCollectionApp | Date : 2026-12-30 | Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien | Licence : Apache 2.0 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LibraryAdminApi from "../../services/LibraryAdminApi";

const DEFAULT_STORAGE_SUMMARY = { totalImages: 0, totalSizeBytes: 0 };

/** Orchestre la moderation des images globales de jeux. */
function useGameImageModeration({ enabled = false } = {}) {
  const [allImages, setAllImages] = useState([]);
  const [storageSummary, setStorageSummary] = useState(DEFAULT_STORAGE_SUMMARY);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("WAITING_VALIDATION");
  const [gameFilter, setGameFilterValue] = useState("");
  const [categorySelections, setCategorySelections] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const moderationImageUrlsRef = useRef([]);
  const revokeModerationImageUrls = useCallback(() => {
    moderationImageUrlsRef.current.forEach((imageUrl) => URL.revokeObjectURL(imageUrl));
    moderationImageUrlsRef.current = [];
  }, []);
  const loadModerationImageUrls = useCallback(async (moderationImages) => {
    return Promise.all(moderationImages.map(async (image) => {
      try {
        const imageBlob = await LibraryAdminApi.fetchGameImageBlob(
          image.moderation_image_url || image.image_url
        );
        const imageUrl = URL.createObjectURL(imageBlob);
        moderationImageUrlsRef.current.push(imageUrl);
        return { ...image, moderation_preview_url: imageUrl };
      } catch {
        return { ...image, moderation_preview_url: "" };
      }
    }));
  }, []);
  const refresh = useCallback(async () => {
    if (!enabled) {
      revokeModerationImageUrls();
      setAllImages([]);
      setStorageSummary(DEFAULT_STORAGE_SUMMARY);
      return;
    }
    setIsLoading(true); setError("");
    try {
      const data = await LibraryAdminApi.listGameImages({ status: statusFilter });
      revokeModerationImageUrls();
      setAllImages(await loadModerationImageUrls(data.images || []));
      setStorageSummary({
        totalImages: Number(data.storage_summary?.total_images || 0),
        totalSizeBytes: Number(data.storage_summary?.total_size_bytes || 0),
      });
    }
    catch (loadError) { setError(loadError.message || "Impossible de charger les images de jeux."); }
    finally { setIsLoading(false); }
  }, [enabled, loadModerationImageUrls, revokeModerationImageUrls, statusFilter]);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => () => revokeModerationImageUrls(), [revokeModerationImageUrls]);
  const images = useMemo(() => (
    gameFilter ? allImages.filter((image) => image.game_name === gameFilter) : allImages
  ), [allImages, gameFilter]);
  const gameOptions = useMemo(() => Array.from(new Set(
    allImages
      .map((image) => String(image.game_name || "").trim())
      .filter(Boolean)
  )).sort((first, second) => first.localeCompare(second)), [allImages]);
  const update = async (image, action, value, payload = {}) => {
    try {
      await LibraryAdminApi.updateGameImage(image.game_id, image.id, action, value, payload);
      await refresh();
    } catch (updateError) { setError(updateError.message || "Impossible de modifier l'image de jeu."); }
  };
  const acceptImages = async (selectedImages, category, setMain) => {
    if (!selectedImages.length || !category) return;
    setIsLoading(true); setError("");
    try {
      for (const [index, image] of selectedImages.entries()) {
        await LibraryAdminApi.updateGameImage(image.game_id, image.id, "status", "accepted", { category });
        if (setMain && index === 0) {
          await LibraryAdminApi.updateGameImage(image.game_id, image.id, "type", "MAIN");
        }
      }
      await refresh();
    } catch (updateError) { setError(updateError.message || "Impossible de valider les images de jeux."); }
    finally { setIsLoading(false); }
  };
  const refuseImages = async (selectedImages) => {
    if (!selectedImages.length) return;
    setIsLoading(true); setError("");
    try {
      for (const image of selectedImages) {
        await LibraryAdminApi.updateGameImage(image.game_id, image.id, "status", "refused");
      }
      await refresh();
    } catch (updateError) { setError(updateError.message || "Impossible de refuser les images de jeux."); }
    finally { setIsLoading(false); }
  };
  const modifyImages = async (selectedImages, category, setMain) => {
    if (!selectedImages.length || !category) return;
    setIsLoading(true); setError("");
    try {
      for (const [index, image] of selectedImages.entries()) {
        await LibraryAdminApi.updateGameImage(image.game_id, image.id, "status", "accepted", { category });
        await LibraryAdminApi.updateGameImage(
          image.game_id,
          image.id,
          "type",
          setMain && index === 0 ? "MAIN" : "OTHER"
        );
      }
      await refresh();
    } catch (updateError) { setError(updateError.message || "Impossible de modifier les images de jeux."); }
    finally { setIsLoading(false); }
  };
  const setCategorySelection = (imageId, category) => {
    setCategorySelections((current) => ({ ...current, [imageId]: category }));
  };
  const setGameFilter = (value) => setGameFilterValue(value);
  return {
    enabled, images, error, statusFilter, setStatusFilter, gameFilter, setGameFilter, gameOptions,
    isLoading, refresh, update,
    categorySelections, setCategorySelection, storageSummary, acceptImages, refuseImages, modifyImages,
  };
}

export default useGameImageModeration;

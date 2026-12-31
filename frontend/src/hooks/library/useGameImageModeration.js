/* Projet : CloudCollectionApp | Date : 2026-12-30 | Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien | Licence : Apache 2.0 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LibraryAdminApi from "../../services/LibraryAdminApi";

const DEFAULT_STORAGE_SUMMARY = { totalImages: 0, totalSizeBytes: 0 };
const DEFAULT_PAGE = { page: 0, size: 50, totalElements: 0, totalPages: 0 };
const PAGE_SIZE_OPTIONS = [10, 25, 50];

/** Orchestre la moderation des images globales de jeux. */
function useGameImageModeration({ enabled = false } = {}) {
  const [allImages, setAllImages] = useState([]);
  const [availableGameOptions, setAvailableGameOptions] = useState([]);
  const [pageInfo, setPageInfo] = useState(DEFAULT_PAGE);
  const [storageSummary, setStorageSummary] = useState(DEFAULT_STORAGE_SUMMARY);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilterValue] = useState("WAITING_VALIDATION");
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
      setAvailableGameOptions([]);
      setPageInfo(DEFAULT_PAGE);
      setStorageSummary(DEFAULT_STORAGE_SUMMARY);
      return;
    }
    setIsLoading(true); setError("");
    try {
      const data = await LibraryAdminApi.listGameImages({
        page: pageInfo.page, size: pageInfo.size, status: statusFilter, game: gameFilter,
      });
      revokeModerationImageUrls();
      setAllImages(await loadModerationImageUrls(data.images || []));
      setAvailableGameOptions(data.game_options || []);
      setPageInfo({ ...DEFAULT_PAGE, ...(data.page || {}) });
      setStorageSummary({
        totalImages: Number(data.storage_summary?.total_images || 0),
        totalSizeBytes: Number(data.storage_summary?.total_size_bytes || 0),
      });
    }
    catch (loadError) { setError(loadError.message || "Impossible de charger les images de jeux."); }
    finally { setIsLoading(false); }
  }, [enabled, gameFilter, loadModerationImageUrls, pageInfo.page, pageInfo.size, revokeModerationImageUrls, statusFilter]);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => () => revokeModerationImageUrls(), [revokeModerationImageUrls]);
  const images = useMemo(() => allImages, [allImages]);
  const gameOptions = useMemo(() => availableGameOptions, [availableGameOptions]);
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
  const setStatusFilter = (value) => {
    setStatusFilterValue(value);
    setPageInfo((current) => ({ ...current, page: 0 }));
  };
  const setGameFilter = (value) => {
    setGameFilterValue(value);
    setPageInfo((current) => ({ ...current, page: 0 }));
  };
  const setPage = (page) => setPageInfo((current) => ({ ...current, page }));
  const setSize = (size) => setPageInfo((current) => ({ ...current, page: 0, size }));
  return {
    enabled, images, error, statusFilter, setStatusFilter, gameFilter, setGameFilter, gameOptions,
    isLoading, refresh, update, pageInfo, pageSizeOptions: PAGE_SIZE_OPTIONS, setPage, setSize,
    categorySelections, setCategorySelection, storageSummary, acceptImages, refuseImages, modifyImages,
  };
}

export default useGameImageModeration;

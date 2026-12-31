/*
 *   ____ _                 _  ____      _ _           _   _             ___
 *  / ___| | ___  _   _  __| |/ ___|___ | | | ___  ___| |_(_) ___  _ __ / _ \ _ __  _ __
 * | |   | |/ _ \| | | |/ _` | |   / _ \| | |/ _ \/ __| __| |/ _ \| `_ \| | | | `_ \| `_ |
 * | |___| | (_) | |_| | (_| | |__| (_) | | |  __/ (__| |_| | (_) | | | | |_| | |_) | |_) |
 *  \____|_|\___/ \__,_|\__,_|\____\___/|_|_|\___|\___|\__|_|\___/|_| |_|\___/| .__/| .__/
 *                                                                            |_|   |_|
 * Projet : CloudCollectionApp
 * Date de creation : 2026-05-23
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 *
 * Description : hook React de navigation et synchronisation URL.
 */
import { useEffect, useState } from "react";
import AppRouting from "../../appRouting";
import AuthApi from "../../services/AuthApi";
import GuestNavigationPolicy from "../../services/GuestNavigationPolicy";

/**
 * Gere la vue courante, la plateforme selectionnee et l'historique navigateur.
 *
 * @param {Object} options - Dependances de navigation injectees par l'application.
 * @returns {Object} Etat et callbacks de navigation.
 */
function useAppNavigation(options) {
  const guestNavigationPolicy = new GuestNavigationPolicy(options);
  const [currentView, setCurrentView] = useState(AppRouting.getViewFromUrl);
  const [selectedPlatform, setSelectedPlatform] = useState(() =>
    AppRouting.getPlatformIdFromUrl()
  );
  const [selectedLibraryGamePlatformId, setSelectedLibraryGamePlatformId] = useState(() =>
    AppRouting.getLibraryGamePlatformIdFromUrl()
  );
  const [selectedLibraryPlatformId, setSelectedLibraryPlatformId] = useState(() =>
    AppRouting.getLibraryPlatformDetailIdFromUrl()
  );
  const [selectedGameId, setSelectedGameId] = useState(() => AppRouting.getGameIdFromUrl());
  const [selectedGameRegion, setSelectedGameRegion] = useState(() =>
    AppRouting.getGameRegionFromUrl()
  );
  const [selectedGameSource, setSelectedGameSource] = useState(() =>
    AppRouting.getGameDetailSourceFromUrl()
  );

  const updatePlatformUrl = (platformId) => {
    const url = new URL(window.location.href);
    url.pathname = "/collection";
    url.searchParams.delete("platform");
    if (platformId) url.searchParams.set("platform_id", platformId);
    else url.searchParams.delete("platform_id");
    window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  };

  const updateLibraryGamePlatformUrl = (platformId) => {
    const url = new URL(window.location.href);
    url.pathname = "/bibliotheque/jeux";
    if (platformId) url.searchParams.set("platform_id", platformId);
    else url.searchParams.delete("platform_id");
    window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  };

  const openView = (view, path) => {
    options.clearDeleteGameFeedback();
    if (view !== "gameDetail") {
      setSelectedGameId("");
      setSelectedGameRegion("");
    }
    if (view !== "libraryPlatformDetail") {
      setSelectedLibraryPlatformId("");
    }
    setCurrentView(view);
    window.history.pushState({}, "", path);
  };

  const openGuestFallback = () => {
    const destination = guestNavigationPolicy.getFallbackDestination();
    openView(destination.view, destination.path);
  };

  const openAddGamePage = () => {
    if (!options.canViewCollection || options.isGuest) {
      openGuestFallback();
      return;
    }
    options.clearDeleteGameFeedback();
    options.prepareAddGameForm(selectedPlatform);
    setCurrentView("addGame");
    window.history.pushState({}, "", "/add-game");
  };

  const openPlatform = (platform) => {
    if (!options.canViewCollection) {
      openGuestFallback();
      return;
    }
    const platformId = typeof platform === "object" && platform !== null ? platform.id : platform;
    options.clearDeleteGameFeedback();
    setSelectedPlatform(String(platformId || ""));
    setCurrentView("games");
    updatePlatformUrl(platformId);
  };

  const openGameDetail = (game, source = "library") => {
    const gameId = typeof game === "object" && game !== null ? game.id : game;
    const gameRegion = typeof game === "object" && game !== null
      ? String(game.region || game.Region || game.version || game.Version || "")
      : "";
    if (!gameId) {
      return;
    }
    const resolvedSource = source === "collection" ? "collection" : "library";
    if (resolvedSource === "collection" && !options.canUseCollectionViews) {
      openGuestFallback();
      return;
    }
    options.clearDeleteGameFeedback();
    setSelectedGameId(String(gameId));
    setSelectedGameRegion(resolvedSource === "collection" ? gameRegion : "");
    setSelectedLibraryPlatformId("");
    setSelectedGameSource(resolvedSource);
    setCurrentView("gameDetail");
    const path = resolvedSource === "collection"
      ? buildCollectionGameDetailPath(gameId, gameRegion)
      : `/bibliotheque/jeux/${encodeURIComponent(gameId)}`;
    window.history.pushState({}, "", path);
  };

  const openLibraryPlatformDetail = (platform) => {
    const platformId = typeof platform === "object" && platform !== null ? platform.id : platform;
    if (!platformId) {
      return;
    }
    options.clearDeleteGameFeedback();
    setSelectedGameId("");
    setSelectedGameRegion("");
    setSelectedLibraryPlatformId(String(platformId));
    setCurrentView("libraryPlatformDetail");
    window.history.pushState({}, "", `/bibliotheque/plateformes/${encodeURIComponent(platformId)}`);
  };

  const openGameDuplicateAdmin = (game) => {
    const gameId = typeof game === "object" && game !== null ? game.id : game;
    if (!gameId) {
      return;
    }
    options.clearDeleteGameFeedback();
    setSelectedGameId(String(gameId));
    setSelectedGameRegion("");
    setSelectedLibraryPlatformId("");
    setSelectedGameSource("library");
    setCurrentView("gameDuplicateAdmin");
    window.history.pushState({}, "", `/configuration/doublons/${encodeURIComponent(gameId)}`);
  };

  useEffect(() => {
    if (!options.isGuest || !guestNavigationPolicy.isViewBlocked(currentView)) return;
    const destination = guestNavigationPolicy.getFallbackDestination();
    setSelectedPlatform("");
    setCurrentView(destination.view);
    window.history.replaceState({}, "", destination.path);
  }, [
    currentView,
    options.canViewCollection,
    options.canViewWishlist,
    options.isGuest,
  ]);

  useEffect(() => {
    const handleGuestShareUnavailable = () => {
      options.clearDeleteGameFeedback();
      options.setGlobalError("Ce partage a expire ou a ete revoque.");
      setSelectedPlatform("");
      setSelectedGameId("");
      setSelectedGameRegion("");
      setSelectedGameSource("library");
      setCurrentView("about");
      window.history.replaceState({}, "", "/about");
    };

    window.addEventListener(AuthApi.guestShareUnavailableEventName, handleGuestShareUnavailable);
    return () => window.removeEventListener(
      AuthApi.guestShareUnavailableEventName,
      handleGuestShareUnavailable
    );
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      options.clearDeleteGameFeedback();
      const pathname = window.location.pathname;
      if (/^\/bibliotheque\/plateformes\/\d+$/.test(pathname)) {
        setSelectedLibraryPlatformId(AppRouting.getLibraryPlatformDetailIdFromUrl());
        setSelectedGameId("");
        setSelectedGameRegion("");
        setCurrentView("libraryPlatformDetail");
        return;
      }
      if (/^\/bibliotheque\/jeux\/\d+$/.test(pathname)) {
        setSelectedGameId(AppRouting.getGameIdFromUrl());
        setSelectedGameRegion("");
        setSelectedLibraryPlatformId("");
        setSelectedGameSource("library");
        setCurrentView("gameDetail");
        return;
      }
      if (/^\/collection\/jeux\/\d+$/.test(pathname)) {
        setSelectedGameId(AppRouting.getGameIdFromUrl());
        setSelectedGameRegion(AppRouting.getGameRegionFromUrl());
        setSelectedLibraryPlatformId("");
        setSelectedGameSource("collection");
        setCurrentView("gameDetail");
        return;
      }
      if (/^\/configuration\/doublons\/\d+$/.test(pathname)) {
        setSelectedGameId(AppRouting.getGameDuplicateIdFromUrl());
        setSelectedGameRegion("");
        setSelectedLibraryPlatformId("");
        setSelectedGameSource("library");
        setCurrentView("gameDuplicateAdmin");
        return;
      }
      const mappedView = {
        "/about": "about",
        "/feedback": "feedback",
        "/auth": "auth",
        "/auth/verify-email": "emailVerificationResult",
        "/bibliotheque": "library",
        "/bibliotheque/plateformes": "libraryPlatforms",
        "/bibliotheque/studios": "libraryStudios",
        "/bibliotheque/jeux": "libraryGames",
        "/collection": "home",
        "/collection/statistics": "statistics",
        "/wishlist": "wishlist",
        "/add-game": "addGame",
        "/configuration": "configuration",
        "/configuration/partages": "collectionShares",
        "/configuration/import": "adminLibraryImport",
        "/configuration/images-plateformes": "platformImageModeration",
        "/users": "users",
        "/collection/import": "collectionOnboarding",
      }[pathname];

      if (mappedView) {
        setSelectedGameId("");
        setSelectedLibraryPlatformId("");
        if (mappedView === "libraryGames") {
          setSelectedLibraryGamePlatformId(AppRouting.getLibraryGamePlatformIdFromUrl());
        }
        setCurrentView(mappedView);
        return;
      }
      if (!AppRouting.hasStoredAccessToken()) {
        setSelectedPlatform("");
        setCurrentView("about");
        window.history.replaceState({}, "", "/about");
        return;
      }
      const platformIdFromUrl = AppRouting.getPlatformIdFromUrl();
      setCurrentView(platformIdFromUrl ? "games" : "home");
      if (platformIdFromUrl) setSelectedPlatform(platformIdFromUrl);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (options.hasAccessToken || AppRouting.isPublicPath(window.location.pathname)) return;
    setCurrentView("about");
    window.history.replaceState({}, "", "/about");
  }, [currentView, options.hasAccessToken]);

  useEffect(() => {
    if (options.isGuest) return;
    if (currentView !== "collectionShares" || options.authenticatedProfile === "USER") return;
    const isAdmin = options.authenticatedProfile === "ADMIN";
    setCurrentView(isAdmin ? "configuration" : "about");
    window.history.replaceState({}, "", isAdmin ? "/configuration" : "/about");
  }, [currentView, options.authenticatedProfile, options.isGuest]);

  useEffect(() => {
    if (options.isGuest) return;
    if (
      !["adminLibraryImport", "platformImageModeration", "users", "gameDuplicateAdmin"].includes(currentView) ||
      options.authenticatedProfile === "ADMIN"
    ) return;
    setCurrentView("home");
    window.history.replaceState({}, "", "/collection");
  }, [options.authenticatedProfile, currentView, options.isGuest]);

  useEffect(() => {
    if (options.isGuest) return;
    const collectionViews = ["home", "games", "statistics", "wishlist", "addGame", "collectionOnboarding"];
    if (currentView === "gameDetail" && selectedGameSource === "collection" && !options.canUseCollectionViews) {
      const fallbackView = options.authenticatedProfile === "ADMIN" ? "configuration" : "about";
      const fallbackPath = options.authenticatedProfile === "ADMIN" ? "/configuration" : "/about";
      setSelectedGameId("");
      setSelectedGameSource("library");
      setCurrentView(fallbackView);
      window.history.replaceState({}, "", fallbackPath);
      return;
    }
    if (options.canUseCollectionViews || !collectionViews.includes(currentView)) return;
    const fallbackView = options.authenticatedProfile === "ADMIN" ? "configuration" : "about";
    const fallbackPath = options.authenticatedProfile === "ADMIN" ? "/configuration" : "/about";
    setSelectedPlatform("");
    setCurrentView(fallbackView);
    window.history.replaceState({}, "", fallbackPath);
  }, [
    currentView,
    options.authenticatedProfile,
    options.canUseCollectionViews,
    options.isGuest,
    selectedGameSource,
  ]);

  useEffect(() => {
    if (!options.hasAccessToken || currentView !== "home" || window.location.pathname !== "/") return;
    window.history.replaceState({}, "", "/collection");
  }, [currentView, options.hasAccessToken]);

  useEffect(() => {
    if (options.hasAccessToken || currentView !== "about" || AppRouting.isPublicPath(window.location.pathname)) return;
    window.history.replaceState({}, "", "/about");
  }, [currentView, options.hasAccessToken]);

  return {
    currentView,
    setCurrentView,
    selectedPlatform,
    setSelectedPlatform,
    selectedLibraryGamePlatformId,
    selectedLibraryPlatformId,
    selectedGameId,
    selectedGameRegion,
    selectedGameSource,
    goHome: () => {
      if (!options.canViewCollection) {
        openGuestFallback();
        return;
      }
      openView("home", "/collection");
    },
    openVerifiedCollection: () => openView("home", "/collection"),
    openStatistics: () => {
      if (!options.canViewStatistics) {
        openGuestFallback();
        return;
      }
      openView("statistics", "/collection/statistics");
    },
    openAbout: () => openView("about", "/about"),
    openFeedback: () => openView("feedback", "/feedback"),
    openAuth: () => openView("auth", "/auth"),
    openLibrary: () => openView("library", "/bibliotheque"),
    openLibraryPlatforms: () => openView("libraryPlatforms", "/bibliotheque/plateformes"),
    openLibraryStudios: () => openView("libraryStudios", "/bibliotheque/studios"),
    openLibraryGames: () => {
      setSelectedLibraryGamePlatformId("");
      openView("libraryGames", "/bibliotheque/jeux");
    },
    openLibraryGamePlatform: (platformId) => {
      const normalizedPlatformId = String(platformId || "");
      setSelectedLibraryGamePlatformId(normalizedPlatformId);
      updateLibraryGamePlatformUrl(normalizedPlatformId);
    },
    openWishlist: () => {
      if (!options.canViewWishlist) {
        openGuestFallback();
        return;
      }
      openView("wishlist", "/wishlist");
    },
    openAddGamePage,
    openConfiguration: () => {
      if (!options.canAccessConfiguration) {
        openGuestFallback();
        return;
      }
      openView("configuration", "/configuration");
    },
    openCollectionShares: () => {
      if (options.authenticatedProfile !== "USER") {
        openView("about", "/about");
        return;
      }
      openView("collectionShares", "/configuration/partages");
    },
    openAdminLibraryImport: () => openView("adminLibraryImport", "/configuration/import"),
    openPlatformImageModeration: () => openView(
      "platformImageModeration",
      "/configuration/images-plateformes"
    ),
    openUsersPage: () => openView("users", "/users"),
    openCollectionOnboarding: () => {
      if (!options.canViewCollection || options.isGuest) {
        openGuestFallback();
        return;
      }
      openView("collectionOnboarding", "/collection/import");
    },
    openPlatform,
    openLibraryGamePlatform,
    openGameDetail,
    openGameDuplicateAdmin,
    openLibraryPlatformDetail,
  };
}

/**
 * Construit l'URL de detail d'un exemplaire de collection.
 *
 * @param {string|number} gameId - Identifiant du jeu Bibliotheque.
 * @param {string} region - Region de l'exemplaire utilisateur.
 * @returns {string} URL relative du detail collection.
 */
function buildCollectionGameDetailPath(gameId, region) {
  const path = `/collection/jeux/${encodeURIComponent(gameId)}`;
  const normalizedRegion = String(region || "").trim();
  if (!normalizedRegion) {
    return path;
  }
  return `${path}?region=${encodeURIComponent(normalizedRegion)}`;
}

export default useAppNavigation;

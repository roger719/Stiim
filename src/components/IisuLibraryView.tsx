import {
  CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Focusable, GamepadButton, GamepadEvent, Navigation } from "@decky/ui";
import { useSettings } from "../hooks/useSettings";
import { useT } from "../services/i18n";
import { useBackgroundMusic } from "../services/bgmPlayer";
import {
  addSoftwareTile,
  clearPageTiles,
  deletePageAt,
  getEffectivePageCount,
  movePageOrder,
  removeSoftwareTile,
  sanitizeTiles,
  updateFolderTile,
} from "../services/layoutEngine";
import {
  CustomArtEntry,
  GridPresetId,
  IisuThemeId,
  IisuTilePlacement,
  SortMode,
  getGridDims,
  settingsStore,
} from "../services/settings";
import {
  SgdbMediaType,
  batchDownloadMissingSteamGridDbAssets,
  clearSteamGridDbMedia,
  fetchLocalGridArtwork,
} from "../services/steamGridDb";
import {
  IisuGameItem,
  SteamCollectionEntry,
  getAllSoftware,
  getAllSteamCollections,
  installGame,
  launchGame,
  openGameDetails,
} from "../services/steamLibrary";
import {
  SteamUiSound,
  playSteamUiSound,
  useKeepSteamHeaderVisible,
} from "../services/steamSystem";
import { injectIisuStyles } from "../styles/iisuStyles";
import { GameContextMenuModal } from "./GameContextMenuModal";
import { HamburgerMenu, PageMiniTile } from "./HamburgerMenu";
import { SteamGridDBModal } from "./SteamGridDBModal";
import { SteamTextInput } from "./SteamTextInput";
import { TileEditModal } from "./TileEditModal";

type LibraryTabId = "installed" | "favorites" | "nonsteam" | "collections" | "all";

const LIBRARY_TABS: Array<{ id: LibraryTabId; label: string }> = [
  { id: "installed", label: "Installés" },
  { id: "favorites", label: "Favoris" },
  { id: "nonsteam", label: "Non-Steam" },
  { id: "collections", label: "Collections" },
  { id: "all", label: "Tous" },
];

const SORT_CYCLE: SortMode[] = ["recent", "alpha", "playtime"];

const THEME_CYCLE: IisuThemeId[] = [
  "bento-slate",
  "iisu-dark",
  "wiiu-light",
  "iisu-neon",
];

interface IisuLibraryViewProps {
  onTemporaryNative?: () => void;
}

export function IisuLibraryView({ onTemporaryNative }: IisuLibraryViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const firstTileNavRef = useRef<any>(null);
  const tileNavRefsMapRef = useRef<Map<number, any>>(new Map());
  const backPillNavRef = useRef<any>(null);
  const loadMoreNavRef = useRef<any>(null);
  const lastFocusedIndexRef = useRef<number>(0);
  const lastFocusedGameIdRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const tabsTrackRef = useRef<HTMLDivElement>(null);
  const tabElMapRef = useRef<Record<string, HTMLDivElement | null>>({});
  const tabNavInstalledRef = useRef<any>(null);
  const tabNavFavoritesRef = useRef<any>(null);
  const tabNavNonSteamRef = useRef<any>(null);
  const tabNavCollectionsRef = useRef<any>(null);
  const tabNavAllRef = useRef<any>(null);
  const isFocusInTabsRef = useRef(false);
  const keepFocusInTabsRef = useRef(false);
  const bumperTimerRef = useRef<number | null>(null);

  const getTabNavRef = (id: LibraryTabId) => {
    if (id === "installed") return tabNavInstalledRef;
    if (id === "favorites") return tabNavFavoritesRef;
    if (id === "nonsteam") return tabNavNonSteamRef;
    if (id === "collections") return tabNavCollectionsRef;
    return tabNavAllRef;
  };

  const registerTileNavRef = useCallback(
    (idx: number, navRefObj: any | null, prevRefObj?: any) => {
      if (navRefObj) {
        tileNavRefsMapRef.current.set(idx, navRefObj);
        if (idx === 0) firstTileNavRef.current = navRefObj;
      } else {
        if (!prevRefObj || tileNavRefsMapRef.current.get(idx) === prevRefObj) {
          tileNavRefsMapRef.current.delete(idx);
          if (idx === 0) firstTileNavRef.current = null;
        }
      }
    },
    []
  );

  const focusTileAt = useCallback((idx: number): boolean => {
    const refObj = tileNavRefsMapRef.current.get(idx);
    if (refObj?.current?.TakeFocus) {
      refObj.current.TakeFocus();
      return true;
    }
    if (idx === 0 && firstTileNavRef.current?.current?.TakeFocus) {
      firstTileNavRef.current.current.TakeFocus();
      return true;
    }
    return false;
  }, []);

  const settings = useSettings();
  const t = useT();
  const [ownerDoc, setOwnerDoc] = useState<Document | null>(null);

  const [allSoftware, setAllSoftware] = useState<IisuGameItem[]>(() =>
    getAllSoftware()
  );
  const [collections, setCollections] = useState<SteamCollectionEntry[]>(() =>
    getAllSteamCollections()
  );
  const [localGridArt, setLocalGridArt] = useState<
    Record<string, CustomArtEntry>
  >({});
  const fetchedLocalIdsRef = useRef<Set<number>>(new Set());

  const [activeTab, setActiveTab] = useState<LibraryTabId>("installed");
  const [tabDirection, setTabDirection] = useState<"next" | "prev">("next");
  const [bumperPulse, setBumperPulse] = useState<"left" | "right" | null>(null);
  const [tabIndicator, setTabIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });
  const [selectedCollectionId, setSelectedCollectionId] = useState<
    string | null
  >(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [query, setQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(72);

  // Modals (reusing exact Home screen modals for 100% consistent DA)
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [contextGameId, setContextGameId] = useState<number | null>(null);
  const [contextCollectionId, setContextCollectionId] = useState<string | null>(
    null
  );
  const [editingGameId, setEditingGameId] = useState<number | null>(null);
  const [sgdbTarget, setSgdbTarget] = useState<{
    game: IisuGameItem;
    mediaType: SgdbMediaType;
  } | null>(null);
  const [artRefreshTick, setArtRefreshTick] = useState(0);

  // Batch SteamGridDB download state (shared with Paramètres Globaux)
  const [sgdbBatchBusy, setSgdbBatchBusy] = useState(false);
  const [sgdbBatchStatus, setSgdbBatchStatus] = useState<string | null>(null);
  const sgdbBatchSignalRef = useRef<{ cancelled: boolean }>({
    cancelled: false,
  });

  // Inject styles into Big Picture document
  useLayoutEffect(() => {
    const doc = rootRef.current?.ownerDocument ?? null;
    setOwnerDoc(doc);
    injectIisuStyles(doc);
  }, []);

  // Keep SteamOS native top header permanently visible and dark-ink legible on light themes
  const isLightTheme =
    settings.theme === "bento-slate" || settings.theme === "wiiu-light";
  useKeepSteamHeaderVisible(ownerDoc, true, isLightTheme);

  const refreshSoftware = useCallback(() => {
    setAllSoftware(getAllSoftware());
    setCollections(getAllSteamCollections());
  }, []);

  useEffect(() => {
    refreshSoftware();
    const timer = window.setInterval(refreshSoftware, 6000);
    return () => {
      window.clearInterval(timer);
      sgdbBatchSignalRef.current.cancelled = true;
    };
  }, [refreshSoftware]);

  const softwareById = useMemo(() => {
    const map = new Map<number, IisuGameItem>();
    for (const item of allSoftware) map.set(item.appId, item);
    return map;
  }, [allSoftware]);

  const { cols: gridCols, rows: gridRows } = useMemo(
    () => getGridDims(settings.gridPreset),
    [settings.gridPreset]
  );

  const homeTiles = useMemo(
    () => sanitizeTiles(settings.tiles || [], gridCols, gridRows),
    [settings.tiles, gridCols, gridRows]
  );

  const pinnedAppIds = useMemo(() => {
    const set = new Set<number>();
    for (const t of homeTiles) {
      if (t.kind === "app" && typeof t.appId === "number") {
        set.add(t.appId);
      }
    }
    return set;
  }, [homeTiles]);

  const sortMode: SortMode = SORT_CYCLE.includes(settings.sortBy)
    ? settings.sortBy
    : "recent";
  const quickLaunchMode = Boolean(settings.quickLaunchMode);

  // Background music seamlessly active in Library as well
  const handleSelectBgmTrack = useCallback((track: string, label: string) => {
    void settingsStore.update({
      bgmTrack: track,
      bgmTrackLabel: label,
      bgmEnabled: true,
    });
  }, []);

  const isAnyGameRunning = useMemo(
    () => allSoftware.some((g) => g.isRunning),
    [allSoftware]
  );

  useBackgroundMusic({
    enabled: Boolean(settings.bgmEnabled),
    track: settings.bgmTrack || "builtin:wiiu-breeze",
    volume: typeof settings.bgmVolume === "number" ? settings.bgmVolume : 40,
    pauseInGame: settings.bgmPauseInGame !== false,
    shuffle: Boolean(settings.bgmShuffle),
    isGameRunning: isAnyGameRunning,
    onSelectTrack: handleSelectBgmTrack,
  });

  const activeCollection = useMemo(
    () =>
      selectedCollectionId
        ? collections.find((c) => c.id === selectedCollectionId) ?? null
        : null,
    [collections, selectedCollectionId]
  );

  const hiddenAppSet = useMemo(
    () => new Set<number>(settings.hiddenAppIds || []),
    [settings.hiddenAppIds]
  );
  const hiddenCollectionSet = useMemo(
    () => new Set<string>(settings.hiddenCollectionIds || []),
    [settings.hiddenCollectionIds]
  );
  const totalHiddenCount = hiddenAppSet.size + hiddenCollectionSet.size;

  const visibleCollections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return collections.filter((col) => {
      const isHidden = hiddenCollectionSet.has(col.id);
      if (showHidden ? !isHidden : isHidden) return false;
      if (q && !col.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [collections, hiddenCollectionSet, showHidden, query]);

  // Reset pagination & scroll when changing category / collection / query
  useEffect(() => {
    setVisibleLimit(72);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeTab, selectedCollectionId, query, sortMode, showHidden]);

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    // De-duplicate by appId so the counter always matches the rendered tiles
    const seenIds = new Set<number>();
    let list = allSoftware.filter((g) => {
      if (seenIds.has(g.appId)) return false;
      seenIds.add(g.appId);
      return true;
    });

    if (showHidden) {
      list = list.filter((g) => hiddenAppSet.has(g.appId));
    } else {
      list = list.filter((g) => !hiddenAppSet.has(g.appId));
      if (activeTab === "collections" && activeCollection) {
        const colSet = new Set(activeCollection.appIds);
        list = list.filter((g) => colSet.has(g.appId));
      } else if (activeTab === "installed") {
        list = list.filter((g) => g.installed);
      } else if (activeTab === "favorites") {
        list = list.filter((g) => g.isFavorite);
      } else if (activeTab === "nonsteam") {
        list = list.filter((g) => g.isNonSteam);
      }
    }

    if (q) {
      list = list.filter((g) => g.name.toLowerCase().includes(q));
    }

    const sorted = [...list];
    if (sortMode === "alpha") {
      sorted.sort((a, b) => a.sortName.localeCompare(b.sortName));
    } else if (sortMode === "playtime") {
      sorted.sort(
        (a, b) =>
          b.playtimeMinutes - a.playtimeMinutes ||
          a.sortName.localeCompare(b.sortName)
      );
    } else {
      sorted.sort((a, b) => {
        if (b.lastPlayed !== a.lastPlayed) return b.lastPlayed - a.lastPlayed;
        if (a.installed !== b.installed) return a.installed ? -1 : 1;
        return a.sortName.localeCompare(b.sortName);
      });
    }
    return sorted;
  }, [allSoftware, activeTab, activeCollection, query, sortMode, showHidden, hiddenAppSet]);

  const visibleGames = useMemo(
    () => filteredGames.slice(0, visibleLimit),
    [filteredGames, visibleLimit]
  );

  // Reset cached local art lookup when user updates SteamGridDB media
  useEffect(() => {
    fetchedLocalIdsRef.current.clear();
  }, [artRefreshTick]);

  // Incrementally load local SteamGridDB artwork (userdata/*/config/grid/) for visible games
  const visibleIdsKey = useMemo(() => {
    const ids: number[] = [];
    if (activeTab === "collections" && !activeCollection) {
      for (const col of visibleCollections) {
        col.appIds.slice(0, 9).forEach((id) => ids.push(id));
      }
    } else {
      visibleGames.forEach((g) => ids.push(g.appId));
    }
    return Array.from(new Set(ids)).join(",");
  }, [activeTab, activeCollection, visibleCollections, visibleGames]);

  useEffect(() => {
    if (!visibleIdsKey) return;
    const missingIds = visibleIdsKey
      .split(",")
      .map((s) => Number(s))
      .filter((n) => !Number.isNaN(n) && !fetchedLocalIdsRef.current.has(n));

    if (missingIds.length === 0) return;

    let cancelled = false;
    missingIds.forEach((id) => fetchedLocalIdsRef.current.add(id));

    void fetchLocalGridArtwork(missingIds).then((art) => {
      if (!cancelled && art && Object.keys(art).length > 0) {
        setLocalGridArt((prev) => ({ ...prev, ...art }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [visibleIdsKey, artRefreshTick]);

  const anyModalOpen =
    isMenuOpen ||
    contextGameId !== null ||
    contextCollectionId !== null ||
    editingGameId !== null ||
    Boolean(sgdbTarget);

  const prevModalOpenRef = useRef(false);
  useEffect(() => {
    const wasOpen = prevModalOpenRef.current;
    prevModalOpenRef.current = anyModalOpen;
    if (wasOpen && !anyModalOpen) {
      const t = window.setTimeout(() => {
        if (lastFocusedGameIdRef.current !== null) {
          const foundIdx = visibleGames.findIndex(
            (g) => g.appId === lastFocusedGameIdRef.current
          );
          if (foundIdx >= 0 && focusTileAt(foundIdx)) return;
        }
        if (focusTileAt(lastFocusedIndexRef.current)) return;
        if (focusTileAt(0)) return;
        getTabNavRef(activeTab).current?.TakeFocus?.();
      }, 35);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [anyModalOpen, visibleGames, focusTileAt, activeTab]);

  // Auto-focus first tile on mount or tab switch (unless user is navigating inside the tab bar)
  useEffect(() => {
    lastFocusedIndexRef.current = 0;
    lastFocusedGameIdRef.current = null;
    if (anyModalOpen) return;
    const stayInTabs = keepFocusInTabsRef.current;
    keepFocusInTabsRef.current = false;
    if (stayInTabs) {
      isFocusInTabsRef.current = true;
      const t = window.setTimeout(() => {
        getTabNavRef(activeTab).current?.TakeFocus?.();
      }, 35);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      if (focusTileAt(0)) {
        isFocusInTabsRef.current = false;
      } else {
        isFocusInTabsRef.current = true;
        getTabNavRef(activeTab).current?.TakeFocus?.();
      }
    }, 55);
    return () => window.clearTimeout(t);
  }, [activeTab, selectedCollectionId]);

  // Measure active tab position for the smooth sliding indicator pill
  useLayoutEffect(() => {
    const updateIndicator = () => {
      const el = tabElMapRef.current[activeTab];
      if (!el) return;
      const left = el.offsetLeft;
      const width = el.offsetWidth;
      if (width > 0) {
        setTabIndicator((prev) =>
          prev.left === left && prev.width === width && prev.ready
            ? prev
            : { left, width, ready: true }
        );
      }
    };

    updateIndicator();
    const raf = window.requestAnimationFrame(updateIndicator);

    const track = tabsTrackRef.current;
    let ro: ResizeObserver | null = null;
    if (track && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateIndicator);
      ro.observe(track);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (bumperTimerRef.current !== null) {
        window.clearTimeout(bumperTimerRef.current);
      }
    };
  }, []);

  const triggerBumperPulse = useCallback((side: "left" | "right") => {
    if (bumperTimerRef.current !== null) {
      window.clearTimeout(bumperTimerRef.current);
    }
    setBumperPulse(side);
    bumperTimerRef.current = window.setTimeout(() => {
      setBumperPulse(null);
      bumperTimerRef.current = null;
    }, 170);
  }, []);

  const selectTab = useCallback(
    (targetId: LibraryTabId, keepInTabs = false) => {
      if (targetId === activeTab && !selectedCollectionId) return;
      const curIdx = LIBRARY_TABS.findIndex((t) => t.id === activeTab);
      const nextIdx = LIBRARY_TABS.findIndex((t) => t.id === targetId);
      setTabDirection(nextIdx >= curIdx ? "next" : "prev");
      keepFocusInTabsRef.current = keepInTabs;
      playSteamUiSound(SteamUiSound.ChangeTabs);
      setSelectedCollectionId(null);
      setActiveTab(targetId);
    },
    [activeTab, selectedCollectionId]
  );

  const stepTab = useCallback(
    (delta: number) => {
      const idx = LIBRARY_TABS.findIndex((t) => t.id === activeTab);
      const next =
        LIBRARY_TABS[
          (idx + delta + LIBRARY_TABS.length) % LIBRARY_TABS.length
        ];
      setTabDirection(delta >= 0 ? "next" : "prev");
      triggerBumperPulse(delta >= 0 ? "right" : "left");
      keepFocusInTabsRef.current = isFocusInTabsRef.current;
      playSteamUiSound(SteamUiSound.ChangeTabs);
      setSelectedCollectionId(null);
      setActiveTab(next.id);
    },
    [activeTab, triggerBumperPulse]
  );

  const handleCycleSort = useCallback(() => {
    const idx = SORT_CYCLE.indexOf(sortMode);
    const next = SORT_CYCLE[(idx + 1) % SORT_CYCLE.length];
    playSteamUiSound(SteamUiSound.ChangeTabs);
    void settingsStore.update({ sortBy: next });
  }, [sortMode]);

  const handleToggleSearch = useCallback(() => {
    playSteamUiSound(SteamUiSound.DefaultOk);
    setShowSearch((prev) => {
      if (prev) setQuery("");
      return !prev;
    });
  }, []);

  const handleToggleShowHidden = useCallback(() => {
    if (totalHiddenCount === 0 && !showHidden) return;
    playSteamUiSound(SteamUiSound.ChangeTabs);
    setShowHidden((prev) => !prev);
  }, [totalHiddenCount, showHidden]);

  const handleToggleHideGame = useCallback(
    (appId: number) => {
      const current = settings.hiddenAppIds || [];
      const exists = current.includes(appId);
      const next = exists
        ? current.filter((id) => id !== appId)
        : [...current, appId];
      void settingsStore.update({ hiddenAppIds: next });
      if (exists && next.length + hiddenCollectionSet.size === 0) {
        setShowHidden(false);
      }
    },
    [settings.hiddenAppIds, hiddenCollectionSet.size]
  );

  const handleToggleHideCollection = useCallback(
    (collectionId: string) => {
      const current = settings.hiddenCollectionIds || [];
      const exists = current.includes(collectionId);
      const next = exists
        ? current.filter((id) => id !== collectionId)
        : [...current, collectionId];
      void settingsStore.update({ hiddenCollectionIds: next });
      if (exists && next.length + hiddenAppSet.size === 0) {
        setShowHidden(false);
      }
    },
    [settings.hiddenCollectionIds, hiddenAppSet.size]
  );

  const handleOpenOrLaunch = useCallback(
    (game: IisuGameItem) => {
      if (quickLaunchMode && game.installed) {
        playSteamUiSound(SteamUiSound.LaunchGame);
        launchGame(game);
      } else {
        playSteamUiSound(SteamUiSound.IntoGameDetail);
        openGameDetails(game);
      }
    },
    [quickLaunchMode]
  );

  const handleTogglePinToHome = useCallback(
    (appId: number) => {
      if (pinnedAppIds.has(appId)) {
        const next = removeSoftwareTile(homeTiles, appId);
        void settingsStore.saveLayout(next);
      } else {
        const next = addSoftwareTile(
          homeTiles,
          appId,
          { page: 0 },
          gridCols,
          gridRows
        );
        void settingsStore.saveLayout(next);
      }
    },
    [pinnedAppIds, homeTiles, gridCols, gridRows]
  );

  const handleAddAppToFolder = useCallback(
    (folderId: string, appId: number) => {
      const folder = homeTiles.find((t) => t.id === folderId);
      if (!folder || folder.kind !== "folder") return;
      const existing = folder.folderAppIds || [];
      if (existing.includes(appId)) return;
      const next = updateFolderTile(homeTiles, folderId, {
        folderAppIds: [...existing, appId],
      });
      void settingsStore.saveLayout(next);
    },
    [homeTiles]
  );

  const handleRemoveAppFromFolder = useCallback(
    (folderId: string, appId: number) => {
      const folder = homeTiles.find((t) => t.id === folderId);
      if (!folder || folder.kind !== "folder") return;
      const next = updateFolderTile(homeTiles, folderId, {
        folderAppIds: (folder.folderAppIds || []).filter((id) => id !== appId),
      });
      void settingsStore.saveLayout(next);
    },
    [homeTiles]
  );

  const handleBatchDownloadSgdb = useCallback(() => {
    if (sgdbBatchBusy) {
      sgdbBatchSignalRef.current.cancelled = true;
      setSgdbBatchStatus("Arrêt en cours...");
      return;
    }
    const apiKey = (settings.sgdbApiKey || "").trim();
    if (!apiKey) {
      setSgdbBatchStatus(
        "Ajoutez votre clé API SteamGridDB ci-dessous d'abord."
      );
      return;
    }
    if (allSoftware.length === 0) {
      setSgdbBatchStatus("Aucun jeu trouvé dans la bibliothèque.");
      return;
    }

    const signal = { cancelled: false };
    sgdbBatchSignalRef.current = signal;
    setSgdbBatchBusy(true);
    setSgdbBatchStatus(`Analyse de ${allSoftware.length} jeux...`);

    void batchDownloadMissingSteamGridDbAssets(
      allSoftware,
      settings.customArtByAppId || {},
      (p) => {
        if (!signal.cancelled) {
          setSgdbBatchStatus(
            `${p.done}/${p.total} • ${p.currentGame} (${p.downloadedAssets} ajoutés)`
          );
        }
      },
      signal
    ).then((res) => {
      setSgdbBatchBusy(false);
      setArtRefreshTick((n) => n + 1);
      refreshSoftware();
      if (res.error) {
        setSgdbBatchStatus(res.error);
      } else if (signal.cancelled) {
        setSgdbBatchStatus(`Interrompu (${res.downloaded} ajoutés).`);
      } else if (res.downloaded > 0) {
        setSgdbBatchStatus(
          `Terminé : ${res.downloaded} média${
            res.downloaded > 1 ? "s" : ""
          } téléchargé${res.downloaded > 1 ? "s" : ""} !`
        );
      } else {
        setSgdbBatchStatus("Tous les médias disponibles sont déjà à jour.");
      }
    });
  }, [
    sgdbBatchBusy,
    settings.sgdbApiKey,
    settings.customArtByAppId,
    allSoftware,
    refreshSoftware,
  ]);

  const handleRootButtonDown = useCallback(
    (evt: GamepadEvent): boolean => {
      const btn = evt?.detail?.button;
      const isRepeat = Boolean(evt?.detail?.is_repeat);

      if (btn === GamepadButton.SELECT && !isRepeat) {
        if (!anyModalOpen) {
          playSteamUiSound(SteamUiSound.OpenSideMenu);
          setIsMenuOpen(true);
          return true;
        }
        if (isMenuOpen) {
          playSteamUiSound(SteamUiSound.CloseSideMenu);
          setIsMenuOpen(false);
          return true;
        }
      }

      if (anyModalOpen) return false;

      if (btn === GamepadButton.BUMPER_LEFT && !isRepeat) {
        stepTab(-1);
        return true;
      }
      if (btn === GamepadButton.BUMPER_RIGHT && !isRepeat) {
        stepTab(1);
        return true;
      }
      if (btn === GamepadButton.OPTIONS && !isRepeat) {
        handleToggleSearch();
        return true;
      }
      if (btn === GamepadButton.TRIGGER_RIGHT && !isRepeat) {
        if (totalHiddenCount > 0 || showHidden) {
          handleToggleShowHidden();
          return true;
        }
      }
      if (btn === GamepadButton.TRIGGER_LEFT && !isRepeat) {
        handleCycleSort();
        return true;
      }
      return false;
    },
    [
      anyModalOpen,
      isMenuOpen,
      stepTab,
      handleToggleSearch,
      handleToggleShowHidden,
      totalHiddenCount,
      showHidden,
      handleCycleSort,
    ]
  );

  // Synthetic placement for reusing GameContextMenuModal & TileEditModal seamlessly
  const buildVirtualPlacement = (appId: number): IisuTilePlacement => ({
    id: `lib-app-${appId}`,
    kind: "app",
    appId,
    page: 0,
    col: 0,
    row: 0,
    colSpan: 1,
    rowSpan: 2,
  });

  const contextGame =
    contextGameId !== null ? softwareById.get(contextGameId) : undefined;
  const editingGame =
    editingGameId !== null ? softwareById.get(editingGameId) : undefined;

  const totalPages = useMemo(
    () => getEffectivePageCount(homeTiles, settings.pageCount),
    [homeTiles, settings.pageCount]
  );

  const pageTileCounts = useMemo(() => {
    const counts = Array.from({ length: totalPages }, () => 0);
    for (const t of homeTiles) {
      if (t.page >= 0 && t.page < totalPages) counts[t.page] += 1;
    }
    return counts;
  }, [homeTiles, totalPages]);

  const rootStyle: CSSProperties = {
    ["--iisu-top-safe" as string]: `${settings.topSafeArea}px`,
    ["--iisu-radius" as string]: `${settings.tileRadius}px`,
  };

  const showingCollectionsGrid =
    activeTab === "collections" && !activeCollection;

  const pagesPreview = useMemo<PageMiniTile[][]>(() => {
    const pages: PageMiniTile[][] = Array.from({ length: totalPages }, () => []);
    for (const t of homeTiles) {
      if (t.page < 0 || t.page >= totalPages) continue;
      if (t.kind === "app" && typeof t.appId === "number") {
        const g = softwareById.get(t.appId);
        const c = settings.customArtByAppId?.[String(t.appId)];
        const l = localGridArt[String(t.appId)];
        const image =
          c?.square ||
          l?.square ||
          c?.grid ||
          l?.grid ||
          c?.wide ||
          l?.wide ||
          g?.artworkCandidates[0];
        pages[t.page].push({
          id: t.id,
          col: t.col,
          row: t.row,
          colSpan: t.colSpan,
          rowSpan: t.rowSpan,
          kind: "app",
          label: g?.name ?? `Jeu #${t.appId}`,
          initials: g?.initials ?? "APP",
          image,
          accentHue: g?.accentHue,
        });
      } else if (t.kind === "folder") {
        pages[t.page].push({
          id: t.id,
          col: t.col,
          row: t.row,
          colSpan: t.colSpan,
          rowSpan: t.rowSpan,
          kind: "folder",
          label: t.folderName || "Dossier",
          folderColor: t.folderColor,
        });
      } else if (t.kind === "widget") {
        pages[t.page].push({
          id: t.id,
          col: t.col,
          row: t.row,
          colSpan: t.colSpan,
          rowSpan: t.rowSpan,
          kind: "widget",
          label: "Widget",
          widgetType: t.widgetType,
        });
      }
    }
    return pages;
  }, [homeTiles, totalPages, softwareById, settings.customArtByAppId, localGridArt]);

  const gameColCount = settings.gridPreset === "6x3" ? 7 : 6;
  const collectionColCount = 5;
  const colsClass = ` is-cols-${gameColCount}`;

  const handleGridDirection = useCallback(
    (
      evt: GamepadEvent,
      idx: number,
      total: number,
      colCount: number,
      hasLoadMore: boolean
    ): boolean => {
      const btn = evt?.detail?.button;
      if (btn === GamepadButton.DIR_LEFT) {
        const col = idx % colCount;
        if (col > 0) {
          playSteamUiSound(SteamUiSound.BasicNav);
          focusTileAt(idx - 1);
        }
        return true;
      }
      if (btn === GamepadButton.DIR_RIGHT) {
        const col = idx % colCount;
        if (col < colCount - 1 && idx + 1 < total) {
          playSteamUiSound(SteamUiSound.BasicNav);
          focusTileAt(idx + 1);
        }
        return true;
      }
      if (btn === GamepadButton.DIR_UP) {
        playSteamUiSound(SteamUiSound.BasicNav);
        if (idx >= colCount) {
          focusTileAt(idx - colCount);
        } else if (activeCollection && backPillNavRef.current?.TakeFocus) {
          backPillNavRef.current.TakeFocus();
        } else {
          isFocusInTabsRef.current = true;
          getTabNavRef(activeTab).current?.TakeFocus?.();
        }
        return true;
      }
      if (btn === GamepadButton.DIR_DOWN) {
        if (idx + colCount < total) {
          playSteamUiSound(SteamUiSound.BasicNav);
          focusTileAt(idx + colCount);
          return true;
        }
        const curRow = Math.floor(idx / colCount);
        const lastRow = Math.floor((total - 1) / colCount);
        if (curRow < lastRow) {
          playSteamUiSound(SteamUiSound.BasicNav);
          focusTileAt(total - 1);
          return true;
        }
        if (hasLoadMore && loadMoreNavRef.current?.TakeFocus) {
          playSteamUiSound(SteamUiSound.BasicNav);
          loadMoreNavRef.current.TakeFocus();
          return true;
        }
        return true;
      }
      return false;
    },
    [focusTileAt, activeCollection, activeTab]
  );

  return (
    <Focusable
      ref={rootRef}
      className={`iisu-root iisu-library-root iisu-theme-${settings.theme}${
        settings.enableAnimations && settings.enableGlowRing
          ? " glow-animated"
          : ""
      }${settings.showTileBorders ? " with-tile-borders" : ""}`}
      style={rootStyle}
      flow-children="column"
      noFocusRing={true}
      onMenuActionDescription={null}
      onButtonDown={handleRootButtonDown}
      onCancelButton={
        showSearch
          ? () => {
              playSteamUiSound(SteamUiSound.HideModal);
              setShowSearch(false);
              setQuery("");
            }
          : showHidden
          ? () => {
              playSteamUiSound(SteamUiSound.HideModal);
              setShowHidden(false);
            }
          : activeCollection
          ? () => {
              playSteamUiSound(SteamUiSound.HideModal);
              setSelectedCollectionId(null);
            }
          : undefined
      }
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Sleek Floating Top Category & Shortcut Bar (Compact for Steam Deck 826px, Smooth Sliding Tabs) */}
      <div className="bento-lib-topbar">
        <div className="bento-lib-tabs-bar">
          <span
            className={`bento-lib-bumper${
              bumperPulse === "left" ? " is-pulsing" : ""
            }`}
          >
            L1
          </span>

          <Focusable
            ref={tabsTrackRef}
            className="bento-lib-tabs"
            flow-children="row"
            noFocusRing={true}
            {...({ childFocusDisabled: anyModalOpen } as any)}
          >
            {tabIndicator.ready && (
              <div
                className="bento-lib-tab-indicator"
                aria-hidden="true"
                style={{
                  transform: `translate3d(${tabIndicator.left}px, 0, 0)`,
                  width: `${tabIndicator.width}px`,
                  transition: settings.enableAnimations
                    ? "transform 230ms cubic-bezier(0.22, 1, 0.36, 1), width 230ms cubic-bezier(0.22, 1, 0.36, 1)"
                    : "none",
                }}
              />
            )}

            {LIBRARY_TABS.map((tab, tabIdx) => {
              const isActive = activeTab === tab.id;
              return (
                <Focusable
                  key={tab.id}
                  ref={(el: HTMLDivElement | null) => {
                    tabElMapRef.current[tab.id] = el;
                  }}
                  {...({
                    navRef: getTabNavRef(tab.id),
                    preferredFocus: isActive,
                  } as any)}
                  className={`bento-lib-tab${isActive ? " is-active" : ""}`}
                  noFocusRing={true}
                  onFocus={() => {
                    isFocusInTabsRef.current = true;
                    if (tab.id !== activeTab) {
                      selectTab(tab.id, true);
                    }
                  }}
                  onGamepadFocus={() => {
                    isFocusInTabsRef.current = true;
                    if (tab.id !== activeTab) {
                      selectTab(tab.id, true);
                    }
                  }}
                  onGamepadDirection={(evt: GamepadEvent): boolean => {
                    const btn = evt?.detail?.button;
                    if (btn === GamepadButton.DIR_LEFT) {
                      if (tabIdx > 0) {
                        const prevTab = LIBRARY_TABS[tabIdx - 1];
                        isFocusInTabsRef.current = true;
                        selectTab(prevTab.id, true);
                        getTabNavRef(prevTab.id).current?.TakeFocus?.();
                      }
                      return true;
                    }
                    if (btn === GamepadButton.DIR_RIGHT) {
                      if (tabIdx < LIBRARY_TABS.length - 1) {
                        const nextTab = LIBRARY_TABS[tabIdx + 1];
                        isFocusInTabsRef.current = true;
                        selectTab(nextTab.id, true);
                        getTabNavRef(nextTab.id).current?.TakeFocus?.();
                      }
                      return true;
                    }
                    if (btn === GamepadButton.DIR_UP) {
                      return true;
                    }
                    if (btn === GamepadButton.DIR_DOWN) {
                      if (activeCollection && backPillNavRef.current?.TakeFocus) {
                        isFocusInTabsRef.current = false;
                        playSteamUiSound(SteamUiSound.BasicNav);
                        backPillNavRef.current.TakeFocus();
                        return true;
                      }
                      if (focusTileAt(0)) {
                        isFocusInTabsRef.current = false;
                        playSteamUiSound(SteamUiSound.BasicNav);
                      }
                      return true;
                    }
                    return false;
                  }}
                  onActivate={() => {
                    if (tab.id !== activeTab) {
                      selectTab(tab.id, false);
                    } else if (focusTileAt(0)) {
                      isFocusInTabsRef.current = false;
                    }
                  }}
                  onClick={() => selectTab(tab.id, false)}
                >
                  {tab.id === "installed"
                    ? t("Installés", "Installed")
                    : tab.id === "favorites"
                    ? t("Favoris", "Favorites")
                    : tab.id === "nonsteam"
                    ? "Non-Steam"
                    : tab.id === "collections"
                    ? "Collections"
                    : t("Tous", "All")}
                </Focusable>
              );
            })}
          </Focusable>

          <span
            className={`bento-lib-bumper${
              bumperPulse === "right" ? " is-pulsing" : ""
            }`}
          >
            R1
          </span>
        </div>

        <div className="bento-lib-shortcuts">
          <div
            role="button"
            className="bento-lib-shortcut-pill"
            title="Changer le tri (L2)"
            onClick={handleCycleSort}
          >
            <span className="bento-lib-keycap is-wide">L2</span>
            <span className="bento-lib-shortcut-label">
              {sortMode === "recent"
                ? t("Récents", "Recent")
                : sortMode === "alpha"
                ? "A-Z"
                : t("Temps", "Playtime")}
            </span>
          </div>

          {(totalHiddenCount > 0 || showHidden) && (
            <div
              role="button"
              className={`bento-lib-shortcut-pill${
                showHidden ? " is-active" : ""
              }`}
              title="Filtrer : éléments masqués (R2)"
              onClick={handleToggleShowHidden}
            >
              <span className="bento-lib-keycap is-wide">R2</span>
              <svg
                className="bento-lib-search-svg"
                viewBox="0 0 24 24"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
              <span className="bento-lib-shortcut-label">
                {showHidden ? t("Masqués", "Hidden") : `${totalHiddenCount}`}
              </span>
            </div>
          )}

          <div
            role="button"
            className={`bento-lib-shortcut-pill is-icon-only${
              showSearch ? " is-active" : ""
            }`}
            title="Rechercher (Y)"
            onClick={handleToggleSearch}
          >
            <span className="bento-lib-keycap">Y</span>
            <svg
              className="bento-lib-search-svg"
              viewBox="0 0 24 24"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="20" y1="20" x2="16.2" y2="16.2" />
            </svg>
          </div>

          <span className="bento-lib-count-pill">
            {showingCollectionsGrid
              ? `${visibleCollections.length}`
              : `${filteredGames.length}`}
          </span>
        </div>
      </div>

      {/* Active Collection Breadcrumb */}
      {activeCollection && (
        <div className="bento-lib-subbar">
          <Focusable
            {...({ navRef: backPillNavRef } as any)}
            className="bento-lib-back-pill"
            noFocusRing={true}
            onFocus={() => {
              isFocusInTabsRef.current = false;
            }}
            onGamepadFocus={() => {
              isFocusInTabsRef.current = false;
            }}
            onGamepadDirection={(evt: GamepadEvent): boolean => {
              const btn = evt?.detail?.button;
              if (btn === GamepadButton.DIR_UP) {
                isFocusInTabsRef.current = true;
                playSteamUiSound(SteamUiSound.BasicNav);
                getTabNavRef(activeTab).current?.TakeFocus?.();
                return true;
              }
              if (btn === GamepadButton.DIR_DOWN) {
                if (focusTileAt(0)) {
                  playSteamUiSound(SteamUiSound.BasicNav);
                }
                return true;
              }
              return false;
            }}
            onActivate={() => {
              playSteamUiSound(SteamUiSound.HideModal);
              setSelectedCollectionId(null);
            }}
            onClick={() => {
              playSteamUiSound(SteamUiSound.HideModal);
              setSelectedCollectionId(null);
            }}
          >
            ‹ Collections
          </Focusable>
          <span className="bento-lib-collection-title">
            {activeCollection.name}
          </span>
        </div>
      )}

      {/* On-Demand Search Bar (toggled with Y, opens Steam Virtual Keyboard) */}
      {showSearch && (
        <Focusable
          className="bento-lib-searchbar"
          flow-children="row"
          noFocusRing={true}
          {...({ childFocusDisabled: anyModalOpen } as any)}
        >
          <SteamTextInput
            focusOnMount={true}
            placeholder={t(
              "Rechercher un jeu dans la bibliothèque...",
              "Search a game in your library..."
            )}
            value={query}
            onChange={(val) => setQuery(val)}
          />
          {query && (
            <Focusable
              className="bento-lib-clear-btn"
              noFocusRing={true}
              onActivate={() => setQuery("")}
              onClick={() => setQuery("")}
            >
              {t("Effacer", "Clear")}
            </Focusable>
          )}
        </Focusable>
      )}

      {/* Main Scrollable Bento Library Grid with Smooth Directional Tab Animation */}
      <div className="bento-lib-scroll" ref={scrollContainerRef}>
        <div
          key={`${activeTab}-${selectedCollectionId ?? "root"}`}
          className={`bento-lib-stage${
            settings.enableAnimations
              ? tabDirection === "next"
                ? " is-anim-next"
                : " is-anim-prev"
              : ""
          }`}
        >
        {showingCollectionsGrid ? (
          visibleCollections.length === 0 ? (
            <div className="bento-lib-empty">
              {showHidden
                ? t("Aucune collection masquée.", "No hidden collections.")
                : t("Aucune collection Steam trouvée.", "No Steam collections found.")}
            </div>
          ) : (
            <Focusable
              className="bento-lib-collections-grid"
              flow-children="grid"
              noFocusRing={true}
              {...({ childFocusDisabled: anyModalOpen } as any)}
            >
              {visibleCollections.map((col, idx) => (
                <LibraryCollectionTile
                  key={col.id}
                  index={idx}
                  collection={col}
                  isHidden={hiddenCollectionSet.has(col.id)}
                  registerNavRef={registerTileNavRef}
                  softwareById={softwareById}
                  customArtByAppId={settings.customArtByAppId || {}}
                  localGridArt={localGridArt}
                  enableGlowRing={settings.enableGlowRing}
                  onFocus={() => {
                    isFocusInTabsRef.current = false;
                    lastFocusedIndexRef.current = idx;
                    lastFocusedGameIdRef.current = null;
                  }}
                  onGamepadDirection={(evt) =>
                    handleGridDirection(
                      evt,
                      idx,
                      visibleCollections.length,
                      collectionColCount,
                      false
                    )
                  }
                  onSelect={() => {
                    playSteamUiSound(SteamUiSound.DefaultOk);
                    setSelectedCollectionId(col.id);
                  }}
                  onOpenContextMenu={() => {
                    playSteamUiSound(SteamUiSound.ShowModal);
                    setContextCollectionId(col.id);
                  }}
                />
              ))}
            </Focusable>
          )
        ) : visibleGames.length === 0 ? (
          <div className="bento-lib-empty">
            {showHidden
              ? t("Aucun jeu masqué.", "No hidden games.")
              : query
              ? t(
                  `Aucun jeu ne correspond à « ${query} ».`,
                  `No game matches "${query}".`
                )
              : t("Aucun jeu dans cette catégorie.", "No games in this category.")}
          </div>
        ) : (
          <>
            <Focusable
              className={`bento-lib-grid is-portrait${colsClass}`}
              flow-children="grid"
              noFocusRing={true}
              {...({ childFocusDisabled: anyModalOpen } as any)}
            >
              {visibleGames.map((game, idx) => (
                <LibraryGameTile
                  key={game.appId}
                  index={idx}
                  game={game}
                  isHidden={hiddenAppSet.has(game.appId)}
                  registerNavRef={registerTileNavRef}
                  customArt={settings.customArtByAppId?.[String(game.appId)]}
                  localArt={localGridArt[String(game.appId)]}
                  enableGlowRing={settings.enableGlowRing}
                  showCaption={settings.showGameTitlesOnTiles}
                  onFocus={() => {
                    isFocusInTabsRef.current = false;
                    lastFocusedIndexRef.current = idx;
                    lastFocusedGameIdRef.current = game.appId;
                    // Auto-load next chunk smoothly before reaching bottom
                    if (
                      idx >= visibleGames.length - gameColCount * 2 &&
                      visibleLimit < filteredGames.length
                    ) {
                      setVisibleLimit((prev) => prev + 60);
                    }
                  }}
                  onGamepadDirection={(evt) =>
                    handleGridDirection(
                      evt,
                      idx,
                      visibleGames.length,
                      gameColCount,
                      visibleLimit < filteredGames.length
                    )
                  }
                  onActivate={() => handleOpenOrLaunch(game)}
                  onQuickLaunch={() => {
                    if (game.installed) {
                      playSteamUiSound(SteamUiSound.LaunchGame);
                      launchGame(game);
                    } else {
                      playSteamUiSound(SteamUiSound.DefaultOk);
                      installGame(game);
                    }
                  }}
                  onOpenContextMenu={() => {
                    playSteamUiSound(SteamUiSound.ShowModal);
                    setContextGameId(game.appId);
                  }}
                />
              ))}
            </Focusable>

            {visibleLimit < filteredGames.length && (
              <div className="bento-lib-more-wrap">
                <Focusable
                  {...({ navRef: loadMoreNavRef } as any)}
                  className="bento-lib-more-btn"
                  noFocusRing={true}
                  onFocus={() => {
                    isFocusInTabsRef.current = false;
                  }}
                  onGamepadFocus={() => {
                    isFocusInTabsRef.current = false;
                  }}
                  onGamepadDirection={(evt: GamepadEvent): boolean => {
                    if (evt?.detail?.button === GamepadButton.DIR_UP) {
                      const lastIdx = Math.max(0, visibleGames.length - 1);
                      const lastRowStart =
                        Math.floor(lastIdx / gameColCount) * gameColCount;
                      const mid = Math.min(
                        lastIdx,
                        lastRowStart + Math.floor(gameColCount / 2)
                      );
                      playSteamUiSound(SteamUiSound.BasicNav);
                      focusTileAt(mid);
                      return true;
                    }
                    return false;
                  }}
                  onActivate={() => setVisibleLimit((prev) => prev + 72)}
                  onClick={() => setVisibleLimit((prev) => prev + 72)}
                >
                  {t("Charger plus", "Load More")} ({visibleGames.length} /{" "}
                  {filteredGames.length})
                </Focusable>
              </div>
            )}
          </>
        )}
        </div>
      </div>

      {/* Global Settings Menu (opened with − button, synced with Home screen) */}
      <HamburgerMenu
        isOpen={isMenuOpen}
        isEditMode={false}
        selectedCount={homeTiles.length}
        currentPage={0}
        pageCount={totalPages}
        pageTileCounts={pageTileCounts}
        gridPreset={settings.gridPreset === "6x3" ? "6x3" : "5x3"}
        theme={settings.theme}
        showTileBorders={settings.showTileBorders}
        showTitles={settings.showGameTitlesOnTiles}
        tileRadius={settings.tileRadius}
        enableGlowRing={settings.enableGlowRing}
        enableAnimations={settings.enableAnimations}
        loopPages={settings.loopPages !== false}
        quickLaunchMode={quickLaunchMode}
        bgmEnabled={Boolean(settings.bgmEnabled)}
        bgmTrack={settings.bgmTrack || "builtin:wiiu-breeze"}
        bgmTrackLabel={settings.bgmTrackLabel || "Brise Console"}
        bgmVolume={
          typeof settings.bgmVolume === "number" ? settings.bgmVolume : 40
        }
        bgmPauseInGame={settings.bgmPauseInGame !== false}
        bgmShuffle={Boolean(settings.bgmShuffle)}
        bgmFavoriteTracks={settings.bgmFavoriteTracks || []}
        sgdbApiKey={settings.sgdbApiKey || ""}
        sgdbBatchBusy={sgdbBatchBusy}
        sgdbBatchStatus={sgdbBatchStatus}
        hasNativeFallback={Boolean(onTemporaryNative)}
        pagesPreview={pagesPreview}
        onClose={() => {
          playSteamUiSound(SteamUiSound.CloseSideMenu);
          setIsMenuOpen(false);
        }}
        onOpenPicker={() => {
          Navigation.Navigate("/library/home");
        }}
        onToggleEditMode={() => {
          Navigation.Navigate("/library/home");
        }}
        onToggleGridPreset={() => {
          const nextPreset: GridPresetId =
            settings.gridPreset === "6x3" ? "5x3" : "6x3";
          playSteamUiSound(SteamUiSound.ChangeTabs);
          void settingsStore.update({ gridPreset: nextPreset });
        }}
        onSelectPage={() => {
          Navigation.Navigate("/library/home");
        }}
        onAddPage={() => {
          void settingsStore.update({ pageCount: totalPages + 1 });
        }}
        onMovePage={(from, to) => {
          const next = movePageOrder(homeTiles, from, to);
          void settingsStore.saveLayout(next, totalPages);
        }}
        onClearPage={(targetPage) => {
          const next = clearPageTiles(homeTiles, targetPage);
          void settingsStore.saveLayout(next, totalPages);
        }}
        onDeletePageAt={(targetPage) => {
          if (totalPages <= 1) return;
          const res = deletePageAt(homeTiles, targetPage, totalPages);
          void settingsStore.saveLayout(res.tiles, res.pageCount);
        }}
        onToggleLoopPages={() => {
          const nextVal = settings.loopPages === false;
          playSteamUiSound(
            nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff
          );
          void settingsStore.update({ loopPages: nextVal });
        }}
        onToggleQuickLaunch={() => {
          const nextVal = !settings.quickLaunchMode;
          playSteamUiSound(
            nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff
          );
          void settingsStore.update({ quickLaunchMode: nextVal });
        }}
        onToggleBgmEnabled={() => {
          const nextVal = !settings.bgmEnabled;
          playSteamUiSound(
            nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff
          );
          void settingsStore.update({ bgmEnabled: nextVal });
        }}
        onChangeBgmVolume={(vol) => {
          void settingsStore.update({
            bgmVolume: Math.max(0, Math.min(100, Math.round(vol))),
          });
        }}
        onToggleBgmPauseInGame={() => {
          const nextVal = settings.bgmPauseInGame === false;
          playSteamUiSound(
            nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff
          );
          void settingsStore.update({ bgmPauseInGame: nextVal });
        }}
        onToggleBgmShuffle={() => {
          const nextVal = !settings.bgmShuffle;
          playSteamUiSound(
            nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff
          );
          void settingsStore.update({ bgmShuffle: nextVal });
        }}
        onToggleBgmFavorite={(trackId) => {
          const current = settings.bgmFavoriteTracks || [];
          const exists = current.includes(trackId);
          const next = exists
            ? current.filter((id) => id !== trackId)
            : [...current, trackId];
          playSteamUiSound(
            exists ? SteamUiSound.ToggleOff : SteamUiSound.ToggleOn
          );
          void settingsStore.update({ bgmFavoriteTracks: next });
        }}
        onSelectBgmTrack={handleSelectBgmTrack}
        onSaveSgdbApiKey={(key) => {
          void settingsStore.update({ sgdbApiKey: key });
        }}
        onBatchDownloadSgdb={handleBatchDownloadSgdb}
        onCycleTheme={() => {
          const idx = THEME_CYCLE.indexOf(settings.theme);
          const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
          playSteamUiSound(SteamUiSound.ChangeTabs);
          void settingsStore.update({ theme: next });
        }}
        onToggleTileBorders={() => {
          const nextVal = !settings.showTileBorders;
          playSteamUiSound(
            nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff
          );
          void settingsStore.update({ showTileBorders: nextVal });
        }}
        onToggleTitles={() => {
          const nextVal = !settings.showGameTitlesOnTiles;
          playSteamUiSound(
            nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff
          );
          void settingsStore.update({ showGameTitlesOnTiles: nextVal });
        }}
        onCycleTileRadius={() => {
          const radii = [8, 12, 16, 20];
          const idx = radii.indexOf(settings.tileRadius);
          const next = radii[(idx + 1) % radii.length];
          playSteamUiSound(SteamUiSound.SliderUp);
          void settingsStore.update({ tileRadius: next });
        }}
        onToggleGlowRing={() => {
          const nextVal = !settings.enableGlowRing;
          playSteamUiSound(
            nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff
          );
          void settingsStore.update({ enableGlowRing: nextVal });
        }}
        onToggleAnimations={() => {
          const nextVal = !settings.enableAnimations;
          playSteamUiSound(
            nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff
          );
          void settingsStore.update({ enableAnimations: nextVal });
        }}
        onSwitchToNative={onTemporaryNative}
      />

      {/* Rounded iiSU Game Context Menu (+ button on any library game) */}
      <GameContextMenuModal
        placement={
          contextGameId !== null ? buildVirtualPlacement(contextGameId) : null
        }
        game={contextGame}
        allFolders={homeTiles.filter((t) => t.kind === "folder")}
        maxCols={gridCols}
        maxRows={gridRows}
        isLibraryMode={true}
        isPinnedToHome={
          contextGameId !== null ? pinnedAppIds.has(contextGameId) : false
        }
        isHiddenInLibrary={
          contextGameId !== null ? hiddenAppSet.has(contextGameId) : false
        }
        onTogglePinToHome={handleTogglePinToHome}
        onToggleHideInLibrary={handleToggleHideGame}
        onRefreshLibrary={refreshSoftware}
        onOpenManageMedia={(p) => {
          if (p.appId !== undefined) {
            const g = softwareById.get(p.appId);
            if (g) {
              setSgdbTarget({ game: g, mediaType: "grid" });
            } else {
              setEditingGameId(p.appId);
            }
          }
        }}
        onResizeTile={() => {}}
        onStartMoveTile={() => {}}
        onActivateTile={(_, g) => {
          if (g) handleOpenOrLaunch(g);
        }}
        onAddAppToFolder={handleAddAppToFolder}
        onRemoveAppFromFolder={handleRemoveAppFromFolder}
        onRemoveTile={() => {}}
        onOpenLauncherMenu={() => setIsMenuOpen(true)}
        onClose={() => {
          playSteamUiSound(SteamUiSound.HideModal);
          setContextGameId(null);
        }}
      />

      {/* Collection Context Menu (+ button on any collection tile) */}
      {contextCollectionId !== null && (() => {
        const col = collections.find((c) => c.id === contextCollectionId);
        if (!col) return null;
        const isColHidden = hiddenCollectionSet.has(col.id);
        return (
          <div
            className="bento-overlay-backdrop is-center"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                playSteamUiSound(SteamUiSound.HideModal);
                setContextCollectionId(null);
              }
            }}
          >
            <Focusable
              className="bento-iisu-popup is-compact-col-menu"
              flow-children="column"
              noFocusRing={true}
              onCancelButton={() => {
                playSteamUiSound(SteamUiSound.HideModal);
                setContextCollectionId(null);
              }}
              onButtonDown={(evt: GamepadEvent): boolean => {
                if (
                  evt?.detail?.button === GamepadButton.START &&
                  !evt?.detail?.is_repeat
                ) {
                  playSteamUiSound(SteamUiSound.HideModal);
                  setContextCollectionId(null);
                  return true;
                }
                return false;
              }}
              {...({ retainFocus: true } as any)}
            >
              <div className="bento-iisu-popup-header">
                <span className="bento-iisu-popup-title">{col.name}</span>
              </div>
              <div className="bento-iisu-list">
                <Focusable
                  {...({ autoFocus: true } as any)}
                  className="bento-iisu-row"
                  noFocusRing={true}
                  onActivate={() => {
                    playSteamUiSound(SteamUiSound.DefaultOk);
                    setContextCollectionId(null);
                    setSelectedCollectionId(col.id);
                  }}
                  onClick={() => {
                    playSteamUiSound(SteamUiSound.DefaultOk);
                    setContextCollectionId(null);
                    setSelectedCollectionId(col.id);
                  }}
                >
                  <span className="bento-iisu-row-text">
                    <span className="bento-iisu-row-title">
                      {t("Ouvrir la collection", "Open Collection")}
                    </span>
                    <span className="bento-iisu-row-sub">
                      {col.appIds.length}{" "}
                      {t(
                        `jeu${col.appIds.length > 1 ? "x" : ""}`,
                        `game${col.appIds.length > 1 ? "s" : ""}`
                      )}
                    </span>
                  </span>
                </Focusable>

                <Focusable
                  className="bento-iisu-row"
                  noFocusRing={true}
                  onActivate={() => {
                    playSteamUiSound(
                      isColHidden
                        ? SteamUiSound.ToggleOn
                        : SteamUiSound.ToggleOff
                    );
                    handleToggleHideCollection(col.id);
                    setContextCollectionId(null);
                  }}
                  onClick={() => {
                    playSteamUiSound(
                      isColHidden
                        ? SteamUiSound.ToggleOn
                        : SteamUiSound.ToggleOff
                    );
                    handleToggleHideCollection(col.id);
                    setContextCollectionId(null);
                  }}
                >
                  <span className="bento-iisu-row-text">
                    <span className="bento-iisu-row-title">
                      {isColHidden
                        ? t("Réafficher la collection", "Unhide Collection")
                        : t("Masquer la collection", "Hide Collection")}
                    </span>
                  </span>
                </Focusable>
              </div>
            </Focusable>
          </div>
        );
      })()}

      {/* SteamGridDB Media Hub (Square, Grid, Hero, Logo, Icône) */}
      <TileEditModal
        placement={
          editingGameId !== null ? buildVirtualPlacement(editingGameId) : null
        }
        game={editingGame}
        customArt={
          editingGameId !== null
            ? settings.customArtByAppId?.[String(editingGameId)]
            : undefined
        }
        localArt={
          editingGameId !== null
            ? localGridArt[String(editingGameId)]
            : undefined
        }
        isSubModalOpen={Boolean(sgdbTarget)}
        apiKey={settings.sgdbApiKey || ""}
        onStartMove={() => {}}
        onOpenSgdb={(g, mediaType) => setSgdbTarget({ game: g, mediaType })}
        onResetMedia={(appId, mediaType) => {
          void clearSteamGridDbMedia(appId, mediaType).then(() => {
            setArtRefreshTick((n) => n + 1);
            refreshSoftware();
          });
        }}
        onMediaChanged={() => {
          setArtRefreshTick((n) => n + 1);
          refreshSoftware();
        }}
        onClose={() => setEditingGameId(null)}
      />

      {/* SteamGridDB 5-Media Browser (Square, Grid, Icône, Hero, Logo + R2 logo anchor + Y search) */}
      <SteamGridDBModal
        key={
          sgdbTarget
            ? `${sgdbTarget.game.appId}-${sgdbTarget.mediaType}`
            : "lib-sgdb-closed"
        }
        isOpen={Boolean(sgdbTarget)}
        game={sgdbTarget?.game ?? null}
        initialMediaType={sgdbTarget?.mediaType ?? "grid"}
        apiKey={settings.sgdbApiKey || ""}
        customArt={
          sgdbTarget
            ? settings.customArtByAppId?.[String(sgdbTarget.game.appId)]
            : undefined
        }
        onMediaChanged={() => {
          setArtRefreshTick((n) => n + 1);
          refreshSoftware();
        }}
        onClose={() => setSgdbTarget(null)}
      />
    </Focusable>
  );
}

interface LibraryGameTileProps {
  index: number;
  game: IisuGameItem;
  isHidden?: boolean;
  registerNavRef: (idx: number, navRefObj: any | null, prevRefObj?: any) => void;
  customArt?: CustomArtEntry;
  localArt?: CustomArtEntry;
  enableGlowRing: boolean;
  showCaption: boolean;
  onFocus: () => void;
  onGamepadDirection: (evt: GamepadEvent) => boolean;
  onActivate: () => void;
  onQuickLaunch: () => void;
  onOpenContextMenu: () => void;
}

function LibraryGameTile({
  index,
  game,
  isHidden = false,
  registerNavRef,
  customArt,
  localArt,
  enableGlowRing,
  showCaption,
  onFocus,
  onGamepadDirection,
  onActivate,
  onQuickLaunch,
  onOpenContextMenu,
}: LibraryGameTileProps) {
  const t = useT();
  const [hasFocus, setHasFocus] = useState(false);
  const localNavRef = useRef<any>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerNavRef(index, localNavRef);
    return () => registerNavRef(index, null, localNavRef);
  }, [index, registerNavRef]);

  const handleTileFocus = () => {
    setHasFocus(true);
    try {
      wrapRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch {
      // ignore
    }
    onFocus();
  };

  const candidates = useMemo(() => {
    const list: string[] = [];
    const push = (u?: string) => {
      if (u && !list.includes(u)) list.push(u);
    };
    push(customArt?.grid);
    push(localArt?.grid);
    game.artworkCandidates.forEach(push);
    push(customArt?.square);
    push(localArt?.square);
    push(customArt?.wide);
    push(localArt?.wide);
    return list;
  }, [game, customArt, localArt]);

  const candidatesKey = candidates.join("|");
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    setImgIdx(0);
  }, [candidatesKey]);

  const currentSrc = imgIdx < candidates.length ? candidates[imgIdx] : undefined;
  const fallbackBg = `linear-gradient(135deg, hsl(${game.accentHue}, 62%, 44%) 0%, hsl(${
    (game.accentHue + 42) % 360
  }, 58%, 26%) 100%)`;

  return (
    <div
      ref={wrapRef}
      className={`bento-lib-tile-wrap${hasFocus ? " is-focused" : ""}`}
    >
      <Focusable
        {...({ navRef: localNavRef } as any)}
        className={`iisu-tile-focusable bento-lib-tile${
          hasFocus ? " is-focused" : ""
        }`}
        focusClassName="is-focused"
        noFocusRing={true}
        onFocus={handleTileFocus}
        onBlur={() => setHasFocus(false)}
        onGamepadFocus={handleTileFocus}
        onGamepadBlur={() => setHasFocus(false)}
        onGamepadDirection={onGamepadDirection}
        onActivate={onActivate}
        onClick={onActivate}
        onSecondaryButton={onQuickLaunch}
        onMenuButton={(evt?: GamepadEvent) => {
          evt?.stopPropagation?.();
          onOpenContextMenu();
        }}
        onButtonDown={(evt: GamepadEvent): boolean => {
          if (
            evt?.detail?.button === GamepadButton.START &&
            !evt?.detail?.is_repeat
          ) {
            evt?.stopPropagation?.();
            onOpenContextMenu();
            return true;
          }
          return false;
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onOpenContextMenu();
        }}
        onOKActionDescription={t("Sélectionner", "Select")}
        onSecondaryActionDescription={null}
        onMenuActionDescription={null}
      >
        {enableGlowRing && <div className="iisu-tile-ring" />}

        <div className={`iisu-tile-card${isHidden ? " is-lib-hidden" : ""}`}>
          {currentSrc ? (
            <img
              className={`iisu-tile-img${
                !game.installed ? " is-uninstalled" : ""
              }`}
              src={currentSrc}
              alt={game.name}
              loading="lazy"
              draggable={false}
              onError={() => setImgIdx((prev) => prev + 1)}
            />
          ) : (
            <div className="iisu-tile-fallback" style={{ background: fallbackBg }}>
              <span className="iisu-tile-initials">{game.initials}</span>
              <span className="iisu-tile-fallback-name">{game.name}</span>
            </div>
          )}

          <div className="iisu-tile-gloss" />

          {game.isRunning && (
            <div className="iisu-tile-badges">
              <span className="iisu-badge-pill iisu-badge-running">
                <span className="iisu-running-dot" />
                {t("EN COURS", "RUNNING")}
              </span>
            </div>
          )}

          {isHidden && (
            <div className="iisu-tile-badges">
              <span className="iisu-badge-pill bento-lib-hidden-badge">
                {t("MASQUÉ", "HIDDEN")}
              </span>
            </div>
          )}

          {showCaption && <div className="iisu-tile-caption">{game.name}</div>}
        </div>
      </Focusable>
    </div>
  );
}

const STEAM_COL_GRADIENTS = [
  "linear-gradient(155deg, rgba(66, 48, 92, 0.72) 0%, rgba(128, 66, 78, 0.62) 55%, rgba(214, 128, 64, 0.72) 100%)",
  "linear-gradient(155deg, rgba(34, 52, 96, 0.76) 0%, rgba(44, 88, 128, 0.64) 55%, rgba(62, 168, 178, 0.7) 100%)",
  "linear-gradient(155deg, rgba(58, 42, 82, 0.76) 0%, rgba(114, 56, 118, 0.64) 55%, rgba(196, 92, 134, 0.7) 100%)",
  "linear-gradient(155deg, rgba(28, 66, 68, 0.76) 0%, rgba(44, 108, 96, 0.64) 55%, rgba(122, 172, 108, 0.7) 100%)",
  "linear-gradient(155deg, rgba(48, 56, 74, 0.78) 0%, rgba(92, 86, 98, 0.66) 55%, rgba(186, 148, 86, 0.72) 100%)",
  "linear-gradient(155deg, rgba(78, 38, 58, 0.76) 0%, rgba(142, 62, 74, 0.64) 55%, rgba(224, 118, 92, 0.7) 100%)",
];

function getCollectionGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return STEAM_COL_GRADIENTS[Math.abs(hash) % STEAM_COL_GRADIENTS.length];
}

interface LibraryCollectionTileProps {
  index: number;
  collection: SteamCollectionEntry;
  isHidden?: boolean;
  registerNavRef: (idx: number, navRefObj: any | null, prevRefObj?: any) => void;
  softwareById: Map<number, IisuGameItem>;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
  enableGlowRing: boolean;
  onFocus: () => void;
  onGamepadDirection: (evt: GamepadEvent) => boolean;
  onSelect: () => void;
  onOpenContextMenu: () => void;
}

function LibraryCollectionTile({
  index,
  collection,
  isHidden = false,
  registerNavRef,
  softwareById,
  customArtByAppId,
  localGridArt,
  enableGlowRing,
  onFocus,
  onGamepadDirection,
  onSelect,
  onOpenContextMenu,
}: LibraryCollectionTileProps) {
  const [hasFocus, setHasFocus] = useState(false);
  const localNavRef = useRef<any>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerNavRef(index, localNavRef);
    return () => registerNavRef(index, null, localNavRef);
  }, [index, registerNavRef]);

  const handleTileFocus = () => {
    setHasFocus(true);
    try {
      wrapRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch {
      // ignore
    }
    onFocus();
  };

  const mosaicCovers = useMemo(() => {
    const found: string[] = [];
    for (const aid of collection.appIds) {
      if (found.length >= 9) break;
      const c = customArtByAppId[String(aid)];
      const l = localGridArt[String(aid)];
      const g = softwareById.get(aid);
      const src =
        c?.grid ||
        l?.grid ||
        g?.artworkCandidates[0] ||
        c?.square ||
        l?.square;
      if (src && !found.includes(src)) {
        found.push(src);
      }
    }
    if (found.length === 0) return [];
    const filled: string[] = [];
    for (let i = 0; i < 9; i += 1) {
      filled.push(found[i % found.length]);
    }
    return filled;
  }, [collection.appIds, customArtByAppId, localGridArt, softwareById]);

  const tintGradient = useMemo(
    () => getCollectionGradient(collection.name),
    [collection.name]
  );

  return (
    <div
      ref={wrapRef}
      className={`bento-lib-tile-wrap${hasFocus ? " is-focused" : ""}`}
    >
      <Focusable
        {...({ navRef: localNavRef } as any)}
        className={`iisu-tile-focusable bento-lib-tile${
          hasFocus ? " is-focused" : ""
        }`}
        focusClassName="is-focused"
        noFocusRing={true}
        onFocus={handleTileFocus}
        onBlur={() => setHasFocus(false)}
        onGamepadFocus={handleTileFocus}
        onGamepadBlur={() => setHasFocus(false)}
        onGamepadDirection={onGamepadDirection}
        onActivate={onSelect}
        onClick={onSelect}
        onMenuButton={(evt?: GamepadEvent) => {
          evt?.stopPropagation?.();
          onOpenContextMenu();
        }}
        onButtonDown={(evt: GamepadEvent): boolean => {
          if (
            evt?.detail?.button === GamepadButton.START &&
            !evt?.detail?.is_repeat
          ) {
            evt?.stopPropagation?.();
            onOpenContextMenu();
            return true;
          }
          return false;
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onOpenContextMenu();
        }}
      >
        {enableGlowRing && <div className="iisu-tile-ring" />}

        <div className={`iisu-tile-card${isHidden ? " is-lib-hidden" : ""}`}>
          <div className="bento-steam-col-card">
            {mosaicCovers.length > 0 && (
              <div className="bento-steam-col-mosaic" aria-hidden="true">
                {mosaicCovers.map((src, i) => (
                  <div key={`${collection.id}-m-${i}`} className="bento-steam-col-cell">
                    <img
                      src={src}
                      alt=""
                      className="bento-steam-col-img"
                      loading="lazy"
                      draggable={false}
                    />
                  </div>
                ))}
              </div>
            )}

            <div
              className="bento-steam-col-tint"
              style={{ background: tintGradient }}
              aria-hidden="true"
            />
            <div className="bento-steam-col-vignette" aria-hidden="true" />

            <div className="bento-steam-col-overlay">
              <span className="bento-steam-col-name">{collection.name}</span>
              <span className="bento-steam-col-count">
                ( {collection.appIds.length} )
              </span>
            </div>

            {isHidden && (
              <div className="iisu-tile-badges">
                <span className="iisu-badge-pill bento-lib-hidden-badge">
                  MASQUÉE
                </span>
              </div>
            )}
          </div>
        </div>
      </Focusable>
    </div>
  );
}

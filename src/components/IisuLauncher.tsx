import {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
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
  GridRect,
  NavDir,
  NavGridItem,
  addFolderTile,
  addSoftwareTile,
  addWidgetTile,
  clearPageTiles,
  cycleTileSize,
  deletePageAt,
  findGeometricNeighbor,
  getEffectivePageCount,
  getOccupiedCellSet,
  movePageOrder,
  moveTile,
  removeSoftwareTile,
  removeTileById,
  resizeTile,
  sanitizeTiles,
  updateFolderTile,
  updateWidgetText,
} from "../services/layoutEngine";
import {
  CustomArtEntry,
  GridPresetId,
  IisuThemeId,
  IisuTilePlacement,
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
  SteamUiSound,
  playSteamUiSound,
  useKeepSteamHeaderVisible,
} from "../services/steamSystem";
import {
  IisuGameItem,
  getAllSoftware,
  installGame,
  launchGame,
  openGameDetails,
} from "../services/steamLibrary";
import { injectIisuStyles } from "../styles/iisuStyles";
import { AchievementsModal } from "./AchievementsModal";
import { pickRandomInstalledGame } from "./BentoWidgetContent";
import { EmptySlotMenuModal, EmptySlotTarget } from "./EmptySlotMenuModal";
import { FolderModal } from "./FolderModal";
import { GameContextMenuModal } from "./GameContextMenuModal";
import { HamburgerMenu, MenuPreviewTile, PageMiniTile } from "./HamburgerMenu";
import { IisuTile } from "./IisuTile";
import { ImageWidgetModal } from "./ImageWidgetModal";
import { RecentGamesModal } from "./RecentGamesModal";
import { SoftwarePickerModal } from "./SoftwarePickerModal";
import { SteamGridDBModal } from "./SteamGridDBModal";
import { SteamTextInput } from "./SteamTextInput";
import { TileEditModal } from "./TileEditModal";
import { WidgetDefinition, WidgetPickerModal } from "./WidgetPickerModal";

export type IisuViewMode = "home" | "library";

interface IisuLauncherProps {
  mode: IisuViewMode;
  onTemporaryNative?: () => void;
}

interface PointerInteraction {
  kind: "move" | "resize";
  tileId: string;
  startX: number;
  startY: number;
  origin: IisuTilePlacement;
  preview: GridRect;
  activated: boolean;
}

const THEME_CYCLE: IisuThemeId[] = [
  "bento-slate",
  "iisu-dark",
  "wiiu-light",
  "iisu-neon",
];

interface TileFocusTarget {
  el: HTMLDivElement | null;
  navNode?: any;
}

function focusTarget(target?: TileFocusTarget | null): boolean {
  if (!target) return false;
  try {
    if (target.navNode && typeof target.navNode.TakeFocus === "function") {
      target.navNode.TakeFocus(0);
      return true;
    }
    if (target.navNode && typeof target.navNode.BTakeFocus === "function") {
      target.navNode.BTakeFocus(0, 0);
      return true;
    }
  } catch {
    // fallback
  }
  const el = target.el;
  if (!el) return false;
  try {
    const navNode =
      (el as any).__navNode ??
      (el as any).m_NavNode ??
      (el as any)._navNode;
    if (navNode && typeof navNode.BTakeFocus === "function") {
      navNode.BTakeFocus(0, 0);
      return true;
    }
    el.focus({ preventScroll: true });
    return true;
  } catch {
    try {
      el.focus();
      return true;
    } catch {
      return false;
    }
  }
}

export function IisuLauncher({ onTemporaryNative }: IisuLauncherProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const editToolbarRef = useRef<HTMLDivElement>(null);
  const editToolbarFirstNavRef = useRef<any>(null);
  const tileTargetMapRef = useRef<Map<string, TileFocusTarget>>(new Map());
  const lastFocusedTileIdRef = useRef<string | null>(null);
  const pendingFocusRef = useRef<
    { type: "tile"; id: string } | { type: "edge"; side: "left" | "right" } | null
  >(null);
  const hasAutoFocusedRef = useRef(false);

  const settings = useSettings();

  const [allSoftware, setAllSoftware] = useState<IisuGameItem[]>(() =>
    getAllSoftware()
  );
  const [localGridArt, setLocalGridArt] = useState<
    Record<string, CustomArtEntry>
  >({});

  const [page, setPage] = useState(0);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerFolderId, setPickerFolderId] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<
    { page: number; col?: number; row?: number } | undefined
  >(undefined);

  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [isWidgetPickerOpen, setIsWidgetPickerOpen] = useState(false);
  const [widgetTarget, setWidgetTarget] = useState<EmptySlotTarget | undefined>(
    undefined
  );
  const [emptySlotTarget, setEmptySlotTarget] = useState<EmptySlotTarget | null>(
    null
  );
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const [isRecentGamesOpen, setIsRecentGamesOpen] = useState(false);
  const [sgdbBatchBusy, setSgdbBatchBusy] = useState(false);
  const [sgdbBatchStatus, setSgdbBatchStatus] = useState<string | null>(null);
  const sgdbBatchSignalRef = useRef<{ cancelled: boolean }>({
    cancelled: false,
  });
  const [contextMenuTileId, setContextMenuTileId] = useState<string | null>(
    null
  );
  const [editingTileId, setEditingTileId] = useState<string | null>(null);
  const [sgdbTarget, setSgdbTarget] = useState<{
    game: IisuGameItem;
    mediaType: SgdbMediaType;
  } | null>(null);
  const [artRefreshTick, setArtRefreshTick] = useState(0);
  const [editingNoteWidgetId, setEditingNoteWidgetId] = useState<string | null>(
    null
  );
  const [noteDraft, setNoteDraft] = useState("");
  const [editingImageWidgetId, setEditingImageWidgetId] = useState<
    string | null
  >(null);

  const [isEditMode, setIsEditMode] = useState(false);
  const [movingTileId, setMovingTileId] = useState<string | null>(null);
  const [moveSnapshot, setMoveSnapshot] = useState<IisuTilePlacement[] | null>(
    null
  );
  const [dragEdgeHint, setDragEdgeHint] = useState<"left" | "right" | null>(
    null
  );
  const edgeFlipTimerRef = useRef<number | null>(null);
  const edgeFlipDirRef = useRef<"left" | "right" | null>(null);
  const pointerOpRef = useRef<PointerInteraction | null>(null);
  const tilesRef = useRef<IisuTilePlacement[]>([]);
  const pageRef = useRef(0);
  const totalPagesRef = useRef(1);
  const gridColsRef = useRef(5);
  const gridRowsRef = useRef(3);
  const [pointerOp, setPointerOp] = useState<PointerInteraction | null>(null);

  const [ownerDoc, setOwnerDoc] = useState<Document | null>(null);
  const t = useT();

  // Inject CSS into the actual Big Picture popup document
  useLayoutEffect(() => {
    const doc = rootRef.current?.ownerDocument ?? null;
    setOwnerDoc(doc);
    injectIisuStyles(doc);
  }, []);

  // Keep SteamOS's native top header permanently visible while launcher is mounted,
  // and switch its icons/text to dark ink on light themes so it stays crisp and readable
  const isLightTheme =
    settings.theme === "bento-slate" || settings.theme === "wiiu-light";
  useKeepSteamHeaderVisible(ownerDoc, !isEditMode, isLightTheme);

  useEffect(() => {
    return () => {
      sgdbBatchSignalRef.current.cancelled = true;
    };
  }, []);

  // Refresh Steam software catalog periodically
  const refreshSoftware = useCallback(() => {
    setAllSoftware(getAllSoftware());
  }, []);

  useEffect(() => {
    refreshSoftware();
    const timer = window.setInterval(refreshSoftware, 5000);
    return () => window.clearInterval(timer);
  }, [refreshSoftware]);

  const softwareById = useMemo(() => {
    const map = new Map<number, IisuGameItem>();
    for (const item of allSoftware) {
      map.set(item.appId, item);
    }
    return map;
  }, [allSoftware]);

  const { cols: gridCols, rows: gridRows } = useMemo(
    () => getGridDims(settings.gridPreset),
    [settings.gridPreset]
  );

  const tiles = useMemo(
    () => sanitizeTiles(settings.tiles || [], gridCols, gridRows),
    [settings.tiles, gridCols, gridRows]
  );

  // Auto-load local SteamGridDB custom artwork from userdata/*/config/grid/
  const referencedAppIdsKey = useMemo(() => {
    const ids = new Set<number>();
    for (const t of tiles) {
      if (t.kind === "app" && typeof t.appId === "number") {
        ids.add(t.appId);
      } else if (t.kind === "folder" && Array.isArray(t.folderAppIds)) {
        t.folderAppIds.forEach((aid) => ids.add(aid));
      }
    }
    const recent = [...allSoftware]
      .filter((g) => g.lastPlayed > 0)
      .sort((a, b) => b.lastPlayed - a.lastPlayed)[0];
    if (recent) ids.add(recent.appId);
    return Array.from(ids).sort((a, b) => a - b).join(",");
  }, [tiles, allSoftware]);

  useEffect(() => {
    if (!referencedAppIdsKey) return;
    let cancelled = false;
    const ids = referencedAppIdsKey
      .split(",")
      .map((s) => Number(s))
      .filter((n) => !Number.isNaN(n));
    void fetchLocalGridArtwork(ids).then((art) => {
      if (!cancelled) {
        setLocalGridArt(art);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [referencedAppIdsKey, artRefreshTick]);

  const selectedRootAppIds = useMemo(() => {
    const set = new Set<number>();
    for (const t of tiles) {
      if (t.kind === "app" && typeof t.appId === "number") {
        set.add(t.appId);
      }
    }
    return set;
  }, [tiles]);

  const activeFolder = useMemo(
    () =>
      openFolderId
        ? tiles.find((t) => t.id === openFolderId && t.kind === "folder") ?? null
        : null,
    [tiles, openFolderId]
  );

  const pickerFolder = useMemo(
    () =>
      pickerFolderId
        ? tiles.find((t) => t.id === pickerFolderId && t.kind === "folder") ??
          null
        : null,
    [tiles, pickerFolderId]
  );

  const pickerSelectedIds = useMemo(() => {
    if (pickerFolder) {
      return new Set<number>(pickerFolder.folderAppIds || []);
    }
    return selectedRootAppIds;
  }, [pickerFolder, selectedRootAppIds]);

  const totalPages = useMemo(
    () => getEffectivePageCount(tiles, settings.pageCount),
    [tiles, settings.pageCount]
  );

  useEffect(() => {
    if (page >= totalPages) {
      setPage(Math.max(0, totalPages - 1));
    }
  }, [page, totalPages]);

  const pageTiles = useMemo(
    () =>
      tiles
        .filter((t) => t.page === page)
        .sort((a, b) => a.row - b.row || a.col - b.col),
    [tiles, page]
  );

  const tilesByPage = useMemo(() => {
    const pages: IisuTilePlacement[][] = Array.from(
      { length: totalPages },
      () => []
    );
    for (const t of tiles) {
      if (t.page >= 0 && t.page < totalPages) {
        pages[t.page].push(t);
      }
    }
    for (const arr of pages) {
      arr.sort((a, b) => a.row - b.row || a.col - b.col);
    }
    return pages;
  }, [tiles, totalPages]);

  const emptyCellsByPage = useMemo(() => {
    return Array.from({ length: totalPages }, (_, pIdx) => {
      const occupied = getOccupiedCellSet(tiles, pIdx);
      const list: Array<NavGridItem & { page: number }> = [];
      for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridCols; c++) {
          if (!occupied.has(`${c},${r}`)) {
            list.push({
              id: `empty-${pIdx}-${c}-${r}`,
              page: pIdx,
              col: c,
              row: r,
              colSpan: 1,
              rowSpan: 1,
            });
          }
        }
      }
      return list;
    });
  }, [tiles, totalPages, gridCols, gridRows]);

  const pageNavItems = useMemo<NavGridItem[]>(() => {
    const empties = emptyCellsByPage[page] ?? [];
    return [...pageTiles, ...empties];
  }, [pageTiles, emptyCellsByPage, page]);

  const registerTileTarget = useCallback(
    (tileId: string, el: HTMLDivElement | null, navNodeOrPrevEl?: any) => {
      if (el) {
        tileTargetMapRef.current.set(tileId, { el, navNode: navNodeOrPrevEl });
      } else {
        const existing = tileTargetMapRef.current.get(tileId);
        // Only delete if this unmount matches the currently registered element
        // (avoids deleting a newly mounted tile on another slide during cross-page move)
        if (!existing || !navNodeOrPrevEl || existing.el === navNodeOrPrevEl) {
          tileTargetMapRef.current.delete(tileId);
        }
      }
    },
    []
  );

  const anyModalOpen =
    isPickerOpen ||
    isMenuOpen ||
    Boolean(openFolderId) ||
    isWidgetPickerOpen ||
    Boolean(emptySlotTarget) ||
    isAchievementsOpen ||
    isRecentGamesOpen ||
    Boolean(contextMenuTileId) ||
    Boolean(editingTileId) ||
    Boolean(sgdbTarget) ||
    Boolean(editingNoteWidgetId) ||
    Boolean(editingImageWidgetId);

  const prevModalOpenRef = useRef(false);

  // Restore focus cleanly to the last focused tile whenever all modals close
  useEffect(() => {
    const wasOpen = prevModalOpenRef.current;
    prevModalOpenRef.current = anyModalOpen;
    if (wasOpen && !anyModalOpen) {
      const targetId =
        lastFocusedTileIdRef.current ??
        pageTiles[0]?.id ??
        pageNavItems[0]?.id;
      if (targetId) {
        const t = window.setTimeout(() => {
          focusTarget(tileTargetMapRef.current.get(targetId));
        }, 30);
        return () => window.clearTimeout(t);
      }
    }
    return undefined;
  }, [anyModalOpen, pageTiles, pageNavItems]);

  // Auto-focus the first tile (or first empty square) on initial load so stick works immediately
  useEffect(() => {
    if (hasAutoFocusedRef.current || pageNavItems.length === 0) return;
    hasAutoFocusedRef.current = true;
    const firstId = pageTiles[0]?.id ?? pageNavItems[0]?.id;
    const raf = window.requestAnimationFrame(() => {
      if (firstId) focusTarget(tileTargetMapRef.current.get(firstId));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pageTiles, pageNavItems]);

  // Restore focus cleanly after page turns or moving tiles across pages
  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;

    const doFocus = () => {
      if (pending.type === "tile") {
        focusTarget(tileTargetMapRef.current.get(pending.id));
      } else if (pageNavItems.length > 0) {
        const sorted =
          pending.side === "left"
            ? [...pageNavItems].sort((a, b) => a.col - b.col || a.row - b.row)
            : [...pageNavItems].sort(
                (a, b) =>
                  b.col + b.colSpan - (a.col + a.colSpan) || a.row - b.row
              );
        focusTarget(tileTargetMapRef.current.get(sorted[0].id));
      }
    };

    const raf = window.requestAnimationFrame(doFocus);
    const t = window.setTimeout(doFocus, 75);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [page, pageNavItems]);

  const persistTiles = useCallback(
    (nextTiles: IisuTilePlacement[], explicitPageCount?: number) => {
      void settingsStore.saveLayout(nextTiles, explicitPageCount);
    },
    []
  );

  const goToPage = useCallback(
    (target: number) => {
      if (totalPages <= 1) return;
      const clamped = ((target % totalPages) + totalPages) % totalPages;
      if (clamped === page) return;
      playSteamUiSound(SteamUiSound.PagedNavigation);
      setPage(clamped);
    },
    [page, totalPages]
  );

  const loopPages = settings.loopPages !== false;

  const handleNextPage = useCallback(
    (focusEdge = false) => {
      if (totalPages <= 1) {
        playSteamUiSound(SteamUiSound.FailedNav);
        return;
      }
      if (!loopPages && page >= totalPages - 1) {
        playSteamUiSound(SteamUiSound.FailedNav);
        return;
      }
      if (focusEdge) {
        pendingFocusRef.current = { type: "edge", side: "left" };
      }
      playSteamUiSound(SteamUiSound.PagedNavigation);
      setPage((prev) =>
        loopPages ? (prev + 1) % totalPages : Math.min(totalPages - 1, prev + 1)
      );
    },
    [totalPages, loopPages, page]
  );

  const handlePrevPage = useCallback(
    (focusEdge = false) => {
      if (totalPages <= 1) {
        playSteamUiSound(SteamUiSound.FailedNav);
        return;
      }
      if (!loopPages && page <= 0) {
        playSteamUiSound(SteamUiSound.FailedNav);
        return;
      }
      if (focusEdge) {
        pendingFocusRef.current = { type: "edge", side: "right" };
      }
      playSteamUiSound(SteamUiSound.PagedNavigation);
      setPage((prev) =>
        loopPages ? (prev - 1 + totalPages) % totalPages : Math.max(0, prev - 1)
      );
    },
    [totalPages, loopPages, page]
  );

  const handleOpenOptionsMenu = useCallback(() => {
    setIsMenuOpen((prev) => {
      playSteamUiSound(
        prev ? SteamUiSound.CloseSideMenu : SteamUiSound.OpenSideMenu
      );
      return !prev;
    });
  }, []);

  const handleRootButtonDown = useCallback(
    (evt: GamepadEvent): boolean => {
      if (
        evt?.detail?.button === GamepadButton.SELECT &&
        !evt?.detail?.is_repeat
      ) {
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
      return false;
    },
    [anyModalOpen, isMenuOpen]
  );

  // Explicit geometric stick / D-pad navigation between Bento tiles and transparent empty squares
  const lastHorizMoveRef = useRef<{
    fromId: string;
    toId: string;
    dir: "left" | "right";
  } | null>(null);

  const handleNavigateDirection = useCallback(
    (fromTileId: string, dir: NavDir): boolean => {
      if (dir === "left" || dir === "right") {
        const last = lastHorizMoveRef.current;
        const isReverse =
          last &&
          last.toId === fromTileId &&
          ((last.dir === "right" && dir === "left") ||
            (last.dir === "left" && dir === "right"));
        if (
          isReverse &&
          pageNavItems.some((item) => item.id === last.fromId)
        ) {
          const rememberedTarget = tileTargetMapRef.current.get(last.fromId);
          if (focusTarget(rememberedTarget)) {
            lastHorizMoveRef.current = {
              fromId: fromTileId,
              toId: last.fromId,
              dir,
            };
            playSteamUiSound(SteamUiSound.BasicNav);
            return true;
          }
        }
      } else {
        lastHorizMoveRef.current = null;
      }

      const neighbor = findGeometricNeighbor(pageNavItems, fromTileId, dir);
      if (neighbor) {
        const target = tileTargetMapRef.current.get(neighbor.id);
        if (focusTarget(target)) {
          if (dir === "left" || dir === "right") {
            lastHorizMoveRef.current = {
              fromId: fromTileId,
              toId: neighbor.id,
              dir,
            };
          }
          playSteamUiSound(SteamUiSound.BasicNav);
          return true;
        }
      }

      if (dir === "right" && totalPages > 1) {
        lastHorizMoveRef.current = null;
        handleNextPage(true);
        return true;
      }
      if (dir === "left" && totalPages > 1) {
        lastHorizMoveRef.current = null;
        handlePrevPage(true);
        return true;
      }

      if (dir === "up" && isEditMode && editToolbarRef.current) {
        const firstBtn = editToolbarRef.current.querySelector(
          ".bento-edit-btn"
        ) as HTMLDivElement | null;
        if (
          focusTarget({ el: firstBtn, navNode: editToolbarFirstNavRef.current })
        ) {
          playSteamUiSound(SteamUiSound.BasicNav);
          return true;
        }
      }

      return false;
    },
    [pageNavItems, totalPages, handleNextPage, handlePrevPage, isEditMode]
  );

  // Keyboard shortcuts for desktop Big Picture / testing
  useEffect(() => {
    const anyModalOpen =
      isPickerOpen ||
      isMenuOpen ||
      Boolean(openFolderId) ||
      isWidgetPickerOpen ||
      Boolean(emptySlotTarget) ||
      isAchievementsOpen ||
      isRecentGamesOpen ||
      Boolean(contextMenuTileId) ||
      Boolean(editingTileId) ||
      Boolean(sgdbTarget) ||
      Boolean(editingNoteWidgetId) ||
      Boolean(editingImageWidgetId);

    const onKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen) {
        if (e.key === "Escape") {
          setIsPickerOpen(false);
          setPickerFolderId(null);
          setIsMenuOpen(false);
          setOpenFolderId(null);
          setIsWidgetPickerOpen(false);
          setEmptySlotTarget(null);
          setIsAchievementsOpen(false);
          setIsRecentGamesOpen(false);
          setContextMenuTileId(null);
          setEditingTileId(null);
          setSgdbTarget(null);
          setEditingNoteWidgetId(null);
          setEditingImageWidgetId(null);
        }
        return;
      }
      if (e.key === "PageDown" || e.key === "]") {
        handleNextPage();
      } else if (e.key === "PageUp" || e.key === "[") {
        handlePrevPage();
      } else if (e.key === "m" || e.key === "M") {
        setIsMenuOpen(true);
      } else if (e.key === "Escape" && isEditMode) {
        setMovingTileId(null);
        setMoveSnapshot(null);
        setIsEditMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleNextPage,
    handlePrevPage,
    isEditMode,
    isMenuOpen,
    isPickerOpen,
    openFolderId,
    isWidgetPickerOpen,
    emptySlotTarget,
    isAchievementsOpen,
    isRecentGamesOpen,
    contextMenuTileId,
    editingTileId,
    sgdbTarget,
    editingNoteWidgetId,
    editingImageWidgetId,
  ]);

  // Keep latest values in refs for smooth cross-page pointer dragging without listener churn
  pointerOpRef.current = pointerOp;
  tilesRef.current = tiles;
  pageRef.current = page;
  totalPagesRef.current = totalPages;
  gridColsRef.current = gridCols;
  gridRowsRef.current = gridRows;

  const isPointerActive = Boolean(pointerOp);

  // Pointer drag-to-move (including smartphone-style edge page flips) and drag-to-resize
  useEffect(() => {
    if (!isPointerActive) return;

    const ownerWin = rootRef.current?.ownerDocument?.defaultView ?? window;

    const clearEdgeFlip = () => {
      if (edgeFlipTimerRef.current !== null) {
        window.clearTimeout(edgeFlipTimerRef.current);
        edgeFlipTimerRef.current = null;
      }
      edgeFlipDirRef.current = null;
      setDragEdgeHint(null);
    };

    const computePreview = (
      clientX: number,
      clientY: number,
      op: PointerInteraction
    ): GridRect => {
      const gridEl = gridRef.current;
      if (!gridEl) return op.preview;
      const rect = gridEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return op.preview;

      const cols = gridColsRef.current;
      const rows = gridRowsRef.current;
      const cellW = rect.width / cols;
      const cellH = rect.height / rows;

      if (op.kind === "move") {
        const rawCol = Math.floor(
          (clientX - rect.left) / cellW - (op.origin.colSpan - 1) / 2
        );
        const rawRow = Math.floor(
          (clientY - rect.top) / cellH - (op.origin.rowSpan - 1) / 2
        );
        const col = Math.max(0, Math.min(cols - op.origin.colSpan, rawCol));
        const row = Math.max(0, Math.min(rows - op.origin.rowSpan, rawRow));
        return {
          col,
          row,
          colSpan: op.origin.colSpan,
          rowSpan: op.origin.rowSpan,
        };
      }

      const tileLeft = rect.left + op.origin.col * cellW;
      const tileTop = rect.top + op.origin.row * cellH;
      const rawColSpan = Math.round((clientX - tileLeft) / cellW);
      const rawRowSpan = Math.round((clientY - tileTop) / cellH);
      const colSpan = Math.max(1, Math.min(cols - op.origin.col, rawColSpan));
      const rowSpan = Math.max(1, Math.min(rows - op.origin.row, rawRowSpan));
      return {
        col: op.origin.col,
        row: op.origin.row,
        colSpan,
        rowSpan,
      };
    };

    const handlePointerMove = (evt: PointerEvent) => {
      const currentOp = pointerOpRef.current;
      if (!currentOp) return;

      const dist = Math.hypot(
        evt.clientX - currentOp.startX,
        evt.clientY - currentOp.startY
      );
      const activated =
        currentOp.activated || currentOp.kind === "resize" || dist > 8;
      if (!activated) return;

      const nextPreview = computePreview(evt.clientX, evt.clientY, currentOp);
      setPointerOp((prev) =>
        prev
          ? {
              ...prev,
              activated: true,
              preview: nextPreview,
            }
          : null
      );

      // Smartphone-style edge hover to flip pages while dragging a tile
      if (currentOp.kind === "move") {
        const winW = ownerWin.innerWidth || 1280;
        const edgeMargin = 56;
        let edgeDir: "left" | "right" | null = null;
        if (evt.clientX <= edgeMargin && pageRef.current > 0) {
          edgeDir = "left";
        } else if (evt.clientX >= winW - edgeMargin) {
          edgeDir = "right";
        }

        if (edgeDir !== edgeFlipDirRef.current) {
          clearEdgeFlip();
          if (edgeDir) {
            edgeFlipDirRef.current = edgeDir;
            setDragEdgeHint(edgeDir);
            const chosenDir = edgeDir;
            edgeFlipTimerRef.current = window.setTimeout(() => {
              edgeFlipTimerRef.current = null;
              edgeFlipDirRef.current = null;
              setDragEdgeHint(null);

              const liveOp = pointerOpRef.current;
              if (!liveOp || liveOp.kind !== "move") return;
              const curPage = pageRef.current;
              const cols = gridColsRef.current;
              const rows = gridRowsRef.current;
              const targetPage =
                chosenDir === "left" ? Math.max(0, curPage - 1) : curPage + 1;
              if (targetPage === curPage) return;

              const entryCol =
                chosenDir === "left" ? cols - liveOp.origin.colSpan : 0;
              const nextTiles = moveTile(
                tilesRef.current,
                liveOp.tileId,
                targetPage,
                entryCol,
                liveOp.preview.row,
                cols,
                rows
              );
              const nextCount = Math.max(totalPagesRef.current, targetPage + 1);
              persistTiles(nextTiles, nextCount);
              setPage(targetPage);
              setPointerOp((prev) =>
                prev
                  ? {
                      ...prev,
                      origin: {
                        ...prev.origin,
                        page: targetPage,
                        col: entryCol,
                        row: prev.preview.row,
                      },
                      preview: {
                        ...prev.preview,
                        col: entryCol,
                      },
                    }
                  : null
              );
            }, 380);
          }
        }
      }
    };

    const handlePointerUp = (evt: PointerEvent) => {
      clearEdgeFlip();
      const prev = pointerOpRef.current;
      if (!prev) return;
      const endedMove = prev.kind === "move";
      const cols = gridColsRef.current;
      const rows = gridRowsRef.current;
      if (prev.activated) {
        const finalRect = computePreview(evt.clientX, evt.clientY, prev);
        if (prev.kind === "move") {
          const next = moveTile(
            tilesRef.current,
            prev.tileId,
            pageRef.current,
            finalRect.col,
            finalRect.row,
            cols,
            rows
          );
          persistTiles(next, Math.max(totalPagesRef.current, pageRef.current + 1));
        } else {
          const next = resizeTile(
            tilesRef.current,
            prev.tileId,
            finalRect.colSpan,
            finalRect.rowSpan,
            cols,
            rows
          );
          persistTiles(next);
        }
      }
      setPointerOp(null);
      if (endedMove) {
        setMovingTileId(null);
        setMoveSnapshot(null);
      }
    };

    ownerWin.addEventListener("pointermove", handlePointerMove);
    ownerWin.addEventListener("pointerup", handlePointerUp);
    ownerWin.addEventListener("pointercancel", handlePointerUp);

    return () => {
      clearEdgeFlip();
      ownerWin.removeEventListener("pointermove", handlePointerMove);
      ownerWin.removeEventListener("pointerup", handlePointerUp);
      ownerWin.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isPointerActive, persistTiles]);

  const handleStartPointerMove = useCallback(
    (
      e: ReactPointerEvent<HTMLDivElement>,
      placement: IisuTilePlacement,
      immediate = false
    ) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      setPointerOp({
        kind: "move",
        tileId: placement.id,
        startX: e.clientX,
        startY: e.clientY,
        origin: placement,
        preview: {
          col: placement.col,
          row: placement.row,
          colSpan: placement.colSpan,
          rowSpan: placement.rowSpan,
        },
        activated: immediate,
      });
    },
    []
  );

  const handleStartPointerResize = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, placement: IisuTilePlacement) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      setPointerOp({
        kind: "resize",
        tileId: placement.id,
        startX: e.clientX,
        startY: e.clientY,
        origin: placement,
        preview: {
          col: placement.col,
          row: placement.row,
          colSpan: placement.colSpan,
          rowSpan: placement.rowSpan,
        },
        activated: true,
      });
    },
    []
  );

  const handleToggleSoftware = useCallback(
    (appId: number) => {
      if (pickerFolder) {
        const currentIds = pickerFolder.folderAppIds || [];
        const nextIds = currentIds.includes(appId)
          ? currentIds.filter((id) => id !== appId)
          : [...currentIds, appId];
        const next = updateFolderTile(tiles, pickerFolder.id, {
          folderAppIds: nextIds,
        });
        persistTiles(next);
        return;
      }

      if (selectedRootAppIds.has(appId)) {
        const next = removeSoftwareTile(tiles, appId);
        persistTiles(next);
      } else {
        const next = addSoftwareTile(
          tiles,
          appId,
          pickerTarget ?? { page },
          gridCols,
          gridRows
        );
        if (pickerTarget?.col !== undefined) {
          setPickerTarget({ page: pickerTarget.page });
        }
        persistTiles(next);
      }
    },
    [
      pickerFolder,
      selectedRootAppIds,
      tiles,
      pickerTarget,
      page,
      persistTiles,
      gridCols,
      gridRows,
    ]
  );

  const handleCreateFolder = useCallback(
    (targetSlot?: EmptySlotTarget) => {
      const folderNum = tiles.filter((t) => t.kind === "folder").length + 1;
      const { tiles: next, folderId } = addFolderTile(
        tiles,
        `Dossier ${folderNum}`,
        "#38b6ff",
        [],
        targetSlot?.page ?? page,
        gridCols,
        gridRows,
        targetSlot
      );
      const created = next.find((t) => t.id === folderId);
      persistTiles(next);
      if (created) {
        setPage(created.page);
      }
      playSteamUiSound(SteamUiSound.ShowModal);
      setOpenFolderId(folderId);
    },
    [tiles, page, persistTiles, gridCols, gridRows]
  );

  const handleUpdateFolder = useCallback(
    (
      folderId: string,
      updates: { folderName?: string; folderColor?: string }
    ) => {
      const next = updateFolderTile(tiles, folderId, updates);
      persistTiles(next);
    },
    [tiles, persistTiles]
  );

  const handleAddAppToFolder = useCallback(
    (folderId: string, appId: number) => {
      const folder = tiles.find((t) => t.id === folderId);
      if (!folder || folder.kind !== "folder") return;
      const existing = folder.folderAppIds || [];
      if (existing.includes(appId)) return;
      const next = updateFolderTile(tiles, folderId, {
        folderAppIds: [...existing, appId],
      });
      persistTiles(next);
    },
    [tiles, persistTiles]
  );

  const handleRemoveAppFromFolder = useCallback(
    (folderId: string, appId: number) => {
      const folder = tiles.find((t) => t.id === folderId);
      if (!folder || folder.kind !== "folder") return;
      const next = updateFolderTile(tiles, folderId, {
        folderAppIds: (folder.folderAppIds || []).filter((id) => id !== appId),
      });
      persistTiles(next);
    },
    [tiles, persistTiles]
  );

  const handleAddWidget = useCallback(
    (def: WidgetDefinition) => {
      const { tiles: next, widgetId } = addWidgetTile(
        tiles,
        def.type,
        def.defaultColSpan,
        def.defaultRowSpan,
        widgetTarget?.page ?? page,
        "",
        gridCols,
        gridRows,
        widgetTarget
      );
      const created = next.find((t) => t.id === widgetId);
      persistTiles(next);
      setWidgetTarget(undefined);
      if (created) {
        setPage(created.page);
      }
      if (def.type === "image") {
        setEditingImageWidgetId(widgetId);
      }
    },
    [tiles, page, widgetTarget, persistTiles, gridCols, gridRows]
  );

  const quickLaunchMode = Boolean(settings.quickLaunchMode);

  const openOrLaunchGame = useCallback(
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

  const handleActivateTile = useCallback(
    (placement: IisuTilePlacement, game?: IisuGameItem) => {
      if (placement.kind === "folder") {
        playSteamUiSound(SteamUiSound.ShowModal);
        setOpenFolderId(placement.id);
        return;
      }
      if (placement.kind === "widget") {
        if (placement.widgetType === "recent") {
          const recent =
            [...allSoftware]
              .filter((g) => g.lastPlayed > 0)
              .sort((a, b) => b.lastPlayed - a.lastPlayed)[0] ??
            allSoftware.find((g) => g.installed);
          if (recent) {
            playSteamUiSound(SteamUiSound.LaunchGame);
            launchGame(recent);
          }
        } else if (placement.widgetType === "random") {
          const picked = pickRandomInstalledGame(allSoftware, placement.id);
          if (picked) {
            openOrLaunchGame(picked);
          }
        } else if (placement.widgetType === "mostplayed") {
          const top = [...allSoftware]
            .filter((g) => (g.playtimeMinutes || 0) > 0)
            .sort((a, b) => b.playtimeMinutes - a.playtimeMinutes)[0];
          if (top) {
            openOrLaunchGame(top);
          }
        } else if (placement.widgetType === "recent_strip") {
          playSteamUiSound(SteamUiSound.ShowModal);
          setIsRecentGamesOpen(true);
        } else if (placement.widgetType === "downloads") {
          playSteamUiSound(SteamUiSound.DefaultOk);
          try {
            Navigation.Navigate("/downloads");
          } catch {
            // ignore
          }
        } else if (placement.widgetType === "achievements") {
          playSteamUiSound(SteamUiSound.ShowModal);
          setIsAchievementsOpen(true);
        } else if (placement.widgetType === "note") {
          playSteamUiSound(SteamUiSound.ShowModal);
          setNoteDraft(placement.widgetText || "");
          setEditingNoteWidgetId(placement.id);
        } else if (placement.widgetType === "image") {
          playSteamUiSound(SteamUiSound.ShowModal);
          setEditingImageWidgetId(placement.id);
        }
        return;
      }
      if (game) {
        openOrLaunchGame(game);
      }
    },
    [allSoftware, openOrLaunchGame]
  );

  const handleClearAllSoftware = useCallback(() => {
    if (pickerFolder) {
      const next = updateFolderTile(tiles, pickerFolder.id, {
        folderAppIds: [],
      });
      persistTiles(next);
      return;
    }
    persistTiles([], 1);
    setPage(0);
    setMovingTileId(null);
  }, [pickerFolder, tiles, persistTiles]);

  const handleAddPage = useCallback(() => {
    const nextCount = totalPages + 1;
    void settingsStore.update({ pageCount: nextCount });
    setPage(nextCount - 1);
  }, [totalPages]);

  const handleDeletePageAt = useCallback(
    (targetPage: number) => {
      if (totalPages <= 1) return;
      const { tiles: remaining, pageCount: nextCount } = deletePageAt(
        tiles,
        targetPage,
        totalPages
      );
      persistTiles(remaining, nextCount);
      setPage((prev) => {
        if (prev > targetPage) return prev - 1;
        return Math.max(0, Math.min(prev, nextCount - 1));
      });
    },
    [totalPages, tiles, persistTiles]
  );

  const handleDeleteCurrentPage = useCallback(() => {
    handleDeletePageAt(page);
  }, [handleDeletePageAt, page]);

  const handleMovePage = useCallback(
    (fromPage: number, toPage: number) => {
      if (
        fromPage === toPage ||
        fromPage < 0 ||
        toPage < 0 ||
        fromPage >= totalPages ||
        toPage >= totalPages
      ) {
        return;
      }
      const next = movePageOrder(tiles, fromPage, toPage);
      persistTiles(next, totalPages);
      setPage(toPage);
    },
    [tiles, totalPages, persistTiles]
  );

  const handleClearPage = useCallback(
    (targetPage: number) => {
      const next = clearPageTiles(tiles, targetPage);
      persistTiles(next, totalPages);
    },
    [tiles, totalPages, persistTiles]
  );

  const handleToggleLoopPages = useCallback(() => {
    const nextVal = settings.loopPages === false;
    playSteamUiSound(nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff);
    void settingsStore.update({
      loopPages: nextVal,
    });
  }, [settings.loopPages]);

  const handleToggleQuickLaunch = useCallback(() => {
    const nextVal = !settings.quickLaunchMode;
    playSteamUiSound(nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff);
    void settingsStore.update({
      quickLaunchMode: nextVal,
    });
  }, [settings.quickLaunchMode]);

  const handleToggleBgmEnabled = useCallback(() => {
    const nextVal = !settings.bgmEnabled;
    playSteamUiSound(nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff);
    void settingsStore.update({ bgmEnabled: nextVal });
  }, [settings.bgmEnabled]);

  const handleChangeBgmVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    void settingsStore.update({ bgmVolume: clamped });
  }, []);

  const handleToggleBgmPauseInGame = useCallback(() => {
    const nextVal = settings.bgmPauseInGame === false;
    playSteamUiSound(nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff);
    void settingsStore.update({ bgmPauseInGame: nextVal });
  }, [settings.bgmPauseInGame]);

  const handleToggleBgmShuffle = useCallback(() => {
    const nextVal = !settings.bgmShuffle;
    playSteamUiSound(nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff);
    void settingsStore.update({ bgmShuffle: nextVal });
  }, [settings.bgmShuffle]);

  const handleToggleBgmFavorite = useCallback(
    (trackId: string) => {
      const current = settings.bgmFavoriteTracks || [];
      const exists = current.includes(trackId);
      const next = exists
        ? current.filter((id) => id !== trackId)
        : [...current, trackId];
      playSteamUiSound(exists ? SteamUiSound.ToggleOff : SteamUiSound.ToggleOn);
      void settingsStore.update({ bgmFavoriteTracks: next });
    },
    [settings.bgmFavoriteTracks]
  );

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

  const handleSaveSgdbApiKey = useCallback((key: string) => {
    void settingsStore.update({ sgdbApiKey: key });
  }, []);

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
        setSgdbBatchStatus(
          `Interrompu (${res.downloaded} média${
            res.downloaded > 1 ? "s" : ""
          } ajouté${res.downloaded > 1 ? "s" : ""}).`
        );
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

  const handleToggleEditMode = useCallback(() => {
    setIsEditMode((prev) => {
      playSteamUiSound(prev ? SteamUiSound.ToggleOff : SteamUiSound.ToggleOn);
      if (prev) {
        setMovingTileId(null);
        setMoveSnapshot(null);
      }
      return !prev;
    });
  }, []);

  const handleToggleMoveTile = useCallback(
    (tileId: string) => {
      if (movingTileId === tileId) {
        playSteamUiSound(SteamUiSound.ToggleOff);
        setMovingTileId(null);
        setMoveSnapshot(null);
      } else {
        playSteamUiSound(SteamUiSound.ToggleOn);
        setMoveSnapshot(tiles);
        setMovingTileId(tileId);
      }
    },
    [movingTileId, tiles]
  );

  const handleCancelMove = useCallback(() => {
    playSteamUiSound(SteamUiSound.HideModal);
    if (moveSnapshot) {
      persistTiles(moveSnapshot);
    }
    setMovingTileId(null);
    setMoveSnapshot(null);
  }, [moveSnapshot, persistTiles]);

  const handleMoveStep = useCallback(
    (tileId: string, dCol: number, dRow: number) => {
      const current = tiles.find((t) => t.id === tileId);
      if (!current) return;

      // Crossing the right edge while moving a tile automatically slides it to the next page
      if (dCol > 0 && current.col + current.colSpan >= gridCols) {
        const targetPage = current.page + 1;
        const next = moveTile(
          tiles,
          tileId,
          targetPage,
          0,
          current.row,
          gridCols,
          gridRows
        );
        const nextCount = Math.max(totalPages, targetPage + 1);
        pendingFocusRef.current = { type: "tile", id: tileId };
        playSteamUiSound(SteamUiSound.PagedNavigation);
        persistTiles(next, nextCount);
        setPage(targetPage);
        return;
      }

      // Crossing the left edge while moving a tile automatically slides it to the previous page
      if (dCol < 0 && current.col <= 0 && current.page > 0) {
        const targetPage = current.page - 1;
        const next = moveTile(
          tiles,
          tileId,
          targetPage,
          gridCols - current.colSpan,
          current.row,
          gridCols,
          gridRows
        );
        pendingFocusRef.current = { type: "tile", id: tileId };
        playSteamUiSound(SteamUiSound.PagedNavigation);
        persistTiles(next);
        setPage(targetPage);
        return;
      }

      const next = moveTile(
        tiles,
        tileId,
        current.page,
        current.col + dCol,
        current.row + dRow,
        gridCols,
        gridRows
      );
      playSteamUiSound(SteamUiSound.BasicNav);
      persistTiles(next);
      window.requestAnimationFrame(() => {
        focusTarget(tileTargetMapRef.current.get(tileId));
      });
    },
    [tiles, totalPages, persistTiles, gridCols, gridRows]
  );

  const handleMoveToPage = useCallback(
    (tileId: string, deltaPage: number) => {
      const current = tiles.find((t) => t.id === tileId);
      if (!current) return;
      const targetPage = Math.max(0, current.page + deltaPage);
      if (targetPage === current.page) {
        playSteamUiSound(SteamUiSound.FailedNav);
        return;
      }
      const next = moveTile(
        tiles,
        tileId,
        targetPage,
        current.col,
        current.row,
        gridCols,
        gridRows
      );
      const nextCount = Math.max(totalPages, targetPage + 1);
      pendingFocusRef.current = { type: "tile", id: tileId };
      playSteamUiSound(SteamUiSound.PagedNavigation);
      persistTiles(next, nextCount);
      setPage(targetPage);
    },
    [tiles, totalPages, persistTiles, gridCols, gridRows]
  );

  const handleResizeTileDirect = useCallback(
    (tileId: string, colSpan: number, rowSpan: number) => {
      const next = resizeTile(tiles, tileId, colSpan, rowSpan, gridCols, gridRows);
      persistTiles(next);
    },
    [tiles, persistTiles, gridCols, gridRows]
  );

  const handleStartMoveFromEditor = useCallback(
    (tileId: string) => {
      playSteamUiSound(SteamUiSound.ToggleOn);
      setIsEditMode(true);
      setMoveSnapshot(tiles);
      setMovingTileId(tileId);
      window.requestAnimationFrame(() => {
        focusTarget(tileTargetMapRef.current.get(tileId));
      });
    },
    [tiles]
  );

  const handleCycleSize = useCallback(
    (tileId: string) => {
      const next = cycleTileSize(tiles, tileId, gridCols, gridRows);
      playSteamUiSound(SteamUiSound.SliderUp);
      persistTiles(next);
      window.requestAnimationFrame(() => {
        focusTarget(tileTargetMapRef.current.get(tileId));
      });
    },
    [tiles, persistTiles, gridCols, gridRows]
  );

  const handleRemoveTile = useCallback(
    (tileId: string) => {
      const next = removeTileById(tiles, tileId);
      if (movingTileId === tileId) {
        setMovingTileId(null);
        setMoveSnapshot(null);
      }
      persistTiles(next);
    },
    [tiles, movingTileId, persistTiles]
  );

  const handleCycleTheme = useCallback(() => {
    const idx = THEME_CYCLE.indexOf(settings.theme);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    playSteamUiSound(SteamUiSound.ChangeTabs);
    void settingsStore.update({ theme: next });
  }, [settings.theme]);

  const handleToggleGridPreset = useCallback(() => {
    const nextPreset: GridPresetId = settings.gridPreset === "6x3" ? "5x3" : "6x3";
    const nextDims = getGridDims(nextPreset);
    const clamped = sanitizeTiles(tiles, nextDims.cols, nextDims.rows);
    const nextPages = getEffectivePageCount(clamped, settings.pageCount);
    playSteamUiSound(SteamUiSound.ChangeTabs);
    void settingsStore.update({
      gridPreset: nextPreset,
      tiles: clamped,
      pageCount: nextPages,
    });
  }, [settings.gridPreset, settings.pageCount, tiles]);

  const handleToggleTitles = useCallback(() => {
    const nextVal = !settings.showGameTitlesOnTiles;
    playSteamUiSound(nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff);
    void settingsStore.update({
      showGameTitlesOnTiles: nextVal,
    });
  }, [settings.showGameTitlesOnTiles]);

  const handleToggleTileBorders = useCallback(() => {
    const nextVal = !settings.showTileBorders;
    playSteamUiSound(nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff);
    void settingsStore.update({
      showTileBorders: nextVal,
    });
  }, [settings.showTileBorders]);

  const handleCycleTileRadius = useCallback(() => {
    const radii = [8, 12, 16, 20];
    const idx = radii.indexOf(settings.tileRadius);
    const next = radii[(idx + 1) % radii.length];
    playSteamUiSound(SteamUiSound.SliderUp);
    void settingsStore.update({ tileRadius: next });
  }, [settings.tileRadius]);

  const handleToggleGlowRing = useCallback(() => {
    const nextVal = !settings.enableGlowRing;
    playSteamUiSound(nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff);
    void settingsStore.update({
      enableGlowRing: nextVal,
    });
  }, [settings.enableGlowRing]);

  const handleToggleAnimations = useCallback(() => {
    const nextVal = !settings.enableAnimations;
    playSteamUiSound(nextVal ? SteamUiSound.ToggleOn : SteamUiSound.ToggleOff);
    void settingsStore.update({
      enableAnimations: nextVal,
    });
  }, [settings.enableAnimations]);

  const openPickerForPage = useCallback(
    (col?: number, row?: number) => {
      setPickerFolderId(null);
      setPickerTarget(
        col !== undefined && row !== undefined
          ? { page, col, row }
          : { page }
      );
      setIsPickerOpen(true);
    },
    [page]
  );

  const openPickerForFolder = useCallback((folderId: string) => {
    setOpenFolderId(null);
    setPickerFolderId(folderId);
    setPickerTarget(undefined);
    setIsPickerOpen(true);
  }, []);

  const rootStyle: CSSProperties = {
    ["--iisu-top-safe" as string]: `${settings.topSafeArea}px`,
    ["--iisu-radius" as string]: `${settings.tileRadius}px`,
    ["--iisu-cols" as string]: String(gridCols),
    ["--iisu-rows" as string]: String(gridRows),
  };

  const carouselTrackStyle: CSSProperties = {
    transform: `translate3d(-${page * 100}%, 0, 0)`,
    transition: settings.enableAnimations ? "transform 220ms linear" : "none",
  };

  const pickerTitle = pickerFolder
    ? `Logiciels du dossier « ${pickerFolder.folderName || "Dossier"} »`
    : "Choisir les logiciels affichés";

  const pickerSubtitle = pickerFolder
    ? "Cochez les jeux et logiciels à regrouper dans ce dossier"
    : pickerTarget?.col !== undefined && pickerTarget?.row !== undefined
    ? `Placement sur la case (${pickerTarget.col + 1}, ${
        pickerTarget.row + 1
      }) • Page ${pickerTarget.page + 1}`
    : `Seuls les logiciels cochés ici apparaissent sur votre écran • Page ${
        page + 1
      }`;

  const menuPreviewTiles = useMemo<MenuPreviewTile[]>(() => {
    const ordered = [...pageTiles, ...tiles.filter((t) => t.page !== page)];
    const out: MenuPreviewTile[] = [];
    const seen = new Set<string>();
    for (const tile of ordered) {
      if (out.length >= 8) break;
      if (seen.has(tile.id)) continue;
      seen.add(tile.id);
      if (tile.kind === "app" && tile.appId !== undefined) {
        const g = softwareById.get(tile.appId);
        const custom = settings.customArtByAppId?.[String(tile.appId)];
        const local = localGridArt[String(tile.appId)];
        const squareCandidates = [
          custom?.square,
          local?.square,
          ...(g?.artworkCandidates ?? []),
        ].filter((u): u is string => Boolean(u));
        const wideCandidates = [
          custom?.wide,
          local?.wide,
          custom?.hero,
          local?.hero,
          ...(g?.wideArtworkCandidates ?? []),
          ...(g?.artworkCandidates ?? []),
        ].filter((u): u is string => Boolean(u));
        out.push({
          id: tile.id,
          kind: "app",
          label: g?.name ?? `Jeu #${tile.appId}`,
          initials: g?.initials ?? "APP",
          squareCandidates,
          wideCandidates,
          accentHue: g?.accentHue,
        });
      } else if (tile.kind === "folder") {
        out.push({
          id: tile.id,
          kind: "folder",
          label: tile.folderName || "Dossier",
          folderColor: tile.folderColor,
          folderCount: tile.folderAppIds?.length ?? 0,
        });
      } else if (tile.kind === "widget") {
        out.push({
          id: tile.id,
          kind: "widget",
          label: "Widget",
          widgetType: tile.widgetType,
          widgetText: tile.widgetText,
        });
      }
    }
    return out;
  }, [
    pageTiles,
    tiles,
    page,
    softwareById,
    settings.customArtByAppId,
    localGridArt,
  ]);

  const pagesPreview = useMemo<PageMiniTile[][]>(() => {
    const pages: PageMiniTile[][] = Array.from({ length: totalPages }, () => []);
    for (const tile of tiles) {
      if (tile.page < 0 || tile.page >= totalPages) continue;
      if (tile.kind === "app" && tile.appId !== undefined) {
        const g = softwareById.get(tile.appId);
        const custom = settings.customArtByAppId?.[String(tile.appId)];
        const local = localGridArt[String(tile.appId)];
        const image =
          tile.colSpan > tile.rowSpan
            ? custom?.hero ||
              local?.hero ||
              custom?.wide ||
              local?.wide ||
              custom?.square ||
              local?.square ||
              g?.wideArtworkCandidates?.[0] ||
              g?.artworkCandidates?.[0]
            : tile.rowSpan > tile.colSpan
            ? custom?.grid ||
              local?.grid ||
              custom?.square ||
              local?.square ||
              g?.artworkCandidates?.[0]
            : custom?.square ||
              local?.square ||
              custom?.grid ||
              local?.grid ||
              g?.artworkCandidates?.[0];
        pages[tile.page].push({
          id: tile.id,
          col: tile.col,
          row: tile.row,
          colSpan: tile.colSpan,
          rowSpan: tile.rowSpan,
          kind: "app",
          label: g?.name ?? `Jeu #${tile.appId}`,
          initials: g?.initials ?? "APP",
          image,
          accentHue: g?.accentHue,
        });
      } else if (tile.kind === "folder") {
        pages[tile.page].push({
          id: tile.id,
          col: tile.col,
          row: tile.row,
          colSpan: tile.colSpan,
          rowSpan: tile.rowSpan,
          kind: "folder",
          label: tile.folderName || "Dossier",
          folderColor: tile.folderColor,
        });
      } else if (tile.kind === "widget") {
        pages[tile.page].push({
          id: tile.id,
          col: tile.col,
          row: tile.row,
          colSpan: tile.colSpan,
          rowSpan: tile.rowSpan,
          kind: "widget",
          label: "Widget",
          widgetType: tile.widgetType,
        });
      }
    }
    return pages;
  }, [tiles, totalPages, softwareById, settings.customArtByAppId, localGridArt]);

  return (
    <Focusable
      ref={rootRef}
      className={`iisu-root iisu-theme-${settings.theme}${
        settings.enableAnimations && settings.enableGlowRing
          ? " glow-animated"
          : ""
      }${settings.showTileBorders ? " with-tile-borders" : ""}${
        isEditMode ? " is-edit-mode" : ""
      }`}
      style={rootStyle}
      flow-children="column"
      onMenuActionDescription={null}
      onCancelActionDescription={null}
      onButtonDown={handleRootButtonDown}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
    >
      {/* Subtle screen-edge glow hint when dragging a tile across pages */}
      {dragEdgeHint && (
        <div
          className={`bento-drag-edge-zone is-${dragEdgeHint}`}
          aria-hidden="true"
        />
      )}

      {/* Clean Full-Width Edit Bar displayed over the SteamOS header */}
      {isEditMode && (
        <Focusable
          ref={editToolbarRef}
          className="bento-floating-edit-bar"
          flow-children="row"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onCancelButton={handleToggleEditMode}
          onCancelActionDescription={t("Quitter édition", "Exit edit")}
          onGamepadDirection={(evt: GamepadEvent): boolean => {
            if (evt?.detail?.button === GamepadButton.DIR_DOWN) {
              const targetId = lastFocusedTileIdRef.current ?? pageTiles[0]?.id;
              if (targetId && focusTarget(tileTargetMapRef.current.get(targetId))) {
                playSteamUiSound(SteamUiSound.BasicNav);
                return true;
              }
            }
            return false;
          }}
          {...({ childFocusDisabled: anyModalOpen } as any)}
        >
          <div className="bento-edit-bar-left">
            <Focusable
              {...({ navRef: editToolbarFirstNavRef } as any)}
              className="bento-edit-btn"
              noFocusRing={true}
              onActivate={() => openPickerForPage()}
              onClick={() => openPickerForPage()}
            >
              {t("+ Logiciels", "+ Apps")}
            </Focusable>

            <Focusable
              className="bento-edit-btn"
              noFocusRing={true}
              onActivate={() => handleCreateFolder()}
              onClick={() => handleCreateFolder()}
            >
              {t("+ Dossier", "+ Folder")}
            </Focusable>

            <Focusable
              className="bento-edit-btn"
              noFocusRing={true}
              onActivate={() => {
                setWidgetTarget(undefined);
                setIsWidgetPickerOpen(true);
              }}
              onClick={() => {
                setWidgetTarget(undefined);
                setIsWidgetPickerOpen(true);
              }}
            >
              + Widget
            </Focusable>
          </div>

          <Focusable
            className="bento-edit-btn is-done"
            noFocusRing={true}
            onActivate={handleToggleEditMode}
            onClick={handleToggleEditMode}
          >
            {t("Terminer", "Done")}
          </Focusable>
        </Focusable>
      )}

      {/* Pure Bento Grid Stage with Transparent Empty Squares & Smooth Horizontal Sliding Carousel */}
      <div className="bento-stage">
        <div className="bento-carousel-viewport">
          <div className="bento-carousel-track" style={carouselTrackStyle}>
            {tilesByPage.map((slideTiles, slideIdx) => {
              const isActiveSlide = slideIdx === page;
              const slideEmptyCells = emptyCellsByPage[slideIdx] ?? [];
              return (
                <div
                  key={`slide-${slideIdx}`}
                  className={`bento-carousel-slide${
                    isActiveSlide ? " is-active" : ""
                  }`}
                  aria-hidden={!isActiveSlide}
                >
                  <Focusable
                    ref={isActiveSlide ? gridRef : undefined}
                    className="bento-grid"
                    flow-children="geometric"
                    {...({
                      childFocusDisabled: anyModalOpen || !isActiveSlide,
                      scrollIntoViewWhenChildFocused: false,
                      fnScrollIntoViewHandler: () => false,
                    } as any)}
                    onMenuActionDescription={null}
                    onCancelActionDescription={
                      movingTileId !== null
                        ? t("Annuler", "Cancel")
                        : isEditMode
                        ? t("Quitter édition", "Exit edit")
                        : null
                    }
                    onCancelButton={
                      movingTileId !== null
                        ? handleCancelMove
                        : isEditMode
                        ? handleToggleEditMode
                        : undefined
                    }
                  >
                    {/* Live pointer drag / resize snap preview */}
                    {isActiveSlide && pointerOp?.activated && (
                      <div
                        className="bento-drop-preview"
                        style={{
                          gridColumn: `${pointerOp.preview.col + 1} / span ${
                            pointerOp.preview.colSpan
                          }`,
                          gridRow: `${pointerOp.preview.row + 1} / span ${
                            pointerOp.preview.rowSpan
                          }`,
                        }}
                      >
                        <span className="bento-drop-preview-label">
                          {pointerOp.preview.colSpan}×
                          {pointerOp.preview.rowSpan}
                        </span>
                      </div>
                    )}

                    {/* Transparent Empty Squares on every unoccupied cell of the grid */}
                    {slideEmptyCells.map((cell) => (
                      <EmptyGridCell
                        key={cell.id}
                        cellId={cell.id}
                        page={slideIdx}
                        col={cell.col}
                        row={cell.row}
                        enableGlowRing={settings.enableGlowRing}
                        isEditMode={isEditMode}
                        registerTileTarget={registerTileTarget}
                        onFocusCell={(id) => {
                          if (id) lastFocusedTileIdRef.current = id;
                        }}
                        onOpenAddMenu={(target) => {
                          playSteamUiSound(SteamUiSound.ShowModal);
                          setEmptySlotTarget(target);
                        }}
                        onOpenLauncherMenu={handleOpenOptionsMenu}
                        onNavigateDirection={handleNavigateDirection}
                        onPrevPage={() => handlePrevPage(true)}
                        onNextPage={() => handleNextPage(true)}
                        onExitEditMode={handleToggleEditMode}
                      />
                    ))}

                    {/* User-chosen apps, folders & widgets for this page */}
                    {slideTiles.map((placement) => (
                        <IisuTile
                          key={placement.id}
                          placement={placement}
                          game={
                            placement.kind === "app" &&
                            placement.appId !== undefined
                              ? softwareById.get(placement.appId)
                              : undefined
                          }
                          allSoftware={allSoftware}
                          softwareById={softwareById}
                          totalSelectedCount={tiles.length}
                          customArtByAppId={settings.customArtByAppId || {}}
                          localGridArt={localGridArt}
                          isEditMode={isEditMode}
                          isMoving={movingTileId === placement.id}
                          isPointerActive={
                            Boolean(pointerOp?.activated) &&
                            pointerOp?.tileId === placement.id
                          }
                          showCaption={settings.showGameTitlesOnTiles}
                          enableGlowRing={settings.enableGlowRing}
                          registerTileTarget={registerTileTarget}
                          onFocusTile={(id) => {
                            if (id) lastFocusedTileIdRef.current = id;
                          }}
                          onActivateTile={handleActivateTile}
                          onQuickLaunch={(g) =>
                            g.installed ? launchGame(g) : installGame(g)
                          }
                          onOpenSgdbForApp={(g, mediaType) =>
                            setSgdbTarget({ game: g, mediaType })
                          }
                          onOpenTileContextMenu={(p) => {
                            playSteamUiSound(SteamUiSound.ShowModal);
                            setContextMenuTileId(p.id);
                          }}
                          onOpenLauncherMenu={handleOpenOptionsMenu}
                          onLongPressMove={handleStartMoveFromEditor}
                          onExitEditMode={handleToggleEditMode}
                          onToggleMove={handleToggleMoveTile}
                          onCancelMove={handleCancelMove}
                          onMoveStep={handleMoveStep}
                          onMoveToPage={handleMoveToPage}
                          onCycleSize={handleCycleSize}
                          onRemoveTile={handleRemoveTile}
                          onNavigateDirection={handleNavigateDirection}
                          onPrevPage={() => handlePrevPage(true)}
                          onNextPage={() => handleNextPage(true)}
                          onStartPointerMove={(e, p) =>
                            handleStartPointerMove(e, p, !isEditMode)
                          }
                          onStartPointerResize={handleStartPointerResize}
                        />
                    ))}
                  </Focusable>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Pagination Indicator right above the native SteamOS bottom bar: [━━━━] • • */}
      <div className="bento-footer">
        <div className="bento-page-dots">
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`bento-page-dot${idx === page ? " is-active" : ""}`}
              onClick={() => goToPage(idx)}
              aria-label={`Page ${idx + 1}`}
            />
          ))}

          {isEditMode && pageTiles.length === 0 && totalPages > 1 && (
            <button
              type="button"
              className="bento-page-dot-action"
              onClick={handleDeleteCurrentPage}
              title="Supprimer cette page vide"
            >
              −
            </button>
          )}
        </div>
      </div>

      {/* Main Settings Menu (Paramètres Globaux -> Personnalisation | Aperçu / Gestion des pages) */}
      <HamburgerMenu
        isOpen={isMenuOpen}
        isEditMode={isEditMode}
        selectedCount={tiles.length}
        currentPage={page}
        pageCount={totalPages}
        pageTileCounts={tilesByPage.map((p) => p.length)}
        gridPreset={settings.gridPreset === "6x3" ? "6x3" : "5x3"}
        theme={settings.theme}
        showTileBorders={settings.showTileBorders}
        showTitles={settings.showGameTitlesOnTiles}
        tileRadius={settings.tileRadius}
        enableGlowRing={settings.enableGlowRing}
        enableAnimations={settings.enableAnimations}
        loopPages={loopPages}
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
        previewTiles={menuPreviewTiles}
        pagesPreview={pagesPreview}
        onClose={() => {
          playSteamUiSound(SteamUiSound.CloseSideMenu);
          setIsMenuOpen(false);
        }}
        onOpenPicker={() => openPickerForPage()}
        onToggleEditMode={handleToggleEditMode}
        onToggleGridPreset={handleToggleGridPreset}
        onSelectPage={(idx) => goToPage(idx)}
        onAddPage={handleAddPage}
        onMovePage={handleMovePage}
        onClearPage={handleClearPage}
        onDeletePageAt={handleDeletePageAt}
        onToggleLoopPages={handleToggleLoopPages}
        onToggleQuickLaunch={handleToggleQuickLaunch}
        onToggleBgmEnabled={handleToggleBgmEnabled}
        onChangeBgmVolume={handleChangeBgmVolume}
        onToggleBgmPauseInGame={handleToggleBgmPauseInGame}
        onToggleBgmShuffle={handleToggleBgmShuffle}
        onToggleBgmFavorite={handleToggleBgmFavorite}
        onSelectBgmTrack={handleSelectBgmTrack}
        onSaveSgdbApiKey={handleSaveSgdbApiKey}
        onBatchDownloadSgdb={handleBatchDownloadSgdb}
        onCycleTheme={handleCycleTheme}
        onToggleTileBorders={handleToggleTileBorders}
        onToggleTitles={handleToggleTitles}
        onCycleTileRadius={handleCycleTileRadius}
        onToggleGlowRing={handleToggleGlowRing}
        onToggleAnimations={handleToggleAnimations}
        onSwitchToNative={onTemporaryNative}
      />

      {/* Redesigned Software Picker Modal */}
      <SoftwarePickerModal
        isOpen={isPickerOpen}
        title={pickerTitle}
        subtitle={pickerSubtitle}
        allSoftware={allSoftware}
        selectedAppIds={pickerSelectedIds}
        customArtByAppId={settings.customArtByAppId || {}}
        localGridArt={localGridArt}
        onToggleApp={handleToggleSoftware}
        onClearAll={handleClearAllSoftware}
        onClose={() => {
          playSteamUiSound(SteamUiSound.HideModal);
          const reopenFolder = pickerFolderId;
          setIsPickerOpen(false);
          setPickerFolderId(null);
          setPickerTarget(undefined);
          if (reopenFolder) {
            setOpenFolderId(reopenFolder);
          }
        }}
      />

      {/* Empty Square "+" Quick-Add Popup (Game / Folder / Widget) */}
      <EmptySlotMenuModal
        target={emptySlotTarget}
        onAddGame={(slot) => {
          setPickerFolderId(null);
          setPickerTarget(slot);
          playSteamUiSound(SteamUiSound.ShowModal);
          setIsPickerOpen(true);
        }}
        onAddFolder={(slot) => {
          handleCreateFolder(slot);
        }}
        onAddWidget={(slot) => {
          setWidgetTarget(slot);
          playSteamUiSound(SteamUiSound.ShowModal);
          setIsWidgetPickerOpen(true);
        }}
        onClose={() => {
          playSteamUiSound(SteamUiSound.HideModal);
          setEmptySlotTarget(null);
        }}
      />

      {/* Folder Overlay Modal */}
      <FolderModal
        folder={activeFolder}
        softwareById={softwareById}
        customArtByAppId={settings.customArtByAppId || {}}
        localGridArt={localGridArt}
        onOpenDetails={openOrLaunchGame}
        onQuickLaunch={launchGame}
        onRemoveAppFromFolder={handleRemoveAppFromFolder}
        onManageApps={openPickerForFolder}
        onUpdateFolder={handleUpdateFolder}
        onDeleteFolder={handleRemoveTile}
        onClose={() => setOpenFolderId(null)}
      />

      {/* Redesigned Widget Picker Modal with Live Previews */}
      <WidgetPickerModal
        isOpen={isWidgetPickerOpen}
        theme={settings.theme}
        allSoftware={allSoftware}
        totalSelectedCount={tiles.length}
        customArtByAppId={settings.customArtByAppId || {}}
        localGridArt={localGridArt}
        onAddWidget={handleAddWidget}
        onClose={() => {
          playSteamUiSound(SteamUiSound.HideModal);
          setIsWidgetPickerOpen(false);
          setWidgetTarget(undefined);
        }}
      />

      {/* Recent 4 Games Quick Relaunch Popup */}
      <RecentGamesModal
        isOpen={isRecentGamesOpen}
        allSoftware={allSoftware}
        customArtByAppId={settings.customArtByAppId || {}}
        localGridArt={localGridArt}
        onLaunchGame={(g) => launchGame(g)}
        onOpenDetails={(g) => openGameDetails(g)}
        onClose={() => {
          playSteamUiSound(SteamUiSound.HideModal);
          setIsRecentGamesOpen(false);
        }}
      />

      {/* Steam Achievements Modal (iiSU Card Layout) */}
      <AchievementsModal
        isOpen={isAchievementsOpen}
        allSoftware={allSoftware}
        customArtByAppId={settings.customArtByAppId || {}}
        localGridArt={localGridArt}
        onOpenGame={(g) => {
          playSteamUiSound(SteamUiSound.IntoGameDetail);
          openGameDetails(g);
        }}
        onClose={() => {
          playSteamUiSound(SteamUiSound.HideModal);
          setIsAchievementsOpen(false);
        }}
      />

      {/* Rounded Steam Game Context Menu (opened with controller Menu/+ button on a tile) */}
      <GameContextMenuModal
        placement={
          contextMenuTileId
            ? tiles.find((t) => t.id === contextMenuTileId) ?? null
            : null
        }
        game={(() => {
          const t = contextMenuTileId
            ? tiles.find((item) => item.id === contextMenuTileId)
            : undefined;
          return t?.kind === "app" && t.appId !== undefined
            ? softwareById.get(t.appId)
            : undefined;
        })()}
        allFolders={tiles.filter((t) => t.kind === "folder")}
        maxCols={gridCols}
        maxRows={gridRows}
        onRefreshLibrary={refreshSoftware}
        onOpenManageMedia={(p) => setEditingTileId(p.id)}
        onResizeTile={handleResizeTileDirect}
        onStartMoveTile={handleStartMoveFromEditor}
        onActivateTile={handleActivateTile}
        onAddAppToFolder={handleAddAppToFolder}
        onRemoveAppFromFolder={handleRemoveAppFromFolder}
        onRemoveTile={handleRemoveTile}
        onOpenLauncherMenu={() => setIsMenuOpen(true)}
        onClose={() => {
          playSteamUiSound(SteamUiSound.HideModal);
          setContextMenuTileId(null);
        }}
      />

      {/* Per-Tile Editor Modal (Size & All 5 SteamGridDB Media Types) */}
      <TileEditModal
        placement={
          editingTileId
            ? tiles.find((t) => t.id === editingTileId) ?? null
            : null
        }
        game={(() => {
          const t = editingTileId
            ? tiles.find((item) => item.id === editingTileId)
            : undefined;
          return t?.kind === "app" && t.appId !== undefined
            ? softwareById.get(t.appId)
            : undefined;
        })()}
        customArt={(() => {
          const t = editingTileId
            ? tiles.find((item) => item.id === editingTileId)
            : undefined;
          return t?.kind === "app" && t.appId !== undefined
            ? settings.customArtByAppId?.[String(t.appId)]
            : undefined;
        })()}
        localArt={(() => {
          const t = editingTileId
            ? tiles.find((item) => item.id === editingTileId)
            : undefined;
          return t?.kind === "app" && t.appId !== undefined
            ? localGridArt[String(t.appId)]
            : undefined;
        })()}
        isSubModalOpen={Boolean(sgdbTarget)}
        apiKey={settings.sgdbApiKey || ""}
        onStartMove={handleStartMoveFromEditor}
        onOpenSgdb={(g, mediaType) =>
          setSgdbTarget({ game: g, mediaType })
        }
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
        onClose={() => setEditingTileId(null)}
      />

      {/* SteamGridDB 5-Media Browser Modal (Hero, Banner, Square 1:1, Logo, Icon) */}
      <SteamGridDBModal
        key={
          sgdbTarget
            ? `${sgdbTarget.game.appId}-${sgdbTarget.mediaType}`
            : "sgdb-closed"
        }
        isOpen={Boolean(sgdbTarget)}
        game={sgdbTarget?.game ?? null}
        initialMediaType={sgdbTarget?.mediaType ?? "capsule"}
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

      {/* Custom Image Widget Picker Modal */}
      <ImageWidgetModal
        isOpen={Boolean(editingImageWidgetId)}
        currentValue={
          editingImageWidgetId
            ? tiles.find((t) => t.id === editingImageWidgetId)?.widgetText || ""
            : ""
        }
        onSelectImage={(imageUrl) => {
          if (!editingImageWidgetId) return;
          const next = updateWidgetText(tiles, editingImageWidgetId, imageUrl);
          persistTiles(next);
        }}
        onClose={() => {
          playSteamUiSound(SteamUiSound.HideModal);
          setEditingImageWidgetId(null);
        }}
      />

      {/* Quick Note Widget Editor Modal */}
      {editingNoteWidgetId && (
        <div
          className="bento-overlay-backdrop is-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingNoteWidgetId(null);
          }}
        >
          <Focusable
            className="bento-note-modal"
            flow-children="column"
            onCancelButton={() => setEditingNoteWidgetId(null)}
          >
            <div className="bento-picker-header">
              <div className="bento-picker-title">Modifier le mémo</div>
              <Focusable
                className="bento-icon-close"
                noFocusRing={true}
                onActivate={() => setEditingNoteWidgetId(null)}
                onClick={() => setEditingNoteWidgetId(null)}
              >
                ✕
              </Focusable>
            </div>
            <div style={{ padding: "12px 16px" }}>
              <SteamTextInput
                focusOnMount={true}
                placeholder="Écrivez votre note ici..."
                value={noteDraft}
                onChange={(val) => setNoteDraft(val)}
              />
            </div>
            <div className="bento-picker-footer">
              <span />
              <Focusable
                className="bento-picker-footer-actions"
                flow-children="row"
              >
                <Focusable
                  className="bento-picker-btn"
                  noFocusRing={true}
                  onActivate={() => setEditingNoteWidgetId(null)}
                  onClick={() => setEditingNoteWidgetId(null)}
                >
                  Annuler
                </Focusable>
                <Focusable
                  className="bento-picker-btn is-primary"
                  noFocusRing={true}
                  onActivate={() => {
                    const next = updateWidgetText(
                      tiles,
                      editingNoteWidgetId,
                      noteDraft
                    );
                    persistTiles(next);
                    setEditingNoteWidgetId(null);
                  }}
                  onClick={() => {
                    const next = updateWidgetText(
                      tiles,
                      editingNoteWidgetId,
                      noteDraft
                    );
                    persistTiles(next);
                    setEditingNoteWidgetId(null);
                  }}
                >
                  Enregistrer
                </Focusable>
              </Focusable>
            </div>
          </Focusable>
        </div>
      )}
    </Focusable>
  );
}

interface EmptyGridCellProps {
  cellId: string;
  page: number;
  col: number;
  row: number;
  enableGlowRing: boolean;
  isEditMode: boolean;
  registerTileTarget: (
    tileId: string,
    el: HTMLDivElement | null,
    navNodeOrPrevEl?: any
  ) => void;
  onFocusCell: (cellId: string | null) => void;
  onOpenAddMenu: (target: EmptySlotTarget) => void;
  onOpenLauncherMenu: () => void;
  onNavigateDirection: (fromId: string, dir: NavDir) => boolean;
  onPrevPage: () => void;
  onNextPage: () => void;
  onExitEditMode: () => void;
}

function EmptyGridCell({
  cellId,
  page,
  col,
  row,
  enableGlowRing,
  isEditMode,
  registerTileTarget,
  onFocusCell,
  onOpenAddMenu,
  onOpenLauncherMenu,
  onNavigateDirection,
  onPrevPage,
  onNextPage,
  onExitEditMode,
}: EmptyGridCellProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<any>(null);
  const [hasFocus, setHasFocus] = useState(false);

  useEffect(() => {
    const el = elRef.current;
    registerTileTarget(cellId, el, navRef.current);
    const raf = window.requestAnimationFrame(() => {
      registerTileTarget(cellId, elRef.current, navRef.current);
    });
    return () => {
      window.cancelAnimationFrame(raf);
      registerTileTarget(cellId, null, el);
    };
  }, [cellId, registerTileTarget]);

  const openMenu = () => onOpenAddMenu({ page, col, row });

  const handleButtonDown = (evt: GamepadEvent): boolean => {
    const btn = evt?.detail?.button;
    const isRepeat = Boolean(evt?.detail?.is_repeat);
    if (btn === GamepadButton.SELECT) {
      if (!isRepeat) onOpenLauncherMenu();
      return true;
    }
    if (btn === GamepadButton.START) {
      if (!isRepeat) openMenu();
      return true;
    }
    if (btn === GamepadButton.BUMPER_LEFT) {
      onPrevPage();
      return true;
    }
    if (btn === GamepadButton.BUMPER_RIGHT) {
      onNextPage();
      return true;
    }
    return false;
  };

  const handleDirection = (evt: GamepadEvent): boolean => {
    const btn = evt?.detail?.button;
    let dir: NavDir | null = null;
    if (btn === GamepadButton.DIR_LEFT) dir = "left";
    else if (btn === GamepadButton.DIR_RIGHT) dir = "right";
    else if (btn === GamepadButton.DIR_UP) dir = "up";
    else if (btn === GamepadButton.DIR_DOWN) dir = "down";
    if (!dir) return false;
    return onNavigateDirection(cellId, dir);
  };

  return (
    <div
      className="bento-empty-cell-wrap"
      style={{
        gridColumn: `${col + 1} / span 1`,
        gridRow: `${row + 1} / span 1`,
      }}
    >
      <Focusable
        ref={(el) => {
          const prevEl = elRef.current;
          elRef.current = el;
          if (el) {
            registerTileTarget(cellId, el, navRef.current);
          } else if (prevEl) {
            registerTileTarget(cellId, null, prevEl);
          }
        }}
        {...({ navRef, focusable: true } as any)}
        className={`bento-empty-cell${hasFocus ? " is-focused" : ""}`}
        focusClassName="is-focused"
        noFocusRing={true}
        onActivate={() => {}}
        onFocus={() => {
          setHasFocus(true);
          onFocusCell(cellId);
        }}
        onBlur={() => {
          setHasFocus(false);
          onFocusCell(null);
        }}
        onGamepadFocus={() => {
          setHasFocus(true);
          onFocusCell(cellId);
        }}
        onGamepadBlur={() => {
          setHasFocus(false);
          onFocusCell(null);
        }}
        onMenuButton={(evt?: GamepadEvent) => {
          evt?.stopPropagation?.();
          openMenu();
        }}
        onClick={() => openMenu()}
        onCancelButton={isEditMode ? onExitEditMode : undefined}
        onCancelActionDescription={isEditMode ? "Quitter édition" : null}
        onOKActionDescription={null}
        onMenuActionDescription="Options"
        onSecondaryActionDescription={null}
        onOptionsActionDescription={null}
        onButtonDown={handleButtonDown}
        onGamepadDirection={handleDirection}
      >
        {enableGlowRing && <div className="iisu-tile-ring" />}
        <div className="bento-empty-cell-surface" />
      </Focusable>
    </div>
  );
}

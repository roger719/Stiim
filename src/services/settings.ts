import { call } from "@decky/api";

export type AppLanguage = "fr" | "en";
export type IisuThemeId =
  | "bento-slate"
  | "iisu-dark"
  | "wiiu-light"
  | "iisu-neon";
export type GridPresetId = "5x3" | "6x3";
export type LibraryTileFormatId = "square" | "grid";
export type SortMode = "recent" | "alpha" | "playtime";
export type DefaultFilterId = "all" | "installed" | "favorites" | "nonsteam";

export interface GridDimensions {
  cols: number;
  rows: number;
  label: string;
}

export const GRID_PRESETS: Record<GridPresetId, GridDimensions> = {
  "5x3": { cols: 5, rows: 3, label: "3 × 5 (5 colonnes)" },
  "6x3": { cols: 6, rows: 3, label: "3 × 6 (6 colonnes)" },
};

export function getGridDims(preset?: string): GridDimensions {
  if (preset === "6x3") return GRID_PRESETS["6x3"];
  return GRID_PRESETS["5x3"];
}

export type BentoItemKind = "app" | "folder" | "widget";

export type BentoWidgetType =
  | "clock"
  | "recent"
  | "stats"
  | "storage"
  | "note"
  | "random"
  | "mostplayed"
  | "battery"
  | "calendar"
  | "recent_strip"
  | "downloads"
  | "achievements"
  | "image";

export type TileShapeId = "default" | "soft" | "squircle" | "pill" | "sharp";

export type CustomArtSlot =
  | "square"
  | "grid"
  | "wide"
  | "hero"
  | "logo"
  | "icon";

export type LogoAnchorId = "center" | "bottom-left";

export interface CustomArtEntry {
  square?: string;
  grid?: string;
  wide?: string;
  hero?: string;
  logo?: string;
  icon?: string;
  logoPosition?: LogoAnchorId;
}

export interface IisuTilePlacement {
  id: string;
  kind: BentoItemKind;
  // For kind === "app"
  appId?: number;
  // For kind === "folder"
  folderName?: string;
  folderColor?: string;
  folderAppIds?: number[];
  // For kind === "widget"
  widgetType?: BentoWidgetType;
  widgetText?: string;
  // Per-tile icon shape
  shape?: TileShapeId;
  // 5x3 grid geometry
  page: number;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}

export interface IisuSettings {
  language: AppLanguage;
  replaceHome: boolean;
  replaceLibrary: boolean;
  theme: IisuThemeId;
  gridPreset: GridPresetId;
  libraryTileFormat: LibraryTileFormatId;
  sortBy: SortMode;
  defaultFilter: DefaultFilterId;
  installedOnlyHome: boolean;
  showEmptySlots: boolean;
  enableAnimations: boolean;
  enableGlowRing: boolean;
  tileRadius: number;
  showTileBorders: boolean;
  showGameTitlesOnTiles: boolean;
  loopPages: boolean;
  quickLaunchMode: boolean;
  bgmEnabled: boolean;
  bgmTrack: string;
  bgmTrackLabel: string;
  bgmVolume: number;
  bgmPauseInGame: boolean;
  bgmShuffle: boolean;
  bgmFavoriteTracks: string[];
  topSafeArea: number;
  pinnedAppIds: number[];
  hiddenAppIds: number[];
  hiddenCollectionIds: string[];
  tiles: IisuTilePlacement[];
  pageCount: number;
  sgdbApiKey: string;
  customArtByAppId: Record<string, CustomArtEntry>;
  schemaVersion?: number;
}

export const DEFAULT_SETTINGS: IisuSettings = {
  language: "fr",
  replaceHome: true,
  replaceLibrary: true,
  theme: "bento-slate",
  gridPreset: "5x3",
  libraryTileFormat: "square",
  sortBy: "recent",
  defaultFilter: "all",
  installedOnlyHome: false,
  showEmptySlots: false,
  enableAnimations: true,
  enableGlowRing: true,
  tileRadius: 12,
  showTileBorders: false,
  showGameTitlesOnTiles: false,
  loopPages: true,
  quickLaunchMode: false,
  bgmEnabled: false,
  bgmTrack: "builtin:wiiu-breeze",
  bgmTrackLabel: "Brise Console",
  bgmVolume: 40,
  bgmPauseInGame: true,
  bgmShuffle: false,
  bgmFavoriteTracks: [],
  topSafeArea: 40,
  pinnedAppIds: [],
  hiddenAppIds: [],
  hiddenCollectionIds: [],
  tiles: [],
  pageCount: 1,
  sgdbApiKey: "",
  customArtByAppId: {},
  schemaVersion: 3,
};

type SettingsListener = (settings: IisuSettings) => void;

function normalizeTile(raw: any, index: number): IisuTilePlacement | null {
  if (!raw || typeof raw !== "object") return null;

  const kind: BentoItemKind =
    raw.kind === "folder" || raw.kind === "widget" ? raw.kind : "app";

  const validShapes: TileShapeId[] = [
    "default",
    "soft",
    "squircle",
    "pill",
    "sharp",
  ];
  const shape: TileShapeId | undefined = validShapes.includes(raw.shape)
    ? raw.shape
    : undefined;

  if (kind === "app") {
    if (typeof raw.appId !== "number") return null;
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : `app-${raw.appId}`,
      kind: "app",
      appId: raw.appId,
      shape,
      page: typeof raw.page === "number" ? raw.page : 0,
      col: typeof raw.col === "number" ? raw.col : 0,
      row: typeof raw.row === "number" ? raw.row : 0,
      colSpan: typeof raw.colSpan === "number" ? raw.colSpan : 1,
      rowSpan: typeof raw.rowSpan === "number" ? raw.rowSpan : 1,
    };
  }

  if (kind === "folder") {
    const id =
      typeof raw.id === "string" && raw.id ? raw.id : `folder-${index}`;
    const folderAppIds = Array.isArray(raw.folderAppIds)
      ? raw.folderAppIds.filter((v: any) => typeof v === "number")
      : [];
    return {
      id,
      kind: "folder",
      folderName:
        typeof raw.folderName === "string" && raw.folderName.trim()
          ? raw.folderName
          : "Dossier",
      folderColor:
        typeof raw.folderColor === "string" && raw.folderColor
          ? raw.folderColor
          : "#38b6ff",
      folderAppIds,
      shape,
      page: typeof raw.page === "number" ? raw.page : 0,
      col: typeof raw.col === "number" ? raw.col : 0,
      row: typeof raw.row === "number" ? raw.row : 0,
      colSpan: typeof raw.colSpan === "number" ? raw.colSpan : 1,
      rowSpan: typeof raw.rowSpan === "number" ? raw.rowSpan : 1,
    };
  }

  const validWidgets: BentoWidgetType[] = [
    "clock",
    "recent",
    "stats",
    "storage",
    "note",
    "random",
    "mostplayed",
    "battery",
    "calendar",
    "recent_strip",
    "downloads",
    "achievements",
    "image",
  ];
  const widgetType: BentoWidgetType = validWidgets.includes(raw.widgetType)
    ? raw.widgetType
    : "clock";

  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : `widget-${index}`,
    kind: "widget",
    widgetType,
    widgetText: typeof raw.widgetText === "string" ? raw.widgetText : "",
    shape,
    page: typeof raw.page === "number" ? raw.page : 0,
    col: typeof raw.col === "number" ? raw.col : 0,
    row: typeof raw.row === "number" ? raw.row : 0,
    colSpan: typeof raw.colSpan === "number" ? raw.colSpan : 2,
    rowSpan: typeof raw.rowSpan === "number" ? raw.rowSpan : 1,
  };
}

function normalizeSettings(raw: Partial<IisuSettings>): IisuSettings {
  const merged: IisuSettings = { ...DEFAULT_SETTINGS, ...raw };
  if (Array.isArray(raw.tiles)) {
    merged.tiles = raw.tiles
      .map((item, idx) => normalizeTile(item, idx))
      .filter((t): t is IisuTilePlacement => t !== null);
  } else {
    merged.tiles = [];
  }

  merged.language = raw.language === "en" ? "en" : "fr";
  merged.hiddenAppIds = Array.isArray(raw.hiddenAppIds)
    ? Array.from(
        new Set(raw.hiddenAppIds.filter((v: any) => typeof v === "number"))
      )
    : [];
  merged.hiddenCollectionIds = Array.isArray(raw.hiddenCollectionIds)
    ? Array.from(
        new Set(
          raw.hiddenCollectionIds.filter(
            (v: any) => typeof v === "string" && v.length > 0
          )
        )
      )
    : [];

  merged.bgmFavoriteTracks = Array.isArray(raw.bgmFavoriteTracks)
    ? Array.from(
        new Set(
          raw.bgmFavoriteTracks.filter(
            (v: any) => typeof v === "string" && v.length > 0
          )
        )
      )
    : [];

  if (typeof merged.pageCount !== "number" || merged.pageCount < 1) {
    merged.pageCount = 1;
  }

  const validThemes: IisuThemeId[] = [
    "bento-slate",
    "iisu-dark",
    "wiiu-light",
    "iisu-neon",
  ];
  if (!validThemes.includes(merged.theme)) {
    merged.theme = "bento-slate";
  }

  if (merged.libraryTileFormat !== "grid" && merged.libraryTileFormat !== "square") {
    merged.libraryTileFormat = "square";
  }

  if (typeof merged.sgdbApiKey !== "string") {
    merged.sgdbApiKey = "";
  }

  if (typeof merged.bgmVolume !== "number" || Number.isNaN(merged.bgmVolume)) {
    merged.bgmVolume = 40;
  } else {
    merged.bgmVolume = Math.max(0, Math.min(100, Math.round(merged.bgmVolume)));
  }

  if (typeof merged.bgmTrack !== "string" || !merged.bgmTrack.trim()) {
    merged.bgmTrack = "builtin:wiiu-breeze";
  }

  if (typeof merged.bgmTrackLabel !== "string") {
    merged.bgmTrackLabel = "Brise Console";
  }

  if (
    !merged.customArtByAppId ||
    typeof merged.customArtByAppId !== "object" ||
    Array.isArray(merged.customArtByAppId)
  ) {
    merged.customArtByAppId = {};
  }

  return merged;
}

class SettingsStore {
  private current: IisuSettings = { ...DEFAULT_SETTINGS };
  private listeners = new Set<SettingsListener>();
  private loaded = false;

  public getSnapshot(): IisuSettings {
    return this.current;
  }

  public isLoaded(): boolean {
    return this.loaded;
  }

  public subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.current;
    this.listeners.forEach((fn) => {
      try {
        fn(snap);
      } catch (err) {
        console.error("[decky-iisu] Settings listener error:", err);
      }
    });
  }

  public async load(): Promise<IisuSettings> {
    try {
      const remote = await call<[], Partial<IisuSettings>>("get_settings");
      if (remote && typeof remote === "object") {
        this.current = normalizeSettings(remote);
      }
    } catch (err) {
      console.warn(
        "[decky-iisu] Could not load settings from backend, using defaults:",
        err
      );
    } finally {
      this.loaded = true;
      this.emit();
    }
    return this.current;
  }

  public async update(partial: Partial<IisuSettings>): Promise<IisuSettings> {
    this.current = normalizeSettings({ ...this.current, ...partial });
    this.emit();
    try {
      const saved = await call<[Partial<IisuSettings>], Partial<IisuSettings>>(
        "save_settings",
        partial
      );
      if (saved && typeof saved === "object") {
        this.current = normalizeSettings(saved);
        this.emit();
      }
    } catch (err) {
      console.warn("[decky-iisu] Failed to persist settings:", err);
    }
    return this.current;
  }

  public async saveLayout(
    tiles: IisuTilePlacement[],
    pageCount?: number
  ): Promise<IisuSettings> {
    const maxTilePage = tiles.reduce((max, t) => Math.max(max, t.page), 0);
    const nextPageCount = Math.max(
      1,
      pageCount ?? this.current.pageCount,
      maxTilePage + 1
    );
    return this.update({ tiles, pageCount: nextPageCount });
  }

  public async setCustomArtwork(
    appId: number,
    slot: CustomArtSlot,
    url: string | null
  ): Promise<IisuSettings> {
    const key = String(appId);
    const nextMap: Record<string, CustomArtEntry> = {
      ...(this.current.customArtByAppId || {}),
    };
    const existing: CustomArtEntry = { ...(nextMap[key] || {}) };
    if (url) {
      existing[slot] = url;
      nextMap[key] = existing;
    } else {
      delete existing[slot];
      if (
        !existing.square &&
        !existing.grid &&
        !existing.wide &&
        !existing.hero &&
        !existing.logo &&
        !existing.icon &&
        !existing.logoPosition
      ) {
        delete nextMap[key];
      } else {
        nextMap[key] = existing;
      }
    }
    return this.update({ customArtByAppId: nextMap });
  }

  public async setLogoPosition(
    appId: number,
    position: LogoAnchorId
  ): Promise<IisuSettings> {
    const key = String(appId);
    const nextMap: Record<string, CustomArtEntry> = {
      ...(this.current.customArtByAppId || {}),
    };
    const existing: CustomArtEntry = { ...(nextMap[key] || {}) };
    existing.logoPosition = position;
    nextMap[key] = existing;
    return this.update({ customArtByAppId: nextMap });
  }

  public async reset(): Promise<IisuSettings> {
    this.current = { ...DEFAULT_SETTINGS };
    this.emit();
    try {
      const saved = await call<[], Partial<IisuSettings>>("reset_settings");
      if (saved && typeof saved === "object") {
        this.current = normalizeSettings(saved);
        this.emit();
      }
    } catch (err) {
      console.warn("[decky-iisu] Failed to reset settings:", err);
    }
    return this.current;
  }
}

export const settingsStore = new SettingsStore();

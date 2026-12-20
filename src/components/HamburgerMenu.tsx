import { FocusEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Focusable, GamepadButton, GamepadEvent } from "@decky/ui";
import {
  LocalMusicTrack,
  fetchLocalMusicTracks,
  getBgmStatus,
  subscribeBgmStatus,
} from "../services/bgmPlayer";
import {
  BentoWidgetType,
  GridPresetId,
  IisuThemeId,
} from "../services/settings";
import { SteamUiSound, playSteamUiSound } from "../services/steamSystem";
import { useT } from "../services/i18n";
import { SteamTextInput } from "./SteamTextInput";

export interface PageMiniTile {
  id: string;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
  kind: "app" | "folder" | "widget";
  label: string;
  initials?: string;
  image?: string;
  accentHue?: number;
  folderColor?: string;
  widgetType?: BentoWidgetType;
}

export interface MenuPreviewTile {
  id: string;
  kind: "app" | "folder" | "widget";
  label: string;
  initials?: string;
  squareCandidates?: string[];
  wideCandidates?: string[];
  accentHue?: number;
  widgetType?: BentoWidgetType;
  widgetText?: string;
  folderColor?: string;
  folderCount?: number;
}

type RailSection = "personalize" | "pages" | "music" | "settings";
type MusicFilterTab = "local" | "favorites";

interface HamburgerMenuProps {
  isOpen: boolean;
  isEditMode: boolean;
  selectedCount: number;
  currentPage: number;
  pageCount: number;
  pageTileCounts: number[];
  gridPreset: GridPresetId;
  theme: IisuThemeId;
  showTileBorders: boolean;
  showTitles: boolean;
  tileRadius: number;
  enableGlowRing: boolean;
  enableAnimations: boolean;
  loopPages: boolean;
  quickLaunchMode: boolean;
  bgmEnabled: boolean;
  bgmTrack: string;
  bgmTrackLabel: string;
  bgmVolume: number;
  bgmPauseInGame: boolean;
  bgmShuffle: boolean;
  bgmFavoriteTracks?: string[];
  sgdbApiKey: string;
  sgdbBatchBusy: boolean;
  sgdbBatchStatus: string | null;
  hasNativeFallback: boolean;
  previewTiles?: MenuPreviewTile[];
  pagesPreview?: PageMiniTile[][];
  onClose: () => void;
  onOpenPicker: () => void;
  onToggleEditMode: () => void;
  onToggleGridPreset: () => void;
  onSelectPage: (pageIdx: number) => void;
  onAddPage: () => void;
  onMovePage: (fromPage: number, toPage: number) => void;
  onClearPage: (pageIdx: number) => void;
  onDeletePageAt: (pageIdx: number) => void;
  onToggleLoopPages: () => void;
  onToggleQuickLaunch: () => void;
  onToggleBgmEnabled: () => void;
  onChangeBgmVolume: (volume: number) => void;
  onToggleBgmPauseInGame: () => void;
  onToggleBgmShuffle: () => void;
  onToggleBgmFavorite?: (trackId: string) => void;
  onSelectBgmTrack: (track: string, label: string) => void;
  onSaveSgdbApiKey: (key: string) => void;
  onBatchDownloadSgdb: () => void;
  onCycleTheme: () => void;
  onToggleTileBorders: () => void;
  onToggleTitles: () => void;
  onCycleTileRadius: () => void;
  onToggleGlowRing: () => void;
  onToggleAnimations: () => void;
  onSwitchToNative?: () => void;
}

interface PreviewSlot {
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
  fallbackTitle: string;
  featured?: boolean;
}

const PREVIEW_SLOTS_5X3: PreviewSlot[] = [
  { col: 1, row: 1, colSpan: 1, rowSpan: 1, fallbackTitle: "Jeu 1" },
  { col: 1, row: 2, colSpan: 1, rowSpan: 1, fallbackTitle: "Jeu 2" },
  {
    col: 2,
    row: 1,
    colSpan: 2,
    rowSpan: 2,
    fallbackTitle: "Favori",
    featured: true,
  },
  { col: 1, row: 3, colSpan: 2, rowSpan: 1, fallbackTitle: "Bannière" },
  { col: 3, row: 3, colSpan: 1, rowSpan: 1, fallbackTitle: "Jeu 3" },
];

const PREVIEW_SLOTS_6X3: PreviewSlot[] = [
  { col: 1, row: 1, colSpan: 1, rowSpan: 1, fallbackTitle: "Jeu 1" },
  { col: 1, row: 2, colSpan: 1, rowSpan: 1, fallbackTitle: "Jeu 2" },
  {
    col: 2,
    row: 1,
    colSpan: 2,
    rowSpan: 2,
    fallbackTitle: "Favori",
    featured: true,
  },
  { col: 4, row: 1, colSpan: 1, rowSpan: 1, fallbackTitle: "Jeu 3" },
  { col: 4, row: 2, colSpan: 1, rowSpan: 1, fallbackTitle: "Jeu 4" },
  { col: 1, row: 3, colSpan: 2, rowSpan: 1, fallbackTitle: "Bannière" },
  { col: 3, row: 3, colSpan: 1, rowSpan: 1, fallbackTitle: "Jeu 5" },
  { col: 4, row: 3, colSpan: 1, rowSpan: 1, fallbackTitle: "Jeu 6" },
];

const RAIL_ITEMS: Array<{ id: RailSection; label: string }> = [
  { id: "personalize", label: "Personnalisation" },
  { id: "pages", label: "Gestion des pages" },
  { id: "music", label: "Musique" },
  { id: "settings", label: "Paramètres" },
];

function RailIcon({ id }: { id: RailSection }) {
  if (id === "personalize") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18.37 2.63L14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z" />
        <path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7" />
      </svg>
    );
  }
  if (id === "pages") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="8" y="3" width="11" height="14" rx="2.5" />
        <path d="M5 7v11a2.5 2.5 0 0 0 2.5 2.5H15" />
      </svg>
    );
  }
  if (id === "music") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

function PreviewTileCard({
  slot,
  sample,
  showTitles,
  enableGlowRing,
}: {
  slot: PreviewSlot;
  sample?: MenuPreviewTile;
  showTitles: boolean;
  enableGlowRing: boolean;
}) {
  const isWide = slot.colSpan > slot.rowSpan;
  const candidates = useMemo(() => {
    if (!sample || sample.kind !== "app") return [];
    const primary = isWide
      ? sample.wideCandidates ?? []
      : sample.squareCandidates ?? [];
    const secondary = isWide
      ? sample.squareCandidates ?? []
      : sample.wideCandidates ?? [];
    const merged: string[] = [];
    for (const u of [...primary, ...secondary]) {
      if (u && !merged.includes(u)) merged.push(u);
    }
    return merged;
  }, [sample, isWide]);

  const candidatesKey = candidates.join("|");
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    setImgIdx(0);
  }, [candidatesKey]);

  const currentSrc = imgIdx < candidates.length ? candidates[imgIdx] : undefined;
  const tileLabel = sample?.label || slot.fallbackTitle;

  const renderWidgetPreview = () => {
    const wt = sample?.widgetType ?? "clock";
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");

    if (wt === "clock") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-value">
            {hh}:{mm}
          </div>
          <div className="bento-preview-widget-sub">Horloge</div>
        </div>
      );
    }
    if (wt === "storage") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">SYSTÈME</div>
          <div className="bento-preview-widget-bar">
            <span style={{ width: "68%" }} />
          </div>
          <div className="bento-preview-widget-sub">Batterie &amp; Disque</div>
        </div>
      );
    }
    if (wt === "stats") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">STATS</div>
          <div className="bento-preview-widget-sub">Bibliothèque</div>
        </div>
      );
    }
    if (wt === "recent") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">REPRENDRE</div>
          <div className="bento-preview-widget-sub">Dernier jeu</div>
        </div>
      );
    }
    if (wt === "battery") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-value">85%</div>
          <div className="bento-preview-widget-sub">Batterie</div>
        </div>
      );
    }
    if (wt === "calendar") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">CALENDRIER</div>
          <div className="bento-preview-widget-value">{now.getDate()}</div>
        </div>
      );
    }
    if (wt === "random") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">AU HASARD</div>
          <div className="bento-preview-widget-sub">Backlog</div>
        </div>
      );
    }
    if (wt === "mostplayed") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">TOP JOUÉS</div>
          <div className="bento-preview-widget-sub">Classement</div>
        </div>
      );
    }
    if (wt === "recent_strip") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">RÉCENTS</div>
          <div className="bento-preview-widget-sub">Derniers jeux</div>
        </div>
      );
    }
    if (wt === "downloads") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">STEAM</div>
          <div className="bento-preview-widget-sub">Téléchargements</div>
        </div>
      );
    }
    if (wt === "achievements") {
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">🏆 SUCCÈS</div>
          <div className="bento-preview-widget-bar">
            <span style={{ width: "62%" }} />
          </div>
          <div className="bento-preview-widget-sub">Steam</div>
        </div>
      );
    }
    if (wt === "image") {
      const imgSrc = sample?.widgetText?.trim();
      if (imgSrc) {
        return (
          <img
            src={imgSrc}
            alt="Image"
            className="bento-preview-tile-img"
            draggable={false}
          />
        );
      }
      return (
        <div className="bento-preview-widget">
          <div className="bento-preview-widget-tag">IMAGE</div>
          <div className="bento-preview-widget-sub">Galerie / URL</div>
        </div>
      );
    }
    return (
      <div className="bento-preview-widget">
        <div className="bento-preview-widget-tag">MÉMO</div>
        <div className="bento-preview-widget-sub">
          {sample?.widgetText?.trim() || "Note rapide"}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`bento-preview-tile${
        slot.featured && enableGlowRing ? " is-featured" : ""
      }`}
      style={{
        gridColumn: `${slot.col} / span ${slot.colSpan}`,
        gridRow: `${slot.row} / span ${slot.rowSpan}`,
      }}
    >
      {sample?.kind === "widget" ? (
        renderWidgetPreview()
      ) : sample?.kind === "folder" ? (
        <div
          className="bento-preview-folder"
          style={{
            borderTop: `3px solid ${sample.folderColor || "#38b6ff"}`,
          }}
        >
          <span className="bento-preview-folder-name">{sample.label}</span>
          <span className="bento-preview-folder-count">
            {sample.folderCount ?? 0}
          </span>
        </div>
      ) : currentSrc ? (
        <img
          src={currentSrc}
          alt=""
          className="bento-preview-tile-img"
          draggable={false}
          onError={() => setImgIdx((prev) => prev + 1)}
        />
      ) : (
        <div
          className="bento-preview-tile-placeholder"
          style={
            sample?.accentHue !== undefined
              ? {
                  background: `linear-gradient(145deg, hsl(${sample.accentHue}, 52%, 40%), hsl(${(sample.accentHue + 35) % 360}, 58%, 24%))`,
                }
              : undefined
          }
        >
          {sample?.initials && (
            <span className="bento-preview-fallback-initials">
              {sample.initials}
            </span>
          )}
        </div>
      )}

      {showTitles && sample?.kind !== "widget" && (
        <div className="bento-preview-tile-caption">{tileLabel}</div>
      )}
    </div>
  );
}

function AndroidPageCard({
  index,
  pageCount,
  isCurrent,
  tileCount,
  cols,
  rows,
  tiles,
  registerRef,
  onSelect,
  onSetDefault,
  onMove,
  onDeleteOrClear,
  onDirection,
}: {
  index: number;
  pageCount: number;
  isCurrent: boolean;
  tileCount: number;
  cols: number;
  rows: number;
  tiles: PageMiniTile[];
  registerRef: (idx: number, refObj: any | null, prev?: any) => void;
  onSelect: () => void;
  onSetDefault: () => void;
  onMove: (delta: -1 | 1) => void;
  onDeleteOrClear: () => void;
  onDirection: (evt: GamepadEvent) => boolean;
}) {
  const navRef = useRef<any>(null);
  const isDefaultHome = index === 0;

  useEffect(() => {
    registerRef(index, navRef);
    return () => registerRef(index, null, navRef);
  }, [index, registerRef]);

  return (
    <Focusable
      {...({ navRef } as any)}
      className={`bento-android-page-card${
        isDefaultHome ? " is-home" : ""
      }${isCurrent ? " is-current" : ""}`}
      noFocusRing={true}
      onFocus={(e: FocusEvent<HTMLDivElement>) => {
        try {
          e.currentTarget.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
          });
        } catch {
          // ignore
        }
      }}
      onGamepadDirection={onDirection}
      onActivate={onSelect}
      onClick={onSelect}
      onOKActionDescription={`Ouvrir Page ${index + 1}`}
      onSecondaryButton={!isDefaultHome ? onSetDefault : undefined}
      onSecondaryActionDescription={
        !isDefaultHome ? "Définir comme accueil" : null
      }
      onOptionsButton={
        pageCount > 1 || tileCount > 0 ? onDeleteOrClear : undefined
      }
      onOptionsActionDescription={
        pageCount > 1
          ? `Supprimer Page ${index + 1}`
          : tileCount > 0
          ? "Vider la page"
          : null
      }
      onButtonDown={(evt: GamepadEvent): boolean => {
        const btn = evt?.detail?.button;
        if (btn === GamepadButton.BUMPER_LEFT && index > 0) {
          onMove(-1);
          return true;
        }
        if (btn === GamepadButton.BUMPER_RIGHT && index < pageCount - 1) {
          onMove(1);
          return true;
        }
        return false;
      }}
    >
      <div className="bento-android-page-head">
        <span className="bento-android-page-title">
          {isCurrent && <span className="bento-android-page-dot" />}
          Page {index + 1}
        </span>
        <span className="bento-android-page-count">
          {tileCount === 0
            ? "Vide"
            : `${tileCount} tuile${tileCount > 1 ? "s" : ""}`}
        </span>
      </div>

      <div
        className="bento-android-page-grid"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          aspectRatio: `${cols} / ${rows}`,
        }}
      >
        {Array.from({ length: cols * rows }).map((_, cellIdx) => {
          const c = cellIdx % cols;
          const r = Math.floor(cellIdx / cols);
          return (
            <div
              key={`slot-${c}-${r}`}
              className="bento-android-mini-slot"
              style={{
                gridColumn: c + 1,
                gridRow: r + 1,
              }}
            />
          );
        })}

        {tiles.map((t) => (
          <div
            key={t.id}
            className={`bento-android-mini-tile is-${t.kind}`}
            style={{
              gridColumn: `${t.col + 1} / span ${t.colSpan}`,
              gridRow: `${t.row + 1} / span ${t.rowSpan}`,
              ...(t.kind === "app" && !t.image && t.accentHue !== undefined
                ? {
                    background: `linear-gradient(135deg, hsl(${t.accentHue}, 52%, 42%), hsl(${(t.accentHue + 36) % 360}, 56%, 24%))`,
                  }
                : t.kind === "folder" && t.folderColor
                ? { borderTop: `2px solid ${t.folderColor}` }
                : {}),
            }}
          >
            {t.kind === "app" && t.image ? (
              <img
                src={t.image}
                alt=""
                className="bento-android-mini-img"
                draggable={false}
              />
            ) : t.kind === "app" ? (
              <span className="bento-android-mini-text">
                {t.initials?.slice(0, 2) || ""}
              </span>
            ) : t.kind === "folder" ? (
              <svg
                viewBox="0 0 24 24"
                width="13"
                height="13"
                fill="currentColor"
                opacity={0.78}
              >
                <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
              </svg>
            ) : (
              <span className="bento-android-mini-widget-bar" />
            )}
          </div>
        ))}
      </div>

      <div
        className={`bento-android-home-bar${isDefaultHome ? " is-home" : ""}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill={isDefaultHome ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.8V20a1 1 0 0 0 1 1h4.5v-5.5h3V21H18a1 1 0 0 0 1-1V9.8" />
        </svg>
        {isDefaultHome && (
          <span className="bento-android-home-label">Accueil</span>
        )}
      </div>
    </Focusable>
  );
}

function SettingToggle({ checked }: { checked: boolean }) {
  return (
    <span
      className={`bento-setting-toggle${checked ? " is-on" : ""}`}
      aria-hidden="true"
    >
      <span className="bento-setting-toggle-thumb" />
    </span>
  );
}

function SettingStepper({ value }: { value: string }) {
  return (
    <span className="bento-setting-stepper">
      <span className="bento-setting-arrow" aria-hidden="true">
        ‹
      </span>
      <span className="bento-setting-stepper-val">{value}</span>
      <span className="bento-setting-arrow" aria-hidden="true">
        ›
      </span>
    </span>
  );
}

function SettingChevron({ label }: { label?: string }) {
  return (
    <span className="bento-setting-chev-wrap">
      {label && <span className="bento-settings-row-val">{label}</span>}
      <span className="bento-setting-chev" aria-hidden="true">
        ›
      </span>
    </span>
  );
}

export function HamburgerMenu({
  isOpen,
  isEditMode,
  selectedCount,
  currentPage,
  pageCount,
  pageTileCounts,
  gridPreset,
  theme,
  showTileBorders,
  showTitles,
  tileRadius,
  enableGlowRing,
  enableAnimations,
  loopPages,
  quickLaunchMode,
  bgmEnabled,
  bgmTrack,
  bgmTrackLabel,
  bgmVolume,
  bgmPauseInGame,
  bgmShuffle,
  bgmFavoriteTracks = [],
  sgdbApiKey,
  sgdbBatchBusy,
  sgdbBatchStatus,
  hasNativeFallback,
  previewTiles = [],
  pagesPreview = [],
  onClose,
  onOpenPicker,
  onToggleEditMode,
  onToggleGridPreset,
  onSelectPage,
  onAddPage,
  onMovePage,
  onClearPage,
  onDeletePageAt,
  onToggleLoopPages,
  onToggleQuickLaunch,
  onToggleBgmEnabled,
  onChangeBgmVolume,
  onToggleBgmPauseInGame,
  onToggleBgmShuffle,
  onToggleBgmFavorite,
  onSelectBgmTrack,
  onSaveSgdbApiKey,
  onBatchDownloadSgdb,
  onCycleTheme,
  onToggleTileBorders,
  onToggleTitles,
  onCycleTileRadius,
  onToggleGlowRing,
  onToggleAnimations,
  onSwitchToNative,
}: HamburgerMenuProps) {
  const t = useT();
  const [openSection, setOpenSection] = useState<RailSection | null>(null);
  const [showKeyEditor, setShowKeyEditor] = useState(false);
  const [keyDraft, setKeyDraft] = useState(sgdbApiKey);
  const [keySavedFlash, setKeySavedFlash] = useState(false);
  const [pendingDeletePage, setPendingDeletePage] = useState<{
    idx: number;
    isClear: boolean;
  } | null>(null);

  // Music Player state
  const [musicTab, setMusicTab] = useState<MusicFilterTab>("local");
  const [localTracks, setLocalTracks] = useState<LocalMusicTrack[]>([]);
  const [loadingMusic, setLoadingMusic] = useState(false);
  const [bgmStatus, setBgmStatus] = useState<string | null>(() => getBgmStatus());
  const [showBgmUrlEditor, setShowBgmUrlEditor] = useState(false);
  const [bgmUrlDraft, setBgmUrlDraft] = useState("");

  const railPersonalizeRef = useRef<any>(null);
  const railPagesRef = useRef<any>(null);
  const railMusicRef = useRef<any>(null);
  const railSettingsRef = useRef<any>(null);
  const personalizeFirstRef = useRef<any>(null);
  const settingsFirstRef = useRef<any>(null);
  const musicFirstNavRef = useRef<any>(null);
  const musicPlayBtnRef = useRef<any>(null);
  const musicVolumeSliderRef = useRef<any>(null);
  const musicVolTrackRef = useRef<HTMLDivElement>(null);
  const lastNonZeroVolRef = useRef<number>(bgmVolume > 0 ? bgmVolume : 40);
  const pagesLoopBtnRef = useRef<any>(null);
  const addPageCardRef = useRef<any>(null);
  const pageCardNavMapRef = useRef<Map<number, any>>(new Map());
  const musicTopTabLocalRef = useRef<any>(null);
  const musicTopTabFavRef = useRef<any>(null);
  const musicTopShuffleRef = useRef<any>(null);
  const musicTopUrlRef = useRef<any>(null);

  const getMusicTabRef = (tab: MusicFilterTab) => {
    return tab === "favorites" ? musicTopTabFavRef : musicTopTabLocalRef;
  };

  const getRailRef = (sec: RailSection) => {
    if (sec === "personalize") return railPersonalizeRef;
    if (sec === "pages") return railPagesRef;
    if (sec === "music") return railMusicRef;
    return railSettingsRef;
  };

  const scrollRowIntoView = (e: FocusEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (bgmVolume > 0) lastNonZeroVolRef.current = bgmVolume;
  }, [bgmVolume]);

  useEffect(() => {
    setBgmStatus(getBgmStatus());
    return subscribeBgmStatus(setBgmStatus);
  }, []);

  const registerPageCardRef = useCallback(
    (idx: number, refObj: any | null, prev?: any) => {
      if (refObj) {
        pageCardNavMapRef.current.set(idx, refObj);
      } else if (!prev || pageCardNavMapRef.current.get(idx) === prev) {
        pageCardNavMapRef.current.delete(idx);
      }
    },
    []
  );

  const focusPageItem = (idx: number): boolean => {
    if (idx === pageCount) {
      if (addPageCardRef.current?.TakeFocus) {
        addPageCardRef.current.TakeFocus();
        return true;
      }
      return false;
    }
    const r = pageCardNavMapRef.current.get(idx);
    if (r?.current?.TakeFocus) {
      r.current.TakeFocus();
      return true;
    }
    return false;
  };

  useEffect(() => {
    setKeyDraft(sgdbApiKey);
  }, [sgdbApiKey]);

  const refreshLocalMusic = () => {
    setLoadingMusic(true);
    void fetchLocalMusicTracks().then((items) => {
      setLocalTracks(items);
      setLoadingMusic(false);
    });
  };

  useEffect(() => {
    if (!isOpen) {
      setOpenSection(null);
      setShowKeyEditor(false);
      setKeySavedFlash(false);
      setShowBgmUrlEditor(false);
      setPendingDeletePage(null);
      return;
    }
    const t = window.setTimeout(() => {
      railPersonalizeRef.current?.TakeFocus?.();
    }, 35);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !openSection) return;
    if (openSection === "music") {
      refreshLocalMusic();
      setBgmUrlDraft(
        bgmTrack.startsWith("http://") || bgmTrack.startsWith("https://")
          ? bgmTrack
          : ""
      );
    }
    const focusPanelEntry = () => {
      if (openSection === "personalize") {
        personalizeFirstRef.current?.TakeFocus?.();
      } else if (openSection === "pages") {
        if (!focusPageItem(currentPage)) {
          focusPageItem(0);
        }
      } else if (openSection === "music") {
        if (musicFirstNavRef.current?.TakeFocus) {
          musicFirstNavRef.current.TakeFocus();
        } else {
          musicPlayBtnRef.current?.TakeFocus?.();
        }
      } else if (openSection === "settings") {
        settingsFirstRef.current?.TakeFocus?.();
      }
    };

    const t1 = window.setTimeout(focusPanelEntry, 45);
    const t2 = window.setTimeout(() => {
      // Safety retry for SteamOS Focusable registration when switching sections
      if (openSection === "personalize") {
        personalizeFirstRef.current?.TakeFocus?.();
      }
    }, 125);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isOpen, openSection]);

  const favoriteTrackSet = useMemo(
    () => new Set<string>(bgmFavoriteTracks),
    [bgmFavoriteTracks]
  );

  // Active track list for Music Player (Locales or Favoris)
  const visibleTracks = useMemo(() => {
    const locals = localTracks.map((l) => ({
      id: l.path,
      title: l.title,
      source: l.source,
    }));
    if (musicTab === "favorites") {
      return locals.filter((t) => favoriteTrackSet.has(t.id));
    }
    return locals;
  }, [localTracks, favoriteTrackSet, musicTab]);

  if (!isOpen) return null;

  const themeLabel =
    theme === "bento-slate"
      ? t("Clair Maquette", "Light Bento")
      : theme === "iisu-dark"
      ? t("Stiim Sombre", "Stiim Dark")
      : theme === "wiiu-light"
      ? t("Wii U Clair", "Wii U Light")
      : t("Stiim Néon", "Stiim Neon");

  const railLabel = (id: RailSection) =>
    id === "personalize"
      ? t("Personnalisation", "Personalization")
      : id === "pages"
      ? t("Gestion des pages", "Page Manager")
      : id === "music"
      ? t("Musique", "Music")
      : t("Paramètres", "Settings");

  const isDense = gridPreset === "6x3";
  const pageGridCols = isDense ? 6 : 5;
  const pageGridRows = 3;
  const previewSlots = isDense ? PREVIEW_SLOTS_6X3 : PREVIEW_SLOTS_5X3;
  const previewCols = isDense ? 4 : 3;

  const handleBack = () => {
    if (pendingDeletePage) {
      const returnIdx = pendingDeletePage.idx;
      playSteamUiSound(SteamUiSound.HideModal);
      setPendingDeletePage(null);
      window.setTimeout(() => focusPageItem(returnIdx), 25);
    } else if (showKeyEditor) {
      playSteamUiSound(SteamUiSound.HideModal);
      setShowKeyEditor(false);
    } else if (showBgmUrlEditor) {
      playSteamUiSound(SteamUiSound.HideModal);
      setShowBgmUrlEditor(false);
      window.setTimeout(() => {
        musicTopUrlRef.current?.TakeFocus?.();
      }, 25);
    } else if (openSection) {
      const prevSec = openSection;
      playSteamUiSound(SteamUiSound.HideModal);
      setOpenSection(null);
      window.setTimeout(() => {
        getRailRef(prevSec).current?.TakeFocus?.();
      }, 30);
    } else {
      onClose();
    }
  };

  const focusActiveRailItem = () => {
    const target = openSection ?? "personalize";
    playSteamUiSound(SteamUiSound.BasicNav);
    getRailRef(target).current?.TakeFocus?.();
  };

  const focusMusicPrimary = () => {
    if (musicFirstNavRef.current?.TakeFocus) {
      musicFirstNavRef.current.TakeFocus();
    } else if (musicPlayBtnRef.current?.TakeFocus) {
      musicPlayBtnRef.current.TakeFocus();
    }
  };

  const handleOpenSection = (sec: RailSection) => {
    if (openSection === sec) {
      // Already open -> jump focus straight into panel
      if (sec === "personalize") {
        personalizeFirstRef.current?.TakeFocus?.();
      } else if (sec === "music") {
        focusMusicPrimary();
      } else if (sec === "pages") {
        if (!focusPageItem(currentPage)) focusPageItem(0);
      } else if (sec === "settings") {
        settingsFirstRef.current?.TakeFocus?.();
      }
      return;
    }
    playSteamUiSound(SteamUiSound.ShowModal);
    setOpenSection(sec);
  };

  const handleSaveApiKey = () => {
    const trimmed = keyDraft.trim();
    playSteamUiSound(SteamUiSound.ToggleOn);
    onSaveSgdbApiKey(trimmed);
    setShowKeyEditor(false);
    setKeySavedFlash(true);
    window.setTimeout(() => setKeySavedFlash(false), 2400);
  };

  const handleApplyBgmUrl = () => {
    const trimmed = bgmUrlDraft.trim();
    if (!trimmed) {
      playSteamUiSound(SteamUiSound.FailedNav);
      return;
    }
    playSteamUiSound(SteamUiSound.ToggleOn);
    onSelectBgmTrack(trimmed, "Flux audio URL");
    setShowBgmUrlEditor(false);
  };

  const stepTrack = (delta: number) => {
    const list = visibleTracks;
    if (list.length === 0) return;
    const curIdx = list.findIndex((t) => t.id === bgmTrack);
    const nextIdx =
      curIdx < 0 ? 0 : (curIdx + delta + list.length) % list.length;
    const next = list[nextIdx];
    if (next) {
      playSteamUiSound(SteamUiSound.ChangeTabs);
      onSelectBgmTrack(next.id, next.title);
    }
  };

  const stepMusicTab = (delta: number) => {
    const order: MusicFilterTab[] = ["local", "favorites"];
    const idx = order.indexOf(musicTab);
    const next = order[(idx + delta + order.length) % order.length];
    playSteamUiSound(SteamUiSound.ChangeTabs);
    setMusicTab(next);
  };

  return (
    <div
      className="bento-overlay-backdrop is-minus-shell"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className={`bento-minus-shell${openSection ? " has-panel" : ""}`}
        flow-children="row"
        noFocusRing={true}
        onCancelButton={handleBack}
        onCancelActionDescription={
          openSection ? t("Retour", "Back") : t("Fermer", "Close")
        }
        onButtonDown={(evt: GamepadEvent): boolean => {
          if (
            evt?.detail?.button === GamepadButton.SELECT &&
            !evt?.detail?.is_repeat
          ) {
            onClose();
            return true;
          }
          return false;
        }}
        {...({ retainFocus: true } as any)}
      >
        {/* Left Vertical Icon-Only Dock Rail */}
        <Focusable
          className="bento-minus-rail"
          flow-children="column"
          noFocusRing={true}
        >
          {RAIL_ITEMS.map((item, idx) => {
            const isActive = openSection === item.id;
            return (
              <Focusable
                key={item.id}
                {...({
                  navRef: getRailRef(item.id),
                  autoFocus: item.id === "personalize" && !openSection,
                  preferredFocus: isActive || (!openSection && item.id === "personalize"),
                } as any)}
                className={`bento-minus-rail-btn${isActive ? " is-active" : ""}`}
                title={railLabel(item.id)}
                aria-label={railLabel(item.id)}
                noFocusRing={true}
                onActivate={() => handleOpenSection(item.id)}
                onClick={() => handleOpenSection(item.id)}
                onGamepadDirection={(evt: GamepadEvent): boolean => {
                  const btn = evt?.detail?.button;
                  if (btn === GamepadButton.DIR_RIGHT) {
                    handleOpenSection(item.id);
                    return true;
                  }
                  if (btn === GamepadButton.DIR_UP) {
                    const prev =
                      RAIL_ITEMS[
                        (idx - 1 + RAIL_ITEMS.length) % RAIL_ITEMS.length
                      ];
                    playSteamUiSound(SteamUiSound.BasicNav);
                    getRailRef(prev.id).current?.TakeFocus?.();
                    return true;
                  }
                  if (btn === GamepadButton.DIR_DOWN) {
                    const next = RAIL_ITEMS[(idx + 1) % RAIL_ITEMS.length];
                    playSteamUiSound(SteamUiSound.BasicNav);
                    getRailRef(next.id).current?.TakeFocus?.();
                    return true;
                  }
                  return false;
                }}
                onOKActionDescription={railLabel(item.id)}
              >
                <span className="bento-minus-rail-icon" aria-hidden="true">
                  <RailIcon id={item.id} />
                </span>
              </Focusable>
            );
          })}
        </Focusable>

        {/* Right Large Floating Content Panel (opens next to the rail when a section is selected) */}
        {openSection && (
          <Focusable
            key={`minus-panel-${openSection}`}
            className="bento-minus-panel"
            flow-children="column"
            noFocusRing={true}
            onButtonDown={(evt: GamepadEvent): boolean => {
              if (openSection === "music") {
                const btn = evt?.detail?.button;
                if (btn === GamepadButton.BUMPER_LEFT) {
                  stepMusicTab(-1);
                  return true;
                }
                if (btn === GamepadButton.BUMPER_RIGHT) {
                  stepMusicTab(1);
                  return true;
                }
                if (btn === GamepadButton.TRIGGER_LEFT) {
                  playSteamUiSound(SteamUiSound.SliderDown);
                  onChangeBgmVolume(Math.max(0, bgmVolume - 10));
                  return true;
                }
                if (btn === GamepadButton.TRIGGER_RIGHT) {
                  playSteamUiSound(SteamUiSound.SliderUp);
                  onChangeBgmVolume(Math.min(100, bgmVolume + 10));
                  return true;
                }
              }
              return false;
            }}
          >
            {/* ================= SECTION 1: PERSONNALISATION ================= */}
            {openSection === "personalize" && (
              <div className="bento-minus-split">
                <div className="bento-settings-col-left">
                  <div className="bento-settings-heading">
                    {t("Personnalisation", "Personalization")}
                  </div>

                  <Focusable
                    className="bento-settings-list"
                    flow-children="column"
                    noFocusRing={true}
                    onGamepadDirection={(evt: GamepadEvent): boolean => {
                      if (evt?.detail?.button === GamepadButton.DIR_LEFT) {
                        focusActiveRailItem();
                        return true;
                      }
                      return false;
                    }}
                  >
                    <Focusable
                      {...({
                        navRef: personalizeFirstRef,
                        autoFocus: true,
                        preferredFocus: true,
                      } as any)}
                      className="bento-settings-row"
                      noFocusRing={true}
                      onFocus={scrollRowIntoView}
                      onActivate={onCycleTheme}
                      onClick={onCycleTheme}
                    >
                      <span className="bento-settings-row-label">
                        {t("Thème visuel", "Visual Theme")}
                      </span>
                      <SettingStepper value={themeLabel} />
                    </Focusable>

                    <Focusable
                      className="bento-settings-row"
                      noFocusRing={true}
                      onFocus={scrollRowIntoView}
                      onActivate={onToggleGridPreset}
                      onClick={onToggleGridPreset}
                    >
                      <span className="bento-settings-row-label">
                        {t("Format de grille", "Grid Format")}
                      </span>
                      <SettingStepper value={isDense ? "3×6" : "3×5"} />
                    </Focusable>

                    <Focusable
                      className="bento-settings-row"
                      noFocusRing={true}
                      onFocus={scrollRowIntoView}
                      onActivate={onToggleTileBorders}
                      onClick={onToggleTileBorders}
                    >
                      <span className="bento-settings-row-label">
                        {t("Bordures des cases", "Tile Borders")}
                      </span>
                      <SettingToggle checked={showTileBorders} />
                    </Focusable>

                    <Focusable
                      className="bento-settings-row"
                      noFocusRing={true}
                      onFocus={scrollRowIntoView}
                      onActivate={onToggleTitles}
                      onClick={onToggleTitles}
                    >
                      <span className="bento-settings-row-label">
                        {t("Titres sur les tuiles", "Tile Titles")}
                      </span>
                      <SettingToggle checked={showTitles} />
                    </Focusable>

                    <Focusable
                      className="bento-settings-row"
                      noFocusRing={true}
                      onFocus={scrollRowIntoView}
                      onActivate={onCycleTileRadius}
                      onClick={onCycleTileRadius}
                    >
                      <span className="bento-settings-row-label">
                        {t("Arrondi des tuiles", "Corner Radius")}
                      </span>
                      <SettingStepper value={`${tileRadius} px`} />
                    </Focusable>

                    <Focusable
                      className="bento-settings-row"
                      noFocusRing={true}
                      onFocus={scrollRowIntoView}
                      onActivate={onToggleGlowRing}
                      onClick={onToggleGlowRing}
                    >
                      <span className="bento-settings-row-label">
                        {t("Halo de sélection", "Focus Glow Ring")}
                      </span>
                      <SettingToggle checked={enableGlowRing} />
                    </Focusable>

                    <Focusable
                      className="bento-settings-row"
                      noFocusRing={true}
                      onFocus={scrollRowIntoView}
                      onActivate={onToggleAnimations}
                      onClick={onToggleAnimations}
                    >
                      <span className="bento-settings-row-label">
                        {t("Animations", "Animations")}
                      </span>
                      <SettingToggle checked={enableAnimations} />
                    </Focusable>
                  </Focusable>
                </div>

                <div className="bento-settings-divider" aria-hidden="true" />

                <div className="bento-settings-col-right" aria-hidden="true">
                  <div className="bento-settings-preview-header">
                    <div className="bento-settings-heading is-preview">
                      {t("Aperçu", "Preview")}
                    </div>
                    <span className="bento-settings-preview-meta">
                      {themeLabel} • {isDense ? "3×6" : "3×5"}
                    </span>
                  </div>

                  <div
                    className={`bento-preview-canvas iisu-theme-${theme}${
                      showTileBorders ? " with-tile-borders" : ""
                    }`}
                    style={{ ["--iisu-radius" as string]: `${tileRadius}px` }}
                  >
                    <div
                      className="bento-preview-grid"
                      style={{
                        gridTemplateColumns: `repeat(${previewCols}, minmax(0, 1fr))`,
                      }}
                    >
                      {previewSlots.map((slot, idx) => (
                        <PreviewTileCard
                          key={`${slot.col}-${slot.row}-${idx}`}
                          slot={slot}
                          sample={previewTiles[idx]}
                          showTitles={showTitles}
                          enableGlowRing={enableGlowRing}
                        />
                      ))}
                    </div>

                    <div className="bento-preview-dots">
                      {Array.from({ length: Math.max(1, pageCount) }).map(
                        (_, i) => (
                          <span
                            key={i}
                            className={`bento-preview-dot${
                              i === currentPage ? " is-active" : ""
                            }`}
                          />
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= SECTION 2: GESTION DES PAGES (Android-Style Overview Grid) ================= */}
            {openSection === "pages" && (() => {
              const cardsPerRow = 3;
              const totalCards = pageCount + 1; // +1 for "Ajouter une page" card
              const handlePageCardDir = (
                evt: GamepadEvent,
                idx: number
              ): boolean => {
                const btn = evt?.detail?.button;
                const col = idx % cardsPerRow;
                if (btn === GamepadButton.DIR_LEFT) {
                  if (col === 0) {
                    focusActiveRailItem();
                  } else {
                    playSteamUiSound(SteamUiSound.BasicNav);
                    focusPageItem(idx - 1);
                  }
                  return true;
                }
                if (btn === GamepadButton.DIR_RIGHT) {
                  if (col < cardsPerRow - 1 && idx + 1 < totalCards) {
                    playSteamUiSound(SteamUiSound.BasicNav);
                    focusPageItem(idx + 1);
                  }
                  return true;
                }
                if (btn === GamepadButton.DIR_UP) {
                  playSteamUiSound(SteamUiSound.BasicNav);
                  if (idx >= cardsPerRow) {
                    focusPageItem(idx - cardsPerRow);
                  } else {
                    pagesLoopBtnRef.current?.TakeFocus?.();
                  }
                  return true;
                }
                if (btn === GamepadButton.DIR_DOWN) {
                  if (idx + cardsPerRow < totalCards) {
                    playSteamUiSound(SteamUiSound.BasicNav);
                    focusPageItem(idx + cardsPerRow);
                    return true;
                  }
                  const curRow = Math.floor(idx / cardsPerRow);
                  const lastRow = Math.floor((totalCards - 1) / cardsPerRow);
                  if (curRow < lastRow) {
                    playSteamUiSound(SteamUiSound.BasicNav);
                    focusPageItem(totalCards - 1);
                    return true;
                  }
                  return true;
                }
                return false;
              };

              return (
                <div className="bento-pages-android-shell">
                  <div className="bento-pages-android-topbar">
                    <div className="bento-pages-android-titles">
                      <div className="bento-settings-heading">
                        {t("Gestion des pages", "Page Manager")}
                      </div>
                      <div className="bento-pages-android-hints">
                        {t(
                          "X accueil • L1/R1 déplacer",
                          "X set home • L1/R1 reorder"
                        )}
                      </div>
                    </div>

                    <Focusable
                      {...({ navRef: pagesLoopBtnRef } as any)}
                      className={`bento-pages-loop-pill${
                        loopPages ? " is-active" : ""
                      }`}
                      noFocusRing={true}
                      onGamepadDirection={(evt: GamepadEvent): boolean => {
                        const btn = evt?.detail?.button;
                        if (btn === GamepadButton.DIR_LEFT) {
                          focusActiveRailItem();
                          return true;
                        }
                        if (btn === GamepadButton.DIR_DOWN) {
                          playSteamUiSound(SteamUiSound.BasicNav);
                          if (!focusPageItem(currentPage)) focusPageItem(0);
                          return true;
                        }
                        if (
                          btn === GamepadButton.DIR_UP ||
                          btn === GamepadButton.DIR_RIGHT
                        ) {
                          return true;
                        }
                        return false;
                      }}
                      onActivate={onToggleLoopPages}
                      onClick={onToggleLoopPages}
                      onOKActionDescription={t("Boucler les pages", "Loop pages")}
                    >
                      {t("Boucler", "Loop")} :{" "}
                      {loopPages ? t("Oui", "On") : t("Non", "Off")}
                    </Focusable>
                  </div>

                  <div className="bento-pages-android-scroll">
                    <Focusable
                      className="bento-pages-android-grid"
                      flow-children="grid"
                      noFocusRing={true}
                    >
                      {Array.from({ length: pageCount }).map((_, idx) => (
                        <AndroidPageCard
                          key={`android-page-${idx}`}
                          index={idx}
                          pageCount={pageCount}
                          isCurrent={idx === currentPage}
                          tileCount={pageTileCounts[idx] ?? 0}
                          cols={pageGridCols}
                          rows={pageGridRows}
                          tiles={pagesPreview[idx] ?? []}
                          registerRef={registerPageCardRef}
                          onSelect={() => {
                            playSteamUiSound(SteamUiSound.DefaultOk);
                            onSelectPage(idx);
                            onClose();
                          }}
                          onSetDefault={() => {
                            playSteamUiSound(SteamUiSound.ToggleOn);
                            onMovePage(idx, 0);
                            window.setTimeout(() => focusPageItem(0), 40);
                          }}
                          onMove={(delta) => {
                            const target = idx + delta;
                            if (target < 0 || target >= pageCount) return;
                            playSteamUiSound(SteamUiSound.ChangeTabs);
                            onMovePage(idx, target);
                            window.setTimeout(() => focusPageItem(target), 40);
                          }}
                          onDeleteOrClear={() => {
                            playSteamUiSound(SteamUiSound.ShowModal);
                            setPendingDeletePage({
                              idx,
                              isClear: pageCount <= 1,
                            });
                          }}
                          onDirection={(evt) => handlePageCardDir(evt, idx)}
                        />
                      ))}

                      {/* Add New Page "+" Card */}
                      <Focusable
                        {...({ navRef: addPageCardRef } as any)}
                        className="bento-android-page-card is-add"
                        noFocusRing={true}
                        onFocus={scrollRowIntoView}
                        onGamepadDirection={(evt) =>
                          handlePageCardDir(evt, pageCount)
                        }
                        onActivate={() => {
                          playSteamUiSound(SteamUiSound.ToggleOn);
                          onAddPage();
                        }}
                        onClick={() => {
                          playSteamUiSound(SteamUiSound.ToggleOn);
                          onAddPage();
                        }}
                        onOKActionDescription={t("Ajouter une page", "Add page")}
                      >
                        <span className="bento-android-add-plus">+</span>
                        <span className="bento-android-add-label">
                          {t("Nouvelle page", "New Page")}
                        </span>
                      </Focusable>
                    </Focusable>
                  </div>
                </div>
              );
            })()}

            {/* ================= SECTION 3: MUSIQUE (iiSU Music Player adapted to SteamOS DA) ================= */}
            {openSection === "music" && (
              <div className="bento-music-shell">
                {/* Top Pill Tabs Bar (L1 | Locales • Favoris | R1 + Shuffle + URL + Scan) */}
                <Focusable
                  className="bento-music-topbar"
                  flow-children="row"
                  noFocusRing={true}
                >
                  <div className="bento-music-tabs-pill">
                    <span className="bento-sgdb-bumper">L1</span>
                    <Focusable
                      className="bento-music-tabs"
                      flow-children="row"
                      noFocusRing={true}
                    >
                      {(
                        [
                          { id: "local", label: t("Locales", "Local") },
                          { id: "favorites", label: t("Favoris", "Favorites") },
                        ] as const
                      ).map((t, tIdx, arr) => (
                        <Focusable
                          key={t.id}
                          {...({ navRef: getMusicTabRef(t.id) } as any)}
                          className={`bento-music-tab${
                            musicTab === t.id ? " is-active" : ""
                          }`}
                          noFocusRing={true}
                          onActivate={() => {
                            playSteamUiSound(SteamUiSound.ChangeTabs);
                            setMusicTab(t.id);
                          }}
                          onClick={() => {
                            playSteamUiSound(SteamUiSound.ChangeTabs);
                            setMusicTab(t.id);
                          }}
                          onGamepadDirection={(evt: GamepadEvent): boolean => {
                            const btn = evt?.detail?.button;
                            if (btn === GamepadButton.DIR_LEFT) {
                              if (tIdx === 0) {
                                focusActiveRailItem();
                              } else {
                                playSteamUiSound(SteamUiSound.BasicNav);
                                getMusicTabRef(arr[tIdx - 1].id).current?.TakeFocus?.();
                              }
                              return true;
                            }
                            if (btn === GamepadButton.DIR_RIGHT) {
                              playSteamUiSound(SteamUiSound.BasicNav);
                              if (tIdx < arr.length - 1) {
                                getMusicTabRef(arr[tIdx + 1].id).current?.TakeFocus?.();
                              } else {
                                musicTopShuffleRef.current?.TakeFocus?.();
                              }
                              return true;
                            }
                            if (btn === GamepadButton.DIR_DOWN) {
                              playSteamUiSound(SteamUiSound.BasicNav);
                              focusMusicPrimary();
                              return true;
                            }
                            return false;
                          }}
                        >
                          {t.label}
                        </Focusable>
                      ))}
                    </Focusable>
                    <span className="bento-sgdb-bumper">R1</span>
                  </div>

                  <Focusable
                    className="bento-music-top-actions"
                    flow-children="row"
                    noFocusRing={true}
                  >
                    <Focusable
                      {...({ navRef: musicTopShuffleRef } as any)}
                      className={`bento-music-icon-btn${
                        bgmShuffle ? " is-active" : ""
                      }`}
                      noFocusRing={true}
                      onActivate={onToggleBgmShuffle}
                      onClick={onToggleBgmShuffle}
                      onGamepadDirection={(evt: GamepadEvent): boolean => {
                        const btn = evt?.detail?.button;
                        if (btn === GamepadButton.DIR_LEFT) {
                          playSteamUiSound(SteamUiSound.BasicNav);
                          musicTopTabFavRef.current?.TakeFocus?.();
                          return true;
                        }
                        if (btn === GamepadButton.DIR_DOWN) {
                          playSteamUiSound(SteamUiSound.BasicNav);
                          focusMusicPrimary();
                          return true;
                        }
                        return false;
                      }}
                      onOKActionDescription="Lecture aléatoire"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="16"
                        height="16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="16 3 21 3 21 8" />
                        <line x1="4" y1="20" x2="21" y2="3" />
                        <polyline points="21 16 21 21 16 21" />
                        <line x1="15" y1="15" x2="21" y2="21" />
                        <line x1="4" y1="4" x2="9" y2="9" />
                      </svg>
                    </Focusable>

                    <Focusable
                      {...({ navRef: musicTopUrlRef } as any)}
                      className={`bento-music-icon-btn${
                        showBgmUrlEditor ? " is-active" : ""
                      }`}
                      noFocusRing={true}
                      onActivate={() => {
                        playSteamUiSound(SteamUiSound.DefaultOk);
                        setShowBgmUrlEditor((v) => !v);
                      }}
                      onClick={() => {
                        playSteamUiSound(SteamUiSound.DefaultOk);
                        setShowBgmUrlEditor((v) => !v);
                      }}
                      onGamepadDirection={(evt: GamepadEvent): boolean => {
                        if (evt?.detail?.button === GamepadButton.DIR_DOWN && !showBgmUrlEditor) {
                          playSteamUiSound(SteamUiSound.BasicNav);
                          focusMusicPrimary();
                          return true;
                        }
                        return false;
                      }}
                      onOKActionDescription="URL audio"
                    >
                      URL
                    </Focusable>

                    <Focusable
                      className="bento-music-icon-btn"
                      noFocusRing={true}
                      onActivate={() => {
                        playSteamUiSound(SteamUiSound.DefaultOk);
                        refreshLocalMusic();
                      }}
                      onClick={() => {
                        playSteamUiSound(SteamUiSound.DefaultOk);
                        refreshLocalMusic();
                      }}
                      onGamepadDirection={(evt: GamepadEvent): boolean => {
                        const btn = evt?.detail?.button;
                        if (btn === GamepadButton.DIR_DOWN) {
                          playSteamUiSound(SteamUiSound.BasicNav);
                          focusMusicPrimary();
                          return true;
                        }
                        if (btn === GamepadButton.DIR_RIGHT) {
                          return true;
                        }
                        return false;
                      }}
                      onOKActionDescription="Actualiser les musiques"
                    >
                      {loadingMusic ? (
                        "..."
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          width="15"
                          height="15"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                          <polyline points="21 3 21 9 15 9" />
                        </svg>
                      )}
                    </Focusable>
                  </Focusable>
                </Focusable>

                {showBgmUrlEditor && (
                  <Focusable
                    className="bento-sgdb-search-row"
                    flow-children="row"
                    noFocusRing={true}
                  >
                    <SteamTextInput
                      focusOnMount={true}
                      placeholder="https://.../musique.mp3"
                      value={bgmUrlDraft}
                      onChange={(val) => setBgmUrlDraft(val)}
                      onEnter={handleApplyBgmUrl}
                    />
                    <Focusable
                      className="bento-media-hub-key-save"
                      noFocusRing={true}
                      onActivate={handleApplyBgmUrl}
                      onClick={handleApplyBgmUrl}
                    >
                      OK
                    </Focusable>
                  </Focusable>
                )}

                {/* Full-Width Track List (Locales or Favoris) */}
                <div className="bento-music-body is-single-col">
                  <div className="bento-music-tracks-col">
                    <div className="bento-music-tracks-head">
                      <div className="bento-music-tracks-title">
                        {musicTab === "favorites"
                          ? t("Musiques favorites", "Favorite Tracks")
                          : t("Musiques locales", "Local Music")}
                      </div>
                      <div className="bento-music-tracks-sub">
                        {visibleTracks.length}{" "}
                        {t(
                          `piste${visibleTracks.length > 1 ? "s" : ""}`,
                          `track${visibleTracks.length > 1 ? "s" : ""}`
                        )}{" "}
                        • {t("Y favori", "Y favorite")} • L2/R2 volume
                      </div>
                    </div>

                    <Focusable
                      className="bento-music-tracks-list"
                      flow-children="column"
                      noFocusRing={true}
                      onGamepadDirection={(evt: GamepadEvent): boolean => {
                        const btn = evt?.detail?.button;
                        if (btn === GamepadButton.DIR_LEFT) {
                          focusActiveRailItem();
                          return true;
                        }
                        if (btn === GamepadButton.DIR_RIGHT) {
                          return true;
                        }
                        return false;
                      }}
                    >
                      {visibleTracks.length === 0 ? (
                        <div className="bento-music-empty">
                          {musicTab === "favorites"
                            ? t(
                                "Aucun favori. Appuyez sur Y sur une piste locale pour l'ajouter ici.",
                                "No favorites yet. Press Y on any local track to add it here."
                              )
                            : t(
                                "Déposez vos MP3 / OGG / FLAC / WAV dans ~/Music ou ~/Downloads.",
                                "Place your MP3 / OGG / FLAC / WAV files in ~/Music or ~/Downloads."
                              )}
                        </div>
                      ) : (
                        visibleTracks.map((tr, idx) => {
                          const isPlayingThis =
                            bgmEnabled && bgmTrack === tr.id;
                          const isFav = favoriteTrackSet.has(tr.id);
                          return (
                            <Focusable
                              key={tr.id}
                              {...(idx === 0
                                ? ({ navRef: musicFirstNavRef } as any)
                                : {})}
                              className={`bento-music-track-row${
                                isPlayingThis ? " is-playing" : ""
                              }`}
                              noFocusRing={true}
                              onFocus={scrollRowIntoView}
                              onGamepadDirection={(evt: GamepadEvent): boolean => {
                                const btn = evt?.detail?.button;
                                if (btn === GamepadButton.DIR_UP && idx === 0) {
                                  playSteamUiSound(SteamUiSound.BasicNav);
                                  getMusicTabRef(musicTab).current?.TakeFocus?.();
                                  return true;
                                }
                                if (
                                  btn === GamepadButton.DIR_DOWN &&
                                  idx === visibleTracks.length - 1
                                ) {
                                  playSteamUiSound(SteamUiSound.BasicNav);
                                  musicPlayBtnRef.current?.TakeFocus?.();
                                  return true;
                                }
                                return false;
                              }}
                              onOptionsButton={
                                onToggleBgmFavorite
                                  ? () => onToggleBgmFavorite(tr.id)
                                  : undefined
                              }
                              onOptionsActionDescription={
                                onToggleBgmFavorite
                                  ? isFav
                                    ? "Retirer des favoris"
                                    : "Ajouter aux favoris"
                                  : null
                              }
                              onActivate={() => {
                                if (isPlayingThis) {
                                  onToggleBgmEnabled();
                                } else {
                                  playSteamUiSound(SteamUiSound.ToggleOn);
                                  onSelectBgmTrack(tr.id, tr.title);
                                }
                              }}
                              onClick={() => {
                                if (isPlayingThis) {
                                  onToggleBgmEnabled();
                                } else {
                                  playSteamUiSound(SteamUiSound.ToggleOn);
                                  onSelectBgmTrack(tr.id, tr.title);
                                }
                              }}
                              onOKActionDescription={
                                isPlayingThis ? "Pause" : "Lire"
                              }
                            >
                              <span className="bento-music-track-num">
                                {isPlayingThis ? "❚❚" : idx + 1}
                              </span>
                              <span className="bento-music-track-name">
                                {tr.title}
                              </span>
                              <span className="bento-music-track-src">
                                {tr.source}
                              </span>
                              {onToggleBgmFavorite && (
                                <span
                                  className={`bento-music-fav-star${
                                    isFav ? " is-fav" : ""
                                  }`}
                                  title={
                                    isFav
                                      ? "Retirer des favoris (Y)"
                                      : "Ajouter aux favoris (Y)"
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleBgmFavorite(tr.id);
                                  }}
                                >
                                  <svg
                                    viewBox="0 0 24 24"
                                    width="14"
                                    height="14"
                                    fill={isFav ? "currentColor" : "none"}
                                    stroke="currentColor"
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                  </svg>
                                </span>
                              )}
                            </Focusable>
                          );
                        })
                      )}
                    </Focusable>
                  </div>
                </div>

                {/* Bottom Now-Playing Transport Bar + Full-Width Stick Volume Slider */}
                <div className="bento-music-player-bar">
                  <div className="bento-music-player-top">
                    <div className="bento-music-now">
                      <div className="bento-music-now-art" aria-hidden="true">
                        ♫
                      </div>
                      <div className="bento-music-now-info">
                        <div className="bento-music-now-title">
                          {bgmTrackLabel || t("Aucune piste", "No track")}
                        </div>
                        <div className="bento-music-now-sub">
                          {bgmStatus
                            ? bgmStatus
                            : bgmEnabled
                            ? t("En lecture", "Playing")
                            : t("En pause", "Paused")}
                        </div>
                      </div>
                    </div>

                    <Focusable
                      className="bento-music-controls"
                      flow-children="row"
                      noFocusRing={true}
                      onGamepadDirection={(evt: GamepadEvent): boolean => {
                        const btn = evt?.detail?.button;
                        if (btn === GamepadButton.DIR_UP) {
                          playSteamUiSound(SteamUiSound.BasicNav);
                          focusMusicPrimary();
                          return true;
                        }
                        if (btn === GamepadButton.DIR_DOWN) {
                          playSteamUiSound(SteamUiSound.BasicNav);
                          musicVolumeSliderRef.current?.TakeFocus?.();
                          return true;
                        }
                        return false;
                      }}
                    >
                      <Focusable
                        className="bento-music-ctrl-btn"
                        noFocusRing={true}
                        onGamepadDirection={(evt: GamepadEvent): boolean => {
                          if (evt?.detail?.button === GamepadButton.DIR_LEFT) {
                            focusActiveRailItem();
                            return true;
                          }
                          return false;
                        }}
                        onActivate={() => stepTrack(-1)}
                        onClick={() => stepTrack(-1)}
                        onOKActionDescription="Piste précédente"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="15"
                          height="15"
                          fill="currentColor"
                        >
                          <rect x="4" y="5" width="2.6" height="14" rx="1" />
                          <polygon points="19.5 5.5 9.5 12 19.5 18.5" />
                        </svg>
                      </Focusable>

                      <Focusable
                        {...({ navRef: musicPlayBtnRef } as any)}
                        className="bento-music-play-btn"
                        noFocusRing={true}
                        onActivate={onToggleBgmEnabled}
                        onClick={onToggleBgmEnabled}
                        onOKActionDescription={bgmEnabled ? "Pause" : "Lecture"}
                      >
                        {bgmEnabled ? (
                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="currentColor"
                          >
                            <rect x="6" y="4.5" width="4.2" height="15" rx="1.2" />
                            <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" />
                          </svg>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="currentColor"
                          >
                            <polygon points="7.5 4.5 20 12 7.5 19.5" />
                          </svg>
                        )}
                      </Focusable>

                      <Focusable
                        className="bento-music-ctrl-btn"
                        noFocusRing={true}
                        onActivate={() => stepTrack(1)}
                        onClick={() => stepTrack(1)}
                        onOKActionDescription="Piste suivante"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="15"
                          height="15"
                          fill="currentColor"
                        >
                          <polygon points="4.5 5.5 14.5 12 4.5 18.5" />
                          <rect x="17.4" y="5" width="2.6" height="14" rx="1" />
                        </svg>
                      </Focusable>

                      <Focusable
                        className={`bento-music-vol-pill${
                          bgmPauseInGame ? " is-active" : ""
                        }`}
                        noFocusRing={true}
                        onGamepadDirection={(evt: GamepadEvent): boolean => {
                          if (evt?.detail?.button === GamepadButton.DIR_RIGHT) {
                            return true;
                          }
                          return false;
                        }}
                        onActivate={onToggleBgmPauseInGame}
                        onClick={onToggleBgmPauseInGame}
                        onOKActionDescription={t(
                          "Pause automatique en jeu",
                          "Auto-pause in game"
                        )}
                      >
                        {t("Pause jeu", "Pause in game")} :{" "}
                        {bgmPauseInGame ? t("Oui", "On") : t("Non", "Off")}
                      </Focusable>
                    </Focusable>
                  </div>

                  {/* Dedicated Full-Width Volume Slider (smooth stick Left/Right, hold to slide) */}
                  <Focusable
                    {...({ navRef: musicVolumeSliderRef } as any)}
                    className="bento-music-volume-slider"
                    noFocusRing={true}
                    onGamepadDirection={(evt: GamepadEvent): boolean => {
                      const btn = evt?.detail?.button;
                      const isRepeat = Boolean(evt?.detail?.is_repeat);
                      if (btn === GamepadButton.DIR_LEFT) {
                        if (bgmVolume > 0) {
                          if (!isRepeat) {
                            playSteamUiSound(SteamUiSound.SliderDown);
                          }
                          onChangeBgmVolume(Math.max(0, bgmVolume - 5));
                        }
                        return true;
                      }
                      if (btn === GamepadButton.DIR_RIGHT) {
                        if (bgmVolume < 100) {
                          if (!isRepeat) {
                            playSteamUiSound(SteamUiSound.SliderUp);
                          }
                          onChangeBgmVolume(Math.min(100, bgmVolume + 5));
                        }
                        return true;
                      }
                      if (btn === GamepadButton.DIR_UP) {
                        playSteamUiSound(SteamUiSound.BasicNav);
                        musicPlayBtnRef.current?.TakeFocus?.();
                        return true;
                      }
                      if (btn === GamepadButton.DIR_DOWN) {
                        return true;
                      }
                      return false;
                    }}
                    onActivate={() => {
                      if (bgmVolume > 0) {
                        playSteamUiSound(SteamUiSound.ToggleOff);
                        onChangeBgmVolume(0);
                      } else {
                        playSteamUiSound(SteamUiSound.ToggleOn);
                        onChangeBgmVolume(lastNonZeroVolRef.current || 40);
                      }
                    }}
                    onOKActionDescription={bgmVolume > 0 ? "Couper le son" : "Rétablir le son"}
                    onClick={(e) => {
                      const rect = musicVolTrackRef.current?.getBoundingClientRect();
                      if (!rect || rect.width <= 0) return;
                      const ratio = Math.max(
                        0,
                        Math.min(1, (e.clientX - rect.left) / rect.width)
                      );
                      onChangeBgmVolume(Math.round((ratio * 100) / 5) * 5);
                    }}
                  >
                    <span className="bento-music-vol-icon" aria-hidden="true">
                      {bgmVolume === 0 ? "🔇" : bgmVolume < 45 ? "🔉" : "🔊"}
                    </span>
                    <div className="bento-music-vol-track" ref={musicVolTrackRef}>
                      <div
                        className="bento-music-vol-fill"
                        style={{ width: `${bgmVolume}%` }}
                      />
                      <div
                        className="bento-music-vol-thumb"
                        style={{ left: `${bgmVolume}%` }}
                      />
                    </div>
                    <span className="bento-music-vol-val">{bgmVolume}%</span>
                  </Focusable>
                </div>
              </div>
            )}

            {/* ================= SECTION 4: PARAMÈTRES ================= */}
            {openSection === "settings" && (
              <div className="bento-minus-single">
                <div className="bento-settings-heading">
                  {t("Paramètres", "Settings")}
                </div>

                <Focusable
                  className="bento-settings-list"
                  flow-children="column"
                  noFocusRing={true}
                  onGamepadDirection={(evt: GamepadEvent): boolean => {
                    if (evt?.detail?.button === GamepadButton.DIR_LEFT) {
                      focusActiveRailItem();
                      return true;
                    }
                    return false;
                  }}
                >
                  <div className="bento-globals-section-label">
                    {t("Général", "General")}
                  </div>

                  <Focusable
                    {...({
                      navRef: settingsFirstRef,
                      autoFocus: true,
                      preferredFocus: true,
                    } as any)}
                    className="bento-settings-row"
                    noFocusRing={true}
                    onFocus={scrollRowIntoView}
                    onActivate={onToggleQuickLaunch}
                    onClick={onToggleQuickLaunch}
                  >
                    <span className="bento-settings-row-label">
                      {t("Lancement rapide", "Quick Launch")}
                    </span>
                    <SettingToggle checked={quickLaunchMode} />
                  </Focusable>

                  <Focusable
                    className="bento-settings-row"
                    noFocusRing={true}
                    onActivate={() => {
                      onClose();
                      onOpenPicker();
                    }}
                    onClick={() => {
                      onClose();
                      onOpenPicker();
                    }}
                  >
                    <span className="bento-settings-row-label">
                      {t("Choisir mes logiciels", "Choose My Apps")}
                    </span>
                    <SettingChevron
                      label={`${selectedCount} ${t("tuiles", "tiles")}`}
                    />
                  </Focusable>

                  <Focusable
                    className={`bento-settings-row${
                      isEditMode ? " is-active" : ""
                    }`}
                    noFocusRing={true}
                    onActivate={() => {
                      onClose();
                      onToggleEditMode();
                    }}
                    onClick={() => {
                      onClose();
                      onToggleEditMode();
                    }}
                  >
                    <span className="bento-settings-row-label">
                      {isEditMode
                        ? t("Quitter le mode édition", "Exit Edit Mode")
                        : t("Mode édition", "Edit Mode")}
                    </span>
                    <SettingChevron
                      label={
                        isEditMode
                          ? t("Actif", "Active")
                          : t("Éditer", "Edit")
                      }
                    />
                  </Focusable>

                  <div className="bento-globals-section-label">SteamGridDB</div>

                  <Focusable
                    className={`bento-settings-row${
                      sgdbBatchBusy ? " is-active" : ""
                    }`}
                    noFocusRing={true}
                    onActivate={() => {
                      if (!sgdbApiKey.trim()) {
                        playSteamUiSound(SteamUiSound.FailedNav);
                        setShowKeyEditor(true);
                        return;
                      }
                      playSteamUiSound(SteamUiSound.DefaultOk);
                      onBatchDownloadSgdb();
                    }}
                    onClick={() => {
                      if (!sgdbApiKey.trim()) {
                        playSteamUiSound(SteamUiSound.FailedNav);
                        setShowKeyEditor(true);
                        return;
                      }
                      playSteamUiSound(SteamUiSound.DefaultOk);
                      onBatchDownloadSgdb();
                    }}
                  >
                    <span className="bento-settings-row-label">
                      {sgdbBatchBusy
                        ? t("Arrêter le téléchargement", "Stop Download")
                        : t(
                            "Télécharger les assets manquants",
                            "Download Missing Artwork"
                          )}
                    </span>
                    <SettingChevron
                      label={
                        sgdbBatchBusy ? t("En cours...", "Running...") : "Auto"
                      }
                    />
                  </Focusable>

                  {sgdbBatchStatus && (
                    <div className="bento-globals-sgdb-status">
                      {sgdbBatchStatus}
                    </div>
                  )}

                  <Focusable
                    className={`bento-settings-row${
                      showKeyEditor ? " is-active" : ""
                    }`}
                    noFocusRing={true}
                    onActivate={() => {
                      playSteamUiSound(SteamUiSound.DefaultOk);
                      setShowKeyEditor((v) => !v);
                    }}
                    onClick={() => {
                      playSteamUiSound(SteamUiSound.DefaultOk);
                      setShowKeyEditor((v) => !v);
                    }}
                  >
                    <span className="bento-settings-row-label">
                      {t("Clé API SteamGridDB", "SteamGridDB API Key")}
                    </span>
                    <SettingChevron
                      label={
                        keySavedFlash
                          ? t("Enregistrée", "Saved")
                          : sgdbApiKey.trim()
                          ? t("Configurée", "Configured")
                          : t("Non définie", "Not set")
                      }
                    />
                  </Focusable>

                  {showKeyEditor && (
                    <div className="bento-media-hub-key-panel">
                      <div className="bento-sgdb-key-hint">
                        Clé gratuite sur{" "}
                        <strong>steamgriddb.com/profile/preferences/api</strong>
                      </div>
                      <Focusable
                        className="bento-sgdb-search-row"
                        flow-children="row"
                        noFocusRing={true}
                      >
                        <SteamTextInput
                          password={true}
                          focusOnMount={true}
                          placeholder="Collez votre clé API SteamGridDB..."
                          value={keyDraft}
                          onChange={(val) => setKeyDraft(val)}
                          onEnter={handleSaveApiKey}
                        />
                        <Focusable
                          className="bento-media-hub-key-save"
                          noFocusRing={true}
                          onActivate={handleSaveApiKey}
                          onClick={handleSaveApiKey}
                        >
                          OK
                        </Focusable>
                      </Focusable>
                    </div>
                  )}

                  {hasNativeFallback && onSwitchToNative && (
                    <>
                      <div className="bento-globals-section-label">
                        {t("Système", "System")}
                      </div>
                      <Focusable
                        className="bento-settings-row"
                        noFocusRing={true}
                        onActivate={() => {
                          onClose();
                          onSwitchToNative();
                        }}
                        onClick={() => {
                          onClose();
                          onSwitchToNative();
                        }}
                      >
                        <span className="bento-settings-row-label">
                          {t("Interface Steam native", "Native Steam UI")}
                        </span>
                        <SettingChevron label={t("Temporaire", "Temporary")} />
                      </Focusable>
                    </>
                  )}
                </Focusable>
              </div>
            )}
          </Focusable>
        )}
      </Focusable>

      {/* Destructive Page Delete / Clear Confirmation Modal */}
      {pendingDeletePage && (
        <div
          className="bento-overlay-backdrop is-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              const idx = pendingDeletePage.idx;
              playSteamUiSound(SteamUiSound.HideModal);
              setPendingDeletePage(null);
              window.setTimeout(() => focusPageItem(idx), 25);
            }
          }}
        >
          <Focusable
            className="bento-iisu-popup is-confirm-danger"
            flow-children="column"
            noFocusRing={true}
            onCancelButton={() => {
              const idx = pendingDeletePage.idx;
              playSteamUiSound(SteamUiSound.HideModal);
              setPendingDeletePage(null);
              window.setTimeout(() => focusPageItem(idx), 25);
            }}
            {...({ retainFocus: true } as any)}
          >
            <div className="bento-confirm-badge">
              {pendingDeletePage.isClear
                ? t("Action irréversible", "Irreversible Action")
                : t("Suppression de page", "Delete Page")}
            </div>
            <div className="bento-confirm-title">
              {pendingDeletePage.isClear
                ? t(
                    `Vider la page ${pendingDeletePage.idx + 1} ?`,
                    `Clear Page ${pendingDeletePage.idx + 1}?`
                  )
                : t(
                    `Supprimer la page ${pendingDeletePage.idx + 1} ?`,
                    `Delete Page ${pendingDeletePage.idx + 1}?`
                  )}
            </div>
            <div className="bento-confirm-desc">
              {pendingDeletePage.isClear
                ? t(
                    "Toutes les tuiles de cette page seront retirées de votre grille.",
                    "All tiles on this page will be removed from your grid."
                  )
                : t(
                    "Cette page et ses tuiles seront retirées de votre écran d'accueil.",
                    "This page and its tiles will be removed from your home screen."
                  )}
            </div>
            <Focusable
              className="bento-confirm-actions"
              flow-children="row"
              noFocusRing={true}
            >
              <Focusable
                {...({ autoFocus: true } as any)}
                className="bento-confirm-btn"
                noFocusRing={true}
                onActivate={() => {
                  const idx = pendingDeletePage.idx;
                  playSteamUiSound(SteamUiSound.HideModal);
                  setPendingDeletePage(null);
                  window.setTimeout(() => focusPageItem(idx), 25);
                }}
                onClick={() => {
                  const idx = pendingDeletePage.idx;
                  playSteamUiSound(SteamUiSound.HideModal);
                  setPendingDeletePage(null);
                  window.setTimeout(() => focusPageItem(idx), 25);
                }}
              >
                {t("Annuler", "Cancel")}
              </Focusable>
              <Focusable
                className="bento-confirm-btn is-danger"
                noFocusRing={true}
                onActivate={() => {
                  const { idx, isClear } = pendingDeletePage;
                  playSteamUiSound(SteamUiSound.HideModal);
                  setPendingDeletePage(null);
                  if (isClear) {
                    onClearPage(idx);
                    window.setTimeout(() => focusPageItem(idx), 45);
                  } else {
                    const nextFocus = Math.max(0, idx - 1);
                    onDeletePageAt(idx);
                    window.setTimeout(() => focusPageItem(nextFocus), 45);
                  }
                }}
                onClick={() => {
                  const { idx, isClear } = pendingDeletePage;
                  playSteamUiSound(SteamUiSound.HideModal);
                  setPendingDeletePage(null);
                  if (isClear) {
                    onClearPage(idx);
                    window.setTimeout(() => focusPageItem(idx), 45);
                  } else {
                    const nextFocus = Math.max(0, idx - 1);
                    onDeletePageAt(idx);
                    window.setTimeout(() => focusPageItem(nextFocus), 45);
                  }
                }}
              >
                {pendingDeletePage.isClear
                  ? t("Vider", "Clear")
                  : t("Supprimer", "Delete")}
              </Focusable>
            </Focusable>
          </Focusable>
        </div>
      )}
    </div>
  );
}

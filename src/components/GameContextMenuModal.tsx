import { useEffect, useMemo, useRef, useState } from "react";
import { Focusable, GamepadButton, GamepadEvent } from "@decky/ui";
import { IisuTilePlacement } from "../services/settings";
import { useT } from "../services/i18n";
import {
  IisuGameItem,
  getUserCollectionsForApp,
  hideGameInSteam,
  installGame,
  launchGame,
  openControllerConfigurator,
  openGameDetails,
  openGameProperties,
  setAppInSteamCollection,
  toggleFavoriteGame,
  uninstallGame,
  verifyGameFiles,
} from "../services/steamLibrary";
import { SteamUiSound, playSteamUiSound } from "../services/steamSystem";

type SubmenuView = "main" | "addTo" | "removeFrom" | "manage";

interface GameContextMenuModalProps {
  placement: IisuTilePlacement | null;
  game?: IisuGameItem;
  allFolders: IisuTilePlacement[];
  maxCols: number;
  maxRows: number;
  isLibraryMode?: boolean;
  isPinnedToHome?: boolean;
  isHiddenInLibrary?: boolean;
  onTogglePinToHome?: (appId: number) => void;
  onToggleHideInLibrary?: (appId: number) => void;
  onRefreshLibrary: () => void;
  onOpenManageMedia: (placement: IisuTilePlacement) => void;
  onResizeTile: (tileId: string, colSpan: number, rowSpan: number) => void;
  onStartMoveTile: (tileId: string) => void;
  onActivateTile: (placement: IisuTilePlacement, game?: IisuGameItem) => void;
  onAddAppToFolder: (folderId: string, appId: number) => void;
  onRemoveAppFromFolder: (folderId: string, appId: number) => void;
  onRemoveTile: (tileId: string) => void;
  onOpenLauncherMenu: () => void;
  onClose: () => void;
}

function wrapValue(val: number, max: number): number {
  if (val < 1) return max;
  if (val > max) return 1;
  return val;
}

interface SizeDrumWheelProps {
  label: string;
  value: number;
  max: number;
  onChange: (next: number) => void;
}

function SizeDrumWheel({ label, value, max, onChange }: SizeDrumWheelProps) {
  const clamped = Math.max(1, Math.min(max, value));
  const prevVal = wrapValue(clamped - 1, max);
  const nextVal = wrapValue(clamped + 1, max);

  const stepUp = () => {
    playSteamUiSound(SteamUiSound.SliderDown);
    onChange(wrapValue(clamped - 1, max));
  };
  const stepDown = () => {
    playSteamUiSound(SteamUiSound.SliderUp);
    onChange(wrapValue(clamped + 1, max));
  };

  const handleButtonDown = (evt: GamepadEvent): boolean => {
    const btn = evt?.detail?.button;
    if (btn === GamepadButton.BUMPER_LEFT) {
      stepUp();
      return true;
    }
    if (btn === GamepadButton.BUMPER_RIGHT) {
      stepDown();
      return true;
    }
    return false;
  };

  return (
    <Focusable
      className="bento-drum-wheel"
      noFocusRing={true}
      aria-label={`${label} : ${clamped}`}
      onActivate={stepDown}
      onSecondaryButton={stepUp}
      onButtonDown={handleButtonDown}
      onOKActionDescription={`${label} +1`}
      onSecondaryActionDescription={`${label} -1`}
      onWheel={(e) => {
        e.preventDefault();
        if (e.deltaY > 0) stepDown();
        else if (e.deltaY < 0) stepUp();
      }}
    >
      <span
        className="bento-drum-num is-adj"
        onClick={(e) => {
          e.stopPropagation();
          stepUp();
        }}
      >
        {prevVal}
      </span>
      <span
        className="bento-drum-num is-current"
        onClick={(e) => {
          e.stopPropagation();
          stepDown();
        }}
      >
        {clamped}
      </span>
      <span
        className="bento-drum-num is-adj"
        onClick={(e) => {
          e.stopPropagation();
          stepDown();
        }}
      >
        {nextVal}
      </span>
    </Focusable>
  );
}

export function GameContextMenuModal({
  placement,
  game,
  allFolders,
  maxCols,
  maxRows,
  isLibraryMode = false,
  isPinnedToHome = false,
  isHiddenInLibrary = false,
  onTogglePinToHome,
  onToggleHideInLibrary,
  onRefreshLibrary,
  onOpenManageMedia,
  onResizeTile,
  onStartMoveTile,
  onActivateTile,
  onAddAppToFolder,
  onRemoveAppFromFolder,
  onRemoveTile,
  onOpenLauncherMenu,
  onClose,
}: GameContextMenuModalProps) {
  const t = useT();
  const [submenu, setSubmenu] = useState<SubmenuView>("main");
  const firstNavRef = useRef<any>(null);
  const firstElRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSubmenu("main");
  }, [placement?.id]);

  // Reliably transfer Steam's virtual gamepad focus into the modal on open & submenu switch
  useEffect(() => {
    if (!placement) return;
    const focusFirst = () => {
      try {
        if (firstNavRef.current?.TakeFocus) {
          firstNavRef.current.TakeFocus(0);
          return;
        }
        if (firstNavRef.current?.BTakeFocus) {
          firstNavRef.current.BTakeFocus(0, 0);
          return;
        }
        firstElRef.current?.focus?.();
      } catch {
        // ignore
      }
    };
    const t1 = window.setTimeout(focusFirst, 15);
    const t2 = window.setTimeout(focusFirst, 80);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [placement?.id, submenu]);

  const steamCollections = useMemo(() => {
    if (!placement || placement.kind !== "app" || placement.appId === undefined) {
      return [];
    }
    return getUserCollectionsForApp(placement.appId);
  }, [placement, submenu]);

  if (!placement) return null;

  const isApp = placement.kind === "app" && Boolean(game);
  const appId = game?.appId ?? placement.appId;

  const displayTitle = isApp && game
    ? game.name
    : placement.kind === "folder"
    ? placement.folderName || "Dossier"
    : placement.widgetType === "image"
    ? "Image"
    : "Widget";

  const maxWheelW = Math.min(3, Math.max(1, maxCols));
  const maxWheelH = Math.min(3, Math.max(1, maxRows));

  const foldersNotContaining =
    appId !== undefined
      ? allFolders.filter((f) => !(f.folderAppIds || []).includes(appId))
      : [];
  const foldersContaining =
    appId !== undefined
      ? allFolders.filter((f) => (f.folderAppIds || []).includes(appId))
      : [];

  const handleBack = () => {
    if (submenu !== "main") {
      setSubmenu("main");
    } else {
      onClose();
    }
  };

  const handleSubmenuDirection = (evt: GamepadEvent): boolean => {
    if (submenu !== "main" && evt?.detail?.button === GamepadButton.DIR_LEFT) {
      setSubmenu("main");
      return true;
    }
    return false;
  };

  const openSubOnRight =
    (target: SubmenuView) =>
    (evt: GamepadEvent): boolean => {
      if (evt?.detail?.button === GamepadButton.DIR_RIGHT) {
        setSubmenu(target);
        return true;
      }
      return false;
    };

  const scrollSelfIntoView = (e: React.FocusEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch {
      // ignore
    }
  };

  const firstFocusProps: any = {
    ref: firstElRef,
    navRef: firstNavRef,
    autoFocus: true,
    preferredFocus: true,
  };

  return (
    <div
      className="bento-overlay-backdrop is-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        key={`ctx-${placement.id}-${submenu}`}
        className="bento-iisu-popup"
        flow-children="column"
        onCancelButton={handleBack}
        onCancelActionDescription={
          submenu !== "main" ? t("Retour", "Back") : t("Fermer", "Close")
        }
        onMenuButton={onClose}
        onButtonDown={(evt: GamepadEvent): boolean => {
          if (
            evt?.detail?.button === GamepadButton.START &&
            !evt?.detail?.is_repeat
          ) {
            onClose();
            return true;
          }
          return false;
        }}
        onGamepadDirection={handleSubmenuDirection}
        {...({ retainFocus: true } as any)}
      >
        {/* Header: Game / Tile Name */}
        <div className="bento-iisu-popup-header">
          <span className="bento-iisu-popup-title">{displayTitle}</span>
        </div>

        {/* Main View */}
        {submenu === "main" && (
          <>
            {/* 1. Primary Play / Install Row at the very top with default focus */}
            {isApp && game && (
              <Focusable
                {...firstFocusProps}
                className="bento-iisu-row is-primary-play"
                noFocusRing={true}
                onFocus={scrollSelfIntoView}
                onActivate={() => {
                  if (game.installed) launchGame(game);
                  else installGame(game);
                  onClose();
                }}
                onClick={() => {
                  if (game.installed) launchGame(game);
                  else installGame(game);
                  onClose();
                }}
              >
                <span className="bento-iisu-row-icon" aria-hidden="true">
                  {game.installed ? (
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 3v12" />
                      <polyline points="7 10 12 15 17 10" />
                      <path d="M4 19h16" />
                    </svg>
                  )}
                </span>
                <span className="bento-iisu-row-text">
                  <span className="bento-iisu-row-title">
                    {game.installed ? t("Jouer", "Play") : t("Installer", "Install")}
                  </span>
                </span>
              </Focusable>
            )}

            {/* 2. Hero Split Block: [Gérer les Médias] | [W × H Drum Picker] */}
            <Focusable className="bento-iisu-hero-split" flow-children="row">
              {isApp ? (
                <Focusable
                  {...(!game ? firstFocusProps : {})}
                  className="bento-iisu-media-hero"
                  noFocusRing={true}
                  onActivate={() => {
                    onClose();
                    onOpenManageMedia(placement);
                  }}
                  onClick={() => {
                    onClose();
                    onOpenManageMedia(placement);
                  }}
                >
                  <div className="bento-iisu-media-glyph" aria-hidden="true">
                    <span className="bento-glyph-left" />
                    <span className="bento-glyph-right">
                      <span className="bento-glyph-tri-top" />
                      <span className="bento-glyph-tri-bot" />
                    </span>
                  </div>
                  <div className="bento-iisu-media-copy">
                    <div className="bento-iisu-media-title">
                      {isLibraryMode
                        ? t("Modifier la jaquette", "Edit Cover")
                        : t("Gérer les Médias", "Manage Media")}
                    </div>
                    <div className="bento-iisu-media-sub">
                      {t(
                        "SteamGridDB • Images du jeu",
                        "SteamGridDB • Game Artwork"
                      )}
                    </div>
                  </div>
                </Focusable>
              ) : (
                <Focusable
                  {...firstFocusProps}
                  className="bento-iisu-media-hero"
                  noFocusRing={true}
                  onActivate={() => {
                    onClose();
                    onActivateTile(placement, game);
                  }}
                  onClick={() => {
                    onClose();
                    onActivateTile(placement, game);
                  }}
                >
                  <div className="bento-iisu-media-copy">
                    <div className="bento-iisu-media-title">
                      {placement.kind === "folder"
                        ? t("Ouvrir le dossier", "Open Folder")
                        : placement.widgetType === "note"
                        ? t("Modifier le mémo", "Edit Note")
                        : placement.widgetType === "image"
                        ? t("Changer l'image", "Change Image")
                        : t("Activer le widget", "Open Widget")}
                    </div>
                  </div>
                </Focusable>
              )}

              {!isLibraryMode && (
                <>
                  <div className="bento-iisu-hero-divider" />

                  <Focusable
                    className="bento-iisu-size-box"
                    flow-children="row"
                  >
                    <SizeDrumWheel
                      label={t("Largeur", "Width")}
                      value={placement.colSpan}
                      max={maxWheelW}
                      onChange={(nextW) =>
                        onResizeTile(placement.id, nextW, placement.rowSpan)
                      }
                    />
                    <span className="bento-drum-x" aria-hidden="true">
                      ×
                    </span>
                    <SizeDrumWheel
                      label={t("Hauteur", "Height")}
                      value={placement.rowSpan}
                      max={maxWheelH}
                      onChange={(nextH) =>
                        onResizeTile(placement.id, placement.colSpan, nextH)
                      }
                    />
                  </Focusable>
                </>
              )}
            </Focusable>

            {/* Scrollable Stacked iiSU Action Rows */}
            <Focusable className="bento-iisu-menu-list" flow-children="column">
              {isApp && game ? (
                <>

                  {/* Library Mode: Pin / Unpin on Home Grid */}
                  {isLibraryMode && onTogglePinToHome && (
                    <Focusable
                      className="bento-iisu-row"
                      noFocusRing={true}
                      onFocus={scrollSelfIntoView}
                      onActivate={() => {
                        playSteamUiSound(
                          isPinnedToHome
                            ? SteamUiSound.ToggleOff
                            : SteamUiSound.ToggleOn
                        );
                        onTogglePinToHome(game.appId);
                        onClose();
                      }}
                      onClick={() => {
                        playSteamUiSound(
                          isPinnedToHome
                            ? SteamUiSound.ToggleOff
                            : SteamUiSound.ToggleOn
                        );
                        onTogglePinToHome(game.appId);
                        onClose();
                      }}
                    >
                      <span className="bento-iisu-row-icon" aria-hidden="true">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                          <polyline points="9 22 9 12 15 12 15 22" />
                        </svg>
                      </span>
                      <span className="bento-iisu-row-text">
                        <span className="bento-iisu-row-title">
                          {isPinnedToHome
                            ? t("Retirer de l'écran d'accueil", "Remove from Home")
                            : t("Ajouter à l'écran d'accueil", "Pin to Home")}
                        </span>
                      </span>
                    </Focusable>
                  )}

                  {/* Library Mode: Hide / Unhide Game */}
                  {isLibraryMode && onToggleHideInLibrary && (
                    <Focusable
                      className="bento-iisu-row"
                      noFocusRing={true}
                      onFocus={scrollSelfIntoView}
                      onActivate={() => {
                        playSteamUiSound(
                          isHiddenInLibrary
                            ? SteamUiSound.ToggleOn
                            : SteamUiSound.ToggleOff
                        );
                        onToggleHideInLibrary(game.appId);
                        onClose();
                      }}
                      onClick={() => {
                        playSteamUiSound(
                          isHiddenInLibrary
                            ? SteamUiSound.ToggleOn
                            : SteamUiSound.ToggleOff
                        );
                        onToggleHideInLibrary(game.appId);
                        onClose();
                      }}
                    >
                      <span className="bento-iisu-row-icon" aria-hidden="true">
                        {isHiddenInLibrary ? (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </svg>
                        )}
                      </span>
                      <span className="bento-iisu-row-text">
                        <span className="bento-iisu-row-title">
                          {isHiddenInLibrary
                            ? t(
                                "Réafficher dans la bibliothèque",
                                "Unhide in Library"
                              )
                            : t(
                                "Masquer de la bibliothèque",
                                "Hide from Library"
                              )}
                        </span>
                      </span>
                    </Focusable>
                  )}

                  {/* 2. Ajouter aux favoris */}
                  <Focusable
                    className="bento-iisu-row"
                    noFocusRing={true}
                    onFocus={scrollSelfIntoView}
                    onActivate={() => {
                      toggleFavoriteGame(game);
                      onRefreshLibrary();
                      onClose();
                    }}
                    onClick={() => {
                      toggleFavoriteGame(game);
                      onRefreshLibrary();
                      onClose();
                    }}
                  >
                    <span className="bento-iisu-row-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        fill={game.isFavorite ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    </span>
                    <span className="bento-iisu-row-text">
                      <span className="bento-iisu-row-title">
                        {game.isFavorite
                          ? t("Retirer des favoris", "Remove from Favorites")
                          : t("Ajouter aux favoris", "Add to Favorites")}
                      </span>
                    </span>
                  </Focusable>

                  {/* 3. Ajouter à > */}
                  <Focusable
                    className="bento-iisu-row"
                    noFocusRing={true}
                    onFocus={scrollSelfIntoView}
                    onActivate={() => setSubmenu("addTo")}
                    onClick={() => setSubmenu("addTo")}
                    onGamepadDirection={openSubOnRight("addTo")}
                  >
                    <span className="bento-iisu-row-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
                        <line x1="12" y1="11" x2="12" y2="17" />
                        <line x1="9" y1="14" x2="15" y2="14" />
                      </svg>
                    </span>
                    <span className="bento-iisu-row-text">
                      <span className="bento-iisu-row-title">
                        {t("Ajouter à", "Add to")}
                      </span>
                    </span>
                    <span className="bento-iisu-row-chevron">›</span>
                  </Focusable>

                  {/* 4. Supprimer de > */}
                  <Focusable
                    className="bento-iisu-row"
                    noFocusRing={true}
                    onFocus={scrollSelfIntoView}
                    onActivate={() => setSubmenu("removeFrom")}
                    onClick={() => setSubmenu("removeFrom")}
                    onGamepadDirection={openSubOnRight("removeFrom")}
                  >
                    <span className="bento-iisu-row-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                        <path d="M10 11v6M14 11v6" />
                      </svg>
                    </span>
                    <span className="bento-iisu-row-text">
                      <span className="bento-iisu-row-title">
                        {t("Supprimer de", "Remove from")}
                      </span>
                    </span>
                    <span className="bento-iisu-row-chevron">›</span>
                  </Focusable>

                  {/* 5. Gérer > */}
                  <Focusable
                    className="bento-iisu-row"
                    noFocusRing={true}
                    onFocus={scrollSelfIntoView}
                    onActivate={() => setSubmenu("manage")}
                    onClick={() => setSubmenu("manage")}
                    onGamepadDirection={openSubOnRight("manage")}
                  >
                    <span className="bento-iisu-row-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="4" y1="21" x2="4" y2="14" />
                        <line x1="4" y1="10" x2="4" y2="3" />
                        <line x1="12" y1="21" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12" y2="3" />
                        <line x1="20" y1="21" x2="20" y2="16" />
                        <line x1="20" y1="12" x2="20" y2="3" />
                        <line x1="1" y1="14" x2="7" y2="14" />
                        <line x1="9" y1="8" x2="15" y2="8" />
                        <line x1="17" y1="16" x2="23" y2="16" />
                      </svg>
                    </span>
                    <span className="bento-iisu-row-text">
                      <span className="bento-iisu-row-title">
                        {t("Gérer", "Manage")}
                      </span>
                    </span>
                    <span className="bento-iisu-row-chevron">›</span>
                  </Focusable>

                  {/* 6. Propriétés... */}
                  <Focusable
                    className="bento-iisu-row"
                    noFocusRing={true}
                    onFocus={scrollSelfIntoView}
                    onActivate={() => {
                      openGameProperties(game.appId);
                      onClose();
                    }}
                    onClick={() => {
                      openGameProperties(game.appId);
                      onClose();
                    }}
                  >
                    <span className="bento-iisu-row-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 010 4h-.09c-.66 0-1.25.4-1.51 1z" />
                      </svg>
                    </span>
                    <span className="bento-iisu-row-text">
                      <span className="bento-iisu-row-title">
                        {t("Propriétés...", "Properties...")}
                      </span>
                    </span>
                  </Focusable>

                  {/* 7. Paramètres menu */}
                  <Focusable
                    className="bento-iisu-row"
                    noFocusRing={true}
                    onFocus={scrollSelfIntoView}
                    onActivate={() => {
                      onClose();
                      onOpenLauncherMenu();
                    }}
                    onClick={() => {
                      onClose();
                      onOpenLauncherMenu();
                    }}
                  >
                    <span className="bento-iisu-row-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
                      </svg>
                    </span>
                    <span className="bento-iisu-row-text">
                      <span className="bento-iisu-row-title">
                        {t("Paramètres menu", "Menu Settings")}
                      </span>
                      <span className="bento-iisu-row-sub">
                        {t(
                          "Logiciels, dossiers, widgets & grille",
                          "Apps, folders, widgets & grid"
                        )}
                      </span>
                    </span>
                  </Focusable>
                </>
              ) : (
                <>
                  <Focusable
                    className="bento-iisu-row"
                    noFocusRing={true}
                    onFocus={scrollSelfIntoView}
                    onActivate={() => {
                      onClose();
                      onStartMoveTile(placement.id);
                    }}
                    onClick={() => {
                      onClose();
                      onStartMoveTile(placement.id);
                    }}
                  >
                    <span className="bento-iisu-row-text">
                      <span className="bento-iisu-row-title">
                        Déplacer sur la grille
                      </span>
                    </span>
                  </Focusable>

                  <Focusable
                    className="bento-iisu-row"
                    noFocusRing={true}
                    onFocus={scrollSelfIntoView}
                    onActivate={() => {
                      onRemoveTile(placement.id);
                      onClose();
                    }}
                    onClick={() => {
                      onRemoveTile(placement.id);
                      onClose();
                    }}
                  >
                    <span className="bento-iisu-row-text">
                      <span className="bento-iisu-row-title">
                        Retirer de l&apos;écran
                      </span>
                    </span>
                  </Focusable>

                  <Focusable
                    className="bento-iisu-row"
                    noFocusRing={true}
                    onFocus={scrollSelfIntoView}
                    onActivate={() => {
                      onClose();
                      onOpenLauncherMenu();
                    }}
                    onClick={() => {
                      onClose();
                      onOpenLauncherMenu();
                    }}
                  >
                    <span className="bento-iisu-row-text">
                      <span className="bento-iisu-row-title">
                        Paramètres menu
                      </span>
                    </span>
                  </Focusable>
                </>
              )}
            </Focusable>
          </>
        )}

        {/* Submenu: Ajouter à */}
        {submenu === "addTo" && appId !== undefined && (
          <Focusable className="bento-iisu-menu-list" flow-children="column">
            <Focusable
              {...firstFocusProps}
              className="bento-iisu-subhead"
              noFocusRing={true}
              onActivate={() => setSubmenu("main")}
              onClick={() => setSubmenu("main")}
            >
              <span>‹</span>
              <span>Ajouter à</span>
            </Focusable>

            {foldersNotContaining.map((folder) => (
              <Focusable
                key={folder.id}
                className="bento-iisu-row"
                noFocusRing={true}
                onFocus={scrollSelfIntoView}
                onActivate={() => {
                  onAddAppToFolder(folder.id, appId);
                  onClose();
                }}
                onClick={() => {
                  onAddAppToFolder(folder.id, appId);
                  onClose();
                }}
              >
                <span className="bento-iisu-row-text">
                  <span className="bento-iisu-row-title">
                    📁 {folder.folderName || "Dossier"}
                  </span>
                </span>
              </Focusable>
            ))}

            {steamCollections
              .filter((c) => !c.containsApp)
              .map((col) => (
                <Focusable
                  key={col.id}
                  className="bento-iisu-row"
                  noFocusRing={true}
                  onFocus={scrollSelfIntoView}
                  onActivate={() => {
                    setAppInSteamCollection(appId, col.id, true);
                    onRefreshLibrary();
                    onClose();
                  }}
                  onClick={() => {
                    setAppInSteamCollection(appId, col.id, true);
                    onRefreshLibrary();
                    onClose();
                  }}
                >
                  <span className="bento-iisu-row-text">
                    <span className="bento-iisu-row-title">{col.name}</span>
                  </span>
                </Focusable>
              ))}

            {foldersNotContaining.length === 0 &&
              steamCollections.filter((c) => !c.containsApp).length === 0 && (
                <div className="bento-steam-menu-empty">
                  Aucune autre collection ou dossier disponible.
                </div>
              )}
          </Focusable>
        )}

        {/* Submenu: Supprimer de */}
        {submenu === "removeFrom" && appId !== undefined && (
          <Focusable className="bento-iisu-menu-list" flow-children="column">
            <Focusable
              {...firstFocusProps}
              className="bento-iisu-subhead"
              noFocusRing={true}
              onActivate={() => setSubmenu("main")}
              onClick={() => setSubmenu("main")}
            >
              <span>‹</span>
              <span>Supprimer de</span>
            </Focusable>

            <Focusable
              className="bento-iisu-row"
              noFocusRing={true}
              onFocus={scrollSelfIntoView}
              onActivate={() => {
                onRemoveTile(placement.id);
                onClose();
              }}
              onClick={() => {
                onRemoveTile(placement.id);
                onClose();
              }}
            >
              <span className="bento-iisu-row-text">
                <span className="bento-iisu-row-title">
                  Retirer de l&apos;écran d&apos;accueil
                </span>
              </span>
            </Focusable>

            {foldersContaining.map((folder) => (
              <Focusable
                key={folder.id}
                className="bento-iisu-row"
                noFocusRing={true}
                onFocus={scrollSelfIntoView}
                onActivate={() => {
                  onRemoveAppFromFolder(folder.id, appId);
                  onClose();
                }}
                onClick={() => {
                  onRemoveAppFromFolder(folder.id, appId);
                  onClose();
                }}
              >
                <span className="bento-iisu-row-text">
                  <span className="bento-iisu-row-title">
                    📁 {folder.folderName || "Dossier"}
                  </span>
                </span>
              </Focusable>
            ))}

            {steamCollections
              .filter((c) => c.containsApp)
              .map((col) => (
                <Focusable
                  key={col.id}
                  className="bento-iisu-row"
                  noFocusRing={true}
                  onFocus={scrollSelfIntoView}
                  onActivate={() => {
                    setAppInSteamCollection(appId, col.id, false);
                    onRefreshLibrary();
                    onClose();
                  }}
                  onClick={() => {
                    setAppInSteamCollection(appId, col.id, false);
                    onRefreshLibrary();
                    onClose();
                  }}
                >
                  <span className="bento-iisu-row-text">
                    <span className="bento-iisu-row-title">{col.name}</span>
                  </span>
                </Focusable>
              ))}
          </Focusable>
        )}

        {/* Submenu: Gérer */}
        {submenu === "manage" && game && (
          <Focusable className="bento-iisu-menu-list" flow-children="column">
            <Focusable
              {...firstFocusProps}
              className="bento-iisu-subhead"
              noFocusRing={true}
              onActivate={() => setSubmenu("main")}
              onClick={() => setSubmenu("main")}
            >
              <span>‹</span>
              <span>Gérer</span>
            </Focusable>

            <Focusable
              className="bento-iisu-row"
              noFocusRing={true}
              onFocus={scrollSelfIntoView}
              onActivate={() => {
                onClose();
                onStartMoveTile(placement.id);
              }}
              onClick={() => {
                onClose();
                onStartMoveTile(placement.id);
              }}
            >
              <span className="bento-iisu-row-text">
                <span className="bento-iisu-row-title">
                  Déplacer l&apos;icône sur la grille
                </span>
              </span>
            </Focusable>

            <Focusable
              className="bento-iisu-row"
              noFocusRing={true}
              onFocus={scrollSelfIntoView}
              onActivate={() => {
                openGameDetails(game);
                onClose();
              }}
              onClick={() => {
                openGameDetails(game);
                onClose();
              }}
            >
              <span className="bento-iisu-row-text">
                <span className="bento-iisu-row-title">Fiche du jeu</span>
              </span>
            </Focusable>

            <Focusable
              className="bento-iisu-row"
              noFocusRing={true}
              onFocus={scrollSelfIntoView}
              onActivate={() => {
                openControllerConfigurator(game.appId);
                onClose();
              }}
              onClick={() => {
                openControllerConfigurator(game.appId);
                onClose();
              }}
            >
              <span className="bento-iisu-row-text">
                <span className="bento-iisu-row-title">
                  Disposition de la manette
                </span>
              </span>
            </Focusable>

            {game.installed && !game.isNonSteam && (
              <Focusable
                className="bento-iisu-row"
                noFocusRing={true}
                onFocus={scrollSelfIntoView}
                onActivate={() => {
                  verifyGameFiles(game.appId);
                  onClose();
                }}
                onClick={() => {
                  verifyGameFiles(game.appId);
                  onClose();
                }}
              >
                <span className="bento-iisu-row-text">
                  <span className="bento-iisu-row-title">
                    Vérifier l&apos;intégrité des fichiers
                  </span>
                </span>
              </Focusable>
            )}

            <Focusable
              className="bento-iisu-row"
              noFocusRing={true}
              onFocus={scrollSelfIntoView}
              onActivate={() => {
                if (onToggleHideInLibrary) {
                  onToggleHideInLibrary(game.appId);
                } else {
                  hideGameInSteam(game.appId);
                }
                onRefreshLibrary();
                onClose();
              }}
              onClick={() => {
                if (onToggleHideInLibrary) {
                  onToggleHideInLibrary(game.appId);
                } else {
                  hideGameInSteam(game.appId);
                }
                onRefreshLibrary();
                onClose();
              }}
            >
              <span className="bento-iisu-row-text">
                <span className="bento-iisu-row-title">
                  {isHiddenInLibrary ? "Réafficher ce jeu" : "Masquer ce jeu"}
                </span>
              </span>
            </Focusable>

            {game.installed && (
              <Focusable
                className="bento-iisu-row is-danger"
                noFocusRing={true}
                onFocus={scrollSelfIntoView}
                onActivate={() => {
                  uninstallGame(game);
                  onClose();
                }}
                onClick={() => {
                  uninstallGame(game);
                  onClose();
                }}
              >
                <span className="bento-iisu-row-text">
                  <span className="bento-iisu-row-title">
                    {game.isNonSteam
                      ? "Retirer le raccourci Non-Steam"
                      : "Désinstaller..."}
                  </span>
                </span>
              </Focusable>
            )}
          </Focusable>
        )}
      </Focusable>
    </div>
  );
}

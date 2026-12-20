import {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Focusable, GamepadButton, GamepadEvent } from "@decky/ui";
import { NavDir } from "../services/layoutEngine";
import { CustomArtEntry, IisuTilePlacement } from "../services/settings";
import { useT } from "../services/i18n";
import { SgdbMediaType } from "../services/steamGridDb";
import { IisuGameItem } from "../services/steamLibrary";
import { BentoWidgetContent } from "./BentoWidgetContent";

interface IisuTileProps {
  placement: IisuTilePlacement;
  game?: IisuGameItem;
  allSoftware: IisuGameItem[];
  softwareById: Map<number, IisuGameItem>;
  totalSelectedCount: number;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
  isEditMode: boolean;
  isMoving: boolean;
  isPointerActive: boolean;
  showCaption: boolean;
  enableGlowRing: boolean;
  registerTileTarget: (
    tileId: string,
    el: HTMLDivElement | null,
    navNode?: any
  ) => void;
  onFocusTile: (tileId: string | null) => void;
  onActivateTile: (placement: IisuTilePlacement, game?: IisuGameItem) => void;
  onQuickLaunch: (game: IisuGameItem) => void;
  onOpenSgdbForApp: (game: IisuGameItem, mediaType: SgdbMediaType) => void;
  onOpenTileContextMenu: (placement: IisuTilePlacement) => void;
  onOpenLauncherMenu: () => void;
  onLongPressMove: (tileId: string) => void;
  onExitEditMode: () => void;
  onToggleMove: (tileId: string) => void;
  onCancelMove: () => void;
  onMoveStep: (tileId: string, dCol: number, dRow: number) => void;
  onMoveToPage: (tileId: string, deltaPage: number) => void;
  onCycleSize: (tileId: string) => void;
  onRemoveTile: (tileId: string) => void;
  onNavigateDirection: (tileId: string, dir: NavDir) => boolean;
  onPrevPage: () => void;
  onNextPage: () => void;
  onStartPointerMove: (
    e: ReactPointerEvent<HTMLDivElement>,
    placement: IisuTilePlacement
  ) => void;
  onStartPointerResize: (
    e: ReactPointerEvent<HTMLDivElement>,
    placement: IisuTilePlacement
  ) => void;
}

export function IisuTile({
  placement,
  game,
  allSoftware,
  softwareById,
  totalSelectedCount,
  customArtByAppId,
  localGridArt,
  isEditMode,
  isMoving,
  isPointerActive,
  showCaption,
  enableGlowRing,
  registerTileTarget,
  onFocusTile,
  onActivateTile,
  onQuickLaunch,
  onOpenSgdbForApp,
  onOpenTileContextMenu,
  onOpenLauncherMenu,
  onLongPressMove,
  onExitEditMode,
  onToggleMove,
  onCancelMove,
  onMoveStep,
  onMoveToPage,
  onCycleSize,
  onRemoveTile,
  onNavigateDirection,
  onPrevPage,
  onNextPage,
  onStartPointerMove,
  onStartPointerResize,
}: IisuTileProps) {
  const t = useT();
  const [hasLocalFocus, setHasLocalFocus] = useState(false);
  const navRef = useRef<any>(null);
  const elRef = useRef<HTMLDivElement | null>(null);
  const gamepadHoldTimerRef = useRef<number | null>(null);
  const gamepadHoldActiveRef = useRef(false);
  const gamepadLongPressFiredRef = useRef(false);
  const pointerHoldTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);

  const clearGamepadHold = () => {
    if (gamepadHoldTimerRef.current !== null) {
      window.clearTimeout(gamepadHoldTimerRef.current);
      gamepadHoldTimerRef.current = null;
    }
  };

  const clearPointerHold = () => {
    if (pointerHoldTimerRef.current !== null) {
      window.clearTimeout(pointerHoldTimerRef.current);
      pointerHoldTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  useEffect(() => {
    return () => {
      clearGamepadHold();
      clearPointerHold();
    };
  }, []);

  useEffect(() => {
    const el = elRef.current;
    registerTileTarget(placement.id, el, navRef.current);
    return () => registerTileTarget(placement.id, null, el);
  }, [placement.id, registerTileTarget]);

  const isWide = placement.colSpan > placement.rowSpan;
  const isTall = placement.rowSpan > placement.colSpan;
  const sgdbMediaType: SgdbMediaType = isWide
    ? "hero"
    : isTall
    ? "grid"
    : "capsule";

  // Automatic media selection based on tile shape:
  // - Square (1x1, 2x2, 3x3): Square 1:1
  // - Wide horizontal (colSpan > rowSpan -> 1x2, 2x3, 1x3 in row x col): Hero + Logo
  // - Tall vertical (rowSpan > colSpan -> 2x1, 3x2, 3x1 in row x col): Vertical Grid
  const appArtCandidates = useMemo(() => {
    if (placement.kind !== "app") return [];
    const list: string[] = [];
    const push = (u?: string) => {
      if (u && !list.includes(u)) list.push(u);
    };
    const key = placement.appId !== undefined ? String(placement.appId) : "";
    const custom = key ? customArtByAppId[key] : undefined;
    const local = key ? localGridArt[key] : undefined;

    if (isWide) {
      // Wide tile -> Hero background
      push(custom?.hero);
      push(local?.hero);
      game?.heroArtworkCandidates.forEach(push);
      push(custom?.wide);
      push(local?.wide);
      game?.wideArtworkCandidates.forEach(push);
      push(custom?.square);
      push(local?.square);
      game?.artworkCandidates.forEach(push);
    } else if (isTall) {
      // Tall tile -> Vertical Grid (600x900)
      push(custom?.grid);
      push(local?.grid);
      game?.artworkCandidates.forEach(push);
      push(custom?.square);
      push(local?.square);
    } else {
      // Square tile (1x1, 2x2, 3x3) -> Square 1:1
      push(custom?.square);
      push(local?.square);
      push(custom?.grid);
      push(local?.grid);
      game?.artworkCandidates.forEach(push);
      push(custom?.wide);
      push(local?.wide);
    }
    return list;
  }, [
    placement.kind,
    placement.appId,
    isWide,
    isTall,
    customArtByAppId,
    localGridArt,
    game,
  ]);

  // Transparent Logo overlay candidates for wide Hero+Logo tiles
  const logoCandidates = useMemo(() => {
    if (placement.kind !== "app" || !isWide) return [];
    const list: string[] = [];
    const push = (u?: string) => {
      if (u && !list.includes(u)) list.push(u);
    };
    const key = placement.appId !== undefined ? String(placement.appId) : "";
    const custom = key ? customArtByAppId[key] : undefined;
    const local = key ? localGridArt[key] : undefined;

    push(custom?.logo);
    push(local?.logo);
    game?.logoArtworkCandidates.forEach(push);
    return list;
  }, [placement.kind, placement.appId, isWide, customArtByAppId, localGridArt, game]);

  const [imgIdx, setImgIdx] = useState(0);
  const [logoIdx, setLogoIdx] = useState(0);

  useEffect(() => {
    setImgIdx(0);
  }, [placement.id, isWide, isTall, appArtCandidates[0]]);

  useEffect(() => {
    setLogoIdx(0);
  }, [placement.id, isWide, logoCandidates[0]]);

  const currentSrc =
    imgIdx < appArtCandidates.length ? appArtCandidates[imgIdx] : undefined;
  const currentLogoSrc =
    isWide && logoIdx < logoCandidates.length
      ? logoCandidates[logoIdx]
      : undefined;
  const logoAnchor =
    placement.kind === "app" &&
    placement.appId !== undefined &&
    customArtByAppId[String(placement.appId)]?.logoPosition === "bottom-left"
      ? "bottom-left"
      : "center";

  const cellStyle: CSSProperties = {
    gridColumn: `${placement.col + 1} / span ${placement.colSpan}`,
    gridRow: `${placement.row + 1} / span ${placement.rowSpan}`,
  };

  const displayName =
    placement.kind === "folder"
      ? placement.folderName || "Dossier"
      : placement.kind === "widget"
      ? getWidgetLabel(placement.widgetType)
      : game?.name ?? `Logiciel #${placement.appId}`;

  const accentHue =
    placement.kind === "app"
      ? game?.accentHue ?? ((placement.appId ?? 1) * 47) % 360
      : 205;

  const fallbackBg = `linear-gradient(135deg, hsl(${accentHue}, 62%, 44%) 0%, hsl(${
    (accentHue + 42) % 360
  }, 58%, 26%) 100%)`;

  const handleActivate = () => {
    if (isEditMode) {
      onToggleMove(placement.id);
      return;
    }
    onActivateTile(placement, game);
  };

  const handleSecondary = () => {
    if (isEditMode) {
      onCycleSize(placement.id);
      return;
    }
    if (placement.kind === "app" && game) {
      onQuickLaunch(game);
    } else if (placement.kind === "folder") {
      onActivateTile(placement, game);
    }
  };

  const handleOptions = () => {
    if (isEditMode) {
      onRemoveTile(placement.id);
    }
  };

  const handleMenuButton = (evt?: GamepadEvent) => {
    evt?.stopPropagation?.();
    if (isEditMode) {
      return;
    }
    onOpenTileContextMenu(placement);
  };

  const handleCancel = () => {
    if (isMoving) {
      onCancelMove();
    } else if (isEditMode) {
      onExitEditMode();
    }
  };

  const handleButtonDown = (evt: GamepadEvent): boolean => {
    const button = evt?.detail?.button;
    const isRepeat = Boolean(evt?.detail?.is_repeat);

    // Minus / Select / View button opens Paramètres menu
    if (button === GamepadButton.SELECT) {
      if (!isRepeat) {
        onOpenLauncherMenu();
      }
      return true;
    }

    // Swallow OK repeats and any OK events while a long-press hold is still down
    if (button === GamepadButton.OK && (gamepadHoldActiveRef.current || isRepeat)) {
      return true;
    }

    // Gamepad A long-press (smartphone-style) in normal mode lifts & moves the icon
    if (button === GamepadButton.OK && !isEditMode) {
      clearGamepadHold();
      gamepadHoldActiveRef.current = true;
      gamepadLongPressFiredRef.current = false;
      gamepadHoldTimerRef.current = window.setTimeout(() => {
        gamepadHoldTimerRef.current = null;
        if (gamepadHoldActiveRef.current) {
          gamepadLongPressFiredRef.current = true;
          onLongPressMove(placement.id);
        }
      }, 420);
      return true;
    }

    if (button === GamepadButton.BUMPER_LEFT) {
      if (isMoving) {
        onMoveToPage(placement.id, -1);
      } else {
        onPrevPage();
      }
      return true;
    } else if (button === GamepadButton.BUMPER_RIGHT) {
      if (isMoving) {
        onMoveToPage(placement.id, 1);
      } else {
        onNextPage();
      }
      return true;
    } else if (
      button === GamepadButton.TRIGGER_RIGHT &&
      isEditMode &&
      placement.kind === "app" &&
      game
    ) {
      onOpenSgdbForApp(game, sgdbMediaType);
      return true;
    }
    return false;
  };

  const handleButtonUp = (evt: GamepadEvent): boolean => {
    const button = evt?.detail?.button;
    if (button === GamepadButton.OK && gamepadHoldActiveRef.current) {
      clearGamepadHold();
      gamepadHoldActiveRef.current = false;
      if (gamepadLongPressFiredRef.current) {
        gamepadLongPressFiredRef.current = false;
        return true;
      }
      // Short press on A -> normal activation
      handleActivate();
      return true;
    }
    return false;
  };

  const handleDirection = (evt: GamepadEvent): boolean => {
    const button = evt?.detail?.button;
    let dir: NavDir | null = null;
    if (button === GamepadButton.DIR_LEFT) dir = "left";
    else if (button === GamepadButton.DIR_RIGHT) dir = "right";
    else if (button === GamepadButton.DIR_UP) dir = "up";
    else if (button === GamepadButton.DIR_DOWN) dir = "down";

    if (!dir) return false;

    if (isMoving) {
      const dCol = dir === "left" ? -1 : dir === "right" ? 1 : 0;
      const dRow = dir === "up" ? -1 : dir === "down" ? 1 : 0;
      onMoveStep(placement.id, dCol, dRow);
      return true;
    }

    // Explicit geometric 2D stick/D-pad navigation across asymmetric Bento tiles.
    // Must return false when unhandled so SteamOS lets UP reach the top header!
    return onNavigateDirection(placement.id, dir);
  };

  const handleTilePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isEditMode) {
      onStartPointerMove(e, placement);
      return;
    }
    if (e.button !== 0 && e.pointerType === "mouse") return;
    clearPointerHold();
    const startX = e.clientX;
    const startY = e.clientY;
    pointerStartRef.current = { x: startX, y: startY };
    const syntheticEvent = e;
    pointerHoldTimerRef.current = window.setTimeout(() => {
      pointerHoldTimerRef.current = null;
      if (!pointerStartRef.current) return;
      suppressClickRef.current = true;
      onLongPressMove(placement.id);
      onStartPointerMove(syntheticEvent, placement);
    }, 420);
  };

  const handleTilePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointerStartRef.current || pointerHoldTimerRef.current === null) return;
    const dist = Math.hypot(
      e.clientX - pointerStartRef.current.x,
      e.clientY - pointerStartRef.current.y
    );
    if (dist > 12) {
      clearPointerHold();
    }
  };

  const handleTilePointerUpOrCancel = () => {
    clearPointerHold();
  };

  const isLargeTile = placement.colSpan >= 2 && placement.rowSpan >= 2;
  const wiggleParity = (placement.col + placement.row) % 2 === 0 ? "is-even" : "is-odd";

  return (
    <div
      className={`bento-tile-cell ${wiggleParity}${
        isEditMode ? " is-editing" : ""
      }${isMoving ? " is-moving" : ""}${isPointerActive ? " is-dragging" : ""}`}
      style={cellStyle}
      onPointerDown={handleTilePointerDown}
      onPointerMove={handleTilePointerMove}
      onPointerUp={handleTilePointerUpOrCancel}
      onPointerCancel={handleTilePointerUpOrCancel}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <Focusable
        ref={(el) => {
          const prevEl = elRef.current;
          elRef.current = el;
          if (el) {
            registerTileTarget(placement.id, el, navRef.current);
          } else if (prevEl) {
            registerTileTarget(placement.id, null, prevEl);
          }
        }}
        {...({ navRef } as any)}
        className={`iisu-tile-focusable${hasLocalFocus ? " is-focused" : ""}${
          isMoving ? " is-moving" : ""
        }`}
        focusClassName="is-focused"
        noFocusRing={true}
        onFocus={() => {
          setHasLocalFocus(true);
          onFocusTile(placement.id);
        }}
        onBlur={() => {
          setHasLocalFocus(false);
          clearGamepadHold();
          gamepadHoldActiveRef.current = false;
          onFocusTile(null);
        }}
        onGamepadFocus={() => {
          setHasLocalFocus(true);
          onFocusTile(placement.id);
        }}
        onGamepadBlur={() => {
          setHasLocalFocus(false);
          clearGamepadHold();
          gamepadHoldActiveRef.current = false;
          onFocusTile(null);
        }}
        onActivate={() => {
          if (
            isEditMode ||
            (!gamepadHoldActiveRef.current && !gamepadLongPressFiredRef.current)
          ) {
            handleActivate();
          }
        }}
        onClick={(e) => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            e.stopPropagation();
            return;
          }
          if (isEditMode) {
            e.stopPropagation();
            return;
          }
          handleActivate();
        }}
        onSecondaryButton={handleSecondary}
        onOptionsButton={isEditMode ? handleOptions : undefined}
        onMenuButton={handleMenuButton}
        onCancelButton={isEditMode ? handleCancel : undefined}
        onOKActionDescription={
          isMoving
            ? t("Poser ici", "Drop here")
            : isEditMode
            ? t("Déplacer", "Move")
            : t("Sélectionner", "Select")
        }
        onSecondaryActionDescription={
          isEditMode ? t("Redimensionner", "Resize") : null
        }
        onOptionsActionDescription={
          isEditMode ? t("Retirer", "Remove") : null
        }
        onMenuActionDescription={isMoving ? null : t("Options", "Options")}
        onCancelActionDescription={
          isMoving
            ? t("Annuler", "Cancel")
            : isEditMode
            ? t("Quitter édition", "Exit edit")
            : null
        }
        onButtonDown={handleButtonDown}
        onButtonUp={handleButtonUp}
        onGamepadDirection={handleDirection}
      >
        {enableGlowRing && <div className="iisu-tile-ring" />}

        <div className="iisu-tile-card">
          {/* Kind 1: Application / Game Tile */}
          {placement.kind === "app" && (
            <>
              {currentSrc ? (
                <img
                  className={`iisu-tile-img${
                    game && !game.installed ? " is-uninstalled" : ""
                  }`}
                  src={currentSrc}
                  alt={displayName}
                  loading="lazy"
                  draggable={false}
                  onError={() => setImgIdx((prev) => prev + 1)}
                />
              ) : (
                <div
                  className="iisu-tile-fallback"
                  style={{ background: fallbackBg }}
                >
                  <span
                    className={`iisu-tile-initials${
                      isLargeTile ? " is-large" : ""
                    }`}
                  >
                    {game?.initials ?? "APP"}
                  </span>
                  <span className="iisu-tile-fallback-name">{displayName}</span>
                </div>
              )}

              <div className="iisu-tile-gloss" />

              {currentSrc && currentLogoSrc && (
                <>
                  <div
                    className={`iisu-tile-hero-scrim${
                      logoAnchor === "bottom-left" ? " is-bottom-left" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <div
                    className={`iisu-tile-hero-logo-wrap${
                      logoAnchor === "bottom-left" ? " is-bottom-left" : ""
                    }`}
                    aria-hidden="true"
                  >
                    <img
                      className="iisu-tile-hero-logo"
                      src={currentLogoSrc}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      onError={() => setLogoIdx((prev) => prev + 1)}
                    />
                  </div>
                </>
              )}

              {!isEditMode && game?.isRunning && (
                <div className="iisu-tile-badges">
                  <span className="iisu-badge-pill iisu-badge-running">
                    <span className="iisu-running-dot" />
                    EN COURS
                  </span>
                </div>
              )}

              {showCaption && !currentLogoSrc && (
                <div className="iisu-tile-caption">{displayName}</div>
              )}
            </>
          )}

          {/* Kind 2: Folder Tile */}
          {placement.kind === "folder" && (
            <FolderTileFace
              placement={placement}
              softwareById={softwareById}
              customArtByAppId={customArtByAppId}
              localGridArt={localGridArt}
            />
          )}

          {/* Kind 3: Widget Tile */}
          {placement.kind === "widget" && (
            <BentoWidgetContent
              placement={placement}
              allSoftware={allSoftware}
              totalSelectedCount={totalSelectedCount}
              customArtByAppId={customArtByAppId}
              localGridArt={localGridArt}
            />
          )}

          {/* Clean Edit Mode Handle (Bottom-Right Resize Corner Only) */}
          {isEditMode && (
            <div
              className="bento-resize-handle"
              title="Glisser pour redimensionner"
              onPointerDown={(e) => {
                e.stopPropagation();
                onStartPointerResize(e, placement);
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <svg
                viewBox="0 0 16 16"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <line x1="13" y1="6" x2="6" y2="13" />
                <line x1="13" y1="10" x2="10" y2="13" />
              </svg>
            </div>
          )}
        </div>
      </Focusable>
    </div>
  );
}

function getWidgetLabel(widgetType?: string): string {
  switch (widgetType) {
    case "clock":
      return "Horloge";
    case "recent":
      return "Dernier jeu";
    case "stats":
      return "Statistiques";
    case "storage":
      return "Système";
    case "note":
      return "Mémo";
    case "battery":
      return "Batterie";
    case "calendar":
      return "Calendrier";
    case "random":
      return "Jeu au hasard";
    case "mostplayed":
      return "Top joués";
    case "recent_strip":
      return "Derniers jeux";
    case "downloads":
      return "Téléchargements";
    case "achievements":
      return "Succès Steam";
    case "image":
      return "Image";
    default:
      return "Widget";
  }
}

interface FolderTileFaceProps {
  placement: IisuTilePlacement;
  softwareById: Map<number, IisuGameItem>;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
}

function FolderSlideCover({
  appId,
  game,
  isWide,
  customArt,
  localArt,
}: {
  appId: number;
  game?: IisuGameItem;
  isWide: boolean;
  customArt?: CustomArtEntry;
  localArt?: CustomArtEntry;
}) {
  const candidates = useMemo(() => {
    const list: string[] = [];
    const push = (u?: string) => {
      if (u && !list.includes(u)) list.push(u);
    };
    if (isWide) {
      push(customArt?.wide);
      push(localArt?.wide);
      push(customArt?.hero);
      push(localArt?.hero);
      game?.wideArtworkCandidates.forEach(push);
      push(customArt?.square);
      push(localArt?.square);
      game?.artworkCandidates.forEach(push);
    } else {
      push(customArt?.square);
      push(localArt?.square);
      game?.artworkCandidates.forEach(push);
      game?.wideArtworkCandidates.forEach(push);
    }
    return list;
  }, [customArt, localArt, game, isWide]);

  const candidatesKey = candidates.join("|");
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [candidatesKey]);

  const src = idx < candidates.length ? candidates[idx] : undefined;
  const hue = game?.accentHue ?? (appId * 47) % 360;

  if (src) {
    return (
      <img
        className="bento-folder-slide-img"
        src={src}
        alt={game?.name ?? ""}
        draggable={false}
        onError={() => setIdx((i) => i + 1)}
      />
    );
  }

  return (
    <div
      className="bento-folder-slide-fallback"
      style={{
        background: `linear-gradient(145deg, hsl(${hue}, 55%, 42%), hsl(${(hue + 36) % 360}, 62%, 22%))`,
      }}
    >
      <span>{game?.initials ?? "?"}</span>
    </div>
  );
}

function FolderTileFace({
  placement,
  softwareById,
  customArtByAppId,
  localGridArt,
}: FolderTileFaceProps) {
  const accent = placement.folderColor || "#38b6ff";
  const appIds = placement.folderAppIds || [];
  const isWide = placement.colSpan > placement.rowSpan;
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [placement.id, appIds.length]);

  useEffect(() => {
    if (appIds.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % appIds.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [appIds.length]);

  const safeIdx = appIds.length > 0 ? activeIdx % appIds.length : 0;

  return (
    <div
      className="bento-folder-face-v2 is-slideshow"
      style={{ ["--folder-accent" as string]: accent }}
    >
      {appIds.length === 0 ? (
        <>
          <div className="bento-folder-v2-glow" aria-hidden="true" />
          <div className="bento-folder-v2-empty" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="38"
              height="38"
              fill="currentColor"
            >
              <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
            </svg>
          </div>
        </>
      ) : (
        <div className="bento-folder-slide-stage">
          {appIds.map((aid, idx) => (
            <div
              key={aid}
              className={`bento-folder-slide-layer${
                idx === safeIdx ? " is-active" : ""
              }`}
              aria-hidden={idx !== safeIdx}
            >
              <FolderSlideCover
                appId={aid}
                game={softwareById.get(aid)}
                isWide={isWide}
                customArt={customArtByAppId[String(aid)]}
                localArt={localGridArt[String(aid)]}
              />
            </div>
          ))}
          <div className="bento-folder-slide-scrim" />
        </div>
      )}

      {appIds.length > 0 && (
        <div className="bento-folder-slide-badge" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
            <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
          </svg>
          <span>{appIds.length}</span>
        </div>
      )}

      <div className="bento-folder-v2-footer is-slideshow">
        <span className="bento-folder-v2-dot" />
        <span className="bento-folder-v2-name">
          {placement.folderName?.trim() || "Dossier"}
        </span>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { Focusable } from "@decky/ui";
import { CustomArtEntry, IisuTilePlacement } from "../services/settings";
import { useT } from "../services/i18n";
import { IisuGameItem } from "../services/steamLibrary";
import { SteamUiSound, playSteamUiSound } from "../services/steamSystem";
import { SteamTextInput } from "./SteamTextInput";

const FOLDER_COLORS = [
  "#38b6ff",
  "#8b5cf6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
];

interface FolderModalProps {
  folder: IisuTilePlacement | null;
  softwareById: Map<number, IisuGameItem>;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
  onOpenDetails: (game: IisuGameItem) => void;
  onQuickLaunch: (game: IisuGameItem) => void;
  onRemoveAppFromFolder: (folderId: string, appId: number) => void;
  onManageApps: (folderId: string) => void;
  onUpdateFolder: (
    folderId: string,
    updates: { folderName?: string; folderColor?: string }
  ) => void;
  onDeleteFolder: (folderId: string) => void;
  onClose: () => void;
}

export function FolderModal({
  folder,
  softwareById,
  customArtByAppId,
  localGridArt,
  onOpenDetails,
  onQuickLaunch,
  onRemoveAppFromFolder,
  onManageApps,
  onUpdateFolder,
  onDeleteFolder,
  onClose,
}: FolderModalProps) {
  const t = useT();
  const firstTileNavRef = useRef<any>(null);
  const [showFolderOptions, setShowFolderOptions] = useState(false);

  useEffect(() => {
    setShowFolderOptions(false);
  }, [folder?.id]);

  useEffect(() => {
    if (!folder) return;
    const t = window.setTimeout(() => {
      firstTileNavRef.current?.TakeFocus?.();
    }, 30);
    return () => window.clearTimeout(t);
  }, [folder?.id]);

  if (!folder || folder.kind !== "folder") return null;

  const appIds = folder.folderAppIds || [];
  const accent = folder.folderColor || "#38b6ff";

  const handleCancel = () => {
    if (showFolderOptions) {
      playSteamUiSound(SteamUiSound.HideModal);
      setShowFolderOptions(false);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="bento-overlay-backdrop is-center is-tight"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className="bento-folder-sheet"
        flow-children="column"
        onCancelButton={handleCancel}
        onCancelActionDescription={
          showFolderOptions ? t("Retour", "Back") : t("Fermer", "Close")
        }
        {...({ retainFocus: true } as any)}
      >
        {/* Clean Minimal Header: Big Folder Name + Discreet Edit Toggle */}
        <div className="bento-folder-sheet-head">
          <div className="bento-folder-sheet-title-wrap">
            <span
              className="bento-folder-sheet-accent"
              style={{ background: accent }}
            />
            <div className="bento-folder-sheet-title">
              {folder.folderName?.trim() || "Dossier"}
            </div>
          </div>

          <Focusable
            className={`bento-folder-sheet-gear${
              showFolderOptions ? " is-active" : ""
            }`}
            noFocusRing={true}
            onActivate={() => {
              playSteamUiSound(SteamUiSound.DefaultOk);
              setShowFolderOptions((v) => !v);
            }}
            onClick={() => {
              playSteamUiSound(SteamUiSound.DefaultOk);
              setShowFolderOptions((v) => !v);
            }}
            onOKActionDescription={t("Modifier le dossier", "Edit folder")}
          >
            {t("Modifier", "Edit")}
          </Focusable>
        </div>

        {/* Collapsible Inline Folder Settings (Rename with Steam OSK / Color / Delete) */}
        {showFolderOptions && (
          <Focusable className="bento-folder-sheet-opts" flow-children="column">
            <SteamTextInput
              value={folder.folderName || ""}
              placeholder="Nom du dossier..."
              focusOnMount={true}
              onChange={(val) =>
                onUpdateFolder(folder.id, { folderName: val })
              }
            />

            <Focusable className="bento-folder-colors" flow-children="row">
              {FOLDER_COLORS.map((color) => (
                <Focusable
                  key={color}
                  className={`bento-color-swatch${
                    accent === color ? " is-active" : ""
                  }`}
                  style={{ background: color }}
                  noFocusRing={true}
                  onActivate={() => {
                    playSteamUiSound(SteamUiSound.DefaultOk);
                    onUpdateFolder(folder.id, { folderColor: color });
                  }}
                  onClick={() => {
                    playSteamUiSound(SteamUiSound.DefaultOk);
                    onUpdateFolder(folder.id, { folderColor: color });
                  }}
                >
                  <span />
                </Focusable>
              ))}

              <Focusable
                className="bento-media-hub-key-btn is-danger"
                noFocusRing={true}
                onActivate={() => {
                  playSteamUiSound(SteamUiSound.HideModal);
                  onDeleteFolder(folder.id);
                  onClose();
                }}
                onClick={() => {
                  playSteamUiSound(SteamUiSound.HideModal);
                  onDeleteFolder(folder.id);
                  onClose();
                }}
              >
                {t("Supprimer", "Delete")}
              </Focusable>
            </Focusable>
          </Focusable>
        )}

        {/* Pure Square Game Icon Grid */}
        <div className="bento-folder-sheet-scroll">
          <Focusable className="bento-folder-icon-grid" flow-children="grid">
            {appIds.map((appId, idx) => {
              const game = softwareById.get(appId);
              return (
                <FolderSquareTile
                  key={appId}
                  appId={appId}
                  game={game}
                  isFirst={idx === 0}
                  firstNavRef={firstTileNavRef}
                  customArt={customArtByAppId[String(appId)]}
                  localArt={localGridArt[String(appId)]}
                  onOpenDetails={() => {
                    if (game) {
                      playSteamUiSound(SteamUiSound.IntoGameDetail);
                      onOpenDetails(game);
                    }
                  }}
                  onQuickLaunch={() => {
                    if (game) {
                      playSteamUiSound(SteamUiSound.LaunchGame);
                      onQuickLaunch(game);
                    }
                  }}
                  onRemove={() => {
                    playSteamUiSound(SteamUiSound.ToggleOff);
                    onRemoveAppFromFolder(folder.id, appId);
                  }}
                />
              );
            })}

            {/* Clean "+" Square Tile to Add Games into the Folder */}
            <Focusable
              {...(appIds.length === 0
                ? ({ navRef: firstTileNavRef, autoFocus: true } as any)
                : {})}
              className="bento-folder-square-tile is-add-tile"
              noFocusRing={true}
              onActivate={() => {
                playSteamUiSound(SteamUiSound.ShowModal);
                onManageApps(folder.id);
              }}
              onClick={() => {
                playSteamUiSound(SteamUiSound.ShowModal);
                onManageApps(folder.id);
              }}
              onOKActionDescription={t("Ajouter des jeux", "Add games")}
            >
              <span className="bento-folder-add-plus">+</span>
              <span className="bento-folder-add-label">
                {t("Ajouter", "Add")}
              </span>
            </Focusable>
          </Focusable>
        </div>
      </Focusable>
    </div>
  );
}

interface FolderSquareTileProps {
  appId: number;
  game?: IisuGameItem;
  isFirst: boolean;
  firstNavRef: any;
  customArt?: CustomArtEntry;
  localArt?: CustomArtEntry;
  onOpenDetails: () => void;
  onQuickLaunch: () => void;
  onRemove: () => void;
}

function FolderSquareTile({
  appId,
  game,
  isFirst,
  firstNavRef,
  customArt,
  localArt,
  onOpenDetails,
  onQuickLaunch,
  onRemove,
}: FolderSquareTileProps) {
  const candidates = useMemo(() => {
    const list: string[] = [];
    const push = (u?: string) => {
      if (u && !list.includes(u)) list.push(u);
    };
    push(customArt?.square);
    push(localArt?.square);
    if (game) {
      game.artworkCandidates.forEach(push);
      game.wideArtworkCandidates.forEach(push);
    }
    return list;
  }, [customArt, localArt, game]);

  const [imgIdx, setImgIdx] = useState(0);
  const src = imgIdx < candidates.length ? candidates[imgIdx] : undefined;
  const name = game?.name ?? `Logiciel #${appId}`;
  const hue = game?.accentHue ?? (appId * 47) % 360;

  return (
    <Focusable
      {...(isFirst ? ({ navRef: firstNavRef, autoFocus: true } as any) : {})}
      className="bento-folder-square-tile"
      noFocusRing={true}
      onActivate={onOpenDetails}
      onClick={onOpenDetails}
      onSecondaryButton={onQuickLaunch}
      onOptionsButton={onRemove}
      onOKActionDescription="Ouvrir"
      onSecondaryActionDescription="Lancer"
      onOptionsActionDescription="Retirer"
    >
      {src ? (
        <img
          src={src}
          alt={name}
          className="bento-folder-square-img"
          loading="lazy"
          draggable={false}
          onError={() => setImgIdx((i) => i + 1)}
        />
      ) : (
        <div
          className="bento-folder-square-fallback"
          style={{
            background: `linear-gradient(145deg, hsl(${hue}, 55%, 40%), hsl(${(hue + 38) % 360}, 62%, 22%))`,
          }}
        >
          <span>{game?.initials ?? "APP"}</span>
        </div>
      )}

      <div className="bento-folder-square-scrim">
        <span>{name}</span>
      </div>
    </Focusable>
  );
}

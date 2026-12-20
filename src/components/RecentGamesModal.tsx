import { useEffect, useMemo, useRef, useState } from "react";
import { Focusable } from "@decky/ui";
import { CustomArtEntry } from "../services/settings";
import { IisuGameItem, formatPlaytime } from "../services/steamLibrary";
import { SteamUiSound, playSteamUiSound } from "../services/steamSystem";
import { getRecentStripGames } from "./BentoWidgetContent";

interface RecentGamesModalProps {
  isOpen: boolean;
  allSoftware: IisuGameItem[];
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
  onLaunchGame: (game: IisuGameItem) => void;
  onOpenDetails: (game: IisuGameItem) => void;
  onClose: () => void;
}

function RecentGameCover({
  game,
  customArt,
  localArt,
}: {
  game: IisuGameItem;
  customArt?: CustomArtEntry;
  localArt?: CustomArtEntry;
}) {
  const candidates = useMemo(() => {
    const list: string[] = [];
    const push = (u?: string) => {
      if (u && !list.includes(u)) list.push(u);
    };
    push(customArt?.square);
    push(localArt?.square);
    push(customArt?.grid);
    push(localArt?.grid);
    game.artworkCandidates.forEach(push);
    game.wideArtworkCandidates.forEach(push);
    return list;
  }, [game, customArt, localArt]);

  const [idx, setIdx] = useState(0);
  const src = idx < candidates.length ? candidates[idx] : undefined;

  if (!src) {
    return (
      <div
        className="bento-recent-modal-fallback"
        style={{
          background: `linear-gradient(145deg, hsl(${game.accentHue}, 55%, 40%), hsl(${(game.accentHue + 38) % 360}, 62%, 22%))`,
        }}
      >
        <span>{game.initials}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={game.name}
      className="bento-recent-modal-img"
      draggable={false}
      onError={() => setIdx((i) => i + 1)}
    />
  );
}

export function RecentGamesModal({
  isOpen,
  allSoftware,
  customArtByAppId,
  localGridArt,
  onLaunchGame,
  onOpenDetails,
  onClose,
}: RecentGamesModalProps) {
  const firstNavRef = useRef<any>(null);

  const recentGames = useMemo(
    () => getRecentStripGames(allSoftware, 4),
    [allSoftware]
  );

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      firstNavRef.current?.TakeFocus?.();
    }, 30);
    return () => window.clearTimeout(t);
  }, [isOpen, recentGames.length]);

  if (!isOpen) return null;

  return (
    <div
      className="bento-overlay-backdrop is-center is-tight"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className="bento-recent-modal"
        flow-children="column"
        onCancelButton={onClose}
        onCancelActionDescription="Fermer"
        {...({ retainFocus: true } as any)}
      >
        <div className="bento-recent-modal-head">
          <div className="bento-recent-modal-title">Derniers jeux</div>
          <div className="bento-recent-modal-sub">
            Choisissez un jeu à relancer
          </div>
        </div>

        {recentGames.length === 0 ? (
          <div className="bento-picker-empty">Aucun jeu récent trouvé.</div>
        ) : (
          <Focusable
            className="bento-recent-modal-row"
            flow-children="row"
            noFocusRing={true}
            style={{
              gridTemplateColumns: `repeat(${Math.max(1, recentGames.length)}, minmax(0, 1fr))`,
            }}
          >
            {recentGames.map((game, idx) => (
              <Focusable
                key={game.appId}
                {...(idx === 0
                  ? ({ navRef: firstNavRef, autoFocus: true } as any)
                  : {})}
                className="bento-recent-modal-card"
                noFocusRing={true}
                onActivate={() => {
                  onClose();
                  if (game.installed) {
                    playSteamUiSound(SteamUiSound.LaunchGame);
                    onLaunchGame(game);
                  } else {
                    playSteamUiSound(SteamUiSound.IntoGameDetail);
                    onOpenDetails(game);
                  }
                }}
                onClick={() => {
                  onClose();
                  if (game.installed) {
                    playSteamUiSound(SteamUiSound.LaunchGame);
                    onLaunchGame(game);
                  } else {
                    playSteamUiSound(SteamUiSound.IntoGameDetail);
                    onOpenDetails(game);
                  }
                }}
                onSecondaryButton={() => {
                  onClose();
                  playSteamUiSound(SteamUiSound.IntoGameDetail);
                  onOpenDetails(game);
                }}
                onOKActionDescription={game.installed ? "Relancer" : "Ouvrir"}
                onSecondaryActionDescription="Fiche du jeu"
              >
                <div className="bento-recent-modal-cover">
                  <RecentGameCover
                    game={game}
                    customArt={customArtByAppId[String(game.appId)]}
                    localArt={localGridArt[String(game.appId)]}
                  />
                </div>
                <div className="bento-recent-modal-meta">
                  <div className="bento-recent-modal-name">{game.name}</div>
                  <div className="bento-recent-modal-time">
                    {formatPlaytime(game.playtimeMinutes)}
                  </div>
                </div>
              </Focusable>
            ))}
          </Focusable>
        )}
      </Focusable>
    </div>
  );
}

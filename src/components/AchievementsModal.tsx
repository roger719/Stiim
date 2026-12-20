import { useEffect, useMemo, useRef, useState } from "react";
import { Focusable } from "@decky/ui";
import { CustomArtEntry } from "../services/settings";
import {
  GameAchievementSummary,
  useSteamAchievements,
} from "../services/steamAchievements";
import { IisuGameItem } from "../services/steamLibrary";

interface AchievementsModalProps {
  isOpen: boolean;
  allSoftware: IisuGameItem[];
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
  onOpenGame: (game: IisuGameItem) => void;
  onClose: () => void;
}

function AchGameCover({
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
    game.artworkCandidates.forEach(push);
    game.wideArtworkCandidates.forEach(push);
    return list;
  }, [game, customArt, localArt]);

  const [idx, setIdx] = useState(0);
  const src = idx < candidates.length ? candidates[idx] : undefined;

  if (!src) {
    return (
      <div
        className="bento-ach-cover-fallback"
        style={{
          background: `linear-gradient(145deg, hsl(${game.accentHue}, 52%, 40%), hsl(${(game.accentHue + 35) % 360}, 58%, 24%))`,
        }}
      >
        {game.initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={game.name}
      className="bento-ach-cover-img"
      draggable={false}
      onError={() => setIdx((i) => i + 1)}
    />
  );
}

export function AchievementsModal({
  isOpen,
  allSoftware,
  customArtByAppId,
  localGridArt,
  onOpenGame,
  onClose,
}: AchievementsModalProps) {
  const firstNavRef = useRef<any>(null);
  const { summaries, loading } = useSteamAchievements(
    allSoftware,
    isOpen ? 18 : 0
  );

  const sortedSummaries = useMemo<GameAchievementSummary[]>(() => {
    return [...summaries].sort(
      (a, b) =>
        b.lastUnlocked - a.lastUnlocked ||
        b.game.lastPlayed - a.game.lastPlayed
    );
  }, [summaries]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      firstNavRef.current?.TakeFocus?.();
    }, 30);
    return () => window.clearTimeout(t);
  }, [isOpen, sortedSummaries.length > 0]);

  if (!isOpen) return null;

  return (
    <div
      className="bento-overlay-backdrop is-center is-tight"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className="bento-ach-modal"
        flow-children="column"
        onCancelButton={onClose}
        onCancelActionDescription="Fermer"
        {...({ retainFocus: true } as any)}
      >
        <div className="bento-ach-scroll">
          {loading && sortedSummaries.length === 0 ? (
            <div className="bento-picker-empty">
              Chargement de vos succès Steam...
            </div>
          ) : sortedSummaries.length === 0 ? (
            <div className="bento-picker-empty">
              Aucun jeu avec succès Steam trouvé.
            </div>
          ) : (
            <Focusable className="bento-ach-grid" flow-children="grid">
              {sortedSummaries.map((item, idx) => {
                const isPerfect = item.total > 0 && item.achieved >= item.total;
                return (
                  <Focusable
                    key={item.appId}
                    {...(idx === 0
                      ? ({ navRef: firstNavRef, autoFocus: true } as any)
                      : {})}
                    className={`bento-ach-card${isPerfect ? " is-perfect" : ""}`}
                    noFocusRing={true}
                    onActivate={() => {
                      onClose();
                      onOpenGame(item.game);
                    }}
                    onClick={() => {
                      onClose();
                      onOpenGame(item.game);
                    }}
                    onOKActionDescription="Voir la fiche du jeu"
                  >
                    <div className="bento-ach-card-top">
                      <div className="bento-ach-cover">
                        <AchGameCover
                          game={item.game}
                          customArt={customArtByAppId[String(item.appId)]}
                          localArt={localGridArt[String(item.appId)]}
                        />
                      </div>

                      <div className="bento-ach-card-info">
                        <div className="bento-ach-card-title-row">
                          <span className="bento-ach-card-title">
                            {item.game.name}
                          </span>
                          <span className="bento-ach-pct-pill">
                            {item.percent}%
                          </span>
                        </div>

                        <div className="bento-ach-badges-row">
                          {item.badges.slice(0, 7).map((badge) => (
                            <div
                              key={badge.id}
                              className={`bento-ach-badge${
                                badge.achieved ? " is-unlocked" : " is-locked"
                              }`}
                              title={badge.name}
                            >
                              {badge.iconUrl ? (
                                <img
                                  src={badge.iconUrl}
                                  alt=""
                                  loading="lazy"
                                  draggable={false}
                                />
                              ) : (
                                <span>🏆</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="bento-ach-card-bottom">
                      <span className="bento-ach-count">
                        🏆 {item.achieved}/{item.total}
                      </span>
                      <div className="bento-ach-bar-track">
                        <div
                          className="bento-ach-bar-fill"
                          style={{
                            width: `${
                              item.achieved > 0
                                ? Math.max(4, item.percent)
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </Focusable>
                );
              })}
            </Focusable>
          )}
        </div>
      </Focusable>
    </div>
  );
}

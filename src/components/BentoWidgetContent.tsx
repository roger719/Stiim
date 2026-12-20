import { useEffect, useMemo, useState } from "react";
import { CustomArtEntry, IisuTilePlacement } from "../services/settings";
import { useT } from "../services/i18n";
import { useSteamAchievements } from "../services/steamAchievements";
import { IisuGameItem, formatPlaytime } from "../services/steamLibrary";
import {
  useBatteryStatus,
  useClockDetails,
  useSystemStorage,
} from "../services/steamSystem";

interface BentoWidgetContentProps {
  placement: IisuTilePlacement;
  allSoftware: IisuGameItem[];
  totalSelectedCount: number;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
  isPreview?: boolean;
}

export function BentoWidgetContent({
  placement,
  allSoftware,
  totalSelectedCount,
  customArtByAppId,
  localGridArt,
  isPreview = false,
}: BentoWidgetContentProps) {
  const widgetType = placement.widgetType || "clock";
  const isCompact = placement.colSpan === 1 && placement.rowSpan === 1;
  const isLarge = placement.colSpan >= 2 && placement.rowSpan >= 2;
  const isWide = placement.colSpan > placement.rowSpan;

  switch (widgetType) {
    case "clock":
      return <ClockWidget isCompact={isCompact} isLarge={isLarge} />;
    case "recent":
      return (
        <RecentGameWidget
          allSoftware={allSoftware}
          isWide={isWide}
          isCompact={isCompact}
          customArtByAppId={customArtByAppId}
          localGridArt={localGridArt}
        />
      );
    case "stats":
      return (
        <StatsWidget
          allSoftware={allSoftware}
          totalSelectedCount={totalSelectedCount}
          isCompact={isCompact}
        />
      );
    case "storage":
      return (
        <StorageBatteryWidget
          allSoftware={allSoftware}
          isCompact={isCompact}
        />
      );
    case "note":
      return (
        <NoteWidget
          text={placement.widgetText || ""}
          isCompact={isCompact}
        />
      );
    case "battery":
      return <BatteryRingWidget isCompact={isCompact} isLarge={isLarge} />;
    case "calendar":
      return <CalendarWidget isCompact={isCompact} isLarge={isLarge} />;
    case "random":
      return (
        <RandomGameWidget
          seedId={placement.id}
          allSoftware={allSoftware}
          isWide={isWide}
          isCompact={isCompact}
          customArtByAppId={customArtByAppId}
          localGridArt={localGridArt}
        />
      );
    case "mostplayed":
      return (
        <MostPlayedWidget
          allSoftware={allSoftware}
          isCompact={isCompact}
          isLarge={isLarge}
          isPreview={isPreview}
          customArtByAppId={customArtByAppId}
          localGridArt={localGridArt}
        />
      );
    case "recent_strip":
      return (
        <RecentStripWidget
          allSoftware={allSoftware}
          colSpan={placement.colSpan}
          customArtByAppId={customArtByAppId}
          localGridArt={localGridArt}
        />
      );
    case "downloads":
      return (
        <DownloadsWidget allSoftware={allSoftware} isCompact={isCompact} />
      );
    case "achievements":
      return (
        <AchievementsWidget
          allSoftware={allSoftware}
          colSpan={placement.colSpan}
          rowSpan={placement.rowSpan}
          isPreview={isPreview}
          customArtByAppId={customArtByAppId}
          localGridArt={localGridArt}
        />
      );
    case "image":
      return (
        <ImageWidget
          src={placement.widgetText || ""}
          isCompact={isCompact}
          isPreview={isPreview}
        />
      );
    default:
      return <ClockWidget isCompact={isCompact} isLarge={isLarge} />;
  }
}

function getGameBestCover(
  game: IisuGameItem,
  isWide: boolean,
  customArtByAppId: Record<string, CustomArtEntry>,
  localGridArt: Record<string, CustomArtEntry>
): string[] {
  const list: string[] = [];
  const push = (u?: string) => {
    if (u && !list.includes(u)) list.push(u);
  };
  const cArt = customArtByAppId[String(game.appId)];
  const lArt = localGridArt[String(game.appId)];
  if (isWide) {
    push(cArt?.wide);
    push(lArt?.wide);
    push(cArt?.hero);
    push(lArt?.hero);
    game.wideArtworkCandidates.forEach(push);
    game.artworkCandidates.forEach(push);
  } else {
    push(cArt?.square);
    push(lArt?.square);
    game.artworkCandidates.forEach(push);
    game.wideArtworkCandidates.forEach(push);
  }
  return list;
}

function MiniCover({
  game,
  isWide = false,
  customArtByAppId,
  localGridArt,
  className,
}: {
  game: IisuGameItem;
  isWide?: boolean;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
  className?: string;
}) {
  const candidates = useMemo(
    () => getGameBestCover(game, isWide, customArtByAppId, localGridArt),
    [game, isWide, customArtByAppId, localGridArt]
  );
  const [idx, setIdx] = useState(0);
  const src = idx < candidates.length ? candidates[idx] : undefined;

  if (!src) {
    return (
      <div
        className={className}
        style={{
          background: `linear-gradient(145deg, hsl(${game.accentHue}, 52%, 40%), hsl(${(game.accentHue + 35) % 360}, 58%, 24%))`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#fff",
          fontWeight: 800,
          fontSize: "11px",
        }}
      >
        {game.initials}
      </div>
    );
  }

  return (
    <img
      className={className}
      src={src}
      alt={game.name}
      draggable={false}
      onError={() => setIdx((i) => i + 1)}
    />
  );
}

function ClockWidget({
  isCompact,
  isLarge,
}: {
  isCompact: boolean;
  isLarge: boolean;
}) {
  const { time, weekday, date } = useClockDetails();
  return (
    <div
      className={`bento-widget is-clock${isCompact ? " is-compact" : ""}${
        isLarge ? " is-large" : ""
      }`}
    >
      <div className="bento-widget-kicker">HORLOGE</div>
      <div className="bento-widget-clock-time">{time}</div>
      <div className="bento-widget-clock-date">
        {weekday ? `${weekday} ` : ""}
        {date}
      </div>
    </div>
  );
}

function RecentGameWidget({
  allSoftware,
  isWide,
  isCompact,
  customArtByAppId,
  localGridArt,
}: {
  allSoftware: IisuGameItem[];
  isWide: boolean;
  isCompact: boolean;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
}) {
  const recentGame = useMemo(() => {
    const played = allSoftware.filter((g) => g.lastPlayed > 0);
    if (played.length > 0) {
      return [...played].sort((a, b) => b.lastPlayed - a.lastPlayed)[0];
    }
    return allSoftware.find((g) => g.installed) ?? allSoftware[0] ?? null;
  }, [allSoftware]);

  const candidates = useMemo(
    () =>
      recentGame
        ? getGameBestCover(recentGame, isWide, customArtByAppId, localGridArt)
        : [],
    [recentGame, isWide, customArtByAppId, localGridArt]
  );

  const [imgIdx, setImgIdx] = useState(0);
  const src = imgIdx < candidates.length ? candidates[imgIdx] : undefined;

  if (!recentGame) {
    return (
      <div className="bento-widget is-recent">
        <div className="bento-widget-kicker">REPRENDRE</div>
        <div className="bento-widget-sub">Aucun jeu récent</div>
      </div>
    );
  }

  return (
    <div className={`bento-widget is-recent${isCompact ? " is-compact" : ""}`}>
      {src && (
        <img
          className="bento-widget-bg-img"
          src={src}
          alt={recentGame.name}
          draggable={false}
          onError={() => setImgIdx((i) => i + 1)}
        />
      )}
      <div className="bento-widget-bg-scrim" />
      <div className="bento-widget-recent-body">
        <span className="bento-widget-pill-badge">▶ REPRENDRE</span>
        <div className="bento-widget-recent-name">{recentGame.name}</div>
        {!isCompact && (
          <div className="bento-widget-recent-meta">
            {formatPlaytime(recentGame.playtimeMinutes)}
          </div>
        )}
      </div>
    </div>
  );
}

function StatsWidget({
  allSoftware,
  totalSelectedCount,
  isCompact,
}: {
  allSoftware: IisuGameItem[];
  totalSelectedCount: number;
  isCompact: boolean;
}) {
  const t = useT();
  const stats = useMemo(() => {
    let installed = 0;
    let totalMinutes = 0;
    for (const item of allSoftware) {
      if (item.installed) installed++;
      totalMinutes += item.playtimeMinutes || 0;
    }
    return {
      total: allSoftware.length,
      installed,
      hours: Math.round(totalMinutes / 60),
    };
  }, [allSoftware]);

  return (
    <div className={`bento-widget is-stats${isCompact ? " is-compact" : ""}`}>
      <div className="bento-widget-kicker">
        {t("BIBLIOTHÈQUE", "LIBRARY")}
      </div>
      <div className="bento-stats-grid">
        <div className="bento-stat-box">
          <span className="bento-stat-value">{stats.installed}</span>
          <span className="bento-stat-label">{t("Installés", "Installed")}</span>
        </div>
        <div className="bento-stat-box">
          <span className="bento-stat-value">{stats.hours} h</span>
          <span className="bento-stat-label">{t("Jeu total", "Playtime")}</span>
        </div>
        {!isCompact && (
          <>
            <div className="bento-stat-box">
              <span className="bento-stat-value">{stats.total}</span>
              <span className="bento-stat-label">
                {t("Catalogue", "Catalog")}
              </span>
            </div>
            <div className="bento-stat-box">
              <span className="bento-stat-value">{totalSelectedCount}</span>
              <span className="bento-stat-label">{t("Épinglés", "Pinned")}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StorageBatteryWidget({
  allSoftware,
  isCompact,
}: {
  allSoftware: IisuGameItem[];
  isCompact: boolean;
}) {
  const t = useT();
  const disks = useSystemStorage();
  const { installedCount, pendingUpdates } = useMemo(() => {
    let installed = 0;
    for (const g of allSoftware) {
      if (g.installed) installed += 1;
    }
    let updates = 0;
    try {
      const ds = (window as any)?.downloadsStore;
      if (Array.isArray(ds?.DownloadItems)) {
        updates = ds.DownloadItems.length;
      } else if (Array.isArray(ds?.m_rgDownloadItems)) {
        updates = ds.m_rgDownloadItems.length;
      }
    } catch {
      // ignore
    }
    return { installedCount: installed, pendingUpdates: updates };
  }, [allSoftware]);

  const visibleDisks = disks.slice(0, isCompact ? 1 : 2);
  const hasMicroSd = disks.some((d) => d.label === "SD");

  return (
    <div className={`bento-widget is-storage${isCompact ? " is-compact" : ""}`}>
      <div className="bento-widget-kicker">{t("SYSTÈME", "SYSTEM")}</div>

      <div className="bento-meter-list">
        {visibleDisks.map((d) => (
          <div key={d.label} className="bento-meter-row">
            <div className="bento-meter-head">
              <span>{d.label === "SD" ? "microSD" : d.label}</span>
              <strong>
                {d.freeGb} {t("Go libres", "GB free")}
              </strong>
            </div>
            <div className="bento-meter-track">
              <div
                className={`bento-meter-fill${
                  d.percent >= 88 ? " is-low" : ""
                }`}
                style={{ width: `${Math.max(4, Math.min(100, d.percent))}%` }}
              />
            </div>
          </div>
        ))}

        {!hasMicroSd && !isCompact && (
          <div className="bento-meter-row">
            <div className="bento-meter-head">
              <span>
                {pendingUpdates > 0
                  ? t("Mises à jour", "Updates")
                  : t("Jeux installés", "Installed Games")}
              </span>
              <strong>
                {pendingUpdates > 0
                  ? `${pendingUpdates} ${t("en attente", "pending")}`
                  : `${installedCount} / ${allSoftware.length}`}
              </strong>
            </div>
            <div className="bento-meter-track">
              <div
                className="bento-meter-fill is-green"
                style={{
                  width: `${Math.max(
                    6,
                    Math.min(
                      100,
                      pendingUpdates > 0
                        ? Math.min(100, pendingUpdates * 20)
                        : Math.round(
                            (installedCount / Math.max(1, allSoftware.length)) *
                              100
                          )
                    )
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function NoteWidget({
  text,
  isCompact,
}: {
  text: string;
  isCompact: boolean;
}) {
  const t = useT();
  return (
    <div className={`bento-widget is-note${isCompact ? " is-compact" : ""}`}>
      <div className="bento-widget-kicker">{t("MÉMO", "NOTE")}</div>
      <div className="bento-widget-note-body">
        {text.trim()
          ? text
          : t(
              "Cliquez ou appuyez sur A pour écrire une note rapide...",
              "Click or press A to write a quick note..."
            )}
      </div>
    </div>
  );
}

/* ============================================================================
   NEW WIDGET 1: Circular Battery Gauge (1x1 / 2x2)
   ============================================================================ */
function BatteryRingWidget({
  isCompact,
  isLarge,
}: {
  isCompact: boolean;
  isLarge: boolean;
}) {
  const battery = useBatteryStatus();
  const pct = Math.max(0, Math.min(100, battery.percent ?? 100));
  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  const ringColor =
    pct <= 20 ? "#ef4444" : pct <= 45 ? "#f59e0b" : "#22c55e";

  return (
    <div
      className={`bento-widget is-battery-ring${isCompact ? " is-compact" : ""}${
        isLarge ? " is-large" : ""
      }`}
    >
      <div className="bento-bat-ring-wrap">
        <svg viewBox="0 0 84 84" className="bento-bat-ring-svg">
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke="rgba(148, 163, 184, 0.24)"
            strokeWidth="7"
          />
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            transform="rotate(-90 42 42)"
          />
        </svg>
        <div className="bento-bat-ring-center">
          <span className="bento-bat-ring-pct">
            {battery.percent !== null ? `${pct}%` : "AC"}
          </span>
          <span className="bento-bat-ring-state">
            {battery.isCharging
              ? "⚡ Charge"
              : battery.isPluggedIn
              ? "Secteur"
              : "Batterie"}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   NEW WIDGET 2: Monthly Calendar (1x1 day card or 2x2 full month grid)
   ============================================================================ */
const WEEKDAY_INITIALS = ["L", "M", "M", "J", "V", "S", "D"];

function CalendarWidget({
  isCompact,
  isLarge,
}: {
  isCompact: boolean;
  isLarge: boolean;
}) {
  const { weekday } = useClockDetails();
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();

  const monthLabel = useMemo(() => {
    try {
      const m = now.toLocaleDateString("fr-FR", { month: "long" });
      return m.charAt(0).toUpperCase() + m.slice(1);
    } catch {
      return `${month + 1}/${year}`;
    }
  }, [month, year]);

  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const list: Array<number | null> = [];
    for (let i = 0; i < startOffset; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    return list;
  }, [year, month]);

  if (!isLarge) {
    return (
      <div
        className={`bento-widget is-calendar-day${
          isCompact ? " is-compact" : ""
        }`}
      >
        <div className="bento-cal-month">{monthLabel}</div>
        <div className="bento-cal-big-day">{today}</div>
        <div className="bento-cal-weekday">{weekday}</div>
      </div>
    );
  }

  return (
    <div className="bento-widget is-calendar-grid">
      <div className="bento-cal-head">
        <span className="bento-cal-month">{monthLabel}</span>
        <span className="bento-cal-year">{year}</span>
      </div>
      <div className="bento-cal-table">
        {WEEKDAY_INITIALS.map((d, i) => (
          <span key={`w-${i}`} className="bento-cal-dow">
            {d}
          </span>
        ))}
        {cells.map((day, idx) => (
          <span
            key={`d-${idx}`}
            className={`bento-cal-cell${day === today ? " is-today" : ""}${
              day === null ? " is-empty" : ""
            }`}
          >
            {day ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   NEW WIDGET 3: Random Backlog Game Picker
   ============================================================================ */
export function pickRandomInstalledGame(
  allSoftware: IisuGameItem[],
  seedStr: string
): IisuGameItem | null {
  const pool = allSoftware.filter((g) => g.installed);
  const source = pool.length > 0 ? pool : allSoftware;
  if (source.length === 0) return null;
  // Stable per-day + per-widget seed so the displayed game matches what opens
  const dayKey = new Date().toISOString().slice(0, 10);
  let hash = 2166136261;
  const fullKey = `${seedStr}:${dayKey}`;
  for (let i = 0; i < fullKey.length; i++) {
    hash ^= fullKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = Math.abs(hash) % source.length;
  return source[idx];
}

function RandomGameWidget({
  seedId,
  allSoftware,
  isWide,
  isCompact,
  customArtByAppId,
  localGridArt,
}: {
  seedId: string;
  allSoftware: IisuGameItem[];
  isWide: boolean;
  isCompact: boolean;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
}) {
  const game = useMemo(
    () => pickRandomInstalledGame(allSoftware, seedId),
    [allSoftware, seedId]
  );

  if (!game) {
    return (
      <div className="bento-widget is-recent">
        <div className="bento-widget-kicker">AU HASARD</div>
        <div className="bento-widget-sub">Aucun jeu trouvé</div>
      </div>
    );
  }

  return (
    <div className={`bento-widget is-recent${isCompact ? " is-compact" : ""}`}>
      <MiniCover
        game={game}
        isWide={isWide}
        customArtByAppId={customArtByAppId}
        localGridArt={localGridArt}
        className="bento-widget-bg-img"
      />
      <div className="bento-widget-bg-scrim" />
      <div className="bento-widget-recent-body">
        <span className="bento-widget-pill-badge">🎲 AU HASARD</span>
        <div className="bento-widget-recent-name">{game.name}</div>
        {!isCompact && (
          <div className="bento-widget-recent-meta">
            Appuyez sur A pour ouvrir
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   NEW WIDGET 4: Most Played Top Games
   ============================================================================ */
function MostPlayedWidget({
  allSoftware,
  isCompact,
  isLarge,
  isPreview,
  customArtByAppId,
  localGridArt,
}: {
  allSoftware: IisuGameItem[];
  isCompact: boolean;
  isLarge: boolean;
  isPreview: boolean;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
}) {
  const limit = isPreview ? 2 : isCompact ? 2 : isLarge ? 5 : 2;
  const topGames = useMemo(() => {
    return [...allSoftware]
      .filter((g) => (g.playtimeMinutes || 0) > 0)
      .sort((a, b) => b.playtimeMinutes - a.playtimeMinutes)
      .slice(0, limit);
  }, [allSoftware, limit]);

  return (
    <div
      className={`bento-widget is-mostplayed${isCompact ? " is-compact" : ""}${
        isLarge ? " is-large" : ""
      }`}
    >
      <div className="bento-widget-kicker">TOP JOUÉS</div>
      {topGames.length === 0 ? (
        <div className="bento-widget-sub">Aucune donnée de jeu</div>
      ) : (
        <div className="bento-top-list">
          {topGames.map((g, idx) => (
            <div key={g.appId} className="bento-top-row">
              <span className="bento-top-rank">#{idx + 1}</span>
              <MiniCover
                game={g}
                isWide={false}
                customArtByAppId={customArtByAppId}
                localGridArt={localGridArt}
                className="bento-top-thumb"
              />
              <div className="bento-top-info">
                <div className="bento-top-name">{g.name}</div>
                {isCompact && (
                  <div className="bento-top-time">
                    {formatPlaytime(g.playtimeMinutes)}
                  </div>
                )}
              </div>
              {!isCompact && (
                <span className="bento-top-time-pill">
                  {formatPlaytime(g.playtimeMinutes)}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   NEW WIDGET 5: Recent Games Visual Strip (3x1 / 2x1)
   ============================================================================ */
export function getRecentStripGames(
  allSoftware: IisuGameItem[],
  maxItems = 4
): IisuGameItem[] {
  const played = allSoftware
    .filter((g) => g.lastPlayed > 0)
    .sort((a, b) => b.lastPlayed - a.lastPlayed);
  const base =
    played.length > 0 ? played : allSoftware.filter((g) => g.installed);
  return base.slice(0, maxItems);
}

function RecentStripWidget({
  allSoftware,
  colSpan,
  customArtByAppId,
  localGridArt,
}: {
  allSoftware: IisuGameItem[];
  colSpan: number;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
}) {
  const maxItems = Math.max(2, Math.min(4, colSpan + 1));
  const recent = useMemo(
    () => getRecentStripGames(allSoftware, maxItems),
    [allSoftware, maxItems]
  );

  return (
    <div className="bento-widget is-recent-strip">
      <div className="bento-widget-kicker">DERNIERS JEUX</div>
      <div
        className="bento-strip-grid"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, recent.length)}, minmax(0, 1fr))` }}
      >
        {recent.map((g) => (
          <div key={g.appId} className="bento-strip-item">
            <MiniCover
              game={g}
              isWide={false}
              customArtByAppId={customArtByAppId}
              localGridArt={localGridArt}
              className="bento-strip-img"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   NEW WIDGET 6: Steam Downloads Quick Tile
   ============================================================================ */
function DownloadsWidget({
  allSoftware,
  isCompact,
}: {
  allSoftware: IisuGameItem[];
  isCompact: boolean;
}) {
  const installedCount = useMemo(
    () => allSoftware.filter((g) => g.installed).length,
    [allSoftware]
  );

  return (
    <div
      className={`bento-widget is-downloads${isCompact ? " is-compact" : ""}`}
    >
      <div className="bento-dl-icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      </div>
      <div className="bento-dl-title">Téléchargements</div>
      <div className="bento-dl-sub">{installedCount} installés</div>
    </div>
  );
}

/* ============================================================================
   NEW WIDGET 7: Steam Achievements (Clean Responsive Card Layout for All Spans)
   ============================================================================ */
function AchievementsWidget({
  allSoftware,
  colSpan,
  rowSpan,
  isPreview,
  customArtByAppId,
  localGridArt,
}: {
  allSoftware: IisuGameItem[];
  colSpan: number;
  rowSpan: number;
  isPreview: boolean;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
}) {
  const { summaries, loading, totalUnlocked } = useSteamAchievements(
    allSoftware,
    8
  );
  const t = useT();

  if (loading && summaries.length === 0) {
    return (
      <div className="bento-widget is-achievements">
        <div className="bento-widget-kicker">
          {t("SUCCÈS STEAM", "STEAM ACHIEVEMENTS")}
        </div>
        <div className="bento-widget-sub">
          {t("Chargement...", "Loading...")}
        </div>
      </div>
    );
  }

  if (summaries.length === 0) {
    return (
      <div className="bento-widget is-achievements">
        <div className="bento-widget-kicker">
          {t("SUCCÈS STEAM", "STEAM ACHIEVEMENTS")}
        </div>
        <div className="bento-widget-sub">
          {t("Appuyez sur A pour parcourir", "Press A to browse")}
        </div>
      </div>
    );
  }

  const isCompact = colSpan === 1 && rowSpan === 1;
  const isNarrowColumn = colSpan === 1 && rowSpan >= 2;
  const isMultiRow = rowSpan >= 2;

  if (isCompact) {
    const primary = summaries[0];
    return (
      <div className="bento-widget is-achievements is-compact">
        <div className="bento-ach-w-compact-top">
          <span className="bento-ach-w-trophy">🏆</span>
          <span className="bento-ach-w-compact-count">
            {primary.achieved}/{primary.total}
          </span>
        </div>
        <div className="bento-ach-w-compact-name">{primary.game.name}</div>
        <div className="bento-ach-bar-track is-widget">
          <div
            className="bento-ach-bar-fill"
            style={{
              width: `${primary.achieved > 0 ? Math.max(6, primary.percent) : 0}%`,
            }}
          />
        </div>
      </div>
    );
  }

  if (isNarrowColumn) {
    const maxItems = isPreview ? 1 : Math.min(3, rowSpan);
    const itemsToShow = summaries.slice(0, maxItems);
    return (
      <div className="bento-widget is-achievements is-narrow-col">
        <div className="bento-ach-w-header">
          <span className="bento-widget-kicker">
            {t("SUCCÈS", "ACHIEVEMENTS")}
          </span>
          <span className="bento-ach-w-total-pill">🏆 {totalUnlocked}</span>
        </div>
        <div className="bento-ach-w-cards">
          {itemsToShow.map((item) => (
            <div key={item.appId} className="bento-ach-w-entry is-slim">
              <div className="bento-ach-w-title-row">
                <span className="bento-ach-w-title">{item.game.name}</span>
              </div>
              <div className="bento-ach-w-slim-foot">
                <span className="bento-ach-w-count">
                  🏆 {item.achieved}/{item.total}
                </span>
                <span className="bento-ach-w-pct">{item.percent}%</span>
              </div>
              <div className="bento-ach-bar-track is-widget">
                <div
                  className="bento-ach-bar-fill"
                  style={{
                    width: `${
                      item.achieved > 0 ? Math.max(5, item.percent) : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Wide & Multi-row layouts (2x1, 3x1, 2x2, 3x2, 2x3, 3x3)
  // Exact entry & badge caps prevent any clipping or layout shift when resizing
  const maxEntries = isPreview ? 1 : rowSpan === 1 ? 1 : rowSpan === 2 ? 2 : 3;
  const maxBadges = colSpan >= 3 ? 6 : 4;
  const itemsToShow = summaries.slice(0, maxEntries);

  return (
    <div
      className={`bento-widget is-achievements${
        isMultiRow ? " is-multi-row" : " is-single-row"
      }${colSpan >= 3 ? " is-wide-cols" : ""}`}
    >
      {isMultiRow && (
        <div className="bento-ach-w-header">
          <span className="bento-widget-kicker">
            {t("SUCCÈS STEAM", "STEAM ACHIEVEMENTS")}
          </span>
          <span className="bento-ach-w-total-pill">🏆 {totalUnlocked}</span>
        </div>
      )}

      <div className="bento-ach-w-cards">
        {itemsToShow.map((item) => (
          <div key={item.appId} className="bento-ach-w-entry">
            <MiniCover
              game={item.game}
              isWide={false}
              customArtByAppId={customArtByAppId}
              localGridArt={localGridArt}
              className="bento-ach-w-cover"
            />
            <div className="bento-ach-w-main">
              <div className="bento-ach-w-title-row">
                <span className="bento-ach-w-title">{item.game.name}</span>
                <span className="bento-ach-w-count">
                  🏆 {item.achieved}/{item.total}
                </span>
              </div>

              <div className="bento-ach-w-badges">
                {item.badges.slice(0, maxBadges).map((b) => (
                  <span
                    key={b.id}
                    className={`bento-ach-w-badge${
                      b.achieved ? " is-unlocked" : " is-locked"
                    }`}
                  >
                    {b.iconUrl ? (
                      <img
                        src={b.iconUrl}
                        alt=""
                        loading="lazy"
                        draggable={false}
                      />
                    ) : (
                      "🏆"
                    )}
                  </span>
                ))}
              </div>

              <div className="bento-ach-bar-track is-widget">
                <div
                  className="bento-ach-bar-fill"
                  style={{
                    width: `${
                      item.achieved > 0 ? Math.max(5, item.percent) : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   NEW WIDGET 8: Custom Image Widget (Local file or URL)
   ============================================================================ */
function ImageWidget({
  src,
  isCompact,
  isPreview,
}: {
  src: string;
  isCompact: boolean;
  isPreview: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const cleanSrc = src.trim();

  useEffect(() => {
    setFailed(false);
  }, [cleanSrc]);

  if (cleanSrc && !failed) {
    return (
      <div className="bento-widget is-image has-src">
        <img
          src={cleanSrc}
          alt="Image"
          className="bento-widget-custom-img"
          draggable={false}
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`bento-widget is-image is-empty${
        isCompact ? " is-compact" : ""
      }`}
    >
      <div className="bento-image-widget-icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="28"
          height="28"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.6" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
      <div className="bento-image-widget-title">Image</div>
      {!isCompact && (
        <div className="bento-image-widget-sub">
          {isPreview
            ? "Image locale ou URL"
            : failed
            ? "Image introuvable — Appuyez sur A"
            : "Appuyez sur A pour choisir"}
        </div>
      )}
    </div>
  );
}

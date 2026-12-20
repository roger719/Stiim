import { useEffect, useMemo, useState } from "react";
import { IisuGameItem } from "./steamLibrary";

export interface SteamAchievementBadge {
  id: string;
  name: string;
  description: string;
  achieved: boolean;
  unlockedAt: number;
  iconUrl: string;
}

export interface GameAchievementSummary {
  appId: number;
  game: IisuGameItem;
  achieved: number;
  total: number;
  percent: number;
  lastUnlocked: number;
  badges: SteamAchievementBadge[];
}

function getAppDetailsStore(): any {
  return (
    (window as any).appDetailsStore ??
    (window.opener as any)?.appDetailsStore ??
    null
  );
}

function getSteamClientApps(): any {
  return (
    (window as any).SteamClient?.Apps ??
    (window.opener as any)?.SteamClient?.Apps ??
    null
  );
}

function resolveAchievementIcon(appId: number, raw?: string): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  return `https://shared.fastly.steamstatic.com/community_assets/images/apps/${appId}/${trimmed}`;
}

function extractFromRgAchievements(
  game: IisuGameItem,
  rgAchievements: any[]
): GameAchievementSummary | null {
  if (!Array.isArray(rgAchievements) || rgAchievements.length === 0) {
    return null;
  }

  const total = rgAchievements.length;
  const unlockedBadges: SteamAchievementBadge[] = [];
  const lockedBadges: SteamAchievementBadge[] = [];
  let lastUnlocked = 0;

  for (const item of rgAchievements) {
    const id = String(
      item?.strID ?? item?.strName ?? item?.id ?? Math.random()
    );
    const achieved = Boolean(item?.bAchieved);
    const rt = Number(item?.rtUnlocked ?? 0);
    if (achieved && rt > lastUnlocked) lastUnlocked = rt;

    const rawIcon =
      item?.strImage ??
      (achieved ? item?.strIcon : item?.strIconGray) ??
      item?.icon ??
      "";
    const badge: SteamAchievementBadge = {
      id,
      name: String(item?.strName ?? "Succès"),
      description: String(item?.strDescription ?? ""),
      achieved,
      unlockedAt: achieved ? rt : 0,
      iconUrl: resolveAchievementIcon(game.appId, rawIcon),
    };
    if (achieved) {
      unlockedBadges.push(badge);
    } else {
      lockedBadges.push(badge);
    }
  }

  unlockedBadges.sort((a, b) => b.unlockedAt - a.unlockedAt);
  const achievedCount = unlockedBadges.length;

  const badges = [...unlockedBadges.slice(0, 7)];
  if (badges.length < 7) {
    badges.push(...lockedBadges.slice(0, 7 - badges.length));
  }

  return {
    appId: game.appId,
    game,
    achieved: achievedCount,
    total,
    percent: Math.round((achievedCount / total) * 100),
    lastUnlocked,
    badges,
  };
}

function extractFromAppAchievements(
  game: IisuGameItem,
  rawAch: any
): GameAchievementSummary | null {
  if (!rawAch) return null;
  const total = Number(rawAch.nTotal ?? 0);
  const achieved = Number(rawAch.nAchieved ?? 0);
  if (!Number.isFinite(total) || total <= 0) return null;

  const unlockedRaw: any[] = [
    ...(Array.isArray(rawAch.vecHighlight) ? rawAch.vecHighlight : []),
    ...(Array.isArray(rawAch.vecAchievedHidden)
      ? rawAch.vecAchievedHidden
      : []),
  ];
  const lockedRaw: any[] = Array.isArray(rawAch.vecUnachieved)
    ? rawAch.vecUnachieved
    : [];

  const seen = new Set<string>();
  const unlockedBadges: SteamAchievementBadge[] = [];
  let lastUnlocked = 0;

  for (const item of unlockedRaw) {
    const id = String(item?.strID ?? item?.strName ?? "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const rt = Number(item?.rtUnlocked ?? 0);
    if (rt > lastUnlocked) lastUnlocked = rt;
    unlockedBadges.push({
      id,
      name: String(item?.strName ?? "Succès"),
      description: String(item?.strDescription ?? ""),
      achieved: true,
      unlockedAt: rt,
      iconUrl: resolveAchievementIcon(game.appId, item?.strImage),
    });
  }

  unlockedBadges.sort((a, b) => b.unlockedAt - a.unlockedAt);

  const lockedBadges: SteamAchievementBadge[] = [];
  for (const item of lockedRaw) {
    const id = String(item?.strID ?? item?.strName ?? "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    lockedBadges.push({
      id,
      name: String(item?.strName ?? "Succès"),
      description: String(item?.strDescription ?? ""),
      achieved: false,
      unlockedAt: 0,
      iconUrl: resolveAchievementIcon(game.appId, item?.strImage),
    });
  }

  const badges = [...unlockedBadges.slice(0, 7)];
  if (badges.length < 7) {
    badges.push(...lockedBadges.slice(0, 7 - badges.length));
  }

  const clampedAchieved = Math.max(0, Math.min(total, achieved));
  return {
    appId: game.appId,
    game,
    achieved: clampedAchieved,
    total,
    percent: Math.round((clampedAchieved / total) * 100),
    lastUnlocked,
    badges,
  };
}

// Cache with timestamp so empty lookups can retry later instead of sticking forever
interface CacheEntry {
  summary: GameAchievementSummary | null;
  ts: number;
}
const summaryCache = new Map<number, CacheEntry>();
const pendingRequests = new Map<number, Promise<GameAchievementSummary | null>>();

function readSyncFromStore(game: IisuGameItem): GameAchievementSummary | null {
  const store = getAppDetailsStore();
  if (!store) return null;
  try {
    const direct = store.GetAchievements?.(game.appId);
    const fromDirect = extractFromAppAchievements(game, direct);
    if (fromDirect) return fromDirect;

    const details = store.GetAppDetails?.(game.appId);
    const fromDetails = extractFromAppAchievements(game, details?.achievements);
    if (fromDetails) return fromDetails;
  } catch {
    // ignore
  }
  return null;
}

function fetchViaRegisterForAppDetails(
  game: IisuGameItem
): Promise<GameAchievementSummary | null> {
  return new Promise((resolve) => {
    const apps = getSteamClientApps();
    if (!apps || typeof apps.RegisterForAppDetails !== "function") {
      resolve(null);
      return;
    }
    let done = false;
    let reg: { unregister?: () => void } | null = null;
    const finish = (val: GameAchievementSummary | null) => {
      if (done) return;
      done = true;
      try {
        reg?.unregister?.();
      } catch {
        // ignore
      }
      resolve(val);
    };
    const timeout = window.setTimeout(() => finish(null), 900);
    try {
      reg = apps.RegisterForAppDetails(game.appId, (details: any) => {
        const parsed = extractFromAppAchievements(game, details?.achievements);
        if (parsed) {
          window.clearTimeout(timeout);
          finish(parsed);
        }
      });
    } catch {
      window.clearTimeout(timeout);
      finish(null);
    }
  });
}

async function fetchGameAchievements(
  game: IisuGameItem
): Promise<GameAchievementSummary | null> {
  const cached = summaryCache.get(game.appId);
  const now = Date.now();
  if (cached) {
    // Keep valid hits for 5 min, empty results for 30s
    const ttl = cached.summary ? 5 * 60 * 1000 : 30 * 1000;
    if (now - cached.ts < ttl) {
      return cached.summary;
    }
  }

  const inFlight = pendingRequests.get(game.appId);
  if (inFlight) return inFlight;

  const task = (async (): Promise<GameAchievementSummary | null> => {
    // 1. Instant sync read from appDetailsStore
    const syncHit = readSyncFromStore(game);
    if (syncHit) {
      summaryCache.set(game.appId, { summary: syncHit, ts: Date.now() });
      return syncHit;
    }

    // 2. Direct SteamClient.Apps.GetMyAchievementsForApp RPC (works even if game page was never opened!)
    const apps = getSteamClientApps();
    if (apps && typeof apps.GetMyAchievementsForApp === "function") {
      try {
        const resp = await apps.GetMyAchievementsForApp(String(game.appId));
        const list =
          resp?.data?.rgAchievements ??
          resp?.rgAchievements ??
          (Array.isArray(resp) ? resp : null);
        if (Array.isArray(list) && list.length > 0) {
          const parsed = extractFromRgAchievements(game, list);
          if (parsed) {
            summaryCache.set(game.appId, { summary: parsed, ts: Date.now() });
            return parsed;
          }
        }
      } catch {
        // fallback below
      }
    }

    // 3. Fallback: appDetailsStore.RequestAchievements
    const store = getAppDetailsStore();
    if (store && typeof store.RequestAchievements === "function") {
      try {
        await store.RequestAchievements(game.appId);
        const afterReq = readSyncFromStore(game);
        if (afterReq) {
          summaryCache.set(game.appId, { summary: afterReq, ts: Date.now() });
          return afterReq;
        }
      } catch {
        // fallback below
      }
    }

    // 4. Fallback: one-shot RegisterForAppDetails subscription
    const fromReg = await fetchViaRegisterForAppDetails(game);
    summaryCache.set(game.appId, { summary: fromReg, ts: Date.now() });
    return fromReg;
  })();

  pendingRequests.set(game.appId, task);
  try {
    return await task;
  } finally {
    pendingRequests.delete(game.appId);
  }
}

export function useSteamAchievements(
  allSoftware: IisuGameItem[],
  maxGames = 12
): {
  summaries: GameAchievementSummary[];
  loading: boolean;
  totalUnlocked: number;
  perfectCount: number;
} {
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(false);

  const candidateGames = useMemo(() => {
    if (maxGames <= 0) return [];
    const steamGames = allSoftware.filter(
      (g) => !g.isNonSteam && !g.isSoftware
    );
    const sorted = [...steamGames].sort((a, b) => {
      const aPlayed = a.lastPlayed > 0 ? 1 : 0;
      const bPlayed = b.lastPlayed > 0 ? 1 : 0;
      if (aPlayed !== bPlayed) return bPlayed - aPlayed;
      if (a.lastPlayed !== b.lastPlayed) return b.lastPlayed - a.lastPlayed;
      const aInst = a.installed ? 1 : 0;
      const bInst = b.installed ? 1 : 0;
      if (aInst !== bInst) return bInst - aInst;
      return (b.playtimeMinutes || 0) - (a.playtimeMinutes || 0);
    });
    return sorted.slice(0, maxGames);
  }, [allSoftware, maxGames]);

  const candidateKey = useMemo(
    () => candidateGames.map((g) => g.appId).join(","),
    [candidateGames]
  );

  useEffect(() => {
    if (candidateGames.length === 0) return;

    let cancelled = false;
    const now = Date.now();
    const toFetch = candidateGames.filter((g) => {
      const cached = summaryCache.get(g.appId);
      if (!cached) return true;
      const ttl = cached.summary ? 5 * 60 * 1000 : 30 * 1000;
      return now - cached.ts >= ttl;
    });

    if (toFetch.length === 0) return;

    setLoading(true);
    void (async () => {
      // Fetch in parallel batches of 4 for fast loading without overloading SteamClient
      const BATCH_SIZE = 4;
      for (let i = 0; i < toFetch.length; i += BATCH_SIZE) {
        if (cancelled) break;
        const batch = toFetch.slice(i, i + BATCH_SIZE);
        await Promise.all(batch.map((g) => fetchGameAchievements(g)));
        if (!cancelled) {
          setTick((n) => n + 1);
        }
      }
      if (!cancelled) {
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [candidateKey]);

  const summaries = useMemo(() => {
    void tick;
    const list: GameAchievementSummary[] = [];
    for (const g of candidateGames) {
      const hit =
        summaryCache.get(g.appId)?.summary ?? readSyncFromStore(g) ?? null;
      if (hit && hit.total > 0) {
        list.push(hit);
      }
    }
    return list;
  }, [candidateGames, tick]);

  const totalUnlocked = useMemo(
    () => summaries.reduce((sum, s) => sum + s.achieved, 0),
    [summaries]
  );

  const perfectCount = useMemo(
    () => summaries.filter((s) => s.total > 0 && s.achieved >= s.total).length,
    [summaries]
  );

  return { summaries, loading, totalUnlocked, perfectCount };
}

import { call } from "@decky/api";
import { CustomArtEntry, CustomArtSlot, settingsStore } from "./settings";
import { IisuGameItem } from "./steamLibrary";

export type SgdbMediaType = "capsule" | "grid" | "icon" | "hero" | "logo";

// Matches Steam's ELibraryAssetType enum
// Note: Square ("capsule" 1:1) is stored in plugin customArtByAppId.square so it
// doesn't overwrite Steam's vertical portrait library grid ("grid" -> Capsule 0).
const STEAM_ASSET_TYPE_MAP: Partial<Record<SgdbMediaType, number>> = {
  grid: 0, // ELibraryAssetType.Capsule (vertical 600x900)
  hero: 1, // ELibraryAssetType.Hero
  logo: 2, // ELibraryAssetType.Logo
  icon: 4, // ELibraryAssetType.Icon
};

export const SGDB_MEDIA_TO_SLOT: Record<SgdbMediaType, CustomArtSlot> = {
  capsule: "square",
  grid: "grid",
  icon: "icon",
  hero: "hero",
  logo: "logo",
};

export const ALL_SGDB_MEDIA_TYPES: SgdbMediaType[] = [
  "capsule",
  "grid",
  "icon",
  "hero",
  "logo",
];

export interface SgdbArtItem {
  id: number;
  url: string;
  thumb: string;
  width: number;
  height: number;
  style: string;
  mime?: string;
}

export interface SgdbSearchResult {
  ok: boolean;
  error?: string;
  message?: string;
  gameId?: number;
  gameName?: string;
  items: SgdbArtItem[];
}

interface SgdbDownloadResult {
  ok: boolean;
  base64?: string;
  imageType?: "png" | "jpg";
  message?: string;
}

interface SgdbLookupFirstResult {
  ok: boolean;
  error?: string;
  message?: string;
  assets?: Partial<Record<SgdbMediaType, string>>;
}

export interface BatchDownloadProgress {
  done: number;
  total: number;
  currentGame: string;
  downloadedAssets: number;
  error?: string;
}

export async function fetchLocalGridArtwork(
  appIds: number[]
): Promise<Record<string, CustomArtEntry>> {
  if (!appIds.length) return {};
  try {
    const res = await call<[number[]], Record<string, CustomArtEntry>>(
      "get_local_grid_art",
      appIds
    );
    if (res && typeof res === "object") {
      return res;
    }
  } catch (err) {
    console.warn("[decky-iisu] Failed to read local Steam grid art:", err);
  }
  return {};
}

export async function searchSteamGridDbArt(
  appId: number,
  appName: string,
  mediaType: SgdbMediaType,
  customQuery = ""
): Promise<SgdbSearchResult> {
  try {
    const res = await call<
      [number, string, string, string],
      SgdbSearchResult
    >("sgdb_search_art", appId, appName, mediaType, customQuery);
    if (res && typeof res === "object") {
      return res;
    }
  } catch (err) {
    console.warn("[decky-iisu] SteamGridDB search error:", err);
  }
  return {
    ok: false,
    error: "IPC_ERROR",
    message: "Erreur de communication avec le backend Decky.",
    items: [],
  };
}

/**
 * Downloads the chosen SteamGridDB media asset and applies it BOTH:
 * 1) Directly to SteamOS via SteamClient.Apps.SetCustomArtworkForApp (for grid, hero, logo, icon)
 * 2) In plugin settings (so our Bento grid & Media Hub update immediately)
 */
export async function applySteamGridDbMedia(
  appId: number,
  mediaType: SgdbMediaType,
  url: string
): Promise<{ ok: boolean; appliedToSteam: boolean; message?: string }> {
  const slot = SGDB_MEDIA_TO_SLOT[mediaType];
  let appliedToSteam = false;
  const assetType = STEAM_ASSET_TYPE_MAP[mediaType];

  if (assetType !== undefined) {
    try {
      const dl = await call<[string], SgdbDownloadResult>(
        "sgdb_download_media",
        url
      );
      const client =
        window.SteamClient ?? (window.opener as Window | null)?.SteamClient;
      if (
        dl?.ok &&
        dl.base64 &&
        client?.Apps?.SetCustomArtworkForApp
      ) {
        await client.Apps.SetCustomArtworkForApp(
          appId,
          dl.base64,
          dl.imageType === "jpg" ? "jpg" : "png",
          assetType as any
        );
        appliedToSteam = true;
      }
    } catch (err) {
      console.warn(
        `[decky-iisu] SetCustomArtworkForApp(${mediaType}) failed, saving URL locally:`,
        err
      );
    }
  }

  await settingsStore.setCustomArtwork(appId, slot, url);
  return { ok: true, appliedToSteam };
}

export async function clearSteamGridDbMedia(
  appId: number,
  mediaType: SgdbMediaType
): Promise<void> {
  const slot = SGDB_MEDIA_TO_SLOT[mediaType];
  const assetType = STEAM_ASSET_TYPE_MAP[mediaType];
  if (assetType !== undefined) {
    try {
      const client =
        window.SteamClient ?? (window.opener as Window | null)?.SteamClient;
      if (client?.Apps?.ClearCustomArtworkForApp) {
        await client.Apps.ClearCustomArtworkForApp(appId, assetType as any);
      }
    } catch (err) {
      console.warn("[decky-iisu] ClearCustomArtworkForApp failed:", err);
    }
  }
  await settingsStore.setCustomArtwork(appId, slot, null);
}

function checkImageLoadable(url: string, timeoutMs = 1800): Promise<boolean> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(false);
      return;
    }
    let settled = false;
    const img = new Image();
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    }, timeoutMs);
    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(img.naturalWidth > 0);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(false);
      }
    };
    img.src = url;
  });
}

/**
 * Automatically scans all games in the library and downloads missing SteamGridDB assets:
 * - Square (1:1) for every game that doesn't have one yet
 * - Vertical Grid, Icon, Hero, Logo for every non-Steam game (and any Steam game whose native asset is missing)
 */
export async function batchDownloadMissingSteamGridDbAssets(
  games: IisuGameItem[],
  customArtByAppId: Record<string, CustomArtEntry>,
  onProgress: (progress: BatchDownloadProgress) => void,
  signal: { cancelled: boolean }
): Promise<{ downloaded: number; processed: number; error?: string }> {
  const appIds = games.map((g) => g.appId);
  const localArt = await fetchLocalGridArtwork(appIds);

  let downloaded = 0;
  let processed = 0;
  const total = games.length;

  for (const game of games) {
    if (signal.cancelled) break;

    const key = String(game.appId);
    const custom = customArtByAppId[key];
    const local = localArt[key];
    const missing: SgdbMediaType[] = [];

    // Square 1:1 is never provided natively by Steam
    if (!custom?.square && !local?.square) {
      missing.push("capsule");
    }

    if (game.isNonSteam) {
      if (!custom?.grid && !local?.grid) missing.push("grid");
      if (!custom?.icon && !local?.icon) missing.push("icon");
      if (!custom?.hero && !local?.hero) missing.push("hero");
      if (!custom?.logo && !local?.logo) missing.push("logo");
    } else {
      // For native Steam games, only fetch grid/hero/logo if native assets don't load
      if (!custom?.grid && !local?.grid) {
        const hasNativeGrid = await checkImageLoadable(
          `/assets/${game.appId}_library_600x900.jpg`
        );
        if (!hasNativeGrid) missing.push("grid");
      }
      if (!custom?.hero && !local?.hero) {
        const hasNativeHero = await checkImageLoadable(
          `/assets/${game.appId}_library_hero.jpg`
        );
        if (!hasNativeHero) missing.push("hero");
      }
      if (!custom?.logo && !local?.logo) {
        const hasNativeLogo = await checkImageLoadable(
          `/assets/${game.appId}_logo.png`
        );
        if (!hasNativeLogo) missing.push("logo");
      }
    }

    onProgress({
      done: processed,
      total,
      currentGame: game.name,
      downloadedAssets: downloaded,
    });

    if (missing.length > 0 && !signal.cancelled) {
      try {
        const res = await call<
          [number, string, string[]],
          SgdbLookupFirstResult
        >("sgdb_lookup_first_assets", game.appId, game.name, missing);

        if (!res?.ok) {
          if (res?.error === "NO_API_KEY" || res?.error === "INVALID_KEY") {
            return {
              downloaded,
              processed,
              error: res.message || "Clé API SteamGridDB invalide.",
            };
          }
        } else if (res.assets) {
          for (const mt of missing) {
            if (signal.cancelled) break;
            const url = res.assets[mt];
            if (url) {
              const applied = await applySteamGridDbMedia(
                game.appId,
                mt,
                url
              );
              if (applied.ok) {
                downloaded += 1;
              }
            }
          }
        }
      } catch {
        // continue with next game
      }
    }

    processed += 1;
    onProgress({
      done: processed,
      total,
      currentGame: game.name,
      downloadedAssets: downloaded,
    });
  }

  return { downloaded, processed };
}

import {
  CAppStore,
  CCollectionStore,
  IAppOverview,
  Navigation,
} from "@decky/ui";

export interface IisuGameItem {
  appId: number;
  gameId: string;
  name: string;
  sortName: string;
  installed: boolean;
  isNonSteam: boolean;
  isSoftware: boolean;
  isFavorite: boolean;
  isRunning: boolean;
  lastPlayed: number;
  playtimeMinutes: number;
  artworkCandidates: string[];
  wideArtworkCandidates: string[];
  heroArtworkCandidates: string[];
  logoArtworkCandidates: string[];
  accentHue: number;
  initials: string;
}

// Steam app_type bitmask values:
// 1 = Game, 2 = Application / Software, 8 = Demo, 1073741824 (1 << 30) = Non-Steam Shortcut
const APP_TYPE_GAME = 1;
const APP_TYPE_APPLICATION = 2;
const APP_TYPE_DEMO = 8;
const APP_TYPE_SHORTCUT = 1073741824;

function getAppStore(): CAppStore | undefined {
  return window.appStore ?? (window.opener as Window | null)?.appStore;
}

function getCollectionStore(): CCollectionStore | undefined {
  return (
    window.collectionStore ?? (window.opener as Window | null)?.collectionStore
  );
}

function isNonSteamApp(app: IAppOverview): boolean {
  if (typeof app.BIsShortcut === "function") {
    try {
      if (app.BIsShortcut()) return true;
    } catch {
      // ignore
    }
  }
  return app.app_type === APP_TYPE_SHORTCUT || app.appid > 0x7fffffff;
}

function isSoftwareEntry(app: IAppOverview): boolean {
  const type = app.app_type ?? APP_TYPE_GAME;
  return (type & APP_TYPE_APPLICATION) !== 0;
}

function isSelectableEntry(
  app: IAppOverview,
  collectionStore?: CCollectionStore
): boolean {
  if (!app || typeof app.appid !== "number") return false;
  try {
    if (collectionStore?.BIsHidden?.(app)) return false;
  } catch {
    // ignore
  }
  if (isNonSteamApp(app)) return true;

  try {
    if (app.BIsMusicAlbum?.() || app.BIsHardware?.()) return false;
  } catch {
    // ignore
  }

  const type = app.app_type ?? APP_TYPE_GAME;
  return (
    (type & APP_TYPE_GAME) !== 0 ||
    (type & APP_TYPE_APPLICATION) !== 0 ||
    (type & APP_TYPE_DEMO) !== 0
  );
}

function isAppInstalled(app: IAppOverview): boolean {
  if (typeof app.local_per_client_data?.installed === "boolean") {
    return app.local_per_client_data.installed;
  }
  if (typeof app.selected_per_client_data?.installed === "boolean") {
    return app.selected_per_client_data.installed;
  }
  if (isNonSteamApp(app)) return true;
  return false;
}

function getGameId(app: IAppOverview): string {
  if (typeof app.GetGameID === "function") {
    try {
      const id = app.GetGameID();
      if (id) return String(id);
    } catch {
      // ignore
    }
  }
  return String(app.appid);
}

function computeHue(seed: number, name: string): number {
  let hash = seed * 2654435761;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 360;
}

function computeInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\u00C0-\u024F\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function buildSquareArtworkCandidates(
  app: IAppOverview,
  store?: CAppStore
): string[] {
  const candidates: string[] = [];
  const pushUnique = (url?: string | null) => {
    if (url && typeof url === "string" && url.trim().length > 0) {
      if (!candidates.includes(url)) {
        candidates.push(url);
      }
    }
  };

  try {
    const customVert = store?.GetCustomVerticalCapsuleURLs?.(app);
    if (Array.isArray(customVert)) customVert.forEach((u) => pushUnique(u));
  } catch {
    // ignore
  }

  try {
    const cachedVert = store?.GetCachedVerticalCapsuleURL?.(app);
    if (Array.isArray(cachedVert)) cachedVert.forEach((u) => pushUnique(u));
  } catch {
    // ignore
  }

  try {
    pushUnique(store?.GetVerticalCapsuleURLForApp?.(app));
  } catch {
    // ignore
  }

  try {
    const customLand = store?.GetCustomLandcapeImageURLs?.(app);
    if (Array.isArray(customLand)) customLand.forEach((u) => pushUnique(u));
  } catch {
    // ignore
  }

  try {
    pushUnique(store?.GetIconURLForApp?.(app));
  } catch {
    // ignore
  }

  if (!isNonSteamApp(app)) {
    pushUnique(`/assets/${app.appid}_library_600x900.jpg`);
    pushUnique(`/assets/${app.appid}_header.jpg`);
    if (app.icon_hash) {
      pushUnique(
        `https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/${app.appid}/${app.icon_hash}.jpg`
      );
    }
  }

  return candidates;
}

function buildWideArtworkCandidates(
  app: IAppOverview,
  store?: CAppStore,
  squareFallback: string[] = []
): string[] {
  const candidates: string[] = [];
  const pushUnique = (url?: string | null) => {
    if (url && typeof url === "string" && url.trim().length > 0) {
      if (!candidates.includes(url)) {
        candidates.push(url);
      }
    }
  };

  // Prefer landscape / header / hero artwork for wide (2x1, 3x1) tiles
  try {
    const customLand = store?.GetCustomLandcapeImageURLs?.(app);
    if (Array.isArray(customLand)) customLand.forEach((u) => pushUnique(u));
  } catch {
    // ignore
  }

  try {
    const customHero = (store as any)?.GetCustomHeroImageURLs?.(app);
    if (Array.isArray(customHero)) customHero.forEach((u) => pushUnique(u));
  } catch {
    // ignore
  }

  try {
    pushUnique((store as any)?.GetLandscapeImageURLForApp?.(app));
  } catch {
    // ignore
  }

  if (!isNonSteamApp(app)) {
    pushUnique(`/assets/${app.appid}_header.jpg`);
    pushUnique(`/assets/${app.appid}_library_hero.jpg`);
  }

  for (const url of squareFallback) {
    pushUnique(url);
  }

  return candidates;
}

function buildHeroArtworkCandidates(
  app: IAppOverview,
  store?: CAppStore
): string[] {
  const candidates: string[] = [];
  const pushUnique = (url?: string | null) => {
    if (url && typeof url === "string" && url.trim().length > 0) {
      if (!candidates.includes(url)) {
        candidates.push(url);
      }
    }
  };

  try {
    const customHero = (store as any)?.GetCustomHeroImageURLs?.(app);
    if (Array.isArray(customHero)) customHero.forEach((u) => pushUnique(u));
  } catch {
    // ignore
  }

  try {
    const cachedHero = (store as any)?.GetCachedHeroImageURL?.(app);
    if (Array.isArray(cachedHero)) cachedHero.forEach((u) => pushUnique(u));
    else if (typeof cachedHero === "string") pushUnique(cachedHero);
  } catch {
    // ignore
  }

  if (!isNonSteamApp(app)) {
    pushUnique(`/assets/${app.appid}_library_hero.jpg`);
    pushUnique(
      `https://cdn.cloudflare.steamstatic.com/steam/apps/${app.appid}/library_hero.jpg`
    );
  }

  return candidates;
}

function buildLogoArtworkCandidates(
  app: IAppOverview,
  store?: CAppStore
): string[] {
  const candidates: string[] = [];
  const pushUnique = (url?: string | null) => {
    if (url && typeof url === "string" && url.trim().length > 0) {
      if (!candidates.includes(url)) {
        candidates.push(url);
      }
    }
  };

  try {
    const customLogo = (store as any)?.GetCustomLogoImageURLs?.(app);
    if (Array.isArray(customLogo)) customLogo.forEach((u) => pushUnique(u));
  } catch {
    // ignore
  }

  try {
    const cachedLogo = (store as any)?.GetCachedLogoImageURL?.(app);
    if (Array.isArray(cachedLogo)) cachedLogo.forEach((u) => pushUnique(u));
    else if (typeof cachedLogo === "string") pushUnique(cachedLogo);
  } catch {
    // ignore
  }

  if (!isNonSteamApp(app)) {
    pushUnique(`/assets/${app.appid}_logo.png`);
    pushUnique(
      `https://cdn.cloudflare.steamstatic.com/steam/apps/${app.appid}/logo.png`
    );
  }

  return candidates;
}

export function getAllSoftware(): IisuGameItem[] {
  const appStore = getAppStore();
  const collectionStore = getCollectionStore();
  const uiStore = (window.SteamUIStore ??
    (window.opener as Window | null)?.SteamUIStore) as
    | { MainRunningAppID?: number; RunningApps?: Array<{ appid?: number }> }
    | undefined;

  const runningIds = new Set<number>();
  if (
    typeof uiStore?.MainRunningAppID === "number" &&
    uiStore.MainRunningAppID > 0
  ) {
    runningIds.add(uiStore.MainRunningAppID);
  }
  if (Array.isArray(uiStore?.RunningApps)) {
    for (const r of uiStore.RunningApps) {
      if (r && typeof r.appid === "number") {
        runningIds.add(r.appid);
      }
    }
  }

  let rawApps: IAppOverview[] = [];
  if (Array.isArray(appStore?.allApps) && appStore.allApps.length > 0) {
    rawApps = appStore.allApps;
  } else if (
    appStore?.m_mapApps &&
    typeof appStore.m_mapApps.values === "function"
  ) {
    rawApps = Array.from(appStore.m_mapApps.values());
  } else if (Array.isArray(collectionStore?.allGamesCollection?.allApps)) {
    rawApps = collectionStore.allGamesCollection.allApps as IAppOverview[];
  }

  const seen = new Set<number>();
  const items: IisuGameItem[] = [];

  for (const app of rawApps) {
    if (!isSelectableEntry(app, collectionStore) || seen.has(app.appid)) {
      continue;
    }
    seen.add(app.appid);

    const name = (app.display_name || `Logiciel ${app.appid}`).trim();
    let isFav = false;
    try {
      isFav = Boolean(collectionStore?.BIsFavorite?.(app));
    } catch {
      isFav = false;
    }

    let lastPlayed = Math.max(
      app.rt_last_time_played ?? 0,
      app.rt_last_time_locally_played ?? 0
    );
    if (lastPlayed === 0 && typeof app.GetLastTimePlayed === "function") {
      try {
        lastPlayed = app.GetLastTimePlayed() ?? 0;
      } catch {
        // ignore
      }
    }

    const squareCandidates = buildSquareArtworkCandidates(app, appStore);
    const wideCandidates = buildWideArtworkCandidates(
      app,
      appStore,
      squareCandidates
    );
    const heroCandidates = buildHeroArtworkCandidates(app, appStore);
    const logoCandidates = buildLogoArtworkCandidates(app, appStore);

    items.push({
      appId: app.appid,
      gameId: getGameId(app),
      name,
      sortName: (app.sort_as || name).toLowerCase(),
      installed: isAppInstalled(app),
      isNonSteam: isNonSteamApp(app),
      isSoftware: isSoftwareEntry(app) || isNonSteamApp(app),
      isFavorite: isFav,
      isRunning: runningIds.has(app.appid),
      lastPlayed,
      playtimeMinutes: app.minutes_playtime_forever ?? 0,
      artworkCandidates: squareCandidates,
      wideArtworkCandidates: wideCandidates,
      heroArtworkCandidates: heroCandidates,
      logoArtworkCandidates: logoCandidates,
      accentHue: computeHue(app.appid, name),
      initials: computeInitials(name),
    });
  }

  items.sort((a, b) => {
    if (a.installed !== b.installed) return a.installed ? -1 : 1;
    if (b.lastPlayed !== a.lastPlayed) return b.lastPlayed - a.lastPlayed;
    return a.sortName.localeCompare(b.sortName);
  });

  return items;
}

export const getAllGames = getAllSoftware;

export function openGameDetails(game: IisuGameItem): void {
  try {
    Navigation.Navigate(`/library/app/${game.appId}`);
  } catch (err) {
    console.error("[decky-iisu] Failed to navigate to app details:", err);
  }
}

export function launchGame(game: IisuGameItem): void {
  const client =
    window.SteamClient ?? (window.opener as Window | null)?.SteamClient;
  if (client?.Apps?.RunGame) {
    try {
      client.Apps.RunGame(game.gameId, "", -1, 100);
      return;
    } catch (err) {
      console.error(
        "[decky-iisu] RunGame failed, opening details instead:",
        err
      );
    }
  }
  openGameDetails(game);
}

export function formatPlaytime(minutes: number): string {
  if (!minutes || minutes <= 0) return "Jamais lancé";
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  if (hours < 10) return `${hours.toFixed(1).replace(".", ",")} h`;
  return `${Math.round(hours)} h`;
}

export interface SteamUserCollectionInfo {
  id: string;
  name: string;
  containsApp: boolean;
}

export interface SteamCollectionEntry {
  id: string;
  name: string;
  appIds: number[];
}

export function getAllSteamCollections(): SteamCollectionEntry[] {
  const colStore = getCollectionStore();
  const cols = colStore?.userCollections;
  if (!Array.isArray(cols)) return [];
  const list: SteamCollectionEntry[] = [];
  for (const col of cols) {
    if (!col || !col.id) continue;
    const name = (col.displayName || col.m_strName || "").trim();
    if (!name) continue;
    const appIds: number[] = [];
    try {
      if (Array.isArray(col.allApps)) {
        for (const app of col.allApps) {
          if (app && typeof app.appid === "number") {
            appIds.push(app.appid);
          }
        }
      } else if (col.apps && typeof col.apps.keys === "function") {
        for (const key of col.apps.keys()) {
          const n = Number(key);
          if (!Number.isNaN(n)) appIds.push(n);
        }
      }
    } catch {
      // ignore
    }
    list.push({ id: col.id, name, appIds });
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

function getSteamClient() {
  return window.SteamClient ?? (window.opener as Window | null)?.SteamClient;
}

export function installGame(game: IisuGameItem): void {
  const client = getSteamClient();
  if (client?.Installs?.OpenInstallWizard) {
    try {
      client.Installs.OpenInstallWizard([game.appId]);
      return;
    } catch {
      // fallback
    }
  }
  openGameDetails(game);
}

export function uninstallGame(game: IisuGameItem): void {
  const client = getSteamClient();
  try {
    if (game.isNonSteam && client?.Apps?.RemoveShortcut) {
      client.Apps.RemoveShortcut(game.appId);
      return;
    }
    if (client?.Installs?.OpenUninstallWizard) {
      client.Installs.OpenUninstallWizard([game.appId], false);
    }
  } catch (err) {
    console.error("[decky-iisu] Uninstall failed:", err);
  }
}

export function toggleFavoriteGame(game: IisuGameItem): boolean {
  const colStore = getCollectionStore();
  try {
    const nextState = !game.isFavorite;
    colStore?.SetAppsAsFavorite?.([game.appId], nextState);
    return nextState;
  } catch (err) {
    console.error("[decky-iisu] Failed to toggle favorite:", err);
    return game.isFavorite;
  }
}

export function getUserCollectionsForApp(
  appId: number
): SteamUserCollectionInfo[] {
  const colStore = getCollectionStore();
  const cols = colStore?.userCollections;
  if (!Array.isArray(cols)) return [];
  const list: SteamUserCollectionInfo[] = [];
  for (const col of cols) {
    if (!col || !col.id || col.bIsDynamic) continue;
    const name = (col.displayName || col.m_strName || "").trim();
    if (!name) continue;
    let containsApp = false;
    try {
      containsApp = Boolean(col.apps?.has?.(appId));
    } catch {
      containsApp = false;
    }
    list.push({ id: col.id, name, containsApp });
  }
  return list;
}

export function setAppInSteamCollection(
  appId: number,
  collectionId: string,
  add: boolean
): void {
  const colStore = getCollectionStore();
  try {
    colStore?.AddOrRemoveApp?.([appId], add, collectionId);
  } catch (err) {
    console.error("[decky-iisu] Failed to update Steam collection:", err);
  }
}

export function hideGameInSteam(appId: number): void {
  const colStore = getCollectionStore();
  try {
    colStore?.SetAppsAsHidden?.([appId], true);
  } catch (err) {
    console.error("[decky-iisu] Failed to hide app:", err);
  }
}

export function openGameProperties(appId: number): void {
  try {
    const uiStore: any =
      (window as any).SteamUIStore ?? (window.opener as any)?.SteamUIStore;
    const activeInst =
      uiStore?.ActiveWindowInstance ??
      uiStore?.WindowStore?.GamepadUIMainWindowInstance;
    if (activeInst?.m_Navigator?.AppProperties) {
      activeInst.m_Navigator.AppProperties(appId);
      return;
    }
  } catch {
    // fallback
  }
  try {
    Navigation.Navigate(`/library/app/${appId}/properties`);
  } catch {
    try {
      getSteamClient()?.Apps?.OpenAppSettingsDialog?.(appId, "general");
    } catch {
      // ignore
    }
  }
}

export function openControllerConfigurator(appId: number): void {
  try {
    const uiStore: any =
      (window as any).SteamUIStore ?? (window.opener as any)?.SteamUIStore;
    const activeInst =
      uiStore?.ActiveWindowInstance ??
      uiStore?.WindowStore?.GamepadUIMainWindowInstance;
    if (activeInst?.m_Navigator?.ControllerConfigurator?.Main) {
      activeInst.m_Navigator.ControllerConfigurator.Main(appId);
      return;
    }
  } catch {
    // fallback
  }
  try {
    getSteamClient()?.Apps?.ShowControllerConfigurator?.(appId);
  } catch {
    // ignore
  }
}

export function verifyGameFiles(appId: number): void {
  try {
    void getSteamClient()?.Apps?.VerifyApp?.(appId);
  } catch {
    // ignore
  }
}

import { useEffect, useState } from "react";
import { call } from "@decky/api";
import { findClassModule, searchBarClasses } from "@decky/ui";

export interface BatteryStatus {
  hasBattery: boolean;
  percent: number | null;
  isCharging: boolean;
  isPluggedIn: boolean;
}

export interface DiskStorageInfo {
  label: string;
  totalGb: number;
  usedGb: number;
  freeGb: number;
  percent: number;
}

export function useBatteryStatus(): BatteryStatus {
  const [battery, setBattery] = useState<BatteryStatus>({
    hasBattery: true,
    percent: null,
    isCharging: false,
    isPluggedIn: false,
  });

  useEffect(() => {
    let unregister: { unregister?: () => void } | null = null;
    let cancelled = false;

    const client =
      window.SteamClient ?? (window.opener as Window | null)?.SteamClient;

    if (client?.System?.RegisterForBatteryStateChanges) {
      try {
        unregister = client.System.RegisterForBatteryStateChanges((state) => {
          if (cancelled || !state) return;
          const rawLevel =
            typeof state.flLevel === "number" ? state.flLevel : -1;
          const pct =
            rawLevel >= 0
              ? Math.max(
                  0,
                  Math.min(100, Math.round(rawLevel <= 1 ? rawLevel * 100 : rawLevel))
                )
              : null;
          setBattery({
            hasBattery: Boolean(state.bHasBattery),
            percent: pct,
            isCharging: state.eBatteryState === 2,
            isPluggedIn: state.eACState === 2 || state.eACState === 3,
          });
        });
      } catch {
        // fallback below
      }
    }

    if (!unregister && typeof (navigator as any).getBattery === "function") {
      let webBattery: any = null;
      const syncWebBattery = () => {
        if (cancelled || !webBattery) return;
        setBattery({
          hasBattery: true,
          percent: Math.round((webBattery.level ?? 0) * 100),
          isCharging: Boolean(webBattery.charging),
          isPluggedIn: Boolean(webBattery.charging),
        });
      };

      (navigator as any)
        .getBattery()
        .then((bat: any) => {
          if (cancelled) return;
          webBattery = bat;
          syncWebBattery();
          bat.addEventListener?.("levelchange", syncWebBattery);
          bat.addEventListener?.("chargingchange", syncWebBattery);
        })
        .catch(() => {
          // ignore
        });

      return () => {
        cancelled = true;
        if (webBattery) {
          webBattery.removeEventListener?.("levelchange", syncWebBattery);
          webBattery.removeEventListener?.("chargingchange", syncWebBattery);
        }
      };
    }

    return () => {
      cancelled = true;
      try {
        unregister?.unregister?.();
      } catch {
        // ignore
      }
    };
  }, []);

  return battery;
}

export function useClockDetails(): {
  time: string;
  weekday: string;
  date: string;
} {
  const readNow = () => {
    const now = new Date();
    let time = "";
    let weekday = "";
    let date = "";
    try {
      time = now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
      weekday = now.toLocaleDateString("fr-FR", { weekday: "long" });
      date = now.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
      });
    } catch {
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      time = `${hh}:${mm}`;
      weekday = "";
      date = `${now.getDate()}/${now.getMonth() + 1}`;
    }
    return {
      time,
      weekday: weekday ? weekday.charAt(0).toUpperCase() + weekday.slice(1) : "",
      date,
    };
  };

  const [details, setDetails] = useState(readNow);

  useEffect(() => {
    setDetails(readNow());
    const timer = window.setInterval(() => setDetails(readNow()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  return details;
}

export function useSystemStorage(): DiskStorageInfo[] {
  const [disks, setDisks] = useState<DiskStorageInfo[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await call<[], { disks?: DiskStorageInfo[] }>(
          "get_system_storage"
        );
        if (!cancelled && Array.isArray(res?.disks)) {
          setDisks(res.disks);
        }
      } catch {
        // ignore
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return disks;
}

export const SteamUiSound = {
  LaunchGame: 0,
  ShowModal: 11,
  HideModal: 12,
  IntoGameDetail: 13,
  OutOfGameDetail: 14,
  PagedNavigation: 15,
  ToggleOn: 16,
  ToggleOff: 17,
  SliderUp: 18,
  SliderDown: 19,
  ChangeTabs: 20,
  DefaultOk: 21,
  OpenSideMenu: 22,
  CloseSideMenu: 23,
  BasicNav: 24,
  FailedNav: 25,
} as const;

export type SteamUiSoundId = (typeof SteamUiSound)[keyof typeof SteamUiSound];

export function playSteamUiSound(sound: SteamUiSoundId): void {
  try {
    const uiStore: any =
      (window as any).SteamUIStore ?? (window.opener as any)?.SteamUIStore;
    const audio = uiStore?.GamepadUIAudio ?? uiStore?.m_GamepadUIAudioStore;
    if (typeof audio?.PlayNavSound === "function") {
      audio.PlayNavSound(sound);
      return;
    }
    if (typeof audio?.PlayNavSoundInternal === "function") {
      audio.PlayNavSoundInternal(sound);
    }
  } catch {
    // ignore
  }
}

interface ReducedValueInput {
  Set: (value: number) => void;
  Delete: () => void;
}

interface SteamHeaderStore {
  m_Opacity?: { CreateInput?: (name: string) => ReducedValueInput };
  m_BackgroundOpacity?: { CreateInput?: (name: string) => ReducedValueInput };
}

function getHeaderStores(targetWin?: Window | null): SteamHeaderStore[] {
  const stores: SteamHeaderStore[] = [];
  const pushUnique = (store?: SteamHeaderStore | null) => {
    if (store && !stores.includes(store)) {
      stores.push(store);
    }
  };

  const uiStore: any =
    (window as any).SteamUIStore ?? (window.opener as any)?.SteamUIStore;
  const winStore = uiStore?.WindowStore ?? uiStore?.m_WindowStore;

  try {
    if (targetWin && winStore?.GetWindowInstanceFromWindow) {
      const inst = winStore.GetWindowInstanceFromWindow(targetWin);
      pushUnique(inst?.HeaderStore ?? inst?.m_HeaderStore);
    }
  } catch {
    // ignore
  }

  try {
    const mainInst =
      winStore?.GamepadUIMainWindowInstance ??
      uiStore?.ActiveWindowInstance ??
      uiStore?.GetFocusedWindowInstance?.();
    pushUnique(mainInst?.HeaderStore ?? mainInst?.m_HeaderStore);
  } catch {
    // ignore
  }

  try {
    const allWins = winStore?.SteamUIWindows;
    if (Array.isArray(allWins)) {
      for (const inst of allWins) {
        if (inst?.IsGamepadUIWindow?.() || inst?.IsMainGamepadUIWindow?.()) {
          pushUnique(inst.HeaderStore ?? inst.m_HeaderStore);
        }
      }
    }
  } catch {
    // ignore
  }

  return stores;
}

/**
 * On /library/home, SteamOS sets HeaderStore minimum opacity to 0 and relies on
 * the native Home page to hold an opacity input of 1. Since our launcher replaces
 * the native Home component, we register an opacity input of 1 while keeping the
 * header background transparent (m_BackgroundOpacity untouched / 0).
 */
let cachedHeaderSelectors: string[] | null = null;

function getSteamHeaderSelectors(): string[] {
  if (cachedHeaderSelectors) return cachedHeaderSelectors;
  const selectors: string[] = [
    "#header",
    '[class*="header_Header_"]',
    '[class*="header_HeaderBar_"]',
    '[class*="header_HeaderItem_"]',
    '[class*="header_BatteryIcon"]',
    '[class*="header_Search"]',
    '[class*="header_Notifications"]',
    '[class*="header_QuickAccess"]',
  ];

  const pushCls = (cls?: unknown) => {
    if (typeof cls === "string" && cls.trim()) {
      const sel = `.${CSS.escape(cls.trim())}`;
      if (!selectors.includes(sel)) selectors.push(sel);
    }
  };

  try {
    pushCls((searchBarClasses as any)?.SearchAndTitleContainer);
    pushCls((searchBarClasses as any)?.SearchBox);
  } catch {
    // ignore
  }

  try {
    const headerMod: any = findClassModule(
      (m: any) =>
        Boolean(m?.Header) &&
        Boolean(m?.HeaderItem || m?.BatteryIcon || m?.StatusBar || m?.HeaderBar)
    );
    if (headerMod) {
      pushCls(headerMod.Header);
      pushCls(headerMod.HeaderBar);
      pushCls(headerMod.HeaderItem);
      pushCls(headerMod.HeaderContainer);
    }
  } catch {
    // ignore
  }

  cachedHeaderSelectors = selectors;
  return selectors;
}

export function useKeepSteamHeaderVisible(
  targetDoc?: Document | null,
  visible = true,
  lightMode = false
): void {
  useEffect(() => {
    const createdInputs: ReducedValueInput[] = [];
    const attachedStores = new Set<SteamHeaderStore>();
    const blockedHeaderEls = new Set<HTMLElement>();
    const lightHeaderEls = new Set<HTMLElement>();
    const targetOpacity = visible ? 1 : 0;
    const HEADER_BAND_HEIGHT = 58;

    const findTopHeaderElements = (): Set<HTMLElement> => {
      const candidates = new Set<HTMLElement>();
      if (!targetDoc) return candidates;
      const targetWin = targetDoc.defaultView ?? window;
      const iisuRoot = targetDoc.querySelector(".iisu-root");

      const isSafeHeaderEl = (el: Element | null): el is HTMLElement => {
        if (!el || !(el instanceof HTMLElement)) return false;
        if (el === targetDoc.documentElement || el === targetDoc.body) {
          return false;
        }
        if (el.closest(".iisu-root")) return false;
        if (iisuRoot && el.contains(iisuRoot)) return false;
        const rect = el.getBoundingClientRect();
        return rect.height > 0 && rect.height <= 88 && rect.top <= 12;
      };

      for (const sel of getSteamHeaderSelectors()) {
        try {
          const matches = targetDoc.querySelectorAll(sel);
          matches.forEach((node) => {
            if (isSafeHeaderEl(node)) {
              let cur: HTMLElement = node;
              while (cur.parentElement && isSafeHeaderEl(cur.parentElement)) {
                cur = cur.parentElement;
              }
              candidates.add(cur);
            }
          });
        } catch {
          // ignore
        }
      }

      try {
        const w = targetWin.innerWidth || 1280;
        const probeYs = [10, 22, 34];
        for (const y of probeYs) {
          for (let x = 12; x < w; x += 24) {
            const stack = targetDoc.elementsFromPoint(x, y);
            for (const el of stack) {
              if (isSafeHeaderEl(el)) {
                let cur: HTMLElement = el;
                while (cur.parentElement && isSafeHeaderEl(cur.parentElement)) {
                  cur = cur.parentElement;
                }
                candidates.add(cur);
              }
            }
          }
        }
      } catch {
        // ignore
      }

      return candidates;
    };

    const syncHeaderDomClasses = () => {
      if (!targetDoc) return;
      const candidates = findTopHeaderElements();

      if (!visible) {
        for (const el of candidates) {
          if (!blockedHeaderEls.has(el)) {
            el.classList.add("decky-iisu-header-blocked");
            blockedHeaderEls.add(el);
          }
        }
      }

      if (visible && lightMode) {
        for (const el of candidates) {
          if (!lightHeaderEls.has(el)) {
            el.classList.add("decky-iisu-light-header-el");
            lightHeaderEls.add(el);
          }
        }
      }
    };

    const handleCaptureTopBand = (evt: Event) => {
      if (visible || !targetDoc) return;
      const target = evt.target;
      if (target instanceof Element && target.closest(".iisu-root")) {
        return;
      }

      let clientY: number | null = null;
      if ("clientY" in evt && typeof (evt as MouseEvent).clientY === "number") {
        clientY = (evt as MouseEvent).clientY;
      } else if (
        "touches" in evt &&
        (evt as TouchEvent).touches &&
        (evt as TouchEvent).touches.length > 0
      ) {
        clientY = (evt as TouchEvent).touches[0].clientY;
      }

      if (clientY !== null && clientY <= HEADER_BAND_HEIGHT) {
        evt.preventDefault();
        evt.stopImmediatePropagation();
        if (target instanceof HTMLElement && !target.closest(".iisu-root")) {
          target.classList.add("decky-iisu-header-blocked");
          blockedHeaderEls.add(target);
        }
        syncHeaderDomClasses();
      }
    };

    const attach = () => {
      const targetWin = targetDoc?.defaultView ?? null;
      const stores = getHeaderStores(targetWin);
      for (const store of stores) {
        if (attachedStores.has(store)) continue;
        try {
          const opacityInput = store.m_Opacity?.CreateInput?.("decky-iisu");
          if (opacityInput) {
            opacityInput.Set(targetOpacity);
            createdInputs.push(opacityInput);
            attachedStores.add(store);
          }
        } catch {
          // ignore
        }
      }
      syncHeaderDomClasses();
    };

    if (targetDoc) {
      if (!visible) {
        targetDoc.documentElement?.classList?.add("decky-iisu-edit-active");
        targetDoc.addEventListener("pointerdown", handleCaptureTopBand, true);
        targetDoc.addEventListener("mousedown", handleCaptureTopBand, true);
        targetDoc.addEventListener("mouseup", handleCaptureTopBand, true);
        targetDoc.addEventListener("click", handleCaptureTopBand, true);
        targetDoc.addEventListener("touchstart", handleCaptureTopBand, true);
      }
      if (visible && lightMode) {
        targetDoc.documentElement?.classList?.add("decky-iisu-light-header");
      }
    }

    attach();
    const t1 = window.setTimeout(attach, 120);
    const t2 = window.setTimeout(attach, 450);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (targetDoc) {
        if (!visible) {
          targetDoc.documentElement?.classList?.remove("decky-iisu-edit-active");
          targetDoc.removeEventListener("pointerdown", handleCaptureTopBand, true);
          targetDoc.removeEventListener("mousedown", handleCaptureTopBand, true);
          targetDoc.removeEventListener("mouseup", handleCaptureTopBand, true);
          targetDoc.removeEventListener("click", handleCaptureTopBand, true);
          targetDoc.removeEventListener("touchstart", handleCaptureTopBand, true);
        }
        if (visible && lightMode) {
          targetDoc.documentElement?.classList?.remove("decky-iisu-light-header");
        }
      }
      for (const el of blockedHeaderEls) {
        try {
          el.classList.remove("decky-iisu-header-blocked");
        } catch {
          // ignore
        }
      }
      blockedHeaderEls.clear();
      for (const el of lightHeaderEls) {
        try {
          el.classList.remove("decky-iisu-light-header-el");
        } catch {
          // ignore
        }
      }
      lightHeaderEls.clear();
      for (const input of createdInputs) {
        try {
          input.Delete();
        } catch {
          // ignore
        }
      }
    };
  }, [targetDoc, visible, lightMode]);
}

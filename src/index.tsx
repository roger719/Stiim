import { definePlugin, routerHook } from "@decky/api";
import { staticClasses } from "@decky/ui";
import { FaThLarge } from "react-icons/fa";
import { IisuLauncher } from "./components/IisuLauncher";
import { QuickAccessPanel } from "./components/QuickAccessPanel";
import { registerIisuRoutePatches } from "./patches/routePatcher";
import { settingsStore } from "./services/settings";
import { injectIisuStyles, removeIisuStyles } from "./styles/iisuStyles";

const STANDALONE_ROUTE = "/iisu-grid";

export default definePlugin(() => {
  injectIisuStyles();
  void settingsStore.load();

  const cleanupPatches = registerIisuRoutePatches();

  routerHook.addRoute(
    STANDALONE_ROUTE,
    () => <IisuLauncher mode="home" />,
    { exact: true }
  );

  return {
    name: "Stiim",
    titleView: <div className={staticClasses.Title}>Stiim</div>,
    content: <QuickAccessPanel />,
    icon: <FaThLarge />,
    onDismount() {
      cleanupPatches();
      try {
        routerHook.removeRoute(STANDALONE_ROUTE);
      } catch (err) {
        console.warn("[decky-iisu] Failed to remove standalone route:", err);
      }
      removeIisuStyles();
    },
  };
});

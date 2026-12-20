import { useEffect, useState } from "react";
import { IisuSettings, settingsStore } from "../services/settings";

export function useSettings(): IisuSettings {
  const [settings, setSettings] = useState<IisuSettings>(() =>
    settingsStore.getSnapshot()
  );

  useEffect(() => {
    setSettings(settingsStore.getSnapshot());
    return settingsStore.subscribe((next) => {
      setSettings(next);
    });
  }, []);

  return settings;
}

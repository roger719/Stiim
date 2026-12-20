import { useEffect, useMemo, useRef, useState } from "react";
import { Focusable, GamepadButton, GamepadEvent } from "@decky/ui";
import { CustomArtEntry } from "../services/settings";
import { useT } from "../services/i18n";
import { IisuGameItem } from "../services/steamLibrary";
import { SteamUiSound, playSteamUiSound } from "../services/steamSystem";
import { SteamTextInput } from "./SteamTextInput";

type PickerFilter = "installed" | "nonsteam" | "all";

interface SoftwarePickerModalProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  allSoftware: IisuGameItem[];
  selectedAppIds: Set<number>;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
  showTemplateButton?: boolean;
  onToggleApp: (appId: number) => void;
  onClearAll?: () => void;
  onApplyTemplate?: () => void;
  onClose: () => void;
}

const FILTER_TABS: Array<{ id: PickerFilter; label: string }> = [
  { id: "installed", label: "Installés" },
  { id: "nonsteam", label: "Non-Steam" },
  { id: "all", label: "Tous" },
];

export function SoftwarePickerModal({
  isOpen,
  allSoftware,
  selectedAppIds,
  customArtByAppId,
  localGridArt,
  onToggleApp,
  onClearAll,
  onClose,
}: SoftwarePickerModalProps) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PickerFilter>("installed");
  const firstItemNavRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      return;
    }
    const t = window.setTimeout(() => {
      firstItemNavRef.current?.TakeFocus?.();
    }, 30);
    return () => window.clearTimeout(t);
  }, [isOpen, filter]);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSoftware.filter((item) => {
      if (filter === "installed" && !item.installed) return false;
      if (filter === "nonsteam" && !item.isNonSteam) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allSoftware, filter, query]);

  if (!isOpen) return null;

  const stepFilter = (delta: number) => {
    const idx = FILTER_TABS.findIndex((t) => t.id === filter);
    const next =
      FILTER_TABS[(idx + delta + FILTER_TABS.length) % FILTER_TABS.length];
    playSteamUiSound(SteamUiSound.ChangeTabs);
    setFilter(next.id);
  };

  const handleModalButtonDown = (evt: GamepadEvent): boolean => {
    const btn = evt?.detail?.button;
    if (btn === GamepadButton.BUMPER_LEFT) {
      stepFilter(-1);
      return true;
    }
    if (btn === GamepadButton.BUMPER_RIGHT) {
      stepFilter(1);
      return true;
    }
    return false;
  };

  return (
    <div
      className="bento-overlay-backdrop is-center is-tight"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className="bento-picker-v2"
        flow-children="column"
        onCancelButton={onClose}
        onCancelActionDescription={t("Fermer", "Close")}
        onButtonDown={handleModalButtonDown}
        {...({ retainFocus: true } as any)}
      >
        {/* Top Bar: Centered L1 / Filter Tabs / R1 */}
        <div className="bento-picker-v2-topbar">
          <span className="bento-sgdb-bumper">L1</span>
          <Focusable className="bento-sgdb-tabs" flow-children="row">
            {FILTER_TABS.map((tab, idx) => (
              <Focusable
                key={tab.id}
                {...(idx === 0 && filteredList.length === 0
                  ? ({ navRef: firstItemNavRef, autoFocus: true } as any)
                  : {})}
                className={`bento-sgdb-tab${
                  filter === tab.id ? " is-active" : ""
                }`}
                noFocusRing={true}
                onActivate={() => {
                  playSteamUiSound(SteamUiSound.ChangeTabs);
                  setFilter(tab.id);
                }}
                onClick={() => {
                  playSteamUiSound(SteamUiSound.ChangeTabs);
                  setFilter(tab.id);
                }}
              >
                {tab.id === "installed"
                  ? t("Installés", "Installed")
                  : tab.id === "nonsteam"
                  ? "Non-Steam"
                  : t("Tous", "All")}
              </Focusable>
            ))}
          </Focusable>
          <span className="bento-sgdb-bumper">R1</span>
        </div>

        {/* Slim Search & Clear Strip */}
        <Focusable className="bento-picker-v2-searchbar" flow-children="row">
          <SteamTextInput
            placeholder={t(
              "Rechercher un jeu ou logiciel...",
              "Search a game or app..."
            )}
            value={query}
            onChange={(val) => setQuery(val)}
          />
          {query && (
            <Focusable
              className="bento-media-hub-key-btn"
              noFocusRing={true}
              onActivate={() => setQuery("")}
              onClick={() => setQuery("")}
            >
              Effacer
            </Focusable>
          )}
          {onClearAll && selectedAppIds.size > 0 && (
            <Focusable
              className="bento-media-hub-key-btn is-danger"
              noFocusRing={true}
              onActivate={() => {
                playSteamUiSound(SteamUiSound.ToggleOff);
                onClearAll();
              }}
              onClick={() => {
                playSteamUiSound(SteamUiSound.ToggleOff);
                onClearAll();
              }}
            >
              Tout retirer
            </Focusable>
          )}
        </Focusable>

        {/* 6-Column Visual Cover Art Grid */}
        <div className="bento-picker-v2-scroll">
          {filteredList.length === 0 ? (
            <div className="bento-picker-empty">
              Aucun jeu ou logiciel trouvé dans cette catégorie.
            </div>
          ) : (
            <Focusable className="bento-picker-v2-grid" flow-children="grid">
              {filteredList.map((item, idx) => {
                const selected = selectedAppIds.has(item.appId);
                return (
                  <PickerCoverTile
                    key={item.appId}
                    item={item}
                    selected={selected}
                    isFirst={idx === 0}
                    firstNavRef={firstItemNavRef}
                    customArt={customArtByAppId[String(item.appId)]}
                    localArt={localGridArt[String(item.appId)]}
                    onToggle={() => {
                      playSteamUiSound(
                        selected
                          ? SteamUiSound.ToggleOff
                          : SteamUiSound.ToggleOn
                      );
                      onToggleApp(item.appId);
                    }}
                  />
                );
              })}
            </Focusable>
          )}
        </div>
      </Focusable>
    </div>
  );
}

interface PickerCoverTileProps {
  item: IisuGameItem;
  selected: boolean;
  isFirst: boolean;
  firstNavRef: any;
  customArt?: CustomArtEntry;
  localArt?: CustomArtEntry;
  onToggle: () => void;
}

function PickerCoverTile({
  item,
  selected,
  isFirst,
  firstNavRef,
  customArt,
  localArt,
  onToggle,
}: PickerCoverTileProps) {
  const t = useT();
  const candidates = useMemo(() => {
    const list: string[] = [];
    const push = (u?: string) => {
      if (u && !list.includes(u)) list.push(u);
    };
    push(customArt?.square);
    push(localArt?.square);
    item.artworkCandidates.forEach(push);
    item.wideArtworkCandidates.forEach(push);
    return list;
  }, [customArt, localArt, item]);

  const [imgIdx, setImgIdx] = useState(0);
  const src = imgIdx < candidates.length ? candidates[imgIdx] : undefined;

  return (
    <Focusable
      {...(isFirst ? ({ navRef: firstNavRef, autoFocus: true } as any) : {})}
      className={`bento-picker-v2-tile${selected ? " is-selected" : ""}`}
      noFocusRing={true}
      onActivate={onToggle}
      onClick={onToggle}
      onOKActionDescription={
        selected ? t("Retirer", "Remove") : t("Ajouter", "Add")
      }
    >
      {src ? (
        <img
          src={src}
          alt={item.name}
          className="bento-picker-v2-img"
          loading="lazy"
          draggable={false}
          onError={() => setImgIdx((i) => i + 1)}
        />
      ) : (
        <div
          className="bento-picker-v2-fallback"
          style={{
            background: `linear-gradient(145deg, hsl(${item.accentHue}, 52%, 38%), hsl(${(item.accentHue + 36) % 360}, 60%, 20%))`,
          }}
        >
          <span>{item.initials}</span>
        </div>
      )}

      <div className="bento-picker-v2-scrim">
        <span>{item.name}</span>
        {selected && (
          <span className="bento-picker-v2-added-tag">
            {t("Ajouté", "Added")}
          </span>
        )}
      </div>
    </Focusable>
  );
}

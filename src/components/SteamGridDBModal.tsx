import { useCallback, useEffect, useRef, useState } from "react";
import { Focusable, GamepadButton, GamepadEvent } from "@decky/ui";
import { CustomArtEntry, LogoAnchorId, settingsStore } from "../services/settings";
import { useT } from "../services/i18n";
import {
  SGDB_MEDIA_TO_SLOT,
  SgdbArtItem,
  SgdbMediaType,
  applySteamGridDbMedia,
  clearSteamGridDbMedia,
  searchSteamGridDbArt,
} from "../services/steamGridDb";
import { IisuGameItem } from "../services/steamLibrary";
import { SteamUiSound, playSteamUiSound } from "../services/steamSystem";
import { SteamTextInput } from "./SteamTextInput";

export const SGDB_MEDIA_TABS: Array<{ id: SgdbMediaType; label: string }> = [
  { id: "capsule", label: "Square" },
  { id: "grid", label: "Grid" },
  { id: "icon", label: "Icône" },
  { id: "hero", label: "Hero" },
  { id: "logo", label: "Logo" },
];

interface SteamGridDBModalProps {
  isOpen: boolean;
  game: IisuGameItem | null;
  initialMediaType: SgdbMediaType;
  apiKey: string;
  customArt?: CustomArtEntry;
  onMediaChanged: () => void;
  onClose: () => void;
}

export function SteamGridDBModal({
  isOpen,
  game,
  initialMediaType,
  apiKey,
  customArt,
  onMediaChanged,
  onClose,
}: SteamGridDBModalProps) {
  const t = useT();
  const firstTabNavRef = useRef<any>(null);
  const firstArtNavRef = useRef<any>(null);

  const [mediaType, setMediaType] = useState<SgdbMediaType>(initialMediaType);
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [applyingUrl, setApplyingUrl] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resolvedName, setResolvedName] = useState("");
  const [items, setItems] = useState<SgdbArtItem[]>([]);

  useEffect(() => {
    setMediaType(initialMediaType);
    setShowSearch(false);
    setQuery("");
  }, [initialMediaType, game?.appId, isOpen]);

  // Transfer gamepad focus cleanly into the modal on open
  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      if (firstArtNavRef.current?.TakeFocus) {
        firstArtNavRef.current.TakeFocus();
      } else {
        firstTabNavRef.current?.TakeFocus?.();
      }
    }, 35);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  const runSearch = useCallback(
    async (
      targetGame: IisuGameItem,
      targetType: SgdbMediaType,
      searchOverride: string
    ) => {
      setLoading(true);
      setErrorMsg(null);
      setStatusMsg(null);
      const res = await searchSteamGridDbArt(
        targetGame.appId,
        targetGame.name,
        targetType,
        searchOverride
      );
      setLoading(false);
      if (!res.ok) {
        setErrorMsg(
          res.error === "NO_API_KEY"
            ? "Ajoutez votre clé API SteamGridDB dans Paramètres Globaux."
            : res.message || "Erreur SteamGridDB."
        );
        setItems([]);
      } else {
        setResolvedName(res.gameName || targetGame.name);
        setItems(res.items || []);
      }
    },
    []
  );

  useEffect(() => {
    if (!isOpen || !game) return;
    if (apiKey.trim()) {
      void runSearch(game, mediaType, query);
    } else {
      setItems([]);
      setErrorMsg(
        "Ajoutez votre clé API SteamGridDB dans Paramètres Globaux pour parcourir les médias."
      );
    }
  }, [isOpen, game, mediaType, apiKey]);

  // Focus first artwork card when results arrive (unless user is typing in search)
  useEffect(() => {
    if (!isOpen || loading || showSearch || items.length === 0) return;
    const t = window.setTimeout(() => {
      firstArtNavRef.current?.TakeFocus?.();
    }, 30);
    return () => window.clearTimeout(t);
  }, [isOpen, loading, showSearch, items.length, mediaType]);

  if (!isOpen || !game) return null;

  const activeSlot = SGDB_MEDIA_TO_SLOT[mediaType];
  const currentUrl = customArt?.[activeSlot];
  const logoPosition: LogoAnchorId =
    customArt?.logoPosition === "bottom-left" ? "bottom-left" : "center";

  const stepMediaTab = (delta: number) => {
    const idx = SGDB_MEDIA_TABS.findIndex((t) => t.id === mediaType);
    const next =
      SGDB_MEDIA_TABS[
        (idx + delta + SGDB_MEDIA_TABS.length) % SGDB_MEDIA_TABS.length
      ];
    playSteamUiSound(SteamUiSound.ChangeTabs);
    setMediaType(next.id);
  };

  const handleToggleSearch = () => {
    playSteamUiSound(SteamUiSound.DefaultOk);
    setShowSearch((v) => !v);
  };

  const handleToggleLogoPosition = async () => {
    const nextPos: LogoAnchorId =
      logoPosition === "bottom-left" ? "center" : "bottom-left";
    playSteamUiSound(SteamUiSound.ChangeTabs);
    await settingsStore.setLogoPosition(game.appId, nextPos);
    onMediaChanged();
    setStatusMsg(
      nextPos === "bottom-left"
        ? "Ancrage du logo : en bas à gauche."
        : "Ancrage du logo : centré."
    );
  };

  const handleResetArt = async () => {
    if (applyingUrl) return;
    setStatusMsg("Réinitialisation...");
    await clearSteamGridDbMedia(game.appId, mediaType);
    onMediaChanged();
    setStatusMsg("Média réinitialisé par défaut.");
  };

  const handleModalButtonDown = (evt: GamepadEvent): boolean => {
    const btn = evt?.detail?.button;
    const isRepeat = Boolean(evt?.detail?.is_repeat);
    if (btn === GamepadButton.BUMPER_LEFT) {
      stepMediaTab(-1);
      return true;
    } else if (btn === GamepadButton.BUMPER_RIGHT) {
      stepMediaTab(1);
      return true;
    } else if (btn === GamepadButton.TRIGGER_RIGHT && !isRepeat) {
      void handleToggleLogoPosition();
      return true;
    } else if (btn === GamepadButton.OPTIONS && !isRepeat) {
      handleToggleSearch();
      return true;
    } else if (btn === GamepadButton.SECONDARY && !isRepeat && !showSearch) {
      void handleResetArt();
      return true;
    }
    return false;
  };

  const handleCancel = () => {
    if (showSearch) {
      playSteamUiSound(SteamUiSound.HideModal);
      setShowSearch(false);
      window.setTimeout(() => {
        if (firstArtNavRef.current?.TakeFocus) {
          firstArtNavRef.current.TakeFocus();
        } else {
          firstTabNavRef.current?.TakeFocus?.();
        }
      }, 20);
      return;
    }
    onClose();
  };

  const handleApplyArt = async (art: SgdbArtItem) => {
    if (applyingUrl) return;
    setApplyingUrl(art.url);
    setStatusMsg(
      t("Téléchargement et application...", "Downloading and applying...")
    );
    const res = await applySteamGridDbMedia(game.appId, mediaType, art.url);
    setApplyingUrl(null);
    if (res.ok) {
      playSteamUiSound(SteamUiSound.ToggleOn);
      onMediaChanged();
      setStatusMsg(
        res.appliedToSteam
          ? t(
              "Média appliqué dans Steam et sur votre écran !",
              "Artwork applied in Steam and on your screen!"
            )
          : t(
              "Média appliqué sur votre écran !",
              "Artwork applied on your screen!"
            )
      );
    }
  };

  const gridVariantClass =
    mediaType === "hero"
      ? " is-wide"
      : mediaType === "grid"
      ? " is-portrait"
      : mediaType === "logo"
      ? " is-logo"
      : mediaType === "icon"
      ? " is-icon"
      : "";

  return (
    <div
      className="bento-overlay-backdrop is-center is-tight"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className="bento-sgdb-modal"
        flow-children="column"
        onCancelButton={handleCancel}
        onCancelActionDescription={
          showSearch ? t("Masquer", "Hide") : t("Fermer", "Close")
        }
        onOptionsButton={handleToggleSearch}
        onOptionsActionDescription={
          showSearch ? t("Masquer", "Hide") : t("Chercher", "Search")
        }
        onSecondaryButton={!showSearch ? () => void handleResetArt() : undefined}
        onSecondaryActionDescription={
          !showSearch ? t("Défaut", "Default") : null
        }
        onButtonDown={handleModalButtonDown}
        {...({ retainFocus: true } as any)}
      >
        {/* Sleek Top Category Bar with L1 / R1 */}
        <div className="bento-sgdb-topbar">
          <span className="bento-sgdb-bumper">L1</span>

          <Focusable className="bento-sgdb-tabs" flow-children="row">
            {SGDB_MEDIA_TABS.map((tab, idx) => (
              <Focusable
                key={tab.id}
                {...(idx === 0
                  ? ({ navRef: firstTabNavRef, autoFocus: true } as any)
                  : {})}
                className={`bento-sgdb-tab${
                  mediaType === tab.id ? " is-active" : ""
                }`}
                noFocusRing={true}
                onActivate={() => setMediaType(tab.id)}
                onClick={() => setMediaType(tab.id)}
              >
                {tab.id === "icon" ? t("Icône", "Icon") : tab.label}
              </Focusable>
            ))}
          </Focusable>

          <span className="bento-sgdb-bumper">R1</span>
        </div>

        {/* Minimal Meta Bar + On-Demand Search (opened with Y) */}
        <div className="bento-sgdb-toolbar">
          <div className="bento-sgdb-game-bar">
            <div className="bento-sgdb-game-meta">
              <span className="bento-sgdb-game-name">{game.name}</span>
              {resolvedName && resolvedName !== game.name && (
                <span className="bento-sgdb-game-resolved">
                  • {resolvedName}
                </span>
              )}
            </div>

            <div className="bento-sgdb-shortcuts">
              <div
                role="button"
                className="bento-sgdb-shortcut-pill"
                onClick={() => void handleToggleLogoPosition()}
              >
                <span className="bento-sgdb-keycap is-wide">R2</span>
                <span className="bento-sgdb-shortcut-label">
                  Logo :{" "}
                  {logoPosition === "bottom-left"
                    ? t("Bas gauche", "Bottom left")
                    : t("Centré", "Centered")}
                </span>
              </div>
            </div>
          </div>

          {showSearch && (
            <Focusable className="bento-sgdb-search-row" flow-children="row">
              <SteamTextInput
                focusOnMount={true}
                placeholder={t(
                  `Rechercher un autre nom (${game.name})...`,
                  `Search another name (${game.name})...`
                )}
                value={query}
                onChange={(val) => setQuery(val)}
                onEnter={() => void runSearch(game, mediaType, query)}
              />
              <Focusable
                className="bento-media-hub-key-save"
                noFocusRing={true}
                onActivate={() => void runSearch(game, mediaType, query)}
                onClick={() => void runSearch(game, mediaType, query)}
              >
                {t("Rechercher", "Search")}
              </Focusable>
            </Focusable>
          )}

          {statusMsg && (
            <div className="bento-media-hub-status">{statusMsg}</div>
          )}
        </div>

        {/* Gallery Grid */}
        <div className="bento-picker-list-scroll">
          {loading ? (
            <div className="bento-picker-empty">
              {t("Recherche sur SteamGridDB...", "Searching SteamGridDB...")}
            </div>
          ) : errorMsg ? (
            <div className="bento-picker-empty">{errorMsg}</div>
          ) : items.length === 0 ? (
            <div className="bento-picker-empty">
              {t(
                "Aucun média trouvé dans cette catégorie. Appuyez sur Y pour rechercher un autre nom ou L1/R1 pour changer d'onglet.",
                "No artwork found in this category. Press Y to search another name or L1/R1 to switch tabs."
              )}
            </div>
          ) : (
            <Focusable
              className={`bento-sgdb-grid${gridVariantClass}`}
              flow-children="grid"
            >
              {items.map((art, idx) => {
                const isSelected = currentUrl === art.url;
                const isApplying = applyingUrl === art.url;
                return (
                  <Focusable
                    key={art.url}
                    {...(idx === 0
                      ? ({ navRef: firstArtNavRef } as any)
                      : {})}
                    className={`bento-sgdb-card${
                      isSelected ? " is-selected" : ""
                    }${
                      mediaType === "logo" || mediaType === "icon"
                        ? " is-checker"
                        : ""
                    }`}
                    noFocusRing={true}
                    onActivate={() => void handleApplyArt(art)}
                    onClick={() => void handleApplyArt(art)}
                    onOKActionDescription={t("Appliquer", "Apply")}
                  >
                    <img
                      src={art.thumb || art.url}
                      alt={game.name}
                      loading="lazy"
                      draggable={false}
                    />
                    {isApplying && (
                      <div className="bento-sgdb-applying">
                        {t("Application...", "Applying...")}
                      </div>
                    )}
                    {!isApplying && art.width > 0 && art.height > 0 && (
                      <div className="bento-sgdb-dim">
                        {art.width}×{art.height}
                      </div>
                    )}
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

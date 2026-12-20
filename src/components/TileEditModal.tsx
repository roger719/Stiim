import { useEffect, useRef, useState } from "react";
import { Focusable } from "@decky/ui";
import { CustomArtEntry, IisuTilePlacement } from "../services/settings";
import { useT } from "../services/i18n";
import {
  ALL_SGDB_MEDIA_TYPES,
  SGDB_MEDIA_TO_SLOT,
  SgdbMediaType,
  applySteamGridDbMedia,
  clearSteamGridDbMedia,
  searchSteamGridDbArt,
} from "../services/steamGridDb";
import { IisuGameItem } from "../services/steamLibrary";

interface MediaCardDef {
  type: SgdbMediaType;
  label: string;
  hint: string;
  isTransparent?: boolean;
  isSquare?: boolean;
  isPortrait?: boolean;
}

const ROW_1_CARDS: MediaCardDef[] = [
  { type: "capsule", label: "Square", hint: "1:1", isSquare: true },
  { type: "grid", label: "Grid", hint: "600×900", isPortrait: true },
  { type: "hero", label: "Hero", hint: "1920×620" },
];

const ROW_2_CARDS: MediaCardDef[] = [
  { type: "logo", label: "Logo", hint: "PNG", isTransparent: true },
  { type: "icon", label: "Icône", hint: "ICO", isTransparent: true },
];

interface TileEditModalProps {
  placement: IisuTilePlacement | null;
  game?: IisuGameItem;
  apiKey: string;
  customArt?: CustomArtEntry;
  localArt?: CustomArtEntry;
  isSubModalOpen?: boolean;
  onStartMove: (tileId: string) => void;
  onOpenSgdb: (game: IisuGameItem, mediaType: SgdbMediaType) => void;
  onResetMedia: (appId: number, mediaType: SgdbMediaType) => void;
  onMediaChanged: () => void;
  onClose: () => void;
}

export function TileEditModal({
  placement,
  game,
  apiKey,
  customArt,
  localArt,
  isSubModalOpen = false,
  onStartMove,
  onOpenSgdb,
  onResetMedia,
  onMediaChanged,
  onClose,
}: TileEditModalProps) {
  const t = useT();
  const firstNavRef = useRef<any>(null);
  const [busyAction, setBusyAction] = useState<"fill" | "reset" | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [failedMedia, setFailedMedia] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setFailedMedia({});
  }, [placement?.id, customArt, localArt]);

  useEffect(() => {
    if (!placement) {
      setStatusMsg(null);
      setBusyAction(null);
    }
  }, [placement?.id]);

  useEffect(() => {
    if (!placement || isSubModalOpen) return;
    const t = window.setTimeout(() => {
      firstNavRef.current?.TakeFocus?.();
    }, 25);
    return () => window.clearTimeout(t);
  }, [placement?.id, isSubModalOpen]);

  if (!placement) return null;

  const title =
    placement.kind === "folder"
      ? placement.folderName || "Dossier"
      : placement.kind === "widget"
      ? "Widget"
      : game?.name ?? `Logiciel #${placement.appId}`;

  const getPreviewForMedia = (type: SgdbMediaType): string | undefined => {
    const slot = SGDB_MEDIA_TO_SLOT[type];
    if (customArt?.[slot]) return customArt[slot];
    if (localArt?.[slot]) return localArt[slot];
    if (!game) return undefined;
    // Square is strictly 1:1 — do not fall back to portrait/hero
    if (type === "capsule") return undefined;
    if (type === "grid" && !game.isNonSteam) {
      return game.artworkCandidates[0] || `/assets/${game.appId}_library_600x900.jpg`;
    }
    if (type === "hero" && !game.isNonSteam) {
      return game.heroArtworkCandidates[0] || `/assets/${game.appId}_library_hero.jpg`;
    }
    if (type === "logo" && !game.isNonSteam) {
      return game.logoArtworkCandidates[0] || `/assets/${game.appId}_logo.png`;
    }
    return undefined;
  };

  const hasCustomOrLocalSlot = (type: SgdbMediaType): boolean => {
    const slot = SGDB_MEDIA_TO_SLOT[type];
    return Boolean(customArt?.[slot] || localArt?.[slot]);
  };

  const handleFillMissing = async () => {
    if (!game || busyAction) return;
    if (!apiKey.trim()) {
      setStatusMsg(
        t(
          "Ajoutez votre clé API SteamGridDB dans Paramètres.",
          "Add your SteamGridDB API key in Settings first."
        )
      );
      return;
    }

    const missing = ALL_SGDB_MEDIA_TYPES.filter(
      (mt) => !hasCustomOrLocalSlot(mt)
    );
    if (missing.length === 0) {
      setStatusMsg(
        t(
          "Tous les médias personnalisés sont déjà présents.",
          "All custom artwork is already present."
        )
      );
      return;
    }

    setBusyAction("fill");
    let appliedCount = 0;
    for (const mediaType of missing) {
      setStatusMsg(
        t(
          `Recherche ${mediaType} sur SteamGridDB...`,
          `Searching ${mediaType} on SteamGridDB...`
        )
      );
      const res = await searchSteamGridDbArt(game.appId, game.name, mediaType);
      if (res.ok && res.items && res.items.length > 0) {
        const applied = await applySteamGridDbMedia(
          game.appId,
          mediaType,
          res.items[0].url
        );
        if (applied.ok) {
          appliedCount += 1;
        }
      }
    }
    setBusyAction(null);
    onMediaChanged();
    setStatusMsg(
      appliedCount > 0
        ? t(
            `${appliedCount} média${appliedCount > 1 ? "s" : ""} ajouté${
              appliedCount > 1 ? "s" : ""
            }.`,
            `${appliedCount} asset${appliedCount > 1 ? "s" : ""} added.`
          )
        : t(
            "Aucun média supplémentaire trouvé sur SteamGridDB.",
            "No additional artwork found on SteamGridDB."
          )
    );
  };

  const handleResetAll = async () => {
    if (!game || busyAction) return;
    setBusyAction("reset");
    setStatusMsg(t("Réinitialisation des médias...", "Resetting artwork..."));
    for (const mediaType of ALL_SGDB_MEDIA_TYPES) {
      await clearSteamGridDbMedia(game.appId, mediaType);
    }
    setBusyAction(null);
    onMediaChanged();
    setStatusMsg(
      t(
        "Tous les médias ont été réinitialisés.",
        "All artwork has been reset."
      )
    );
  };

  const renderMediaCard = (card: MediaCardDef, isFirst = false) => {
    if (!game) return null;
    const previewUrl = failedMedia[card.type]
      ? undefined
      : getPreviewForMedia(card.type);
    const isCustom = hasCustomOrLocalSlot(card.type);

    return (
      <Focusable
        key={card.type}
        {...(isFirst ? ({ navRef: firstNavRef, autoFocus: true } as any) : {})}
        className={`bento-media-hub-card${
          card.isTransparent ? " is-transparent" : ""
        }${card.isSquare ? " is-square" : ""}${
          card.isPortrait ? " is-portrait" : ""
        }`}
        noFocusRing={true}
        onActivate={() => onOpenSgdb(game, card.type)}
        onClick={() => onOpenSgdb(game, card.type)}
        onSecondaryButton={() => onResetMedia(game.appId, card.type)}
        onOKActionDescription={t(`Choisir ${card.label}`, `Choose ${card.label}`)}
        onSecondaryActionDescription={t("Réinitialiser", "Reset")}
      >
        <div className="bento-media-hub-card-visual">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={card.label}
              className={
                card.isTransparent
                  ? "is-contain"
                  : card.isSquare
                  ? "is-square-img"
                  : card.isPortrait
                  ? "is-portrait-img"
                  : ""
              }
              draggable={false}
              onError={() =>
                setFailedMedia((prev) => ({ ...prev, [card.type]: true }))
              }
            />
          ) : (
            <div className="bento-media-hub-placeholder">
              <span className="bento-media-hub-placeholder-hint">
                {card.hint}
              </span>
            </div>
          )}
        </div>

        {isCustom && <span className="bento-media-hub-dot" />}

        <div className="bento-media-hub-card-scrim">
          <span className="bento-media-hub-card-label">
            {card.type === "icon" ? t("Icône", "Icon") : card.label}
          </span>
        </div>
      </Focusable>
    );
  };

  return (
    <div
      className="bento-overlay-backdrop is-center is-tight"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className="bento-media-hub"
        flow-children="column"
        onCancelButton={onClose}
        onCancelActionDescription={t("Fermer", "Close")}
        {...({ retainFocus: true, childFocusDisabled: isSubModalOpen } as any)}
      >
        {/* Compact Top Strip */}
        <div className="bento-media-hub-topbar">
          <div className="bento-media-hub-heading">
            <span className="bento-media-hub-badge">SteamGridDB</span>
            <span className="bento-media-hub-title">{title}</span>
          </div>
        </div>

        {statusMsg && (
          <div className="bento-media-hub-status">{statusMsg}</div>
        )}

        {placement.kind === "app" && game ? (
          <div className="bento-media-hub-body">
            {/* Row 1: 1fr | 1fr | 2fr (Square, Grid vertical, Hero) */}
            <Focusable className="bento-media-hub-row-1" flow-children="row">
              {ROW_1_CARDS.map((card, idx) => renderMediaCard(card, idx === 0))}
            </Focusable>

            {/* Row 2: 1fr | 1fr (Logo, Icône) */}
            <Focusable className="bento-media-hub-row-2" flow-children="row">
              {ROW_2_CARDS.map((card) => renderMediaCard(card, false))}
            </Focusable>

            {/* Bottom 2-Column Utility Row */}
            <Focusable
              className="bento-media-hub-actions"
              flow-children="row"
            >
              <Focusable
                className="bento-media-hub-action-btn"
                noFocusRing={true}
                onActivate={() => void handleFillMissing()}
                onClick={() => void handleFillMissing()}
                onOKActionDescription={t(
                  "Compléter les médias manquants",
                  "Fill missing artwork"
                )}
              >
                {busyAction === "fill"
                  ? t("Complétion en cours...", "Filling...")
                  : t("Compléter les manquants", "Fill Missing")}
              </Focusable>

              <Focusable
                className="bento-media-hub-action-btn is-danger"
                noFocusRing={true}
                onActivate={() => void handleResetAll()}
                onClick={() => void handleResetAll()}
                onOKActionDescription={t(
                  "Réinitialiser tous les médias",
                  "Reset all artwork"
                )}
              >
                {busyAction === "reset"
                  ? t("Réinitialisation...", "Resetting...")
                  : t("Tout réinitialiser", "Reset All")}
              </Focusable>
            </Focusable>
          </div>
        ) : (
          <div className="bento-edit-nonapp-box">
            <Focusable
              {...({ navRef: firstNavRef, autoFocus: true } as any)}
              className="bento-media-hub-action-btn"
              noFocusRing={true}
              onActivate={() => {
                onClose();
                onStartMove(placement.id);
              }}
              onClick={() => {
                onClose();
                onStartMove(placement.id);
              }}
            >
              Déplacer sur la grille
            </Focusable>
          </div>
        )}
      </Focusable>
    </div>
  );
}

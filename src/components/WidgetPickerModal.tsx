import { useEffect, useRef } from "react";
import { Focusable } from "@decky/ui";
import {
  BentoWidgetType,
  CustomArtEntry,
  IisuThemeId,
  IisuTilePlacement,
} from "../services/settings";
import { IisuGameItem } from "../services/steamLibrary";
import { SteamUiSound, playSteamUiSound } from "../services/steamSystem";
import { useT } from "../services/i18n";
import { BentoWidgetContent } from "./BentoWidgetContent";

export interface WidgetDefinition {
  type: BentoWidgetType;
  title: string;
  description: string;
  defaultColSpan: number;
  defaultRowSpan: number;
}

export const WIDGET_CATALOG: WidgetDefinition[] = [
  {
    type: "recent",
    title: "Reprendre",
    description: "Dernier jeu lancé avec démarrage rapide.",
    defaultColSpan: 2,
    defaultRowSpan: 2,
  },
  {
    type: "achievements",
    title: "Succès Steam",
    description: "Badges récents et progression des succès.",
    defaultColSpan: 2,
    defaultRowSpan: 1,
  },
  {
    type: "clock",
    title: "Horloge & Date",
    description: "Heure et date du jour en grand format.",
    defaultColSpan: 2,
    defaultRowSpan: 1,
  },
  {
    type: "battery",
    title: "Batterie (Jauge)",
    description: "Anneau circulaire de charge en direct.",
    defaultColSpan: 1,
    defaultRowSpan: 1,
  },
  {
    type: "storage",
    title: "Système & Stockage",
    description: "Batterie et espace libre SSD / microSD.",
    defaultColSpan: 2,
    defaultRowSpan: 1,
  },
  {
    type: "calendar",
    title: "Calendrier",
    description: "Vue du mois avec jour actuel surligné.",
    defaultColSpan: 2,
    defaultRowSpan: 2,
  },
  {
    type: "stats",
    title: "Statistiques Steam",
    description: "Jeux installés, catalogue et heures totales.",
    defaultColSpan: 2,
    defaultRowSpan: 1,
  },
  {
    type: "mostplayed",
    title: "Top jeux joués",
    description: "Vos jeux les plus joués et leurs heures.",
    defaultColSpan: 2,
    defaultRowSpan: 2,
  },
  {
    type: "recent_strip",
    title: "Derniers jeux",
    description: "Bandeau de vos 4 dernières parties.",
    defaultColSpan: 3,
    defaultRowSpan: 1,
  },
  {
    type: "random",
    title: "Jeu au hasard",
    description: "Pioche un jeu installé de votre backlog.",
    defaultColSpan: 1,
    defaultRowSpan: 1,
  },
  {
    type: "downloads",
    title: "Téléchargements",
    description: "Raccourci direct vers les téléchargements.",
    defaultColSpan: 1,
    defaultRowSpan: 1,
  },
  {
    type: "image",
    title: "Image",
    description: "Affiche une image locale ou une URL sur la grille.",
    defaultColSpan: 2,
    defaultRowSpan: 2,
  },
  {
    type: "note",
    title: "Mémo rapide",
    description: "Note personnalisée ou liste de jeux à faire.",
    defaultColSpan: 1,
    defaultRowSpan: 1,
  },
];

interface WidgetPickerModalProps {
  isOpen: boolean;
  theme: IisuThemeId;
  allSoftware: IisuGameItem[];
  totalSelectedCount: number;
  customArtByAppId: Record<string, CustomArtEntry>;
  localGridArt: Record<string, CustomArtEntry>;
  onAddWidget: (def: WidgetDefinition) => void;
  onClose: () => void;
}

export function WidgetPickerModal({
  isOpen,
  theme,
  allSoftware,
  totalSelectedCount,
  customArtByAppId,
  localGridArt,
  onAddWidget,
  onClose,
}: WidgetPickerModalProps) {
  const t = useT();
  const firstNavRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      firstNavRef.current?.TakeFocus?.();
    }, 30);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="bento-overlay-backdrop is-center is-tight"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className="bento-widget-picker-v2"
        flow-children="column"
        onCancelButton={onClose}
        onCancelActionDescription={t("Fermer", "Close")}
        {...({ retainFocus: true } as any)}
      >
        <div className="bento-widget-picker-v2-head">
          <div className="bento-widget-picker-v2-title">
            {t("Ajouter un widget", "Add a Widget")}
          </div>
        </div>

        <div className="bento-widget-picker-v2-scroll">
          <Focusable
            className="bento-widget-v2-grid"
            flow-children="grid"
            noFocusRing={true}
          >
            {WIDGET_CATALOG.map((def, idx) => {
              // Build a synthetic live placement for rendering a true visual preview
              const previewPlacement: IisuTilePlacement = {
                id: `preview-widget-${def.type}`,
                kind: "widget",
                widgetType: def.type,
                widgetText:
                  def.type === "note"
                    ? "Finir Hollow Knight\nTester Silksong"
                    : "",
                page: 0,
                col: 0,
                row: 0,
                colSpan: def.defaultColSpan,
                rowSpan: def.defaultRowSpan,
              };

              return (
                <Focusable
                  key={def.type}
                  {...(idx === 0
                    ? ({ navRef: firstNavRef, autoFocus: true } as any)
                    : {})}
                  className="bento-widget-v2-card"
                  noFocusRing={true}
                  onActivate={() => {
                    playSteamUiSound(SteamUiSound.ToggleOn);
                    onAddWidget(def);
                    onClose();
                  }}
                  onClick={() => {
                    playSteamUiSound(SteamUiSound.ToggleOn);
                    onAddWidget(def);
                    onClose();
                  }}
                  onOKActionDescription={`Ajouter ${def.title}`}
                >
                  {/* Live Widget Visual Preview */}
                  <div
                    className={`bento-widget-v2-preview iisu-theme-${theme}`}
                    aria-hidden="true"
                  >
                    <div className="bento-widget-v2-preview-inner">
                      <BentoWidgetContent
                        placement={previewPlacement}
                        allSoftware={allSoftware}
                        totalSelectedCount={totalSelectedCount}
                        customArtByAppId={customArtByAppId}
                        localGridArt={localGridArt}
                        isPreview={true}
                      />
                    </div>
                  </div>

                  {/* Clean Info Strip */}
                  <div className="bento-widget-v2-meta">
                    <div className="bento-widget-v2-title-row">
                      <span className="bento-widget-v2-name">{def.title}</span>
                      <span className="bento-widget-v2-size">
                        {def.defaultColSpan}×{def.defaultRowSpan}
                      </span>
                    </div>
                    <div className="bento-widget-v2-desc">
                      {def.description}
                    </div>
                  </div>
                </Focusable>
              );
            })}
          </Focusable>
        </div>
      </Focusable>
    </div>
  );
}

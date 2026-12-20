import {
  ButtonItem,
  DropdownItem,
  Navigation,
  PanelSection,
  PanelSectionRow,
  SliderField,
  TextField,
  ToggleField,
} from "@decky/ui";
import { useSettings } from "../hooks/useSettings";
import { useLang, useT } from "../services/i18n";
import {
  applyMockupTemplate,
  getEffectivePageCount,
  sanitizeTiles,
} from "../services/layoutEngine";
import {
  AppLanguage,
  GridPresetId,
  IisuThemeId,
  getGridDims,
  settingsStore,
} from "../services/settings";

const LANGUAGE_OPTIONS: Array<{ data: AppLanguage; label: string }> = [
  { data: "fr", label: "Français" },
  { data: "en", label: "English" },
];

export function QuickAccessPanel() {
  const settings = useSettings();
  const lang = useLang();
  const t = useT();
  const allTiles = settings.tiles || [];
  const appCount = allTiles.filter((item) => item.kind === "app").length;
  const folderCount = allTiles.filter((item) => item.kind === "folder").length;
  const widgetCount = allTiles.filter((item) => item.kind === "widget").length;

  const themeOptions: Array<{ data: IisuThemeId; label: string }> = [
    {
      data: "bento-slate",
      label: t("Clair Maquette (Défaut)", "Light Bento (Default)"),
    },
    {
      data: "iisu-dark",
      label: t("Stiim Sombre (Cyan / Indigo)", "Stiim Dark (Cyan / Indigo)"),
    },
    {
      data: "wiiu-light",
      label: t("Wii U / 3DS Clair", "Wii U / 3DS Light"),
    },
    {
      data: "iisu-neon",
      label: t("Stiim Néon (Rose / Prune)", "Stiim Neon (Rose / Plum)"),
    },
  ];

  const gridOptions: Array<{ data: GridPresetId; label: string }> = [
    { data: "5x3", label: t("3 × 5 (5 colonnes)", "3 × 5 (5 columns)") },
    { data: "6x3", label: t("3 × 6 (6 colonnes)", "3 × 6 (6 columns)") },
  ];

  return (
    <>
      <PanelSection title={t("Langue / Language", "Language / Langue")}>
        <PanelSectionRow>
          <DropdownItem
            label={t("Langue de l'interface", "Interface Language")}
            rgOptions={LANGUAGE_OPTIONS}
            selectedOption={lang}
            onChange={(opt) =>
              void settingsStore.update({ language: opt.data as AppLanguage })
            }
          />
        </PanelSectionRow>
      </PanelSection>

      <PanelSection
        title={t("Activation Steam Big Picture", "Steam Big Picture Integration")}
      >
        <PanelSectionRow>
          <ToggleField
            label={t("Remplacer l'Accueil", "Replace Home Screen")}
            description={t(
              "Active votre interface personnalisée sur /library/home",
              "Enables your custom launcher on /library/home"
            )}
            checked={settings.replaceHome}
            onChange={(val) => settingsStore.update({ replaceHome: val })}
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <ToggleField
            label={t("Remplacer la Bibliothèque", "Replace Library")}
            description={t(
              "Active aussi l'interface personnalisée sur /library",
              "Also enables the custom interface on /library"
            )}
            checked={settings.replaceLibrary}
            onChange={(val) => settingsStore.update({ replaceLibrary: val })}
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <ButtonItem
            layout="below"
            onClick={() => {
              Navigation.CloseSideMenus?.();
              Navigation.Navigate(
                settings.replaceHome ? "/library/home" : "/iisu-grid"
              );
            }}
          >
            {t("Ouvrir l'interface", "Open Interface")}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      <PanelSection
        title={t(
          `Contenu (${appCount} app • ${folderCount} dossier • ${widgetCount} widget)`,
          `Content (${appCount} app • ${folderCount} folder • ${widgetCount} widget)`
        )}
      >
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={allTiles.length === 0}
            onClick={() => {
              const dims = getGridDims(settings.gridPreset);
              const arranged = applyMockupTemplate(
                sanitizeTiles(allTiles, dims.cols, dims.rows),
                dims.cols
              );
              const pages = getEffectivePageCount(arranged, 1);
              void settingsStore.saveLayout(arranged, pages);
            }}
          >
            {t("Appliquer la mosaïque modèle", "Apply Template Layout")} (
            {settings.gridPreset === "6x3" ? "3×6" : "3×5"})
          </ButtonItem>
        </PanelSectionRow>

        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={allTiles.length === 0}
            onClick={() => {
              void settingsStore.saveLayout([], 1);
            }}
          >
            {t("Vider l'écran personnalisé", "Clear Custom Screen")}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title="SteamGridDB">
        <PanelSectionRow>
          <TextField
            label={t("Clé API SteamGridDB", "SteamGridDB API Key")}
            description={t(
              "Optionnelle : les jaquettes locales SteamGridDB sont détectées automatiquement. Clé gratuite sur steamgriddb.com.",
              "Optional: local SteamGridDB artwork is detected automatically. Free key at steamgriddb.com."
            )}
            value={settings.sgdbApiKey || ""}
            bIsPassword={true}
            onChange={(e) =>
              void settingsStore.update({ sgdbApiKey: e.target.value })
            }
          />
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title={t("Apparence", "Appearance")}>
        <PanelSectionRow>
          <DropdownItem
            label={t("Thème visuel", "Visual Theme")}
            rgOptions={themeOptions}
            selectedOption={settings.theme}
            onChange={(opt) =>
              settingsStore.update({ theme: opt.data as IisuThemeId })
            }
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <DropdownItem
            label={t("Format de grille", "Grid Format")}
            rgOptions={gridOptions}
            selectedOption={settings.gridPreset === "6x3" ? "6x3" : "5x3"}
            onChange={(opt) => {
              const preset = opt.data as GridPresetId;
              const dims = getGridDims(preset);
              const clamped = sanitizeTiles(allTiles, dims.cols, dims.rows);
              const pages = getEffectivePageCount(clamped, settings.pageCount);
              void settingsStore.update({
                gridPreset: preset,
                tiles: clamped,
                pageCount: pages,
              });
            }}
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <SliderField
            label={t("Arrondi des icônes", "Tile Corner Radius")}
            description={`${settings.tileRadius} px`}
            value={settings.tileRadius}
            min={0}
            max={28}
            step={2}
            showValue={false}
            onChange={(val) => settingsStore.update({ tileRadius: val })}
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <ToggleField
            label={t("Bordures des icônes & widgets", "Tile & Widget Borders")}
            description={t(
              "Ajoute un contour visible autour de chaque tuile, dossier et widget",
              "Adds a visible border around every tile, folder, and widget"
            )}
            checked={settings.showTileBorders}
            onChange={(val) => settingsStore.update({ showTileBorders: val })}
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <SliderField
            label={t("Marge haute (barre SteamOS)", "Top Safe Margin (SteamOS Bar)")}
            description={`${settings.topSafeArea} px`}
            value={settings.topSafeArea}
            min={0}
            max={80}
            step={2}
            showValue={false}
            onChange={(val) => settingsStore.update({ topSafeArea: val })}
          />
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title={t("Animations & Affichage", "Animations & Display")}>
        <PanelSectionRow>
          <ToggleField
            label={t("Cadre lumineux autour du focus", "Glowing Focus Ring")}
            description={t(
              "Halo lumineux fluide autour de la tuile sélectionnée",
              "Smooth animated glow ring around the focused tile"
            )}
            checked={settings.enableGlowRing}
            onChange={(val) => settingsStore.update({ enableGlowRing: val })}
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <ToggleField
            label={t("Animations & transitions", "Animations & Transitions")}
            description={t(
              "Effet cascade et glissement entre pages",
              "Cascade effects and smooth page sliding"
            )}
            checked={settings.enableAnimations}
            onChange={(val) => settingsStore.update({ enableAnimations: val })}
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <ToggleField
            label={t("Toujours afficher les titres", "Always Show Titles")}
            description={t(
              "Affiche le nom en bas de chaque icône même sans focus",
              "Displays the title at the bottom of each tile even when unfocused"
            )}
            checked={settings.showGameTitlesOnTiles}
            onChange={(val) =>
              settingsStore.update({ showGameTitlesOnTiles: val })
            }
          />
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title="Maintenance">
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            onClick={() => {
              void settingsStore.reset();
            }}
          >
            {t("Réinitialiser les paramètres", "Reset All Settings")}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
}

import { useEffect, useRef } from "react";
import { Focusable, GamepadButton, GamepadEvent } from "@decky/ui";
import { useT } from "../services/i18n";

export interface EmptySlotTarget {
  page: number;
  col: number;
  row: number;
}

interface EmptySlotMenuModalProps {
  target: EmptySlotTarget | null;
  onAddGame: (target: EmptySlotTarget) => void;
  onAddFolder: (target: EmptySlotTarget) => void;
  onAddWidget: (target: EmptySlotTarget) => void;
  onClose: () => void;
}

export function EmptySlotMenuModal({
  target,
  onAddGame,
  onAddFolder,
  onAddWidget,
  onClose,
}: EmptySlotMenuModalProps) {
  const t = useT();
  const firstNavRef = useRef<any>(null);

  useEffect(() => {
    if (!target) return;
    const t = window.setTimeout(() => {
      firstNavRef.current?.TakeFocus?.();
    }, 25);
    return () => window.clearTimeout(t);
  }, [target?.page, target?.col, target?.row]);

  if (!target) return null;

  return (
    <div
      className="bento-overlay-backdrop is-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className="bento-slot-add-modal"
        flow-children="column"
        onCancelButton={onClose}
        onCancelActionDescription={t("Fermer", "Close")}
        onMenuButton={onClose}
        onButtonDown={(evt: GamepadEvent): boolean => {
          if (
            evt?.detail?.button === GamepadButton.START &&
            !evt?.detail?.is_repeat
          ) {
            onClose();
            return true;
          }
          return false;
        }}
        {...({ retainFocus: true } as any)}
      >
        <div className="bento-slot-add-head">
          <span className="bento-slot-add-title">
            {t("Ajouter ici", "Add Here")}
          </span>
          <span className="bento-slot-add-meta">
            {t("Case", "Slot")} ({target.col + 1}, {target.row + 1})
          </span>
        </div>

        <Focusable className="bento-slot-add-list" flow-children="column">
          <Focusable
            {...({ navRef: firstNavRef, autoFocus: true } as any)}
            className="bento-settings-row"
            noFocusRing={true}
            onActivate={() => {
              onClose();
              onAddGame(target);
            }}
            onClick={() => {
              onClose();
              onAddGame(target);
            }}
          >
            <span className="bento-settings-row-label">
              {t("Ajouter un jeu / logiciel", "Add a Game / App")}
            </span>
            <span className="bento-settings-row-val">
              {t("Bibliothèque ›", "Library ›")}
            </span>
          </Focusable>

          <Focusable
            className="bento-settings-row"
            noFocusRing={true}
            onActivate={() => {
              onClose();
              onAddFolder(target);
            }}
            onClick={() => {
              onClose();
              onAddFolder(target);
            }}
          >
            <span className="bento-settings-row-label">
              {t("Ajouter un dossier", "Add a Folder")}
            </span>
            <span className="bento-settings-row-val">
              {t("+ Dossier ›", "+ Folder ›")}
            </span>
          </Focusable>

          <Focusable
            className="bento-settings-row"
            noFocusRing={true}
            onActivate={() => {
              onClose();
              onAddWidget(target);
            }}
            onClick={() => {
              onClose();
              onAddWidget(target);
            }}
          >
            <span className="bento-settings-row-label">
              {t("Ajouter un widget", "Add a Widget")}
            </span>
            <span className="bento-settings-row-val">+ Widget ›</span>
          </Focusable>
        </Focusable>
      </Focusable>
    </div>
  );
}

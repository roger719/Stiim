import { useEffect, useRef, useState } from "react";
import { call } from "@decky/api";
import { Focusable } from "@decky/ui";
import { SteamUiSound, playSteamUiSound } from "../services/steamSystem";
import { SteamTextInput } from "./SteamTextInput";

interface LocalImageItem {
  path: string;
  name: string;
  source: string;
  mtime: number;
}

interface ImageWidgetModalProps {
  isOpen: boolean;
  currentValue: string;
  onSelectImage: (imageUrl: string) => void;
  onClose: () => void;
}

export function ImageWidgetModal({
  isOpen,
  currentValue,
  onSelectImage,
  onClose,
}: ImageWidgetModalProps) {
  const firstNavRef = useRef<any>(null);
  const [urlDraft, setUrlDraft] = useState("");
  const [localImages, setLocalImages] = useState<LocalImageItem[]>([]);
  const [thumbCache, setThumbCache] = useState<Record<string, string>>({});
  const [loadingList, setLoadingList] = useState(false);
  const [applyingPath, setApplyingPath] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setApplyingPath(null);
    setUrlDraft(
      currentValue && !currentValue.startsWith("data:") ? currentValue : ""
    );

    let cancelled = false;
    setLoadingList(true);

    void call<[], { ok?: boolean; items?: LocalImageItem[] }>(
      "list_local_images"
    )
      .then(async (res) => {
        if (cancelled) return;
        const items = Array.isArray(res?.items) ? res.items : [];
        setLocalImages(items);
        setLoadingList(false);

        // Load thumbnail data URLs in small batches so CEF stays snappy
        const previewItems = items.slice(0, 24);
        const batchSize = 4;
        for (let i = 0; i < previewItems.length; i += batchSize) {
          if (cancelled) return;
          const batch = previewItems.slice(i, i + batchSize);
          const results = await Promise.all(
            batch.map(async (item) => {
              try {
                const r = await call<
                  [string],
                  { ok?: boolean; dataUrl?: string }
                >("read_local_image_data_url", item.path);
                return r?.ok && r.dataUrl
                  ? ([item.path, r.dataUrl] as const)
                  : null;
              } catch {
                return null;
              }
            })
          );
          if (cancelled) return;
          const updates: Record<string, string> = {};
          for (const entry of results) {
            if (entry) updates[entry[0]] = entry[1];
          }
          if (Object.keys(updates).length > 0) {
            setThumbCache((prev) => ({ ...prev, ...updates }));
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLocalImages([]);
          setLoadingList(false);
        }
      });

    const t = window.setTimeout(() => {
      firstNavRef.current?.TakeFocus?.();
    }, 35);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [isOpen, currentValue]);

  if (!isOpen) return null;

  const handleApplyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      playSteamUiSound(SteamUiSound.FailedNav);
      setErrorMsg("Entrez une URL d'image valide (https://...).");
      return;
    }
    playSteamUiSound(SteamUiSound.ToggleOn);
    onSelectImage(trimmed);
    onClose();
  };

  const handlePickLocal = async (item: LocalImageItem) => {
    if (applyingPath) return;
    setErrorMsg(null);
    const cached = thumbCache[item.path];
    if (cached) {
      playSteamUiSound(SteamUiSound.ToggleOn);
      onSelectImage(cached);
      onClose();
      return;
    }

    setApplyingPath(item.path);
    try {
      const res = await call<
        [string],
        { ok?: boolean; dataUrl?: string; error?: string }
      >("read_local_image_data_url", item.path);
      if (res?.ok && res.dataUrl) {
        setThumbCache((prev) => ({ ...prev, [item.path]: res.dataUrl! }));
        playSteamUiSound(SteamUiSound.ToggleOn);
        onSelectImage(res.dataUrl);
        onClose();
      } else {
        playSteamUiSound(SteamUiSound.FailedNav);
        setErrorMsg(res?.error || "Impossible de charger cette image.");
      }
    } catch {
      playSteamUiSound(SteamUiSound.FailedNav);
      setErrorMsg("Erreur lors du chargement de l'image.");
    } finally {
      setApplyingPath(null);
    }
  };

  const handleClearImage = () => {
    playSteamUiSound(SteamUiSound.ToggleOff);
    onSelectImage("");
    onClose();
  };

  return (
    <div
      className="bento-overlay-backdrop is-center is-tight"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Focusable
        className="bento-image-modal"
        flow-children="column"
        onCancelButton={onClose}
        onCancelActionDescription="Fermer"
        {...({ retainFocus: true } as any)}
      >
        <div className="bento-image-modal-head">
          <div className="bento-image-modal-title">Choisir une image</div>
          {currentValue && (
            <Focusable
              className="bento-image-clear-btn"
              noFocusRing={true}
              onActivate={handleClearImage}
              onClick={handleClearImage}
              onOKActionDescription="Retirer l'image"
            >
              Retirer l&apos;image
            </Focusable>
          )}
        </div>

        {/* Direct URL input row */}
        <Focusable className="bento-image-url-row" flow-children="row">
          <SteamTextInput
            placeholder="Coller une URL d'image (https://...)"
            value={urlDraft}
            onChange={(val) => {
              setUrlDraft(val);
              if (errorMsg) setErrorMsg(null);
            }}
            onEnter={handleApplyUrl}
          />
          <Focusable
            {...(localImages.length === 0
              ? ({ navRef: firstNavRef, autoFocus: true } as any)
              : {})}
            className="bento-image-apply-btn"
            noFocusRing={true}
            onActivate={handleApplyUrl}
            onClick={handleApplyUrl}
            onOKActionDescription="Appliquer l'URL"
          >
            Appliquer
          </Focusable>
        </Focusable>

        {errorMsg && <div className="bento-image-error">{errorMsg}</div>}

        <div className="bento-image-section-label">
          Images locales (Images, Téléchargements, Bureau, Captures Steam)
        </div>

        <div className="bento-image-scroll">
          {loadingList ? (
            <div className="bento-picker-empty">
              Recherche des images locales...
            </div>
          ) : localImages.length === 0 ? (
            <div className="bento-picker-empty">
              Aucune image trouvée dans Images, Téléchargements, Bureau ou
              Captures Steam. Vous pouvez aussi coller une URL ci-dessus.
            </div>
          ) : (
            <Focusable
              className="bento-image-grid"
              flow-children="grid"
              noFocusRing={true}
            >
              {localImages.map((item, idx) => {
                const preview = thumbCache[item.path];
                const isBusy = applyingPath === item.path;
                return (
                  <Focusable
                    key={item.path}
                    {...(idx === 0
                      ? ({ navRef: firstNavRef, autoFocus: true } as any)
                      : {})}
                    className="bento-image-card"
                    noFocusRing={true}
                    onActivate={() => void handlePickLocal(item)}
                    onClick={() => void handlePickLocal(item)}
                    onOKActionDescription="Utiliser cette image"
                  >
                    {preview ? (
                      <img
                        src={preview}
                        alt={item.name}
                        className="bento-image-card-img"
                        draggable={false}
                      />
                    ) : (
                      <div className="bento-image-card-placeholder">
                        <span>{item.source}</span>
                      </div>
                    )}

                    <div className="bento-image-card-scrim">
                      <span className="bento-image-card-name">{item.name}</span>
                      <span className="bento-image-card-src">{item.source}</span>
                    </div>

                    {isBusy && (
                      <div className="bento-sgdb-applying">Chargement...</div>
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

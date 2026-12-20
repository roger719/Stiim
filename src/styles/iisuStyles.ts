const STYLE_ELEMENT_ID = "decky-iisu-injected-styles";
const injectedDocs = new Set<Document>();

export const IISU_CSS = `
/* ==========================================================================
   decky-iisu — Full-Screen Balanced 5x3 Bento Interface (Apps, Folders, Widgets, SteamGridDB)
   Responsive for Steam Deck (826x517 CSS px @ 1.55 DPR) and 1080p/4K Big Picture
   ========================================================================== */

@keyframes iisu-ring-spin {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

@keyframes iisu-domino-in {
  0% {
    opacity: 0;
    transform: translateY(10px) scale(0.94);
  }
  70% {
    opacity: 1;
    transform: translateY(-1px) scale(1.01);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes iisu-page-slide-next {
  0% {
    opacity: 0.28;
    transform: translateX(28px) scale(0.985);
  }
  100% {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

@keyframes iisu-page-slide-prev {
  0% {
    opacity: 0.28;
    transform: translateX(-28px) scale(0.985);
  }
  100% {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

@keyframes iisu-pulse-dot {
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.35);
    opacity: 0.65;
  }
}

@keyframes bento-drawer-in {
  from {
    opacity: 0;
    transform: translateX(-24px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes bento-modal-in {
  from {
    opacity: 0;
    transform: scale(0.96) translateY(6px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes bento-wiggle-even {
  0%, 100% {
    transform: rotate(-1.05deg);
  }
  50% {
    transform: rotate(1.05deg);
  }
}

@keyframes bento-wiggle-odd {
  0%, 100% {
    transform: rotate(1.05deg);
  }
  50% {
    transform: rotate(-1.05deg);
  }
}

/* ==========================================================================
   Default Theme: Bento Slate
   ========================================================================== */
.iisu-root {
  --iisu-bg: linear-gradient(180deg, #d3dce5 0%, #c8d3df 100%);
  --iisu-surface: #a4a8ad;
  --iisu-surface-border: rgba(255, 255, 255, 0.34);
  --iisu-text: #162230;
  --iisu-text-muted: rgba(22, 34, 48, 0.68);
  --bento-edge-bg: rgba(154, 157, 161, 0.88);
  --bento-edge-border: rgba(255, 255, 255, 0.28);
  --bento-hamburger-color: #0b0e12;
  --bento-slot-bg: rgba(120, 134, 150, 0.14);
  --bento-slot-border: rgba(74, 92, 112, 0.32);
  --bento-panel-bg: rgba(244, 248, 252, 0.97);
  --bento-panel-surface: rgba(214, 224, 235, 0.72);
  --bento-panel-border: rgba(30, 50, 74, 0.16);
  --bento-widget-bg: rgba(246, 250, 255, 0.88);
  --bento-accent: #2596f3;
  --bento-accent-text: #ffffff;
  --iisu-tile-shadow: 0 5px 14px rgba(25, 42, 62, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.32);
  --iisu-ring-gradient: conic-gradient(
    from 0deg,
    #38e8ff 0deg,
    #3b82f6 90deg,
    #8b5cf6 185deg,
    #c084fc 270deg,
    #38e8ff 360deg
  );
  --iisu-glow-color: rgba(99, 102, 241, 0.56);
  --iisu-dot-inactive: rgba(122, 132, 144, 0.54);
  --iisu-dot-active: #5a6674;
  --bento-tile-border-strong: rgba(255, 255, 255, 0.82);
  --bento-focus-shadow: 0 0 0 1.5px rgba(15, 23, 42, 0.42), 0 10px 26px rgba(15, 23, 42, 0.24);
  --iisu-radius: 12px;
  --iisu-top-safe: 40px;
  --iisu-bottom-safe: 40px;
  --iisu-cols: 5;
  --iisu-rows: 3;
  --bento-gap: clamp(9px, 1.35vmin, 16px);
  --bento-cell: min(
    calc((100vh - var(--iisu-top-safe) - var(--iisu-bottom-safe) - clamp(46px, 8vh, 72px) - (var(--iisu-rows, 3) - 1) * var(--bento-gap)) / var(--iisu-rows, 3)),
    calc((100vw - clamp(44px, 5vw, 96px) - (var(--iisu-cols, 5) - 1) * var(--bento-gap)) / var(--iisu-cols, 5))
  );

  position: relative;
  width: 100%;
  height: 100%;
  max-height: 100vh;
  padding-top: var(--iisu-top-safe);
  padding-bottom: var(--iisu-bottom-safe);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  color: var(--iisu-text);
  background: var(--iisu-bg);
  font-family: "Motiva Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  user-select: none;
  z-index: 2;
}

/* Theme: iiSU Dark */
.iisu-root.iisu-theme-iisu-dark {
  --iisu-bg: radial-gradient(circle at 22% 0%, #1c2c58 0%, #0d1429 52%, #080c19 100%);
  --iisu-surface: rgba(24, 36, 68, 0.92);
  --iisu-surface-border: rgba(148, 188, 255, 0.22);
  --iisu-text: #f3f7ff;
  --iisu-text-muted: rgba(206, 220, 248, 0.74);
  --bento-edge-bg: rgba(22, 34, 66, 0.88);
  --bento-edge-border: rgba(148, 188, 255, 0.24);
  --bento-hamburger-color: #f3f7ff;
  --bento-slot-bg: rgba(255, 255, 255, 0.045);
  --bento-slot-border: rgba(148, 188, 255, 0.24);
  --bento-panel-bg: rgba(14, 21, 43, 0.97);
  --bento-panel-surface: rgba(30, 44, 82, 0.76);
  --bento-panel-border: rgba(148, 188, 255, 0.22);
  --bento-widget-bg: rgba(22, 33, 64, 0.9);
  --bento-accent: #38e8ff;
  --bento-accent-text: #061221;
  --iisu-tile-shadow: 0 8px 20px rgba(0, 0, 0, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.18);
  --iisu-ring-gradient: conic-gradient(
    from 0deg,
    #38e8ff 0deg,
    #3b82f6 90deg,
    #8b5cf6 185deg,
    #c084fc 270deg,
    #38e8ff 360deg
  );
  --iisu-glow-color: rgba(99, 102, 241, 0.56);
  --iisu-dot-inactive: rgba(255, 255, 255, 0.26);
  --iisu-dot-active: #38e8ff;
  --bento-tile-border-strong: rgba(186, 214, 255, 0.52);
  --bento-focus-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.55), 0 12px 28px rgba(0, 0, 0, 0.48);
}

/* Theme: Wii U Light */
.iisu-root.iisu-theme-wiiu-light {
  --iisu-bg: radial-gradient(circle at 50% -10%, #ffffff 0%, #eaf3fc 52%, #dae8f7 100%);
  --iisu-surface: rgba(255, 255, 255, 0.9);
  --iisu-surface-border: rgba(115, 162, 214, 0.36);
  --iisu-text: #15253c;
  --iisu-text-muted: rgba(30, 54, 88, 0.7);
  --bento-edge-bg: rgba(255, 255, 255, 0.88);
  --bento-edge-border: rgba(115, 162, 214, 0.36);
  --bento-hamburger-color: #15253c;
  --bento-slot-bg: rgba(255, 255, 255, 0.56);
  --bento-slot-border: rgba(115, 162, 214, 0.42);
  --bento-panel-bg: rgba(250, 253, 255, 0.97);
  --bento-panel-surface: rgba(226, 239, 252, 0.84);
  --bento-panel-border: rgba(115, 162, 214, 0.34);
  --bento-widget-bg: rgba(255, 255, 255, 0.92);
  --bento-accent: #00a8f0;
  --bento-accent-text: #ffffff;
  --iisu-tile-shadow: 0 7px 18px rgba(34, 72, 122, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.92);
  --iisu-ring-gradient: conic-gradient(
    from 0deg,
    #38e8ff 0deg,
    #3b82f6 90deg,
    #8b5cf6 185deg,
    #c084fc 270deg,
    #38e8ff 360deg
  );
  --iisu-glow-color: rgba(99, 102, 241, 0.56);
  --iisu-dot-inactive: rgba(21, 37, 60, 0.22);
  --iisu-dot-active: #00a8f0;
  --bento-tile-border-strong: rgba(84, 142, 204, 0.68);
  --bento-focus-shadow: 0 0 0 1.5px rgba(21, 37, 60, 0.42), 0 10px 26px rgba(21, 37, 60, 0.22);
}

/* Theme: iiSU Neon (Refined Dark Plum & Soft Rose — no loud pink outlines) */
.iisu-root.iisu-theme-iisu-neon {
  --iisu-bg: radial-gradient(circle at 80% 0%, #26143b 0%, #100c1e 55%, #090812 100%);
  --iisu-surface: rgba(25, 19, 42, 0.92);
  --iisu-surface-border: rgba(226, 214, 245, 0.14);
  --iisu-text: #f7f4fc;
  --iisu-text-muted: rgba(212, 200, 232, 0.72);
  --bento-edge-bg: rgba(24, 18, 40, 0.9);
  --bento-edge-border: rgba(226, 214, 245, 0.16);
  --bento-hamburger-color: #f7f4fc;
  --bento-slot-bg: rgba(255, 255, 255, 0.04);
  --bento-slot-border: rgba(226, 214, 245, 0.18);
  --bento-panel-bg: rgba(17, 14, 28, 0.97);
  --bento-panel-surface: rgba(34, 28, 52, 0.78);
  --bento-panel-border: rgba(226, 214, 245, 0.15);
  --bento-widget-bg: rgba(24, 19, 40, 0.92);
  --bento-accent: #d94b8c;
  --bento-accent-text: #ffffff;
  --iisu-tile-shadow: 0 10px 24px rgba(0, 0, 0, 0.54), inset 0 1px 0 rgba(255, 255, 255, 0.14);
  --iisu-ring-gradient: conic-gradient(
    from 0deg,
    #38e8ff 0deg,
    #3b82f6 90deg,
    #8b5cf6 185deg,
    #c084fc 270deg,
    #38e8ff 360deg
  );
  --iisu-glow-color: rgba(99, 102, 241, 0.52);
  --iisu-dot-inactive: rgba(255, 255, 255, 0.24);
  --iisu-dot-active: #d94b8c;
  --bento-tile-border-strong: rgba(226, 214, 245, 0.34);
  --bento-focus-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.55), 0 12px 28px rgba(0, 0, 0, 0.52);
}

.iisu-ambient-glow {
  position: absolute;
  top: -90px;
  left: 50%;
  width: 60vw;
  height: 40vh;
  transform: translateX(-50%);
  border-radius: 50%;
  filter: blur(84px);
  opacity: 0.14;
  pointer-events: none;
  transition: background 400ms ease;
  z-index: 0;
}

.iisu-theme-iisu-dark .iisu-ambient-glow,
.iisu-theme-iisu-neon .iisu-ambient-glow {
  opacity: 0.24;
}

/* ==========================================================================
   Compact Top Row: Left Hamburger Tab + Optional Edit Toolbar
   (SteamOS native status bar remains visible at the very top)
   ========================================================================== */
.bento-topbar {
  position: relative;
  z-index: 8;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
  padding: 6px 16px 2px 0;
  box-sizing: border-box;
  flex-shrink: 0;
}

.bento-edge-tab {
  display: inline-flex;
  align-items: center;
  height: 32px;
  background: var(--bento-edge-bg);
  border: 1px solid var(--bento-edge-border);
  backdrop-filter: blur(12px);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.12);
  box-sizing: border-box;
  flex-shrink: 0;
}

.bento-edge-tab.is-left {
  border-left: none;
  border-radius: 0 18px 18px 0;
  padding: 0 18px 0 16px;
  cursor: pointer;
  transition: transform 150ms ease, box-shadow 150ms ease;
}

.bento-edge-tab.is-left.gpfocus,
.bento-edge-tab.is-left:focus-visible,
.bento-edge-tab.is-left:hover {
  transform: translateX(3px);
  box-shadow: 0 0 0 2.5px var(--bento-accent), 0 6px 16px rgba(0, 0, 0, 0.18);
  outline: none;
}

.bento-hamburger-icon {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 22px;
  height: 15px;
}

.bento-hamburger-line {
  display: block;
  width: 100%;
  height: 2.8px;
  border-radius: 999px;
  background: var(--bento-hamburger-color);
}

/* Prevent SteamOS header & all its buttons from intercepting clicks while Edit Mode top bar is open */
.decky-iisu-header-blocked,
.decky-iisu-header-blocked *,
.decky-iisu-edit-active #header,
.decky-iisu-edit-active #header *,
.decky-iisu-edit-active [class*="header_Header_"],
.decky-iisu-edit-active [class*="header_Header_"] *,
.decky-iisu-edit-active [class*="header_HeaderItem_"],
.decky-iisu-edit-active [class*="header_HeaderItem_"] *,
.decky-iisu-edit-active [class*="header_HeaderBar_"],
.decky-iisu-edit-active [class*="header_HeaderBar_"] * {
  pointer-events: none !important;
  visibility: hidden !important;
}

/* Make SteamOS native header icons & clock dark and legible on light themes (bento-slate / wiiu-light) */
.decky-iisu-light-header-el,
.decky-iisu-light-header-el span,
.decky-iisu-light-header-el div,
.decky-iisu-light-header-el p,
.decky-iisu-light-header-el a,
.decky-iisu-light-header-el button,
.decky-iisu-light-header #header,
.decky-iisu-light-header #header span,
.decky-iisu-light-header #header div,
.decky-iisu-light-header #header button,
.decky-iisu-light-header [class*="header_Header_"],
.decky-iisu-light-header [class*="header_Header_"] span,
.decky-iisu-light-header [class*="header_Header_"] div,
.decky-iisu-light-header [class*="header_HeaderBar_"],
.decky-iisu-light-header [class*="header_HeaderBar_"] span,
.decky-iisu-light-header [class*="header_HeaderBar_"] div,
.decky-iisu-light-header [class*="header_HeaderItem_"],
.decky-iisu-light-header [class*="header_HeaderItem_"] span,
.decky-iisu-light-header [class*="header_HeaderItem_"] div {
  color: #142030 !important;
}

.decky-iisu-light-header-el svg,
.decky-iisu-light-header #header svg,
.decky-iisu-light-header [class*="header_Header_"] svg,
.decky-iisu-light-header [class*="header_HeaderBar_"] svg,
.decky-iisu-light-header [class*="header_HeaderItem_"] svg {
  color: #142030 !important;
  filter: brightness(0.12) saturate(0) !important;
}

/* Keep battery charge color visible while darkening its shell/outline */
.decky-iisu-light-header-el [class*="Battery"] svg,
.decky-iisu-light-header-el [class*="battery"] svg,
.decky-iisu-light-header #header [class*="Battery"] svg,
.decky-iisu-light-header #header [class*="battery"] svg,
.decky-iisu-light-header [class*="header_Header_"] [class*="Battery"] svg,
.decky-iisu-light-header [class*="header_Header_"] [class*="battery"] svg,
.decky-iisu-light-header [class*="header_HeaderBar_"] [class*="Battery"] svg,
.decky-iisu-light-header [class*="header_HeaderBar_"] [class*="battery"] svg {
  color: #142030 !important;
  filter: contrast(1.22) drop-shadow(0 0 1px rgba(20, 32, 48, 0.85)) !important;
}

.decky-iisu-light-header-el [class*="Battery"] svg [fill="currentColor"],
.decky-iisu-light-header-el [class*="Battery"] svg [fill="#fff"],
.decky-iisu-light-header-el [class*="Battery"] svg [fill="#ffffff"],
.decky-iisu-light-header-el [class*="Battery"] svg [fill="#FFFFFF"],
.decky-iisu-light-header-el [class*="Battery"] svg [fill="white"],
.decky-iisu-light-header #header [class*="Battery"] svg [fill="currentColor"],
.decky-iisu-light-header #header [class*="Battery"] svg [fill="#fff"],
.decky-iisu-light-header #header [class*="Battery"] svg [fill="#ffffff"],
.decky-iisu-light-header #header [class*="Battery"] svg [fill="#FFFFFF"],
.decky-iisu-light-header #header [class*="Battery"] svg [fill="white"] {
  fill: #142030 !important;
}

.decky-iisu-light-header-el [class*="Battery"] svg [stroke="currentColor"],
.decky-iisu-light-header-el [class*="Battery"] svg [stroke="#fff"],
.decky-iisu-light-header-el [class*="Battery"] svg [stroke="#ffffff"],
.decky-iisu-light-header-el [class*="Battery"] svg [stroke="#FFFFFF"],
.decky-iisu-light-header-el [class*="Battery"] svg [stroke="white"],
.decky-iisu-light-header #header [class*="Battery"] svg [stroke="currentColor"],
.decky-iisu-light-header #header [class*="Battery"] svg [stroke="#fff"],
.decky-iisu-light-header #header [class*="Battery"] svg [stroke="#ffffff"],
.decky-iisu-light-header #header [class*="Battery"] svg [stroke="#FFFFFF"],
.decky-iisu-light-header #header [class*="Battery"] svg [stroke="white"] {
  stroke: #142030 !important;
}

/* Preserve full color on Steam profile avatar & avatar frame images */
.decky-iisu-light-header-el img,
.decky-iisu-light-header #header img,
.decky-iisu-light-header [class*="header_Header_"] img {
  filter: none !important;
}

/* Full-Width Edit Bar displayed cleanly over the SteamOS top header */
.bento-floating-edit-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: max(var(--iisu-top-safe, 40px), 44px);
  z-index: 12000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 14px;
  box-sizing: border-box;
  background: rgba(154, 158, 164, 0.94);
  border-bottom: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

.iisu-theme-iisu-dark .bento-floating-edit-bar,
.iisu-theme-iisu-neon .bento-floating-edit-bar {
  background: rgba(20, 24, 34, 0.96);
  border-bottom-color: rgba(255, 255, 255, 0.12);
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45);
}

.bento-edit-bar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bento-edit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 30px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 700;
  color: #161a20;
  background: rgba(124, 126, 130, 0.72);
  border: 1.5px solid rgba(255, 255, 255, 0.16);
  cursor: pointer;
  white-space: nowrap;
  box-sizing: border-box;
  transition: transform 140ms ease, background 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.iisu-theme-iisu-dark .bento-edit-btn,
.iisu-theme-iisu-neon .bento-edit-btn {
  color: #f1f5f9;
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.14);
}

.bento-edit-btn.is-done {
  min-width: 96px;
}

.bento-edit-btn.gpfocus,
.bento-edit-btn:focus-visible,
.bento-edit-btn:hover {
  transform: scale(1.035);
  background: #ffffff;
  color: #10141c;
  border-color: #ffffff;
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.45), 0 4px 14px rgba(0, 0, 0, 0.3);
  outline: none;
}

/* ==========================================================================
   Full-Screen Balanced 5x3 Bento Grid Stage
   ========================================================================== */
.bento-stage {
  position: relative;
  z-index: 2;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow-x: clip;
  overflow-y: visible;
}

.bento-carousel-viewport {
  position: relative;
  width: 100%;
  height: 100%;
  overflow-x: clip;
  overflow-y: visible;
}

.bento-carousel-track {
  display: flex;
  flex-direction: row;
  width: 100%;
  height: 100%;
  will-change: transform;
}

.bento-carousel-slide {
  flex: 0 0 100%;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 28px 14px 28px;
  box-sizing: border-box;
  overflow: visible;
}

.bento-grid-container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 16px 28px 14px 28px;
  box-sizing: border-box;
}

.bento-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--iisu-cols, 5), var(--bento-cell));
  grid-template-rows: repeat(var(--iisu-rows, 3), var(--bento-cell));
  gap: var(--bento-gap);
  align-items: stretch;
  justify-items: stretch;
}

/* Edit Mode Background 5x3 Grid Cells */
.bento-grid-slot {
  border-radius: var(--iisu-radius);
  background: var(--bento-slot-bg);
  border: 1.5px dashed var(--bento-slot-border);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 1;
  transition: background 150ms ease, border-color 150ms ease, transform 150ms ease;
}

.bento-grid-slot.is-occupied {
  pointer-events: none;
  opacity: 0.2;
}

.bento-grid-slot:not(.is-occupied):hover {
  background: rgba(56, 182, 255, 0.16);
  border-color: var(--bento-accent);
  transform: scale(0.985);
}

.bento-grid-slot-plus {
  font-size: 22px;
  font-weight: 700;
  color: var(--iisu-text-muted);
  opacity: 0.6;
}

/* Live Drag / Resize Snap Ghost Preview */
.bento-drop-preview {
  z-index: 4;
  border-radius: var(--iisu-radius);
  background: rgba(56, 182, 255, 0.22);
  border: 2.5px dashed var(--bento-accent);
  box-shadow: 0 0 20px var(--iisu-glow-color);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.bento-drop-preview-label {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  font-size: 12px;
  font-weight: 800;
}

/* Empty Initial Canvas */
.bento-empty-canvas {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bento-silhouette-grid {
  opacity: 0.4;
  pointer-events: none;
}

.bento-silhouette-tile {
  border-radius: var(--iisu-radius);
  background: var(--iisu-surface);
  border: 1.5px dashed var(--bento-slot-border);
}

.bento-empty-card {
  position: absolute;
  z-index: 4;
  max-width: 420px;
  padding: 20px 26px;
  border-radius: 22px;
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(16px);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
}

.bento-empty-page-notice {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.bento-empty-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--iisu-text);
}

.bento-empty-sub {
  font-size: 12px;
  line-height: 1.4;
  color: var(--iisu-text-muted);
}

.bento-empty-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}

.bento-empty-cta {
  padding: 9px 16px;
  border-radius: 999px;
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  font-size: 12.5px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 6px 16px var(--iisu-glow-color);
  transition: transform 160ms cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 160ms ease;
}

.bento-empty-cta.is-secondary {
  background: var(--bento-panel-surface);
  color: var(--iisu-text);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: none;
}

.bento-empty-cta.gpfocus,
.bento-empty-cta:focus-visible,
.bento-empty-cta:hover {
  transform: scale(1.06);
  box-shadow: 0 0 0 2.5px var(--bento-accent), 0 8px 20px var(--iisu-glow-color);
  outline: none;
}

/* ==========================================================================
   Individual Bento Tiles & Fixed Seamless Highlight Effect
   ========================================================================== */
.bento-tile-cell {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  z-index: 2;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

/* Focused tile must rise above its neighbours (each cell is its own stacking context) */
.bento-tile-cell:focus-within {
  z-index: 20;
}

.bento-tile-cell:has(.iisu-tile-focusable.is-focused),
.bento-tile-cell:has(.iisu-tile-focusable.gpfocus) {
  z-index: 20;
}

.bento-tile-cell.with-domino {
  animation: iisu-domino-in 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--iisu-stagger, 0ms);
}

.bento-tile-cell.is-editing {
  cursor: grab;
  touch-action: none;
}

.bento-tile-cell.is-editing.is-even:not(.is-moving):not(.is-dragging) {
  animation: bento-wiggle-even 260ms ease-in-out infinite;
}

.bento-tile-cell.is-editing.is-odd:not(.is-moving):not(.is-dragging) {
  animation: bento-wiggle-odd 290ms ease-in-out infinite;
}

.bento-tile-cell.is-dragging {
  opacity: 0.72;
  z-index: 6;
  cursor: grabbing;
  animation: none;
}

.bento-tile-cell.is-moving {
  z-index: 10;
  animation: none;
}

/* Focus wrapper: NO inner padding so the card fills 100% and the outer halo sits cleanly outside */
.iisu-tile-focusable {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: var(--iisu-radius);
  box-sizing: border-box;
  cursor: pointer;
  outline: none !important;
  transform: translateZ(0) scale(1);
  transition: transform 160ms ease-out;
}

/* Seamless outer highlight ring that stays perfectly uniform on 1x1, 2x1, 3x1, 1x2, and 2x2 tiles */
.iisu-tile-ring {
  position: absolute;
  inset: -3.5px;
  border-radius: calc(var(--iisu-radius) + 3.5px);
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
  transition: opacity 160ms ease, box-shadow 160ms ease;
  z-index: 0;
}

/* True square conic gradient larger than the full screen diagonal so rotating never clips on 1x4 / 1x6 / 6x1 tiles */
.iisu-tile-ring::before {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  width: 160vmax;
  height: 160vmax;
  background: var(--iisu-ring-gradient);
  transform: translate(-50%, -50%) rotate(0deg);
  will-change: transform;
}

.iisu-tile-focusable.is-focused,
.iisu-tile-focusable.gpfocus,
.iisu-tile-focusable:focus-visible {
  transform: translateZ(0) scale(1.028);
  z-index: 8;
}

.iisu-tile-focusable.is-moving {
  transform: translateZ(0) scale(1.045);
  z-index: 11;
}

.iisu-tile-focusable.is-focused .iisu-tile-ring,
.iisu-tile-focusable.gpfocus .iisu-tile-ring,
.iisu-tile-focusable:focus-visible .iisu-tile-ring,
.iisu-tile-focusable.is-moving .iisu-tile-ring {
  opacity: 1;
  box-shadow: 0 0 18px 2px var(--iisu-glow-color);
}

.iisu-root.glow-animated .iisu-tile-focusable.is-focused .iisu-tile-ring::before,
.iisu-root.glow-animated .iisu-tile-focusable.gpfocus .iisu-tile-ring::before,
.iisu-root.glow-animated .iisu-tile-focusable:focus-visible .iisu-tile-ring::before,
.iisu-root.glow-animated .iisu-tile-focusable.is-moving .iisu-tile-ring::before {
  animation: iisu-ring-spin 2.6s linear infinite;
}

.iisu-tile-card {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  border-radius: var(--iisu-radius);
  overflow: hidden;
  background: var(--iisu-surface);
  border: 1px solid transparent;
  box-shadow: var(--iisu-tile-shadow);
  box-sizing: border-box;
  transition: border-color 160ms ease;
}

.iisu-root.with-tile-borders .iisu-tile-card {
  border: 2.5px solid var(--bento-tile-border-strong);
}

.iisu-tile-focusable.is-focused .iisu-tile-card,
.iisu-tile-focusable.gpfocus .iisu-tile-card,
.iisu-tile-focusable:focus-visible .iisu-tile-card {
  border-color: rgba(255, 255, 255, 0.78);
}

.bento-tile-cell.is-editing .iisu-tile-card {
  border: 2.5px dashed rgba(255, 255, 255, 0.9);
}

.bento-tile-cell.is-moving .iisu-tile-card {
  border: 2.5px solid var(--bento-accent);
}

.iisu-tile-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center center;
  display: block;
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), filter 180ms ease;
}

.iisu-tile-img.is-uninstalled {
  filter: saturate(0.9) brightness(0.95);
}

.iisu-tile-focusable.is-focused .iisu-tile-img,
.iisu-tile-focusable.gpfocus .iisu-tile-img {
  transform: scale(1.03);
}

.iisu-tile-gloss {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.2) 0%,
    rgba(255, 255, 255, 0.03) 26%,
    rgba(255, 255, 255, 0) 52%,
    rgba(0, 0, 0, 0.2) 100%
  );
  z-index: 2;
}

.iisu-tile-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 10px;
  box-sizing: border-box;
  text-align: center;
  color: #ffffff;
}

.iisu-tile-initials {
  font-size: 24px;
  font-weight: 900;
  letter-spacing: -0.02em;
  text-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
  line-height: 1;
}

.iisu-tile-initials.is-large {
  font-size: 42px;
}

.iisu-tile-fallback-name {
  margin-top: 6px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.2;
  opacity: 0.94;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.iisu-tile-hero-scrim {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: radial-gradient(
    ellipse at 50% 56%,
    rgba(6, 10, 20, 0.42) 0%,
    rgba(6, 10, 20, 0.22) 55%,
    rgba(6, 10, 20, 0.08) 100%
  );
  pointer-events: none;
}

.iisu-tile-hero-scrim.is-bottom-left {
  background: linear-gradient(
    24deg,
    rgba(6, 10, 20, 0.78) 0%,
    rgba(6, 10, 20, 0.36) 44%,
    transparent 78%
  );
}

.iisu-tile-hero-logo-wrap {
  position: absolute;
  inset: 10% 10%;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.iisu-tile-hero-logo-wrap.is-bottom-left {
  inset: 18% 18% 10px 12px;
  align-items: flex-end;
  justify-content: flex-start;
}

.iisu-tile-hero-logo {
  max-width: 82%;
  max-height: 76%;
  width: auto;
  height: auto;
  object-fit: contain;
  display: block;
  filter: drop-shadow(0 4px 14px rgba(0, 0, 0, 0.78));
}

.iisu-tile-hero-logo-wrap.is-bottom-left .iisu-tile-hero-logo {
  max-width: 78%;
  max-height: 68%;
  object-position: left bottom;
}

.iisu-tile-badges {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 3;
  display: flex;
  align-items: center;
  pointer-events: none;
}

.iisu-badge-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 19px;
  padding: 0 7px;
  border-radius: 999px;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.iisu-badge-running {
  background: rgba(8, 18, 16, 0.88);
  color: #4ade80;
  border: 1.5px solid rgba(74, 222, 128, 0.72);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.55);
}

.iisu-running-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4ade80;
  box-shadow: 0 0 6px #4ade80;
  animation: iisu-pulse-dot 1.4s ease-in-out infinite;
}

.iisu-tile-caption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 3;
  padding: 16px 10px 7px 10px;
  background: linear-gradient(180deg, transparent 0%, rgba(7, 12, 22, 0.86) 100%);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  pointer-events: none;
}

/* ==========================================================================
   Folder Tiles & Widgets
   ========================================================================== */
.bento-folder-face {
  width: 100%;
  height: 100%;
  background: var(--bento-widget-bg);
  display: flex;
  flex-direction: column;
  padding: 8px;
  box-sizing: border-box;
  gap: 6px;
}

.bento-folder-header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--folder-accent, var(--bento-accent));
  color: #ffffff;
  flex-shrink: 0;
}

.bento-folder-title {
  font-size: 10.5px;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-folder-count {
  font-size: 10px;
  font-weight: 800;
  opacity: 0.92;
  flex-shrink: 0;
}

.bento-folder-empty-icon {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--folder-accent, var(--bento-accent));
  opacity: 0.65;
}

.bento-folder-mini-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 4px;
}

.bento-folder-mini-grid.is-wide {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.bento-folder-mini-cell {
  border-radius: 7px;
  overflow: hidden;
  background: var(--bento-panel-surface);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bento-folder-mini-cell img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-folder-mini-initials {
  font-size: 10px;
  font-weight: 800;
  color: var(--iisu-text-muted);
}

/* Widgets */
.bento-widget {
  position: relative;
  width: 100%;
  height: 100%;
  background: var(--bento-widget-bg);
  color: var(--iisu-text);
  padding: 11px 13px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
}

.bento-widget.is-compact {
  padding: 9px 10px;
}

.bento-widget-kicker {
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--bento-accent);
  flex-shrink: 0;
}

.bento-widget.is-clock {
  justify-content: center;
  gap: 2px;
}

.bento-widget-clock-time {
  font-size: 36px;
  font-weight: 900;
  letter-spacing: -0.03em;
  line-height: 1.05;
  color: var(--iisu-text);
}

.bento-widget.is-clock.is-compact .bento-widget-clock-time {
  font-size: 26px;
}

.bento-widget.is-clock.is-large .bento-widget-clock-time {
  font-size: 56px;
}

.bento-widget-clock-date {
  font-size: 12px;
  font-weight: 700;
  color: var(--iisu-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Recent Game Hero Widget */
.bento-widget.is-recent {
  padding: 0;
  background: #141c2b;
  color: #ffffff;
}

.bento-widget-bg-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-widget-bg-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(6, 10, 20, 0.25) 0%,
    rgba(6, 10, 20, 0.4) 45%,
    rgba(6, 10, 20, 0.92) 100%
  );
}

.bento-widget-recent-body {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 10px 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
}

.bento-widget-pill-badge {
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  font-size: 9.5px;
  font-weight: 900;
  letter-spacing: 0.05em;
}

.bento-widget-recent-name {
  margin-top: auto;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.2;
  color: #ffffff;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.bento-widget-recent-meta {
  margin-top: 2px;
  font-size: 10.5px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
}

/* Stats Widget */
.bento-stats-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 8px;
  margin-top: 6px;
}

.bento-widget.is-stats.is-compact .bento-stats-grid {
  grid-template-columns: 1fr;
}

.bento-stat-box {
  background: var(--bento-panel-surface);
  border-radius: 10px;
  padding: 8px 11px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.bento-stat-value {
  font-size: 20px;
  font-weight: 900;
  line-height: 1.05;
  color: var(--iisu-text);
}

.bento-stat-label {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--iisu-text-muted);
  margin-top: 3px;
}

/* Storage & Battery Widget */
.bento-meter-list {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  gap: 8px;
  margin-top: 4px;
}

.bento-meter-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.bento-meter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 700;
  color: var(--iisu-text);
}

.bento-meter-track {
  width: 100%;
  height: 9px;
  border-radius: 999px;
  background: var(--bento-panel-surface);
  overflow: hidden;
}

.bento-meter-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--bento-accent);
  transition: width 300ms ease;
}

.bento-meter-fill.is-green {
  background: #10b981;
}

.bento-meter-fill.is-low {
  background: #ef4444;
}

/* Note Widget */
.bento-widget-note-body {
  flex: 1;
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.42;
  font-weight: 600;
  color: var(--iisu-text);
  overflow: hidden;
  white-space: pre-wrap;
  display: -webkit-box;
  -webkit-line-clamp: 8;
  -webkit-box-orient: vertical;
}

/* Battery Circular Gauge Widget */
.bento-widget.is-battery-ring {
  align-items: center;
  justify-content: center;
  padding: 6px;
}

.bento-bat-ring-wrap {
  position: relative;
  height: 86%;
  max-width: 86%;
  aspect-ratio: 1 / 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bento-bat-ring-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.bento-bat-ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.bento-bat-ring-pct {
  font-size: 22px;
  font-weight: 900;
  line-height: 1;
  color: var(--iisu-text);
  letter-spacing: -0.02em;
}

.bento-widget.is-battery-ring.is-large .bento-bat-ring-pct {
  font-size: 32px;
}

.bento-bat-ring-state {
  font-size: 9.5px;
  font-weight: 700;
  color: var(--iisu-text-muted);
}

/* Calendar Widget */
.bento-widget.is-calendar-day {
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 4px;
}

.bento-cal-month {
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--bento-accent);
}

.bento-cal-big-day {
  font-size: 48px;
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--iisu-text);
}

.bento-cal-weekday {
  font-size: 12px;
  font-weight: 700;
  color: var(--iisu-text-muted);
  text-transform: capitalize;
}

.bento-widget.is-calendar-grid {
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
}

.bento-cal-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.bento-cal-year {
  font-size: 12px;
  font-weight: 700;
  color: var(--iisu-text-muted);
}

.bento-cal-table {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 3px;
  align-items: center;
  justify-items: center;
}

.bento-cal-dow {
  font-size: 10px;
  font-weight: 800;
  color: var(--iisu-text-muted);
  opacity: 0.72;
}

.bento-cal-cell {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: var(--iisu-text);
}

.bento-cal-cell.is-today {
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  font-weight: 900;
}

/* Most Played Top Games Widget */
.bento-widget.is-mostplayed {
  gap: 8px;
  padding: 11px 12px;
}

.bento-top-list {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
}

.bento-top-row {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 4px 8px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.045);
  box-sizing: border-box;
}

.iisu-theme-bento-slate .bento-top-row,
.iisu-theme-wiiu-light .bento-top-row {
  background: rgba(15, 23, 42, 0.06);
}

.bento-top-rank {
  font-size: 12px;
  font-weight: 900;
  color: var(--bento-accent);
  width: 20px;
  flex-shrink: 0;
}

.bento-top-thumb {
  height: 82%;
  max-height: 40px;
  aspect-ratio: 1 / 1;
  border-radius: 7px;
  object-fit: cover;
  flex-shrink: 0;
}

.bento-top-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.bento-top-name {
  font-size: 13px;
  font-weight: 800;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-top-time {
  font-size: 10px;
  font-weight: 600;
  color: var(--iisu-text-muted);
}

.bento-top-time-pill {
  font-size: 11px;
  font-weight: 800;
  color: var(--iisu-text-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

/* Recent Games Visual Strip Widget */
.bento-widget.is-recent-strip {
  gap: 7px;
  padding: 10px 12px;
}

.bento-strip-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  gap: 8px;
}

.bento-strip-item {
  width: 100%;
  height: 100%;
  min-height: 0;
  border-radius: 9px;
  overflow: hidden;
  background: rgba(120, 134, 150, 0.2);
}

.bento-strip-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* Steam Downloads Quick Widget */
.bento-widget.is-downloads {
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 6px;
}

.bento-dl-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 2px;
}

.bento-dl-title {
  font-size: 13px;
  font-weight: 800;
  color: var(--iisu-text);
}

.bento-dl-sub {
  font-size: 11px;
  font-weight: 700;
  color: var(--iisu-text-muted);
}

/* ==========================================================================
   Redesigned Folder Tile v2 (Frosted Bento Glass + Crisp Rounded Icon Grid)
   ========================================================================== */
.bento-folder-face-v2 {
  position: relative;
  width: 100%;
  height: 100%;
  background: var(--bento-widget-bg);
  padding: 10px 10px 28px 10px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  overflow: hidden;
}

.bento-folder-v2-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 50% 18%,
    color-mix(in srgb, var(--folder-accent, #38b6ff) 24%, transparent) 0%,
    transparent 74%
  );
  pointer-events: none;
}

.bento-folder-v2-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--folder-accent, #38b6ff);
  opacity: 0.86;
  position: relative;
  z-index: 1;
}

.bento-folder-v2-grid {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  display: grid;
  gap: 5px;
  padding: 5px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-sizing: border-box;
}

.iisu-theme-iisu-dark .bento-folder-v2-grid,
.iisu-theme-iisu-neon .bento-folder-v2-grid {
  background: rgba(6, 10, 22, 0.38);
  border-color: rgba(255, 255, 255, 0.1);
}

.bento-folder-v2-cell {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  border-radius: 7px;
  overflow: hidden;
  background: rgba(120, 134, 150, 0.22);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bento-folder-v2-cell img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-folder-v2-cell .bento-folder-mini-initials {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
}

.bento-folder-v2-footer {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 6px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
}

.bento-folder-v2-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--folder-accent, #38b6ff);
  flex-shrink: 0;
}

.bento-folder-v2-name {
  font-size: 11px;
  font-weight: 800;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Folder Tile Full-Bleed Rotating Slideshow */
.bento-folder-face-v2.is-slideshow {
  padding: 0;
}

.bento-folder-slide-stage {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.bento-folder-slide-layer {
  position: absolute;
  inset: 0;
  opacity: 0;
  transform: scale(1.04);
  transition: opacity 550ms ease, transform 650ms ease;
  pointer-events: none;
}

.bento-folder-slide-layer.is-active {
  opacity: 1;
  transform: scale(1);
}

.bento-folder-slide-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-folder-slide-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 26px;
  font-weight: 900;
  letter-spacing: 0.04em;
}

.bento-folder-slide-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 46%;
  background: linear-gradient(
    to top,
    rgba(8, 11, 18, 0.9) 0%,
    rgba(8, 11, 18, 0.48) 52%,
    transparent 100%
  );
  pointer-events: none;
  z-index: 2;
}

.bento-folder-slide-badge {
  position: absolute;
  top: 7px;
  right: 7px;
  z-index: 4;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px;
  background: rgba(10, 14, 24, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.24);
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.55);
}

.bento-folder-v2-footer.is-slideshow {
  bottom: 8px;
  z-index: 3;
}

.bento-folder-v2-footer.is-slideshow .bento-folder-v2-name {
  color: #ffffff;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.78);
}

/* ==========================================================================
   Redesigned Widget Picker v2 (Theme-Following Glass DA + Live Widget Previews)
   ========================================================================== */
.bento-widget-picker-v2 {
  width: min(920px, calc(100vw - 76px));
  height: min(510px, calc(100vh - 108px));
  border-radius: 20px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 16px 18px 16px 18px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  color: var(--iisu-text);
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-widget-picker-v2-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--bento-panel-border);
  flex-shrink: 0;
}

.bento-widget-picker-v2-title {
  font-size: 20px;
  font-weight: 800;
  color: var(--iisu-text);
  letter-spacing: -0.02em;
}

.bento-widget-picker-v2-hint {
  font-size: 12px;
  font-weight: 600;
  color: var(--iisu-text-muted);
}

.bento-widget-picker-v2-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px;
  scrollbar-width: none;
}

.bento-widget-picker-v2-scroll::-webkit-scrollbar {
  display: none;
}

.bento-widget-v2-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.bento-widget-v2-card {
  border-radius: 16px;
  background: var(--bento-panel-surface);
  border: 2px solid var(--bento-panel-border);
  padding: 10px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 9px;
  cursor: pointer;
  transition: transform 140ms ease, border-color 140ms ease, background 140ms ease, box-shadow 140ms ease;
}

.bento-widget-v2-card.gpfocus,
.bento-widget-v2-card:focus-visible,
.bento-widget-v2-card:hover {
  transform: scale(1.025);
  border-color: #ffffff !important;
  box-shadow: var(--bento-focus-shadow) !important;
  outline: none !important;
  z-index: 2;
}

/* Compact overrides inside the 126px Widget Picker previews so every widget fits neatly */
.bento-widget-v2-preview .bento-cal-cell {
  width: 14px;
  height: 14px;
  font-size: 8px;
}
.bento-widget-v2-preview .bento-cal-dow {
  font-size: 7.5px;
}
.bento-widget-v2-preview .bento-widget.is-calendar-grid {
  padding: 6px 8px;
  gap: 2px;
}
.bento-widget-v2-preview .bento-top-thumb {
  max-height: 24px;
}
.bento-widget-v2-preview .bento-top-name {
  font-size: 10.5px;
}
.bento-widget-v2-preview .bento-top-time-pill {
  font-size: 9.5px;
}
.bento-widget-v2-preview .bento-stat-value {
  font-size: 14px;
}
.bento-widget-v2-preview .bento-bat-ring-pct {
  font-size: 16px;
}
.bento-widget-v2-preview .bento-dl-icon {
  width: 34px;
  height: 34px;
}

.bento-widget-v2-preview {
  position: relative;
  height: 126px;
  border-radius: 12px;
  overflow: hidden;
  background: var(--iisu-bg);
  border: 1px solid var(--bento-panel-border);
  padding: 6px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.bento-widget-v2-preview-inner {
  width: 100%;
  height: 100%;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: var(--iisu-tile-shadow);
  background: var(--bento-widget-bg);
}

.bento-widget-v2-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 0 2px;
}

.bento-widget-v2-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.bento-widget-v2-name {
  font-size: 13.5px;
  font-weight: 800;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-widget-v2-size {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
  color: var(--iisu-text-muted);
  font-size: 10px;
  font-weight: 800;
  flex-shrink: 0;
}

.bento-widget-v2-desc {
  font-size: 11px;
  font-weight: 500;
  color: var(--iisu-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ==========================================================================
   Redesigned Folder Internal Modal (Theme-Following + Pure Square Grid)
   ========================================================================== */
.bento-folder-sheet {
  width: min(840px, calc(100vw - 96px));
  height: min(490px, calc(100vh - 96px));
  border-radius: 20px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 18px 20px 18px 20px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: hidden;
  color: var(--iisu-text);
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-folder-sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}

.bento-folder-sheet-title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.bento-folder-sheet-accent {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.bento-folder-sheet-title {
  font-size: 24px;
  font-weight: 900;
  color: var(--iisu-text);
  letter-spacing: -0.025em;
  line-height: 1.1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-folder-sheet-gear {
  height: 32px;
  padding: 0 13px;
  border-radius: 9px;
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.bento-folder-sheet-gear.is-active,
.bento-folder-sheet-gear.gpfocus,
.bento-folder-sheet-gear:focus-visible,
.bento-folder-sheet-gear:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-folder-sheet-opts {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--bento-panel-surface);
  border: 1px solid var(--bento-panel-border);
  flex-shrink: 0;
}

/* Native SteamOS Virtual Keyboard TextField wrapper */
.bento-steam-textfield {
  flex: 1;
  min-width: 0;
}

.bento-steam-textfield > div {
  margin: 0 !important;
  padding: 0 !important;
}

.bento-steam-textfield [class*="DialogInput_Wrapper"] {
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

.bento-steam-textfield input {
  width: 100% !important;
  height: 36px !important;
  min-height: 36px !important;
  padding: 0 12px !important;
  border-radius: 10px !important;
  border: 1.5px solid var(--bento-panel-border) !important;
  background: var(--bento-panel-bg) !important;
  color: var(--iisu-text) !important;
  font-size: 13px !important;
  font-weight: 700 !important;
  box-sizing: border-box !important;
  outline: none !important;
  box-shadow: none !important;
}

.bento-steam-textfield input:focus,
.bento-steam-textfield input.gpfocus,
.bento-steam-textfield .gpfocus input,
.bento-steam-textfield:focus-within input {
  border-color: #ffffff !important;
  box-shadow: var(--bento-focus-shadow) !important;
}

.bento-sgdb-modal .bento-steam-textfield input,
.bento-media-hub .bento-steam-textfield input,
.bento-globals-panel .bento-steam-textfield input,
.bento-picker-v2 .bento-steam-textfield input {
  background: rgba(255, 255, 255, 0.08) !important;
  border-color: rgba(255, 255, 255, 0.14) !important;
  color: #ffffff !important;
}

.bento-sgdb-modal .bento-steam-textfield input::placeholder,
.bento-media-hub .bento-steam-textfield input::placeholder,
.bento-globals-panel .bento-steam-textfield input::placeholder,
.bento-picker-v2 .bento-steam-textfield input::placeholder {
  color: rgba(203, 213, 225, 0.5) !important;
}

.bento-folder-sheet-opts .bento-picker-search {
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  border-radius: 9px;
}

.bento-folder-sheet-opts .bento-media-hub-key-btn {
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
}

.bento-folder-sheet-opts .bento-media-hub-key-btn.is-danger {
  color: #dc2626;
}

.iisu-theme-iisu-dark .bento-folder-sheet-opts .bento-media-hub-key-btn.is-danger,
.iisu-theme-iisu-neon .bento-folder-sheet-opts .bento-media-hub-key-btn.is-danger {
  color: #f87171;
}

.bento-folder-sheet-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px;
  scrollbar-width: none;
}

.bento-folder-sheet-scroll::-webkit-scrollbar {
  display: none;
}

.bento-folder-icon-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.bento-folder-square-tile {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: var(--iisu-radius, 12px);
  overflow: hidden;
  background: var(--bento-panel-surface);
  border: 2px solid var(--bento-panel-border);
  cursor: pointer;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}

.bento-folder-square-tile.gpfocus,
.bento-folder-square-tile:focus-visible,
.bento-folder-square-tile:hover {
  transform: scale(1.045);
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
  z-index: 2;
}

.bento-folder-square-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-folder-square-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 20px;
  font-weight: 900;
}

.bento-folder-square-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20px 8px 7px 8px;
  background: linear-gradient(
    to top,
    rgba(10, 12, 18, 0.9) 0%,
    rgba(10, 12, 18, 0.4) 55%,
    transparent 100%
  );
  opacity: 0;
  transition: opacity 140ms ease;
  pointer-events: none;
}

.bento-folder-square-tile.gpfocus .bento-folder-square-scrim,
.bento-folder-square-tile:hover .bento-folder-square-scrim {
  opacity: 1;
}

.bento-folder-square-scrim span {
  display: block;
  font-size: 11px;
  font-weight: 700;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-folder-square-tile.is-add-tile {
  flex-direction: column;
  gap: 4px;
  border: 2px dashed var(--bento-slot-border);
  background: var(--bento-slot-bg);
  color: var(--iisu-text-muted);
}

.bento-folder-add-plus {
  font-size: 28px;
  font-weight: 400;
  line-height: 1;
}

.bento-folder-add-label {
  font-size: 11px;
  font-weight: 700;
}

/* ==========================================================================
   Steam Achievements Widget (Clean Responsive Layout Across All Tile Spans)
   ========================================================================== */
.bento-widget.is-achievements {
  gap: 8px;
  padding: 10px 12px;
  box-sizing: border-box;
  overflow: hidden;
}

.bento-widget.is-achievements.is-compact {
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 6px;
}

.bento-ach-w-compact-top {
  display: flex;
  align-items: center;
  gap: 5px;
}

.bento-ach-w-trophy {
  font-size: 16px;
}

.bento-ach-w-compact-count {
  font-size: 15px;
  font-weight: 900;
  color: var(--iisu-text);
}

.bento-ach-w-compact-name {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--iisu-text-muted);
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-ach-w-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-shrink: 0;
}

.bento-ach-w-total-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.18);
  color: var(--iisu-text);
  font-size: 10px;
  font-weight: 800;
  flex-shrink: 0;
}

.bento-ach-w-cards {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
}

.bento-ach-w-entry {
  flex: 1;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.05);
  box-sizing: border-box;
  overflow: hidden;
}

.bento-ach-w-entry.is-slim {
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  gap: 5px;
  padding: 7px 9px;
}

.bento-ach-w-slim-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.bento-ach-w-pct {
  font-size: 10px;
  font-weight: 800;
  color: var(--iisu-text-muted);
}

.iisu-theme-bento-slate .bento-ach-w-entry,
.iisu-theme-wiiu-light .bento-ach-w-entry {
  background: rgba(15, 23, 42, 0.06);
}

.bento-ach-w-cover {
  height: 100%;
  max-height: 62px;
  min-height: 40px;
  aspect-ratio: 1 / 1;
  width: auto;
  border-radius: 9px;
  object-fit: cover;
  flex-shrink: 0;
}

.bento-widget.is-achievements.is-single-row .bento-ach-w-cover {
  max-height: 54px;
}

.bento-ach-w-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
}

.bento-ach-w-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.bento-ach-w-title {
  flex: 1;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-ach-w-badges {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
}

.bento-ach-w-badge {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  overflow: hidden;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.25);
  font-size: 10px;
  box-sizing: border-box;
}

.bento-widget.is-achievements.is-single-row .bento-ach-w-badge {
  width: 22px;
  height: 22px;
}

.bento-ach-w-badge.is-unlocked {
  border: 1.5px solid #f5b942;
}

.bento-ach-w-badge.is-locked {
  border: 1px solid rgba(148, 163, 184, 0.25);
  filter: grayscale(1) brightness(0.65);
  opacity: 0.65;
}

.bento-ach-w-badge img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-ach-w-count {
  font-size: 10.5px;
  font-weight: 800;
  color: var(--iisu-text);
  white-space: nowrap;
  flex-shrink: 0;
}

/* Compact preview scaling for Achievements widget inside WidgetPickerModal */
.bento-widget-v2-preview .bento-ach-w-cover {
  max-height: 44px;
  min-height: 36px;
}
.bento-widget-v2-preview .bento-ach-w-badge {
  width: 18px;
  height: 18px;
}
.bento-widget-v2-preview .bento-ach-w-title {
  font-size: 11px;
}
.bento-widget-v2-preview .bento-ach-w-count {
  font-size: 9.5px;
}

/* ==========================================================================
   Recent 4 Games Quick Relaunch Popup (Theme-Following)
   ========================================================================== */
.bento-recent-modal {
  width: min(820px, calc(100vw - 88px));
  border-radius: 20px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.44);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 18px 20px 20px 20px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: var(--iisu-text);
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-recent-modal-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--bento-panel-border);
}

.bento-recent-modal-title {
  font-size: 20px;
  font-weight: 900;
  color: var(--iisu-text);
  letter-spacing: -0.02em;
}

.bento-recent-modal-sub {
  font-size: 12px;
  font-weight: 600;
  color: var(--iisu-text-muted);
}

.bento-recent-modal-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  padding: 6px;
}

.bento-recent-modal-card {
  border-radius: 16px;
  background: var(--bento-panel-surface);
  border: 2px solid var(--bento-panel-border);
  padding: 9px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 9px;
  cursor: pointer;
  transition: transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}

.bento-recent-modal-card.gpfocus,
.bento-recent-modal-card:focus-visible,
.bento-recent-modal-card:hover {
  transform: scale(1.04);
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
  z-index: 2;
}

.bento-recent-modal-cover {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 11px;
  overflow: hidden;
  background: var(--iisu-surface);
}

.bento-recent-modal-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-recent-modal-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 24px;
  font-weight: 900;
}

.bento-recent-modal-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 0 2px;
}

.bento-recent-modal-name {
  font-size: 13px;
  font-weight: 800;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-recent-modal-time {
  font-size: 11px;
  font-weight: 600;
  color: var(--iisu-text-muted);
}

/* Full Steam Achievements Modal (Theme-Following) */
.bento-ach-modal {
  width: min(900px, calc(100vw - 80px));
  height: min(540px, calc(100vh - 84px));
  border-radius: 20px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 16px 18px 18px 18px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: hidden;
  color: var(--iisu-text);
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-ach-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--bento-panel-border);
  flex-shrink: 0;
}

.bento-ach-summary-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--bento-panel-surface);
  border: 1px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 13.5px;
  font-weight: 700;
  flex-shrink: 0;
}

.bento-ach-summary-sub {
  font-size: 12px;
  font-weight: 600;
  color: var(--iisu-text-muted);
}

.bento-ach-tabs-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bento-ach-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px;
  scrollbar-width: none;
}

.bento-ach-scroll::-webkit-scrollbar {
  display: none;
}

.bento-ach-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.bento-ach-card {
  border-radius: 16px;
  background: var(--bento-panel-surface);
  border: 2px solid var(--bento-panel-border);
  padding: 13px 14px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
  transition: transform 140ms ease, border-color 140ms ease, background 140ms ease, box-shadow 140ms ease;
}

.bento-ach-card.is-perfect {
  border-color: rgba(245, 185, 66, 0.58);
}

.bento-ach-card.gpfocus,
.bento-ach-card:focus-visible,
.bento-ach-card:hover {
  transform: scale(1.015);
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
  z-index: 2;
}

.bento-ach-card-top {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.bento-ach-cover {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  overflow: hidden;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.08);
}

.bento-ach-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-ach-cover-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 16px;
  font-weight: 900;
}

.bento-ach-card-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bento-ach-card-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bento-ach-card-title {
  font-size: 14.5px;
  font-weight: 800;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.bento-ach-pct-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
}

.bento-ach-badges-row {
  display: flex;
  align-items: center;
  gap: 5px;
}

.bento-ach-badge {
  width: 30px;
  height: 30px;
  border-radius: 7px;
  overflow: hidden;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bento-panel-bg);
  font-size: 13px;
  box-sizing: border-box;
}

.bento-ach-badge.is-unlocked {
  border: 1.5px solid #f5b942;
}

.bento-ach-badge.is-locked {
  border: 1px solid var(--bento-panel-border);
  filter: grayscale(1) brightness(0.6);
  opacity: 0.65;
}

.bento-ach-badge img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-ach-card-bottom {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid var(--bento-panel-border);
}

.bento-ach-count {
  font-size: 12.5px;
  font-weight: 800;
  color: var(--iisu-text);
  white-space: nowrap;
  flex-shrink: 0;
}

.bento-ach-bar-track {
  flex: 1;
  height: 10px;
  border-radius: 999px;
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
  overflow: hidden;
}

.bento-ach-bar-track.is-widget {
  width: 100%;
  height: 7px;
  background: var(--bento-panel-surface);
  border-color: var(--bento-panel-border);
}

.bento-ach-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--bento-accent) 0%, #a855f7 100%);
  transition: width 260ms ease;
}

/* ==========================================================================
   Transparent Empty Grid Squares (Main Grid Only, Not Folders)
   ========================================================================== */
.bento-empty-cell-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  z-index: 1;
}

.bento-empty-cell {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: var(--iisu-radius);
  box-sizing: border-box;
  cursor: pointer;
  outline: none !important;
  transform: translateZ(0) scale(1);
  transition: transform 150ms ease-out;
}

.bento-empty-cell.is-focused,
.bento-empty-cell.gpfocus,
.bento-empty-cell:focus-visible {
  transform: translateZ(0) scale(1.028);
  z-index: 8;
}

/* Identical multicolor spinning ring as occupied tiles, masked hollow so the center stays transparent */
.bento-empty-cell .iisu-tile-ring {
  padding: 3.5px;
  box-sizing: border-box;
  z-index: 2;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
}

.bento-empty-cell.is-focused .iisu-tile-ring,
.bento-empty-cell.gpfocus .iisu-tile-ring,
.bento-empty-cell:focus-visible .iisu-tile-ring {
  opacity: 1;
}

.iisu-root.glow-animated .bento-empty-cell.is-focused .iisu-tile-ring::before,
.iisu-root.glow-animated .bento-empty-cell.gpfocus .iisu-tile-ring::before,
.iisu-root.glow-animated .bento-empty-cell:focus-visible .iisu-tile-ring::before {
  animation: iisu-ring-spin 2.6s linear infinite;
}

.bento-empty-cell-surface {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  border-radius: var(--iisu-radius);
  background: rgba(255, 255, 255, 0.12);
  border: 1.5px solid rgba(255, 255, 255, 0.24);
  box-sizing: border-box;
  transition: border-color 140ms ease, box-shadow 140ms ease, background 140ms ease;
}

.iisu-theme-iisu-dark .bento-empty-cell-surface,
.iisu-theme-iisu-neon .bento-empty-cell-surface {
  background: rgba(255, 255, 255, 0.035);
  border-color: rgba(255, 255, 255, 0.1);
}

.bento-empty-cell.is-focused .bento-empty-cell-surface,
.bento-empty-cell.gpfocus .bento-empty-cell-surface,
.bento-empty-cell:focus-visible .bento-empty-cell-surface,
.bento-empty-cell:hover .bento-empty-cell-surface {
  background: rgba(255, 255, 255, 0.08);
  border-color: transparent;
  box-shadow: 0 0 18px 2px var(--iisu-glow-color);
}

.iisu-theme-iisu-dark .bento-empty-cell.is-focused .bento-empty-cell-surface,
.iisu-theme-iisu-dark .bento-empty-cell.gpfocus .bento-empty-cell-surface,
.iisu-theme-iisu-neon .bento-empty-cell.is-focused .bento-empty-cell-surface,
.iisu-theme-iisu-neon .bento-empty-cell.gpfocus .bento-empty-cell-surface {
  background: rgba(255, 255, 255, 0.04);
  border-color: transparent;
  box-shadow: 0 0 18px 2px var(--iisu-glow-color);
}

/* Empty Square "+" Quick-Add Popup */
.bento-slot-add-modal {
  width: min(360px, calc(100vw - 64px));
  border-radius: 18px;
  background: rgba(22, 24, 30, 0.95);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 16px 16px 16px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  animation: bento-modal-in 160ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-slot-add-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.bento-slot-add-title {
  font-size: 18px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: -0.02em;
}

.bento-slot-add-meta {
  font-size: 11.5px;
  font-weight: 700;
  color: rgba(203, 213, 225, 0.6);
}

.bento-slot-add-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* ==========================================================================
   Redesigned Software / Game Picker v2 (Centered Floating 6-Col Cover Grid)
   ========================================================================== */
.bento-picker-v2 {
  width: min(920px, calc(100vw - 76px));
  height: min(500px, calc(100vh - 108px));
  border-radius: 20px;
  background: rgba(22, 24, 30, 0.95);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.68);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 14px 18px 16px 18px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-picker-v2-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 2px 2px 10px 2px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  flex-shrink: 0;
}

.bento-picker-v2-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bento-picker-v2-title {
  font-size: 16.5px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: -0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-picker-v2-count {
  min-width: 24px;
  height: 22px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  font-size: 11px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.bento-picker-v2-tabs-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.bento-picker-v2-tabs-wrap .bento-sgdb-tab {
  height: 30px;
  padding: 0 11px;
  font-size: 12px;
}

.bento-picker-v2-searchbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.bento-picker-v2-searchbar .bento-picker-search {
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px solid rgba(255, 255, 255, 0.11);
  color: #ffffff;
  border-radius: 10px;
  height: 34px;
}

.bento-picker-v2-searchbar .bento-picker-search::placeholder {
  color: rgba(203, 213, 225, 0.45);
}

.bento-picker-v2-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px;
  scrollbar-width: none;
}

.bento-picker-v2-scroll::-webkit-scrollbar {
  display: none;
}

.bento-picker-v2-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 11px;
}

.bento-picker-v2-tile {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: 12px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.06);
  border: 2px solid rgba(255, 255, 255, 0.08);
  cursor: pointer;
  box-sizing: border-box;
  transition: transform 130ms ease, border-color 130ms ease, box-shadow 130ms ease;
}

.bento-picker-v2-tile.is-selected {
  border-color: var(--bento-accent);
  box-shadow: 0 0 0 1px var(--bento-accent);
}

.bento-picker-v2-tile.gpfocus,
.bento-picker-v2-tile:focus-visible,
.bento-picker-v2-tile:hover {
  transform: scale(1.045);
  border-color: #ffffff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35), 0 10px 24px rgba(0, 0, 0, 0.48);
  outline: none;
  z-index: 2;
}

.bento-picker-v2-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-picker-v2-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 18px;
  font-weight: 900;
}

.bento-picker-v2-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20px 7px 6px 7px;
  background: linear-gradient(
    to top,
    rgba(10, 12, 18, 0.92) 0%,
    rgba(10, 12, 18, 0.46) 58%,
    transparent 100%
  );
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  pointer-events: none;
  z-index: 2;
}

.bento-picker-v2-scrim span {
  display: block;
  min-width: 0;
  font-size: 10.5px;
  font-weight: 700;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7);
}

.bento-picker-v2-added-tag {
  flex-shrink: 0;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff !important;
  font-size: 8.5px !important;
  font-weight: 800 !important;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  text-shadow: none !important;
}

/* ==========================================================================
   Edit Mode Tile Controls
   ========================================================================== */
.bento-edit-overlay {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 6px;
  box-sizing: border-box;
  background: linear-gradient(
    180deg,
    rgba(6, 12, 22, 0.5) 0%,
    rgba(6, 12, 22, 0.08) 40%,
    rgba(6, 12, 22, 0.58) 100%
  );
}

.bento-edit-top-row,
.bento-edit-bottom-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.bento-edit-tile-name {
  font-size: 10px;
  font-weight: 700;
  color: #ffffff;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  padding-left: 2px;
}

.bento-tile-remove-btn {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.4);
  background: rgba(220, 38, 38, 0.9);
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
}

.bento-tile-remove-btn:hover {
  background: #ef4444;
  transform: scale(1.08);
}

.bento-moving-pill {
  align-self: center;
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  font-size: 9.5px;
  font-weight: 800;
  text-align: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
}

.bento-tile-size-btn,
.bento-tile-art-btn {
  height: 22px;
  padding: 0 7px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.42);
  background: rgba(12, 18, 32, 0.84);
  color: #ffffff;
  font-size: 9.5px;
  font-weight: 800;
  cursor: pointer;
  backdrop-filter: blur(6px);
}

.bento-tile-art-btn {
  background: rgba(37, 150, 243, 0.9);
}

.bento-tile-size-btn:hover,
.bento-tile-art-btn:hover {
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  border-color: transparent;
}

.bento-resize-handle {
  position: absolute;
  right: 7px;
  bottom: 7px;
  z-index: 6;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: rgba(24, 28, 36, 0.74);
  border: 1px solid rgba(255, 255, 255, 0.32);
  color: rgba(255, 255, 255, 0.92);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: nwse-resize;
  touch-action: none;
  flex-shrink: 0;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  transition: background 140ms ease, border-color 140ms ease, transform 140ms ease;
}

.bento-resize-handle:hover {
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  border-color: transparent;
  transform: scale(1.06);
}

/* ==========================================================================
   Bottom Pagination Indicator — [━━━━] • •
   ========================================================================== */
.bento-footer {
  position: relative;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4px 16px 8px 16px;
  flex-shrink: 0;
}

.bento-page-dots {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 10px;
}

.bento-page-dot {
  width: 7px;
  height: 7px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: var(--iisu-dot-inactive);
  cursor: pointer;
  transition: width 200ms ease-out,
    background 180ms ease;
}

.bento-page-dot.is-active {
  width: 36px;
  background: var(--iisu-dot-active);
}

.bento-page-dot-action {
  width: 18px;
  height: 18px;
  padding: 0;
  margin-left: 4px;
  border-radius: 999px;
  border: 1px solid var(--bento-panel-border);
  background: var(--bento-panel-bg);
  color: var(--iisu-text);
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.bento-edit-hints {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 10px;
  font-weight: 700;
  color: var(--iisu-text-muted);
}

.iisu-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 16px;
  padding: 0 5px;
  margin-right: 3px;
  border-radius: 5px;
  font-size: 9.5px;
  font-weight: 800;
  color: var(--iisu-text);
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
}

/* ==========================================================================
   Overlays: Hamburger Drawer, Enlarged Software Picker, Folders, Widgets, SteamGridDB
   ========================================================================== */
.bento-overlay-backdrop {
  position: absolute;
  inset: 0;
  z-index: 30;
  background: rgba(8, 14, 24, 0.52);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
}

.bento-overlay-backdrop.is-center {
  align-items: center;
  justify-content: center;
  padding: 14px;
  box-sizing: border-box;
}

.bento-overlay-backdrop.is-tight {
  padding: 8px 12px;
}

.bento-overlay-backdrop.is-floating-drawer {
  align-items: center;
  justify-content: flex-start;
  padding: calc(var(--iisu-top-safe) + 12px) 16px calc(var(--iisu-bottom-safe) + 12px) 16px;
  box-sizing: border-box;
}

/* Left Floating Rounded Menu Card */
/* ==========================================================================
   Global Settings Left Floating Panel (Paramètres Globaux -> Personnalisation / Pages)
   ========================================================================== */
.bento-globals-panel {
  width: min(390px, calc(100vw - 48px));
  max-height: calc(100vh - 96px);
  border-radius: 20px;
  background: rgba(22, 24, 30, 0.94);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 18px 18px 16px 18px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  animation: bento-drawer-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-globals-sub-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
}

.bento-globals-section-label {
  font-size: 10.5px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: rgba(203, 213, 225, 0.56);
  padding: 6px 4px 2px 4px;
  flex-shrink: 0;
}

.bento-globals-sgdb-status {
  font-size: 11px;
  font-weight: 700;
  color: rgba(226, 232, 240, 0.86);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 9px;
  padding: 6px 10px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
}

.bento-globals-hero-card {
  min-height: 76px;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.085);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: transform 130ms ease, background 130ms ease, border-color 130ms ease, box-shadow 130ms ease;
}

.bento-globals-hero-card.gpfocus,
.bento-globals-hero-card:focus-visible,
.bento-globals-hero-card:hover {
  background: rgba(255, 255, 255, 0.18);
  border-color: #ffffff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.3);
  outline: none;
}

.bento-globals-hero-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.bento-globals-hero-title {
  font-size: 16.5px;
  font-weight: 800;
  color: #ffffff;
  line-height: 1.15;
}

.bento-globals-hero-sub {
  font-size: 11.5px;
  font-weight: 600;
  color: rgba(203, 213, 225, 0.72);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-globals-chevron {
  font-size: 20px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.72);
  flex-shrink: 0;
}

/* Edge-flip indicator while dragging a tile to the left/right screen edge */
.bento-drag-edge-zone {
  position: fixed;
  top: max(var(--iisu-top-safe, 40px), 44px);
  bottom: var(--iisu-bottom-safe, 40px);
  width: 34px;
  z-index: 40;
  pointer-events: none;
}

.bento-drag-edge-zone.is-left {
  left: 0;
  background: linear-gradient(to right, var(--iisu-glow-color), transparent);
}

.bento-drag-edge-zone.is-right {
  right: 0;
  background: linear-gradient(to left, var(--iisu-glow-color), transparent);
}

/* ==========================================================================
   Global Settings Modal — 2-Column Split Layout (Paramètres Globaux | Aperçu)
   ========================================================================== */
.bento-settings-modal {
  width: min(860px, calc(100vw - 88px));
  height: min(490px, calc(100vh - 96px));
  border-radius: 20px;
  background: rgba(22, 24, 30, 0.94);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  display: grid;
  grid-template-columns: 1fr 1.5px 1fr;
  overflow: hidden;
  box-sizing: border-box;
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-settings-col-left,
.bento-settings-col-right {
  min-width: 0;
  min-height: 0;
  padding: 18px 18px 16px 18px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bento-settings-divider {
  width: 1.5px;
  height: 100%;
  background: rgba(255, 255, 255, 0.14);
}

.bento-settings-heading {
  font-size: 20px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: -0.02em;
  line-height: 1.15;
  flex-shrink: 0;
}

.bento-settings-heading.is-preview {
  font-size: 23px;
}

.bento-settings-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 2px 4px 4px 2px;
  scrollbar-width: none;
}

.bento-settings-list::-webkit-scrollbar {
  display: none;
}

.bento-settings-row {
  min-height: 42px;
  padding: 0 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.065);
  border: 1.5px solid rgba(255, 255, 255, 0.07);
  color: rgba(241, 245, 249, 0.92);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: transform 130ms ease, background 130ms ease, border-color 130ms ease, color 130ms ease, box-shadow 130ms ease;
}

.bento-settings-row.is-active {
  background: rgba(255, 255, 255, 0.11);
  border-color: rgba(255, 255, 255, 0.24);
}

.bento-settings-row.is-danger {
  color: #fca5a5;
}

.bento-settings-row.gpfocus,
.bento-settings-row:focus-visible,
.bento-settings-row:hover {
  background: rgba(255, 255, 255, 0.16);
  border-color: #ffffff;
  color: #ffffff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.28);
  outline: none;
}

.bento-settings-row.is-danger.gpfocus,
.bento-settings-row.is-danger:focus-visible,
.bento-settings-row.is-danger:hover {
  background: rgba(220, 38, 38, 0.86);
  border-color: #ffffff;
  color: #ffffff;
}

.bento-settings-row-label {
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.bento-settings-row-val {
  font-size: 11.5px;
  font-weight: 700;
  color: rgba(203, 213, 225, 0.72);
  white-space: nowrap;
  flex-shrink: 0;
}

.bento-settings-row.gpfocus .bento-settings-row-val,
.bento-settings-row:hover .bento-settings-row-val {
  color: rgba(255, 255, 255, 0.92);
}

/* Right Column: Live Aperçu */
.bento-settings-preview-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
}

.bento-settings-preview-meta {
  font-size: 11.5px;
  font-weight: 700;
  color: rgba(203, 213, 225, 0.62);
  white-space: nowrap;
}

.bento-preview-canvas {
  flex: 1;
  min-height: 0;
  border-radius: 16px;
  background: var(--iisu-bg);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  padding: 14px 14px 10px 14px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  overflow: hidden;
}

.bento-preview-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-rows: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.bento-preview-tile {
  position: relative;
  border-radius: var(--iisu-radius, 12px);
  overflow: hidden;
  background: var(--iisu-surface);
  border: 1px solid var(--iisu-surface-border);
  box-shadow: var(--iisu-tile-shadow);
  box-sizing: border-box;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.bento-preview-canvas.with-tile-borders .bento-preview-tile {
  border: 2px solid var(--bento-tile-border-strong);
}

.bento-preview-tile.is-featured {
  box-shadow: 0 0 0 2.5px var(--bento-accent), 0 6px 18px var(--iisu-glow-color);
  z-index: 2;
}

.bento-preview-tile-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-preview-tile-placeholder {
  width: 100%;
  height: 100%;
  background: var(--iisu-surface);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bento-preview-fallback-initials {
  font-size: 14px;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.88);
  letter-spacing: 0.04em;
}

.bento-preview-widget {
  width: 100%;
  height: 100%;
  background: var(--bento-widget-bg);
  color: var(--iisu-text);
  padding: 8px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  text-align: center;
}

.bento-preview-widget-value {
  font-size: 16px;
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.02em;
}

.bento-preview-widget-tag {
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--bento-accent);
}

.bento-preview-widget-bar {
  width: 72%;
  height: 4px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.28);
  overflow: hidden;
}

.bento-preview-widget-bar > span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--bento-accent);
}

.bento-preview-widget-sub {
  font-size: 8.5px;
  font-weight: 600;
  color: var(--iisu-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.bento-preview-folder {
  width: 100%;
  height: 100%;
  background: var(--bento-widget-bg);
  color: var(--iisu-text);
  padding: 8px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
}

.bento-preview-folder-name {
  font-size: 10px;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.bento-preview-folder-count {
  font-size: 9px;
  font-weight: 700;
  color: var(--iisu-text-muted);
}

.bento-preview-tile-caption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 14px 7px 5px 7px;
  background: linear-gradient(
    to top,
    rgba(6, 10, 18, 0.86) 0%,
    rgba(6, 10, 18, 0.35) 60%,
    transparent 100%
  );
  color: #ffffff;
  font-size: 9.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-preview-dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  flex-shrink: 0;
  padding-top: 2px;
}

.bento-preview-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--iisu-dot-inactive);
  transition: width 160ms ease, background 160ms ease;
}

.bento-preview-dot.is-active {
  width: 22px;
  background: var(--iisu-dot-active);
}

.bento-drawer {
  width: 300px;
  max-width: 82vw;
  height: auto;
  max-height: 100%;
  border-radius: 16px;
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.36);
  backdrop-filter: blur(18px);
  padding: 14px 14px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 5px;
  overflow-y: auto;
  animation: bento-drawer-in 180ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 4px 8px 4px;
  border-bottom: 1px solid var(--bento-panel-border);
  margin-bottom: 2px;
}

.bento-drawer-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--iisu-text);
}

.bento-icon-close {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: var(--bento-panel-surface);
  border: 1px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 13px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.bento-icon-close.gpfocus,
.bento-icon-close:focus-visible,
.bento-icon-close:hover {
  background: #ffffff;
  color: #10141c;
  outline: none;
}

.bento-drawer-section-label {
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--iisu-text-muted);
  padding: 6px 6px 2px 6px;
}

.bento-drawer-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 12px;
  background: var(--bento-panel-surface);
  border: 1.5px solid transparent;
  color: var(--iisu-text);
  cursor: pointer;
  transition: transform 140ms ease, border-color 140ms ease, background 140ms ease;
}

.bento-drawer-item.is-accent {
  background: var(--bento-accent);
  color: var(--bento-accent-text);
}

.bento-drawer-item.is-active {
  border-color: var(--bento-accent);
}

.bento-drawer-item.is-danger {
  color: #f87171;
}

.iisu-theme-bento-slate .bento-drawer-item.is-danger,
.iisu-theme-wiiu-light .bento-drawer-item.is-danger {
  color: #dc2626;
}

.bento-drawer-item.is-danger.gpfocus,
.bento-drawer-item.is-danger:focus-visible,
.bento-drawer-item.is-danger:hover {
  background: #dc2626;
  color: #ffffff;
  border-color: transparent;
  box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.45);
}

.bento-drawer-item.gpfocus,
.bento-drawer-item:focus-visible,
.bento-drawer-item:hover {
  transform: translateX(3px);
  border-color: var(--bento-accent);
  box-shadow: 0 0 0 2px var(--iisu-glow-color);
  outline: none;
}

.bento-drawer-item-title {
  font-size: 12px;
  font-weight: 700;
}

.bento-drawer-item-meta {
  font-size: 10.5px;
  font-weight: 700;
  opacity: 0.82;
  white-space: nowrap;
}

/* Enlarged Modal Shell */
.bento-picker-modal {
  width: 100%;
  max-width: 760px;
  height: 100%;
  max-height: 440px;
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
  border-radius: 20px;
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.36);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: bento-modal-in 180ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

/* Extra-large Software Picker & SteamGridDB Modal (shows 15-24+ games at once!) */
.bento-picker-modal.is-large {
  width: 100%;
  max-width: 1240px;
  height: 100%;
  max-height: none;
}

.bento-picker-modal.is-folder-modal {
  width: 94%;
  max-width: 920px;
  height: 92%;
  max-height: none;
}

.bento-picker-modal.is-widget-picker {
  max-width: 680px;
  height: auto;
  max-height: 90%;
}

.bento-picker-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px 8px 14px;
  border-bottom: 1px solid var(--bento-panel-border);
  flex-shrink: 0;
}

.bento-picker-title {
  font-size: 14.5px;
  font-weight: 800;
  color: var(--iisu-text);
}

.bento-picker-subtitle {
  font-size: 10.5px;
  color: var(--iisu-text-muted);
  margin-top: 1px;
}

.bento-picker-controls {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--bento-panel-border);
  flex-shrink: 0;
}

.bento-picker-controls.is-compact-row {
  flex-direction: row;
  align-items: center;
  gap: 10px;
}

.bento-picker-controls.is-compact-row .bento-picker-search-wrap {
  flex: 1;
  min-width: 180px;
  max-width: 300px;
}

.bento-picker-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.bento-picker-search {
  width: 100%;
  height: 30px;
  padding: 0 28px 0 11px;
  border-radius: 9px;
  border: 1.5px solid var(--bento-panel-border);
  background: var(--bento-panel-surface);
  color: var(--iisu-text);
  font-size: 12px;
  font-weight: 600;
  outline: none;
  box-sizing: border-box;
}

.bento-picker-search:focus {
  border-color: var(--bento-accent);
}

.bento-picker-search-clear {
  position: absolute;
  right: 6px;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--iisu-text-muted);
  font-size: 11px;
  cursor: pointer;
}

.bento-picker-filters {
  display: flex;
  align-items: center;
  gap: 5px;
  overflow-x: auto;
  scrollbar-width: none;
}

.bento-filter-chip {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--iisu-text-muted);
  background: var(--bento-panel-surface);
  border: 1.5px solid transparent;
  cursor: pointer;
  white-space: nowrap;
}

.bento-filter-chip.is-active {
  background: var(--bento-accent);
  color: var(--bento-accent-text);
}

.bento-filter-chip.is-danger {
  color: #dc2626;
}

.bento-filter-chip.gpfocus,
.bento-filter-chip:focus-visible,
.bento-filter-chip:hover {
  border-color: var(--bento-accent);
  outline: none;
}

.bento-picker-list-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px 14px;
}

.bento-picker-empty {
  padding: 28px;
  text-align: center;
  font-size: 12.5px;
  color: var(--iisu-text-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* Dense 3-column (Steam Deck) / 4-column (1080p+) software picker grid */
.bento-picker-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}

@media (min-width: 1080px) {
  .bento-picker-grid.is-dense {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.bento-picker-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  border-radius: 11px;
  background: var(--bento-panel-surface);
  border: 1.5px solid transparent;
  cursor: pointer;
  min-width: 0;
  transition: transform 130ms ease, border-color 130ms ease, background 130ms ease;
}

.bento-picker-card.is-selected {
  border-color: var(--bento-accent);
  background: rgba(56, 182, 255, 0.16);
}

.bento-picker-card.gpfocus,
.bento-picker-card:focus-visible,
.bento-picker-card:hover {
  transform: scale(1.015);
  border-color: var(--bento-accent);
  box-shadow: 0 0 0 2px var(--iisu-glow-color);
  outline: none;
}

.bento-picker-thumb {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--iisu-surface);
}

.bento-picker-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-picker-thumb-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
}

.bento-picker-info {
  flex: 1;
  min-width: 0;
}

.bento-picker-name {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-picker-tags {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 2px;
}

.bento-mini-tag {
  padding: 1px 5px;
  border-radius: 999px;
  font-size: 8.5px;
  font-weight: 700;
  background: rgba(120, 134, 150, 0.22);
  color: var(--iisu-text-muted);
}

.bento-mini-tag.is-green {
  background: rgba(16, 185, 129, 0.2);
  color: #059669;
}

.iisu-theme-iisu-dark .bento-mini-tag.is-green,
.iisu-theme-iisu-neon .bento-mini-tag.is-green {
  color: #34d399;
}

.bento-picker-check {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 900;
  flex-shrink: 0;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text-muted);
}

.bento-picker-check.is-checked {
  background: var(--bento-accent);
  border-color: transparent;
  color: var(--bento-accent-text);
}

.bento-picker-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 14px;
  border-top: 1px solid var(--bento-panel-border);
  flex-shrink: 0;
}

.bento-picker-count {
  font-size: 11.5px;
  color: var(--iisu-text-muted);
}

.bento-picker-count strong {
  color: var(--iisu-text);
}

.bento-picker-footer-actions {
  display: flex;
  align-items: center;
  gap: 7px;
}

.bento-picker-btn {
  height: 28px;
  padding: 0 13px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  color: var(--iisu-text);
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  cursor: pointer;
  white-space: nowrap;
}

.bento-picker-btn.is-primary {
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  border-color: transparent;
}

.bento-picker-btn.is-danger {
  color: #dc2626;
}

.bento-picker-btn.gpfocus,
.bento-picker-btn:focus-visible,
.bento-picker-btn:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

/* Folder Modal Specific */
.bento-folder-modal-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.bento-folder-color-dot {
  width: 14px;
  height: 14px;
  border-radius: 999px;
  flex-shrink: 0;
}

.bento-folder-name-input {
  flex: 1;
  min-width: 120px;
  max-width: 280px;
  height: 30px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1.5px solid var(--bento-panel-border);
  background: var(--bento-panel-surface);
  color: var(--iisu-text);
  font-size: 14px;
  font-weight: 800;
  outline: none;
}

.bento-folder-name-input:focus {
  border-color: var(--bento-accent);
}

.bento-folder-colors {
  display: flex;
  align-items: center;
  gap: 6px;
}

.bento-color-swatch {
  width: 20px;
  height: 20px;
  border-radius: 999px;
  border: 2px solid transparent;
  cursor: pointer;
  box-sizing: border-box;
}

.bento-color-swatch.is-active,
.bento-color-swatch.gpfocus,
.bento-color-swatch:hover {
  border-color: #ffffff;
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.45);
  transform: scale(1.12);
  outline: none;
}

.bento-folder-apps-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

@media (min-width: 1080px) {
  .bento-folder-apps-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}

.bento-folder-app-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px;
  border-radius: 14px;
  background: var(--bento-panel-surface);
  border: 1.5px solid transparent;
  cursor: pointer;
  transition: transform 140ms ease, border-color 140ms ease;
}

.bento-folder-app-card.gpfocus,
.bento-folder-app-card:focus-visible,
.bento-folder-app-card:hover {
  transform: scale(1.03);
  border-color: var(--bento-accent);
  box-shadow: 0 0 0 2px var(--iisu-glow-color);
  outline: none;
}

.bento-folder-app-art {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 10px;
  overflow: hidden;
  background: var(--iisu-surface);
}

.bento-folder-app-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-folder-app-name {
  font-size: 11px;
  font-weight: 700;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
}

/* Widget Picker Catalog */
.bento-widget-catalog {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.bento-widget-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 14px;
  background: var(--bento-panel-surface);
  border: 1.5px solid transparent;
  cursor: pointer;
  transition: transform 140ms ease, border-color 140ms ease;
}

.bento-widget-option.gpfocus,
.bento-widget-option:focus-visible,
.bento-widget-option:hover {
  transform: scale(1.02);
  border-color: var(--bento-accent);
  box-shadow: 0 0 0 2px var(--iisu-glow-color);
  outline: none;
}

.bento-widget-option-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.bento-widget-option-body {
  flex: 1;
  min-width: 0;
}

.bento-widget-option-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--iisu-text);
}

.bento-widget-option-desc {
  margin-top: 3px;
  font-size: 10.5px;
  line-height: 1.3;
  color: var(--iisu-text-muted);
}

/* SteamGridDB Modal & Media Hub (Dark Translucent Bento Reference Layout) */
.bento-sgdb-modal {
  width: min(860px, calc(100vw - 96px));
  height: min(560px, calc(100vh - var(--iisu-top-safe, 40px) - var(--iisu-bottom-safe, 40px)));
  border-radius: 18px;
  background: rgba(22, 24, 30, 0.95);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 14px 16px 16px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-sgdb-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 2px 2px 10px 2px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  flex-shrink: 0;
}

.bento-sgdb-bumper {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 22px;
  padding: 0 7px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.9);
  color: #14171f;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.02em;
  flex-shrink: 0;
}

.bento-sgdb-tabs {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 0;
}

.bento-sgdb-tab {
  height: 36px;
  padding: 0 16px;
  border-radius: 10px;
  background: transparent;
  border: 1.5px solid transparent;
  color: rgba(226, 232, 240, 0.55);
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease, transform 140ms ease;
}

.bento-sgdb-tab.is-active {
  background: rgba(255, 255, 255, 0.11);
  border-color: rgba(255, 255, 255, 0.14);
  color: #ffffff;
}

.bento-sgdb-tab.gpfocus,
.bento-sgdb-tab:focus-visible,
.bento-sgdb-tab:hover {
  background: rgba(255, 255, 255, 0.16);
  border-color: #ffffff;
  color: #ffffff;
  outline: none;
}

.bento-sgdb-toolbar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

.bento-sgdb-game-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.bento-sgdb-game-meta {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.bento-sgdb-shortcuts {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}

.bento-sgdb-shortcut-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px 0 4px;
  margin: 0;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(226, 232, 240, 0.85);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  box-sizing: border-box;
  cursor: pointer;
  user-select: none;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}

.bento-sgdb-shortcut-pill.is-active,
.bento-sgdb-shortcut-pill:hover {
  background: rgba(255, 255, 255, 0.16);
  border-color: rgba(255, 255, 255, 0.24);
  color: #ffffff;
}

.bento-sgdb-keycap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.92);
  color: #14171f;
  font-size: 10px;
  font-weight: 900;
  line-height: 1;
  box-sizing: border-box;
  flex-shrink: 0;
}

.bento-sgdb-keycap.is-wide {
  width: auto;
  min-width: 24px;
  padding: 0 5px;
}

.bento-sgdb-shortcut-label {
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

.bento-sgdb-game-name {
  font-size: 13px;
  font-weight: 700;
  color: rgba(241, 245, 249, 0.9);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-sgdb-game-resolved {
  font-size: 11.5px;
  color: rgba(203, 213, 225, 0.55);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-sgdb-search-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bento-sgdb-modal .bento-picker-search,
.bento-media-hub .bento-picker-search,
.bento-globals-panel .bento-picker-search {
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  color: #ffffff;
  border-radius: 10px;
}

.bento-sgdb-modal .bento-picker-search::placeholder,
.bento-media-hub .bento-picker-search::placeholder,
.bento-globals-panel .bento-picker-search::placeholder {
  color: rgba(203, 213, 225, 0.45);
}

.bento-sgdb-modal .bento-picker-empty {
  color: rgba(203, 213, 225, 0.65);
}

.bento-sgdb-key-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--bento-panel-surface);
  border: 1px solid var(--bento-panel-border);
}

.bento-sgdb-key-hint {
  font-size: 11px;
  color: rgba(203, 213, 225, 0.72);
}

.bento-sgdb-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.bento-sgdb-grid.is-wide {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.bento-sgdb-grid.is-portrait {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.bento-sgdb-grid.is-logo {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.bento-sgdb-grid.is-icon {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.bento-sgdb-card {
  position: relative;
  border-radius: 12px;
  overflow: hidden;
  aspect-ratio: 1 / 1;
  background: rgba(255, 255, 255, 0.055);
  border: 2px solid rgba(255, 255, 255, 0.07);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  transition: transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}

.bento-sgdb-grid.is-wide .bento-sgdb-card {
  aspect-ratio: 2.15 / 1;
}

.bento-sgdb-grid.is-portrait .bento-sgdb-card {
  aspect-ratio: 2 / 3;
}

.bento-sgdb-grid.is-logo .bento-sgdb-card {
  aspect-ratio: 16 / 9;
  padding: 10px;
  box-sizing: border-box;
}

.bento-sgdb-grid.is-icon .bento-sgdb-card {
  aspect-ratio: 1 / 1;
  padding: 8px;
  box-sizing: border-box;
}

.bento-sgdb-card.is-checker,
.bento-art-slot-thumb.is-checker {
  background-color: #20232b;
  background-image: linear-gradient(45deg, rgba(255, 255, 255, 0.06) 25%, transparent 25%),
    linear-gradient(-45deg, rgba(255, 255, 255, 0.06) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, rgba(255, 255, 255, 0.06) 75%),
    linear-gradient(-45deg, transparent 75%, rgba(255, 255, 255, 0.06) 75%);
  background-size: 14px 14px;
  background-position: 0 0, 0 7px, 7px -7px, -7px 0;
}

.bento-sgdb-card.is-selected {
  border-color: var(--bento-accent);
}

.bento-sgdb-card.gpfocus,
.bento-sgdb-card:focus-visible,
.bento-sgdb-card:hover {
  transform: scale(1.025);
  border-color: #ffffff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35), 0 8px 22px rgba(0, 0, 0, 0.45);
  outline: none;
}

.bento-sgdb-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-sgdb-grid.is-logo .bento-sgdb-card img,
.bento-sgdb-grid.is-icon .bento-sgdb-card img {
  object-fit: contain;
}

.bento-sgdb-status {
  font-size: 11px;
  font-weight: 700;
  color: var(--bento-accent);
}

.bento-sgdb-applying {
  position: absolute;
  inset: 0;
  background: rgba(8, 12, 22, 0.78);
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bento-sgdb-dim {
  position: absolute;
  right: 6px;
  bottom: 6px;
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(6, 10, 20, 0.78);
  color: #ffffff;
  font-size: 9px;
  font-weight: 800;
}

/* Custom Image Widget & Theme-Following Image Picker Modal */
.bento-widget.is-image.has-src {
  padding: 0;
  background: transparent;
}

.bento-widget-custom-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-widget.is-image.is-empty {
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 5px;
  padding: 12px;
}

.bento-image-widget-icon {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  background: var(--bento-panel-surface);
  border: 1px solid var(--bento-panel-border);
  color: var(--bento-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.bento-image-widget-title {
  font-size: 13px;
  font-weight: 800;
  color: var(--iisu-text);
}

.bento-image-widget-sub {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--iisu-text-muted);
}

.bento-image-modal {
  width: min(880px, calc(100vw - 80px));
  height: min(520px, calc(100vh - 96px));
  border-radius: 20px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 16px 18px 16px 18px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
  color: var(--iisu-text);
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-image-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--bento-panel-border);
  flex-shrink: 0;
}

.bento-image-modal-title {
  font-size: 20px;
  font-weight: 800;
  color: var(--iisu-text);
  letter-spacing: -0.02em;
}

.bento-image-clear-btn {
  height: 30px;
  padding: 0 12px;
  border-radius: 9px;
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  color: #dc2626;
  font-size: 11.5px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.iisu-theme-iisu-dark .bento-image-clear-btn,
.iisu-theme-iisu-neon .bento-image-clear-btn {
  color: #f87171;
}

.bento-image-clear-btn.gpfocus,
.bento-image-clear-btn:focus-visible,
.bento-image-clear-btn:hover {
  background: #dc2626;
  color: #ffffff;
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-image-url-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.bento-image-url-row .bento-picker-search {
  flex: 1;
  height: 34px;
  border-radius: 10px;
}

.bento-image-apply-btn {
  height: 34px;
  padding: 0 16px;
  border-radius: 10px;
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  border: 2px solid transparent;
  font-size: 12px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  box-sizing: border-box;
}

.bento-image-apply-btn.gpfocus,
.bento-image-apply-btn:focus-visible,
.bento-image-apply-btn:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-image-error {
  font-size: 11.5px;
  font-weight: 700;
  color: #ef4444;
  flex-shrink: 0;
}

.bento-image-section-label {
  font-size: 10.5px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--iisu-text-muted);
  flex-shrink: 0;
}

.bento-image-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px;
  scrollbar-width: none;
}

.bento-image-scroll::-webkit-scrollbar {
  display: none;
}

.bento-image-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 11px;
}

.bento-image-card {
  position: relative;
  aspect-ratio: 16 / 10;
  border-radius: 12px;
  overflow: hidden;
  background: var(--bento-panel-surface);
  border: 2px solid var(--bento-panel-border);
  cursor: pointer;
  box-sizing: border-box;
  transition: transform 130ms ease, border-color 130ms ease, box-shadow 130ms ease;
}

.bento-image-card.gpfocus,
.bento-image-card:focus-visible,
.bento-image-card:hover {
  transform: scale(1.035);
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
  z-index: 2;
}

.bento-image-card-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-image-card-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--iisu-text-muted);
  font-size: 11px;
  font-weight: 700;
}

.bento-image-card-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16px 8px 5px 8px;
  background: linear-gradient(
    to top,
    rgba(8, 12, 20, 0.88) 0%,
    rgba(8, 12, 20, 0.36) 60%,
    transparent 100%
  );
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  pointer-events: none;
}

.bento-image-card-name {
  font-size: 10px;
  font-weight: 700;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.bento-image-card-src {
  font-size: 8.5px;
  font-weight: 800;
  color: rgba(226, 232, 240, 0.82);
  white-space: nowrap;
  flex-shrink: 0;
}

/* Note Widget Editor Modal */
.bento-note-modal {
  width: 100%;
  max-width: 440px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  border-radius: 20px;
  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.34);
  overflow: hidden;
  color: var(--iisu-text);
  animation: bento-modal-in 180ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-note-textarea {
  width: 100%;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1.5px solid var(--bento-panel-border);
  background: var(--bento-panel-surface);
  color: var(--iisu-text);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.4;
  resize: vertical;
  box-sizing: border-box;
  outline: none;
}

.bento-note-textarea:focus {
  border-color: var(--bento-accent);
}

/* ==========================================================================
   iiSU-Style + Context Menu (Manage Media + W×H Size Drum Picker + Actions)
   ========================================================================== */
.bento-iisu-popup {
  width: 560px;
  max-width: 90vw;
  max-height: calc(100vh - var(--iisu-top-safe) - var(--iisu-bottom-safe) - 18px);
  border-radius: 20px;
  background: rgba(18, 20, 26, 0.94);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(22px);
  padding: 14px 16px 14px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: #f3f6fb;
  animation: bento-modal-in 160ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-iisu-popup-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 2px 4px 2px 4px;
  flex-shrink: 0;
}

.bento-iisu-popup-pencil {
  width: 17px;
  height: 17px;
  color: rgba(243, 246, 251, 0.88);
  flex-shrink: 0;
}

.bento-iisu-popup-title {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.015em;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Top Hero Split Block: [Gérer les Médias] | [W × H Drum Picker] */
.bento-iisu-hero-split {
  display: flex;
  align-items: stretch;
  min-height: 104px;
  border-radius: 15px;
  background: rgba(29, 32, 40, 0.92);
  border: 1.5px solid rgba(255, 255, 255, 0.11);
  overflow: hidden;
  flex-shrink: 0;
}

.bento-iisu-media-hero {
  flex: 1.25;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  box-sizing: border-box;
  cursor: pointer;
  border: 2px solid transparent;
  border-radius: 14px 0 0 14px;
  transition: background 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}

.bento-iisu-media-hero.gpfocus,
.bento-iisu-media-hero:focus-visible,
.bento-iisu-media-hero:hover {
  background: rgba(42, 47, 58, 0.98);
  border-color: #ffffff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35), 0 8px 22px rgba(0, 0, 0, 0.42);
  outline: none;
}

/* iiSU-inspired Manage Media gradient emblem */
.bento-iisu-media-glyph {
  width: 44px;
  height: 52px;
  display: flex;
  align-items: stretch;
  gap: 4px;
  flex-shrink: 0;
}

.bento-glyph-left {
  width: 21px;
  border-radius: 7px;
  background: linear-gradient(180deg, #f3f6fb 0%, #c8d1dc 100%);
  position: relative;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
}

.bento-glyph-left::after {
  content: "";
  position: absolute;
  bottom: 7px;
  left: 50%;
  transform: translateX(-50%);
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25);
}

.bento-glyph-right {
  width: 19px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.bento-glyph-tri-top {
  flex: 1.15;
  border-radius: 4px 10px 4px 4px;
  background: linear-gradient(135deg, #38e8ff 0%, #3b82f6 100%);
}

.bento-glyph-tri-bot {
  flex: 1;
  border-radius: 4px 4px 10px 4px;
  background: linear-gradient(135deg, #a855f7 0%, #6366f1 100%);
}

.bento-iisu-media-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.bento-iisu-media-title {
  font-size: 17px;
  font-weight: 800;
  color: #ffffff;
  line-height: 1.15;
}

.bento-iisu-media-sub {
  font-size: 11.5px;
  font-weight: 600;
  color: rgba(210, 218, 232, 0.65);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-iisu-hero-divider {
  width: 1.5px;
  background: rgba(255, 255, 255, 0.1);
  flex-shrink: 0;
}

/* Right Half: Vertical W × H Drum Size Pickers */
.bento-iisu-size-box {
  flex: 0.9;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px 14px;
  box-sizing: border-box;
}

.bento-drum-wheel {
  width: 44px;
  height: 82px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
  border: 2px solid rgba(255, 255, 255, 0.12);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 5px 0;
  box-sizing: border-box;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease, transform 140ms ease, box-shadow 140ms ease;
}

.bento-drum-wheel.gpfocus,
.bento-drum-wheel:focus-visible,
.bento-drum-wheel:hover {
  background: rgba(255, 255, 255, 0.16);
  border-color: #ffffff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35);
  transform: scale(1.04);
  outline: none;
}

.bento-drum-num {
  width: 100%;
  text-align: center;
  line-height: 1;
  user-select: none;
}

.bento-drum-num.is-adj {
  font-size: 13px;
  font-weight: 700;
  color: rgba(210, 218, 232, 0.38);
}

.bento-drum-num.is-current {
  font-size: 20px;
  font-weight: 900;
  color: #ffffff;
}

.bento-drum-x {
  font-size: 18px;
  font-weight: 800;
  color: rgba(243, 246, 251, 0.8);
}

/* Stacked Rounded Action Rows (iiSU App Settings / Add to Home style) */
.bento-iisu-menu-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 2px;
}

.bento-iisu-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 46px;
  padding: 7px 14px;
  border-radius: 13px;
  background: rgba(29, 32, 40, 0.88);
  border: 1.5px solid rgba(255, 255, 255, 0.09);
  color: #e6ecf5;
  cursor: pointer;
  box-sizing: border-box;
  flex-shrink: 0;
  transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.bento-iisu-row.gpfocus,
.bento-iisu-row:focus-visible,
.bento-iisu-row:hover {
  background: rgba(44, 49, 62, 0.98);
  border-color: #ffffff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35);
  color: #ffffff;
  outline: none;
}

.bento-iisu-row.is-danger {
  color: #f87171;
}

.bento-iisu-row.is-danger.gpfocus,
.bento-iisu-row.is-danger:focus-visible,
.bento-iisu-row.is-danger:hover {
  background: rgba(220, 38, 38, 0.9);
  border-color: #ffffff;
  color: #ffffff;
}

.bento-iisu-row-icon {
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: rgba(230, 236, 245, 0.85);
  flex-shrink: 0;
}

.bento-iisu-row-icon svg {
  width: 18px;
  height: 18px;
  display: block;
}

.bento-iisu-row-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.bento-iisu-row-title {
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-iisu-row-sub {
  font-size: 11px;
  font-weight: 500;
  color: rgba(196, 206, 222, 0.58);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-iisu-row-chevron {
  font-size: 18px;
  line-height: 1;
  color: rgba(210, 218, 232, 0.65);
  flex-shrink: 0;
}

.bento-iisu-subhead {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.08);
  border: 1.5px solid rgba(255, 255, 255, 0.1);
  color: #ffffff;
  font-size: 13.5px;
  font-weight: 800;
  cursor: pointer;
  flex-shrink: 0;
}

.bento-iisu-subhead.gpfocus,
.bento-iisu-subhead:focus-visible,
.bento-iisu-subhead:hover {
  background: rgba(44, 49, 62, 0.98);
  border-color: #ffffff;
  outline: none;
}

.bento-steam-menu-empty {
  padding: 18px 14px;
  text-align: center;
  font-size: 12px;
  color: rgba(200, 208, 219, 0.65);
}

/* ==========================================================================
   SteamGridDB Media Hub (Asymmetric Bento Layout Matching Reference)
   ========================================================================== */
.bento-media-hub {
  width: min(760px, calc(100vw - 110px));
  max-height: calc(100vh - var(--iisu-top-safe, 40px) - var(--iisu-bottom-safe, 40px));
  border-radius: 18px;
  background: rgba(22, 24, 30, 0.94);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 14px 16px 16px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-media-hub-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 2px 2px 10px 2px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  flex-shrink: 0;
}

.bento-media-hub-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.bento-media-hub-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0 11px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.92);
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.02em;
  flex-shrink: 0;
}

.bento-media-hub-title {
  font-size: 16px;
  font-weight: 700;
  color: rgba(248, 250, 252, 0.94);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.bento-media-hub-key-btn {
  height: 32px;
  padding: 0 12px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  color: rgba(226, 232, 240, 0.85);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
}

.bento-media-hub-key-btn.is-active {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
}

.bento-media-hub-key-btn.gpfocus,
.bento-media-hub-key-btn:focus-visible,
.bento-media-hub-key-btn:hover {
  background: rgba(255, 255, 255, 0.16);
  border-color: #ffffff;
  color: #ffffff;
  outline: none;
}

.bento-media-hub-key-btn.is-danger.gpfocus,
.bento-media-hub-key-btn.is-danger:focus-visible,
.bento-media-hub-key-btn.is-danger:hover {
  background: rgba(239, 68, 68, 0.24);
  border-color: rgba(248, 113, 113, 0.9);
  color: #ffffff;
}

.bento-media-hub-key-save {
  height: 34px;
  padding: 0 14px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.14);
  border: 1.5px solid rgba(255, 255, 255, 0.18);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: background 140ms ease, border-color 140ms ease;
}

.bento-media-hub-key-save.gpfocus,
.bento-media-hub-key-save:focus-visible,
.bento-media-hub-key-save:hover {
  background: #ffffff;
  color: #11151d;
  border-color: #ffffff;
  outline: none;
}

.bento-media-hub-key-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.1);
  flex-shrink: 0;
}

.bento-media-hub-status {
  font-size: 11.5px;
  font-weight: 700;
  color: rgba(226, 232, 240, 0.85);
  padding: 2px 4px;
  flex-shrink: 0;
}

.bento-media-hub-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: clamp(6px, 1.2vh, 10px);
  padding: 3px;
  scrollbar-width: none;
}

.bento-media-hub-body::-webkit-scrollbar {
  display: none;
}

/* Row 1: 1fr | 1fr | 2fr (Square | Icône | Hero) */
.bento-media-hub-row-1 {
  display: grid;
  grid-template-columns: 1fr 1fr 2fr;
  gap: 10px;
}

/* Row 2: 1fr | 1fr (Logo | Icône) — shorter than row 1 so action buttons never get clipped */
.bento-media-hub-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.bento-media-hub-row-2 .bento-media-hub-card {
  height: clamp(66px, 11.5vh, 104px);
}

.bento-media-hub-card {
  position: relative;
  height: clamp(86px, 17vh, 150px);
  flex-shrink: 0;
  border-radius: 14px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.055);
  border: 2px solid rgba(255, 255, 255, 0.07);
  box-sizing: border-box;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 140ms ease, border-color 140ms ease, background 140ms ease, box-shadow 140ms ease;
}

.bento-media-hub-card.is-transparent {
  background: rgba(255, 255, 255, 0.045);
}

.bento-media-hub-card.gpfocus,
.bento-media-hub-card:focus-visible,
.bento-media-hub-card:hover {
  border-color: #ffffff;
  background: rgba(255, 255, 255, 0.09);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35), 0 10px 26px rgba(0, 0, 0, 0.45);
  outline: none;
}

.bento-media-hub-card-visual {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.bento-media-hub-card-visual img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-media-hub-card-visual img.is-contain {
  width: 78%;
  height: 62%;
  object-fit: contain;
  margin-bottom: 18px;
}

.bento-media-hub-card-visual img.is-square-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.bento-media-hub-card-visual img.is-portrait-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
}

.bento-media-hub-placeholder {
  width: clamp(48px, 28%, 72px);
  height: clamp(34px, 5.5vh, 48px);
  margin-bottom: 18px;
  border-radius: 10px;
  border: 1.5px dashed rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.03);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bento-media-hub-placeholder-hint {
  font-size: 10.5px;
  font-weight: 700;
  color: rgba(226, 232, 240, 0.42);
  letter-spacing: 0.03em;
}

.bento-media-hub-dot {
  position: absolute;
  top: 9px;
  right: 9px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--bento-accent);
  box-shadow: 0 0 8px var(--bento-accent);
  z-index: 2;
}

.bento-media-hub-card-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 26px 10px 10px 10px;
  background: linear-gradient(
    to top,
    rgba(16, 18, 24, 0.88) 0%,
    rgba(16, 18, 24, 0.45) 55%,
    transparent 100%
  );
  display: flex;
  align-items: flex-end;
  justify-content: center;
  pointer-events: none;
  z-index: 2;
}

.bento-media-hub-card-label {
  font-size: 13.5px;
  font-weight: 600;
  color: rgba(241, 245, 249, 0.92);
  letter-spacing: 0.01em;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
}

/* Bottom 2-Column Utility Row */
.bento-media-hub-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 2px;
  flex-shrink: 0;
}

.bento-media-hub-action-btn {
  height: clamp(36px, 6vh, 46px);
  padding: 0 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  color: rgba(226, 232, 240, 0.82);
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.bento-media-hub-action-btn.gpfocus,
.bento-media-hub-action-btn:focus-visible,
.bento-media-hub-action-btn:hover {
  background: rgba(255, 255, 255, 0.11);
  border-color: #ffffff;
  color: #ffffff;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.25);
  outline: none;
}

.bento-media-hub-action-btn.is-danger.gpfocus,
.bento-media-hub-action-btn.is-danger:focus-visible,
.bento-media-hub-action-btn.is-danger:hover {
  background: rgba(239, 68, 68, 0.22);
  border-color: rgba(248, 113, 113, 0.92);
  color: #ffffff;
  box-shadow: 0 0 0 1px rgba(248, 113, 113, 0.35);
}

.bento-edit-nonapp-box {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 0;
}

/* ==========================================================================
   Restyled Library Screen (Same Theme & Bento DA as Home + SteamGridDB)
   ========================================================================== */
@keyframes bento-lib-slide-next {
  from {
    opacity: 0;
    transform: translate3d(20px, 0, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes bento-lib-slide-prev {
  from {
    opacity: 0;
    transform: translate3d(-20px, 0, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes bento-lib-search-in {
  from {
    opacity: 0;
    transform: translate3d(0, -6px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

.iisu-root.iisu-library-root {
  justify-content: flex-start;
}

.bento-lib-topbar {
  position: relative;
  z-index: 6;
  width: 100%;
  max-width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 18px 4px 18px;
  box-sizing: border-box;
  overflow: hidden;
  flex-shrink: 0;
}

.bento-lib-tabs-bar {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  padding: 3px 6px;
  border-radius: 13px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.14);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-sizing: border-box;
  overflow: hidden;
  flex-shrink: 1;
}

.bento-lib-bumper {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 20px;
  padding: 0 5px;
  border-radius: 6px;
  background: var(--iisu-text);
  color: var(--bento-panel-bg);
  font-size: 9.5px;
  font-weight: 900;
  line-height: 1;
  box-sizing: border-box;
  flex-shrink: 0;
  transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background 150ms ease, color 150ms ease;
}

.bento-lib-bumper.is-pulsing {
  transform: scale(0.9);
  background: var(--bento-accent);
  color: var(--bento-accent-text);
}

.bento-lib-tabs {
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  padding: 1px 0;
  overflow: hidden;
}

/* Smooth gliding pill indicator behind the active tab */
.bento-lib-tab-indicator {
  position: absolute;
  top: 1px;
  bottom: 1px;
  left: 0;
  border-radius: 8px;
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
  box-sizing: border-box;
  pointer-events: none;
  z-index: 0;
  will-change: transform, width;
}

.bento-lib-tab {
  position: relative;
  z-index: 1;
  height: 28px;
  padding: 0 10px;
  border-radius: 8px;
  background: transparent;
  border: none;
  color: var(--iisu-text-muted);
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  white-space: nowrap;
  box-sizing: border-box;
  transition: color 180ms ease;
}

.bento-lib-tab.is-active {
  color: var(--iisu-text);
  font-weight: 800;
}

.bento-lib-tab.gpfocus,
.bento-lib-tab:focus-visible,
.bento-lib-tab:hover {
  color: var(--iisu-text);
  outline: none;
  z-index: 2;
}

.bento-lib-tab.gpfocus::before,
.bento-lib-tab:focus-visible::before,
.bento-lib-tab:hover::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 8px;
  padding: 2px;
  background: linear-gradient(135deg, #38e8ff 0%, #3b82f6 38%, #8b5cf6 72%, #c084fc 100%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

.bento-lib-back-pill.gpfocus::before,
.bento-lib-back-pill:focus-visible::before,
.bento-lib-back-pill:hover::before,
.bento-lib-clear-btn.gpfocus::before,
.bento-lib-clear-btn:focus-visible::before,
.bento-lib-clear-btn:hover::before,
.bento-lib-more-btn.gpfocus::before,
.bento-lib-more-btn:focus-visible::before,
.bento-lib-more-btn:hover::before {
  content: "";
  position: absolute;
  inset: -2px;
  border-radius: inherit;
  padding: 2px;
  background: linear-gradient(135deg, #38e8ff 0%, #3b82f6 38%, #8b5cf6 72%, #c084fc 100%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

.bento-lib-shortcuts {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.bento-lib-shortcut-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 26px;
  padding: 0 8px 0 4px;
  margin: 0;
  border-radius: 8px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
  box-sizing: border-box;
  cursor: pointer;
  user-select: none;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  transition: background 140ms ease, border-color 140ms ease, transform 140ms ease;
}

.bento-lib-shortcut-pill.is-icon-only {
  padding: 0 7px 0 4px;
  gap: 5px;
}

.bento-lib-search-svg {
  display: block;
  flex-shrink: 0;
}

.bento-lib-shortcut-pill.is-active,
.bento-lib-shortcut-pill:hover {
  background: var(--bento-panel-surface);
  border-color: var(--bento-accent);
}

.bento-lib-keycap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  padding: 0;
  border-radius: 4.5px;
  background: var(--iisu-text);
  color: var(--bento-panel-bg);
  font-size: 9px;
  font-weight: 900;
  line-height: 1;
  box-sizing: border-box;
  flex-shrink: 0;
}

.bento-lib-keycap.is-wide {
  width: auto;
  min-width: 22px;
  padding: 0 4px;
}

.bento-lib-shortcut-label {
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

.bento-lib-count-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 26px;
  padding: 0 8px;
  border-radius: 8px;
  background: var(--bento-panel-surface);
  border: 1px solid var(--bento-panel-border);
  color: var(--iisu-text-muted);
  font-size: 10.5px;
  font-weight: 800;
  line-height: 1;
  box-sizing: border-box;
  white-space: nowrap;
}

.bento-lib-subbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 2px 18px 6px 18px;
  flex-shrink: 0;
}

.bento-lib-back-pill {
  position: relative;
  height: 28px;
  padding: 0 12px;
  border-radius: 9px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}

.bento-lib-back-pill.gpfocus,
.bento-lib-back-pill:focus-visible,
.bento-lib-back-pill:hover {
  border-color: transparent;
  box-shadow: 0 0 16px 1px var(--iisu-glow-color);
  outline: none;
}

.bento-lib-collection-title {
  font-size: 15px;
  font-weight: 800;
  color: var(--iisu-text);
}

.bento-lib-searchbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 18px 8px 18px;
  flex-shrink: 0;
  animation: bento-lib-search-in 160ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-lib-clear-btn {
  position: relative;
  height: 36px;
  padding: 0 14px;
  border-radius: 10px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  flex-shrink: 0;
}

.bento-lib-clear-btn.gpfocus,
.bento-lib-clear-btn:focus-visible,
.bento-lib-clear-btn:hover {
  border-color: transparent;
  box-shadow: 0 0 16px 1px var(--iisu-glow-color);
  outline: none;
}

.bento-lib-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 28px 34px 32px 34px;
  scroll-padding: 30px 0 34px 0;
  box-sizing: border-box;
  scrollbar-width: none;
}

.bento-lib-scroll::-webkit-scrollbar {
  display: none;
}

.bento-lib-stage {
  will-change: transform, opacity;
}

.bento-lib-stage.is-anim-next {
  animation: bento-lib-slide-next 210ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-lib-stage.is-anim-prev {
  animation: bento-lib-slide-prev 210ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-lib-grid {
  display: grid;
  gap: var(--bento-gap, 11px);
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.bento-lib-grid.is-cols-5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.bento-lib-grid.is-cols-6 {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.bento-lib-grid.is-cols-7 {
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

.bento-lib-collections-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--bento-gap, 11px);
}

.bento-lib-tile-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  min-width: 0;
  z-index: 2;
}

.bento-lib-tile-wrap.is-focused,
.bento-lib-tile-wrap:hover {
  z-index: 12;
}

.bento-lib-grid.is-portrait .bento-lib-tile-wrap {
  aspect-ratio: 2 / 3;
}

.bento-lib-tile {
  position: absolute !important;
  inset: 0;
  width: 100%;
  height: 100%;
}

.bento-lib-tile:hover {
  transform: translateZ(0) scale(1.028);
  z-index: 8;
}

.bento-lib-tile:hover .iisu-tile-ring {
  opacity: 1;
  box-shadow: 0 0 18px 2px var(--iisu-glow-color);
}

.iisu-root.glow-animated .bento-lib-tile:hover .iisu-tile-ring::before {
  animation: iisu-ring-spin 2.6s linear infinite;
}

.bento-lib-empty {
  padding: 54px 20px;
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  color: var(--iisu-text-muted);
}

.bento-lib-more-wrap {
  display: flex;
  justify-content: center;
  padding: 18px 0 6px 0;
}

.bento-lib-more-btn {
  position: relative;
  height: 36px;
  padding: 0 20px;
  border-radius: 12px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 12.5px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.bento-lib-more-btn.gpfocus,
.bento-lib-more-btn:focus-visible,
.bento-lib-more-btn:hover {
  border-color: transparent;
  box-shadow: 0 0 16px 1px var(--iisu-glow-color);
  outline: none;
}

/* ==========================================================================
   Steam-Style Collection Tiles (Tilted Mosaic + Duotone Tint + Count)
   ========================================================================== */
.bento-steam-col-card {
  position: relative;
  width: 100%;
  height: 100%;
  background: #141824;
  overflow: hidden;
  border-radius: inherit;
}

.bento-steam-col-mosaic {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 168%;
  height: 168%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  gap: 8px;
  transform: translate(-50%, -50%) rotate(-32deg);
  filter: grayscale(0.45) contrast(1.08) brightness(0.92);
  pointer-events: none;
}

.bento-steam-col-cell {
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.06);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.45);
}

.bento-steam-col-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-steam-col-tint {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.bento-steam-col-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse at center,
    rgba(8, 10, 18, 0.56) 0%,
    rgba(8, 10, 18, 0.42) 52%,
    rgba(6, 8, 14, 0.72) 100%
  );
  pointer-events: none;
}

.bento-steam-col-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 12px;
  text-align: center;
  box-sizing: border-box;
}

.bento-steam-col-name {
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #ffffff;
  line-height: 1.18;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.72);
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.bento-steam-col-count {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.68);
}

.iisu-tile-card.is-lib-hidden {
  filter: grayscale(0.55) brightness(0.76);
}

.bento-lib-hidden-badge {
  background: rgba(15, 23, 42, 0.86);
  color: #f8fafc;
  border: 1px solid rgba(255, 255, 255, 0.22);
}

.bento-iisu-popup.is-compact-col-menu {
  width: min(340px, calc(100vw - 48px));
  height: auto;
  align-self: center;
  padding: 14px 14px 14px 14px;
  gap: 8px;
}

.bento-iisu-popup.is-compact-col-menu .bento-iisu-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

/* Full-width Manage Media hero inside GameContextMenuModal when in Library mode */
.bento-iisu-media-hero:only-child {
  border-radius: 14px;
}

/* ==========================================================================
   Redesigned Minus (−) Menu: Theme-Unified Morphing Dock Rail + Right Panel
   + iiSU-Inspired Music Player Unified with Active Global Theme
   ========================================================================== */
.bento-overlay-backdrop.is-minus-shell {
  align-items: center;
  justify-content: flex-start;
  padding: calc(var(--iisu-top-safe, 40px) + 10px) 16px calc(var(--iisu-bottom-safe, 40px) + 10px) 14px;
  box-sizing: border-box;
}

.bento-minus-shell {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

.bento-minus-shell.has-panel {
  width: 100%;
  align-items: stretch;
}

/* Left Vertical Icon-Only Floating Dock Rail */
.bento-minus-rail {
  width: 78px;
  height: auto;
  align-self: center;
  flex-shrink: 0;
  border-radius: 20px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.34);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  padding: 10px 9px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  animation: bento-drawer-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-minus-rail-btn {
  width: 58px;
  height: 58px;
  border-radius: 15px;
  background: var(--bento-panel-surface);
  border: 2px solid var(--bento-panel-border);
  color: var(--iisu-text);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease, transform 140ms ease, box-shadow 140ms ease;
}

.bento-minus-rail-btn.is-active {
  background: var(--bento-accent);
  border-color: transparent;
  color: var(--bento-accent-text);
}

.bento-minus-rail-btn.gpfocus,
.bento-minus-rail-btn:focus-visible,
.bento-minus-rail-btn:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  transform: scale(1.04);
  outline: none;
  z-index: 2;
}

.bento-minus-rail-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.bento-minus-rail-btn.is-active .bento-minus-rail-icon {
  background: rgba(255, 255, 255, 0.2);
  color: var(--bento-accent-text);
}

/* Large Floating Right Content Panel (Theme-Unified) */
.bento-minus-panel {
  flex: 1;
  min-width: 0;
  height: 100%;
  border-radius: 22px;
  background: var(--bento-panel-bg);
  border: 1.5px solid var(--bento-panel-border);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.36);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  color: var(--iisu-text);
  animation: bento-modal-in 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bento-minus-split {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1.5px 1fr;
  overflow: hidden;
}

.bento-minus-single {
  flex: 1;
  min-height: 0;
  padding: 18px 20px 16px 20px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
}

/* ==========================================================================
   Music Player Section (iiSU Layout Unified with Active Global Theme)
   ========================================================================== */
.bento-music-shell {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 14px 16px 12px 16px;
  gap: 10px;
  box-sizing: border-box;
  overflow: hidden;
  color: var(--iisu-text);
}

.bento-music-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
}

.bento-music-tabs-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border-radius: 12px;
  background: var(--bento-panel-surface);
  border: 1px solid var(--bento-panel-border);
}

.bento-music-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
}

.bento-music-tab {
  height: 28px;
  padding: 0 12px;
  border-radius: 8px;
  background: transparent;
  border: 1.5px solid transparent;
  color: var(--iisu-text-muted);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}

.bento-music-tab.is-active {
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  border-color: transparent;
}

.bento-music-tab.gpfocus,
.bento-music-tab:focus-visible,
.bento-music-tab:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-music-top-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.bento-music-icon-btn {
  height: 32px;
  min-width: 34px;
  padding: 0 10px;
  border-radius: 9px;
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 11.5px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-sizing: border-box;
}

.bento-music-icon-btn.is-active {
  background: var(--bento-accent);
  border-color: transparent;
  color: var(--bento-accent-text);
}

.bento-music-icon-btn.gpfocus,
.bento-music-icon-btn:focus-visible,
.bento-music-icon-btn:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-music-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 196px 1fr;
  gap: 12px;
  overflow: hidden;
}

.bento-music-body.is-single-col {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.bento-music-sources-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  border-right: 1px solid var(--bento-panel-border);
  padding-right: 10px;
}

.bento-music-col-meta {
  font-size: 11px;
  font-weight: 700;
  color: var(--iisu-text-muted);
  padding: 0 4px;
  flex-shrink: 0;
}

.bento-music-sources-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 2px;
  scrollbar-width: none;
}

.bento-music-sources-list::-webkit-scrollbar {
  display: none;
}

.bento-music-source-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 9px;
  border-radius: 11px;
  background: var(--bento-panel-surface);
  border: 1.5px solid transparent;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 130ms ease, border-color 130ms ease, box-shadow 130ms ease;
}

.bento-music-source-row.is-active {
  border-color: var(--bento-accent);
}

.bento-music-source-row.gpfocus,
.bento-music-source-row:focus-visible,
.bento-music-source-row:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-music-source-thumb {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--bento-panel-bg);
  color: var(--bento-accent);
  font-size: 14px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.bento-music-source-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.bento-music-source-name {
  font-size: 12px;
  font-weight: 700;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-music-source-count {
  font-size: 10px;
  font-weight: 600;
  color: var(--iisu-text-muted);
}

.bento-music-tracks-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  min-height: 0;
}

.bento-music-tracks-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-shrink: 0;
  padding: 0 2px;
}

.bento-music-tracks-title {
  font-size: 17px;
  font-weight: 800;
  color: var(--iisu-text);
  letter-spacing: -0.02em;
}

.bento-music-tracks-sub {
  font-size: 11px;
  font-weight: 600;
  color: var(--iisu-text-muted);
}

.bento-music-tracks-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 3px;
  scrollbar-width: none;
}

.bento-music-tracks-list::-webkit-scrollbar {
  display: none;
}

.bento-music-track-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 38px;
  padding: 0 12px;
  border-radius: 10px;
  background: var(--bento-panel-surface);
  border: 1.5px solid transparent;
  color: var(--iisu-text);
  cursor: pointer;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.bento-music-track-row.is-playing {
  border-color: var(--bento-accent);
  color: var(--bento-accent);
}

.bento-music-track-row.gpfocus,
.bento-music-track-row:focus-visible,
.bento-music-track-row:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-music-track-num {
  width: 22px;
  font-size: 11px;
  font-weight: 800;
  color: var(--iisu-text-muted);
  text-align: center;
  flex-shrink: 0;
}

.bento-music-track-row.is-playing .bento-music-track-num {
  color: var(--bento-accent);
}

.bento-music-track-name {
  flex: 1;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-music-track-src {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--iisu-text-muted);
  flex-shrink: 0;
}

.bento-music-fav-star {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  color: var(--iisu-text-muted);
  opacity: 0.65;
  flex-shrink: 0;
  cursor: pointer;
  transition: color 130ms ease, opacity 130ms ease, transform 130ms ease;
}

.bento-music-fav-star.is-fav {
  color: var(--bento-accent);
  opacity: 1;
}

.bento-music-fav-star:hover {
  opacity: 1;
  transform: scale(1.12);
}

.bento-music-empty {
  padding: 24px 12px;
  text-align: center;
  font-size: 12px;
  color: var(--iisu-text-muted);
}

/* Bottom Now Playing Transport Bar + Dedicated Stick Volume Slider */
.bento-music-player-bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px 6px 2px 6px;
  border-top: 1px solid var(--bento-panel-border);
  flex-shrink: 0;
}

.bento-music-player-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.bento-music-volume-slider {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 28px;
  padding: 0 10px;
  border-radius: 10px;
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  box-sizing: border-box;
  cursor: pointer;
  transition: border-color 130ms ease, box-shadow 130ms ease, background 130ms ease;
}

.bento-music-volume-slider.gpfocus,
.bento-music-volume-slider:focus-visible,
.bento-music-volume-slider:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-music-vol-icon {
  font-size: 13px;
  line-height: 1;
  flex-shrink: 0;
  width: 18px;
  text-align: center;
}

.bento-music-vol-track {
  position: relative;
  flex: 1;
  height: 5px;
  border-radius: 999px;
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
  box-sizing: border-box;
}

.bento-music-vol-fill {
  position: absolute;
  top: -1px;
  bottom: -1px;
  left: -1px;
  border-radius: 999px;
  background: var(--bento-accent);
  pointer-events: none;
  transition: width 60ms linear;
}

.bento-music-vol-thumb {
  position: absolute;
  top: 50%;
  width: 13px;
  height: 13px;
  border-radius: 999px;
  background: #ffffff;
  border: 2px solid var(--bento-accent);
  transform: translate(-50%, -50%);
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.36);
  pointer-events: none;
  transition: left 60ms linear, transform 120ms ease;
}

.bento-music-volume-slider.gpfocus .bento-music-vol-thumb,
.bento-music-volume-slider:hover .bento-music-vol-thumb {
  transform: translate(-50%, -50%) scale(1.18);
}

.bento-music-vol-val {
  font-size: 11px;
  font-weight: 800;
  color: var(--iisu-text);
  min-width: 34px;
  text-align: right;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.bento-music-now {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.bento-music-now-art {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--bento-accent);
  color: var(--bento-accent-text);
  font-size: 17px;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.bento-music-now-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.bento-music-now-title {
  font-size: 13px;
  font-weight: 800;
  color: var(--iisu-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bento-music-now-sub {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--iisu-text-muted);
}

.bento-music-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.bento-music-ctrl-btn {
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 999px;
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 12px;
  line-height: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  cursor: pointer;
}

.bento-music-play-btn {
  width: 38px;
  height: 38px;
  padding: 0;
  border-radius: 999px;
  background: var(--bento-accent);
  border: 2px solid transparent;
  color: var(--bento-accent-text);
  font-size: 13px;
  font-weight: 900;
  line-height: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  cursor: pointer;
  box-shadow: 0 4px 14px var(--iisu-glow-color);
}

.bento-music-ctrl-btn svg,
.bento-music-play-btn svg,
.bento-music-icon-btn svg {
  display: block;
  flex-shrink: 0;
}

.bento-music-vol-pill {
  height: 30px;
  padding: 0 9px;
  border-radius: 9px;
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 10.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  white-space: nowrap;
}

.bento-music-vol-pill.is-active {
  background: var(--bento-accent);
  border-color: transparent;
  color: var(--bento-accent-text);
}

.bento-music-ctrl-btn.gpfocus,
.bento-music-ctrl-btn:hover,
.bento-music-play-btn.gpfocus,
.bento-music-play-btn:hover,
.bento-music-vol-pill.gpfocus,
.bento-music-vol-pill:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

/* ==========================================================================
   Global Theme Unification Overrides (Settings, + Menu, Picker, SGDB, Hub)
   ========================================================================== */
.bento-settings-modal,
.bento-globals-panel,
.bento-iisu-popup,
.bento-media-hub,
.bento-sgdb-modal,
.bento-picker-v2,
.bento-slot-add-modal {
  background: var(--bento-panel-bg) !important;
  border-color: var(--bento-panel-border) !important;
  color: var(--iisu-text) !important;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.36) !important;
}

.bento-settings-heading,
.bento-iisu-popup-title,
.bento-iisu-media-title,
.bento-drum-num.is-current,
.bento-media-hub-title,
.bento-sgdb-game-name,
.bento-picker-v2-title,
.bento-slot-add-title,
.bento-globals-hero-title {
  color: var(--iisu-text) !important;
}

.bento-settings-preview-meta,
.bento-globals-section-label,
.bento-iisu-media-sub,
.bento-iisu-row-sub,
.bento-drum-num.is-adj,
.bento-drum-x,
.bento-sgdb-game-resolved,
.bento-sgdb-key-hint,
.bento-slot-add-meta,
.bento-media-hub-status,
.bento-globals-hero-sub {
  color: var(--iisu-text-muted) !important;
}

.bento-settings-divider,
.bento-iisu-hero-divider {
  background: var(--bento-panel-border) !important;
}

.bento-sgdb-topbar,
.bento-media-hub-topbar,
.bento-picker-v2-topbar {
  border-bottom-color: var(--bento-panel-border) !important;
}

.bento-settings-row,
.bento-iisu-row,
.bento-iisu-hero-split,
.bento-globals-hero-card,
.bento-media-hub-key-btn,
.bento-media-hub-key-panel,
.bento-media-hub-action-btn,
.bento-media-hub-badge,
.bento-sgdb-shortcut-pill,
.bento-drum-wheel,
.bento-globals-sgdb-status {
  background: var(--bento-panel-surface) !important;
  border-color: var(--bento-panel-border) !important;
  color: var(--iisu-text) !important;
}

.bento-settings-row-val,
.bento-iisu-row-icon,
.bento-iisu-row-chevron,
.bento-globals-chevron {
  color: var(--iisu-text-muted) !important;
}

.bento-settings-row.gpfocus .bento-settings-row-val,
.bento-settings-row:hover .bento-settings-row-val {
  color: var(--iisu-text) !important;
}

.bento-settings-row.is-active {
  border-color: var(--bento-accent) !important;
}

.bento-settings-row.gpfocus,
.bento-settings-row:hover,
.bento-iisu-row.gpfocus,
.bento-iisu-row:hover,
.bento-iisu-media-hero.gpfocus,
.bento-iisu-media-hero:hover,
.bento-drum-wheel.gpfocus,
.bento-drum-wheel:hover,
.bento-media-hub-card.gpfocus,
.bento-media-hub-card:hover,
.bento-media-hub-action-btn.gpfocus,
.bento-media-hub-action-btn:hover,
.bento-media-hub-key-btn.gpfocus,
.bento-media-hub-key-btn:hover,
.bento-sgdb-tab.gpfocus,
.bento-sgdb-tab:hover,
.bento-sgdb-card.gpfocus,
.bento-sgdb-card:hover,
.bento-picker-v2-tile.gpfocus,
.bento-picker-v2-tile:hover {
  border-color: #ffffff !important;
  box-shadow: var(--bento-focus-shadow) !important;
  color: var(--iisu-text) !important;
}

.bento-sgdb-bumper,
.bento-sgdb-keycap {
  background: var(--iisu-text) !important;
  color: var(--bento-panel-bg) !important;
}

.bento-sgdb-tab {
  color: var(--iisu-text-muted) !important;
}

.bento-sgdb-tab.is-active {
  background: var(--bento-panel-surface) !important;
  border-color: var(--bento-panel-border) !important;
  color: var(--iisu-text) !important;
}

.bento-media-hub-key-save {
  background: var(--bento-accent) !important;
  color: var(--bento-accent-text) !important;
  border-color: transparent !important;
}

.bento-sgdb-modal .bento-steam-textfield input,
.bento-media-hub .bento-steam-textfield input,
.bento-globals-panel .bento-steam-textfield input,
.bento-picker-v2 .bento-steam-textfield input,
.bento-minus-panel .bento-steam-textfield input {
  background: var(--bento-panel-bg) !important;
  border-color: var(--bento-panel-border) !important;
  color: var(--iisu-text) !important;
}

.bento-settings-row.is-danger,
.bento-iisu-row.is-danger,
.bento-media-hub-action-btn.is-danger {
  color: #dc2626 !important;
}

.iisu-theme-iisu-dark .bento-settings-row.is-danger,
.iisu-theme-iisu-neon .bento-settings-row.is-danger,
.iisu-theme-iisu-dark .bento-iisu-row.is-danger,
.iisu-theme-iisu-neon .bento-iisu-row.is-danger,
.iisu-theme-iisu-dark .bento-media-hub-action-btn.is-danger,
.iisu-theme-iisu-neon .bento-media-hub-action-btn.is-danger {
  color: #f87171 !important;
}

.bento-settings-row.is-danger.gpfocus,
.bento-settings-row.is-danger:hover,
.bento-iisu-row.is-danger.gpfocus,
.bento-iisu-row.is-danger:hover,
.bento-media-hub-action-btn.is-danger.gpfocus,
.bento-media-hub-action-btn.is-danger:hover {
  background: rgba(220, 38, 38, 0.9) !important;
  color: #ffffff !important;
  border-color: #ffffff !important;
}

/* Soft Rose Theme Refinement: replace pink outlines with subtle tinted fills & neutral borders */
.iisu-theme-iisu-neon .bento-settings-row.is-active,
.iisu-theme-iisu-neon .bento-music-source-row.is-active,
.iisu-theme-iisu-neon .bento-music-track-row.is-playing,
.iisu-theme-iisu-neon .bento-lib-shortcut-pill.is-active {
  background: rgba(217, 75, 140, 0.16) !important;
  border-color: rgba(226, 214, 245, 0.28) !important;
  color: var(--iisu-text) !important;
}

.iisu-theme-iisu-neon .bento-settings-row.is-active.gpfocus,
.iisu-theme-iisu-neon .bento-settings-row.is-active:hover,
.iisu-theme-iisu-neon .bento-music-source-row.is-active.gpfocus,
.iisu-theme-iisu-neon .bento-music-source-row.is-active:hover,
.iisu-theme-iisu-neon .bento-music-track-row.is-playing.gpfocus,
.iisu-theme-iisu-neon .bento-music-track-row.is-playing:hover {
  border-color: #ffffff !important;
}

.iisu-theme-iisu-neon .bento-music-play-btn {
  box-shadow: 0 4px 14px rgba(217, 75, 140, 0.32);
}

.iisu-theme-iisu-neon .bento-music-source-thumb,
.iisu-theme-iisu-neon .bento-music-track-row.is-playing .bento-music-track-num {
  color: #f08ab8;
}

/* ==========================================================================
   Android-Style Pages Manager (Miniature Live Grid Cards + Home Footer Bar)
   ========================================================================== */
.bento-pages-android-shell {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px 18px 14px 18px;
  gap: 12px;
  box-sizing: border-box;
  overflow: hidden;
  color: var(--iisu-text);
}

.bento-pages-android-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}

.bento-pages-android-titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.bento-pages-android-hints {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--iisu-text-muted);
  letter-spacing: 0.01em;
}

.bento-pages-loop-pill {
  height: 32px;
  padding: 0 13px;
  border-radius: 10px;
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 11.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.bento-pages-loop-pill.is-active {
  background: var(--bento-accent);
  border-color: transparent;
  color: var(--bento-accent-text);
}

.bento-pages-loop-pill.gpfocus,
.bento-pages-loop-pill:focus-visible,
.bento-pages-loop-pill:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-pages-android-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 4px 2px 8px 2px;
  box-sizing: border-box;
  scrollbar-width: none;
}

.bento-pages-android-scroll::-webkit-scrollbar {
  display: none;
}

.bento-pages-android-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.bento-android-page-card {
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  background: var(--bento-panel-surface);
  border: 2px solid var(--bento-panel-border);
  overflow: hidden;
  cursor: pointer;
  box-sizing: border-box;
  transition: transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease, background 140ms ease;
}

.bento-android-page-card.gpfocus,
.bento-android-page-card:focus-visible,
.bento-android-page-card:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  transform: scale(1.025);
  outline: none;
  z-index: 2;
}

.bento-android-page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 7px 10px 5px 10px;
}

.bento-android-page-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--iisu-text);
  line-height: 1;
}

.bento-android-page-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--bento-accent);
  flex-shrink: 0;
}

.bento-android-page-count {
  font-size: 10px;
  font-weight: 600;
  color: var(--iisu-text-muted);
  line-height: 1;
}

.bento-android-page-grid {
  position: relative;
  display: grid;
  gap: 3px;
  margin: 0 9px 8px 9px;
  padding: 5px;
  border-radius: 10px;
  background: var(--bento-panel-bg);
  border: 1px solid var(--bento-panel-border);
  box-sizing: border-box;
  overflow: hidden;
}

.bento-android-mini-slot {
  border-radius: 4px;
  background: var(--bento-slot-bg);
  border: 1px solid var(--bento-panel-border);
  opacity: 0.45;
  min-width: 0;
  min-height: 0;
}

.bento-android-mini-tile {
  position: relative;
  z-index: 1;
  border-radius: 4.5px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bento-widget-bg);
  color: var(--iisu-text);
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
}

.bento-android-mini-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bento-android-mini-text {
  font-size: 7.5px;
  font-weight: 900;
  color: #ffffff;
  letter-spacing: -0.02em;
}

.bento-android-mini-tile.is-folder {
  background: var(--bento-panel-surface);
  border: 1px solid var(--bento-panel-border);
}

.bento-android-mini-tile.is-widget {
  background: var(--bento-panel-surface);
  border: 1px solid var(--bento-panel-border);
}

.bento-android-mini-widget-bar {
  width: 56%;
  height: 3px;
  border-radius: 999px;
  background: var(--bento-accent);
  opacity: 0.72;
}

/* Iconic Android bottom Home indicator strip */
.bento-android-home-bar {
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  background: var(--bento-panel-bg);
  border-top: 1px solid var(--bento-panel-border);
  color: var(--iisu-text-muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.02em;
  flex-shrink: 0;
}

.bento-android-home-bar.is-home {
  background: var(--iisu-text);
  color: var(--bento-panel-bg);
  border-top-color: transparent;
}

.bento-android-home-label {
  text-transform: uppercase;
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.04em;
}

/* "+" Add New Page Card */
.bento-android-page-card.is-add {
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 148px;
  background: var(--bento-slot-bg);
  border-style: dashed;
  color: var(--iisu-text-muted);
}

.bento-android-page-card.is-add.gpfocus,
.bento-android-page-card.is-add:hover {
  border-style: solid;
  color: var(--iisu-text);
}

.bento-android-add-plus {
  font-size: 28px;
  font-weight: 400;
  line-height: 1;
}

.bento-android-add-label {
  font-size: 11px;
  font-weight: 700;
}

/* ==========================================================================
   Settings Controls: Toggles, Steppers (< >), Chevrons (>), & Confirm Modal
   ========================================================================== */
.bento-setting-toggle {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.28);
  border: 1.5px solid var(--bento-panel-border);
  box-sizing: border-box;
  flex-shrink: 0;
  transition: background 150ms ease, border-color 150ms ease;
}

.bento-setting-toggle.is-on {
  background: var(--bento-accent);
  border-color: transparent;
}

.bento-setting-toggle-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 15px;
  height: 15px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bento-setting-toggle.is-on .bento-setting-toggle-thumb {
  transform: translateX(16px);
}

.bento-setting-stepper {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.bento-setting-stepper-val {
  font-size: 12px;
  font-weight: 700;
  color: var(--iisu-text);
  min-width: 36px;
  text-align: center;
}

.bento-setting-arrow {
  font-size: 15px;
  font-weight: 800;
  color: var(--iisu-text-muted);
  line-height: 1;
}

.bento-setting-chev-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.bento-setting-chev {
  font-size: 17px;
  font-weight: 700;
  color: var(--iisu-text-muted);
  line-height: 1;
}

/* Primary Play Row Accent in Game Context Menu */
.bento-iisu-row.is-primary-play {
  background: var(--bento-accent) !important;
  color: var(--bento-accent-text) !important;
  border-color: transparent !important;
  min-height: 44px;
}

.bento-iisu-row.is-primary-play .bento-iisu-row-icon,
.bento-iisu-row.is-primary-play .bento-iisu-row-title {
  color: var(--bento-accent-text) !important;
}

.bento-iisu-row.is-primary-play.gpfocus,
.bento-iisu-row.is-primary-play:hover {
  border-color: #ffffff !important;
  box-shadow: var(--bento-focus-shadow) !important;
}

/* Destructive Confirmation Modal (Amber / Red tint) */
.bento-iisu-popup.is-confirm-danger {
  width: min(380px, calc(100vw - 48px));
  height: auto;
  padding: 18px 20px;
  gap: 10px;
  border-color: rgba(245, 158, 11, 0.45) !important;
}

.bento-confirm-badge {
  display: inline-flex;
  align-self: flex-start;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(245, 158, 11, 0.42);
  color: #fbbf24;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.bento-confirm-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--iisu-text);
  line-height: 1.2;
}

.bento-confirm-desc {
  font-size: 12px;
  font-weight: 500;
  color: var(--iisu-text-muted);
  line-height: 1.4;
}

.bento-confirm-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 6px;
}

.bento-confirm-btn {
  height: 38px;
  border-radius: 11px;
  background: var(--bento-panel-surface);
  border: 1.5px solid var(--bento-panel-border);
  color: var(--iisu-text);
  font-size: 12.5px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.bento-confirm-btn.is-danger {
  background: rgba(220, 38, 38, 0.2);
  border-color: rgba(248, 113, 113, 0.55);
  color: #fca5a5;
}

.bento-confirm-btn.gpfocus,
.bento-confirm-btn:focus-visible,
.bento-confirm-btn:hover {
  border-color: #ffffff;
  box-shadow: var(--bento-focus-shadow);
  outline: none;
}

.bento-confirm-btn.is-danger.gpfocus,
.bento-confirm-btn.is-danger:focus-visible,
.bento-confirm-btn.is-danger:hover {
  background: #dc2626;
  border-color: #ffffff;
  color: #ffffff;
}

/* Improved truncation & readability in compact widgets */
.bento-ach-w-title,
.bento-ach-w-compact-name {
  font-size: clamp(10px, 1.35vmin, 12.5px);
}

.bento-stat-label {
  font-size: clamp(9px, 1.2vmin, 11px);
  white-space: nowrap;
}
`;

export function injectIisuStyles(targetDoc?: Document | null): void {
  const docs: Document[] = [];
  if (targetDoc?.head) {
    docs.push(targetDoc);
  }
  if (document?.head && !docs.includes(document)) {
    docs.push(document);
  }
  try {
    const popups = (window as any).g_PopupManager?.m_mapPopups;
    if (popups && typeof popups.forEach === "function") {
      popups.forEach((popup: any) => {
        const pdoc: Document | undefined = popup?.window?.document;
        if (pdoc?.head && !docs.includes(pdoc)) {
          docs.push(pdoc);
        }
      });
    }
  } catch {
    // ignore
  }

  for (const doc of docs) {
    try {
      let el = doc.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
      if (!el) {
        el = doc.createElement("style");
        el.id = STYLE_ELEMENT_ID;
        doc.head.appendChild(el);
      }
      if (el.textContent !== IISU_CSS) {
        el.textContent = IISU_CSS;
      }
      injectedDocs.add(doc);
    } catch {
      // ignore closed/detached popup documents
    }
  }
}

export function removeIisuStyles(): void {
  injectedDocs.forEach((doc) => {
    try {
      const el = doc.getElementById(STYLE_ELEMENT_ID);
      if (el && el.parentNode) {
        el.parentNode.removeChild(el);
      }
    } catch {
      // ignore
    }
  });
  injectedDocs.clear();
}

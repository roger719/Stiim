import { BentoWidgetType, IisuTilePlacement, TileShapeId } from "./settings";

export const GRID_COLS = 5;
export const GRID_ROWS = 3;

export interface GridRect {
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}

export type NavDir = "left" | "right" | "up" | "down";

/**
 * Exact 5x3 asymmetric Bento layout matching the user's mockup:
 * Row 0: [1x1] [  2x2  ] [  2x1  ]
 * Row 1: [1x1] [ (2x2) ] [1x1][1x1]
 * Row 2: [1x1] [1x1] [  2x1  ] [1x1]
 */
export const MOCKUP_TEMPLATE_SLOTS: GridRect[] = [
  { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
  { col: 1, row: 0, colSpan: 2, rowSpan: 2 },
  { col: 3, row: 0, colSpan: 2, rowSpan: 1 },
  { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
  { col: 3, row: 1, colSpan: 1, rowSpan: 1 },
  { col: 4, row: 1, colSpan: 1, rowSpan: 1 },
  { col: 0, row: 2, colSpan: 1, rowSpan: 1 },
  { col: 1, row: 2, colSpan: 1, rowSpan: 1 },
  { col: 2, row: 2, colSpan: 2, rowSpan: 1 },
  { col: 4, row: 2, colSpan: 1, rowSpan: 1 },
];

/**
 * Balanced 6x3 (3x6) asymmetric Bento layout (12 tiles covering all 18 cells):
 * Row 0: [1x1] [  2x2  ] [  2x1  ] [1x1]
 * Row 1: [1x1] [ (2x2) ] [1x1][1x1][1x1]
 * Row 2: [1x1] [1x1] [  2x1  ] [1x1][1x1]
 */
export const MOCKUP_TEMPLATE_SLOTS_6X3: GridRect[] = [
  { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
  { col: 1, row: 0, colSpan: 2, rowSpan: 2 },
  { col: 3, row: 0, colSpan: 2, rowSpan: 1 },
  { col: 5, row: 0, colSpan: 1, rowSpan: 1 },
  { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
  { col: 3, row: 1, colSpan: 1, rowSpan: 1 },
  { col: 4, row: 1, colSpan: 1, rowSpan: 1 },
  { col: 5, row: 1, colSpan: 1, rowSpan: 1 },
  { col: 0, row: 2, colSpan: 1, rowSpan: 1 },
  { col: 1, row: 2, colSpan: 1, rowSpan: 1 },
  { col: 2, row: 2, colSpan: 2, rowSpan: 1 },
  { col: 4, row: 2, colSpan: 1, rowSpan: 1 },
  { col: 5, row: 2, colSpan: 1, rowSpan: 1 },
];

export function getMockupTemplateSlots(cols = GRID_COLS): GridRect[] {
  return cols >= 6 ? MOCKUP_TEMPLATE_SLOTS_6X3 : MOCKUP_TEMPLATE_SLOTS;
}

export const SIZE_CYCLE: Array<{ colSpan: number; rowSpan: number }> = [
  { colSpan: 1, rowSpan: 1 },
  { colSpan: 2, rowSpan: 1 },
  { colSpan: 1, rowSpan: 2 },
  { colSpan: 2, rowSpan: 2 },
  { colSpan: 3, rowSpan: 1 },
];

export function clampTile(
  tile: IisuTilePlacement,
  cols = GRID_COLS,
  rows = GRID_ROWS
): IisuTilePlacement {
  const colSpan = Math.max(1, Math.min(cols, Math.round(tile.colSpan || 1)));
  const rowSpan = Math.max(1, Math.min(rows, Math.round(tile.rowSpan || 1)));
  const col = Math.max(0, Math.min(cols - colSpan, Math.round(tile.col || 0)));
  const row = Math.max(0, Math.min(rows - rowSpan, Math.round(tile.row || 0)));
  const page = Math.max(0, Math.round(tile.page || 0));
  return {
    ...tile,
    page,
    col,
    row,
    colSpan,
    rowSpan,
  };
}

export function rectsOverlap(a: GridRect, b: GridRect): boolean {
  return (
    a.col < b.col + b.colSpan &&
    a.col + a.colSpan > b.col &&
    a.row < b.row + b.rowSpan &&
    a.row + a.rowSpan > b.row
  );
}

export function tilesOverlap(
  a: IisuTilePlacement,
  b: IisuTilePlacement
): boolean {
  return a.page === b.page && rectsOverlap(a, b);
}

export function fitsOnPage(
  tiles: IisuTilePlacement[],
  page: number,
  rect: GridRect,
  excludeId?: string,
  cols = GRID_COLS,
  rows = GRID_ROWS
): boolean {
  if (
    rect.col < 0 ||
    rect.row < 0 ||
    rect.col + rect.colSpan > cols ||
    rect.row + rect.rowSpan > rows
  ) {
    return false;
  }
  for (const t of tiles) {
    if (t.page !== page) continue;
    if (excludeId !== undefined && t.id === excludeId) continue;
    if (rectsOverlap(t, rect)) return false;
  }
  return true;
}

export function findFreeSlotOnPage(
  tiles: IisuTilePlacement[],
  page: number,
  colSpan: number,
  rowSpan: number,
  excludeId?: string,
  cols = GRID_COLS,
  rows = GRID_ROWS
): { col: number; row: number } | null {
  for (let r = 0; r <= rows - rowSpan; r++) {
    for (let c = 0; c <= cols - colSpan; c++) {
      if (
        fitsOnPage(
          tiles,
          page,
          { col: c, row: r, colSpan, rowSpan },
          excludeId,
          cols,
          rows
        )
      ) {
        return { col: c, row: r };
      }
    }
  }
  return null;
}

export function findFirstFreePlacement(
  tiles: IisuTilePlacement[],
  startPage: number,
  colSpan = 1,
  rowSpan = 1,
  excludeId?: string,
  cols = GRID_COLS,
  rows = GRID_ROWS
): { page: number; col: number; row: number } {
  const maxPage = Math.max(
    startPage,
    tiles.reduce((m, t) => Math.max(m, t.page), 0)
  );

  for (let p = Math.max(0, startPage); p <= maxPage + 1; p++) {
    const slot = findFreeSlotOnPage(
      tiles,
      p,
      colSpan,
      rowSpan,
      excludeId,
      cols,
      rows
    );
    if (slot) {
      return { page: p, col: slot.col, row: slot.row };
    }
  }
  return { page: maxPage + 1, col: 0, row: 0 };
}

function placeDisplacedTile(
  settled: IisuTilePlacement[],
  displaced: IisuTilePlacement,
  preferredPage: number,
  cols = GRID_COLS,
  rows = GRID_ROWS
): IisuTilePlacement {
  const samePageSlot = findFreeSlotOnPage(
    settled,
    preferredPage,
    displaced.colSpan,
    displaced.rowSpan,
    undefined,
    cols,
    rows
  );
  if (samePageSlot) {
    return {
      ...displaced,
      page: preferredPage,
      col: samePageSlot.col,
      row: samePageSlot.row,
    };
  }

  const nextPlacement = findFirstFreePlacement(
    settled,
    preferredPage + 1,
    displaced.colSpan,
    displaced.rowSpan,
    undefined,
    cols,
    rows
  );
  return {
    ...displaced,
    page: nextPlacement.page,
    col: nextPlacement.col,
    row: nextPlacement.row,
  };
}

export function sanitizeTiles(
  rawTiles: IisuTilePlacement[],
  cols = GRID_COLS,
  rows = GRID_ROWS
): IisuTilePlacement[] {
  const seen = new Set<string>();
  const settled: IisuTilePlacement[] = [];

  for (const raw of rawTiles) {
    if (!raw || typeof raw.id !== "string" || seen.has(raw.id)) continue;
    seen.add(raw.id);
    const clamped = clampTile(raw, cols, rows);
    if (fitsOnPage(settled, clamped.page, clamped, undefined, cols, rows)) {
      settled.push(clamped);
    } else {
      settled.push(placeDisplacedTile(settled, clamped, clamped.page, cols, rows));
    }
  }

  return settled;
}

export function addSoftwareTile(
  tiles: IisuTilePlacement[],
  appId: number,
  preferredTarget?: { page: number; col?: number; row?: number },
  cols = GRID_COLS,
  rows = GRID_ROWS
): IisuTilePlacement[] {
  const id = `app-${appId}`;
  if (
    tiles.some((t) => t.id === id || (t.kind === "app" && t.appId === appId))
  ) {
    return tiles;
  }

  const targetPage = Math.max(0, preferredTarget?.page ?? 0);

  if (
    preferredTarget &&
    typeof preferredTarget.col === "number" &&
    typeof preferredTarget.row === "number"
  ) {
    const candidate = clampTile(
      {
        id,
        kind: "app",
        appId,
        page: targetPage,
        col: preferredTarget.col,
        row: preferredTarget.row,
        colSpan: 1,
        rowSpan: 1,
      },
      cols,
      rows
    );
    if (fitsOnPage(tiles, candidate.page, candidate, undefined, cols, rows)) {
      return [...tiles, candidate];
    }
  }

  const free = findFirstFreePlacement(tiles, targetPage, 1, 1, undefined, cols, rows);
  return [
    ...tiles,
    {
      id,
      kind: "app",
      appId,
      page: free.page,
      col: free.col,
      row: free.row,
      colSpan: 1,
      rowSpan: 1,
    },
  ];
}

export interface NavGridItem {
  id: string;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}

export function addFolderTile(
  tiles: IisuTilePlacement[],
  folderName: string,
  folderColor: string,
  folderAppIds: number[],
  preferredPage = 0,
  cols = GRID_COLS,
  rows = GRID_ROWS,
  preferredTarget?: { page: number; col?: number; row?: number }
): { tiles: IisuTilePlacement[]; folderId: string } {
  const folderId = `folder-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const targetPage = Math.max(0, preferredTarget?.page ?? preferredPage);
  let placement: { page: number; col: number; row: number } | null = null;
  if (
    preferredTarget &&
    typeof preferredTarget.col === "number" &&
    typeof preferredTarget.row === "number"
  ) {
    const candidate = clampTile(
      {
        id: folderId,
        kind: "folder",
        page: targetPage,
        col: preferredTarget.col,
        row: preferredTarget.row,
        colSpan: 1,
        rowSpan: 1,
      },
      cols,
      rows
    );
    if (fitsOnPage(tiles, candidate.page, candidate, undefined, cols, rows)) {
      placement = {
        page: candidate.page,
        col: candidate.col,
        row: candidate.row,
      };
    }
  }
  const free =
    placement ??
    findFirstFreePlacement(tiles, targetPage, 1, 1, undefined, cols, rows);
  const nextTile: IisuTilePlacement = {
    id: folderId,
    kind: "folder",
    folderName: folderName.trim() || "Nouveau dossier",
    folderColor: folderColor || "#38b6ff",
    folderAppIds: [...folderAppIds],
    page: free.page,
    col: free.col,
    row: free.row,
    colSpan: 1,
    rowSpan: 1,
  };
  return { tiles: [...tiles, nextTile], folderId };
}

export function updateFolderTile(
  tiles: IisuTilePlacement[],
  folderId: string,
  updates: {
    folderName?: string;
    folderColor?: string;
    folderAppIds?: number[];
  }
): IisuTilePlacement[] {
  return tiles.map((t) => {
    if (t.id !== folderId || t.kind !== "folder") return t;
    return {
      ...t,
      folderName:
        updates.folderName !== undefined ? updates.folderName : t.folderName,
      folderColor:
        updates.folderColor !== undefined ? updates.folderColor : t.folderColor,
      folderAppIds:
        updates.folderAppIds !== undefined
          ? updates.folderAppIds
          : t.folderAppIds,
    };
  });
}

export function addWidgetTile(
  tiles: IisuTilePlacement[],
  widgetType: BentoWidgetType,
  defaultColSpan: number,
  defaultRowSpan: number,
  preferredPage = 0,
  widgetText = "",
  cols = GRID_COLS,
  rows = GRID_ROWS,
  preferredTarget?: { page: number; col?: number; row?: number }
): { tiles: IisuTilePlacement[]; widgetId: string } {
  const widgetId = `widget-${widgetType}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 5)}`;

  const targetPage = Math.max(0, preferredTarget?.page ?? preferredPage);
  let placement: { page: number; col: number; row: number } | null = null;
  if (
    preferredTarget &&
    typeof preferredTarget.col === "number" &&
    typeof preferredTarget.row === "number"
  ) {
    const candidate = clampTile(
      {
        id: widgetId,
        kind: "widget",
        page: targetPage,
        col: preferredTarget.col,
        row: preferredTarget.row,
        colSpan: defaultColSpan,
        rowSpan: defaultRowSpan,
      },
      cols,
      rows
    );
    if (fitsOnPage(tiles, candidate.page, candidate, undefined, cols, rows)) {
      placement = {
        page: candidate.page,
        col: candidate.col,
        row: candidate.row,
      };
    }
  }

  const free =
    placement ??
    findFirstFreePlacement(
      tiles,
      targetPage,
      defaultColSpan,
      defaultRowSpan,
      undefined,
      cols,
      rows
    );

  const nextTile: IisuTilePlacement = {
    id: widgetId,
    kind: "widget",
    widgetType,
    widgetText,
    page: free.page,
    col: free.col,
    row: free.row,
    colSpan: defaultColSpan,
    rowSpan: defaultRowSpan,
  };

  return { tiles: [...tiles, nextTile], widgetId };
}

export function updateWidgetText(
  tiles: IisuTilePlacement[],
  widgetId: string,
  text: string
): IisuTilePlacement[] {
  return tiles.map((t) => {
    if (t.id !== widgetId || t.kind !== "widget") return t;
    return { ...t, widgetText: text };
  });
}

export function updateTileShape(
  tiles: IisuTilePlacement[],
  tileId: string,
  shape: TileShapeId
): IisuTilePlacement[] {
  return tiles.map((t) => (t.id === tileId ? { ...t, shape } : t));
}

export function removeTileById(
  tiles: IisuTilePlacement[],
  tileId: string
): IisuTilePlacement[] {
  return tiles.filter((t) => t.id !== tileId);
}

export function removeSoftwareTile(
  tiles: IisuTilePlacement[],
  appId: number
): IisuTilePlacement[] {
  return tiles.filter((t) => !(t.kind === "app" && t.appId === appId));
}

export function movePageOrder(
  tiles: IisuTilePlacement[],
  fromPage: number,
  toPage: number
): IisuTilePlacement[] {
  if (fromPage === toPage || fromPage < 0 || toPage < 0) return tiles;
  return tiles.map((t) => {
    if (t.page === fromPage) {
      return { ...t, page: toPage };
    }
    if (fromPage < toPage && t.page > fromPage && t.page <= toPage) {
      return { ...t, page: t.page - 1 };
    }
    if (fromPage > toPage && t.page >= toPage && t.page < fromPage) {
      return { ...t, page: t.page + 1 };
    }
    return t;
  });
}

export function clearPageTiles(
  tiles: IisuTilePlacement[],
  targetPage: number
): IisuTilePlacement[] {
  return tiles.filter((t) => t.page !== targetPage);
}

export function deletePageAt(
  tiles: IisuTilePlacement[],
  targetPage: number,
  totalPages: number
): { tiles: IisuTilePlacement[]; pageCount: number } {
  const nextCount = Math.max(1, totalPages - 1);
  const remaining = tiles
    .filter((t) => t.page !== targetPage)
    .map((t) => (t.page > targetPage ? { ...t, page: t.page - 1 } : t));
  return { tiles: remaining, pageCount: nextCount };
}

export function moveTile(
  tiles: IisuTilePlacement[],
  tileId: string,
  targetPage: number,
  targetCol: number,
  targetRow: number,
  cols = GRID_COLS,
  rows = GRID_ROWS
): IisuTilePlacement[] {
  const existing = tiles.find((t) => t.id === tileId);
  if (!existing) return tiles;

  const moved = clampTile(
    {
      ...existing,
      page: Math.max(0, targetPage),
      col: targetCol,
      row: targetRow,
    },
    cols,
    rows
  );

  if (
    moved.page === existing.page &&
    moved.col === existing.col &&
    moved.row === existing.row
  ) {
    return tiles;
  }

  const others = tiles.filter((t) => t.id !== tileId);
  const colliding = others.filter((t) => tilesOverlap(t, moved));

  if (colliding.length === 0) {
    return [...others, moved];
  }

  if (colliding.length === 1) {
    const target = colliding[0];
    const withoutTarget = others.filter((t) => t.id !== target.id);
    const swappedTarget = clampTile(
      {
        ...target,
        page: existing.page,
        col: existing.col,
        row: existing.row,
      },
      cols,
      rows
    );

    if (
      fitsOnPage(
        [...withoutTarget, moved],
        swappedTarget.page,
        swappedTarget,
        undefined,
        cols,
        rows
      )
    ) {
      return [...withoutTarget, moved, swappedTarget];
    }
  }

  const nonColliding = others.filter((t) => !tilesOverlap(t, moved));
  const settled: IisuTilePlacement[] = [...nonColliding, moved];

  const sortedDisplaced = [...colliding].sort(
    (a, b) => a.row - b.row || a.col - b.col
  );
  for (const item of sortedDisplaced) {
    settled.push(placeDisplacedTile(settled, item, moved.page, cols, rows));
  }

  return settled;
}

export function resizeTile(
  tiles: IisuTilePlacement[],
  tileId: string,
  newColSpan: number,
  newRowSpan: number,
  cols = GRID_COLS,
  rows = GRID_ROWS
): IisuTilePlacement[] {
  const existing = tiles.find((t) => t.id === tileId);
  if (!existing) return tiles;

  const resized = clampTile(
    {
      ...existing,
      colSpan: newColSpan,
      rowSpan: newRowSpan,
    },
    cols,
    rows
  );

  if (
    resized.col === existing.col &&
    resized.row === existing.row &&
    resized.colSpan === existing.colSpan &&
    resized.rowSpan === existing.rowSpan
  ) {
    return tiles;
  }

  const others = tiles.filter((t) => t.id !== tileId);
  const colliding = others.filter((t) => tilesOverlap(t, resized));
  const nonColliding = others.filter((t) => !tilesOverlap(t, resized));

  const settled: IisuTilePlacement[] = [...nonColliding, resized];
  const sortedDisplaced = [...colliding].sort(
    (a, b) => a.row - b.row || a.col - b.col
  );

  for (const item of sortedDisplaced) {
    settled.push(placeDisplacedTile(settled, item, resized.page, cols, rows));
  }

  return settled;
}

export function cycleTileSize(
  tiles: IisuTilePlacement[],
  tileId: string,
  cols = GRID_COLS,
  rows = GRID_ROWS
): IisuTilePlacement[] {
  const existing = tiles.find((t) => t.id === tileId);
  if (!existing) return tiles;

  const idx = SIZE_CYCLE.findIndex(
    (s) => s.colSpan === existing.colSpan && s.rowSpan === existing.rowSpan
  );
  const next = SIZE_CYCLE[(idx + 1) % SIZE_CYCLE.length];
  return resizeTile(tiles, tileId, next.colSpan, next.rowSpan, cols, rows);
}

export function applyMockupTemplate(
  tiles: IisuTilePlacement[],
  cols = GRID_COLS
): IisuTilePlacement[] {
  const template = getMockupTemplateSlots(cols);
  const ordered = [...tiles].sort(
    (a, b) => a.page - b.page || a.row - b.row || a.col - b.col
  );

  return ordered.map((tile, index) => {
    const page = Math.floor(index / template.length);
    const slot = template[index % template.length];
    return {
      ...tile,
      page,
      col: slot.col,
      row: slot.row,
      colSpan: slot.colSpan,
      rowSpan: slot.rowSpan,
    };
  });
}

export function getEffectivePageCount(
  tiles: IisuTilePlacement[],
  minPageCount = 1
): number {
  const maxTilePage = tiles.reduce((max, t) => Math.max(max, t.page), 0);
  return Math.max(1, minPageCount, maxTilePage + 1);
}

export function getOccupiedCellSet(
  tiles: IisuTilePlacement[],
  page: number,
  excludeId?: string
): Set<string> {
  const set = new Set<string>();
  for (const t of tiles) {
    if (t.page !== page) continue;
    if (excludeId !== undefined && t.id === excludeId) continue;
    for (let r = t.row; r < t.row + t.rowSpan; r++) {
      for (let c = t.col; c < t.col + t.colSpan; c++) {
        set.add(`${c},${r}`);
      }
    }
  }
  return set;
}

/**
 * Deterministic 2D geometric neighbor search for Steam Deck analog stick & D-pad
 * navigation across asymmetric Bento tiles (1x1, 2x2, 2x1, 3x1, gaps).
 */
export function findGeometricNeighbor<T extends NavGridItem>(
  pageItems: T[],
  fromId: string,
  dir: NavDir
): T | null {
  const cur = pageItems.find((t) => t.id === fromId);
  if (!cur) return null;

  const curCx = cur.col + cur.colSpan / 2;
  const curCy = cur.row + cur.rowSpan / 2;

  let best: T | null = null;
  let bestScore = Infinity;

  for (const cand of pageItems) {
    if (cand.id === cur.id) continue;

    const candCx = cand.col + cand.colSpan / 2;
    const candCy = cand.row + cand.rowSpan / 2;

    let primaryDist = 0;
    let secondaryOverlap = 0;
    let secondaryDist = 0;

    if (dir === "right") {
      if (cand.col < cur.col + cur.colSpan && candCx <= curCx) continue;
      if (cand.col + cand.colSpan <= cur.col + cur.colSpan) continue;
      primaryDist = Math.max(0, cand.col - (cur.col + cur.colSpan));
      secondaryOverlap =
        Math.min(cur.row + cur.rowSpan, cand.row + cand.rowSpan) -
        Math.max(cur.row, cand.row);
      secondaryDist = Math.abs(candCy - curCy);
    } else if (dir === "left") {
      if (cand.col + cand.colSpan > cur.col && candCx >= curCx) continue;
      if (cand.col >= cur.col) continue;
      primaryDist = Math.max(0, cur.col - (cand.col + cand.colSpan));
      secondaryOverlap =
        Math.min(cur.row + cur.rowSpan, cand.row + cand.rowSpan) -
        Math.max(cur.row, cand.row);
      secondaryDist = Math.abs(candCy - curCy);
    } else if (dir === "down") {
      if (cand.row < cur.row + cur.rowSpan && candCy <= curCy) continue;
      if (cand.row + cand.rowSpan <= cur.row + cur.rowSpan) continue;
      primaryDist = Math.max(0, cand.row - (cur.row + cur.rowSpan));
      secondaryOverlap =
        Math.min(cur.col + cur.colSpan, cand.col + cand.colSpan) -
        Math.max(cur.col, cand.col);
      secondaryDist = Math.abs(candCx - curCx);
    } else {
      if (cand.row + cand.rowSpan > cur.row && candCy >= curCy) continue;
      if (cand.row >= cur.row) continue;
      primaryDist = Math.max(0, cur.row - (cand.row + cand.rowSpan));
      secondaryOverlap =
        Math.min(cur.col + cur.colSpan, cand.col + cand.colSpan) -
        Math.max(cur.col, cand.col);
      secondaryDist = Math.abs(candCx - curCx);
    }

    const overlapPenalty = secondaryOverlap > 0 ? 0 : 12;
    const score = overlapPenalty + primaryDist * 4 + secondaryDist;
    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return best;
}

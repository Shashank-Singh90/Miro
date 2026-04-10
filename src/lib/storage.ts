import type { BoardElement, BoardRecord, ShapeType, UploadedAsset } from '../types/board';

const STORAGE_KEY = 'miro-clone-boards-v1';
const ASSET_STORAGE_KEY = 'miro-clone-assets-v1';

const BOARD_THUMBNAILS = [
  'https://images.unsplash.com/photo-1761888857629-aa3f306f6bee?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2Mzl8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGdlb21ldHJpYyUyMHBhc3RlbCUyMHNoYXBlcyUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzc1ODI1MzU3fDA&ixlib=rb-4.1.0&q=85',
  'https://images.unsplash.com/photo-1763615445633-c05153e7d1a7?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2Mzl8MHwxfHNlYXJjaHwzfHxhYnN0cmFjdCUyMGdlb21ldHJpYyUyMHBhc3RlbCUyMHNoYXBlcyUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzc1ODI1MzU3fDA&ixlib=rb-4.1.0&q=85',
  'https://images.unsplash.com/photo-1761888856976-c4bc8303f65f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2Mzl8MHwxfHNlYXJjaHwyfHxhYnN0cmFjdCUyMGdlb21ldHJpYyUyMHBhc3RlbCUyMHNoYXBlcyUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzc1ODI1MzU3fDA&ixlib=rb-4.1.0&q=85',
];

const now = () => new Date().toISOString();

const createId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2, 11);

const normalizeBase = (raw: Record<string, unknown>, defaults: { width: number; height: number; fill: string; stroke: string; fontSize: number; fontWeight: number }) => ({
  id: typeof raw.id === 'string' ? raw.id : createId(),
  x: typeof raw.x === 'number' ? raw.x : 0,
  y: typeof raw.y === 'number' ? raw.y : 0,
  width: typeof raw.width === 'number' ? raw.width : defaults.width,
  height: typeof raw.height === 'number' ? raw.height : defaults.height,
  fill: typeof raw.fill === 'string' ? raw.fill : defaults.fill,
  stroke: typeof raw.stroke === 'string' ? raw.stroke : defaults.stroke,
  opacity: typeof raw.opacity === 'number' ? raw.opacity : 1,
  textColor: typeof raw.textColor === 'string' ? raw.textColor : '#111827',
  fontSize: typeof raw.fontSize === 'number' ? raw.fontSize : defaults.fontSize,
  fontWeight: typeof raw.fontWeight === 'number' ? raw.fontWeight : defaults.fontWeight,
  fontStyle: (raw.fontStyle === 'italic' ? 'italic' : 'normal') as 'italic' | 'normal',
  textDecoration: (raw.textDecoration === 'underline' ? 'underline' : 'none') as 'underline' | 'none',
});

const normalizeElement = (raw: Record<string, unknown>): BoardElement => {
  switch (raw.type) {
    case 'sticky':
      return {
        type: 'sticky',
        ...normalizeBase(raw, { width: 210, height: 210, fill: '#FFF9B1', stroke: '#E3D67A', fontSize: 20, fontWeight: 600 }),
        accent: typeof raw.accent === 'string' ? raw.accent : 'Note',
        content: typeof raw.content === 'string' ? raw.content : 'Capture a task, idea, or blocker.',
      };
    case 'text':
      return {
        type: 'text',
        ...normalizeBase(raw, { width: 360, height: 70, fill: 'transparent', stroke: 'transparent', fontSize: 34, fontWeight: 600 }),
        content: typeof raw.content === 'string' ? raw.content : 'Type something',
      };
    case 'table':
      return {
        type: 'table',
        ...normalizeBase(raw, { width: 440, height: 216, fill: '#FFFFFF', stroke: '#D7DEE8', fontSize: 14, fontWeight: 600 }),
        rows: typeof raw.rows === 'number' ? raw.rows : 4,
        cols: typeof raw.cols === 'number' ? raw.cols : 3,
        cells: Array.isArray(raw.cells)
          ? raw.cells.map((row) => (Array.isArray(row) ? row.map((cell) => (typeof cell === 'string' ? cell : '')) : []))
          : createEmptyCells(4, 3),
      };
    case 'connector':
      return {
        type: 'connector',
        ...normalizeBase(raw, { width: 220, height: 60, fill: 'transparent', stroke: '#4262FF', fontSize: 12, fontWeight: 700 }),
        label: typeof raw.label === 'string' ? raw.label : 'flow',
        lineStyle: raw.lineStyle === 'dashed' ? 'dashed' : 'solid',
        pathStyle: raw.pathStyle === 'elbow' || raw.pathStyle === 'curve' ? raw.pathStyle : 'straight',
      };
    case 'image':
      return {
        type: 'image',
        ...normalizeBase(raw, { width: 180, height: 180, fill: 'transparent', stroke: 'transparent', fontSize: 14, fontWeight: 600 }),
        src: typeof raw.src === 'string' ? raw.src : '',
        name: typeof raw.name === 'string' ? raw.name : 'Uploaded asset',
        assetId: typeof raw.assetId === 'string' ? raw.assetId : undefined,
        objectFit: raw.objectFit === 'cover' ? 'cover' : 'contain',
      };
    default:
      return {
        type: 'shape',
        ...normalizeBase(raw, { width: 230, height: 160, fill: '#FFFFFF', stroke: '#CBD5E1', fontSize: 16, fontWeight: 600 }),
        shapeType: (typeof raw.shapeType === 'string' ? raw.shapeType : 'rounded-rectangle') as ShapeType,
        label: typeof raw.label === 'string' ? raw.label : 'Add label',
      };
  }
};

const normalizeBoard = (board: BoardRecord): BoardRecord => ({
  ...board,
  thumbnail: typeof board.thumbnail === 'string' && board.thumbnail ? board.thumbnail : BOARD_THUMBNAILS[0],
  background: 'dots',
  elements: Array.isArray(board.elements)
    ? board.elements.map((element) => normalizeElement(element as unknown as Record<string, unknown>))
    : [],
});

const createEmptyCells = (rows: number, cols: number) =>
  Array.from({ length: rows }, (_, rowIndex) =>
    Array.from({ length: cols }, (_, colIndex) => {
      if (rowIndex === 0) {
        return ['Task', 'Owner', 'Status'][colIndex] ?? '';
      }

      return rowIndex === 1 && colIndex === 0 ? 'Kickoff goals' : '';
    }),
  );

const sampleBoard = (): BoardRecord => {
  const timestamp = now();

  return {
    id: createId(),
    name: 'Productivity Diagram Sprint',
    createdAt: timestamp,
    updatedAt: timestamp,
    thumbnail: BOARD_THUMBNAILS[0],
    background: 'dots',
    elements: [
      {
        id: createId(),
        type: 'text',
        x: 410,
        y: 140,
        width: 520,
        height: 80,
        fill: 'transparent',
        stroke: 'transparent',
        opacity: 1,
        textColor: '#111827',
        content: 'Personal Productivity Workflow',
        fontSize: 38,
        fontWeight: 700,
        fontStyle: 'normal',
        textDecoration: 'none',
      },
      {
        id: createId(),
        type: 'sticky',
        x: 360,
        y: 300,
        width: 210,
        height: 210,
        fill: '#FFF9B1',
        stroke: '#E3D67A',
        opacity: 1,
        textColor: '#111827',
        fontSize: 20,
        fontWeight: 600,
        fontStyle: 'normal',
        textDecoration: 'none',
        accent: 'Ideas',
        content: 'Capture recurring tasks, then turn the important ones into a repeatable workflow.',
      },
      {
        id: createId(),
        type: 'shape',
        x: 700,
        y: 330,
        width: 250,
        height: 150,
        fill: '#FFFFFF',
        stroke: '#CBD5E1',
        opacity: 1,
        textColor: '#111827',
        fontSize: 16,
        fontWeight: 600,
        fontStyle: 'normal',
        textDecoration: 'none',
        shapeType: 'rounded-rectangle',
        label: 'Prioritize outcomes',
      },
      {
        id: createId(),
        type: 'connector',
        x: 590,
        y: 390,
        width: 100,
        height: 40,
        fill: 'transparent',
        stroke: '#4262FF',
        opacity: 1,
        textColor: '#4262FF',
        fontSize: 12,
        fontWeight: 700,
        fontStyle: 'normal',
        textDecoration: 'none',
        label: 'focus',
        lineStyle: 'solid',
        pathStyle: 'straight',
      },
      {
        id: createId(),
        type: 'table',
        x: 1040,
        y: 270,
        width: 430,
        height: 220,
        fill: '#FFFFFF',
        stroke: '#D7DEE8',
        opacity: 1,
        textColor: '#111827',
        fontSize: 14,
        fontWeight: 600,
        fontStyle: 'normal',
        textDecoration: 'none',
        rows: 4,
        cols: 3,
        cells: createEmptyCells(4, 3),
      },
    ],
  };
};

const readBoards = (): BoardRecord[] => {
  if (typeof window === 'undefined') {
    return [sampleBoard()];
  }

  const stored = window.localStorage.getItem(STORAGE_KEY);

  if (!stored) {
    const seeded = [sampleBoard()];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }

  try {
    const parsed = JSON.parse(stored) as BoardRecord[];

    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = [sampleBoard()];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    return parsed.map(normalizeBoard).sort(
      (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
    );
  } catch {
    const seeded = [sampleBoard()];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
};

const persistBoards = (boards: BoardRecord[]) => {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(boards));
};

export const getBoards = () => readBoards();

export const getBoard = (boardId: string) => readBoards().find((board) => board.id === boardId) ?? null;

export const saveBoard = (board: BoardRecord) => {
  const boards = readBoards();
  const nextBoards = boards.filter((item) => item.id !== board.id);
  nextBoards.unshift({ ...board, updatedAt: now() });
  persistBoards(nextBoards);
};

export const createBoard = () => {
  const timestamp = now();
  const board: BoardRecord = {
    id: createId(),
    name: 'Untitled board',
    createdAt: timestamp,
    updatedAt: timestamp,
    thumbnail: BOARD_THUMBNAILS[Math.floor(Math.random() * BOARD_THUMBNAILS.length)],
    background: 'dots',
    elements: [],
  };

  saveBoard(board);
  return board;
};

export const deleteBoard = (boardId: string) => {
  const nextBoards = readBoards().filter((board) => board.id !== boardId);

  if (nextBoards.length === 0) {
    persistBoards([sampleBoard()]);
    return;
  }

  persistBoards(nextBoards);
};

const readAssets = (): UploadedAsset[] => {
  if (typeof window === 'undefined') {
    return [];
  }

  const stored = window.localStorage.getItem(ASSET_STORAGE_KEY);

  if (!stored) {
    return [];
  }

  try {
    const parsed = JSON.parse(stored) as UploadedAsset[];
    return Array.isArray(parsed)
      ? parsed.filter((asset) => Boolean(asset?.id && asset?.name && asset?.dataUrl))
      : [];
  } catch {
    return [];
  }
};

const persistAssets = (assets: UploadedAsset[]) => {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(ASSET_STORAGE_KEY, JSON.stringify(assets));
};

export const getUploadedAssets = () => readAssets();

export const saveUploadedAsset = (asset: UploadedAsset) => {
  const assets = readAssets().filter((item) => item.id !== asset.id);
  persistAssets([asset, ...assets].slice(0, 30));
};

export const formatBoardTimestamp = (value: string) =>
  new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
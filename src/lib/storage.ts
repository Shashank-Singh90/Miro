import type { BoardRecord } from '../types/board';

const STORAGE_KEY = 'miro-clone-boards-v1';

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
        content: 'Personal Productivity Workflow',
        fontSize: 38,
        fontWeight: 700,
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
        label: 'focus',
        lineStyle: 'solid',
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

    return parsed.sort(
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

export const formatBoardTimestamp = (value: string) =>
  new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
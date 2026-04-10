import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Circle,
  Cloud,
  Columns3,
  Copy,
  Database,
  Diamond,
  Grid3X3,
  Hand,
  Hexagon,
  Library,
  MessageSquare,
  Minus,
  MousePointer2,
  Plus,
  Rows3,
  Search,
  Shapes,
  Square,
  StickyNote,
  Table,
  Trash2,
  Triangle,
  Type,
  Workflow,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { shapeLibraryCategories } from '../data/shapeLibrary';
import { cn } from '../lib/utils';
import { formatBoardTimestamp, getBoard, saveBoard } from '../lib/storage';
import type { BoardElement, BoardRecord, ShapeType, TableElement, ToolMode } from '../types/board';

const SCENE_WIDTH = 4200;
const SCENE_HEIGHT = 2600;
const FILL_OPTIONS = ['#FFF9B1', '#FFD4DF', '#E2F7D8', '#D9E8FE', '#FFFFFF'];

const createId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2, 11);

const createTableCells = (rows: number, cols: number) =>
  Array.from({ length: rows }, (_, rowIndex) =>
    Array.from({ length: cols }, (_, colIndex) => {
      if (rowIndex === 0) {
        return ['Task', 'Owner', 'Status'][colIndex] ?? '';
      }

      return '';
    }),
  );

const SHAPE_ICON_MAP: Record<ShapeType, typeof Square> = {
  rectangle: Square,
  'rounded-rectangle': Square,
  circle: Circle,
  diamond: Diamond,
  triangle: Triangle,
  hexagon: Hexagon,
  parallelogram: Workflow,
  message: MessageSquare,
  cloud: Cloud,
  database: Database,
};

const TOOLBAR_ACTIONS: Array<{
  id: ToolMode;
  label: string;
  icon: typeof Square;
}> = [
  { id: 'select', label: 'Select', icon: MousePointer2 },
  { id: 'hand', label: 'Hand', icon: Hand },
  { id: 'sticky', label: 'Sticky', icon: StickyNote },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'shape', label: 'Shapes', icon: Shapes },
  { id: 'connector', label: 'Connector', icon: ArrowRight },
  { id: 'table', label: 'Table', icon: Table },
];

const isEditableTarget = (target: EventTarget | null) =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLButtonElement ||
  target instanceof HTMLSelectElement;

const getShapeStyle = (shapeType: ShapeType) => {
  switch (shapeType) {
    case 'rounded-rectangle':
      return { borderRadius: '30px' };
    case 'circle':
      return { borderRadius: '999px' };
    case 'diamond':
      return { clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' };
    case 'triangle':
      return { clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' };
    case 'hexagon':
      return { clipPath: 'polygon(24% 0%, 76% 0%, 100% 50%, 76% 100%, 24% 100%, 0% 50%)' };
    case 'parallelogram':
      return { clipPath: 'polygon(16% 0%, 100% 0%, 84% 100%, 0% 100%)' };
    case 'message':
      return { borderRadius: '28px 28px 28px 10px' };
    case 'cloud':
      return { borderRadius: '44% 56% 49% 51% / 54% 39% 61% 46%' };
    default:
      return { borderRadius: '20px' };
  }
};

export default function BoardPage() {
  const navigate = useNavigate();
  const { boardId } = useParams();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const panRef = useRef<{
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const zoomRef = useRef(1);

  const [board, setBoard] = useState<BoardRecord | null>(null);
  const [activeTool, setActiveTool] = useState<ToolMode>('select');
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 180, y: 120 });
  const [libraryOpen, setLibraryOpen] = useState(true);
  const [librarySearch, setLibrarySearch] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(
    () => Object.fromEntries(shapeLibraryCategories.map((category) => [category.id, true])),
  );

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    if (!boardId) {
      navigate('/');
      return;
    }

    const nextBoard = getBoard(boardId);

    if (!nextBoard) {
      navigate('/');
      return;
    }

    setBoard(nextBoard);
  }, [boardId, navigate]);

  useEffect(() => {
    if (!board) {
      return;
    }

    saveBoard(board);
  }, [board]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (dragRef.current) {
        const { id, originX, originY, startClientX, startClientY } = dragRef.current;
        const deltaX = (event.clientX - startClientX) / zoomRef.current;
        const deltaY = (event.clientY - startClientY) / zoomRef.current;

        setBoard((current) => {
          if (!current) {
            return current;
          }

          return {
            ...current,
            updatedAt: new Date().toISOString(),
            elements: current.elements.map((element) =>
              element.id === id ? { ...element, x: originX + deltaX, y: originY + deltaY } : element,
            ),
          };
        });
      }

      if (panRef.current) {
        const { originX, originY, startClientX, startClientY } = panRef.current;
        setPan({ x: originX + event.clientX - startClientX, y: originY + event.clientY - startClientY });
      }
    };

    const handlePointerUp = () => {
      dragRef.current = null;
      panRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!selectedElementId || isEditableTarget(document.activeElement)) {
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        setBoard((current) => {
          if (!current) {
            return current;
          }

          return {
            ...current,
            updatedAt: new Date().toISOString(),
            elements: current.elements.filter((element) => element.id !== selectedElementId),
          };
        });
        setSelectedElementId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElementId]);

  const selectedElement = useMemo(
    () => board?.elements.find((element) => element.id === selectedElementId) ?? null,
    [board, selectedElementId],
  );

  const orderedElements = useMemo(() => {
    if (!board) {
      return [] as BoardElement[];
    }

    return [...board.elements].sort((left, right) => {
      if (left.id === selectedElementId) {
        return 1;
      }

      if (right.id === selectedElementId) {
        return -1;
      }

      return 0;
    });
  }, [board, selectedElementId]);

  const filteredLibrary = useMemo(() => {
    const value = librarySearch.trim().toLowerCase();

    return shapeLibraryCategories
      .map((category) => ({
        ...category,
        items: category.items.filter((item) =>
          [item.label, item.description].join(' ').toLowerCase().includes(value),
        ),
      }))
      .filter((category) => category.items.length > 0);
  }, [librarySearch]);

  const selectedToolbarPosition = useMemo(() => {
    if (!selectedElement) {
      return null;
    }

    return {
      left: selectedElement.x * zoom + pan.x + (selectedElement.width * zoom) / 2,
      top: Math.max(24, selectedElement.y * zoom + pan.y - 24),
    };
  }, [selectedElement, zoom, pan]);

  const updateBoard = (updater: (current: BoardRecord) => BoardRecord) => {
    setBoard((current) => {
      if (!current) {
        return current;
      }

      return {
        ...updater(current),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const getViewportCenter = () => {
    const rect = canvasRef.current?.getBoundingClientRect();

    if (!rect) {
      return { x: 860, y: 520 };
    }

    return {
      x: (rect.width / 2 - pan.x) / zoom,
      y: (rect.height / 2 - pan.y) / zoom,
    };
  };

  const addElement = (type: BoardElement['type'], shapeType?: ShapeType) => {
    const point = getViewportCenter();
    const id = createId();
    let nextElement: BoardElement;

    switch (type) {
      case 'sticky':
        nextElement = {
          id,
          type,
          x: point.x - 105,
          y: point.y - 105,
          width: 210,
          height: 210,
          fill: '#FFF9B1',
          stroke: '#E3D67A',
          accent: 'Note',
          content: 'Capture a task, idea, or blocker.',
        };
        break;
      case 'text':
        nextElement = {
          id,
          type,
          x: point.x - 180,
          y: point.y - 32,
          width: 360,
          height: 70,
          fill: 'transparent',
          stroke: 'transparent',
          content: 'Type something',
          fontSize: 34,
          fontWeight: 600,
        };
        break;
      case 'table':
        nextElement = {
          id,
          type,
          x: point.x - 220,
          y: point.y - 120,
          width: 440,
          height: 216,
          fill: '#FFFFFF',
          stroke: '#D7DEE8',
          rows: 4,
          cols: 3,
          cells: createTableCells(4, 3),
        };
        break;
      case 'connector':
        nextElement = {
          id,
          type,
          x: point.x - 110,
          y: point.y - 18,
          width: 220,
          height: 36,
          fill: 'transparent',
          stroke: '#4262FF',
          label: 'flow',
          lineStyle: 'solid',
        };
        break;
      default:
        nextElement = {
          id,
          type: 'shape',
          x: point.x - 115,
          y: point.y - 80,
          width: 230,
          height: 160,
          fill: '#FFFFFF',
          stroke: '#CBD5E1',
          shapeType: shapeType ?? 'rounded-rectangle',
          label: 'Add label',
        };
    }

    updateBoard((current) => ({ ...current, elements: [...current.elements, nextElement] }));
    setSelectedElementId(id);
    setActiveTool('select');
  };

  const updateElement = (id: string, updater: (element: BoardElement) => BoardElement) => {
    updateBoard((current) => ({
      ...current,
      elements: current.elements.map((element) => (element.id === id ? updater(element) : element)),
    }));
  };

  const duplicateSelected = () => {
    if (!selectedElement) {
      return;
    }

    const nextId = createId();
    const duplicate = { ...selectedElement, id: nextId, x: selectedElement.x + 36, y: selectedElement.y + 36 };

    updateBoard((current) => ({ ...current, elements: [...current.elements, duplicate] }));
    setSelectedElementId(nextId);
  };

  const removeSelected = () => {
    if (!selectedElementId) {
      return;
    }

    updateBoard((current) => ({
      ...current,
      elements: current.elements.filter((element) => element.id !== selectedElementId),
    }));
    setSelectedElementId(null);
  };

  const addTableRow = () => {
    if (!selectedElement || selectedElement.type !== 'table') {
      return;
    }

    updateElement(selectedElement.id, (element) => {
      if (element.type !== 'table') {
        return element;
      }

      return {
        ...element,
        rows: element.rows + 1,
        height: element.height + 54,
        cells: [...element.cells, Array.from({ length: element.cols }, () => '')],
      };
    });
  };

  const addTableColumn = () => {
    if (!selectedElement || selectedElement.type !== 'table') {
      return;
    }

    updateElement(selectedElement.id, (element) => {
      if (element.type !== 'table') {
        return element;
      }

      return {
        ...element,
        cols: element.cols + 1,
        width: element.width + 120,
        cells: element.cells.map((row) => [...row, row.length === 0 ? '' : '']),
      };
    });
  };

  const handleToolbarAction = (tool: ToolMode) => {
    setActiveTool(tool);

    if (tool === 'select' || tool === 'hand') {
      return;
    }

    if (tool === 'shape') {
      setLibraryOpen(true);
      return;
    }

    addElement(tool as BoardElement['type']);
  };

  const handleElementPointerDown = (event: ReactPointerEvent<HTMLDivElement>, element: BoardElement) => {
    if (activeTool === 'hand' || isEditableTarget(event.target)) {
      return;
    }

    event.stopPropagation();
    setSelectedElementId(element.id);
    dragRef.current = {
      id: element.id,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: element.x,
      originY: element.y,
    };
  };

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activeTool !== 'hand') {
      setSelectedElementId(null);
      return;
    }

    panRef.current = {
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();

    const rect = canvasRef.current?.getBoundingClientRect();

    if (!rect) {
      return;
    }

    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;
    const worldX = (pointerX - pan.x) / zoom;
    const worldY = (pointerY - pan.y) / zoom;
    const nextZoom = Math.min(1.8, Math.max(0.45, zoom - event.deltaY * 0.001));

    setZoom(nextZoom);
    setPan({ x: pointerX - worldX * nextZoom, y: pointerY - worldY * nextZoom });
  };

  const renderShape = (element: BoardElement, isSelected: boolean) => {
    if (element.type === 'sticky') {
      return (
        <div
          className={cn(
            'relative h-full w-full rounded-[8px] border p-5 shadow-[0_14px_24px_rgba(15,23,42,0.08)]',
            isSelected && 'ring-2 ring-[#4262FF] ring-offset-2',
          )}
          style={{ backgroundColor: element.fill, borderColor: element.stroke, transform: 'rotate(1deg)' }}
        >
          <div className="mb-3 inline-flex rounded-full bg-black/5 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4b5563]">
            {element.accent}
          </div>
          <textarea
            className="h-[130px] w-full resize-none bg-transparent text-base leading-6 text-[#111827] outline-none"
            data-testid={`sticky-content-${element.id}`}
            onChange={(event) =>
              updateElement(element.id, (current) =>
                current.type === 'sticky' ? { ...current, content: event.target.value } : current,
              )
            }
            onPointerDown={(event) => event.stopPropagation()}
            value={element.content}
          />
        </div>
      );
    }

    if (element.type === 'text') {
      return (
        <textarea
          className={cn(
            'h-full w-full resize-none bg-transparent text-[#111827] outline-none',
            isSelected && 'rounded-2xl border border-[#4262FF] bg-white/70 px-3 py-2',
          )}
          data-testid={`text-content-${element.id}`}
          onChange={(event) =>
            updateElement(element.id, (current) =>
              current.type === 'text' ? { ...current, content: event.target.value } : current,
            )
          }
          onPointerDown={(event) => event.stopPropagation()}
          style={{ fontSize: element.fontSize, fontWeight: element.fontWeight, lineHeight: 1.15 }}
          value={element.content}
        />
      );
    }

    if (element.type === 'table') {
      return (
        <div
          className={cn(
            'overflow-hidden rounded-[20px] border-2 bg-white shadow-[0_18px_28px_rgba(15,23,42,0.06)]',
            isSelected && 'ring-2 ring-[#4262FF] ring-offset-2',
          )}
          style={{ borderColor: element.stroke }}
        >
          <div className="grid" style={{ gridTemplateColumns: `repeat(${element.cols}, minmax(0, 1fr))` }}>
            {element.cells.map((row, rowIndex) =>
              row.map((value, colIndex) => (
                <input
                  className={cn(
                    'h-[54px] border border-[#e5e7eb] px-3 text-sm outline-none transition focus:relative focus:z-10 focus:border-[#4262FF]',
                    rowIndex === 0 ? 'bg-[#f8fafc] font-semibold text-[#111827]' : 'bg-white text-[#374151]',
                  )}
                  data-testid={`table-cell-${element.id}-${rowIndex}-${colIndex}`}
                  key={`${rowIndex}-${colIndex}`}
                  onChange={(event) =>
                    updateElement(element.id, (current) => {
                      if (current.type !== 'table') {
                        return current;
                      }

                      const nextCells = current.cells.map((tableRow) => [...tableRow]);
                      nextCells[rowIndex][colIndex] = event.target.value;
                      return { ...current, cells: nextCells };
                    })
                  }
                  onPointerDown={(event) => event.stopPropagation()}
                  value={value}
                />
              )),
            )}
          </div>
        </div>
      );
    }

    if (element.type === 'connector') {
      return (
        <div className="relative h-full w-full">
          <svg className="h-full w-full overflow-visible" viewBox={`0 0 ${element.width} ${element.height}`}>
            <defs>
              <marker
                id={`arrow-head-${element.id}`}
                markerHeight="8"
                markerWidth="8"
                orient="auto"
                refX="7"
                refY="4"
              >
                <path d="M0,0 L8,4 L0,8 z" fill={element.stroke} />
              </marker>
            </defs>
            <path
              d={`M4 ${element.height / 2} L${element.width - 10} ${element.height / 2}`}
              fill="none"
              markerEnd={`url(#arrow-head-${element.id})`}
              stroke={element.stroke}
              strokeDasharray={element.lineStyle === 'dashed' ? '10 8' : '0'}
              strokeLinecap="round"
              strokeWidth="3"
            />
          </svg>
          <input
            className="absolute left-1/2 top-0 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-white px-2 py-1 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4262FF] shadow-sm outline-none"
            data-testid={`connector-label-${element.id}`}
            onChange={(event) =>
              updateElement(element.id, (current) =>
                current.type === 'connector' ? { ...current, label: event.target.value } : current,
              )
            }
            onPointerDown={(event) => event.stopPropagation()}
            value={element.label}
          />
        </div>
      );
    }

    if (element.type === 'shape') {
      const isDatabase = element.shapeType === 'database';

      return (
        <div className="relative h-full w-full">
          <div
            className={cn('absolute inset-0 border-2 shadow-[0_12px_24px_rgba(15,23,42,0.05)]', isSelected && 'ring-2 ring-[#4262FF] ring-offset-2')}
            style={{
              ...getShapeStyle(element.shapeType),
              backgroundColor: element.fill,
              borderColor: element.stroke,
            }}
          />
          {isDatabase && (
            <>
              <div className="absolute left-3 right-3 top-3 h-6 rounded-full border-2 bg-white/45" style={{ borderColor: element.stroke }} />
              <div className="absolute inset-x-0 bottom-4 h-6 rounded-full border-2 bg-transparent" style={{ borderColor: element.stroke }} />
            </>
          )}
          <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
            <input
              className="w-full bg-transparent text-center text-sm font-semibold text-[#111827] outline-none"
              data-testid={`shape-label-${element.id}`}
              onChange={(event) =>
                updateElement(element.id, (current) =>
                  current.type === 'shape' ? { ...current, label: event.target.value } : current,
                )
              }
              onPointerDown={(event) => event.stopPropagation()}
              value={element.label}
            />
          </div>
        </div>
      );
    }

    return null;
  };

  if (!board) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f4f6] text-sm text-[#5b6470]" data-testid="board-loading-state">
        Loading board…
      </div>
    );
  }

  return (
    <div className="relative h-screen overflow-hidden bg-[#f4f4f6] text-[#050505]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.85),transparent_35%),linear-gradient(180deg,#f8f8fa_0%,#f4f4f6_100%)]" />

      <header className="absolute left-4 right-4 top-4 z-40 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/5 bg-white/95 px-4 py-3 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4262FF] text-lg font-semibold text-white"
            data-testid="board-back-dashboard-link"
            to="/"
          >
            m
          </Link>
          <div>
            <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7b8494]">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to dashboard
            </div>
            <input
              className="w-[240px] max-w-full rounded-xl border border-transparent bg-transparent px-2 py-1 text-lg font-semibold tracking-tight outline-none transition hover:border-black/5 focus:border-[#4262FF] focus:bg-[#f8faff]"
              data-testid="board-name-input"
              onChange={(event) => setBoard((current) => (current ? { ...current, name: event.target.value, updatedAt: new Date().toISOString() } : current))}
              value={board.name}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            className="inline-flex items-center gap-2 rounded-full border border-black/8 bg-[#f7f7f9] px-3 py-2 text-sm font-medium text-[#111827] transition hover:bg-[#eef2ff]"
            data-testid="toggle-library-panel-button"
            onClick={() => setLibraryOpen((current) => !current)}
            type="button"
          >
            <Library className="h-4 w-4 text-[#4262FF]" />
            Library
          </button>
          <div
            className="rounded-full bg-[#f7f7f9] px-3 py-2 text-sm font-medium text-[#5b6470]"
            data-testid="board-save-status"
          >
            Saved locally · {formatBoardTimestamp(board.updatedAt)}
          </div>
        </div>
      </header>

      <aside className="absolute left-4 top-28 z-40 flex w-[72px] flex-col items-center gap-2 rounded-[22px] border border-black/5 bg-white/95 px-2 py-3 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm">
        {TOOLBAR_ACTIONS.map((tool) => (
          <button
            className={cn(
              'group flex h-12 w-12 items-center justify-center rounded-2xl transition',
              activeTool === tool.id ? 'bg-[#eef2ff] text-[#4262FF]' : 'text-[#6b7280] hover:bg-[#f5f7fb]',
            )}
            data-testid={`toolbar-${tool.id}-button`}
            key={tool.id}
            onClick={() => handleToolbarAction(tool.id)}
            type="button"
          >
            <tool.icon className="h-5 w-5" />
            <span className="pointer-events-none absolute left-[84px] rounded-full bg-[#111827] px-2 py-1 text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100">
              {tool.label}
            </span>
          </button>
        ))}
      </aside>

      <main
        className={cn('relative h-full w-full overflow-hidden', activeTool === 'hand' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default')}
        data-testid="board-canvas-surface"
        onPointerDown={handleCanvasPointerDown}
        onWheel={handleWheel}
        ref={canvasRef}
      >
        <div
          className="absolute left-0 top-0"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            width: SCENE_WIDTH,
            height: SCENE_HEIGHT,
          }}
        >
          <div className="board-dots absolute inset-0 rounded-[44px]" />

          {orderedElements.map((element) => (
            <div
              className={cn('absolute touch-none select-none', selectedElementId === element.id && 'z-20')}
              data-element-root="true"
              data-testid={`board-element-${element.type}-${element.id}`}
              key={element.id}
              onPointerDown={(event) => handleElementPointerDown(event, element)}
              style={{
                left: element.x,
                top: element.y,
                width: element.width,
                height: element.height,
              }}
            >
              {renderShape(element, selectedElementId === element.id)}
            </div>
          ))}
        </div>
      </main>

      <AnimatePresence>
        {selectedElement && selectedToolbarPosition && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute z-50 flex -translate-x-1/2 -translate-y-full items-center gap-2 rounded-2xl border border-black/5 bg-white px-3 py-2 shadow-[0_20px_45px_rgba(15,23,42,0.12)]"
            data-testid="selected-element-toolbar"
            initial={{ opacity: 0, y: 8 }}
            style={{ left: selectedToolbarPosition.left, top: selectedToolbarPosition.top }}
          >
            {selectedElement.type !== 'text' &&
              selectedElement.type !== 'connector' &&
              FILL_OPTIONS.map((color) => (
                <button
                  className="h-7 w-7 rounded-full border border-black/10 transition hover:scale-105"
                  data-testid={`fill-option-${color.replace('#', '')}`}
                  key={color}
                  onClick={() =>
                    updateElement(selectedElement.id, (element) =>
                      element.type === 'text' || element.type === 'connector'
                        ? element
                        : { ...element, fill: color },
                    )
                  }
                  style={{ backgroundColor: color }}
                  type="button"
                />
              ))}

            {selectedElement.type === 'table' && (
              <>
                <button
                  className="inline-flex items-center gap-1 rounded-full bg-[#f7f7f9] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:bg-[#eef2ff]"
                  data-testid="selected-table-add-row-button"
                  onClick={addTableRow}
                  type="button"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="flex items-center gap-1">
                    <Rows3 className="h-3.5 w-3.5" />
                    Row
                  </span>
                </button>
                <button
                  className="inline-flex items-center gap-1 rounded-full bg-[#f7f7f9] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:bg-[#eef2ff]"
                  data-testid="selected-table-add-column-button"
                  onClick={addTableColumn}
                  type="button"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="flex items-center gap-1">
                    <Columns3 className="h-3.5 w-3.5" />
                    Column
                  </span>
                </button>
              </>
            )}

            <button
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5b6470] transition hover:bg-[#f7f7f9]"
              data-testid="selected-element-duplicate-button"
              onClick={duplicateSelected}
              type="button"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#d14343] transition hover:bg-[#fff5f5]"
              data-testid="selected-element-delete-button"
              onClick={removeSelected}
              type="button"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute bottom-6 left-24 z-40 flex items-center gap-3 rounded-full border border-black/5 bg-white px-3 py-2 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
        <button
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5b6470] transition hover:bg-[#f7f7f9]"
          data-testid="zoom-out-button"
          onClick={() => setZoom((current) => Math.max(0.45, current - 0.1))}
          type="button"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <div className="min-w-[74px] text-center text-sm font-semibold text-[#111827]" data-testid="zoom-level-indicator">
          {Math.round(zoom * 100)}%
        </div>
        <button
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5b6470] transition hover:bg-[#f7f7f9]"
          data-testid="zoom-in-button"
          onClick={() => setZoom((current) => Math.min(1.8, current + 0.1))}
          type="button"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <div className="h-6 w-px bg-black/8" />
        <button
          className="inline-flex items-center gap-2 rounded-full bg-[#f7f7f9] px-3 py-2 text-sm font-medium text-[#111827] transition hover:bg-[#eef2ff]"
          data-testid="reset-view-button"
          onClick={() => {
            setPan({ x: 180, y: 120 });
            setZoom(1);
          }}
          type="button"
        >
          <Grid3X3 className="h-4 w-4 text-[#4262FF]" />
          Reset view
        </button>
      </div>

      <div className="absolute bottom-6 right-6 z-40 flex items-center gap-2 rounded-full border border-black/5 bg-white px-4 py-3 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
        {['MN', 'AS', 'ME'].map((person, index) => (
          <div
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-xs font-semibold text-white',
              index === 0 && 'bg-[#4262FF]',
              index === 1 && 'bg-[#1f9d8b]',
              index === 2 && 'bg-[#ff7a59]',
            )}
            data-testid={`presence-avatar-${index}`}
            key={person}
          >
            {person}
          </div>
        ))}
        <div className="text-sm font-medium text-[#5b6470]" data-testid="presence-label">
          Personal focus mode
        </div>
      </div>

      <AnimatePresence>
        {libraryOpen && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            className="absolute right-4 top-28 z-40 flex h-[calc(100vh-9rem)] w-[328px] flex-col rounded-[24px] border border-black/5 bg-white/95 p-4 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm"
            initial={{ opacity: 0, x: 24 }}
            exit={{ opacity: 0, x: 24 }}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7b8494]">Library</p>
                <h2 className="text-xl font-semibold tracking-tight" data-testid="library-heading">
                  Diagram shapes & tables
                </h2>
              </div>
              <button
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#f7f7f9] text-[#5b6470] transition hover:bg-[#eef2ff]"
                data-testid="close-library-panel-button"
                onClick={() => setLibraryOpen(false)}
                type="button"
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>

            <label className="relative mb-4 block" htmlFor="library-search">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#818896]" />
              <input
                className="h-11 w-full rounded-2xl border border-black/8 bg-[#f7f7f9] pl-11 pr-4 text-sm outline-none transition focus:border-[#4262FF] focus:bg-white"
                data-testid="library-search-input"
                id="library-search"
                onChange={(event) => setLibrarySearch(event.target.value)}
                placeholder="Search shapes"
                value={librarySearch}
              />
            </label>

            <div className="mb-4 grid grid-cols-2 gap-3">
              <button
                className="rounded-2xl border border-black/8 bg-[#f7f7f9] px-4 py-3 text-left transition hover:border-[#4262FF] hover:bg-[#eef2ff]"
                data-testid="quick-add-table-button"
                onClick={() => addElement('table')}
                type="button"
              >
                <Table className="mb-3 h-5 w-5 text-[#4262FF]" />
                <div className="text-sm font-semibold text-[#111827]">New table</div>
                <div className="mt-1 text-xs leading-5 text-[#667085]">Track tasks and structured information.</div>
              </button>
              <button
                className="rounded-2xl border border-black/8 bg-[#f7f7f9] px-4 py-3 text-left transition hover:border-[#4262FF] hover:bg-[#eef2ff]"
                data-testid="quick-add-sticky-button"
                onClick={() => addElement('sticky')}
                type="button"
              >
                <StickyNote className="mb-3 h-5 w-5 text-[#4262FF]" />
                <div className="text-sm font-semibold text-[#111827]">Sticky note</div>
                <div className="mt-1 text-xs leading-5 text-[#667085]">Collect thoughts and action items quickly.</div>
              </button>
            </div>

            <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto pr-1">
              {filteredLibrary.map((category) => (
                <section className="rounded-2xl border border-black/5 bg-[#f8f9fb]" key={category.id}>
                  <button
                    className="flex w-full items-center justify-between px-4 py-3 text-left"
                    data-testid={`library-category-${category.id}`}
                    onClick={() =>
                      setExpandedSections((current) => ({
                        ...current,
                        [category.id]: !current[category.id],
                      }))
                    }
                    type="button"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#111827]">{category.title}</div>
                      <div className="text-xs text-[#667085]">Inspired by the provided Miro icon set</div>
                    </div>
                    <ChevronDown
                      className={cn('h-4 w-4 text-[#667085] transition-transform', expandedSections[category.id] && 'rotate-180')}
                    />
                  </button>

                  {expandedSections[category.id] && (
                    <div className="grid gap-2 border-t border-black/5 p-3">
                      {category.items.map((item) => {
                        const Icon = SHAPE_ICON_MAP[item.shapeType];

                        return (
                          <button
                            className="flex items-start gap-3 rounded-2xl bg-white px-3 py-3 text-left transition hover:border-[#4262FF] hover:bg-[#eef2ff]"
                            data-testid={`library-item-${item.id}`}
                            key={item.id}
                            onClick={() => addElement('shape', item.shapeType)}
                            type="button"
                          >
                            <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f7f8fb] text-[#4262FF]">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-[#111827]">{item.label}</div>
                              <div className="mt-1 text-xs leading-5 text-[#667085]">{item.description}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              ))}
            </div>

            {selectedElement && (
              <div className="mt-4 rounded-2xl border border-black/5 bg-[#f8f9fb] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7b8494]">Selection</p>
                <h3 className="mt-1 text-sm font-semibold text-[#111827]" data-testid="selection-summary-heading">
                  {selectedElement.type === 'shape'
                    ? 'Shape settings'
                    : selectedElement.type === 'table'
                      ? 'Table settings'
                      : selectedElement.type === 'sticky'
                        ? 'Sticky note settings'
                        : selectedElement.type === 'connector'
                          ? 'Connector settings'
                          : 'Text settings'}
                </h3>
                <p className="mt-2 text-xs leading-5 text-[#667085]" data-testid="selection-summary-text">
                  Drag the selected object anywhere on the canvas. Use the floating controls to recolor, duplicate,
                  or delete it.
                </p>
              </div>
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
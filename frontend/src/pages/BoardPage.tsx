import { toJpeg, toPng } from 'html-to-image';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bold,
  ChevronDown,
  Circle,
  Cloud,
  Columns3,
  Copy,
  Database,
  Diamond,
  Download,
  Grid3X3,
  Hand,
  Hexagon,
  Italic,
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
  Underline,
  Upload,
  Workflow,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { shapeLibraryCategories } from '../data/shapeLibrary';
import {
  formatBoardTimestamp,
  getBoard,
  getUploadedAssets,
  saveBoard,
  saveUploadedAsset,
} from '../lib/storage';
import { cn } from '../lib/utils';
import type { BoardElement, BoardRecord, ShapeType, ToolMode, UploadedAsset } from '../types/board';

const SCENE_WIDTH = 4200;
const SCENE_HEIGHT = 2600;
const FILL_OPTIONS = ['#FFF9B1', '#FFD4DF', '#E2F7D8', '#D9E8FE', '#FFFFFF', '#FAD1A1'];
const FONT_SIZE_OPTIONS = [12, 14, 16, 18, 24, 32, 40, 48, 56, 64];

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'connector-start' | 'connector-end';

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

const RESIZE_HANDLE_CLASS_MAP: Record<ResizeHandle, string> = {
  nw: '-left-2.5 -top-2.5 cursor-nwse-resize',
  n: 'left-1/2 -top-2.5 -translate-x-1/2 cursor-ns-resize',
  ne: '-right-2.5 -top-2.5 cursor-nesw-resize',
  e: '-right-2.5 top-1/2 -translate-y-1/2 cursor-ew-resize',
  se: '-bottom-2.5 -right-2.5 cursor-nwse-resize',
  s: 'bottom-[-10px] left-1/2 -translate-x-1/2 cursor-ns-resize',
  sw: '-bottom-2.5 -left-2.5 cursor-nesw-resize',
  w: '-left-2.5 top-1/2 -translate-y-1/2 cursor-ew-resize',
  'connector-start': '-left-3 -top-3 cursor-grab',
  'connector-end': '-right-3 -bottom-3 cursor-grab',
};

const CONNECTOR_PATH_OPTIONS: Array<{ id: 'straight' | 'elbow' | 'curve'; label: string }> = [
  { id: 'straight', label: 'Straight' },
  { id: 'elbow', label: 'Elbow' },
  { id: 'curve', label: 'Curve' },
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

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export default function BoardPage() {
  const navigate = useNavigate();
  const { boardId } = useParams();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const resizeRef = useRef<{
    id: string;
    handle: ResizeHandle;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    originWidth: number;
    originHeight: number;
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
  const [uploadedAssets, setUploadedAssets] = useState<UploadedAsset[]>([]);
  const [isExporting, setIsExporting] = useState(false);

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
    setUploadedAssets(getUploadedAssets());
  }, [boardId, navigate]);

  useEffect(() => {
    if (!board) {
      return;
    }

    saveBoard(board);
  }, [board]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (resizeRef.current) {
        const { handle, id, originHeight, originWidth, originX, originY, startClientX, startClientY } =
          resizeRef.current;
        const deltaX = (event.clientX - startClientX) / zoomRef.current;
        const deltaY = (event.clientY - startClientY) / zoomRef.current;

        setBoard((current) => {
          if (!current) {
            return current;
          }

          return {
            ...current,
            updatedAt: new Date().toISOString(),
            elements: current.elements.map((element) => {
              if (element.id !== id) {
                return element;
              }

              const minWidth = element.type === 'connector' ? 80 : element.type === 'table' ? 220 : 80;
              const minHeight = element.type === 'connector' ? 40 : element.type === 'text' ? 60 : 60;
              let nextX = originX;
              let nextY = originY;
              let nextWidth = originWidth;
              let nextHeight = originHeight;

              if (handle === 'connector-start') {
                nextWidth = Math.max(minWidth, originWidth - deltaX);
                nextHeight = Math.max(minHeight, originHeight - deltaY);
                nextX = originX + (originWidth - nextWidth);
                nextY = originY + (originHeight - nextHeight);
                return { ...element, x: nextX, y: nextY, width: nextWidth, height: nextHeight };
              }

              if (handle === 'connector-end') {
                nextWidth = Math.max(minWidth, originWidth + deltaX);
                nextHeight = Math.max(minHeight, originHeight + deltaY);
                return { ...element, width: nextWidth, height: nextHeight };
              }

              if (handle.includes('e')) {
                nextWidth = Math.max(minWidth, originWidth + deltaX);
              }

              if (handle.includes('s')) {
                nextHeight = Math.max(minHeight, originHeight + deltaY);
              }

              if (handle.includes('w')) {
                nextWidth = Math.max(minWidth, originWidth - deltaX);
                nextX = originX + (originWidth - nextWidth);
              }

              if (handle.includes('n')) {
                nextHeight = Math.max(minHeight, originHeight - deltaY);
                nextY = originY + (originHeight - nextHeight);
              }

              return { ...element, x: nextX, y: nextY, width: nextWidth, height: nextHeight };
            }),
          };
        });
        return;
      }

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
        return;
      }

      if (panRef.current) {
        const { originX, originY, startClientX, startClientY } = panRef.current;
        setPan({ x: originX + event.clientX - startClientX, y: originY + event.clientY - startClientY });
      }
    };

    const handlePointerUp = () => {
      dragRef.current = null;
      resizeRef.current = null;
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
      top: Math.max(16, selectedElement.y * zoom + pan.y - 54),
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

  const addElement = (
    type: BoardElement['type'],
    options?: {
      shapeType?: ShapeType;
      asset?: UploadedAsset;
    },
  ) => {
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
          opacity: 1,
          textColor: '#111827',
          fontSize: 20,
          fontWeight: 600,
          fontStyle: 'normal',
          textDecoration: 'none',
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
          height: 80,
          fill: 'transparent',
          stroke: 'transparent',
          opacity: 1,
          textColor: '#111827',
          fontSize: 34,
          fontWeight: 600,
          fontStyle: 'normal',
          textDecoration: 'none',
          content: 'Type something',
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
          opacity: 1,
          textColor: '#111827',
          fontSize: 14,
          fontWeight: 600,
          fontStyle: 'normal',
          textDecoration: 'none',
          rows: 4,
          cols: 3,
          cells: createTableCells(4, 3),
        };
        break;
      case 'connector':
        nextElement = {
          id,
          type,
          x: point.x - 120,
          y: point.y - 30,
          width: 240,
          height: 80,
          fill: 'transparent',
          stroke: '#4262FF',
          opacity: 1,
          textColor: '#4262FF',
          fontSize: 12,
          fontWeight: 700,
          fontStyle: 'normal',
          textDecoration: 'none',
          label: 'flow',
          lineStyle: 'solid',
          pathStyle: 'elbow',
        };
        break;
      case 'image':
        nextElement = {
          id,
          type,
          x: point.x - 90,
          y: point.y - 90,
          width: 180,
          height: 180,
          fill: 'transparent',
          stroke: 'transparent',
          opacity: 1,
          textColor: '#111827',
          fontSize: 14,
          fontWeight: 600,
          fontStyle: 'normal',
          textDecoration: 'none',
          src: options?.asset?.dataUrl ?? '',
          name: options?.asset?.name ?? 'Uploaded icon',
          assetId: options?.asset?.id,
          objectFit: 'contain',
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
          opacity: 1,
          textColor: '#111827',
          fontSize: 16,
          fontWeight: 600,
          fontStyle: 'normal',
          textDecoration: 'none',
          shapeType: options?.shapeType ?? 'rounded-rectangle',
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

  const updateSelectedStyle = (patch: Partial<BoardElement>) => {
    if (!selectedElement) {
      return;
    }

    updateElement(selectedElement.id, (element) => ({ ...element, ...patch } as BoardElement));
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
        cells: element.cells.map((row) => [...row, '']),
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
    if (activeTool === 'hand') {
      return;
    }

    event.stopPropagation();
    setSelectedElementId(element.id);

    if (isEditableTarget(event.target)) {
      return;
    }

    dragRef.current = {
      id: element.id,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: element.x,
      originY: element.y,
    };
  };

  const handleResizePointerDown = (
    event: ReactPointerEvent<HTMLButtonElement>,
    element: BoardElement,
    handle: ResizeHandle,
  ) => {
    event.stopPropagation();
    setSelectedElementId(element.id);
    resizeRef.current = {
      id: element.id,
      handle,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: element.x,
      originY: element.y,
      originWidth: element.width,
      originHeight: element.height,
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
    const nextZoom = Math.min(1.9, Math.max(0.45, zoom - event.deltaY * 0.001));

    setZoom(nextZoom);
    setPan({ x: pointerX - worldX * nextZoom, y: pointerY - worldY * nextZoom });
  };

  const handleUploadAssets = async (files: FileList | null) => {
    if (!files?.length) {
      return;
    }

    const nextAssets: UploadedAsset[] = [];

    for (const file of Array.from(files)) {
      const dataUrl = await readFileAsDataUrl(file);
      const asset: UploadedAsset = {
        id: createId(),
        name: file.name,
        dataUrl,
        createdAt: new Date().toISOString(),
      };
      saveUploadedAsset(asset);
      nextAssets.push(asset);
    }

    const storedAssets = getUploadedAssets();
    setUploadedAssets(storedAssets);

    if (nextAssets[0]) {
      addElement('image', { asset: nextAssets[0] });
    }
  };

  const exportBoard = async (format: 'png' | 'jpeg') => {
    if (!canvasRef.current || !board) {
      return;
    }

    setIsExporting(true);

    try {
      const dataUrl =
        format === 'png'
          ? await toPng(canvasRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: '#f4f4f6' })
          : await toJpeg(canvasRef.current, {
              cacheBust: true,
              pixelRatio: 2,
              backgroundColor: '#f4f4f6',
              quality: 0.95,
            });

      const link = document.createElement('a');
      const safeName = board.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'diagram';
      link.download = `${safeName}.${format === 'png' ? 'png' : 'jpeg'}`;
      link.href = dataUrl;
      link.click();
    } finally {
      setIsExporting(false);
    }
  };

  const getConnectorPath = (element: Extract<BoardElement, { type: 'connector' }>) => {
    const startX = 10;
    const startY = 10;
    const endX = Math.max(20, element.width - 14);
    const endY = Math.max(20, element.height - 10);
    const middleX = element.width / 2;

    if (element.pathStyle === 'curve') {
      return `M ${startX} ${startY} C ${middleX} ${startY}, ${middleX} ${endY}, ${endX} ${endY}`;
    }

    if (element.pathStyle === 'elbow') {
      return `M ${startX} ${startY} H ${middleX} V ${endY} H ${endX}`;
    }

    return `M ${startX} ${startY} L ${endX} ${endY}`;
  };

  const renderResizeHandles = (element: BoardElement) => {
    if (element.type === 'connector') {
      return (
        <>
          {(['connector-start', 'connector-end'] as ResizeHandle[]).map((handle) => (
            <button
              className={cn('absolute z-20 h-7 w-7 rounded-full bg-transparent', RESIZE_HANDLE_CLASS_MAP[handle])}
              data-testid={`resize-handle-${element.id}-${handle}`}
              key={handle}
              onPointerDown={(event) => handleResizePointerDown(event, element, handle)}
              type="button"
            >
              <span className="absolute inset-[5px] rounded-full border-2 border-white bg-[#4262FF] shadow-[0_0_0_2px_rgba(66,98,255,0.22)]" />
            </button>
          ))}
        </>
      );
    }

    return (['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as ResizeHandle[]).map((handle) => (
      <button
        className={cn('absolute z-20 h-7 w-7 rounded-full bg-transparent', RESIZE_HANDLE_CLASS_MAP[handle])}
        data-testid={`resize-handle-${element.id}-${handle}`}
        key={handle}
        onPointerDown={(event) => handleResizePointerDown(event, element, handle)}
        type="button"
      >
        <span className="absolute inset-[6px] rounded-full border-2 border-[#4262FF] bg-white shadow-[0_0_0_2px_rgba(66,98,255,0.15)]" />
      </button>
    ));
  };

  const renderElement = (element: BoardElement, isSelected: boolean) => {
    if (element.type === 'sticky') {
      return (
        <div
          className={cn(
            'relative h-full w-full rounded-[8px] border p-5 shadow-[0_14px_24px_rgba(15,23,42,0.08)]',
            isSelected && 'ring-2 ring-[#4262FF] ring-offset-2',
          )}
          style={{ backgroundColor: element.fill, borderColor: element.stroke, opacity: element.opacity, transform: 'rotate(1deg)' }}
        >
          <div className="mb-3 inline-flex rounded-full bg-black/5 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4b5563]">
            {element.accent}
          </div>
          <textarea
            className="h-[130px] w-full resize-none bg-transparent outline-none"
            data-testid={`sticky-content-${element.id}`}
            onChange={(event) =>
              updateElement(element.id, (current) =>
                current.type === 'sticky' ? { ...current, content: event.target.value } : current,
              )
            }
            onPointerDown={(event) => {
              setSelectedElementId(element.id);
              event.stopPropagation();
            }}
            style={{
              color: element.textColor,
              fontSize: element.fontSize,
              fontWeight: element.fontWeight,
              fontStyle: element.fontStyle,
              textDecoration: element.textDecoration,
              lineHeight: 1.45,
            }}
            value={element.content}
          />
        </div>
      );
    }

    if (element.type === 'text') {
      return (
        <textarea
          className={cn(
            'h-full w-full resize-none bg-transparent outline-none',
            isSelected && 'rounded-2xl border border-[#4262FF] bg-white/70 px-3 py-2',
          )}
          data-testid={`text-content-${element.id}`}
          onChange={(event) =>
            updateElement(element.id, (current) =>
              current.type === 'text' ? { ...current, content: event.target.value } : current,
            )
          }
          onPointerDown={(event) => {
            setSelectedElementId(element.id);
            event.stopPropagation();
          }}
          style={{
            color: element.textColor,
            fontSize: element.fontSize,
            fontWeight: element.fontWeight,
            fontStyle: element.fontStyle,
            textDecoration: element.textDecoration,
            lineHeight: 1.15,
            opacity: element.opacity,
          }}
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
          style={{ borderColor: element.stroke, opacity: element.opacity }}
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
                  onPointerDown={(event) => {
                    setSelectedElementId(element.id);
                    event.stopPropagation();
                  }}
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
              <marker id={`arrow-head-${element.id}`} markerHeight="8" markerWidth="8" orient="auto" refX="7" refY="4">
                <path d="M0,0 L8,4 L0,8 z" fill={element.stroke} />
              </marker>
            </defs>
            <path
              d={getConnectorPath(element)}
              fill="none"
              markerEnd={`url(#arrow-head-${element.id})`}
              opacity={element.opacity}
              stroke={element.stroke}
              strokeDasharray={element.lineStyle === 'dashed' ? '10 8' : '0'}
              strokeLinecap="round"
              strokeWidth="3"
            />
            <circle cx="10" cy="10" fill="#4262FF" opacity="0.18" r="6" />
            <circle cx={Math.max(20, element.width - 14)} cy={Math.max(20, element.height - 10)} fill="#4262FF" opacity="0.18" r="6" />
          </svg>
          <input
            className="absolute left-1/2 top-1/2 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-white/95 px-2 py-1 text-center shadow-sm outline-none"
            data-testid={`connector-label-${element.id}`}
            onChange={(event) =>
              updateElement(element.id, (current) =>
                current.type === 'connector' ? { ...current, label: event.target.value } : current,
              )
            }
          onPointerDown={(event) => {
            setSelectedElementId(element.id);
            event.stopPropagation();
          }}
            style={{
              color: element.textColor,
              fontSize: element.fontSize,
              fontWeight: element.fontWeight,
              fontStyle: element.fontStyle,
              textDecoration: element.textDecoration,
            }}
            value={element.label}
          />
        </div>
      );
    }

    if (element.type === 'image') {
      return (
        <div
          className={cn(
            'relative flex h-full w-full items-center justify-center overflow-hidden rounded-[24px] p-0',
            isSelected && 'ring-2 ring-[#4262FF] ring-offset-2',
          )}
          style={{ opacity: element.opacity }}
        >
          <img
            alt={element.name}
            className="h-full w-full"
            data-testid={`uploaded-image-${element.id}`}
            referrerPolicy="no-referrer"
            src={element.src}
            style={{ objectFit: element.objectFit }}
          />
        </div>
      );
    }

    if (element.type === 'shape') {
      const isDatabase = element.shapeType === 'database';

      return (
        <div className="relative h-full w-full">
          <div
            className={cn(
              'absolute inset-0 border-2 shadow-[0_12px_24px_rgba(15,23,42,0.05)]',
              isSelected && 'ring-2 ring-[#4262FF] ring-offset-2',
            )}
            style={{
              ...getShapeStyle(element.shapeType),
              backgroundColor: element.fill,
              borderColor: element.stroke,
              opacity: element.opacity,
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
              className="w-full bg-transparent text-center outline-none"
              data-testid={`shape-label-${element.id}`}
              onChange={(event) =>
                updateElement(element.id, (current) =>
                  current.type === 'shape' ? { ...current, label: event.target.value } : current,
                )
              }
              onPointerDown={(event) => {
                setSelectedElementId(element.id);
                event.stopPropagation();
              }}
              style={{
                color: element.textColor,
                fontSize: element.fontSize,
                fontWeight: element.fontWeight,
                fontStyle: element.fontStyle,
                textDecoration: element.textDecoration,
              }}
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

  const supportsFillControls = selectedElement && ['shape', 'sticky', 'table'].includes(selectedElement.type);
  const supportsTextControls = selectedElement && ['shape', 'sticky', 'text', 'connector'].includes(selectedElement.type);

  return (
    <div className="relative h-screen overflow-hidden bg-[#f4f4f6] text-[#050505]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.85),transparent_35%),linear-gradient(180deg,#f8f8fa_0%,#f4f4f6_100%)]" />

      <header className="absolute left-4 right-4 top-4 z-40 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/5 bg-white/95 px-4 py-3 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-3">
          <button
            className="inline-flex items-center gap-3 rounded-2xl px-2 py-1 text-left transition hover:bg-[#f7f7f9]"
            data-testid="board-back-dashboard-button"
            onClick={() => navigate('/')}
            type="button"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4262FF] text-lg font-semibold text-white">
              m
            </div>
            <div>
              <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7b8494]">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to dashboard
              </div>
              <div className="text-sm font-medium text-[#111827]" data-testid="board-back-label">
                Open dashboard
              </div>
            </div>
          </button>

          <input
            className="w-[280px] max-w-full rounded-xl border border-transparent bg-transparent px-2 py-1 text-lg font-semibold tracking-tight outline-none transition hover:border-black/5 focus:border-[#4262FF] focus:bg-[#f8faff]"
            data-testid="board-name-input"
            onChange={(event) =>
              setBoard((current) => (current ? { ...current, name: event.target.value, updatedAt: new Date().toISOString() } : current))
            }
            value={board.name}
          />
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
          <button
            className="inline-flex items-center gap-2 rounded-full border border-black/8 bg-[#f7f7f9] px-3 py-2 text-sm font-medium text-[#111827] transition hover:bg-[#eef2ff]"
            data-testid="export-png-button"
            disabled={isExporting}
            onClick={() => void exportBoard('png')}
            type="button"
          >
            <Download className="h-4 w-4 text-[#4262FF]" />
            PNG
          </button>
          <button
            className="inline-flex items-center gap-2 rounded-full border border-black/8 bg-[#f7f7f9] px-3 py-2 text-sm font-medium text-[#111827] transition hover:bg-[#eef2ff]"
            data-testid="export-jpeg-button"
            disabled={isExporting}
            onClick={() => void exportBoard('jpeg')}
            type="button"
          >
            <Download className="h-4 w-4 text-[#4262FF]" />
            JPEG
          </button>
          <div className="rounded-full bg-[#f7f7f9] px-3 py-2 text-sm font-medium text-[#5b6470]" data-testid="board-save-status">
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
              className={cn('absolute touch-none select-none overflow-visible', selectedElementId === element.id && 'z-20')}
              data-element-root="true"
              data-testid={`board-element-${element.type}-${element.id}`}
              key={element.id}
              onPointerDown={(event) => handleElementPointerDown(event, element)}
              style={{ left: element.x, top: element.y, width: element.width, height: element.height }}
            >
              {renderElement(element, selectedElementId === element.id)}
              {selectedElementId === element.id && renderResizeHandles(element)}
            </div>
          ))}
        </div>
      </main>

      <AnimatePresence>
        {selectedElement && selectedToolbarPosition && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute z-50 flex max-w-[calc(100vw-4rem)] flex-wrap items-center gap-2 rounded-2xl border border-black/5 bg-white px-3 py-2 shadow-[0_20px_45px_rgba(15,23,42,0.12)]"
            data-testid="selected-element-toolbar"
            initial={{ opacity: 0, y: 8 }}
            style={{ left: selectedToolbarPosition.left, top: selectedToolbarPosition.top, transform: 'translate(-50%, -100%)' }}
          >
            {supportsFillControls &&
              FILL_OPTIONS.map((color) => (
                <button
                  className="h-7 w-7 rounded-full border border-black/10 transition hover:scale-105"
                  data-testid={`fill-option-${color.replace('#', '')}`}
                  key={color}
                  onClick={() => updateSelectedStyle({ fill: color })}
                  style={{ backgroundColor: color }}
                  type="button"
                />
              ))}

            <div className="flex items-center gap-2 rounded-full bg-[#f7f7f9] px-3 py-2 text-xs font-semibold text-[#111827]">
              <span data-testid="selected-opacity-label">Opacity</span>
              <input
                className="w-24 accent-[#4262FF]"
                data-testid="selected-opacity-slider"
                max="100"
                min="20"
                onChange={(event) => updateSelectedStyle({ opacity: Number(event.target.value) / 100 })}
                type="range"
                value={Math.round((selectedElement.opacity ?? 1) * 100)}
              />
              <span>{Math.round((selectedElement.opacity ?? 1) * 100)}%</span>
            </div>

            {supportsTextControls && (
              <>
                <select
                  className="rounded-full border border-black/8 bg-[#f7f7f9] px-3 py-2 text-xs font-semibold text-[#111827] outline-none"
                  data-testid="selected-font-size-select"
                  onChange={(event) => updateSelectedStyle({ fontSize: Number(event.target.value) })}
                  value={selectedElement.fontSize}
                >
                  {FONT_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}px
                    </option>
                  ))}
                </select>
                <button
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-full transition',
                    selectedElement.fontWeight >= 700 ? 'bg-[#eef2ff] text-[#4262FF]' : 'text-[#111827] hover:bg-[#f7f7f9]',
                  )}
                  data-testid="selected-bold-button"
                  onClick={() => updateSelectedStyle({ fontWeight: selectedElement.fontWeight >= 700 ? 500 : 700 })}
                  type="button"
                >
                  <Bold className="h-4 w-4" />
                </button>
                <button
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-full transition',
                    selectedElement.fontStyle === 'italic' ? 'bg-[#eef2ff] text-[#4262FF]' : 'text-[#111827] hover:bg-[#f7f7f9]',
                  )}
                  data-testid="selected-italic-button"
                  onClick={() => updateSelectedStyle({ fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic' })}
                  type="button"
                >
                  <Italic className="h-4 w-4" />
                </button>
                <button
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-full transition',
                    selectedElement.textDecoration === 'underline'
                      ? 'bg-[#eef2ff] text-[#4262FF]'
                      : 'text-[#111827] hover:bg-[#f7f7f9]',
                  )}
                  data-testid="selected-underline-button"
                  onClick={() =>
                    updateSelectedStyle({ textDecoration: selectedElement.textDecoration === 'underline' ? 'none' : 'underline' })
                  }
                  type="button"
                >
                  <Underline className="h-4 w-4" />
                </button>
              </>
            )}

            {selectedElement.type === 'connector' && (
              <>
                {CONNECTOR_PATH_OPTIONS.map((option) => (
                  <button
                    className={cn(
                      'rounded-full px-3 py-2 text-xs font-semibold transition',
                      selectedElement.pathStyle === option.id
                        ? 'bg-[#eef2ff] text-[#4262FF]'
                        : 'bg-[#f7f7f9] text-[#111827] hover:bg-[#eef2ff]',
                    )}
                    data-testid={`connector-path-${option.id}-button`}
                    key={option.id}
                    onClick={() => updateSelectedStyle({ pathStyle: option.id })}
                    type="button"
                  >
                    {option.label}
                  </button>
                ))}
                <button
                  className="rounded-full bg-[#f7f7f9] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:bg-[#eef2ff]"
                  data-testid="connector-dash-toggle-button"
                  onClick={() => updateSelectedStyle({ lineStyle: selectedElement.lineStyle === 'dashed' ? 'solid' : 'dashed' })}
                  type="button"
                >
                  {selectedElement.lineStyle === 'dashed' ? 'Solid' : 'Dashed'}
                </button>
              </>
            )}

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
          onClick={() => setZoom((current) => Math.min(1.9, current + 0.1))}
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
            className="absolute right-4 top-28 z-40 flex h-[calc(100vh-9rem)] w-[344px] flex-col rounded-[24px] border border-black/5 bg-white/95 p-4 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm"
            exit={{ opacity: 0, x: 24 }}
            initial={{ opacity: 0, x: 24 }}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7b8494]">Library</p>
                <h2 className="text-xl font-semibold tracking-tight" data-testid="library-heading">
                  Shapes, icons & exports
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
                placeholder="Search shapes or icons"
                value={librarySearch}
              />
            </label>

            <input
              accept="image/*,.svg"
              className="hidden"
              data-testid="asset-upload-input"
              multiple
              onChange={(event) => void handleUploadAssets(event.target.files)}
              ref={uploadInputRef}
              type="file"
            />

            <div className="mb-4 grid grid-cols-3 gap-3">
              <button
                className="rounded-2xl border border-black/8 bg-[#f7f7f9] px-4 py-3 text-left transition hover:border-[#4262FF] hover:bg-[#eef2ff]"
                data-testid="quick-add-table-button"
                onClick={() => addElement('table')}
                type="button"
              >
                <Table className="mb-3 h-5 w-5 text-[#4262FF]" />
                <div className="text-sm font-semibold text-[#111827]">Table</div>
              </button>
              <button
                className="rounded-2xl border border-black/8 bg-[#f7f7f9] px-4 py-3 text-left transition hover:border-[#4262FF] hover:bg-[#eef2ff]"
                data-testid="quick-add-sticky-button"
                onClick={() => addElement('sticky')}
                type="button"
              >
                <StickyNote className="mb-3 h-5 w-5 text-[#4262FF]" />
                <div className="text-sm font-semibold text-[#111827]">Sticky</div>
              </button>
              <button
                className="rounded-2xl border border-black/8 bg-[#f7f7f9] px-4 py-3 text-left transition hover:border-[#4262FF] hover:bg-[#eef2ff]"
                data-testid="upload-icons-button"
                onClick={() => uploadInputRef.current?.click()}
                type="button"
              >
                <Upload className="mb-3 h-5 w-5 text-[#4262FF]" />
                <div className="text-sm font-semibold text-[#111827]">Upload</div>
              </button>
            </div>

            <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto pr-1">
              {uploadedAssets.length > 0 && (
                <section className="rounded-2xl border border-black/5 bg-[#f8f9fb] p-3">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-[#111827]">Uploaded icons</div>
                      <div className="text-xs text-[#667085]">Stored from your local machine</div>
                    </div>
                    <div className="rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-[#667085]">
                      {uploadedAssets.length}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {uploadedAssets.map((asset) => (
                      <button
                        className="rounded-2xl border border-black/8 bg-white p-2 transition hover:border-[#4262FF] hover:bg-[#eef2ff]"
                        data-testid={`uploaded-asset-item-${asset.id}`}
                        key={asset.id}
                        onClick={() => addElement('image', { asset })}
                        type="button"
                      >
                        <img
                          alt={asset.name}
                          className="mb-2 aspect-square w-full rounded-xl object-contain"
                          referrerPolicy="no-referrer"
                          src={asset.dataUrl}
                        />
                        <div className="truncate text-[11px] font-medium text-[#374151]">{asset.name}</div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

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
                    <ChevronDown className={cn('h-4 w-4 text-[#667085] transition-transform', expandedSections[category.id] && 'rotate-180')} />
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
                            onClick={() => addElement('shape', { shapeType: item.shapeType })}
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
                          : selectedElement.type === 'image'
                            ? 'Uploaded icon settings'
                            : 'Text settings'}
                </h3>
                <p className="mt-2 text-xs leading-5 text-[#667085]" data-testid="selection-summary-text">
                  Drag to move, use the blue handles to resize, and use the top toolbar to control color, opacity,
                  text styling, or connector shape.
                </p>
              </div>
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
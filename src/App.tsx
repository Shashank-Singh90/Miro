/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  MousePointer2, 
  Square, 
  Type, 
  StickyNote, 
  PenTool, 
  Library, 
  Plus, 
  History, 
  MessageSquare, 
  Video, 
  Share2, 
  Undo2, 
  Redo2, 
  Search, 
  Settings,
  MoreVertical,
  Bold,
  Italic,
  List,
  Link2,
  ChevronDown,
  Minus,
  Maximize2,
  Cloud,
  Database,
  HardDrive,
  Layout,
  User,
  HelpCircle,
  Grid3X3,
  Home,
  Bell,
  Mail,
  Calendar,
  Folder,
  FileText,
  MoreHorizontal,
  Circle,
  Triangle,
  ArrowRight,
  MousePointer,
  Hand,
  ArrowUpRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// --- Types ---

type Tool = 'select' | 'hand' | 'shapes' | 'text' | 'notes' | 'pen' | 'assets' | 'arrow';

interface CanvasElement {
  id: string;
  type: 'sticky' | 'shape' | 'text' | 'path' | 'arrow' | 'image';
  x: number;
  y: number;
  width?: number;
  height?: number;
  content?: string;
  color?: string;
  tag?: string;
  author?: string;
  authorAvatar?: string;
  title?: string;
  points?: { x: number; y: number }[];
  shapeType?: 'square' | 'circle' | 'triangle' | 'diamond' | 'hexagon' | 'parallelogram' | 'star' | 'message-square' | 'database' | 'cylinder';
  arrowType?: 'straight' | 'elbow' | 'curved' | 'double' | 'dashed';
  src?: string;
}

// --- Components ---

const FlowchartShape: React.FC<{ element: CanvasElement; onUpdate: (id: string, updates: Partial<CanvasElement>) => void }> = ({ element, onUpdate }) => {
  const renderShape = () => {
    switch (element.shapeType) {
      case 'circle': return "rounded-full aspect-square flex flex-col justify-center";
      case 'triangle': return "clip-triangle";
      case 'diamond': return "clip-diamond";
      case 'hexagon': return "clip-hexagon";
      case 'parallelogram': return "clip-parallelogram";
      case 'star': return "clip-star";
      case 'message-square': return "rounded-xl rounded-bl-none";
      case 'database':
      case 'cylinder': return "clip-cylinder";
      default: return "rounded-xl";
    }
  };

  return (
    <motion.div
      drag
      dragMomentum={false}
      onDragEnd={(_, info) => onUpdate(element.id, { x: element.x + info.offset.x, y: element.y + info.offset.y })}
      className="absolute cursor-move"
      style={{ left: element.x, top: element.y }}
    >
      <div className={cn(
        "p-6 bg-surface-container-lowest border border-outline-variant/30 shadow-sm text-center relative group min-w-[160px]",
        renderShape()
      )}>
        {element.title && <span className="text-sm font-bold text-on-surface uppercase tracking-widest mb-2 block">{element.title}</span>}
        <p className="text-xs text-on-surface-variant">{element.content}</p>
        
        {/* Selection border on hover */}
        <div className="absolute inset-0 border-2 border-primary/0 group-hover:border-primary/20 rounded-xl transition-all pointer-events-none" />
      </div>
    </motion.div>
  );
};

const ArrowComponent: React.FC<{ element: CanvasElement; onUpdate: (id: string, updates: Partial<CanvasElement>) => void }> = ({ element, onUpdate }) => (
  <motion.div
    drag
    dragMomentum={false}
    onDragEnd={(_, info) => onUpdate(element.id, { x: element.x + info.offset.x, y: element.y + info.offset.y })}
    className="absolute cursor-move group"
    style={{ left: element.x, top: element.y }}
  >
    <div className="relative w-32 h-8 flex items-center justify-center">
      <svg width="100%" height="100%" viewBox="0 0 128 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path 
          d={
            element.arrowType === 'elbow' ? "M10 16H64V32M64 32H118M118 32L108 22M118 32L108 42" :
            element.arrowType === 'double' ? "M10 16L20 6M10 16L20 26M10 16H118M118 16L108 6M118 16L108 26" : 
            "M10 16H118M118 16L108 6M118 16L108 26"
          } 
          stroke={element.color || "#2045E6"} 
          strokeWidth="3" 
          strokeLinecap="round" 
          strokeLinejoin="round"
          strokeDasharray={element.arrowType === 'dashed' ? "8 8" : "none"}
        />
      </svg>
    </div>
  </motion.div>
);

const ImageComponent: React.FC<{ element: CanvasElement; onUpdate: (id: string, updates: Partial<CanvasElement>) => void }> = ({ element, onUpdate }) => (
  <motion.div
    drag
    dragMomentum={false}
    onDragEnd={(_, info) => onUpdate(element.id, { x: element.x + info.offset.x, y: element.y + info.offset.y })}
    className="absolute cursor-move group"
    style={{ left: element.x, top: element.y }}
  >
    <div className="relative rounded-xl overflow-hidden shadow-lg border border-outline-variant/20 bg-surface-container-lowest">
      <img 
        src={element.src} 
        alt="Canvas asset" 
        className="max-w-[300px] max-h-[300px] object-contain"
        referrerPolicy="no-referrer"
      />
    </div>
  </motion.div>
);

const CanvasText: React.FC<{ element: CanvasElement; onUpdate: (id: string, updates: Partial<CanvasElement>) => void }> = ({ element, onUpdate }) => (
  <motion.div
    drag
    dragMomentum={false}
    onDragEnd={(_, info) => onUpdate(element.id, { x: element.x + info.offset.x, y: element.y + info.offset.y })}
    className="absolute cursor-move"
    style={{ left: element.x, top: element.y }}
  >
    <div className="relative group">
      <h1 className={cn(
        "font-black text-on-background tracking-tighter select-none",
        element.id === 'text-bg' ? "text-7xl opacity-10 uppercase" : "text-2xl"
      )}>
        {element.content}
      </h1>
    </div>
  </motion.div>
);

const TopBar = () => (
  <header className="fixed top-0 left-0 right-0 h-14 bg-surface/80 glass flex justify-between items-center px-6 z-50">
    <div className="flex items-center gap-8">
      <div className="flex items-center gap-2">
        <span className="text-lg font-bold tracking-tight text-on-background">Infinite Studio</span>
        <ChevronDown className="w-4 h-4 text-outline-variant" />
      </div>
      <nav className="hidden md:flex items-center gap-4">
        {['File', 'Edit', 'View', 'Share'].map((item) => (
          <button key={item} className="text-sm font-medium text-on-surface-variant hover:bg-surface-container-low px-2 py-1 rounded transition-colors">
            {item}
          </button>
        ))}
      </nav>
    </div>
    
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2 mr-4">
        <button className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-lg transition-colors">
          <History className="w-5 h-5" />
        </button>
        <button className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-lg transition-colors">
          <MessageSquare className="w-5 h-5" />
        </button>
        <button className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-lg transition-colors">
          <Video className="w-5 h-5" />
        </button>
      </div>
      
      <button className="px-4 py-1.5 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-xl font-semibold text-xs shadow-lg shadow-primary/20 hover:opacity-90 transition-all active:scale-95">
        Collaborate
      </button>
      
      <div className="w-8 h-8 rounded-full border-2 border-surface-container-lowest bg-primary-container flex items-center justify-center text-[10px] font-bold text-on-primary-container shadow-sm">
        SS
      </div>
    </div>
  </header>
);

const SideBar = ({ activeTool, setActiveTool, onAddElement }: { activeTool: Tool, setActiveTool: (t: Tool) => void, onAddElement: (type: CanvasElement['type'], extra?: any) => void }) => {
  const [showShapeMenu, setShowShapeMenu] = useState(false);
  const [showArrowMenu, setShowArrowMenu] = useState(false);
  
  const tools: { id: Tool; icon: React.ElementType; label: string }[] = [
    { id: 'select', icon: MousePointer2, label: 'Select' },
    { id: 'hand', icon: Hand, label: 'Hand' },
    { id: 'shapes', icon: Square, label: 'Shapes' },
    { id: 'arrow', icon: ArrowUpRight, label: 'Arrows' },
    { id: 'text', icon: Type, label: 'Text' },
    { id: 'notes', icon: StickyNote, label: 'Notes' },
    { id: 'pen', icon: PenTool, label: 'Pen' },
    { id: 'assets', icon: Library, label: 'Assets' },
  ];

  return (
    <aside className="fixed left-4 top-20 flex flex-col items-center py-4 gap-2 bg-surface-container-low/80 glass rounded-2xl w-16 shadow-lg z-40">
      {tools.map((tool) => (
        <div key={tool.id} className="relative">
          <button
            onClick={() => {
              setActiveTool(tool.id);
              if (tool.id === 'shapes') {
                setShowShapeMenu(!showShapeMenu);
                setShowArrowMenu(false);
              } else if (tool.id === 'arrow') {
                setShowArrowMenu(!showArrowMenu);
                setShowShapeMenu(false);
              } else {
                setShowShapeMenu(false);
                setShowArrowMenu(false);
              }
            }}
            className={cn(
              "flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all duration-300 group relative",
              activeTool === tool.id 
                ? "bg-surface-container-lowest text-primary shadow-sm" 
                : "text-on-surface-variant hover:bg-surface-container-lowest/50"
            )}
          >
            <tool.icon className={cn("w-5 h-5", activeTool === tool.id && "fill-primary/10")} />
            <span className="text-[9px] font-semibold mt-1 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity absolute -right-12 bg-on-background text-surface px-2 py-1 rounded pointer-events-none">
              {tool.label}
            </span>
          </button>

          {tool.id === 'shapes' && showShapeMenu && (
            <motion.div 
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="absolute left-16 top-0 bg-surface-container-lowest glass p-2 rounded-xl shadow-xl flex flex-col gap-1 min-w-[140px]"
            >
              {[
                { type: 'square', icon: Square },
                { type: 'circle', icon: Circle },
                { type: 'triangle', icon: Triangle },
                { type: 'diamond', icon: Grid3X3 },
                { type: 'hexagon', icon: Layout },
                { type: 'parallelogram', icon: Square },
                { type: 'star', icon: HelpCircle }
              ].map((s) => (
                <button 
                  key={s.type}
                  onClick={() => {
                    onAddElement('shape', { shapeType: s.type });
                    setShowShapeMenu(false);
                  }}
                  className="flex items-center gap-3 px-3 py-2 hover:bg-surface-container-low rounded-lg text-sm transition-colors text-on-surface-variant"
                >
                  <s.icon className="w-4 h-4" />
                  <span className="capitalize">{s.type}</span>
                </button>
              ))}
            </motion.div>
          )}

          {tool.id === 'arrow' && showArrowMenu && (
            <motion.div 
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="absolute left-16 top-0 bg-surface-container-lowest glass p-2 rounded-xl shadow-xl flex flex-col gap-1 min-w-[140px]"
            >
              {[
                { type: 'straight', icon: ArrowRight },
                { type: 'elbow', icon: ChevronDown },
                { type: 'double', icon: MoreHorizontal },
                { type: 'dashed', icon: Minus }
              ].map((a) => (
                <button 
                  key={a.type}
                  onClick={() => {
                    onAddElement('arrow', { arrowType: a.type });
                    setShowArrowMenu(false);
                  }}
                  className="flex items-center gap-3 px-3 py-2 hover:bg-surface-container-low rounded-lg text-sm transition-colors text-on-surface-variant"
                >
                  <a.icon className="w-4 h-4" />
                  <span className="capitalize">{a.type} Arrow</span>
                </button>
              ))}
            </motion.div>
          )}
        </div>
      ))}
      <div className="mt-auto pt-4 border-t border-outline-variant/10 w-full flex justify-center">
        <button className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-all">
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </aside>
  );
};

const LibraryPanel = ({ onAddElement }: { onAddElement: (type: CanvasElement['type'], extra?: any) => void }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        onAddElement('image', { src: event.target?.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <aside className="fixed right-0 top-14 bottom-0 w-72 bg-surface-container-low/80 glass border-l-0 flex flex-col pt-6 z-40">
      <div className="px-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 bg-primary-container rounded-lg flex items-center justify-center text-on-primary">
            <Layout className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-on-background leading-tight">Library</h2>
            <p className="text-[10px] uppercase tracking-widest font-bold text-on-surface-variant">Collaborative Assets</p>
          </div>
        </div>
        
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
          <input 
            type="text" 
            placeholder="Search components..." 
            className="w-full bg-surface-container-lowest border-none rounded-xl py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          className="hidden" 
          accept="image/*" 
        />
        <button 
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-2.5 bg-primary text-on-primary font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          Upload Asset
        </button>
      </div>

      <nav className="flex px-6 mb-4 border-b border-outline-variant/10">
        {['Shapes', 'Flowchart', 'Callouts'].map((tab, i) => (
          <button 
            key={tab} 
            className={cn(
              "flex-1 pb-2 text-[10px] font-bold uppercase tracking-widest transition-all",
              tab === 'Shapes' ? "text-primary border-b-2 border-primary" : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            {tab}
          </button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-8 no-scrollbar">
        <section>
          <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Basic Shapes</h3>
          <div className="grid grid-cols-4 gap-2">
            {[
              { type: 'square', icon: Square },
              { type: 'circle', icon: Circle },
              { type: 'triangle', icon: Triangle },
              { type: 'diamond', icon: Grid3X3 },
              { type: 'hexagon', icon: Layout },
              { type: 'parallelogram', icon: Square },
              { type: 'star', icon: HelpCircle }
            ].map((s) => (
              <button 
                key={s.type}
                onClick={() => onAddElement('shape', { shapeType: s.type })} 
                className="aspect-square bg-surface-container-lowest rounded-lg flex items-center justify-center hover:bg-surface-container-high transition-colors border border-outline-variant/10"
              >
                <s.icon className="w-5 h-5 text-on-surface-variant" />
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Flowchart</h3>
          <div className="grid grid-cols-4 gap-2">
            {[
              { type: 'database', icon: Database },
              { type: 'cylinder', icon: HardDrive },
              { type: 'diamond', icon: Grid3X3 },
              { type: 'hexagon', icon: Layout }
            ].map((s) => (
              <button 
                key={s.type}
                onClick={() => onAddElement('shape', { shapeType: s.type })} 
                className="aspect-square bg-surface-container-lowest rounded-lg flex items-center justify-center hover:bg-surface-container-high transition-colors border border-outline-variant/10"
              >
                <s.icon className="w-5 h-5 text-primary" />
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Callouts</h3>
          <div className="grid grid-cols-4 gap-2">
            {[
              { type: 'message-square', icon: MessageSquare }
            ].map((s) => (
              <button 
                key={s.type}
                onClick={() => onAddElement('shape', { shapeType: s.type })} 
                className="aspect-square bg-surface-container-lowest rounded-lg flex items-center justify-center hover:bg-surface-container-high transition-colors border border-outline-variant/10"
              >
                <s.icon className="w-5 h-5 text-tertiary" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
};

const BottomNav = ({ onUndo, onRedo, onPanToggle, isPanning }: { onUndo: () => void, onRedo: () => void, onPanToggle: () => void, isPanning: boolean }) => (
  <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center px-6 py-3 gap-8 z-50 bg-surface-container-lowest/70 glass rounded-full shadow-xl">
    <button className="flex flex-col items-center gap-1 text-on-background hover:opacity-70 active:scale-90 transition-all">
      <Search className="w-4 h-4" />
      <span className="text-[9px] font-bold uppercase tracking-widest">Zoom</span>
    </button>
    <button 
      onClick={onPanToggle}
      className={cn(
        "flex flex-col items-center gap-1 hover:opacity-70 active:scale-90 transition-all",
        isPanning ? "text-primary" : "text-on-background"
      )}
    >
      <Maximize2 className="w-4 h-4" />
      <span className="text-[9px] font-bold uppercase tracking-widest">Pan</span>
    </button>
    <div className="h-6 w-[1px] bg-outline-variant/20"></div>
    <button onClick={onUndo} className="flex flex-col items-center gap-1 text-on-background hover:opacity-70 active:scale-90 transition-all">
      <Undo2 className="w-4 h-4" />
      <span className="text-[9px] font-bold uppercase tracking-widest">Undo</span>
    </button>
    <button onClick={onRedo} className="flex flex-col items-center gap-1 text-on-background hover:opacity-70 active:scale-90 transition-all">
      <Redo2 className="w-4 h-4" />
      <span className="text-[9px] font-bold uppercase tracking-widest">Redo</span>
    </button>
  </nav>
);

const ContextToolbar = () => (
  <motion.div 
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="absolute -top-16 left-1/2 -translate-x-1/2 flex items-center bg-surface-container-lowest/90 glass p-1.5 rounded-xl shadow-xl gap-1 z-50"
  >
    <button className="p-2 hover:bg-surface-container-low rounded-lg text-on-surface-variant transition-colors">
      <Bold className="w-4 h-4" />
    </button>
    <button className="p-2 hover:bg-surface-container-low rounded-lg text-on-surface-variant transition-colors">
      <Italic className="w-4 h-4" />
    </button>
    <button className="p-2 hover:bg-surface-container-low rounded-lg text-on-surface-variant transition-colors">
      <List className="w-4 h-4" />
    </button>
    <div className="h-4 w-[1px] bg-outline-variant/20 mx-1"></div>
    <button className="p-2 hover:bg-surface-container-low rounded-lg text-on-surface-variant transition-colors">
      <Link2 className="w-4 h-4" />
    </button>
    <div className="h-4 w-[1px] bg-outline-variant/20 mx-1"></div>
    <div className="flex items-center gap-1 px-2">
      <div className="w-5 h-5 rounded-md bg-[#FFD02F] border border-black/5" />
      <ChevronDown className="w-3 h-3 text-outline" />
    </div>
    <div className="h-4 w-[1px] bg-outline-variant/20 mx-1"></div>
    <button className="p-2 hover:bg-surface-container-low rounded-lg text-on-surface-variant transition-colors">
      <MoreVertical className="w-4 h-4" />
    </button>
  </motion.div>
);

const StickyNoteComponent: React.FC<{ element: CanvasElement; onUpdate: (id: string, updates: Partial<CanvasElement>) => void }> = ({ element, onUpdate }) => (
  <motion.div
    drag
    dragMomentum={false}
    onDragEnd={(_, info) => onUpdate(element.id, { x: element.x + info.offset.x, y: element.y + info.offset.y })}
    className="absolute cursor-move group"
    style={{ left: element.x, top: element.y }}
  >
    <ContextToolbar />
    <div 
      className={cn(
        "w-64 h-64 p-8 shadow-lg flex flex-col justify-between transition-transform active:scale-[0.98]",
        element.color || "bg-[#FFF9C4]"
      )}
      style={{ transform: 'rotate(1deg)' }}
    >
      <textarea 
        className="bg-transparent border-none focus:ring-0 text-on-background text-lg font-medium text-center leading-tight resize-none w-full h-full"
        value={element.content}
        onChange={(e) => onUpdate(element.id, { content: e.target.value })}
      />
      
      <div className="flex justify-between items-center">
        {element.tag && (
          <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tight">
            #{element.tag}
          </span>
        )}
        {element.author && (
          <div className="w-7 h-7 rounded-full border-2 border-white shadow-sm overflow-hidden bg-primary-container flex items-center justify-center text-[10px] font-bold text-on-primary-container">
            {element.author[0]}
          </div>
        )}
      </div>
    </div>
    
    {/* Collaborative Cursor Indicator */}
    <div className="absolute -top-6 -left-2 px-2 py-0.5 bg-[#FFD02F] rounded-full text-[10px] font-bold text-on-tertiary-fixed shadow-sm">
      {element.author || 'User'}
    </div>
  </motion.div>
);

const PenPath: React.FC<{ element: CanvasElement }> = ({ element }) => {
  if (!element.points || element.points.length < 2) return null;
  const d = `M ${element.points[0].x} ${element.points[0].y} ${element.points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')}`;
  return (
    <path 
      d={d} 
      fill="none" 
      stroke={element.color || "#2045E6"} 
      strokeWidth="3" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  );
};

export default function App() {
  const [activeTool, setActiveTool] = useState<Tool>('select');
  const [elements, setElements] = useState<CanvasElement[]>([
    {
      id: 'text-bg',
      type: 'text',
      x: 800,
      y: 100,
      content: "Infinite Canvas"
    },
    {
      id: '1',
      type: 'sticky',
      x: 400,
      y: 250,
      content: "Gather user feedback for the new collaborative studio interface.",
      color: "bg-[#FFD02F]",
      tag: "RESEARCH",
      author: "Sarah",
    },
    {
      id: '2',
      type: 'sticky',
      x: 750,
      y: 450,
      content: "Brainstorming: The future of collaborative precision interfaces.",
      color: "bg-[#FFF9C4]",
      author: "Alex",
    },
    {
      id: '3',
      type: 'shape',
      x: 550,
      y: 550,
      title: "Decision Matrix",
      content: "Analyze the viability of cross-platform toolkits before development.",
      shapeType: 'square'
    }
  ]);

  const [history, setHistory] = useState<CanvasElement[][]>([]);
  const [future, setFuture] = useState<CanvasElement[][]>([]);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);
  const canvasRef = useRef<HTMLDivElement>(null);

  const saveToHistory = () => {
    setHistory([...history, elements]);
    setFuture([]);
  };

  const undo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setFuture([elements, ...future]);
    setElements(previous);
    setHistory(history.slice(0, -1));
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory([...history, elements]);
    setElements(next);
    setFuture(future.slice(1));
  };

  const addElement = (type: CanvasElement['type'], extra?: any) => {
    saveToHistory();
    const newElement: CanvasElement = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      x: (window.innerWidth / 2 - pan.x) / zoom,
      y: (window.innerHeight / 2 - pan.y) / zoom,
      content: type === 'text' ? 'New Text' : type === 'sticky' ? 'New Note' : '',
      ...extra
    };
    setElements([...elements, newElement]);
  };

  const updateElement = (id: string, updates: Partial<CanvasElement>) => {
    saveToHistory();
    setElements(elements.map(el => el.id === id ? { ...el, ...updates } : el));
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (activeTool === 'hand' || isPanning) {
      setIsDrawing(true); // Reusing isDrawing for panning state
      return;
    }
    if (activeTool === 'pen') {
      setIsDrawing(true);
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const x = (e.clientX - rect.left - pan.x) / zoom;
        const y = (e.clientY - rect.top - pan.y) / zoom;
        setCurrentPath([{ x, y }]);
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if ((activeTool === 'hand' || isPanning) && isDrawing) {
      setPan({ x: pan.x + e.movementX, y: pan.y + e.movementY });
      return;
    }
    if (isDrawing && activeTool === 'pen') {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const x = (e.clientX - rect.left - pan.x) / zoom;
        const y = (e.clientY - rect.top - pan.y) / zoom;
        setCurrentPath([...currentPath, { x, y }]);
      }
    }
  };

  const handleCanvasMouseUp = () => {
    if (activeTool === 'hand' || isPanning) {
      setIsDrawing(false);
      return;
    }
    if (isDrawing && activeTool === 'pen') {
      setIsDrawing(false);
      if (currentPath.length > 1) {
        saveToHistory();
        const newPath: CanvasElement = {
          id: Math.random().toString(36).substr(2, 9),
          type: 'path',
          x: 0,
          y: 0,
          points: currentPath,
          color: '#2045E6'
        };
        setElements([...elements, newPath]);
      }
      setCurrentPath([]);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (activeTool === 'select' || activeTool === 'hand' || isPanning) return;
    if (activeTool === 'pen') return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const x = (e.clientX - rect.left - pan.x) / zoom;
      const y = (e.clientY - rect.top - pan.y) / zoom;
      
      const typeMap: Record<string, CanvasElement['type']> = {
        shapes: 'shape',
        text: 'text',
        notes: 'sticky'
      };

      if (typeMap[activeTool]) {
        addElement(typeMap[activeTool], { x, y });
      }
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-surface">
      <TopBar />
      <SideBar activeTool={activeTool} setActiveTool={setActiveTool} onAddElement={addElement} />
      <LibraryPanel onAddElement={addElement} />
      
      {/* Canvas Area */}
      <main 
        ref={canvasRef}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onClick={handleCanvasClick}
        className={cn(
          "absolute inset-0 pt-14 pl-20 pr-72 canvas-dots overflow-hidden",
          (activeTool === 'hand' || isPanning) ? "cursor-grab active:cursor-grabbing" : activeTool === 'select' ? "cursor-default" : activeTool === 'pen' ? "cursor-crosshair" : "cursor-cell"
        )}
      >
        <div 
          className="relative w-full h-full transition-transform duration-75 ease-out"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          <svg className="absolute inset-0 w-[5000px] h-[5000px] pointer-events-none">
            {elements.filter(el => el.type === 'path').map(el => (
              <PenPath key={el.id} element={el} />
            ))}
            {isDrawing && currentPath.length > 1 && activeTool === 'pen' && (
              <path 
                d={`M ${currentPath[0].x} ${currentPath[0].y} ${currentPath.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')}`} 
                fill="none" 
                stroke="#2045E6" 
                strokeWidth="3" 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                opacity="0.5"
              />
            )}
          </svg>

          {/* Canvas Elements */}
          {elements.map((el) => {
            if (el.type === 'sticky') return <StickyNoteComponent key={el.id} element={el} onUpdate={updateElement} />;
            if (el.type === 'shape') return <FlowchartShape key={el.id} element={el} onUpdate={updateElement} />;
            if (el.type === 'text') return <CanvasText key={el.id} element={el} onUpdate={updateElement} />;
            if (el.type === 'arrow') return <ArrowComponent key={el.id} element={el} onUpdate={updateElement} />;
            if (el.type === 'image') return <ImageComponent key={el.id} element={el} onUpdate={updateElement} />;
            return null;
          })}

          {/* Collaborative Cursors */}
          <div className="absolute top-[600px] left-[1200px] flex items-center pointer-events-none">
            <MousePointer2 className="w-5 h-5 text-tertiary fill-tertiary transform -rotate-12" />
            <div className="bg-tertiary text-white text-[10px] font-bold px-2 py-0.5 rounded-full ml-1 shadow-sm">
              Alex Chen
            </div>
          </div>
        </div>
      </main>

      {/* Zoom / Grid Controls (Bottom Left) */}
      <div className="fixed bottom-8 left-24 bg-surface-container-lowest/70 glass px-3 py-2 rounded-xl flex items-center gap-4 text-on-surface-variant shadow-lg z-40">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-primary">{Math.round(zoom * 100)}%</span>
          <div className="flex border border-outline-variant/20 rounded-lg overflow-hidden">
            <button onClick={() => setZoom(Math.max(0.1, zoom - 0.1))} className="px-2 py-1 hover:bg-surface-container-low transition-colors"><Minus className="w-3 h-3" /></button>
            <button onClick={() => setZoom(Math.min(5, zoom + 0.1))} className="px-2 py-1 hover:bg-surface-container-low transition-colors"><Plus className="w-3 h-3" /></button>
          </div>
        </div>
        <div className="h-4 w-[1px] bg-outline-variant/20"></div>
        <button className="flex items-center text-xs font-bold gap-1.5 hover:text-primary transition-colors">
          <Grid3X3 className="w-4 h-4" />
          Grid
        </button>
      </div>

      <BottomNav 
        onUndo={undo} 
        onRedo={redo} 
        onPanToggle={() => setIsPanning(!isPanning)} 
        isPanning={isPanning} 
      />

      {/* Collaborative Presence (Bottom Right) */}
      <div className="fixed bottom-8 right-8 flex items-center gap-3 z-40">
        <div className="flex -space-x-3">
          {['JS', 'AC', 'SD'].map((initials, i) => (
            <div key={i} className="w-10 h-10 rounded-full border-2 border-surface shadow-md bg-primary-container flex items-center justify-center text-xs font-bold text-on-primary-container">
              {initials}
            </div>
          ))}
          <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-xs font-bold border-2 border-surface shadow-md">
            +4
          </div>
        </div>
        <button className="w-12 h-12 bg-on-background text-surface rounded-full flex items-center justify-center shadow-xl hover:bg-primary transition-colors">
          <HelpCircle className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

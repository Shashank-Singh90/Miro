/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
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
  Grid3X3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// --- Types ---

type Tool = 'select' | 'shapes' | 'text' | 'notes' | 'pen' | 'assets';

interface CanvasElement {
  id: string;
  type: 'sticky' | 'shape' | 'text';
  x: number;
  y: number;
  content?: string;
  color?: string;
  tag?: string;
  author?: string;
  authorAvatar?: string;
  title?: string;
}

// --- Components ---

const FlowchartShape: React.FC<{ element: CanvasElement }> = ({ element }) => (
  <motion.div
    drag
    dragMomentum={false}
    className="absolute cursor-move"
    style={{ left: element.x, top: element.y }}
  >
    <div className="w-64 p-6 bg-surface-container-lowest border border-outline-variant/30 rounded-xl shadow-sm text-center relative group">
      <span className="text-sm font-bold text-on-surface uppercase tracking-widest mb-2 block">{element.title}</span>
      <p className="text-xs text-on-surface-variant">{element.content}</p>
      
      {/* Flowline mock */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-px h-10 bg-primary/40"></div>
      <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
        <ChevronDown className="w-4 h-4 text-primary" />
      </div>

      {/* Selection border on hover */}
      <div className="absolute inset-0 border-2 border-primary/0 group-hover:border-primary/20 rounded-xl transition-all pointer-events-none" />
    </div>
  </motion.div>
);

const CanvasText: React.FC<{ element: CanvasElement }> = ({ element }) => (
  <motion.div
    drag
    dragMomentum={false}
    className="absolute cursor-move"
    style={{ left: element.x, top: element.y }}
  >
    <h1 className="text-7xl font-black text-on-background tracking-tighter opacity-10 uppercase select-none">
      {element.content}
    </h1>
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
      
      <div className="w-8 h-8 rounded-full border-2 border-surface-container-lowest overflow-hidden shadow-sm">
        <img 
          src="https://picsum.photos/seed/designer/100/100" 
          alt="User profile" 
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  </header>
);

const SideBar = ({ activeTool, setActiveTool }: { activeTool: Tool, setActiveTool: (t: Tool) => void }) => {
  const tools: { id: Tool; icon: React.ElementType; label: string }[] = [
    { id: 'select', icon: MousePointer2, label: 'Select' },
    { id: 'shapes', icon: Square, label: 'Shapes' },
    { id: 'text', icon: Type, label: 'Text' },
    { id: 'notes', icon: StickyNote, label: 'Notes' },
    { id: 'pen', icon: PenTool, label: 'Pen' },
    { id: 'assets', icon: Library, label: 'Assets' },
  ];

  return (
    <aside className="fixed left-4 top-20 flex flex-col items-center py-4 gap-2 bg-surface-container-low/80 glass rounded-2xl w-16 shadow-lg z-40">
      {tools.map((tool) => (
        <button
          key={tool.id}
          onClick={() => setActiveTool(tool.id)}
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
      ))}
      <div className="mt-auto pt-4 border-t border-outline-variant/10 w-full flex justify-center">
        <button className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-all">
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </aside>
  );
};

const LibraryPanel = () => (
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

      <button className="w-full py-2.5 bg-primary text-on-primary font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-95 transition-all">
        <Plus className="w-4 h-4" />
        Add Asset
      </button>
    </div>

    <nav className="flex px-6 mb-4 border-b border-outline-variant/10">
      {['Shapes', 'Icons', 'Cloud'].map((tab, i) => (
        <button 
          key={tab} 
          className={cn(
            "flex-1 pb-2 text-[10px] font-bold uppercase tracking-widest transition-all",
            i === 1 ? "text-primary border-b-2 border-primary" : "text-on-surface-variant hover:text-on-surface"
          )}
        >
          {tab}
        </button>
      ))}
    </nav>

    <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-8 no-scrollbar">
      <section>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xs font-bold text-on-surface flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00A1E0]"></span>
            Salesforce
          </h3>
          <span className="text-[10px] text-on-surface-variant">24 items</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[User, Cloud, Database, HardDrive].map((Icon, i) => (
            <div key={i} className="aspect-square bg-surface-container-lowest rounded-lg flex items-center justify-center hover:bg-surface-container-high transition-colors cursor-grab border border-outline-variant/10">
              <Icon className="w-5 h-5 text-primary" />
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xs font-bold text-on-surface flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-on-surface"></span>
            UI Icons
          </h3>
          <span className="text-[10px] text-on-surface-variant">120 items</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square bg-surface-container-lowest rounded-lg flex items-center justify-center hover:bg-surface-container-high transition-colors cursor-grab border border-outline-variant/10">
              <div className="w-5 h-5 bg-on-surface-variant/20 rounded-sm" />
            </div>
          ))}
        </div>
      </section>

      <div className="relative w-full rounded-2xl overflow-hidden aspect-[4/3] group cursor-pointer shadow-md">
        <img 
          src="https://picsum.photos/seed/design-system/400/300" 
          alt="Featured release" 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-on-background/80 to-transparent flex flex-col justify-end p-4">
          <span className="text-[10px] text-white/80 font-bold tracking-widest uppercase">New Release</span>
          <h4 className="text-white text-sm font-bold">Flux Icon System</h4>
        </div>
      </div>
    </div>
  </aside>
);

const BottomNav = () => (
  <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center px-6 py-3 gap-8 z-50 bg-surface-container-lowest/70 glass rounded-full shadow-xl">
    <button className="flex flex-col items-center gap-1 text-on-background hover:opacity-70 active:scale-90 transition-all">
      <Search className="w-4 h-4" />
      <span className="text-[9px] font-bold uppercase tracking-widest">Zoom</span>
    </button>
    <button className="flex flex-col items-center gap-1 text-on-background hover:opacity-70 active:scale-90 transition-all">
      <Maximize2 className="w-4 h-4" />
      <span className="text-[9px] font-bold uppercase tracking-widest">Pan</span>
    </button>
    <div className="h-6 w-[1px] bg-outline-variant/20"></div>
    <button className="flex flex-col items-center gap-1 text-on-background hover:opacity-70 active:scale-90 transition-all">
      <Undo2 className="w-4 h-4" />
      <span className="text-[9px] font-bold uppercase tracking-widest">Undo</span>
    </button>
    <button className="flex flex-col items-center gap-1 text-on-background hover:opacity-70 active:scale-90 transition-all">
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

const StickyNoteComponent: React.FC<{ element: CanvasElement }> = ({ element }) => (
  <motion.div
    drag
    dragMomentum={false}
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
      <p className="text-on-background text-lg font-medium text-center leading-tight">
        {element.content}
      </p>
      
      <div className="flex justify-between items-center">
        {element.tag && (
          <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tight">
            #{element.tag}
          </span>
        )}
        {element.authorAvatar && (
          <div className="w-7 h-7 rounded-full border-2 border-white shadow-sm overflow-hidden">
            <img src={element.authorAvatar} alt={element.author} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
        )}
      </div>
    </div>
    
    {/* Collaborative Cursor Indicator */}
    <div className="absolute -top-6 -left-2 px-2 py-0.5 bg-[#FFD02F] rounded-full text-[10px] font-bold text-on-tertiary-fixed shadow-sm">
      Alex
    </div>
  </motion.div>
);

export default function App() {
  const [activeTool, setActiveTool] = useState<Tool>('notes');
  
  const elements: CanvasElement[] = [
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
      authorAvatar: "https://picsum.photos/seed/sarah/50/50"
    },
    {
      id: '2',
      type: 'sticky',
      x: 750,
      y: 450,
      content: "Brainstorming: The future of collaborative precision interfaces.",
      color: "bg-[#FFF9C4]",
      author: "Alex",
      authorAvatar: "https://picsum.photos/seed/alex/50/50"
    },
    {
      id: '3',
      type: 'shape',
      x: 550,
      y: 550,
      title: "Decision Matrix",
      content: "Analyze the viability of cross-platform toolkits before development."
    }
  ];

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-surface">
      <TopBar />
      <SideBar activeTool={activeTool} setActiveTool={setActiveTool} />
      <LibraryPanel />
      
      {/* Canvas Area */}
      <main className="absolute inset-0 pt-14 pl-20 pr-72 canvas-dots overflow-auto cursor-grab active:cursor-grabbing">
        <div className="relative w-[5000px] h-[5000px]">
          {/* Canvas Elements */}
          {elements.map((el) => {
            if (el.type === 'sticky') return <StickyNoteComponent key={el.id} element={el} />;
            if (el.type === 'shape') return <FlowchartShape key={el.id} element={el} />;
            if (el.type === 'text') return <CanvasText key={el.id} element={el} />;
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
          <span className="text-xs font-bold text-primary">100%</span>
          <div className="flex border border-outline-variant/20 rounded-lg overflow-hidden">
            <button className="px-2 py-1 hover:bg-surface-container-low transition-colors"><Minus className="w-3 h-3" /></button>
            <button className="px-2 py-1 hover:bg-surface-container-low transition-colors"><Plus className="w-3 h-3" /></button>
          </div>
        </div>
        <div className="h-4 w-[1px] bg-outline-variant/20"></div>
        <button className="flex items-center text-xs font-bold gap-1.5 hover:text-primary transition-colors">
          <Grid3X3 className="w-4 h-4" />
          Grid
        </button>
      </div>

      <BottomNav />

      {/* Collaborative Presence (Bottom Right) */}
      <div className="fixed bottom-8 right-8 flex items-center gap-3 z-40">
        <div className="flex -space-x-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="w-10 h-10 rounded-full border-2 border-surface shadow-md overflow-hidden">
              <img src={`https://picsum.photos/seed/user${i}/100/100`} alt="User" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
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

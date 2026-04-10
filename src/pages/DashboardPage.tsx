import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, LayoutGrid, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { cn } from '../lib/utils';
import { createBoard, deleteBoard, formatBoardTimestamp, getBoards } from '../lib/storage';
import type { BoardRecord } from '../types/board';

const dashboardSections = ['Recent', 'Owned by me', 'Shared', 'Templates'];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [boards, setBoards] = useState<BoardRecord[]>([]);
  const [searchValue, setSearchValue] = useState('');

  useEffect(() => {
    const syncBoards = () => setBoards(getBoards());

    syncBoards();
    window.addEventListener('focus', syncBoards);

    return () => window.removeEventListener('focus', syncBoards);
  }, []);

  const filteredBoards = useMemo(() => {
    const value = searchValue.trim().toLowerCase();

    if (!value) {
      return boards;
    }

    return boards.filter((board) => board.name.toLowerCase().includes(value));
  }, [boards, searchValue]);

  const handleCreateBoard = () => {
    const board = createBoard();
    navigate(`/board/${board.id}`);
  };

  const handleDeleteBoard = (boardId: string) => {
    deleteBoard(boardId);
    setBoards(getBoards());
  };

  return (
    <div className="min-h-screen bg-[#f4f4f6] text-[#050505]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="w-full border-b border-black/5 bg-white lg:min-h-screen lg:w-[248px] lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between px-6 py-6 lg:block">
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4262FF] text-lg font-semibold text-white shadow-[0_10px_28px_rgba(66,98,255,0.28)]"
                data-testid="dashboard-logo-badge"
              >
                m
              </div>
              <div>
                <p className="text-sm font-medium text-[#6f6f78]" data-testid="dashboard-subtitle">
                  Miro-style workspace
                </p>
                <h1 className="text-2xl font-semibold tracking-tight" data-testid="dashboard-title">
                  Dashboard
                </h1>
              </div>
            </div>

            <button
              className="inline-flex items-center gap-2 rounded-full bg-[#4262FF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#334ACC] lg:hidden"
              data-testid="mobile-create-board-button"
              onClick={handleCreateBoard}
              type="button"
            >
              <Plus className="h-4 w-4" />
              New board
            </button>
          </div>

          <div className="hidden px-6 pb-8 lg:block">
            <button
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFD02F] px-4 py-3 text-sm font-semibold text-[#050505] transition-colors hover:bg-[#f6c300]"
              data-testid="desktop-create-board-button"
              onClick={handleCreateBoard}
              type="button"
            >
              <Plus className="h-4 w-4" />
              Create new board
            </button>
          </div>

          <nav className="grid grid-cols-2 gap-2 px-4 pb-5 lg:grid-cols-1 lg:px-4">
            {dashboardSections.map((section, index) => (
              <button
                key={section}
                className={cn(
                  'rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors',
                  index === 0 ? 'bg-[#eef2ff] text-[#4262FF]' : 'text-[#4b5563] hover:bg-[#f5f5f8]',
                )}
                data-testid={`dashboard-nav-${section.toLowerCase().replace(/\s+/g, '-')}`}
                type="button"
              >
                {section}
              </button>
            ))}
          </nav>
        </aside>

        <main className="flex-1 px-4 pb-10 pt-5 sm:px-6 lg:px-10 lg:pt-8">
          <motion.section
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)]"
            initial={{ opacity: 0, y: 18 }}
          >
            <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#eef2ff] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#4262FF]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Focused whiteboarding MVP
                </div>
                <h2 className="text-4xl font-semibold tracking-tight text-[#050505]" data-testid="dashboard-hero-heading">
                  Diagram ideas, map workflows, and manage structured tables in one board.
                </h2>
                <p className="max-w-xl text-sm leading-6 text-[#5b6470]" data-testid="dashboard-hero-description">
                  This first pass recreates the Miro-style dashboard and board experience for personal productivity.
                  Open any board to work with sticky notes, flowchart shapes, connectors, and editable tables.
                </p>
              </div>

              <div className="flex w-full flex-col gap-3 xl:max-w-sm">
                <label className="relative block" htmlFor="board-search">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#818896]" />
                  <input
                    className="h-12 w-full rounded-2xl border border-black/8 bg-[#f7f7f9] pl-11 pr-4 text-sm outline-none transition focus:border-[#4262FF] focus:bg-white"
                    data-testid="dashboard-search-input"
                    id="board-search"
                    onChange={(event) => setSearchValue(event.target.value)}
                    placeholder="Search boards"
                    value={searchValue}
                  />
                </label>

                <button
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#4262FF] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#334ACC]"
                  data-testid="hero-create-board-button"
                  onClick={handleCreateBoard}
                  type="button"
                >
                  <Plus className="h-4 w-4" />
                  Start a fresh board
                </button>
              </div>
            </div>
          </motion.section>

          <section className="mt-8">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7b8494]">Recent boards</p>
                <h3 className="text-2xl font-semibold tracking-tight" data-testid="recent-boards-heading">
                  Your working area
                </h3>
              </div>
              <div
                className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm text-[#5b6470] shadow-[0_12px_32px_rgba(15,23,42,0.05)]"
                data-testid="board-count-chip"
              >
                <LayoutGrid className="h-4 w-4 text-[#4262FF]" />
                {filteredBoards.length} board{filteredBoards.length === 1 ? '' : 's'}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {filteredBoards.map((board, index) => (
                <motion.article
                  animate={{ opacity: 1, y: 0 }}
                  className="group overflow-hidden rounded-[24px] border border-black/5 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.06)]"
                  initial={{ opacity: 0, y: 16 }}
                  key={board.id}
                  transition={{ delay: index * 0.04 }}
                >
                  <button
                    className="block w-full text-left"
                    data-testid={`board-card-open-${board.id}`}
                    onClick={() => navigate(`/board/${board.id}`)}
                    type="button"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#eef2ff]">
                      <img
                        alt={board.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        data-testid={`board-card-thumbnail-${board.id}`}
                        referrerPolicy="no-referrer"
                        src={board.thumbnail}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                    </div>

                    <div className="space-y-4 px-5 py-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <h4 className="text-lg font-semibold tracking-tight" data-testid={`board-card-title-${board.id}`}>
                            {board.name}
                          </h4>
                          <p className="text-sm text-[#667085]" data-testid={`board-card-updated-${board.id}`}>
                            Updated {formatBoardTimestamp(board.updatedAt)}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#f7f7f9] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#7b8494]">
                          Local
                        </span>
                      </div>

                      <div
                        className="inline-flex items-center gap-2 text-sm font-medium text-[#4262FF]"
                        data-testid={`board-card-open-label-${board.id}`}
                      >
                        Open board
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center justify-between border-t border-black/5 px-5 py-4">
                    <p className="text-sm text-[#667085]" data-testid={`board-card-element-count-${board.id}`}>
                      {board.elements.length} items on canvas
                    </p>
                    <button
                      className="rounded-full p-2 text-[#7b8494] transition-colors hover:bg-[#f7f7f9] hover:text-[#d14343]"
                      data-testid={`board-card-delete-${board.id}`}
                      onClick={() => handleDeleteBoard(board.id)}
                      type="button"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </motion.article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
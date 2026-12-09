import {
  ChevronLeft,
  Command,
  Database,
  Moon,
  Play,
  Plus,
  Redo2,
  Share2,
  SlidersHorizontal,
  Sun,
  Undo2,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { cn } from '../lib/utils';
import { Brand } from './Brand';
import { Button } from './ui';

export function TopBar({ onOpenLeft, onOpenRight }: { onOpenLeft: () => void; onOpenRight: () => void }) {
  const project = useAppStore((state) => state.project);
  const saved = useAppStore((state) => state.saved);
  const past = useAppStore((state) => state.past);
  const future = useAppStore((state) => state.future);
  const backHome = useAppStore((state) => state.backHome);
  const renameProject = useAppStore((state) => state.renameProject);
  const undo = useAppStore((state) => state.undo);
  const redo = useAppStore((state) => state.redo);
  const addChart = useAppStore((state) => state.addChart);
  const setTheme = useAppStore((state) => state.setTheme);
  const setPresenting = useAppStore((state) => state.setPresenting);
  const setShareOpen = useAppStore((state) => state.setShareOpen);
  const setPaletteOpen = useAppStore((state) => state.setPaletteOpen);

  if (!project) return null;
  const mode = project.theme.mode;

  return (
    <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-line bg-surface/70 px-2 backdrop-blur-md sm:gap-2 sm:px-3">
      <Button variant="ghost" size="icon" onClick={backHome} aria-label="Back to projects" title="Back to projects">
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <Brand compact className="hidden md:flex" />
      <div className="mx-1 hidden h-5 w-px bg-line md:block" />
      <input
        value={project.name}
        onChange={(event) => renameProject(event.target.value)}
        aria-label="Project name"
        spellCheck={false}
        className="focus-ring min-w-0 max-w-[150px] flex-1 rounded-lg bg-transparent px-1.5 py-1 text-sm font-semibold text-fg transition-colors hover:bg-surface-2/70 sm:max-w-[240px]"
      />
      <span className="hidden items-center gap-1.5 text-[10px] text-faint lg:flex">
        <span className={cn('h-1.5 w-1.5 rounded-full', saved ? 'bg-success' : 'animate-pulse bg-warning')} />
        {saved ? 'Saved' : 'Saving…'}
      </span>

      <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
        <Button variant="ghost" size="icon" onClick={undo} disabled={past.length === 0} aria-label="Undo" title="Undo (⌘Z)">
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={redo} disabled={future.length === 0} aria-label="Redo" title="Redo (⇧⌘Z)">
          <Redo2 className="h-4 w-4" />
        </Button>
        <div className="mx-0.5 hidden h-5 w-px bg-line sm:block" />
        <Button variant="subtle" size="sm" onClick={() => addChart()} className="hidden sm:inline-flex" title="Add a chart">
          <Plus className="h-3.5 w-3.5" /> Chart
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="hidden sm:inline-flex"
          onClick={() => setPaletteOpen(true)}
          aria-label="Command palette"
          title="Command palette (⌘K)"
        >
          <Command className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme({ mode: mode === 'dark' ? 'light' : 'dark' })}
          aria-label="Toggle theme"
          title="Toggle theme"
        >
          {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenLeft} aria-label="Open data panel">
          <Database className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenRight} aria-label="Open chart settings">
          <SlidersHorizontal className="h-4 w-4" />
        </Button>
        <Button variant="subtle" size="sm" onClick={() => setShareOpen(true)} className="h-8 px-2.5 sm:px-3">
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Share</span>
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setPresenting(true)}
          disabled={project.slides.length === 0}
          className="h-8 px-2.5 sm:px-3"
        >
          <Play className="h-3 w-3" />
          <span className="hidden sm:inline">Present</span>
        </Button>
      </div>
    </header>
  );
}

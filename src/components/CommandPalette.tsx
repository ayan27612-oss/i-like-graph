import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BarChart3,
  FileJson,
  LineChart,
  MessageSquareText,
  Moon,
  PieChart,
  Play,
  Redo2,
  Search,
  Share2,
  Undo2,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { exportProjectFile } from '../lib/export';
import { cn } from '../lib/utils';
import { Kbd } from './ui';

interface Action {
  id: string;
  label: string;
  hint?: string;
  icon: typeof BarChart3;
  run: () => void;
}

export function CommandPalette() {
  const open = useAppStore((state) => state.paletteOpen);
  const setOpen = useAppStore((state) => state.setPaletteOpen);
  const project = useAppStore((state) => state.project);
  const addChart = useAppStore((state) => state.addChart);
  const addSlide = useAppStore((state) => state.addSlide);
  const setPresenting = useAppStore((state) => state.setPresenting);
  const setShareOpen = useAppStore((state) => state.setShareOpen);
  const setTheme = useAppStore((state) => state.setTheme);
  const undo = useAppStore((state) => state.undo);
  const redo = useAppStore((state) => state.redo);
  const backHome = useAppStore((state) => state.backHome);

  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);

  const actions = useMemo<Action[]>(() => {
    if (!project) return [];
    return [
      { id: 'bar', label: 'Add bar chart', icon: BarChart3, run: () => addChart('bar') },
      { id: 'line', label: 'Add line chart', icon: LineChart, run: () => addChart('line') },
      { id: 'pie', label: 'Add pie chart', icon: PieChart, run: () => addChart('pie') },
      { id: 'text-slide', label: 'Add text slide', icon: MessageSquareText, run: () => addSlide('text') },
      { id: 'present', label: 'Present story', hint: 'P', icon: Play, run: () => setPresenting(true) },
      { id: 'share', label: 'Share & embed', icon: Share2, run: () => setShareOpen(true) },
      {
        id: 'theme',
        label: `Switch to ${project.theme.mode === 'dark' ? 'light' : 'dark'} theme`,
        icon: Moon,
        run: () => setTheme({ mode: project.theme.mode === 'dark' ? 'light' : 'dark' }),
      },
      { id: 'export', label: 'Download project file', icon: FileJson, run: () => exportProjectFile(project) },
      { id: 'undo', label: 'Undo', hint: '⌘Z', icon: Undo2, run: undo },
      { id: 'redo', label: 'Redo', hint: '⇧⌘Z', icon: Redo2, run: redo },
      { id: 'home', label: 'Back to projects', icon: ArrowRight, run: backHome },
    ];
  }, [project, addChart, addSlide, setPresenting, setShareOpen, setTheme, undo, redo, backHome]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return actions;
    return actions.filter((action) => action.label.toLowerCase().includes(needle));
  }, [actions, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
    }
  }, [open]);

  useEffect(() => {
    setIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  if (!open || !project) return null;

  const run = (action: Action | undefined) => {
    if (!action) return;
    setOpen(false);
    action.run();
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[14vh]">
      <div className="animate-fade-in absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="animate-slide-up relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-2 border-b border-line px-3">
          <Search className="h-4 w-4 shrink-0 text-faint" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setIndex((current) => Math.min(current + 1, filtered.length - 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setIndex((current) => Math.max(current - 1, 0));
              } else if (event.key === 'Enter') {
                event.preventDefault();
                run(filtered[index]);
              }
            }}
            placeholder="Type a command…"
            className="h-11 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-faint"
          />
          <Kbd>esc</Kbd>
        </div>
        <ul className="max-h-72 overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-faint">No matching commands</li>
          ) : (
            filtered.map((action, actionIndex) => {
              const Icon = action.icon;
              return (
                <li key={action.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setIndex(actionIndex)}
                    onClick={() => run(action)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                      actionIndex === index ? 'bg-surface-2 text-fg' : 'text-muted',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-faint" />
                    <span className="flex-1 truncate">{action.label}</span>
                    {action.hint ? <Kbd>{action.hint}</Kbd> : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

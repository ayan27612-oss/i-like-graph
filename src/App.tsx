import { useEffect, useState } from 'react';
import { decodeShare } from './lib/share';
import { saveProject } from './lib/db';
import { useAppStore } from './store/useAppStore';
import { Editor } from './components/Editor';
import { HomeScreen } from './components/HomeScreen';
import { PresentMode } from './components/PresentMode';
import { ShareDialog } from './components/ShareDialog';
import { CommandPalette } from './components/CommandPalette';
import { Toasts } from './components/Toasts';
import { EmbedView } from './components/EmbedView';

const MODE_KEY = 'ilg:mode';

function storedMode(): 'dark' | 'light' {
  try {
    return localStorage.getItem(MODE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const route = useAppStore((state) => state.route);
  const project = useAppStore((state) => state.project);
  const openProject = useAppStore((state) => state.openProject);
  const undo = useAppStore((state) => state.undo);
  const redo = useAppStore((state) => state.redo);
  const setPresenting = useAppStore((state) => state.setPresenting);
  const setShareOpen = useAppStore((state) => state.setShareOpen);
  const setPaletteOpen = useAppStore((state) => state.setPaletteOpen);
  const showToast = useAppStore((state) => state.showToast);

  const [shared] = useState(() => decodeShare(window.location.hash));
  const embed = shared?.embed ?? false;

  useEffect(() => {
    if (shared && !shared.embed) {
      openProject(shared.project);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    // Only on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const themeMode = embed && shared ? shared.project.theme.mode : (project?.theme.mode ?? storedMode());

  useEffect(() => {
    document.documentElement.classList.toggle('light', themeMode === 'light');
    if (project) {
      try {
        localStorage.setItem(MODE_KEY, project.theme.mode);
      } catch {
        // ignore storage failures
      }
    }
  }, [themeMode, project]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      if (mod && key === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
        return;
      }
      if (mod && key === 's') {
        event.preventDefault();
        if (project) void saveProject(project).then(() => showToast('Project saved'));
        return;
      }
      if (!typing && mod && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (!typing && event.key === 'Escape') {
        setPresenting(false);
        setShareOpen(false);
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, undo, redo, setPresenting, setShareOpen, setPaletteOpen, showToast]);

  if (embed && shared) {
    return (
      <>
        <EmbedView project={shared.project} />
        <Toasts />
      </>
    );
  }

  return (
    <>
      {route === 'home' ? <HomeScreen /> : <Editor />}
      <PresentMode />
      <ShareDialog />
      <CommandPalette />
      <Toasts />
    </>
  );
}

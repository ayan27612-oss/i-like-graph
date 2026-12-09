import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Database,
  FolderOpen,
  Github,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Project } from '../lib/types';
import { deleteProject, listProjects, saveProject } from '../lib/db';
import { readProjectFile } from '../lib/export';
import { SAMPLES } from '../lib/samples';
import { useAppStore } from '../store/useAppStore';
import { uid } from '../lib/utils';
import { Brand } from './Brand';
import { Badge, Button, Kbd, Spinner } from './ui';

function cloneProject(project: Project): Project {
  const datasetIds = new Map(project.datasets.map((dataset) => [dataset.id, uid('data')]));
  const chartIds = new Map(project.charts.map((chart) => [chart.id, uid('chart')]));
  const now = Date.now();
  return {
    ...project,
    id: uid('proj'),
    name: `${project.name} copy`,
    createdAt: now,
    updatedAt: now,
    datasets: project.datasets.map((dataset) => ({ ...dataset, id: datasetIds.get(dataset.id) ?? dataset.id })),
    charts: project.charts.map((chart) => ({
      ...chart,
      id: chartIds.get(chart.id) ?? chart.id,
      dataId: datasetIds.get(chart.dataId) ?? chart.dataId,
    })),
    slides: project.slides.map((slide) => ({
      ...slide,
      id: uid('slide'),
      chartId: slide.chartId ? chartIds.get(slide.chartId) : undefined,
    })),
  };
}

function ProjectCard({ project, onChanged }: { project: Project; onChanged: () => void }) {
  const openProject = useAppStore((state) => state.openProject);
  const showToast = useAppStore((state) => state.showToast);
  const rows = project.datasets.reduce((total, dataset) => total + dataset.rowCount, 0);
  const updated = new Date(project.updatedAt);

  return (
    <div className="group panel relative flex flex-col gap-3 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-xl">
      <button type="button" className="focus-ring min-w-0 rounded-lg text-left" onClick={() => openProject(project)}>
        <p className="truncate text-sm font-semibold">{project.name}</p>
        <p className="mt-1 text-[11px] text-faint">
          {updated.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} ·{' '}
          {project.charts.length} chart{project.charts.length === 1 ? '' : 's'} · {rows.toLocaleString()} rows
        </p>
      </button>
      <div className="flex gap-1">
        {project.theme.palette.slice(0, 6).map((color) => (
          <span key={color} className="h-1.5 flex-1 rounded-full" style={{ background: color }} />
        ))}
      </div>
      <div className="absolute right-3 top-3 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Duplicate project"
          onClick={async () => {
            await saveProject(cloneProject(project));
            showToast('Project duplicated');
            onChanged();
          }}
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Delete project"
          className="hover:text-danger"
          onClick={async () => {
            if (!window.confirm(`Delete "${project.name}"? This cannot be undone.`)) return;
            await deleteProject(project.id);
            showToast('Project deleted');
            onChanged();
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function HomeScreen() {
  const newProject = useAppStore((state) => state.newProject);
  const openProject = useAppStore((state) => state.openProject);
  const showToast = useAppStore((state) => state.showToast);
  const [projects, setProjects] = useState<Project[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      setProjects(await listProjects());
    } catch {
      setProjects([]);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function importProject(file: File) {
    try {
      const project = await readProjectFile(file);
      project.id = uid('proj');
      project.updatedAt = Date.now();
      await saveProject(project);
      openProject(project);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not import that project', 'error');
    }
  }

  return (
    <div className="grid-bg h-full overflow-y-auto">
      <input
        ref={fileRef}
        type="file"
        accept=".json,.ilg"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void importProject(file);
          event.target.value = '';
        }}
      />
      <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-5 pb-10 pt-6">
        <header className="flex items-center justify-between gap-3">
          <Brand />
          <div className="flex items-center gap-1.5">
            <a
              href="https://github.com/ayan27612-oss/i-like-graph"
              target="_blank"
              rel="noreferrer"
              className="focus-ring hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-muted transition-colors hover:bg-surface-2 hover:text-fg sm:flex"
            >
              <Github className="h-3.5 w-3.5" /> Source
            </a>
            <Button variant="subtle" size="sm" onClick={() => fileRef.current?.click()}>
              <FolderOpen className="h-3.5 w-3.5" /> Import project
            </Button>
          </div>
        </header>

        <section className="mt-14 text-center sm:mt-20">
          <Badge className="mx-auto">
            <Sparkles className="h-3 w-3 text-accent" /> Local-first · No account · 9 chart types
          </Badge>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Turn spreadsheets into <span className="gradient-text">stories</span>.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            A chart &amp; story studio that runs entirely in your browser. Drop in data, design beautiful visuals, and
            share a link - your files never leave your device.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" className="h-11 px-6" onClick={() => newProject()}>
              <Plus className="h-4 w-4" /> New project
            </Button>
            <Button variant="outline" className="h-11 px-5" onClick={() => fileRef.current?.click()}>
              <FolderOpen className="h-4 w-4" /> Open project file
            </Button>
          </div>
        </section>

        <section className="mt-14">
          <div className="flex items-end justify-between">
            <h2 className="text-sm font-semibold">Start from a sample</h2>
            <span className="text-[11px] text-faint">ready to explore</span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => newProject([sample.build()])}
                className="group panel p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-xl"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <Database className="h-4 w-4" />
                </div>
                <p className="mt-3 text-sm font-medium">{sample.name}</p>
                <p className="mt-1 text-xs text-faint">{sample.description}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-accent opacity-0 transition-opacity group-hover:opacity-100">
                  Open sample <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-12 flex-1">
          <div className="flex items-end justify-between">
            <h2 className="text-sm font-semibold">Your projects</h2>
            {projects && projects.length > 0 ? (
              <span className="text-[11px] text-faint">
                {projects.length} saved on this device
              </span>
            ) : null}
          </div>
          <div className="mt-3">
            {projects === null ? (
              <div className="flex items-center gap-2 px-1 py-8 text-xs text-faint">
                <Spinner /> Loading your projects…
              </div>
            ) : projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center">
                <p className="text-sm font-medium">Nothing here yet</p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
                  Your projects are saved in this browser only. Create one, or import a project file - no sign-up
                  required.
                </p>
                <Button variant="subtle" size="sm" className="mt-4" onClick={() => newProject()}>
                  <Plus className="h-3.5 w-3.5" /> Create your first project
                </Button>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((project) => (
                  <ProjectCard key={project.id} project={project} onChanged={() => void refresh()} />
                ))}
              </div>
            )}
          </div>
        </section>

        <footer className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-line pt-5 text-[11px] text-faint sm:flex-row">
          <span>Your data never leaves this browser. No account, no server.</span>
          <span className="flex items-center gap-1">
            Command palette in the editor: <Kbd>⌘K</Kbd>
          </span>
        </footer>
      </div>
    </div>
  );
}

import { create } from 'zustand';
import type { ChartConfig, ChartType, Dataset, Project, Slide, SlideKind, ThemeConfig } from '../lib/types';
import { PALETTES } from '../lib/types';
import { uid } from '../lib/utils';
import { saveProject } from '../lib/db';

export type Route = 'home' | 'editor';

export interface Toast {
  id: number;
  message: string;
  kind: 'success' | 'error' | 'info';
}

const DEFAULT_THEME: ThemeConfig = {
  mode: 'dark',
  paletteName: 'aurora',
  palette: [...PALETTES.aurora.colors],
};

function titleCase(value: string): string {
  const spaced = value.replace(/[_-]+/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function defaultChart(dataset: Dataset | undefined, type: ChartType = 'bar'): ChartConfig {
  const numericFields = dataset?.fields.filter((field) => field.type === 'number') ?? [];
  const categoryField = dataset?.fields.find((field) => field.type === 'string' || field.type === 'date');
  const numeric = numericFields[0];
  const isScatter = type === 'scatter';
  return {
    id: uid('chart'),
    type,
    dataId: dataset?.id ?? '',
    title: numeric && categoryField ? `${titleCase(String(numeric.name))} by ${categoryField.name}` : 'Untitled chart',
    x: isScatter ? (numeric?.name ?? categoryField?.name) : categoryField?.name,
    y: isScatter ? (numericFields[1]?.name ?? numeric?.name) : numeric?.name,
    series: undefined,
    agg: 'sum',
    sort: 'none',
    filter: null,
    limit: null,
    logScale: false,
    stacked: false,
    smooth: true,
    horizontal: false,
    showLegend: true,
    showLabels: false,
  };
}

export function createProject(datasets: Dataset[] = []): Project {
  const now = Date.now();
  const first = datasets[0];
  const chart = first ? defaultChart(first) : null;
  return {
    id: uid('proj'),
    name: datasets.length > 0 ? `Untitled project` : 'Untitled project',
    createdAt: now,
    updatedAt: now,
    datasets,
    charts: chart ? [chart] : [],
    slides: chart ? [{ id: uid('slide'), kind: 'chart', chartId: chart.id, title: chart.title }] : [],
    theme: { ...DEFAULT_THEME, palette: [...DEFAULT_THEME.palette] },
  };
}

function clampSelection(project: Project, chartId: string | null, slideId: string | null) {
  return {
    selectedChartId: project.charts.some((chart) => chart.id === chartId) ? chartId : (project.charts[0]?.id ?? null),
    selectedSlideId: project.slides.some((slide) => slide.id === slideId) ? slideId : (project.slides[0]?.id ?? null),
  };
}

interface AppState {
  route: Route;
  project: Project | null;
  selectedChartId: string | null;
  selectedSlideId: string | null;
  selectedDatasetId: string | null;
  activeSlideIndex: number;
  presenting: boolean;
  shareOpen: boolean;
  paletteOpen: boolean;
  toast: Toast | null;
  past: Project[];
  future: Project[];
  saved: boolean;
  lastSavedAt: number | null;

  showToast: (message: string, kind?: Toast['kind']) => void;
  openProject: (project: Project) => void;
  newProject: (datasets?: Dataset[]) => void;
  backHome: () => void;
  updateProject: (updater: (project: Project) => Project, history?: boolean) => void;
  addDataset: (dataset: Dataset) => void;
  selectDataset: (id: string) => void;
  addChart: (type?: ChartType) => void;
  updateChart: (id: string, patch: Partial<ChartConfig>) => void;
  deleteChart: (id: string) => void;
  selectChart: (id: string) => void;
  addSlide: (kind: SlideKind, chartId?: string) => void;
  updateSlide: (id: string, patch: Partial<Slide>) => void;
  deleteSlide: (id: string) => void;
  moveSlide: (from: number, to: number) => void;
  selectSlide: (id: string) => void;
  setActiveSlide: (index: number) => void;
  setTheme: (patch: Partial<ThemeConfig>) => void;
  renameProject: (name: string) => void;
  setPresenting: (presenting: boolean) => void;
  setShareOpen: (open: boolean) => void;
  setPaletteOpen: (open: boolean) => void;
  undo: () => void;
  redo: () => void;
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleSave(project: Project) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void saveProject(project).then(() => useAppStore.setState({ saved: true, lastSavedAt: Date.now() }));
  }, 500);
}

let lastHistoryAt = 0;

export const useAppStore = create<AppState>()((set, get) => ({
  route: 'home',
  project: null,
  selectedChartId: null,
  selectedSlideId: null,
  selectedDatasetId: null,
  activeSlideIndex: 0,
  presenting: false,
  shareOpen: false,
  paletteOpen: false,
  toast: null,
  past: [],
  future: [],
  saved: true,
  lastSavedAt: null,

  showToast: (message, kind = 'success') => {
    const toast: Toast = { id: Date.now() + Math.random(), message, kind };
    set({ toast });
    setTimeout(() => {
      if (get().toast?.id === toast.id) set({ toast: null });
    }, 3000);
  },

  openProject: (project) => {
    lastHistoryAt = 0;
    set({
      route: 'editor',
      project,
      past: [],
      future: [],
      saved: true,
      selectedChartId: project.charts[0]?.id ?? null,
      selectedSlideId: project.slides[0]?.id ?? null,
      selectedDatasetId: project.datasets[0]?.id ?? null,
      activeSlideIndex: 0,
      presenting: false,
      shareOpen: false,
      paletteOpen: false,
    });
  },

  newProject: (datasets = []) => {
    get().openProject(createProject(datasets));
  },

  backHome: () => {
    const project = get().project;
    if (project) void saveProject(project);
    set({ route: 'home', project: null, presenting: false, shareOpen: false, paletteOpen: false });
  },

  updateProject: (updater, history = true) => {
    set((state) => {
      if (!state.project) return state;
      const previous = state.project;
      const next: Project = { ...updater(previous), updatedAt: Date.now() };
      let { past, future } = state;
      if (history) {
        const now = Date.now();
        if (now - lastHistoryAt > 600) {
          past = [...state.past, previous].slice(-60);
        }
        future = [];
        lastHistoryAt = now;
      }
      scheduleSave(next);
      return { ...state, project: next, past, future, saved: false };
    });
  },

  addDataset: (dataset) => {
    const state = get();
    const project = state.project;
    if (!project) return;
    const needsChart = project.charts.length === 0;
    const chart = needsChart ? defaultChart(dataset) : null;
    get().updateProject((current) => ({
      ...current,
      datasets: [...current.datasets, dataset],
      charts: chart ? [...current.charts, chart] : current.charts,
      slides: chart
        ? [...current.slides, { id: uid('slide'), kind: 'chart', chartId: chart.id, title: chart.title }]
        : current.slides,
    }));
    set({
      selectedDatasetId: dataset.id,
      ...(chart ? { selectedChartId: chart.id } : {}),
    });
    get().showToast(`Imported ${dataset.rowCount.toLocaleString()} rows from ${dataset.name}`);
  },

  selectDataset: (id) => set({ selectedDatasetId: id }),

  addChart: (type = 'bar') => {
    const state = get();
    const project = state.project;
    if (!project) return;
    const dataset =
      project.datasets.find((entry) => entry.id === state.selectedDatasetId) ?? project.datasets[0];
    const chart = defaultChart(dataset, type);
    get().updateProject((current) => ({ ...current, charts: [...current.charts, chart] }));
    set({ selectedChartId: chart.id });
  },

  updateChart: (id, patch) => {
    get().updateProject((project) => ({
      ...project,
      charts: project.charts.map((chart) => (chart.id === id ? { ...chart, ...patch } : chart)),
    }));
  },

  deleteChart: (id) => {
    get().updateProject((project) => ({
      ...project,
      charts: project.charts.filter((chart) => chart.id !== id),
      slides: project.slides.filter((slide) => slide.chartId !== id),
    }));
    const project = get().project;
    if (project) {
      set((state) => ({
        ...clampSelection(project, state.selectedChartId === id ? null : state.selectedChartId, state.selectedSlideId),
      }));
    }
  },

  selectChart: (id) => set({ selectedChartId: id }),

  addSlide: (kind, chartId) => {
    const state = get();
    const project = state.project;
    if (!project) return;
    const chart = project.charts.find((entry) => entry.id === (chartId ?? state.selectedChartId)) ?? project.charts[0];
    if (kind === 'chart' && !chart) {
      get().showToast('Create a chart first', 'info');
      return;
    }
    const slide: Slide =
      kind === 'chart'
        ? { id: uid('slide'), kind: 'chart', chartId: chart!.id, title: chart!.title }
        : { id: uid('slide'), kind: 'text', title: 'New section', body: 'Write your story here.' };
    get().updateProject((current) => ({ ...current, slides: [...current.slides, slide] }));
    set({ selectedSlideId: slide.id, activeSlideIndex: project.slides.length });
  },

  updateSlide: (id, patch) => {
    get().updateProject((project) => ({
      ...project,
      slides: project.slides.map((slide) => (slide.id === id ? { ...slide, ...patch } : slide)),
    }));
  },

  deleteSlide: (id) => {
    get().updateProject((project) => ({ ...project, slides: project.slides.filter((slide) => slide.id !== id) }));
    const project = get().project;
    if (project) {
      set((state) => ({
        ...clampSelection(project, state.selectedChartId, state.selectedSlideId === id ? null : state.selectedSlideId),
        activeSlideIndex: Math.min(state.activeSlideIndex, Math.max(0, project.slides.length - 1)),
      }));
    }
  },

  moveSlide: (from, to) => {
    get().updateProject((project) => {
      if (from === to || from < 0 || to < 0 || from >= project.slides.length || to >= project.slides.length) return project;
      const slides = [...project.slides];
      const [moved] = slides.splice(from, 1);
      slides.splice(to, 0, moved);
      return { ...project, slides };
    });
    set({ activeSlideIndex: to });
  },

  selectSlide: (id) => {
    const project = get().project;
    const index = project?.slides.findIndex((slide) => slide.id === id) ?? -1;
    set({ selectedSlideId: id, activeSlideIndex: index >= 0 ? index : 0 });
  },

  setActiveSlide: (index) => {
    const project = get().project;
    if (!project) return;
    const clamped = Math.min(Math.max(0, index), Math.max(0, project.slides.length - 1));
    set({ activeSlideIndex: clamped, selectedSlideId: project.slides[clamped]?.id ?? null });
  },

  setTheme: (patch) => {
    get().updateProject(
      (project) => ({ ...project, theme: { ...project.theme, ...patch } }),
      false,
    );
  },

  renameProject: (name) => {
    get().updateProject((project) => ({ ...project, name }));
  },

  setPresenting: (presenting) => {
    const project = get().project;
    const selected = project?.slides.findIndex((slide) => slide.id === get().selectedSlideId) ?? -1;
    set({ presenting, activeSlideIndex: presenting ? Math.max(0, selected) : get().activeSlideIndex });
  },

  setShareOpen: (shareOpen) => set({ shareOpen }),

  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),

  undo: () => {
    set((state) => {
      if (!state.project || state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      lastHistoryAt = 0;
      scheduleSave(previous);
      return {
        ...state,
        ...clampSelection(previous, state.selectedChartId, state.selectedSlideId),
        project: previous,
        past: state.past.slice(0, -1),
        future: [state.project, ...state.future].slice(0, 60),
        saved: false,
      };
    });
  },

  redo: () => {
    set((state) => {
      if (!state.project || state.future.length === 0) return state;
      const next = state.future[0];
      lastHistoryAt = 0;
      scheduleSave(next);
      return {
        ...state,
        ...clampSelection(next, state.selectedChartId, state.selectedSlideId),
        project: next,
        past: [...state.past, state.project],
        future: state.future.slice(1),
        saved: false,
      };
    });
  },
}));

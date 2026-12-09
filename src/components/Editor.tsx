import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { DataPanel } from './DataPanel';
import { BuildPanel } from './BuildPanel';
import { StylePanel } from './StylePanel';
import { StoryPanel } from './StoryPanel';
import { ChartCanvas } from './ChartCanvas';
import { StoryBar } from './StoryBar';
import { TopBar } from './TopBar';
import { Button, Segmented } from './ui';

type RightTab = 'build' | 'style' | 'story';

function RightPanel({
  tab,
  onTab,
  chartHostRef,
}: {
  tab: RightTab;
  onTab: (tab: RightTab) => void;
  chartHostRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-line p-2">
        <Segmented
          value={tab}
          onChange={onTab}
          options={[
            { value: 'build', label: 'Build' },
            { value: 'style', label: 'Style' },
            { value: 'story', label: 'Story' },
          ]}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'build' ? <BuildPanel /> : tab === 'style' ? <StylePanel chartHostRef={chartHostRef} /> : <StoryPanel />}
      </div>
    </div>
  );
}

function Drawer({ side, title, onClose, children }: { side: 'left' | 'right'; title: string; onClose: () => void; children: React.ReactNode }) {
  return createPortal(
    <div className="fixed inset-0 z-40 lg:hidden">
      <div className="animate-fade-in absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`animate-slide-up absolute bottom-0 top-0 flex w-[min(88vw,350px)] flex-col border-line bg-surface ${
          side === 'left' ? 'left-0 border-r' : 'right-0 border-l'
        }`}
      >
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</span>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close panel">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Editor() {
  const project = useAppStore((state) => state.project);
  const selectedChartId = useAppStore((state) => state.selectedChartId);
  const [rightTab, setRightTab] = useState<RightTab>('build');
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const chartHostRef = useRef<HTMLDivElement | null>(null);

  if (!project) return null;
  const chart = project.charts.find((entry) => entry.id === selectedChartId) ?? project.charts[0] ?? null;

  return (
    <div className="flex h-full flex-col">
      <TopBar onOpenLeft={() => setLeftOpen(true)} onOpenRight={() => setRightOpen(true)} />
      <div className="relative flex min-h-0 flex-1">
        <aside className="hidden w-[290px] shrink-0 border-r border-line bg-surface/30 lg:block">
          <DataPanel />
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1 p-3 sm:p-5">
            <div className="panel relative h-full overflow-hidden">
              <ChartCanvas hostRef={chartHostRef} chart={chart} datasets={project.datasets} theme={project.theme} />
            </div>
          </div>
          <StoryBar />
        </main>

        <aside className="hidden w-[320px] shrink-0 border-l border-line bg-surface/30 lg:flex lg:flex-col">
          <RightPanel tab={rightTab} onTab={setRightTab} chartHostRef={chartHostRef} />
        </aside>

        {leftOpen ? (
          <Drawer side="left" title="Data" onClose={() => setLeftOpen(false)}>
            <DataPanel />
          </Drawer>
        ) : null}
        {rightOpen ? (
          <Drawer side="right" title="Chart settings" onClose={() => setRightOpen(false)}>
            <RightPanel tab={rightTab} onTab={setRightTab} chartHostRef={chartHostRef} />
          </Drawer>
        ) : null}
      </div>
    </div>
  );
}

import { CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { cn } from '../lib/utils';

const styles = {
  success: 'border-success/30 text-success',
  error: 'border-danger/30 text-danger',
  info: 'border-line text-muted',
} as const;

export function Toasts() {
  const toast = useAppStore((state) => state.toast);
  if (!toast) return null;
  const Icon = toast.kind === 'success' ? CheckCircle2 : toast.kind === 'error' ? TriangleAlert : Info;
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 px-4">
      <div
        className={cn(
          'animate-slide-up flex items-center gap-2 rounded-full border bg-surface/95 px-4 py-2 text-xs font-medium shadow-2xl backdrop-blur',
          styles[toast.kind],
        )}
        role="status"
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        {toast.message}
      </div>
    </div>
  );
}

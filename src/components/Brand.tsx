import { BarChart3 } from 'lucide-react';
import { cn } from '../lib/utils';

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-2 shadow-[0_8px_24px_-10px_var(--ilg-glow)]">
        <BarChart3 className="h-4 w-4 text-white" strokeWidth={2.5} />
      </div>
      {!compact ? (
        <div className="leading-none">
          <p className="text-sm font-bold tracking-tight">I Like Graph</p>
          <p className="mt-1 text-[10px] text-faint">chart &amp; story studio</p>
        </div>
      ) : null}
    </div>
  );
}

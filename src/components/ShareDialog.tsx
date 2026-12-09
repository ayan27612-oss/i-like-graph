import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Link2, TriangleAlert } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { buildEmbedSnippet, encodeShare } from '../lib/share';
import { copyText, exportProjectFile } from '../lib/export';
import { Button, Dialog, Field } from './ui';

export function ShareDialog() {
  const shareOpen = useAppStore((state) => state.shareOpen);
  const setShareOpen = useAppStore((state) => state.setShareOpen);
  const project = useAppStore((state) => state.project);
  const showToast = useAppStore((state) => state.showToast);
  const [copied, setCopied] = useState<'link' | 'embed' | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const share = useMemo(() => (project ? encodeShare(project) : null), [project]);
  const embed = useMemo(() => (project ? encodeShare(project, true) : null), [project]);
  const snippet = embed?.ok ? buildEmbedSnippet(embed.url, project?.name ?? 'I Like Graph') : '';

  async function copy(value: string, kind: 'link' | 'embed') {
    const ok = await copyText(value);
    if (ok) {
      setCopied(kind);
    } else {
      showToast('Could not access the clipboard', 'error');
    }
  }

  return (
    <Dialog open={shareOpen} onClose={() => setShareOpen(false)} title="Share & embed" className="max-w-lg">
      {!project ? null : share && !share.ok ? (
        <div className="space-y-3">
          <p className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs leading-relaxed text-warning">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {share.error}
          </p>
          <Button variant="primary" onClick={() => exportProjectFile(project)}>
            <Download className="h-4 w-4" /> Download project file
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <Field label="Share link" hint="contains the whole project">
            <div className="flex gap-2">
              <input
                readOnly
                value={share?.ok ? share.url : ''}
                onFocus={(event) => event.target.select()}
                className="focus-ring h-9 min-w-0 flex-1 rounded-xl border border-line bg-surface-2/60 px-3 font-mono text-[11px] text-muted"
              />
              <Button variant="primary" size="md" className="shrink-0" onClick={() => share?.ok && copy(share.url, 'link')}>
                {copied === 'link' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === 'link' ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </Field>

          <Field label="Embed snippet" hint="iframe">
            <textarea
              readOnly
              rows={3}
              value={snippet}
              onFocus={(event) => event.target.select()}
              className="focus-ring w-full resize-none rounded-xl border border-line bg-surface-2/60 px-3 py-2 font-mono text-[10px] leading-relaxed text-muted"
            />
            <Button
              variant="subtle"
              size="sm"
              className="mt-1.5 w-full"
              onClick={() => snippet && copy(snippet, 'embed')}
            >
              {copied === 'embed' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === 'embed' ? 'Copied' : 'Copy embed code'}
            </Button>
          </Field>

          <div className="flex items-start gap-2 rounded-xl border border-line bg-surface-2/40 p-3 text-[11px] leading-relaxed text-muted">
            <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <p>
              The link contains your data and settings, compressed into the URL itself. No account, no server, nothing
              uploaded. Anyone with the link can view it - treat it like the data inside.
            </p>
          </div>

          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => exportProjectFile(project)}>
              <Download className="h-3.5 w-3.5" /> Download project file
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

import LZString from 'lz-string';
import type { Project } from './types';
import { validateProject } from './schema';

export const MAX_SHARE_PAYLOAD = 2_000_000; // decompressed characters
export const MAX_SHARE_URL = 28_000; // characters of compressed payload

export type ShareResult = { ok: true; url: string } | { ok: false; error: string };

export function encodeShare(project: Project, embed = false, baseUrl?: string): ShareResult {
  const json = JSON.stringify(project);
  const compressed = LZString.compressToEncodedURIComponent(json);
  if (compressed.length > MAX_SHARE_URL) {
    return {
      ok: false,
      error: 'This project is too large for a link. Export the project file instead, or reduce the data.',
    };
  }
  const base = baseUrl ?? `${window.location.origin}${window.location.pathname}`;
  const hash = `#p=${compressed}${embed ? '&embed=1' : ''}`;
  return { ok: true, url: `${base}${hash}` };
}

export function decodeShare(hash: string): { project: Project; embed: boolean } | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(raw);
  const payload = params.get('p');
  if (!payload || payload.length > MAX_SHARE_URL) return null;
  const json = LZString.decompressFromEncodedURIComponent(payload);
  if (!json || json.length > MAX_SHARE_PAYLOAD) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  const result = validateProject(parsed);
  if (!result.ok) return null;
  return { project: result.project as Project, embed: params.get('embed') === '1' };
}

export function buildEmbedSnippet(url: string, title = 'I Like Graph'): string {
  const safeTitle = title.replace(/["<>&]/g, '');
  return `<iframe src="${url}" width="800" height="500" style="border:0;border-radius:16px;max-width:100%" title="${safeTitle}" loading="lazy"></iframe>`;
}

import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import type { Project } from './types';
import { download } from './utils';
import { validateProject } from './schema';

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function triggerDownload(url: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
}

export function exportPng(container: HTMLElement, filename: string, backgroundColor: string): boolean {
  const instance = echarts.getInstanceByDom(container);
  if (!instance) return false;
  const url = instance.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor });
  triggerDownload(url, `${filename}.png`);
  return true;
}

export function exportSvg(option: EChartsOption, filename: string, backgroundColor: string): void {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-100000px;top:0;width:1200px;height:700px;';
  document.body.appendChild(host);
  try {
    const instance = echarts.init(host, undefined, { renderer: 'svg' });
    instance.setOption({ ...option, backgroundColor });
    const url = instance.getDataURL({ type: 'svg' });
    triggerDownload(url, `${filename}.svg`);
    instance.dispose();
  } finally {
    host.remove();
  }
}

export function exportProjectFile(project: Project): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  download(`${slugify(project.name)}.ilg.json`, blob, 'application/json');
}

export async function readProjectFile(file: File): Promise<Project> {
  if (file.size > 50 * 1024 * 1024) throw new Error('Project file is too large (max 50 MB).');
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('This is not a valid project file.');
  }
  const result = validateProject(parsed);
  if (!result.ok) throw new Error(`Invalid project file: ${result.error}`);
  return result.project as Project;
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'project'
  );
}

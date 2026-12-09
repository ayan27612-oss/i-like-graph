import Dexie, { type Table } from 'dexie';
import type { Project } from './types';

class IlgDatabase extends Dexie {
  projects!: Table<Project, string>;

  constructor() {
    super('i-like-graph');
    this.version(1).stores({ projects: 'id, updatedAt, name' });
  }
}

export const db = new IlgDatabase();

export async function listProjects(): Promise<Project[]> {
  return db.projects.orderBy('updatedAt').reverse().toArray();
}

export async function getProject(id: string): Promise<Project | undefined> {
  return db.projects.get(id);
}

export async function saveProject(project: Project): Promise<void> {
  await db.projects.put(project);
}

export async function deleteProject(id: string): Promise<void> {
  await db.projects.delete(id);
}

const LAST_PROJECT_KEY = 'ilg:last-project';

export function rememberLastProject(id: string | null): void {
  try {
    if (id) localStorage.setItem(LAST_PROJECT_KEY, id);
    else localStorage.removeItem(LAST_PROJECT_KEY);
  } catch {
    // Storage can be unavailable in private modes - purely a convenience.
  }
}

export function lastProjectId(): string | null {
  try {
    return localStorage.getItem(LAST_PROJECT_KEY);
  } catch {
    return null;
  }
}

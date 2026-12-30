import type { SiteReading } from './services/suwayomi';

export interface RecentSiteGroup {
  key: string;
  latest: SiteReading;
  chapters: SiteReading[];
  cover: string;
}

function readingKey(item: SiteReading): string {
  const title = item.title.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
  try {
    const url = new URL(item.url);
    // Keep different sources (and distinct series paths) independent.
    const path = url.pathname.replace(/\/+$/, '');
    const parent = path.replace(/\/(?:capitulo[-_]|chapter[-_]|cap-|ch-)?\d+(?:\.\d+)?$/i, '');
    return JSON.stringify([url.origin, title, parent === path ? '' : parent]);
  } catch {
    return JSON.stringify([item.url, title]);
  }
}

export function groupRecentSiteReadings(items: readonly SiteReading[], query = ''): RecentSiteGroup[] {
  const groups = new Map<string, RecentSiteGroup>();
  // Order by actual last visit, not by chapter number. Do not mutate historical records.
  for (const item of [...items].sort((a, b) => b.lastRead - a.lastRead)) {
    const key = readingKey(item);
    const group = groups.get(key);
    if (group) {
      group.chapters.push(item);
      if (!group.cover && item.cover) group.cover = item.cover;
    } else {
      groups.set(key, { key, latest: item, chapters: [item], cover: item.cover });
    }
  }
  const needle = query.trim().toLocaleLowerCase('pt-BR');
  return [...groups.values()].filter(group => !needle || group.chapters.some(item =>
    `${item.title} ${item.chapter}`.toLocaleLowerCase('pt-BR').includes(needle)));
}

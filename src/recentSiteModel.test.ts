import { describe, expect, it } from 'vitest';
import { groupRecentSiteReadings } from './recentSiteModel';
import type { SiteReading } from './services/suwayomi';

const reading=(id:string,chapter:string,lastRead:number,url:string,title='Obra',cover=''):SiteReading=>({id,chapter,lastRead,url,title,cover});

describe('recent online manga groups',()=>{
  it('groups a series, preserves all chapters, sorts by last visit and uses a saved cover',()=>{
    const older=reading('1','Capítulo 30',1,'https://source.test/obra/30/','Obra','cover.png');
    const latest=reading('2','Capítulo 29',3,'https://source.test/obra/capitulo-29');
    const other=reading('3','Capítulo 4',2,'https://source.test/other/4','Outra');
    const items=[older,other,latest];
    const groups=groupRecentSiteReadings(items);
    expect(groups.map(g=>g.latest.id)).toEqual(['2','3']);
    expect(groups[0].chapters.map(c=>c.id)).toEqual(['2','1']);
    expect(groups[0].cover).toBe('cover.png');
    expect(items).toEqual([older,other,latest]);
    expect(groupRecentSiteReadings(items,'30')[0].latest.id).toBe('2');
  });
  it('keeps different sources and same-named distinct series separate',()=>{
    expect(groupRecentSiteReadings([
      reading('1','1',1,'https://one.test/obra/01'),
      reading('2','2',2,'https://two.test/obra/02'),
      reading('3','3',3,'https://one.test/other/03')
    ])).toHaveLength(3);
  });
});

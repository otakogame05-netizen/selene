import { describe, expect, it } from 'vitest';
import { dashboardEntries } from './EclipseHome';
import type { Book } from '../domain';
import type { SiteReading } from '../services/suwayomi';
const book=(id:string,lastRead:number|null,completed=false):Book=>({id,title:id,series:'',chapter:'',source:'',format:'cbz',cover:'',pageCount:10,page:2,completed,favorite:false,addedAt:1,lastRead});
const reading=(id:string,lastRead:number):SiteReading=>({id,title:'Obra online',chapter:'Capítulo '+id,url:'https://example.org/manga/obra/'+id,cover:'',lastRead});
describe('Eclipse home',()=>{
 it('prioritizes the latest actual visit across sources',()=>{
   const books=[book('local',20),book('unread',null),book('done',100,true)];
   const history=[reading('9',10000),reading('3',30000)];
   const result=dashboardEntries(books,history);
   expect(result.map(e=>e.kind)).toEqual(['online','local']);
   expect(result[0]).toMatchObject({reading:{id:'3'}});
   expect(dashboardEntries([book('newer local',40)],history)[0]).toMatchObject({kind:'local'});
   expect(history.map(e=>e.id)).toEqual(['9','3']);
   expect(books[0].page).toBe(2);
 });
 it('handles empty library',()=>expect(dashboardEntries([],[])).toEqual([]));
});

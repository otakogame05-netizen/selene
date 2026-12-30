import { BookOpen, ArrowUpRight, Heart, Compass, Clock3, Library } from 'lucide-react';
import type { Book } from '../domain';
import { progress } from '../domain';
import type { SiteReading } from '../services/suwayomi';
import { asset } from '../services/library';
import { groupRecentSiteReadings } from '../recentSiteModel';
import { useState } from 'react';

type Entry = { kind: 'local'; book: Book; time: number } | { kind: 'online'; reading: SiteReading; cover: string; time: number };
export function dashboardEntries(books: Book[], history: SiteReading[]): Entry[] {
  const local: Entry[] = books.filter(b => b.lastRead !== null && !b.completed).map(book => ({kind:'local',book,time:book.lastRead!*1000}));
  const online: Entry[] = groupRecentSiteReadings(history).map(group => ({kind:'online',reading:group.latest,cover:group.cover,time:group.latest.lastRead}));
  return [...local,...online].sort((a,b) => b.time-a.time);
}
function info(e:Entry) {
  return e.kind==='local' ? {title:e.book.title, cover:e.book.cover, chapter:[e.book.chapter, 'Página '+(e.book.page+1)+' de '+e.book.pageCount].filter(Boolean).join(' · '), percent: Math.min(100,Math.max(0,progress(e.book)||0))} :
    {title:e.reading.title,cover:e.cover,chapter:e.reading.chapter,percent:null};
}
function Cover({path,title}:{path:string;title:string}) {
  const [failed,setFailed]=useState('');
  return path && failed !== path ? <img src={asset(path)} alt={'Capa de '+title} onError={()=>setFailed(path)} loading="lazy"/> : <div className="eclipse-cover-placeholder"><BookOpen size={30} strokeWidth={1}/></div>;
}
export default function EclipseHome({books,history,busy,query,read,resume,openLibrary,openOnline,openRecent,openFavorites}:{books:Book[];history:SiteReading[];busy:boolean;query:string;read:(book:Book)=>void;resume:(reading:SiteReading)=>void;openLibrary:()=>void;openOnline:()=>void;openRecent:()=>void;openFavorites:()=>void}) {
  const entries=dashboardEntries(books,history);
  const needle=query.trim().toLocaleLowerCase('pt-BR');
  const filtered=entries.filter(e=>Object.values(info(e)).join(' ').toLocaleLowerCase('pt-BR').includes(needle));
  const first=filtered[0];
  const featured=first?info(first):null;
  const open=(e:Entry)=>e.kind==='local'?read(e.book):resume(e.reading);
  return <div className="library-content eclipse-home">
    <section className="eclipse-hero">
      <div className="eclipse-sky" aria-hidden="true"><div className="eclipse-moon"/><div className="eclipse-horizon"/></div>
      {featured?.cover&&<div className="eclipse-hero-cover"><Cover path={featured.cover} title={featured.title}/></div>}
      <div className="eclipse-hero-copy">
        <p className="eclipse-kicker">{featured?'ÚLTIMA LEITURA':'SELENE ECLIPSE'}</p>
        <h1>{featured?.title??'Seu próximo universo'}</h1>
        <p>{featured?.chapter??'Descubra novas histórias ou retome suas leituras.'}</p>
        {featured?.percent!=null&&<div className="eclipse-progress"><span className="eclipse-phase" style={{'--phase':featured.percent+'%'} as React.CSSProperties} aria-hidden="true"/><div className="progress-track"><div style={{width:featured.percent+'%'}}/></div><span>{featured.percent}%</span></div>}
        <div className="eclipse-hero-actions"><button className="primary-button" disabled={busy} onClick={()=>first?open(first):openOnline()}><BookOpen size={18}/>{first?'Continuar lendo':'Explorar mangás'}<ArrowUpRight size={17}/></button><button className="secondary-button" aria-label="Abrir meus mangás" onClick={openLibrary}><Library size={17}/> Biblioteca</button></div>
      </div>
    </section>
    <div className="collection-heading eclipse-heading"><h2>Continue lendo</h2><button className="text-button" onClick={openRecent}>Ver tudo <ArrowUpRight size={15}/></button></div>
    {filtered.length?<div className="eclipse-shelf">{filtered.slice(0,12).map(e=>{const d=info(e);return <article key={e.kind==='local'?'local:'+e.book.id:'online:'+e.reading.id} className="eclipse-entry"><button className="eclipse-cover" disabled={busy} onClick={()=>open(e)} aria-label={'Continuar lendo '+d.title}><Cover path={d.cover} title={d.title}/><span className="cover-overlay"><BookOpen size={24}/>Continuar lendo</span></button><h3 title={d.title}>{d.title}</h3><p title={d.chapter}>{d.chapter}</p>{d.percent!=null&&<div className="progress-track"><div style={{width:d.percent+'%'}}/></div>}</article>})}</div>:<div className="empty eclipse-empty"><BookOpen size={28}/><h3>{needle?'Nenhuma leitura corresponde à busca':'Suas leituras aparecerão aqui'}</h3><button className="text-button" onClick={openLibrary}>Abrir biblioteca <ArrowUpRight size={15}/></button></div>}
    <div className="eclipse-shortcuts"><button aria-label="Abrir coleção de mangás" onClick={openLibrary}><Library size={22}/><span>Biblioteca<small>{books.length} volumes</small></span><ArrowUpRight size={16}/></button><button aria-label="Abrir catálogos de mangás" onClick={openOnline}><Compass size={22}/><span>Explorar<small>Catálogos e fontes</small></span><ArrowUpRight size={16}/></button><button aria-label="Abrir coleção de favoritos" onClick={openFavorites}><Heart size={22}/><span>Favoritos<small>Suas coleções</small></span><ArrowUpRight size={16}/></button><button onClick={openRecent}><Clock3 size={22}/><span>Histórico<small>Leituras recentes</small></span><ArrowUpRight size={16}/></button></div>
  </div>;
}

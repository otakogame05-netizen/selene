import { useState } from 'react';
import { BookOpen, Trash2 } from 'lucide-react';
import { asset } from '../services/library';
import type { SiteReading } from '../services/suwayomi';
import type { RecentSiteGroup } from '../recentSiteModel';

function HistoryCover({path,title}:{path:string;title:string}){
  const [failed,setFailed]=useState('');
  return path&&failed!==path?<img src={asset(path)} alt={`Capa de ${title}`} loading="lazy" onError={()=>setFailed(path)}/>:<div className="site-history-placeholder"><BookOpen size={32}/></div>;
}
export default function RecentSiteReadings({groups,busy,open,remove}:{groups:RecentSiteGroup[];busy:boolean;open:(item:SiteReading)=>void;remove:(item:SiteReading)=>void}){
  if(!groups.length)return null;
  return <section className="recent-site-readings" aria-label="Capítulos lidos nas fontes">
    <h2>Mangás online <small>{groups.length}</small></h2>
    <div className="book-grid">{groups.map(group=>{
      const item=group.latest;
      return <article className="book-card site-history-book" key={group.key}>
        <div className="cover-wrap"><button className="cover-button" disabled={busy} onClick={()=>open(item)} aria-label={`Continuar leitura de ${item.title} — ${item.chapter}`}><HistoryCover path={group.cover} title={item.title}/><span className="cover-overlay"><BookOpen size={24}/>Continuar leitura</span></button><span className="format-badge">ONLINE</span></div>
        <div className="book-info"><h3 title={item.title}>{item.title}</h3><span className="book-series standalone">{item.chapter}</span><p>Aberto em {new Date(item.lastRead).toLocaleString('pt-BR')}</p>
          <details className="site-history-chapters"><summary>Histórico ({group.chapters.length})</summary>
            <ul>{group.chapters.map(chapter=><li key={chapter.id}><button type="button" className="text-button" disabled={busy} onClick={()=>open(chapter)} aria-label={`Reabrir ${chapter.title} — ${chapter.chapter}`}>{chapter.chapter}{chapter.id===item.id?' · Última leitura':''}</button><button type="button" className="card-action" aria-label={`Apagar do histórico ${chapter.title} — ${chapter.chapter}`} title="Apagar somente este capítulo do histórico" disabled={busy} onClick={()=>remove(chapter)}><Trash2 size={14}/></button></li>)}</ul>
          </details>
        </div>
      </article>;
    })}</div>
  </section>;
}

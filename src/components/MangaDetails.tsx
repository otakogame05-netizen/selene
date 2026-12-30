import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {BookOpen} from 'lucide-react';
import {asset} from '../services/library';
import {suwayomi,type Manga} from '../services/suwayomi';

export default function MangaDetails({server,manga,filters,busy,onGenre}:{server:string;manga:Manga;filters:{id:string;name:string}[];busy:boolean;onGenre:(id:string)=>void}){
  const [cover,setCover]=useState('');
  const [loading,setLoading]=useState(true);
  const section = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const details = section.current;
    const heading = details?.closest('.settings-card');
    (heading ?? details)?.scrollIntoView({block:'start', behavior:'instant'});
  }, [server, manga.id]);
  useEffect(()=>{let active=true;setCover('');setLoading(true);void suwayomi.cover(server,manga.id).then(path=>{if(active)setCover(path);}).catch(()=>{}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[server,manga.id]);
  const tags = [...new Set(manga.genre?.map(tag=>tag.trim()))].filter(tag=>tag && !/^(manhwa|manhua|mang[aá])$/i.test(tag));
  const raw = manga.description?.trim() ?? '';
  const synopsis = raw.replace(/^[★☆][^\n]*\n(?:[^\n]*\n)?\s*---\s*/u, '').trim();
  const description = synopsis.split(/(?:^|\n)\s*\*\*Títulos? alternativos?:\*\*/i)[0].trim();
  return <section ref={section} className="manga-details" aria-label={`Sobre ${manga.title}`}>
    <div className="manga-detail-cover">{cover?<img src={asset(cover)} alt={`Capa de ${manga.title}`} onError={()=>setCover('')}/>:<div className="manga-detail-placeholder"><BookOpen size={32}/><span>{loading?'Carregando capa…':'Capa indisponível'}</span></div>}</div>
    <div className="manga-synopsis"><h3>Sinopse</h3>{description?<p>{description}</p>:<p className="muted">Esta fonte não forneceu uma descrição para este mangá.</p>}
      {tags.length>0 && <div className="work-genres" aria-label="Gêneros">
        <strong>Gêneros</strong>
        {tags.map(tag=>{
          const filter=filters.find(item=>item.name.localeCompare(tag,'pt-BR',{sensitivity:'base'})===0);
          return filter ? <button key={tag} type="button" disabled={busy} onClick={()=>onGenre(filter.id)} title={`Ver obras de ${tag}`}>{tag}</button> : <span key={tag}>{tag}</span>;
        })}
      </div>}
    </div>
  </section>;
}

import type {Book} from './domain';
function numberOf(chapter:string){
  const match=chapter.trim().match(/^(?:(?:cap(?:ítulo|itulo)?|ch(?:apter)?)\.?\s*)?#?(\d+(?:[.,]\d+)?)$/i);
  return match?Number(match[1].replace(',','.')):NaN;
}
export function nextChapter(book:Book,books:Book[]){
  const series=book.series?.trim().toLowerCase();
  if(!series || book.format==='stream')return;
  const current=numberOf(book.chapter);
  return books.filter(b=>b.format!=='stream' && b.series?.trim().toLowerCase()===series && numberOf(b.chapter)>current)
    .sort((a,b)=>numberOf(a.chapter)-numberOf(b.chapter))[0];
}

import { expect,it } from 'vitest';
import { nextChapter } from './nextChapter';
import type {Book} from './domain';
const make=(chapter:string,series='Teste')=>({chapter,series,format:'cbz'} as Book);
it('ordena capítulos numéricos e fracionários da mesma série',()=>{
  const books=[make('10'),make('3'),make('2,5'),make('2.1','Outra')];
  expect(nextChapter(make('Capítulo 2'),books)?.chapter).toBe('2,5');
  expect(nextChapter(make('3'),books)?.chapter).toBe('10');
  expect(nextChapter(make('10'),books)).toBeUndefined();
});
it('evita séries sem identificação',()=>expect(nextChapter(make('1',''),[make('2','')])).toBeUndefined());

import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
const binary=process.env.YOMI_TEST_BINARY;
assert.ok(binary,'Set YOMI_TEST_BINARY');
const root=path.resolve('.test-results','native-history-sync-'+randomUUID());
await mkdir(root,{recursive:true});
const server=createServer(async(req,res)=>{
  if(req.method==='POST'){
    let body='';for await(const chunk of req)body+=chunk;
    const {query}=JSON.parse(body);
    const url='http://127.0.0.1:'+server.address().port+'/obra/01';
    res.writeHead(200,{'content-type':'application/json'});
    if(query.includes('YomiChapterSite'))res.end(JSON.stringify({data:{chapter:{url,realUrl:url}}}));
    else res.end(JSON.stringify({data:{source:{baseUrl:url}}}));
    return;
  }
  res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
  res.end('<!doctype html><title>Leitura de teste</title><main style="height:5000px">Fixture de capítulo</main>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const portServer=createServer();
await new Promise(resolve=>portServer.listen(0,'127.0.0.1',resolve));
const debugPort=portServer.address().port;await new Promise(resolve=>portServer.close(resolve));
const endpoint='http://127.0.0.1:'+debugPort;
const serverUrl='http://127.0.0.1:'+server.address().port+'/';
let app,browser;
try{
  app=spawn(binary,['--data-dir',path.join(root,'data')],{windowsHide:true,stdio:'ignore',env:{...process.env,WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-port='+debugPort,WEBVIEW2_USER_DATA_FOLDER:path.join(root,'profile')}});
  for(let i=0;i<120;i++){if(app.exitCode!==null)throw new Error('Test app exited '+app.exitCode);try{const response=await fetch(endpoint+'/json/version',{signal:AbortSignal.timeout(300)});if(response.ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
  browser=await chromium.connectOverCDP(endpoint);
  const context=browser.contexts()[0],main=context.pages()[0];
  await main.waitForURL(/tauri\.localhost/);
  await main.waitForFunction(()=>window.isTauri===true);
  if (await main.getByRole('button',{name:'Início',exact:true}).evaluate(el=>el.classList.contains('active'))) await main.getByRole('button',{name:'Biblioteca',exact:true}).click();
  await main.getByRole('button',{name:'Meus mangás',exact:true}).click();
  await main.getByRole('heading',{name:/Sua biblioteca/}).waitFor();
  await main.evaluate(server=>window.__TAURI_INTERNALS__.invoke('open_source_site',{server,source:'99',chapterId:8,metadata:{title:'Obra fixture',chapter:'Capítulo 01',mangaId:42}}),serverUrl);
  let site;
  for(let i=0;i<80;i++){site=context.pages().find(p=>p!==main&&p.url().startsWith(serverUrl));if(site)break;await new Promise(r=>setTimeout(r,150));}
  assert.ok(site,'Embedded reader not found');
  await site.waitForURL(serverUrl+'obra/01');
  await site.evaluate(()=>history.pushState({},'', '/obra/07/'));
  await site.waitForURL(serverUrl+'obra/07/');
  await main.evaluate(()=>window.__TAURI_INTERNALS__.invoke('sync_site_reading'));
  let rows=await main.evaluate(()=>window.__TAURI_INTERNALS__.invoke('list_site_readings'));
  assert.equal(rows[0].chapter,'Capítulo 07');
  assert.equal(rows[0].url,serverUrl+'obra/07/');
  await site.evaluate(()=>history.pushState({},'', '/obra/08'));
  await site.waitForURL(serverUrl+'obra/08');
  await main.evaluate(()=>window.__TAURI_INTERNALS__.invoke('close_source_site'));
  rows=await main.evaluate(()=>window.__TAURI_INTERNALS__.invoke('list_site_readings'));
  assert.equal(rows[0].chapter,'Capítulo 08');
  assert.ok(rows.some(r=>r.chapter==='Capítulo 01'));
  await main.reload({waitUntil:'domcontentloaded'});
  await main.getByRole('button',{name:'Lidos recentemente',exact:true}).click({timeout:60000});
  const latest=main.getByRole('button',{name:/Continuar leitura de Obra fixture.*Capítulo 08/});
  await latest.waitFor();
  assert.equal(await main.locator('.site-history-book').count(),1);
  await main.getByText('Histórico (3)',{exact:true}).click();
  await main.getByRole('button',{name:/Reabrir Obra fixture.*Capítulo 01/}).waitFor();
  await Promise.all([
    site.waitForNavigation({waitUntil:'domcontentloaded'}),
    latest.click(),
  ]);
  await site.waitForURL(serverUrl+'obra/08');
  const denied=await site.evaluate(async()=>{try{await window.__TAURI_INTERNALS__.invoke('sync_site_reading');return false;}catch{return true;}});
  assert.equal(denied,true,'Remote page must not be allowed to control local history');
  await main.evaluate(()=>window.__TAURI_INTERNALS__.invoke('close_source_site'));
  console.log('PASS: WebView2 real, navegação SPA, registro imediato/ao fechar, histórico preservado, retomada de capítulo 08 e bloqueio de chamada remota.');
}finally{
  if(browser)await browser.close().catch(()=>{});
  if(app&&app.exitCode===null)app.kill();
  server.close();
}
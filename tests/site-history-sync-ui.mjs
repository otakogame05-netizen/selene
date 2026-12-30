import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({headless:true,channel:process.env.YOMI_BROWSER_CHANNEL??'msedge'});
const page = await browser.newPage({viewport:{width:1000,height:720}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
  await page.addInitScript(()=>{
    const callbacks=new Map();let next=0;
    const saved=[{id:'chapter-1',title:'Obra de teste',chapter:'Capítulo 01',url:'https://source.test/obra/01',cover:'',lastRead:1}];
    window.__chapter=1;window.__active=false;window.__syncCount=0;window.__resumed=[];
    const record=()=>{
      if(!window.__active||window.__chapter===1)return;
      const n=window.__chapter;
      if(!saved.some(x=>x.id==='chapter-'+n))saved.unshift({id:'chapter-'+n,title:'Obra de teste',chapter:'Capítulo '+n,url:'https://source.test/obra/'+n,cover:'',lastRead:Date.now()});
    };
    window.isTauri=true;
    window.__TAURI_EVENT_PLUGIN_INTERNALS__={unregisterListener:()=>{}};
    window.__TAURI_INTERNALS__={
      metadata:{currentWindow:{label:'main'},currentWebview:{label:'main'}},
      transformCallback:cb=>{callbacks.set(++next,cb);return next;},
      convertFileSrc:()=>'/missing.png',
      invoke:async(cmd,args)=>{
        switch(cmd){
          case 'list_books':return [];
          case 'list_online_favorites':return [];
          case 'list_site_readings':return structuredClone(saved);
          case 'get_settings':return {guardian:false};
          case 'reader_fullscreen':return false;
          case 'set_site_layout':return;
          case 'resume_site_reading':window.__active=true;window.__resumed.push(args.id);return;
          case 'sync_site_reading':window.__syncCount++;record();return;
          case 'close_source_site':record();window.__active=false;return;
          default:if(cmd.startsWith('plugin:'))return 1;throw new Error('Unexpected '+cmd);
        }
      }
    };
  });
  await page.goto(process.env.YOMI_TEST_URL??'http://127.0.0.1:1423');
  await page.getByRole('button',{name:'Lidos recentemente',exact:true}).click();
  await page.getByRole('button',{name:/Continuar leitura de Obra de teste.*Capítulo 01/}).click();
  await page.getByRole('region',{name:'Leitura integrada da fonte'}).waitFor();
  await page.evaluate(()=>{window.__chapter=7});
  await page.waitForFunction(()=>window.__syncCount>0);
  await page.getByRole('button',{name:/Voltar às leituras recentes/}).click();
  const card=page.getByRole('button',{name:/Continuar leitura de Obra de teste.*Capítulo 7/});
  await card.waitFor();
  assert.equal(await page.locator('.site-history-book').count(),1);
  assert.equal(await page.getByRole('button',{name:/Continuar leitura de Obra de teste.*Capítulo 01/}).count(),0);
  await page.getByText('Histórico (2)',{exact:true}).click();
  await page.getByRole('button',{name:/Reabrir Obra de teste.*Capítulo 01/}).waitFor();
  await card.click();
  await page.waitForFunction(()=>window.__resumed.at(-1)==='chapter-7');
  assert.deepEqual(errors,[]);
  console.log('PASS: capítulo avança, é sincronizado, aparece em Recentes e reabre corretamente sem apagar o histórico.');
}finally{await browser.close();}
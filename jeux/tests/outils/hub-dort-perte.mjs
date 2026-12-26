// Vérifie la perte d'image : panneau clair, compteur honnête, relance en images plus légères.
import { createRequire } from 'module';const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const c=await b.newContext({viewport:{width:900,height:560}});await c.grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});const p=await c.newPage();p.on('pageerror',e=>console.log('PAGEERR',e.message));
const U='http://127.0.0.1:8124/jeux/le-hub-dort.html?q=3';const ready=()=>p.waitForFunction(()=>window.__coin&&!document.querySelector('#go').disabled,null,{timeout:120000});
const lose=()=>p.evaluate(()=>document.querySelector('#c').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
const st=()=>p.evaluate(()=>({on:document.querySelector('#diag').classList.contains('on'),t:document.querySelector('#dt').textContent,fps:document.querySelector('#fps').textContent,tier:localStorage.getItem('hub-coin-image')}));
let t=Date.now();await p.goto(U);await ready();console.log('prêt en',Date.now()-t);await p.click('#go');await p.waitForTimeout(1500);await p.evaluate(()=>{document.querySelector('#bmenu').click();document.querySelector('#why').click()});console.log(await p.evaluate(()=>document.querySelector('#dx').value));await p.click('#df');await p.click('#reprendre');
await lose();await p.waitForTimeout(2500);console.log('perte en jeu',await st());await p.screenshot({path:(process.env.SORTIE||'/tmp')+'/perte.png'});await p.click('#dc');await p.waitForTimeout(300);console.log(await p.textContent('#dc'));
await p.click('#dr');await p.waitForTimeout(500);await ready();console.log('relancé',await p.evaluate(()=>document.querySelector('#tier').value),await st());
await p.goto(U);await p.waitForTimeout(700);await lose();await p.waitForTimeout(3000);console.log('perte au chargement',await st());await b.close();

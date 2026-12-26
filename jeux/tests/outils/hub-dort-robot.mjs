// Un robot joue toute la boucle avec de vraies touches : fouiller, ranger, fabriquer, lancer, dormir, se réveiller, recharger.
import { createRequire } from 'module';const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const url=process.argv[2]||'http://127.0.0.1:8124/jeux/le-hub-dort.html';const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:320,height:180}});const err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text().slice(0,300)));
let rate=0;const ok=(n,c,x='')=>{if(!c)rate++;console.log(c?'OK   ':'RATÉ ',n,x)};
const ouvre=async()=>{await p.waitForFunction(()=>window.__coin&&!document.querySelector('#go').disabled,null,{timeout:120000});await p.click('#go');await p.waitForTimeout(900)};
await p.goto(url+'?q=3');await ouvre();
const st=()=>p.evaluate(()=>({x:__coin.P.x,z:__coin.P.z,bag:__coin.bag.length,r:__coin.suite.range.length,held:!!__coin.held,neuf:__coin.neuf}));let a=await st();
await p.keyboard.down('KeyW');await p.waitForTimeout(5000);await p.keyboard.up('KeyW');let c=await st();ok('marcher avec Z',Math.hypot(c.x-a.x,c.z-a.z)>.5);ok('ne traverse pas les meubles',c.z>-1.25);
// se place devant un point atteignable et le regarde ; essaie plusieurs places, comme un joueur
const vise=(quoi,id)=>p.evaluate(async([quoi,id])=>{const c=__coin,P=c.P,V=c.camera.position.clone().constructor,w=(b,dr)=>{const v=b.getCenter(new V());if(dr)v.z+=c.drawers[dr].t*c.drawers[dr].open;return v};let t,ok;
 if(quoi==='tiroir'){const d=c.drawers[id];t=w(d.box);t.z+=d.t*d.open;ok=x=>x===d}else if(quoi==='objet'){const i=c.items.find(i=>i.id===id);t=w(i.box,i.dr);ok=x=>x===i}else if(quoi==='place'){const i=c.items.find(i=>i.id===id);t=w(i.slot.box,i.but.dr);ok=x=>x?.place===i}else if(quoi==='etabli'){t=new V(-.45,.92,-1.5);ok=x=>x?.meuble===quoi}else{t=new V(-1.5,.5,.6);ok=x=>x?.meuble===quoi}
 for(const r of [.75,1.05,.55,1.3])for(const bas of t.y<.75?[true,false]:[false,true])for(let k=0;k<12;k++){const an=(k%2?-1:1)*Math.ceil(k/2)*Math.PI/6+(t.z>1?Math.PI:t.x>1.4?-Math.PI/2:t.x<-1.2&&t.z>-1?Math.PI/2:0);const x=t.x+Math.sin(an)*r,z=t.z+Math.cos(an)*r;P.x=x;P.z=z;P.vx=P.vz=0;P.crouch=bas;P.y=bas?.98:1.62;c.step(1e-4);if(Math.hypot(P.x-x,P.z-z)>.03)continue;P.yaw=Math.atan2(-(t.x-P.x),-(t.z-P.z));P.pitch=Math.atan2(t.y-P.y,Math.hypot(t.x-P.x,t.z-P.z));c.step(1e-4);if(ok(c.aim)){await new Promise(r=>setTimeout(r,120));if(ok(c.aim))return document.querySelector('#tip').textContent||'?'}}return null},[quoi,id]);
const E=async(t=500)=>{await p.keyboard.press('KeyE');await p.waitForTimeout(t)};
const tiroir=async(id,on)=>{const o=await p.evaluate(d=>__coin.drawers[d].goal>.5&&__coin.drawers[d].t>.6,id);if(o===on)return;const s=await vise('tiroir',id);await E(200);await p.waitForFunction(([d,on])=>on?__coin.drawers[d].t>.9:__coin.drawers[d].t<.1,[id,on],{timeout:20000}).catch(()=>ok('tiroir '+id,false,s));if(on)ok('« Ouvrir » ne dit pas le contenu',/^E(Ouvrir|Refermer)$/.test(s||''),s)};
await p.evaluate(()=>{__coin.drawers.L0.goal=0});await p.waitForTimeout(2500);
const its=await p.evaluate(()=>__coin.items.map(i=>[i.id,i.dr,i.but.dr,i.sorte]));
ok('dormir trop tôt est refusé',!!(await vise('lit')));await E();ok('toujours la pièce abîmée',!(await st()).neuf);
const dep={};for(const i of its)(dep[i[1]]||=[]).push(i[0]);
for(const [d,l] of Object.entries(dep)){if(d)await tiroir(d,true);for(const i of l){const n=(await st()).bag;const s=await vise('objet',i);await E(600);const h=(await st()).held;await E(300);ok('prendre '+i,h&&(await st()).bag===n+1,s)}if(d)await tiroir(d,false)}
await p.keyboard.press('KeyI');await p.waitForFunction(()=>__coin.sacVue.t>=1,null,{timeout:60000});await p.waitForTimeout(1500);
const vu=await p.evaluate(()=>{const v=__coin.sacVue,o=v.objets.find(o=>o.cle==='scie')||v.objets[0],q=o.b.getCenter(v.cam.position.clone()).project(v.cam);return [(q.x+1)/2*innerWidth,(1-q.y)/2*innerHeight]});await p.mouse.move(...vu);await p.waitForTimeout(2500);
ok('le sac montre les objets et dit où ranger',await p.evaluate(()=>/Sa place : /.test(document.querySelector('#fiche').textContent)));await p.keyboard.press('KeyI');
const but={};for(const i of its)if(['outil','objet'].includes(i[3]))(but[i[2]]||=[]).push(i[0]);
for(const [d,l] of Object.entries(but)){if(d)await tiroir(d,true);for(const i of l){const n=(await st()).r;const s=await vise('place',i);await E(900);ok('ranger '+i,(await st()).r===n+1,s)}if(d)await tiroir(d,false)}
await p.reload();await ouvre();ok('rangement gardé après rechargement',(await st()).r===19,(await st()).r);
await vise('etabli');await E();ok('établi ouvert',await p.evaluate(()=>document.querySelector('#etabli').classList.contains('on')));
for(let i=0;i<4;i++){await p.click('#plans button:not([disabled])',{timeout:4000}).catch(()=>ok('fabriquer '+i,false));await p.waitForTimeout(100)}ok('quatre fabrications',await p.evaluate(()=>__coin.suite.fab.length===4));
await p.click('#lancer');await p.waitForTimeout(400);ok('réparation lancée',await p.evaluate(()=>__coin.suite.lance&&!__coin.menu));
ok('viser le lit',!!(await vise('lit')));await E();const t0=Date.now();await p.waitForFunction(()=>__coin.neuf&&!__coin.dort,null,{timeout:200000});const n=await st();ok('réveil dans la pièce remise en état',n.neuf,Math.round((Date.now()-t0)/1000)+' s');
await p.waitForTimeout(500);a=await st();await p.keyboard.down('KeyW');await p.waitForTimeout(3000);await p.keyboard.up('KeyW');c=await st();ok('marcher après le réveil',Math.hypot(c.x-a.x,c.z-a.z)>.3);
await tiroir('R0',true);await tiroir('R0',false);await p.reload();await ouvre();ok('pièce remise en état gardée',(await st()).neuf&&(await st()).r===19);
ok('aucune erreur',!err.length,err.slice(0,4).join(' | '));console.log(rate?rate+' ratés':'tout passe');await b.close();

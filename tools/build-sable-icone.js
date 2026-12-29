#!/usr/bin/env node
/* Icône de Sable chill (choisie par Élise le 29/12/2026) : un tableau du jeu s'effrite en sable dans deux blocs. Dessinée en SVG, sans génération d'image.
   Usage : node tools/build-sable-icone.js   (il faut Playwright)  ->  icons/sable-chill-{180,192,512,mask-512}.png
   Le tableau du fond est tools/sable-icone-palmier.jpg (le dessin « Palmier » du jeu, en grand).
   La version « mask » serre les blocs au centre : Android peut la découper en rond. Après un changement, monter le ?v= des icônes
   (jeux/sable.html, jeux/sable-chill.webmanifest), sinon l'appli installée peut garder l'ancienne. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), RAC = path.join(__dirname, '..');
const IMAGE = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'sable-icone-palmier.jpg')).toString('base64');
let s = 7;
const R=()=>(s=(s*16807)%2147483647)/2147483647;
const DEFS=`<filter id="gr" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.6 0 0 0 -.72"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="gd" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .05  0 0 0 0 .25  1.6 0 0 0 -.78"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="om" filterUnits="userSpaceOnUse" x="-60" y="-60" width="632" height="632"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#1b0b3a" flood-opacity=".45"/></filter>`;
const lg=(id,...c)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x,i)=>`<stop offset="${i/(c.length-1)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
const sable=(d,f)=>`<path d="${d}" fill="${f}"/><path d="${d}" fill="#fff" filter="url(#gr)" opacity=".55"/><path d="${d}" fill="#000" filter="url(#gd)" opacity=".4"/>`;
const visage=(x,y,k,o='#3a1550',ouvert)=>`<g transform="translate(${x} ${y}) scale(${k})" stroke-linecap="round" fill="none" stroke="${o}" stroke-width="9"><ellipse cx="-62" cy="26" rx="17" ry="11" fill="#ff5f8f" opacity=".55" stroke="none"/><ellipse cx="62" cy="26" rx="17" ry="11" fill="#ff5f8f" opacity=".55" stroke="none"/><path d="M-56 0q14 ${ouvert?-18:16} 28 0M28 0q14 ${ouvert?-18:16} 28 0"/>${ouvert?`<path d="M-17 14h34q-2 25-17 25t-17-25z" fill="${o}" stroke-linejoin="round"/><path d="M-7 33q7-6 14 0" stroke="#ff7a9a" stroke-width="7"/>`:`<path d="M-11 15q11 12 22 0"/>`}</g>`;
const grains=(n,x,w,y0,y1,c,r0=3,r1=7)=>{let o='';for(let i=0;i<n;i++){const u=(R()+R()+R())/3-.5;o+=`<circle cx="${(x+u*w).toFixed(1)}" cy="${(y0+R()*(y1-y0)).toFixed(1)}" r="${(r0+R()*(r1-r0)).toFixed(1)}" fill="${c[Math.floor(R()*c.length)]}"/>`}return o};

let nb=0;
// bloc : polygone p arrondi (trait épais), rempli de sable jusqu'à y
const bloc=(p,vide,plein,y,c='#3a1550',r=22)=>{const m='m'+nb++;const st=w=>`stroke-width="${w}" stroke-linejoin="round"`;return`<mask id="${m}" maskUnits="userSpaceOnUse" x="-60" y="-60" width="632" height="632"><path d="${p}" fill="#fff" stroke="#fff" ${st(2*r)}/></mask><g filter="url(#om)"><path d="${p}" fill="${c}" stroke="${c}" ${st(2*r+26)}/></g><path d="${p}" fill="${vide}" stroke="${vide}" ${st(2*r)}/><g mask="url(#${m})">${sable(`M-20 ${y}q70 -26 140 0t140 0t140 0t140 0V540H-20z`,plein)}</g>`};
// tableau qui s'effrite : l'image, découpée en bas par des colonnes de sable
const bord=(x0,x1,y,a)=>{let d='';for(let x=x1;x>=x0;x-=8)d+=`L${x} ${(y+Math.sin(x/38)*a+Math.sin(x/13+1)*a*.35+R()*7).toFixed(1)}`;return d};
const chute=(n,x,w,y0,y1,c)=>grains(n,x,w,y0,y1,c,3,7.5);
const OR=['#ff8a4c','#ffc23d','#ffe09a','#ff6f4a'],TU=['#2fc6c0','#8ff0e6','#159a9c'];
const icone=mask=>{s=7;return`<defs>${lg('f','#1d1147','#3c2183')}<clipPath id="t"><path d="M0 0H512V270${bord(0,512,262,26)}L0 0z"/></clipPath></defs><rect width="512" height="512" fill="url(#f)"/>
 <image href="${IMAGE}" x="-30" y="-136" width="572" height="572" clip-path="url(#t)"/>
 <g${mask?' transform="translate(256 240) scale(.69) translate(-256 -240)"':''}>${chute(170,150,330,235,330,OR)}${chute(150,370,300,235,340,TU)}
 ${bloc('M62 330H212V450H62z','#ffd9b8','#ff9a3d',362)}${bloc('M292 330H450V450H362V400H292z','#c9f5f0','#2fc6c0',372)}
 <path d="M59 348q1-15 16-18M289 346q1-13 14-16" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/>${visage(137,392,1.05,'#3a1550',1)}${visage(374,366,.92)}</g>`};
(async()=>{const n=await chromium.launch();
 for(const [nom,t,m] of [['180',180],['192',192],['512',512],['mask-512',512,1]]){const p=await n.newPage({viewport:{width:512,height:512},deviceScaleFactor:t/512});
  await p.setContent(`<style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs>${DEFS}</defs>${icone(m)}</svg>`);
  await p.screenshot({path:path.join(RAC,'icons',`sable-chill-${nom}.png`)})}
 await n.close()})();

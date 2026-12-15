import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import * as logos from 'simple-icons';
import subsetFont from 'subset-font';
import { portrait } from './portrait.mjs';
import { sample, shares, streaks } from './metrics.mjs';
import { makePreview } from './preview.mjs';

const here = path => new URL(path, import.meta.url);
const json = async file => JSON.parse(await readFile(here(file)));
const cfg = await json('config.json');
const stats = existsSync(here('data/github.json')) ? await json('data/github.json') : sample();
if (stats.username && stats.username !== cfg.username) throw new Error('Refresh data for the configured username.');
const face = await portrait();
const font = await readFile(here('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2'));
await mkdir(here('cards/'), {recursive:true});

const palettes = {
  dark: {
    bg:'#140A0B', border:'#2E1A1C', fg:'#FBF3EC', dim:'#A98F8B', tile:'#211113',
    squares:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'],
    ink:['#24100F','#5A0D12','#821016','#AC141A','#D71B21','#F03840','#FF5A5E','#FF9892'],
    chart:['#FF5A5E','#FFB2A6','#DB2939','#B77783','#F58B58','#79424A']
  },
  light: {
    bg:'#FBF3EC', border:'#EAD3CC', fg:'#1E0B0C', dim:'#7A5E5A', tile:'#F6E9E2',
    squares:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'],
    ink:['#F1E2DD','#80080E','#A40A11','#CA1019','#E82D32','#F46660','#FA9285','#F7C6BF'],
    chart:['#DC181F','#F99D91','#900C18','#AC637E','#DC643A','#C8A69E']
  }
};
let t, s, dark;
const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt = n => n.toLocaleString('en-US');
const rect = (x,y,w,h,fill,r=3,attr='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${attr}/>`;
const sq = (x,y,size,color,r=3) => rect(x,y,size,size,color,r);
const label = (x,y,str,size=25,fill=t.fg,anchor='start') =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${fill}">${esc(str)}</text>`;
const anim = (style,delay,body) => `<g class="${style}" style="--d:${Math.round(delay)}ms">${body}</g>`;
const outline = () => ` stroke="${t.border}" stroke-width="2"`;
const series = (length,callback) => Array.from({length},(_,i) => callback(i)).join('');
const heading = (name,meta='',width=1280,data=false) =>
  sq(38,35,17,s[3],4)+label(71,53,name,30)+
  label(width-38,52,stats.sample && data ? 'Sample data' : meta,22,t.dim,'end');
const glyphs = {
  Globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M2.5 12h19"/>',
  Mail:'<rect x="1.5" y="4" width="21" height="16" rx="3"/><path d="M2.5 6l9.5 7 9.5-7"/>',
  Linkedin:'<rect x="2" y="2" height="20" width="20" rx="3"/><path stroke-width="2.35" d="M7 10.5v7m0-11v.2m4.5 3.8v7m0-4.1c0-4.1 6-4.4 6 0v4.1"/>',
  Arrow:'<path d="M5 19L19 5M5 5h14v14"/>',
  Pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  Code:'<path d="M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18"/>'
};
function icon(key,x,y,size,color) {
  const logo = logos['si'+key];
  const content = logo ? `<path d="${logo.path}" fill="${color}"/>`
    : `<g fill="none" stroke="${color}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${glyphs[key] ?? glyphs.Code}</g>`;
  return `<g transform="translate(${x} ${y}) scale(${size/24})">${content}</g>`;
}

const motion = `
.noise{opacity:0}
@media (prefers-reduced-motion:no-preference) {
  .pop,.line,.flip,.rise,.draw,.shine,.light,.streak,.noise {
    animation:pop 12s cubic-bezier(.26,.65,.32,1) var(--d,0ms) infinite both;
    transform-box:fill-box;transform-origin:center
  }
  .line{animation-name:line}
  .flip{animation-name:flip}
  .rise{animation-name:rise}
  .draw{animation-name:draw;transform-origin:top}
  .shine{animation-name:shine}
  .light{animation-name:light}
  .streak{animation-name:streak}
  .noise{animation-name:noise}
}
@keyframes pop {0%,89%,100%{opacity:0;transform:scale(.23)}2.7%,85%{opacity:1;transform:scale(1)}}
@keyframes line {0%,90%,100%{opacity:0;transform:translateY(7px)}3%,85%{opacity:1;transform:translateY(0)}}
@keyframes flip {0%,90%,100%{opacity:0;transform:scaleX(0)}3.5%,85%{opacity:1;transform:scaleX(1)}}
@keyframes rise {0%,89%,100%{opacity:0;transform:translateY(-28px)}2.8%,85%{opacity:1;transform:translateY(0)}}
@keyframes draw {0%,89%,100%{transform:scaleY(0)}2%,85%{transform:scaleY(1)}}
@keyframes light {0%,88%,100%{opacity:0;transform:scale(.65)}2%,84%{opacity:1;transform:scale(1)}}
@keyframes shine {0%,8%,14%,100%{opacity:0}10%{opacity:.68}}
@keyframes noise {0%,85%,100%{opacity:1}2%,81%{opacity:0}}
@keyframes streak {0%,14%,89%,100%{opacity:0}16%{opacity:1;transform:scale(1.16)}18%,85%{opacity:1;transform:scale(1)}}`;
const cards = [];
const fontCache = new Map();
async function save(id,width,height,alt,art,url=null) {
  const chars = [...new Set([...art.matchAll(/<text [^>]+>(.*?)<\/text>/g)]
    .map(m => m[1].replaceAll('&amp;','&').replaceAll('&gt;','>').replaceAll('&lt;','<')).join(''))].sort().join('');
  if (!fontCache.has(chars)) {
    const bytes = await subsetFont(font,chars,{targetFormat:'woff2',keepFeatures:[],noHinting:true});
    fontCache.set(chars,bytes.toString('base64'));
  }
  const css = `@font-face{font-family:JB;src:url(data:font/woff2;base64,${fontCache.get(chars)}) format("woff2");font-weight:600}
text{font-family:JB,"Courier New",monospace;font-weight:600;font-variant-ligatures:none}${motion}`;
  const image = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
<title>${esc(alt)}</title>
<style>${css}</style>
${rect(1,1,width-2,height-2,t.bg,Math.min(24,Math.round(height/5)),outline())}
${art}
</svg>\n`;
  const mode = dark ? 'dark' : 'light';
  await writeFile(here(`cards/${id}-${mode}.svg`),image);
  if (dark) cards.push({id,width,height,alt,url});
}

// Each row of the 5 by 7 alphabet is a five-bit mask.
const alphabet = {
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
  J:[7,2,2,2,18,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31]
};
function banner() {
  const bands = Array(80).fill('');
  for (const [y,row] of face.entries()) for (let x=0;x<40;x++) {
    bands[x+y] += sq(32+9*x,31+9*y,8,t.ink[row[x]],1.65);
  }
  let art = bands.map((group,i) => anim('pop',i*13,group)).join('');
  const letters = [...cfg.displayName.toUpperCase()].slice(0,8);
  const columns = Math.max(37,6*letters.length+1);
  const pitch = Math.min(21,Math.floor(806/columns));
  const pad = Math.floor((columns-letters.length*6+1)/2);
  const left = 837-(columns*pitch-3)/2;
  const top = 184-5*pitch;
  const seed = i => Math.abs(Math.sin(i*174.1+547.1)*14352.57)%1;
  for (let x=0;x<columns;x++) {
    let noise='', lit='', glow='';
    const char = letters[Math.floor((x-pad)/6)]?.normalize('NFD') ?? '';
    const col = (x-pad)%6;
    for (let y=0;y<10;y++) {
      let row = alphabet[char[0]]?.[y-2] ?? 0;
      if (char.includes('\u0301') && y===0) row=2;
      if (char.includes('\u0301') && y===1) row=4;
      const pixel = c => sq(left+x*pitch,top+y*pitch,pitch-3,c,3.8);
      art += pixel(s[0]);
      const value=seed(100*x+y);
      if (value>.59) noise+=pixel(s[value>.956 ? 3 : value>.84 ? 2 : 1]);
      if (col>=0 && col<5 && (row & (16>>col))) {
        lit += pixel(dark ? '#F8333D' : s[3]);
        glow += pixel(dark ? '#FFAEA0' : '#FF726B');
      }
    }
    const delay = 420+x*33;
    art+= anim('noise',delay,noise)+anim('light',delay,lit)+`<g opacity="0" class="shine" style="--d:${delay}ms">${glow}</g>`;
  }
  art+=label(left,54,cfg.name,29)+label(2*837-left,54,'@'+cfg.username,25,t.dim,'end');
  art+=anim('line',870,label(left,336,cfg.role,33));
  art+=anim('line',1030,icon('Pin',left-2,362,26,s[dark?4:3])+label(left+38,384,cfg.location+'  ·  from '+cfg.origin,24,t.dim));
  return save('header',1280,420,`${cfg.name} (@${cfg.username}) — ${cfg.role}. ${cfg.location}, from ${cfg.origin}.`,art);
}

function about() {
  let art = heading('about','git log --graph');
  cfg.about.forEach(({message,date},i) => {
    const y = 110+i*52;
    const hash = createHash('sha1').update(message).digest('hex').slice(0,7);
    if (i) art+=anim('draw',i*180-80,rect(50,y-52,4,52,s[3],0));
    const marker = i ? sq(44,y-8,16,s[3],4) : sq(41,y-11,22,s[3],5)+sq(46,y-6,12,t.bg,2);
    const head = i ? '' : label(226,y+8,'(HEAD → main)',22,s[dark ? 4:3]);
    const start = i ? 226 : 417;
    const size = Math.min(23, Math.floor((1092-start)/(message.length*.602)));
    art+=anim('line',i*180,marker+label(93,y+8,hash,23,t.dim)+head+label(start,y+8,message,size)+label(1240,y+8,date,22,t.dim,'end'));
  });
  return save('about',1280,103+cfg.about.length*52,'About me. '+cfg.about.map(c=>c.date+' — '+c.message).join('. ')+'.',art);
}
function stack() {
  let art = heading('stack','ls ./tools');
  const override = dark ? {Cplusplus:'#609FEC',Llvm:'#AACBE6',Rust:'#FFC599',Cmake:'#5CA9E2',Python:'#5EAAE9',Gnubash:'#72C97E',Postgresql:'#7CB0D9',Php:'#9E9FE3'}
    : {C:'#566482',Rust:'#673D2E',React:'#087F9C',Tauri:'#09859D',Linux:'#AD7900',Nodedotjs:'#377C22'};
  cfg.stack.forEach(([name,key],i)=>{
    const x=38+(i%8)*152, y=85+Math.floor(i/8)*152;
    const color=override[key] ?? (logos['si'+key] ? '#'+logos['si'+key].hex : t.fg);
    const tile=rect(x,y,140,140,t.tile,16,outline())+icon(key,x+42,y+23,56,color)
      +label(x+70,y+114,name,Math.min(21,Math.floor(210/name.length)),t.fg,'middle');
    art+=anim('flip',i*75,tile);
  });
  return save('stack',1280,111+Math.ceil(cfg.stack.length/8)*152,'Tools and languages — '+cfg.stack.map(([name])=>name).join(', ')+'.',art);
}

const dataLabel = stats.sample ? 'Sample data. ' : '';
function totals() {
  const values = [['commits',stats.commits],['PRs',stats.prs],['issues',stats.issues],['stars',stats.stars],['repos',stats.repos]];
  let art = heading('stats','GitHub',630,true);
  const max = Math.max(...values.map(([,v])=>v),1);
  values.forEach(([key,value],i) => {
    const x = 89+i*113;
    const n = Math.ceil(10*Math.log1p(value)/Math.log1p(max));
    for (let j=0;j<10;j++) {
      const blocks = color => series(3,k=>sq(x-28+k*20,296-20*j,17,color,3));
      art+=blocks(s[0]);
      if (j<n) art+=anim('rise',i*115+j*82,blocks(s[j===n-1 ? (dark?4:3) : (j<n*0.36 ? 1 : j<n*.70 ? 2 : 3)]));
    }
    const barTop = 296-(n-1)*20;
    art+=anim('line',i*115+n*82,label(x,barTop-13,fmt(value),value>=10000?22:27,t.fg,'middle'));
    art+=label(x,350,key,22,t.fg,'middle');
  });
  art+=label(315,397,'Past year  /  stars & repos all time',20,t.dim,'middle');
  return save('stats',630,430,dataLabel+'Past year — '+values.slice(0,3).map(([k,v])=>`${v} ${k}`).join(', ')+`. ${stats.stars} stars on original projects, ${stats.repos} public repositories.`,art);
}
function lang() {
  const parts = shares(stats.languages);
  let art = heading('languages','by code size',630,true);
  let ix=0;
  parts.forEach(({name,percent},j)=>{
    const y = 124+48*j;
    const color=t.chart[j];
    for (let n=0;n<percent;n++,ix++) {
      const x=38+ix%10*27, top=97+Math.floor(ix/10)*27;
      art+=sq(x,top,23,s[0],5)+anim('pop',ix*14,sq(x,top,23,color,5));
    }
    art+=anim('line',j*160,sq(340,y-15,16,color,4)+label(369,y,name,Math.min(22,Math.floor(260/name.length)))+label(594,y,percent+'%',22,t.dim,'end'));
  });
  if (!parts.length) art+=label(315,235,'No language data yet',24,t.dim,'middle');
  else art+=label(38,400,'1 square = 1% of code in original repos',20,t.dim);
  return save('languages',630,430,dataLabel+'Language share by bytes, excluding forks and profile files. '+parts.map(p=>p.name+' '+p.percent+'%').join(', ')+'.',art);
}
const monthDay = date => new Date(date).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const shortDate = date => monthDay(date)+', '+date.slice(0,4);
function calendar() {
  const d=stats.days, { total, current, now, best, start, end }=streaks(d);
  const period = `${shortDate(d[0].date)} – ${shortDate(d.at(-1).date)}`;
  const span = (a,b) => b<a ? 'No active days' : a===b ? monthDay(d[b].date) : `${monthDay(d[a].date)} – ${monthDay(d[b].date)}`;
  const count = v => `${fmt(v)} ${v===1?'day':'days'}`;
  let art=heading('streak',period,1280,true);
  const offset=new Date(d[0].date).getUTCDay();
  const columns=Math.ceil((d.length+offset)/7);
  const step=Math.min(16,Math.floor(866/columns));
  const nonzero=d.map(day=>day.count).filter(Boolean).sort((a,b)=>a-b);
  const thresholds=[.25,.5,.75].map(p=>nonzero[Math.floor(nonzero.length*p)]);
  let lastLabel = -4;
  d.forEach(({date,count},i)=>{
    const col=Math.floor((i+offset)/7),row=(i+offset)%7;
    const x=40+col*step, y=143+row*step;
    if (date.endsWith('-01') && col-lastLabel>=3 && col<columns-1) {
      art+=label(x,121,monthDay(date).split(' ')[0],19,t.dim);
      lastLabel=col;
    }
    const level=count ? 1+thresholds.filter(n=>count>n).length : 0;
    const color = (i>=start && i<=end) ? s[Math.min(2,level)] : s[level];
    art+=anim('pop',col*18+row*19,sq(x,y,step-3,color,2.5));
    if (i>=start && i<=end) {
      const fill=dark ? '#FFBCAD' : '#450510';
      art+=anim('streak',(i-start)*Math.min(110,1650/best),sq(x,y,step-3,fill,2.5));
    }
  });
  art+=sq(40,297,15,dark?'#FFBCAD':'#450510',3)+label(68,312,'Longest streak',21,t.dim);
  art+=label(641,312,'Less',20,t.dim,'end')+series(5,i=>sq(658+i*24,295,18,s[i],4))+label(791,312,'More',20,t.dim);
  art+=rect(916,92,2,225,t.border,1);
  const metrics=[
    [fmt(total),'contributions'],
    [count(current), 'current · '+span(now-current+1,now)],
    [count(best), 'best · '+span(start,end)]
  ];
  metrics.forEach(([number,description],i)=>{
    const y=114+82*i;
    art+=anim('line',i*285,label(955,y,number,33,i===2?s[dark?4:3]:t.fg)
      +label(955,y+31,description,Math.min(20,Math.floor(470/description.length)),t.dim));
  });
  return save('streak',1280,359,dataLabel+`${period}. ${fmt(total)} contributions. Current streak ${count(current)}. Longest streak ${count(best)} (${span(start,end)}).`,art);
}

function project(p,i) {
  const position='0'+(i+1);
  let art=label(37,61,position,24,s[dark?4:3])+label(91,63,p.name,34)+icon('Arrow',562,34,32,t.dim);
  const lines=[''];
  for (const word of p.description.split(' ')) {
    if ((lines.at(-1)+' '+word).trim().length>39) lines.push(word);
    else lines[lines.length-1]=(lines.at(-1)+' '+word).trim();
  }
  lines.forEach((line,j)=>{art+=anim('line',120+i*80+j*140,label(37,116+33*j,line,23,t.fg))});
  art+=`<circle cx="47" cy="224" r="8" fill="${p.color}"/>`+label(69,232,p.language,22,t.dim);
  let right=592;
  for (const [j,tag] of [...p.tags].reverse().entries()) {
    const w=30+tag.length*12;
    right-=w;
    art+=anim('pop',630-j*140+i*65,rect(right,204,w,40,t.tile,10,outline())+label(right+w/2,231,tag,20,t.dim,'middle'));
    right-=12;
  }
  return save('project-'+position,630,278,`${p.name} — ${p.description} ${p.language}, ${p.tags.join(', ')}.`,art,
    p.url ?? `https://github.com/${cfg.username}/${p.repo}`);
}
function contact(link,i) {
  const x = Math.round((295-(link.name.length*16+50))/2);
  const art=anim('flip',135*i,icon(link.icon,x,30,34,s[dark?4:3])+label(x+50,57,link.name,27));
  return save('link-'+link.name.toLowerCase(),295,94,link.name+(link.url.startsWith('mailto:')?' '+link.url.slice(7):''),art,link.url);
}
function footer() {
  let art=label(37,69,'$',26,s[dark?4:3])+label(71,69,'git push origin main',25);
  for (let i=0;i<24;i++) {
    const x=418+i*20;
    art+=sq(x,49,16,s[0],3)+anim('pop',i*53,sq(x,49,16,s[1+Math.floor(i/6)],3));
  }
  art+=anim('line',1440,label(1243,69,'Everything up-to-date',24,t.fg,'end'));
  return save('footer',1280,116,'git push origin main — Everything up-to-date',art);
}
for (const mode of ['dark','light']) {
  t=palettes[mode]; s=t.squares; dark=mode==='dark';
  await banner(); await about(); await stack(); await totals(); await lang(); await calendar();
  await save('projects',1280,88,'Selected projects',anim('line',0,heading('projects','git remote -v')));
  for (const [i,p] of cfg.projects.entries()) await project(p,i);
  for (const [i,link] of cfg.links.entries()) await contact(link,i);
  await footer();
}
function picture({id,width,alt,url}) {
  const pct=width===1280?100:width===630?49:23;
  const html=`<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${id}-dark.svg"><img src="./profile/cards/${id}-light.svg" width="${pct}%" alt="${esc(alt)}"></picture>`;
  return url ? `<a href="${esc(url)}">${html}</a>` : html;
}
const layout = [[0],[1],[2],[3,4],[5],[6],[7,8],[9,10],[11,12,13,14],[15]];
const rows = layout.map(row=>row.map(index=>cards[index]));
const readme = rows.map(row=>`<p align="center">\n  ${row.map(picture).join('\n  ')}\n</p>`).join('\n\n');
await writeFile(here('../README.md'),readme+'\n');
await makePreview(rows,cfg.username);
console.log(`Rendered ${cards.length*2} cards, README.md and preview.html (${stats.sample?'sample':'GitHub'} data).`);

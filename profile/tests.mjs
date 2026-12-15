import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import sharp from 'sharp';
import { shares, streaks, publicDays, dayMs, dateOf } from './metrics.mjs';

const loc = file=>new URL(file,import.meta.url);
const read = file=>readFile(loc(file),'utf8');

test('contribution runs include both endpoints and allow one unfinished day', () => {
  const count = v => streaks(v.map((count,i) => ({count,date:dateOf(i*dayMs)})));
  assert.deepEqual(count([0,5,4,0,2,1,1,0]),{total:13,current:3,now:6,best:3,start:4,end:6});
  assert.equal(count([0,0,1,0,0]).current,0);
  assert.equal(count([1,1,1,0,1]).best,3);
  assert.equal(count([0,0,0]).best,0);
  assert.throws(()=>streaks([{date:'2026-03-01',count:1},{date:'2026-03-03',count:0}]));
});
test('visitor calendar needs the whole year and a matching visible total', () => {
  const page = '365 contributions in the last year'+Array.from({length:365},(_,i)=>
    `<td id="contribution-day-${i}" data-date="${dateOf(i*dayMs)}"></td><tool-tip for="contribution-day-${i}">1 contribution on date</tool-tip>`).reverse().join('');
  assert.equal(publicDays(page)[0].date,dateOf(0));
  assert.throws(()=>publicDays(page.replace('365 contributions','364 contributions')));
  assert.throws(()=>publicDays('unavailable'));
});
test('language allocations cover exactly 100 squares, even with rounding',()=>{
  for (const data of [{C:1,Python:1,Rust:1},{C:3000,JS:7},{A:1,B:2,C:4,D:4,E:3,F:1,G:42}]) {
    const parts=shares(data);
    assert.ok(parts.length<=6);
    assert.equal(parts.reduce((sum,p)=>sum+p.percent,0),100);
  }
  assert.deepEqual(shares({}),[]);
});
test('portrait is a 40 by 40 grid of seven shades plus background',async()=>{
  const grid=JSON.parse(await read('portrait.json'));
  assert.equal(grid.length,40);
  assert.ok(grid.every(row=>/^[0-7]{40}$/.test(row)));
});
test('each README image has two local, standalone, renderable theme variants',async()=>{
  const md=await read('../README.md');
  const files=(await readdir(loc('cards/'))).filter(x=>x.endsWith('.svg'));
  assert.equal(files.length,32);
  assert.equal((md.match(/<picture>/g)||[]).length,16);
  assert.equal((md.match(/<a href=/g)||[]).length,8);
  assert.equal((md.match(/alt="[^"]+"/g)||[]).length,16);
  for (const name of files) {
    assert.ok(md.includes('./profile/cards/'+name),name);
    const xml=await read('cards/'+name);
    assert.match(xml,/data:font\/woff2;base64,/);
    assert.match(xml,/prefers-reduced-motion:no-preference/);
    assert.doesNotMatch(xml,/<script|<foreignObject|href=|url\(https?:/i);
    const info=await sharp(Buffer.from(xml)).metadata();
    assert.equal(info.format,'svg');
    assert.ok(info.width>0 && info.height>0);
    assert.ok(!xml.includes('NaN') && !xml.includes('undefined'));
  }
});

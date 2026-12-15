import { readFile,writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const page = new URL('../preview.html', import.meta.url);

export async function makePreview(rows,username) {
  const img = async (id,mode) => 'data:image/svg+xml;base64,'+(await readFile(new URL(`cards/${id}-${mode}.svg`, import.meta.url))).toString('base64');
  const escape = s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const blocks = [];
  for (const row of rows) {
    const pictures=[];
    for (const {id,width,height,url,alt} of row) {
      const pair = `<img class="dark" width="${width}" height="${height}" alt="${escape(alt)}" src="${await img(id,'dark')}"><img class="light" width="${width}" height="${height}" alt="${escape(alt)}" src="${await img(id,'light')}">`;
      pictures.push(url?`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${pair}</a>`:`<div>${pair}</div>`);
    }
    blocks.push(`<section class="n${row.length}">${pictures.join('')}</section>`);
  }
  const doc=`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(username)} · README preview</title>
<style>
*{box-sizing:border-box}body{--paper:#0d1117;--text:#e6edf3;--line:#30363d;--sub:#9198a1;--pill:#212830;margin:0;background:var(--paper);color:var(--text);font:14px system-ui,sans-serif}
body:has(#light:checked){--paper:white;--text:#1f2328;--line:#d1d9e0;--sub:#59636e;--pill:#eaeef2}
main{width:min(932px,100%);margin:28px auto 60px;padding:0 24px}
header{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;gap:12px}
h1{font:500 14px ui-monospace,Consolas,monospace;margin:0}h1 span{color:var(--sub)}
nav{display:flex;gap:3px;padding:3px;border:1px solid var(--line);border-radius:8px}
label{cursor:pointer;padding:6px 14px;color:var(--sub);border-radius:5px;font-weight:600;font-size:13px}
label:has(:checked){background:var(--pill);color:var(--text)}label:has(:focus-visible),a:focus-visible{outline:2px solid #4587ec;outline-offset:2px}
input{position:absolute;opacity:0;width:1px;height:1px}
article{border:1px solid var(--line);padding:22px;border-radius:8px;display:grid;gap:12px}
section{display:flex;justify-content:space-between;align-items:flex-start}section>*{width:100%;display:block}
.n2>*{width:49%}.n4>*{width:23%}img{width:100%;height:auto;display:block}
.light,body:has(#light:checked) .dark{display:none}body:has(#light:checked) .light{display:block}
@media(max-width:620px){main{margin:12px auto;padding:0 8px}article{padding:5px;gap:6px}label{padding:5px 9px}h1{font-size:12px}.n2,.n4{flex-wrap:wrap;row-gap:6px}.n2>*{width:100%}.n4>*{width:49%}}
</style>
<main><header><h1>${escape(username)} <span>/</span> README.md</h1>
<nav aria-label="Theme"><label><input id="dark" type="radio" name="theme" checked>Dark</label><label><input id="light" type="radio" name="theme">Light</label></nav></header>
<article>${blocks.join('\n')}</article></main></html>`;
  await writeFile(page,doc);
}

if (pathToFileURL(process.argv[1]).href===import.meta.url) {
  const port=Number(process.env.PORT ?? 4177);
  const local=createServer(async (req,res)=>{
    if (!['/','/preview.html'].includes(req.url)) return res.writeHead(404).end();
    try {
      const body=await readFile(page);
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
      res.end(body);
    } catch { res.writeHead(503).end('Run npm run build to create the preview.'); }
  });
  local.listen(port,'127.0.0.1',()=>console.log(`Preview at http://127.0.0.1:${port}/`));
}

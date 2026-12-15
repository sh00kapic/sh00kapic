import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';

// The generated grid is enough for CI. Keep the high-resolution original local.
const gridFile = new URL('portrait.json', import.meta.url);
const portraitPath = ext => new URL('avatar.' + ext, import.meta.url);
const head = [
  [0,320,453],[9,305,470],[25,292,497],[45,267,513],[67,254,524],
  [92,237,530],[117,233,530],[145,244,523],[173,256,519],[202,276,525],
  [224,275,525],[254,285,515],[278,300,509],[279,313,509],[306,325,498],
  [330,328,492],[349,309,509],[378,280,541],[400,236,591],[431,171,683]
];

function inside(x, y) {
  const idx = head.findIndex(p => p[0] > y);
  const a = head[idx-1], b = head[idx];
  const t = (y-a[0])/(b[0]-a[0]);
  return x >= a[1]*(1-t)+b[1]*t && x <= a[2]*(1-t)+b[2]*t;
}

export async function portrait() {
  const input = ['jpg', 'png', 'webp'].map(portraitPath).find(existsSync);
  if (!input) return JSON.parse(await readFile(gridFile));
  const image = sharp(await readFile(input)).autoOrient();
  const { width, height } = await image.metadata();
  const custom = width === 800 && height === 800 && process.argv.includes('--original-crop');
  if (custom) image.extract({ left: 181, top: 0, width: 430, height: 430 });
  const pixels = await image.resize(40,40,{fit:'cover',position:'centre'})
    .flatten({ background: 'white' }).greyscale().sharpen({sigma:0.65,m1:1.2,m2:1.8}).raw().toBuffer();
  const rows = Array.from({length:40}, (_,y) => Array.from({length:40}, (_,x) => {
    const value = pixels[y*40+x];
    if (custom ? !inside(181+(x+0.5)*10.75,(y+0.5)*10.75) : value > 242) return 0;
    return 1 + [28, 62, 95, 128, 163, 205].filter(cut => value > cut).length;
  }).join(''));
  await writeFile(gridFile, JSON.stringify(rows, null, 2) + '\n');
  return rows;
}

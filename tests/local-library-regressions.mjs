// 本機圖庫的對照規則：編號與角度對錯了，網頁不會報錯，只會安靜地顯示別張圖或連回網路，所以在這裡擋。
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { imageKey, libraryRoot, openLibrary } from '../scripts/local-library.mjs';

const root = await fs.mkdtemp(path.join(os.tmpdir(),'posewear-library-'));
const put = async (...parts) => {
  const file = path.join(root,...parts);
  await fs.mkdir(path.dirname(file),{recursive:true});
  await fs.writeFile(file,'x');
  return file;
};
try {
  const pose = await put('ギア_anhao版','姿勢','全身標準','站姿','P001_測試_正面.png');
  const costume = await put('ギア_anhao版','服裝','春季穿搭','SPR-0001_白襯衫.webp');
  await fs.writeFile(path.join(root,'ギア_anhao版','原始編號對照.csv'),'\uFEFF原始編號,這一包的路徑,anhao 版的路徑\r\n'
    +'full_single_P001_front,姿勢/全身標準/站姿/P001_測試_正面.png,img/a.png\r\n'
    +'SPR-0001,服裝/春季穿搭/SPR-0001_白襯衫.webp,img/b.webp\r\n');
  const depth = await put('深度圖_自算','姿勢','全身標準','站姿','P001_測試_正面.png');
  const scene = await put('Shisei_CC0','場景','室內','E001_現代客廳（白天）_俯視.webp');
  const pose2d = await put('CharaDB','二次元姿勢','坐姿','P002_座る.jpg');
  await put('CharaDB','二次元姿勢_線稿','坐姿','P002_座る.jpg');
  const hair = await put('CharaDB','髮型與眼睛','髮型','H001-black_長髮_黑髮.jpg');
  const original = await put('原圖補件','服裝','SPR-0001.png');
  const anime = await put('原圖補件','動漫服裝','AUT-0007.png');
  const portrait = await put('原圖補件','人像','ai-face-f71f980dde3.png');
  const styling = await put('原圖補件','人像','ai-styling-ffd50b11c15 (1).png');
  const library = await openLibrary(root,50);

  for (const url of ['p/t/full_single_P001_front.webp','p/i/full_single_P001_front.webp','o/p/full_single_P001_front.png']) assert.equal(library.find(url),pose);
  assert.equal(library.find('d/img/full_single_P001_front.png'),depth);
  assert.equal(library.find('s/t/E001_above.webp'),scene);
  assert.equal(library.find('s/t/E001_eye.webp'),undefined,'沒有的角度不能拿別的角度頂替');
  assert.equal(library.find('x/charadb/img/H001-black.jpg'),hair);
  assert.equal(library.find('x/charadb/img/H001.jpg'),undefined,'沒有的髮色不能拿別的髮色頂替');
  assert.equal(library.find('x/charadb/img/P002.jpg'),pose2d,'線稿不能蓋掉同編號的姿勢圖');
  console.log('PASS 編號與角度各自對到正確的檔，缺的不頂替');

  assert.equal(library.find('c/t/SPR-0001.webp'),costume);
  assert.equal(library.find('o/c/SPR-0001.png'),original);
  assert.equal(library.find('a/t/AUT-0007.webp'),anime);
  assert.equal(library.find('o/r/f71f980dde3.png'),portrait);
  assert.equal(library.find('o/r/ffd50b11c15.png'),styling);
  const later = await put('原圖補件','動漫服裝','WIN-0009.png');
  await new Promise(resolve => setTimeout(resolve,400));
  assert.equal(library.find('a/t/WIN-0009.webp'),later,'開著的時候補進來的圖也要看得到');
  console.log('PASS 補進來的 PNG 原圖只用在看原圖，沒有的項目直接補上');

  assert.equal(imageKey('../secret.png'),null);
  assert.equal(library.find('p/t/../../secret.png'),undefined);
  assert.equal(await libraryRoot({POSEWEAR_LIBRARY:'off'}),'');
  console.log('PASS 路徑跳不出圖庫，off 可以關掉本機圖庫');
} finally {
  await fs.rm(root,{recursive:true,force:true});
}

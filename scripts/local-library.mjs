// 本機圖庫：把 posewear 的圖片路徑對到我們自己資料夾裡的檔。
// 圖庫位置讀環境變數 POSEWEAR_LIBRARY，沒有就讀 repo 根目錄的 library.local.json（不進版控，每台電腦各寫各的）：
//   { "library": "D:/某處/參考圖庫" }
// 對照只看檔名開頭的編號與結尾的角度，不看圖的內容；編號對、圖放錯，這裡看不出來。
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const configFile = fileURLToPath(new URL('../library.local.json', import.meta.url));
const angles = {'正面':'front','斜側':'diag','側面':'side','背面':'back','俯視':'above','仰視':'below','平視':'eye'};
const image = /\.(?:webp|png|jpe?g)$/i;
// Shisei 每一類對應的 posewear 路徑代號
const shisei = {'服裝':'y','服裝_18+':'y','場景':'s','光影':'l','道具':'t','家具':'f'};
const giaKinds = {'姿勢':'p','姿勢_18+':'p','服裝':'c','服裝_18+':'c','人像':'r'};
// 自己從原站一張一張存的 PNG 放這裡，檔名開頭是編號就認得
const extras = {'服裝':'c','人像':'r','動漫服裝':'a','表情':'e'};

export async function libraryRoot(env) {
  if (env.POSEWEAR_LIBRARY === 'off') return '';
  if (env.POSEWEAR_LIBRARY) return env.POSEWEAR_LIBRARY;
  try { return JSON.parse(await fs.readFile(configFile,'utf8')).library || ''; }
  catch (error) { if (error.code === 'ENOENT') return ''; throw error; }
}

// 路徑 → 索引鍵。t（縮圖）、m（中圖）、i（大圖）、o（原圖）指的是同一張圖的不同大小。
export function imageKey(url) {
  let match = url.match(/^(o\/)?([pcareysltf])\/(?:[tmi]\/)?([^/]+)\.\w+$/);
  if (match) return {key:match[2]+'/'+match[3], original:!!match[1]};
  match = url.match(/^d\/(?:thumbs|img)\/([^/]+)\.\w+$/);
  if (match) return {key:'d/'+match[1], original:false};
  match = url.match(/^x\/charadb\/(?:thumb|img)\/([^/]+)\.\w+$/);
  return match ? {key:'x/'+match[1], original:false} : null;
}

async function walk(dir) {
  try {
    const entries = await fs.readdir(dir,{recursive:true,withFileTypes:true});
    return entries.filter(entry => entry.isFile() && image.test(entry.name)).map(entry => path.join(entry.parentPath,entry.name));
  } catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}

export async function openLibrary(root, rescanMs = 15000) {
  await fs.access(root);
  const files = new Map();
  let originals = new Map();
  const gia = path.join(root,'ギア_anhao版'), depth = path.join(root,'深度圖_自算');
  const depthFiles = new Set(await walk(depth));
  const table = (await fs.readFile(path.join(gia,'原始編號對照.csv'),'utf8')).replace(/^\uFEFF/,'').trim().split(/\r?\n/).slice(1);
  for (const line of table) {
    // 三欄都不含逗號與引號，產生對照表時的檔名清理保證了這點
    const [id,relative] = line.split(',');
    const kind = giaKinds[relative.split('/')[0]];
    if (!kind) throw new Error('原始編號對照.csv 有不認得的分類：'+relative);
    files.set(kind+'/'+id,path.join(gia,relative));
    const own = path.join(depth,relative);
    if (kind === 'p' && depthFiles.has(own)) files.set('d/'+id,own);
  }
  for (const [folder,kind] of Object.entries(shisei)) {
    for (const file of await walk(path.join(root,'Shisei_CC0',folder))) {
      const match = path.basename(file).match(/^([A-Z]\d+)_.*_([^_.]+)\.\w+$/);
      if (match && angles[match[2]]) files.set(kind+'/'+match[1]+'_'+angles[match[2]],file);
    }
  }
  for (const file of await walk(path.join(root,'CharaDB'))) {
    // 線稿跟姿勢圖同編號，posewear 用不到，跳過免得蓋掉
    if (file.includes('_線稿')) continue;
    const match = path.basename(file).match(/^([A-Z]\d+(?:-[a-z0-9]+)?)_/);
    if (match) files.set('x/'+match[1],file);
  }
  const scanExtras = async () => {
    const found = new Map();
    for (const [folder,kind] of Object.entries(extras)) {
      for (const file of await walk(path.join(root,'原圖補件',folder))) {
        // 人像站存下來的檔名是 ai-face-編號、ai-styling-編號；重複下載時瀏覽器會在後面加「 (1)」
        found.set(kind+'/'+path.parse(file).name.replace(/^ai-(?:face|styling)-/,'').split(' ')[0],file);
      }
    }
    originals = found;
  };
  await scanExtras();
  // 學長邊看邊存圖，存好重新整理網頁就要看得到，不用重開
  setInterval(() => scanExtras().catch(error => console.warn('原圖補件重掃失敗：'+error.message)),rescanMs).unref();
  const counts = {};
  for (const key of files.keys()) counts[key[0]] = (counts[key[0]] || 0) + 1;
  return {
    root, counts,
    find(url) {
      const wanted = imageKey(url);
      if (!wanted) return undefined;
      return (wanted.original && originals.get(wanted.key)) || files.get(wanted.key) || originals.get(wanted.key);
    },
  };
}

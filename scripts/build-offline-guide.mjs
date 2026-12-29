// Run after the production build. Keep SDK sources and the self-contained
// reader outside dist/ so the website only deploys the public handbook.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, sep, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const [sdkRoot, output] = process.argv.slice(2);
if (!sdkRoot || !output) throw Error('Expected the extracted kit root and a new output directory');
const root = fileURLToPath(new URL('../dist/', import.meta.url));
assert.ok(!(resolve(output) + sep).toLowerCase().startsWith(root.toLowerCase()));
const asset = (path, encoding='utf8') => readFile(join(root,'assets',path),encoding);
const hash = value => createHash('sha256').update(value).digest('hex');
const serialize = value => JSON.stringify(value).replaceAll('<','\\u003c');
const data = JSON.parse(await asset('developer-guide.json'));
const reader = await asset('developers.js');
const images = {};
for (const id of Object.keys(data.boxes)) {
  images[id] = 'data:image/webp;base64,' + await asset('slots/'+id+'.webp','base64');
}

const sums = new Set((await readFile(join(sdkRoot,'SHA256SUMS'),'utf8')).split(/\r?\n/u));
const files = {};
async function sdkFile(file) {
  const name='Rivetin-SDK/'+file;
  const bytes=await readFile(join(sdkRoot,name));
  assert.ok(sums.has(hash(bytes)+'  '+name),name);
  return bytes.toString('utf8');
}
const kit=data.kit;
assert.equal(JSON.parse(await sdkFile('frontend/package.json')).version,kit.sdk);
for(const id of ['tasks','vm','slots']){
  const dir='examples/rivetin-example-'+id+'/';
  for(const file of id==='slots'?['package.json']:['package.json','rivetin.json']){
    assert.equal(JSON.parse(await sdkFile(dir+file)).version,kit[id],dir+file);
  }
}
for(const [key,name] of Object.entries({runtime:'runtime',tower:'tower-client',update:'vm-update'})){
  const manifest=await sdkFile('backend-rust/'+name+'/Cargo.toml');
  assert.equal(/^version = "([^"]+)"/m.exec(manifest)?.[1],kit[key],name);
}
for (const [id,path] of Object.entries(data.sources)) {
  assert.match(path,/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\/[a-z0-9_.-]+$/iu);
  assert.ok(!path.includes('..'));
  files[id] = await sdkFile(path);
}
const site = await asset('styles.css');
const section = site.indexOf('/* Plugin developer guide */');
assert.ok(section > 0);
const base = site.match(/@font-face\s*\{[^}]*noto-sans-sc-subset[^}]*\}/u)?.[0];
assert.ok(base);
const fonts = await asset('fonts/fonts.css');
const local = (await asset('fonts/guide.css')).replace(/@font-face\s*\{[^}]*noto-sans-sc-variable[^}]*\}/u,'');
let css = [fonts,base,site.slice(section),local].join('\n');
for (const [match,name] of css.matchAll(/url\(["']?(?:fonts\/)?([\w-]+\.woff2)(?:\?v=\w+)?["']?\)/gu)) {
  css = css.replaceAll(match,'url(data:font/woff2;base64,'+await asset('fonts/'+name,'base64')+')');
}
assert.doesNotMatch(css,/url\((?!data:)/u);
const licenses = [];
for (const file of ['dm-mono-OFL.txt','dm-sans-OFL.txt','noto-sans-sc-OFL.txt']) licenses.push(await asset('fonts/'+file));
licenses.push(await sdkFile('LICENSE'));
const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'">
<title>Rivetin · 插件开发指南</title>
<style>
*{box-sizing:border-box} html{--header-height:60px;scroll-padding-top:80px} body{margin:0;background:#f8fafb;color:#18232e;font:16px/1.6 "DM Sans","Rivetin Sans SC","Rivetin Guide SC",sans-serif}
a{color:inherit;text-decoration:none}button{font:inherit;border:0;color:inherit;cursor:pointer;background:none}h1,h2,h3,p{margin:0}[hidden]{display:none!important}
.container{width:min(1280px,94%);margin:auto}header{position:sticky;top:0;z-index:5;background:#f8fafb;border-bottom:1px solid #dce3e8}
header .container{display:flex;align-items:center;justify-content:space-between;min-height:60px}header button{font-size:14px;padding:6px}
header button[aria-pressed=true]{color:#126d51;text-decoration:underline}footer{padding-bottom:32px;font-size:13px}footer pre{white-space:pre-wrap}
${css}
#dev-home h1{margin:38px 0 12px;font-size:clamp(30px,4vw,54px)}.dev-actions{margin:18px 0 32px;color:var(--green)}
#dev-home a:focus-visible,summary:focus-visible{outline:2px solid var(--green)}
</style></head>
<body>
<header><div class="container"><a href="#"><strong>Rivetin</strong> · ${data.version}</a><div><button data-locale="zh-CN">简体中文</button><button data-locale="en">English</button></div></div></header>
<main class="container developer">
<div id="dev-home"><h1 data-zh="插件开发指南" data-en="Plugin developer guide"></h1>
<div class="dev-actions"><a href="#start" data-zh="开始阅读" data-en="Read the guide"></a><a href="#slots" data-zh="浏览 99 个挂载点" data-en="Browse 99 UI slots"></a><a href="#environment/files" data-zh="配套文件" data-en="SDK files"></a></div><div class="dev-groups"></div></div>
<div id="dev-reader" hidden><a class="dev-back" href="#" data-zh="← 指南首页" data-en="← Guide overview"></a><div id="dev-workspace"></div></div>
</main>
<footer class="container"><details><summary data-zh="字体与 SDK 许可" data-en="Font and SDK licenses"></summary><pre>${licenses.join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre></details></footer>
<script type="application/json" id="guide-data">${serialize({...data,images,files})}</script>
<script>
function setLanguage(locale){
  const zh=locale==='zh-CN';
  document.documentElement.lang=locale;
  document.title='Rivetin · '+(zh?'插件开发指南':'Plugin developer guide');
  document.querySelectorAll('[data-zh]').forEach(el=>el.textContent=zh?el.dataset.zh:el.dataset.en);
  document.querySelectorAll('[data-locale]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.locale===locale)));
  document.dispatchEvent(new Event('site-language'));
}
document.querySelectorAll('[data-locale]').forEach(el=>el.onclick=()=>setLanguage(el.dataset.locale));
setLanguage('zh-CN');
</script><script>${reader}</script></body></html>\n`;
const name = 'rivetin-plugin-dev-guide_zh-CN_'+data.version+'.html';
await mkdir(output,{recursive:true});
await writeFile(join(output,name),html,{flag:'wx'});
await writeFile(join(output,'SHA256SUMS'),hash(html)+'  '+name+'\n',{flag:'wx'});
console.log(name,Buffer.byteLength(html),hash(html));

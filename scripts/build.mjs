import { englishEdition } from '../src/developer-en.mjs';
import { mkdir, writeFile, cp, unlink, readFile, lstat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { copyPublicCatalog } from './catalog-files.mjs';
const production = process.argv.includes('--production');
process.env.RIVETIN_SITE_MODE = production ? 'production' : 'preview';
const { pages: englishPages } = await import('../src/site-v2.mjs');
const { localizedPages, dictionaries } = await import('../src/localization.mjs');
const pages = localizedPages(englishPages);

const root = fileURLToPath(new URL('../', import.meta.url));
const digest = content => createHash('sha256').update(content).digest('hex').slice(0,12);
const languageFiles=Object.entries(dictionaries).map(([code,pack])=>({code,asset:`assets/${code}.json`,json:JSON.stringify(pack)}));
const handbook=JSON.parse(await readFile(new URL('../src/developer-guide.json',import.meta.url),'utf8'));
const figures=JSON.parse(await readFile(new URL('../src/developer-figures.json',import.meta.url),'utf8'));
// Match Pages even when individual text files use CRLF on a developer machine.
const sourceText = async name => (await readFile(path.join(root,'src',name),'utf8')).replaceAll('\r\n','\n');
const reader=await sourceText('developer-reader.js');
const en = englishEdition(handbook);
const data=JSON.stringify({...handbook,en,boxes:Object.fromEntries(Object.entries(figures).map(([id,item])=>[id,item.box]))});
const index = JSON.stringify({
  groups:handbook.groups, zh:{parts:handbook.parts,names:handbook.names},
  en:{parts:en.parts,names:en.names},
});
const developerScript=reader.replace('/*GUIDE_INDEX*/null',()=>index).replace('GUIDE_DATA_URL', '/assets/developer-guide.json?v='+digest(data));
let guideFonts = await sourceText('fonts/guide.css');
for (const file of ['noto-sans-sc-guide.woff2','noto-sans-sc-variable.woff2']) {
  const version = digest(await readFile(path.join(root,'src/fonts',file)));
  guideFonts = guideFonts.replace(`"${file}"`, `"${file}?v=${version}"`);
}
const assetVersions={
  'assets/developers.js':digest(developerScript),
  'assets/mark.svg':digest(await sourceText('mark.svg')),
  'assets/site.js':digest(await sourceText('site-v2.js')),
  'assets/styles.css':digest(await sourceText('styles-v2.css')),
};
await mkdir(path.join(root, 'dist', 'assets'), { recursive: true });
const assets=path.join(root,'dist','assets');
await writeFile(path.join(assets,'developers.js'), developerScript);
await writeFile(path.join(assets,'developer-guide.json'), data);
await mkdir(path.join(assets,'slots'),{recursive:true});
for (const [id,{webp}] of Object.entries(figures)) {
  if (!/^[a-z0-9.-]+$/u.test(id)) throw Error('Invalid guide figure name');
  await writeFile(path.join(assets,'slots',id+'.webp'),Buffer.from(webp,'base64'));
}
for (const [name, html] of Object.entries(pages)) {
  await mkdir(path.dirname(path.join(root,'dist',name)),{recursive:true});
  let versioned=html;
  if (name === 'developers.html') {
    const link = `<link rel="stylesheet" href="/assets/fonts/guide.css?v=${digest(guideFonts)}">`;
    versioned = versioned.replace('</head>', link + '</head>');
  }
  for (const [asset,version] of Object.entries(assetVersions)) versioned=versioned.replaceAll(`${asset}"`,`${asset}?v=${version}"`);
  for (const {code,asset,json} of languageFiles) {
    versioned=versioned.replace(`data-locale="${code}"`,`data-locale="${code}" data-translations="/${asset}?v=${digest(json)}"`);
  }
  await writeFile(path.join(root, 'dist', name), versioned, 'utf8');
}
for (const [source, name] of [['styles-v2.css', 'styles.css'], ['site-v2.js', 'site.js'], ['mark.svg', 'mark.svg']]) {
  await writeFile(path.join(assets, name),await sourceText(source));
}
await cp(path.join(root, 'src', 'fonts'), path.join(root, 'dist', 'assets', 'fonts'), { recursive: true });
await writeFile(path.join(assets,'fonts','guide.css'),guideFonts);
for (const {asset,json} of languageFiles) await writeFile(path.join(root,'dist',asset),json);
// Pages uploads omit dotfiles. Retire only the empty marker from older builds.
const marker = path.join(root, 'dist', '.nojekyll');
const oldMarker = await lstat(marker).catch(error => { if (error.code !== 'ENOENT') throw error; });
if (oldMarker?.isFile() && oldMarker.size === 0) await unlink(marker);
await copyPublicCatalog(root,path.join(root,'dist'),{activeOnly:true});
await writeFile(path.join(root, 'dist', 'robots.txt'), production ? 'User-agent: *\nAllow: /\nSitemap: https://rivetin.dev/sitemap.xml\n' : 'User-agent: *\nDisallow: /\n');
await writeFile(path.join(root, 'dist', 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.keys(pages).filter(page=>page!=='404.html').map(page=>page==='index.html'?'':page).sort().map(page=>`<url><loc>https://rivetin.dev/${page}</loc></url>`).join('')}</urlset>\n`);
for (const page of ['index.html','guide.html','404.html']) {
  await unlink(path.join(root,'dist','zh',page)).catch(error=>{if(error.code!=='ENOENT')throw error;});
}
// Remove only known obsolete generated routes.
for (const name of ['industrial.html', 'editorial.html', 'orbital.html']) {
  if (!Object.hasOwn(pages,name)) await unlink(path.join(root, 'dist', name)).catch(error => { if (error.code !== 'ENOENT') throw error; });
}
console.log(`Built ${Object.keys(pages).length} pages in dist/ (no dependencies).`);

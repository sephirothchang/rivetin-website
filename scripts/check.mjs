import { createHash } from 'node:crypto';
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import { activeCatalogFiles, publicCatalogState } from './catalog-files.mjs';
import { catalogSummary, selectPluginReleases,catalogReleaseIdentity } from '../src/catalog-releases.mjs';


const root = path.resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
const files = (await readdir(root,{recursive:true})).filter(file => file.endsWith('.html')).map(file=>file.replaceAll('\\','/'));
const documents = new Map(await Promise.all(files.map(async name => [name, await readFile(path.join(root, name), 'utf8')])));
const project = JSON.parse(await readFile(new URL('../src/project-state.json',import.meta.url),'utf8'));
const { extensionCopy, guideCopy, display } = await import('../src/extension-copy.mjs');
const guideVersions = JSON.parse(await readFile(new URL('../src/guide-versions.json',import.meta.url),'utf8'));
const {sync} = await import('./sync-prerelease.mjs');
assert.equal(sync('check',display).changed,false,'Release and guide versions must match');
const isCandidate=display.version.includes('-rc.');
const stageLabel=isCandidate?'Pre-release':'Stable release';
assert.deepEqual(new Set(extensionCopy.map(p=>p.id)),new Set(display.plugins.map(p=>p.id)));
let checkedLinks = 0;
const production = process.argv.includes('--production');
const catalogState=await publicCatalogState(path.dirname(root));
assert.equal(project.candidateRelease.catalogSHA256, catalogState.releaseMetadata.catalogSHA256);
assert.equal(project.frameworkVersion, project.candidateRelease.version);
if(project.candidateRelease.status==='rehearsal'){
  assert(!production || process.argv.includes('--rehearsal'),'Rehearsal data cannot be deployed');
  assert.equal(project.frameworkSourcePublication,null);
}
else assert.equal(project.candidateRelease.commit, project.frameworkSourcePublication.commit);
assert.deepEqual(project.catalogPublication, catalogSummary(catalogState));
assert.equal(catalogState.packages.length, 0, 'This site only lists previews');
assert.equal(catalogState.v4Catalog.plugins.length, project.extensions.length);
assert.equal(project.catalogPublication.v4, 0, 'Preview entries are not installable releases');
assert.equal(catalogState.catalog.plugins.length, 0, 'The retired catalog must stay empty');
assert.deepEqual(new Set(catalogState.v4Catalog.plugins.map(row => row.id)),new Set(project.extensions.map(row => row.id)));
const activeFiles=activeCatalogFiles(catalogState);
const snapshotDir='catalog/v4/releases/'+catalogState.releaseMetadata.publicationId;
assert.deepEqual([...activeFiles].sort(), [
  'catalog/v4/plugins.json','catalog/v4/release.json',snapshotDir+'/plugins.json',snapshotDir+'/release.json',
].sort(), 'Only the current release snapshot is public');
const guidePath = id => 'docs/plugins/'+id.replace(/^rivetin-/u,'')+'.html';
const pluginPages = guideCopy.map(({id})=>guidePath(id));
// Check the full output, including files that are not linked by the UI.
const output = await readdir(root, { recursive:true, withFileTypes:true });
const languages=['en','zh-CN','ja','fr','de','ru'];
const languageFiles=new Map();
const licenseLine = '© 2026 Rivetin · Apache-2.0';
for (const code of languages.slice(1)) {
  const name='assets/'+code+'.json';
  const body=await readFile(path.join(root,name),'utf8');
  const dictionary = JSON.parse(body);
  assert.equal(dictionary.locale,code);
  assert.equal(dictionary.messages[licenseLine],licenseLine,code+' project license');
  const hash=createHash('sha256').update(body).digest('hex').slice(0,12);
  languageFiles.set(name,'data-locale="'+code+'" data-translations="/'+name+'?v='+hash+'"');
}
const handbook=JSON.parse(await readFile(path.join(root,'assets/developer-guide.json'),'utf8'));
const kit=handbook.kit;
for (const {pages} of [handbook, handbook.en]) {
  const refs=new Set();
  for(const page of Object.values(pages)){
    for(const [,key,value] of page.matchAll(/<code data-kit="(\w+)">=?([^<]+)<\/code>/gu)){
      assert.equal(value,kit[key],'Stale guide reference: '+key);
      refs.add(key);
    }
  }
  assert.deepEqual(refs,new Set(Object.keys(kit)));
  for(const [name,count] of [['rivetin-developer-'+kit.platform+'.zip',2],
    ['sdk/rivetin-sdk-'+kit.sdk+'.tar.gz',2],['cd rivetin-sdk-'+kit.sdk+'\n',1],
    ['Set-Location rivetin-sdk-'+kit.sdk+'\n',1],['kit=rivetin-sdk-'+kit.sdk+'\n',1]]){
    assert.equal(pages.environment.split(name).length-1,count,name);
  }
  assert.ok(pages.delivery.includes('release/rivetin-example-vm-'+kit.vm+'.zip'));
  assert.ok(pages.tower.includes('version = "='+kit.tower+'"'));
  assert.match(pages.pack,/Apache-2\.0/u);
  assert.doesNotMatch([pages.resources,pages.pack,pages.versions,pages.agent].join('\n'),/\bMIT\b/u);
}
const diagrams=new Set(handbook.slots.flatMap(slot=>Object.values(slot.modes)));
assert.equal(handbook.slots.length,99);
assert.equal(diagrams.size,174);
assert.equal(Object.keys(handbook.pages).length,56);
assert.deepEqual(Object.keys(handbook.pages).sort(),Object.keys(handbook.en.pages).sort());
assert.equal(handbook.slots.filter(slot=>slot.access==='公开').length,98);
const cluster = handbook.slots.find(slot=>slot.id==='resource.cluster.menu.extensions');
assert.equal(cluster.frameworkMinVersion,'0.4.4-alpha.14');
assert.equal(cluster.constant,'Slots.resource.cluster.menu.extensions');
assert.ok(cluster.samples.page.code.includes('definePage(') && cluster.samples.page.code.includes(cluster.constant));
assert.equal(cluster.label,'集群 · 插件拓展');
assert.equal(handbook.en.slots[cluster.id].label,'Cluster · Plugin extensions');
// Preserve all headings, anchors, links, table cells and code examples across languages.
function checkEquivalent(original,english,where) {
  const structure=html=>html.replace(/ data-label="[^"]*"/gu,'').match(/<[^>]+>/gu);
  assert.deepEqual(structure(english),structure(original),where+' translation structure');
  const prose=english.replace(/<pre>[\s\S]*?<\/pre>|<[^>]+>/gu,'').replaceAll('a中文','').replaceAll('由 Rivetin 插件提供 · 插件名','');
  assert.doesNotMatch(prose,/\p{Script=Han}/u,where+' untranslated text');
  assert.doesNotMatch(english,/\/\/[^\n<]*\p{Script=Han}/u,where+' untranslated comment');
}
for (const [key,html] of Object.entries(handbook.pages)) checkEquivalent(html,handbook.en.pages[key],key);
assert.equal(Object.keys(handbook.en.slots).length,handbook.slots.length);
for (const slot of handbook.slots) {
  const samples=Object.values(slot.samples||{});
  assert.equal(samples.length>0,slot.access==='公开',slot.id);
  for (const {manifest,code} of samples) {
    const {ui,compatibility}=JSON.parse(manifest);
    assert.ok(ui.slots.includes(slot.id),slot.id);
    const minimum = slot.id === 'resource.cluster.menu.extensions' ? '0.4.4-alpha.14' : '0.4.3-rc.1';
    assert.equal(compatibility.frameworkMinVersion,minimum,slot.id);
    assert.match(code,/export function createEntries\(/u);
  }
  const en=handbook.en.slots[slot.id];
  assert.ok(en.label && en.group,slot.id);
  assert.equal(en.fields.length,slot.fields.length);
  for (const key of ['caption','exampleCaption']) assert.equal(Boolean(en[key]),Boolean(slot[key]),slot.id);
  slot.fields.forEach(([,body],i)=>checkEquivalent(body,en.fields[i][1],slot.id));
}
const routes = new Set(['slots',...Object.keys(handbook.pages),...handbook.slots.map(slot=>slot.anchor)]);
assert.deepEqual(handbook.groups.flat(),Object.keys(handbook.pages));
for(const ref of Object.values(handbook.redirects)) {
  const [key,...rest]=ref.split('/');
  assert.ok(handbook.pages[key],ref);
  if(rest.length) assert.ok(handbook.pages[key].includes('id="'+rest.join('/')+'"'),ref);
}
assert.equal(routes.size,1+handbook.slots.length+Object.keys(handbook.pages).length);
for (const key of ['architecture','delivery','native-ui','services','acceptance']) {
  assert.ok(handbook.pages[key],key+' requires a workshop chapter');
}
assert.deepEqual(Object.keys(handbook.names),Object.keys(handbook.en.names));
assert.deepEqual(Object.keys(handbook.names),Object.keys(handbook.pages));
for (const edition of [handbook,handbook.en]) {
  for (const [name,content] of Object.entries(edition.pages)) {
    const ids = [...content.matchAll(/ id="([^"]+)"/gu)].map(m=>m[1]);
    assert.equal(ids.length,new Set(ids).size,name+' duplicate section');
    assert.equal((content.match(/<h1 /gu)||[]).length,1,name+' heading');
    assert.ok(edition.names[name],name+' requires a navigation title');
    for (const [,link] of content.matchAll(/href="([^"]+)"/gu)) {
      const [target,...pathParts]=decodeURIComponent(link.slice(1)).split('/');
      const anchor=pathParts.join('/');
      assert.ok(link.startsWith('#') && routes.has(target),name+' broken route '+link);
      if (anchor) assert.ok(edition.pages[target]?.includes('id="'+anchor+'"'),name+' broken heading '+link);
    }
  }
}
assert.doesNotMatch(JSON.stringify(handbook), /#file-|file:\/\/|https:\/\/|<script|<iframe|<img|\b(?:10|192\.168)\.\d+\.\d+\.\d+|Bearer\s+\S+/iu);
for (const id of diagrams) {
  const bytes=await readFile(path.join(root,'assets','slots',id+'.webp'));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
  assert.equal(handbook.boxes[id].length,4);
}
const expectedFiles = [
  'assets/developers.js','assets/developer-guide.json',...[...diagrams].map(id=>'assets/slots/'+id+'.webp'),
  '404.html','developers.html','guide.html','index.html','robots.txt','sitemap.xml',
  'assets/mark.svg','assets/site.js','assets/styles.css',...languageFiles.keys(),
  ...['dm-mono-400.woff2','dm-mono-500.woff2','dm-mono-OFL.txt','dm-sans-400.woff2',
      'dm-sans-OFL.txt','fonts.css','noto-sans-sc-characters.txt','noto-sans-sc-OFL.txt',
      'noto-sans-sc-subset.woff2','guide.css','noto-sans-sc-guide.woff2','noto-sans-sc-variable.woff2'].map(name=>'assets/fonts/'+name),
  ...activeFiles, ...pluginPages,
];
assert.ok(output.every(entry => entry.isDirectory() || entry.isFile()), 'Only regular web files may be served');
assert.deepEqual(output.filter(entry=>entry.isFile()).map(entry =>
  path.relative(root,path.join(entry.parentPath,entry.name)).split(path.sep).join('/')
).sort(), expectedFiles.sort(), 'Unexpected files in the preview build');
for(const name of activeFiles)assert.deepEqual(await readFile(path.join(root,name)),await readFile(path.join(catalogState.publicRoot,name)),'Deployed catalog bytes must equal reviewed source bytes');
for(const name of ['catalog/plugins.json',...catalogState.packages.map(record=>record.path.slice(1)).filter(name=>!activeFiles.includes(name))]){
  await assert.rejects(stat(path.join(root,name)),{code:'ENOENT'},'Archived catalog files must stay out of the active site');
}
const badge = await readFile(path.join(root,'assets/mark.svg'),'utf8');
assert.equal(badge, await readFile(new URL('../src/mark.svg',import.meta.url),'utf8'));
const badgeVersion = createHash('sha256').update(badge).digest('hex').slice(0,12);
const symbol = badge.match(/<g transform="translate\(6 6\)">([\s\S]+?)<\/g>/u)?.[1];
assert.match(badge, /viewBox="0 0 48 48"[^>]*><rect [^>]*rx="11" fill="#FFFFFF" stroke="#D5DEE6"/u);
assert.match(symbol, /^<circle cx="10" cy="8\.8" r="2\.85" fill="#FF5216"\/><path d="[^"]+" stroke="#18232E" stroke-width="4\.4" stroke-linecap="round" stroke-linejoin="round"\/>$/u);
for (const [name, html] of documents) {
  assert.ok(html.includes('<div class="footer-bottom"><span>'+licenseLine+'</span>'),name+' project license');
  assert.ok(html.includes(`rel="icon" href="/assets/mark.svg?v=${badgeVersion}"`), name+' versioned favicon');
  for (const section of [html.match(/<header\b[\s\S]*?<\/header>/u)?.[0], html.match(/<footer\b[\s\S]*?<\/footer>/u)?.[0]]) {
    const marks = [...(section || '').matchAll(/<svg class="brand-mark"[^>]*aria-hidden="true"[^>]*viewBox="0 0 36 36" fill="none">([\s\S]*?)<\/svg>/gu)];
    assert.deepEqual(marks.map(m => m[1]), [symbol.replace('#18232E', 'currentColor')], name+' shares the badge geometry');
  }
  assert.ok(html.includes('<html lang="en"'),name+' defaults to English');
  assert.equal((html.match(/href="\/guide\.html"[^>]*>(?:Docs|Documentation)<\/a><a href="\/developers\.html"/gu)||[]).length,3, name+' developer links');
  const available=name==='developers.html'?['en','zh-CN']:languages;
  assert.deepEqual([...html.matchAll(/data-locale="([^"]+)"/gu)].map(match=>match[1]),available);
  assert.ok(html.includes('data-locale="en" aria-pressed="true"'));
  assert.equal((html.match(/data-translations=/gu)??[]).length,available.length-1);
  for (const code of available.slice(1)) assert.ok(html.includes(languageFiles.get('assets/'+code+'.json')),name+' '+code);
  const withoutOptions=html.replace(/<button\b[^>]*data-locale="[^"]+"[^>]*>[\s\S]*?<\/button>/gu,'');
  assert.doesNotMatch(withoutOptions,/\p{Script=Han}/u,name+' English content');
  assert.doesNotMatch(html, /https:\/\/github\.com\/sephirothchang\/smartx-extensions/u, `${name}: stale repository URL`);
  assert.match(html, /<meta name="viewport"/u, `${name}: responsive viewport`);
  assert.match(html, new RegExp(`<meta name="robots" content="${production && !name.endsWith('404.html') ? 'index,follow' : 'noindex,nofollow'}"`,'u'), `${name}: indexing mode`);
  assert.equal((html.match(/<h1(?:\s|>)/gu) || []).length, 1, `${name}: one primary heading`);
  const ids = [...html.matchAll(/\sid="([^"]+)"/gu)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, `${name}: duplicate IDs`);
  for (const match of html.matchAll(/\s(?:href|src)="([^"]+)"/gu)) {
    const value = match[1];
    assert.doesNotMatch(value, /\/downloads\/|\/releases\/download\/|\.(?:zip|tar|gz|exe|dmg|pkg)(?:[?#]|$)/iu, 'Preview must not link to artifacts');
    if (/^https:\/\//u.test(value)) {
      assert.ok(['github.com','rivetin.dev'].includes(new URL(value).hostname), `${name}: unexpected external dependency/link`);
      continue;
    }
    const url = new URL(value, `https://preview.invalid/${name}`);
    const pathname = decodeURIComponent(url.pathname.slice(1));
    const filename = !pathname || pathname.endsWith('/') ? `${pathname}index.html` : pathname;
    const target = path.resolve(root, filename);
    assert.ok(target.startsWith(root + path.sep), `${name}: out-of-root path`);
    assert.ok((await stat(target)).isFile(), `${name}: missing ${filename}`);
    if (url.hash) {
      const targetHtml = documents.get(filename);
      assert.ok(targetHtml?.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `${name}: missing anchor ${value}`);
    }
    checkedLinks += 1;
  }
  assert.doesNotMatch(html, /(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.|D:\\|C:\\Users|api[_-]?key|Bearer\s+\S+|curl\s+https?)/iu, `${name}: private data or unverified install command`);
  if (name === 'index.html') {
    assert.equal((html.match(/class="extension-row"/gu) || []).length, display.plugins.length, `${name}: extension catalog`);
    assert.equal((html.match(/<dialog class="extension-dialog" /gu) || []).length, display.plugins.length, `${name}: extension details`);
    assert.ok(html.includes('id="downloads"'));
    const sections = ['class="hero container"', 'id="platform"', 'id="downloads"', 'id="extensions"',
      'id="get-started"', 'class="community-section container"', '<footer '];
    let lastIndex = -1;
    for (const section of sections) {
      const position = html.indexOf(section);
      assert.ok(position > lastIndex, 'Missing or misplaced home section ' + section);
      lastIndex = position;
    }
    assert.equal((html.match(/<dialog class="extension-dialog component-dialog"/gu) || []).length,4);
    const intro = html.slice(html.indexOf('class="hero container"'),html.indexOf('id="platform"'));
    const components = html.slice(html.indexOf('id="downloads"'),html.indexOf('id="extensions"'));
    assert.match(intro,/A modular home for the tools that make your SmartX infrastructure easier to manage\./u);
    assert.ok(intro.includes(`<span>${stageLabel}</span> <code>v${display.version}</code>`));
    assert.equal(intro.includes(`<span>Latest stable</span> <code>v${project.frameworkVersion}</code>`),isCandidate);
    assert.doesNotMatch(intro+components,/internal testing|unavailable/iu);
    assert.ok(html.includes('<code>CloudTower 4.10.0</code>'));
    for (const id of ['installer','framework','lcm','runtime']) {
      assert.ok(components.includes('data-component="'+id+'"'), id+' component');
      assert.ok(components.includes('aria-controls="component-'+id+'"') && html.includes('id="component-'+id+'"'),id+' detail dialog');
    }
    assert.equal((components.match(/class="component-role"/gu) || []).length,4);
    assert.equal((components.match(/class="button download-button"/gu) || []).length,3);
    assert.ok(html.includes('Start with<br>your environment.'));
    assert.ok(html.includes('<span>04</span><div><h3>Create your own plugin</h3>'));
    assert.equal((html.match(/class="feature-drawing"/gu) || []).length,6);
    assert.doesNotMatch(html,/motion-toggle|\/rivetin\/blob\//u);
    assert.match(html, /Not affiliated with or endorsed by SmartX/u, `${name}: project attribution`);
  }
}
const homepage = documents.get('index.html');
const guide = documents.get('guide.html');
const releaseIdentity=catalogReleaseIdentity(catalogState);
assert.equal(releaseIdentity.status,'registered');
assert.equal(releaseIdentity.publicationId, catalogState.releaseMetadata.publicationId);
assert.deepEqual([...documents.keys()].sort(),['404.html','developers.html','guide.html','index.html',...pluginPages].sort());
const sitemap=await readFile(path.join(root,'sitemap.xml'),'utf8');
assert.deepEqual([...sitemap.matchAll(/<loc>https:\/\/rivetin\.dev\/([^<]*)<\/loc>/gu)].map(m=>m[1]).sort(),
  ['', 'developers.html', 'guide.html', ...pluginPages].sort());
for (const [page,html] of documents) {
  assert.ok(html.includes('type="button" class="language-link" data-language-switch'),page+': in-page language control');
  assert.ok(!/href="(?:\.\.\/)?zh\//u.test(html),page+': language switching must not navigate to a separate route');
}
const languageData=JSON.parse(await readFile(path.join(root,'assets','zh-CN.json'),'utf8'));
assert.equal(languageData.messages['Host access'],'主机访问');
assert.equal(languageData.messages['Host Terminal'],'主机 SSH 终端');
assert.equal(languageData.messages['Platform components'],'平台组件');
for (const [key, message] of Object.entries(languageData.richMessages)) {
  const tokens = text => (text.match(/\{\d+\}/gu) ?? []).sort();
  assert.deepEqual(tokens(key), tokens(message), 'Missing translated inline value for ' + key);
}
for (const copy of extensionCopy) {
  const row=homepage.match(new RegExp(`<article class="extension-row" id="extension-${copy.key}"[\\s\\S]*?</article>`,'u'))?.[0];
  assert.ok(row?.includes(`class="badge enhancement-badge">${copy.enhancement}</span>`),`${copy.id}: functional area badge`);
  assert.ok(row.includes(`<span>${stageLabel}</span>`), copy.id + ': preview label');
}
assert.equal(await readFile(path.join(root,'robots.txt'),'utf8'), production ? 'User-agent: *\nAllow: /\nSitemap: https://rivetin.dev/sitemap.xml\n' : 'User-agent: *\nDisallow: /\n');
if (production) {
  assert.ok(homepage.includes('<link rel="canonical" href="https://rivetin.dev/">'));
  assert.ok(guide.includes('<link rel="canonical" href="https://rivetin.dev/guide.html">'));
  assert.ok(documents.get('404.html').includes('<base href="/">'),'Nested missing routes must resolve error-page assets from the site root');
}
const previewCount=catalogState.v4Catalog.plugins.length;
assert.ok(guide.includes('<code data-catalog-v4-count>'+previewCount+'</code>'),'Guide count must match the catalog');
assert.ok(homepage.includes('All extensions <span>'+display.plugins.length+'</span>'),'Library count must match the release');
for(const html of [homepage,guide]) {
  assert.ok(html.includes('href="/catalog/v4/plugins.json"') && html.includes('href="/catalog/v4/release.json"'));
  assert.doesNotMatch(html, /data-current-download|data-platform-download|<a\b[^>]*\sdownload[\s=>]/iu);
  assert.doesNotMatch(html,/data-catalog-v3-count|data-legacy-download|href="\/catalog\/plugins\.json"/u);
}
for(const extension of project.extensions) {
  const selected=selectPluginReleases(extension.id,catalogState,project.frameworkVersion);
  assert.equal(selected.release, null);
  assert.equal(selected.currentRelease, null);
  assert.equal(selected.preview.status,'draft');
  assert.equal(selected.preview.downloadPath, null);
  assert.equal(selected.preview.sha256, null);
  assert.equal(selected.preview.version, extension.version);
  assert.deepEqual(selected.preview.compatibility, extension.compatibility);
}
for(const extension of display.plugins) {
  const copy=extensionCopy.find(item=>item.id===extension.id);
  const dialog=homepage.match(new RegExp(`<dialog[^>]*id="detail-${copy.key}"[\\s\\S]*?</dialog>`,'u'))?.[0];
  assert.ok(dialog);
  assert.ok(dialog.includes('<code>' + extension.version + '</code>'));
  assert.ok(dialog.includes('<code>'+extension.compatibility.frameworkMinVersion+'</code>'));
  assert.ok(dialog.includes('<code>4.10.0</code>'));
  assert.doesNotMatch(dialog,/4\.9\.0/u);
  assert.ok(dialog.includes(extension.id));
  const page = guidePath(extension.id);
  assert.ok(dialog.includes('href="/'+page+'"'),extension.id+' catalog guide link');
  assert.ok(documents.get(page).includes('href="/#extension-'+copy.key+'"'));
  assert.ok(dialog.includes('class="button download-button button-dark"'));
  assert.doesNotMatch(dialog,/<a\b[^>]*\sdownload[\s=>]/iu);
  assert.ok(homepage.includes('<code>v' + extension.version + '</code>'));
}
const currentGuide = id => guideVersions[id]?.compatibility.towerBuilds.includes('4.10.0') === true;
const currentGuides = guideCopy.filter(({id})=>currentGuide(id)).map(({id})=>guidePath(id));
assert.equal(currentGuides.length,Object.keys(guideVersions).filter(currentGuide).length);
assert.ok(!currentGuides.includes(guidePath('rivetin-security-policy-converter')));
assert.ok(homepage.includes('Rivetin only supports CloudTower 4.10.0.'));
assert.doesNotMatch(homepage,/id="(?:extension|detail)-(?:backup|policy|inspection)"/u);
assert.ok(homepage.includes('id="detail-health"') && homepage.includes('id="detail-rivia"'));
assert.equal(languageData.messages['Cluster Health'],'集群健康');
const legacyDialog=homepage.match(/<dialog [^>]*id="detail-policy"[\s\S]*?<\/dialog>/u)?.[0];
assert.equal(Boolean(legacyDialog),display.plugins.some(item=>item.id==='rivetin-security-policy-converter'));
if (legacyDialog) assert.ok(legacyDialog.includes('This package is for earlier installations only.'));
function guideLinks(fragment) {
  return [...fragment.matchAll(/href="\/(docs\/plugins\/[^"#]+\.html)"/gu)].map(match=>match[1]);
}
const index = guide.match(/<ul class="guide-index">[\s\S]*?<\/ul>/u)?.[0];
assert.ok(index,'Plugin guides must open a list');
assert.deepEqual(guideLinks(index),currentGuides,'Directory must match the visible development plugins');
for (const page of ['guide.html',...pluginPages]) {
  const sidebar = documents.get(page).match(/<nav class="docs-sidebar"[\s\S]*?<\/nav>/u)?.[0];
  assert.ok(sidebar?.includes('href="/guide.html#plugin-guides"'),page+' directory link');
  assert.deepEqual(guideLinks(sidebar),currentGuides,page+' sidebar must match the directory');
}
for (const copy of guideCopy) {
  const page = guidePath(copy.id);
  const pluginHtml = documents.get(page);
  const current = display.plugins.find(item=>item.id===copy.id);
  const {version,compatibility} = guideVersions[copy.id] ?? current ?? copy.preview;
  assert.equal(pluginHtml.includes('href="/#extension-'+copy.key+'"'), Boolean(current),page+' catalog link');
  assert.ok(pluginHtml.includes('<h1>'+copy.name+'</h1>'));
  assert.equal(pluginHtml.includes('href="/'+page+'" aria-current="page"'),currentGuide(copy.id),page);
  assert.equal(pluginHtml.includes('class="legacy-build"'),!compatibility.towerBuilds.includes('4.10.0'),page);
  if (currentGuide(copy.id) && compatibility.towerBuilds.length > 1) {
    assert.ok(pluginHtml.includes('Rivetin 0.4.4 currently requires CloudTower 4.10.0'),page);
  }
  const facts = pluginHtml.match(/<dl class="extension-facts">[\s\S]*?<\/dl>/u)?.[0];
  for (const value of [version,compatibility.frameworkMinVersion,compatibility.towerBuilds.join(', ')]) {
    assert.ok(facts?.includes('<code>'+value+'</code>'),page+' must show '+value);
  }
  assert.doesNotMatch(pluginHtml,/<a\b[^>]*\sdownload[\s=>]/iu);
  if (copy.downloadNotice) assert.ok(pluginHtml.includes(copy.downloadNotice));
  assert.ok(pluginHtml.includes('data-page="/'+page+'"'),copy.id+' article must match its URL');
  assert.ok(pluginHtml.includes('data-translations="/assets/zh-CN.json?v='));
  if(production) assert.ok(pluginHtml.includes('href="https://rivetin.dev/'+page+'"'));
}
const coverage='Rivetin only supports CloudTower 4.10.0.';
const notice=guide.match(/<div class="docs-notice">[\s\S]*?<p>([^<]*)<\/p>/u);
assert.equal(notice?.[1],coverage,'The scope notice must contain only the supported CloudTower version');
for(const language of languages.slice(1)) {
  const pack=JSON.parse(await readFile(path.join(root,'assets',language+'.json'),'utf8'));
  const sentence=pack.messages[coverage];
  assert.ok(sentence && sentence.includes('Rivetin') && sentence.includes('CloudTower'),language);
  assert.deepEqual(sentence.match(/\d+(?:\.\d+)*/gu),['4.10.0'],language);
  if(language==='zh-CN')assert.equal(sentence,'Rivetin 仅适配 CloudTower 4.10.0。');
}
assert.ok(guide.includes('class="guides-tree"'));
assert.ok(!guide.includes('status-table'),'Readers select plugins from the shared navigation');
for(const id of ['release-status','compatibility','installation','extension-workflow','recovery','development']) {
  assert.ok(guide.includes(`id="${id}"`),`Missing guide section ${id}`);
}
assert.ok(guide.includes('data-cli-executable=".\\rivetin-cli.exe"'));
assert.ok(guide.includes('data-cli-executable="./rivetin-cli"'));
assert.ok(guide.includes('--ssh-hostkey') && guide.includes('--verify-tls'));
assert.equal(project.schemaVersion, 2);
assert.equal(project.publicInstallerAvailable, false);
assert.equal(project.candidateRelease.currentDeployment,project.candidateRelease.status==='preview'?'test-environment':'unverified');
assert.ok(['preview','private','rehearsal'].includes(project.candidateRelease.status));
assert.ok(guide.includes('From the same GitHub release') && guide.includes('SHA256SUMS'));
assert.ok(guide.includes('Fresh installs, repairs and upgrades require CloudTower 4.10.0'));
assert.ok(guide.includes('On CloudTower 4.9, keep the existing installation'));
assert.ok(guide.includes('--tower-build 4.10.0'));
assert.doesNotMatch(guide,/--tower-build 4\.9|For CloudTower <code>4\.9\.0<\/code>, replace/u);
for (const {pages} of [handbook,handbook.en]) {
  assert.ok(pages.contribute.includes('<code>4.10.0</code>'));
  assert.ok(pages.contribute.includes('<code>towerBuilds</code>'));
}
assert.ok(guide.includes('Rivetin/installer/CLI/rust/build.sh'));
for (const html of [homepage, guide]) {
  assert.doesNotMatch(html,/0\.2\.6|\.rivetin\.json|rivetin-linux-amd64/iu);
}
const fontCss = await readFile(path.join(root,'assets','fonts','fonts.css'),'utf8');
for (const match of fontCss.matchAll(/url\(([^)]+)\)/gu)) {
  assert.ok(!match[1].includes('/'), 'Fonts must be local files');
  assert.ok((await stat(path.join(root,'assets','fonts',match[1]))).isFile(), `Missing font ${match[1]}`);
}
for (const file of ['dm-sans-OFL.txt','dm-mono-OFL.txt','noto-sans-sc-OFL.txt']) {
  assert.match(await readFile(path.join(root,'assets','fonts',file),'utf8'),/SIL OPEN FONT LICENSE/u);
}
// Only the guide uses these local fonts. The full face must remain a fallback.
const guideCss = await readFile(path.join(root,'assets/fonts/guide.css'),'utf8');
const fontVersion = body => createHash('sha256').update(body).digest('hex').slice(0,12);
for (const [name,html] of documents) {
  assert.equal(html.includes('/assets/fonts/guide.css'), name === 'developers.html', name);
  if (name === 'developers.html') {
    assert.ok(html.includes(`href="/assets/fonts/guide.css?v=${fontVersion(guideCss)}"`));
    assert.doesNotMatch(html, /<link[^>]*rel="preload"[^>]*\.woff2/iu);
  }
}
const filesForGuide = ['noto-sans-sc-guide.woff2','noto-sans-sc-variable.woff2'];
const urls = [...guideCss.matchAll(/url\("([^"]+)"\)/gu)].map(match=>match[1]);
assert.doesNotMatch(guideCss, /@import|https?:|data:/iu);
assert.equal(urls.length, filesForGuide.length);
for (const [i,file] of filesForGuide.entries()) {
  const bytes = await readFile(path.join(root,'assets/fonts',file));
  assert.equal(bytes.toString('ascii',0,4),'wOF2');
  assert.equal(bytes.readUInt32BE(8),bytes.length);
  assert.equal(urls[i],`${file}?v=${fontVersion(bytes)}`);
  if (i === 0) assert.ok(bytes.length < 768 * 1024, 'Check guide font size and coverage');
}
assert.match(guideCss,/--guide-sc:\s*"Rivetin Sans SC",\s*"Rivetin Guide SC",\s*"Rivetin Guide SC Full"/u);
for (const family of ['DM Sans','DM Mono']) assert.ok(guideCss.includes(`"${family}", var(--guide-sc)`));
const chineseGlyphs=await readFile(path.join(root,'assets/fonts/noto-sans-sc-characters.txt'),'utf8');
assert.ok([...('简体中文')].every(c=>chineseGlyphs.includes(c)));
for (const source of ['dist/assets/zh-CN.json','src/site-v2.js']) {
  const text=await readFile(new URL(`../${source}`,import.meta.url),'utf8');
  for (const character of text.match(/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/gu)||[]) assert.ok(chineseGlyphs.includes(character),`Update Chinese font subset for ${character} with scripts/subset-chinese-font.ps1`);
}
assert.equal((await readFile(path.join(root,'assets/fonts/noto-sans-sc-subset.woff2'))).subarray(0,4).toString(),'wOF2');
console.log(`PASS: ${files.length} pages; ${checkedLinks} local references; unique IDs, preview guards, catalog and content checks.`);

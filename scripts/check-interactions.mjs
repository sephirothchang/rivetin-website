import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import { attachProjectState, extensionCopy, display } from '../src/extension-copy.mjs';
import { troubleshooting } from '../src/troubleshooting.mjs';
import { guideExtensions } from '../src/site-v2.mjs';

// Optional offline QA reuses the adjacent project's installed jsdom. It does not
// load URLs, fetch resources, launch a browser, or access the system clipboard.
const root = path.resolve(fileURLToPath(new URL('../',import.meta.url)));
const require = createRequire(path.resolve(process.env.RIVETIN_PROJECT_ROOT || path.join(root,'../rivetin'),'Rivetin/framework/package.json'));
const { JSDOM } = require('jsdom');
const script = await readFile(path.join(root,'dist/assets/site.js'),'utf8');
const passed = [];
const errors = [];
const languages=['en','zh-CN','ja','fr','de','ru'];
const packs=new Map(await Promise.all(languages.slice(1).map(async code=>{
  const data=await readFile(path.join(root,'dist/assets/'+code+'.json'),'utf8');
  return [code,JSON.parse(data)];
})));
const languageData=packs.get('zh-CN');
const settled=()=>new Promise(resolve=>setImmediate(resolve));
function chooseLanguage(doc,code=doc.documentElement.lang==='en'?'zh-CN':'en') {
  if (doc.querySelector('.language-menu').hidden) doc.querySelector('[data-language-switch]').click();
  assert.equal(doc.querySelector('[data-language-switch]').getAttribute('aria-expanded'),'true');
  doc.querySelector('[data-locale="'+code+'"]').click();
}
async function document(name,prepare) {
  const dom = new JSDOM(await readFile(path.join(root,'dist',name),'utf8'),{url:`https://rivetin.example.invalid/${name}`,runScripts:'outside-only'});
  dom.window.fetch=async input=>{
    const url=new URL(input,dom.window.location);
    const code=url.pathname.match(/^\/assets\/([A-Za-z-]+)\.json$/u)?.[1];
    assert.equal(url.origin,dom.window.location.origin);
    assert.ok(packs.has(code),url.pathname);
    return {ok:true,json:async()=>packs.get(code)};
  };
  dom.window.HTMLElement.prototype.scrollIntoView=()=>{};
  dom.window.scrollTo=()=>{};
  dom.window.matchMedia = () => ({matches:false,addEventListener(){},removeEventListener(){}});
  dom.window.addEventListener('error',event => errors.push(event.error ?? event.message));
  prepare?.(dom.window);
  dom.window.eval(script);
  dom.window.document.addEventListener('click',event => {if(event.target.closest('a')) event.preventDefault();});
  return dom;
}
const state = JSON.parse(await readFile(path.join(root,'src/project-state.json'),'utf8'));
const pluginPath = id => '/docs/plugins/'+id.replace(/^rivetin-/u,'')+'.html';
const pluginGuides = new Set(guideExtensions.map(item=>pluginPath(item.id)));
const activeGuides = guideExtensions.filter(item=>item.development?.compatibility.towerBuilds.includes('4.10.0'));
const activePaths = activeGuides.map(item=>pluginPath(item.id));
const catalog = JSON.parse(await readFile(path.join(root,'dist/catalog/v4/plugins.json'),'utf8'));

// Apply the same rule before and after localization, including dialogs that
// are hidden on first paint. Only the two public catalog JSONs are exposed.
function assertPreviewOnly(doc) {
  assert.equal(doc.querySelectorAll('[download],[data-current-download],[data-platform-download],[data-platform-release],.download-hash').length,0);
  for(const link of doc.querySelectorAll('a[href]')) {
    const target = new URL(link.href);
    if(target.origin !== doc.location.origin) {
      assert.ok(['https://rivetin.dev/','https://github.com/sephirothchang/rivetin-website'].includes(target.href),target.href);
      continue;
    }
    assert.ok(['/','/index.html','/guide.html','/developers.html','/404.html','/catalog/v4/plugins.json','/catalog/v4/release.json'].includes(target.pathname) || pluginGuides.has(target.pathname),target.pathname);
  }
  assert.doesNotMatch(doc.documentElement.outerHTML,/\/downloads\/|\/releases\/download\/|\b[a-f0-9]{64}\b/iu);
}

// Only the developer guide has two languages. Unsupported preferences must
// survive a visit to that page, so the rest of the site can restore them.
for (const preferred of languages) {
  const dev=await document('developers.html',w=>w.sessionStorage.setItem('rivetin.site.language',preferred));
  const doc=dev.window.document;
  await settled();
  assert.deepEqual([...doc.querySelectorAll('[data-locale]')].map(x=>x.lang),['en','zh-CN']);
  assert.equal(doc.documentElement.lang,preferred==='zh-CN'?'zh-CN':'en');
  assert.equal(dev.window.sessionStorage.getItem('rivetin.site.language'),preferred);
  for (const scope of ['.main-nav','.mobile-menu']) {
    assert.equal(doc.querySelector(scope+' a[href="/guide.html"]').nextElementSibling.pathname,'/developers.html');
  }
  chooseLanguage(doc);
  await settled();
  assert.equal(doc.documentElement.lang,preferred==='zh-CN'?'en':'zh-CN');
  dev.window.close();
}
const handbook=JSON.parse(await readFile(path.join(root,'dist/assets/developer-guide.json'),'utf8'));
const developer=await document('developers.html');
const dw=developer.window;
const devDoc=dw.document;
const defaultFetch=dw.fetch;
dw.fetch=async url=>url.startsWith('/assets/developer-guide.json?')?{ok:true,json:async()=>handbook}:defaultFetch(url);
dw.history.replaceState(null,'','#slots');
dw.eval(await readFile(path.join(root,'dist/assets/developers.js'),'utf8'));
await settled();
assert.equal(devDoc.querySelectorAll('#dev-results a').length,99);
const input=devDoc.querySelector('#dev-query');
input.value='resource.vm.list.bulk-actions';
input.dispatchEvent(new dw.Event('input'));
assert.equal(devDoc.querySelectorAll('#dev-results a').length,1);
dw.history.replaceState(null,'',devDoc.querySelector('#dev-results a').hash);
dw.dispatchEvent(new dw.Event('hashchange'));
assert.equal(devDoc.querySelector('.dev-article h1').textContent,'VM · Bulk actions');
assert.match(devDoc.querySelector('.dev-caption').textContent,/left of Shut down/u);
assert.match(devDoc.querySelector('.dev-article').textContent,/Disable the action for unverifiable selection scope/u);
assert.equal(devDoc.querySelector('[data-mode="example"]').getAttribute('aria-pressed'),'true');
devDoc.querySelector('[data-mode="native"]').click();
chooseLanguage(devDoc,'zh-CN');
await settled();
assert.equal(devDoc.querySelector('.dev-article h1').textContent,'虚拟机 · 批量操作');
assert.equal(devDoc.querySelector('[data-mode="native"]').getAttribute('aria-pressed'),'true');
devDoc.querySelector('#dev-reset').click();
assert.equal(devDoc.querySelectorAll('#dev-results a').length,99);
function openChapter(hash) {
  dw.history.replaceState(null,'',hash);
  dw.dispatchEvent(new dw.Event('hashchange'));
}
openChapter('#start');
assert.equal(devDoc.querySelectorAll('#dev-home .dev-groups section').length,8);
assert.equal(devDoc.querySelectorAll('.dev-part a').length,56);
assert.equal(devDoc.querySelector('.dev-part[open] a[aria-current]').hash,'#start');
assert.equal(devDoc.querySelector('.dev-next [rel="next"]').hash,'#architecture');
assert.equal(devDoc.querySelector('.dev-next [rel="prev"]'),null);
openChapter('#delivery/kit');
assert.equal(dw.location.hash,'#environment/kit');
assert.equal(devDoc.querySelector('.dev-next [rel="prev"]').hash,'#resources');
openChapter('#catalog/examples');
assert.equal(dw.location.hash,'#multi/examples');
chooseLanguage(devDoc,'en');
await settled();
assert.equal(devDoc.querySelector('.dev-article h1').textContent,handbook.en.names.multi);
assert.equal(dw.location.hash,'#multi/examples');
developer.window.close();
const home = await document('index.html');
const h = home.window.document;
const visibleRows = () => [...h.querySelectorAll('.extension-row')].filter(row=>!row.hidden);
assert.ok(extensionCopy.length>0);
assert.equal(catalog.plugins.length,state.extensions.length);
assert.ok(catalog.plugins.every(p=>p.status==='draft' && p.downloadPath===null && p.sha256===null));
assert.equal(display.plugins.length,extensionCopy.length);
const stageLabel=display.version.includes('-rc.')?'Pre-release':'Stable release';
assertPreviewOnly(h);
assert.ok(h.querySelector('.hero .button[href="#extensions"]'));
assert.equal(h.querySelector('.preview-status span').textContent.trim(),stageLabel);
assert.equal(h.querySelector('.hero .preview-status code').textContent,'v'+display.version);
if(display.version.includes('-rc.')) assert.equal(h.querySelector('.hero .stable-status code').textContent,'v'+state.frameworkVersion);
assert.deepEqual([...h.querySelectorAll('main > section')].map(section=>section.id||section.classList[0]),
  ['hero','platform','downloads','extensions','get-started','community-section']);
assert.match(h.querySelector('.hero-side p').textContent,/make your SmartX infrastructure easier to manage/u);
assert.equal(h.querySelector('#platform .section-label').textContent,'Why Rivetin');
assert.match(h.querySelector('.platform-statement p').textContent,/modular extension platform for SmartX CloudTower/u);
for (const scope of ['.main-nav', '.mobile-menu', '.footer']) {
  const links = [...h.querySelectorAll(scope + ' a[href]')].map(a=>a.hash)
    .filter(hash=>['#platform','#downloads','#extensions','#get-started'].includes(hash));
  assert.deepEqual(links, ['#platform','#downloads','#extensions','#get-started'], scope + ' follows the reading order');
}
assert.equal(h.querySelectorAll('#downloads [data-component]').length,4);
assert.equal(h.querySelectorAll('#downloads .component-role').length,4);
assert.doesNotMatch(h.querySelector('main').textContent,/internal testing|currently unavailable|public v4 catalog lists/iu);
assert.deepEqual([...h.querySelectorAll('#extensions .library-version code')].map(node=>node.textContent),['v'+display.version,'CloudTower 4.10.0']);
assert.deepEqual([...h.querySelectorAll('#get-started h3')].map(h3=>h3.textContent),
  ['Check compatibility','Install the framework','Make it your own','Create your own plugin']);
assert.equal(h.querySelectorAll('#get-started .start-steps li').length,4);
assert.ok(h.querySelector('a[href="/catalog/v4/plugins.json"]'));
assert.ok(h.querySelector('a[href="/catalog/v4/release.json"]'));
assert.equal(h.querySelector('.filter[data-filter="all"] span').textContent,String(extensionCopy.length));
passed.push('original introduction, component roles, public catalog and getting started in reading order');

// Simulate the different heading heights without relying on browser layout in JSDOM.
const figure=h.querySelector('.hero .cloud-diagram[aria-hidden="true"]');
assert.equal(figure.querySelectorAll('.plug').length,9);
assert.equal(figure.querySelectorAll('.plug-active').length,1);
assert.equal(figure.querySelectorAll('use[href="#infra-node"]').length,3);
assert.deepEqual([...h.querySelectorAll('.runtime-pod text')].map(label=>label.textContent),['pod-01','pod-02','pod-03']);
assert.equal(figure.querySelectorAll('.plug-body').length,9);
assert.ok(!figure.querySelector('image'));
const title=h.querySelector('.hero-title');
title.getBoundingClientRect=()=>({top:h.documentElement.lang==='en'?152:142, bottom:318});
home.window.scrollTo=({top})=>{home.window.scrollY=Math.max(0,top);};
for (const [before,after] of [[0,0],[0,0],[260,250],[250,260]]) {
  home.window.scrollY=before;
  chooseLanguage(h);
  await settled();
  assert.equal(home.window.scrollY,after,'Keep the opening viewport at zero or retain the reading position');
}
passed.push('the inline cloud stack stays in the opening viewport when the language changes');

const features=[...h.querySelectorAll('.feature-open')];
assert.equal(features.length,6);
for (const button of features) {
  const target=h.getElementById(button.getAttribute('aria-controls'));
  const scene=button.closest('.feature').querySelector('svg[data-scene]').dataset.scene;
  assert.equal(target.id,'why-'+scene);
  assert.equal(target.querySelector('h2').textContent,button.textContent.trim());
  assert.equal(target.querySelector('.feature-preview use').getAttribute('href'),'#scene-'+scene);
  const guide=target.querySelector('a[href]');
  assert.ok(guide.pathname==='/guide.html' && guide.hash || pluginGuides.has(guide.pathname));
  if (!target.showModal) {
    target.showModal=()=>{target.open=true;};
    target.close=()=>{target.open=false;};
  }
  button.click();
  assert.ok(target.open);
  target.querySelector('.dialog-close').click();
  assert.ok(!target.open);
}
assert.equal(h.querySelector('.save-setting text').textContent,'Save');
assert.equal(h.querySelectorAll('.audit-entry').length,3);
assert.ok(h.querySelector('.log-rows .audit-lens'));
assert.equal(h.querySelector('.socket').innerHTML,h.querySelector('.module').innerHTML);
passed.push('six feature cards open the corresponding diagram, example and guide');

const components = [...h.querySelectorAll('.component-open')];
assert.equal(components.length,4);
for(const button of components) {
  const target = h.getElementById(button.getAttribute('aria-controls'));
  assert.equal(target.id,'component-'+button.closest('[data-component]').dataset.component);
  assert.equal(target.querySelector('h2').textContent,button.textContent.trim());
  assert.equal(target.querySelectorAll('dl dd').length,2);
  assert.equal(target.querySelectorAll('.capability-list li').length,3);
  assert.ok(target.querySelector('a[href^="/guide.html#"]'));
  if(!target.showModal) {
    target.showModal = ()=>{target.open=true;};
    target.close = ()=>{target.open=false;};
  }
  button.click();
  assert.ok(target.open);
  assert.equal(h.activeElement,target.querySelector('.dialog-close'));
  target.querySelector('.dialog-close').click();
  assert.ok(!target.open);
}
passed.push('four platform cards open the matching detail dialog, focus its close button and link to a guide');

const downloads = [...h.querySelectorAll('.download-button')];
assert.equal(downloads.length, 3+extensionCopy.length);
assert.deepEqual(downloads.slice(0,3).map(button=>button.textContent.trim()),
  ['Download Windows CLI','Download macOS CLI','Download offline bundle']);
const startUrl = home.window.location.href;
let requests = 0;
home.window.fetch = async () => { requests++; throw Error('Preview downloads must stay local'); };
// Check re-click and reset without waiting for UI timers or depending on wall time.
const pending = new Map();
let seq = 0;
home.window.setTimeout = (fn, delay) => { assert.ok(delay>=1500 && delay<=5000); pending.set(++seq,fn);return seq; };
home.window.clearTimeout = id => pending.delete(id);
for (const button of downloads) {
  assert.equal(button.type,'button');
  assert.ok(!button.hasAttribute('href')&&!button.hasAttribute('formaction'));
  const message = button.querySelector('[role=status]');
  assert.equal(message.textContent,'');
  button.click();
  button.click();
  assert.equal(pending.size,1);
  assert.equal(message.textContent,button.closest('dialog')?'Download unavailable':'Currently unavailable');
  assert.equal(h.querySelectorAll('.is-unavailable').length,1);
  const callback = [...pending.values()][0];
  callback();
  assert.equal(message.textContent,'');
  assert.equal(pending.size,0);
  assert.ok(!button.classList.contains('is-unavailable'));
}
assert.equal(requests,0);
assert.equal(home.window.location.href,startUrl);
passed.push('unavailable download buttons give only local feedback and reset after repeated clicks');
for (const category of ['management','infrastructure','utilities','all']) {
  const count=extensionCopy.filter(item=>category==='all'||item.category===category).length;
  h.querySelector(`[data-filter="${category}"]`).click();
  assert.equal(visibleRows().length,count);
  assert.equal(h.querySelector('.result-count').textContent,`${count} extension${count===1?'':'s'}`);
}
passed.push('all four catalog filters and counts');
h.querySelector('.nav-trigger').click();
assert.equal(h.querySelector('#extensions-menu').hidden,false);
h.dispatchEvent(new home.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
assert.equal(h.querySelector('#extensions-menu').hidden,true);
h.querySelector('[data-filter="utilities"]').click();
h.querySelector('.nav-trigger').click();
h.querySelector('#extensions-menu a[href="#extension-ipmi"]').click();
assert.equal(visibleRows().length,extensionCopy.length);
assert.equal(h.querySelector('#extensions-menu').hidden,true);
passed.push('dropdown keyboard close and navigation filter reset');
assert.equal(h.querySelectorAll('[data-extension]').length,extensionCopy.length);
for(const button of h.querySelectorAll('[data-extension]')) {
  const dialog = h.querySelector(`#detail-${button.dataset.extension}`);
  assert.ok(dialog);
  assert.ok(h.getElementById(dialog.getAttribute('aria-labelledby')));
  assert.equal(dialog.querySelectorAll('.capability-list li').length,3);
  const copy = extensionCopy.find(item=>item.key===button.dataset.extension);
  const draft = display.plugins.find(plugin => plugin.id===copy.id);
  assert.equal(draft.version,copy.reviewedVersion);
  assert.equal(h.querySelector(`#extension-${copy.key} .extension-name code`).textContent,'v'+draft.version);
  assert.deepEqual([...dialog.querySelectorAll('.extension-facts code')].map(code=>code.textContent),
    [draft.version,draft.compatibility.frameworkMinVersion,draft.compatibility.towerBuilds.join(', ')]);
  assert.equal(button.getAttribute('aria-controls'),dialog.id);
  assert.equal(dialog.querySelector('.badge').textContent,stageLabel);
  const guide = dialog.querySelector('a.plugin-guide');
  assert.equal(guide.getAttribute('href'),pluginPath(copy.id));
  assert.equal(guide.textContent.trim(),'Read the plugin guide');
  assert.equal(guide.target,'');
  assert.deepEqual([...dialog.querySelectorAll('a')],[guide]);
  assert.equal(guide.nextElementSibling.matches('button.button-dark.download-button'),true);
  assert.equal(guide.nextElementSibling.querySelector('.download-label').textContent.trim(),'Download plugin');
  // jsdom versions without native dialog support still exercise our click/focus handlers.
  if (!dialog.showModal) {
    dialog.showModal = () => { dialog.open = true; };
    dialog.close = () => { dialog.open = false; };
  }
  button.click();
  assert.ok(dialog.open);
  assert.equal(h.activeElement,dialog.querySelector('.dialog-close'));
  dialog.querySelector('.dialog-close').click();
  assert.ok(!dialog.open);
}
passed.push('preview details, compatibility, dialog focus, guide links and shared preview buttons');
assert.equal(h.querySelector('.issue, .issue-index, #troubleshooting'),null);
home.window.close();

const docs = await document('guide.html');
const d = docs.window.document;
assertPreviewOnly(d);
assert.equal(+(d.querySelector('[data-catalog-v4-count]').textContent),catalog.plugins.length);
assert.deepEqual([...d.querySelectorAll('.docs-sidebar .plugin-sidebar a')].map(link=>link.pathname),activePaths);
assert.ok(!d.querySelector('.status-table'));
assert.equal(d.querySelector('details.issue,#troubleshooting,.issue-index,a[href*="#troubleshooting"]'),null);
const guideLink=d.querySelector('.guides-heading a');
const guideToggle=d.querySelector('.guides-heading button[aria-controls="plugin-sidebar"]');
const guideList=d.getElementById('plugin-sidebar');
assert.ok(!guideToggle.hidden && !guideList.hidden);
guideToggle.click();
assert.equal(guideToggle.getAttribute('aria-expanded'),'false');
assert.ok(guideList.hidden);
guideLink.click();
await settled();
assert.equal(d.location.hash,'#plugin-guides');
assert.equal(d.activeElement,d.getElementById('plugin-guides'));
assert.equal(guideLink.getAttribute('aria-current'),'location');
assert.ok(guideList.hidden);
guideToggle.click();
assert.equal(guideToggle.getAttribute('aria-expanded'),'true');
assert.ok(!guideList.hidden);
assert.equal(d.location.hash,'#plugin-guides');
for (const item of guideExtensions) {
  const url=pluginPath(item.id);
  const plugin = await document(url.slice(1));
  const doc = plugin.window.document;
  assertPreviewOnly(doc);
  assert.equal(doc.querySelector('h1').textContent,item.name);
  const selected=[...doc.querySelectorAll('.plugin-sidebar [aria-current=page]')];
  assert.deepEqual(selected.map(link=>link.pathname),activeGuides.includes(item)?[url]:[]);
  const {version,compatibility}=item.development??item.preview;
  assert.equal(doc.querySelector('.extension-facts dt').textContent,item.development?'Plugin version':'Preview version');
  assert.deepEqual([...doc.querySelectorAll('.extension-facts code')].map(el=>el.textContent),
    [version,compatibility.frameworkMinVersion,compatibility.towerBuilds.join(', ')]);
  if (item.key==='policy') {
    assert.ok(doc.querySelector('.legacy-build')?.textContent.includes('cannot be installed'));
    assert.ok(!activePaths.includes(url));
  }
  if (item.key==='inspection') {
    assert.ok(doc.querySelector('.retired-guide a[href="/docs/plugins/skyline-health.html"]'));
    assert.ok(doc.querySelector('details.issue > #troubleshooting'));
  }
  assert.equal(doc.querySelectorAll('.plugin-content').length,1);
  assert.deepEqual([...doc.querySelectorAll('#usage li')].map(li=>li.textContent),item.steps);
  assert.ok(doc.querySelector('#scope').textContent.includes(item.detail));
  assert.ok(!doc.querySelector('a[href*="/blob/"]'));
  chooseLanguage(doc);
  await settled();
  assert.equal(doc.documentElement.lang,'zh-CN');
  assert.equal(doc.title,languageData.messages[item.name]+' — Rivetin');
  assert.equal(doc.querySelector('h1').textContent,languageData.messages[item.name]);
  assert.deepEqual([...doc.querySelectorAll('#usage li')].map(li=>li.textContent),item.steps.map(step=>languageData.messages[step]));
  assert.equal(doc.location.pathname,url);
  assertPreviewOnly(doc);
  plugin.window.close();
}
passed.push('guide links and folding operate independently, and retired guides retain direct URLs');
// Exercise in-place navigation with the actual built pages and no network.
const reader=await document('guide.html');
const win=reader.window, doc=win.document;
const header=doc.querySelector('.site-header');
const sidebar=doc.querySelector('.docs-sidebar');
const initialArticle=doc.querySelector('.docs-content');
const originalFetch=win.fetch;
const pagesByPath=new Map(await Promise.all([...pluginGuides].map(async p=>[p,await readFile(path.join(root,'dist',p.slice(1)),'utf8')])));
const readerRequests=[];
const asHtml=path=>({ok:true,headers:{get:()=> 'text/html; charset=UTF-8'},text:async()=>pagesByPath.get(path)});
const loadGuide=async (url,options)=>{
  if (!pagesByPath.has(url)) return originalFetch(url,options);
  assert.equal(options.mode,'same-origin');
  assert.equal(options.redirect,'error');
  readerRequests.push(url);
  return asHtml(url);
};
const selectGuide=async (url,source=sidebar)=>{
  source.querySelector('a[href="'+url+'"]').click();
  await settled();
  assert.equal(doc.querySelector('.site-header'),header);
  assert.equal(doc.querySelector('.docs-sidebar'),sidebar);
  assert.equal(doc.querySelectorAll('.docs-content').length,1);
  assert.equal(doc.querySelector('.docs-content').getAttribute('aria-busy'),null);
};
const checkGuide=async (item,code,source=sidebar)=>{
  const pack=packs.get(code);
  const local=text=>pack?.messages[text]??text;
  const url=pluginPath(item.id);
  await selectGuide(url,source);
  assert.equal(doc.location.pathname,url);
  assert.equal(doc.location.hash,'');
  assert.equal(doc.activeElement,doc.querySelector('.plugin-content'));
  assert.equal(doc.querySelector('.docs-content').dataset.page,url);
  assert.ok(doc.querySelector('.reader-error').hidden);
  assert.equal(doc.title,local(item.name)+' — Rivetin');
  assert.equal(doc.querySelector('h1').textContent,local(item.name));
  assert.equal(sidebar.querySelector('[aria-current="page"]').textContent.trim(),local(item.name));
  assert.deepEqual([...doc.querySelectorAll('#usage li')].map(li=>li.textContent),item.steps.map(local));
  assert.ok(doc.querySelector('#scope').textContent.includes(local(item.detail)));
  const issue=troubleshooting[item.key];
  assert.equal(doc.querySelector('.issue-index,section#troubleshooting,a[href*="#troubleshooting"]'),null);
  const section=doc.querySelector('.plugin-content #scope details.issue > #troubleshooting');
  const toggle=section.parentElement.querySelector('summary');
  assert.equal(toggle.textContent,local(issue.title[0]));
  assert.ok(!section.parentElement.open);
  toggle.click();
  assert.ok(section.parentElement.open);
  toggle.click();
  assert.deepEqual([...section.querySelectorAll('p')].map(p=>p.textContent),issue.checks.map(([text])=>local(text)));
  assert.deepEqual([...section.querySelectorAll('code')].map(c=>c.textContent),issue.builds??[item.reviewedVersion]);
  if (item.key==='topology') {
    for (const text of [item.requirements,item.validation,item.downloadNotice]) {
      assert.ok(doc.querySelector('#scope').textContent.includes(local(text)));
    }
    assert.match(doc.querySelector('.topology-example figcaption').textContent,/VLAN 10.*VLAN 20/u);
    assert.equal(doc.querySelector('.plugin-content .download-button'),null);
  }
  assertPreviewOnly(doc);
};
doc.querySelector('[data-os="1"]').click();
const immutableCode=[...initialArticle.querySelectorAll('code')].map(e=>e.textContent);
const mainTitle=doc.title;
const [firstPath,secondPath]=activePaths;
for (const fake of [
  {ok:false},
  {...asHtml(firstPath),headers:{get:()=>'text/plain'}},
  asHtml(secondPath)
]) {
  win.fetch=async()=>fake;
  await selectGuide(firstPath);
  assert.equal(doc.location.pathname,'/guide.html');
  assert.equal(doc.querySelector('.docs-content'),initialArticle);
  assert.ok(!doc.querySelector('.reader-error').hidden);
}
let completeSlow,signal;
win.fetch=(url,options)=>url!==firstPath?loadGuide(url,options):new Promise(resolve=>{
  completeSlow=resolve;
  signal=options.signal;
});
sidebar.querySelector('a[href="'+firstPath+'"]').click();
await checkGuide(activeGuides[1],'en');
assert.ok(signal.aborted);
completeSlow(asHtml(firstPath));
await settled();
assert.equal(doc.location.pathname,secondPath);
win.fetch=loadGuide;
for (const code of [...packs.keys(),'en']) {
  await verifyChoice(doc,code);
  const pack=packs.get(code);
  const local=text=>pack?.messages[text]??text;
  for (const item of activeGuides) {
    await selectGuide('/guide.html#plugin-guides');
    const index=doc.querySelector('#plugin-guides .guide-index');
    assert.equal(doc.activeElement,index.parentElement);
    assert.equal(doc.querySelector('.guides-heading [aria-current=location]').textContent,local('Plugin guides'));
    assert.deepEqual([...index.querySelectorAll('a')].map(a=>a.pathname),activePaths);
    const link=index.querySelector('a[href="'+pluginPath(item.id)+'"]');
    assert.equal(link.querySelector('strong').textContent,local(item.name));
    assert.equal(link.querySelector('span span').textContent,local(item.description));
    assert.equal(link.querySelectorAll(':scope > svg').length,2);
    await checkGuide(item,code,index);
  }
  await selectGuide('/guide.html#installation');
  assert.equal(doc.querySelector('.docs-content'),initialArticle);
  assert.equal(doc.title,pack?.messages[mainTitle]??mainTitle);
  assert.equal(doc.location.hash,'#installation');
  assert.equal(doc.querySelectorAll('details.issue').length,0);
  assert.equal(doc.querySelector('[role="tab"][aria-selected="true"]').textContent,'macOS');
  assert.deepEqual([...doc.querySelectorAll('code')].map(e=>e.textContent),immutableCode);
  assert.equal(doc.querySelector('.copy-code').textContent,pack?.messages.Copy??'Copy');
  assert.equal(doc.querySelector('.copy-code').getAttribute('aria-label'),
    (pack?.ui.copy??'Copy {item}').replace('{item}',pack?.messages['Check files in PowerShell']??'Check files in PowerShell'));
  for (const p of doc.querySelectorAll('.docs-content p:has(code)')) {
    let index=0;
    const paragraph=[...p.childNodes].map(n=>n.nodeName==='CODE'?'{'+(index++)+'}':n.textContent).join('');
    assert.ok(pack?Object.values(pack.richMessages).includes(paragraph):Object.hasOwn(languageData.richMessages,paragraph),paragraph);
  }
  assertPreviewOnly(doc);
}
assert.equal(readerRequests.length,activePaths.length);
assert.deepEqual(new Set(readerRequests),new Set(activePaths));
reader.window.close();
passed.push('guides in every language share one sidebar, reject wrong and late responses and preserve the selected CLI and inline code');
passed.push('six localized directories link to the top of each guide, with advice inside the guide');
const oldIndex=await document('guide.html',w=>{
  w.matchMedia=()=>({matches:true,addEventListener(){}});
  w.requestAnimationFrame=callback=>callback();
  w.fetch=async url=>asHtml(url);
  w.history.replaceState(null,'','#troubleshooting');
});
assert.equal(oldIndex.window.location.hash,'#plugin-guides');
const phone=oldIndex.window.document;
assert.ok(phone.querySelector('#plugin-sidebar').hidden);
phone.querySelector('.guides-heading button').click();
assert.ok(!phone.querySelector('#plugin-sidebar').hidden);
phone.querySelector('.guides-heading a').click();
await settled();
assert.ok(phone.querySelector('#plugin-sidebar').hidden);
assert.equal(phone.activeElement.id,'plugin-guides');
const lastGuide=phone.querySelector('.guide-index li:last-child a');
lastGuide.click();
await settled();
assert.equal(phone.location.pathname,lastGuide.pathname);
assert.equal(phone.activeElement,phone.querySelector('.plugin-content'));
oldIndex.window.history.replaceState(null,'','/guide.html#plugin-guides');
oldIndex.window.dispatchEvent(new oldIndex.window.PopStateEvent('popstate'));
await settled();
assert.equal(phone.activeElement,lastGuide);
assert.ok(phone.querySelector('.reader-error').hidden);
oldIndex.window.close();
const oldHealth=await document('guide.html',w=>{
  w.history.replaceState(null,'','#troubleshooting-health');
  w.fetch=async url=>asHtml(url);
});
await settled();
assert.equal(oldHealth.window.location.pathname,'/docs/plugins/skyline-health.html');
assert.equal(oldHealth.window.location.hash,'#troubleshooting');
assert.ok(oldHealth.window.document.querySelector('details.issue[open] > #troubleshooting'));
oldHealth.window.close();
for (const path of pluginGuides) {
  const deep=await document(path.slice(1),w=>w.history.replaceState(null,'','#troubleshooting'));
  assert.equal(deep.window.location.hash,'#troubleshooting');
  assert.ok(deep.window.document.querySelector('details.issue[open] > #troubleshooting'));
  deep.window.close();
}
passed.push('old bookmarks reach the plugin list or reveal the requested in-guide advice');
const cliBlocks = [...d.querySelectorAll('[data-cli-command]')];
assert.equal(cliBlocks.length,2);
const allCommandsUse = prefix => cliBlocks.every(code=>code.textContent.split('\n').every(line=>line === prefix || line.startsWith(prefix+' ')));
assert.ok(allCommandsUse('.\\rivetin-cli.exe'));
assert.equal(d.querySelectorAll('[data-os]').length,2);
d.querySelector('[data-os="1"]').click();
assert.ok(allCommandsUse('./rivetin-cli'));
assert.equal(d.querySelectorAll('[role="tabpanel"]:not([hidden])').length,1);
d.querySelector('[data-os="1"]').dispatchEvent(new docs.window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
assert.ok(allCommandsUse('.\\rivetin-cli.exe'));
assert.equal(d.querySelector('[role="tab"][aria-selected="true"]').textContent,'Windows');
assert.equal(d.activeElement,d.querySelector('[data-os="0"]'));
assert.ok(cliBlocks.some(code=>code.textContent.includes('verify --bundle ./rivetin-platform.tar --tower-build 4.10.0')));
assert.ok(d.getElementById('panel-0').querySelector('code').textContent.includes('Get-FileHash'));
assert.ok(d.getElementById('panel-1').querySelector('code').textContent.includes('shasum -a 256'));
assert.ok([...d.querySelectorAll('.code-block code')].some(code=>code.textContent.startsWith('bash Rivetin/installer/CLI/rust/build.sh')));
passed.push('platform executable paths, keyboard tabs and offline checks');
let copied;
Object.defineProperty(docs.window.navigator,'clipboard',{configurable:true,value:{writeText:async text=>{copied=text;}}});
const button = cliBlocks[0].closest('.code-block').querySelector('.copy-code');
button.click();
await settled();
assert.equal(button.textContent,'Copied');
assert.equal(copied,cliBlocks[0].textContent);
assert.ok(copied.startsWith('.\\rivetin-cli.exe version'));
passed.push('copy uses the currently selected platform command (memory mock)');
Object.defineProperty(docs.window.navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('clipboard unavailable');}}});
button.click();
await settled();
assert.equal(button.textContent,'Select code');
assert.equal(docs.window.getSelection().toString(),cliBlocks[0].textContent);
passed.push('unavailable clipboard selects the command text');
docs.window.close();

const drifted = structuredClone({extensions:display.plugins});
drifted.extensions[0].version = '9.9.9';
assert.throws(()=>attachProjectState(drifted),/Review website copy/u);
passed.push('a changed source version requires copy review');

const bilingualHome=await document('index.html');
const bh=bilingualHome.window.document;
bilingualHome.window.location.hash='#extension-ipmi';
const homeUrl=bilingualHome.window.location.href;
bh.querySelector('[data-filter="infrastructure"]').click();
const primaryDownload = bh.querySelector('.platform-downloads button');
primaryDownload.click();
const beforeLinks=[...bh.querySelectorAll('a[href]')].map(a=>a.href);
const beforeVersions=[...bh.querySelectorAll('code')].map(code=>code.textContent);
chooseLanguage(bh);
await settled();
assert.equal(bh.documentElement.lang,'zh-CN');
assertPreviewOnly(bh);
assert.match(bh.querySelector('.hero-side p').textContent,/SmartX 基础设施.*模块化平台/u);
assert.equal(bh.querySelector('#platform .section-label').textContent,'为什么选择 Rivetin');
assert.equal(bh.querySelector('.preview-status span').textContent.trim(),languageData.messages[stageLabel]);
assert.equal(bh.querySelector('.community-section h2').textContent,'独立开发为实用而生');
assert.equal(primaryDownload.querySelector('[role=status]').textContent,'暂不可用');
assert.ok([...bh.querySelectorAll('.extension-dialog[id^="detail-"] .badge')].every(item=>item.textContent===languageData.messages[stageLabel]));
for (const dialog of bh.querySelectorAll('.extension-dialog[id^="detail-"]')) {
  assert.equal(dialog.querySelector('.plugin-guide').textContent.trim(),'阅读插件指南');
  const btn = dialog.querySelector('.download-button');
  assert.equal(btn.querySelector('.download-label').textContent.trim(),'下载插件');
  btn.click();
  assert.equal(btn.querySelector('[role=status]').textContent,'下载暂不可用');
  dialog.dispatchEvent(new bilingualHome.window.Event('close'));
  assert.equal(btn.querySelector('[role=status]').textContent,'');
}
assert.deepEqual([...bh.querySelectorAll('a[href]')].map(a=>a.href),beforeLinks);
assert.deepEqual([...bh.querySelectorAll('code')].map(code=>code.textContent),beforeVersions);
assert.equal(bilingualHome.window.location.href,homeUrl);
assert.equal(bh.querySelector('.result-count').textContent,extensionCopy.filter(x=>x.category==='infrastructure').length+' 个扩展');
bh.querySelector('.mobile-toggle').click();
assert.equal(bh.querySelector('.mobile-toggle').getAttribute('aria-label'),'关闭导航');
bh.dispatchEvent(new bilingualHome.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
assert.equal(bh.querySelector('.mobile-toggle').getAttribute('aria-label'),'打开导航');
chooseLanguage(bh);
await settled();
assert.equal(bh.documentElement.lang,'en');
assert.equal(bh.querySelector('.result-count').textContent,extensionCopy.filter(x=>x.category==='infrastructure').length+' extensions');
assert.equal(primaryDownload.querySelector('[role=status]').textContent,'Currently unavailable');
assert.equal(bilingualHome.window.location.href,homeUrl);
bilingualHome.window.close();
const bilingualDocs=await document('guide.html');
const bd=bilingualDocs.window.document;
bd.querySelector('[data-os="1"]').click();
const originalCode=[...bd.querySelectorAll('code')].map(code=>code.textContent);
const docsUrl=bilingualDocs.window.location.href;
chooseLanguage(bd);
await settled();
assert.equal(bd.documentElement.lang,'zh-CN');
assertPreviewOnly(bd);
assert.deepEqual([...bd.querySelectorAll('code')].map(code=>code.textContent),originalCode);
assert.equal(bd.querySelector('[role="tab"][aria-selected="true"]').textContent,'macOS');
assert.equal(bilingualDocs.window.location.href,docsUrl);
let chineseCopy;
Object.defineProperty(bilingualDocs.window.navigator,'clipboard',{value:{writeText:async text=>{chineseCopy=text;}}});
const chineseButton=bd.querySelector('[data-cli-command]').closest('.code-block').querySelector('.copy-code');
chineseButton.click();
await settled();
assert.equal(chineseButton.textContent,'已复制');
assert.equal(chineseCopy,bd.querySelector('[data-cli-command]').textContent);
assert.ok(chineseCopy.startsWith('./rivetin-cli version'));
chooseLanguage(bd);
await settled();
assert.equal(bd.documentElement.lang,'en');
assert.deepEqual([...bd.querySelectorAll('code')].map(code=>code.textContent),originalCode);
bilingualDocs.window.close();
passed.push('same-URL language switching preserves hash, filter, selected platform and command bytes');
// Every language uses the same document, link targets and code snippets.
async function verifyChoice(doc,code) {
  chooseLanguage(doc,code);
  await settled();
  const menu=doc.querySelector('.language-menu');
  assert.equal(doc.documentElement.lang,code);
  assert.ok(menu.hidden && !menu.hasAttribute('aria-busy'));
  assert.equal(doc.querySelector('[data-language-switch]').getAttribute('aria-expanded'),'false');
  assert.deepEqual([...menu.querySelectorAll('[aria-pressed=true]')].map(el=>el.lang),[code]);
  assert.equal(doc.defaultView.sessionStorage.getItem('rivetin.site.language'),code);
  assert.equal(doc.querySelector('[data-language-switch]').title,packs.get(code)?.ui.language??'Choose language');
}
const localHome=await document('index.html');
const page=localHome.window.document;
const translateFetch=localHome.window.fetch;
const fetched=[];
localHome.window.fetch=(input,options)=>{
  fetched.push(input);
  return translateFetch(input,options);
};
page.querySelector('.nav-trigger').click();
page.querySelector('[data-language-switch]').click();
assert.ok(page.querySelector('#extensions-menu').hidden);
assert.equal(page.querySelector('.language-menu').hidden,false);
assert.deepEqual([...page.querySelectorAll('[data-locale]')].map(el=>el.lang),languages);
assert.equal(fetched.length,0);
page.querySelector('main').click();
assert.ok(page.querySelector('.language-menu').hidden);
const pageTitle=page.title;
const pageVersions=[...page.querySelectorAll('code')].map(e=>e.textContent);
const homeLinks=[...page.querySelectorAll('a[href]')].map(e=>e.href);
const homeLabels=[...page.querySelectorAll('.feature-open,.component-open,.extension-title h3')].map(e=>e.textContent.trim());
const managementCount=extensionCopy.filter(x=>x.category==='management').length;
page.querySelector('[data-filter="management"]').click();
for (const code of [...packs.keys(),'en','fr','ru','en']) {
  await verifyChoice(page,code);
  const pack=packs.get(code);
  const local=value=>pack?.messages[value]??value;
  assert.equal(page.title,local(pageTitle));
  assert.equal(page.querySelector('.preview-status span').textContent.trim(),local(stageLabel));
  assert.equal(page.querySelector('.save-setting text').textContent,local('Save'));
  assert.equal(page.querySelector('.result-count').textContent,(pack?.ui.count[new Intl.PluralRules(code).select(managementCount)]??pack?.ui.count.other??'{n} extensions').replace('{n}',String(managementCount)));
  assert.equal(page.querySelectorAll('.extension-row:not([hidden])').length,managementCount);
  assert.deepEqual([...page.querySelectorAll('.feature-open,.component-open,.extension-title h3')].map(e=>e.textContent.trim()),homeLabels.map(local));
  assert.deepEqual([...page.querySelectorAll('code')].map(e=>e.textContent),pageVersions);
  assert.deepEqual([...page.querySelectorAll('a[href]')].map(e=>e.href),homeLinks);
  for (const opener of page.querySelectorAll('[aria-haspopup="dialog"]')) {
    const dialog=page.getElementById(opener.getAttribute('aria-controls'));
    const heading=dialog.querySelector('h2').textContent;
    if (opener.matches('.extension-open')) {
      assert.equal(heading,opener.closest('.extension-row').querySelector('h3').textContent.trim());
      assert.equal(opener.getAttribute('aria-label'),(pack?.ui.view??'View {item}').replace('{item}',heading));
    } else assert.equal(heading,opener.textContent.trim());
  }
  for (const download of page.querySelectorAll('.download-button')) {
    if (download.closest('dialog')) assert.equal(download.querySelector('.download-label').textContent.trim(),local('Download plugin'));
    download.click();
    const status=download.querySelector('.download-result').textContent;
    assert.equal(status,download.closest('dialog')?(pack?.ui.pluginUnavailable??'Download unavailable'):(pack?.ui.unavailable??'Currently unavailable'));
  }
  assertPreviewOnly(page);
}
assert.equal(fetched.length,packs.size);
assert.equal(new Set(fetched).size,packs.size);
localHome.window.close();
passed.push('six languages, native menu selection, five on-demand requests, translated controls and unchanged version values');

for (const [type,expected] of [['navigate',['installation']],['back_forward',[]],['reload',[]]]) {
  const targets=[];
  const initial=await document('guide.html',w=>{
    w.history.replaceState(null,'','#installation');
    w.performance.getEntriesByType=()=>[{type}];
    w.sessionStorage.setItem('rivetin.site.language','ja');
    w.HTMLElement.prototype.scrollIntoView=function(){targets.push(this.id);};
  });
  await settled();
  assert.equal(initial.window.document.documentElement.lang,'ja');
  assert.deepEqual(targets,expected);
  initial.window.close();
}
passed.push('a remembered language honors direct section links without overriding history scroll restoration');

// The browser has already compensated for most of the translated layout.
// A symptom in a plugin guide should stay at the same reading height.
const scrolled=await document(pluginPath(extensionCopy[0].id).slice(1));
const reading=scrolled.window.document;
const symptom=reading.querySelector('.issue summary');
scrolled.window.scrollY=2500;
scrolled.window.scrollTo=({top})=>{scrolled.window.scrollY=top;};
symptom.getBoundingClientRect=()=>({top:reading.documentElement.lang==='en'?110:116,bottom:190});
reading.addEventListener('site-language',()=>{scrolled.window.scrollY=2850;});
chooseLanguage(reading);
await settled();
assert.equal(scrolled.window.scrollY,2856);
scrolled.window.close();
passed.push('language switching preserves the reading position after browser scroll anchoring');

const rapid=await document('index.html');
const rw=rapid.window;
const rapidDoc=rw.document;
const getPack=rw.fetch;
let finishSlow;
rw.fetch=input=>input.includes('/ja.json')?new Promise(resolve=>{finishSlow=resolve;}):getPack(input);
chooseLanguage(rapidDoc,'ja');
await verifyChoice(rapidDoc,'fr');
finishSlow({ok:true,json:async()=>packs.get('ja')});
await settled();
assert.equal(rapidDoc.documentElement.lang,'fr');
assert.equal(rapidDoc.title,packs.get('fr').messages[pageTitle]);
rw.fetch=async()=>({ok:true,json:async()=>packs.get('ru')});
chooseLanguage(rapidDoc,'de');
await settled();
assert.equal(rapidDoc.documentElement.lang,'fr');
assert.equal(rapidDoc.querySelector('.language-error').textContent,packs.get('fr').ui.error);
rw.fetch=getPack;
await verifyChoice(rapidDoc,'de');
rapid.window.close();
passed.push('the last language choice wins, invalid language files preserve the current page and can be retried');
const missing=await document('404.html');
const errorPage=missing.window.document;
assertPreviewOnly(errorPage);
for (const code of [...packs.keys(),'en']) {
  await verifyChoice(errorPage,code);
  assert.equal(errorPage.title,packs.get(code)?.messages['Page not found — Rivetin']??'Page not found — Rivetin');
  assertPreviewOnly(errorPage);
}
missing.window.close();
passed.push('the error page offers all six languages without exposing artifacts');
const unavailableLanguage=await document('index.html');
const ud=unavailableLanguage.window.document;
const workingFetch=unavailableLanguage.window.fetch;
unavailableLanguage.window.fetch=async()=>{throw new Error('network unavailable');};
chooseLanguage(ud);
await settled();
assert.equal(ud.documentElement.lang,'en');
assert.equal(ud.querySelector('[data-language-switch]').disabled,false);
assert.equal(ud.querySelector('.language-error').hidden,false);
assert.equal(ud.querySelector('.language-menu').hidden,false);
unavailableLanguage.window.fetch=workingFetch;
chooseLanguage(ud);
await settled();
assert.equal(ud.documentElement.lang,'zh-CN');
unavailableLanguage.window.close();
passed.push('failed language download keeps English readable and permits an explicit retry');
assert.deepEqual(errors,[],'Unexpected application errors in offline DOM checks');
console.log(JSON.stringify({result:'PASS',mode:'offline DOM; no network or visual rendering',groups:passed},null,2));

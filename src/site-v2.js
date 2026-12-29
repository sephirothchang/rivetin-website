// Keep old extension bookmarks usable without adding retired entries to current filters.
if (location.pathname==='/' || location.pathname==='/index.html') {
  const bookmarks = new Map([
    ['#extension-backup','/docs/plugins/cloudtower-backup.html'],
    ['#extension-inspection','/docs/plugins/auto-inspection.html'],
    ['#extension-policy','/docs/plugins/security-policy-converter.html']
  ]);
  function openHistoricalGuide() {
    const guide=bookmarks.get(location.hash);
    if (guide && !document.getElementById(location.hash.slice(1))) location.replace(guide);
  }
  openHistoricalGuide();
  window.addEventListener('hashchange',openHistoricalGuide);
}
const languageLink = document.querySelector('[data-language-switch]');
const picker = languageLink.closest('.language-picker');
const languageMenu = picker.querySelector('.language-menu');
const languageError = picker.querySelector('.language-error');
const choices = new Map([...picker.querySelectorAll('[data-locale]')].map(button=>[button.dataset.locale,button]));
const englishUI = {
  language:'Choose language', error:'Could not load this language. Select it again to retry.',
  copied:'Copied', select:'Select code', unavailable:'Currently unavailable', pluginUnavailable:'Download unavailable',
  count:{one:'{n} extension',other:'{n} extensions'}, view:'View {item}', copy:'Copy {item}',
};
let locale='en';
let dictionary;
let englishTitle = document.title;
const descriptionMeta = document.querySelector('meta[name="description"]');
let englishDescription = descriptionMeta?.content;
const translationsByRoot = new WeakMap();
const languageFiles = new Map();
let selection=0;
let ui=englishUI;

async function loadLanguage(code) {
  const file=choices.get(code).dataset.translations;
  const abort=new AbortController();
  const timeout=setTimeout(()=>abort.abort(),10000);
  try {
    const response=await fetch(file,{mode:'same-origin',credentials:'omit',redirect:'error',signal:abort.signal});
    if (!response.ok) throw Error('Language unavailable');
    const pack=await response.json();
    if (pack?.locale!==code || !pack.messages || !pack.labels || !pack.richMessages ||
        !pack.ui?.count?.other || !pack.ui.language || !pack.ui.view || !pack.ui.copy) throw Error('Unexpected language pack');
    return pack;
  } finally {
    clearTimeout(timeout);
  }
}

function translated(text) {
  if (!dictionary) return text;
  if (Object.hasOwn(dictionary.messages,text)) return dictionary.messages[text];
  if (Object.hasOwn(dictionary.labels,text)) return dictionary.labels[text];
  if (text.startsWith('View ')) return dictionary.ui.view.replace('{item}',translated(text.slice(5)));
  if (text.startsWith('Copy ')) return dictionary.ui.copy.replace('{item}',translated(text.slice(5)));
  return text;
}

function collectTranslationEntries(root) {
  const paragraphs=[];
  const richElements=new Set();
  for (const element of root.querySelectorAll('p')) {
    if (!element.querySelector('code')) continue;
    const code=[];
    const key=[...element.childNodes].map(node=>node.nodeName==='CODE'?'{' + (code.push(node)-1) + '}':node.textContent).join('');
    if (!Object.hasOwn(dictionary.richMessages,key)) continue;
    paragraphs.push({element,key,code});
    richElements.add(element);
  }
  const texts=[];
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node=walker.currentNode,parent=node.parentElement;
    if (!parent || parent.closest('pre,code,script,style,.language-picker,#dev-workspace,.copy-code,.result-count,.download-result') ||
        richElements.has(parent.closest('p'))) continue;
    const english=node.nodeValue,key=english.trim();
    if (key) texts.push({node,english,key});
  }
  const attributes=[root,...root.querySelectorAll('[aria-label]')]
    .filter(element=>element.hasAttribute('aria-label') && !element.closest('.language-picker,#dev-workspace') && element!==mobileButton)
    .map(element=>({element,english:element.getAttribute('aria-label')}));
  return {paragraphs,texts,attributes};
}

function translateRoot(root) {
  let entries=translationsByRoot.get(root);
  if (!entries) {
    if (!dictionary) return;
    entries=collectTranslationEntries(root);
    translationsByRoot.set(root,entries);
  }
  // Translations are plain text. Only existing code nodes fill the numbered
  // slots, so switching languages cannot create markup or change commands.
  for (const {element,key,code} of entries.paragraphs) {
    const value=dictionary?.richMessages[key] ?? key;
    element.replaceChildren(...value.split(/\{(\d+)\}/u).map((part,i)=>i%2 ? code[Number(part)] : part));
  }
  for (const {node,english,key} of entries.texts) node.nodeValue=english.replace(key,()=>translated(key));
  for (const {element,english} of entries.attributes) element.setAttribute('aria-label',translated(english));
}
function updatePageTitle() {
  document.title=translated(englishTitle);
  if (descriptionMeta) descriptionMeta.content=translated(englishDescription);
}
function updateCount() {
  const count=document.querySelector('.result-count');
  if (!count) return;
  const n=document.querySelectorAll('.extension-row:not([hidden])').length;
  const form=new Intl.PluralRules(locale).select(n);
  count.textContent=(ui.count[form]??ui.count.other).replace('{n}',String(n));
}
function updateLocaleUI() {
  ui={...(dictionary?.ui??englishUI),open:translated('Open navigation'),close:translated('Close navigation'),copy:translated('Copy')};
  mobileButton?.setAttribute('aria-label',mobileButton.getAttribute('aria-expanded')==='true'?ui.close:ui.open);
  updateCount();
  document.querySelectorAll('.copy-code').forEach(button=>{button.textContent=ui[button.dataset.copyState||'copy'];});
  document.querySelectorAll('.download-button.is-unavailable').forEach(showDownloadStatus);
  languageLink.title=ui.language;
  languageLink.setAttribute('aria-label',ui.language);
  for (const [code,button] of choices) button.setAttribute('aria-pressed',String(code===locale));
}
async function setLanguage(code,remember=true) {
  if (!choices.has(code)) return;
  const request=++selection;
  // A saved language may finish loading while the browser is still scrolling
  // to a fragment. Retain that destination only on a fresh navigation.
  const fragment=!remember && location.hash && performance.getEntriesByType?.('navigation')[0]?.type==='navigate'
    ? document.getElementById(location.hash.slice(1)) : null;
  languageError.hidden=true;
  languageMenu.setAttribute('aria-busy','true');
  try {
    if (code!=='en' && !languageFiles.has(code)) {
      languageFiles.set(code,loadLanguage(code).catch(error=>{languageFiles.delete(code);throw error;}));
    }
    const pack=await languageFiles.get(code);
    if (request!==selection) return;
    if (code!==locale) applyLanguage(code,pack);
    if (fragment) {
      // Wait until the translated text has actually been laid out. Otherwise
      // a late font swap or the browser's initial scroll can displace the target.
      if (document.readyState!=='complete') await new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));
      if (window.requestAnimationFrame) await new Promise(resolve=>window.requestAnimationFrame(resolve));
      await document.fonts?.ready;
      if (request!==selection) return;
      if (fragment.isConnected && location.hash.slice(1)===fragment.id) {
        fragment.scrollIntoView({behavior:'instant',block:'start'});
      }
    }
    if (remember) {
      closeLanguages();
      try { sessionStorage.setItem('rivetin.site.language',code); } catch {}
    }
  } catch {
    if (request!==selection) return;
    languageError.textContent=ui.error;
    languageError.hidden=false;
  } finally {
    if (request===selection) languageMenu.removeAttribute('aria-busy');
  }
}
function applyLanguage(code,pack) {
  // At the top there is no reading offset to restore. A different headline
  // height must not scroll the start of the next section into the viewport.
  let anchor, anchorTop;
  if (window.scrollY > 0) {
    const candidates = document.querySelectorAll(
      '.hero-title,.release-overview,.component-grid article,.platform-downloads,.start-section,.feature,' +
      '.extension-row,.section-heading,.docs-content h1,.docs-content h2,.docs-content p,.guide-index a,.issue summary,.code-block'
    );
    for (const item of candidates) {
      const {top,bottom}=item.getBoundingClientRect();
      if (bottom<=100 || top>=innerHeight) continue;
      if (!anchor || Math.abs(top-110)<Math.abs(anchorTop-110)) {
        anchor=item;
        anchorTop=top;
      }
    }
  }
  locale=code;
  dictionary=pack;
  document.documentElement.lang=code;
  // The shared chrome and each article keep separate English originals.
  const roots=document.querySelector('.docs-layout')
    ? document.querySelectorAll('body > :not(.docs-layout), .docs-layout > *')
    : [document.body];
  roots.forEach(translateRoot);
  updatePageTitle();
  updateLocaleUI();
  document.dispatchEvent(new Event('site-language'));
  // Layout may already have moved the viewport to keep the same text in view.
  // Correct only the remaining displacement from the new scroll position.
  const delta=anchor?.isConnected?anchor.getBoundingClientRect().top-anchorTop:0;
  if (delta) window.scrollTo({top:window.scrollY+delta,behavior:'instant'});
}
function closeLanguages() {
  languageLink.setAttribute('aria-expanded','false');
  languageMenu.hidden=true;
}
languageLink.addEventListener('click',()=>{
  if (!languageMenu.hidden) return closeLanguages();
  closeDropdown();
  closeMobile();
  languageLink.setAttribute('aria-expanded','true');
  languageMenu.hidden=false;
});
for (const [code,button] of choices) button.addEventListener('click',()=>setLanguage(code));

const dropdownButton = document.querySelector('.nav-trigger');
const dropdown = document.querySelector('.nav-popover');
const mobileButton = document.querySelector('.mobile-toggle');
const mobileMenu = document.querySelector('.mobile-menu');

function closeDropdown() {
  dropdownButton?.setAttribute('aria-expanded','false');
  if(dropdown) dropdown.hidden = true;
}
function closeMobile() {
  mobileButton?.setAttribute('aria-expanded','false');
  mobileButton?.setAttribute('aria-label',ui.open);
  if(mobileMenu) mobileMenu.hidden = true;
}
dropdownButton?.addEventListener('click',()=>{
  const open = dropdownButton.getAttribute('aria-expanded') !== 'true';
  dropdownButton.setAttribute('aria-expanded',String(open));
  dropdown.hidden = !open;
});
mobileButton?.addEventListener('click',()=>{
  const open = mobileButton.getAttribute('aria-expanded') !== 'true';
  mobileButton.setAttribute('aria-expanded',String(open));
  mobileButton.setAttribute('aria-label',open?ui.close:ui.open);
  mobileMenu.hidden = !open;
});
dropdown?.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeDropdown));
dropdown?.querySelectorAll('a[href*="#extension-"]').forEach(link=>link.addEventListener('click',()=>{
  document.querySelector('[data-filter="all"]')?.click();
}));
mobileMenu?.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMobile));
document.addEventListener('click',event=>{
  if(!event.target.closest('.nav-dropdown')) closeDropdown();
  if(!picker.contains(event.target)) closeLanguages();
});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape') return;
  if(!languageMenu.hidden) { closeLanguages(); languageLink.focus(); }
  if(dropdownButton?.getAttribute('aria-expanded')==='true') { closeDropdown(); dropdownButton.focus(); }
  if(mobileButton?.getAttribute('aria-expanded')==='true') { closeMobile(); mobileButton.focus(); }
});
matchMedia('(min-width:900px)').addEventListener('change',event=>{
  if(event.matches) closeMobile(); else closeDropdown();
});

// Keep the label in place for translation and sizing. The feedback is local
// to the chosen button and never resolves a URL or starts a request.
function showDownloadStatus(button) {
  const plugin = button.closest('dialog');
  button.querySelector('.download-result').textContent=plugin ? ui.pluginUnavailable : ui.unavailable;
}
document.querySelectorAll('.download-button').forEach(button=>{
  let resetTimer;
  const reset=()=>{
    window.clearTimeout(resetTimer);
    button.classList.remove('is-unavailable');
    button.querySelector('.download-result').textContent='';
  };
  button.addEventListener('click',()=>{
    window.clearTimeout(resetTimer);
    button.classList.add('is-unavailable');
    showDownloadStatus(button);
    resetTimer=window.setTimeout(reset,2500);
  });
  button.closest('dialog')?.addEventListener('close',reset);
});

document.querySelectorAll('[data-filter]').forEach(button=>{
  button.addEventListener('click',()=>{
    document.querySelectorAll('[data-filter]').forEach(item=>{
      item.classList.toggle('is-active',item===button);
      item.setAttribute('aria-pressed',String(item===button));
    });
    document.querySelectorAll('.extension-row').forEach(row=>{
      row.hidden = button.dataset.filter!=='all' && row.dataset.category!==button.dataset.filter;
    });
    updateCount();
  });
});

document.querySelectorAll('button[aria-haspopup="dialog"][aria-controls]').forEach(button=>{
  button.addEventListener('click',()=>{
    const dialog=document.getElementById(button.getAttribute('aria-controls'));
    if (!dialog || dialog.open) return;
    dialog.showModal();
    dialog.scrollTop=0;
    dialog.querySelector('.dialog-close').focus();
  });
});
document.querySelectorAll('.extension-dialog').forEach(dialog=>{
  dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    const rect=dialog.getBoundingClientRect();
    if(event.target===dialog && (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom)) dialog.close();
  });
});

function setupCommands(article) {
  const osTabs=[...article.querySelectorAll('[data-os]')];
  const cliExamples=[...article.querySelectorAll('[data-cli-command]')].map(code=>({code,template:code.textContent}));
  function activateTab(tab,focus=false) {
    osTabs.forEach(button=>{
      const selected=button===tab;
      button.setAttribute('aria-selected',String(selected));
      button.tabIndex=selected?0:-1;
      article.querySelector('#'+button.getAttribute('aria-controls')).hidden=!selected;
    });
    if(tab.dataset.cliExecutable) {
      cliExamples.forEach(({code,template})=>{
        code.textContent=template.replace(/^\.\\rivetin-cli\.exe(?=\s|$)/gm,()=>tab.dataset.cliExecutable);
      });
    }
    if(focus) tab.focus();
  }
  osTabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>activateTab(tab));
    tab.addEventListener('keydown',event=>{
      const next=event.key==='ArrowRight'?(index+1)%osTabs.length:event.key==='ArrowLeft'?(index+osTabs.length-1)%osTabs.length:event.key==='Home'?0:event.key==='End'?osTabs.length-1:null;
      if(next===null) return;
      event.preventDefault();
      activateTab(osTabs[next],true);
    });
  });
  if(osTabs.length) activateTab(osTabs.find(tab=>tab.getAttribute('aria-selected')==='true')??osTabs[0]);

  article.querySelectorAll('.copy-code').forEach(button=>{
    button.addEventListener('click',async()=>{
      const code=button.closest('.code-block').querySelector('code');
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.dataset.copyState='copied';
        button.textContent=ui.copied;
      } catch {
        button.dataset.copyState='select';
        button.textContent=ui.select;
        const selection=window.getSelection();
        const range=document.createRange();
        range.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      window.setTimeout(()=>{button.dataset.copyState='copy';button.textContent=ui.copy;},2000);
    });
  });
}

// Keep the header and guide tree in place. Every route is also a complete
// static document so bookmarks and open-in-new-tab behave normally.
function setupReader(layout) {
  const sidebar=layout.querySelector('.docs-sidebar');
  const toggle=sidebar.querySelector('[aria-controls="plugin-sidebar"]');
  const list=sidebar.querySelector('#plugin-sidebar');
  const links=[...sidebar.querySelectorAll('a[href]')].filter(a=>a.pathname!=='/');
  const routes=new Set(links.map(a=>a.pathname));
  const mobile=matchMedia('(max-width:680px)');
  const errorBox=layout.querySelector('.reader-error');
  const canonical=document.querySelector('link[rel="canonical"]');
  let article=layout.querySelector('.docs-content');
  let current=location.pathname;
  // Direct visits to retired guides must still work with Back, even though
  // their URLs no longer appear in the current sidebar.
  if (article.dataset.page===current) routes.add(current);
  let pending;
  setupCommands(article);
  const pages=new Map([[current, {article,title:englishTitle,description:englishDescription}]]);

  function expandGuides(open) {
    toggle.setAttribute('aria-expanded',String(open));
    list.hidden=!open;
  }
  toggle.hidden=false;
  toggle.addEventListener('click',()=>expandGuides(list.hidden));
  expandGuides(!mobile.matches);
  mobile.addEventListener('change',()=>expandGuides(!mobile.matches));

  function markCurrent(url) {
    const plugin=current!=='/guide.html';
    let hash=url.hash || '#overview';
    // Older guide bookmarks point to the plugin list. Plugin bookmarks still
    // reveal their own instructions, including on in-place history navigation.
    if (!plugin && hash==='#troubleshooting') {
      hash='#plugin-guides';
      history.replaceState(history.state,'',hash);
    }
    const target=document.getElementById(hash.slice(1));
    const issue=target?.closest('details.issue');
    if (issue) issue.open=true;
    const section=target?.closest('section');
    const topic=section?.id ? '#'+section.id : hash;
    for (const a of links) {
      if (a.pathname===current && (plugin || a.hash===topic)) {
        a.setAttribute('aria-current',plugin?'page':'location');
      } else a.removeAttribute('aria-current');
    }
    if (mobile.matches) expandGuides(false);
    else if (plugin) expandGuides(true);
    return issue?.querySelector('summary') ?? target;
  }
  const oldHealthLink=url=>url.pathname==='/guide.html' && url.hash==='#troubleshooting-health';
  if (oldHealthLink(location)) selectPage(new URL(location.href),false);
  else {
    const initial=markCurrent(location);
    if (initial?.id==='plugin-guides') initial.scrollIntoView({behavior:'instant',block:'start'});
  }

  async function loadPage(path,signal) {
    if (pages.has(path)) return pages.get(path);
    const result=await fetch(path,{mode:'same-origin',credentials:'omit',redirect:'error',signal});
    if (!result.ok || !result.headers.get('content-type')?.startsWith('text/html')) throw Error('Guide unavailable');
    const page=new DOMParser().parseFromString(await result.text(),'text/html');
    const body=page.querySelector('.docs-layout > article.docs-content');
    if (!body || body.dataset.page!==path || !body.querySelector('h1')) throw Error('Unexpected guide');
    const entry={article:document.importNode(body,true),title:page.title,
      description:page.querySelector('meta[name="description"]')?.content || ''};
    setupCommands(entry.article);
    return entry;
  }

  async function selectPage(url,push) {
    const previous=current;
    const redirect=oldHealthLink(url);
    if (redirect) url=new URL('/docs/plugins/skyline-health.html#troubleshooting',url);
    // A fast second click must not let a late response replace the new page.
    pending?.abort();
    const request=new AbortController();
    pending=request;
    const timeout=window.setTimeout(()=>request.abort(),10000);
    errorBox.hidden=true;
    article.setAttribute('aria-busy','true');
    try {
      const page=await loadPage(url.pathname,request.signal);
      if (pending!==request) return;
      if (request.signal.aborted) throw Error('Guide timed out');
      if (push && url.href!==location.href) history.pushState(null,'',url);
      else if (redirect) history.replaceState(history.state,'',url);
      if (article!==page.article) {
        // Only known guide paths are cached. Keeping the article
        // node preserves the chosen CLI tab when readers return to the guide.
        pages.set(url.pathname,page);
        article.removeAttribute('aria-busy');
        translateRoot(page.article);
        article.replaceWith(page.article);
        article=page.article;
        current=url.pathname;
        englishTitle=page.title;
        englishDescription=page.description;
        if (canonical) canonical.href=new URL(current,canonical.href).href;
        updatePageTitle();
        updateLocaleUI();
      }
      const section=markCurrent(url);
      if (!push && section?.id==='plugin-guides') {
        // History restores the old scroll offset after popstate. Keep the
        // previous guide in view even if the mobile tree is now collapsed.
        const link=[...section.querySelectorAll('.guide-index a')].find(a=>a.pathname===previous);
        const target=link ?? section;
        window.requestAnimationFrame(()=>{
          if (!target.isConnected || location.href!==url.href) return;
          target.focus({preventScroll:true});
          target.scrollIntoView({behavior:'instant',block:link?'nearest':'start'});
        });
      } else if (url.hash && section && article.contains(section) && url.hash!=='#overview') {
        if (section.matches('summary,[tabindex]')) section.focus({preventScroll:true});
        section.scrollIntoView({behavior:'instant',block:'start'});
      } else if (article.classList.contains('plugin-content')) {
        article.focus({preventScroll:true});
        if (mobile.matches) article.scrollIntoView({behavior:'instant',block:'start'});
        else window.scrollTo({top:0,behavior:'instant'});
      } else window.scrollTo({top:0,behavior:'instant'});
    } catch {
      if (pending!==request) return;
      if (!push && location.pathname!==current) history.replaceState(null,'',current);
      errorBox.hidden=false;
    } finally {
      window.clearTimeout(timeout);
      if (pending===request) {
        article.removeAttribute('aria-busy');
        pending=undefined;
      }
    }
  }
  document.addEventListener('click',event=>{
    const a=event.target.closest('a[href]');
    if (!a || event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || a.target || a.hasAttribute('download')) return;
    const url=new URL(a.href);
    if (url.origin!==location.origin || url.search || !routes.has(url.pathname) || url.hash==='#main') return;
    event.preventDefault();
    selectPage(url,true);
  });
  window.addEventListener('popstate',()=>{
    const url=new URL(location.href);
    if (routes.has(url.pathname)) selectPage(url,false);
  });
}
const reader=document.querySelector('.docs-layout');
if (reader) setupReader(reader);
try {
  const saved=sessionStorage.getItem('rivetin.site.language');
  if (saved && saved!=='en' && choices.has(saved)) setLanguage(saved,false);
} catch {}

// Only the developer page loads this reader. The handbook is fetched on the
// first chapter request. Diagrams are independent of the text and of each other.
(() => {
  const home=document.getElementById('dev-home');
  const reader=document.getElementById('dev-reader');
  const workspace=document.getElementById('dev-workspace');
  const zh=()=>document.documentElement.lang==='zh-CN';
  const t=(en,cn)=>zh()?cn:en;
  const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const contents = /*GUIDE_INDEX*/null;
  const offline = document.getElementById('guide-data');
  const order = contents.groups.flat();
  const number = i => String(i + 1).padStart(2, '0');
  function drawContents() {
    const {parts,names} = zh() ? contents.zh : contents.en;
    const list = home.querySelector('.dev-groups');
    list.innerHTML = contents.groups.map((keys,i) =>
      '<section><h2><span>' + number(i) + '</span>' + esc(parts[i]) + '</h2>' +
      keys.map(key => '<a href="#' + key + '">' + esc(names[key]) + '</a>').join('') +
      '</section>').join('');
  }
  function chapterMenu(key, names) {
    const parts = zh() ? contents.zh.parts : contents.en.parts;
    return contents.groups.map((keys,i) =>
      '<details class="dev-part"' + (keys.includes(key) ? ' open' : '') + '>' +
      '<summary><span>' + number(i) + '</span>' + esc(parts[i]) + '</summary>' +
      keys.map(id => menuItem(id,names[id],key)).join('') + '</details>').join('');
  }
  function addChapterLinks(article, key, edition) {
    const i = order.indexOf(key);
    const part = contents.groups.findIndex(group => group.includes(key));
    const label = document.createElement('div');
    label.className = 'dev-position';
    label.textContent = number(part) + ' · ' + edition.parts[part] + '   /   ' + t('Chapter ', '第 ') + (i+1) + t(' of ', ' 章 / 共 ') + order.length + t('', ' 章');
    article.prepend(label);
    const links = document.createElement('nav');
    links.className = 'dev-next';
    links.setAttribute('aria-label',t('Chapter navigation','章节导航'));
    for (const [id,dir] of [[order[i-1], t('Previous','上一章')],[order[i+1], t('Next','下一章')]]) {
      if (!id) continue;
      const link = document.createElement('a');
      link.rel = id === order[i+1] ? 'next' : 'prev';
      link.href = '#' + id;
      const title = document.createElement('small');
      title.textContent = dir;
      link.append(title, edition.names[id]);
      links.append(link);
    }
    article.append(links);
  }

  const label=s=>t(s.english.label,s.label);
  const typeName=type=>type==='page'?t('Page','页面'):t('Action','动作');
  const modeNames={current:['Framework','框架现状'],native:['Native layout','原生布局'],example:['Slot illustration','挂载示意'],legacy:['Previous layout · rc.51','历史布局 · rc.51'],intro:['Setup page','部署介绍页']};
  function caption(s,mode) {
    if(mode==='example')return t(s.english.exampleCaption,s.exampleCaption);
    if(mode==='legacy')return t('For comparison only. The current framework uses a different insertion point.','仅供对照，当前框架的插入位置已调整。');
    if(mode==='intro')return t('Full-width deployment page without a sidebar.','全宽部署介绍页没有左侧导航。');
    if(mode==='native'&&s.modes.legacy&&!s.modes.example)return t('No selection sample was available for this list.','此列表缺少有效勾选样本，仅展示原生布局。');
    if(mode==='native'&&s.id==='module.kubernetes.navigation')return t('The overview can have a sidebar before deployment. Workload clusters are unavailable.','未部署的概览仍可显示侧栏，工作负载集群暂不可用。');
    if(mode==='native'&&(s.modes.current||s.modes.example))return t('Native page without plugin entries.','原生页面，不含插件入口。');
    return t(s.english.caption,s.caption);
  }

  let guide, loading, currentSlot, revision=0, query='', group='', kind='', access='';
  function menuItem(id,title,selected,sub='') {
    return `<a href="#${id}"${id===selected?' aria-current="page"':''}><span>${esc(title)}</span>${sub}</a>`;
  }
  function slotMenu() {
    const groups=[...new Map(guide.slots.map(s=>[s.group,s.english.group]))];
    const options=groups.map(([cn,en])=>`<option value="${cn}"${cn===group?' selected':''}>${t(en,cn)}</option>`).join('');
    return `<div class="dev-filters">
      <select aria-label="${t('Location','位置')}" id="dev-group"><option value="">${t('All locations','全部位置')}</option>${options}</select>
      <select aria-label="${t('Target','目标')}" id="dev-kind"><option value="">${t('All targets','页面和动作')}</option><option value="page">${typeName('page')}</option><option value="action">${typeName('action')}</option></select>
      <select aria-label="${t('Access','准入')}" id="dev-access"><option value="">${t('All access','全部准入范围')}</option><option value="公开">${t('Public','公开')}</option><option value="白名单">${t('Restricted','白名单')}</option></select></div>
      <div class="dev-count"><span role="status"></span><button id="dev-reset">${t('Reset','清空筛选')}</button></div>
      <div id="dev-results"></div>`;
  }
  function results() {
    const matches=guide.slots.filter(s=>(!group||s.group===group)&&(!kind||s.targets.includes(kind))&&(!access||s.access===access)&&s.search.includes(query.trim().toLowerCase()));
    workspace.querySelector('.dev-count span').textContent=matches.length+' / '+guide.slots.length+t(' slots',' 个挂载点');
    workspace.querySelector('#dev-results').innerHTML=matches.map(s=>menuItem(s.anchor,label(s),currentSlot?.anchor,
      (s.verified?`<small title="${t('Placement checked in the reference edition','已核对参考版本的入口位置')}">${t('Verified','已验证')}</small>`:'')+`<code>${s.id}</code>`)).join('')||t('No matching slots.','没有匹配的挂载点。');
  }
  function sideMenu(key,slots) {
    const names=zh()?guide.names:guide.en.names;
    const chapters=slots ? "" : chapterMenu(key,names);
    const hint=t('Search slots or fields','搜索挂载点或字段');
    return `<details class="dev-sidebar" ${window.innerWidth>760||key==='slots'?'open':''}>
      <summary>${t('Contents','目录')} · ${esc(slots?t('UI slots','挂载点'):names[key])}</summary>
      <div class="dev-switch"><a href="#start" data-selected="${!slots}">${t('Guide','手册')}</a><a href="#slots" data-selected="${slots}">${t('UI slots','挂载点')} · ${guide.slots.length}</a></div>
      ${slots?`<input type="search" id="dev-query" aria-label="${hint}" placeholder="${hint}" value="${esc(query)}">${slotMenu()}`:chapters}
    </details>`;
  }
  function code(text) {return `<pre><code>${esc(text)}</code></pre>`;}
  function drawSlot(s) {
    const modes=Object.keys(s.modes);
    const fields=t(s.english.fields,s.fields);
    return `<h1>${esc(label(s))}</h1><code>${s.id}</code><p><code>${s.constant}</code></p>
      <div class="dev-modes">${modes.map(mode=>`<button data-mode="${mode}">${t(...modeNames[mode])}</button>`).join('')}</div>
      <button class="dev-diagram" aria-label="${t('Enlarge diagram','放大示意图')}"><img alt=""><span aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 13 13 3M3 8v5h5M8 3h5v5"/></svg></span></button>
      <p class="dev-caption"></p>
      <dialog class="dev-zoom"><form method="dialog"><button>${t('Close','关闭')} ×</button></form><img alt=""></dialog>
      ${fields.map(([title,html])=>`<h2>${title}</h2>${html}`).join('')}
      ${zh()?s.links:s.links.replaceAll(' 或 ',' or ')}
      ${s.samples?Object.entries(s.samples).map(([type,sample])=>`<h2>${typeName(type)} · rivetin.json</h2>${code(sample.manifest)}<h3>JavaScript</h3>${code(sample.code)}`).join(''):''}`;
  }
  function changeMode(mode) {
    const id=currentSlot.modes[mode];
    workspace.dataset.activeMode=mode;
    const picture=workspace.querySelector('.dev-diagram img');
    picture.src=offline ? guide.images[id] : '/assets/slots/'+id+'.webp?v='+guide.version;
    picture.alt=label(currentSlot)+' · '+t(...modeNames[mode]);
    workspace.querySelector('.dev-caption').textContent=caption(currentSlot,mode);
    workspace.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  }
  function showSlot() {
    const s=currentSlot;
    changeMode(s.defaultNative?'native':s.modes.example?'example':s.modes.current?'current':'native');
    workspace.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>changeMode(b.dataset.mode));
    const dialog=workspace.querySelector('dialog');
    workspace.querySelector('.dev-diagram').onclick=()=>{
      const picture=workspace.querySelector('.dev-diagram img');
      const zoom=dialog.querySelector('img');
      zoom.src=picture.src;
      zoom.alt=picture.alt;
      dialog.setAttribute('aria-label',zoom.alt);
      dialog.showModal();
      // On narrow screens, open the full-size diagram at its highlighted entry.
      const box=guide.boxes[s.modes[workspace.dataset.activeMode]];
      zoom.decode().then(()=>{
        if (!dialog.open) return;
        const [x,y,w,h]=box;
        dialog.scrollLeft=(x+w/2)*zoom.width/100-dialog.clientWidth/2;
        dialog.scrollTop=(y+h/2)*zoom.height/100-dialog.clientHeight/2;
      }).catch(()=>{dialog.scrollLeft=dialog.scrollTop=0;});
    };
    dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
    const input=workspace.querySelector('#dev-query');
    const type=workspace.querySelector('#dev-kind');
    const scope=workspace.querySelector('#dev-access');
    const where=workspace.querySelector('#dev-group');
    type.value=kind;
    scope.value=access;
    input.oninput=()=>{query=input.value;results();};
    input.onkeydown=e=>{if(e.key==='Enter')workspace.querySelector('#dev-results a')?.click();};
    type.onchange=scope.onchange=where.onchange=()=>{group=where.value;kind=type.value;access=scope.value;results();};
    workspace.querySelector('#dev-reset').onclick=()=>{
      input.value=type.value=scope.value=where.value=query=kind=access=group='';
      results();input.focus();
    };
    results();
  }
  function prepareArticle(article) {
    article.querySelectorAll('pre').forEach(pre=>{
      const bar=document.createElement('div');
      bar.className='dev-codebar';
      const button=document.createElement('button');
      button.textContent=t('Copy','复制');
      button.onclick=async()=>{
        try {
          await navigator.clipboard.writeText(pre.textContent);
          button.textContent=t('Copied','已复制');
        } catch {
          const range=document.createRange();
          range.selectNodeContents(pre);
          window.getSelection().removeAllRanges();
          window.getSelection().addRange(range);
          button.textContent=t('Code selected','已选中代码');
        }
        setTimeout(()=>button.textContent=t('Copy','复制'),1600);
      };
      bar.append(pre.querySelector('code')?.className.replace('language-','')||'Code',button);
      pre.before(bar);
    });
    const headings=[...article.querySelectorAll('h2')];
    if(headings.length) {
      const toc=document.createElement('aside');
      toc.className='dev-outline';
      toc.textContent=t('On this page','本页内容');
      for(const [i,h] of headings.entries()) {
        if(!h.id)h.id='section-'+(i+1);
        const a=document.createElement('a');
        a.href=location.hash.split('/')[0]+'/'+encodeURIComponent(h.id);
        a.textContent=h.textContent;
        toc.append(a);
      }
      workspace.append(toc);
    }
  }
  async function render() {
    const token=++revision;
    if(home.lang !== document.documentElement.lang) {
      home.lang = document.documentElement.lang;
      drawContents();
    }
    let hash;
    try{hash=decodeURIComponent(location.hash.slice(1));}catch{hash='';}
    if(hash==='main'&&!reader.hidden)return;
    if(!hash||hash==='main'){
      reader.hidden=true;home.hidden=false;workspace.replaceChildren();return;
    }
    home.hidden=true;reader.hidden=false;
    if(!guide){
      workspace.textContent=t('Loading guide…','正在加载手册…');
      try {
        loading??=offline ? Promise.resolve(JSON.parse(offline.textContent)) : fetch('GUIDE_DATA_URL',{mode:'same-origin',redirect:'error'}).then(r=>{
          if(!r.ok)throw Error();
          return r.json();
        });
        const data=await loading;
        if(token!==revision)return;
        for(const s of data.slots) {
          s.english=data.en.slots[s.id];
          s.search=[s.label,s.id,s.constant,s.english.group,s.english.label,...s.requiredContext,...s.optionalContext].join(' ').toLowerCase();
        }
        guide=data;
      } catch {
        if(token!==revision)return;
        loading=null;
        workspace.innerHTML=`<button class="button button-outline">${t('Could not load guide. Retry','无法加载手册，点击重试')}</button>`;
        workspace.querySelector('button').onclick=render;
        return;
      }
    }
    if(Object.hasOwn(guide.redirects,hash)) {
      hash=guide.redirects[hash];
      history.replaceState(null,'','#'+hash);
    }
    if (offline && Object.hasOwn(guide.files,hash)) {
      const file=hash;
      hash='environment/'+file;
      history.replaceState(null,'','#'+hash);
    }
    const cut=hash.indexOf('/');
    const key=cut===-1?hash:hash.slice(0,cut);
    const fragment=cut===-1?'':hash.slice(cut+1);
    const edition=zh()?guide:guide.en;
    currentSlot=key==='slots'?guide.slots[0]:guide.slots.find(s=>s.anchor===key);
    if(!currentSlot&&!Object.hasOwn(edition.pages,key)){home.hidden=false;reader.hidden=true;workspace.replaceChildren();return;}
    const content=currentSlot?drawSlot(currentSlot):edition.pages[key];
    const before=workspace.querySelector('#dev-results')?.scrollTop||0;
    const keepMode=currentSlot && workspace.dataset.slot===currentSlot.id && workspace.dataset.activeMode;
    workspace.dataset.slot=currentSlot?.id||'';
    workspace.innerHTML=sideMenu(key,!!currentSlot)+`<article class="dev-article" tabindex="-1">${content}</article>`;
    if(currentSlot) {showSlot();if(keepMode)changeMode(keepMode);}
    const article=workspace.querySelector('article');
    if(offline && key==='environment') {
      for(const [id,source] of Object.entries(guide.files)) {
        const details=document.createElement('details');
        details.id=id;
        details.open=fragment===id;
        details.innerHTML='<summary>'+esc(guide.sources[id])+'</summary>'+code(source);
        article.append(details);
      }
    }
    prepareArticle(article);
    if(!currentSlot) addChapterLinks(article,key,edition);
    const rail=workspace.querySelector('.dev-sidebar');
    const scroller=workspace.querySelector('#dev-results')||rail;
    scroller.scrollTop=before;
    const active=scroller.querySelector('[aria-current]');
    if(active&&rail.open&&(active.offsetTop<before||active.offsetTop+active.offsetHeight>before+scroller.clientHeight)){
      scroller.scrollTop=active.offsetTop-scroller.clientHeight/3;
    }
    article.focus({preventScroll:true});
    const anchor=fragment&&document.getElementById(fragment);
    if(anchor&&article.contains(anchor))(anchor.tagName==='A'?anchor.nextElementSibling||anchor.parentElement.nextElementSibling||anchor:anchor).scrollIntoView({behavior:'instant'});
    else window.scrollTo({top:0,behavior:'instant'});
  }
  window.matchMedia('(max-width:760px)').addEventListener('change',e=>{
    const sidebar=workspace.querySelector('.dev-sidebar');
    if(sidebar)sidebar.open=!e.matches;
  });
  workspace.addEventListener('click',event=>{
    const link=event.target.closest('a');
    if (link && link.hash===location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      render();
    }
  });
  window.addEventListener('hashchange',render);
  document.addEventListener('site-language',render);
  render();
})();

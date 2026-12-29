import { releaseMessages } from './release-copy.mjs';
import { developerMessages } from './developers.mjs';
import { readFileSync } from 'node:fs';
import { guideCopy } from './extension-copy.mjs';
import { messages, richMessages } from './zh-CN.mjs';

const labels = {
  'Rivetin home':'Rivetin 首页', 'Main navigation':'主导航',
  'Mobile navigation':'移动导航', 'Open navigation':'打开导航',
  'Close navigation':'关闭导航', 'Close details':'关闭详情',
  'Filter extensions':'筛选扩展', 'Client operating system':'客户端操作系统',
  'Installation reference, platform clients, extension workflows and current development status for Rivetin.':'Rivetin 安装参考、平台客户端、扩展工作流与当前开发状态。',
  'The requested page could not be found.':'找不到请求的页面。',
};

function translate(text) {
  if (Object.hasOwn(messages,text)) return messages[text];
  if (Object.hasOwn(labels,text)) return labels[text];
  if (/^\d+ extensions?$/u.test(text)) return `${text.split(' ')[0]} 个扩展`;
  if (text.startsWith('View ')) return `查看${translate(text.slice(5))}`;
  if (text.startsWith('Copy ')) return `复制：${translate(text.slice(5))}`;
  if (/\p{Script=Han}/u.test(text) || !/[A-Za-z]/u.test(text)) return text;
  throw new Error(`Review missing Chinese translation: ${text}`);
}

// Translate generated text only. Code blocks and inline identifiers stay intact.
export function chineseHtml(html) {
  html = html.replace(/<p\b([^>]*)>([\s\S]*?)<\/p>/gu, (whole,attrs,body) => {
    if (!body.includes('<code')) return whole;
    const code = [];
    const key = body.replace(/<code\b[^>]*>[\s\S]*?<\/code>/gu, block => `{${code.push(block)-1}}`);
    if (!Object.hasOwn(richMessages,key)) throw new Error(`Review missing Chinese paragraph: ${key}`);
    return `<p${attrs}>${richMessages[key].replace(/\{(\d+)\}/gu,(_,i)=>code[Number(i)])}</p>`;
  });
  let protectedDepth = 0;
  return html.replace(/<[^>]+>|[^<]+/gu, token => {
    if (token.startsWith('<')) {
      if (/^<\/(?:pre|code|script|style)\b/iu.test(token)) protectedDepth--;
      else if (/^<(?:pre|code|script|style)\b/iu.test(token)) protectedDepth++;
      token = token.replace(/aria-label="([^"]+)"/gu,(_,text)=>`aria-label="${translate(text)}"`);
      if (/^<meta name="description"/u.test(token)) token=token.replace(/content="([^"]+)"/u,(_,text)=>`content="${translate(text)}"`);
      return token;
    }
    if (protectedDepth || !token.trim()) return token;
    return token.replace(token.trim(),translate(token.trim()));
  });
}

const namedLanguages = {
  en:'English', 'zh-CN':'简体中文', ja:'日本語', fr:'Français', de:'Deutsch', ru:'Русский',
};

export const dictionaries = {
  'zh-CN':{ locale:'zh-CN', messages, richMessages, labels, ui:{
    language:'选择语言', error:'语言包加载失败，请重新选择。', copied:'已复制', select:'选择代码',
    unavailable:'暂不可用', pluginUnavailable:'下载暂不可用',
    count:{other:'{n} 个扩展'}, view:'查看{item}', copy:'复制：{item}',
  }},
};

// English remains the static HTML. Only the selected language is fetched.
for (const code of Object.keys(namedLanguages)) {
  if (code==='en' || code==='zh-CN') continue;
  const file=new URL('./locales/'+code+'.json',import.meta.url);
  const base=JSON.parse(readFileSync(file,'utf8'));
  dictionaries[code]={ ...base, locale:code, messages:{...releaseMessages(code),...base.messages},
    richMessages:{...releaseMessages(code,true),...base.richMessages} };
}
const releaseLabels = [
  ['CloudTower Backup','CloudTower 备份','CloudTower バックアップ','Sauvegarde CloudTower','CloudTower-Sicherung','Резервное копирование CloudTower'],
  ['Historical guide only. CloudTower Backup is not included in this release.','本页仅供查阅历史版本。本次发行不包含 CloudTower 备份。','過去のバージョンのガイドです。今回のリリースに CloudTower バックアップは含まれません。','Guide archivé. Cette version ne comprend pas la sauvegarde CloudTower.','Archivierter Leitfaden. Diese Version enthält die CloudTower-Sicherung nicht.','Архивное руководство. В этот выпуск не входит резервное копирование CloudTower.'],
  ['Keep the original installer, configuration and data volumes together.','请一并保留原安装程序、配置和数据卷。','元のインストーラー、設定、データボリュームをまとめて保管してください。','Conservez ensemble le programme d’installation d’origine, la configuration et les volumes de données.','Bewahren Sie das ursprüngliche Installationsprogramm, die Konfiguration und die Datenvolumes zusammen auf.','Сохраните исходный установщик, конфигурацию и тома данных вместе.'],
  ['For existing installations, follow the instructions for the original preview version.','已有安装请按原预览版本的说明操作。','既存の環境では、元のプレビュー版の手順に従ってください。','Pour une installation existante, suivez les instructions de la préversion d’origine.','Befolgen Sie bei bestehenden Installationen die Anleitung der ursprünglichen Vorabversion.','Для существующих установок следуйте инструкциям исходной предварительной версии.'],
  ['Pre-release','预发布版','プレリリース','Préversion','Vorabversion','Предварительная версия'],
  ['Stable release','稳定版','安定版','Version stable','Stabile Version','Стабильная версия'],
  ['Latest stable','最新稳定版','最新の安定版','Dernière version stable','Aktuelle stabile Version','Последняя стабильная версия'],
  ['Plugin version','插件版本','プラグインのバージョン','Version du plugin','Plugin-Version','Версия плагина'],
  ['Historical catalog','历史目录','過去のカタログ','Catalogue historique','Früherer Katalog','Архивный каталог'],
  ['Historical catalog metadata','历史目录元数据','過去のカタログのメタデータ','Métadonnées du catalogue historique','Metadaten des früheren Katalogs','Метаданные архивного каталога']
];
for (const pack of Object.values(dictionaries)) {
  const column=Object.keys(namedLanguages).indexOf(pack.locale);
  for (const row of releaseLabels) pack.messages[row[0]]=row[column];
  for (const {name} of guideCopy) pack.labels[name+' — Rivetin']=pack.messages[name]+' — Rivetin';
}

// Require the same complete set of messages in every language before building.
// Keep commands, versions and other inline code in their original DOM nodes.
function requireKeys(actual,reference,context) {
  const missing=Object.keys(reference).filter(key=>!Object.hasOwn(actual,key));
  const extra=Object.keys(actual).filter(key=>!Object.hasOwn(reference,key));
  if (missing.length || extra.length) throw Error(`${context} missing [${missing}] unexpected [${extra}]`);
}
function requireText(text,template,context) {
  const slots=value=>(value.match(/\{(?:\d+|n|item)\}/gu)??[]).sort().join();
  if (typeof text!=='string' || !text.trim() || /[<>]/u.test(text) || slots(text)!==slots(template)) {
    throw Error('Invalid translation or placeholders for '+context);
  }
}
const reference=dictionaries['zh-CN'];
for (const [code,pack] of Object.entries(dictionaries)) {
  for (const group of ['messages','richMessages','labels','ui']) {
    requireKeys(pack[group],reference[group],code+' '+group);
    for (const [key,value] of Object.entries(pack[group])) {
      if (group==='ui' && key==='count') {
        if (!value.other) throw Error('Missing count fallback for '+code);
        for (const format of Object.values(value)) requireText(format,'{n}',code+' count');
      } else requireText(value,group==='ui' ? reference.ui[key] : key,code+' '+key);
    }
  }
}

Object.assign(messages, developerMessages);

function languageMenu(developer = false) {
  const options = Object.entries(namedLanguages)
    .filter(([code])=>!developer || code==='en' || code==='zh-CN').map(([code,name])=>`
    <button class="language-option" type="button" lang="${code}" data-locale="${code}" aria-pressed="${code==='en'}">
      <span>${name}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2.5 8 3.5 3.5 7.5-7.5"/></svg>
    </button>`).join('');
  return `<div class="language-picker">
    <button type="button" class="language-link" data-language-switch id="language-trigger" aria-label="Choose language" title="Choose language" aria-expanded="false" aria-controls="language-menu">
      <svg class="language-icon" viewBox="0 0 26 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="M3.5 2h9.4l4.2 17H3.5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM13.7 5h8.8a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-8l-1-3m1 3 2.6-3"/>
        <path d="m5.1 14 3-7.2 3.1 7.2m-5-2.3h3.9" stroke-width="1.8"/>
        <path d="M16.7 10.3h5.6m-2.9-2v2m1.4.2q-.4 3.4-3.2 5.2m.4-3.4q.9 2.2 4 3.5" stroke-width="1.3"/>
      </svg>
    </button>
    <div class="language-menu" role="group" id="language-menu" aria-labelledby="language-trigger" hidden>
      ${options}
      <p class="language-error" role="alert" hidden></p>
    </div>
  </div>`;
}

export function localizedPages(englishPages) {
  const result={};
  for (const [page,html] of Object.entries(englishPages)) {
    const menu=languageMenu(page==='developers.html');
    chineseHtml(html);
    result[page]=html.replace('<button class="mobile-toggle"',menu+'<button class="mobile-toggle"');
  }
  return result;
}

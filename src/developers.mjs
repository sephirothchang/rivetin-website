import { readFileSync } from 'node:fs';

const {version,slots} = JSON.parse(readFileSync(new URL('./developer-guide.json',import.meta.url)));
const groups = [
  ['cube','Your first plugin', [['start','Plugin setup'],['architecture','Plugin architecture'],['delivery','Independent build'],['pack','Build and verify'],['acceptance','Testing and handoff']]],
  ['menu','User interface', [['slots','UI slots'],['native-ui','Native UI workshop'],['vm-example','VM tab example'],['api','Frontend SDK'],['slots-example','Multiple plugins']]],
  ['servers','Backend services', [['services','Service workshop'],['backend','Rust runtime'],['tasks-example','Background tasks'],['tower','Tower client'],['protocols','API reference']]],
];

// This edition is bilingual. Other site locales use the English entry.
export const developerMessages = {
  'Developers':'开发者','Plugin developer guide':'插件开发指南','Plugin developer guide — Rivetin':'插件开发指南 — Rivetin',
  'Build CloudTower plugins with the Rivetin SDK.':'使用 Rivetin SDK 开发 CloudTower 插件。',
  'Add a page or action to CloudTower, then build and test your plugin with the Rivetin SDK.':'在 CloudTower 中添加页面或操作，使用 Rivetin SDK 构建和测试插件。',
  'Read the guide':'开始阅读','Browse UI slots':'查看 UI 入口','Your first plugin':'第一个插件','Plugin setup':'插件接入',
  'VM tab example':'虚拟机页面示例','Build and verify':'构建与验证','User interface':'前端开发',
  'UI slots':'UI 入口目录','Frontend SDK':'前端 SDK','Multiple plugins':'多插件示例',
  'Backend services':'后台服务','Rust runtime':'Rust 运行时','Background tasks':'后台任务','API reference':'API 参考',
  'Plugin architecture':'插件架构与设计','Independent build':'独立构建','Testing and handoff':'测试与交接',
  'Native UI workshop':'原生 UI 示例','Service workshop':'后台接入示例','Tower client':'Tower 客户端',
  'Guide overview':'指南首页',
};

// An SDK module connects to the same workspace shown on the home page.
const drawing = `<svg viewBox="0 0 490 300" fill="none" aria-hidden="true" class="dev-art">
  <defs>
    <pattern id="dev-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".85" fill="#c6cfd5"/></pattern>
    <pattern id="dev-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V5" stroke="#c6d1d8" stroke-width="1.4"/></pattern>
  </defs>
  <rect width="490" height="300" fill="url(#dev-dots)"/>
  <g stroke-linecap="round" stroke-linejoin="round" stroke="#263746" stroke-width="1.5">
    <rect x="132" y="47" width="292" height="195" rx="9" fill="url(#dev-hatch)" stroke="#93a4af"/>
    <rect x="122" y="37" width="292" height="195" rx="9" fill="white"/>
    <path d="M122 68H414M181 68V232" stroke="#96a5b1"/>
    <path d="M140 53h.1m9 0h.1m9 0h.1" stroke-width="4"/>
    <path d="M138 91h27m-27 14h17m-17 14h23m-23 14h19m-19 14h25" stroke="#a5b4be" stroke-width="3"/>
    <rect x="202" y="87" width="190" height="40" rx="3" fill="#f4f8fa" stroke="#becad3"/>
    <path d="M219 102h69m-69 10h35m91 0 9-9 7 5 13-12" stroke="#708491" stroke-width="2"/>
    <rect x="202" y="146" width="107" height="64" rx="4" fill="#edfaf5" stroke="#148460" stroke-dasharray="4 5"/>
    <path d="M331 148h61m-61 13h41m-41 13h54m-54 13h45" stroke="#b0bec8" stroke-width="3"/>
    <path d="M172 178h83" stroke="#16815e" stroke-dasharray="4 5" stroke-width="2"/>
    <circle cx="255" cy="178" r="11" fill="#fff" stroke="#16815e"/><path d="M250 178h10m-5-5v10" stroke="#16815e"/>
    <rect x="41" y="146" width="130" height="97" rx="7" fill="url(#dev-hatch)"/>
    <rect x="35" y="140" width="130" height="97" rx="7" fill="#fff"/>
    <path d="M35 161h130"/><circle cx="49" cy="151" r="3" fill="#ff5216" stroke="none"/>
    <path d="m84 188-12 11 12 11m31-22 12 11-12 11m-10-29-11 36" stroke-width="3"/>
    <path d="M379 232v36h-54M122 112H78V88" stroke="#8b9daa"/>
    <circle cx="325" cy="268" r="4" fill="#fff"/><circle cx="78" cy="88" r="4" fill="#fff"/>
  </g>
</svg>`;

export function developerGuide(icon) {
  const jump = ([key,label]) => `<a href="#${key}" id="${key}"><span>${label}</span>${icon('arrow')}</a>`;
  return `<main id="main" class="container developer">
    <div id="dev-home">
      <section class="dev-intro">
        <div>
          <div class="dev-meta"><span>Developer preview</span><code>${version}</code></div>
          <h1>Plugin developer guide</h1>
          <p>Add a page or action to CloudTower, then build and test your plugin with the Rivetin SDK.</p>
          <div class="dev-actions">
            <a class="button button-dark" href="#start">Read the guide ${icon('arrow')}</a>
            <a class="text-link" href="#slots">Browse UI slots <code>(${slots.length})</code> ${icon('arrow')}</a>
          </div>
        </div>
        ${drawing}
      </section>
      <div class="dev-groups">${groups.map(([symbol,title,items])=>`<section>
        <h2>${icon(symbol)}${title}</h2>${items.map(jump).join('')}
      </section>`).join('')}</div>
    </div>
    <div id="dev-reader" hidden>
      <a class="dev-back text-link" href="/developers.html">${icon('arrow')} Guide overview</a>
      <div id="dev-workspace"></div>
    </div>
  </main><script src="/assets/developers.js" defer></script>`;
}

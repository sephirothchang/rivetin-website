import { developerGuide } from './developers.mjs';
import { cloudDiagram } from './cloud-diagram.mjs';
import { componentDiagram } from './component-diagrams.mjs';
import { readFileSync } from 'node:fs';
import { attachProjectState, attachGuideVersions, display } from './extension-copy.mjs';
import { documentation, pluginDocumentation, pluginGuidePath, buildNotice, listsTarget } from './documentation.mjs';

const project = JSON.parse(readFileSync(new URL('./project-state.json', import.meta.url), 'utf8'));
const repository = 'https://github.com/sephirothchang/rivetin-website';
const paths = {
  lifecycle: '<path d="M20 10a8 8 0 0 0-13-4L4 9m0-5v5h5M4 14a8 8 0 0 0 13 4l3-3m0 5v-5h-5"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5m-9 5L3 7m9 5v10"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  key: '<circle cx="8" cy="15.5" r="5.5"/><path d="m12 11.5 9-9m-3 3 3 3m-6 0 2 2"/>',
  topology: '<rect x="8" y="2" width="8" height="6" rx="1.5"/><path d="M12 8v4M5 16v-4h14v4"/><rect x="1.5" y="16" width="7" height="6" rx="1.5"/><rect x="15.5" y="16" width="7" height="6" rx="1.5"/>',
  servers: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M6.5 6.5h1m-1 11h1M16 6.5h2m-2 11h2"/>',
  shield: '<path d="m12 2 8 3v7c0 5-8 10-8 10s-8-5-8-10V5zM8.5 12l2.5 2.5 5-5"/>',
  checklist: '<rect x="4" y="4" width="16" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1" fill="white"/><path d="m7 11 1.5 1.5L11 10m2 1h4m-10 5 1.5 1.5L11 15m2 1h4"/>',
  moon: '<path d="M20.8 14.4A9 9 0 0 1 9.6 3.2a9.2 9.2 0 1 0 11.2 11.2Z"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  external: '<path d="M7 17 17 7M7 7h10v10"/>',
  chevron: '<path d="m7 10 5 5 5-5"/>',
  link: '<path d="m9 15 6-6m-8 4-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 7 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(2 1) scale(.9)"/>',
  menu: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h7M7 17h10"/>',
  assistant: '<rect x="3" y="6" width="18" height="14" rx="4"/><path d="M12 3v3m-4 5v2m8-2v2m-6 3h4M1 11v4m22-4v4"/>',
  terminal: '<path d="m5 6 6 6-6 6m8 0h6"/>',
  disk: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path d="m16 16 2 2"/>',
  github: '<path d="M9 20c-5 1-5-3-7-3m14 6v-4a4 4 0 0 0-1-3c3 0 6-1 6-6a5 5 0 0 0-1-4 5 5 0 0 0 0-4s-2-1-4 1a14 14 0 0 0-8 0C6 1 4 2 4 2a5 5 0 0 0 0 4 5 5 0 0 0-1 4c0 5 3 6 6 6a4 4 0 0 0-1 3v4" transform="translate(0 -1)"/>',
};
const icon = (name, css = '') => `<svg class="icon ${css}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.arrow}</svg>`;
const mark = '<svg class="brand-mark" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none"><circle cx="10" cy="8.8" r="2.85" fill="#FF5216"/><path d="M10 16.35V27.8M17.55 8.4H20.2a5.75 5.75 0 0 1 0 11.5h-2.65M20.2 19.9 26 27.8" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const brand = `<span class="brand">${mark}<span>Rivetin</span></span>`;

const candidate = display.version.includes('-rc.');
const releaseLabel = candidate ? 'Pre-release' : 'Stable release';
const latest = candidate ? project.frameworkVersion : display.version;
export const extensions = attachProjectState({extensions:display.plugins}).map(item=>({...item,preview:item}));
export const guideExtensions = attachGuideVersions(extensions);

function head(title, description, page = 'index.html') {
  const production = process.env.RIVETIN_SITE_MODE === 'production';
  const robots = production && page !== '404.html' ? 'index,follow' : 'noindex,nofollow';
  const canonical = production && page !== '404.html' ? `<link rel="canonical" href="https://rivetin.dev/${page === 'index.html' ? '' : page}">` : '';
  const base = production && page === '404.html' ? '<base href="/">' : '';
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="description" content="${description}"><meta name="robots" content="${robots}">${base}${canonical}<title>${title}</title><link rel="icon" href="/assets/mark.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/fonts/fonts.css"><link rel="stylesheet" href="/assets/styles.css"><script src="/assets/site.js" defer></script></head>`;
}

function header(onDocs = false, developers = false) {
  const devLink = `<a href="/developers.html"${developers?' aria-current="page"':''}>Developers</a>`;
  const anchor = onDocs || developers ? '/index.html' : '';
  return `<a class="skip-link" href="#main">Skip to content</a><header class="site-header"><div class="header-inner container"><a class="brand-link" href="/index.html" aria-label="Rivetin home">${brand}</a><nav class="main-nav" aria-label="Main navigation"><a href="${anchor}#platform">Why Rivetin</a><a href="${anchor}#downloads">Components</a><div class="nav-dropdown"><button class="nav-trigger" aria-expanded="false" aria-controls="extensions-menu">Extensions ${icon('chevron')}</button><div class="nav-popover" id="extensions-menu" hidden><span class="popover-label">The extension library</span>${extensions.map(e=>`<a href="${anchor}#extension-${e.key}">${icon(e.icon)}<span>${e.name}</span></a>`).join('')}<a class="popover-all" href="${anchor}#extensions">Explore all extensions ${icon('arrow')}</a></div></div><a href="${anchor}#get-started">Getting started</a><a href="/guide.html" ${onDocs?'aria-current="page"':''}>Docs</a>${devLink}</nav><div class="header-actions"><a class="github-nav" href="${repository}" target="_blank" rel="noopener noreferrer" aria-label="GitHub repository">${icon('github')}</a><button class="mobile-toggle" aria-expanded="false" aria-controls="mobile-menu" aria-label="Open navigation"><span></span><span></span></button></div><nav class="mobile-menu" id="mobile-menu" aria-label="Mobile navigation" hidden><a href="${anchor}#platform">Why Rivetin</a><a href="${anchor}#downloads">Components</a><a href="${anchor}#extensions">Extensions</a><a href="${anchor}#get-started">Getting started</a><a href="/guide.html">Documentation</a>${devLink}<a href="${repository}" target="_blank" rel="noopener noreferrer">GitHub ${icon('external')}</a></nav></div></header>`;
}

function drawing(type) {
  const defs = type==='configuration' ? '<defs><pattern id="dots-'+type+'" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".55" fill="#a7afb6"/></pattern></defs>' : '';
  let content;
  if(type==='workspace') content = `<path d="M40 32h206v143H40z" fill="#fff"/><path d="M40 59h206M91 59v116"/><circle cx="51" cy="46" r="2"/><circle cx="59" cy="46" r="2"/><circle cx="67" cy="46" r="2"/><path d="M54 78h22m-22 15h16m-16 15h20m-20 15h14" stroke="#9aa3ab"/><rect class="option-first" x="105" y="75" width="126" height="24" rx="2"/><rect class="option-second" x="105" y="108" width="126" height="24" rx="2"/><rect x="105" y="141" width="126" height="20" rx="2"/><text x="116" y="91">IPMI Redirection</text><text x="116" y="124">SSH Channel</text><path d="M114 151h48" stroke="#9aa3ab"/><circle class="choice-first" cx="218" cy="87" r="3" fill="#fff"/><circle class="choice-second" cx="218" cy="120" r="3" fill="#1d2935"/>`;
  if(type==='configuration') content = `<path d="M57 44h157v124H57z" fill="url(#dots-${type})"/><rect x="69" y="31" width="157" height="124" fill="#fff"/><text x="85" y="53" class="drawing-bold">Extension settings</text><path d="M85 65h125" stroke="#d0d5da"/><text x="85" y="86">Protocol</text><rect x="146" y="74" width="64" height="17" rx="2"/><text x="153" y="86">HTTPS</text><text x="85" y="113">Enabled</text><rect class="switch-track" x="185" y="102" width="25" height="13" rx="7"/><circle class="switch-knob" cx="192" cy="108.5" r="4" fill="#1d2935"/><path d="M85 134h73" stroke="#c0c7cd"/>
    <g class="mask-entry" fill="#27333d" stroke="none">
      ${Array.from({length:7},(_,i)=>`<circle style="--digit:${i}" cx="${90+8*i}" cy="128" r="1.7"/>`).join('')}
      <path class="mask-caret" d="M86 123v9" stroke="#27333d"/>
    </g>
    <g class="save-setting" fill="#1d2935" stroke="none">
      <rect x="165" y="122" width="45" height="16" rx="2"/>
      <text x="187.5" y="133" text-anchor="middle">Save</text>
    </g>`;
  if(type==='activation') content = `<rect x="48" y="34" width="184" height="141" rx="4" fill="#fff"/>
    <path d="M48 66h184M48 137h184" stroke="#c4cdd3"/>
    <path d="m65 46 4 4-4 4m6 0h6" stroke-width="1.5" stroke-linecap="round"/>
    <text class="drawing-bold" x="86" y="53">Host Terminal</text>
    <text x="65" y="90">Compatible build</text><text x="65" y="117">SSH permissions</text>
    <g stroke="#82949e"><rect x="201" y="79" width="13" height="13" rx="2"/><rect x="201" y="106" width="13" height="13" rx="2"/></g>
    <path class="review-tick" pathLength="100" d="m203.5 85.5 3 3 6-7"/>
    <path class="review-tick" pathLength="100" d="m203.5 112.5 3 3 6-7"/>
    <text class="drawing-bold" x="65" y="159">Enable</text>
    <rect class="review-track" x="186" y="148" width="28" height="15" rx="8"/>
    <circle class="review-knob" cx="193.5" cy="155.5" r="4.5" fill="#27333d"/>
  `;
  if(type==='compatibility') content = `<path d="M53 33h173v134H53z" fill="#fff"/><text x="70" y="56" class="drawing-bold">Compatibility</text><path d="M70 68h139" stroke="#d0d5da"/><text x="70" y="90">CloudTower build</text><path class="compat-check" style="--row:0" pathLength="100" d="m195 83 4 4 8-9"/><text x="70" y="117">Framework API</text><path class="compat-check" style="--row:1" pathLength="100" d="m195 110 4 4 8-9"/><text x="70" y="144">Extension version</text><path class="compat-check" style="--row:2" pathLength="100" d="m195 137 4 4 8-9"/><path d="M44 42v134h173" stroke="#c5cbd0"/>`;
  if(type==='audit') content = `<path d="M68 23h136l18 18v133H68z" fill="#fff"/>
    <path d="M204 23v18h18M87 57h115" stroke="#c5cbd0"/><path d="M54 37v150h151" stroke="#aeb8bf"/>
    <text class="drawing-bold" x="87" y="46">Activity log</text>
    <g class="log-rows">
      ${[57,72,48].map((length,i)=>`<g class="audit-entry" transform="translate(0 ${i*30})">
        <circle cx="91" cy="80" r="3"/>
        <path pathLength="100" d="M105 80h87m-87 9h${length}"/>
      </g>`).join('')}
      <g class="audit-lens" stroke-width="2" stroke-linecap="round">
        <path d="m10 10 13 13" stroke-width="4"/>
        <circle r="14" fill="#ecfcf5" fill-opacity=".44"/>
        <path d="M-9 -3a9.5 9.5 0 0 1 6-6" stroke="#13865f" stroke-width="1.3"/>
      </g>
    </g>`;
  if(type==='modular') {
    // Both states share every edge. The seated module covers the dashed socket
    // with solid faces, including the two front sides along the vertical axis.
    const block = `<path d="M107 90.5 142 71l35 19.5v20L142 130l-35-19.5Z"/>
      <path d="M107 90.5 142 110l35-19.5M142 110v20" fill="none"/>`;
    content = `<path d="m142 32 70 39v79l-70 39-70-39V71z" fill="#fff"/>
      <path d="M72 71l35 19.5m70 0L212 71M107 51.5l35 19.5 35-19.5M107 110.5v59m70-59v59M142 130v59m-35-38.5 35 19.5 35-19.5"/>
      <g class="socket" fill="#f1f6f8" stroke="#8298a7" stroke-dasharray="3 3">${block}</g>
      <g class="module" fill="#fff">${block}</g>
      <path d="m142 18 82 46v93l-82 46-82-46V64z" stroke="#b1bac1" stroke-dasharray="2 3"/>`;
  }
  return `<svg class="feature-drawing" data-scene="${type}" viewBox="0 0 280 210" fill="none" stroke="#27333d" stroke-width="1" aria-hidden="true">${defs}<g class="feature-art" id="scene-${type}">${content}</g></svg>`;
}

const guideFor = key => '/' + pluginGuidePath(extensions.find(item => item.key===key));
const features = [
  {
    id:'workspace', title:"One extension center",
    summary:"Install, configure and manage your extensions in a shared workspace. Keep useful tools within reach.",
    detail:"Open the extension center in CloudTower to see which tools are installed, check their status and change their settings.",
    example:"Finding a missing action",
    note:"If Host Terminal is missing from a host’s menu, check that the plugin is enabled and its service is running. Then reload the host page and check your permissions.",
    href:'/guide.html#extension-workflow', link:'Explore the plugin workflow',
  },
  {
    id:'configuration', title:"Independent settings",
    summary:"Configure each extension separately and review its settings before saving.",
    detail:"Open the settings for the extension you want to change. Check which resources the change affects before you save.",
    example:"A different vendor on one host",
    note:"In IPMI Redirection, choose a default BMC vendor, then override it for a single host. A host setting takes precedence over the cluster setting and the global default.",
    href:guideFor('ipmi'), link:'Read the plugin guide',
  },
  {
    id:'activation', title:"Activate with intent",
    summary:"Review compatibility and permissions before enabling an extension.",
    detail:"Check that the plugin supports your CloudTower build and review the access it needs. Give it only the permissions required for the selected resources.",
    example:"Enabling Host Terminal",
    note:"In SSH Channel, allow interactive sessions for Host Terminal on the intended host. Enabling the plugin alone does not grant SSH access to that host.",
    href:guideFor('terminal'), link:'Read the plugin guide',
  },
  {
    id:'compatibility', title:"Version-aware by design",
    summary:"Check the exact CloudTower build and framework requirements before an extension can run.",
    detail:"Rivetin only supports CloudTower 4.10.0.",
    example:"Checking an upgrade",
    note:"Then check each plugin and its dependencies. An older package may list additional builds that the current platform no longer supports.",
    href:'/guide.html#compatibility', link:'Check compatibility',
  },
  {
    id:'audit', title:"A record of changes",
    summary:"Review management actions in the extension center, with the actor, outcome and time in view.",
    detail:"Use the activity log in the extension center to see who made a change, when it happened and whether the action succeeded.",
    example:"Tracing a change",
    note:"If a tool disappears after maintenance, look for a recent disable or upgrade action. Compare its result with the current plugin status before trying again.",
    href:'/guide.html#ui-contributions', link:'Check plugin settings',
  },
  {
    id:'modular', title:"Modular at the core",
    summary:"Keep features and releases independent while sharing a consistent configuration and lifecycle.",
    detail:"Each plugin has its own version and settings. Plugins can share a service while keeping separate permissions for the work they do.",
    example:"One SSH service, two tools",
    note:"Host Terminal uses interactive sessions. Disk SMART reads disk health data. Authorize each plugin separately in SSH Channel and choose the hosts it can reach.",
    href:guideFor('ssh'), link:'Read the plugin guide',
  },
];

function featureGrid() {
  return features.map(({id,title,summary})=>`<article class="feature" data-feature="${id}">
    <h3><button type="button" class="feature-open" aria-haspopup="dialog" aria-controls="why-${id}" aria-describedby="why-summary-${id}">${title} ${icon('external')}</button></h3>
    <p id="why-summary-${id}">${summary}</p>
    ${drawing(id)}
  </article>`).join('');
}

function featureDialogs() {
  // Reuse the card artwork so its labels and geometry stay in sync in both languages.
  return features.map(({id,title,detail,example,note,href,link})=>`
    <dialog class="extension-dialog feature-dialog" id="why-${id}" aria-labelledby="why-name-${id}" aria-describedby="why-copy-${id}">
      <div class="dialog-content">
        <button type="button" class="dialog-close" aria-label="Close details">×</button>
        <div class="feature-stage">
          <svg class="feature-drawing feature-preview" viewBox="0 0 280 210" fill="none" stroke="#27333d" aria-hidden="true"><use href="#scene-${id}"/></svg>
        </div>
        <span class="section-label">Why Rivetin</span>
        <h2 id="why-name-${id}">${title}</h2>
        <p id="why-copy-${id}">${detail}</p>
        <h3 class="dialog-subheading">${example}</h3>
        <p>${note}</p>
        <div class="hero-actions"><a class="text-link" href="${href}">${link} ${icon('arrow')}</a></div>
      </div>
    </dialog>`).join('');
}

function footer() {
  return `<footer class="footer"><div class="container"><div class="footer-top"><div class="footer-brand"><a href="/index.html" aria-label="Rivetin home">${brand}</a><p>Small extensions.<br>A better CloudTower.</p></div><div class="footer-column"><h3>Project</h3><a href="/index.html#platform">Why Rivetin</a><a href="/index.html#downloads">Components</a><a href="/index.html#extensions">Extensions</a><a href="/index.html#get-started">Getting started</a><a href="/guide.html#development">Release overview</a></div><div class="footer-column"><h3>Resources</h3><a href="/guide.html">Documentation</a><a href="/developers.html">Developers</a><a href="/guide.html#compatibility">Compatibility</a><a href="${repository}" target="_blank" rel="noopener noreferrer">Website repository ${icon('external')}</a></div></div><div class="footer-bottom"><span>© 2026 Rivetin · Apache-2.0</span><p>Independent community project. Not affiliated with or endorsed by SmartX.</p><a href="https://rivetin.dev">rivetin.dev ${icon('external')}</a></div></div></footer>`;
}

// Preview controls have no URL. Only the two catalog documents are linked.
function downloadButton(label, plugin = false) {
  const action = plugin
    ? `<span>${label}</span>${icon('arrow')}`
    : `${icon('download')}<span>${label}</span>`;
  return `<button type="button" class="button download-button${plugin ? ' button-dark' : ''}">
    <span class="download-label">${action}</span>
    <span class="download-result" role="status" aria-atomic="true"></span>
  </button>`;
}

const components = [
  {
    id:'installer', name:'CLI', role:'Installation', icon:'terminal',
    summary:'Install, repair and upgrade Rivetin from Windows or macOS.',
    environment:'Windows AMD64 or macOS ARM64',
    companion:'Offline platform bundle',
    tasks:[
      'Check the bundle and selected plugins before connecting to the server.',
      'Choose the target CloudTower installation and review changes before applying them.',
      'Keep the latest verified core backup and the operation record for recovery.',
    ],
    guide:'installation', link:'Read the installation guide',
  },
  {
    id:'framework', name:'Framework + Island', role:'CloudTower integration', icon:'menu',
    summary:'Manage permissions and plugins in the framework. Island brings their menus and pages into CloudTower.',
    environment:'CloudTower server and browser',
    companion:'Plugin center and extensions',
    tasks:[
      'Use the plugin center to review compatibility, settings and access requirements.',
      'Island adds actions to the menus and detail pages for the resource you select.',
      'The framework checks permissions on the server and records management actions.',
    ],
    guide:'extension-workflow', link:'Explore the plugin workflow',
  },
  {
    id:'lcm', name:'Lifecycle Manager (LCM)', role:'Maintenance', icon:'lifecycle',
    summary:'Coordinate framework upgrades and recovery on the server.',
    environment:'CloudTower server',
    companion:'CLI and framework',
    tasks:[
      'Set up the framework during the first installation.',
      'Track maintenance requests so you can check their status after reconnecting.',
      'Coordinate framework recovery. Back up plugin data separately before maintenance.',
    ],
    guide:'recovery', link:'Review backup and recovery',
  },
  {
    id:'runtime', name:'Runtime', role:'Plugin services', icon:'cube',
    summary:'Provide a shared environment for plugin services on Linux AMD64.',
    environment:'Linux AMD64 containers',
    companion:'Framework, LCM and plugin backends',
    tasks:[
      'Provide the base image used by server components and plugin services.',
      'Each component supplies its own application code and dependencies.',
      'Check the runtime requirements of each component before an upgrade.',
    ],
    guide:'compatibility', link:'Check compatibility',
  },
];

function componentDialogs() {
  return components.map(item=>`<dialog class="extension-dialog component-dialog" id="component-${item.id}" aria-labelledby="component-name-${item.id}" aria-describedby="component-intro-${item.id}">
    <div class="dialog-content">
      <button type="button" class="dialog-close" aria-label="Close details">×</button>
      <span class="dialog-icon">${icon(item.icon)}</span>
      <span class="badge">${item.role}</span>
      <h2 id="component-name-${item.id}">${item.name}</h2>
      <p id="component-intro-${item.id}">${item.summary}</p>
      <dl class="extension-facts">
        <div><dt>Runs on</dt><dd>${item.environment}</dd></div>
        <div><dt>Works with</dt><dd>${item.companion}</dd></div>
      </dl>
      <h3 class="dialog-subheading">What it does</h3>
      <ul class="capability-list">${item.tasks.map(text=>`<li>${text}</li>`).join('')}</ul>
      <div class="hero-actions">
        <a class="text-link" href="/guide.html#${item.guide}">${item.link} ${icon('arrow')}</a>
      </div>
    </div>
  </dialog>`).join('');
}

function platformComponents() {
  return `<section class="release-status container" id="downloads" aria-labelledby="status-title">
    <div class="release-overview">
      <div><span class="section-label">How it works</span><h2 id="status-title">Platform components</h2></div>
      <p>Install Rivetin from your computer. Manage extensions directly in CloudTower.</p>
    </div>
    <div class="component-grid">
      ${components.map(({id,name,role,summary}) => `<article data-component="${id}">
        <h3><button type="button" class="component-open" aria-haspopup="dialog" aria-controls="component-${id}" aria-describedby="summary-${id}">${name} ${icon('external')}</button></h3>
        <span class="component-role">${role}</span>
        <p id="summary-${id}">${summary}</p>
        ${componentDiagram(id)}
      </article>`).join('')}
    </div>
    <div class="platform-downloads">
      ${downloadButton('Download Windows CLI')}
      ${downloadButton('Download macOS CLI')}
      ${downloadButton('Download offline bundle')}
    </div>
  </section>`;
}

function gettingStarted() {
  return `<section class="start-section container" id="get-started">
    <div>
      <span class="section-label">Getting started</span>
      <h2>Start with<br>your environment.</h2>
      <p>Understand the requirements, find the right build,<br>and choose the extensions that fit your workflow.</p>
      <a class="button button-dark" href="/guide.html">Read the installation guide ${icon('arrow')}</a>
    </div>
    <ol class="start-steps">
      <li><span>01</span><div><h3>Check compatibility</h3><p>Rivetin only supports CloudTower 4.10.0.</p></div></li>
      <li><span>02</span><div><h3>Install the framework</h3><p>Use the portable CLI and keep recovery information close.</p></div></li>
      <li><span>03</span><div><h3>Make it your own</h3><p>Configure an extension, review its scope, then enable it.</p></div></li>
      <li><span>04</span><div><h3>Create your own plugin</h3><p>Turn a routine task into a CloudTower extension with the Rivetin SDK.</p><a class="text-link" href="/developers.html">Plugin developer guide ${icon("arrow")}</a></div></li>
    </ol>
  </section>`;
}

function dialogs() {
  return extensions.map(e => {
    const {version, compatibility} = e.preview;
    return `<dialog class="extension-dialog" id="detail-${e.key}" aria-labelledby="dialog-title-${e.key}" aria-describedby="dialog-copy-${e.key}">
      <div class="dialog-content"><button class="dialog-close" aria-label="Close details">×</button>
        <span class="dialog-icon">${icon(e.icon)}</span><span class="badge">${releaseLabel}</span>
        <h2 id="dialog-title-${e.key}">${e.name}</h2><code>${e.id}</code>
        <dl class="extension-facts">
          <div><dt>Plugin version</dt><dd><code>${version}</code></dd></div>
          <div><dt>Minimum Rivetin</dt><dd><code>${compatibility.frameworkMinVersion}</code></dd></div>
          <div><dt>CloudTower builds</dt><dd><code>${compatibility.towerBuilds.join(', ')}</code></dd></div>
        </dl>
        ${buildNotice(compatibility)}
        <h3 class="dialog-subheading">What it does</h3>
        <ul class="capability-list">${e.capabilities.map(item=>`<li>${item}</li>`).join('')}</ul>
        <h3 class="dialog-subheading">Scope and limitations</h3><p id="dialog-copy-${e.key}">${e.detail}</p>
        <div class="hero-actions">
          <a class="text-link plugin-guide" href="/${pluginGuidePath(e)}">Read the plugin guide ${icon('arrow')}</a>
          ${downloadButton('Download plugin', true)}
        </div>
      </div></dialog>`;
  }).join('');
}

function library() {
  const rows = extensions.map(e => `<article class="extension-row" id="extension-${e.key}" data-category="${e.category}">
    <div class="extension-title">${icon(e.icon)}
      <div class="extension-name">
        <h3>${e.name}</h3>
        <span><code>v${e.preview.version}</code> · <span>${releaseLabel}</span>${listsTarget(e.preview.compatibility) ? '' : ` · <code>CloudTower ${e.preview.compatibility.towerBuilds.join(', ')}</code>`}</span>
      </div>
    </div>
    <p>${e.description}</p>
    <span class="badge enhancement-badge">${e.enhancement}</span>
    <button class="extension-open" data-extension="${e.key}" aria-label="View ${e.name}" aria-haspopup="dialog" aria-controls="detail-${e.key}">${icon('external')}</button>
  </article>`).join('');
  return `<section class="extensions-section container" id="extensions">
    <div class="section-heading">
      <div><span class="section-label">The extension library</span><h2>Built around<br>the work you do.</h2></div>
      <div class="library-version"><span>${releaseLabel}</span> <code>v${display.version}</code><br><code>CloudTower 4.10.0</code></div>
    </div>
    <div class="extension-toolbar">
      <div class="filters" role="group" aria-label="Filter extensions">
        <button class="filter is-active" data-filter="all" aria-pressed="true">All extensions <span>${extensions.length}</span></button>
        <button class="filter" data-filter="management" aria-pressed="false">Management</button>
        <button class="filter" data-filter="infrastructure" aria-pressed="false">Infrastructure</button>
        <button class="filter" data-filter="utilities" aria-pressed="false">Utilities</button>
      </div>
      <span class="result-count" role="status" aria-live="polite">${extensions.length} extensions</span>
    </div>
    <div class="extension-list">${rows}</div>
    <div class="catalog-preview">
      <p>Open an extension to see its features and CloudTower requirements.</p>
      <div class="hero-actions">
        <a class="text-link" href="/catalog/v4/plugins.json">Historical catalog ${icon('external')}</a>
        <a class="text-link" href="/catalog/v4/release.json">Historical catalog metadata ${icon('external')}</a>
      </div>
    </div>
  </section>`;
}

function home() {
  return `${head('Rivetin — Small extensions. A better CloudTower.','A modular extension platform for CloudTower. Bring practical tools, independent settings and deliberate control into one workspace.')}<body>${header()}<main id="main">
  <section class="hero container">
    <div class="hero-copy">
      <div class="hero-title"><h1>Rivetin</h1><h2>Small extensions.<br>A better CloudTower.</h2></div>
      <div class="hero-side">
        <p>A modular home for the tools that make your SmartX infrastructure easier to manage.</p>
        <div class="hero-actions">
          <a class="button button-dark" href="#extensions">Explore extensions ${icon('arrow')}</a>
          <a class="text-link" href="/guide.html">Read the docs ${icon('external')}</a>
        </div>
        <div class="release-strip">
          <span class="preview-status"><i></i><span>${releaseLabel}</span> <code>v${display.version}</code></span>
          ${candidate ? `<span class="stable-status"><span>Latest stable</span> <code>v${latest}</code></span>` : ''}
        </div>
      </div>
    </div>
    <div class="hero-art">${cloudDiagram(paths)}</div>
  </section>
  <section class="platform container" id="platform"><div class="platform-intro"><span class="section-label">Why Rivetin</span><div class="platform-statement"><h2>Independent tools.<br>A consistent experience.</h2><p>Rivetin is a modular extension platform for SmartX CloudTower.</p></div></div><div class="feature-grid">${featureGrid()}</div></section>
  ${platformComponents()}
  ${library()}
  ${gettingStarted()}
  <section class="community-section container"><span class="section-label">A community project</span><h2>Built independently.<br>Made to be useful.</h2><p>A growing collection of focused tools for CloudTower.<br>Follow the project as the framework and extensions evolve.</p><a class="button button-outline" href="/guide.html#development">Follow development ${icon('arrow')}</a><div class="community-art" aria-hidden="true"><svg viewBox="0 0 600 160" fill="none"><path d="M0 80h145l35-35h95m325 35H455l-35-35h-95M40 120h140l25-25h70m285 25H420l-25-25h-70M100 10v20l60 60h115m225-80v20l-60 60H325"/><rect x="275" y="25" width="50" height="90" rx="4"/><circle cx="300" cy="70" r="11"/><path d="M290 70h20m-10-10v20"/><circle cx="145" cy="80" r="3"/><circle cx="455" cy="80" r="3"/><circle cx="40" cy="120" r="3"/><circle cx="560" cy="120" r="3"/></svg></div></section></main>${footer()}${featureDialogs()}${componentDialogs()}${dialogs()}</body></html>`;
}

function guide() {
  return `${head('Documentation — Rivetin','Rivetin compatibility, project status and extension reference for CloudTower.','guide.html')}<body>${header(true)}${documentation({project:{...project,display},extensions:guideExtensions,icon})}${footer()}</body></html>`;
}

function pluginGuide(extension) {
  const page = pluginGuidePath(extension);
  const title = extension.name + ' — Rivetin';
  const content = pluginDocumentation({extension,extensions:guideExtensions,icon});
  return [page, `${head(title,extension.description,page)}<body>${header(true)}${content}${footer()}</body></html>`];
}

export const pages = {
  ...Object.fromEntries(guideExtensions.map(pluginGuide)),
  'index.html':home(),
  'guide.html':guide(),
  'developers.html':`${head('Plugin developer guide — Rivetin','Build CloudTower plugins with the Rivetin SDK.','developers.html')}<body>${header(false,true)}${developerGuide(icon)}${footer()}</body></html>`,
  '404.html':`${head('Page not found — Rivetin','The requested page could not be found.','404.html')}<body>${header(true)}<main id="main" class="not-found container"><span class="section-label">404 / Page not found</span><h1>This page<br>isn’t connected yet.</h1><p>Head back to Rivetin and pick up where you left off.</p><a class="button button-dark" href="/index.html">Back to Rivetin ${icon('arrow')}</a></main>${footer()}</body></html>`,
};

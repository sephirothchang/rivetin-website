import { troubleshooting } from './troubleshooting.mjs';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function codeBlock(title, content, cli = false) {
  return `<div class="code-block">
    <div class="code-heading"><span>${escape(title)}</span><button type="button" class="copy-code" aria-label="Copy ${escape(title)}">Copy</button></div>
    <pre tabindex="0"><code${cli ? ' data-cli-command' : ''}>${escape(content)}</code></pre>
  </div>`;
}

const clients = [
  {
    name: 'Windows', architecture: 'Windows · AMD64', example: '.\\rivetin-cli.exe',
    description: 'Open PowerShell in that folder and compare both SHA-256 values to the list.',
    title: 'Check files in PowerShell',
    command: 'Get-FileHash -Algorithm SHA256 -Path .\\rivetin-cli.exe, .\\rivetin-platform.tar | Format-List Path, Hash',
  },
  {
    name: 'macOS', architecture: 'macOS · Apple Silicon', example: './rivetin-cli',
    description: 'Open Terminal in that folder and compare both SHA-256 values to the list.',
    title: 'Check files in Terminal',
    command: 'shasum -a 256 ./rivetin-cli ./rivetin-platform.tar',
    after: '<p>Once the hashes match, run <code>chmod +x ./rivetin-cli</code> to make the installer executable.</p>',
  },
];

function clientTabs() {
  const tabs = clients.map((client, index) =>
    `<button type="button" id="tab-${index}" role="tab" aria-selected="${index === 0}" aria-controls="panel-${index}" tabindex="${index === 0 ? '0' : '-1'}" data-os="${index}" data-cli-executable="${escape(client.example)}">${client.name}</button>`
  ).join('');
  const panels = clients.map((client, index) =>
    `<div class="os-panel" id="panel-${index}" role="tabpanel" aria-labelledby="tab-${index}"${index === 0 ? '' : ' hidden'}>
      <span class="panel-label">${client.architecture}</span>
      <p>${client.description}</p>
      ${codeBlock(client.title, client.command)}
      ${client.after ?? ''}
    </div>`
  ).join('');
  return `<div class="os-tabs" role="tablist" aria-label="Client operating system">${tabs}</div>${panels}`;
}

// Use the plugin ID rather than its translated title for stable, shareable URLs.
export function pluginGuidePath(extension) {
  if (!/^rivetin-[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(extension.id)) throw new Error('Invalid plugin guide identifier');
  return 'docs/plugins/' + extension.id.slice('rivetin-'.length) + '.html';
}

const topics = [
  ['overview', 'Overview'], ['compatibility', 'Compatibility'],
  ['release-status', 'Release files'], ['installation', 'Installation'],
  ['extension-workflow', 'Manage extensions'], ['recovery', 'Updates and recovery'],
  ['development', 'Release overview'],
];

// Retired plugins keep their published URLs and catalog entries, but the
// sidebar and the directory both describe the current set of plugins.
const targetBuild = '4.10.0';
export const listsTarget = compatibility => compatibility.towerBuilds.includes(targetBuild);
const activeGuides = extensions => extensions.filter(item => item.development && listsTarget(item.development.compatibility));

// The displayed version and build list always come from the original package.
export function buildNotice({ towerBuilds }) {
  if (!towerBuilds.includes(targetBuild)) return '<p class="legacy-build">This package is for earlier installations only. It cannot be installed or upgraded on CloudTower 4.10.0.</p>';
  return towerBuilds.length > 1 ? '<p>The package lists several builds. Rivetin 0.4.4 currently requires CloudTower 4.10.0 for installation and upgrades.</p>' : '';
}

function guideIndex(extensions, icon) {
  return `<section id="plugin-guides" tabindex="-1">
    <h2>Plugin guides</h2>
    <p>Select a plugin for compatibility, setup steps and troubleshooting.</p>
    <ul class="guide-index">${activeGuides(extensions).map(item => `
      <li><a href="/${pluginGuidePath(item)}">
        ${icon(item.icon)}
        <span><strong>${escape(item.name)}</strong><span>${escape(item.description)}</span></span>
        ${icon('arrow')}
      </a></li>`).join('')}
    </ul>
  </section>`;
}

// All guide URLs have the same sidebar. Its links also work on a direct visit
// or when the visitor opens a guide in a new tab.
function reader({ extensions, icon, selected, article }) {
  const pluginLinks = activeGuides(extensions).map(item=>`
    <a href="/${pluginGuidePath(item)}"${selected===item.id?' aria-current="page"':''}>${icon(item.icon)}<span>${escape(item.name)}</span></a>`);
  return `<main id="main" class="docs-layout container">
    <nav class="docs-sidebar" aria-label="Documentation">
      <span class="section-label">Documentation</span>
      ${topics.map(([id,name])=>`<a href="/guide.html#${id}">${name}</a>`).join('')}
      <div class="guides-tree">
        <div class="guides-heading">
          <a id="plugin-guides-link" href="/guide.html#plugin-guides">Plugin guides</a>
          <button type="button" aria-labelledby="plugin-guides-link" aria-controls="plugin-sidebar" aria-expanded="true" hidden>${icon('chevron')}</button>
        </div>
        <div class="plugin-sidebar" id="plugin-sidebar">${pluginLinks.join('')}</div>
      </div>
      <p class="reader-error" role="alert" hidden>Could not load this guide. Select it again to retry.</p>
      <a href="/">← Back to Rivetin</a>
    </nav>
    ${article}
  </main>`;
}

function topologyExample(icon) {
  return `<figure class="topology-example">
    <div class="topology-links" aria-hidden="true">
      <code><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/></svg>VM 01</code>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke-width="2">
        <path d="M0 50H20C50 50 50 25 80 25H100" stroke="#536d82" vector-effect="non-scaling-stroke"/>
        <path d="M0 50H20C50 50 50 75 80 75H100" stroke="#b85812" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>
      </svg>
      <code>${icon('topology')}VLAN 10</code>
      <code>${icon('topology')}VLAN 20</code>
    </div>
    <figcaption>The solid line shows the current connection to VLAN 10. The dashed line shows the proposed move to VLAN 20.</figcaption>
  </figure>`;
}

function issueDetails({ key, development, preview }) {
  const { title, checks } = troubleshooting[key];
  return `<details class="docs-details issue">
    <summary>${escape(title[0])}</summary>
    <div id="troubleshooting">
      <div class="issue-version">
        <span>${development ? 'Plugin version' : 'Preview version'}</span>
        <code>${escape((development ?? preview).version)}</code>
      </div>
      ${checks.map(([text])=>`<p>${escape(text)}</p>`).join('')}
    </div>
  </details>`;
}

const guideUpdates = {
  smart: {
    anchor:'disk-sampling',
    notes:[
      "Check the operational scope in SSH Channel. Scheduling disk reads requires credentials for each host. Do not rely on the bound-only filter to restrict collection. Limit the approved hosts in SSH Channel.",
    ],
  },
  terminal: {
    anchor:'terminal-downloads',
    notes:[
      "With direct file access in the browser, Host Terminal saves download progress every 4 MiB. After a refresh, select the original partial file. If the size or contents differ, the download stops at the saved position. Restore the partial file or start a new download to a different file.",
    ],
  },
  vcenter: {
    anchor:'vcenter-options',
    notes:[
      "Enter a nonempty value when adding, editing or renaming an advanced option. Leave existing empty values unchanged or select Remove to delete an option.",
      "For an older request that added an empty value, check the original task. If it succeeded but two complete checks of the same updated configuration confirm the key is missing, the plugin marks the change as not applied and releases the lock. Incomplete results stay pending. Check other changes before submitting anything else.",
    ],
  },
  health: {
    anchor:'cluster-health',
    notes:[
      "While the page is visible, metrics refresh about two minutes after each collection. Refreshing does not run an inspection. Inspection pass rates cover the last 14 days, 12 months or 12 quarters.",
      "On the Inspections tab, Latest inspection shows when the last completed task was created, even if it failed. A complete report calculates the pass rate from the checks performed. Manage schedules in the plugin center under Cluster Health.",
      "For hardware samples, grant Cluster Health access to the selected hosts and approve read-smart and read-edac in SSH Channel as needed. Assign host credentials. Collection repeats about 30 minutes after each round. ROOT can view samples under Hardware health → Dimension metrics. These readings do not affect the score.",
      "In the plugin center, open Cluster Health → Inspection schedules → New automatic inspection. Choose clusters, checks and a time zone (Asia/Shanghai by default). Schedule daily, weekly, monthly or quarterly runs. Saving sets future runs only. The inspection center shares the same list. Check it before adding another schedule.",
      "In the plugin center, verify the scheduler and CloudTower service account. Open Run history to review tasks or export an available report. With Rivia enabled, authorized users can send inspection results to the selected model for analysis.",
      "Before switching to Cluster Health, back up the Automated Inspection settings and data volume. Disable and uninstall the old plugin, retaining its data to release inspection.auto. Keep both plugins stopped. Move only verified compatible data files and keep the destination volume’s own identity. Check schedules, history, unresolved tasks and the next run before resuming.",
    ],
  },
  object: {
    anchor:'object-storage',
    notes:[
      "Open Object Storage → Manage to configure bucket replication, assign policies to groups or work with S3 Tables inside the plugin. This requires ROOT or ADMIN, permission to operate the plugin and access to the service.",
      "For new deployments, use the service package and catalog from the same release. Existing nodes keep their management extension when you upgrade the plugin. Full management needs r10. Check the update and recovery plan separately. Rolling back the plugin leaves the extension unchanged.",
      "Use the grouped sidebar or the top menu on narrow screens. If a copy or move is unconfirmed, check both the source and the destination before taking further action.",
      "If event notifications are off, enable them in System settings before configuring a target.",
      "Select a managed service and a node to compare resource use with deployment and transfer activity. The timeline covers operations the plugin observes. Direct traffic from external S3 clients is outside its scope.",
    ],
  },
  rivia: {
    anchor:'rivia-settings',
    notes:[
      "Open General → Appearance and guidance in Rivia. The three cards take turns showing idle animations. Hover over a card to preview it. On wide screens, the 1:1 inset shows the actual size of the floating button.",
      "Click a card or use the arrow keys to choose Mag-Lev Sprite, R-Orbital Core (default) or Cyber-Pet Pod. Select Save to apply the style. Rivia respects your system’s reduced motion setting.",
    ],
  },
};

function developmentLinks(extensions, icon) {
  return Object.entries(guideUpdates).map(([key, {anchor}]) => {
    const item = extensions.find(extension => extension.key === key);
    if (!item) return '';
    return `<li id="${anchor}"><a class="text-link" href="/${pluginGuidePath(item)}">${escape(item.name)} ${icon('arrow')}</a>
      ${item.development ? `<code>${escape(item.development.version)}</code>` : ''}
    </li>`;
  }).join('');
}

export function pluginDocumentation({ extension, extensions, icon }) {
  const { version, compatibility } = extension.development ?? extension.preview;
  const update = guideUpdates[extension.key];
  const replacement = extension.key === 'inspection' && extensions.find(item => item.key === 'health');
  return reader({extensions, icon, selected:extension.id, article:`
    <article class="docs-content plugin-content" data-page="/${pluginGuidePath(extension)}" tabindex="-1">
      <span class="section-label">Plugin guides</span>
      <div class="plugin-heading">${icon(extension.icon)}<h1>${escape(extension.name)}</h1></div>
      <p class="docs-lead">${escape(extension.description)}</p>
      ${replacement ? `<div class="docs-rule retired-guide">
        <p>Automated Inspection has been retired. Use Cluster Health to schedule and review inspections.</p>
        <p>${escape(guideUpdates.health.notes.at(-1))}</p>
        <a class="text-link" href="/${pluginGuidePath(replacement)}">${escape(replacement.name)} ${icon('arrow')}</a>
      </div>` : ''}
      <dl class="extension-facts">
        <div><dt>${extension.development ? 'Plugin version' : 'Preview version'}</dt><dd><code>${escape(version)}</code></dd></div>
        <div><dt>Minimum Rivetin</dt><dd><code>${escape(compatibility.frameworkMinVersion)}</code></dd></div>
        <div><dt>CloudTower builds</dt><dd><code>${escape(compatibility.towerBuilds.join(', '))}</code></dd></div>
      </dl>
      ${buildNotice(compatibility)}
      <section id="usage">
        <h2>How to use it</h2>
        ${extension.key === 'topology' ? topologyExample(icon) : ''}
        <ol class="docs-steps">${extension.steps.map(step=>`<li>${escape(step)}</li>`).join('')}</ol>
        ${update ? update.notes.map(text=>`<p>${escape(text)}</p>`).join('') : ''}
      </section>
      <section id="scope">
        <h2>Scope and limitations</h2>
        <p>${escape(extension.detail)}</p>
        ${extension.requirements ? `<p>${escape(extension.requirements)}</p>` : ''}
        ${extension.validation ? `<h2>Previous checks</h2><p>${escape(extension.validation)}</p>` : ''}
        ${extension.downloadNotice ? `<span class="download-notice">${escape(extension.downloadNotice)}</span>` : ''}
        ${issueDetails(extension)}
        <div class="hero-actions">
          <a class="text-link" href="/guide.html#extension-workflow">Manage extensions ${icon('arrow')}</a>
          <a class="text-link" href="/guide.html#plugin-guides">Browse plugin guides ${icon('arrow')}</a>
          ${extension.developmentOnly ? '' : `<a class="text-link" href="/#extension-${escape(extension.key)}">Back to plugin list ${icon('arrow')}</a>`}
        </div>
      </section>
    </article>`});
}

export function documentation({ project, extensions, icon }) {
  // The tabs also change the executable prefix in the copyable examples.
  const executable = clients[0].example;
  const verify = `${executable} version\n${executable} verify --bundle ./rivetin-platform.tar --tower-build 4.10.0`;
  return reader({ extensions, icon, article:`
    <article class="docs-content" data-page="/guide.html">
      <span class="section-label">Getting started</span>
      <h1 id="overview">Rivetin on CloudTower</h1>
      <p class="docs-lead">This guide covers Rivetin <code>${escape(project.display.version)}</code>. For the latest stable version, follow the instructions for the release marked Latest on GitHub.</p>
      <a class="text-link" href="/guide.html#plugin-guides">Browse plugin guides ${icon('arrow')}</a>
      <div class="docs-notice"><span class="note-dot"></span><div>
        <strong>Internal test coverage</strong>
        <p>Rivetin only supports CloudTower 4.10.0.</p>
      </div></div>

      <section id="compatibility">
        <span class="section-label">01 / Compatibility</span>
        <h2>Check the target server</h2>
        <p>Fresh installs, repairs and upgrades require CloudTower 4.10.0 on Linux AMD64. Stop if the version is unknown or differs.</p>
        <p>On CloudTower 4.9, keep the existing installation, original installer, bundle, operation records and backups. Use the tools for that version to check status, diagnose issues or export configuration where supported. Back up business data volumes separately.</p>
        <p>Before rolling back, verify that the original operation records match the trusted package for that version. A full uninstall permanently deletes platform configuration and data.</p>
        <p>Use a maintenance window. Confirm you can sign in with a local CloudTower ROOT account and reach the server over SSH.</p>
        <p>For an existing installation, back up plugin data separately before maintenance. Keep the previous installer, platform bundle and recovery files together.</p>
        <a class="text-link" href="#recovery">Review backup and recovery ${icon('arrow')}</a>
      </section>

      <section id="release-status">
        <span class="section-label">02 / Release files</span>
        <h2>Verify the release files</h2>
        <p>From the same GitHub release, download the CLI for your computer, the platform TAR and <code>SHA256SUMS</code>. Use a private, writable folder. Keep the TAR intact.</p>
        <p>For these examples, name the local CLI copy <code>rivetin-cli.exe</code> on Windows AMD64 or <code>rivetin-cli</code> on Apple Silicon. Name the platform copy <code>rivetin-platform.tar</code>. Keep the original filenames for checksum lookup.</p>
        <p>For optional plugins, verify the plugin collection ZIP against the same list. Extract the collection once. Put the individual ZIPs in <code>plugins/</code> beside the CLI. Keep software packages with their catalogs for deployment from the corresponding plugin.</p>
        ${clientTabs()}
        <p>Stop if either checksum differs. If both match, check the CLI version and verify the platform offline.</p>
        ${codeBlock('Verify the offline bundle', verify, true)}
        <p>This offline check tests the bundle against <code>4.10.0</code> without contacting the server. Confirm the actual server version separately before you continue.</p>
        <details class="docs-details">
          <summary>Building from authorized source</summary>
          <div>
            <p>If you use the archived portable client, keep its binaries and recovery records together. To build the current installer, follow <code>Rivetin/installer/CLI/README.md</code> from the repository root and use the matching offline bundle.</p>
            ${codeBlock('Build the native Windows CLI', 'bash Rivetin/installer/CLI/rust/build.sh "$PWD/release/installer-candidate" windows/amd64')}
          </div>
        </details>
      </section>

      <section id="installation">
        <span class="section-label">03 / Installation</span>
        <h2>Run the installer</h2>
        <p>Confirm the server identity through a trusted channel. By default the installer accepts self-signed certificates. Use <code>--verify-tls</code> to require a trusted certificate and <code>--ssh-hostkey</code> with the verified SSH fingerprint to pin the host key.</p>
        ${codeBlock('Open the interactive wizard', executable, true)}
        <ol class="docs-steps">
          <li>In the Chinese menu, choose 1 for a fresh install or 2 for maintenance (the default). Option 3 completely removes Rivetin and its data. Enter 0 to exit.</li>
          <li>Enter the CloudTower address, administrator username and SSH username. Enter each password only at its hidden prompt.</li>
          <li>Choose the plugins you need. The installer finds the bundle beside the executable. If asked, select the target node, storage class and ingress class.</li>
          <li>Review the target and planned changes. Type <code>yes</code> only when ready to apply them. Wait for the installer to finish, then open the Rivetin plugin center in CloudTower to check component status.</li>
        </ol>
      </section>

      <section id="extension-workflow">
        <span class="section-label">04 / Manage extensions</span>
        <h2>Choose and configure plugins</h2>
        <p>A fresh install includes SSH Channel. Optional plugins start unchecked. Select the ones you need, then check their status and permissions in the plugin center.</p>
        <p>Review the publisher, permissions, version and dependencies before installation. The target must meet the minimum framework version, framework API, exact CloudTower build and any SMTX requirements.</p>
        <p>In maintenance, review the proposed upgrades for installed plugins. Exit the maintenance menu with 0 to release the lock.</p>
        <div class="docs-rule" id="ui-contributions">
          <strong>Check plugin settings</strong>
          <p>Confirm the plugin is enabled and its service is running if it has one. Reload the relevant CloudTower page to see its menu or actions. Access also depends on your role.</p>
        </div>
      </section>

      <section id="recovery">
        <span class="section-label">05 / Updates and recovery</span>
        <h2>Protect your data before an upgrade</h2>
        <p>Pause plugin writes and back up each plugin’s own data volume. The installer backs up the framework configuration, lifecycle manager configuration and control volume during core maintenance. It keeps the latest verified set for each installation.</p>
        <p>For repairs or upgrades, choose 2 (Maintenance) → Platform maintenance. Existing plugins retain their enabled or disabled state. If a legacy deployment is detected, stop and plan the migration separately. A full uninstall permanently deletes data.</p>
        <div class="docs-rule">
          <strong>If maintenance stops</strong>
          <p>Check the operation status before retrying. Retain the original bundle, checksum and <code>rivetin-operations</code> folder. Use <code>--resume</code> with the original operation record and bundle when instructed. Protect the folder because backups can contain credentials.</p>
        </div>
      </section>

      <section id="development">
        <span class="section-label">06 / Release overview</span>
        <h2>Release overview</h2>
        <p>This release includes <code>${project.display.plugins.length}</code> plugins, including SSH Channel, Cluster Health and Rivia. The historical catalog below has its own versions and download policy.</p>
        <div class="docs-rule" id="plugin-resources">
          <strong>Pod status</strong>
          <p>With platform management privileges, ROOT can open Pod status in a backend plugin’s settings to check readiness, CPU and memory trends, and recent redacted logs.</p>
        </div>
        <ul class="guide-updates">${developmentLinks(extensions, icon)}</ul>
        <h3>Extensions</h3>
        <p>The v4 preview lists <code data-catalog-v4-count>${project.extensions.length}</code> plugins.</p>
        <a class="text-link" href="/catalog/v4/plugins.json">Historical catalog ${icon('external')}</a>
        <a class="text-link" href="/catalog/v4/release.json">Historical catalog metadata ${icon('external')}</a>
      </section>
      ${guideIndex(extensions, icon)}
    </article>`});
}

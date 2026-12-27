import { extensionDefinitions } from './extension-copy.mjs';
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
    description: 'Open PowerShell in the folder containing the internal build. Compare both hashes with the supplied SHA-256 values.',
    title: 'Check files in PowerShell',
    command: 'Get-FileHash -Algorithm SHA256 -Path .\\rivetin-cli.exe, .\\rivetin-platform.tar | Format-List Path, Hash',
  },
  {
    name: 'macOS', architecture: 'macOS · Apple Silicon', example: './rivetin-cli',
    description: 'Open Terminal in the folder containing the internal build. Compare both hashes with the supplied SHA-256 values.',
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
  ['release-status', 'Internal builds'], ['installation', 'Installation'],
  ['extension-workflow', 'Manage extensions'], ['recovery', 'Updates and recovery'],
  ['development', 'Development status'], ['troubleshooting', 'Troubleshooting'],
];

// All guide URLs have the same sidebar. Its links also work on a direct visit
// or when the visitor opens a guide in a new tab.
function reader({ extensions, icon, selected, article }) {
  const pluginLinks = extensions.map(item=>`
    <a href="/${pluginGuidePath(item)}"${selected===item.id?' aria-current="page"':''}>${icon(item.icon)}<span>${escape(item.name)}</span></a>`);
  return `<main id="main" class="docs-layout container">
    <nav class="docs-sidebar" aria-label="Documentation">
      <span class="section-label">Documentation</span>
      ${topics.map(([id,name])=>`<a href="/guide.html#${id}">${name}</a>`).join('')}
      <details class="guides-tree" open>
        <summary>Plugin guides ${icon('chevron')}</summary>
        <div class="plugin-sidebar">${pluginLinks.join('')}</div>
      </details>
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

function issueDetails(extension) {
  const { builds, title, checks } = troubleshooting[extension.key];
  const versions = builds ?? [extension.preview.version];
  return `<div class="issue">
    <div class="issue-version">
      <span>${builds ? 'Development build' : 'Preview version'}</span>
      ${versions.map(version=>`<code>${escape(version)}</code>`).join(' ')}
    </div>
    <h3>${escape(title[0])}</h3>
    ${checks.map(([text])=>`<p>${escape(text)}</p>`).join('')}
  </div>`;
}

function troubleshootingIndex(extensions, icon) {
  // The older catalog has Automated Inspection. Cluster Health has its own
  // development notes until the catalog supplies a dedicated plugin guide.
  const health = extensionDefinitions.find(item=>item.key==='health');
  const includeHealth = !extensions.some(item=>item.id===health.id);
  const entries = includeHealth ? [...extensions, health] : extensions;
  return `<section id="troubleshooting" tabindex="-1">
    <span class="section-label">07 / Troubleshooting</span>
    <h2>Troubleshooting by plugin</h2>
    <p>Choose a symptom and check the plugin version before following the steps.</p>
    <ul class="issue-index">${entries.map(item=>{
      const issue = troubleshooting[item.key];
      const href = includeHealth && item.id===health.id
        ? '/guide.html#troubleshooting-health' : `/${pluginGuidePath(item)}#troubleshooting`;
      return `<li><a href="${href}">
        ${icon(item.icon)}
        <span><strong>${escape(item.name)}</strong>${issue.builds ? '<small>Development build</small>' : ''}
          <span>${escape(issue.title[0])}</span></span>
        ${icon('arrow')}
      </a></li>`;
    }).join('')}</ul>
    ${includeHealth ? `<div id="troubleshooting-health" tabindex="-1">
      <h2>${escape(health.name)}</h2>${issueDetails(health)}
      <a class="text-link" href="/guide.html#cluster-health">Development status ${icon('arrow')}</a>
    </div>` : ''}
  </section>`;
}

export function pluginDocumentation({ extension, extensions, icon }) {
  const { version, compatibility } = extension.preview;
  const development = {inspection:'cluster-health', health:'cluster-health', object:'object-storage', rivia:'rivia-settings'}[extension.key];
  return reader({extensions, icon, selected:extension.id, article:`
    <article class="docs-content plugin-content" data-page="/${pluginGuidePath(extension)}">
      <span class="section-label">Plugin guides</span>
      <div class="plugin-heading">${icon(extension.icon)}<h1>${escape(extension.name)}</h1></div>
      <p class="docs-lead">${escape(extension.description)}</p>
      <dl class="extension-facts">
        <div><dt>Preview version</dt><dd><code>${escape(version)}</code></dd></div>
        <div><dt>Minimum Rivetin</dt><dd><code>${escape(compatibility.frameworkMinVersion)}</code></dd></div>
        <div><dt>CloudTower builds</dt><dd><code>${escape(compatibility.towerBuilds.join(', '))}</code></dd></div>
      </dl>
      <section id="usage">
        <h2>How to use it</h2>
        ${extension.key === 'topology' ? topologyExample(icon) : ''}
        <ol class="docs-steps">${extension.steps.map(step=>`<li>${escape(step)}</li>`).join('')}</ol>
      </section>
      <section id="scope">
        <h2>Scope and limitations</h2>
        <p>${escape(extension.detail)}</p>
        ${extension.requirements ? `<p>${escape(extension.requirements)}</p>` : ''}
        ${extension.validation ? `<h2>Development status</h2><p>${escape(extension.validation)}</p>` : ''}
        ${extension.downloadNotice ? `<span class="download-notice">${escape(extension.downloadNotice)}</span>` : ''}
      </section>
      <section id="troubleshooting" tabindex="-1">
        <span class="section-label">${escape(extension.name)}</span>
        <h2>Troubleshooting</h2>
        ${issueDetails(extension)}
        <div class="hero-actions">
          <a class="text-link" href="/guide.html#troubleshooting">Troubleshooting by plugin ${icon('arrow')}</a>
          ${development ? `<a class="text-link" href="/guide.html#${development}">Development status ${icon('arrow')}</a>` : ''}
          <a class="text-link" href="/guide.html#extension-workflow">Manage extensions ${icon('arrow')}</a>
          <a class="text-link" href="/#extension-${escape(extension.key)}">Back to plugin list ${icon('arrow')}</a>
        </div>
      </section>
    </article>`});
}

export function documentation({ project, extensions, icon }) {
  // The tabs also change the executable prefix in the copyable examples.
  const executable = clients[0].example;
  const verify = `${executable} version\n${executable} verify --bundle ./rivetin-platform.tar --tower-build 4.10.0 --plugins all`;
  return reader({ extensions, icon, article:`
    <article class="docs-content" data-page="/guide.html">
      <span class="section-label">Getting started</span>
      <h1 id="overview">Rivetin on CloudTower</h1>
      <p class="docs-lead">Rivetin is in internal development. Downloads are currently unavailable. Explore the plugin catalog to see features, versions and compatibility.</p>
      <a class="text-link" href="/${pluginGuidePath(extensions[0])}">Browse plugin guides ${icon('arrow')}</a>
      <div class="docs-notice"><span class="note-dot"></span><div>
        <strong>Internal test coverage</strong>
        <p>Rivetin <code>${escape(project.frameworkVersion)}</code> targets CloudTower 4.10.0. CloudTower 4.9.0 passed offline checks only.</p>
      </div></div>

      <section id="compatibility">
        <span class="section-label">01 / Compatibility</span>
        <h2>Check the target server</h2>
        <p>This bundle targets Linux AMD64 servers running CloudTower 4.10.0 or 4.9.0. Check the exact version, arrange a maintenance window and confirm you have CloudTower administrator and SSH access.</p>
        <p>For an existing installation, back up plugin data separately before maintenance. Keep the previous installer, platform bundle and recovery files together.</p>
        <a class="text-link" href="#recovery">Review backup and recovery ${icon('arrow')}</a>
      </section>

      <section id="release-status">
        <span class="section-label">02 / Internal builds</span>
        <h2>Verify an internal build</h2>
        <p>The installation steps below apply only if you already have the internal installer and its matching offline bundle.</p>
        <p>Use <code>rivetin-cli.exe</code> on Windows AMD64 or <code>rivetin-cli</code> on macOS ARM64.</p>
        <p>Put the installer, <code>rivetin-platform.tar</code> and its checksum file <code>rivetin-platform.tar.sha256</code> in one private, writable folder. Keep the original names and leave the archive intact.</p>
        ${clientTabs()}
        <p>If either hash differs, stop and check the files with the build owner. Once both match, check the installer version and validate the bundle offline.</p>
        ${codeBlock('Verify the offline bundle', verify, true)}
        <p>For CloudTower <code>4.9.0</code>, replace <code>4.10.0</code> in the command. This check validates all bundled plugins for a fresh install without contacting the server.</p>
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
        <h2>Run the internal installer</h2>
        <p>Confirm the server identity through a trusted channel. By default the installer accepts self-signed certificates. Use <code>--verify-tls</code> to require a trusted certificate and <code>--ssh-hostkey</code> with the verified SSH fingerprint to pin the host key.</p>
        ${codeBlock('Open the interactive wizard', executable, true)}
        <ol class="docs-steps">
          <li>In the Chinese menu, choose option 1 for a fresh install or 2 to repair or upgrade an existing installation. Option 3 removes Rivetin and its data.</li>
          <li>Enter the CloudTower address, administrator username and SSH username. Enter each password only at its hidden prompt.</li>
          <li>Choose the plugins you need. The installer finds the bundle beside the executable. If asked, select the target node, storage class and ingress class.</li>
          <li>Review the target and planned changes. Type <code>yes</code> only when ready to apply them. Wait for the installer to finish, then open the Rivetin plugin center in CloudTower to check component status.</li>
        </ol>
      </section>

      <section id="extension-workflow">
        <span class="section-label">04 / Manage extensions</span>
        <h2>Choose and configure plugins</h2>
        <p>A fresh install enables SSH Channel and the optional plugins you selected from the internal bundle. Use the plugin center to check their status and adjust settings.</p>
        <p>Review the publisher, permissions, version and dependencies before installation. The target must meet the minimum framework version, framework API, exact CloudTower build and any SMTX requirements.</p>
        <div class="docs-rule" id="ui-contributions">
          <strong>Check plugin settings</strong>
          <p>Confirm the plugin is enabled and its service is running if it has one. Reload the relevant CloudTower page to see its menu or actions. Access also depends on your role.</p>
        </div>
      </section>

      <section id="recovery">
        <span class="section-label">05 / Updates and recovery</span>
        <h2>Protect your data before an upgrade</h2>
        <p>Pause plugin writes and back up each plugin’s own data volume. The installer backs up the framework configuration, lifecycle manager configuration and control volume during core maintenance. It keeps the latest verified set for each installation.</p>
        <p>Choose option 2 to repair or upgrade. Maintenance preserves the enabled or disabled state of existing plugins. If the installer reports a legacy deployment, stop and plan the migration separately. A full uninstall permanently deletes data.</p>
        <div class="docs-rule">
          <strong>If maintenance stops</strong>
          <p>Check the operation status before retrying. Retain the original bundle, checksum and <code>rivetin-operations</code> folder. Use <code>--resume</code> with the original operation record and bundle when instructed. Protect the folder because backups can contain credentials.</p>
        </div>
      </section>

      <section id="development">
        <span class="section-label">06 / Development status</span>
        <h2>Development status</h2>
        <h3>Inside the 0.4.4 development build</h3>
        <p>These changes are being tested on CloudTower 4.10.0. The catalog below describes Rivetin <code>${escape(project.frameworkVersion)}</code>.</p>
        <div class="docs-rule" id="plugin-resources">
          <strong>Pod status</strong>
          <p>In FW 0.4.4-alpha.24, ROOT users with platform management access can open Pod status in a backend plugin’s settings. Check readiness, CPU and memory trends, and recent redacted logs. Only the framework reads container logs.</p>
        </div>
        <div class="docs-rule" id="cluster-health">
          <strong>Cluster Health</strong>
          <p>In a cluster, open All → Plugin extensions → Cluster Health. Star the entry to pin it as a tab. Compare live risks with past inspections and check when the next inspection will run.</p>
          <p>In development build 0.1.0-alpha.8, Overview shows the current score and collection time. Explore the 24-hour, 7-day or 30-day trend to see past scores and data coverage. The gauge and findings stay current.</p>
          <p>The findings list covers all dimensions by default. Select a dimension on the left to see its risks, recommended actions and metrics on the right. Select it again to clear the filter. Major faults can cap the score.</p>
          <p>On the Inspections tab, Latest inspection shows when the last completed task was created, even if it failed. A complete report calculates the pass rate from the checks performed. Manage schedules in the plugin center under Cluster Health.</p>
          <p>For optional hardware readings, approve the commands and hosts for Cluster Health in SSH Channel 0.3.2-alpha.4 or later. ROOT can view the samples under Hardware. The samples do not affect the score.</p>
          <p>Cluster Health has its own data volume. Before switching from Automated Inspection, back up the old schedule and history. Keep both schedulers stopped during migration and verify the next run before enabling the new one.</p>
        </div>
        <div class="docs-rule" id="object-storage">
          <strong>Object Storage</strong>
          <p>Open Object Storage → Manage to configure bucket replication, assign policies to groups or work with S3 Tables inside the plugin. This requires ROOT or ADMIN, permission to operate the plugin and access to the service.</p>
          <p>In plugin 0.1.0-alpha.52, use the grouped sidebar or the top menu on narrow screens. On the Running status page, Refresh also updates the VM status. Updating the r8 management extension alone preserves your RustFS configuration.</p>
          <p>If event notifications are off, enable them in System settings before configuring a target.</p>
          <p>Select a managed service and a node to compare resource use with deployment and transfer activity. The timeline covers operations the plugin observes. Direct traffic from external S3 clients is outside its scope.</p>
        </div>
        <div class="docs-rule" id="rivia-settings">
          <strong>Rivia Assistant</strong>
          <p>In development build 0.6.0-alpha.32, open General → Appearance and guidance in Rivia. The three cards take turns showing idle animations. Hover over a card to preview it. On wide screens, the 1:1 inset shows the actual size of the floating button.</p>
          <p>Click a card or use the arrow keys to choose Mag-Lev Sprite, R-Orbital Core (default) or Cyber-Pet Pod. Select Save to apply the style. Rivia respects your system’s reduced motion setting.</p>
        </div>
        <h3>Extensions</h3>
        <p>The v4 preview lists <code data-catalog-v4-count>${extensions.length}</code> plugins.</p>
        <a class="text-link" href="/catalog/v4/plugins.json">View the v4 preview ${icon('external')}</a>
        <a class="text-link" href="/catalog/v4/release.json">View catalog metadata ${icon('external')}</a>
      </section>
      ${troubleshootingIndex(extensions, icon)}
    </article>`});
}

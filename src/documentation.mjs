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
  ['development', 'Development status'],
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
    <p>Select a plugin to check compatibility, learn how to use the development build and troubleshoot issues.</p>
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

function issueDetails({ key, preview }) {
  const { builds, title, checks } = troubleshooting[key];
  const versions = builds ?? [preview.version];
  return `<details class="docs-details issue">
    <summary>${escape(title[0])}</summary>
    <div id="troubleshooting">
      <div class="issue-version">
        <span>${builds ? 'Development build' : 'Preview version'}</span>
        ${versions.map(version=>`<code>${escape(version)}</code>`).join(' ')}
      </div>
      ${checks.map(([text])=>`<p>${escape(text)}</p>`).join('')}
    </div>
  </details>`;
}

const guideUpdates = {
  terminal: {
    anchor:'terminal-downloads',
    notes:[
      "With direct file access in the browser, Host Terminal 0.2.2-alpha.5 saves download progress every 4 MiB. After a refresh, select the original partial file. If the size or contents differ, the download stops at the saved position. Restore the partial file or start a new download to a different file.",
    ],
  },
  backup: {
    anchor:'cloudtower-backup',
    notes:[
      "Use CloudTower Backup 0.2.0-alpha.35 only in an isolated test environment with a single CloudTower 4.10.0 node. For a new deployment, install console 0.2.0-alpha.27 separately. Upgrading the plugin keeps the existing console and data disk.",
      "A CloudTower backup alone may omit Rivetin data volumes. To restore a combined backup, rebuild and verify CloudTower first, then restore Rivetin.",
      "For a combined recovery on an empty site, match the CLI and recovery media to the recovery point. For framework 0.4.4-alpha.42, use CLI 0.4.4-alpha.32. For framework 0.4.4-alpha.41, use CLI 0.4.4-alpha.31. For framework 0.4.4-alpha.40, use CLI 0.4.4-alpha.29. For framework 0.4.4-alpha.39, use CLI 0.4.4-alpha.28. For framework 0.4.4-alpha.38, use CLI 0.4.4-alpha.27. For framework 0.4.4-alpha.37, use CLI 0.4.4-alpha.26. For framework 0.4.4-alpha.36, use CLI 0.4.4-alpha.25. For framework 0.4.4-alpha.35, use CLI 0.4.4-alpha.24. For framework 0.4.4-alpha.33, use CLI 0.4.4-alpha.22. For framework 0.4.4-alpha.32, keep CLI 0.4.4-alpha.21 and the original media. To migrate installed Backup 0.2.0-alpha.31, 0.2.0-alpha.32, 0.2.0-alpha.33 or 0.2.0-alpha.34 to 0.2.0-alpha.35 on a clean target, keep the original proof. Place the target BACKUP-PROOF.json next to CLI-PROOF.json and use the signed target ZIP. Pair again and review permissions. Old jobs stay inactive. An uninstalled plugin stays uninstalled. After a native rebuild on the same installation, retain the original software and signed media. Isolate the old host and preview the combined recovery point. Confirm the native task, current authorization and absence of newer jobs or revocations before each step. Use REPLACE to restore Rivetin and OPEN to allow writes, each followed by the original management address. If the result is uncertain, check the original job. Retry only the Rivetin step after a confirmed rollback. Review requiresRebind before enabling plugins. VA preflight alone cannot confirm framework registration. Within 30 minutes of preparation, preview the same recovery point on the same target. Review the preview before confirming the restore.",
      "The console shows whether the installer verified the backup source during preparation (sourceRegistered). An unconfirmed registration may indicate a read error. Unknown means there is no matching receipt, including when only a preview was available. Check the original restore job separately.",
      "After recovery, verify the site identity and service health. As an administrator, run GET /api/rivetin/v1/recovery/preflight. Once online backup is available, create a new online backup, download it and check it offline with verify-backup.",
    ],
  },
  vcenter: {
    anchor:'vcenter-options',
    notes:[
      "In 0.3.2-alpha.8, enter a nonempty value when adding, editing or renaming an advanced option. Leave existing empty values unchanged or select Remove to delete an option.",
      "For an older request that added an empty value, check the original task. If it succeeded but two complete checks of the same updated configuration confirm the key is missing, the plugin marks the change as not applied and releases the lock. Incomplete results stay pending. Check other changes before submitting anything else.",
    ],
  },
  health: {
    anchor:'cluster-health',
    notes:[
      "On the Inspections tab, Latest inspection shows when the last completed task was created, even if it failed. A complete report calculates the pass rate from the checks performed. Manage schedules in the plugin center under Cluster Health.",
      "For optional hardware readings, approve the commands and hosts for Cluster Health in SSH Channel 0.3.2-alpha.4 or later. ROOT can view the samples under Hardware. The samples do not affect the score.",
      "Cluster Health has its own data volume. Before switching from Automated Inspection, back up the old schedule and history. Keep both schedulers stopped during migration and verify the next run before enabling the new one.",
    ],
  },
  object: {
    anchor:'object-storage',
    notes:[
      "Open Object Storage → Manage to configure bucket replication, assign policies to groups or work with S3 Tables inside the plugin. This requires ROOT or ADMIN, permission to operate the plugin and access to the service.",
      "For a new deployment, use service package 1.0.0-alpha.21. Upgrading the plugin leaves the management extension on existing nodes unchanged. Full management features require r9. Check for updates and verify your recovery plan before upgrading the extension separately. Reverting the plugin leaves the upgraded extension in place.",
      "In plugin 0.1.0-alpha.54, use the grouped sidebar or the top menu on narrow screens. If a copy or move is unconfirmed, check both the source and the destination before taking further action.",
      "If event notifications are off, enable them in System settings before configuring a target.",
      "Select a managed service and a node to compare resource use with deployment and transfer activity. The timeline covers operations the plugin observes. Direct traffic from external S3 clients is outside its scope.",
    ],
  },
  rivia: {
    anchor:'rivia-settings',
    notes:[
      "In development build 0.6.0-alpha.33, open General → Appearance and guidance in Rivia. The three cards take turns showing idle animations. Hover over a card to preview it. On wide screens, the 1:1 inset shows the actual size of the floating button.",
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

const recoveryStatus = "Full-site recovery in 0.4.4-alpha.42 is still in development. End-to-end testing on real systems is incomplete. Do not use it in production.";

function backupGuidance() {
  return `
    <section id="managed-upgrade">
      <h2>Upgrade a managed console</h2>
      <p>Only a managed console running 0.2.0-alpha.4 first activated by the installer in plugin 0.2.0-alpha.12 qualifies. Check Agent 1.0.0-alpha.10, activation serial 1, the service declaration, the registered node and the original separate 64 GiB data disk. Leave standalone appliances and other installations unchanged.</p>
      <p>Expect a brief outage. Finish all running, pending and resumable jobs and close direct sessions. Back up the system disk, data disk, framework registration and plugin volume at the same point in time. Check that you can recover them and verify external storage separately.</p>
      <p>As an administrator with configuration and operation permissions, open Console upgrade under Standalone console. Check the VM, address, version and certificate. Select the unopened 0.2.0-alpha.27 archive and confirm once. If the receipt explicitly says the upgrade was not submitted, recheck the VM, address, version, certificate and archive, then confirm the upgrade manually. If the result is unknown, check the status using only the original operation ID. Do not resubmit. The node identity, public key, certificate, password verifier and data directory stay in place. Do not reinstall, rebind or replace the disk.</p>
    </section>
    <section id="history-appendix">
      <h2>Check the archive-only appendix</h2>
      <p>Run verify-backup on the encrypted volume backup. If its receipt includes snapshot.archiveOnly, check files, bytes, volumes and the manifest sha256 separately from the volumes and plugins to restore. The number of fully isolated volumes can be zero even when files are retained.</p>
      <p>Restoring the backup leaves these files out of their original paths and grants no permission to load, run or schedule them. If an older report omits the appendix, you cannot tell whether all historical files are present. Keep the original volumes and software.</p>
      <p>When you uninstall CloudTower Backup with the default options to keep its configuration and ZIP, framework 0.4.4-alpha.42 saves config.json, state.json, the original writer record and all retained volume files in archiveOnly within the encrypted recovery point. This differs from keeping only the ZIP or archiving the retired automatic inspection plugin. Keep the source volume. An authorized administrator can verify and retrieve the files with export-archive-only.</p>
      <p>While the uninstalled plugin’s volume remains on the source site, online preview of a full-volume restore and offline restore in place are unavailable there. Use a separate, clean target. In this example, 13 plugins are restored to 17 active volumes. One more volume stays in the archive. The target does not install a 14th plugin, recreate its volume or reinstate its permissions.</p>
      <p>If the target still has a retained volume or a retired binding, keep it intact and choose another clean target. Leave service account registrations on the target in place. If the archive identity or content check fails, verify the original backup, installation records and matching media. If the connection drops without a result, check the original job ID before taking any further action.</p>
    </section>
    <section id="offline-export">
      <h2>Export retained files offline</h2>
      <p>For framework 0.4.4-alpha.42, use CLI 0.4.4-alpha.32 with a verified volume backup that contains retained files. Set FILE to the encrypted backup and NEW_DIR to a new subdirectory that does not yet exist under a private local directory. Configuration packages cannot be exported this way.</p>
      ${codeBlock('rivetin-cli', 'rivetin-cli export-archive-only --file FILE --out NEW_DIR')}
      <p>The optional --expected-file-sha256 HEX checks the original encrypted file. Use 64 lowercase hexadecimal characters. Only the recovery passphrase is required. For automation, add --password-stdin --yes and pass a JSON object containing only passphrase through standard input.</p>
      <p>Check phase=archive-exported, id, sha256 and archiveOnly in the receipt. Protect manifest.json and the <code>&lt;sha256&gt;.bin</code> files as sensitive plaintext. Identical content is written once, without executable permissions or original paths. Never run the exported files.</p>
    </section>`;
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
        <a class="text-link" href="/${pluginGuidePath(replacement)}">${escape(replacement.name)} ${icon('arrow')}</a>
      </div>` : ''}
      <dl class="extension-facts">
        <div><dt>${extension.development ? 'Development build' : 'Preview version'}</dt><dd><code>${escape(version)}</code></dd></div>
        <div><dt>Minimum Rivetin</dt><dd><code>${escape(compatibility.frameworkMinVersion)}</code></dd></div>
        <div><dt>CloudTower builds</dt><dd><code>${escape(compatibility.towerBuilds.join(', '))}</code></dd></div>
      </dl>
      ${extension.key === 'backup' ? `<p class="docs-rule">${escape(recoveryStatus)}</p>` : ''}
      ${buildNotice(compatibility)}
      <section id="usage">
        <h2>How to use it</h2>
        ${extension.key === 'topology' ? topologyExample(icon) : ''}
        <ol class="docs-steps">${extension.steps.map(step=>`<li>${escape(step)}</li>`).join('')}</ol>
        ${update ? update.notes.map(text=>`<p>${escape(text)}</p>`).join('') : ''}
      </section>${extension.key==='backup'?backupGuidance():''}
      <section id="scope">
        <h2>Scope and limitations</h2>
        <p>${escape(extension.detail)}</p>
        ${extension.requirements ? `<p>${escape(extension.requirements)}</p>` : ''}
        ${extension.validation ? `<h2>Development status</h2><p>${escape(extension.validation)}</p>` : ''}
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
  const verify = `${executable} version\n${executable} verify --bundle ./rivetin-platform.tar --tower-build 4.10.0 --plugins all`;
  return reader({ extensions, icon, article:`
    <article class="docs-content" data-page="/guide.html">
      <span class="section-label">Getting started</span>
      <h1 id="overview">Rivetin on CloudTower</h1>
      <p class="docs-lead">Rivetin is in internal development. Downloads are currently unavailable. Explore the plugin catalog to see features, versions and compatibility.</p>
      <a class="text-link" href="/guide.html#plugin-guides">Browse plugin guides ${icon('arrow')}</a>
      <div class="docs-notice"><span class="note-dot"></span><div>
        <strong>Internal test coverage</strong>
        <p>Rivetin <code>${escape(project.frameworkVersion)}</code> targets CloudTower 4.10.0. CloudTower 4.9.0 passed offline checks only.</p>
      </div></div>

      <section id="compatibility">
        <span class="section-label">01 / Compatibility</span>
        <h2>Check the target server</h2>
        <p>For the Rivetin 0.4.4 development build, fresh installs, repairs and upgrades require CloudTower 4.10.0 on Linux AMD64. Stop if the server reports another build or its version is unknown.</p>
        <p>On CloudTower 4.9, keep the existing installation, original installer, bundle, operation records and backups. Use the tools for that version to check status, diagnose issues or export configuration where supported. Back up business data volumes separately.</p>
        <p>Before rolling back, verify that the original operation records match the trusted package for that version. A full uninstall permanently deletes platform configuration and data.</p>
        <p>Use a maintenance window and confirm CloudTower administrator and SSH access before starting.</p>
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
        <p class="docs-rule">${escape(recoveryStatus)}</p>
        <div class="docs-rule" id="plugin-resources">
          <strong>Pod status</strong>
          <p>In FW 0.4.4-alpha.24, ROOT users with platform management access can open Pod status in a backend plugin’s settings. Check readiness, CPU and memory trends, and recent redacted logs. Only the framework reads container logs.</p>
        </div>
        <ul class="guide-updates">${developmentLinks(extensions, icon)}</ul>
        <h3>Extensions</h3>
        <p>The v4 preview lists <code data-catalog-v4-count>${project.extensions.length}</code> plugins.</p>
        <a class="text-link" href="/catalog/v4/plugins.json">View the v4 preview ${icon('external')}</a>
        <a class="text-link" href="/catalog/v4/release.json">View catalog metadata ${icon('external')}</a>
      </section>
      ${guideIndex(extensions, icon)}
    </article>`});
}

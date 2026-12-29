// Review the overview and guide together for each plugin version. The catalog
// supplies the exact version and compatibility shown on the website.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { additions } from './release-copy.mjs';
import guideVersions from './guide-versions.json' with { type:'json' };

const original = [
  {
    key: 'ssh', id: 'rivetin-ssh-channel', reviewedVersion: '0.3.0-alpha.2',
    name: 'SSH Channel', enhancement: 'Connections', category: 'infrastructure', icon: 'key',
    status: 'Preview release',
    description: 'Share SSH connections with approved extensions.',
    capabilities: [
      'Choose which hosts each extension can reach.',
      'Manage encrypted credentials in one place.',
      'Review requests, execution receipts and audit records.',
    ],
    steps: [
      'In SSH Channel settings, refresh the resource list and allow only the hosts you need.',
      'Assign credentials to the selected hosts. Save credentials in their editor and save the remaining settings separately.',
      'Grant each plugin the required operations and targets. Review the audit record after its first connection.',
    ],
    detail: 'Verify host key changes through a trusted channel. Recording a fingerprint alone cannot establish host identity.',
  },
  {
    key: 'terminal', id: 'rivetin-host-terminal', reviewedVersion: '0.2.0-alpha.2',
    name: 'Host Terminal', enhancement: 'Shell access', category: 'infrastructure', icon: 'terminal',
    status: 'Preview release',
    description: 'Open a terminal and transfer files from the host details page.',
    capabilities: [
      'Start a shell on the selected host after confirmation.',
      'Browse remote files over SFTP.',
      'Use credentials managed by SSH Channel.',
    ],
    steps: [
      'In SSH Channel, authorize Host Terminal for the target host and allow interactive sessions.',
      'Open the host details page. In the More menu, choose Open Host Terminal and confirm the target before connecting.',
      'Use the terminal for shell commands or the file browser for SFTP transfers. Close the session when finished.',
    ],
    detail: 'Enable SSH Channel first and authorize the target host. Commands run on the remote host with the permissions of the SSH account.',
  },
  {
    key: 'vcenter', id: 'rivetin-vcenter-manager', reviewedVersion: '0.3.0-alpha.2',
    name: 'vCenter Manager', enhancement: 'Virtualization', category: 'management', icon: 'servers',
    status: 'Preview release',
    description: 'Manage vCenter resources, tasks and monitoring from CloudTower.',
    capabilities: [
      'Browse clusters, hosts, virtual machines and templates.',
      'Check performance samples, alerts and events.',
      'Track authorized operations in the task list.',
    ],
    steps: [
      'Add a connection in the plugin settings. Enter a display name, the vCenter address and the account details.',
      'Verify the connection to load the inventory. Select the clusters to manage, then save the connection.',
      'Open the resource tree and check the selected clusters. Use the task list to follow operations.',
    ],
    detail: 'Connect to vCenter 7.0 or 8.0. Available actions depend on the selected cluster and permissions in CloudTower and vCenter. Direct ESXi connections are unsupported.',
  },
  {
    key: 'topology', id: 'rivetin-network-topology', reviewedVersion: '0.2.0-alpha.23',
    name: 'Network Topology Editor', enhancement: 'Networking', category: 'infrastructure', icon: 'topology',
    status: 'Preview release',
    downloadNotice: 'Included in the optional plugin collection.',
    description: 'Plan network changes on a cluster blueprint and check for conflicts.',
    capabilities: [
      'Drag a VM adapter to the virtual network you want it to join.',
      'Set VLAN IDs, choose a link mode and add free host NICs as uplinks.',
      'Review changes in order, verify the resulting topology and preview a rollback from version history.',
    ],
    steps: [
      'Sign in as ROOT or an operations administrator. Open Network Topology on the cluster and select Visual Editor. The interactive tutorial uses simulated data.',
      'Drag a virtual network onto the target virtual switch. Enter a name and VLAN ID, then draw a line from a VM adapter to the network. Open Blueprint Changes to review the plan.',
      'Edits stay in a draft by default. To make live changes, enable the cluster in plugin settings and review the preflight checks. Selecting “Save and Apply” changes the network. Closing the editor does not undo those changes.',
    ],
    detail: 'Management and storage networks, the Default network configuration and system VMs are read-only. You can still edit eligible workload networks on the same virtual switch.',
    requirements: 'Live changes require the Rivetin Runtime and a service account with write access. Switching link modes can interrupt traffic. Schedule a maintenance window.',
    validation: 'Previous checks covered blueprint editing on two CloudTower 4.10.0 clusters. Applying and rolling back changes was tested only with a simulated CloudTower. Validate the plan in your own environment before making changes.',
  },
  {
    key: 'ransomware', id: 'rivetin-ransomware-protection', reviewedVersion: '0.2.0-alpha.2',
    name: 'Ransomware Protection', enhancement: 'VM recovery', category: 'management', icon: 'shield',
    status: 'Preview release',
    description: 'Create VM snapshots on a schedule or in response to critical alerts.',
    capabilities: [
      'Select virtual machines and configure alert rules.',
      'Review recovery points and response history.',
      'Optionally isolate or pause the source VM and rebuild from a snapshot.',
    ],
    steps: [
      'Check the service account, alert source and webhook. Review the global alert rules and snapshot schedule.',
      'Add the VMs to protect. Apply the global policy or set overrides for specific VMs, then check the synchronization status.',
      'Review the available recovery points and response history before enabling any automatic action that could interrupt a VM.',
    ],
    detail: 'Automatic isolation, pause and rebuild are off by default. Alert snapshots may already contain damaged data. Keep independent backups.',
  },
  {
    key: 'inspection', id: 'rivetin-auto-inspection', reviewedVersion: '0.2.0-alpha.2',
    name: 'Automated Inspection', enhancement: 'Scheduling', category: 'management', icon: 'checklist',
    status: 'Preview release',
    description: 'Schedule recurring cluster checks in the CloudTower inspection center.',
    capabilities: [
      'Choose clusters and checks for an inspection.',
      'Run once or schedule daily, weekly, monthly or quarterly checks.',
      'Track inspection tasks in CloudTower.',
    ],
    steps: [
      'In the inspection center, create an inspection task and choose the cluster and checks.',
      'For recurring checks, enable automatic inspection and select the frequency and time. Confirm the schedule in plugin settings.',
      'Open the task list to check progress. Select a completed task to export its report when available.',
    ],
    detail: 'A service account is required. If scheduling fails after task creation, check the task list before trying again.',
  },
  {
    key: 'smart', id: 'rivetin-disk-smart-info', reviewedVersion: '0.3.0-alpha.2',
    name: 'Disk SMART', enhancement: 'Disk health', category: 'infrastructure', icon: 'disk',
    status: 'Preview release',
    description: 'Compare SMART readings and spot changes in physical disk health.',
    capabilities: [
      'View ATA, NVMe and SCSI metrics on disk details pages.',
      'Compare recent samples with daily history.',
      'Distinguish missing data, unsupported devices and failed reads.',
    ],
    steps: [
      'Check the service account and authorize Disk SMART in SSH Channel to read disk data on the selected hosts.',
      'Open a physical disk and select SMART information. Request a sample or configure daily collection in plugin settings.',
      'Check the sample time and compare readings with the daily history. Investigate any failed reads separately.',
    ],
    detail: 'Requires SSH Channel and authorization to read SMART data. Missing samples cannot establish disk health.',
  },
  {
    key: 'ipmi', id: 'rivetin-ipmi-redirection', reviewedVersion: '0.2.0-alpha.2',
    name: 'IPMI Redirection', enhancement: 'Host access', category: 'management', icon: 'link',
    status: 'Preview release',
    description: 'Open the BMC login page from a host’s IPMI address.',
    capabilities: [
      'Follow the HTTPS link from the host overview.',
      'Set vendor defaults with cluster and host exceptions.',
      'Keep the original address copy control.',
    ],
    steps: [
      'Choose the default BMC vendor and how to open the login page in plugin settings.',
      'Add exceptions where needed and save. A host setting takes precedence over its cluster, followed by the global default.',
      'On the host overview, select the IPMI address to open the BMC login page. Use the adjacent control to copy the address.',
    ],
    detail: 'Requires a reachable BMC. This release has not been tested against a physical BMC.',
  },
  {
    key: 'context', id: 'rivetin-context-menu', reviewedVersion: '0.6.0-alpha.2',
    name: 'Context Menu', enhancement: 'Resource actions', category: 'utilities', icon: 'menu',
    status: 'Preview release',
    description: 'Open native CloudTower actions by right-clicking a resource.',
    capabilities: [
      'Open CPU, memory, disk and network adapter editors.',
      'Find migration and snapshot actions for the selected VM.',
      'Review changes in the original CloudTower forms.',
    ],
    steps: [
      'Open a supported resource list in CloudTower and right-click the row for the resource you want to manage.',
      'Choose an available action. For a VM, you can open the CPU or memory editor from this menu.',
      'Verify the resource and changes in the CloudTower form. Cancel if the target or settings are incorrect.',
    ],
    detail: 'Available actions depend on resource state and permissions. CloudTower handles confirmation and execution.',
  },
  {
    key: 'dark', id: 'rivetin-dark-mode', reviewedVersion: '0.2.0-alpha.2',
    name: 'Dark Mode', enhancement: 'Appearance', category: 'utilities', icon: 'moon',
    status: 'Preview release',
    description: 'Switch between light and dark themes in the CloudTower header.',
    capabilities: [
      'Toggle the theme beside the notification bell.',
      'Keep images and native status colors intact.',
      'Sync your preference across tabs in the same browser.',
    ],
    steps: [
      'Enable Dark Mode in the plugin center and reload CloudTower.',
      'Find the theme switch beside the notification bell. Choose the moon for dark mode or the sun for light mode.',
      'Check another CloudTower tab on the same site. Your choice applies to this browser and leaves other users’ settings unchanged.',
    ],
    detail: 'The preference stays in your browser. If local storage is unavailable, the selection lasts for the current session.',
  },
];

// The selected release and the historical marketplace are different inventories.
export const display = JSON.parse(readFileSync(new URL('./prerelease.json',import.meta.url)));
const reviewed = Object.fromEntries(display.plugins.map(p=>[p.id,p.version]));
export const extensionDefinitions = [...original,...additions];
export const extensionCopy = extensionDefinitions.filter(item=>Object.hasOwn(reviewed,item.id))
  .map(item=>({...item,reviewedVersion:reviewed[item.id]}));

// Keep these published links and their troubleshooting versions independent
// of catalog membership. Historical facts never populate the live catalog.
const formerIds = ['rivetin-auto-inspection', 'rivetin-security-policy-converter'];
const snapshot = '/catalog/v4/releases/ML-V4-261226.0/plugins.json';
const history = JSON.parse(readFileSync(new URL('../catalog-release-ledger.json',import.meta.url)));
const verified = history.releases.find(row=>row.snapshotPath===snapshot && row.status==='verified');
const raw = readFileSync(new URL('../public'+snapshot,import.meta.url));
if (!verified || verified.catalogBytes!==raw.length || verified.catalogSHA256!==createHash('sha256').update(raw).digest('hex')) {
  throw Error('Cannot verify historical plugin guide metadata');
}
const former = new Map(JSON.parse(raw).plugins
  .filter(row=>formerIds.includes(row.id) && row.status==='draft')
  .map(({id,version,compatibility})=>[id,{version,compatibility}]));
if (former.size!==formerIds.length) throw Error('Missing historical plugin guide metadata');
// Preserve the guide for alpha.35 independently of the older v4 draft.
const archivedBackup = {
  key:'backup', id:'rivetin-cloudtower-backup', icon:'lifecycle', name:'CloudTower Backup',
  description:'Historical guide only. CloudTower Backup is not included in this release.',
  steps:['Keep the original installer, configuration and data volumes together.'],
  detail:'For existing installations, follow the instructions for the original preview version.',
  preview:{version:'0.2.0-alpha.35',compatibility:{frameworkMinVersion:'0.4.4-alpha.42',towerBuilds:['4.10.0']}},
};
export const guideCopy = [...extensionDefinitions, archivedBackup].filter(item =>
  Object.hasOwn(reviewed,item.id) || former.has(item.id) || item===archivedBackup)
  .map(item=>former.has(item.id) ? {...item,preview:former.get(item.id)} : item);
for (const id of [...Object.keys(guideVersions),...formerIds]) {
  if (!guideCopy.some(item=>item.id===id)) throw Error('Missing plugin guide copy for '+id);
}
export function attachGuideVersions(catalog) {
  return guideCopy.map(copy => {
    const entry = catalog.find(item=>item.id===copy.id);
    return { ...(entry ?? copy), development:guideVersions[copy.id], developmentOnly:!entry };
  });
}

export function attachProjectState(project) {
  if(project.extensions.length!==extensionCopy.length) throw Error('Review website copy for selected plugins');
  return extensionCopy.map(copy => {
    const metadata = project.extensions.find(extension => extension.id === copy.id);
    if (!metadata || metadata.version !== copy.reviewedVersion) {
      throw new Error(`Review website copy for ${copy.id}: expected ${copy.reviewedVersion}, found ${metadata?.version ?? 'missing'}.`);
    }
    return { ...copy, ...metadata };
  });
}

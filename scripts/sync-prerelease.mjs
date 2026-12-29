// This command owns only the release display and the active plugin guide index.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, renameSync, unlinkSync, lstatSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { parseReleaseVersion, compareReleaseVersions } from './release-version.mjs';

const files = ['src/prerelease.json', 'src/guide-versions.json'];
const target = name => fileURLToPath(new URL('../'+name, import.meta.url));
export function snapshot(input) {
  const { version, commit, plugins } = input;
  assert(['rc','stable'].includes(parseReleaseVersion(version)?.stage),'Expected an RC or stable version');
  assert.match(commit,/^[0-9a-f]{40}$/u);
  assert(Array.isArray(plugins) && plugins.length>0);
  const seen = new Set();
  const rows = plugins.map(({id, version: build, frameworkApi=1, compatibility}) => {
    assert.match(id,/^rivetin-[a-z0-9]+(?:-[a-z0-9]+)*$/u);
    assert(!seen.has(id), 'Duplicate plugin: '+id);
    seen.add(id);
    assert(['rc','stable'].includes(parseReleaseVersion(build)?.stage),id);
    assert.equal(frameworkApi,1,id);
    const {frameworkMinVersion, towerBuilds} = compatibility;
    assert(parseReleaseVersion(frameworkMinVersion) && compareReleaseVersions(frameworkMinVersion,version)<=0,id);
    assert.deepEqual(towerBuilds,['4.10.0'],id);
    return {id,version:build,frameworkApi,compatibility:{frameworkMinVersion,towerBuilds}};
  }).sort((a,b)=>a.id.localeCompare(b.id,'en'));
  assert(seen.has('rivetin-ssh-channel'),'Missing bundled SSH channel');
  if (/^0\.4\.4(?:-|$)/u.test(version)) {
    assert.deepEqual(rows.map(row=>row.id), [
      'rivetin-context-menu',
      'rivetin-dark-mode',
      'rivetin-disk-smart-info',
      'rivetin-host-terminal',
      'rivetin-ipmi-redirection',
      'rivetin-network-topology',
      'rivetin-object-storage',
      'rivetin-ransomware-protection',
      'rivetin-skyline-health',
      'rivetin-smtx-lab-toolbox',
      'rivetin-ssh-channel',
      'rivetin-vcenter-manager',
      'rivetin-virtual-infrastructure-assistant',
    ], 'Unexpected 0.4.4 plugin selection');
  }
  return {version,commit,plugins:rows};
}
export function sync(mode, input) {
  assert(['plan','check','sync'].includes(mode));
  const release = snapshot(input);
  const guides = Object.fromEntries(release.plugins.map(({id,version,compatibility})=>[id,{version,compatibility}]));
  const changes = [];
  for (const [i,data] of [release,guides].entries()) {
    const file=target(files[i]);
    const info=lstatSync(file,{throwIfNoEntry:false});
    assert(!info || info.isFile(),'Expected regular display input');
    const raw=JSON.stringify(data,null,2)+'\n';
    if (info && readFileSync(file,'utf8').replaceAll('\r\n','\n')===raw) continue;
    changes.push(files[i]);
    if (mode==='sync') {
      const temp=file+'.tmp-'+process.pid;
      writeFileSync(temp,raw,{flag:'wx'});
      try { renameSync(temp,file); } catch(error) { unlinkSync(temp); throw error; }
    }
  }
  return {version:release.version,commit:release.commit,count:release.plugins.length,changed:changes.length>0,files,changes};
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const {positionals,values}=parseArgs({allowPositionals:true,options:{input:{type:'string'}}});
  assert(positionals.length===1 && values.input,'Expected plan|check|sync --input FILE or --input -');
  const result=sync(positionals[0],JSON.parse(readFileSync(values.input==='-'?0:values.input,'utf8').replace(/^\uFEFF/u,'')));
  console.log(JSON.stringify(result));
  if (positionals[0]==='check' && result.changed) process.exitCode=1;
}

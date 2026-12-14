import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCatalog } from './catalog-contract.mjs';
import { validateV4Catalog } from './catalog-v4-contract.mjs';
import { catalogSummary, selectPluginReleases, catalogMetadata,catalogReleaseIdentity,catalogReadbackDate } from '../src/catalog-releases.mjs';
import {reserveRelease,emptyReleaseLedger} from './catalog-release-contract.mjs';
import { compareReleaseVersions, parseReleaseVersion } from './release-version.mjs';

function entry(id, version, schema = 1, status = 'published') {
  return { id, version, frameworkApi: 1, status,
    downloadPath: status === 'published' ? `/downloads/plugins/${id}/${version}/${id}-${version}.rivetin.json` : null,
    sha256: status === 'published' ? 'a'.repeat(64) : null,
    name: { 'zh-CN': '测试', 'en-US': 'Synthetic fixture' },
    description: { 'zh-CN': '测试', 'en-US': 'Inert catalog-selection fixture.' },
    author: 'Rivetin contributors', license: 'MIT', permissions: [],
    compatibility: { frameworkApi: 1, tower: 'Synthetic test fixture only', towerBuilds: ['4.9.0'],
      ...(schema === 2 ? { schemaVersion: 2, frameworkMinVersion: '0.2.0', frameworkMaxVersionExclusive: '0.3.0', smtx: 'none' } : {}) },
  };
}
function state(current = [entry('rivetin-ipmi-redirection', '0.1.4', 2)]) {
  return { catalog: validateCatalog({ schemaVersion: 3, plugins: [entry('rivetin-ipmi-redirection', '0.1.2'), entry('rivetin-ssh-channel', '0.1.1'), entry('rivetin-disk-smart-info', '0.1.3')] }),
    v4Catalog: validateV4Catalog({ schemaVersion: 4, plugins: current }) };
}

test('only the active v4 catalog supplies download metadata and counts', () => {
  const selected = selectPluginReleases('rivetin-ipmi-redirection', state(), '0.2.1');
  assert.equal(selected.release.version, '0.1.4');
  assert.equal(selected.release.compatibility.schemaVersion, 2);
  assert.match(selected.release.downloadPath, /\/0\.1\.4\/rivetin-ipmi-redirection-0\.1\.4\.rivetin\.json$/u);
  assert.equal(Object.hasOwn(selected,'legacyRelease'),false);
  assert.deepEqual(catalogSummary(state()), { v4: 1 });
  assert.deepEqual(catalogMetadata('rivetin-ipmi-redirection', state()), { v4: { version: '0.1.4', status: 'published' } });
});

for (const [name, current] of [['empty', []], ['draft', [entry('rivetin-ipmi-redirection', '0.1.4', 2, 'draft')]]]) {
  test(`${name} v4 does not promote the historical v3 package to a 0.2 download`, () => {
    const selected = selectPluginReleases('rivetin-ipmi-redirection', state(current), '0.2.1');
    assert.equal(selected.release, null);
    assert.equal(selected.currentRelease, null);
    assert.equal(selected.preview, current[0]);
    assert.equal(catalogSummary(state(current)).v4, 0);
  });
}

test('download and metadata choose the same newest ZIP across reordered legacy, draft and prerelease rows', () => {
  const id = 'rivetin-example';
  const zip = version => {
    const row = entry(id, version, 2);
    row.downloadPath = row.downloadPath.replace('.rivetin.json', '.zip');
    return row;
  };
  const newest = zip('0.3.0-alpha.10');
  newest.compatibility.frameworkMinVersion = '0.4.0-alpha.1';
  const rows = [entry(id, '0.5.0', 2, 'draft'), entry(id, '0.4.0', 2), zip('0.3.0-alpha.9'), newest, zip('0.2.0')];
  for (const order of [rows, [...rows].reverse()]) {
    const catalog = state(order);
    assert.equal(selectPluginReleases(id, catalog, '0.4.0-alpha.3').release, newest);
    assert.deepEqual(catalogMetadata(id, catalog), { v4: { version: newest.version, status: 'published' } });
    // Keep the incompatible selection visible without recommending a downgrade.
    assert.deepEqual(selectPluginReleases(id, catalog, '0.3.0'), { currentRelease: newest, release: null });
  }
});

test('prerelease previews have no download path, digest or install action', () => {
  const item = entry('rivetin-example', '0.4.0-alpha.3', 2, 'draft');
  const preview = selectPluginReleases(item.id, state([item]), '0.4.0-alpha.3');
  assert.deepEqual(preview, {preview:item, currentRelease:null, release:null});
  assert.equal(catalogMetadata(item.id,state([item])).v4.status, 'draft');
  for (const extra of [{downloadPath:'/package.zip'}, {sha256:'d'.repeat(64)}, {version:'0.4.0-alpha.03'}]) {
    assert.throws(() => state([{...item, ...extra}]));
  }
  assert.throws(() => state([item,item]), /DUPLICATE/u);
});

test('current framework minimum is inclusive and deprecated maximum never blocks selection', () => {
  assert.equal(selectPluginReleases('rivetin-ipmi-redirection', state(), '0.2.0').release.version, '0.1.4');
  for (const version of ['0.1.9', 'unknown']) {
    const selected = selectPluginReleases('rivetin-ipmi-redirection', state(), version);
    assert.equal(selected.release, null);
    assert.equal(selected.currentRelease.version, '0.1.4');
  }
});

test('other legacy-only or source-only plugins never inherit the published IPMI download', () => {
  const legacy = selectPluginReleases('rivetin-ssh-channel', state(), '0.2.1');
  assert.equal(legacy.release, null);
  assert.deepEqual(catalogMetadata('rivetin-ssh-channel', state()), { v4: null });
  const sourceOnly = selectPluginReleases('rivetin-context-menu', state(), '0.2.1');
  assert.deepEqual(sourceOnly, { currentRelease: null, release: null });
});
test('source and compatibility versions use numeric prerelease precedence; public packages remain formal', () => {
  const ordered=['0.2.17-alpha.9','0.2.17-alpha.9.trial.py312.2','0.2.17-alpha.9.trial.py312.10','0.2.17-alpha.10','0.2.17-beta','0.2.17'];
  for(let i=1;i<ordered.length;i++)assert.equal(compareReleaseVersions(ordered[i-1],ordered[i]),-1);
  for(const bad of ['0.2.17-alpha-09','0.2.17-alpha.09','0.2.17-alpha.0','0.2.17-alpha.9.trial.py312.01','0.2.17-beta.1','0.2.17-alpha.9\n','0.2.17+trial'])assert.equal(parseReleaseVersion(bad),null);
  const active=entry('rivetin-ipmi-redirection','0.1.4',2);
  active.compatibility.frameworkMinVersion='0.2.17-alpha.10';
  delete active.compatibility.frameworkMaxVersionExclusive;
  const catalog=state([active]);
  assert.equal(selectPluginReleases(active.id,catalog,'0.2.17-alpha.9').release,null);
  assert.equal(selectPluginReleases(active.id,catalog,'0.2.17-alpha.10').release,active);
  assert.equal(selectPluginReleases(active.id,catalog,'0.2.17-alpha-10').release,null);
  for(const prerelease of ['0.1.4-alpha.1','0.1.4-alpha.1.trial.py312.1','0.1.4-beta']) {
    assert.throws(()=>state([entry(active.id,prerelease,2)]),/CATALOG_V4_ENTRY_INVALID/u);
  }
});
test('catalog ID is separate from schema/plugin versions and bad optional metadata never changes package selection',()=>{
 const s=state(),before=selectPluginReleases('rivetin-ipmi-redirection',s,'0.2.2');assert.deepEqual(catalogReleaseIdentity(s),{status:'unregistered',publicationId:null});const raw=Buffer.from(JSON.stringify(s.v4Catalog)),p=reserveRelease(emptyReleaseLedger(),raw,'2026-10-29T00:00:00.000Z');p.ledger.releases[0].status='local-committed';p.ledger.currentPublicationId=p.record.publicationId;
 const valid={...s,v4Raw:raw,releaseMetadata:p.metadata,publications:p.ledger};assert.equal(catalogReleaseIdentity(valid).publicationId,'ML-V4-261029.0');assert.equal(catalogReleaseIdentity(valid).publicationState,'local-committed');const bad={...valid,releaseMetadata:{...p.metadata,catalogSHA256:'0'.repeat(64)}};assert.equal(catalogReleaseIdentity(bad).status,'unverified');assert.deepEqual(selectPluginReleases('rivetin-ipmi-redirection',bad,'0.2.2'),before);
});

test('readback date uses Shanghai across UTC midnight and pending never acquires a verification date',()=>{
 const verified={status:'registered',publicationState:'verified',verifiedAt:'2026-10-28T20:37:23.723Z'};
 assert.equal(catalogReadbackDate(verified),'2026-10-29');
 assert.equal(catalogReadbackDate({...verified,verifiedAt:'2026-10-28T15:59:59.999Z'}),'2026-10-28');
 assert.equal(catalogReadbackDate({...verified,verifiedAt:'2026-10-28T16:00:00.000Z'}),'2026-10-29');
 for(const identity of [null,{status:'unregistered'},{...verified,status:'unverified'},{...verified,publicationState:'local-committed'},{...verified,verifiedAt:null},{...verified,verifiedAt:'invalid'}])assert.equal(catalogReadbackDate(identity),null);
});

test('minimum-only selection ignores legacy upper values but enforces no-max024 reader floor',()=>{
 const rawState=item=>({...state(),v4Catalog:{schemaVersion:4,plugins:[item]}});
 for(const maximum of ['0.2.0','0.2.1','0.3.0']){const current=entry('rivetin-ipmi-redirection','0.1.4',2);current.compatibility.frameworkMaxVersionExclusive=maximum;for(const version of ['0.2.0','0.3.0','1.0.0'])assert.equal(selectPluginReleases(current.id,state([current]),version).release,current);}
 const fresh=entry('rivetin-ipmi-redirection','0.1.4',2);delete fresh.compatibility.frameworkMaxVersionExclusive;fresh.compatibility.frameworkMinVersion='0.2.4';assert.equal(selectPluginReleases(fresh.id,state([fresh]),'0.2.3').release,null);assert.equal(selectPluginReleases(fresh.id,state([fresh]),'0.2.4').release,fresh);assert.equal(selectPluginReleases(fresh.id,state([fresh]),'1.0.0').release,fresh);fresh.compatibility.frameworkMinVersion='0.2.3';assert.throws(()=>state([fresh]),/COMPATIBILITY/u);assert.equal(selectPluginReleases(fresh.id,rawState(fresh),'1.0.0').release,null);
 for(const value of ['bad',' 0.3.0',null,undefined]){const malformed=entry('rivetin-ipmi-redirection','0.1.4',2);malformed.compatibility.frameworkMaxVersionExclusive=value;assert.throws(()=>state([malformed]),/COMPATIBILITY/u);assert.equal(selectPluginReleases(malformed.id,rawState(malformed),'1.0.0').release,null);}
 const wrongApi=entry('rivetin-ipmi-redirection','0.1.4',2);wrongApi.compatibility.frameworkApi=2;assert.throws(()=>state([wrongApi]),/COMPATIBILITY/u);assert.equal(selectPluginReleases(wrongApi.id,rawState(wrongApi),'0.2.4').release,null);
});
test('new framework prereleases compare against stable minimum without changing catalog channel',()=>{
 const stableFloor=state();
 assert.equal(selectPluginReleases('rivetin-ipmi-redirection',stableFloor,'0.3.0-alpha.1').release.version,'0.1.4');
 assert.equal(selectPluginReleases('rivetin-ipmi-redirection',stableFloor,'0.2.0-alpha.1').release,null);
 assert.equal(selectPluginReleases('rivetin-ipmi-redirection',stableFloor,'0.3.0-alpha.01').release,null);
});

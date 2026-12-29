import test from 'node:test';
import assert from 'node:assert/strict';
import { createProjectSnapshot,withReviewedHistoricalFingerprint } from './project-snapshot.mjs';

const history = { frameworkVersion: '0.2.0', reviewedOn: '2026-10-28', reference: 'docs/0.2-validation.md', documentSHA256: 'a'.repeat(64), scope: 'Historical controlled development/test acceptance only.' };
const input = { reviewedOn: '2026-10-28', frameworkVersion: '0.2.1', extensions: [{ id: 'rivetin-example', version: '0.3.0', catalogReleases: { v4: null } }], catalogPublication: { v4: 1 }, installerProfiles: [] };
test('a changed validation document requires exact reviewed bytes and preserves the historical version, date and scope',()=>{
 const previous={historicalAcceptance:history},newHash='b'.repeat(64);assert.throws(()=>withReviewedHistoricalFingerprint(previous,newHash));assert.throws(()=>withReviewedHistoricalFingerprint(previous,newHash,'c'.repeat(64)));
 const reviewed=withReviewedHistoricalFingerprint(previous,newHash,newHash);assert.deepEqual(reviewed.previous.historicalAcceptance,{...history,documentSHA256:newHash});assert.equal(previous.historicalAcceptance.documentSHA256,history.documentSHA256);assert.equal(reviewed.changed,true);
});

test('source version changes preserve historical acceptance without promoting the current candidate', () => {
  const previous = { historicalAcceptance: history };
  const snapshot = createProjectSnapshot({ ...input, previous });
  assert.equal(snapshot.frameworkVersion, '0.2.1');
  assert.deepEqual(snapshot.historicalAcceptance, history);
  assert.deepEqual(snapshot.candidateRelease, { status: 'not-admitted', currentDeployment: 'unverified' });
  assert.equal(snapshot.publicInstallerAvailable, false);
  snapshot.historicalAcceptance.frameworkVersion = '9.9.9';
  assert.equal(previous.historicalAcceptance.frameworkVersion, '0.2.0');
});

test('legacy live flags and source versions cannot manufacture a historical acceptance record', () => {
  const snapshot = createProjectSnapshot({ ...input, previous: { liveFrameworkVersion: '0.1.4', liveRivetinAcceptance: 'development-test-accepted' } });
  assert.equal(snapshot.historicalAcceptance, null);
  assert.equal(Object.hasOwn(snapshot, 'liveFrameworkVersion'), false);
  assert.equal(Object.hasOwn(snapshot, 'liveRivetinAcceptance'), false);
  assert.deepEqual(snapshot.extensions[0].catalogReleases, { v4: null });
});

test('historical acceptance must carry a reviewed document fingerprint', () => {
  assert.throws(() => createProjectSnapshot({ ...input, previous: { historicalAcceptance: { ...history, documentSHA256: '' } } }));
});

test('published framework source is an explicit independent record, never inferred from the working version', () => {
  assert.equal(createProjectSnapshot({...input,previous:{}}).frameworkSourcePublication,null);
  const publication={version:'0.2.2',commit:'f'.repeat(40),verifiedOn:'2026-10-29'};
  const snapshot=createProjectSnapshot({...input,frameworkVersion:'0.2.3',previous:{frameworkSourcePublication:publication}});
  assert.deepEqual(snapshot.frameworkSourcePublication,publication);
  assert.equal(snapshot.frameworkVersion,'0.2.3');
  assert.throws(()=>createProjectSnapshot({...input,previous:{frameworkSourcePublication:{...publication,commit:'main'}}}));
  assert.throws(()=>createProjectSnapshot({...input,previous:{frameworkSourcePublication:{...publication,token:'private'}}}));
});
test('reviewed source snapshots accept canonical prereleases only', () => {
  const publication={version:'0.2.17-alpha.7',commit:'f'.repeat(40),verifiedOn:'2026-11-06'};
  const extensions=[{...input.extensions[0],version:'0.0.7-alpha.15.trial.py312.1'}];
  const snapshot=createProjectSnapshot({...input,extensions,frameworkVersion:'0.2.17-alpha.7.trial.py312.1',previous:{frameworkSourcePublication:publication}});
  assert.equal(snapshot.frameworkVersion,'0.2.17-alpha.7.trial.py312.1');
  assert.equal(snapshot.extensions[0].version,extensions[0].version);
  assert.deepEqual(snapshot.frameworkSourcePublication,publication);
  assert.throws(()=>createProjectSnapshot({...input,frameworkVersion:'0.2.17-alpha-07',previous:{}}));
  assert.throws(()=>createProjectSnapshot({...input,extensions:[{...extensions[0],version:'0.0.7-alpha-15'}],previous:{}}));
  assert.throws(()=>createProjectSnapshot({...input,previous:{frameworkSourcePublication:{...publication,version:'0.2.17-alpha-07'}}}));
});

test('an explicit preview review is pinned to the source commit and catalog digest', () => {
  const version = '0.4.0-alpha.3';
  const commit = 'c'.repeat(40);
  const publication = {version, commit, verifiedOn:'2026-12-14'};
  const reviewed = {...input, frameworkVersion: version, previous:{frameworkSourcePublication: publication}};
  const distribution = {version, commit, installerVersion:version, lcmVersion:'0.2.0-alpha.2', runtimeVersion:'1.1.0', catalogSHA256:'d'.repeat(64), status:'preview', currentDeployment:'test-environment'};
  assert.equal(createProjectSnapshot(reviewed).publicInstallerAvailable, false);
  const snapshot = createProjectSnapshot({...reviewed, distribution});
  assert.equal(snapshot.publicInstallerAvailable, false);
  assert.deepEqual(snapshot.candidateRelease, distribution);
  assert.notEqual(snapshot.candidateRelease, distribution);
  for (const bad of [{commit:'a'.repeat(40)}, {version:'0.1.0'}, {catalogSHA256:'unbound'}, {status:'production'}, {token:'unwanted'}, {installerVersion:'latest'}, {runtimeVersion:null}, {lcmVersion:'0.2.0-alpha.02'}]) {
    assert.throws(()=>createProjectSnapshot({...reviewed,distribution:{...distribution,...bad}}));
  }
});

test('current release and historical catalog remain separate in both languages', async () => {
  const { readFile } = await import('node:fs/promises');
  const project = JSON.parse(await readFile(new URL('../src/project-state.json', import.meta.url), 'utf8'));
  const { pages, extensions, guideExtensions } = await import('../src/site-v2.mjs');
  const { chineseHtml } = await import('../src/localization.mjs');
  const home = pages['index.html'];
  const guide = pages['guide.html'];
  if(project.candidateRelease.status==='rehearsal') assert.equal(project.frameworkSourcePublication,null);
  else assert.equal(project.frameworkSourcePublication.version,project.frameworkVersion);
  assert.equal(project.frameworkVersion,project.candidateRelease.version);
  assert.equal(project.publicInstallerAvailable,false);
  assert.equal(project.candidateRelease.currentDeployment,project.candidateRelease.status==='preview'?'test-environment':'unverified');
  const {display}=await import('../src/extension-copy.mjs');
  assert.ok(chineseHtml(home).includes(display.version.includes('-rc.') ? '预发布版' : '稳定版'));
  assert.ok(home.includes('v'+display.version));
  assert.doesNotMatch(chineseHtml(home), /内部测试|暂未开放下载/u);
  assert.ok(home.includes('Built around<br>the work you do.'));
  assert.match(chineseHtml(home), /独立开发<br>为实用而生/u);
  assert.ok(guide.includes(display.version));
  assert.ok(chineseHtml(guide).includes('SHA256SUMS'));
  for (const page of [home, guide, chineseHtml(home), chineseHtml(guide)]) {
    assert.match(page, /href="\/catalog\/v4\/plugins\.json"/u);
    assert.doesNotMatch(page, /\/downloads\/|\/releases\/download\/|data-current-download|<a\b[^>]*\sdownload[\s=>]/iu);
  }
  const catalog = JSON.parse(await readFile(new URL('../public/catalog/v4/plugins.json', import.meta.url),'utf8'));
  assert.deepEqual(extensions.map(e=>e.id).sort(),display.plugins.map(e=>e.id).sort());
  const topologyDialog = home.match(/<dialog[^>]*id="detail-topology"[\s\S]*?<\/dialog>/u)?.[0];
  assert.ok(topologyDialog?.includes('href="/docs/plugins/network-topology.html"'));
  assert.match(chineseHtml(topologyDialog),/网络拓扑可视化编辑[\s\S]*下载插件/u);
  assert.match(topologyDialog,/<button type="button" class="button download-button button-dark">/u);
  assert.doesNotMatch(topologyDialog,/\/downloads\/|formaction=/iu);
  assert.equal(new Set(extensions.map(e=>e.id)).size,extensions.length);
  for(const e of extensions) {
    assert.equal(e.preview.version,e.version);
    assert.equal(e.preview.downloadPath,undefined);
    assert.equal(e.preview.sha256,undefined);
    assert.deepEqual(e.preview.compatibility.towerBuilds,['4.10.0']);
    assert.ok(home.includes(e.preview.version));
    const url='docs/plugins/'+e.id.replace(/^rivetin-/u,'')+'.html';
    assert.ok(home.includes('href="/'+url+'"'));
    assert.ok(pages[url].includes('/#extension-' + e.key));
    assert.ok(pages[url].includes('<h1>'+e.name+'</h1>'));
    assert.ok(chineseHtml(pages[url]).includes('使用步骤'));
  }
  const index = guide.match(/<ul class="guide-index">[\s\S]*?<\/ul>/u)?.[0];
  assert.ok(index);
  for (const item of guideExtensions) {
    const url = 'docs/plugins/'+item.id.replace(/^rivetin-/u,'')+'.html';
    assert.equal(index.includes('href="/'+url+'"'),item.development?.compatibility.towerBuilds.includes('4.10.0') === true,item.id);
    assert.ok(pages[url].includes('<h1>'+item.name+'</h1>'),item.id);
    if (item.development) assert.ok(pages[url].includes('<code>'+item.development.version+'</code>'),item.id);
    assert.equal(home.includes('href="/'+url+'"'),!item.developmentOnly,item.id);
  }
  for(const page of [home,guide]) {
    assert.doesNotMatch(page,/[A-Z]:[\\/]|\.local[\\/]|\.private\.json|scopeId|hostId=|\.rivetin\.json/u);
  }
  assert.ok(guide.includes('Rivetin only supports CloudTower 4.10.0.'));
  assert.ok(chineseHtml(guide).includes('Rivetin 仅适配 CloudTower 4.10.0。'));
  assert.ok(guide.includes('data-catalog-v4-count>'+catalog.plugins.length+'</code>'));
  assert.ok(guide.includes('Fresh installs, repairs and upgrades require CloudTower 4.10.0'));
  assert.ok(guide.includes('Rivetin/installer/CLI/rust/build.sh'));
  assert.ok(guide.includes('--ssh-hostkey') && guide.includes('--verify-tls'));
  assert.doesNotMatch(chineseHtml(guide),/4\.9\.0 仅通过离线校验/u);
});

test('current source snapshot accepts new framework prerelease while preserving historical record',()=>{
 const previous={historicalAcceptance:history};
 const snapshot=createProjectSnapshot({...input,previous,frameworkVersion:'0.3.0-alpha.1'});
 assert.equal(snapshot.frameworkVersion,'0.3.0-alpha.1');assert.deepEqual(snapshot.historicalAcceptance,history);
 assert.throws(()=>createProjectSnapshot({...input,previous,frameworkVersion:'0.3.0-alpha.01'}));
});

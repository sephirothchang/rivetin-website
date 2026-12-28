import test from 'node:test';
import assert from 'node:assert/strict';
import { extensionCopy, extensionDefinitions, attachProjectState, attachGuideVersions } from '../src/extension-copy.mjs';
import { dictionaries } from '../src/localization.mjs';
import { documentation, pluginDocumentation, pluginGuidePath, listsTarget } from '../src/documentation.mjs';
import { troubleshooting } from '../src/troubleshooting.mjs';
import { messages } from '../src/zh-CN.mjs';
import { readFileSync } from 'node:fs';

const byKey = Object.fromEntries(extensionCopy.map(item=>[item.key,item]));

test('plugin checks are translated and separate from catalog descriptions', () => {
  const catalog=JSON.stringify(extensionCopy);
  for (const {key} of extensionDefinitions) {
    const {title,checks}=troubleshooting[key];
    assert.ok(checks.length);
    for (const row of [title,...checks]) {
      assert.equal(row.length,6);
      for (const [index,language] of ['zh-CN','ja','fr','de','ru'].entries()) {
        assert.equal(dictionaries[language].messages[row[0]],row[index+1]);
      }
      assert.ok(!catalog.includes(row[0]));
    }
  }
  assert.deepEqual(troubleshooting.vcenter.builds,['0.3.2-alpha.8','0.3.2-alpha.4','0.3.2-alpha.5']);
  assert.match(troubleshooting.vcenter.checks[0][0],/inventory to refresh/u);
  assert.deepEqual(troubleshooting.context.builds,['0.8.0-alpha.15']);
  assert.match(troubleshooting.context.checks[0][0],/original task.*configuration/u);
});

test('the guide directory covers current plugins and older URLs keep their own advice', () => {
  const project=JSON.parse(readFileSync(new URL('../src/project-state.json',import.meta.url)));
  const extensions=attachGuideVersions(attachProjectState(project).map(item=>({...item,preview:item})));
  const icon=()=>'';
  const overview=documentation({project,extensions,icon});
  const directory=overview.match(/<ul class="guide-index">[\s\S]*?<\/ul>/u)[0];
  assert.doesNotMatch(overview,/auto-inspection\.html|troubleshooting|class="docs-details issue"/u);
  assert.match(overview,/On CloudTower 4\.9.*export configuration where supported.*Back up business data volumes separately/u);
  assert.match(overview,/original operation records match the trusted package.*permanently deletes platform configuration and data/u);
  assert.match(overview,/href="\/guide\.html#plugin-guides"/u);
  assert.ok(overview.includes('data-catalog-v4-count>'+project.extensions.length+'</code>'));
  for (const extension of extensions) {
    const {key,development}=extension;
    const supported=development?.compatibility.towerBuilds.includes('4.10.0') === true;
    const plugin=pluginDocumentation({extension,extensions,icon});
    assert.equal(directory.includes('href="/'+pluginGuidePath(extension)+'"'),supported);
    assert.equal(directory.includes(extension.description),supported);
    if (key==='policy') {
      assert.equal(supported,false);
      assert.ok(plugin.includes('This package is for earlier installations only.'));
    }
    assert.doesNotMatch(plugin,/issue-index|<section id="troubleshooting"|href="[^"]*#troubleshooting/u);
    assert.equal(plugin.split('id="troubleshooting"').length,2);
    assert.equal(plugin.includes(troubleshooting.health.title[0]),key==='health');
    assert.ok(plugin.includes(troubleshooting[key].title[0]));
    assert.ok(!overview.includes(troubleshooting[key].title[0]));
    if (key==='vcenter') {
      assert.match(plugin,/nonempty value.*Leave existing empty values unchanged/u);
      assert.match(plugin,/original task.*two complete checks.*not applied.*Incomplete results stay pending/u);
    }
    if (key==='backup') {
      assert.equal(development.version,'0.2.0-alpha.35');
      assert.match(plugin,/Full-site recovery.*still in development.*incomplete.*Do not use it in production/u);
      assert.equal(development.compatibility.frameworkMinVersion,'0.4.4-alpha.42');
      assert.deepEqual(development.compatibility.towerBuilds,['4.10.0']);
      assert.match(plugin,/install console 0\.2\.0-alpha\.27 separately/u);
      assert.match(plugin,/combined backup.*verify CloudTower first, then restore Rivetin/u);
      assert.match(plugin,/framework 0\.4\.4-alpha\.42, use CLI 0\.4\.4-alpha\.32.*framework 0\.4\.4-alpha\.41, use CLI 0\.4\.4-alpha\.31.*framework 0\.4\.4-alpha\.40, use CLI 0\.4\.4-alpha\.29.*framework 0\.4\.4-alpha\.39, use CLI 0\.4\.4-alpha\.28.*framework 0\.4\.4-alpha\.38, use CLI 0\.4\.4-alpha\.27.*framework 0\.4\.4-alpha\.37, use CLI 0\.4\.4-alpha\.26.*framework 0\.4\.4-alpha\.36, use CLI 0\.4\.4-alpha\.25.*framework 0\.4\.4-alpha\.35, use CLI 0\.4\.4-alpha\.24.*framework 0\.4\.4-alpha\.33, use CLI 0\.4\.4-alpha\.22.*framework 0\.4\.4-alpha\.32, keep CLI 0\.4\.4-alpha\.21 and the original media.*30 minutes.*same recovery point/u);
      assert.match(plugin,/sourceRegistered.*Unknown.*original restore job/u);
      assert.match(plugin,/GET \/api\/rivetin\/v1\/recovery\/preflight.*new online backup.*verify-backup/u);
      assert.match(plugin,/platformAvailable=false.*blockers.*recovery register.*record is missing.*conflict.*stop/u);
      assert.match(plugin,/managed console running 0\.2\.0-alpha\.4.*plugin 0\.2\.0-alpha\.12.*Agent 1\.0\.0-alpha\.10.*serial 1.*64 GiB/u);
      assert.match(plugin,/system disk, data disk, framework registration and plugin volume/u);
      assert.match(plugin,/0\.2\.0-alpha\.27 archive and confirm once.*node identity.*certificate/u);
      assert.match(plugin,/explicitly says the upgrade was not submitted.*recheck the VM.*confirm the upgrade manually.*result is unknown.*only the original operation ID.*Do not resubmit/u);
      assert.match(plugin,/REPLACE.*OPEN.*requiresRebind/u);
      assert.match(plugin,/BACKUP-PROOF\.json.*CLI-PROOF\.json/u);
      assert.match(plugin,/framework 0\.4\.4-alpha\.42, use CLI 0\.4\.4-alpha\.32 with a verified volume backup/u);
      assert.match(plugin,/core services return.*original job ID.*without starting another restore.*all services are ready/u);
      assert.match(plugin,/transfer stops.*pairing.*only check the status.*Never change the offset/u);
      assert.match(plugin,/90 seconds.*attempts to restore.*After confirmation.*manually.*Do not resubmit/u);
      assert.match(plugin,/snapshot\.archiveOnly.*files, bytes, volumes.*manifest sha256/u);
      assert.match(plugin,/rivetin-cli export-archive-only --file FILE --out NEW_DIR/u);
      assert.match(plugin,/default options.*configuration and ZIP.*config\.json, state\.json.*original writer record.*volume files.*archiveOnly.*retired automatic inspection.*authorized administrator.*export-archive-only/u);
      assert.match(plugin,/online preview.*offline restore in place.*separate, clean target.*13 plugins.*17 active volumes.*14th plugin.*permissions/u);
      assert.match(plugin,/--expected-file-sha256 HEX.*encrypted file.*64 lowercase.*--password-stdin --yes.*only passphrase/u);
      assert.match(plugin,/phase=archive-exported.*manifest\.json.*&lt;sha256&gt;\.bin.*plaintext.*Never run/u);
      assert.ok(overview.includes('id="cloudtower-backup"'));
    }
    if (key==='terminal') assert.match(plugin,/every 4 MiB.*original partial file.*saved position/u);
    if (key==='object') assert.match(plugin,/package 1\.0\.0-alpha\.21.*require r9.*Reverting the plugin leaves the upgraded extension in place/u);
    if (['rivia','health','object','vcenter','backup','terminal'].includes(key)) {
      const usage=plugin.match(/<section id="usage">[\s\S]*?<\/section>/u)[0];
      assert.ok(usage.includes(troubleshooting[key].builds[0]));
    }
    assert.equal(plugin.includes('href="/#extension-'+key+'"'),!extension.developmentOnly,key);
    if (key==='health') {
      assert.doesNotMatch(plugin,/In the inspection center/u);
      assert.match(plugin,/Manage schedules in the plugin center under Cluster Health/u);
    }
    if (key==='inspection') assert.match(plugin,/has been retired[\s\S]*href="\/docs\/plugins\/skyline-health\.html"/u);
  }
});

test('both retired guides keep the verified preview and original advice without a catalog listing', () => {
  const snapshot=JSON.parse(readFileSync(new URL('../public/catalog/v4/releases/ML-V4-261226.0/plugins.json',import.meta.url)));
  const ids=['rivetin-auto-inspection','rivetin-security-policy-converter'];
  const remaining=extensionCopy.filter(item=>!ids.includes(item.id));
  const guides=attachGuideVersions(remaining);
  for (const id of ids) {
    const original=snapshot.plugins.find(row=>row.id===id);
    const item=guides.find(row=>row.id===id);
    assert.equal(item.developmentOnly,true);
    assert.deepEqual(item.preview,{version:original.version,compatibility:original.compatibility});
    assert.equal(item.release,undefined);
    const page=pluginDocumentation({extension:item,extensions:guides,icon:()=>''});
    assert.ok(page.includes(troubleshooting[item.key].title[0]));
    assert.ok(page.includes('<code>'+original.version+'</code>'));
    assert.doesNotMatch(page,/href="\/#extension-/u);
    if (item.key==='inspection') {
      assert.equal(item.development,undefined);
      assert.match(page,/has been retired[\s\S]*href="\/docs\/plugins\/skyline-health\.html"/u);
    } else {
      assert.deepEqual(item.development.compatibility.towerBuilds,['4.9.0']);
      assert.ok(page.includes('<code>'+item.development.version+'</code>'));
      assert.match(page,/earlier installations only/u);
    }
  }
});

test('development guides require an exact platform match and retain package declarations', () => {
  for (const towerBuilds of [[],['4.9.0'],['4.10'],['4.10.1'],['4.10.0-preview']]) {
    assert.equal(listsTarget({towerBuilds}),false);
  }
  for (const towerBuilds of [['4.10.0'],['4.9.0','4.10.0']]) {
    const compatibility={towerBuilds:[...towerBuilds]};
    assert.equal(listsTarget(compatibility),true);
    assert.deepEqual(compatibility.towerBuilds,towerBuilds);
  }
});

test('Cluster Health and Automated Inspection retain distinct guides and translated descriptions in both catalogs', () => {
  const {inspection,health}=Object.fromEntries(extensionDefinitions.map(item=>[item.key,item]));
  assert.equal(new Set(extensionDefinitions.map(item=>item.key)).size,extensionDefinitions.length);
  assert.equal(pluginGuidePath(inspection),'docs/plugins/auto-inspection.html');
  assert.equal(pluginGuidePath(health),'docs/plugins/skyline-health.html');
  assert.equal(messages[health.name],'集群健康');
  assert.match(inspection.detail,/service account.*before trying again/u);
  assert.match(health.detail,/service account.*metrics.*score/u);
  for(const item of [inspection,health]){
    for(const language of ['zh-CN','ja','fr','de','ru']){
      for(const text of [item.name,item.enhancement,item.description,...item.capabilities,...item.steps,item.detail]){
        assert.ok(dictionaries[language].messages[text]?.trim(),language+' '+text);
      }
    }
  }
});

test('active release lists only the reviewed extensions with Chinese copy', () => {
  const expected = JSON.parse(readFileSync(new URL('../public/catalog/v4/plugins.json',import.meta.url))).plugins.map(p=>p.id).sort();
  assert.deepEqual(extensionCopy.map(item=>item.id).sort(),expected);
  assert.equal(new Set(extensionCopy.map(item=>item.id)).size,expected.length);
  for (const item of extensionCopy) {
    assert.match(item.reviewedVersion,/^\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/u);
    assert.equal(item.status,'Preview release');
    assert.equal(item.capabilities.length,3);
    assert.equal(item.steps.length,3);
    const notes = [item.requirements,item.validation,item.downloadNotice].filter(Boolean);
    for (const text of [item.name,item.description,item.enhancement,item.status,item.detail,...item.capabilities,...item.steps,...notes]) {
      assert.ok(Object.hasOwn(messages,text),item.id+' needs a reviewed translation for '+text);
      assert.match(messages[text],/\p{Script=Han}/u);
    }
  }
});

test('a new or missing source version cannot silently inherit the old review', () => {
  const extensions=extensionCopy.map(({id,reviewedVersion})=>({id,version:reviewedVersion}));
  assert.equal(attachProjectState({extensions}).length,extensions.length);
  assert.throws(()=>attachProjectState({extensions:extensions.slice(1)}),/Review website copy/u);
  extensions[0].version='9.0.0';
  assert.throws(()=>attachProjectState({extensions}),/Review website copy/u);
});

test('capability notes cover dependencies, unverified hardware and real data risks', () => {
  assert.match(byKey.ssh.detail,/trusted channel.*cannot establish host identity/u);
  assert.match(byKey.terminal.detail,/Enable SSH Channel first.*permissions of the SSH account/u);
  assert.match(byKey.smart.detail,/SSH Channel.*Missing samples cannot establish disk health/u);
  assert.match(byKey.ipmi.detail,/has not been tested against a physical BMC/u);
  assert.match(byKey.ransomware.detail,/off by default.*damaged data.*independent backups/u);
  assert.match(byKey.vcenter.detail,/permissions in CloudTower and vCenter.*ESXi connections are unsupported/u);
  assert.equal(byKey.topology.downloadNotice,'No public download');
  assert.match(byKey.topology.detail,/Management and storage networks.*system VMs.*read-only/u);
  assert.match(byKey.topology.validation,/4\.10\.0.*simulated CloudTower/u);
  assert.doesNotMatch(byKey.topology.validation,/4\.9\.0.*pending/u);
  assert.ok(byKey.inspection || byKey.health,'Missing cluster inspection guide');
  assert.match(byKey.context.detail,/resource state and permissions/u);
  assert.match(byKey.dark.detail,/your browser/u);
  const guide=readFileSync(new URL('../src/documentation.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(guide,/catalog\/plugins\.json/u);
  assert.match(guide,/CloudTower 4\.9\.0 passed offline checks only/u);
});

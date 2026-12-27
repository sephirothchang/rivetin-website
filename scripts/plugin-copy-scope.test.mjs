import test from 'node:test';
import assert from 'node:assert/strict';
import { extensionCopy, extensionDefinitions, attachProjectState, attachGuideVersions } from '../src/extension-copy.mjs';
import { dictionaries } from '../src/localization.mjs';
import { documentation, pluginDocumentation, pluginGuidePath } from '../src/documentation.mjs';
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
  assert.deepEqual(troubleshooting.vcenter.builds,['0.3.2-alpha.4','0.3.2-alpha.5']);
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
  assert.match(overview,/href="\/guide\.html#plugin-guides"/u);
  assert.ok(overview.includes('data-catalog-v4-count>'+project.extensions.length+'</code>'));
  for (const extension of extensions) {
    const {key,development}=extension;
    const plugin=pluginDocumentation({extension,extensions,icon});
    assert.equal(directory.includes('href="/'+pluginGuidePath(extension)+'"'),Boolean(development));
    assert.equal(directory.includes(extension.description),Boolean(development));
    assert.doesNotMatch(plugin,/issue-index|<section id="troubleshooting"|href="[^"]*#troubleshooting/u);
    assert.equal(plugin.split('id="troubleshooting"').length,2);
    assert.equal(plugin.includes(troubleshooting.health.title[0]),key==='health');
    assert.ok(plugin.includes(troubleshooting[key].title[0]));
    assert.ok(!overview.includes(troubleshooting[key].title[0]));
    if (['rivia','health','object'].includes(key)) {
      const usage=plugin.match(/<section id="usage">[\s\S]*?<\/section>/u)[0];
      assert.ok(usage.includes(troubleshooting[key].builds[0]));
    }
    if (key==='health') {
      assert.doesNotMatch(plugin,/href="\/#extension-health"|In the inspection center/u);
      assert.match(plugin,/Manage schedules in the plugin center under Cluster Health/u);
    }
    if (key==='inspection') assert.match(plugin,/has been retired[\s\S]*href="\/docs\/plugins\/skyline-health\.html"/u);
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
  assert.match(byKey.topology.validation,/4\.10\.0.*simulated CloudTower.*4\.9\.0.*pending/u);
  assert.ok(byKey.inspection || byKey.health,'Missing cluster inspection guide');
  assert.match(byKey.context.detail,/resource state and permissions/u);
  assert.match(byKey.dark.detail,/your browser/u);
  const guide=readFileSync(new URL('../src/documentation.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(guide,/catalog\/plugins\.json/u);
  assert.match(guide,/CloudTower 4\.9\.0 passed offline checks only/u);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { extensionCopy, attachProjectState } from '../src/extension-copy.mjs';
import { messages } from '../src/zh-CN.mjs';
import { readFileSync } from 'node:fs';

const byKey = Object.fromEntries(extensionCopy.map(item=>[item.key,item]));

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
  assert.match(byKey.inspection.detail,/service account.*before trying again/u);
  assert.match(byKey.context.detail,/resource state and permissions/u);
  assert.match(byKey.dark.detail,/your browser/u);
  const guide=readFileSync(new URL('../src/documentation.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(guide,/catalog\/plugins\.json/u);
  assert.match(guide,/CloudTower 4\.9\.0 passed offline checks only/u);
});

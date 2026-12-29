import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { validReleaseVersion } from './release-version.mjs';

// Only guide metadata may cross from the development tree. Keep the public
// catalog and its release receipts independent from these instructions.
const [root, option] = process.argv.slice(2);
if (!root || (option && option !== '--write')) throw Error('Expected a Rivetin-Plugins directory and optional --write');
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const rows = {};
const display=await readJson(new URL('../src/prerelease.json',import.meta.url));
for (const plugin of display.plugins) {
  const {id,version,compatibility} = await readJson(path.join(root,plugin.id,'rivetin.json'));
  assert.equal(id,plugin.id);
  assert.equal(version,plugin.version,id);
  assert.ok(validReleaseVersion(version),id);
  assert.equal(compatibility.frameworkApi,plugin.frameworkApi,id);
  assert.equal(compatibility.frameworkMinVersion,plugin.compatibility.frameworkMinVersion,id);
  assert.deepEqual(plugin.compatibility.towerBuilds,['4.10.0'],id);
  assert.ok(compatibility.towerBuilds.includes('4.10.0'),id);
  rows[id]={version,compatibility:plugin.compatibility};
}
assert.ok(Object.keys(rows).length, 'No visible plugins found');
const snapshot = new URL('../src/guide-versions.json', import.meta.url);
if (option === '--write') {
  await writeFile(snapshot, JSON.stringify(rows,null,2)+'\n');
} else {
  assert.deepEqual(await readJson(snapshot), rows, 'Review the plugin guide versions and compatibility');
}
console.log(Object.keys(rows).length+' visible plugin guides');

import assert from 'node:assert/strict';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { validReleaseVersion } from './release-version.mjs';

// Only guide metadata may cross from the development tree. Keep the public
// catalog and its release receipts independent from these instructions.
const [root, option] = process.argv.slice(2);
if (!root || (option && option !== '--write')) throw Error('Expected a Rivetin-Plugins directory and optional --write');
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const rows = {};
for (const dir of (await readdir(root, {withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))) {
  if (!dir.isDirectory() || !dir.name.startsWith('rivetin-')) continue;
  const file = name => path.join(root, dir.name, name);
  const release = await readJson(file('release.json')).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (!release) continue;
  assert.equal(typeof release.visible, 'boolean', dir.name);
  if (!release.visible) continue;
  const { id, version, compatibility } = await readJson(file('rivetin.json'));
  const { frameworkMinVersion, towerBuilds } = compatibility;
  assert.equal(id, dir.name);
  assert.match(id, /^rivetin-[a-z0-9]+(?:-[a-z0-9]+)*$/u);
  assert.ok(validReleaseVersion(version) && validReleaseVersion(frameworkMinVersion), id);
  assert.ok(Array.isArray(towerBuilds) && towerBuilds.length && towerBuilds.every(build=>/^\d+\.\d+\.\d+$/u.test(build)), id);
  rows[id] = {version, compatibility:{frameworkMinVersion, towerBuilds}};
}
assert.ok(Object.keys(rows).length, 'No visible plugins found');
const snapshot = new URL('../src/guide-versions.json', import.meta.url);
if (option === '--write') {
  const entries = Object.entries(rows).map(([key, value]) => '  '+JSON.stringify(key)+': '+JSON.stringify(value));
  await writeFile(snapshot, '{\n'+entries.join(',\n')+'\n}\n');
} else {
  assert.deepEqual(await readJson(snapshot), rows, 'Review the plugin guide versions and compatibility');
}
console.log(Object.keys(rows).length+' visible plugin guides');

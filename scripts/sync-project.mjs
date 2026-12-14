import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
import { publicCatalogState } from './catalog-files.mjs';
import { attachProjectState, extensionCopy } from '../src/extension-copy.mjs';
import { createProjectSnapshot,withReviewedHistoricalFingerprint } from './project-snapshot.mjs';
import { catalogSummary, catalogMetadata } from '../src/catalog-releases.mjs';
import { parseReleaseVersion } from './release-version.mjs';

const website = fileURLToPath(new URL('../', import.meta.url));
const previous=JSON.parse(await readFile(path.join(website,'src/project-state.json'),'utf8'));
const published=await publicCatalogState(website);
const args = process.argv.slice(2);
const option = name => {
  const index = args.indexOf(name);
  return index < 0 ? undefined : args[index + 1];
};
const reviewedOn = option('--reviewed-on');
assert.match(reviewedOn ?? '', /^\d{4}-\d{2}-\d{2}$/u, 'Use --reviewed-on YYYY-MM-DD after reviewing the current project documentation.');
const project = path.resolve(option('--project-root') || path.join(website, '../rivetin'));
const ids = extensionCopy.map(copy => copy.id);
const evidence = [];
async function source(relative) {
  const bytes = await readFile(path.join(project, relative));
  evidence.push({ path: relative.replaceAll('\\','/'), sha256: createHash('sha256').update(bytes).digest('hex') });
  return bytes.toString('utf8').replace(/^\uFEFF/u, '');
}
const framework = JSON.parse(await source('framework/package.json'));
assert.ok(parseReleaseVersion(framework.version), 'Review framework release version.');
const cli = await source('installer-source-code/CLI/cmd/rivetin-cli/internal/native/model.go');
const installerVersion = cli.match(/^const Version = "([^"]+)"$/mu)?.[1];
const lcm = JSON.parse(await source('framework-lcm/manifest.json'));
const runtimeVersion = (await source('runtime/VERSION')).trim();
assert.ok(parseReleaseVersion(installerVersion));
for (const file of ['README.md','framework/README.md','installer-source-code/CLI/README.md','catalog/README.md']) await source(file);
if(previous.historicalAcceptance) await source(previous.historicalAcceptance.reference);
const historyRecord=evidence.find(item=>item.path===previous.historicalAcceptance?.reference);
const historyReview=withReviewedHistoricalFingerprint(previous,historyRecord?.sha256,option('--reviewed-history-sha256'));
const extensions = [];
for (const id of ids) {
  const manifest = JSON.parse(await source(`plugins/${id}/rivetin.json`));
  const pkg = JSON.parse(await source(`plugins/${id}/package.json`));
  await source(`plugins/${id}/README.md`);
  assert.equal(manifest.id, id);
  assert.equal(pkg.name, id);
  assert.equal(manifest.version, pkg.version, `${id}: package and manifest versions differ`);
  assert.ok(parseReleaseVersion(manifest.version), `${id}: review plugin release version`);
  assert.equal(typeof manifest.name?.['en-US'], 'string');
  assert.ok(!/\p{Script=Han}/u.test(manifest.name['en-US']));
  assert.equal(manifest.compatibility?.frameworkApi ?? manifest.frameworkApi, 1);
  assert.ok(Array.isArray(manifest.compatibility?.towerBuilds));
  assert.ok(manifest.compatibility.towerBuilds.every(build => typeof build === 'string' && /^[A-Za-z0-9._-]{1,120}$/u.test(build)), `${id}: review changed build identifiers`);
  extensions.push({
    id,
    version: manifest.version,
    manifestName: manifest.name['en-US'],
    frameworkApi: manifest.compatibility?.frameworkApi ?? manifest.frameworkApi,
    declaredTowerBuilds: manifest.compatibility?.towerBuilds ?? [],
    compatibility: manifest.compatibility,
    catalogReleases: catalogMetadata(id, published),
  });
}
const distribution = previous.candidateRelease?.status === 'preview' ? previous.candidateRelease : undefined;
if (distribution) {
  assert.equal(distribution.catalogSHA256, published.releaseMetadata.catalogSHA256, 'Review the new catalog before syncing.');
  assert.equal(distribution.installerVersion, installerVersion);
  assert.equal(distribution.lcmVersion, lcm.candidateVersion ?? lcm.version);
  assert.equal(distribution.runtimeVersion, runtimeVersion);
  assert.equal(published.v4Catalog.plugins.length, ids.length);
  assert.equal(catalogSummary(published).v4, 0, 'Preview contains a published package.');
  for (const extension of extensions) {
    const item = published.v4Catalog.plugins.find(row => row.id === extension.id);
    assert.equal(item?.version, extension.version, extension.id);
    assert.deepEqual(item.compatibility, extension.compatibility, extension.id);
  }
}
const snapshot = createProjectSnapshot({
  previous:historyReview.previous, reviewedOn, frameworkVersion: framework.version,
  catalogPublication: catalogSummary(published),
  installerProfiles: ['windows-amd64','darwin-arm64'].map(id => ({id, version: installerVersion})),
  distribution,
  extensions,
});
// These are release assertions, not facts inferable from source versions or local artifacts.
attachProjectState(snapshot);
if (args.includes('--check')) {
  assert.deepEqual(snapshot, previous, 'Source snapshot changed; review copy and metadata before writing.');
  console.log('PASS: reviewed source snapshot matches; no files written.');
  process.exit(0);
}
await writeFile(path.join(website,'src/project-state.json'),JSON.stringify(snapshot,null,2)+'\n');
await mkdir(path.join(website,'.local/content-sync'),{recursive:true});
await writeFile(path.join(website,'.local/content-sync/source-evidence.json'),JSON.stringify({ reviewedOn, files:evidence, historicalFingerprintReview:{changed:historyReview.changed,previousSHA256:historyReview.previousSHA256,newSHA256:historyReview.newSHA256} },null,2)+'\n');
console.log(`Synchronized ${extensions.length} source manifests; framework ${framework.version}; v4 ${snapshot.catalogPublication.v4}. Review copy if any source version changed.`);

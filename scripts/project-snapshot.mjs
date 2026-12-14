import assert from 'node:assert/strict';
import { parseReleaseVersion } from './release-version.mjs';
export function withReviewedHistoricalFingerprint(previous,actualHash,reviewedHash){
  const copy=structuredClone(previous),history=copy.historicalAcceptance;
  if(!history)return {previous:copy,changed:false,previousSHA256:null,newSHA256:null};
  assert.match(actualHash||'',/^[a-f0-9]{64}$/u);
  if(reviewedHash!==undefined)assert.equal(reviewedHash,actualHash,'Reviewed historical-document fingerprint does not match the current bytes.');
  const prior=history.documentSHA256;
  if(actualHash!==prior){assert.equal(reviewedHash,actualHash,'Historical validation document changed; review its scope and exact fingerprint before syncing.');history.documentSHA256=actualHash;}
  return {previous:copy,changed:actualHash!==prior,previousSHA256:prior,newSHA256:actualHash};
}

// Source review never establishes deployment or release acceptance.
export function createProjectSnapshot({ previous, reviewedOn, frameworkVersion, extensions, catalogPublication, installerProfiles, distribution }) {
  assert.match(reviewedOn, /^\d{4}-\d{2}-\d{2}$/u);
  assert.ok(parseReleaseVersion(frameworkVersion), 'Review framework release version.');
  for(const extension of extensions){
    assert.ok(parseReleaseVersion(extension.version), `Review ${extension.id} release version.`);
  }
  const historicalAcceptance = previous.historicalAcceptance ?? null;
  const frameworkSourcePublication = previous.frameworkSourcePublication ?? null;
  if (frameworkSourcePublication) {
    assert.deepEqual(Object.keys(frameworkSourcePublication).sort(), ['commit','verifiedOn','version']);
    assert.ok(parseReleaseVersion(frameworkSourcePublication.version), 'Review published framework source version.');
    assert.match(frameworkSourcePublication.commit, /^[a-f0-9]{40}$/u);
    assert.match(frameworkSourcePublication.verifiedOn, /^\d{4}-\d{2}-\d{2}$/u);
  }
  if (historicalAcceptance) {
    assert.match(historicalAcceptance.frameworkVersion, /^\d+\.\d+\.\d+$/u);
    assert.match(historicalAcceptance.reviewedOn, /^\d{4}-\d{2}-\d{2}$/u);
    assert.equal(historicalAcceptance.reference, 'docs/0.2-validation.md');
    assert.match(historicalAcceptance.documentSHA256, /^[a-f0-9]{64}$/u);
    assert.equal(typeof historicalAcceptance.scope, 'string');
    assert.ok(historicalAcceptance.scope.length > 0);
  }
  // A source sync alone cannot promote a build. Match the explicit distribution
  // review to both the framework commit and the catalog that was checked.
  if (distribution) {
    assert.equal(distribution.version, frameworkVersion);
    assert.equal(frameworkSourcePublication?.version, frameworkVersion);
    assert.equal(distribution.commit, frameworkSourcePublication.commit);
    assert.match(distribution.catalogSHA256, /^[a-f0-9]{64}$/u);
    assert.equal(distribution.status, 'preview');
    assert.equal(distribution.currentDeployment, 'test-environment');
    const versions = ['installerVersion','lcmVersion','runtimeVersion'];
    for (const name of versions) assert.ok(parseReleaseVersion(distribution[name]), name);
    assert.deepEqual(Object.keys(distribution).sort(),
      ['catalogSHA256','commit','currentDeployment','installerVersion','lcmVersion','runtimeVersion','status','version']);
  }
  return {
    schemaVersion: 2,
    reviewedOn,
    repository: 'https://github.com/sephirothchang/rivetin',
    repositoryVisibility: 'private',
    frameworkVersion,
    frameworkSourcePublication: frameworkSourcePublication ? structuredClone(frameworkSourcePublication) : null,
    publicInstallerAvailable: false,
    candidateRelease: distribution ? structuredClone(distribution) : { status: 'not-admitted', currentDeployment: 'unverified' },
    historicalAcceptance: historicalAcceptance ? structuredClone(historicalAcceptance) : null,
    catalogPublication,
    installerProfiles,
    extensions,
  };
}

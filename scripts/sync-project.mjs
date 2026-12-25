import {readFile,writeFile,mkdir,mkdtemp} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {parseArgs} from 'node:util';
import {publicCatalogState} from './catalog-files.mjs';
import {sha256} from './catalog-contract.mjs';
import {validateV4Catalog} from './catalog-v4-contract.mjs';
import {prepareReleaseRequest} from './prepare-catalog-release.mjs';
import {importV4} from './import-catalog-v4.mjs';
import {catalogSummary,catalogMetadata} from '../src/catalog-releases.mjs';
import {parseReleaseVersion} from './release-version.mjs';

const encode=value=>Buffer.from(JSON.stringify(value,null,2)+'\n');
export async function synchronize(siteRoot,input,check=false) {
  const {catalog,version,commit,components,preparedAt,mode}=input;
  assert.equal(input.schema,'rivetin.website.v1');
  assert.equal(input.publicDownloads,false);
  assert(['rehearsal','private'].includes(mode));
  assert.match(commit,/^[a-f0-9]{40}$/);
  assert.equal(new Date(preparedAt).toISOString(),preparedAt);
  for(const v of [version,components.cli,components.lcm,components.runtime]) assert(parseReleaseVersion(v));
  validateV4Catalog(catalog);
  assert(catalog.plugins.length && catalog.plugins.every(p=>p.status==='draft' && p.downloadPath===null && p.sha256===null));
  const indexRaw=encode(catalog);
  const state=await publicCatalogState(siteRoot);
  assert.equal(state.packages.length,0);
  let transaction=null;
  if(!indexRaw.equals(state.v4Raw)){
    assert(!check,'Catalog drift');
    const local=join(siteRoot,'.local');
    await mkdir(local,{recursive:true});
    const dropRoot=await mkdtemp(join(local,'preview-drop-'));
    await mkdir(join(dropRoot,'catalog/v4'),{recursive:true});
    await writeFile(join(dropRoot,'catalog/v4/plugins.json'),indexRaw);
    const baseHash=sha256(state.v4Raw);
    const stage=encode({schemaVersion:1,preparedAt,catalogPath:'catalog/v4/plugins.json',baseCatalogSHA256:baseHash,
      indexPath:'/catalog/v4/plugins.json',indexSHA256:sha256(indexRaw),packages:[],candidateOnly:true});
    await writeFile(join(dropRoot,'stage.json'),stage);
    const args={dropRoot,stageHash:sha256(stage),baseHash};
    const {releaseRequestSHA256:releaseRequestHash}=await prepareReleaseRequest({...args,baseReleaseSHA256:sha256(state.releaseRaw)});
    const result=await importV4({...args,siteRoot,releaseRequestHash,publishedAt:preparedAt});
    transaction={...args,releaseRequestHash,publicationOutputFile:result.outputManifest,publicationOutputHash:result.outputManifestSHA256};
    await writeFile(join(local,'sync-'+result.publicationId+'.json'),encode(transaction),{flag:'wx'});
  }
  const updated=await publicCatalogState(siteRoot);
  assert(updated.v4Raw.equals(indexRaw));
  const target=join(siteRoot,'src/project-state.json');
  const previous=JSON.parse(await readFile(target));
  const extensions=catalog.plugins.map(({id,version,name,frameworkApi,compatibility})=>({
    id,version,manifestName:name['en-US'],frameworkApi,declaredTowerBuilds:compatibility.towerBuilds,
    compatibility,catalogReleases:catalogMetadata(id,updated)
  }));
  const snapshot={schemaVersion:2,reviewedOn:preparedAt.slice(0,10),repository:'https://github.com/sephirothchang/rivetin',
    repositoryVisibility:'private',frameworkVersion:version,frameworkSourcePublication:mode==='private'
      ?{version,commit,verifiedOn:preparedAt.slice(0,10)}:null,publicInstallerAvailable:false,
    candidateRelease:{version,commit,catalogSHA256:sha256(indexRaw),status:mode,currentDeployment:'unverified',
      installerVersion:components.cli,lcmVersion:components.lcm,runtimeVersion:components.runtime},
    historicalAcceptance:previous.historicalAcceptance??null,catalogPublication:catalogSummary(updated),
    installerProfiles:['windows-amd64','darwin-arm64'].map(id=>({id,version:components.cli})),extensions,
    copyVersions:Object.fromEntries(extensions.map(p=>[p.id,p.version]))};
  if(check) assert.deepEqual(previous,snapshot);
  else await writeFile(target,encode(snapshot));
  return {mode,plugins:extensions.length,publicationId:updated.releaseMetadata.publicationId};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values}=parseArgs({options:{input:{type:'string'},check:{type:'boolean'}}});
  assert(values.input,'Provide the reviewed public release input with --input');
  console.log(await synchronize(resolve(fileURLToPath(new URL('../',import.meta.url))),JSON.parse(await readFile(values.input)),values.check));
}

const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const sync=require('../src/lib/git-sync.ts');
const file=(path,content)=>({path,content,encoding:'utf8',mode:'100644'});
function fixture({base=[file('old.txt','old')],local=base,remote=[file('new.txt','new')],sameHead=false}={}){
 let files=structuredClone(local),link={repository:'owner/repo',branch:'main',base_sha:'a'.repeat(40)};
 const calls=[],head={sha:(sameHead?'a':'b').repeat(40),commit:{message:'',committer:{date:'2026-11-28T12:00:00Z'},author:{name:'Author'},tree:{sha:'tree'}},html_url:'https://github.com/owner/repo/commit/head'};
 const query=async(sql,args=[])=>{
  calls.push([sql,args]);
  if(sql.includes('pg_try_advisory_lock'))return {rows:[{locked:true}]};
  if(sql.includes('jojo_ai_integrations'))return {rows:[{github_login:'owner'}]};
  if(sql.startsWith('SELECT')&&sql.includes('jojo_ai_git_links'))return {rows:[{...link}]};
  if(sql.startsWith('SELECT file_path'))return {rows:files};
  if(sql.startsWith('DELETE FROM jojo_ai_project_files'))files=[];
  if(sql.startsWith('INSERT INTO jojo_ai_project_files'))files.push({...file(args[1],args[2]),encoding:args[3],mode:args[4]});
  if(sql.startsWith('UPDATE jojo_ai_git_links')){link.base_sha=args[0];if(args[2])link.branch=args[2];}
  return {rows:[]};
 };
 const api=async(path,token,body,method)=>{
  calls.push([path,body,method]);
  if(path.includes('/branches?'))return [{name:'main',commit:{sha:head.sha},protected:false}];
  if(path.includes('/commits?'))return [head];
  if(path.includes('/commits/'))return head;
  if(path.endsWith('/git/blobs'))return {sha:'blob'};
  if(path.endsWith('/git/trees'))return {sha:'newtree'};
  if(path.endsWith('/git/commits'))return {sha:'c'.repeat(40)};
  if(path.includes('/git/refs/'))return {};
  throw Error('Unexpected API '+path);
 };
 const exports={},modules={
  'next/server':{NextResponse:{json:(body,options)=>({body,status:options?.status||200})}},
  '@/lib/db':{db:{query,getConnection:async()=>({query,release(){}})}},
  '@/lib/project-access':{requireProject:async()=>({user:{id:1}})},
  '@/lib/github':{githubApi:api,githubToken:async()=> 'test',githubRepository:s=>s},
  '@/lib/github-archive':{githubArchive:async(repo,sha)=>({files:sha===link.base_sha?base:remote,skipped:0})},
  '@/lib/git-sync':sync,
  '@/lib/project-files':{COUNT_LIMIT:1000,FILE_LIMIT:1048576,TOTAL_LIMIT:10485760},
  '@/lib/project-snapshots':{projectFiles:async()=>files},
  '@/lib/http-limits':{sameOrigin(){},limitedBody:async r=>Buffer.from(JSON.stringify(r.input))}
 };
 vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/app/api/projects/[id]/github/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,URL,Buffer,console,setTimeout,require:n=>{if(!modules[n])throw Error(n);return modules[n];}});
 return {post:input=>exports.POST({input},{params:{id:'1'}}),get:()=>exports.GET({url:'https://studio.test/api/projects/1/github'},{params:{id:'1'}}),files:()=>files,calls,head};
}
const confirmation=r=>({remoteSha:r.remoteSha,localDigest:r.localDigest,baseSha:r.baseSha,linkedBranch:r.linkedBranch});
test('Git status detects a remote commit even with no description',async()=>{
 const f=fixture(),r=await f.get();assert.equal(r.status,200);assert.equal(r.body.hasUpdates,true);assert.equal(r.body.commits[0].message,'');assert.equal(r.body.commits[0].author,'Author');assert.equal(r.body.branches[0].name,'main');
});
test('review then pull applies additions and deletions, retaining independent local edits',async()=>{
 const keep=file('keep.txt','base'),f=fixture({base:[keep,file('remove.txt','old')],local:[file('keep.txt','local'),file('remove.txt','old')],remote:[keep,file('added.txt','remote')]});
 const r=await f.post({action:'review'});assert.equal(r.status,200);assert.equal(r.body.incoming.length,2);
 const pulled=await f.post({action:'pull',...confirmation(r.body)});assert.equal(pulled.status,200);assert.deepEqual(f.files().map(f=>[f.path,f.content]),[['added.txt','remote'],['keep.txt','local']]);assert.ok(f.calls.some(c=>c[0]==='COMMIT'));
});
test('conflicting edits and stale comparison leave files untouched',async()=>{
 const local=[file('a.txt','local')],f=fixture({base:[file('a.txt','base')],local,remote:[file('a.txt','remote')]});
 const r=await f.post({action:'review'});assert.equal((await f.post({action:'pull',...confirmation(r.body)})).status,409);assert.deepEqual(f.files(),local);
 assert.equal((await f.post({action:'pull',...confirmation(r.body),localDigest:'stale'})).status,400);assert.equal(f.calls.some(c=>c[0].startsWith('DELETE FROM')),false);
});
test('replacement requires confirmation and restores local edits even at the same remote commit',async()=>{
 const base=[file('a.txt','base')],f=fixture({base,local:[file('a.txt','local'),file('extra.txt','local')],remote:base,sameHead:true});
 const r=await f.post({action:'review',mode:'replace'});
 assert.equal((await f.post({action:'pull',mode:'replace',...confirmation(r.body)})).status,400);
 const pulled=await f.post({action:'pull',mode:'replace',confirmReplace:true,...confirmation(r.body)});assert.equal(pulled.status,200);assert.deepEqual(f.files(),base);
});
test('push publishes local changes and deletions without force and rejects bypassing comparison',async()=>{
 const f=fixture({base:[file('gone.txt','gone')],local:[file('new.txt','new')],sameHead:true});
 assert.equal((await f.post({action:'push',initialCreation:true,message:'Changes'})).status,400);
 const r=await f.post({action:'review'});const pushed=await f.post({action:'push',message:'Changes',...confirmation(r.body)});assert.equal(pushed.status,200);
 const tree=f.calls.find(c=>c[0].endsWith('/git/trees'))[1].tree;assert.ok(tree.some(f=>f.path==='gone.txt'&&f.sha===null));assert.ok(tree.some(f=>f.path==='new.txt'&&f.sha==='blob'));
 const update=f.calls.find(c=>c[0].includes('/git/refs/'));assert.equal(update[1].force,false);assert.equal(update[2],'PATCH');
});
test('a large repository pushes only its modified files',async()=>{
 const base=Array.from({length:600},(_,i)=>file(`file-${i}.txt`,'same')),local=base.map((f,i)=>i===0?{...f,content:'updated'}:f);
 const f=fixture({base,local,sameHead:true}),review=(await f.post({action:'review'})).body;
 const pushed=await f.post({action:'push',message:'Update one file',...confirmation(review)});assert.equal(pushed.status,200);assert.equal(f.calls.filter(c=>c[0].endsWith('/git/blobs')).length,1);
});

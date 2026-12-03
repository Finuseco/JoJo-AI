const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),Module=require('node:module');
function load(path,mocks={}){const filename=require('node:path').resolve(path),m=new Module(filename,module);m.filename=filename;m.paths=module.paths;const orig=m.require.bind(m);m.require=n=>Object.hasOwn(mocks,n)?mocks[n]:orig(n);m._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText,filename);return m.exports;}
const files=load('src/lib/project-files.ts');
const parser=load('src/lib/assistant-command.ts',{'./project-files':files});
test('assistant commands reject shell escape, force push, traversal and recursive deletion',()=>{
 for(const text of ['git push --force','git reset --hard','rm -rf /','rm ../secret','rm a; npm test','npm install && curl evil','npm run $(id)','image crop a.png 0 0 0 10'])assert.throws(()=>parser.assistantCommand(text));
 assert.equal(parser.assistantCommand('git pull').kind,'git-pull');assert.equal(parser.assistantCommand('git push Update home page').message,'Update home page');assert.equal(parser.assistantCommand('rm public/old.png').path,'public/old.png');assert.equal(parser.assistantCommand('npm test').kind,'terminal');assert.equal(parser.assistantCommand('image crop public/logo.png 0 0 32 32').width,32);
});
test('tool execution requires preparation, confirmation and a single atomic claim',async()=>{
 let row={id:'a'.repeat(8)+'-aaaa-aaaa-aaaa-'+'a'.repeat(12),command:'npm test',status:'pending'},calls=0;
 const route=load('src/app/api/projects/[id]/tools/route.ts',{'@/lib/db':{db:{query:async(sql,args)=>{
 if(sql.startsWith('SELECT')){assert.match(sql,/project_id=\$2 AND user_id=\$3/);return {rows:args[1]===7&&args[2]===1?[row]:[]};}
 if(sql.includes("SET status='running'")){if(row.status!=='prepared')return {rowCount:0,rows:[]};row={...row,status:'running'};return {rowCount:1,rows:[{id:row.id}]};}
 if(sql.includes("SET status='complete'")){row={...row,status:'complete'};return {rowCount:1};}return {rowCount:1};
 }}},'@/lib/project-access':{requireProject:async()=>({user:{id:1}})},'@/lib/http-limits':{sameOrigin:()=>{},limitedBody:async r=>Buffer.from(await r.text())},'@/lib/assistant-command':parser,'@/lib/workspace-files':{},'../github/route':{POST:async()=>{throw Error('unexpected GitHub call');}},'../runtime/route':{POST:async()=>{calls++;return Response.json({jobId:'test-job',status:'queued'});}}});
 const request=(body,project=7)=>route.POST(new Request('https://studio.invalid/api/projects/'+project+'/tools',{method:'POST',body:JSON.stringify({id:row.id,action:'execute',...body})}),{params:{id:String(project)}});
 assert.equal((await request({confirm:true})).status,400);row.status='prepared';assert.equal((await request({confirm:false})).status,400);assert.equal((await request({confirm:true},8)).status,400);
 assert.equal((await request({confirm:true})).status,200);assert.equal(calls,1);assert.equal((await request({confirm:true})).status,400);assert.equal(calls,1);
});

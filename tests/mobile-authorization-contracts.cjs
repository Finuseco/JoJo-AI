const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),crypto=require('node:crypto');
const compile=file=>ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
test('mobile authorization is bound to PKCE and redeemed once',async()=>{
 const code='A'.repeat(43),verifier='B'.repeat(64),challenge=crypto.createHash('sha256').update(verifier).digest('base64url');let available=true,sessions=0;const exports={};
 const client={release(){},async query(sql,args){if(sql.startsWith('DELETE')){if(available&&args[0]===crypto.createHash('sha256').update(code).digest('hex')&&args[1]===challenge){available=false;return {rows:[{user_id:7}]};}return {rows:[]};}if(sql.startsWith('INSERT')){sessions++;assert.equal(args[1],7);assert.match(args[0],/^[a-f0-9]{64}$/);}return {rows:[]};}};
 vm.runInNewContext(compile('src/app/api/v1/mobile/exchange/route.ts'),{exports,Response,JSON,require:n=>n==='node:crypto'?crypto:n==='@/lib/db'?{db:{getConnection:async()=>client}}:{limitedBody:async r=>Buffer.from(await r.text())}});
 const request=v=>new Request('https://ai.cashpay-all.com/api/v1/mobile/exchange',{method:'POST',body:JSON.stringify({code,verifier:v})});
 assert.equal((await exports.POST(request('C'.repeat(64)))).status,400);assert.equal(sessions,0);assert.equal(available,true);
 const result=await exports.POST(request(verifier));assert.equal(result.status,200);assert.match((await result.json()).token,/^jojo_mobile_/);assert.equal(result.headers.get('cache-control'),'no-store');assert.equal(sessions,1);
 assert.equal((await exports.POST(request(verifier))).status,400);assert.equal(sessions,1);
});
test('configured provider keys work with default models and Google aliases',()=>{const exports={};vm.runInNewContext(compile('src/lib/ai-providers.ts'),{exports,process:{env:{GOOGLE_GENERATIVE_AI_API_KEY:' key ',OPENAI_API_KEY:'key'}}});const providers=exports.aiProviders();assert.equal(providers[0].configured,true);assert.equal(providers[0].model,'gpt-4.1');assert.equal(providers[1].configured,true);assert.equal(providers[1].keyEnv,'GOOGLE_GENERATIVE_AI_API_KEY');assert.equal(providers[1].model,'gemini-2.5-flash');assert.ok(!JSON.stringify(providers).includes(' key '));});

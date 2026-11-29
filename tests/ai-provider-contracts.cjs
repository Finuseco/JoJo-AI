const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {providerCoding}=require('../src/lib/provider-coding.ts');
const input=[{role:'user',content:[{type:'input_text',text:'Make a page'},{type:'input_image',image_url:'data:image/png;base64,YWJj'}]}];
test('Gemini sends real generateContent shape and rejects truncated response',async()=>{
 const saved=global.fetch;try{global.fetch=async(url,options)=>{assert.match(url,/generativelanguage.googleapis.com\/v1beta\/models\/configured-pro:generateContent$/);assert.equal(options.headers['x-goog-api-key'],'test');assert.equal(options.redirect,'error');const payload=JSON.parse(options.body);assert.equal(payload.contents[0].parts[1].inlineData.mimeType,'image/png');assert.equal(payload.systemInstruction.parts[0].text,'system');return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'private reasoning'},{text:'{"message":"ok","files":[]}'}]}}]});};
 assert.equal(await providerCoding('gemini','system',input,{apiKey:'test',model:'configured-pro'}),'{"message":"ok","files":[]}');
 global.fetch=async()=>Response.json({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'partial'}]}}]});await assert.rejects(providerCoding('gemini','system',input,{apiKey:'test',model:'configured-pro'}),/incomplète/);
 }finally{global.fetch=saved;}
});
test('Claude uses Messages API with system and attachments; provider errors do not leak bodies or retry another account',async()=>{
 const saved=global.fetch;let calls=0;try{global.fetch=async(url,options)=>{calls++;assert.equal(url,'https://api.anthropic.com/v1/messages');assert.equal(options.headers['x-api-key'],'test');const body=JSON.parse(options.body);assert.equal(body.system,'system');assert.equal(body.messages[0].content[1].source.type,'base64');return Response.json({stop_reason:'end_turn',content:[{type:'text',text:'{"message":"ok","files":[]}'}]});};
 assert.match(await providerCoding('claude','system',input,{apiKey:'test',model:'configured'}),/ok/);assert.equal(calls,1);
 global.fetch=async()=>{calls++;return Response.json({error:{message:'SECRET_VALUE'}},{status:401});};await assert.rejects(providerCoding('claude','system',input,{apiKey:'test',model:'configured'}),e=>/refusé/.test(e.message)&&!e.message.includes('SECRET_VALUE'));assert.equal(calls,2);
 }finally{global.fetch=saved;}
});
function settingsModule(){const exports={},env={OPENAI_API_KEY:'platform-openai',OPENAI_CODEX_MODEL:'model-openai',GEMINI_API_KEY:'platform-gemini',GEMINI_MODEL:'model-gemini'};let queries=0;const config=[{id:'codex',models:['model-openai'],model:'model-openai',configured:true,keyEnv:'OPENAI_API_KEY'},{id:'gemini',models:['model-gemini'],model:'model-gemini',configured:true,keyEnv:'GEMINI_API_KEY'}];
 const code=ts.transpileModule(fs.readFileSync('src/lib/ai-settings.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{exports,process:{env},require(name){if(name==='./db')return {db:{query:async(sql,args)=>{queries++;assert.equal(args[0],7);return {rows:args[1]==='gemini'?[]:[{key_ciphertext:'encrypted'}]};}}};if(name==='./secret-box')return {unseal:v=>{assert.equal(v,'encrypted');return 'personal-openai';}};if(name==='./ai-providers')return {aiProviders:()=>config,selectProvider:v=>v||'codex'};throw Error(name);}});return {...exports,queries:()=>queries};}
test('billing source is explicit; own key bypasses credit reservation and never falls back to platform key',async()=>{
 const m=settingsModule();const shared=await m.codingSettings(7,'codex','shared','model-openai');assert.equal(shared.ownKey,false);assert.equal(shared.apiKey,'platform-openai');assert.equal(m.queries(),0);
 const own=await m.codingSettings(7,'codex','own','model-openai');assert.equal(own.ownKey,true);assert.equal(own.apiKey,'personal-openai');
 await assert.rejects(m.codingSettings(7,'gemini','own','model-gemini'),/clé personnelle/);
 await assert.rejects(m.codingSettings(7,'codex','shared','unapproved-model'),/Modèle/);
 const exposed=JSON.stringify(await m.aiAvailability(7));assert.ok(!exposed.includes('personal-openai'));assert.ok(!exposed.includes('platform-openai'));assert.ok(!exposed.includes('encrypted'));
});

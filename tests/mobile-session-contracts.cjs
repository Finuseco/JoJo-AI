const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const ts=require('typescript');const Module=require('node:module');const {createHash}=require('node:crypto');
function load(path,mocks){const filename=require('node:path').resolve(path),mod=new Module(filename,module);mod.filename=filename;mod.paths=module.paths;const original=mod.require.bind(mod);mod.require=name=>Object.hasOwn(mocks,name)?mocks[name]:original(name);mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText,filename);return mod.exports;}
test('mobile bearer authenticates only its hashed, non-expired account; invalid bearer cannot fall back to cookies',async()=>{
 let authorization='Bearer jojo_mobile_'+'a'.repeat(64),found=true,queries=0;
 const auth=load('src/lib/auth.ts',{'next/headers':{headers:()=>new Headers({authorization}),cookies:()=>({get:()=>({value:'valid-cookie'})})},'./jwt':{verifyToken:()=>({id:99})},'./db':{db:{query:async(sql,args)=>{queries++;assert.match(sql,/s.expires_at>now\(\)/);assert.match(sql,/u.id=s.user_id/);assert.equal(args[0],createHash('sha256').update(authorization.slice(7)).digest('hex'));return {rows:found?[{id:7}]:[]};}}}});
 assert.equal((await auth.studioSession()).user.id,7);found=false;assert.equal((await auth.studioSession()).success,false);authorization='Bearer invalid';assert.equal((await auth.studioSession()).success,false);assert.equal(queries,2);
});
test('native writes require bearer syntax without browser Origin; browser same-origin protection remains',()=>{
 const before=process.env.STUDIO_PUBLIC_ORIGIN;process.env.STUDIO_PUBLIC_ORIGIN='https://ai.cashpay-all.com';
 try{const {sameOrigin}=load('src/lib/http-limits.ts',{});const request=headers=>new Request('https://ai.cashpay-all.com/api/v1/projects',{headers});
 assert.doesNotThrow(()=>sameOrigin(request({authorization:'Bearer jojo_mobile_'+'a'.repeat(64)})));
 assert.throws(()=>sameOrigin(request({})));assert.throws(()=>sameOrigin(request({authorization:'Bearer jojo_mobile_'+'a'.repeat(64),origin:'https://evil.invalid'})));
 assert.doesNotThrow(()=>sameOrigin(request({origin:'https://ai.cashpay-all.com'})));
 }finally{if(before===undefined)delete process.env.STUDIO_PUBLIC_ORIGIN;else process.env.STUDIO_PUBLIC_ORIGIN=before;}
});

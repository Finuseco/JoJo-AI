export type AiProvider='codex'|'gemini'|'claude';
export type AiBilling='shared'|'own';
export function selectProvider(value?:string):AiProvider {
 if(value&&!['codex','gemini','claude'].includes(value))throw Error('Fournisseur IA non pris en charge.');
 return (value||'codex') as AiProvider;
}
export function aiProviders(){return ([['codex','OpenAI','OPENAI_API_KEY','OPENAI_CODEX_MODEL','OPENAI_CODEX_MODELS'],['gemini','Google Gemini','GEMINI_API_KEY','GEMINI_MODEL','GEMINI_MODELS'],['claude','Anthropic Claude','ANTHROPIC_API_KEY','ANTHROPIC_MODEL','ANTHROPIC_MODELS']] as const).map(([id,label,key,model,list])=>{
 const models=[...new Set([process.env[model],...(process.env[list]||'').split(',')].map(x=>x?.trim()).filter((x):x is string=>Boolean(x)&&/^[A-Za-z0-9_.:-]{1,150}$/.test(x!)))];
 return {id,label,models,model:models[0]||null,configured:Boolean(process.env[key]&&models.length),keyEnv:key};
 });}

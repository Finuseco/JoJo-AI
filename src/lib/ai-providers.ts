export type AiProvider='codex'|'gemini'|'claude';
export type AiBilling='shared'|'own';
export function selectProvider(value?:string):AiProvider {
 if(value&&!['codex','gemini','claude'].includes(value))throw Error('Fournisseur IA non pris en charge.');
 return (value||'codex') as AiProvider;
}
export function aiProviders(){
 const definitions=[
  {id:'codex' as const,label:'OpenAI',keys:['OPENAI_API_KEY'],modelKeys:['OPENAI_CODEX_MODEL','OPENAI_MODEL','CODEX_MODEL'],lists:['OPENAI_CODEX_MODELS','OPENAI_MODELS'],fallback:'gpt-4.1'},
  {id:'gemini' as const,label:'Google Gemini',keys:['GEMINI_API_KEY','GOOGLE_GENERATIVE_AI_API_KEY','GOOGLE_AI_API_KEY','GOOGLE_API_KEY'],modelKeys:['GEMINI_MODEL','GOOGLE_AI_MODEL'],lists:['GEMINI_MODELS'],fallback:'gemini-2.5-flash'},
  {id:'claude' as const,label:'Anthropic Claude',keys:['ANTHROPIC_API_KEY'],modelKeys:['ANTHROPIC_MODEL','CLAUDE_MODEL'],lists:['ANTHROPIC_MODELS'],fallback:'claude-sonnet-4-5'},
 ];
 return definitions.map(p=>{
  const keyEnv=p.keys.find(k=>process.env[k]?.trim())||p.keys[0];
  const supplied=[...p.modelKeys.map(k=>process.env[k]),...p.lists.flatMap(k=>(process.env[k]||'').split(','))].map(x=>x?.trim().replace(/^models\//,'')).filter((x):x is string=>Boolean(x)&&/^[A-Za-z0-9_.:-]{1,150}$/.test(x!));
  const models=[...new Set(supplied.length?supplied:[p.fallback])];
  return {id:p.id,label:p.label,models,model:models[0],configured:Boolean(process.env[keyEnv]?.trim()),keyEnv};
 });
}

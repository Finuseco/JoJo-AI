import {db} from './db';
import {unseal} from './secret-box';
import {aiProviders,selectProvider,AiBilling} from './ai-providers';
export async function personalAiKey(userId:number,provider:string){
 try{if(provider==='codex')return (await db.query('SELECT key_ciphertext FROM jojo_ai_openai_accounts WHERE user_id=$1',[userId])).rows[0];
 return (await db.query('SELECT key_ciphertext FROM jojo_ai_provider_accounts WHERE user_id=$1 AND provider=$2',[userId,provider])).rows[0];}catch(e:any){if(e.code==='42P01')return null;throw e;}
}
export async function aiAvailability(userId:number){return Promise.all(aiProviders().map(async p=>{const own=Boolean(await personalAiKey(userId,p.id));const {keyEnv,...publicInfo}=p;return {...publicInfo,ownKey:own,sharedConfigured:p.configured,configured:Boolean(p.models.length&&(own||p.configured))};}));}
export async function codingSettings(userId:number,value?:string,billing?:AiBilling,requestedModel?:string){
 const provider=selectProvider(value),config=aiProviders().find(p=>p.id===provider)!;
 if(billing!==undefined&&!['own','shared'].includes(billing))throw Error('Mode de facturation invalide.');
 const model=requestedModel||config.model;if(!model||!config.models.includes(model))throw Error('Modèle non configuré pour ce fournisseur.');
 const account=billing==='shared'?null:await personalAiKey(userId,provider);
 const ownKey=billing==='own'||(billing===undefined&&Boolean(account));
 if(ownKey&&!account)throw Error('Ajoutez votre clé personnelle pour ce fournisseur ou choisissez les crédits JoJo AI.');
 const apiKey=ownKey?unseal(account.key_ciphertext):process.env[config.keyEnv]?.trim();
 if(!apiKey)throw Error('Le fournisseur partagé n’est pas configuré. Utilisez votre clé personnelle ou un autre fournisseur.');
 return {provider,apiKey,model,ownKey};
}

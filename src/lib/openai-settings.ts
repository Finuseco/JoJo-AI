import {db} from './db';
import {aiProviders} from './ai-providers';
import {unseal} from './secret-box';
export async function openaiSettings(userId:number){
 let account:any;try{account=(await db.query('SELECT key_ciphertext FROM jojo_ai_openai_accounts WHERE user_id=$1',[userId])).rows[0];}catch(e:any){if(e.code!=='42P01')throw e;}
 const apiKey=account?unseal(account.key_ciphertext):process.env.OPENAI_API_KEY;
 if(!apiKey)throw Error('Ajoutez votre clé API OpenAI ou demandez l’activation du compte partagé JoJo AI.');
 return {apiKey,model:aiProviders().find(p=>p.id==='codex')?.model,ownKey:Boolean(account)};
}

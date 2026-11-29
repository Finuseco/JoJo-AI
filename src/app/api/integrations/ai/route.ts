import {NextResponse} from 'next/server';
import {requireUser} from '@/lib/auth';
import {db} from '@/lib/db';
import {seal} from '@/lib/secret-box';
import {selectProvider} from '@/lib/ai-providers';
import {aiAvailability} from '@/lib/ai-settings';
import {sameOrigin,limitedBody} from '@/lib/http-limits';
export const dynamic='force-dynamic';
export async function GET(){try{const user=await requireUser();return NextResponse.json({providers:await aiAvailability(user.id)},{headers:{'Cache-Control':'private,no-store'}});}catch{return NextResponse.json({error:'Configuration IA indisponible. Vérifiez votre session.'},{status:400});}}
export async function POST(request:Request){try{
 sameOrigin(request);const user=await requireUser(),input=JSON.parse((await limitedBody(request,3000)).toString()),provider=selectProvider(input.provider);
 const table=provider==='codex'?'jojo_ai_openai_accounts':'jojo_ai_provider_accounts';
 if(input.action==='remove'){await db.query(`DELETE FROM ${table} WHERE user_id=$1${provider==='codex'?'':' AND provider=$2'}`,provider==='codex'?[user.id]:[user.id,provider]);return NextResponse.json({success:true});}
 if(input.action!=='save'||typeof input.apiKey!=='string'||! /^[A-Za-z0-9_\-]{16,1000}$/.test(input.apiKey))throw Error('Format de clé invalide.');
 const ciphertext=seal(input.apiKey);
 if(provider==='codex')await db.query('INSERT INTO jojo_ai_openai_accounts(user_id,key_ciphertext) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET key_ciphertext=EXCLUDED.key_ciphertext,updated_at=now()',[user.id,ciphertext]);
 else await db.query('INSERT INTO jojo_ai_provider_accounts(user_id,provider,key_ciphertext) VALUES($1,$2,$3) ON CONFLICT(user_id,provider) DO UPDATE SET key_ciphertext=EXCLUDED.key_ciphertext,updated_at=now()',[user.id,provider,ciphertext]);
 return NextResponse.json({success:true});
}catch(e:any){return NextResponse.json({error:e.code==='42P01'?'Appliquez la migration 20261129_ai_providers.sql pour enregistrer ces clés.':'Enregistrement refusé. Vérifiez la session, le format de la clé et la configuration du chiffrement.'},{status:400});}}

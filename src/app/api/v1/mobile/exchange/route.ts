import {createHash,randomBytes} from 'node:crypto';
import {db} from '@/lib/db';
import {limitedBody} from '@/lib/http-limits';
export const dynamic='force-dynamic';
export async function POST(r:Request){let client;try{const {code,verifier}=JSON.parse((await limitedBody(r,2048)).toString());if(typeof code!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(code)||typeof verifier!=='string'||! /^[A-Za-z0-9._~-]{43,128}$/.test(verifier))throw Error();
 client=await db.getConnection();await client.query('BEGIN');const row=(await client.query('DELETE FROM jojo_ai_mobile_codes WHERE code_hash=$1 AND challenge=$2 AND expires_at>now() RETURNING user_id',[createHash('sha256').update(code).digest('hex'),createHash('sha256').update(verifier).digest('base64url')])).rows[0];if(!row)throw Error();
 const token='jojo_mobile_'+randomBytes(32).toString('hex');await client.query("INSERT INTO jojo_ai_mobile_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '30 days')",[createHash('sha256').update(token).digest('hex'),row.user_id]);await client.query('COMMIT');return Response.json({token},{headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}catch{if(client)await client.query('ROLLBACK');return Response.json({error:'Connexion expirée ou invalide. Relancez la connexion depuis l’application.'},{status:400,headers:{'Cache-Control':'no-store'}});}finally{client?.release();}}

import {randomBytes,createHash} from 'node:crypto';
import {requireUser} from '@/lib/auth';
import {db} from '@/lib/db';
import {sameOrigin} from '@/lib/http-limits';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private,no-store'};
export async function POST(r:Request){try{
 sameOrigin(r);
 // Only the signed-in browser may mint a mobile credential.
 if(r.headers.has('authorization'))return Response.json({error:'Use your signed-in browser.'},{status:403,headers});
 const user=await requireUser(),token='jojo_mobile_'+randomBytes(32).toString('hex');
 await db.query('DELETE FROM jojo_ai_mobile_sessions WHERE user_id=$1 AND expires_at<now()',[user.id]);
 await db.query("INSERT INTO jojo_ai_mobile_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '30 days')",[createHash('sha256').update(token).digest('hex'),user.id]);
 return Response.json({token,expiresInDays:30},{headers});
}catch{return Response.json({error:'Connexion requise ou migration mobile manquante.'},{status:400,headers});}}
export async function DELETE(r:Request){try{sameOrigin(r);const user=await requireUser();const token=r.headers.get('authorization')?.slice(7);
 if(token)await db.query('DELETE FROM jojo_ai_mobile_sessions WHERE user_id=$1 AND token_hash=$2',[user.id,createHash('sha256').update(token).digest('hex')]);
 else await db.query('DELETE FROM jojo_ai_mobile_sessions WHERE user_id=$1',[user.id]);
 return Response.json({success:true},{headers});
}catch{return Response.json({error:'Accès refusé.'},{status:403,headers});}}

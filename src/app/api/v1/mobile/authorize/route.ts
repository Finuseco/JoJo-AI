import {cookies} from 'next/headers';
import {NextResponse} from 'next/server';
import {randomBytes,createHash} from 'node:crypto';
import {requireUser} from '@/lib/auth';
import {limitedBody} from '@/lib/http-limits';
import {verifyMobileConsent,mobileConsentCookieName} from '@/lib/mobile-consent';
import {db} from '@/lib/db';
export const dynamic='force-dynamic';
const name='jojo_mobile_authorization';
export async function GET(r:Request){const url=new URL(r.url),challenge=url.searchParams.get('challenge'),provider=url.searchParams.get('provider')||'cashpay';
 if(!challenge||! /^[A-Za-z0-9_-]{43}$/.test(challenge)||!['cashpay','google','github','facebook'].includes(provider))return Response.json({error:'Demande de connexion invalide.'},{status:400});
 const result=NextResponse.redirect(new URL('/api/auth/developer/start?returnTo=/mobile/authorize&provider='+provider,process.env.STUDIO_PUBLIC_ORIGIN||url.origin));
 result.cookies.set(name,challenge,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:900});result.cookies.set(mobileConsentCookieName,randomBytes(32).toString('hex'),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:900});return result;
}
export async function POST(r:Request){try{const form=new URLSearchParams((await limitedBody(r,4096)).toString());verifyMobileConsent(r,form.get('csrf'),cookies().get(mobileConsentCookieName)?.value);const user=await requireUser(),challenge=cookies().get(name)?.value;
 if(!challenge||! /^[A-Za-z0-9_-]{43}$/.test(challenge))throw Error('Connexion expirée. Relancez-la dans l’application.');
 const code=randomBytes(32).toString('base64url');await db.query('DELETE FROM jojo_ai_mobile_codes WHERE expires_at<now()');await db.query("INSERT INTO jojo_ai_mobile_codes(code_hash,user_id,challenge,expires_at) VALUES($1,$2,$3,now()+interval '90 seconds')",[createHash('sha256').update(code).digest('hex'),user.id,challenge]);
 cookies().delete(name);cookies().delete(mobileConsentCookieName);return NextResponse.redirect('jojoai://auth?code='+code,{status:303,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}catch(e:any){return NextResponse.redirect(new URL('/mobile/authorize?error='+encodeURIComponent(e.code==='42P01'?'La connexion mobile doit être activée sur le serveur.':/^(Connexion expirée|Origine de la requête refusée|Authentification requise)/.test(e.message||'')?e.message:'Connexion indisponible. Réessayez depuis l’application.'),process.env.STUDIO_PUBLIC_ORIGIN?.trim()||'https://ai.cashpay-all.com'),303);}}

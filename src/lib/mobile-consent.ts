import {timingSafeEqual} from 'node:crypto';
export const mobileConsentCookieName=process.env.NODE_ENV==='production'?'__Host-jojo_mobile_consent':'jojo_mobile_consent';
export function verifyMobileConsent(request:Request,submitted:unknown,cookie?:string){
 if(typeof submitted!=='string'||!cookie||!/^[a-f0-9]{64}$/.test(submitted)||!/^[a-f0-9]{64}$/.test(cookie)||!timingSafeEqual(Buffer.from(submitted),Buffer.from(cookie)))throw Error('Connexion expirée. Relancez la connexion depuis l’application.');
 const origin=request.headers.get('origin');
 const expected=new URL(process.env.STUDIO_PUBLIC_ORIGIN?.trim()||'https://ai.cashpay-all.com').origin;
 if(request.headers.get('sec-fetch-site')==='cross-site'||(origin&&origin!=='null'&&origin!==expected))throw Error('Origine de la requête refusée.');
}

import {requireUser} from '@/lib/auth';
import {aiAvailability,personalAiKey} from '@/lib/ai-settings';
export const dynamic='force-dynamic';
export async function GET(){try{const user=await requireUser(),own=Boolean(await personalAiKey(user.id,'codex')),model=process.env.OPENAI_IMAGE_MODEL;
 return Response.json({providers:await aiAvailability(user.id),images:{available:Boolean(model&&(own||process.env.OPENAI_API_KEY)),ownKey:own,sharedConfigured:Boolean(model&&process.env.OPENAI_API_KEY)},video:{available:false,reason:'La génération vidéo n’est pas encore raccordée.'},audio:{available:false,reason:'La génération audio n’est pas encore raccordée.'},subscriptions:{available:false,reason:'Les abonnements mobiles ne sont pas encore raccordés à la facturation.'}},{headers:{'Cache-Control':'private,no-store'}});
}catch{return Response.json({error:'Session requise.'},{status:401});}}

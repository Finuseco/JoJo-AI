import {openaiCoding,CodingMessage} from './openai-coding';
import {AiProvider} from './ai-providers';
import {limitedBody} from './http-limits';
function media(part:any){const value=part.image_url||part.file_data;const match=/^data:(image\/(?:png|jpeg|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(value||'');if(!match)throw Error('Pièce jointe incompatible avec le fournisseur.');return {mimeType:match[1],data:match[2]};}
export async function providerCoding(provider:AiProvider,instructions:string,input:CodingMessage[],options:{apiKey:string;model:string;webSearch?:boolean;onProgress?:(text:string)=>Promise<void>}){
 if(provider==='codex')return openaiCoding(instructions,input,options);
 if(!['gemini','claude'].includes(provider))throw Error('Fournisseur inconnu.');
 let url:string,body:any,headers:Record<string,string>={'Content-Type':'application/json'};
 if(provider==='gemini'){
  url=`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`;headers['x-goog-api-key']=options.apiKey;
  body={systemInstruction:{parts:[{text:instructions}]},contents:input.map(m=>({role:m.role==='assistant'?'model':'user',parts:m.content.map(p=>typeof p.text==='string'?{text:p.text}:{inlineData:media(p)})})),generationConfig:{responseMimeType:'application/json',maxOutputTokens:16384}};
 }else{
  url='https://api.anthropic.com/v1/messages';headers['x-api-key']=options.apiKey;headers['anthropic-version']='2023-06-01';
  body={model:options.model,max_tokens:8192,system:instructions,messages:input.map(m=>({role:m.role,content:m.content.map(p=>{if(typeof p.text==='string')return {type:'text',text:p.text};const asset=media(p);return {type:asset.mimeType==='application/pdf'?'document':'image',source:{type:'base64',media_type:asset.mimeType,data:asset.data}};})}))};
 }
 const response=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(150000)});
 if(!response.ok)throw Error(response.status===429?'Quota du fournisseur atteint.':response.status===401||response.status===403?'Clé ou accès au fournisseur refusé.':'Génération refusée par le fournisseur. Vérifiez le modèle et les pièces jointes.');
 const data=JSON.parse((await limitedBody(response,4*1024*1024)).toString('utf8'));let text:string;
 if(provider==='gemini'){const candidate=data.candidates?.[0];if(data.promptFeedback?.blockReason||candidate?.finishReason!=='STOP')throw Error('Réponse Gemini bloquée ou incomplète.');text=(candidate.content?.parts||[]).filter((p:any)=>!p.thought&&typeof p.text==='string').map((p:any)=>p.text).join('');}
 else{if(data.stop_reason!=='end_turn')throw Error('Réponse Claude bloquée ou incomplète.');text=(data.content||[]).filter((p:any)=>p.type==='text').map((p:any)=>p.text).join('');}
 if(!text||text.length>2*1024*1024)throw Error('Réponse IA vide ou trop volumineuse.');await options.onProgress?.(text);return text;
}

'use client';
import {useState} from 'react';
export function isImageFile(path:string){return /\.(png|jpe?g|webp|gif|svg|ico|avif)$/i.test(path);}
export function ImageFilePreview({file}:{file:{id:string;content:string;encoding?:string}}){
 const [zoom,setZoom]=useState(1),[error,setError]=useState(false);
 const ext=file.id.split('.').pop()!.toLowerCase(),mime=({jpg:'image/jpeg',jpeg:'image/jpeg',svg:'image/svg+xml',ico:'image/x-icon'} as Record<string,string>)[ext]||'image/'+ext;
 const src=`data:${mime}${file.encoding==='base64'?';base64,':';charset=utf-8,'}${file.encoding==='base64'?file.content:encodeURIComponent(file.content)}`;
 return <section className="flex h-full flex-col"><div className="flex flex-wrap items-center gap-3 border-b border-white/10 p-3 text-xs"><button onClick={()=>setZoom(z=>Math.max(.25,z-.25))} aria-label="Réduire l’image">−</button><button onClick={()=>setZoom(1)}>100 %</button><button onClick={()=>setZoom(z=>Math.min(4,z+.25))} aria-label="Agrandir l’image">+</button><span>{Math.round(zoom*100)} %</span><a href={src} download={file.id.split('/').pop()} className="text-violet-300 underline">Télécharger l’image</a><span className="text-zinc-400">Aperçu image · lecture seule</span></div><div className="flex-1 overflow-auto bg-[#24212b] p-4">{error?<p role="alert">Image illisible ou format non pris en charge par le navigateur.</p>:<img src={src} alt={file.id} onError={()=>setError(true)} className="mx-auto block" style={{maxWidth:'none',width:`${zoom*100}%`,objectFit:'contain'}}/>}</div></section>;
}

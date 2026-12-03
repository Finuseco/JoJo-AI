"use client";
import {useState} from 'react';
export default function MobileAccess(){const [token,setToken]=useState(''),[error,setError]=useState('');
 async function action(method:string){setError('');try{const r=await fetch('/api/v1/mobile/session',{method});const d=await r.json();if(!r.ok)throw Error(d.error);setToken(d.token||'');}catch(e:any){setError(e.message);}}
 return <main className="mx-auto max-w-xl space-y-6 p-8"><h1 className="text-2xl font-bold">Connecter JoJo AI Mobile</h1><p>Connectez-vous au même compte que sur le web. Créez ensuite un accès personnel, copiez-le dans votre application mobile. Cet accès expire après 30 jours. Ne le partagez pas.</p><a href="/api/auth/developer/start">Se connecter</a><div><button onClick={()=>action('POST')}>Créer un accès mobile</button></div>{token&&<textarea readOnly aria-label="Accès mobile personnel" className="w-full p-3 text-black" value={token}/>}<button onClick={()=>action('DELETE')}>Révoquer tous mes accès mobiles</button>{error&&<p role="alert">{error}</p>}</main>;
}

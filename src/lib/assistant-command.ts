import {parseCommand} from '../../server/runtime/commands.cjs';
import {editablePath} from './project-files';
export function assistantCommand(command:string){
 if(typeof command!=='string'||command.length>1000||/[\r\n;&|`$<>\\]/.test(command))throw Error('Commande non autorisée.');
 const text=command.trim();
 if(text==='git status')return {kind:'git-review' as const};
 if(text==='git pull')return {kind:'git-pull' as const};
 if(text.startsWith('git push ')){const message=text.slice(9).trim();if(!message||message.startsWith('-')||message.length>500)throw Error('Description du commit requise.');return {kind:'git-push' as const,message};}
 if(text.startsWith('rm ')){const path=editablePath(text.slice(3));if(/[\s*?]/.test(path)||path.startsWith('-'))throw Error('Un seul chemin exact est accepté.');return {kind:'delete' as const,path};}
 const crop=/^image crop (\S+) (\d+) (\d+) (\d+) (\d+)$/.exec(text);
 if(crop){const path=editablePath(crop[1]);if(!path.endsWith('.png'))throw Error('Le recadrage accepte les PNG.');const [x,y,width,height]=crop.slice(2).map(Number);if(!width||!height||[x,y,width,height].some(n=>!Number.isSafeInteger(n)||n>4096))throw Error('Dimensions invalides.');return {kind:'crop' as const,path,x,y,width,height};}
 parseCommand(text);return {kind:'terminal' as const,command:text};
}

import {randomUUID,createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {db} from '@/lib/db';
import {requireProject} from '@/lib/project-access';
import {sameOrigin,limitedBody} from '@/lib/http-limits';
import {assistantCommand} from '@/lib/assistant-command';
import {readWorkspaceFile,mutateWorkspaceFile} from '@/lib/workspace-files';
import {POST as githubPost} from '../github/route';
import {POST as runtimePost} from '../runtime/route';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private,no-store'};
export async function GET(_:Request,{params}:{params:{id:string}}){try{await requireProject(Number(params.id));const {rows}=await db.query('SELECT * FROM jojo_ai_tool_proposals WHERE project_id=$1 ORDER BY created_at DESC LIMIT 30',[params.id]);return Response.json({tools:rows},{headers});}catch(e:any){return Response.json({error:e.code==='42P01'?'Appliquez la migration des outils assistant.':'Lecture des outils refusée.'},{status:400,headers});}}
export async function POST(request:Request,{params}:{params:{id:string}}){let claimed=false,toolId='';
 try{sameOrigin(request);const projectId=Number(params.id),{user}=await requireProject(projectId,true),input=JSON.parse((await limitedBody(request,3000)).toString());
 const dispatch=async(handler:typeof githubPost,body:any)=>{const h=new Headers(request.headers);h.delete('content-length');h.set('Content-Type','application/json');const r=await handler(new Request(request.url,{method:'POST',headers:h,body:JSON.stringify(body)}),{params});const data=await r.json();if(!r.ok||data.success===false)throw Error(data.error||'Opération refusée.');return data;};
 if(input.action==='propose'){assistantCommand(input.command);const id=randomUUID();await db.query('INSERT INTO jojo_ai_tool_proposals(id,project_id,user_id,command) VALUES($1,$2,$3,$4)',[id,projectId,user.id,input.command.trim()]);return Response.json({success:true,id},{headers});}
 if(typeof input.id!=='string'||! /^[a-f0-9-]{36}$/.test(input.id))throw Error('Identifiant invalide.');toolId=input.id;
 const row=(await db.query('SELECT * FROM jojo_ai_tool_proposals WHERE id=$1 AND project_id=$2 AND user_id=$3',[toolId,projectId,user.id])).rows[0];if(!row||!['pending','prepared'].includes(row.status))throw Error('Proposition indisponible ou déjà traitée.');const command=assistantCommand(row.command);
 if(input.action==='reject'){await db.query("UPDATE jojo_ai_tool_proposals SET status='rejected',updated_at=now() WHERE id=$1 AND status IN ('pending','prepared')",[toolId]);return Response.json({success:true},{headers});}
 if(input.action==='prepare'){
  let preparation:any={command:row.command};
  if(command.kind.startsWith('git-'))preparation=await dispatch(githubPost,{action:'review',mode:'merge'});
  if(command.kind==='delete'||command.kind==='crop'){const file=await readWorkspaceFile(projectId,command.path);preparation={path:file.path,revision:file.revision,encoding:file.encoding};}
  const changed=await db.query("UPDATE jojo_ai_tool_proposals SET status='prepared',preparation=$2::jsonb,updated_at=now() WHERE id=$1 AND status IN ('pending','prepared')",[toolId,JSON.stringify(preparation)]);if(!changed.rowCount)throw Error('Proposition modifiée.');return Response.json({success:true,preparation},{headers});
 }
 if(input.action!=='execute'||input.confirm!==true||row.status!=='prepared')throw Error('Préparez puis confirmez cette commande.');
 const lock=await db.query("UPDATE jojo_ai_tool_proposals SET status='running',updated_at=now() WHERE id=$1 AND status='prepared' RETURNING id",[toolId]);if(!lock.rowCount)throw Error('Exécution déjà demandée.');claimed=true;
 let result:any;
 if(command.kind==='terminal')result={submitted:true,...await dispatch(runtimePost,{action:'command',command:command.command})};
 else if(command.kind==='git-review')result=await dispatch(githubPost,{action:'review',mode:'merge'});
 else if(command.kind==='git-pull'||command.kind==='git-push')result=await dispatch(githubPost,{...row.preparation,action:command.kind==='git-pull'?'pull':'push',mode:'merge',...(command.kind==='git-push'?{message:command.message}:{})});
 else if(command.kind==='delete')result=await mutateWorkspaceFile(projectId,'delete',{path:command.path,revision:row.preparation.revision});
 else if(command.kind==='crop'){
  const file=await readWorkspaceFile(projectId,command.path);if(file.revision!==row.preparation.revision||file.encoding!=='base64')throw Error('Image modifiée ou format invalide. Comparez à nouveau.');
  const raw=Buffer.from(file.content,'base64');if(raw.length>4*1024*1024||raw.length<24||raw.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||raw.readUInt32BE(16)>4096||raw.readUInt32BE(20)>4096)throw Error('Image trop grande ou PNG invalide.');
  const source=PNG.sync.read(raw);if(command.x+command.width>source.width||command.y+command.height>source.height)throw Error('Le cadre dépasse l’image.');
  const target=new PNG({width:command.width,height:command.height});PNG.bitblt(source,target,command.x,command.y,command.width,command.height,0,0);const content=PNG.sync.write(target).toString('base64');
  const c=await db.getConnection();try{await c.query('BEGIN');await c.query('SELECT id FROM jojo_ai_projects WHERE id=$1 FOR UPDATE',[projectId]);const total=(await c.query("SELECT COUNT(*)::int AS count,COALESCE(SUM(octet_length(content)),0) AS bytes FROM project_pending_actions WHERE project_id=$1 AND status='pending'",[projectId])).rows[0];if(total.count>=100||Number(total.bytes)+content.length>5*1024*1024)throw Error('Validez les fichiers en attente.');await c.query("INSERT INTO project_pending_actions(project_id,file_path,content,status,base_hash,file_encoding) VALUES($1,$2,$3,'pending',$4,'base64')",[projectId,command.path,content,createHash('sha256').update(file.content).digest('hex')]);await c.query('COMMIT');}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
  result={proposed:true,path:command.path,width:command.width,height:command.height,message:'Image recadrée proposée dans les modifications. Validez le fichier pour l’appliquer.'};
 }
 await db.query("UPDATE jojo_ai_tool_proposals SET status='complete',result=$2::jsonb,updated_at=now() WHERE id=$1",[toolId,JSON.stringify(result)]);
 return Response.json({success:true,result},{headers});
 }catch(e:any){if(claimed)await db.query("UPDATE jojo_ai_tool_proposals SET status='failed',result=$2::jsonb,updated_at=now() WHERE id=$1",[toolId,JSON.stringify({error:e.message})]).catch(()=>{});return Response.json({error:e.message||'Exécution impossible.'},{status:400,headers});}
}

import {resolvePreviewAsset,PreviewFile} from './preview-assets';
const origin='https://jojo-preview.invalid/';
export function previewModuleId(path:string){return origin+path;}
export function rewritePreviewImports(source:string,path:string){
 const target=(value:string)=>{if(!value.startsWith('.')&&!value.startsWith('/'))return value;const resolved=resolvePreviewAsset(path,value);return resolved?previewModuleId(resolved):value;};
 return source.replace(/(\b(?:import|export)\s+(?:[^;\n]*?\s+from\s*)?)(['"])([^'"\n]+)\2/g,(all,start,quote,value)=>start+quote+target(value)+quote)
 .replace(/(\bimport\s*\(\s*)(['"])([^'"\n]+)\2/g,(all,start,quote,value)=>start+quote+target(value)+quote);
}
export function previewNeedsBuild(files:PreviewFile[]){
 const entry=files.find(f=>f.path==='index.html')||files.find(f=>f.path==='public/index.html');
 if(!entry)return true;
 return /<script[^>]+src\s*=\s*["'][^"']+\.(?:tsx?|jsx)(?:[?#][^"']*)?["']/i.test(entry.content);
}

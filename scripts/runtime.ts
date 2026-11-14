import {cp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {stripTypeScriptTypes} from 'node:module';

// Node 22 labels type stripping experimental and has no option to silence it.
// The tools rely only on its stable "strip" mode, so keep that one notice out of
// the output (PowerShell reports any stderr line as a command error).
const emitWarning=process.emitWarning;
process.emitWarning=((warning:string|Error,...rest:unknown[])=>String(typeof warning==='string'?warning:warning.message).includes('stripTypeScriptTypes')?undefined:(emitWarning as (...args:unknown[])=>void).call(process,warning,...rest)) as typeof process.emitWarning;

export const strip=(source:string)=>stripTypeScriptTypes(source,{mode:'strip'});

/**
 * Copies the folder `input` into `output`: every .ts module becomes the same file
 * with a .js name and its types removed, declaration files are skipped and other
 * files are copied unchanged. Import specifiers already name the .js files.
 */
export async function stripTree(input:string,output:string){
  await mkdir(output,{recursive:true});
  for(const entry of await readdir(input,{withFileTypes:true})){
    const from=resolve(input,entry.name);
    if(entry.isDirectory())await stripTree(from,resolve(output,entry.name));
    else if(entry.name.endsWith('.d.ts'))continue;
    else if(entry.name.endsWith('.ts'))await writeFile(resolve(output,entry.name.replace(/\.ts$/,'.js')),strip(await readFile(from,'utf8')));
    else await cp(from,resolve(output,entry.name));
  }
}

/**
 * Writes an executable copy of src/ into `out` (an ignored folder under .openai/local).
 * Tests and the benchmark import these modules directly with Node.
 */
export async function stripSources(root:string,out:string){
  if(!out.startsWith(resolve(root,'.openai/local')+sep))throw Error('Invalid runtime output path');
  await rm(out,{recursive:true,force:true});
  await stripTree(resolve(root,'src'),resolve(out,'src'));
  await writeFile(resolve(out,'package.json'),'{"type":"module"}');
}

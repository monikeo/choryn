import type {Project,Unchecked} from './types.js';
const MAGIC=new TextEncoder().encode('CHORYN2\n');
const MAX_HEADER=5*1024*1024,MAX_MEDIA=50*1024*1024;
// Damaged or unrelated files must explain themselves instead of surfacing a raw parser error.
const parseJSON=(text:string,message:string)=>{try{return JSON.parse(text);}catch{throw new Error(message);}};
// Browsers offer crypto.subtle only on https and localhost; the Wi-Fi preview (plain http) uses the built-in hash.
const digest=async(blob:Blob)=>{const data=await blob.arrayBuffer(),bytes=globalThis.crypto?.subtle?new Uint8Array(await crypto.subtle.digest('SHA-256',data)):sha256(new Uint8Array(data));return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');};
/** SHA-256 (FIPS 180-4) of `input`; matches crypto.subtle.digest('SHA-256'). */
export function sha256(input:Uint8Array):Uint8Array{
  const k=new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  const h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const length=input.length,padded=new Uint8Array(Math.ceil((length+9)/64)*64);padded.set(input);padded[length]=0x80;
  const view=new DataView(padded.buffer),bits=length*8;view.setUint32(padded.length-8,Math.floor(bits/0x100000000));view.setUint32(padded.length-4,bits>>>0);
  const w=new Uint32Array(64),rotr=(x:number,n:number)=>(x>>>n)|(x<<(32-n));
  for(let offset=0;offset<padded.length;offset+=64){
    for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4);
    for(let i=16;i<64;i++){const s0=rotr(w[i-15],7)^rotr(w[i-15],18)^(w[i-15]>>>3),s1=rotr(w[i-2],17)^rotr(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;}
    let [a,b,c,d,e,f,g,hh]=h;
    for(let i=0;i<64;i++){const t1=(hh+(rotr(e,6)^rotr(e,11)^rotr(e,25))+((e&f)^(~e&g))+k[i]+w[i])>>>0,t2=((rotr(a,2)^rotr(a,13)^rotr(a,22))+((a&b)^(a&c)^(b&c)))>>>0;hh=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
    h[0]+=a;h[1]+=b;h[2]+=c;h[3]+=d;h[4]+=e;h[5]+=f;h[6]+=g;h[7]+=hh;
  }
  const out=new Uint8Array(32),result=new DataView(out.buffer);h.forEach((v,i)=>result.setUint32(i*4,v));return out;
}
export async function packBackup(project: Project,audio:Blob|null|undefined){
  if(audio&&audio.size>MAX_MEDIA)throw new Error('Audio exceeds the 50 MB backup limit.');
  const metadata={format:'choryn-bundle',version:1,project,media:audio?{name:project.audioName,type:audio.type||'application/octet-stream',size:audio.size,sha256:await digest(audio)}:null};
  const header=new TextEncoder().encode(JSON.stringify(metadata));if(header.length>MAX_HEADER)throw new Error('Project data exceeds the backup limit.');
  const size=new Uint8Array(4);new DataView(size.buffer).setUint32(0,header.length,true);
  return new Blob([MAGIC,size,header,...(audio?[audio]:[])],{type:'application/x-choryn'});
}
export async function unpackBackup(file:Blob,validate:(data:Unchecked)=>Project):Promise<{project:Project;audio:Blob|null}>{
  if(file.size>MAX_HEADER+MAX_MEDIA+12)throw new Error('Backup is too large.');
  const prefix=new Uint8Array(await file.slice(0,12).arrayBuffer());
  if(!MAGIC.every((v,i)=>prefix[i]===v)){
    if(file.size>MAX_HEADER)throw new Error('JSON backup is too large.');
    return {project:validate(parseJSON(await file.text(),'This file is not a CHORYN project backup. Choose a .choryn file exported from CHORYN.')),audio:null};
  }
  if(prefix.length<12)throw new Error('Backup header is incomplete.');
  const length=new DataView(prefix.buffer).getUint32(8,true);
  if(length<2||length>MAX_HEADER||12+length>file.size)throw new Error('Backup header is invalid.');
  const header=parseJSON(await file.slice(12,12+length).text(),'Backup header is damaged. Export a new backup from the original device.');
  if(header.format!=='choryn-bundle'||header.version!==1)throw new Error('Unsupported backup version.');
  const project=validate(header.project);
  let audio:Blob|null=null;
  if(header.media){
    if(!Number.isInteger(header.media.size)||header.media.size<0||header.media.size>MAX_MEDIA||file.size!==12+length+header.media.size||!/^[a-f0-9]{64}$/.test(header.media.sha256))throw new Error('Backup audio is incomplete.');
    audio=file.slice(12+length,file.size,typeof header.media.type==='string'?header.media.type:'application/octet-stream');
    if(await digest(audio)!==header.media.sha256)throw new Error('Audio integrity check failed. The backup may be damaged.');
  }else if(file.size!==12+length)throw new Error('Unexpected backup data.');
  return {project,audio};
}

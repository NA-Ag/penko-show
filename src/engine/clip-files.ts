import {clipValid} from './clips'
import type {Clip} from './types'

export function makeClip(role:string,data:string):Clip{
 return {role,data,start:0,end:0,delay:0,fade:0,volume:role==='sound'?.35:1,position:'corner',loop:false,captions:''}
}
export async function readClip(file:Blob,role:string){
 if(!file.size||file.size>20000000)throw Error()
 let type=file.type.split(';')[0].trim()
 if(role!=='video'&&type==='video/webm')type='audio/webm'
 if(type==='audio/x-m4a')type='audio/mp4'
 const data=await new Promise<string>((resolve,reject)=>{
  const r=new FileReader();r.onload=()=>resolve(r.result as string);r.onerror=reject
  r.readAsDataURL(file.slice(0,file.size,type))
 })
 const clip=makeClip(role,data)
 if(!clipValid(clip))throw Error()
 return clip
}

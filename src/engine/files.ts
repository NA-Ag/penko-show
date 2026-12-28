import {loadImage} from './dom'
import {parseDeck} from './model'

export interface Row{
 id:string;created:number;name:string;type:string
 text?:string;salt?:Uint8Array<ArrayBuffer>;iv?:Uint8Array<ArrayBuffer>;cipher?:ArrayBuffer
 recovery?:boolean
}
let opened:Promise<IDBDatabase>|undefined
/** Saved versions and protected recovery copies in this browser. */
const database=()=>opened??=new Promise<IDBDatabase>((resolve,reject)=>{
 const request=indexedDB.open('penko-show-library',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('entries',{keyPath:'id'})
 request.onsuccess=()=>resolve(request.result)
 request.onerror=()=>{opened=undefined;reject(request.error)}
})

export async function store(op:'getAll'):Promise<Row[]>
export async function store(op:'put',value:Row):Promise<void>
export async function store(op:'delete',value:string):Promise<void>
export async function store(op:'getAll'|'put'|'delete',value?:Row|string){
 const handle=await database()
 return new Promise<Row[]&void>((resolve,reject)=>{
  const tx=handle.transaction('entries',op==='getAll'?'readonly':'readwrite')
  const table=tx.objectStore('entries')
  const req:IDBRequest=op==='getAll'?table.getAll():op==='put'?table.put(value):table.delete(value as string)
  tx.oncomplete=()=>resolve(req.result as Row[]&void)
  tx.onabort=tx.onerror=()=>reject(tx.error)
 })
}
export async function derive(password:string,salt:Uint8Array<ArrayBuffer>){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function entry(name:string,text:string,type:string,password?:string):Promise<Row>{
 const row={id:crypto.randomUUID(),created:Date.now(),name,type}
 if(!password)return {...row,text}
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(password,salt),new TextEncoder().encode(text))
 return {...row,salt,iv,cipher}
}
export async function recover(row:Row,password:string){
 if(!row.cipher)return row.text!
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv!},await derive(password,row.salt!),row.cipher)
 return new TextDecoder().decode(bytes)
}
export async function readDeck(text:string){
 const d=parseDeck(text),seen=new Set<string>()
 for(const s of d.master?[d.master,...d.slides]:d.slides)for(const a of s.items)if(a.kind==='image'&&!seen.has(a.text)){
  await loadImage(a.text);seen.add(a.text)
 }
 return d
}

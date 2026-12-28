export const enc=new TextEncoder(),dec=new TextDecoder()
export const view=(b:Uint8Array)=>new DataView(b.buffer,b.byteOffset,b.length)
export const crcTable=Uint32Array.from({length:256},(_,v)=>{
 for(let n=0;n<8;n++)v=(v>>>1)^((v&1)?0xedb88320:0)
 return v
})
export function crc(bytes:Uint8Array){
 let v=-1
 for(const byte of bytes)v=(v>>>8)^crcTable[(v^byte)&255]
 return (~v)>>>0
}
export function zip(parts:Record<string,string|Uint8Array<ArrayBuffer>>){
 const chunks:Uint8Array<ArrayBuffer>[]=[],index:Uint8Array<ArrayBuffer>[]=[]
 let pos=0
 for(const [path,xml] of Object.entries(parts)){
  if(typeof xml==="string"&&/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/u.test(xml))throw Error('#XML!')
  const name=enc.encode(path),data=xml instanceof Uint8Array?xml:enc.encode(xml.replaceAll('\r','&#13;'))
  const h=new Uint8Array(30),v=view(h)
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true)
  v.setUint32(14,crc(data),true)
  for(const offset of [18,22])v.setUint32(offset,data.length,true)
  v.setUint16(26,name.length,true)
  const c=new Uint8Array(46),d=view(c)
  d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true)
  c.set(h.slice(4),6);d.setUint32(42,pos,true)
  chunks.push(h,name,data);index.push(c,name)
  pos+=30+name.length+data.length
 }
 const end=new Uint8Array(22),d=view(end)
 d.setUint32(0,0x06054b50,true)
 for(const off of [8,10])d.setUint16(off,index.length/2,true)
 d.setUint32(12,index.reduce((s,a)=>s+a.length,0),true);d.setUint32(16,pos,true)
 return new Blob([...chunks,...index,end])
}

import {loadImage} from '../engine/dom'
import {t} from '../engine/language'
import {museumAssets,photoAssets} from '../engine/pictures'

export interface LibraryPicture{data:string;en:string;es:string;tags?:string;artist?:string;date?:string;id?:number}
/** Pictures imported in this session. They stay in memory until removed or the tab closes. */
export const personalMedia:LibraryPicture[]=[]
/** Square details of works from The Metropolitan Museum of Art, CC0. */
const photoRows:[string,string,string,string,string,number][]=[
 ['El Capitan, Yosemite','El Capitán, Yosemite','landscape mountain nature paisaje montaña naturaleza sepia','Carleton E. Watkins','1865–66',259681],
 ['Yosemite Falls','Cataratas de Yosemite','landscape waterfall valley paisaje cascada valle sepia','Carleton E. Watkins','1861',285825],
 ['Vernal Fall, Yosemite','Cascada Vernal, Yosemite','waterfall river forest cascada río bosque sepia','Carleton E. Watkins','1865–66',260314],
 ['Hôtel de Cluny, Paris','Hotel de Cluny, París','architecture arquitectura window ventana tower torre','Gustave Le Gray','ca. 1851',271964],
 ['The Seine, Paris','El Sena, París','architecture arquitectura river río bridge puente city ciudad','Gustave Le Gray','1857',285461],
 ['Pyramids of Giza','Pirámides de Guiza','architecture arquitectura desert desierto egypt egipto','Gustave Le Gray','1865–69',291695],
 ['Vase of flowers','Jarrón con flores','flowers flores bouquet ramo painting pintura','Edgar Degas','1865',436121],
 ['Cypresses','Cipreses','green verde sky cielo wheat trigo painting pintura','Vincent van Gogh','1889',436535],
 ['L’Arlésienne','La arlesiana','portrait retrato book libro painting pintura','Vincent van Gogh','1888–89',436529]
]
/** Text without case or accents, for searches. */
export const fold=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
/** Photos, museum works and imported pictures. */
export const pictureSets=():LibraryPicture[][]=>[photoRows.map(([en,es,tags,artist,date,id],i)=>({en,es,tags,artist,date,id,data:photoAssets[i]})),museumAssets,personalMedia]
export const pictureName=(row:LibraryPicture)=>t(row.en,row.es)

async function localPicture(file:File):Promise<LibraryPicture>{
 if(file.size>16000000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
 const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas')
 try{
  const scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height))
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height)
 }finally{bitmap.close()}
 const data=canvas.toDataURL(file.type==='image/jpeg'?'image/jpeg':'image/png',.91)
 if(data==='data:,')throw Error()
 const name=file.name.slice(0,120)
 return {en:name,es:name,data}
}
/** Reads pictures and image packs, or fails without adding any of them. */
export async function readMediaFiles(files:File[]){
 const batch:LibraryPicture[]=[]
 let total=personalMedia.reduce((n,r)=>n+r.data.length,0)
 function push(row:LibraryPicture){
  total+=row.data.length
  if(total>40000000||batch.length+personalMedia.length>=100)throw Error()
  batch.push(row)
 }
 for(const f of files){
  if(!f.name.toLowerCase().endsWith('.penkoassets')){push(await localPicture(f));continue}
  if(f.size>42000000)throw Error()
  const pack=JSON.parse(await f.text()) as {format?:unknown;images?:{name?:unknown;data?:unknown}[]}
  if(pack.format!=='penko-images-1'||!Array.isArray(pack.images)||!pack.images.length||pack.images.length>100)throw Error()
  for(const {name,data} of pack.images){
   if(typeof name!=='string'||!name.trim()||name.length>120||typeof data!=='string'||!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(data))throw Error()
   const img=await loadImage(data)
   if(Math.max(img.naturalWidth,img.naturalHeight)>1920)throw Error()
   push({en:name,es:name,data})
  }
 }
 return batch
}

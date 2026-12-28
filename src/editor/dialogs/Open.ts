import {createElement} from 'react'
import {ink} from '../../engine/colors'
import {readDeck} from '../../engine/files'
import {importPowerPoint} from '../../engine/import'
import {t} from '../../engine/language'
import {box,pack} from '../../engine/model'
import {deck} from '../../engine/session'
import {choose,failure,sheetId} from '../menu'
import {add,replace} from '../store'

/** Opens a presentation chosen by the user. */
export async function openFile(f:File){
 try{
  if(f.size>80000000)throw Error()
  if(/\.pptx$/i.test(f.name))return await openPowerPoint(f)
  replace(await readDeck(await f.text()),'file')
 }catch{failure()}
}
async function openPowerPoint(f:File){
 const id=choose(t('Reading PowerPoint…','Leyendo PowerPoint…'),[])
 try{
  const {data,skipped,approximated}=await importPowerPoint(f)
  if(sheetId()!==id)return
  const summary=data.slides.length+t(' slides · ',' diapositivas · ')+skipped+t(' skipped · ',' omitidos · ')+approximated+t(' conversions. Tables, charts, SmartArt and effects may be simplified. Keep the original.',' conversiones. Las tablas, gráficas, SmartArt y efectos pueden simplificarse. Conserva el original.')
  choose(t('Open a PowerPoint copy?','¿Abrir una copia de PowerPoint?'),[[t('Open copy','Abrir copia'),()=>replace(data,'file')]],createElement('p',null,summary))
 }catch{if(sheetId()===id)failure()}
}
/** Adds a photo to the slide, reduced to a size the presentation can hold. */
export async function placePhoto(f:File){
 try{
  if(f.size>16000000||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error()
  const bitmap=await createImageBitmap(f),c=document.createElement('canvas')
  const scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height))
  c.width=Math.max(1,bitmap.width*scale);c.height=Math.max(1,bitmap.height*scale)
  c.getContext('2d')!.drawImage(bitmap,0,0,c.width,c.height);bitmap.close()
  const ratio=Math.min(800/c.width,450/c.height),w=Math.max(1,c.width*ratio),h=Math.max(1,c.height*ratio)
  const image=c.toDataURL(f.type==='image/jpeg'?'image/jpeg':'image/png',.94)
  if(image==='data:,'||new Blob([pack(deck),image]).size>76000000)return failure()
  add(box('image',(1200-w)/2,(675-h)/2,w,h,ink,image))
 }catch{failure()}
}

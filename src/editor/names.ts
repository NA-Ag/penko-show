import {assetTitle} from '../engine/art'
import {t} from '../engine/language'
import type {Item} from '../engine/types'

export const kindName=(kind:string)=>({
 live:t('Live activity','Actividad interactiva'),chart:t('Chart','Gráfico'),table:t('Table','Tabla'),diagram:t('Diagram','Diagrama')
} as Partial<Record<string,string>>)[kind]
const shapeName=(kind:string)=>({
 rect:t('Rectangle','Rectángulo'),oval:t('Ellipse','Elipse'),image:t('Image','Imagen'),hill:t('Mountain','Montaña'),vector:t('Drawing','Dibujo')
} as Partial<Record<string,string>>)[kind]
export const isAsset=(a:Item)=>a.kind==='model'||a.kind==='art'
/** The name of an object in the layer list. */
export const layerName=(a:Item)=>isAsset(a)?assetTitle(a):a.kind==='text'?a.text:kindName(a.kind)||shapeName(a.kind)||''
/** The numbered name of an object in the wide editors. */
export function objectCaption(a:Item,i:number){
 const name=a.kind==='text'?a.text:isAsset(a)?assetTitle(a):kindName(a.kind)||shapeName(a.kind)
 return (i+1)+' · '+(name||'—').replaceAll('\n',' ').slice(0,40)
}
/** The title of an object, or the kind of object it is. */
export const objectTitle=(a:Item)=>a.live?.title||(isAsset(a)?assetTitle(a):kindName(a.kind))||t('Layer','Capa')
/** Slide names for the lists of destinations. */
export const slideTitle=(items:Item[],length:number)=>(items.find(o=>o.kind==='text')?.text||t('Slide','Diapositiva')).slice(0,length)

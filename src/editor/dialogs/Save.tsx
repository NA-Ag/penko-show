import {useState} from 'react'
import {es,t} from '../../engine/language'
import {closeMenu,Cancel,openSheet} from '../menu'
import {exportPlayer,exportSlides,saveNative,type PlayerLanguage} from '../output'
import {printSlides} from '../print'
import {warn} from '../workspace'
import {openHandout} from './Office'

const languages:[PlayerLanguage,string][]=[['en','English'],['es','Español'],['fr','Français'],['pt','Português'],['de','Deutsch'],['it','Italiano']]
export const openSave=()=>openSheet(t('Save a copy','Guardar una copia'),<Save/>)
function Save(){
 const [language,setLanguage]=useState<PlayerLanguage>(es?'es':'en')
 const Copy=({label,run}:{label:string;run:()=>unknown})=><button onClick={()=>{closeMenu();run()}}>{label}</button>
 return <>
  {Copy({label:t('Editable deck + notes','Presentación editable y notas')+' · .pshow',run:saveNative})}
  <label>{t('Web player controls','Controles web')+' '}<select id="htmlLanguage" value={language} onChange={e=>setLanguage(e.target.value as PlayerLanguage)}>
   {languages.map(([code,name])=><option key={code} value={code}>{name}</option>)}
  </select></label>
  {Copy({label:t('Interactive web page · no notes','Página web interactiva · sin notas')+' · .html',run:()=>exportPlayer(language)})}
  {Copy({label:t('PowerPoint · editable, no notes','PowerPoint · editable, sin notas'),run:()=>exportSlides(true,true)})}
  {Copy({label:t('PowerPoint · editable with speaker notes','PowerPoint · editable con notas del presentador'),run:()=>exportSlides(true,true,true)})}
  {Copy({label:t('PowerPoint · images only, no notes','PowerPoint · solo imágenes, sin notas'),run:()=>exportSlides(true)})}
  {Copy({label:t('Current slide · PNG','Diapositiva actual · PNG'),run:()=>exportSlides(false)})}
  {Copy({label:t('Writer handout','Material para Writer')+' · .penko',run:openHandout})}
  {Copy({label:t('Print / PDF','Imprimir / PDF'),run:()=>warn(printSlides)})}
  <Cancel/>
 </>
}

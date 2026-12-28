import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {atlasCanvas,type AtlasCanvas} from '../../engine/atlas'
import {t} from '../../engine/language'
import {deck} from '../../engine/session'
import {openSheet} from '../menu'
import {apply,editor} from '../store'
import {AssetPanel,Check,Select} from '../ui'

export const openAtlas=()=>openSheet(t('Slide map','Mapa de diapositivas'),<AtlasEditor/>,'assets')
const nameOf=(i:number)=>(deck.slides[i].items.find(a=>a.kind==='text'&&!a.hidden&&!a.step)?.text||t('Slide ','Diapositiva ')+(i+1)).replace(/\s+/g,' ').trim().slice(0,70)||String(i+1)

function AtlasEditor(){
 const [pins]=useState(()=>deck.slides.map(s=>s.pin?{...s.pin}:null))
 const [at,setAt]=useState(editor.page),[label,setLabel]=useState(pins[at]?.title||''),[first,setFirst]=useState(!!deck.openMap),[status,setStatus]=useState('')
 const host=useRef<HTMLDivElement>(null),canvas=useRef<AtlasCanvas>(null),pin=pins[at]
 function show(i:number){setAt(i);setLabel(pins[i]?.title||'');canvas.current?.select(i)}
 const choose=useRef(show);choose.current=show
 // The map itself is drawn by the player, which adds its own controls to the host.
 useLayoutEffect(()=>{
  canvas.current=atlasCanvas(host.current!,pins,true,i=>choose.current(i))
  canvas.current.select(editor.page)
 },[pins])
 useEffect(()=>()=>canvas.current?.stop(),[])
 function toggle(){
  if(pin)pins[at]=null
  else{
   const {x,y}=canvas.current!.center()
   let pos=Math.round(x)
   while(pins.some(p=>p&&Math.abs(p.x-pos)<260&&Math.abs(p.y-y)<185))pos+=290
   pins[at]={title:nameOf(at),x:pos,y:Math.round(y)}
  }
  show(at);canvas.current!.fit()
 }
 function arrange(){
  const columns=Math.ceil(Math.sqrt(pins.length))
  pins.forEach((p,i)=>{pins[i]={x:i%columns*290,y:Math.floor(i/columns)*213,title:p?.title||nameOf(i)}})
  show(at);canvas.current!.fit()
 }
 function save(){
  if(pins.some(p=>p&&Math.max(Math.abs(p.x),Math.abs(p.y))>1e6))return setStatus(t('Move the cards closer to the center.','Acerca las tarjetas al centro.'))
  apply(()=>{
   pins.forEach((p,i)=>{if(p)deck.slides[i].pin=p;else delete deck.slides[i].pin})
   if(first&&pins.some(Boolean))deck.openMap=true
   else delete deck.openMap
  })
 }
 return <AssetPanel>
  <p>{t('Add only destinations viewers may visit directly. Drag cards to arrange them. Drag the background to pan, or scroll to zoom. Press M while presenting.','Añade solo destinos que el público pueda visitar directamente. Arrastra las tarjetas para ordenarlas, el fondo para desplazarte y usa la rueda para ampliar. Pulsa M al presentar.')}</p>
  <div className="artTabs">
   <Select label={t('Map slide','Diapositiva del mapa')} value={at} options={pins.map((p,i)=>[i,(p?'✓ ':'')+(i+1)+' · '+(p?.title||nameOf(i))])} onChange={v=>{const i=Number(v);show(i);if(pins[i])canvas.current!.fly(i)}}/>
   <button onClick={toggle}>{pin?t('Remove destination','Quitar destino'):t('Add destination','Añadir destino')}</button>
  </div>
  <label>{t('Destination name','Nombre del destino')}<input type="text" maxLength={70} disabled={!pin} value={label} onChange={e=>{setLabel(e.target.value);pin!.title=e.target.value.trim()||nameOf(at);canvas.current!.paint()}}/></label>
  <div ref={host} style={{display:'contents'}}/>
  <div className="artTabs">
   <button aria-label={t('Zoom out','Alejar')} onClick={()=>canvas.current!.zoom(1.4)}>−</button>
   <button aria-label={t('Zoom in','Acercar')} onClick={()=>canvas.current!.zoom(.7)}>+</button>
   <button onClick={()=>canvas.current!.fit()}>{t('Fit','Ajustar')}</button>
   <button onClick={arrange}>{t('Arrange all slides','Ordenar todas las diapositivas')}</button>
  </div>
  <Check label={t('Open on the map when starting from slide 1','Abrir el mapa al empezar desde la primera diapositiva')} checked={first} disabled={!pins.some(Boolean)} onChange={setFirst}/>
  <small>{status}</small>
  <button onClick={save}>{t('Apply','Aplicar')}</button>
 </AssetPanel>
}

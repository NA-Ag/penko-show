import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test,vi} from 'vitest'
import {copyActions,pruneActions} from '../src/engine/actions'
import {checkActivity} from '../src/engine/activities'
import {artList} from '../src/engine/art'
import {fillSlide,slideRows} from '../src/engine/bulk'
import {collectionDeck,collectionVariants,collections} from '../src/engine/collections'
import {starterDecks} from '../src/engine/compose'
import {activityValue,sessionValues} from '../src/engine/events'
import {flowRead,flowSource,type FlowPlan} from '../src/engine/flow'
import {gardenLab,launchLab} from '../src/engine/labs'
import {box,cameraFrame,dataRows,decorate,destination,distribute,editOrder,flattened,layout,masterDefaults,pack,parseDeck,primitives,resizeFromCorner,revealOrder,rotatedBox,snapAxis,textInk,validFrames,validRule,vectorBox,vectorPoints} from '../src/engine/model'
import {modelObject,parseOBJ,renderPixels,solids} from '../src/engine/models'
import {insideZone,motionValues} from '../src/engine/movement'
import {initialBalls,physicsStep} from '../src/engine/physics'
import {powerpoint} from '../src/engine/powerpoint'
import {componentSet,reusableItems} from '../src/engine/reuse'
import {templateCards,themed} from '../src/engine/templates'
import type {Activity,DataKind,Deck,Frame,Item,LiveItem,Physics,Rule,Slide,Translate} from '../src/engine/types'
import {zip} from '../src/engine/zip'

// Drawing and text measurement need a browser. The slide picture is stubbed with a PNG signature.
vi.mock('../src/engine/png',()=>({png:async()=>new Blob([new Uint8Array([137,80,78,71])])}))
vi.mock('../src/engine/measure',()=>({fitSize:(a:Item)=>a.size}))
const english:Translate=en=>en,last=<T>(list:T[])=>list.at(-1)!
/** A deliberately invalid value, typed as a valid one. */
const wrong=<T>(value:unknown)=>value as T
function deck(es=false):Deck{
 return {format:'present1',name:'🌎',slides:[0,1,2,3].map(n=>layout(n,(a,b)=>es?b:a))}
}
test('both languages and all layouts survive editing and reload',()=>{
 for(const es of [true,false]){
  const d=deck(es)
  d.slides[1].notes='A & B <C>'
  d.slides.reverse()
  assert.deepEqual(parseDeck(JSON.stringify(d)),d)
 }
})
test('invalid or unsupported decks fail before replacement',()=>{
 for(const mutate of [d=>d.format='old',d=>d.slides=[],d=>delete wrong<Partial<Slide>>(d.slides[0]).items,d=>d.slides[0].items[0].x=Infinity,d=>d.slides[0].bg='url(example)',d=>d.slides[1].transition='unknown'] as ((d:Deck)=>unknown)[]){
  const d=deck();mutate(d);assert.throws(()=>parseDeck(JSON.stringify(d)))
 }
})
test('only embedded raster image references allowed',()=>{
 const d=deck(),a=d.slides[0].items[0]
 a.kind='image'
 for(a.text of ['https://example.invalid','file:///image','data:image/svg+xml;base64,YQ=='])assert.throws(()=>parseDeck(JSON.stringify(d)))
 a.text='data:image/png;base64,YQ=='
 assert.deepEqual(parseDeck(JSON.stringify(d)),d)
})
test('archive preserves raw bytes',async()=>{
 const bytes=new Uint8Array([255,1,0,10])
 const archive=new Uint8Array(await zip({a:bytes}).arrayBuffer())
 assert.deepEqual(archive.slice(31,35),bytes)
})
test('PowerPoint package links one image per slide and omits notes',async()=>{
 const d=deck()
 d.slides[1].notes='private words'
 const content=await (await powerpoint(d.slides)).text()
 for(let n=1;n<=4;n++){
  assert.ok(content.includes('ppt/slides/slide'+n+'.xml'))
  assert.ok(content.includes('../media/'+n+'.png'))
 }
 assert.ok(!content.includes('private words'))
})
test('portable build is self-contained',()=>{
 const page=readFileSync('dist/Penko-Show.html','utf8')
 assert.doesNotMatch(page,/<script src|<link rel="stylesheet"|fetch\(/)
 assert.match(page,/default-src 'none'/)
})
test('duplicate slides share saved assets without losing independent positions',()=>{
 const d=deck(),a=d.slides[0].items[0]
 a.kind='image';a.text='data:image/png;base64,YQ=='
 d.slides.push(structuredClone(d.slides[0]))
 last(d.slides).items[0].x=20
 const text=pack(d)
 assert.equal(JSON.parse(text).assets.length,1)
 assert.deepEqual(parseDeck(text),d)
 const bad=JSON.parse(text);bad.assets=[]
 assert.throws(()=>parseDeck(JSON.stringify(bad)))
})
test('new layouts use warm colors while older decks retain their palette',()=>{
 const d=deck()
 assert.equal(d.slides[0].bg,'#49222b')
 assert.equal(textInk(d.slides[2].bg),'#fff5df')
 d.slides[0].bg='#132f42'
 d.slides[0].items[1].color='#367c80'
 assert.deepEqual(parseDeck(pack(d)),d)
})
test('editable PowerPoint keeps layers, transitions, notes choice and escaped text',async()=>{
 const s=deck().slides[0]
 s.notes='speaker & notes'
 s.items[4].text='A < B & C'
 const noNotes=await (await powerpoint([s],true)).text()
 assert.ok(noNotes.includes('<a:custGeom>'))
 assert.ok(noNotes.includes('A &lt; B &amp; C'))
 assert.ok(noNotes.includes('<p:fade/>'))
 assert.ok(!noNotes.includes('speaker')&&!noNotes.includes('notesSlide1.xml'))
 const notes=await (await powerpoint([s],true,true)).text()
 assert.ok(notes.includes('speaker &amp; notes')&&notes.includes('notesSlide1.xml'))
})
test('editable export shares repeated pictures across slides',async()=>{
 const s=deck().slides[3]
 s.items=[wrong<Item>({kind:'image',x:4,y:5,w:90,h:50,text:'data:image/png;base64,AQID'})]
 const text=await (await powerpoint([s,s],true)).text()
 assert.equal(text.split('../media/1.png').length-1,2)
 assert.ok(!text.includes('media/2.png'))
})
test('all template palettes in both languages round-trip in Show',()=>{
 for(const es of [false,true]){
  const cards=templateCards((a,b)=>es?b:a)
  assert.equal(cards.length,12)
  for(let i=0;i<4;i++){
   const d=deck(es)
   d.slides=cards.map(([,s])=>themed(s,i))
   assert.deepEqual(parseDeck(pack(d)),d)
  }
 }
})
test('internal links follow target through reorder and insertion, then clear on deletion',()=>{
 const {slides}=deck(),a=slides[0].items[0]
 a.jump=2
 const target=slides[2]
 editOrder(slides,()=>slides.reverse())
 assert.equal(slides[a.jump!],target)
 editOrder(slides,()=>slides.unshift(layout(3,english)))
 assert.equal(slides[a.jump!],target)
 editOrder(slides,()=>slides.splice(a.jump!,1))
 assert.equal(a.jump,undefined)
})
test('snap to slide center and object edge only within tolerance',()=>{
 assert.deepEqual(snapAxis(551,100,1200,[],4),{offset:-1,guide:600})
 assert.deepEqual(snapAxis(196,100,1200,[[300,200]],5),{offset:4,guide:300})
 assert.deepEqual(snapAxis(185,100,1200,[[300,200]],5),{offset:0,guide:null})
})
test('unsupported typefaces and slide destinations cannot enter the editor',()=>{
 for(const attrs of [{font:'unsupported'},{jump:50},{jump:'https://invalid'},{effect:'invalid'},{group:-1}]){
  const d=deck()
  Object.assign(d.slides[0].items[0],attrs)
  assert.throws(()=>parseDeck(pack(d)))
 }
})

test('Calc paste accepts decimal commas, signed bars and trailing empty table cells',()=>{
 assert.deepEqual(dataRows('table','Item\tPrice\nPen\t\n'),[['Item','Price'],['Pen','']])
 const chart=box('chart',120,137,960,400,'#aa4825','A;-2,5\nB;5')
 const bars=primitives(chart).filter(o=>o.color===chart.color)
 assert.equal(bars.length,2)
 assert.ok(Math.abs(bars[0].x+bars[0].w-bars[1].x)<1e-6)
 assert.equal(bars[0].w*2,bars[1].w)
 chart.text='A,0\nB,0'
 assert.ok(primitives(chart).every(o=>Number.isFinite(o.w+o.h+o.x+o.y)))
})
test('tables, diagrams, timing and reveal order survive native files',()=>{
 const d=deck()
 const items=d.slides[3].items
 for(const [kind,text] of [['table','Q1\tQ2\n1\t2'],['diagram','Here\nThere'],['chart','A,10\nB,15']] as [DataKind,string][]){
  items.push({...box(kind,0,0,800,320,'#112233',text),step:true,order:2-items.length,delay:200,duration:450})
 }
 assert.deepEqual(parseDeck(pack(d)),d)
 assert.deepEqual(revealOrder(items),[[2],[1],[0]])
 items[0].group=items[1].group=1
 assert.deepEqual(revealOrder(items),[[2],[0,1]])
 items[0].delay=999999
 assert.throws(()=>parseDeck(pack(d)))
})
test('malformed source data is rejected before replacing the deck',()=>{
 for(const [kind,text] of [['chart','A,NaN\nB,-3'],['chart','A,1\nB,'],['table','A,B\n1'],['diagram','Only one']] as [DataKind,string][])
  assert.throws(()=>dataRows(kind,text))
})
test('complete templates round-trip with the theme, layouts and notes in both languages',()=>{
 for(const es of [false,true]){
  const starters=starterDecks((a,b)=>es?b:a)
  assert.equal(starters.length,8)
  for(const d of starters)assert.deepEqual(parseDeck(pack(d)),d)
 }
})
test('master artwork shares images, respects exceptions and follows slide order',()=>{
 const d=deck(),source:Item={...d.slides[0].items[0],kind:'image',text:'data:image/png;base64,YQ=='}
 d.slides[0].items.push(source)
 d.master={...masterDefaults(),items:[source],numbers:true,footer:'Reference',rule:true,skipFirst:true}
 const json=pack(d)
 assert.equal(JSON.parse(json).assets.length,1)
 const copy=parseDeck(json)
 assert.deepEqual(copy,d)
 const s=copy.slides[1]
 assert.equal(decorate(s,d.master,0),s)
 const output=flattened(decorate(s,d.master,1))
 assert.deepEqual(output.items[0],source)
 assert.equal(last(output.items).text,'2')
 assert.equal(output.items.at(-2)!.text,'Reference')
 s.hideMaster=true
 assert.equal(decorate(s,d.master,1),s)
})
test('invalid theme files, artwork, and transition durations are rejected',()=>{
 const d=starterDecks(english)[0]
 d.theme!.colors[0]='url(file)'
 assert.throws(()=>parseDeck(pack(d)))
 d.theme!.colors[0]='#112233'
 d.master!.items=[{...d.slides[0].items[0],kind:'image',text:'https://invalid'}]
 assert.throws(()=>parseDeck(pack(d)))
 d.master!.items=[]
 d.slides[0].speed=-200
 assert.throws(()=>parseDeck(pack(d)))
})

test('slide branches and choices track targets through moves and removals',()=>{
 const d=deck(),s=d.slides[0],choice=d.slides[1],target=d.slides[3]
 s.next=3;choice.next='choice';choice.items[0].jump=3
 editOrder(d.slides,()=>d.slides.reverse())
 assert.equal(s.next,0)
 assert.equal(choice.items[0].jump,0)
 assert.equal(destination(choice,2,[]),null)
 editOrder(d.slides,()=>d.slides.splice(d.slides.indexOf(target),1))
 assert.equal(s.next,undefined)
 assert.equal(choice.next,undefined)
 assert.equal(choice.items[0].jump,undefined)
 assert.equal(destination(wrong<Slide>({next:'back'}),1,[{slide:4}]),4)
 assert.equal(destination(wrong<Slide>({next:'end'}),0,[]),Infinity)
})
test('zoom windows stay inside the stage at every edge',()=>{
 for(const zoom of [1,1.5,2,3,4])for(const x of [0,600,1200])for(const y of [0,330,675]){
  const r=cameraFrame({x,y,zoom})
  assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=1200&&r.y+r.h<=675)
 }
})
test('opening a deck refuses invalid navigation, camera and motion values',()=>{
 for(const mutate of [s=>s.next=99,s=>s.camera=wrong({ms:500}),s=>s.items[0].path=wrong([[4,'7']]),s=>s.items[0].path=Array(17).fill([1,2]),s=>s.items[0].ease='invalid'] as ((s:Slide)=>unknown)[]){
  const d=deck()
  mutate(d.slides[0])
  assert.throws(()=>parseDeck(pack(d)))
 }
})

test('rotation and local resize keep the opposite corner fixed',()=>{
 const a=wrong<Item>({x:10,y:50,w:100,h:60,angle:90})
 const b=rotatedBox(a)
 assert.ok(Math.abs(b.w-60)<.00001&&Math.abs(b.x-30)<.00001)
 const resized=resizeFromCorner(a,0,40,false)
 assert.equal(resized.w,140)
 assert.ok(Math.abs(resized.x+10)<.0001&&Math.abs(resized.y-70)<.0001)
 const scaled=resizeFromCorner(a,0,40,true)
 assert.equal(scaled.w/scaled.h,100/60)
})
test('spacing between groups stays equal without separating their members',()=>{
 const shapes=[0,5,10,100].map(x=>wrong<Item>({x,y:0,w:10,h:10}))
 shapes[1].group=shapes[2].group=1
 distribute(shapes,'x')
 assert.deepEqual(shapes.map(a=>a.x),[0,47.5,52.5,100])
})
test('hidden artwork stays native and leaves exports and click steps',()=>{
 const d=deck()
 const a=d.slides[0].items[0]
 Object.assign(a,{hidden:true,step:true,locked:true,angle:45,gradient:'#0099ff',flipX:true})
 assert.deepEqual(parseDeck(pack(d)),d)
 assert.ok(!flattened(d.slides[0]).items.includes(a))
 assert.deepEqual(revealOrder(d.slides[0].items),[])
 a.gradient='url(external)'
 assert.throws(()=>parseDeck(pack(d)))
})
test('vector geometry scales and malformed points fail before replacing a deck',()=>{
 const d=deck(),v=vectorBox([[20,30],[40,60],[60,90]],true,'#111111',2)
 v.w*=2
 assert.deepEqual(vectorPoints(v),[[0,0],[40,30],[80,60]])
 d.slides[0].items.push(v)
 assert.deepEqual(parseDeck(pack(d)),d)
 v.vertices![0][0]=-100
 assert.throws(()=>parseDeck(pack(d)))
})
test('OBJ polygons, negative indices and bounded geometry without material requests',()=>{
 const points='mtllib external.mtl\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\n'
 const mesh=parseOBJ(points+'f -4/2 -3/3 -2/1 -1/4')
 assert.deepEqual(mesh.faces,[[0,1,2],[0,2,3]])
 for(const face of ['f 0 1 2','f 1 2 5','f 1 2','f 1 2 -5','v NaN 0 1\nf 1 2 3'])assert.throws(()=>parseOBJ(points+face))
 const d=deck(),a=modelObject('obj',mesh)
 d.slides[0].items=[a]
 assert.deepEqual(parseDeck(pack(d)).slides[0].items,[a])
 mesh.faces[0][0]=1000
 assert.throws(()=>parseDeck(pack(d)))
})
test('all presets render opaque and transparent pixels and round-trip with artwork',()=>{
 const d=deck(),items:Item[]=d.slides[0].items=[]
 for(const [id] of solids){
  const a=modelObject(id),pixels=renderPixels(a,64)
  assert.equal(pixels[3],0);assert.ok(pixels.some((v,i)=>i%4===3&&v===255),id)
  items.push(a)
 }
 for(const [asset] of artList)items.push({...items[0],kind:'art',asset})
 assert.deepEqual(parseDeck(pack(d)).slides[0].items,items)
 items[0].yaw=999
 assert.throws(()=>parseDeck(pack(d)))
})
test('activity data survives reload and rejects malformed controls',()=>{
 const d=parseDeck(readFileSync('examples/Cube-lab.pshow','utf8'))
 const [quiz,flip,lab]=d.slides.map(s=>last(s.items).live!)
 for(const bad of [{...quiz,correct:3},{...quiz,choices:['a','A','b']},{...flip,answer:''},{...lab,rate:Infinity},{...lab,type:'script'}] as Activity[])
  assert.throws(()=>checkActivity(bad))
})
test('scenario cards reject missing outcomes, invalid steps and oversized code',()=>{
 const data:Deck=JSON.parse(readFileSync('examples/Penko-Script.pshow','utf8'))
 const v=last(data.slides[0].items).live!
 assert.ok(v.type==='script')
 checkActivity(v)
 for(const bad of [{...v,step:0},{...v,source:'x'.repeat(32768)},{...v,rows:v.rows.slice(1)}])
  assert.throws(()=>checkActivity(bad))
})
test('action targets survive reorder, remap on copy and disappear on deletion',()=>{
 const s=deck().slides[0], [button,target]=s.items
 target.layerKey=1
 button.trigger={name:'Toggle',mode:'toggle',keys:[1],conceal:true}
 s.items.reverse()
 assert.ok(!flattened(s).items.includes(target))
 const copies=structuredClone([button,target])
 copyActions(s,copies)
 assert.notEqual(copies[1].layerKey,1)
 assert.deepEqual(copies[0].trigger!.keys,[copies[1].layerKey])
 s.items.push(...copies)
 s.items=s.items.filter(o=>o!==target)
 pruneActions(s)
 assert.equal(button.trigger,undefined)
 const d={...deck(),slides:[s]}
 assert.deepEqual(parseDeck(pack(d)),d)
 copies[0].trigger!.keys=[999]
 assert.throws(()=>parseDeck(pack(d)))
})
test('bulk slides detect regional CSV, escaped quotes, tabs and literal values',()=>{
 const {headers,rows}=slideRows('City;Note\n"City, A";"say ""hi""\nagain"\nB;=2+2')
 assert.deepEqual(rows,[['City, A','say "hi"\nagain'],['B','=2+2']])
 assert.deepEqual(slideRows('A\tB\n1\t2').rows,[['1','2']])
 assert.deepEqual(slideRows('A,B\n1,2').rows,[['1','2']])
 for(const raw of ['A,A\n1,2','A,B\n1','A\n"oops'])assert.throws(()=>slideRows(raw))
 const base=wrong<Slide>({items:[{kind:'text',text:'Visit {{City}}'},{kind:'text',text:'Note'}]})
 const filled=fillSlide(base,headers,rows[1],new Map([[1,1]]))
 assert.equal(filled.items[0].text,'Visit B')
 assert.equal(filled.items[1].text,'=2+2')
 assert.equal(base.items[1].text,'Note')
})
test('visual IF round trips quotes and preserves the boundary with custom programs',()=>{
 const v:FlowPlan={rate:'12',limit:'3',op:'<>',yes:{caption:'A "quoted" label',result:'A1 * RATE'},no:{caption:'',result:'0'}}
 const source=flowSource(v)
 assert.deepEqual(flowRead(source),v)
 assert.equal(flowRead(source+'\nCHECK B1 >= 0'),null)
 assert.equal(flowRead('SET B1 = A1'),null)
})
test('script connections retain initial view, remap on copy, and reject malformed flags or targets',()=>{
 const d=parseDeck(readFileSync('examples/Ticket-lab.pshow','utf8'))
 const slide=d.slides[0],card=last(slide.items)
 assert.equal(card.flow!.flags[9],0)
 assert.equal(card.flow!.flags[10],1)
 assert.ok(!flattened(slide).items.some(o=>o.text==='Group price'))
 const copies=structuredClone(slide.items)
 copyActions(slide,copies)
 assert.deepEqual(last(copies).flow!.keys,[copies[2].layerKey,copies[1].layerKey])
 assert.notEqual(copies[1].layerKey,slide.items[1].layerKey)
 for(const changes of [{flags:[1]},{keys:[999,null]},{positions:[]},{keys:[card.flow!.keys[0],card.flow!.keys[0]]}]){
  const bad=structuredClone(d)
  Object.assign(last(bad.slides[0].items).flow!,changes)
  assert.throws(()=>parseDeck(pack(bad)))
 }
 slide.items.splice(1,1)
 pruneActions(slide)
 assert.equal(card.flow!.keys[1],null)
})
test('event values use ordered changes, comparisons, one-time gates and replay reset',()=>{
 const state=sessionValues()
 const r:Rule={name:'Prize',tests:[['KEYS','>=',1],['SCORE','=',0]],updates:[['KEYS','add',2],['SCORE','set','KEYS']],once:true,any:false}
 assert.ok(validRule(r))
 assert.equal(state.run(r),false)
 r.any=true
 assert.equal(state.run(r),true)
 assert.equal(state.format('[[keys]] / [[SCORE]]'),'2 / 2')
 assert.equal(state.run(r),false)
 assert.equal(sessionValues().get('KEYS'),0)
 assert.equal(activityValue(wrong<LiveItem>({live:{type:'script',rows:[['10','135','']]}}),0),135)
 assert.equal(activityValue(wrong<LiveItem>({live:{type:'lab',base:10,rate:3}}),2),16)
 assert.equal(activityValue(wrong<LiveItem>({live:{type:'flip'}}),0),1)
})
test('launch decks round trip in both languages and reject invalid event programs',()=>{
 for(const es of [false,true]){
  const d=launchLab((en,sp)=>es?sp:en)
  assert.deepEqual(parseDeck(pack(d)),d)
  const r=d.slides[0].items.find(a=>a.rule)!.rule!
  r.updates=[['TEST','execute',42]]
  assert.throws(()=>parseDeck(pack(d)))
 }
})
test('static slides use zero for live counters without modifying editable text',async()=>{
 const d=launchLab(english)
 const start=flattened(d.slides[0])
 assert.equal(start.items[1].text,'Fuel 0   ·   Score 0')
 assert.match(d.slides[0].items[1].text,/\[\[FUEL\]\]/)
})
test('oval collision, movement bounds and variable-driven transforms',()=>{
 const target=wrong<Item>({kind:'oval',w:100,h:60})
 assert.ok(!insideZone(target,5,5))
 assert.ok(insideZone(target,50,30))
 assert.ok(!insideZone(target,105,30))
 assert.ok(insideZone({...target,kind:'rect'},5,5))
 assert.deepEqual(motionValues({angle:['A',30],scale:['A',20],x:['A',10]},()=>2),[20,0,60,1.4])
})
test('garden movement stays connected when reusing objects or removing targets',()=>{
 for(const spanish of [false,true]){
  const d=gardenLab((en,es)=>spanish?es:en)
  assert.deepEqual(parseDeck(pack(d)),d)
  const s=d.slides[0],pieces=componentSet(s,[s.items[9]])
  assert.equal(pieces.length,9)
  const copies=reusableItems(s,pieces)
  assert.equal(copies[6].drop!.key,copies[2].layerKey)
  assert.notEqual(copies[6].drop!.key,pieces[6].drop!.key)
  s.items.push(...copies)
  parseDeck(pack(d))
  const water=s.items[9]
  s.items.splice(5,1)
  pruneActions(s)
  assert.equal(water.drop!.key,-1)
  water.drop!.key=999
  assert.throws(()=>parseDeck(pack(d)))
  water.drop!.key=0
  copies[5].drive!.angle=['BAD NAME',4]
  assert.throws(()=>parseDeck(pack(d)))
 }
})
test('keyframes require ordered times and bounded transforms',()=>{
 assert.ok(validFrames([[50,20,40,360,50],[1200,0,0,0,100]]))
 for(const invalid of [[],[[1,0,0,0,0]],[[100,0,0,1,100],[99,0,0,0,100]],[[30001,0,0,0,100]]] as Frame[][])assert.equal(validFrames(invalid),false)
})
test('elastic contacts exchange equal-mass velocities and gravity stays bounded',()=>{
 const v:Physics={type:'physics',title:'Test',count:12,gravity:0,speed:250,bounce:1}
 checkActivity(v)
 assert.throws(()=>checkActivity({...v,count:13}))
 const balls=[{x:110,y:100,vx:20,vy:0,r:30},{x:170,y:100,vx:-10,vy:0,r:30}]
 physicsStep(balls,v,1/120)
 assert.deepEqual(balls.map(b=>b.vx),[-10,20])
 const set=initialBalls(v)
 for(let i=0;i<1200;i++)physicsStep(set,{...v,gravity:900,bounce:.8},1/120)
 for(const b of set)assert.ok(b.y>=54+b.r&&b.y<=315-b.r&&b.x>=12+b.r&&b.x<=708-b.r)
})
test('map labels and coordinates survive save and invalid locations are rejected',()=>{
 const d=deck();d.openMap=true;d.slides[1].pin={title:'West',x:-450,y:200}
 assert.deepEqual(parseDeck(pack(d)),d)
 d.slides[1].pin!.x=1e9
 assert.throws(()=>parseDeck(pack(d)))
})
test('the eight design collections are editable and save in both languages',()=>{
 for(const spanish of [false,true]){
  const designs=collections((en,es)=>spanish?es:en)
  assert.equal(designs.length,8)
  for(const c of designs){
   const d=collectionDeck(c)
   assert.equal(d.slides.length,6)
   assert.deepEqual(parseDeck(pack(d)),d)
   for(const slide of d.slides){
    assert.ok(slide.items.length<150)
    assert.ok(slide.items.some(a=>a.kind==='text'))
    assert.ok(slide.items.every(a=>a.kind!=='image'))
   }
  }
 }
})
test('all 24 palette variants remain valid native decks in both languages',()=>{
 for(const t of [en=>en,(_,es)=>es] as Translate[]){
  for(const c of collections(t)){
   const variants=collectionVariants(c,t)
   assert.equal(variants.length,3)
   for(const [,colors] of variants){
    const d=collectionDeck({...c,theme:{...c.theme,colors}})
    assert.deepEqual(parseDeck(pack(d)),d)
   }
  }
 }
})

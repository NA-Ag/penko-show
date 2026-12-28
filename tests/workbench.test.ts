import assert from 'node:assert/strict'
import {test} from 'vitest'
import {copyActions,pruneActions} from '../src/engine/actions'
import {curveSlide,diagramPlan,type Curve} from '../src/engine/diagrams'
import {connectorParts,flattened,pack,parseDeck} from '../src/engine/model'
import {inkContrast,readableInk} from '../src/engine/review'
import type {Slide} from '../src/engine/types'

const reload=(slide:Slide)=>parseDeck(pack({name:'Test',format:'present1',slides:[slide]})).slides[0]
const graph=()=>diagramPlan('org','Root\n  West\n    School\n  East','#345678',true)!
test('outlines reject skipped levels, excessive depth and multiple roots',()=>{
 for(const text of ['One','One\nTwo','One\n    Two','  One\n  Two','One\n  Two\n    Three\n      Four\n        Five\n          Six'])assert.equal(diagramPlan('org',text,'#345678',true),undefined)
 assert.equal(graph().items.length,4)
})
test('wires survive reordering, duplication and removal without changing source keys',()=>{
 const s=reload(graph()),parts=connectorParts(s)
 assert.equal(parts.length,3)
 s.items.reverse()
 const copies=structuredClone(s.items);copyActions(s,copies)
 s.items.push(...copies)
 assert.equal(connectorParts(reload(s)).length,6)
 s.items.splice(3,1);pruneActions(s)
 assert.equal(connectorParts(reload(s)).length,4)
 const flat=flattened(s)
 assert.equal(flat.items.filter(a=>a.kind==='vector').length,4)
 assert.equal(connectorParts(flat).length,0)
})
test('malformed edges and invalid animation effects fail import',()=>{
 for(const patch of [{from:999},{from:2},{color:'none'},{arrow:2},{route:'other'}]){
  const s=graph();Object.assign(s.items[1].incoming![0],patch);assert.throws(()=>reload(s))
 }
 const s=graph();s.items[0].effect='trace';s.transition='morph';reload(s)
 s.items[0].effect='other';assert.throws(()=>reload(s))
})
test('plotted functions remain inside graph bounds for extreme controls',()=>{
 for(const kind of ['quadratic','sine','cosine','line'] as Curve[])for(const a of [-6,0,6]){
  const s=reload(curveSlide(kind,a,6,-6,'#123456'))
  for(const v of s.items.filter(o=>o.effect==='trace')){
   assert.ok(v.x>=553&&v.x+v.w<=1108&&v.y>=60&&v.y+v.h<=615)
  }
 }
})
test('solid-fill contrast picks readable text',()=>{
 assert.equal(inkContrast('#000000','#ffffff'),21)
 for(const color of ['#456789','#999999','#c45a20','#ff00ff'])assert.ok(inkContrast(color,readableInk(color))>=4.5)
})

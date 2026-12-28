// Use existing slide-local IDs and variable names to find connected objects.
import {copyActions,pruneActions} from './actions'
import type {Item,Slide} from './types'

type Board=Pick<Slide,'items'>

export function componentLinks(a:Item){
 const links=new Set<string>()
 const layer=(k?:number|null)=>{if(k&&k>0)links.add('layer:'+k)}
 const variable=(v?:number|string)=>{if(typeof v==='string')links.add('value:'+v.toUpperCase())}
 layer(a.layerKey);layer(a.drop?.key)
 for(const k of a.trigger?.keys||[])layer(k)
 for(const k of a.flow?.keys||[])layer(k)
 if(a.group)links.add('group:'+a.group)
 variable(a.outputVar)
 if(a.dynamic)for(const m of a.text.matchAll(/\[\[([A-Z]{1,24})\]\]/gi))variable(m[1])
 for(const [v] of Object.values(a.drive||{}))variable(v)
 if(a.rule)for(const [left,,right] of [...a.rule.tests,...a.rule.updates]){variable(left);variable(right)}
 return links
}
export function componentSet(slide:Board,seeds:Iterable<Item>){
 const selected=new Set(seeds),links=new Set<string>()
 const graph=slide.items.filter(a=>!a.hidden).map((a):[Item,Set<string>]=>[a,componentLinks(a)])
 for(const a of seeds)for(const k of componentLinks(a))links.add(k)
 let changed=true
 while(changed){
  changed=false
  for(const [a,edges] of graph){
   if(selected.has(a)||![...edges].some(k=>links.has(k)))continue
   selected.add(a);changed=true
   for(const k of edges)links.add(k)
  }
 }
 return slide.items.filter(a=>!a.hidden&&selected.has(a))
}
export function reusableItems(s:Board,items:Item[]){
 const copies=structuredClone(items)
 const groups=new Map<number,number>()
 let id=0
 for(const a of copies){
  delete a.jump
  if(a.group){
   if(!groups.has(a.group)){
    do{id++}while(s.items.some(o=>o.group===id))
    groups.set(a.group,id)
   }
   a.group=groups.get(a.group)
  }
 }
 pruneActions({items:copies})
 copyActions(s,copies)
 return copies
}

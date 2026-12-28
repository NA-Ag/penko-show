import {useSyncExternalStore} from 'react'
import {flushSync} from 'react-dom'
import {composed} from '../engine/compose'
import {deck} from '../engine/session'
import type {Slide} from '../engine/types'

let paper:Slide[]|null=null
const listeners=new Set<()=>void>()
function show(slides:Slide[]|null){paper=slides;listeners.forEach(fn=>fn())}
export const usePaper=()=>useSyncExternalStore(fn=>{listeners.add(fn);return()=>{listeners.delete(fn)}},()=>paper)
/** Lays out every slide on paper and opens the print dialog. */
export function printSlides(){
 flushSync(()=>show(deck.slides.map(composed)));window.print()
}
export const printed=()=>show(null)

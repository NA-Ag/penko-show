import type {Deck,Slide} from './types'

/** The open presentation and the state of the current playback, shared by the editor and the player. */
export let deck:Deck
export let playing=0
export let audience:Window|null=null
export let show:HTMLDialogElement
export function setDeck(value:Deck){deck=value}
export function setPlaying(value:number){playing=value}
export function setAudience(value:Window|null){audience=value}
export function setShow(value:HTMLDialogElement){show=value}

interface Hooks{
 /** Copies the slide to the audience window. */
 syncAudience(fresh:boolean,prior?:Slide):void
 /** Runs a download, after asking when the workspace is private. */
 output(action:()=>void):void
 finishTake():void
 recordingStudio?:()=>void
}
export const hooks:Hooks={syncAudience(){},output:action=>action(),finishTake(){}}

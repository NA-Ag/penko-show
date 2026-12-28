export type Translate=(en:string,es:string)=>string
export type Point=[number,number]
export type Kind='rect'|'oval'|'hill'|'text'|'image'|'vector'|'model'|'art'|'live'|DataKind
export type DataKind='table'|'chart'|'diagram'
export type Align='left'|'center'|'right'
export interface Edge{from:number;route:string;arrow:boolean;color:string}
export interface Trigger{mode:string;name:string;keys:number[];conceal:boolean}
export type RuleRow=[string,string,number|string]
export interface Rule{name:string;once:boolean;any:boolean;tests:RuleRow[];updates:RuleRow[]}
export interface Flow{keys:(number|null)[];flags:number[];positions?:Point[]}
export interface Drop{name:string;key:number}
export type DriveKey='x'|'y'|'angle'|'scale'
export type Drive=Partial<Record<DriveKey,[string,number]>>
/** Time, x, y, turn and scale. */
export type Frame=[number,number,number,number,number]
export type Face=[number,number,number,(string|null)?]
export interface Mesh{vertices:number[][];faces:Face[]}
export interface PaintLayer{name:string;hidden:boolean;locked:boolean;alpha:number;data:string}
export interface Drawing{id:number;tint:string;dark:boolean;value:number;parts:number}

export interface Quiz{type:'quiz';title:string;choices:string[];correct:number;answer:string}
export interface Flip{type:'flip';title:string;answer:string}
export interface Lab{type:'lab';title:string;base:number;rate:number}
export interface Script{type:'script';title:string;source?:string;start:number;step:number;rows:[string,string,string][]}
export interface Physics{type:'physics';title:string;speed:number;bounce:number;gravity:number;count:number}
export type Activity=Quiz|Flip|Lab|Script|Physics

export interface Box{x:number;y:number;w:number;h:number}
export interface Item extends Box{
 kind:Kind;color:string;text:string;size:number;bold:boolean
 layerKey?:number;group?:number;locked?:boolean;hidden?:boolean;alt?:string
 angle?:number;flipX?:boolean;flipY?:boolean;opacity?:number;shadow?:boolean
 gradient?:string;gradientAngle?:number;stroke?:number;outline?:string
 /** Breaks long lines instead of making the text smaller. */
 wrap?:boolean
 font?:string;italic?:boolean;underline?:boolean;align?:string;nodeFill?:string
 closed?:boolean;vertices?:Point[]
 effect?:string;step?:boolean;order?:number;duration?:number;delay?:number
 path?:Point[];ease?:string;frames?:Frame[]
 jump?:number;trigger?:Trigger;incoming?:Edge[];flow?:Flow;rule?:Rule;dynamic?:boolean
 drop?:Drop;drive?:Drive;outputVar?:string;outputInput?:boolean
 variant?:string;live?:Activity
 asset?:string;yaw?:number;pitch?:number;spin?:boolean;mesh?:Mesh
 paintLayers?:PaintLayer[];lessonDrawing?:Drawing;penkoBackdrop?:boolean
 /** Set only while drawing. They never reach a file. */
 action?:number;session?:number;wire?:[number,number]
}
export type LiveItem=Item&{live:Activity}
export type ModelItem=Item&{asset:string;yaw:number;pitch:number;spin:boolean}
export interface CameraFrame{x:number;y:number;zoom:number}
export interface Camera{from:CameraFrame;to:CameraFrame;ms:number}
export interface Pin{title:string;x:number;y:number}
export type Role='voice'|'sound'|'video'
export interface Clip{role:string;data:string;start:number;end:number;delay:number;fade:number;volume:number;position:string;loop:boolean;captions:string}
export type Next=number|'choice'|'end'|'back'
export interface Slide{
 bg:string;notes:string;transition:string;items:Item[]
 speed?:number;next?:Next;camera?:Camera;cue?:string;tracks?:Clip[];pin?:Pin;hideMaster?:boolean
 /** Master artwork, added while drawing. */
 under?:Item[];over?:Item[]
}
/** What a drawing needs from a slide. */
export type Artwork=Pick<Slide,'bg'|'items'>&Partial<Slide>
export interface Master{items:Item[];footer:string;rule:boolean;numbers:boolean;skipFirst:boolean}
export interface Theme{colors:string[];font:string}
export interface Deck{format:string;name:string;slides:Slide[];openMap?:boolean;master?:Master;theme?:Theme}

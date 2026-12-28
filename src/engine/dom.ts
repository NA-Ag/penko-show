/** Small helpers for the drawings and playback controls, which are built outside React. */
export const svgNS='http://www.w3.org/2000/svg'
export const $=<T extends Element=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!
export function make<K extends keyof HTMLElementTagNameMap>(parent:Element,tag:K,text=''):HTMLElementTagNameMap[K]{
 const n=document.createElement(tag);n.textContent=text;parent.append(n);return n
}
export function button(parent:Element,text:string,fn:()=>unknown,disabled=false){
 const b=make(parent,'button',text);b.onclick=()=>{fn()};b.disabled=disabled;return b
}
export function setAttributes(node:Element,attrs:object){
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value))
}
export const context=(canvas:HTMLCanvasElement)=>canvas.getContext('2d')!
export const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
/** A pointer position in the units of an SVG element. */
export const localPoint=(node:SVGGraphicsElement,x:number,y:number)=>new DOMPoint(x,y).matrixTransform(node.getScreenCTM()!.inverse())
export async function loadImage(source:string){const image=new Image();image.src=source;await image.decode();return image}

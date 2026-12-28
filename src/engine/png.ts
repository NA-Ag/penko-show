import {context} from './dom'
import {scene} from './model'
import type {Artwork} from './types'

export async function png(slide:Artwork){
 const svg=scene(slide)
 svg.setAttribute('width','1920');svg.setAttribute('height','1080')
 const image=new Image()
 image.src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}))
 try{
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=1920;canvas.height=1080
  context(canvas).drawImage(image,0,0)
  return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error())))
 }finally{URL.revokeObjectURL(image.src)}
}

// Meshes are centered in a unit sphere. The camera looks down the Z axis.
import {context} from './dom'
import {mascotPixels} from './mascot'
import {box} from './model'
import type {Face,Mesh,ModelItem} from './types'

export const solids=[
 ['cube','Cube','Cubo'],['gem','Crystal','Cristal'],['ring','Torus','Toroide'],
 ['sphere','Sphere','Esfera'],['cone','Cone','Cono'],['pyramid','Pyramid','Pirámide'],
 ['prism','Triangular prism','Prisma triangular'],['octa','Octahedron','Octaedro'],
 ['vase','Vase','Jarrón'],['cylinder','Cylinder','Cilindro'],['rocket','Rocket','Cohete'],
 ['columns','Columns','Columnas'],['penko3','Pixel Penko','Penko de píxeles']
]
export function normalizeMesh(points:number[][],faces:Face[]):Mesh{
 if(!points.length||!faces.length)throw Error()
 const center=[0,1,2].map(i=>{
  const v=points.map(p=>p[i]);return (Math.min(...v)+Math.max(...v))/2
 })
 const vertices=points.map(p=>p.map((v,i)=>v-center[i]))
 const size=Math.max(...vertices.map(p=>Math.hypot(...p)))
 if(!Number.isFinite(size)||size<=0)throw Error()
 return {vertices:vertices.map(p=>p.map(v=>+((v/size).toFixed(6)))),faces}
}
export function validateMesh(mesh:Mesh){
 if(!mesh||!Array.isArray(mesh.vertices)||!Array.isArray(mesh.faces)||mesh.vertices.length>6000||mesh.faces.length>8000||!mesh.faces.length)throw Error()
 for(const p of mesh.vertices)if(!Array.isArray(p)||p.length!==3||!p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))throw Error()
 for(const f of mesh.faces)if(!Array.isArray(f)||f.length!==3||!f.every(i=>Number.isInteger(i)&&Number(i)>=0&&Number(i)<mesh.vertices.length))throw Error()
 return mesh
}
export function parseOBJ(text:string){
 if(text.length>2000000)throw Error()
 const points:number[][]=[],faces:Face[]=[]
 for(const line of text.split(/\r?\n/)){
  const [op,...values]=line.split('#',1)[0].trim().split(/\s+/)
  if(op==='v'){
   const p=values.slice(0,3).map(Number)
   if(p.length!==3||p.some(v=>!Number.isFinite(v)||Math.abs(v)>1e12)||points.length>=6000)throw Error()
   points.push(p)
  }else if(op==='f'){
   if(values.length<3||values.length>128)throw Error()
   const idx=values.map(v=>{
    const raw=v.split('/')[0]
    if(!/^-?\d+$/.test(raw)||!Number(raw))throw Error()
    return +raw<0?points.length+Number(raw):Number(raw)-1
   })
   for(let i=2;i<idx.length;i++)faces.push([idx[0],idx[i-1],idx[i]])
   if(faces.length>8000)throw Error()
  }
 }
 return validateMesh(normalizeMesh(points,faces))
}
type Ring=[number,number,string?]
export const meshCache=new Map<string,Mesh>()
export function solidMesh(id:string){
 if(meshCache.has(id))return meshCache.get(id)!
 const p:number[][]=[],faces:Face[]=[]
 function quad(a:number,b:number,c:number,d:number,color?:string|null){
  faces.push([a,b,c,color],[a,c,d,color])
 }
 function block(x:number,y:number,z:number,w:number,h:number,d:number,color?:string|null){
  const i=p.length
  for(const dz of [-1,1])for(const dy of [-1,1])for(const dx of [-1,1])p.push([x+dx*w/2,y+dy*h/2,z+dz*d/2])
  for(const f of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])quad(f[0]+i,f[1]+i,f[2]+i,f[3]+i,color)
 }
 function lathe(n:number,profile:Ring[],x=0,z=0){
  const base=p.length
  for(const [r,y] of profile)for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n
   p.push([x+r*Math.cos(a),y,z+r*Math.sin(a)])
  }
  for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
   const a=base+(j-1)*n+i,b=base+(j-1)*n+(i+1)%n
   quad(a,b,b+n,a+n,profile[j][2])
  }
 }
 if(id==='cube')block(0,0,0,2,2,2)
 if(id==='penko3')for(const [x,y,w,h,color] of mascotPixels)block(x+w/2-8,8-y-h/2,0,w,h,5,color)
 if(id==='columns')[.8,1.5,2.4].forEach((h,i)=>block(i-1,h/2,0,.78,h,.78,['#ffae66',null,'#27465d'][i]))
 if(id==='rocket'){
  lathe(12,[[0,-1.3],[.45,-1,'#ffac43'],[.32,-.85,'#27364e'],[.54,-.65],[.54,.45,'#e8eff3'],[.36,1],[0,1.45]])
  for(const x of [-.55,.55])lathe(6,[[0,-1],[.2,-.86],[.18,-.4],[0,-.1]],x)
  block(0,.1,.53,.4,.35,.07,'#263654')
 }
 if(id==='gem')lathe(9,[[0,-1],[1,.18],[.67,.64],[0,.64]])
 if(id==='octa')lathe(4,[[0,-1.25],[1,0],[0,1.25]])
 if(id==='pyramid'||id==='cone')lathe(id==='cone'?24:4,[[0,-.85],[1,-.85],[0,1]])
 if(id==='cylinder'||id==='prism')lathe(id==='prism'?3:24,[[0,-1],[.84,-1],[.84,1],[0,1]])
 if(id==='vase')lathe(20,[[0,-1],[.53,-1],[.88,-.4],[.81,.06],[.38,.61],[.39,.97],[.49,1.04],[.39,1.04],[.32,.6,'#352335']])
 if(id==='sphere'||id==='ring'){
  const ring=id==='ring'
  lathe(28,Array.from({length:19},(_,i):Ring=>{
   const a=ring?i*Math.PI/9:i*Math.PI/18-Math.PI/2
   return [(ring?.78:0)+(ring?.32:1)*Math.cos(a),(ring?.32:1)*Math.sin(a)]
  }))
 }
 const mesh=normalizeMesh(p,faces)
 meshCache.set(id,mesh);return mesh
}
export function modelObject(id:string,mesh?:Mesh){
 const a:ModelItem={...box('model',390,127.5,420,420,'#e26835'),asset:id,yaw:id==='penko3'?22:34,pitch:id==='ring'?40:21,spin:false}
 if(mesh)a.mesh=mesh
 return a
}
export function checkModel(a:ModelItem){
 if(a.asset==='obj')validateMesh(a.mesh!)
 else if(!solids.some(row=>row[0]===a.asset))throw Error()
 if(![a.pitch,a.yaw].every(n=>Number.isFinite(n)&&Math.abs(n)<=360)||typeof a.spin!=='boolean')throw Error()
}
export function renderPixels(a:ModelItem,size:number){
 const {vertices,faces}=a.asset==='obj'?a.mesh!:solidMesh(a.asset)
 const yaw=a.yaw*Math.PI/180,pitch=a.pitch*Math.PI/180
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch)
 const points=vertices.map(([x,y,z])=>{
  const X=x*cy+z*sy,Z=z*cy-x*sy,Y=y*cx-Z*sx,D=y*sx+Z*cx
  const scale=size*.47*4/(4-D)
  return [size*.5+X*scale,size*.5-Y*scale,1/(4-D),X,Y,D]
 })
 const depth=new Float32Array(size*size),pixels=new Uint8ClampedArray(size*size*4)
 for(const [i,j,k,paint] of faces){
  const A=points[i],B=points[j],C=points[k]
  const [x,y]=A,[u,v]=B,[m,n]=C
  const area=(u-x)*(n-y)-(v-y)*(m-x)
  if(Math.abs(area)<1e-7)continue
  const dx=B[3]-A[3],dy=B[4]-A[4],dz=B[5]-A[5],ex=C[3]-A[3],ey=C[4]-A[4],ez=C[5]-A[5]
  const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
  const normal=(area<0?1:-1)/Math.hypot(nx,ny,nz)
  const light=Math.max(0,(-.42*nx+.72*ny+.54*nz)*normal)
  const shine=Math.pow(Math.max(0,(-.23*nx+.4*ny+.886*nz)*normal),20)*59
  const base=parseInt((paint||a.color).slice(1),16)
  const rgb=[16,8,0].map(shift=>((base>>shift)&255)*(a.asset==='penko3'?.78+.3*light:.47+.65*light)+shine)
  const left=Math.max(0,Math.floor(Math.min(x,u,m))),right=Math.min(size,Math.ceil(Math.max(x,u,m)))
  const bottom=Math.min(size,Math.ceil(Math.max(y,v,n)))
  for(let row=Math.max(0,Math.floor(Math.min(y,v,n)));row<bottom;row++){
   for(let col=left;col<right;col++){
    const X=col+.5-x,Y=row+.5-y
    const b=(X*(n-y)-Y*(m-x))/area,c=((u-x)*Y-(v-y)*X)/area
    if(b< -1e-7||c< -1e-7||b+c>1.0000001)continue
    const z=A[2]*(1-b-c)+b*B[2]+c*C[2],idx=row*size+col
    if(z<=depth[idx])continue
    depth[idx]=z
    pixels[4*idx]=rgb[0];pixels[4*idx+1]=rgb[1];pixels[4*idx+2]=rgb[2];pixels[4*idx+3]=255
   }
  }
 }
 return pixels
}
export const renderCache=new Map<string,string>(),customIds=new WeakMap<Mesh,number>()
export let meshId=0
export function modelImage(a:ModelItem,size=480,cache=true){
 if(a.asset==='obj'&&!customIds.has(a.mesh!))customIds.set(a.mesh!,++meshId)
 const key=[a.asset,a.mesh&&customIds.get(a.mesh),a.color,a.yaw,a.pitch,size].join(':')
 if(cache&&renderCache.has(key))return renderCache.get(key)!
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 context(canvas).putImageData(new ImageData(renderPixels(a,size),size,size),0,0)
 const url=canvas.toDataURL()
 if(cache){if(renderCache.size>=48)renderCache.delete(renderCache.keys().next().value!);renderCache.set(key,url)}
 return url
}

// Runs Penko Script and Calc formulas in a separate worker.
import {Grid,column,link,point} from '../../vendor/calc/engine.js'
import {run} from '../../vendor/calc/language.js'

interface CalcImport{sheets:{name:string;cells:[string,string][]}[];tab:number;range:string}
export type ScenarioJob={source:string;start:number;step:number;calcImport?:undefined}|{calcImport:CalcImport}
export interface ScenarioReply{rows?:[string,string,string][];flags?:(number|null)[];input?:string;line?:number;code?:string}
export interface RangeReply{rows?:string[][];error?:true}

// Each input starts with a clean Calc grid. Keep only the presentation outputs.
function scenario(source:string,start:number,step:number):ScenarioReply{
 let input:string|undefined
 try{
  const rows:[string,string,string][]=[],flags:(number|null)[]=[]
  for(let i=0;i<=20;i++){
   input=String((Math.round(start*10000)+i*Math.round(step*10000))/10000)
   const grid=new Grid([['A1',input]])
   const {results,writes}=run(source,grid)
   if(writes.has('A1'))throw Error('#INPUT!')
   const result=String(results.get('B1')??''),caption=String(results.get('C1')??'')
   if(!result.trim())throw Error('#OUTPUT!')
   if(result.length>240||caption.length>240)throw Error('#LIMIT!')
   const flag=results.get('D1')
   flags.push(flag===1||flag===0?flag:null)
   rows.push([input,result,caption])
  }
  return {rows,flags}
 }catch(e){
  const {line,message}=e as Error&{line?:number}
  return {input,line,code:message}
 }
}
// Evaluate only an explicitly requested range. Never load workbook scripts.
function values({sheets,tab,range}:CalcImport):RangeReply{
 try{
  const book=sheets.map(s=>({name:s.name,grid:new Grid(s.cells)}))
  link(book)
  const [start,end]=range.split(':'),[x,y]=point(start),[u,v]=point(end)
  if(u<x||v<=y||u-x>=7||v-y>=13)throw Error()
  const rows:string[][]=[]
  for(let r=y;r<=v;r++){
   const line:string[]=[]
   for(let c=x;c<=u;c++)line.push(String(book[tab].grid.show(column(c)+r)??''))
   rows.push(line)
  }
  return {rows}
 }catch{return {error:true}}
}
self.onmessage=({data}:MessageEvent<ScenarioJob>)=>self.postMessage(data.calcImport?values(data.calcImport):scenario(data.source,data.start,data.step))

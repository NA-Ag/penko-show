// Runs every browser suite against the test build, two at a time. Names after the command run only those.
import {spawn} from 'node:child_process'
import fs from 'node:fs'

const still=['browser','file-rail'],helpers=['run','still']
// These read files that an earlier suite leaves in .checks.
const after={clips:'recording',import:'impress'}
const all=fs.readdirSync('tests').filter(f=>f.endsWith('.mjs')).map(f=>f.slice(0,-4)).filter(n=>!helpers.includes(n)).concat('impress')
const names=process.argv.slice(2).length?process.argv.slice(2):all.filter(n=>n!=='impress').sort((a,b)=>(b==='browser')-(a==='browser')||(b==='recording')-(a==='recording'))
if(!process.argv[2])names.splice(names.indexOf('import'),0,'impress')
fs.mkdirSync('.checks',{recursive:true})
const done=new Map()
let failed=0
function run(name){
 const [command,args]=name==='impress'?['python3',['tests/impress.py']]:['node',[...(still.includes(name)?['--import','./tests/still.mjs']:[]),'tests/'+name+'.mjs']]
 return new Promise(resolve=>{
  const child=spawn(command,args,{timeout:170000}),output=[]
  child.stdout.on('data',d=>output.push(d));child.stderr.on('data',d=>output.push(d))
  child.on('error',e=>output.push(Buffer.from(String(e))))
  child.on('close',code=>{
   console.log((code===0?'pass  ':'FAIL  ')+name)
   if(code!==0){failed++;console.log(Buffer.concat(output).toString())}
   resolve()
  })
 })
}
const queue=[...names]
async function worker(){
 for(let name;name=queue.shift();){
  const needs=name==='impress'?'browser':after[name]
  await done.get(needs)
  const task=run(name);done.set(name,task);await task
 }
}
await Promise.all([worker(),worker()])
console.log(names.length-failed+' of '+names.length+' passed')
process.exit(failed?1:0)

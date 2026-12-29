import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import {build,defineConfig,type Plugin,type Rollup} from 'vite'
import {website} from './website'

const local=(name:string)=>path.resolve(import.meta.dirname,name)
const policy="default-src 'none'; img-src data: blob:; media-src blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'"

/** Keeps script text from closing the tag it is stored in. */
const inline=(code:string)=>code.replace(/<\/(script)/gi,'<\\/$1').replace(/<!--/g,'<\\!--')
function parts(output:Rollup.OutputBundle|Rollup.RollupOutput['output']){
 const files=Object.values(output)
 const code=files.find((f):f is Rollup.OutputChunk=>f.type==='chunk'&&f.isEntry)!.code
 const css=files.filter((f):f is Rollup.OutputAsset=>f.type==='asset'&&f.fileName.endsWith('.css')).map(f=>f.source).join('')
 return {code,css}
}
/** Small programs stored inside the editor as text: the player saved with web pages and the Calc worker. */
function embedded(testing:boolean):Plugin{
 const sources:Record<string,string>={
  'virtual:player':testing?'tests/player.ts':'src/player/main.ts',
  'virtual:scenario-worker':'src/player/scenario.ts'
 }
 return {
  name:'embedded',
  resolveId:id=>id in sources?'\0'+id:undefined,
  async load(id){
   const source=sources[id.slice(1)]
   if(id[0]!=='\0'||!source)return
   const result=await build({
    configFile:false,root:import.meta.dirname,logLevel:'warn',
    build:{write:false,rollupOptions:{input:local(source),output:{format:'iife'}}}
   }) as Rollup.RollupOutput
   const code=inline(parts(result.output).code).replace(/\r\n?/g,'\n')
   return 'export default '+JSON.stringify(code)+';export const hash='+JSON.stringify(digest(code))
  }
 }
}
/** Names a script in the page's security policy. */
const digest=(code:string)=>"'sha256-"+createHash('sha256').update(code).digest('base64')+"'"
/** Lets the page run only the scripts it was built with, each named by its hash. */
function lock(source:string){
 const html=source.replace(/\r\n?/g,'\n')
 const hashes=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([,code])=>digest(code))
 return html.replace(/(script-src [^;"]*)'unsafe-inline'/,(_,rule:string)=>rule+hashes.join(' '))
}
/** Writes the whole app to one HTML file that also works from disk. */
function singleFile():Plugin{
 return {
  name:'single-file',apply:'build',enforce:'post',
  generateBundle(_,bundle){
   const {code,css}=parts(bundle)
   const icon='data:image/svg+xml;base64,'+fs.readFileSync(local('src/icon.svg')).toString('base64')
   const source=lock('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><title>Penko Show</title><link rel="icon" href="'+icon+'"><style>'+css+'</style></head><body><div id="root"></div><script>'+inline(code)+'</script></body></html>')
   for(const name of Object.keys(bundle))delete bundle[name]
   for(const fileName of ['index.html','Penko-Show.html','Penko-Present.html'])this.emitFile({type:'asset',fileName,source:fileName==='index.html'?website(source):source})
  }
 }
}

export default defineConfig(({mode})=>({
 plugins:[react(),embedded(mode==='test'),singleFile()],
 // The saved player finds its own styles by the comments in the style sheet.
 build:{cssMinify:false,assetsInlineLimit:Infinity,chunkSizeWarningLimit:8000,rollupOptions:{output:{format:'iife'}}},
 server:{port:3114}
}))

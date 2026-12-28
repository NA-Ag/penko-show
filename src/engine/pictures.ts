import catalogue from '../met/catalog.json'

const bundled=(files:Record<string,string>)=>Object.entries(files).sort(([a],[b])=>a.localeCompare(b)).map(([,data])=>data)
/** Pictures that travel inside the app, as data URLs. */
export const photoAssets=bundled(import.meta.glob<string>('../photos/*.jpg',{query:'?inline',import:'default',eager:true}))
const art=import.meta.glob<string>('../met/*.jpg',{query:'?inline',import:'default',eager:true})
export interface Artwork{id:number;en:string;es:string;artist:string;tags:string;date:string;data:string}
export const museumAssets:Artwork[]=catalogue.map(({id,en,es,artist,tags,date})=>({id,en,es,artist,tags,date,data:art['../met/'+id+'.jpg']}))

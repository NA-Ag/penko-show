/** Interface language. The player for other languages supplies its own word list. */
export let es=false
let words:Partial<Record<string,string>>={}
export function setSpanish(value:boolean){es=value}
export function setWords(list:Partial<Record<string,string>>){words=list}
export const t=(en:string,sp:string)=>es?sp:words[en]||en

/** Types for the parts of Penko Calc's engine that Show uses. */
export type Value=string|number|boolean|null|undefined
export class Grid{
 constructor(cells?:[string,string][])
 show(id:string):Value
}
export function column(n:number):string
export function point(id:string):[x:number,y:number]
export function link(sheets:{name:string;grid:Grid}[]):void

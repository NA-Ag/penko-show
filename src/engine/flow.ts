// Only round-trip the supported IF template. Arbitrary Calc programs remain editable as text.
interface FlowBranch{result:string;caption:string}
export interface FlowPlan{rate:string;op:string;limit:string;yes:FlowBranch;no:FlowBranch}
export function flowSource(v:FlowPlan){
 const path=(b:FlowBranch,n:number)=>'  SET B1 = '+b.result+'\n  SET C1 = "'+b.caption.replaceAll('"','""')+'"\n  SET D1 = '+n
 return 'LET RATE = '+v.rate+'\nIF A1 '+v.op+' '+v.limit+'\n'+path(v.yes,1)+'\nELSE\n'+path(v.no,0)+'\nEND'
}
export function flowRead(source:string):FlowPlan|null{
 const lines=source.split('\n')
 if(lines.length!==10)return null
 const test=/^IF A1 (>=|<=|<>|=|<|>) (.+)$/.exec(lines[1])
 if(!test)return null
 const branch=(i:number)=>({result:lines[i].slice(11),caption:lines[i+1].slice(12,-1).replaceAll('""','"')})
 const v={rate:lines[0].slice(11),op:test[1],limit:test[2],yes:branch(2),no:branch(6)}
 return flowSource(v)===source?v:null
}

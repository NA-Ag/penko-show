import type {Grid,Value} from './engine.js'
/** Runs a Penko Script program on a grid. */
export function run(source:string,grid:Grid):{results:Map<string,Value>;writes:Map<string,Value>}

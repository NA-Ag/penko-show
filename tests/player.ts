// The player saved by the test build. It also names what the browser tests read inside an exported page.
import '../src/player/main'
import * as cues from '../src/engine/cues'
import {pack} from '../src/engine/model'
import {begin,visit} from '../src/engine/navigation'
import {present} from '../src/engine/playback'
import * as session from '../src/engine/session'
import {advance} from '../src/engine/steps'

Object.assign(window,{advance,begin,visit,present,pack})
Object.defineProperties(window,{
 deck:{get:()=>session.deck},playing:{get:()=>session.playing},show:{get:()=>session.show},cueContext:{get:()=>cues.cueContext}
})

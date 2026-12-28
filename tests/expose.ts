// Names the browser tests use to read and change the open presentation. Loaded only by the test build.
import {flushSync} from 'react-dom'
import {copyActions,keyFor,pruneActions} from '../src/engine/actions'
import {checkActivity} from '../src/engine/activities'
import {artList} from '../src/engine/art'
import {briefs} from '../src/engine/briefs'
import {ink} from '../src/engine/colors'
import {collectionDeck,collectionPage,collections} from '../src/engine/collections'
import {animateSlide,composed,starterDecks} from '../src/engine/compose'
import * as cues from '../src/engine/cues'
import {curveSlide,diagramPlan} from '../src/engine/diagrams'
import {button,make} from '../src/engine/dom'
import {drawingSets,drawResource} from '../src/engine/drawings'
import {editorial} from '../src/engine/editorial'
import {readDeck,store} from '../src/engine/files'
import {archive,importPowerPoint} from '../src/engine/import'
import {actionExample,atlasExample,bounceLab,gardenLab,launchLab} from '../src/engine/labs'
import {es,setSpanish,t} from '../src/engine/language'
import {box,connectorParts,decorate,flattened,layout,pack,parseDeck,scene,vectorBox} from '../src/engine/model'
import {modelObject} from '../src/engine/models'
import {begin,visit} from '../src/engine/navigation'
import {calcRows,writerHandout,writerOutline} from '../src/engine/office'
import {paintSurface} from '../src/engine/paint'
import {museumAssets,photoAssets} from '../src/engine/pictures'
import {present} from '../src/engine/playback'
import {png} from '../src/engine/png'
import {powerpoint} from '../src/engine/powerpoint'
import {voiceChain} from '../src/engine/recorder'
import {removeEdgeColour} from '../src/engine/review'
import * as session from '../src/engine/session'
import {advance} from '../src/engine/steps'
import {templateCards} from '../src/engine/templates'
import {dec,zip} from '../src/engine/zip'
import {openAssets} from '../src/editor/dialogs/Assets'
import {openCoach} from '../src/editor/dialogs/Coach'
import {openConnectors,openDiagrams,openGraph} from '../src/editor/dialogs/Diagrams'
import {openCollections} from '../src/editor/dialogs/Gallery'
import {openPaint} from '../src/editor/dialogs/Paint'
import {openTiming} from '../src/editor/dialogs/Timing'
import {personalMedia} from '../src/editor/media'
import {exportPlayer} from '../src/editor/output'
import {start} from '../src/editor/presenter'
import {add,change,current,editor,insert,item,refresh,render,replace} from '../src/editor/store'

const actions={
 add,change,insert,replace,render,start,exportPlayer,
 assetGallery:openAssets,collectionGallery:openCollections,designCoach:openCoach,diagramStudio:openDiagrams,connectorStudio:openConnectors,
 graphStudio:openGraph,timingStudio:openTiming,paintStudio:openPaint
}
// Draw before returning, as the tests read the page straight away.
const drawn=Object.fromEntries(Object.entries(actions).map(([name,fn])=>[name,(...args:unknown[])=>flushSync(()=>Reflect.apply(fn,undefined,args) as unknown)]))
Object.assign(window,drawn,{
 current,item,box,layout,pack,parseDeck,begin,present,advance,visit,powerpoint,importPowerPoint,png,flattened,composed,scene,decorate,
 collections,editorial,briefs,collectionDeck,collectionPage,bounceLab,launchLab,gardenLab,atlasExample,actionExample,starterDecks,templateCards,
 calcRows,writerHandout,writerOutline,archive,dec,zip,paintSurface,removeEdgeColour,make,button,ink,drawResource,modelObject,checkActivity,
 connectorParts,pruneActions,copyActions,keyFor,animateSlide,voiceChain,vectorBox,diagramPlan,curveSlide,t,readDeck,store,
 photoAssets,museumAssets,artList,drawingSets,personalMedia
})
const shared=(key:'index'|'page'|'tab'|'picked'|'dirty'|'past'|'future'):PropertyDescriptor=>({get:()=>editor[key],set:(value:never)=>{editor[key]=value}})
Object.defineProperties(window,{
 deck:{get:()=>session.deck,set:session.setDeck},es:{get:()=>es,set:(value:boolean)=>{setSpanish(value);refresh()}},
 index:shared('index'),page:shared('page'),tab:shared('tab'),picked:shared('picked'),dirty:shared('dirty'),past:shared('past'),future:shared('future'),
 playing:{get:()=>session.playing},audience:{get:()=>session.audience},show:{get:()=>session.show},menu:{get:()=>document.querySelector('#menu')},
 cueContext:{get:()=>cues.cueContext}
})

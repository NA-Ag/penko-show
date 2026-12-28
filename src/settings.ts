import {es,setSpanish} from './engine/language'
import {preference} from './saving/preferences'

// Imported first, so the page starts with the language and colours chosen last time.
setSpanish(navigator.language.startsWith('es'))
setSpanish(preference('spanish',es))
document.documentElement.classList.toggle('dark',preference('dark',false))

import type {Platform} from './port.ts'
export const local: Platform = {active(playing){document.body.dataset.playing=String(playing)}}

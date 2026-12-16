// A macrotask boundary lets pending input, asset decoders and paints run between builds.
export function yieldToBrowser(){
 const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler
 return scheduler?.yield?.()??new Promise<void>(resolve=>setTimeout(resolve,0))
}

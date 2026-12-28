import icon from '../icon.svg?raw'

/** The mascot's pixels, read from the app icon: x, y, width, height and colour. */
export const mascotPixels=Array.from(icon.split('<rect x="7" y="8" width="9"')[0].matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#[a-f0-9]+)"/gi),
 m=>[...m.slice(1,5).map(Number),m[5]] as [number,number,number,number,string])

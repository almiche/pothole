import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

export default ({command})=>{
 const parts=[]
 if(command==='build'){
  const city=readFileSync(new URL('./public/montreal.glb',import.meta.url))
  const size=1024*1024
  for(let offset=0;offset<city.length;offset+=size){
   const source=city.subarray(offset,offset+size)
   const hash=createHash('sha256').update(source).digest('hex').slice(0,16)
   parts.push({fileName:'assets/city-'+hash+'.bin',source})
  }
 }
 return {
  base:'./',build:{assetsInlineLimit:16384},
  define:{cityParts:JSON.stringify(parts.map(part=>'./'+part.fileName))},
  plugins:[{
   name:'city-download-fallback',
   generateBundle(){
    for(const part of parts)this.emitFile({type:'asset',...part})
   }
  }]
 }
}

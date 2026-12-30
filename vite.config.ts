import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import {viteSingleFile} from 'vite-plugin-singlefile'
export default defineConfig(({mode})=>({
  base:'./', plugins:[vue(),...(mode==='web'?[]:[viteSingleFile()])],
  server:{watch:{ignored:['**/quality/.tmp/**','**/quality/device/**']}},
  build:{target:'es2020',cssCodeSplit:false,assetsInlineLimit:mode==='web'?0:10000000,
    outDir:mode==='web'?'dist-web':'dist'}
}))

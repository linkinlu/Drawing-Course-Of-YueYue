import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import {viteSingleFile} from 'vite-plugin-singlefile'
export default defineConfig({
  base:'./', plugins:[vue(),viteSingleFile()],
  server:{watch:{ignored:['**/quality/.tmp/**','**/quality/device/**']}},
  build:{target:'es2020',cssCodeSplit:false,assetsInlineLimit:10000000}
})

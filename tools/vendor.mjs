import {build} from 'esbuild';
import {copyFileSync,mkdirSync} from 'node:fs';

const dir='src/BeyondTheMap.Module/wwwroot/vendor';
mkdirSync(dir,{recursive:true});
await build({
    stdin:{contents:"export { WebGLRenderer, Scene, OrthographicCamera, PlaneGeometry, Mesh, Texture, ShaderMaterial, LinearFilter } from 'three'",resolveDir:process.cwd()},
    bundle:true,format:'iife',globalName:'Plate3D',minify:true,target:'es2021',outfile:dir+'/plate.js',
    banner:{js:'/*! Three.js, MIT license. See three.LICENSE.txt */'}
});
copyFileSync('node_modules/three/LICENSE',dir+'/three.LICENSE.txt');
for(const [family,weights] of [['cinzel',[700]],['alegreya-sans',[500,700]]]){
    let src='node_modules/@fontsource/'+family;
    copyFileSync(src+'/LICENSE',dir+'/'+family+'.LICENSE.txt');
    for (const weight of weights) copyFileSync(src+'/files/'+family+'-latin-'+weight+'-normal.woff2',dir+'/'+family+'-'+weight+'.woff2');
}

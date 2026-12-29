import base64,sys
import glob
K='dot,fire,water,ice,stone,slime,wood,gilt,happy,iron,angry,steam,sad,scared,mercury,diamond'.split(',')
art='const Rig = (() => {\n'+open('art/kit.js').read().replace('"use strict";','')+'\n'+'\n'.join(open('art/chars/%s.js'%k).read() for k in K)+'\n'+open('art/rig.js').read()+'\nRig.ART = ART; return Rig; })();\n'+'const Dots = (() => {\n'+open('dots/stage.js').read()+'\n'+''.join(open('dots/chars/%s.js'%k).read() for k in K)+'\nreturn { LIVE, Body, Paint, MOODS }; })();\n'+open('art/adapter.js').read()
src=lambda f: art if f=='art.js' else open(f).read()
js='\n'.join(src(f) for f in ['core.js','logo.js','game.js','sound.js','foes.js','things.js','new_worlds.js','new_boosts.js','universes.js','pals.js','art.js','demo.js','screens.js','main.js']).replace('"use strict";','')
h=open('page.html').read().replace('__FONT__',base64.b64encode(open('font.woff2','rb').read()).decode()).replace('__JS__','"use strict";{\n'+js+'\n}')
open(sys.argv[1] if len(sys.argv)>1 else '../app/src/main/assets/index.html','w').write(h); print(len(h)//1024,'KB')

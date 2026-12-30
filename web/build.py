import base64,sys
js='\n'.join(open(f,encoding='utf-8').read() for f in ['core.js','logo.js','game.js','sound.js','foes.js','things.js','universes.js','pals.js','dot.js','spirits.js','magic.js','demo.js','screens.js','main.js']).replace('"use strict";','')
h=open('page.html',encoding='utf-8').read().replace('__FONT__',base64.b64encode(open('font.woff2','rb').read()).decode()).replace('__JS__','"use strict";{\n'+js+'\n}')
open(sys.argv[1] if len(sys.argv)>1 else '../app/src/main/assets/index.html','w',encoding='utf-8',newline='\n').write(h); print(len(h)//1024,'KB')

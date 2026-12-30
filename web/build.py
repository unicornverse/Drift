import base64,sys
js='\n'.join(open(f).read() for f in ['core.js','logo.js','game.js','sound.js','foes.js','things.js','universes.js','pals.js','demo.js','screens.js','main.js']).replace('"use strict";','')
h=open('page.html').read().replace('__FONT__',base64.b64encode(open('font.woff2','rb').read()).decode()).replace('__JS__','"use strict";{\n'+js+'\n}')
open(sys.argv[1] if len(sys.argv)>1 else '../app/src/main/assets/index.html','w').write(h); print(len(h)//1024,'KB')

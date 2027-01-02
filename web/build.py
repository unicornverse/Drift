import base64,glob,hashlib,os,sys
js='\n'.join(open(f,encoding='utf-8').read() for f in ['core.js','logo.js','game.js','moves.js','journey.js','boosts.js','ladder.js','first.js','well.js','joy.js','joy_a.js','joy_b.js','joy_c.js','gold.js','sound.js','toys.js','foes.js','things.js','ground.js',*sorted(os.path.basename(p) for p in glob.glob('at_*.js')),'universes.js','feel.js','pals.js','soft.js','dot.js','spirits.js','magic.js','demo.js','story.js','screens.js','ready.js','paint.js','main.js']).replace('"use strict";','')
A=sorted(p for p in glob.glob('../art/out/*.webp') if not os.path.basename(p).startswith('k_')); # k_: the king of the old story, not used any more
js='const ART = {'+','.join('"%s":"data:image/webp;base64,%s"'%(os.path.basename(p)[:-5],base64.b64encode(open(p,'rb').read()).decode()) for p in A)+'};\n'+js # painted pictures, see art/
js=js.replace('__BUILD__',hashlib.md5(js.encode()).hexdigest()[:10]) # ready.js: a new game is made ready once
h=open('page.html',encoding='utf-8').read().replace('__FONT__',base64.b64encode(open('font.woff2','rb').read()).decode()).replace('__JS__','"use strict";{\n'+js+'\n}')
open(sys.argv[1] if len(sys.argv)>1 else '../app/src/main/assets/index.html','w',encoding='utf-8',newline='\n').write(h); print(len(h)//1024,'KB')

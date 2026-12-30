# Measures the character pages, the demos and a run on the real phone, frame by frame. python phone_bench.py makes bench.html: the game with bench.js in it.
# Put it for a moment in the place of app/src/main/assets/index.html, start the watcher (tools/build-watch-all.bat), then write tools/adb.flag:
#   shell am force-stop com.jigar.drift / shell logcat -c / shell am start -n com.jigar.drift/.MainActivity / shell sleep 98 / logcat -d -s chromium:I
# and an empty tools/install.flag. The answer (lines with BENCH) is in tools/adb-out.txt. Afterwards run web/build.py again and install: the real game must be back.
import os
H=os.path.dirname(os.path.abspath(__file__)); h=open(os.path.join(H,'../../app/src/main/assets/index.html'),encoding='utf-8').read(); b=open(os.path.join(H,'bench.js'),encoding='utf-8').read()
h=h.replace("s = { c, w: c.width / D, h: c.height / D, at: V.t };","s = { c, w: c.width / D, h: c.height / D, at: V.t, at0: V.t };"); j=h.rindex('}',0,h.rindex('</script>'))
open(os.path.join(H,'out','bench.html'),'w',encoding='utf-8',newline='\n').write(h[:j]+b+h[j:])

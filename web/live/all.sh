# all.sh MODE keys... : one picture under the other
M=$1; shift; for k in "$@"; do python3 film.py $k $M out/$k-$M.png 2>&1 | grep ERR; done; python3 -c "
import sys; from PIL import Image
a=[Image.open(f'out/{k}-$M.png').convert('RGB') for k in sys.argv[1:]]; h=a[0].height; o=Image.new('RGB',(a[0].width,h*len(a))); [o.paste(i,(0,h*n)) for n,i in enumerate(a)]; o.save('out/all-$M.png')" "$@"

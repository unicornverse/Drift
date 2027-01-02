# python tools/make-apk.py 47 5.11.0 : the app file without Android Studio, from tools/Drift.apk (or the app file named as third word) and the page in app/src/main/assets. Writes tools/Drift-5.11.0.apk. Needs: pip install cryptography
# Same app shell, new game page and version, signed (APK signature scheme v2) with the project's debug key.
import zipfile,struct,os,hashlib,io,sys
from cryptography.hazmat.primitives.serialization import pkcs12,Encoding,PublicFormat
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import hashes
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')+'../'; src=zipfile.ZipFile(R+(sys.argv[3] if len(sys.argv)>3 else 'tools/Drift.apk'))
CODE,NAME=int(sys.argv[1]),sys.argv[2]; m=bytearray(src.read('AndroidManifest.xml')); n_,=struct.unpack_from('<I',m,16); so,=struct.unpack_from('<I',m,28); assert not struct.unpack_from('<I',m,24)[0]&256 # the texts are two bytes a letter
T=lambda i:(lambda p:m[p+2:p+2+2*struct.unpack_from('<H',m,p)[0]].decode('utf-16le'))(8+so+struct.unpack_from('<I',m,36+4*i)[0]); q=8+struct.unpack_from('<I',m,12)[0]
while struct.unpack_from('<H',m,q)[0]!=0x102 or T(struct.unpack_from('<I',m,q+20)[0])!='manifest': q+=struct.unpack_from('<I',m,q+4)[0]
for k in range(struct.unpack_from('<H',m,q+28)[0]):
    a=q+36+20*k; name=T(struct.unpack_from('<I',m,a+4)[0])
    if name=='versionCode': struct.pack_into('<I',m,a+16,CODE)
    if name=='versionName':
        i,=struct.unpack_from('<I',m,a+16); p=8+so+struct.unpack_from('<I',m,36+4*i)[0]; old,=struct.unpack_from('<H',m,p); assert len(NAME)<=old,'the name is too long for this app file'; m[p:p+4+2*old]=struct.pack('<H',len(NAME))+NAME.encode('utf-16le')+b'\0'*(2+2*(old-len(NAME)))
buf=io.BytesIO(); out=zipfile.ZipFile(buf,'w')
for i in src.infolist():
    if i.filename.startswith('META-INF/') and i.filename.endswith(('.SF','.RSA','.MF')): continue
    d=bytes(m) if i.filename=='AndroidManifest.xml' else open(R+'app/src/main/assets/index.html','rb').read() if i.filename=='assets/index.html' else src.read(i)
    n=zipfile.ZipInfo(i.filename,(1981,1,1,1,1,2)); n.compress_type=i.compress_type; n.external_attr=i.external_attr; n.create_system=0
    if i.compress_type==0:
        pad=-(buf.tell()+30+len(i.filename))%4
        if pad: n.extra=b'\0'*pad
    out.writestr(n,d)
out.close(); z=buf.getvalue()
eo=z.rfind(b'PK\5\6'); cs,co=struct.unpack_from('<II',z,eo+12); A,B,C=z[:co],z[co:eo],z[eo:]
lp=lambda b:struct.pack('<I',len(b))+b
ch=[]
for s in(A,B,C):
    for k in range(0,len(s),1<<20): c=s[k:k+(1<<20)]; ch.append(hashlib.sha256(b'\xa5'+struct.pack('<I',len(c))+c).digest())
dig=hashlib.sha256(b'\x5a'+struct.pack('<I',len(ch))+b''.join(ch)).digest()
key,cert,_=pkcs12.load_key_and_certificates(open(R+'tools/debug.keystore','rb').read(),b'android')
der=cert.public_bytes(Encoding.DER); ALG=0x0103
sd=lp(lp(struct.pack('<I',ALG)+lp(dig)))+lp(lp(der))+lp(b'')
sig=key.sign(sd,padding.PKCS1v15(),hashes.SHA256())
signer=lp(sd)+lp(lp(struct.pack('<I',ALG)+lp(sig)))+lp(key.public_key().public_bytes(Encoding.DER,PublicFormat.SubjectPublicKeyInfo))
v2=lp(lp(signer)); pair=struct.pack('<QI',len(v2)+4,0x7109871a)+v2
size=len(pair)+24; blk=struct.pack('<Q',size)+pair+struct.pack('<Q',size)+b'APK Sig Block 42'
C=bytearray(C); struct.pack_into('<I',C,16,co+len(blk))
open(R+'tools/Drift-'+NAME+'.apk','wb').write(A+blk+B+bytes(C)); print('cert',hashlib.sha256(der).hexdigest())

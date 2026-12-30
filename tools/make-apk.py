# python tools/make-apk.py : the app file without Android Studio. Change the version code (37) and name ('5.3.1', at most 6 letters) below first. Needs: pip install cryptography
# Same app shell, new game page and version, signed (APK signature scheme v2) with the project's debug key.
import zipfile,struct,os,hashlib,io
from cryptography.hazmat.primitives.serialization import pkcs12,Encoding,PublicFormat
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import hashes
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')+'../'; src=zipfile.ZipFile(R+'tools/Drift.apk')
m=bytearray(src.read('AndroidManifest.xml')); assert struct.unpack_from('<I',m,1912+16)[0]==30; struct.pack_into('<I',m,1912+16,37)
so,=struct.unpack_from('<I',m,28); o,=struct.unpack_from('<I',m,36+4*24); p=8+so+o; assert m[p+2:p+14].decode('utf-16le')=='4.11.1'; m[p:p+16]=struct.pack('<H',5)+'5.3.1'.encode('utf-16le')+b'\0'*4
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
open(R+'tools/Drift-5.0.apk','wb').write(A+blk+B+bytes(C)); print('cert',hashlib.sha256(der).hexdigest())

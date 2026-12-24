/* Makes the Batman 2 heroes on the player's own device, out of his own two games. Holds only code. */
// the same sums on every device: browsers do not agree on the last digit of a sine, and friends need exactly the same heroes. Built only from + - * / and square roots
(function(){
const PIO2=1.5707963267341256,T1=6.077100506506192e-11;
const ks=x=>{const z=x*x;return x+x*z*(-1.66666666666666324348e-01+z*(8.33333333332248946124e-03+z*(-1.98412698298579493134e-04+z*(2.75573137070700676789e-06+z*(-2.50507602534068634195e-08+z*1.58969099521155010221e-10)))));};
const kc=x=>{const z=x*x;return 1-(z/2-z*z*(4.16666666666666019037e-02+z*(-1.38888888888741095749e-03+z*(2.48015872894767294178e-05+z*(-2.75573143513906633035e-07+z*(2.08757232129817482790e-09+z*-1.13596475577881948265e-11))))));};
const red=(x,c)=>{const n=Math.floor(x/1.5707963267948966+.5),r=x-n*PIO2-n*T1,q=((n+c)%4+4)%4;return q===0?ks(r):q===1?kc(r):q===2?-ks(r):-kc(r);};
const H=[.46364760900080609352,.78539816339744827900,.98279372324732905408,1.57079632679489655800],A=[3.33333333333329318027e-01,-1.99999999998764832476e-01,1.42857142725034663711e-01,-1.11111104054623557880e-01,9.09088713343650656196e-02,-7.69187620504482999495e-02,6.66107313738753120669e-02,-5.83357013379057348645e-02,4.97687799461593236017e-02,-3.65315727442169155270e-02,1.62858201153657823623e-02];
const atan=x=>{if(x!==x)return x;const neg=x<0;if(neg)x=-x;let id=-1;if(x>=1e18)return neg?-H[3]:H[3];if(x>=.4375){if(x<.6875){id=0;x=(2*x-1)/(2+x);}else if(x<1.1875){id=1;x=(x-1)/(x+1);}else if(x<2.4375){id=2;x=(x-1.5)/(1+1.5*x);}else{id=3;x=-1/x;}}const z=x*x;let s=0;for(let i=10;i>=0;i--)s=A[i]+z*s;const r=id<0?x-x*z*s:H[id]+(x-x*z*s);return neg?-r:r;};
const atan2=(y,x)=>{if(x!==x||y!==y)return NaN;if(y===0)return x>0||Object.is(x,0)?y:Object.is(y,-0)?-Math.PI:Math.PI;if(x===0)return y>0?H[3]:-H[3];const a=atan(Math.abs(y/x)),r=x>0?a:Math.PI-a;return y>0?r:-r;};
const D={sin:x=>red(x,0),cos:x=>red(x,1),atan,atan2,asin:x=>x>=1?H[3]:x<=-1?-H[3]:atan(x/Math.sqrt(1-x*x)),acos:x=>x>=1?0:x<=-1?Math.PI:H[3]-atan(x/Math.sqrt(1-x*x)),hypot:(...l)=>{let s=0;for(const v of l)s+=v*v;return Math.sqrt(s);}};
for(const k in D)Math[k]=D[k];
})();

// small 4x4 matrix kit (row vectors, like the game: v*M)
(function(){const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mul=(a,b)=>{const r=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)r[4*i+j]=a[4*i]*b[j]+a[4*i+1]*b[4+j]+a[4*i+2]*b[8+j]+a[4*i+3]*b[12+j];return r;};
const inv=m=>{const a=m[0],b=m[1],c=m[2],d=m[4],e=m[5],f=m[6],g=m[8],h=m[9],i=m[10],A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=1/(a*A+b*B+c*C),r=[A*D,(c*h-b*i)*D,(b*f-c*e)*D,0,B*D,(a*i-c*g)*D,(c*d-a*f)*D,0,C*D,(b*g-a*h)*D,(a*e-b*d)*D,0,0,0,0,1];for(let j=0;j<3;j++)r[12+j]=-(m[12]*r[j]+m[13]*r[4+j]+m[14]*r[8+j]);return r;};
const pt=(m,x,y,z)=>[x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14]];const dir=(m,x,y,z)=>[x*m[0]+y*m[4]+z*m[8],x*m[1]+y*m[5]+z*m[9],x*m[2]+y*m[6]+z*m[10]];
const rot=(x,y,z)=>{const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);return mul(mul([1,0,0,0,0,a,b,0,0,-b,a,0,0,0,0,1],[c,0,-d,0,0,1,0,0,d,0,c,0,0,0,0,1]),[e,f,0,0,-f,e,0,0,0,0,1,0,0,0,0,1]);};
const flip=m=>{const r=m.slice();r[2]=-r[2];r[6]=-r[6];r[8]=-r[8];r[9]=-r[9];r[14]=-r[14];return r;};
const M4={I,mul,inv,pt,dir,rot,flip};if(typeof module!=='undefined')module.exports=M4;else self.M4=M4;})();

// Reader for the user's own LEGO Batman 2 files (PC). No game data in here, only how to read it.
(function(){
const td=new TextDecoder('latin1');
const half=(()=>{const t=new Float32Array(65536);for(let h=0;h<65536;h++){const s=h>>15?-1:1,e=h>>10&31,m=h&1023;t[h]=e===0?s*m*2**-24:e===31?0:s*(1+m/1024)*2**(e-15);}return t;})();
// --- LZ2K: LZH with an 8K window
function lz2k(I,n,O,o0,m){let ip=0,bb=0,bn=0,blk=0,p=0;const NC=510,NT=19,NP=14,cl=new Uint8Array(NC),pl=new Uint8Array(NT),cc=lz2k.cc||(lz2k.cc=new Uint16Array(65536)),pc=lz2k.pc||(lz2k.pc=new Uint16Array(65536));
 const peek=k=>{while(bn<k){bb=(bb<<8|(ip<n?I[ip]:0))>>>0;ip++;bn+=8;}return bb>>>(bn-k)&((1<<k)-1);};   // k<=16, bn<=24
 const drop=k=>{bn-=k;bb&=(1<<bn)-1;},get=k=>{if(!k)return 0;const v=peek(k);drop(k);return v;};
 const mk=(N,len,t)=>{const c=new Int32Array(18),st=new Int32Array(18);for(let i=0;i<N;i++)c[len[i]]++;for(let i=1;i<=16;i++)st[i+1]=st[i]+(c[i]<<(16-i));if(st[17]!==65536)throw Error('packed file is damaged');for(let i=0;i<N;i++){const l=len[i];if(l){const w=1<<(16-l);t.fill(i,st[l],st[l]+w);st[l]+=w;}}};
 const rp=(nn,nb,sp)=>{const k=get(nb);if(!k){pl.fill(0);pc.fill(get(nb));return;}let i=0;while(i<k&&i<nn){let c=peek(3);if(c===7){get(3);while(get(1)&&c<17)c++;}else get(3);pl[i++]=c;if(i===sp){let z=get(2);while(z-->0&&i<nn)pl[i++]=0;}}while(i<NT)pl[i++]=0;mk(nn,pl,pc);};
 const rc=()=>{const k=get(9);if(!k){cl.fill(0);cc.fill(get(9));return;}let i=0;while(i<k&&i<NC){const c=pc[peek(16)];drop(pl[c]);if(c<=2){let z=c===0?1:c===1?get(4)+3:get(9)+20;while(z-->0&&i<NC)cl[i++]=0;}else cl[i++]=c-2;}while(i<NC)cl[i++]=0;mk(NC,cl,cc);};
 while(p<m){if(!blk){blk=get(16);if(!blk)throw Error('packed file is damaged');rp(NT,5,3);rc();rp(NP,4,-1);}
  blk--;const c=cc[peek(16)];drop(cl[c]);if(c<256)O[o0+p++]=c;else{let l=c-253,j=pc[peek(16)];drop(pl[j]);if(j)j=(1<<(j-1))+get(j-1);let q=p-j-1;while(l-->0&&p<m){O[o0+p]=q<0?0:O[o0+q];p++;q++;}}}}
// --- Deflate_v1.0: deflate, block types 0=own tables 1=fixed 2=stored
function dflt(I,ip,O){let bb=0,bn=0,p=0;const need=k=>{while(bn<k){bb|=(I[ip++]||0)<<bn;bn+=8;}},bits=k=>{if(!k)return 0;need(k);const v=bb&((1<<k)-1);bb>>>=k;bn-=k;return v;};
 const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],OD=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
 const mk=(l,a,n)=>{const c=new Uint16Array(16),o=new Uint16Array(16),s=new Uint16Array(n);for(let i=0;i<n;i++)c[l[a+i]]++;c[0]=0;for(let i=1;i<15;i++)o[i+1]=o[i]+c[i];for(let i=0;i<n;i++)if(l[a+i])s[o[l[a+i]]++]=i;return{c,s};};
 const dec=h=>{let c=0,f=0,x=0;for(let l=1;l<16;l++){c|=bits(1);const k=h.c[l];if(c-f<k)return h.s[x+c-f];x+=k;f=(f+k)<<1;c<<=1;}throw Error('packed file is damaged');};
 for(let last=0;!last&&p<O.length;){last=bits(1);const t=bits(2);if(t===2){bits(bn&7);let k=bits(16);bits(16);while(k--&&p<O.length)O[p++]=bits(8);continue;}
  const l=new Uint8Array(320);let a,b;if(t===1){for(let i=0;i<288;i++)l[i]=i<144?8:i<256?9:i<280?7:8;a=mk(l,0,288);b=mk(new Uint8Array(32).fill(5),0,32);}
  else{const hl=bits(5)+257,hd=bits(5)+1,hc=bits(4)+4,q=new Uint8Array(19);for(let i=0;i<hc;i++)q[OD[i]]=bits(3);const c=mk(q,0,19);let i=0;while(i<hl+hd){const y=dec(c);if(y<16)l[i++]=y;else{let r,v=0;if(y===16){v=l[i-1];r=3+bits(2);}else if(y===17)r=3+bits(3);else r=11+bits(7);while(r--&&i<320)l[i++]=v;}}a=mk(l,0,hl);b=mk(l,hl,hd);}
  for(;;){let y=dec(a);if(y<256){if(p>=O.length)return O;O[p++]=y;}else if(y===256)break;else{y-=257;let k=LB[y]+bits(LE[y]),d=dec(b);d=DB[d]+bits(DE[d]);while(k--&&p<O.length){O[p]=O[p-d];p++;}}}}
 return O;}
// --- the big archive
class Dat{
 static async open(rd,size){const h=await rd(0,64),v=new DataView(h.buffer,h.byteOffset);let o=v.getUint32(0,true);const n=v.getUint32(4,true);if(!(o+n<=size&&n>1000&&n<4e6))return null;
  const x=await rd(o,n),d=new DataView(x.buffer,x.byteOffset,x.length);if(d.getInt32(0,true)!==-4)return null;const nf=d.getInt32(4,true),s=new Dat;s.rd=rd;s.e=[];let p=8;
  for(let i=0;i<nf;i++,p+=16){const pk=d.getUint32(p+12,true);s.e.push([d.getUint32(p,true)*256+(pk>>>24),d.getUint32(p+4,true),d.getUint32(p+8,true)]);}
  const nn=d.getUint32(p,true),NI=p+4;p=NI+nn*8;const ns=d.getUint32(p,true),NO=p+4;p=NO+ns;const ix=new Map;for(let i=0;i<nf;i++)ix.set(d.getUint32(p+4*i,true),i);
  const P=[];let full='',k=0;s.f=new Map;for(let i=0;i<nf;i++){let nm='',nx;do{nx=d.getInt16(NI+k*8,true);const pv=d.getInt16(NI+k*8+2,true),of=d.getInt32(NI+k*8+4,true);nm='';if(of>=0){let e=NO+of;while(x[e])e++;nm=td.decode(x.subarray(NO+of,e));if(nm.charCodeAt(0)>=0xf0)nm='';}
    if(pv)full=P[pv]||'';P[k]=full;if(nx>0){const t=P[pv]||'';if(t&&full.endsWith('\\'+t+'\\'))full=full.slice(0,-t.length-1);if(nm)full+=nm+'\\';}k++;}while(nx>0);
   const N=(full+nm).replace(/^\\/,'');let c=0x811c9dc5;const U=N.toUpperCase();for(let j=0;j<U.length;j++)c=Math.imul(c^U.charCodeAt(j),0x199933)>>>0;if(ix.has(c))s.f.set(N.toLowerCase(),ix.get(c));}
  return s;}
 // Batman 1 (PSP): older kind of index
 static async open1(rd,size){const h=await rd(0,8),hv=new DataView(h.buffer,h.byteOffset);let o=hv.getInt32(0,true);const n=hv.getUint32(4,true);o=o<0?-256*o:o;if(!(o+n<=size&&n>1000&&n<4e6))return null;const x=await rd(o,n),d=new DataView(x.buffer,x.byteOffset,x.length),ver=d.getInt32(0,true),nf=d.getInt32(4,true),sc=ver<-1?256:1,s=new Dat;s.rd=rd;s.e=[];s.f=new Map;
  for(let i=0;i<nf;i++)s.e.push([d.getUint32(8+16*i,true)*sc,d.getUint32(12+16*i,true),d.getUint32(16+16*i,true)]);const p=12+16*nf,nn=d.getUint32(p-4,true),q=p+8*nn+4,nm=k=>{const a=q+d.getUint32(p+8*k+4,true);let e=a;while(x[e])e++;return td.decode(x.subarray(a,e));},seen=new Set,todo=[[d.getInt16(p,true),'']];
  while(todo.length){let[k,path]=todo.pop();while(k>0&&k<nn&&!seen.has(k)){seen.add(k);const c=d.getInt16(p+8*k,true);if(c>0)todo.push([c,path+nm(k)+'\\']);else s.f.set((path+nm(k)).toLowerCase(),-c);k=d.getInt16(p+8*k+2,true);}}return s;}
 has(n){return this.f.has(n.toLowerCase());}
 async read(n){const i=this.f.get(n.toLowerCase());if(i===undefined)throw Error('missing file: '+n);const [a,z,s]=this.e[i],d=await this.rd(a,z);if(!(d[0]===76&&d[1]===90&&d[2]===50&&d[3]===75))return d.slice(0,s);
  const O=new Uint8Array(s),v=new DataView(d.buffer,d.byteOffset);let q=0,p=0;while(q+12<=z&&p<s){const o=v.getUint32(q+4,true),c=v.getUint32(q+8,true);q+=12;if(o===c)O.set(d.subarray(q,q+c),p);else lz2k(d.subarray(q,q+c),c,O,p,o);p+=o;q+=c;}return O;}}
// --- parts lists (.cd) and move lists (.as): files that describe themselves
function selfdesc(x){const v=new DataView(x.buffer,x.byteOffset,x.length),u=o=>v.getUint32(o,true),str=o=>{const l=u(o);let e=o+4;while(e<o+4+l&&x[e])e++;return[td.decode(x.subarray(o+4,e)),o+4+l];};
 const T=[],C=[],R=[];const node=o=>{const n=u(o),[s,p]=str(o+4);return{s,p,e:o+n};};
 let o=0;const top=[];while(o<x.length){const n=node(o);top.push(n);if(n.s==='TypeList'){let p=n.p;const k=u(p);p+=4;for(let i=0;i<k;i++){const m=node(p),[t,q]=str(m.p);T.push([t,v.getInt32(q,true)]);p=m.e;}}
  else if(n.s==='ClassList'){let p=n.p;const k=u(p);p+=4;for(let i=0;i<k;i++){const m=node(p);let[t,q]=str(m.p);const c={name:t,props:[]};C.push(c);while(q<m.e){const a=node(q);if(a.s==='Types'){let r=a.p;const w=u(r);r+=4;for(let j=0;j<w;j++){const ty=u(r),[pn,z]=str(r+4);c.props.push([pn,ty]);r=z+16;}}if(a.e<=q)break;q=a.e;}p=m.e;}}
  if(n.e<=o)break;o=n.e;}
 // objects: find every list of objects of one class
 const L={};for(let i=0;i+13<x.length;i++)if(x[i]===5&&!x[i+1]&&x[i+4]===79&&x[i+5]===76&&x[i+6]===83&&x[i+7]===84&&!x[i+8]){const c=v.getUint16(i+9,true),k=u(i+11);if(!C[c]||k>4096)continue;let p=i+15;const l=L[C[c].name]||(L[C[c].name]=[]);
   for(let j=0;j<k;j++){const m=node(p);if(m.s!=='MOBJ')break;let q=m.p+3;const b={};for(const[pn,ty]of C[c].props){const[tn,sz]=T[ty]||[];if(tn==='String'){const r=str(q);b[pn]=r[0];q=r[1];}else if(tn==='Int'){b[pn]=v.getInt32(q,true);q+=4;}else if(tn==='Char'){b[pn]=v.getInt8(q);q++;}else if(tn==='Short'){b[pn]=v.getInt16(q,true);q+=2;}else if(tn==='Float'){b[pn]=v.getFloat32(q,true);q+=4;}else if(tn==='Int64'){b[pn]=[u(q),u(q+4)];q+=8;}
      else if(sz>0&&sz%4===0&&/^(Colour3|Vec3|Vec4|Mtx)$/.test(tn)){b[pn]=Array.from({length:sz/4},(_,g)=>v.getFloat32(q+4*g,true));q+=sz;}else break;if(q>m.e)break;}
     b._at=m.p;b._end=m.e;l.push(b);p=m.e;}}
 return{T,C,L};}
// --- pictures
function dds(x){const v=new DataView(x.buffer,x.byteOffset,x.length);if(v.getUint32(0,true)!==0x20534444)throw Error('not a picture');const h=v.getUint32(12,true),w=v.getUint32(16,true),f=v.getUint32(84,true),O=new Uint8Array(w*h*4);let p=128;
 if(f===0x31545844||f===0x35545844||f===0x33545844){const five=f!==0x31545844,c=[[],[],[],[]];for(let y=0;y<h;y+=4)for(let q=0;q<w;q+=4){let A=null;if(five){A=new Uint8Array(16);if(f===0x35545844){const a0=x[p],a1=x[p+1],a=[a0,a1];for(let i=1;i<7;i++)a.push(a0>a1?((7-i)*a0+i*a1)/7:i<5?((5-i)*a0+i*a1)/5:i===5?0:255);let b=0,n=0,r=p+2;for(let i=0;i<16;i++){if(n<3){b|=x[r++]<<n;n+=8;}A[i]=a[b&7];b>>=3;n-=3;}}else for(let i=0;i<16;i++)A[i]=(x[p+(i>>1)]>>(i&1)*4&15)*17;p+=8;}
   const a=v.getUint16(p,true),b=v.getUint16(p+2,true),e=v.getUint32(p+4,true);p+=8;const s=(z,t)=>{t[0]=(z>>11)*255/31;t[1]=(z>>5&63)*255/63;t[2]=(z&31)*255/31;t[3]=255;};s(a,c[0]);s(b,c[1]);for(let i=0;i<3;i++)if(a>b||five){c[2][i]=(2*c[0][i]+c[1][i])/3;c[3][i]=(c[0][i]+2*c[1][i])/3;}else{c[2][i]=(c[0][i]+c[1][i])/2;c[3][i]=0;}c[2][3]=255;c[3][3]=a>b||five?255:0;
   for(let i=0;i<16;i++){const X=q+(i&3),Y=y+(i>>2);if(X>=w||Y>=h)continue;const t=c[e>>>2*i&3],o=4*(Y*w+X);O[o]=t[0]+.5;O[o+1]=t[1]+.5;O[o+2]=t[2]+.5;O[o+3]=A?A[i]:t[3];}}}
 else{const bpp=v.getUint32(88,true)>>3,M=[92,96,100,104].map(o=>v.getUint32(o,true)),S=M.map(m=>m?31-Math.clz32(m&-m):0);for(let i=0;i<w*h;i++){let z=0;for(let k=0;k<bpp;k++)z|=x[p++]<<8*k;z>>>=0;for(let k=0;k<4;k++)O[4*i+k]=M[k]?((z&M[k])>>>S[k])*255/(M[k]>>>S[k]):k===3?255:0;}}
 return{w,h,px:O};}
// --- models (.ghg/.gsc, NU20, big endian)
const SZ={2:8,3:12,4:16,5:4,6:8,7:4,8:4,9:4};
function model(x){const v=new DataView(x.buffer,x.byteOffset,x.length),I=o=>v.getUint32(o),find=(t,a=0)=>{const c=[...t].map(q=>q.charCodeAt(0));for(let i=a;i<x.length-4;i++)if(x[i]===c[0]&&x[i+1]===c[1]&&x[i+2]===c[2]&&x[i+3]===c[3])return i;return -1;};
 const M={};const nb=find('LBTN')+12;M.str=o=>{let e=nb+o;while(x[e])e++;return td.decode(x.subarray(nb+o,e));};
 let p=find('HSEM')+4;const ver=I(p);if(ver!==0x30)throw Error('model kind '+ver);const n=I(p+8);p+=12;const O=[],vs=[];let ixb=null;M.mesh=[];
 // shared buffers are numbered by counting: every buffer 1, every index list 1, every mesh 1 (2 with bones)
 let cnt=0;const own=[];
 const start=p=>{const k=I(p);if(k<1||k>3)return false;const f=I(p+4);if(f>>>30===3)return (f&0x3fff0000)===0&&I(p+8)<=4;if(f!==1||I(p+8)>8)return false;const nv=I(p+12),na=I(p+16);if(nv<3||nv>65535||na<1||na>12)return false;for(let i=0;i<na;i++){const t=x[p+21+3*i];if(x[p+20+3*i]>12||!SZ[t])return false;}return x[p+22]===0;};
 for(let m=0;m<n;m++){const ns=I(p);p+=4;const S=[];for(let s=0;s<ns;s++){const f=I(p);p+=4;if(f>>>30===3){S.push(f&0xffff);p+=8;continue;}
    p+=4;const nv=I(p),na=I(p+4);p+=8;if(na>16||nv>65535)throw Error('points of mesh '+m+' at '+p.toString(16)+': '+nv+' '+na);const A=[];let st=0;for(let i=0;i<na;i++,p+=3){A.push([x[p],x[p+1],x[p+2]]);st=Math.max(st,x[p+2]+SZ[x[p+1]]);}const b={t:'v',nv,A,st,at:p,id:cnt++};own.push(b);p+=nv*st+4;S.push(b);}
  p+=4;const f=I(p);p+=4;let ix;if(f>>>30===3){ix=f&0xffff;p+=4;}else{p+=4;const ni=I(p);p+=8;ix={t:'i',ni,at:p,id:cnt++};own.push(ix);p+=2*ni;}
  const oi=I(p),ni=I(p+4),ov=I(p+8),nv=I(p+14);p+=18;const bones=[];
  if(x[p+7]===0x1b){for(let i=0;i<27&&x[p+8+i]!==0xff;i++)bones.push(x[p+8+i]);p+=111;cnt+=2;}else{p+=84;cnt++;}
  if(m<n-1&&!start(p)){const a=p-111;for(p=a;!start(p);p++)if(p-a>4e5)throw Error('next mesh after '+m);}
  M.mesh.push({S,ix,oi,ni,ov,nv,bones});}
 // match the numbers with the buffers: both in order of appearance (all used: one to one; else count them out)
 {const R={v:new Set,i:new Set};for(const q of M.mesh){for(const r of q.S)if(typeof r==='number')R.v.add(r);if(typeof q.ix==='number')R.i.add(q.ix);}
  const all=[...R.v,...R.i].sort((a,b)=>a-b),by=new Map;for(const t of['v','i']){const r=[...R[t]].sort((a,b)=>a-b),b=own.filter(q=>q.t===t);if(r.length===b.length)r.forEach((k,j)=>by.set(k,b[j]));}
  // not all are shared: the gaps between the numbers still match the count, the shift may differ (faces count their expressions too)
  for(const t of['v','i']){const r=[...R[t]].sort((a,b)=>a-b);if(!r.length||by.has(r[0]))continue;const b=own.filter(q=>q.t===t),need=r.map(k=>Math.max(...M.mesh.map(q=>t==='v'?(q.S.includes(k)?q.ov+q.nv:0):q.ix===k?q.oi+q.ni:0)));let ok=null;
   for(const c of b){const set=r.map(k=>b.find(q=>q.id-c.id===k-r[0]));if(set.every((q,j)=>q&&(q.nv||q.ni)>=need[j]))ok=set;if(ok&&t==='i')break;}
   if(!ok){// a shared buffer is filled exactly by its users and made before its first use
    const first=r.map(k=>M.mesh.findIndex(q=>t==='v'?q.S.includes(k):q.ix===k)),made=b.map(c=>M.mesh.findIndex(q=>t==='v'?q.S.includes(c):q.ix===c));const go=(j,from)=>{if(j===r.length)return[];for(let i=from;i<b.length;i++)if((b[i].nv||b[i].ni)===need[j]&&made[i]<first[j]){const z=go(j+1,i+1);if(z)return[b[i],...z];}return null;};ok=go(0,0);}
   if(!ok)throw Error('model buffers '+r+' need '+need+' have '+b.map(q=>q.id+':'+(q.nv||q.ni)));r.forEach((k,j)=>by.set(k,ok[j]));}
  M.mesh.forEach((q,m)=>{q.S=q.S.map(r=>typeof r==='number'?by.get(r):r);if(typeof q.ix==='number')q.ix=by.get(q.ix);if(!q.ix||q.ix.t!=='i'||q.oi+q.ni>q.ix.ni||q.S.some(r=>!r||r.t!=='v'||r.nv<q.ov+q.nv))throw Error('model buffers, mesh '+m+' '+JSON.stringify(all)+' '+own.map(b=>b.t+b.id+':'+(b.nv||b.ni)));});}
 M.end=p;const get=k=>{const m=M.mesh[k],r={n:m.nv,bones:m.bones};const tri=new Uint32Array(m.ni);for(let i=0;i<m.ni;i++)tri[i]=v.getUint16(m.ix.at+2*(m.oi+i));r.tri=tri;
   for(const s of m.S)for(const[a,t,o]of s.A){const b=s.at+m.ov*s.st+o;if(a===0){r.pos=new Float64Array(3*m.nv);for(let i=0;i<m.nv;i++)for(let j=0;j<3;j++)r.pos[3*i+j]=t===6?half[v.getUint16(b+i*s.st+2*j)]:v.getFloat32(b+i*s.st+4*j);}
     else if(a===1){r.nor=new Float64Array(3*m.nv);for(let i=0;i<m.nv;i++)for(let j=0;j<3;j++)r.nor[3*i+j]=(x[b+i*s.st+j]-127)/127;}
     else if(a===5){r.uv=new Float64Array(2*m.nv);for(let i=0;i<m.nv;i++)for(let j=0;j<2;j++)r.uv[2*i+j]=t===5?half[v.getUint16(b+i*s.st+2*j)]:v.getFloat32(b+i*s.st+4*j);}
     else if(a===2){r.col=new Uint8Array(4*m.nv);for(let i=0;i<4*m.nv;i++)r.col[i]=x[b+(i>>2)*s.st+(i&3)];}
     else if(a===9||a===10){const z=new Uint8Array(4*m.nv);for(let i=0;i<4*m.nv;i++)z[i]=x[b+(i>>2)*s.st+(i&3)];r[a===9?'bi':'bw']=z;}}
   return r;};M.get=get;
 M.matAt=find('LTMU',M.end);
 // drawing list: records (materials, meshes) for every named piece, three detail levels
 let d=find('PSID',M.end);if(d>=0){d=find('ROTV',d);let k=I(d+4);d+=8;if(k>1e5)throw Error('list '+k);const cmd=[];for(let i=0;i<k;i++,d+=6)cmd.push([x[d],I(d+2)]);k=I(d+4);d+=8;M.rec=[];for(let i=0;i<k;i++){d+=2;const a=[],g=[];let c=I(d);d+=4;if(c>999)throw Error('list '+c+' at '+i+'/'+k);while(c--){a.push(I(d));d+=4;}c=I(d);d+=4;if(c>999)throw Error('list '+c);while(c--){const z=cmd[I(d)];g.push(z?z[1]:-1);d+=4;}M.rec.push({mat:a,mesh:g});}M.recEnd=d;}
 // things with a name of their own
 M.named=n=>{const c=n.toLowerCase();let o=0;for(let q=nb;;){const t=M.str(q-nb);if(t.toLowerCase()===c){o=q-nb;break;}if(q-nb>1e6||(!t&&!x[q+1]))return -1;q+=t.length+1;}for(let a=M.recEnd;a+0xd4<=x.length;a++)if(I(a)===o&&I(a+4)===0x3f800000){const r=v.getUint16(a+0xc6);if(M.rec&&r<M.rec.length)return r;const w=v.getUint16(a-10)+1;if(w<M.rec.length)return w;}return -1;};
 // skeleton
 const l=find('LOGH',M.end);if(l>=0){let q=l+8;const J=I(q);q+=4;if(J>255)throw Error('bone count '+J);M.joints=[];for(let i=0;i<J;i++){M.joints.push({name:M.str(I(q)),parent:v.getInt8(q+80),fl:x[q+81],m:Array.from({length:16},(_,g)=>v.getFloat32(q+4+4*g))});q+=82;}
  const mats=()=>{const c=I(q);q+=4;if(c!==J)throw Error('bones '+c+'/'+J);const r=[];for(let i=0;i<c;i++,q+=64)r.push(Array.from({length:16},(_,g)=>v.getFloat32(q+4*g)));return r;};M.local=mats();M.inv=mats();q+=4;const c=I(q);q+=4;M.loc=[];if(c<200)for(let i=0;i<c;i++,q+=69)M.loc.push({name:M.str(I(q)),joint:v.getInt8(q+68),m:Array.from({length:16},(_,g)=>v.getFloat32(q+4+4*g))});}
 return M;}
// --- moves
function pak(x){const v=new DataView(x.buffer,x.byteOffset,x.length);if(v.getUint32(0,true)!==0x1234567a)return{};const n=v.getUint32(4,true),R={};for(let i=0;i<n;i++){const q=24+28*i,a=v.getUint32(q,true),o=v.getUint32(q+4,true),s=v.getUint32(q+8,true);let e=a;while(x[e])e++;const nm=td.decode(x.subarray(a,e)).toLowerCase();R[nm]=()=>{const b=x.subarray(o,o+s);if(td.decode(b.subarray(0,12))==='Deflate_v1.0')return dflt(b,0x24,new Uint8Array(new DataView(b.buffer,b.byteOffset).getUint32(0x20,true)));return b;};}return R;}
// curve files of both games: ANI8 (PSP) and ANIB/ANID (PC). k = one of 14=0, 15=1, or a plain number
function anim(x,at){const le=x[at]!==65,v=new DataView(x.buffer,x.byteOffset+at,x.length-at),u2=o=>v.getUint16(o,le),u4=o=>v.getUint32(o,le),f4=o=>v.getFloat32(o,le);const ver=String.fromCharCode(le?x[at]:x[at+3]),old=ver==='8'||ver==='6';
 const A={ver,nodes:u2(4),keys:u2(6),stride:u2(8),nc:old?9:u2(12),start:u2(14),base:f4(0x1c),scale:f4(0x20),pC:u4(0x24),pK:u4(0x28),pT:u4(0x2c),pB:u4(0x30),pF:u4(0x34)};A.end=old?A.start+u2(10):u4(0x14);
 A.flags=i=>v.getUint8(A.pF+i);
 // all channels of key k: nodes x 9 (move xyz, turn xyz, size xyz)
 A.key=k=>{k=Math.max(0,Math.min(A.keys-1,k));const R=new Float64Array(A.nodes*9),s=k&3;let t=A.pT,c=A.pC,p=A.pB+(k>>2)*A.stride;const q=A.stride;for(let i=0;i<A.nodes;i++){R[i*9+6]=R[i*9+7]=R[i*9+8]=1;for(let j=0;j<A.nc;j++){const y=u2(t);t+=2;let z;
   if(y===6){const w=u4(p),a=w&255,e=A.keys>1?u4(p+q)&255:a;z=((e-a)*(w>>>8+6*s&63)/63+a)*f4(c)+f4(c+4);p+=4;c+=8;}
   else if(y===7){const a=u2(p),e=u2(p+q),w=[u2(p+2),u2(p+4),u2(p+6)],g=s<3?w[s]&4095:(w[0]>>12)|(w[1]&0xf000)>>8|(w[2]&0xf000)>>4;z=((e-a)*g/4095+a)*f4(c)+f4(c+4);p+=8;c+=8;}
   else if(old)z=u2(A.pK-0x20+2*y)*A.scale+A.base;else z=y===14?0:y===15?1:y*A.scale+A.base;R[i*9+j]=z;}}return R;};
 return A;}
// every curve set of a move file, full detail only: [{start,end,A}]
function anims(x,nodes){const L=[];for(let i=0;i+64<x.length;i++){const a=x[i]===65&&x[i+1]===78&&x[i+2]===73&&(x[i+3]>=66&&x[i+3]<=70),b=x[i+1]===73&&x[i+2]===78&&x[i+3]===65&&(x[i]>=66&&x[i]<=70);if(a||b){const A=anim(x,i);if(A.nodes===nodes)L.push(A);}}return L.sort((p,q)=>p.start-q.start);}
const NU2={half,lz2k,dflt,Dat,selfdesc,dds,model,pak,anim,anims};
if(typeof module!=='undefined')module.exports=NU2;else self.NU2=NU2;
})();

// Batman 1 (PSP) side: take the shell of one hero file (skeleton, spots, materials) and fill it with new pieces
(function(){
const M4=typeof require!=='undefined'?require('./m4.js'):self.M4;
const F=new Float32Array(1),U=new Uint32Array(F.buffer),bits=x=>{F[0]=x;return U[0];},f24=v=>{U[0]=(v&0xffffff)<<8;return F[0];},c24=(c,x)=>(c<<24|bits(x)>>>8)>>>0;
class Shell{
 constructor(d){this.d=d.slice();const v=this.v=new DataView(this.d.buffer,this.d.byteOffset,this.d.length),u=o=>v.getUint32(o,true),i=o=>v.getInt32(o,true);const tag=(t,a=0)=>{const c=[...t].map(q=>q.charCodeAt(0));for(let k=a;k<d.length-4;k++)if(d[k]===c[0]&&d[k+1]===c[1]&&d[k+2]===c[2]&&d[k+3]===c[3])return k;return -1;};this.tag=tag;
  const gs=tag('GSNH'),pn=tag('PNTR',gs);const P=this.P=new Map;for(let k=0,n=u(pn+8);k<n;k++){const a=pn+12+4*k,r=a+i(a);P.set(r,r+i(r));}
  this.gs=gs;this.pn=pn;const b=this.b=gs+8;this.nj=u(b+0x168);this.nm=u(b+16);this.jt=P.get(b+0x16c);const mt=(o,k)=>Array.from({length:16},(_,q)=>v.getFloat32(o+64*k+4*q,true));const inv=P.get(b+0x174);
  this.str=a=>{let s='';while(this.d[a])s+=String.fromCharCode(this.d[a++]);return s;};
  this.joints=Array.from({length:this.nj},(_,k)=>{const q=this.jt+96*k,m=mt(inv,k);// the file keeps the skin 16 times smaller
   const w=M4.inv(m);for(let z=0;z<3;z++)for(let y=0;y<3;y++)w[4*z+y]*=16;for(let z=0;z<3;z++)w[12+z]*=16;return{name:this.str(P.get(q+0x4c)),parent:v.getInt8(q+0x50),orient:mt(q,0),W:w};});
  this.scene=P.get(b+0x110);const disp=P.get(this.scene+0x7c);this.items=P.get(disp+0x28);this.disp=disp;
  this.lt=P.get(b+0x194);this.nl=u(b+0x190);
  // objects in file order
  this.objs=[];{const n=u(this.scene+0x10),t=P.get(this.scene+0x14);this.nobj=n;this.ot=t;}
 }}

// --- triangle strips, winding kept
function strips(tri){const n=tri.length/3,E=new Map,used=new Uint8Array(n),K=(a,b)=>a*65536+b;for(let i=0;i<n;i++){const a=tri[3*i],b=tri[3*i+1],c=tri[3*i+2];if(a===b||b===c||a===c){used[i]=1;continue;}for(const k of[K(a,b),K(b,c),K(c,a)]){const l=E.get(k);if(l)l.push(i);else E.set(k,[i]);}}
 const third=(i,a,b)=>{for(let k=0;k<3;k++){const v=tri[3*i+k];if(v!==a&&v!==b)return v;}return -1;};const out=[],mark=new Int32Array(n).fill(-1);let stamp=0;
 for(let i=0;i<n;i++){if(used[i])continue;let best=null;for(let r=0;r<3;r++){stamp++;const s=[tri[3*i+r],tri[3*i+(r+1)%3],tri[3*i+(r+2)%3]],m=[i];mark[i]=stamp;for(;;){const x=s[s.length-2],y=s[s.length-1],l=s.length&1?E.get(K(y,x)):E.get(K(x,y));let q=-1;if(l)for(const j of l)if(!used[j]&&mark[j]!==stamp){q=j;break;}if(q<0)break;mark[q]=stamp;m.push(q);s.push(third(q,x,y));}if(!best||s.length>best.s.length)best={s,m};}for(const j of best.m)used[j]=1;out.push(best.s);}return out;}
class Bytes{constructor(){this.b=new Uint8Array(1<<16);this.n=0;}room(k){if(this.n+k>this.b.length){const c=new Uint8Array(Math.max(this.b.length*2,this.n+k));c.set(this.b);this.b=c;}}align(a){const k=(a-this.n%a)%a;this.room(k);this.n+=k;}put(x,al=16){this.align(al);this.room(x.length);const o=this.n;this.b.set(x,o);this.n+=x.length;return o;}u32(L,al=16){return this.put(new Uint8Array(Uint32Array.from(L,x=>x>>>0).buffer),al);}}
// build a hero file. layers: [{rigid:[[joint,part]],skin:part}], part={pos,nor,uv,tri,w?,bones?} (rigid parts in joint space, skins in standing pose)
Shell.prototype.build=function(layers,pic){const s=this,v=s.v,P=new Map(s.P),u=o=>v.getUint32(o,true),d=new Uint8Array(s.d),dv=new DataView(d.buffer);const set=(o,x)=>dv.setUint32(o,x,true),sf=(o,x)=>dv.setFloat32(o,x,true);
 const hdr=k=>{const g=s.P.get(s.items+4*k);return g-(u(g)&0xffffff);};const kinds=s.P.get(s.scene+8),its=[];for(let k=0;(u(kinds+8*k)&255)!==0x8e;k++)if((u(kinds+8*k)&255)===0x82)its.push(k);
 let lo=1e9;for(const k of its)lo=Math.min(lo,hdr(k));lo&=~15;const hi=s.P.get(s.disp+0x14);const N=new Bytes,np=new Map;// np: pointers in the new part -> {n:offset}|{o:old offset}
 const cntAt=P.get(s.scene+0x18),firstAt=P.get(s.scene+0x1c),itAt=P.get(s.scene+0x20),mtAt=P.get(s.scene+0x24);
 const matrix=M=>{const c=[...M].map(x=>c24(0x3b,x)),L=[0x10000000,0x08000000,0x3a000000,...c,0x0b000000,0x3a000000,...c,0x0b000000,0xefbeadde,0xefbeadde];const F=[M[0],M[1],M[2],0,M[3],M[4],M[5],0,M[6],M[7],M[8],0,M[9],M[10],M[11],1].map(bits);return N.u32([...L,...F]);};
 const ident=matrix([1,0,0,0,1,0,0,0,1,0,0,0]);const stat={tris:0,pts:0,objs:0};
 const geom=(p)=>{const n=p.pos.length/3,skin=!!p.w,nw=skin?p.bones.length:0,lo3=[1e9,1e9,1e9],hi3=[-1e9,-1e9,-1e9];let rad=0;for(let i=0;i<n;i++){for(let j=0;j<3;j++){lo3[j]=Math.min(lo3[j],p.pos[3*i+j]);hi3[j]=Math.max(hi3[j],p.pos[3*i+j]);}rad=Math.max(rad,Math.hypot(p.pos[3*i],p.pos[3*i+1],p.pos[3*i+2]));}
  const sc=[0,1,2].map(j=>skin?16:Math.max((hi3[j]-lo3[j])/2,1e-5)*1.0002),tr=[0,1,2].map(j=>skin?0:(hi3[j]+lo3[j])/2);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(let i=0;i<n;i++){u0=Math.min(u0,p.uv[2*i]);u1=Math.max(u1,p.uv[2*i]);v0=Math.min(v0,p.uv[2*i+1]);v1=Math.max(v1,p.uv[2*i+1]);}const us=Math.max((u1-u0)/2,1e-4)*1.0002,vs=Math.max((v1-v0)/2,1e-4)*1.0002;
  const o=nw+(nw&1),st=o+14,vb=new Uint8Array(n*st),w=new DataView(vb.buffer);for(let i=0;i<n;i++){const b=i*st;if(nw){let sum=0,mx=0;const q=new Array(nw);for(let k=0;k<nw;k++){q[k]=Math.floor(p.w[nw*i+k]*128);sum+=q[k];if(p.w[nw*i+k]>p.w[nw*i+mx])mx=k;}q[mx]+=128-sum;for(let k=0;k<nw;k++)vb[b+k]=q[k];}
    w.setUint16(b+o,Math.max(0,Math.min(65535,Math.round((p.uv[2*i]-u0)/us*32768))),true);w.setUint16(b+o+2,Math.max(0,Math.min(65535,Math.round((p.uv[2*i+1]-v0)/vs*32768))),true);const l=Math.hypot(p.nor[3*i],p.nor[3*i+1],p.nor[3*i+2])||1;for(let j=0;j<3;j++){w.setInt8(b+o+4+j,Math.max(-127,Math.min(127,Math.round(p.nor[3*i+j]/l*127))));w.setInt16(b+o+8+2*j,Math.max(-32768,Math.min(32767,Math.round((p.pos[3*i+j]-tr[j])/sc[j]*32768))),true);}}
  let H;if(skin){H=N.u32([0,0,0,bits(rad),0,0,0,0,0,0,0,0,...p.bones,0xffffffff]);np.set(H+8,{n:H+0x30});}else{H=N.u32([0,0,0,0,0,bits(rad),0,0,0,0,0,0,...sc.map(bits),...tr.map(bits),0,0])+8;np.set(H+4,{n:H+0x28});}np.set(H+0x18,{n:H+0x18});
  const S=strips(p.tri);let tot=0;for(const q of S)tot+=q.length;const all=new Uint8Array(tot*st);let a=0;for(const q of S)for(const i of q){all.set(vb.subarray(i*st,i*st+st),a);a+=st;}const V=N.put(all);N.align(16);const g=N.n,L=[g-H,c24(0x48,us),c24(0x49,vs),c24(0x4a,u0),c24(0x4b,v0),0x12000000|(nw?0x322|(nw-1)<<14:0x122)];a=V;for(const q of S){const r=a-g>>>0;L.push(0x10000000|(r>>>24)<<16,0x01000000|r&0xffffff,0x04040000|q.length);a+=q.length*st;}L.push(0x0b000000,0,0,0);N.u32(L);stat.tris+=p.tri.length/3;stat.pts+=tot;
  return{g,m:skin?ident:matrix([sc[0],0,0,0,sc[1],0,0,0,sc[2],...tr]),lo3,hi3};};
 const first=s.P.get(s.scene+0x70);
 const O=k=>first+0xd0*k;
 return s._finish(layers,pic,{P,d,dv,N,np,its,lo,hi,geom,ident,stat,O,cntAt,firstAt,itAt,mtAt,set,sf});};
Shell.prototype._finish=function(layers,pic,c){const s=this,v=s.v,{P,d,dv,N,np,its,lo,hi,geom,ident,stat,O,set,sf}=c;let k=0,fr=0;
 // one piece of the figure: one or more meshes, each with its own material
 const obj=ps=>{ps=Array.isArray(ps)?ps:[ps];if(k>=s.nobj||fr+ps.length>its.length)throw Error('too many pieces');const o=O(k),t=s.ot+12*k;if(s.P.get(o+0xb0)!==t)throw Error('object order');set(t,ps.length);dv.setUint16(c.cntAt+2*k,ps.length,true);dv.setUint16(c.firstAt+2*k,fr,true);P.set(t+4,c.mtAt+4*fr);P.set(t+8,c.itAt+4*fr);
  const lo3=[1e9,1e9,1e9],hi3=[-1e9,-1e9,-1e9];for(const p of ps){const q=geom(p),it=its[fr];P.set(s.items+4*it,{n:q.g});P.set(s.items+4*it-4,{n:q.m});set(c.itAt+4*fr,it);set(c.mtAt+4*fr,p.mat||0);fr++;for(let j=0;j<3;j++){lo3[j]=Math.min(lo3[j],q.lo3[j]);hi3[j]=Math.max(hi3[j],q.hi3[j]);}}
  for(let j=0;j<3;j++){sf(o+0x80+4*j,lo3[j]);sf(o+0x90+4*j,hi3[j]);sf(o+0xa0+4*j,(lo3[j]+hi3[j])/2);}sf(o+0xac,Math.max(...[0,1,2].map(j=>(hi3[j]-lo3[j])/2)));k++;stat.objs++;const sp=N.u32([0,0,0],4);np.set(sp,{o:s.b});np.set(sp+4,{n:sp+4});np.set(sp+8,{o});return sp;};
 // see-through things: like glasses and car windows of Batman 1
 (pic.glass||[]).forEach((g,k)=>{const m=s.P.get(s.P.get(s.b+12)+4*(s.nm-1-k));set(m+0x270,g.tex?0x3e106011:0x3e100001);set(m+0x274,0x10);for(let j=0;j<3;j++)sf(m+0x284+4*j,g.c[j]);sf(m+0x290,g.tex?0:1);sf(m+0x2a4,g.a);set(m+0x2a8,g.tex?0:0xffffffff);set(m+0x2ac,g.tex?2:0xfa1+k);for(const q of[0x2b4,0x2b8,0x2bc,0x2c0])sf(m+q,1);set(m+0x2c8,0);});
 // bones that hang on another one than usual
 s.joints.forEach((j,k)=>{const o=s.jt+96*k+0x50;if((d[o]<<24>>24)!==j.parent)d[o]=j.parent;});
 // spots: [number, bone, place in standing pose]
 {const t=s.P.get(s.b+0x184),ix=s.P.get(s.b+0x18c);for(const[n,j,w]of pic.marks||[]){const e=t+0x50*s.d[ix+n],m=M4.mul([1,0,0,0,0,1,0,0,0,0,1,0,...w,1],M4.inv(s.joints[j].W));for(let k=0;k<16;k++)sf(e+4*k,m[k]);d[e+0x44]=j;}}
 const nl=layers.length,LT=N.u32(new Array(nl*5).fill(0));for(let i=0;i<nl;i++){const L=layers[i],a=LT+20*i;for(let j=0;j<5;j++)np.set(a+4*j,{n:a+4*j});if(!L)continue;np.set(a,{o:s.P.get(s.lt)});if(L.rigid&&L.rigid.length){const T=N.u32(new Array(s.nj).fill(0),4);for(let j=0;j<s.nj;j++)np.set(T+4*j,{n:T+4*j});for(const[j,p]of L.rigid)np.set(T+4*j,{n:obj(p)});np.set(a+4,{n:T});}if(L.skin)np.set(a+8,{n:obj(L.skin)});
  // what one can see through is drawn after everything else
  if(L.clear){const T=N.u32(new Array(s.nj).fill(0),4);for(let j=0;j<s.nj;j++)np.set(T+4*j,{n:T+4*j});for(const[j,p]of L.clear)np.set(T+4*j,{n:obj(p)});np.set(a+12,{n:T});}if(L.clearskin)np.set(a+16,{n:obj(L.clearskin)});}
 // the rest of the drawing items point to one empty triangle
 const e=geom({pos:[0,0,0,0,0,0,0,0,0],nor:[0,1,0,0,1,0,0,1,0],uv:[0,0,0,0,0,0],tri:[0,1,2]});for(let i=fr;i<its.length;i++){P.set(s.items+4*its[i],{n:e.g});P.set(s.items+4*its[i]-4,{n:e.m});}
 P.set(s.b+0x194,{n:LT});set(s.b+0x190,nl);
 // picture: 256 colours, 16x8 blocks
 {const{w,h,ix,pal}=pic,t=s.P.get(s.P.get(s.gs+0x10)),sw=new Uint8Array(w*h);let q=0;for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=16)for(let r=0;r<8;r++){sw.set(ix.subarray((y+r)*w+x,(y+r)*w+x+16),q);q+=16;}const a=N.u32([0,0,0,0]);np.set(a,{n:a+16});N.put(sw);const cl=N.put(pal);set(t,w);set(t+4,h);set(t+0x78,8);P.set(t+0x88,{n:a});P.set(t+0x8c,{n:a});P.set(t+0x90,{n:cl});}
 N.align(64);
 // put together: old start, new part, old end; every pointer worked out again
 const cut=hi-lo,sh=N.n-cut;if(sh%16)throw Error('align');const nw=o=>o<lo?o:o>=hi?o+sh:-1,to=t=>typeof t==='number'?nw(t):'n'in t?lo+t.n:nw(t.o);
 const L=[];for(const[a,t]of P){const x=nw(a);if(x<0)continue;const y=typeof t==='number'&&(t<0||t>=s.d.length)?x+t-a:to(t);if(y<0&&!(typeof t==='number'&&t<0))throw Error('pointer into the old pieces '+a.toString(16));L.push([x,y]);}for(const[a,t]of np)L.push([lo+a,to(t)]);
 const pn=s.pn+sh,R=new Uint8Array(pn+12+4*L.length+15&~15),rv=new DataView(R.buffer);R.set(d.subarray(0,lo));R.set(N.b.subarray(0,N.n),lo);R.set(d.subarray(hi,s.pn),lo+N.n);for(const[a,t]of L)rv.setInt32(a,t-a,true);
 R.set([80,78,84,82],pn);rv.setUint32(pn+4,R.length-pn,true);rv.setUint32(pn+8,L.length,true);L.forEach(([a],i)=>rv.setInt32(pn+12+4*i,a-(pn+12+4*i),true));rv.setInt32(4,-R.length,true);rv.setInt32(0x18,v.getInt32(0x18,true)+sh,true);
 const cd=s.tag('CDAT');rv.setUint32(cd+4,v.getUint32(cd+4,true)+sh,true);stat.bytes=R.length;return{file:R,stat};};
const PSP1={Shell,strips,Bytes,bits,f24,c24};if(typeof module!=='undefined')module.exports=PSP1;else self.PSP1=PSP1;})();

// Batman 2 hero -> Batman 1 hero. Everything it shows comes out of the user's own files; this is only the recipe.
(function(){
const R=typeof require!=='undefined',N=R?require('./nu2.js'):self.NU2,M=R?require('./m4.js'):self.M4,P1=R?require('./psp1.js'):self.PSP1;const P14=x=>{const a=x*x,b=a*a,c=b*b;return c*b*a;};
const SC='chars\\minifigs\\super_characters\\',FIG=SC+'super_minifig\\super_minifig_nxg.ghg',SMALL=SC+'super_small\\super_small_nxg.ghg';
// material number in the shared figure -> slot of the parts list
const MAT={14:2,15:1,28:10,27:13,16:7,17:24,18:5,19:6,20:26,21:25,22:4,23:3,24:8,25:9,31:14},MATS={0:2,1:1,2:2,3:24,4:5,5:26,6:6,7:20,8:4,9:3};
const REC={LeftArm_Mesh:0,LeftArm_Skeleton_Mesh:1,LeftMechArm_Mesh:2,RightArm_Mesh:3,RightArm_Skeleton_Mesh:4,RightMechArm_Mesh:5,RightHand_Mesh:6,RightHand_Skeleton_Mesh:7,BoxingGloveR_Mesh:8,LeftHand_Mesh:9,LeftHand_Skeleton_Mesh:10,BoxingGloveL_Mesh:11,Cape_Batman_Mesh:12,Cape_Mesh:13,LeftLeg_Mesh:14,LeftLeg_Skeleton_Mesh:15,Body_Skeleton_Mesh:16,Body_Mesh:17,Head_Mesh:18,ZHead_Mesh:19,Hips_Mesh:20,Hips_Skeleton_Mesh:21,RightLeg_Mesh:22,RightLeg_Skeleton_Mesh:23},RECS={LeftArm_Mesh:0,RightArm_Mesh:2,LeftHand_Mesh:4,RightHand_Mesh:6,Head_Mesh:8,Legs_Mesh:10,Cape_Mesh:12,Body_Mesh:13};
// Batman 2 bone -> Batman 1 bones [[bone,share]]
const BONE={};{const add=(l,b)=>{for(const n of l.split(' '))BONE[n]=b;};add('Character Hips Pelvis',[[1,1]]);add('SpineBase Spine Spine1',[[10,1]]);add('Legs',[[1,1]]);add('Spine2 LeftShoulder RightShoulder LeftShoulderCape_driven RightShoulderCape_driven Neck NeckDriven NeckPeg_driven Attach',[[11,1]]);add('Neck_Top_Driven Head Hat Hair Glasses',[[24,1]]);
 for(const[s,o]of[['Left',0],['Right',4]]){add(`${s}UpLeg ${s}ThighBack_driven ${s}LegPegAim ${s}PegPelvis_Move_Driven ${s}PegPelvis_Move_driven`,[[2+o,1]]);add(`${s}Leg ${s}KneePad_driven ${s}ShinTwist_driven`,[[3+o,1]]);add(`${s}Foot`,[[4+o,1]]);add(`${s}ToeBase ${s}ToePad_driven`,[[5+o,1]]);}
 for(const[s,o]of[['Left',0],['Right',6]]){add(`${s}Arm ${s}ArmRoll ${s}ArmPeg_driven`,[[13+o,1]]);add(`${s}ForeArm ${s}ElbowPad_driven`,[[14+o,1]]);add(`${s}ForeArmRoll ${s}Sleeve_driven`,[[15+o,1]]);add(`${s}Hand ${s}HandUnRoll_driven ${s}Weapon ${s}IndexFinger1 ${s}IndexFinger2 ${s}IndexFinger3 ${s}PinkyFinger1 ${s}PinkyFinger2 ${s}PinkyFinger3 ${s}Finger1 ${s}Finger2 ${s}Finger3 ${s}Thumb1 ${s}Thumb2 ${s}Thumb3`,[[16+o,1]]);}
 const row={Left:[[25,1]],LCen:[[25,.5],[29,.5]],Centre:[[29,1]],RCen:[[29,.5],[33,.5]],Right:[[33,1]]},step=[[[0,1]],[[1,1]],[[1,.5],[2,.5]],[[2,1]],[[3,1]]];for(const r in row)for(let i=0;i<5;i++){const l=[];for(const[b,w]of row[r])for(const[k,z]of step[i])l.push([b+k,w*z]);BONE['Cape_'+r+(i+1)]=l;}}
// Batman 1 bone -> the Batman 2 bone that drives it in a move
const DRIVE={1:'Hips',2:'LeftUpLeg',3:'LeftLeg',4:'LeftFoot',5:'LeftToeBase',6:'RightUpLeg',7:'RightLeg',8:'RightFoot',9:'RightToeBase',10:'Spine',11:'Spine2',12:'LeftShoulder',13:'LeftArm',14:'LeftForeArm',15:'LeftForeArmRoll',16:'LeftHand',17:'LeftWeapon',18:'RightShoulder',19:'RightArm',20:'RightForeArm',21:'RightForeArmRoll',22:'RightHand',23:'RightWeapon',24:'Head',25:'Cape_Left1',26:'Cape_Left2',27:'Cape_Left4',28:'Cape_Left5',29:'Cape_Centre1',30:'Cape_Centre2',31:'Cape_Centre4',32:'Cape_Centre5',33:'Cape_Right1',34:'Cape_Right2',35:'Cape_Right4',36:'Cape_Right5'};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};
const frame=(o,x,y)=>{x=unit(x);const z=unit(cross(x,y)),w=cross(z,x);return[...x,0,...w,0,...z,0,...o,1];},at=m=>[m[12],m[13],m[14]];
// how a part of the Batman 2 standing pose lands in the Batman 1 standing pose
function fit(fig,sh,own){const W2=n=>M.inv(fig.inv[fig.joints.findIndex(j=>j.name===n)]),J=i=>sh.joints[i].W,T={},dz=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,-.0079,1];for(let i=0;i<sh.nj;i++)T[i]=dz;
 for(const[s,o,m]of[['Left',0,1],['Right',6,-1]]){const S2=at(W2(s+'Arm')),E2=at(W2(s+'ForeArm')),H2=at(W2(s+'Hand')),S1=at(J(13+o)),E1=at(J(14+o)),H1=at(J(16+o)),n2=cross(sub(E2,S2),sub(H2,E2)),n1=cross(sub(E1,S1),sub(H1,E1));
  const u=M.mul(M.inv(frame(S2,sub(E2,S2),n2)),frame(S1,sub(E1,S1),n1)),l=M.mul(M.inv(frame(E2,sub(H2,E2),n2)),frame(E1,sub(H1,E1),n1));T[12+o]=T[13+o]=u;T[14+o]=T[15+o]=l;
  // the hand is the same shape in both games, only turned
  const Q=[[.997,-.07648*m,.0116*m],[.07648*m,.95203,-.29631],[.01162*m,.2963,.95502]],c1=[.09457*m,.15636,-.05192],c2=[.08305*m,.21535,-.10196];if(own){const d=sub(H1,E1);T[16+o]=T[17+o]=l;continue;}const p1=at(J(16+o)),k1=sub(c1,[.0958*m,.1621,-.0411]);for(let j=0;j<3;j++){c1[j]=p1[j]+k1[j];}{const h0=[.0836*m,.2122,-.0843];for(let j=0;j<3;j++)c2[j]+=H2[j]-h0[j];}const r=[...Q[0],0,...Q[1],0,...Q[2],0,0,0,0,1];for(let j=0;j<3;j++)r[12+j]=c1[j]-(c2[0]*Q[0][j]+c2[1]*Q[1][j]+c2[2]*Q[2][j]);T[16+o]=T[17+o]=r;}
 return T;}
// a cape hangs on three rows of four bones in Batman 1: spread every point over the bones around it; what is fixed to the neck stays fixed
function drape(w,pos,sh){const at=b=>sh.joints[b].W,cols=[25,29,33].map(b=>({b,x:at(b)[12],z:[0,1,2,3].map(k=>at(b+k)[14])})).sort((p,q)=>p.x-q.x),X=cols.map(c=>c.x),Z=cols[1].z,len=Z[1]-Z[0];
 w.forEach((l,i)=>{let n=0;for(const[b,z]of l)if(b<25)n+=z;const x=pos[3*i],r=Math.max(0,Math.min(3,(pos[3*i+2]-Z[0])/len-.5));let c=x<=X[0]?0:x>=X[2]?2:x<X[1]?(x-X[0])/(X[1]-X[0]):1+(x-X[1])/(X[2]-X[1]);const c0=Math.min(1,Math.floor(c)),fc=c-c0,r0=Math.min(2,Math.floor(r)),fr=r-r0,m=[[11,n]];for(let a=0;a<2;a++)for(let e=0;e<2;e++)m.push([cols[c0+a].b+r0+e,(1-n)*(a?fc:1-fc)*(e?fr:1-fr)]);const k=m.filter(q=>q[1]>.03);let t=0;for(const q of k)t+=q[1];w[i]=k.map(([b,z])=>[b,z/t]);});}
// --- one picture for everything a hero wears
class Atlas{constructor(w,h){this.w=w;this.h=h;this.items=[];this.flats=new Map;}
 add(key,t,want){let q=this.items.find(i=>i.key===key);if(!q){q={key,t,k:0,imp:want/128,r:[9,-9,9,-9]};this.items.push(q);}return q;}
 // the part of a picture that is really shown
 use(q,uv){const r=q.r;for(let i=0;i<uv.length;i+=2){r[0]=Math.min(r[0],uv[i]);r[1]=Math.max(r[1],uv[i]);r[2]=Math.min(r[2],uv[i+1]);r[3]=Math.max(r[3],uv[i+1]);}}
 flat(r,g,b){const c=[r,g,b].map(x=>Math.max(0,Math.min(255,Math.round(x)))),k=c.join();if(!this.flats.has(k))this.flats.set(k,{c});return this.flats.get(k);}
 // picture at 1/2^k of its size, only the used part, repeating like in the game
 shot(q,k){q.s=q.s||[];if(q.s[k])return q.s[k];const{t,r}=q;if(!k){const w=Math.max(4,Math.ceil((r[1]-r[0])*t.w-.01)),h=Math.max(4,Math.ceil((r[3]-r[2])*t.h-.01)),p=new Float32Array(3*w*h),m=(a,n)=>((a%n)+n)%n,c=q.tint||[1,1,1];const X=[],Y=[];for(let x=0;x<w;x++)X.push((r[0]+(x+.5)/w*(r[1]-r[0]))*t.w-.5);for(let y=0;y<h;y++)Y.push((r[2]+(y+.5)/h*(r[3]-r[2]))*t.h-.5);const wu=r[1]>1.01||r[0]<-.01,wv=r[3]>1.01||r[2]<-.01,ix=(a,n,z)=>z?m(a,n):Math.max(0,Math.min(n-1,a));
   for(let y=0;y<h;y++){const y0=Math.floor(Y[y]),fy=Y[y]-y0,ra=ix(y0,t.h,wv)*t.w,rb=ix(y0+1,t.h,wv)*t.w;for(let x=0;x<w;x++){const x0=Math.floor(X[x]),fx=X[x]-x0,ca=ix(x0,t.w,wu),cb=ix(x0+1,t.w,wu);for(let j=0;j<3;j++){const v=(t.px[4*(ra+ca)+j]*(1-fx)+t.px[4*(ra+cb)+j]*fx)*(1-fy)+(t.px[4*(rb+ca)+j]*(1-fx)+t.px[4*(rb+cb)+j]*fx)*fy;p[3*(y*w+x)+j]=Math.min(255,v*c[j]);}}}
   let al=null;if(q.alpha){al=new Float32Array(w*h);for(let y=0;y<h;y++){const y0=Math.floor(Y[y]),fy=Y[y]-y0,ra=ix(y0,t.h,wv)*t.w,rb=ix(y0+1,t.h,wv)*t.w;for(let x=0;x<w;x++){const x0=Math.floor(X[x]),fx=X[x]-x0,ca=ix(x0,t.w,wu),cb=ix(x0+1,t.w,wu);al[y*w+x]=(t.px[4*(ra+ca)+3]*(1-fx)+t.px[4*(ra+cb)+3]*fx)*(1-fy)+(t.px[4*(rb+ca)+3]*(1-fx)+t.px[4*(rb+cb)+3]*fx)*fy;}}}
   return q.s[0]={w,h,p,al};}
  const a=this.shot(q,k-1),w=Math.max(4,a.w+1>>1),h=Math.max(4,a.h+1>>1),p=new Float32Array(3*w*h),al=a.al?new Float32Array(w*h):null;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const x0=x*a.w/w,x1=(x+1)*a.w/w,y0=y*a.h/h,y1=(y+1)*a.h/h;let n=0,c=[0,0,0],e=0;for(let v=Math.floor(y0);v<y1-1e-6;v++)for(let u=Math.floor(x0);u<x1-1e-6;u++){const z=(Math.min(u+1,x1)-Math.max(u,x0))*(Math.min(v+1,y1)-Math.max(v,y0));n+=z;for(let j=0;j<3;j++)c[j]+=z*a.p[3*(v*a.w+u)+j];if(al)e+=z*a.al[v*a.w+u];}for(let j=0;j<3;j++)p[3*(y*w+x)+j]=c[j]/n;if(al)al[y*w+x]=e/n;}return q.s[k]={w,h,p,al};}
 // what is lost when a picture is halved k times
 loss(q,k){q.l=q.l||[0];if(q.l[k]===undefined){const a=this.shot(q,0),b=this.shot(q,k);let e=0;for(let y=0;y<a.h;y+=2)for(let x=0;x<a.w;x+=2){const fx=Math.max(0,Math.min(b.w-1.001,(x+.5)*b.w/a.w-.5)),fy=Math.max(0,Math.min(b.h-1.001,(y+.5)*b.h/a.h-.5)),X=fx|0,Y=fy|0,u=fx-X,v=fy-Y;for(let j=0;j<3;j++){const o=3*(Y*b.w+X)+j,z=(b.p[o]*(1-u)+b.p[o+3]*u)*(1-v)+(b.p[o+3*b.w]*(1-u)+b.p[o+3*b.w+3]*u)*v-a.p[3*(y*a.w+x)+j];e+=z*z;}}q.l[k]=e*4*q.imp;}return q.l[k];}
 pack(){const f=[...this.flats.values()],per=this.w>>2,rows=Math.ceil(f.length/per),top=this.h-4*rows;f.forEach((q,i)=>{q.x=(i%per)*4;q.y=top+4*(i/per|0);});
  const ok=()=>{const w=this.w;const L=this.items.map(q=>({q,s:this.shot(q,q.k)})).sort((a,b)=>b.s.h-a.s.h||b.s.w-a.s.w);let S=[{x:0,y:0,w,h:top}];for(const{q,s}of L){const W=s.w+2,H=s.h+2;let bi=-1,bs=1e9;S.forEach((z,i)=>{if(z.w>=W&&z.h>=H){const v=Math.min(z.w-W,z.h-H);if(v<bs){bs=v;bi=i;}}});if(bi<0)return false;const z=S[bi];q.x=z.x+1;q.y=z.y+1;S.splice(bi,1);const a={x:z.x+W,y:z.y,w:z.w-W,h:H},b={x:z.x,y:z.y+H,w:z.w,h:z.h-H};if(z.w-W>z.h-H){a.h=z.h;b.w=W;}if(a.w>3&&a.h>3)S.push(a);if(b.w>3&&b.h>3)S.push(b);}return true;};
  // no difference to see: half size right away; then give up what costs least
  for(const q of this.items)while(q.k<5&&this.loss(q,q.k+1)/q.imp<this.shot(q,0).w*this.shot(q,0).h*3*1.2)q.k++;
  while(!ok()){let b=null,bs=1e99;for(const q of this.items){const s=this.shot(q,q.k);if(q.k>4||s.w*s.h<200)continue;const c=(this.loss(q,q.k+1)-this.loss(q,q.k))/(s.w*s.h);if(c<bs){bs=c;b=q;}}if(!b)throw Error('pictures do not fit');b.k++;}
  this.px=new Uint8Array(this.w*this.h*3);this.al=this.items.some(q=>q.alpha)?new Uint8Array(this.w*this.h).fill(255):null;f.forEach(q=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++)this.px.set(q.c,3*((q.y+y)*this.w+q.x+x));});
  for(const q of this.items){const s=this.shot(q,q.k);for(let y=-1;y<=s.h;y++)for(let x=-1;x<=s.w;x++){const o=3*(Math.max(0,Math.min(s.h-1,y))*s.w+Math.max(0,Math.min(s.w-1,x)));this.px.set([s.p[o]+.5,s.p[o+1]+.5,s.p[o+2]+.5],3*((q.y+y)*this.w+q.x+x));if(s.al)this.al[(q.y+y)*this.w+q.x+x]=s.al[o/3];}q.d=s;}}
 uv(q,u,v){const r=q.r;return[(q.x+(u-r[0])/(r[1]-r[0]||1)*q.d.w)/this.w,(q.y+(v-r[2])/(r[3]-r[2]||1)*q.d.h)/this.h];}
 uvf(q){return[(q.x+2)/this.w,(q.y+2)/this.h];}
 // 256 colours: split the colour box, then settle
 quant(){const n=this.w*this.h,H=new Map,al=this.al,lim=al?252:256,thin=i=>al&&al[i]<224;for(let i=0;i<n;i++){if(thin(i))continue;const k=this.px[3*i]<<16|this.px[3*i+1]<<8|this.px[3*i+2];H.set(k,(H.get(k)||0)+1);}let C=[...H].map(([k,c])=>[k>>16,k>>8&255,k&255,c]);let B=[C];
  if(C.length>lim){while(B.length<lim){let bi=-1,bs=0,ax=0;B.forEach((b,i)=>{if(b.length<2)return;for(let a=0;a<3;a++){let lo=255,hi=0,s=0;for(const q of b){lo=Math.min(lo,q[a]);hi=Math.max(hi,q[a]);s+=q[3];}const z=(hi-lo)*(hi-lo)*Math.sqrt(s);if(z>bs){bs=z;bi=i;ax=a;}}});if(bi<0)break;const b=B[bi].sort((p,q)=>p[ax]-q[ax]||p[0]-q[0]||p[1]-q[1]||p[2]-q[2]);let lo=b[0][ax],hi=b[b.length-1][ax],mid=(lo+hi)/2,k=b.findIndex(q=>q[ax]>mid);if(k<1)k=b.length>>1;B[bi]=b.slice(0,k);B.push(b.slice(k));}}
  else B=C.map(c=>[c]);let pal=B.map(b=>{let s=0,r=[0,0,0];for(const q of b){const w=Math.sqrt(q[3]);s+=w;for(let j=0;j<3;j++)r[j]+=q[j]*w;}return r.map(x=>x/s);});
  const best=(q)=>{let d=1e9,k=0;for(let i=0;i<pal.length;i++){const p=pal[i],e=2*(p[0]-q[0])**2+4*(p[1]-q[1])**2+(p[2]-q[2])**2;if(e<d){d=e;k=i;}}return k;};
  if(C.length>lim)for(let it=0;it<3;it++){const s=pal.map(()=>[0,0,0,0]);for(const q of C){const k=best(q),w=Math.sqrt(q[3]);for(let j=0;j<3;j++)s[k][j]+=q[j]*w;s[k][3]+=w;}pal=pal.map((p,i)=>s[i][3]?[s[i][0]/s[i][3],s[i][1]/s[i][3],s[i][2]/s[i][3]]:p);}
  const m=new Map;for(const q of C)m.set(q[0]<<16|q[1]<<8|q[2],best(q));const ix=new Uint8Array(n);for(let i=0;i<n;i++)ix[i]=thin(i)?252+Math.min(3,Math.round(al[i]/64)):m.get(this.px[3*i]<<16|this.px[3*i+1]<<8|this.px[3*i+2]);const P=new Uint8Array(1024).fill(255);pal.forEach((p,i)=>{for(let j=0;j<3;j++)P[4*i+j]=Math.round(p[j]);});if(al)for(let k=0;k<4;k++){let c=0,r=[0,0,0];for(let i=0;i<n;i++)if(ix[i]===252+k){c++;for(let j=0;j<3;j++)r[j]+=this.px[3*i+j];}for(let j=0;j<3;j++)P[4*(252+k)+j]=c?r[j]/c:0;P[4*(252+k)+3]=[0,64,128,191][k];}return{w:this.w,h:this.h,ix,pal:P};}}
// embedded picture of a hat, hair ... (never the bump map)
function inside(x){const v=new DataView(x.buffer,x.byteOffset,x.length);let r=null;for(let i=0;i+128<x.length;i++)if(x[i]===68&&x[i+1]===68&&x[i+2]===83&&x[i+3]===32&&x[i+4]===124&&v.getUint32(i+16,true)>16){const t=N.dds(x.subarray(i));let a=0,b=0,c=0;for(let e=0;e<t.px.length;e+=4){a+=t.px[e];b+=t.px[e+1];c+=t.px[e+2];}const n=t.px.length/4;if(!(c/n>170&&Math.abs(a/n-128)<22&&Math.abs(b/n-128)<22))r=t;}return r;}
// its bump map, if it has one
function bumps(x){const v=new DataView(x.buffer,x.byteOffset,x.length);let r=null;for(let i=0;i+128<x.length;i++)if(x[i]===68&&x[i+1]===68&&x[i+2]===83&&x[i+3]===32&&x[i+4]===124&&v.getUint32(i+16,true)>16){const t=N.dds(x.subarray(i));let a=0,b=0,c=0;for(let e=0;e<t.px.length;e+=4){a+=t.px[e];b+=t.px[e+1];c+=t.px[e+2];}const n=t.px.length/4;if(c/n>170&&Math.abs(a/n-128)<22&&Math.abs(b/n-128)<22)r=t;}return r;}
// Batman 1 has no bump maps: draw the light and shade of the grooves (hair!) into the picture. m stands upright, colours included
function bake(list,t,tint){const W=t.w,H=t.h,acc=new Float32Array(4*W*H),un=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],L=[un([-.35,.75,-.6]),un([.6,.35,-.7]),un([0,.5,.85])],LW=[.42,.2,.16];
 for(const m of list){const P=m.pos,Q=m.nor,U=m.uv,C=m.col;for(let i=0;i<m.tri.length;i+=3){const v=[m.tri[i],m.tri[i+1],m.tri[i+2]],x=v.map(k=>U[2*k]*W),y=v.map(k=>U[2*k+1]*H),D=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]);if(Math.abs(D)<1e-6)continue;const e1=[0,1,2].map(j=>P[3*v[1]+j]-P[3*v[0]+j]),e2=[0,1,2].map(j=>P[3*v[2]+j]-P[3*v[0]+j]);const T=[0,1,2].map(j=>(e1[j]*(y[2]-y[0])-e2[j]*(y[1]-y[0]))/D),B=[0,1,2].map(j=>(e2[j]*(x[1]-x[0])-e1[j]*(x[2]-x[0]))/D);
   const x0=Math.floor(Math.min(...x)-1),x1=Math.ceil(Math.max(...x)+1),y0=Math.floor(Math.min(...y)-1),y1=Math.ceil(Math.max(...y)+1);if(x1-x0>2*W||y1-y0>2*H)continue;
   for(let b=y0;b<=y1;b++)for(let a=x0;a<=x1;a++){const px=a+.5-x[0],py=b+.5-y[0];let u=(px*(y[2]-y[0])-(x[2]-x[0])*py)/D,w=((x[1]-x[0])*py-px*(y[1]-y[0]))/D,q=1-u-w;const out=Math.min(u,w,q);if(out<-.0001){const s=Math.min(1,Math.abs(D)/40);if(out<-.5||(-out)*Math.sqrt(Math.abs(D))>1.2*s+.6)continue;}
     const o=((b%H+H)%H)*W+((a%W+W)%W),k=4*o,wt=out<-.0001?.001:1;u=Math.max(0,u);w=Math.max(0,w);q=Math.max(0,q);const z=u+w+q;u/=z;w/=z;q/=z;const n=un([0,1,2].map(j=>q*Q[3*v[0]+j]+u*Q[3*v[1]+j]+w*Q[3*v[2]+j]));const tt=un([0,1,2].map(j=>T[j]-n[j]*dot(T,n))),bb=un([0,1,2].map(j=>B[j]-n[j]*dot(B,n)));const r=t.px[k]/127.5-1,g=t.px[k+1]/127.5-1,c=Math.max(.05,t.px[k+2]/127.5-1),nn=un([0,1,2].map(j=>r*tt[j]-g*bb[j]+c*n[j]));
     let d0=.34,d1=.34,s0=0,s1=0;L.forEach((l,h)=>{const f0=Math.max(0,dot(n,l)),f1=Math.max(0,dot(nn,l));d0+=LW[h]*f0;d1+=LW[h]*f1;if(h<2){s0+=P14(f0);s1+=P14(f1);}});const f=Math.max(.45,Math.min(1.6,d1/d0)),s=Math.max(-20,Math.min(55,52*(s1-s0)));
     for(let j=0;j<3;j++){let cl=255*tint[j];if(C)cl*=(q*C[4*v[0]+j]+u*C[4*v[1]+j]+w*C[4*v[2]+j])/127;acc[k+j]+=wt*Math.max(0,Math.min(255,Math.min(255,cl)*f+s*(cl>200?.3:1)));}acc[k+3]+=wt;}}}
 const px=new Uint8Array(4*W*H),ok=new Uint8Array(W*H);for(let i=0;i<W*H;i++)if(acc[4*i+3]>0){ok[i]=1;for(let j=0;j<3;j++)px[4*i+j]=acc[4*i+j]/acc[4*i+3];px[4*i+3]=255;}
 // carry the edges outwards, so nothing foreign bleeds in
 for(let p=0;p<6;p++){const nx=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(ok[i])continue;let n=0,c=[0,0,0];for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=W||Y>=H||!ok[Y*W+X])continue;n++;for(let j=0;j<3;j++)c[j]+=px[4*(Y*W+X)+j];}if(n)nx.push([i,c.map(z=>z/n)]);}for(const[i,c]of nx){ok[i]=1;px.set(c,4*i);px[4*i+3]=255;}}
 {let n=0,c=[0,0,0];for(let i=0;i<W*H;i++)if(ok[i]){n++;for(let j=0;j<3;j++)c[j]+=px[4*i+j];}for(let i=0;i<W*H;i++)if(!ok[i]){for(let j=0;j<3;j++)px[4*i+j]=c[j]/(n||1);px[4*i+3]=255;}}
 return{w:W,h:H,px};}
// how solid a piece with one material is (Mr Freeze's dome is not)
function solid(x){for(let i=0;i+700<x.length;i++)if(x[i]===76&&x[i+1]===84&&x[i+2]===77&&x[i+3]===85){const v=new DataView(x.buffer,x.byteOffset,x.length);if(v.getUint32(i+4)<0x80||v.getUint32(i+8)!==1)return 1;const a=x[i+685];return a>25&&a<230&&x[i+686]===255?a/255:1;}return 1;}
// which records of a face show the calm face (the talking one has teeth behind it)
function calm(m){const mouth=m.joints.findIndex(j=>j.name==='Mouth');const cave=r=>r.mesh.some(g=>{const q=m.get(g),b=m.mesh[g].bones;if(!q.col||mouth<0||!b.includes(mouth))return false;let k=0;for(let e=0;e<q.n;e++)if(q.col[4*e]===25&&!q.col[4*e+1])k++;return k===q.n;});
 const plate=r=>r.mesh.some(g=>{const q=m.get(g);if(!q.col||q.uv)return false;let k=0,lo=9,hi=-9;for(let e=0;e<q.n;e++){if(q.col[4*e]===127&&q.col[4*e+1]===127&&q.col[4*e+2]===127)k++;lo=Math.min(lo,q.pos[3*e+1]);hi=Math.max(hi,q.pos[3*e+1]);}return k>.6*q.n&&k>40&&hi-lo>.03;});
 // talking versions first, then the calm one
 let k=1;m.rec.forEach((r,i)=>{if(cave(r)||plate(r))k=i;});return m.rec.slice(Math.min(Math.max(2,k+1),m.rec.length-1));}
// which print lies on which: look from the front at every point they share
function order(F){const R=F.map(p=>{const P=p.m.pos,t=p.m.tri,l=[];for(let i=0;i<t.length;i+=3){const q=[0,1,2].map(k=>[P[3*t[i+k]],P[3*t[i+k]+1],P[3*t[i+k]+2]]);const D=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);if(Math.abs(D)>1e-10)l.push({q,D,c:[0,1,2].map(j=>(q[0][j]+q[1][j]+q[2][j])/3)});}return l;});
 const zAt=(l,x,y)=>{let b=1e9;for(const{q,D}of l){const u=((x-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(y-q[0][1]))/D,v=((q[1][0]-q[0][0])*(y-q[0][1])-(x-q[0][0])*(q[1][1]-q[0][1]))/D;if(u>=.02&&v>=.02&&u+v<=.98)b=Math.min(b,q[0][2]+u*(q[1][2]-q[0][2])+v*(q[2][2]-q[0][2]));}return b;};
 const above=F.map(()=>new Set);for(let a=0;a<F.length;a++)for(let b=0;b<F.length;b++)if(a!==b){let up=0,dn=0;for(const{c}of R[a]){const z=zAt(R[b],c[0],c[1]);if(z>1e8)continue;if(c[2]<z-2e-6)up++;else if(c[2]>z+2e-6)dn++;else if(R[a].length<R[b].length)up+=.5;}if(up>dn)above[a].add(b);else if(dn>up)above[b].add(a);}
 for(let a=0;a<F.length;a++)for(const b of above[a])if(above[b].has(a)){const A=F[a].m.tri.length,B=F[b].m.tri.length;if(A<=B)above[b].delete(a);else above[a].delete(b);}
 F.forEach(p=>p.level=0);for(let k=0;k<F.length;k++)F.forEach((p,a)=>{for(const b of above[a])p.level=Math.min(9,Math.max(p.level,F[b].level+1));});}
// a print lies on the head; a cowl stands away from it
function radius(heads){const H=[];let y0=9,y1=-9,a=9,b=-9;for(const h of heads){const P=h.m.pos,t=h.m.tri;for(let i=0;i<t.length;i+=3){const q=[0,1,2].map(k=>[P[3*t[i+k]],P[3*t[i+k]+1],P[3*t[i+k]+2]]);H.push(q);for(const v of q){a=Math.min(a,v[2]);b=Math.max(b,v[2]);y0=Math.min(y0,v[1]);y1=Math.max(y1,v[1]);}}}const zc=(a+b)/2;
 // how far the head reaches from its middle axis towards this point
 const f=(x,y,z)=>{let dx=x,dz=z-zc;const r=Math.hypot(dx,dz);if(r<1e-4||y<y0||y>y1)return null;dx/=r;dz/=r;let best=0;for(const t of H){let qx=0,qz=0,px=0,pz=0,n=0;for(let k=0;k<3;k++){const u=t[k],v=t[(k+1)%3];if((u[1]<=y)!==(v[1]<=y)){const g=(y-u[1])/(v[1]-u[1]);if(n++){px=u[0]+g*(v[0]-u[0]);pz=u[2]+g*(v[2]-u[2])-zc;}else{qx=u[0]+g*(v[0]-u[0]);qz=u[2]+g*(v[2]-u[2])-zc;}}}if(n<2)continue;const ex=px-qx,ez=pz-qz,D=dx*ez-dz*ex;if(Math.abs(D)<1e-9)continue;const s=(qx*ez-qz*ex)/D,w=(qx*dz-qz*dx)/D;if(s>0&&w>=-1e-6&&w<=1+1e-6)best=Math.max(best,s);}return best?{r,best,dx,dz,zc}:null;};f.zc=zc;return f;}
function onHead(p,rad){let s=0,n=0;for(let i=0;i<p.m.n;i++){const q=rad(p.m.pos[3*i],p.m.pos[3*i+1],p.m.pos[3*i+2]);if(q){s+=Math.abs(q.r-q.best);n++;}}return n>.6*p.m.n&&s/n<.0022;}
// print on the head: split long edges and keep every point just above the (simpler) head
function onto(p,rad){if(p.solid)return;
 const m=p.m,L=p.paint.col?p.paint.col:null;let pos=[...m.pos],nor=[...m.nor],uv=m.uv?[...m.uv]:null,col=L?[...L]:null,tri=[...m.tri];
 for(let pass=0;pass<4;pass++){const mid=new Map,E=(a,b)=>{const k=a<b?a*65536+b:b*65536+a;if(mid.has(k))return mid.get(k);const d=Math.hypot(pos[3*a]-pos[3*b],pos[3*a+1]-pos[3*b+1],pos[3*a+2]-pos[3*b+2]);let r=-1;if(d>.0065){r=pos.length/3;for(let j=0;j<3;j++){pos.push((pos[3*a+j]+pos[3*b+j])/2);nor.push(nor[3*a+j]+nor[3*b+j]);}if(uv)for(let j=0;j<2;j++)uv.push((uv[2*a+j]+uv[2*b+j])/2);if(col)for(let j=0;j<4;j++)col.push(col[4*a+j]);}mid.set(k,r);return r;};
  const out=[];for(let i=0;i<tri.length;i+=3){const a=tri[i],b=tri[i+1],c=tri[i+2],x=E(a,b),y=E(b,c),z=E(c,a),k=(x>=0)+(y>=0)+(z>=0);if(!k)out.push(a,b,c);else if(k===3)out.push(a,x,z,x,b,y,z,y,c,x,y,z);else if(k===1)x>=0?out.push(a,x,c,x,b,c):y>=0?out.push(a,b,y,a,y,c):out.push(a,b,z,z,b,c);else x<0?out.push(a,b,y,a,y,z,z,y,c):y<0?out.push(a,x,z,x,b,z,z,b,c):out.push(a,x,c,x,b,y,x,y,c);}tri=out;}
 const N=pos.length/3;for(let i=0;i<N;i++){const q=rad(pos[3*i],pos[3*i+1],pos[3*i+2]);if(q&&q.r<q.best+p.lift){pos[3*i]=q.dx*(q.best+p.lift);pos[3*i+2]=q.zc+q.dz*(q.best+p.lift);}}
 m.n=N;m.pos=Float64Array.from(pos);m.nor=Float64Array.from(nor);m.uv=uv&&Float64Array.from(uv);m.tri=tri;if(col)p.paint.col=col;}
class Hero{
 // D = Batman 2 archive, cd = parts list file
 static async open(D,cd,cache){const h=new Hero;h.D=D;h.cache=cache||new Map;const c=h.c=N.selfdesc(await D.read(cd)).L,d=h.def=c['Character Definition'][0];h.layers=d['Default Layers'][0]>>>0;h.small=/small/i.test(d['Skeleton Name']);h.fig=await h.model(h.small?SMALL:FIG);h.T={};
  // some have a body of their own
  {const o=(d['Override Model File']||'').toLowerCase(),dir=cd.toLowerCase().replace(/[^\\]*$/,''),nm=cd.toLowerCase().split('\\').pop().slice(0,-3);const f=[o&&!/super_(minifig|small)$/.test(o)?'chars\\'+o+'_nxg.ghg':'',dir+nm+'_nxg.ghg'].find(q=>q&&D.has(q));if(f&&(o&&!/super_(minifig|small)$/.test(o)||!/^super_/i.test(d['Skeleton Name']))){h.base=f;h.other=await h.model(f);h.fig=h.other;}}
  for(const t of c['Character Texture']||[])if(!(t.Material in h.T)&&t['Texture File']){const f='chars\\'+t['Texture File'].toLowerCase()+'_nxg.tex';if(D.has(f))h.T[t.Material]={f,t:await h.pic(f)};}
  if(!h.T[13]&&h.T[10])h.T[13]=h.T[10];// a cape without a lining of its own is the same on both sides
  h.L={};for(const q of c['Character Layer Special']||[])h.L[q['Layer Id']]=q['Layer Special'];h.att=(c['Character Attachment']||[]).filter(a=>a['Resource File']);h.sets=(c['Character Anim Set Reference']||[]).map(a=>a['CharAnimSet Name'].toLowerCase());return h;}
 async raw(f){const k='raw:'+f;if(!this.cache.has(k))this.cache.set(k,await this.D.read(f));return this.cache.get(k);}
 async model(f){const k='m:'+f;if(!this.cache.has(k))this.cache.set(k,N.model(await this.D.read(f)));return this.cache.get(k);}
 async pic(f){const k='t:'+f;if(!this.cache.has(k))this.cache.set(k,N.dds(await this.D.read(f)));return this.cache.get(k);}
 slot(k){return this.T[k];}
 // pieces in Batman 1 standing pose: {kind,m:{pos,nor,tri,w:[[bone,share]..]},paint}
 async pieces(sh,lod={}){const A=this.A=new Atlas(512,512),fig=this.fig,T=fit(fig,sh,this.other),out=[];const Z={arm:1,hand:1,body:1,head:1,hips:1,leg:2,cape:1,...lod};
  const own=(kind,g,paint,nm,g0,fg=fig)=>{const q=fg.get(g);if(!q.tri.length)return;let near=null;if(g0!==undefined&&g0!==g){const k='w:'+(this.small?'s':fg===fig?'f':this.base)+g+'/'+g0;near=this.cache.get(k);if(!near){const z=fg.get(g0);near={bi:new Uint8Array(4*q.n),bw:new Uint8Array(4*q.n),bones:z.bones};for(let i=0;i<q.n;i++){let d=1e9,b=0;for(let e=0;e<z.n;e++){const x=q.pos[3*i]-z.pos[3*e],y=q.pos[3*i+1]-z.pos[3*e+1],w=q.pos[3*i+2]-z.pos[3*e+2],u=x*x+y*y+w*w;if(u<d){d=u;b=e;}}for(let j=0;j<4;j++){near.bi[4*i+j]=z.bi[4*b+j];near.bw[4*i+j]=z.bw[4*b+j];}}this.cache.set(k,near);}q.bi=near.bi;q.bw=near.bw;q.bones=near.bones;}
   const map=q.bones.map(b=>BONE[fg.joints[b].name]||[[11,1]]),w=[];const pos=new Float64Array(3*q.n),nor=new Float64Array(3*q.n);
    for(let i=0;i<q.n;i++){const l=new Map;let s=0;if(q.bi&&q.bones.length)for(let k=0;k<4;k++){const z=q.bw[4*i+k];if(!z)continue;s+=z;for(const[b,p]of map[q.bi[4*i+k]]||[[11,1]])l.set(b,(l.get(b)||0)+z*p);}if(!s){l.set(kind==='head'?24:kind==='hips'?1:11,1);s=1;}
     const x=[q.pos[3*i],q.pos[3*i+1],q.pos[3*i+2]],y=[q.nor[3*i],q.nor[3*i+1],q.nor[3*i+2]];for(const[b,z]of l){const a=M.pt(T[b],...x),c=M.dir(T[b],...y);for(let j=0;j<3;j++){pos[3*i+j]+=a[j]*z/s;nor[3*i+j]+=c[j]*z/s;}}w.push([...l].map(([b,z])=>[b,z/s]));}
    let src=null;if(kind==='cape'&&sh.joints.length>=37){drape(w,pos,sh);src={pos:q.pos,bi:q.bi,bw:q.bw,bones:q.bones};}
    out.push({kind,name:nm,src,m:{n:q.n,pos,nor,tri:q.tri,uv:q.uv,col:null,w},paint});};
  const on=k=>this.layers>>>k&1,rec=(n,z)=>fig.rec[(z&&/^Cape/.test(n)?25-REC[n]:REC[n])+49*z];// in the simpler versions the two capes stand the other way round
  const paint=(slot,want)=>{const t=this.slot(slot);if(!t)return{flat:A.flat(200,200,200)};let same=true;const p=t.t.px;for(let i=4;i<p.length&&same;i+=4)for(let j=0;j<3;j++)if(Math.abs(p[i+j]-p[j])>10){same=false;break;}return same?{flat:A.flat(p[0],p[1],p[2])}:{pic:A.add(t.f,t.t,want)};};
  this.paint=paint;
  if(!this.small&&!this.other){const K={0:'hand',1:'hand',2:'body',3:'arm',4:'arm',7:'hips',8:'leg',9:'leg',10:'cape'},want={body:128,leg:128,hips:128,arm:64,hand:32,cape:128};
   for(const k in K){const nm=this.L[k];if(!on(+k)||!nm||!(nm in REC))continue;const kind=K[k],r=rec(nm,/Skeleton|Mech|Glove/.test(nm)?1:Z[kind]);const r0=rec(nm,0);r.mesh.forEach((g,i)=>{const g0=r0.mesh[kind==='cape'?(r0.mat.lastIndexOf(r.mat[i])):r0.mat.indexOf(r.mat[i])];own(kind,g,paint(MAT[r.mat[i]],want[kind]),nm,g0);});}
   if(on(5)){const r=rec('Head_Mesh',Z.head),r0=rec('Head_Mesh',0);r.mesh.forEach((g,i)=>own('head',g,paint(MAT[r.mat[i]],128),'Head',r0.mesh[r0.mat.indexOf(r.mat[i])]));}}
  if(!this.small&&!this.other){if(on(17)&&this.T[14]){const r=fig.rec[45],t=this.T[14],z=A.add(t.f,t.t,200);z.alpha=true;own('glasses',r.mesh[0],{pic:z},'Glasses');out[out.length-1].see={tex:true,a:1,c:[1,1,1]};}
   if(on(23)){const r=fig.rec[46+49],r0=fig.rec[46];r.mesh.forEach((g,i)=>{const q=fig.get(g);own('pack',g,{col:q.col,tint:[1,1,1]},'Tanks',r0.mesh[r0.mat.indexOf(r.mat[i])]);if(r.mat[i]===30)out[out.length-1].see={a:178/255,c:[39/255,154/255,170/255]};});}}
  else if(this.small){const K={0:'hand',1:'hand',2:'body',3:'arm',4:'arm',5:'head',6:'leg',10:'cape'};if(!this.T[20])this.T[20]=this.T[7]||this.T[8];for(const k in K){const nm=this.L[k]||(k==='5'?'Head_Mesh':0);if(!on(+k)||!(nm in RECS))continue;const z=1,r=fig.rec[RECS[nm]+25*z],r0=fig.rec[RECS[nm]];r.mesh.forEach((g,i)=>{const j=r0.mat.lastIndexOf(r.mat[i]);own(K[k],g,paint(MATS[r.mat[i]],128),nm,r0.mesh[j<0?0:j]);});}}
  if(this.other){const m=this.other,L=m.rec.filter(r=>r.mesh.every(g=>m.mesh[g].bones.length)),half=L.length/(this.lods||3)|0,a=L.slice(0,half),b=L.slice(half,2*half);const t=inside(await this.raw(this.base));b.forEach((r,k)=>r.mesh.forEach((g,i)=>{const q=m.get(g),g0=a[k].mesh[a[k].mat.indexOf(r.mat[i])];let pt;const avg=[0,0,0];if(q.col)for(let e=0;e<q.n;e++)for(let j=0;j<3;j++)avg[j]+=q.col[4*e+j]/127/q.n;if(t&&q.uv&&avg[0]>.8&&avg[1]>.8)pt={pic:A.add(this.base,t,128)};else pt={col:q.col,tint:[1,1,1]};own('body',g,pt,'own'+k,g0,m);if(pt.col)out[out.length-1].paint=pt;}));}
  for(const a of this.att){if(!on(a.Layer))continue;const f=a['Resource File'].toLowerCase()+'_nxg.',p=this.D.has(f+'gsc')?f+'gsc':this.D.has(f+'ghg')?f+'ghg':null;if(!p)continue;const m=await this.model(p),nm=a['Attachment Name'],face=nm==='Face',wing=/^Wings/.test(nm);
   const loc=fig.loc.find(l=>l.name===({3:'Hat_Locator',9:'Backpack_Locator',0:'RightHand_Locator'}[a.Locator]||'Head_Locator')),X=M.mul(a['Object Offset'],M.mul(loc.m,M.inv(fig.inv[loc.joint]))),bone=wing?11:a.Locator===0?23:24,t=await(async()=>{const k='in:'+p;if(!this.cache.has(k))this.cache.set(k,inside(await this.raw(p)));return this.cache.get(k);})();
   const recs=face?calm(m):[m.rec[/gsc$/.test(p)?(m.rec.length>2?1:m.rec.length-1):m.rec.length>2?1:0]];const TT=M.mul(X,T[bone]);
   const sol=face?1:solid(await this.raw(p)),bm=face?null:await(async()=>{const k='bm:'+p;if(!this.cache.has(k))this.cache.set(k,bumps(await this.raw(p)));return this.cache.get(k);})();
   for(const r of recs)for(const g of r.mesh){const q=m.get(g);if(!q.tri.length)continue;const pos=new Float64Array(3*q.n),nor=new Float64Array(3*q.n);for(let i=0;i<q.n;i++){pos.set(M.pt(TT,q.pos[3*i],q.pos[3*i+1],q.pos[3*i+2]),3*i);nor.set(M.dir(TT,q.nor[3*i],q.nor[3*i+1],q.nor[3*i+2]),3*i);}
     const c=a['Tint Colour'];let pt;if(t&&q.uv){let u=t;if(face){// a see-through print: lay it over the colour of the head
       const b=this.slot(1);u={w:t.w,h:t.h,px:t.px.slice()};for(let e=0;e<u.px.length;e+=4){const o=u.px[e+3]/255;for(let j=0;j<3;j++)u.px[e+j]=u.px[e+j]*c[j]*o+(b?b.t.px[j]:200)*(1-o);u.px[e+3]=255;}}const z=A.add(p,u,128);z.tint=face?[1,1,1]:c;pt={pic:z};}else if(bm&&q.uv){const k='bk:'+p+g+c.join();if(!this.cache.has(k))this.cache.set(k,bake([{pos,nor,uv:q.uv,tri:q.tri,col:q.col}],bm,c));pt={pic:A.add(p+g,this.cache.get(k),128)};}else if(q.col)pt={col:q.col,tint:c};else pt={flat:A.flat(255*c[0],255*c[1],255*c[2])};
     let w=null,src=null;// wings move by themselves in Batman 2; Batman 1's skeleton has 12 bones for a cape, and nobody with wings wears one
     if(wing&&q.bi&&q.bones.length&&sh.joints.length>=37){const to=q.bones.map(j=>flap(m.joints[j].name));if(to.some(b=>b>11)){w=[];for(let i=0;i<q.n;i++){const l=new Map;let s=0;for(let k=0;k<4;k++){const z=q.bw[4*i+k];if(z){s+=z;const b=to[q.bi[4*i+k]];l.set(b,(l.get(b)||0)+z);}}w.push(s?[...l].map(([b,z])=>[b,z/s]):[[11,1]]);}
      src={pos:q.pos,bi:q.bi,bw:q.bw,bones:q.bones,wing:true};this.wings={joints:m.joints,inv:m.inv,at:M.mul(a['Object Offset'],loc.m),on:loc.joint};}}
     out.push({kind:face?'face':wing?'wing':a.Locator===0?'item':/Hair/.test(nm)?'hair':'hat',name:nm,src,m:{n:q.n,pos,nor,tri:q.tri,uv:q.uv,w},bone,paint:pt,see:sol<1?{a:sol,c:[1,1,1]}:null});}}
  // what he throws, lying flat around the middle of the world
  if(this.thing){const it=this.thing,a=[9,9,9],b=[-9,-9,-9];for(const p of it.parts)for(let i=0;i<p.n;i++)for(let j=0;j<3;j++){a[j]=Math.min(a[j],p.pos[3*i+j]);b[j]=Math.max(b[j],p.pos[3*i+j]);}const l=[0,1,2].sort((x,y)=>(b[y]-a[y])-(b[x]-a[x])),o=[l[0],l[2],l[1]],odd=(o[1]-o[0]+3)%3===2,S=[1,1,odd?-1:1],mid=a.map((v,j)=>(v+b[j])/2);
   for(const p of it.parts){const pos=new Float64Array(3*p.n),nor=new Float64Array(3*p.n);for(let i=0;i<p.n;i++)for(let j=0;j<3;j++){pos[3*i+j]=S[j]*(p.pos[3*i+o[j]]-mid[o[j]]);nor[3*i+j]=S[j]*p.nor[3*i+o[j]];}out.push({kind:'thing',name:it.type,m:{n:p.n,pos,nor,tri:p.tri,uv:p.uv,w:null},bone:0,paint:p.col?{col:p.col,tint:[1,1,1]}:{flat:A.flat(90,90,90)},see:null});}}
  // the cloth of the umbrella hangs on a spare bone of the hand, which makes it wide or narrow
  if(this.brolly){const{m,TT}=this.brolly;for(const g of m.rec[1].mesh){const q=m.get(g);if(!q.tri.length)continue;const pos=new Float64Array(3*q.n),nor=new Float64Array(3*q.n);for(let i=0;i<q.n;i++){pos.set(M.pt(TT,q.pos[3*i],q.pos[3*i+1],q.pos[3*i+2]),3*i);nor.set(M.dir(TT,q.nor[3*i],q.nor[3*i+1],q.nor[3*i+2]),3*i);}out.push({kind:'item',name:'cloth',m:{n:q.n,pos,nor,tri:q.tri,uv:q.uv,w:null},bone:25,paint:{col:q.col,tint:[1,1,1]},see:null});}}
  // the thing in his hand, and the spots shots come from
  const side=(n,b)=>{const l=fig.loc.find(q=>q.name===n);return l?{X:M.mul(l.m,M.inv(fig.inv[l.joint])),b}:null;};this.spots={muzzle:[]};
  for(const w of this.hold||[]){const q=side(w.hand+'Hand_Locator',w.hand==='Left'?17:23);if(!q)continue;const TT=M.mul(M.mul(w.it.X,q.X),T[q.b]);for(const p of w.it.parts){const pos=new Float64Array(3*p.n),nor=new Float64Array(3*p.n);for(let i=0;i<p.n;i++){pos.set(M.pt(TT,p.pos[3*i],p.pos[3*i+1],p.pos[3*i+2]),3*i);nor.set(M.dir(TT,p.nor[3*i],p.nor[3*i+1],p.nor[3*i+2]),3*i);}out.push({kind:'item',name:w.it.type,m:{n:p.n,pos,nor,tri:p.tri,uv:p.uv,w:null},bone:q.b,paint:p.col?{col:p.col,tint:[1,1,1]}:{flat:A.flat(90,90,90)},see:null});}this.spots.muzzle.push([q.b,M.pt(TT,...w.it.front)]);}
  if(this.brolly)this.spots.muzzle.push([23,M.pt(this.brolly.TT,0,.025,0)]);
  {const b=side('Breath_Locator',24);if(b){const o=b.X.slice(12,15),at=(x,y,z)=>M.pt(T[24],o[0]+x,o[1]+y,o[2]+z);this.spots.mouth=at(0,0,0);this.spots.eyes=[at(-.017,.024,0),at(.017,.024,0)];}}
  // the pieces he falls into: Batman 2's own
  if(!this.other){const z=2,B=this.small?[[23,11,{17:4,18:3}],[17,13,{13:24}],[20,19,{15:5}]]:[[31,11,{5:4,6:3}],[33,13,{7:24}],[35,19,{8:5}],[41,2,{11:25}],[39,6,{10:8}]],st=this.small?25:49;
   for(const[r,b,sl]of B){const e=fig.rec[r+st*z];e.mesh.forEach((g,i)=>{const q=fig.get(g);if(!q.tri.length)return;const pos=new Float64Array(3*q.n),nor=new Float64Array(3*q.n);for(let k=0;k<q.n;k++){pos.set(M.pt(T[b],q.pos[3*k],q.pos[3*k+1],q.pos[3*k+2]),3*k);nor.set(M.dir(T[b],q.nor[3*k],q.nor[3*k+1],q.nor[3*k+2]),3*k);}out.push({kind:'dead',name:'part'+r,m:{n:q.n,pos,nor,tri:q.tri,uv:q.uv,w:null},bone:b,paint:paint(sl[e.mat[i]],64),see:null});});}}
  if(this.small||this.other){// what has no pieces of its own falls apart as it is
   for(const p of out.slice()){if(p.m.w===null||p.kind==='hand'||p.kind==='head'||this.small&&p.kind!=='leg')continue;const s=new Map;for(const l of p.m.w)for(const[b,z]of l)s.set(b,(s.get(b)||0)+z);let b=11,mx=0;for(const[k,z]of s)if(z>mx){mx=z;b=k;}out.push({kind:'dead',name:p.name,m:{...p.m,w:null},bone:b,paint:p.paint,see:null});}}
  {const H=radius(out.filter(p=>p.kind==='head')),F=out.filter(p=>p.kind==='face');F.forEach(p=>p.solid=!onHead(p,H));order(F.filter(p=>!p.solid));for(const p of F){p.lift=.0005+.00028*p.level;onto(p,H);}}
  return this.P=out;}
 // paint -> picture positions
 finish(){const A=this.A;for(const p of this.P)if(p.paint.pic)A.use(p.paint.pic,p.m.uv);for(const p of this.P)if(p.paint.col){const c=p.paint.col,t=p.paint.tint;p.paint.cells=[];for(let i=0;i<p.m.n;i++)p.paint.cells.push(A.flat(c[4*i]*255/127*t[0],c[4*i+1]*255/127*t[1],c[4*i+2]*255/127*t[2]));}
  A.pack();for(const p of this.P){const n=p.m.n,u=new Float64Array(2*n);for(let i=0;i<n;i++)u.set(p.paint.pic?A.uv(p.paint.pic,p.m.uv[2*i],p.m.uv[2*i+1]):A.uvf(p.paint.flat||p.paint.cells[i]),2*i);p.uv=u;}return A.quant();}}
// which cape bone carries a joint of a wing
const FLAP=['Shoulder','Arm','Hand','Index','Mid','Pinky'];
function flap(n){const m=/^([LR])(?:Wing)?_?(Shoulder|Arm|Hand|Index|Mid|Pinky)?(?:_Flap|_Membrane)?$/.exec(n);return m?(m[1]==='L'?25:31)+Math.max(0,FLAP.indexOf(m[2])):11;}
const CONV={Hero,onHead,onto,order,Atlas,fit,calm,inside,BONE,DRIVE,REC,MAT,FIG,SMALL,SC};if(R)module.exports=CONV;else self.CONV=CONV;})();

// what the heroes of Batman 2 hold in their hands (the second big file of that game, GAME0.DAT)
(function(){
const R=typeof require!=='undefined',N=R?require('./nu2.js'):self.NU2,M=R?require('./m4.js'):self.M4;
const DIR='levels\\builder\\builderdefault\\';
// a list with { } inside -> words and blocks
function parse(t){t=t.replace(/(;;|\/\/|;).*$/gm,'');const out=new Map;for(const m of t.matchAll(/item_type\s+"([^"]+)"/g)){let i=t.indexOf('{',m.index+m[0].length),d=0,j=i;for(;j<t.length;j++){if(t[j]==='{')d++;else if(t[j]==='}'&&!--d)break;}const L=t.slice(i+1,j).split(/\r?\n/).map(s=>s.trim()).filter(Boolean),q={type:m[1],acts:{},hold:{},w:{}};let into=null;
  for(const l of L){if(l==='{')continue;if(l==='}'){into=null;continue;}const w=[...l.matchAll(/"([^"]*)"|(\S+)/g)].map(z=>z[1]===undefined?z[2]:z[1]),k=w[0].toLowerCase();if(k==='hold_locator'||k==='putaway_locator'){into=k==='hold_locator'?q.hold:{};continue;}if(into){into[k]=w.slice(1);continue;}if(/^act_/.test(k)){q.acts[k.slice(4)]=(w[1]||'').toLowerCase();continue;}q.w[k]=w.slice(1);}out.set(m[1].toLowerCase(),q);}return out;}
class Items{
 static async open(D0){const s=new Items,f=DIR+'playeritemtypes.txt',g=DIR+'builderdefault_nxg.gsc';if(!D0||!D0.has(f)||!D0.has(g))return null;s.t=parse(new TextDecoder('latin1').decode(await D0.read(f)));s.m=N.model(await D0.read(g));return s;}
 // everything about one thing: its pieces (seen from the hand) and where the shots come out
 get(type){const q=this.t.get(type.toLowerCase());if(!q)return null;if(q.done)return q;q.done=true;const n=(q.w.obj||[])[0],r=n?this.m.named(n):-1;q.parts=[];q.flag=k=>k in q.w;
  // small things that are only thrown are not carried around
  q.held=q.flag('cannot_be_put_away')||/^(icegun|comedymallet|vinewhip_coiled|whip_coiled)$/i.test(type);q.gun=q.flag('gun')&&!q.flag('always_bash');
  const o=(q.hold.maya_offset||[0,0,0]).map(Number),a=(q.hold.maya_rot||[0,0,0]).map(z=>+z*Math.PI/180);q.X=M.flip(M.rot(a[0],a[1],a[2]));q.X[12]=o[0]*.1;q.X[13]=o[1]*.1;q.X[14]=-o[2]*.1;
  if(r>=0)for(const g of this.m.rec[r].mesh){const p=this.m.get(g);if(p.tri.length)q.parts.push(p);}
  // the front end
  let z=9;for(const p of q.parts)for(let i=0;i<p.n;i++)z=Math.min(z,p.pos[3*i+2]);let c=[0,0,0],k=0;for(const p of q.parts)for(let i=0;i<p.n;i++)if(p.pos[3*i+2]<z+.012){for(let j=0;j<3;j++)c[j]+=p.pos[3*i+j];k++;}q.front=k?c.map(v=>v/k):[0,0,0];return q;}}
const ITEMS={Items,parse};if(R)module.exports=ITEMS;else self.ITEMS=ITEMS;})();

// moves: Batman 2's own moves of a hero, played on Batman 1's skeleton
(function(){
const R=typeof require!=='undefined',N=R?require('./nu2.js'):self.NU2,M=R?require('./m4.js'):self.M4,C=R?require('./conv.js'):self.CONV;
// the names inside a sound trigger: a sound, or the number of one that every hero has his own of
const said=(x,a,b)=>{let s='';for(let i=a;i<b;i++)s+=String.fromCharCode(x[i]);const k=s.indexOf('Trigger SFX Data');return k<0?[]:(s.slice(k+16).match(/[A-Za-z][A-Za-z0-9_ ]{2,}/g)||[]).filter(w=>!/^(MOBJ|OLST|None)$/.test(w));};
// every action the hero knows, in the order his parts list names the sets: the first set wins
class Moves{
 static index(D){if(D.asIndex)return D.asIndex;const r=D.asIndex={};for(const f of D.f.keys())if(f.endsWith('.as'))r[f.split('\\').pop().slice(0,-3)]=f;return r;}
 static async open(D,h){const m=new Moves;m.D=D;m.h=h;m.act=new Map;const ix=Moves.index(D);D.asCache=D.asCache||new Map;
  for(const s of h.sets){const f=ix[s];if(!f)continue;if(!D.asCache.has(f)){const x=await D.read(f),c=N.selfdesc(x).L,E=c['Character Anim Entry']||[],T=c['Character Anim Trigger']||[],Q=c['Character Anim Trigger Range']||[];
    D.asCache.set(f,E.map((e,i)=>{const hi=i+1<E.length?E[i+1]._at:1e12;return{act:e.Action.toLowerCase(),file:(e['ANI4 Animation File 1']||'').toLowerCase(),a:e['Entry Frame'],b:e['Exit Frame'],fps:e['Frame Rate (FPS)']||30,cyc:!!e.Cycle,set:f,marks:T.filter(q=>q._at>e._at&&q._at<hi).map(q=>({type:(q['Trigger Type']||'').toLowerCase(),name:(q.Name||'').toLowerCase(),snd:/^sfx$/i.test(q['Trigger Type']||'')?said(x,q._at,q._end):null,at:Q.filter(z=>z._at>=q._at&&z._at<=q._end).map(z=>z['Start Frame'])}))};}));}
   for(const e of D.asCache.get(f))if(e.file&&!m.act.has(e.act))m.act.set(e.act,e);}
  return m;}
 has(...l){for(const a of l)if(this.act.has(a.toLowerCase()))return this.act.get(a.toLowerCase());return null;}
 async curves(e){const D=this.D,p=e.set.replace(/\.as$/,'_an4_nxg.pak'),n=this.h.fig.joints.length;D.pakCache=D.pakCache||new Map;if(!D.pakCache.has(p)){if(D.pakCache.size>24)D.pakCache.clear();D.pakCache.set(p,D.has(p)?N.pak(await D.read(p)):{});}const P=D.pakCache.get(p),k=e.file+'_def_nxg.an4';if(!P[k])return null;const k2=p+'/'+k;D.curveCache=D.curveCache||new Map;if(!D.curveCache.has(k2)){if(D.curveCache.size>60)D.curveCache.clear();D.curveCache.set(k2,P[k]());}const L=N.anims(D.curveCache.get(k2),n),w=this.h.wings;if(w){L.wings=N.anims(D.curveCache.get(k2),w.joints.length);if(!L.wings.length)L.wings=null;}if(this.h.brolly){L.brolly=N.anims(D.curveCache.get(k2),this.h.brolly.n);if(!L.brolly.length)L.brolly=null;}return L.length?L:null;}
 // how big a bone is at a frame
 size(L,f,b){let A=L.find(q=>f>q.start&&f<=q.end);if(!A)A=f<=L[0].start?L[0]:L[L.length-1];const t=Math.max(0,Math.min(A.keys-1,A.end-A.start>1?(f-1-A.start)*(A.keys-1)/(A.end-A.start-1):0)),k=Math.floor(t),X=A.key(k),Y=t>k?A.key(k+1):X;return[6,7,8].map(c=>X[9*b+c]+(Y[9*b+c]-X[9*b+c])*(t-k));}
 // Batman 2 body pose at a frame (1 = first)
 pose(L,f,J=this.h.fig.joints){let A=L.find(q=>f>q.start&&f<=q.end);if(!A)A=f<=L[0].start?L[0]:L[L.length-1];const t=Math.max(0,Math.min(A.keys-1,A.end-A.start>1?(f-1-A.start)*(A.keys-1)/(A.end-A.start-1):0)),k=Math.floor(t),u=t-k,X=A.key(k),Y=u>1e-4?A.key(k+1):X,W=[];
  for(let i=0;i<J.length;i++){const fl=A.flags(i),o=9*i;let l;if(fl&1){l=M.rot(X[o+3],X[o+4],X[o+5]);if(u>1e-4){const q=M.rot(Y[o+3],Y[o+4],Y[o+5]);for(let j=0;j<12;j++)l[j]+=(q[j]-l[j])*u;l=ortho(l);}}else l=M.I();if(fl&8)for(let a=0;a<3;a++){const s=X[o+6+a]+(Y[o+6+a]-X[o+6+a])*u;for(let b=0;b<3;b++)l[4*a+b]*=s;}if(fl&2)for(let j=0;j<3;j++)l[12+j]=X[o+j]+(Y[o+j]-X[o+j])*u;l=M.flip(l);W.push(J[i].parent<0?l:M.mul(l,W[J[i].parent]));}return W;}}
const ortho=m=>{const r=m.slice(),n=a=>{const l=Math.hypot(r[a],r[a+1],r[a+2])||1;r[a]/=l;r[a+1]/=l;r[a+2]/=l;};n(0);const d=r[0]*r[4]+r[1]*r[5]+r[2]*r[6];for(let j=0;j<3;j++)r[4+j]-=d*r[j];n(4);const h=m[8]*(m[1]*m[6]-m[2]*m[5])+m[9]*(m[2]*m[4]-m[0]*m[6])+m[10]*(m[0]*m[5]-m[1]*m[4]),s=h<0?-1:1;r[8]=s*(r[1]*r[6]-r[2]*r[5]);r[9]=s*(r[2]*r[4]-r[0]*r[6]);r[10]=s*(r[0]*r[5]-r[1]*r[4]);return r;};
const angles=m=>{const y=Math.asin(Math.max(-1,Math.min(1,-m[2])));return Math.abs(m[2])<.99999?[Math.atan2(m[6],m[10]),y,Math.atan2(m[1],m[0])]:[Math.atan2(-m[9],m[5]),y,0];};
const near=(a,b)=>{const f=(v,w)=>{const d=v-w;return v-2*Math.PI*Math.round(d/(2*Math.PI));};const p=a.map((v,i)=>f(v,b[i])),q=[a[0]+Math.PI,Math.PI-a[1],a[2]+Math.PI].map((v,i)=>f(v,b[i])),s=l=>l.reduce((t,v,i)=>t+(v-b[i])*(v-b[i]),0);return s(q)<s(p)-1e-9?q:p;};
// the fixed link between the two skeletons: for every Batman 1 bone, where it sits on the Batman 2 bone that leads it
function link(h,sh){const fig=h.fig,T=C.fit(fig,sh,h.other),id=n=>fig.joints.findIndex(j=>j.name===n),L=[];const alt={LeftForeArmRoll:'LeftForeArm',RightForeArmRoll:'RightForeArm',Spine:'SpineBase',Spine2:'Spine1',LeftShoulder:'Spine2',RightShoulder:'Spine2',LeftToeBase:'LeftFoot',RightToeBase:'RightFoot',Neck:'Spine2',LeftWeapon:'LeftHand',RightWeapon:'RightHand'};
 for(let j=0;j<sh.nj;j++){let n=j===0?'Hips':j>24&&sh.joints[j].parent===23?null:C.DRIVE[j]||null,d=n?id(n):-1;for(let k=0;k<3&&d<0&&n;k++){n=alt[n];d=n?id(n):-1;}L.push(d<0?null:{d,K:M.mul(M.mul(sh.joints[j].W,M.inv(T[j])),fig.inv[d])});}
 return L;}
// Batman 1's cape has 12 bones, Batman 2's has more: find the turn and place of the 12 that bring every point of the cloth closest to where it was
function cloth(h,sh){const P=[];for(const p of h.P||[])if(p.src)for(let i=0;i<p.m.n;i+=2){const q=p.src,b=[];let s=0;for(let k=0;k<4;k++){const w=q.bw[4*i+k];if(w){b.push([(q.wing?1000:0)+q.bones[q.bi[4*i+k]],w]);s+=w;}}for(const z of b)z[1]/=s;P.push({x:[q.pos[3*i],q.pos[3*i+1],q.pos[3*i+2]],b,y:[p.m.pos[3*i],p.m.pos[3*i+1],p.m.pos[3*i+2]],w:p.m.w[i]});}
 if(!P.length)return null;const used=[];for(let b=25;b<37;b++){const l=[];P.forEach((p,i)=>{for(const[c,w]of p.w)if(c===b)l.push([i,w]);});used.push(l);}return{P,used,inv:sh.joints.map(j=>M.inv(j.W)),wings:P.some(p=>p.b.some(q=>q[0]>=1000))?h.wings:null};}
function rigid(p,q,w,n){let s=0,a=[0,0,0],b=[0,0,0];for(let i=0;i<n;i++){s+=w[i];for(let j=0;j<3;j++){a[j]+=w[i]*p[3*i+j];b[j]+=w[i]*q[3*i+j];}}for(let j=0;j<3;j++){a[j]/=s;b[j]/=s;}const S=new Float64Array(9);for(let i=0;i<n;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)S[3*j+k]+=w[i]*(p[3*i+j]-a[j])*(q[3*i+k]-b[k]);
 const[xx,xy,xz,yx,yy,yz,zx,zy,zz]=S;const A=[[xx+yy+zz,yz-zy,zx-xz,xy-yx],[yz-zy,xx-yy-zz,xy+yx,zx+xz],[zx-xz,xy+yx,yy-xx-zz,yz+zy],[xy-yx,zx+xz,yz+zy,zz-xx-yy]];let V=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]];
 for(let it=0;it<12;it++){let o=0;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)o+=A[i][j]*A[i][j];if(o<1e-22)break;for(let i=0;i<3;i++)for(let j=i+1;j<4;j++){if(Math.abs(A[i][j])<1e-16)continue;const t0=(A[j][j]-A[i][i])/(2*A[i][j]),t=(t0<0?-1:1)/(Math.abs(t0)+Math.sqrt(t0*t0+1)),c=1/Math.sqrt(t*t+1),e=t*c;for(let k=0;k<4;k++){const u=A[k][i],v=A[k][j];A[k][i]=c*u-e*v;A[k][j]=e*u+c*v;}for(let k=0;k<4;k++){const u=A[i][k],v=A[j][k];A[i][k]=c*u-e*v;A[j][k]=e*u+c*v;}for(let k=0;k<4;k++){const u=V[k][i],v=V[k][j];V[k][i]=c*u-e*v;V[k][j]=e*u+c*v;}}}
 let m=0;for(let i=1;i<4;i++)if(A[i][i]>A[m][m])m=i;const[qw,x,y,z]=[V[0][m],V[1][m],V[2][m],V[3][m]];const r=[1-2*(y*y+z*z),2*(x*y+qw*z),2*(x*z-qw*y),0,2*(x*y-qw*z),1-2*(x*x+z*z),2*(y*z+qw*x),0,2*(x*z+qw*y),2*(y*z-qw*x),1-2*(x*x+y*y),0,0,0,0,1];for(let j=0;j<3;j++)r[12+j]=b[j]-(a[0]*r[j]+a[1]*r[4+j]+a[2]*r[8+j]);return r;}
function drape(cl,h,W2,W,sh,dz,last,W3){const{P,used,inv}=cl,n=P.length,K=[],T=new Float64Array(3*n),G=[];const at=b=>K[b]||(K[b]=b>=1000?M.mul(M.mul(M.mul(cl.wings.inv[b-1000],W3[b-1000]),M.mul(cl.wings.at,W2[cl.wings.on])),dz):M.mul(M.mul(h.fig.inv[b],W2[b]),dz));P.forEach((p,i)=>{for(const[b,w]of p.b){const u=M.pt(at(b),...p.x);for(let j=0;j<3;j++)T[3*i+j]+=u[j]*w;}});
 for(let b=0;b<37;b++)G.push(b>=25&&last?M.mul(last[b],M.mul(inv[11],W[11])):M.mul(inv[b],W[b]));const cur=(i,skip)=>{const r=[0,0,0];for(const[b,w]of P[i].w){if(b===skip)continue;const u=M.pt(G[b],...P[i].y);for(let j=0;j<3;j++)r[j]+=u[j]*w;}return r;};const p=new Float64Array(3*n+24),q=new Float64Array(3*n+24),w=new Float64Array(n+8);
 const C0=G.slice();for(let it=0;it<(last?3:8);it++)for(let b=25;b<37;b++){const l=used[b-25];if(l.length<4)continue;let k=0,s=0;for(const[i,z]of l){const c=cur(i,b);for(let j=0;j<3;j++){p[3*k+j]=P[i].y[j];q[3*k+j]=(T[3*i+j]-c[j])/z;}w[k]=z*z;s+=z*z;k++;}
   // stay close to the last good place where the cloth says nothing
   const o=sh.joints[b].W;for(const d of[[.03,0,0],[-.03,0,0],[0,.03,0],[0,-.03,0],[0,0,.03],[0,0,-.03]]){const a=[o[12]+d[0],o[13]+d[1],o[14]+d[2]],u=M.pt(C0[b],...a);for(let j=0;j<3;j++){p[3*k+j]=a[j];q[3*k+j]=u[j];}w[k++]=s*.004;}
   G[b]=rigid(p,q,w,k);}
 const back=M.inv(M.mul(inv[11],W[11]));const keep=G.map((g,b)=>b>=25?M.mul(g,back):null);for(let b=25;b<37;b++)W[b]=M.mul(sh.joints[b].W,G[b]);return keep;}
// frames of a move -> for every bone and frame: move xyz, turn xyz (what the game's own files hold)
function retarget(mv,L,sh,lk,first,last,ref,cl){const n=sh.nj,F=last-first+1,memo=new Map;let keep=null;
 const local=(f,prev)=>{const W2=mv.pose(L,f),W=[],o=new Float64Array(6*n+(mv.h.brolly?3:0)),R0=W2[0],dz=[1,0,0,0,0,1,0,0,0,0,1,0,-R0[12],0,-.0079-R0[14],1];// the way he travels is the game's business, not the move's
   for(let j=0;j<n;j++){const p=sh.joints[j].parent;W.push(lk[j]?ortho(M.mul(M.mul(lk[j].K,W2[lk[j].d]),dz)):M.mul(M.mul(sh.joints[j].W,M.inv(sh.joints[p].W)),W[p]));}if(cl)keep=drape(cl,mv.h,W2,W,sh,dz,keep,cl.wings?L.wings?mv.pose(L.wings,f,cl.wings.joints):cl.wings.inv.map(M.inv):null);
   for(let j=0;j<n;j++){const p=sh.joints[j].parent,l=M.flip(p<0?W[j]:M.mul(W[j],M.inv(W[p])));o[6*j]=l[12];o[6*j+1]=l[13];o[6*j+2]=l[14];const a=near(angles(l),[prev[6*j+3],prev[6*j+4],prev[6*j+5]]);for(let k=0;k<3;k++)o[6*j+3+k]=a[k];}if(mv.h.brolly)o.set(L.brolly?mv.size(L.brolly,f,mv.h.brolly.k):mv.h.brolly.shut,6*n);return o;};
 const all=[];let prev=ref;for(let f=0;f<F;f++){prev=local(first+f,prev);all.push(prev);}
 const seg=L.find(q=>q.start===first-1&&q.end===last),own=seg&&seg.keys<F&&seg.keys>1?seg.keys:0;// Batman 2 itself has fewer keys here: take just those
 // as few keys as the move allows
 const at=t=>{const k=Math.min(F-1,Math.floor(t+1e-9)),u=t-k;if(u<1e-6||k+1>=F)return all[k];const a=all[k],b=all[k+1],o=new Float64Array(a.length);for(let i=0;i<a.length;i++)o[i]=a[i]+(b[i]-a[i])*u;return o;};
 for(const st of[5,4,3,2,0]){const K=st?Math.ceil((F-1)/st)+1:own;if(K<3||K>=F)continue;const X=[];for(let k=0;k<K;k++)X.push(at(k*(F-1)/(K-1)));if(!st)return X;let ok=true;for(let f=0;f<F&&ok;f++){const t=f*(K-1)/(F-1),k=Math.min(K-2,Math.floor(t)),u=t-k;for(let i=6*n;i<all[f].length;i++)if(Math.abs(X[k][i]+(X[k+1][i]-X[k][i])*u-all[f][i])>.12)ok=false;for(let i=0;i<6*n;i++){const c=i>=150?cl&&cl.wings?1.5:4:1,g=X[k],q=X[k+1],w=all[f],e=Math.abs(g[i]+(q[i]-g[i])*u-w[i]);if(e>(i%6<3?.0025:.035)*c){if(i%6>2){// large numbers near a pole can still be a small turn
       const o=i-i%6+3,a=M.rot(g[o]+(q[o]-g[o])*u,g[o+1]+(q[o+1]-g[o+1])*u,g[o+2]+(q[o+2]-g[o+2])*u),b=M.rot(w[o],w[o+1],w[o+2]);let t=0;for(const z of[0,1,2,4,5,6,8,9,10])t+=a[z]*b[z];if(Math.acos(Math.max(-1,Math.min(1,(t-1)/2)))<.045*c){i=o+2;continue;}}ok=false;break;}}}if(ok)return X;}
 return all;}
// writes one move file. X: per key a list of bones x (move xyz, turn xyz); frames = length of the move in the game's frames
// (three more numbers at the end of a key: the size of bone 25)
function write(X,frames,name,n){const K=X.length,grow=X[0].length>6*n,ix=(j,c)=>c<6?6*j+c:6*n+c-6,cst=[],ty=new Uint16Array(9*n),ch=[];const fl=new Uint8Array(n);for(let j=0;j<n;j++){fl[j]=(j?3:0x43)|(grow&&j===25?8:0);for(let c=0;c<9;c++){if(c>5&&!(grow&&j===25)){ty[9*j+c]=0xffff;cst.push([9*j+c,1]);continue;}let lo=1e9,hi=-1e9;for(let k=0;k<K;k++){const v=X[k][ix(j,c)];lo=Math.min(lo,v);hi=Math.max(hi,v);}if(K===1||hi-lo<(c<3?2e-4:1.5e-3)*(j>=25?4:1))cst.push([9*j+c,(lo+hi)/2]);else ch.push({j,c,lo,hi});}}
 let lo=1e9,hi=-1e9;for(const[,v]of cst){lo=Math.min(lo,v);hi=Math.max(hi,v);}const sc=(hi-lo)/65535||1e-9,tab=new Map,vals=[];for(const[i,v]of cst){const q=Math.round((v-lo)/sc);if(!tab.has(q)){tab.set(q,vals.length);vals.push(q);}ty[i]=16+tab.get(q);}
 const B=((K-1)>>2)+1,NB=B+2;let stride=0;for(const q of ch){// low and high ends take turns, so that every value lies between the ends of its block
   const g=k=>X[Math.min(K-1,k)][ix(q.j,q.c)],mn=[],mx=[];for(let b=0;b<B;b++){let a=1e9,e=-1e9;for(let s=0;s<4;s++){const v=g(4*b+s);a=Math.min(a,v);e=Math.max(e,v);}mn.push(a);mx.push(e);}q.end=[];for(let b=0;b<NB;b++){const l=Math.min(mn[Math.min(B-1,b)],mn[Math.max(0,Math.min(B-1,b-1))]),t=Math.max(mx[Math.min(B-1,b)],mx[Math.max(0,Math.min(B-1,b-1))]);q.end.push(b&1?t:l);}
   let w=0;for(let b=0;b<B;b++)w=Math.max(w,Math.abs(q.end[b+1]-q.end[b]));const tol=(q.c<3?5e-4:4e-3)*(q.j>=25?5:1);q.t=(w/63+(q.hi-q.lo)/255)/2<tol?6:7;ty[9*q.j+q.c]=q.t;q.o=stride;stride+=q.t===6?4:8;}
 const pK=0x70,pT=pK+2*vals.length,pC=pT+18*n+3&~3,pB=pC+8*ch.length,pF=pB+NB*stride,size=pF+n+3&~3,x=new Uint8Array(size),v=new DataView(x.buffer),u2=(o,a)=>v.setUint16(o,a,true),u4=(o,a)=>v.setUint32(o,a>>>0,true),f4=(o,a)=>v.setFloat32(o,a,true);
 u4(0,0x414E4938);u2(4,n);u2(6,K);u2(8,stride);u2(10,frames);u2(12,9);u2(14,0);x[19]=4;u2(22,frames);f4(0x1c,lo);f4(0x20,sc);u4(0x24,pC);u4(0x28,pK);u4(0x2c,pT);u4(0x30,pB);u4(0x34,pF);for(let i=0;i<name.length&&i<30;i++)x[0x50+i]=name.charCodeAt(i);
 vals.forEach((q,i)=>u2(pK+2*i,q));ty.forEach((q,i)=>u2(pT+2*i,q));x.set(fl,pF);
 ch.forEach((q,i)=>{const m=q.t===6?255:65535,s=(q.hi-q.lo)/m,E=q.end.map((a,b)=>Math.max(0,Math.min(m,b&1?Math.ceil((a-q.lo)/s-1e-6):Math.floor((a-q.lo)/s+1e-6))));f4(pC+8*i,s);f4(pC+8*i+4,q.lo);for(let b=0;b<NB;b++){const a=E[b],e=E[Math.min(NB-1,b+1)],o=pB+b*stride+q.o,z=[0,1,2,3].map(k=>{const y=(X[Math.min(K-1,4*b+k)][ix(q.j,q.c)]-q.lo)/s;return a===e?0:Math.max(0,Math.min(1,(y-a)/(e-a)));});
   if(q.t===6)u4(o,a|z.reduce((t,y,k)=>t|Math.round(y*63)<<8+6*k,0));else{const w=z.map(y=>Math.round(y*4095));u2(o,a);u2(o+2,w[0]|(w[3]&15)<<12);u2(o+4,w[1]|(w[3]>>4&15)<<12);u2(o+6,w[2]|(w[3]>>8&15)<<12);}}});
 return x;}
const MOVES={Moves,cloth,link,retarget,write,angles,near,ortho};if(R)module.exports=MOVES;else self.MOVES=MOVES;})();

// hero pictures: Batman 2's own picture inside a Batman 1 picture file
(function(){
// 256 colours for a picture that is partly see-through
function quant4(px,n){const H=new Map;for(let i=0;i<n;i++){let a=px[4*i+3];if(a<8)a=0;const k=a?[px[4*i],px[4*i+1],px[4*i+2],a]:[0,0,0,0],q=(k[0]>>1)*2097152+(k[1]>>1)*16384+(k[2]>>1)*128+(a>>1);let e=H.get(q);if(!e)H.set(q,e=[k[0],k[1],k[2],k[3],0]);e[4]++;}
 let C=[...H.values()],B=[C];while(B.length<256){let bi=-1,bs=0,ax=0;B.forEach((b,i)=>{if(b.length<2)return;for(let a=0;a<4;a++){let lo=255,hi=0,s=0;for(const q of b){const v=a<3?q[a]*q[3]/255:q[3];lo=Math.min(lo,v);hi=Math.max(hi,v);s+=q[4];}const z=(hi-lo)*(hi-lo)*Math.sqrt(s);if(z>bs){bs=z;bi=i;ax=a;}}});if(bi<0)break;const f=q=>ax<3?q[ax]*q[3]/255:q[3],b=B[bi].sort((p,q)=>f(p)-f(q)||p[0]-q[0]||p[1]-q[1]||p[2]-q[2]||p[3]-q[3]),mid=(f(b[0])+f(b[b.length-1]))/2;let k=b.findIndex(q=>f(q)>mid);if(k<1)k=b.length>>1;B[bi]=b.slice(0,k);B.push(b.slice(k));}
 const pal=new Uint8Array(1024);B.forEach((b,i)=>{let s=0,sa=0,r=[0,0,0,0];for(const q of b){const w=q[4],wa=w*(q[3]+1);s+=w;sa+=wa;for(let j=0;j<3;j++)r[j]+=q[j]*wa;r[3]+=q[3]*w;}for(let j=0;j<3;j++)pal[4*i+j]=Math.round(r[j]/sa);pal[4*i+3]=Math.round(r[3]/s);});
 const memo=new Map,ix=new Uint8Array(n);for(let i=0;i<n;i++){let a=px[4*i+3];if(a<8)a=0;const r=a?px[4*i]:0,g=a?px[4*i+1]:0,b=a?px[4*i+2]:0,k=r*16777216+g*65536+b*256+a;let m=memo.get(k);if(m===undefined){let d=1e12;m=0;for(let p=0;p<B.length;p++){const u=pal[4*p+3],da=a-u,q=Math.max(a,u)/255,e=2*da*da+q*q*(2*(r-pal[4*p])**2+4*(g-pal[4*p+1])**2+(b-pal[4*p+2])**2);if(e<d){d=e;m=p;}}memo.set(k,m);}ix[i]=m;}return{ix,pal};}
// tpl = a simple picture file of the game (one 64x64 picture on a card)
function icon(tpl,t,name){const v=new DataView(tpl.buffer,tpl.byteOffset,tpl.length),u=o=>v.getUint32(o,true),tag=s=>{for(let k=0;k<tpl.length-4;k++)if(tpl[k]===s.charCodeAt(0)&&tpl[k+1]===s.charCodeAt(1)&&tpl[k+2]===s.charCodeAt(2)&&tpl[k+3]===s.charCodeAt(3))return k;return -1;};const gs=tag('GSNH'),pn=tag('PNTR'),n=u(pn+8),P=[];for(let k=0;k<n;k++){const a=pn+12+4*k,r=a+v.getInt32(a,true);P.push([r,r+v.getInt32(r,true)]);}const at=a=>P.find(p=>p[0]===a)[1],tx=at(at(gs+0x10)),px=at(tx+0x88)+16,w0=u(tx),h0=u(tx+4),pal=at(tx+0x90);if(pal!==px+w0*h0)throw Error('picture file');
 const cut=pal,sh=t.w*t.h-w0*h0,nw=a=>a>=cut?a+sh:a,R=new Uint8Array(tpl.length+sh),rv=new DataView(R.buffer);R.set(tpl.subarray(0,cut));R.set(tpl.subarray(cut),cut+sh);const q=quant4(t.px,t.w*t.h);let o=px;for(let y=0;y<t.h;y+=8)for(let x=0;x<t.w;x+=16)for(let r=0;r<8;r++){R.set(q.ix.subarray((y+r)*t.w+x,(y+r)*t.w+x+16),o);o+=16;}R.set(q.pal,pal+sh);rv.setUint32(tx,t.w,true);rv.setUint32(tx+4,t.h,true);
 for(const[a,b]of P)if(b>=0&&b<tpl.length)rv.setInt32(nw(a),nw(b)-nw(a),true);const pp=pn+sh;P.forEach(([a],k)=>rv.setInt32(pp+12+4*k,nw(a)-(pp+12+4*k),true));rv.setInt32(4,-R.length,true);rv.setInt32(0x18,v.getInt32(0x18,true)+sh,true);const cd=tag('CDAT');if(cd>=0)rv.setUint32(nw(cd)+4,v.getUint32(cd+4,true)+sh,true);
 // the two names inside: the picture and the card it is on
 const old=[];for(let k=0;k<R.length-5;k++)if(R[k]===105&&R[k+1]===99&&R[k+2]===111&&R[k+3]===110&&R[k+4]===95){let e=k;while(R[e])e++;old.push([k,e]);k=e;}let c=0;for(const[a,e]of old.slice(0,2)){const s=c++===0?name+'1':name;if(s.length>e-a)throw Error('name too long');R.fill(0,a,e);for(let i=0;i<s.length;i++)R[a+i]=s.charCodeAt(i);}return R;}
const ICON={icon,quant4};if(typeof module!=='undefined')module.exports=ICON;else self.ICON=ICON;})();

// the sounds and voices of Batman 2's heroes. They stay as they are in the player's own file; the page plays them itself, next to the sound of the game
(function(){
const R=typeof require!=='undefined';
const txt=x=>{let s='';for(let i=0;i<x.length;i+=8192)s+=String.fromCharCode.apply(null,x.subarray(i,i+8192));return s;};
class Sounds{
 static async open(D){const s=new Sounds;s.D=D;s.one=new Map;s.many=new Map;s.at=new Map;s.used=new Map;if(!D.has('audio\\samples.cfg'))return null;
  // the list of all sounds: one per line, and groups to choose from
  let on=true;for(const l0 of txt(await D.read('audio\\samples.cfg')).split(/\r?\n/)){const l=l0.replace(/(;|\/\/).*$/,'').trim(),p=/^platform\s+(.*)$/i.exec(l);if(p){on=/\bpc\b/i.test(p[1]);continue;}if(/^endplatform/i.test(l)){on=true;continue;}if(!on)continue;
   const w=[...l.matchAll(/"([^"]*)"|(\S+)/g)].map(m=>m[1]===undefined?m[2]:m[1]);if(/^sample$/i.test(w[0])&&/^name$/i.test(w[1])){const q={name:w[2],vol:1,rv:0,rp:0,loop:false,file:''};for(let i=3;i<w.length;i++){const k=w[i].toLowerCase(),n=()=>+w[++i]||0;if(k==='filename')q.file=w[++i].toLowerCase();else if(k==='volume')q.vol=n();else if(k==='randvol')q.rv=n();else if(k==='randpitch')q.rp=n();else if(k==='loop')q.loop=true;}if(!s.one.has(w[2].toLowerCase()))s.one.set(w[2].toLowerCase(),q);}
   else if(/^group$/i.test(w[0])&&/^name$/i.test(w[1])&&/^samples$/i.test(w[3]||''))s.many.set(w[2].toLowerCase(),w.slice(4).map(z=>z.toLowerCase()));}
  // two packs hold them; only their lists of contents are read here
  for(const f of['audio\\globalsfx_pc.pac','audio\\restsfx_pc.pac']){if(!D.has(f))continue;const[a,z,n0]=D.e[D.f.get(f)];if(z!==n0)continue;const h=await D.rd(a,64),v=new DataView(h.buffer,h.byteOffset,h.length);if(v.getUint32(0,true)!==0x1234567a)continue;const n=v.getUint32(4,true),end=v.getUint32(28,true),x=await D.rd(a,Math.min(end,z)),d=new DataView(x.buffer,x.byteOffset,x.length);
   for(let i=0;i<n;i++){const q=24+28*i,o=d.getUint32(q,true),b=d.getUint32(q+4,true),c=d.getUint32(q+8,true);let e=o;while(e<x.length&&x[e])e++;const nm=txt(x.subarray(o,e)).toLowerCase();if(!s.at.has(nm))s.at.set(nm,[a+b,c]);}}
  return s;}
 parts(name){const k=name.toLowerCase(),l=this.many.get(k)||(this.one.has(k)?[k]:[]);return l.map(n=>this.one.get(n)).filter(q=>q&&this.where(q));}
 where(q){return this.at.get('samples\\'+q.file+'.wav')||this.at.get('samples\\'+q.file+'.cbx');}
 has(name){return!!name&&this.parts(name).length>0;}
 // a name the game can use; '' when Batman 2 has no such sound
 use(name){if(!this.has(name))return'';const k=name.toLowerCase();if(!this.used.has(k))this.used.set(k,name);return'b2:'+name;}
 // for the game: one name per line, with a star when it goes on and on
 list(){return[...this.used].map(([k,n])=>(this.parts(k)[0].loop?'*':'-')+n).join('\n')+'\n';}
 // for the page: what every name is made of, and the pieces themselves, one after the other
 async data(){const L=[],P=new Map,out=[];let at=0;for(const[k]of this.used)L.push(this.parts(k).map(q=>{if(!P.has(q.file)){const[a,n]=this.where(q);P.set(q.file,{a,n,at});at+=n;}const p=P.get(q.file);return{at:p.at,n:p.n,vol:q.vol,rv:q.rv,rp:q.rp,loop:q.loop};}));for(const p of P.values())out.push(await this.D.rd(p.a,p.n));const x=new Uint8Array(at);let o=0;for(const b of out){x.set(b,o);o+=b.length;}return{list:L,bytes:x};}}
// --- the small voice format of Batman 2: "MicroTalk". Worked out by Andrew D'Addesio (utkencode) and the vgmstream authors (ISC licence, Copyright (c) 2008-2025 Adam Gashlin, bnnm and others)
const RC=[0,-.996776,-.990327,-.983879,-.977431,-.970982,-.964534,-.958085,-.951637,-.930754,-.90496,-.879167,-.853373,-.827579,-.801786,-.775992,-.750198,-.724405,-.698611,-.670635,-.619048,-.56746,-.515873,-.464286,-.412698,-.361111,-.309524,-.257937,-.206349,-.154762,-.103175,-.051587];for(let i=32;i<64;i++)RC.push(i===32?0:-RC[64-i]);
const NEXT=[1,1,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],SIZE=[8,7,8,7,2,2,2,3,3,4,4,3,3,5,5,4,4,6,6,5,5,7,7,6,6,8,8,7,7],PULSE=[0,0,0,0,0,-1,1,-1,1,-2,2,-2,2,-3,3,-3,3,-4,4,-4,4,-5,5,-5,5,-6,6,-6,6];
// the two code books, rebuilt from the lengths of their words (lowest bit first)
const BOOK=[new Uint8Array(256),new Uint8Array(256)];
{const a=BOOK[0],b=BOOK[1];for(let i=0;i<256;i++){const l=i&3;a[i]=l===0?4:l===1?6:l===2?5:(i&7)===3?((i&15)===3?9:10):(i&15)===7?((i&31)===7?13:14):(i&31)===15?((i&63)===15?17:18):(i&63)===31?((i&127)===31?21:22):(i&127)===63?((i&255)===63?25:26):(i&255)===127?0:2;
  b[i]=(i&3)===0?4:(i&3)===2?((i&7)===2?7:8):(i&7)===1?11:(i&7)===5?12:(i&15)===3?15:(i&15)===11?16:(i&31)===7?19:(i&31)===23?20:(i&63)===15?23:(i&63)===47?24:(i&127)===31?27:(i&127)===95?28:(i&127)===63?1:3;}}
const GAIN=new Float32Array(64);{let g=64;for(let i=0;i<64;i++){GAIN[i]=g;g*=1.068;}}
function talk(x){const total=new DataView(x.buffer,x.byteOffset,x.length).getUint32(4,true)>>1,out=new Int16Array(total);let p=12,val=x[p++]||0,cnt=8;const bits=n=>{const r=val&(1<<n)-1;val>>>=n;cnt-=n;if(cnt<8){val|=(p<x.length?x[p++]:0)<<cnt;cnt+=8;}return r;},peek=n=>val&(1<<n)-1;
 const rc=new Float64Array(12),hist=new Float64Array(12),buf=new Float64Array(756),S=324,ex=new Float64Array(118),dl=new Float64Array(12),lpc=new Float64Array(12),t1=new Float64Array(12),t2=new Float64Array(12);let n=0;
 const residual=(multi,o)=>{let i=0;if(multi){let m=0;while(i<108){const c=BOOK[m][peek(8)];m=NEXT[c];bits(SIZE[c]);if(c>3){ex[o+i]=PULSE[c];i+=2;}else if(c>1){let k=7+bits(6);if(i+k*2>108)k=108-i>>1;while(k-->0){ex[o+i]=0;i+=2;}}else{let v=7;while(bits(1)&&v<4000)v++;if(!bits(1))v=-v;ex[o+i]=v;i+=2;}}}else while(i<108){const c=peek(2);let v=0;if(c===1){v=-2;bits(2);}else if(c===3){v=2;bits(2);}else bits(1);ex[o+i]=v;i+=2;}};
 const filter=(at,blocks)=>{for(let i=10;i>=0;i--)t2[i+1]=rc[i];t2[0]=1;for(let i=0;i<12;i++){let v=-(rc[11]*t2[11]);for(let j=10;j>=0;j--){v-=rc[j]*t2[j];t2[j+1]=v*rc[j]+t2[j];}t2[0]=v;t1[i]=v;for(let j=0;j<i;j++)v-=t1[i-1-j]*lpc[j];lpc[i]=v;}
  let q=S+at;for(let i=0;i<blocks;i++)for(let j=0;j<12;j++){let v=buf[q];let k=0;for(;k<j;k++)v+=lpc[k]*hist[k-j+12];for(;k<12;k++)v+=lpc[k]*hist[k-j];hist[11-j]=v;buf[q++]=v;}};
 while(n<total){let multi=false;for(let i=0;i<12;i++){let k;if(i===0){k=bits(6);if(k<24)multi=true;}else k=i<4?bits(6):16+bits(5);dl[i]=(RC[k]-rc[i])*.25;}
  for(let i=0;i<4;i++){const lag=bits(8),pg=bits(4)/15;let g=GAIN[bits(6)];const al=bits(1),zero=bits(1);residual(multi,5+al);const o=5+1-al;if(zero)for(let j=0;j<108;j+=2)ex[o+j]=0;else{for(let j=0;j<5;j++)ex[j]=ex[113+j]=0;for(let j=0;j<108;j+=2){const a=ex[o+j-5]+(o+j+5<118?ex[o+j+5]:0),b=ex[o+j-3]+ex[o+j+3],c=ex[o+j-1]+ex[o+j+1];ex[o+j]=a*.01803268-b*.11459156+c*.59738597;}g*=.5;}
   for(let j=0;j<108;j++)buf[S+108*i+j]=g*ex[5+j]+pg*buf[Math.max(0,108*i+216-lag+j)];}
  for(let i=0;i<324;i++)buf[i]=buf[S+108+i];for(let i=0;i<4;i++){for(let j=0;j<12;j++)rc[j]+=dl[j];filter(12*i,i<3?1:33);}
  for(let i=0;i<432&&n<total;i++)out[n++]=Math.max(-32768,Math.min(32767,Math.round(buf[S+i])));}
 return out;}
// one piece -> its samples and their speed
function decode(x){const v=new DataView(x.buffer,x.byteOffset,x.length);if(x[0]===33)return{rate:v.getUint32(8,true)&0xffff||22050,pcm:talk(x)};let p=12,rate=22050,bits=16,ch=1,pcm=null,loop=null;while(p+8<=x.length){const id=v.getUint32(p,true),n=v.getUint32(p+4,true);if(id===0x20746d66){ch=v.getUint16(p+10,true);rate=v.getUint32(p+12,true);bits=v.getUint16(p+22,true);}else if(id===0x61746164){const m=Math.min(n,x.length-p-8)/(bits>>3)/ch|0;pcm=new Int16Array(m);for(let i=0;i<m;i++)pcm[i]=bits===8?(x[p+8+i*ch]-128)<<8:v.getInt16(p+8+2*i*ch,true);}else if(id===0x6c706d73&&n>=60&&v.getUint32(p+36,true))loop=[v.getUint32(p+8+44,true),v.getUint32(p+8+48,true)+1];p+=8+n+(n&1);}return{rate,pcm:pcm||new Int16Array(1),loop};}
const SOUNDS={Sounds,decode,talk};if(R)module.exports=SOUNDS;else self.SOUNDS=SOUNDS;})();

// puts a converted hero together: pieces -> layers of a Batman 1 hero file
(function(){
const R=typeof require!=='undefined',M=R?require('./m4.js'):self.M4,C=R?require('./conv.js'):self.CONV;
// layers of every new hero: 0 what never bends (head, hands, hips, wings), 1 body and limbs, 2 cape, 3 pieces to fall apart, 4 thing in the hand,
// 5 the thing he throws, on its own (the game draws it by itself while it flies)
const join=l=>{let n=0,t=0;for(const p of l){n+=p.pos.length/3;t+=p.tri.length;}const r={pos:new Float64Array(3*n),nor:new Float64Array(3*n),uv:new Float64Array(2*n),tri:new Uint32Array(t),w:l[0].w?[]:null};let a=0,b=0;for(const p of l){r.pos.set(p.pos,3*a);r.nor.set(p.nor,3*a);r.uv.set(p.uv,2*a);for(let i=0;i<p.tri.length;i++)r.tri[b+i]=p.tri[i]+a;if(r.w)for(const q of p.w)r.w.push(q);a+=p.pos.length/3;b+=p.tri.length;}return r;};
const flat=(p,bones)=>{const nw=bones.length,n=p.w.length,w=new Float64Array(n*nw);p.w.forEach((l,i)=>{let s=0;for(const[b,z]of l){const k=bones.indexOf(b);if(k>=0){w[i*nw+k]+=z;s+=z;}}for(let k=0;k<nw;k++)w[i*nw+k]/=s||1;});return{pos:p.pos,nor:p.nor,uv:p.uv,tri:p.tri,w,bones,mat:p.mat};};
// split until every part needs at most `max` bones
function split(p,max){const tb=[],n=p.tri.length/3,B=p.w.map(l=>l.filter(q=>q[1]>.02).map(q=>q[0])),top=p.w.map(l=>l.slice().sort((a,b)=>b[1]-a[1]).map(q=>q[0]));for(let i=0;i<n;i++)tb.push(new Set([...B[p.tri[3*i]],...B[p.tri[3*i+1]],...B[p.tri[3*i+2]]]));tb.forEach((s,i)=>{for(let k=3;s.size>max&&k>0;k--){s.clear();for(let j=0;j<3;j++)for(const b of top[p.tri[3*i+j]].slice(0,k))s.add(b);}});const all=new Set;for(const s of tb)for(const b of s)all.add(b);
 const bins=[];if(all.size<=max)bins.push({b:all,t:tb.map((_,i)=>i)});else{const order=tb.map((_,i)=>i).sort((x,y)=>Math.min(...tb[x])-Math.min(...tb[y])||Math.max(...tb[x])-Math.max(...tb[y])||x-y);for(const i of order){let g=bins.find(q=>[...tb[i]].every(b=>q.b.has(b)));if(!g){g=bins.find(q=>new Set([...q.b,...tb[i]]).size<=max);if(!g)bins.push(g={b:new Set,t:[]});for(const b of tb[i])g.b.add(b);}g.t.push(i);}}
 return bins.map(q=>{const map=new Map,tri=new Uint32Array(3*q.t.length);q.t.sort((a,b)=>a-b).forEach((i,k)=>{for(let j=0;j<3;j++){const v=p.tri[3*i+j];if(!map.has(v))map.set(v,map.size);tri[3*k+j]=map.get(v);}});const N=map.size,r={pos:new Float64Array(3*N),nor:new Float64Array(3*N),uv:new Float64Array(2*N),w:new Array(N),tri};for(const[v,k]of map){r.pos.set(p.pos.subarray(3*v,3*v+3),3*k);r.nor.set(p.nor.subarray(3*v,3*v+3),3*k);r.uv.set(p.uv.subarray(2*v,2*v+2),2*k);r.w[k]=p.w[v];}return flat(r,[...q.b].sort((a,b)=>a-b));});}
function layers(h,sh){const L=[{r:new Map},{s:[]},{s:[]},{r:new Map},{r:new Map}];if(h.P.some(p=>p.kind==='thing'))L.push({r:new Map});const inv=sh.joints.map(j=>M.inv(j.W)),glass=[];
 const rigid=(l,b,p,mat)=>{const n=p.m.n,pos=new Float64Array(3*n),nor=new Float64Array(3*n);for(let i=0;i<n;i++){pos.set(M.pt(inv[b],p.m.pos[3*i],p.m.pos[3*i+1],p.m.pos[3*i+2]),3*i);nor.set(M.dir(inv[b],p.m.nor[3*i],p.m.nor[3*i+1],p.m.nor[3*i+2]),3*i);}const k=b*100+mat;if(!L[l].r.has(k))L[l].r.set(k,[]);L[l].r.get(k).push({pos,nor,uv:p.uv,tri:p.m.tri});};
 const limb=new Map;for(const p of h.P){let mat=0;if(p.see){let k=glass.findIndex(g=>g.a===p.see.a&&!g.tex===!p.see.tex&&g.c.join()===p.see.c.join());if(k<0)k=glass.push(p.see)-1;mat=sh.nm-1-k;}if(!p.m.w){rigid(p.kind==='thing'?5:p.kind==='item'?4:p.kind==='dead'?3:0,p.bone,p,mat);continue;}
  const used=new Map;for(const l of p.m.w)for(const[b,z]of l)used.set(b,(used.get(b)||0)+z);let one=used.size===1?[...used.keys()][0]:-1;if(one<0){let t=0,m=0,mb=0;for(const[b,z]of used){t+=z;if(z>m){m=z;mb=b;}}if(m/t>.9995)one=mb;}
  if(one>=0&&(p.kind==='hand'||p.kind==='head'||p.kind==='hips'||p.kind==='glasses')){rigid(0,one,p,mat);continue;}
  const key=p.kind==='cape'?'2:cape':p.kind==='wing'?'2:wing'+mat:'1:'+(p.kind==='body'?(h.other?p.name:'body'):p.name)+(mat?':'+mat:'');if(!limb.has(key))limb.set(key,[]);limb.get(key).push({pos:p.m.pos,nor:p.m.nor,uv:p.uv,tri:p.m.tri,w:p.m.w,mat});}
 for(const[k,l]of limb){const q=split(join(l),8);for(const x of q)x.mat=l[0].mat;L[+k[0]].s.push(...q);}
 const out=L.map(l=>{const r={};if(l.r&&l.r.size){const by=new Map;for(const[k,v]of l.r){const b=k/100|0,q=join(v);q.mat=k%100;delete q.w;if(!by.has(b))by.set(b,[]);by.get(b).push(q);}const part=f=>[...by].sort((a,b)=>a[0]-b[0]).map(([b,v])=>[b,v.filter(f).sort((x,y)=>x.mat-y.mat)]).filter(q=>q[1].length);r.rigid=part(x=>!x.mat);const c=part(x=>x.mat);if(c.length)r.clear=c;}if(l.s&&l.s.length){r.skin=l.s.filter(x=>!x.mat);const c=l.s.filter(x=>x.mat);if(c.length)r.clearskin=c;if(!r.skin.length)delete r.skin;}return r;});
 return{layers:out,glass};}
function build(h,sh){const pic=h.finish(),{layers:L,glass}=layers(h,sh);if(glass.length)pic.glass=glass;if(h.marks)pic.marks=h.marks;const r=sh.build(L,pic);r.layers=L.map(l=>(l.rigid?1:0)|(l.skin?2:0));return r;}
const ASM={layers,build,split,join};if(R)module.exports=ASM;else self.ASM=ASM;})();

// all the files the game needs for the heroes of Batman 2, made from the player's own two games
(function(){
const R=typeof require!=='undefined',N=R?require('./nu2.js'):self.NU2,P1=R?require('./psp1.js'):self.PSP1,C=R?require('./conv.js'):self.CONV,A=R?require('./asm.js'):self.ASM,V=R?require('./moves.js'):self.MOVES,I=R?require('./icon.js'):self.ICON,M4=R?require('./m4.js'):self.M4;
const text=x=>{let s='';for(let i=0;i<x.length;i+=8192)s+=String.fromCharCode.apply(null,x.subarray(i,i+8192));return s;},bytes=s=>{const x=new Uint8Array(s.length);for(let i=0;i<s.length;i++)x[i]=s.charCodeAt(i);return x;};
// packs like the ones the moves live in
function unpack(x){const v=new DataView(x.buffer,x.byteOffset,x.length),n=v.getUint32(4,true),L=[];for(let i=0;i<n;i++){const q=24+28*i,a=v.getUint32(q,true),o=v.getUint32(q+4,true),s=v.getUint32(q+8,true);let e=a;while(x[e])e++;L.push([text(x.subarray(a,e)),x.subarray(o,o+s)]);}return L;}
function pack(L){let p=24+28*L.length;const at=[];for(const[n]of L){at.push([p]);p+=n.length+1;}L.forEach(([,d],i)=>{p=p+15&~15;at[i].push(p);p+=d.length;});p=p+3&~3;const x=new Uint8Array(p),v=new DataView(x.buffer);v.setUint32(0,0x1234567a,true);v.setUint32(4,L.length,true);v.setUint32(8,p,true);v.setUint32(20,0x402f4c,true);L.forEach(([n,d],i)=>{const q=24+28*i;v.setUint32(q,at[i][0],true);v.setUint32(q+4,at[i][1],true);v.setUint32(q+8,d.length,true);v.setUint32(q+12,16,true);x.set(bytes(n),at[i][0]);x.set(d,at[i][1]);});let s=0x12345678;for(let i=0;i<p;i++)s=s+x[i]|0;v.setUint32(12,s>>>0,true);return x;}
// Batman 2's own collection, without the build-your-own ones and the vehicles
async function list(D){const t=text(await D.read('chars\\collection.txt')),L=[];for(const m of t.matchAll(/^\s*collect\s+"([^"]+)"/gm)){const n=m[1].toLowerCase();if(!/^custom/.test(n)&&!L.some(q=>q.n===n))L.push({n});}const cd={};for(const f of D.f.keys())if(/^chars\\.*\.cd$/.test(f))cd[f.split('\\').pop().slice(0,-3)]=f;for(const l of L)l.cd=cd[l.n];return L.filter(l=>l.cd&&/minifigs|small|creatures/.test(l.cd)).map((l,i)=>({...l,i}));}
// what Batman 2 says about a hero, line by line
async function facts(D,h){const f=h.cd.replace(/\.cd$/,'.txt'),L=[];if(D.has(f))for(const l of text(await D.read(f)).replace(/(\/\/|;).*$/gm,'').split(/\r?\n/)){const w=l.trim().replace(/=/g,' ').split(/\s+/);if(w[0])L.push([w[0].toLowerCase(),...w.slice(1).map(z=>z.replace(/"/g,''))]);}return L;}
const has=(F,k)=>F.some(l=>l[0]===k),val=(F,k,d)=>{const l=F.find(l=>l[0]===k);return l?l[1]:d;};
// a settings file of Batman 1: the lines at the top, then one block for every move
function blocks(t){const L=t.replace(/(\/\/|;|#).*$/gm,'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean),top=[],B=[];let b=null;for(const l of L){if(/^anim_start/i.test(l))B.push(b={name:(l.match(/"([^"]*)"/)||[])[1]||l.split(/[=\s]+/)[1],l:[]});else if(/^anim_end/i.test(l))b=null;else if(b)b.l.push(l);else if(!B.length)top.push(l);}for(const q of B)q.act=((q.l.find(l=>/^action/i.test(l))||'').match(/"([^"]*)"/)||[])[1];return{top,B:B.filter(q=>q.act)};}
const num=(b,k)=>{const l=b.l.find(l=>new RegExp('^'+k+'\\s*[= ]','i').test(l));return l?parseFloat(l.replace(/^[^=\s]+\s*=?\s*/,'')):undefined;};
// Batman 1 action <- names it may have in Batman 2, best first
const KIN={takehit:['takehit1','takehit'],electriczap:['zapped'],combatroll_fall:['combatroll_jump'],idle:['idle','idle1'],fight1:['fight1','swordcombo1','fightcombo1','bash'],fight2:['fight2','swordcombo2','fightcombo2'],fight3:['fight3','swordcombo3'],fight4:['fight4','swordcombo4'],fight5:['fight5','swordcombo5'],fight6:['fight6','swordcombo6'],lunge:['lunge','weapon_lunge'],lungeland:['lungeland','weapon_lungeland'],fire2:['hover_shoot_targeting','hover_shoot','hover'],eat:['freezebreath'],shoot2:['sonar_shoot','walkshoot','shoot_targeting','idle'],shoot:['shoot','shoot_targeting'],superpush_pull:['superpush_pull']};
const USE='idle idle2 idle3 idle4 run tiptoe walk jump land fall fallland combatroll_jump combatroll_fall combatroll_land lunge lungeland climb_up climb_idle climb_down push pulllever build slide splat takehit takehit2 takehit3 fight1 fight2 fight3 fight4 fight5 fight6 walljump_wait electriczap glide shoot shootleft shootright shootback jump2 land2 whip_crack superpush_idle superpush_pull superpush_push superstrength_throw target throw throw_wait catch grappleaim grapplecatch grapplethrow grapplewait grapple_down grapple_gunout grapple_hang grapple_idle grapple_up hover fly fire2 eat shoot2'.split(' ');
const find=(mv,a,acts)=>{const l=(acts&&acts[a]?[acts[a]]:[]).concat(KIN[a]||[a]);return mv.has(...l,...['gun_','rifle_','dualgun_','weapon_'].flatMap(p=>l.map(n=>p+n)));};
const LONG={lungeland:32,combatroll_land:26,fallland:48,land:27};// the long tail of a landing would only keep the player waiting
// what they are called: Batman 2's own table of words
async function names(D,L){const x=await D.read('stuff\\text\\text.csv'),t=new TextDecoder().decode(x),want=new Map;for(const h of L){const F=await facts(D,h);want.set(String(val(F,'name',h.n)).toUpperCase(),h);}const out=new Map;
 for(const l of t.split(/\r?\n/)){const m=l.match(/^"([^"]+)","[^"]*","[^"]*","((?:[^"]|"")*)"/);if(!m)continue;const h=want.get(m[1].toUpperCase());if(h&&!out.has(h.n))out.set(h.n,m[2].replace(/""/g,'"').replace(/[^\x20-\x7e]/g,''));}
 return L.map(h=>out.get(h.n)||h.n.replace(/_/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase()));}
const iconName=i=>'icon_b2_'+(i<10?'0':'')+i;
// the lists the game reads: everybody of Batman 1, then the new ones
const LOOPS=['SM_Laser_Start','SM_Laser_Lp','SM_Freeze_Lp','BC_Sonar_Lp','BC_SonarPulse','MB_Sonar_Lp','MB_SonarPulse','Haz_WaterFire_Lp','SM_Fly_Lp','SM_JumpFlight','GL_Hover_Lp'];
async function lists(D,B,L,S){if(S)LOOPS.forEach(n=>S.use(n));const says=k=>S&&S.use(k)||'none',old=text(await B.read('stuff\\bolttypes.txt')).replace(/\s*$/,'\r\n');let c=text(await B.read('chars\\chars.txt'));for(const x of L)c+=`\r\nchar_start\r\n\tdir "b2_${x.n}"\r\n\tfile "b2_${x.n}"\r\nchar_end\r\n`;return new Map([['chars\\b2chars.txt',bytes(c)],['chars\\b2names.txt',bytes((await Promise.all((await names(D,L)).map(async(n,i)=>{const F=await facts(D,L[i]);return(await skills(D,B,L[i],F,[])).p.toString(16)+' '+n;}))).join('\n')+'\n')],['stuff\\b2bolts.txt',bytes(old+BOLTS(old,says))],...(S?[['stuff\\b2sounds.txt',bytes(S.list())]]:[])]);}
// shots that Batman 1 has no name for, made of things it does have
const bolt=(n,l)=>`bolttype_start\r\n\tname "${n}"\r\n\t${l.join('\r\n\t')}\r\nbolttype_end\r\n`,RAY=['gravity 0','radius 0.1','scaletime 0.01','scene things','shadow_obj "none"','debris_shoot "none"','part_hit "none"','damage 1','deflected_bolttype "none"','rand_angle 0'];
const HEAT=['speed 9','duration 0.4','scale 2.2',...RAY,'obj "hero_bolt"','glow_obj "none"','debris_hit "Bullet_Spark"','flags "no_deflect" "no_bounce" "no_deflected_bolt" "can_destroy_shiny"'];
// a shot of Batman 1 under a new name, with the sounds of the gun in Batman 2
const like=(t,from,n,shoot,hit)=>{const b=t.split(/(?=bolttype_start)/i).find(q=>new RegExp('name\\s+"'+from+'"','i').test(q));return b?b.replace(/(bolttype_end)[\s\S]*/i,'$1\r\n').replace(/name\s+"[^"]*"/i,`name "${n}"`).replace(/^\s*sfx(_shoot|_hit)?\s.*$/gim,'').replace(/bolttype_end/i,`\tsfx_shoot "${shoot}"\r\n\tsfx_hit "${hit}"\r\nbolttype_end`):'';};
const BOLTS=(t,says)=>like(t,'bullet','b2gun',says('PistolFire'),says('PistolImp'))+like(t,'bullet','b2bow',says('Crossbow_Fire'),says('Crossbow_Impact'))+like(t,'freeze','b2ice',says('FreezeGun_Fire'),says('FreezeGun_Hit'))+bolt('b2heat',[...HEAT,'sfx_shoot "none"','sfx_hit "none"'])+bolt('b2heat2',[...HEAT,'sfx_shoot "none"','sfx_hit "none"'])+bolt('b2breath',['speed 4','duration 0.45','scale 1.6',...RAY,'obj "hero_bolt"','debris_hit "FREEZEHITSMALL"','debris_moving "FREEZE" 100','sfx_shoot "none"','sfx_hit "none"','flags "no_deflect" "freeze" "no_bounce" "no_deflected_bolt"'])+bolt('b2sonic',['speed 5','duration 0.7','scale 3',...RAY,'obj "hero_bolt"','debris_hit "Bolt_hit"','sfx_shoot "none"','sfx_hit "none"','flags "no_deflect" "no_bounce" "no_deflected_bolt" "can_destroy_shiny"'])+bolt('b2water',['speed 5','duration 0.45','scale 1.6',...RAY,'obj "hero_bolt"','bolt_water','sfx_shoot "none"','sfx_hit "none"','flags "no_deflect" "no_bounce" "no_deflected_bolt"'])+bolt('b2ray',['speed 6','duration 1','scale 1.6',...RAY,'obj "hero_bolt"','glow_obj "hero_glow"','debris_hit "Bullet_Spark"',`sfx_shoot "${says('LaserPistol_Fire')}"`,`sfx_hit "${says('Laser_Impact')}"`,'flags "shoot_flash"']);
// what he can do: Batman 2's own list, said in Batman 1's words. Anything Batman 1 has no word for is a power of the mod
const POWER={fly:1,safe:2,heat:4,breath:8,sonic:0x10,water:0x20,ring:0x40,wings:0x80,throws:0x100};
const LIKE={policeman_01:'policeman_1'},WINGS=/^(hawkman|hawkgirl|killermoth|manbat)$/;
async function skills(D,B,x,F,hold,S,h){const winged=h?h.att.some(a=>/^Wings/.test(a['Attachment Name'])):WINGS.test(x.n);const on=k=>F.some(l=>l[0]===k&&!/^off$/i.test(l[1]||'')),add=k=>F.some(l=>l[0]==='addon'&&l[1].toLowerCase()===k.toLowerCase()),item=re=>F.some(l=>l[0]==='default_item'&&re.test(l[1]));
 let p=F.some(l=>l[0]==='boomerang')&&F.some(l=>l[0]==='default_item'&&/mallet|tray/i.test(l[1]))?POWER.throws:0;if(add('FlyingHandlerAddon'))p|=POWER.fly;if(on('has_invincibility'))p|=POWER.safe;if(add('LaserVision')||add('CyborgLaserVision'))p|=POWER.heat;if(add('SuperPower_ColdBreath'))p|=POWER.breath;if(add('SonarPulse'))p|=POWER.sonic;if(add('WaterGunAddOn'))p|=POWER.water;if(p&POWER.fly){if(/^(greenlantern|sinestro)$/.test(x.n))p|=POWER.ring;if(winged)p|=POWER.wings;}
 const w=[],g=new Set;const girl=on('female');for(const k of['super_strength','hazard_protection','cannot_be_frozen','always_fast_build','always_regenerate_hearts'])if(on(k))w.push(k);if(on('super_strength'))g.add('strong');if(on('full_underwater_movement'))w.push('swimmer');
 if(girl)w.push('is_a_girl');if(on('girl_power')){w.push('security_access "LoveHearts"');g.add('girl');}if(on('high_jump_double')){w.push('high_jump','jump_2_speed=2.8');g.add('jump2');}if(on('has_whip')&&!on('zipup')){w.push('has_whip','extra_character_locator=0');g.add('whip');}if(on('zipup'))w.push('zipup');
 if(F.some(l=>l[0]==='boomerang'))w.push('got_batarang');if(on('glide_anytime')||on('fallswithstyle')){w.push('glide_anytime');g.add('glide');if(on('glide_anytime'))w.push('sfx_glide_is_brolly');}
 // shooters
 const gun=hold.some(q=>q.it.gun)||on('can_fire')||item(/gun$|gun_|huntressbow|deconstructor|pistol/i)&&!item(/sonar/i);if(gun){w.push('blaster','can_fire','no_weapon','no_weapon_check','no_gunout','no_gunin','no_weapon_draw',`bolt_type="${item(/icegun/i)?'b2ice':item(/deconstructor|raygun/i)?'b2ray':item(/bow$/i)?'b2bow':'b2gun'}"`);g.add('gun');}else w.push('no_weapon');
 const n=hold.filter(q=>q.it.gun).length;w.push('weapon_shoot_locator=3');if(n>1||p&POWER.heat)w.push('weapon_shoot_locator_2=8');if(p&(POWER.heat|POWER.breath))w.push('weapon_shoot_locator_2=8','weapon_shoot_locator_3=9');
 // the same person in Batman 1: his voice, and the tricks he has there
 const old='chars\\'+(LIKE[x.n]||x.n)+'\\'+(LIKE[x.n]||x.n)+'.txt';let voice=[];if(B.has(old)){const t=blocks(text(await B.read(old))).top;voice=t.filter(l=>/^(sfx_(grunt|hurt|die|doomed|chatter|shoot)|chatter_delay|streak)/i.test(l));for(const l of t){const k=l.toLowerCase().split(/[\s=]/)[0];if(/^(mind_control|can_electrocute|detonator_type|hazard_protection|immune_to_dragbombs|deflect_bolts)$/.test(k)&&!w.includes(k))w.push(l);if(k==='mind_control'){g.add('mind');w.push('security_access "NoDoor"');}}}
 if(!voice.length)voice=['grunt','hurt','die','doomed'].map((k,i)=>`sfx_${k}="${girl?'Batgirl':'Bruce'}_${['Grunt','Hurt','Death','DeathFall'][i]}"`);
 // his real voice, when the file of Batman 2 has it
 if(S&&h){const own=mine(h),v=k=>S.use(own[{hurt:1,die:2,doomed:2}[k]])||S.use(val(F,'sfx_'+k));if(v('hurt'))voice=['hurt','die','doomed'].map(k=>[k,v(k)]).filter(q=>q[1]).map(([k,n])=>`sfx_${k}="${n}"`).concat(voice.filter(l=>/^streak/i.test(l)));}
 const G=new Set(g);if(p&POWER.fly)G.add('fly');if(p&(POWER.heat|POWER.sonic|POWER.water))G.add('ray');if(p&POWER.breath)G.add('breath');return{p,w,voice,g:G,two:n>1};}
// the sounds that every hero has his own of, by number
const mine=h=>{const o={};for(const q of h.c['Character SFX']||[]){const k=/(\d+)$/.exec(q['Char SFX Name']||'');if(k)o[+k[1]]=q['SFX Name'];}return o;};
// what Batman 1 already makes a noise for by itself
const LOUD=/^(jump|swipe|combatroll|lungeslam|land|takehit|fs_|lego_|ps_punch|ladder|double_jump|punch|grapple|csub_|zip|slide)/i;
// the thing he throws like Batman throws his batarang
const THING=(F,W)=>{if(!W||!F.some(q=>q[0]==='boomerang'))return null;for(const q of F)if(q[0]==='default_item'||q[0]==='item'){if(!/arang$|tiara|mallet|boomerang|tray/i.test(q[1]))continue;const it=W.get(q[1]);if(it&&it.parts.length)return it;}return null;};
const HOLDS=(F,W)=>{const l=[];if(!W)return l;for(const q of F)if(q[0]==='default_item'){const it=W.get(q[1]);if(it&&it.held&&it.parts.length&&!/umbrella/i.test(q[1]))l.push({it,hand:l.length?'Left':'Right'});}return l.slice(0,2);};
// the Penguin's umbrella is a little figure of its own in Batman 2, with a bone that opens and closes it: one of the spare bones, now on his hand, does that here
async function brolly(D,h,sh){const a=h.att.find(q=>/umbrella/i.test(q['Resource File'])),p=a&&a['Resource File'].toLowerCase()+'_nxg.ghg';if(!a||!D.has(p))return sh;const m=await h.model(p),k=m.joints.findIndex(j=>j.name==='scaler'),loc=h.fig.loc.find(l=>l.name==='RightHand_Locator');if(k<0||m.rec.length<2)return sh;const up=M4.I(),b=M4.inv(m.inv[k]);for(let j=12;j<15;j++)up[j]=b[j];const TT=M4.mul(M4.mul(up,M4.mul(a['Object Offset'],M4.mul(loc.m,M4.inv(h.fig.inv[loc.joint])))),C.fit(h.fig,sh,h.other)[23]);h.brolly={m,k,TT,n:m.joints.length,shut:[0,5,10].map(j=>Math.hypot(b[j&~3],b[(j&~3)+1],b[(j&~3)+2]))};const s=Object.create(sh);s.joints=sh.joints.map((j,i)=>i===25?{...j,parent:23,W:V.ortho(TT)}:j);return s;}
// moves that only some have; the numbers come from Batman 1's own people, the moves themselves from Batman 2 when it has them
const EXTRA={strong:['bane',/^superpush_|^superstrength/],girl:['catwoman',/^security$/],jump2:['catwoman',/^jump2$/],whip:['catwoman',/^whip_/],mind:['riddler',/^(mindcontrol|security|zap_em)$/],gun:['joker',/^shoot/],glide:['penguin',/^glide$/]};
const OWN={fly:[['hover','hover',['no_headturn','blend_in=0.25','blend_out=0.25']],['fly','fly',['no_headturn','blend_in=0.25','blend_out=0.25','speed=2.2']]],ray:[['b2ray','shoot2',['no_headturn','blend_in=0.1','blend_out=0.15']],['b2airray','fire2',['no_headturn','blend_in=0.1','blend_out=0.15']]],breath:[['b2breath','eat',['no_headturn','blend_in=0.1','blend_out=0.15']]]};
// one hero, complete: model, moves, settings, picture
async function build(D,B,x,sh,base,cache,W,Z){const name='b2_'+x.n,dir='chars\\'+name+'\\',h=await C.Hero.open(D,x.cd,cache),F=await facts(D,x);h.hold=HOLDS(F,W);h.thing=THING(F,W);sh=await brolly(D,h,sh);
 const S=await skills(D,B,x,F,h.hold,Z,h),acts=h.hold.length?h.hold[0].it.acts:null;await h.pieces(sh);
 {const m=h.spots,ray=S.p&(POWER.heat|POWER.sonic|POWER.water|POWER.breath);h.marks=[];if(S.p&POWER.water||!ray)m.muzzle.forEach((q,i)=>h.marks.push([i?8:3,...q]));else if(m.eyes){if(S.p&POWER.sonic)h.marks.push([3,24,m.mouth]);else h.marks.push([3,24,m.eyes[F.some(l=>l[0]==='addon'&&/^cyborglaser/i.test(l[1]))?1:0]],[8,24,m.eyes[1]]);}if(m.mouth)h.marks.push([9,24,m.mouth]);}
 const r=A.build(h,sh),mv=await V.Moves.open(D,h),lk=V.link(h,sh),cl=V.cloth(h,sh),out=new Map,P=[],T=[];
 const ref=base.ref,len=n=>{const p=base.pack.get(n.toLowerCase());return p?new DataView(p.buffer,p.byteOffset).getUint16(10,true):0;},done=new Set;const stat={own:[],old:[]};const run2=+val(F,'run_speed',1.4),RUN=run2>2?run2:1.6*run2/1.4,WALK=+val(F,'walk_speed',.6),TIP=+val(F,'tiptoe_speed',.2);
 const todo=base.B.slice();for(const k of S.g){if(base.extra[k])todo.push(...base.extra[k]);for(const[n,act,l]of OWN[k]||[])todo.push({name:n,act,l:[`action="${act}"`,...l]});}const have=new Set;
 // in a move from Batman 1 nobody tells the wings what to do: they stay the way he holds them when he stands
 const more=[],blows=[];let calm=null;if(cl&&cl.wings||h.brolly){const e=find(mv,'idle',acts)||mv.has('idle','idle1'),L=e&&await mv.curves(e);if(L){const X=V.retarget(mv,L,sh,lk,e.a||1,(e.a||1)+1,ref,cl);calm=X[0].slice();calm.set(ref.slice(0,150));}}
 for(const b of todo){const a=b.act.toLowerCase();if(done.has(b.name.toLowerCase())||have.has(a)&&S.g.size&&!base.B.includes(b))continue;done.add(b.name.toLowerCase());have.add(a);const e=USE.includes(a)?find(mv,a,acts):null,L=e?await mv.curves(e):null;
  if(!L&&/^(fight[2-6]|idle[2-4])$/.test(a)&&find(mv,a.replace(/\d/,a[0]==='f'?'1':''),acts)){if(a[0]==='f')more.push(b);continue;}// he has fewer of them, but his own
  if(!L){if(!base.pack.has(b.name.toLowerCase()))continue;let old=base.pack.get(b.name.toLowerCase());if(calm)old=widen(old,b.name.toUpperCase()+'_PSP',sh,calm);P.push([`CHARS\\${name.toUpperCase()}\\${b.name.toUpperCase()}_PSP.AN3`,old]);T.push([b.name,b.l]);stat.old.push(a);continue;}
  let a0=e.a||1,a1=e.b;if(a==='combatroll_fall'){a0=a1;}if(LONG[a]&&a1-a0+1>LONG[a])a1=a0+LONG[a]-1;let X=V.retarget(mv,L,sh,lk,a0,a1,ref,cl);let n=a1-a0+1;if(X.length<2){X=[X[0],X[0]];n=2;}
  P.push([`CHARS\\${name.toUpperCase()}\\${b.name.toUpperCase()}_PSP.AN3`,V.write(X,n,b.name.toUpperCase()+'_PSP',sh.nj)]);stat.own.push(a+':'+n+'/'+X.length);
  // the numbers of this move
  const n1=len(b.name)||n,f1=num(b,'fpsec')||30,marks=(re)=>[...new Set(e.marks.filter(m=>re.test(m.type)).flatMap(m=>m.at))].filter(f=>f>=a0&&f<=a1).map(f=>f-a0+1).sort((p,q)=>p-q),k=n/n1;let l=b.l.filter(s=>!/^(fpsec|frame[1-4_]|speed\s*=|bsa|cycle)/i.test(s)&&!/^footsteps/i.test(s));const eff=l.findIndex(s=>/^effect_start/i.test(s));if(eff>=0)l=l.slice(0,eff);
  const put=(s,v)=>{if(v!==undefined&&!Number.isNaN(v))l.push(s+'='+(Math.round(v*1e4)/1e4));},cyc=b.l.some(s=>/^cycle\s*=\s*on/i.test(s))||!b.l.some(s=>/^cycle/i.test(s));if(!cyc||/^(lunge|jump)$/.test(a))l.push('cycle=off');
  let fps=e.fps;if(a==='run')fps*=RUN/run2;if(/^climb_(up|down)$/.test(a)||a==='push')fps=f1*k;put('fpsec',fps);
  const feet=marks(/foot step/);if(/^(run|walk|tiptoe|climb_up|climb_down|push)$/.test(a)){const f=feet.length?feet:[Math.max(1,n>>2),Math.max(2,3*n>>2)];l.push('footsteps');put('frame3',f[0]);put('frame4',f[1]===undefined?Math.min(n,f[0]+(n>>1)):f[1]);}
  // how far he goes in it, and when he has arrived
  let d=0,stop=n;{const z=f=>mv.pose(L,f)[0][14],z0=z(a0);d=-(z(a1)-z0);if(Math.abs(d)>.03)for(let f=a0;f<=a1;f++)if(Math.abs(z(f)-z0)>=.94*Math.abs(d)){stop=f-a0+1;break;}}
  if(/^fight/.test(a)){const s=marks(/sfx/).filter(f=>f<n*.8),hit=s.length?s[s.length-1]:Math.round(n*.45);put('frame_hit',Math.max(2,hit));const set=Math.max(hit+3,Math.min(n-1,hit+14));put('frame_settle',set);put('frame_stop',Math.min(stop,set));put('speed',Math.max(.6,Math.min(1.7,d>.05?d/(stop/fps):num(b,'speed')||1)));}
  else if(a==='lunge'){put('speed',num(b,'speed')||1.8);put('frame1',num(b,'frame1')||5);put('frame_stop',99);}
  else if(a==='lungeland'||a==='combatroll_land'){if(a==='lungeland')put('frame_hit',3);put('speed',Math.max(.3,Math.min(1.2,Math.abs(d)>.05?Math.abs(d)/(stop/fps):num(b,'speed')||.6)));put('frame_stop',Math.min(stop,14));}
  else if(a==='combatroll_jump')put('speed',num(b,'speed'));else if(/^takehit/.test(a)){if(d<-.04){put('speed',d/(stop/fps));put('frame_stop',stop);}}
  else if(/^(glide|fly|superpush_push|superpush_pull)$/.test(a)){put('speed',num(b,'speed'));}else for(const q of['frame1','frame2'])if(num(b,q)!==undefined)put(q,Math.max(1,Math.round(num(b,q)*k)));
  // what one hears in it: cries, wings, whooshes
  if(Z){const own=mine(h);let c=0;for(const m of e.marks)if(m.snd&&m.snd.length){const w=m.snd,k=w.map(z=>/^CHARSFX (\d+)$/.exec(z)).find(Boolean);if(k&&(k[1]==='1'||k[1]==='2'))continue;const n=k?own[+k[1]]||'':w[0];if(!n||LOUD.test(n)||!Z.has(n))continue;for(const f of m.at)if(f>=a0&&f<=a1&&c<8){c++;l.push('effect_start',`sfx="${Z.use(n)}"`,'frame='+Math.max(1,f-a0+1),'locators=0','effect_end');}}}
  if(/^fight/.test(a))blows.push([b.name,l]);T.push([b.name,l]);}
 // the game wants six blows that follow each other: his own ones again
 const TIME=/^(fpsec|frame\w*|speed)\s*=/i;more.forEach((b,i)=>{const[n,l]=blows[i%blows.length];T.push([n,[...b.l.filter(s=>!TIME.test(s)&&!/^(effect|footsteps|cycle|bsa)/i.test(s)),'cycle=off',...l.filter(s=>TIME.test(s)),...(l.includes('effect_start')?l.slice(l.indexOf('effect_start')):[])]]);});
 const on=[0,1,2,4].filter(i=>r.layers[i]).join(','),top=[];for(const k of['special','high','medium','low'])top.push(`layers_${k}=${on}`);top.push('layers_dead=0,3','fight_sequential');
 top.push(has(F,'hero')||!has(F,'villain')&&!has(F,'baddie')?'hero':'villain');if(has(F,'baddie'))top.push('baddie');
 top.push(`icon="${iconName(x.i)}"`,...S.voice,...S.w,...base.keep,'hit_points=4',`tiptoe_speed=${TIP}`,`walk_speed=${WALK}`,`run_speed=${Math.round(RUN*1e4)/1e4}`,'jump_speed=1.9','hover_time=3');
 {const f='stuff\\icons\\'+x.n+'_nxg.tex';out.set('stuff\\icons\\'+iconName(x.i)+'_psp.gsc',I.icon(base.card,N.dds(await D.read(f)),iconName(x.i)));}
 out.set(dir+name+'_psp.ghg',r.file);out.set(dir+name+'.fpk',pack(P));out.set(dir+name+'.txt',bytes(top.join('\n')+'\n\n'+T.map(([n,l])=>`anim_start="${n}"\n${l.join('\n')}\nanim_end\n`).join('\n')));return{name,files:out,stat,h,mv,F};}
// what the new heroes borrow from Batman 1
async function lender(B,hero,sh,drop,keep){const card=await B.read('stuff\\icons\\icon_zookeeper_psp.gsc');const t=blocks(text(await B.read(`chars\\${hero}\\${hero}.txt`))),P=new Map;for(const[n,d]of unpack(await B.read(`chars\\${hero}\\${hero}.fpk`)))if(/_PSP\.AN3$/i.test(n))P.set(n.split('\\').pop().slice(0,-8).toLowerCase(),d);
 const st=N.anim(P.get('stand')||P.get('idle'),0),K=st.key(0),ref=new Float64Array(6*sh.nj);for(let j=0;j<sh.nj;j++)for(let c=0;c<6;c++)ref[6*j+c]=K[9*j+c];const extra={};for(const k in EXTRA){const[n,re]=EXTRA[k],q=blocks(text(await B.read(`chars\\${n}\\${n}.txt`))),pk=new Map;for(const[m,d]of unpack(await B.read(`chars\\${n}\\${n}.fpk`)))pk.set(m.split('\\').pop().slice(0,-8).toLowerCase(),d);extra[k]=[];for(const b of q.B)if(re.test(b.act.toLowerCase())&&pk.has(b.name.toLowerCase())){const nm='x_'+b.name;extra[k].push({...b,name:nm});P.set(nm.toLowerCase(),widen(pk.get(b.name.toLowerCase()),nm.toUpperCase()+'_PSP',sh,ref));}}
 return{pack:P,B:t.B.filter(b=>!drop.test(b.name)),keep,ref,card,extra};}
// a move made for 25 bones: the cape's bones stay as they are
function widen(d,name,sh,ref){const a=N.anim(d,0),n=new DataView(d.buffer,d.byteOffset).getUint16(10,true),X=[];for(let k=0;k<a.keys;k++){const K=a.key(k),o=ref.slice();for(let j=0;j<Math.min(25,a.nodes);j++)for(let c=0;c<6;c++)o[6*j+c]=a.flags(j)&(c<3?2:1)?K[9*j+c]:0;X.push(o);}return V.write(X.length>1?X:[X[0],X[0]],Math.max(2,n),name,sh.nj);}
// the body and the moves every new hero starts from, out of Batman 1
// things read before, for the next heroes. What two heroes in a row did not need goes away again: phones have little room
class Shelf extends Map{constructor(){super();this.t=new Map;this.no=0;}get(k){if(super.has(k))this.t.set(k,this.no);return super.get(k);}set(k,v){this.t.set(k,this.no);return super.set(k,v);}next(){this.no++;for(const[k,n]of this.t)if(n<this.no-2){this.t.delete(k);this.delete(k);}}}
async function start(B){const sh=new P1.Shell(await B.read('chars\\robin\\robin_psp.ghg'));return{sh,cache:new Shelf,base:await lender(B,'robin',sh,/^(magnet|scuba|attract|suitchange|decoy|hack|bpheavyland|signal_hover)/i,['name_id=101','radius=0.1','miny=0','maxy=0.42','scale=1.0','acceleration=10','slide_orientation','head_locator=2','shadow_locators=4,5','throw_locator=0','grapple_locator=12','grapple_gun_locator=0','hand_locators=1,0','combat_roll can_direct_land','tightrope_walk','wall_jump','DieAir_PunchChance 20'])};}
const HERO={start,build,lists,names,lender,blocks,list,facts,has,val,pack,unpack,text,bytes};if(R)module.exports=HERO;else self.HERO=HERO;})();

/* Reads the player's own game: .iso, .cso, or the copy kept in this browser. Nothing leaves the device. */
const CHUNK=1<<19,FAR=2**30;
/* unpacks one small deflate block of a CSO file; stops when the block is full, so padding behind it does not matter */
const INF=(()=>{const lb=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],le=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],or=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  /* table: 15 bits in, symbol*16+length out, first 10 bits direct */
  const make=(L,n)=>{const c=new Uint16Array(17),nx=new Uint16Array(17);let max=0;for(let i=0;i<n;i++){c[L[i]]++;if(L[i]>max)max=L[i];}c[0]=0;for(let i=1,k=0;i<17;i++){k=(k+c[i-1])<<1;nx[i]=k;}
    const T=new Uint16Array(1<<max);for(let s=0;s<n;s++){const l=L[s];if(!l)continue;let k=nx[l]++,r=0;for(let i=0;i<l;i++){r=r<<1|k&1;k>>=1;}for(let j=r;j<T.length;j+=1<<l)T[j]=s<<4|l;}return{T,m:T.length-1};};
  const fl=new Uint8Array(288).fill(8,0,144).fill(9,144,256).fill(7,256,280).fill(8,280),FL=make(fl,288),FD=make(new Uint8Array(30).fill(5),30);return{lb,le,db,de,or,make,FL,FD};})();
function inflate(u,o){let p=0,b=0,n=0,w=0;const{lb,le,db,de,or,make,FL,FD}=INF,E=o.length;
  const bits=k=>{while(n<k){b|=(u[p++]||0)<<n;n+=8;}const v=b&(1<<k)-1;b>>>=k;n-=k;return v;},sym=t=>{while(n<15){b|=(u[p++]||0)<<n;n+=8;}const e=t.T[b&t.m],l=e&15;b>>>=l;n-=l;return l?e>>4:-1;};
  for(let last=0;!last&&w<E&&p<=u.length+4;){last=bits(1);const k=bits(2);let A=FL,B=FD;
    if(k===0){b>>>=n&7;n-=n&7;const l=bits(16);bits(16);p-=n>>3;b=0;n=0;o.set(u.subarray(p,p+Math.min(l,E-w)),w);p+=l;w+=l;continue;}
    if(k===2){const hl=bits(5)+257,hd=bits(5)+1,hc=bits(4)+4,c=new Uint8Array(19);for(let i=0;i<hc;i++)c[or[i]]=bits(3);const C=make(c,19),L=new Uint8Array(hl+hd);for(let i=0;i<hl+hd;){const s=sym(C);if(s<0)return o;if(s<16)L[i++]=s;else{const v=s===16?L[i-1]:0;let r=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);while(r--&&i<hl+hd)L[i++]=v;}}A=make(L.subarray(0,hl),hl);B=make(L.subarray(hl),hd);}
    for(;;){let s=sym(A);if(s<0||w>=E&&s!==256)return o;if(s<256){o[w++]=s;continue;}if(s===256)break;s-=257;const l=lb[s]+bits(le[s]);s=sym(B);if(s<0)return o;const d=db[s]+bits(de[s]);for(let i=0;i<l&&w<E;i++,w++)o[w]=o[w-d];}
  }return o;}
class Disc{
  constructor(src){this.src=src;this.files=new Map();this.open=[];this.names=[];this.cache=new Map();this.pin=new Map();this.want=null;this.max=96;this.stops=0;this.stopms=0;this.pack=null;this.heroes='';}
  /* the heroes made from Batman 2 lie behind the end of the disc, so everything that reads, keeps and looks ahead works for them too.
     heroes = the fingerprint of the ones the running game knows, '' = none */
  take(p){for(const k of[...this.cache.keys()])if(k>=FAR)this.cache.delete(k);this.pack=p;if(!this.can(this.heroes))this.heroes='';}
  get best(){return this.pack?this.pack.print:'';}
  can(p){return !p||!!this.pack&&this.pack.print===p;}
  use(p){if(!this.can(p))throw Error('This save has the Batman 2 heroes in it. Add your Batman 2 file first: menu, Batman 2 heroes.');this.heroes=p||'';}
  find(p){return KEEP.test(p)?this.files.get(p):this.heroes?this.pack.files.get(p):undefined;}
  /* the pieces the game asks for in the middle of every level (hero pictures and the like): kept in memory from the start, so play never waits for them */
  async warm(){const f=this.files.get('psp_game/usrdir/game.dat');if(!f)return;for(const k of[4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,1233,1235,1236,1237,1238,1239]){for(let i=Math.floor((f.o+k*524288)/CHUNK);i*CHUNK<Math.min(f.o+f.n,f.o+(k+1)*524288);i++)if(!this.pin.has(i)){while(this.want)await new Promise(r=>setTimeout(r,50));try{this.pin.set(i,await this.load(i));}catch{return;}await new Promise(r=>setTimeout(r,4));}}}
  ahead(i,f){if(i*CHUNK<f.o+f.n&&!this.pin.has(i)&&!this.cache.has(i))this.load(i).catch(()=>{});}
  static async fromFile(f){
    const head=new DataView(await f.slice(0,24).arrayBuffer());
    if(head.byteLength>=4&&head.getUint32(0)===0x504B0304)throw Error('zip');
    let read;
    if(head.byteLength>=24&&head.getUint32(0)===0x4349534F){ /* CSO: packed blocks */
      const total=Number(head.getBigUint64(8,true)),bs=head.getUint32(16,true),sh=head.getUint8(21),n=Math.ceil(total/bs);const ix=new Uint32Array(await f.slice(24,24+(n+1)*4).arrayBuffer());
      const at=i=>(ix[i]&0x7FFFFFFF)*2**sh;
      read=async(o,len)=>{const out=new Uint8Array(len),a=Math.floor(o/bs),b=Math.floor((o+len-1)/bs);const raw=new Uint8Array(await f.slice(at(a),at(b+1)).arrayBuffer());
        for(let i=a;i<=b;i++){let d=raw.subarray(at(i)-at(a),at(i+1)-at(a));if(!(ix[i]>>>31))d=inflate(d,new Uint8Array(bs));const s=i*bs,from=Math.max(o,s),to=Math.min(o+len,s+bs);out.set(d.subarray(from-s,to-s),from-o);}return out;};
    }else read=async(o,len)=>new Uint8Array(await f.slice(o,o+len).arrayBuffer());
    const d=new Disc({read});await d.iso();return d;
  }
  async iso(){
    const r=(o,n)=>this.src.read(o,n),pvd=await r(16*2048,2048);if(String.fromCharCode(...pvd.subarray(1,6))!=='CD001')throw Error('notiso');
    const td=new TextDecoder(),v=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
    const walk=async(lba,size,path)=>{const b=await r(lba*2048,size),d=v(b);let p=0;while(p<size){const l=b[p];if(!l){p=(p>>11)+1<<11;continue;}const nl=b[p+32],nm=td.decode(b.subarray(p+33,p+33+nl)).split(';')[0],x=d.getUint32(p+2,true),s=d.getUint32(p+10,true);
        if(nl>1||b[p+33]>1){if(b[p+25]&2){if(!/UPDATE$/i.test(nm))await walk(x,s,path+nm+'/');}else this.files.set((path+nm).toLowerCase(),{o:x*2048,n:s});}p+=l;}};
    const d=v(pvd);await walk(d.getUint32(158,true),d.getUint32(166,true),'');if(!this.files.has('psp_game/usrdir/game.dat'))throw Error('notgame');
  }
  async bytes(path){const f=this.files.get(path);if(!f)return null;return this.src.read(f.o,f.n);}
  async program(){for(const n of['psp_game/sysdir/boot.bin','psp_game/sysdir/eboot.bin']){const b=await this.bytes(n);if(b&&b[0]===0x7F&&b[1]===0x45)return b;}throw Error('locked');}
  /* what the running game asks for */
  fopen(p){p=p.toLowerCase().replace(/\\/g,'/').replace(/^[a-z0-9]+:\/*/,'').replace(/\/+/g,'/');
    /* the game only ever sees the files that the copy in the browser has too. So playing from the picked file and from the kept copy,
       or two friends of which one does this and one that, are exactly the same game */
    const f=this.find(p);if(!f)return -1;let h=this.names.indexOf(p);if(h<0){h=this.names.length;this.open.push(f);this.names.push(p);}
    /* music: have the start ready, and the start of its calm or action twin too, because the game jumps between them */
    if(/\.at3$/.test(p))for(const q of[p,p.replace(/_(qui|act)\.at3$/,(_,x)=>x==='qui'?'_act.at3':'_qui.at3')]){const g=this.files.get(q);if(g)this.ahead(Math.floor(g.o/CHUNK),g);}
    return h;}
  /* after waking a frozen game: the files it had open, in the same places */
  reopen(names){this.names=[];this.open=[];this.want=null;for(const p of names){this.names.push(p);this.open.push(this.find(p)||this.files.get(p)||{o:0,n:0,gone:true});}} /* a file that is not here (the disc's icon) must never stop a save from opening */
  get(i){const c=this.pin.get(i)||this.cache.get(i);return c instanceof Uint8Array?c:null;}
  fsize(h){return this.open[h].n;}
  fread(mem,h,off,dst,len){const f=this.open[h];if(f.gone){mem.fill(0,dst,dst+len);return len;}const a=f.o+off,i0=Math.floor(a/CHUNK),i1=Math.floor((a+len-1)/CHUNK);let miss=null;
    for(let i=i0;i<=i1;i++)if(!this.get(i))(miss=miss||[]).push(i);
    if(miss){this.want=miss;return -1;}
    for(let i=i0;i<=i1;i++){const c=this.get(i);if(this.cache.delete(i))this.cache.set(i,c);const s=i*CHUNK,from=Math.max(a,s),to=Math.min(a+len,s+CHUNK);mem.set(c.subarray(from-s,to-s),dst+from-a);}
    /* always stay ahead of whoever reads in a row */
    const nx=a+len;if(nx<f.o+f.n){const k=Math.floor(nx/CHUNK);this.ahead(k,f);if(len>=65536||nx%CHUNK>CHUNK*.6)this.ahead(k+1,f);}
    return len;}
  load(i){let c=this.pin.get(i)||this.cache.get(i);if(c)return c;c=(i>=FAR?this.pack.read((i-FAR)*CHUNK,CHUNK):this.src.read(i*CHUNK,CHUNK)).then(b=>{this.cache.set(i,b);for(const k of this.cache.keys()){if(this.cache.size<=this.max)break;if(this.cache.get(k) instanceof Uint8Array&&!(this.want&&this.want.includes(k)))this.cache.delete(k);}return b;},e=>{this.cache.delete(i);throw e;});this.cache.set(i,c);return c;}
  async wait(){const w=this.want,t=performance.now();await Promise.all(w.map(i=>this.load(i)));this.want=null;this.stops++;this.stopms+=performance.now()-t;}
}
/* ---- the copy kept in this browser, and the saves ---- */
const Store={
  db:null,
  async open(){if(this.db)return this.db;return this.db=await new Promise((y,n)=>{const r=indexedDB.open('fourheroes',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('disc');};r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error);r.onblocked=()=>n(Error('blocked'));});},
  async tx(s,m,f){const d=await this.open();return new Promise((y,n)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>y(q&&q.result);t.onerror=t.onabort=()=>n(t.error||Error('store'));});},
  get:(k,s='kv')=>Store.tx(s,'readonly',o=>o.get(k)),put:(k,v,s='kv')=>Store.tx(s,'readwrite',o=>o.put(v,k)),del:(k,s='kv')=>Store.tx(s,'readwrite',o=>o.delete(k)),
  keys:(s='kv')=>Store.tx(s,'readonly',o=>o.getAllKeys()),
  range:(p,s='kv')=>Store.tx(s,'readonly',o=>o.getAll(IDBKeyRange.bound(p,p+'\uffff')))
};
const KEEP=/^psp_game\/(sysdir\/boot\.bin|usrdir\/(game\.dat|audio\/.*|movies\/(?!.*_pal).*))$/;
async function keepDisc(disc,progress){ /* packs what the game needs one after the other in 4 MB pieces */
  const list=[...disc.files].filter(([p])=>KEEP.test(p)).sort((a,b)=>a[1].o-b[1].o),B=4<<20;let total=0;for(const[,f]of list)total+=f.n;
  await Store.tx('disc','readwrite',o=>o.clear());const table=[];let pos=0,buf=new Uint8Array(B),fill=0,i=0;
  const flush=async n=>{await Store.put(i++,new Blob([buf.subarray(0,n)]),'disc');fill=0;};
  for(const[p,f]of list){table.push([p,pos,f.n]);for(let o=0;o<f.n;){const k=Math.min(B-fill,f.n-o);buf.set(await disc.src.read(f.o+o,k),fill);fill+=k;o+=k;pos+=k;if(fill===B){await flush(B);progress(pos/total);}}}
  if(fill)await flush(fill);await Store.put('disc',{table,total,at:Date.now()});
}
async function keptDisc(){
  const m=await Store.get('disc');if(!m)return null;const B=4<<20;
  const d=new Disc({read:async(o,len)=>{const out=new Uint8Array(len);for(let i=Math.floor(o/B);i*B<o+len;i++){const b=await Store.get(i,'disc');if(!b)break;const s=i*B,from=Math.max(o,s),to=Math.min(o+len,s+b.size);if(to>from)out.set(new Uint8Array(await b.slice(from-s,to-s).arrayBuffer()),from-o);}return out;}});
  for(const[p,o,n]of m.table)d.files.set(p,{o,n});return d;
}
/* ---- the heroes made from the player's own copy of LEGO Batman 2, kept in this browser ---- */
const Extra={
  async info(){try{return await Store.get('b2')||null;}catch{return null;}},
  /* what a disc needs to hand them to the game */
  async open(){const m=await this.info();if(!m)return null;const B=m.piece,files=new Map(m.table.map(([p,o,n])=>['psp_game/usrdir/'+p,{o:FAR*CHUNK+o,n}]));
    const read=async(o,len)=>{const out=new Uint8Array(len);for(let i=Math.floor(o/B);i*B<Math.min(o+len,m.total);i++){const b=await Store.get('b2d/'+m.id+'/'+i);if(!b)throw Error('The Batman 2 heroes are not in this browser any more. Reload and add them again.');const s=i*B,from=Math.max(o,s),to=Math.min(o+len,s+b.size);if(to>from)out.set(new Uint8Array(await b.slice(from-s,to-s).arrayBuffer()),from-o);}return out;};
    if(!await Store.get('b2d/'+m.id+'/0'))return null;return{print:m.print,info:m,files,read,sound:()=>read(m.sound[0],m.sound[1])};},
  /* writes a new set next to the old one; the last step puts it in its place, so a set is always whole */
  async writer(){const id=Date.now().toString(36),B=1<<22,buf=new Uint8Array(B);let fill=0,i=0,pos=0;const table=[],flush=async()=>{await Store.put('b2d/'+id+'/'+i++,new Blob([buf.subarray(0,fill)]));fill=0;};
    const put=async d=>{const at=pos;for(let o=0;o<d.length;){const k=Math.min(B-fill,d.length-o);buf.set(d.subarray(o,o+k),fill);fill+=k;o+=k;pos+=k;if(fill===B)await flush();}while(pos&15&&fill<B){buf[fill++]=0;pos++;}if(fill===B)await flush();return at;};
    return{file:async(p,d)=>{table.push([p.toLowerCase().replace(/\\/g,'/'),await put(d),d.length]);},put,done:async m=>{if(fill)await flush();const r={...m,id,piece:B,total:pos,table,at:Date.now()};await Store.put('b2',r);await Extra.tidy(id);return r;},stop:()=>Extra.tidy()};},
  async tidy(id){if(!id){const m=await this.info();id=m&&m.id;}for(const k of await Store.keys())if(String(k).startsWith('b2d/')&&!String(k).startsWith('b2d/'+id+'/'))await Store.del(k);},
  async remove(){await Store.del('b2');await this.tidy();}
};

// makes the heroes, in the background, on the player's own device. files = what he picked, psp = his game file, or nothing when it is kept in this browser
onmessage=async e=>{
 const say=(p,t)=>postMessage({p,t});let out=null;
 try{
  let D=null,I=null;for(const f of e.data.files){let d=null;try{d=await NU2.Dat.open(async(o,n)=>new Uint8Array(await f.slice(o,o+n).arrayBuffer()),f.size);}catch{}if(!d)continue;if(d.has('chars\\collection.txt')&&d.has('chars\\minifigs\\super_characters\\super_minifig\\super_minifig_nxg.ghg'))D=d;else{const w=await ITEMS.Items.open(d).catch(()=>null);if(w)I=w;}}
  if(!D)throw Error(I?'only0':'notb2');say(.01,'Opening your games');
  const disc=e.data.psp?await Disc.fromFile(e.data.psp):await keptDisc(),g=disc&&disc.files.get('psp_game/usrdir/game.dat');if(!g)throw Error('nogame');
  const B=await NU2.Dat.open1((o,n)=>disc.src.read(g.o+o,n),g.n);if(!B)throw Error('nogame');
  const Z=await SOUNDS.Sounds.open(D),L=await HERO.list(D),N=await HERO.names(D,L),K=await HERO.start(B);out=await Extra.writer();
  const prints=[],icons=[],print=async(p,d)=>{const h=await crypto.subtle.digest('SHA-256',d);prints.push(p+' '+d.length+' '+[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join(''));};
  for(let i=0;i<L.length;i++){say(.02+.93*i/L.length,'Making '+N[i]);K.cache.next();const r=await HERO.build(D,B,L[i],K.sh,K.base,K.cache,I,Z);for(const[p,d]of r.files){if(/icons/i.test(p)){icons.push([p,d]);continue;}await print(p,d);await out.file(p,d);}}
  say(.95,'Collecting the voices');for(const[p,d]of[...icons,...await HERO.lists(D,B,L,Z)]){await print(p,d);await out.file(p,d);}
  const s=Z?await Z.data():{bytes:new Uint8Array(0),list:[]},at=await out.put(s.bytes),h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(prints.join('\n'))));
  const m=await out.done({print:[...h.subarray(0,8)].map(x=>x.toString(16).padStart(2,'0')).join(''),maker:e.data.maker,weapons:!!I,heroes:L.length,names:N,sound:[at,s.bytes.length],list:s.list});say(1,'Ready');postMessage({done:{...m,table:null,list:null}});
 }catch(x){if(out)await out.stop().catch(()=>{});postMessage({err:x&&x.message||String(x),stack:String(x&&x.stack).slice(0,600)});}
};

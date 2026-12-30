/* Bingkai mutiara: relief melati yang disinari langsung, sehingga pelanginya bergerak saat halaman digulir atau ponsel dimiringkan.
   Gambar biasa selalu ada di bawahnya, jadi tanpa WebGL atau di ponsel lambat bingkainya tetap tampil. Dimuat oleh undangan.js. */
import * as THREE from './three.module.min.js';
const daftar=[...document.querySelectorAll('[data-mutiara]')],akar=new URL('../img/',import.meta.url).href;
const r=new THREE.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});r.toneMapping=THREE.NoToneMapping;r.setClearColor(0,0);r.setPixelRatio(1);
/* Studio: satu softbox besar, dua strip, pantulan hangat dari bawah */
const studioHDRI=(()=>{const s=new THREE.Scene(),papan=(w,h,x,y,z,c,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.MeshBasicMaterial({color:new THREE.Color('#e6dfd8').multiplyScalar(.60),side:1})));
  papan(9,7,-6,8,7,'#fffaf3',4.4);papan(2,12,9,1,5,'#dcebff',2.8);papan(2,9,-10,-3,3,'#f6e4ff',2.4);papan(12,3,0,-9,4,'#ece4ea',1.0);papan(3,3,3,4,11,'#ffffff',2.4);
  const p=new THREE.PMREMGenerator(r),t=p.fromScene(s,.03).texture;p.dispose();return t})();
/* Ketebalan lapisan tipis yang tidak rata, supaya pola pelanginya alami */
const noiseTex=(()=>{const n=256,d=new Uint8Array(n*n*4),g=(x,y)=>{let v=0;for(const[a,b,c,f]of[[1,2,.4,.30],[3,-1,2.1,.24],[2,4,4.4,.18],[-5,3,1.2,.14],[6,7,3.3,.08],[9,-6,.7,.06]])v+=Math.sin((a*x+b*y)*6.28318+c+1.6*Math.sin((b*x-a*y)*6.28318))*f;return v*.5+.5};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,v=g(x/n,y/n)*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
const pecah=async nama=>{const g=new Image;g.src=akar+'peta-'+nama+'.webp';await g.decode();const c=document.createElement('canvas');c.width=g.width;c.height=g.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(g,0,0);
  const w=g.width/2,h=g.height/3,P=[0,1,2,3,4].map(i=>x.getImageData((i%2)*w,(i>>1)*h,w,h).data),n=w*h,nor=new Uint8Array(n*4),orm=new Uint8Array(n*4),warna=new Uint8Array(n*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=(j*w+i)*4,b=((h-1-j)*w+i)*4,X=P[0][a]/127.5-1,Y=P[1][a]/127.5-1,ao=P[3][a],em=P[4][a]/255,t=1-ao/255;
    nor[b]=P[0][a];nor[b+1]=P[1][a];nor[b+2]=Math.sqrt(Math.max(0,1-X*X-Y*Y))*127.5+127.5;nor[b+3]=255;orm[b]=ao;orm[b+1]=255-em*70;orm[b+2]=em*235;orm[b+3]=255;
    warna[b]=255-t*70;warna[b+1]=255-t*88;warna[b+2]=255-t*100;warna[b+3]=P[2][a]}
  const T=(d,s)=>{const t=new THREE.DataTexture(d,w,h);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
  return{w,h,floralNormal:T(nor),orm:T(orm),warna:T(warna,true)}};
const kam=new THREE.OrthographicCamera(-.5,.5,.5,-.5,.1,10);kam.position.z=3;
const buat=async nama=>{const p=await pecah(nama),s=new THREE.Scene(),a=p.h/p.w,q=noiseTex.clone();q.repeat.set(1.3,1.3*a);q.needsUpdate=true;
  const pearl=new THREE.MeshPhysicalMaterial({
    color:0xf3e6da,roughness:.3,
    iridescence:1,iridescenceIOR:1.5,
    iridescenceThicknessRange:[150,450],
    iridescenceThicknessMap:q,          // pola pelangi tidak rata
    normalMap:p.floralNormal,           // relief melati
    clearcoat:.6,clearcoatRoughness:.2,
    envMap:studioHDRI,
    map:p.warna,aoMap:p.orm,aoMapIntensity:1,metalnessMap:p.orm,metalness:1,roughnessMap:p.orm,clearcoatNormalMap:p.floralNormal,transparent:true});
  if(nama==='piagam')pearl.color.set('#f3ebe8');
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(1,1),pearl));const l=new THREE.DirectionalLight('#fffdfb',1.6);l.position.set(-2.2,2.6,2);s.add(l);return{...p,s,l,m:pearl}};
const adegan={},K=[];let miring=0,arah=0,antre=false,akhir=0,lambat=0,beku=false;
const lukis=k=>{const b=k.el.getBoundingClientRect(),f=beku?0:(b.top+b.height/2)/innerHeight-.5,q=adegan[k.nama],W=Math.min(q.w,Math.round(k.el.offsetWidth*Math.min(devicePixelRatio||1,1.75))),H=Math.round(W*q.h/q.w);if(!W)return;
  if(k.c.width!==W){k.c.width=W;k.c.height=H}r.setSize(W,H,false);const g=f*1.5+arah;q.m.envMapRotation.set(miring-f*.35,g,0);q.l.position.set(-2.2-g*1.6,2.6+f,2);r.render(q.s,kam);k.x.clearRect(0,0,W,H);k.x.drawImage(r.domElement,0,0);k.jadi=true};
/* Paling banyak 30 gambar per detik, hanya bingkai yang terlihat. Bila ponsel tidak sanggup, gambar terakhir dipertahankan. */
const minta=()=>{if(!antre&&!beku){antre=true;requestAnimationFrame(putaran)}};
const putaran=t=>{if(t-akhir<30){requestAnimationFrame(putaran);return}antre=false;akhir=t;const a=performance.now();let n=0;for(const k of K)if(k.tampak&&k.isi.style.visibility!=='hidden'){lukis(k);n++}
  if(n)requestAnimationFrame(()=>{const d=performance.now()-a;lambat=d>70?lambat+2:d>40?lambat+1:Math.max(0,lambat-1);if(lambat>9&&!beku){beku=true;arah=miring=0;K.forEach(lukis)}})};
const siapkan=async k=>{if(k.c)return;k.c=document.createElement('canvas');k.c.className='mutiara-hidup';k.c.setAttribute('aria-hidden','true');k.x=k.c.getContext('2d');adegan[k.nama]=await(muatan[k.nama]??=buat(k.nama));k.el.append(k.c);K.push(k);lukis(k);k.el.classList.add('hidup');minta()};
const muatan={},semua=daftar.map(el=>({el,isi:el.closest('.isi'),nama:el.dataset.mutiara}));
const io=new IntersectionObserver(d=>{for(const e of d)semua.find(k=>k.el===e.target).tampak=e.isIntersecting;minta()},{rootMargin:'5%'});
const dekat=new IntersectionObserver(d=>{for(const e of d)if(e.isIntersecting){dekat.unobserve(e.target);siapkan(semua.find(k=>k.el===e.target)).catch(()=>{})}},{rootMargin:'60% 0px'});
for(const k of semua){io.observe(k.el);dekat.observe(k.el)}
r.domElement.addEventListener('webglcontextlost',()=>{beku=true;for(const k of K)k.el.classList.remove('hidup')});
addEventListener('scroll',minta,{passive:true});addEventListener('resize',minta);
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){arah=(e.clientX/innerWidth-.5)*.8;miring=(e.clientY/innerHeight-.5)*.4;minta()}},{passive:true});
addEventListener('deviceorientation',e=>{if(e.gamma==null)return;const a=Math.max(-1,Math.min(1,e.gamma/45)),m=Math.max(-.6,Math.min(.6,(e.beta-45)/80));if(Math.abs(a-arah)+Math.abs(m-miring)<.015)return;arah=a;miring=m;minta()});
self.mutiaraSiap=true;

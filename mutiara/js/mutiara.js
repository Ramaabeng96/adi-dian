/* Bingkai mutiara: relief melati yang disinari langsung, sehingga pelanginya bergerak saat halaman digulir atau ponsel dimiringkan.
   Tanpa WebGL, gambar <img> biasa yang tampil. */
import * as THREE from './three.module.min.js';
const daftar=[...document.querySelectorAll('[data-mutiara]')],akar=new URL('../img/',import.meta.url).href;
const tenang=matchMedia('(prefers-reduced-motion:reduce)').matches;
const r=new THREE.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});r.toneMapping=THREE.NoToneMapping;r.setClearColor(0,0);r.setPixelRatio(1);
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
const adegan={};let miring=0,arah=0;
const lukis=k=>{const b=k.el.getBoundingClientRect(),f=(b.top+b.height/2)/innerHeight-.5,q=adegan[k.nama],W=Math.min(q.w,Math.round(b.width*Math.min(devicePixelRatio||1,2.5))),H=Math.round(W*q.h/q.w);if(!W)return;
  if(k.c.width!==W){k.c.width=W;k.c.height=H}r.setSize(W,H,false);const g=tenang?0:f*1.5+arah;q.m.envMapRotation.set(tenang?0:miring-f*.35,g,0);q.l.position.set(-2.2-g*1.6,2.6+f,2);r.render(q.s,kam);k.x.clearRect(0,0,W,H);k.x.drawImage(r.domElement,0,0)};
const K=[];let antre=false;const minta=()=>{if(!antre){antre=true;requestAnimationFrame(()=>{antre=false;for(const k of K)if(k.tampak)lukis(k)})}};
const io=new IntersectionObserver(d=>{for(const e of d){const k=K.find(k=>k.el===e.target);k.tampak=e.isIntersecting}minta()},{rootMargin:'15%'});
for(const nama of new Set(daftar.map(e=>e.dataset.mutiara)))adegan[nama]=await buat(nama);
for(const el of daftar){const c=document.createElement('canvas');c.className='mutiara-hidup';c.setAttribute('aria-hidden','true');const k={el,c,x:c.getContext('2d'),nama:el.dataset.mutiara};el.append(c);K.push(k);lukis(k);el.classList.add('hidup');io.observe(el)}
if(!tenang){addEventListener('scroll',minta,{passive:true});addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){arah=(e.clientX/innerWidth-.5)*.8;miring=(e.clientY/innerHeight-.5)*.4;minta()}},{passive:true});
  addEventListener('deviceorientation',e=>{if(e.gamma==null)return;arah=Math.max(-1,Math.min(1,e.gamma/45));miring=Math.max(-.6,Math.min(.6,(e.beta-45)/80));minta()})}
addEventListener('resize',minta);self.mutiaraSiap=true;

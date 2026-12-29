{
const $=i=>document.getElementById(i),akar=document.documentElement,tenang=matchMedia('(prefers-reduced-motion:reduce)').matches,jeda=t=>new Promise(r=>setTimeout(r,t));
// 08.00 WIB = 01.00 UTC. Bila tanggal berubah: ubah juga kartu depan, bagian acara, dan tautan kalender di index.html.
const MULAI=Date.UTC(2027,0,17,1),HARI_HABIS=Date.UTC(2027,0,17,17);

/* Nama tamu: tambahkan ?untuk=Bapak+Ahmad (atau #Bapak-Ahmad) di akhir tautan */
const bacaTamu=()=>{let t=new URLSearchParams(location.search).get('untuk')||'';if(!t)try{t=decodeURIComponent(location.hash.slice(1))}catch{}
  t=t.replace(/[-_+]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60);$('tamu').textContent=t||'Bapak/Ibu/Saudara/i';$('tamu').classList.toggle('panjang',t.length>26);if(t&&!$('nama').value)$('nama').value=t};
bacaTamu();addEventListener('hashchange',bacaTamu);

/* Kartu tinggi atau pendek, menurut bentuk layar */
const kartu=$('gambarKartu'),pilihKartu=()=>{const s=kartu.clientWidth/kartu.clientHeight>.515?'img/kartu-pendek.webp':'img/kartu.webp';if(kartu.getAttribute('src')!==s)kartu.src=s};pilihKartu();addEventListener('resize',pilihKartu);

/* Musik */
const lagu=$('lagu'),tm=$('musik');let mau=false;
lagu.onplay=lagu.onpause=()=>tm.setAttribute('aria-pressed',String(!lagu.paused));
const putar=()=>{mau=true;lagu.volume=0;lagu.play().then(()=>{const a=performance.now();(function naik(){const k=Math.min(1,(performance.now()-a)/2500);lagu.volume=k;if(k<1&&!lagu.paused)requestAnimationFrame(naik)})()}).catch(()=>{mau=false})};
const kotak=$('putar');kotak.querySelector('button').onclick=()=>{mau=false;lagu.pause();const f=document.createElement('iframe');f.title='Urang Lalok Ayah Batanggang di YouTube';f.allow='autoplay; encrypted-media; fullscreen';f.referrerPolicy='strict-origin-when-cross-origin';
  f.src='https://www.youtube-nocookie.com/embed/'+kotak.dataset.yt+'?autoplay=1&playsinline=1&rel=0&enablejsapi=1';kotak.replaceChildren(f);f.focus()};
tm.onclick=()=>{if(lagu.paused){kotak.querySelector('iframe')?.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":[]}','*');putar()}else{mau=false;lagu.pause()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)lagu.pause();else if(mau)putar()});

/* Membuka undangan: segel, pita, amplop, lalu kamera maju ke kartu (img/buka.mp4) */
$('utama').inert=true;scrollTo(0,0);history.scrollRestoration='manual';let dibuka=false;
$('bungkus').onclick=async()=>{if(dibuka)return;dibuka=true;putar();const b=$('bungkus'),v=$('film');b.classList.add('buka');
  if(!tenang)await new Promise(selesai=>{let maju=0;v.onended=v.onerror=selesai;v.onplaying=()=>b.classList.add('main');v.ontimeupdate=()=>{maju=performance.now()};
    const mulai=performance.now(),jaga=setInterval(()=>{if(performance.now()-Math.max(maju,mulai)>7000){clearInterval(jaga);selesai()}},500);v.play().catch(selesai)}); // jaringan macet: langsung ke kartu
  b.classList.add('usai');akar.classList.remove('tertutup');$('utama').inert=false;tm.hidden=false;$('judul').focus({preventScroll:true});mulaiSlide();await jeda(tenang?0:850);b.remove()};

/* ===== Perpindahan slide. Gulir tetap asli; yang diatur hanya bentuk bukaan. o = lebar lis mutiara ===== */
const px=n=>n.toFixed(1)+'px',poli=a=>`polygon(${a.map(([x,y])=>px(x)+' '+px(y)).join()})`,deret=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const BENTUK={
  ketupat:(e,W,H,o)=>{const w=W*e*1.02+o,h=H*e*1.02+o*1.6;return poli([[W/2,H/2-h],[W/2+w,H/2],[W/2,H/2+h],[W/2-w,H/2]])},
  oval:(e,W,H,o)=>`ellipse(${px(W*.72*e+o)} ${px(H*.72*e+o)} at ${px(W/2)} ${px(H/2)})`,
  pintu:(e,W,H,o)=>{const s=Math.max(0,W/2*(1-e**.6)-o),r=Math.min(W/2,W*.9*(1-e**3));return `inset(${px(H*(1-e)-o)} ${px(s)} calc(100% - ${px(H)}) ${px(s)} round ${px(r)} ${px(r)} 0 0)`},
  tirai:(e,W,H,o)=>{const s=W/2*(1-e)-o;return poli([...deret(24,t=>[s+Math.sin(t*9)*7*(1-e)+(1-t)*W*.10*(1-e),t*H]),...deret(24,t=>[W-s-Math.sin((1-t)*9)*7*(1-e)-t*W*.10*(1-e),(1-t)*H])])},
  kipas:(e,W,H,o)=>{const R=Math.hypot(W/2,H)*1.09*e+o;return poli([[W/2,H+40],...deret(110,t=>{const a=Math.PI*(1.08-t*1.16),r=R*(1+.045*Math.abs(Math.sin(a*8))-.045);return[W/2+Math.cos(a)*r,H-Math.sin(a)*r]})])},
  serong:(e,W,H,o)=>{const d=(W+H*.6)*1.12*e+o;return poli([[-20,-20],...deret(40,t=>{const y=t*H*1.1-20;return[d-y*.6+Math.sin(t*8+e*3)*16*(1-e),y]}),[-20,H*1.1]])},
  amplop:(e,W,H,o)=>{const b=H*1.42*e+o*1.3,a=b-H*.38;return poli([[0,-1],[W,-1],[W,a],[W*.53,b-8],[W/2,b],[W*.47,b-8],[0,a]])},
  ombak:(e,W,H,o)=>poli([...deret(48,t=>[t*W,H*1.05*(1-e)-o+Math.sin(t*6.3+e*7)*H*.045*(1-e)+Math.sin(t*12+e*4)*H*.015*(1-e)]),[W,H+20],[0,H+20]])
};
const slides=[...document.querySelectorAll('.slide')];
const mulaiSlide=()=>{
  if(tenang){document.querySelectorAll('.m').forEach(e=>e.classList.add('ada'));return}
  akar.classList.add('luwes');
  const S=slides.map((el,i)=>{const s={el,isi:el.querySelector('.isi'),b:BENTUK[el.dataset.buka],p:-1};if(i){const l=document.createElement('div');l.className='lis';l.innerHTML='<i></i>';el.prepend(l);s.lis=l.firstChild}return s});
  const ukurT=new ResizeObserver(d=>{for(const{target:t}of d)t.style.setProperty('--t',t.offsetHeight+'px');minta()});
  const lihat=new IntersectionObserver(d=>{for(const e of d)if(e.isIntersecting){lihat.unobserve(e.target);e.target.classList.add('ada')}},{rootMargin:'0px 0px -10% 0px'});
  let antre=false;const minta=()=>{if(!antre){antre=true;requestAnimationFrame(gambarSlide)}};
  const alat=document.createElement('div');alat.style.cssText='position:absolute;visibility:hidden;width:1px;height:var(--v)';document.body.append(alat);
  function gambarSlide(){antre=false;const H=alat.offsetHeight,W=$('utama').clientWidth,R=H*.75,top=S.map(s=>s.el.getBoundingClientRect().top);
    S.forEach((s,i)=>{const p=i?Math.min(1,Math.max(0,-top[i]/R)):1;
      if(p>.45&&!s.aktif){s.aktif=true;s.el.querySelectorAll('.m').forEach(e=>lihat.observe(e))}
      if(top[i]<H&&top[i]>-s.el.offsetHeight){s.el.style.setProperty('--g',(((scrollY/H)*.55)%1).toFixed(3));s.el.style.setProperty('--s',Math.min(1,Math.max(0,-top[i]/H-.75)).toFixed(3))}
      if(!i||p===s.p)return;s.p=p;const e=p*p*(3-2*p);s.el.style.setProperty('--p',e.toFixed(3));
      s.isi.style.visibility=p?'visible':'hidden';s.isi.style.clipPath=p>=1?'none':s.b(e,W,H,0);
      s.lis.style.visibility=p&&p<1?'visible':'hidden';s.lis.style.clipPath=s.b(e,W,H,10*Math.min(1,p*8)*Math.min(1,(1-p)*8))})}
  S.forEach(s=>ukurT.observe(s.el));addEventListener('scroll',minta,{passive:true});addEventListener('resize',minta);gambarSlide()};
if(!('IntersectionObserver'in self))akar.classList.remove('js');
let yLalu=0;addEventListener('scroll',()=>{const y=scrollY;if(Math.abs(y-yLalu)<6)return;tm.classList.toggle('sembunyi',y>yLalu&&y>innerHeight*.5);yLalu=y},{passive:true});

/* Hitung mundur */
const dua=n=>String(n).padStart(2,'0'),detak=()=>{const s=Math.floor((MULAI-Date.now())/1000);
  if(s>0){$('h').textContent=Math.floor(s/86400);$('j').textContent=dua(Math.floor(s/3600)%24);$('n').textContent=dua(Math.floor(s/60)%60);$('d').textContent=dua(s%60);return}
  $('mundur').hidden=true;$('mundur').style.display='none';$('kabar').textContent=Date.now()<HARI_HABIS?'Hari ini kami menikah':'Terima kasih atas doa dan kehadiran Anda'};
detak();setInterval(detak,1000);

/* Gosok untuk melihat foto */
{const o=$('oval'),c=$('gosok'),x=c.getContext('2d');let mulai=false,pr=null,n=0;
const cat=()=>{if(mulai)return;const r=Math.min(devicePixelRatio||1,2),W=c.width=c.clientWidth*r,H=c.height=c.clientHeight*r;if(!W)return;const g=x.createLinearGradient(0,0,W,H);[['#f8ece0',0],['#ead2c2',.3],['#fdf5ec',.48],['#dcd9e2',.62],['#f3e2d3',.8],['#e6cdbb',1]].forEach(([w,t])=>g.addColorStop(t,w));x.globalCompositeOperation='source-over';x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle='#4f5564';x.textAlign='center';x.font=`${W*.17}px 'Pinyon Script'`;x.fillText('Gosok',W/2,H*.47);x.fillText('di sini',W/2,H*.47+W*.18)};
new ResizeObserver(cat).observe(c);document.fonts?.load("40px 'Pinyon Script'").then(cat);
const selesai=()=>o.classList.add('selesai');
const garis=e=>{const b=c.getBoundingClientRect(),k=c.width/b.width,p=[(e.clientX-b.left)*k,(e.clientY-b.top)*k];mulai=true;x.globalCompositeOperation='destination-out';x.lineCap=x.lineJoin='round';x.lineWidth=c.width*.19;x.strokeStyle='#000';x.beginPath();x.moveTo(...(pr||p));x.lineTo(p[0]+.1,p[1]);x.stroke();pr=p;
  if(++n%14===0){const d=x.getImageData(0,0,c.width,c.height).data;let a=0,t=0;for(let i=3;i<d.length;i+=1604){t++;if(d[i]<40)a++}if(a/t>.5)selesai()}};
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pr=null;garis(e)};c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))garis(e)};$('tampil').onclick=selesai}

/* Galeri */
const foto=['Dian menatap Ruli yang duduk merangkulnya','Ruli dan Dian berdiri berdampingan','Dian bersandar di bahu Ruli','Dian bersimpuh dengan gaun terbentang, Ruli duduk di belakangnya','Ruli mencium tangan Dian','Ruli berlutut dan mencium tangan Dian','Ruli dan Dian bergandengan di depan jendela lengkung'];
const rel=$('rel');$('album').innerHTML=foto.map((a,i)=>`<button class="m" type="button" data-i="${i}" aria-label="Perbesar foto: ${a}"><span><img src="img/galeri-${i+1}${i%3?'':'-besar'}.webp" width="760" height="1140" alt="${a}" loading="lazy"></span></button>`).join('');
rel.innerHTML=foto.map((a,i)=>`<figure><img src="img/galeri-${i+1}-besar.webp" alt="${a}" loading="lazy"></figure>`).join('');
const kini=()=>Math.round(rel.scrollLeft/rel.clientWidth),geser=(i,b)=>rel.scrollTo({left:i*rel.clientWidth,behavior:b||(tenang?'auto':'smooth')}),tandai=()=>{const i=kini();$('nomor').textContent=`${i+1}/${foto.length}`;$('lalu').disabled=i<1;$('lanjut').disabled=i>foto.length-2};
$('album').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('lihat').showModal();geser(+b.dataset.i,'instant');tandai()};rel.addEventListener('scroll',tandai,{passive:true});
$('lalu').onclick=()=>geser(kini()-1);$('lanjut').onclick=()=>geser(kini()+1);$('tutup').onclick=()=>$('lihat').close();
$('lihat').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();geser(kini()+(e.key==='ArrowLeft'?-1:1))}});

/* Salin */
document.querySelectorAll('[data-salin]').forEach(b=>{const t=b.querySelector('span'),u=b.querySelector('use'),asli=t.textContent;b.onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText(b.dataset.salin)}catch{ok=false}
  t.textContent=ok?'Tersalin':'Tekan lama teksnya';if(ok)u.setAttribute('href','#i-cek');setTimeout(()=>{t.textContent=asli;u.setAttribute('href','#i-salin')},2200)}});

/* Ucapan: amplop dibuka, lalu dikirim lewat WhatsApp */
$('amplopUcapan').onclick=e=>{const s=e.currentTarget.closest('.isi');if(s.classList.contains('terbuka'))return;s.classList.add('terbuka');e.currentTarget.setAttribute('aria-expanded','true');$('lipatForm').inert=false;$('ajak').textContent='Tulis ucapan dan doa Anda di bawah ini.'};
$('formUcapan').onsubmit=e=>{e.preventDefault();const nama=$('nama').value.trim(),pesan=$('pesan').value.trim(),st=$('status');
  if(!nama||!pesan){st.textContent=nama?'Tulis ucapannya dulu.':'Isi nama Anda dulu.';(nama?$('pesan'):$('nama')).focus();return}
  const a=document.createElement('a');a.className='tombol';a.target='_blank';a.rel='noopener';a.innerHTML='<svg><use href="#i-wa"/></svg>Kirim lewat WhatsApp';a.href='https://wa.me/?text='+encodeURIComponent(`Untuk Ruli dan Dian,\n\n${pesan}\n\n${nama}`);
  st.replaceChildren('Ucapan Anda siap dikirim. Pilih Ruli atau Dian di WhatsApp.',a)};
}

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
tm.onclick=()=>{if(lagu.paused)putar();else{mau=false;lagu.pause()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)lagu.pause();else if(mau)putar()});

/* Membuka undangan: segel, pita, amplop, lalu kamera maju ke kartu (img/buka.mp4) */
$('utama').inert=true;scrollTo(0,0);history.scrollRestoration='manual';let dibuka=false;
const siapkanFilm=()=>{if(!dibuka&&!tenang){$('film').preload='auto';$('film').load()}};if(document.readyState==='complete')siapkanFilm();else addEventListener('load',siapkanFilm); // sampul tampil dulu, video menyusul
$('bungkus').onclick=async()=>{if(dibuka)return;dibuka=true;putar();const b=$('bungkus'),v=$('film');b.classList.add('buka');
  if(!tenang)await new Promise(selesai=>{let maju=0;v.onended=v.onerror=selesai;v.onplaying=()=>b.classList.add('main');v.ontimeupdate=()=>{maju=performance.now()};
    const mulai=performance.now(),jaga=setInterval(()=>{if(performance.now()-Math.max(maju,mulai)>7000){clearInterval(jaga);selesai()}},500);v.play().catch(selesai)}); // jaringan macet: langsung ke kartu
  b.classList.add('usai');akar.classList.remove('tertutup');$('utama').inert=false;tm.hidden=false;$('judul').focus({preventScroll:true});mulaiSlide();await jeda(tenang?0:850);b.remove()};

/* ===== Perpindahan slide: slide lama larut ke latar slide baru, lalu isi slide baru muncul sambil naik sedikit. Gulir tetap asli. ===== */
const slides=[...document.querySelectorAll('.slide')];
const halus=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const pasangAlas=el=>{const a=document.createElement('div'),i=document.createElement('i'),g=getComputedStyle(el.querySelector('.isi'));a.className='alas-slide';for(const k of['backgroundColor','backgroundImage','backgroundPosition'])i.style[k]=g[k];i.style.backgroundSize='cover';a.append(i);el.prepend(a);return i};
const mulaiSlide=()=>{
  if(tenang){document.querySelectorAll('.m').forEach(e=>e.classList.add('ada'));return}
  akar.classList.add('luwes');
  const S=slides.map((el,i)=>({el,isi:el.querySelector('.isi'),alas:i?pasangAlas(el):null,kilau:el.querySelector('.kilau'),foto:el.querySelector('.isi>figure:first-child img'),t:0,p:-1}));
  const ukurT=new ResizeObserver(d=>{for(const{target:t}of d)t.style.setProperty('--t',t.offsetHeight+'px');minta()});
  const lihat=new IntersectionObserver(d=>{for(const e of d)if(e.isIntersecting){lihat.unobserve(e.target);e.target.classList.add('ada')}},{rootMargin:'0px 0px -10% 0px'});
  let antre=false,lalu=0;const minta=()=>{if(!antre){antre=true;requestAnimationFrame(gambarSlide)}};
  const alat=document.createElement('div');alat.style.cssText='position:absolute;visibility:hidden;width:1px;height:var(--v)';document.body.append(alat);
  function gambarSlide(kini){antre=false;const H=alat.offsetHeight,R=H*.75,dt=Math.min(300,kini-lalu||16);lalu=kini;const top=S.map(s=>s.el.getBoundingClientRect().top),lembut=1-Math.exp(-dt/90);let lagi=false;
    S.forEach((s,i)=>{const t=i?Math.min(1,Math.max(0,-top[i]/R)):1;
      if(t>.45&&!s.aktif){s.aktif=true;s.el.querySelectorAll('.m').forEach(e=>lihat.observe(e))}
      if(top[i]<H&&top[i]>-s.t){if(s.kilau)s.kilau.style.setProperty('--g',(((scrollY/H)*.55)%1).toFixed(3));if(s.foto&&s.el.classList.contains('s-penutup'))s.foto.style.transform=`translateY(${(-10*Math.min(1,Math.max(0,-top[i]/H-.75))).toFixed(2)}%)`}
      if(!i)return;let p=s.p<0?t:s.p+(t-s.p)*lembut;if(Math.abs(t-p)<.003)p=t;else lagi=true;if(p===s.p)return;s.p=p;const e=halus((p-.45)/.55),g=s.isi.style,v=s.alas.style;v.opacity=halus(p/.55).toFixed(3);v.visibility=p>0&&p<1?'visible':'hidden';
      if(e<=0){g.visibility='hidden';g.willChange='';return}
      if(!s.tutup)g.visibility='visible';g.pointerEvents=p>.75?'':'none';
      if(p>=1){g.opacity=g.transform=g.willChange=''}else{g.willChange='opacity,transform';g.opacity=e.toFixed(3);g.transform=`translate3d(0,${((1-e)*30).toFixed(1)}px,0)`}});
    S.forEach((s,i)=>{const tutup=S[i+1]?.p>=1;if(tutup!==!!s.tutup){s.tutup=tutup;s.isi.style.visibility=tutup?'hidden':i&&s.p<=.45?'hidden':'visible'}}); // slide yang sudah tertutup penuh tidak ikut digambar
    if(lagi)minta()}
  S.forEach(s=>{s.t=s.el.offsetHeight;ukurT.observe(s.el)});addEventListener('scroll',minta,{passive:true});addEventListener('resize',()=>{S.forEach(s=>s.t=s.el.offsetHeight);minta()});gambarSlide(performance.now());
  /* Bingkai 3D baru dimuat saat slide berbingkai sudah dekat; sebelum itu gambarnya yang tampil */
  const dekat=new IntersectionObserver(d=>{if(d.some(e=>e.isIntersecting)){dekat.disconnect();import('./js/mutiara.js?v=4').catch(()=>{})}},{rootMargin:'60% 0px'});document.querySelectorAll('[data-mutiara]').forEach(e=>dekat.observe(e))};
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
const foto=['Dian menatap Ruli yang duduk merangkulnya','Ruli mencium kening Dian yang memegang buket bunga','Dian bersandar di bahu Ruli','Dian bersimpuh dengan gaun terbentang, Ruli duduk di belakangnya','Ruli mencium tangan Dian','Ruli berlutut dan mencium tangan Dian','Ruli dan Dian bergandengan di depan jendela lengkung'];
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

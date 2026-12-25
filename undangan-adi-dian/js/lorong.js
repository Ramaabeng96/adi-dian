// Lorong pelaminan: kamera berjalan menembus tabir songket berlapis mengikuti guliran.
// Semua teks diambil dari versi polos di index.html (.pasangan), jadi cukup diubah di sana.
const bagian = document.querySelector('.im'), panggung = bagian.querySelector('.im-panggung'), kanvas = panggung.querySelector('canvas');
const teks = [...panggung.querySelectorAll('.im-teks')];
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const halus = (a, b, x) => { x = klem((x - a) / (b - a)); return x * x * (3 - 2 * x); };

const polos = () => { // tampilan biasa bila 3D tidak bisa jalan; posisi baca tamu dijaga
  const bawah = bagian.getBoundingClientRect().bottom, lewat = bawah < 0;
  bagian.classList.remove('im-hidup', 'im-siap');
  if (lewat) scrollBy({ top: bagian.getBoundingClientRect().bottom - bawah, behavior: 'instant' });
  else if (bagian.getBoundingClientRect().top < 0) bagian.scrollIntoView({ behavior: 'instant' });
};

// Kurva mulus tanpa lonjakan melewati titik-titik [progres, nilai]
const kurva = k => {
  const n = k.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return p => {
    p = klem(p, k[0][0], k[n - 1][0]); let i = 0; while (i < n - 2 && p > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], t = (p - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * k[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
};

// Selama halaman rumah gadang masih menutupi lorong, kamera lorong menunggu di titik awal
const tumpang = () => bagian.previousElementSibling?.classList.contains('hal-hidup') ? -parseFloat(getComputedStyle(bagian).marginTop) - panggung.clientHeight : 0;
const batal = () => !bagian.classList.contains('im-hidup'); // halaman sudah beralih ke tampilan biasa

async function mulai() {
  let T;
  try { T = await import('./three.module.min.js'); }
  catch { T = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js'); }
  const muat = async (u, warna) => {
    const r = await fetch(u); if (!r.ok) throw Error(u);
    const url = URL.createObjectURL(await r.blob()), g = new Image(); g.src = url; await g.decode(); URL.revokeObjectURL(url);
    const t = new T.Texture(g); t.colorSpace = warna ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
  };
  const [polaK, polaM, fAdi, fDian, fDua, bSudut, bUntai] = await Promise.all([muat('img/pola-melayu.jpg'), muat('img/pola-minang.jpg'), muat('img/adi.webp', 1), muat('img/dian.webp', 1), muat('img/galeri-5-besar.webp', 1), muat('img/bunga-sudut.webp', 1), muat('img/bunga-untai.webp', 1)]);
  for (const t of [polaK, polaM]) t.wrapS = T.RepeatWrapping;

  if (batal()) return;
  const R = new T.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  const S = new T.Scene(), GELAP = 0x1a0308; S.background = new T.Color(GELAP); S.fog = new T.FogExp2(GELAP, .034);
  const K = new T.PerspectiveCamera(45, 1, .05, 90);

  // Pantulan: beberapa jendela hangat, supaya benang emas punya sesuatu untuk dipantulkan
  const E = new T.Scene(); E.background = new T.Color(0x120305);
  for (const [x, y, z, w, h, c, i] of [[0, 6, 0, 5, 5, 0xffd9a0, 5], [-7, 1, 3, 1.5, 6, 0xffc67a, 7], [7, 1, -3, 1.5, 6, 0xffe6c4, 6], [0, 0, 8, 6, 1.2, 0xffb765, 4], [0, 1, -8, 3, 3, 0xffe2b8, 4]]) {
    const b = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); b.position.set(x, y, z); b.lookAt(0, 0, 0); E.add(b);
  }
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(E, .03).texture; S.environmentIntensity = .62; pm.dispose();

  // Songket: tekstur pola menyimpan R = benang emas, G = tinggi benang, B = kemiringan acak
  const songket = (pola, sutra) => {
    const m = new T.MeshStandardMaterial({ map: pola, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      s.uniforms.uSutra = { value: new T.Color(sutra) }; s.uniforms.uEmas = { value: new T.Color(0xffd47c) };
      s.fragmentShader = 'uniform vec3 uSutra,uEmas;\n' + s.fragmentShader
        .replace('#include <map_fragment>', 'vec4 q=texture2D(map,vMapUv);float em=smoothstep(.2,.8,q.r);diffuseColor.rgb=mix(uSutra*(.3+.85*q.g),uEmas*(.45+.7*q.g),em);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.78,.26+.3*q.b,em);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=em*.82;');
    }; return m;
  };
  const KUNING = songket(polaK, 0xd98f12), MARUN = songket(polaM, 0x6d0f20);
  const EMAS = new T.MeshStandardMaterial({ color: 0xf0c263, metalness: 1, roughness: .27 });
  const L = 4.3, BAWAH = -2.5, TINGGI = 6, UJUNG = -40, LEBARPOLA = TINGGI / 2;

  // Kain dinding berlipat, Melayu di kiri dan Minangkabau di kanan
  const dinding = (sisi, bahan) => {
    const pj = 2 - UJUNG, g = new T.PlaneGeometry(1, 1, 420, 6), a = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < a.count; i++) {
      const s = u.getX(i), y = u.getY(i), z = 2 - s * pj;
      a.setXYZ(i, sisi * (L + .2 * Math.sin(z * 4.6 + Math.sin(z * .7) * 1.4) * (1.05 - y * .45)), BAWAH + y * TINGGI, z); u.setX(i, s * pj / LEBARPOLA);
    }
    g.computeVertexNormals(); S.add(new T.Mesh(g, bahan));
  };
  dinding(-1, KUNING); dinding(1, MARUN);

  // Langit-langit: ayunan kain berselang warna
  const lebarA = 3, nA = Math.ceil((2 - UJUNG) / lebarA);
  for (let k = 0; k < nA; k++) {
    const g = new T.PlaneGeometry(1, 1, 28, 14), a = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < a.count; i++) {
      const s = u.getX(i), t = u.getY(i);
      a.setXYZ(i, (s - .5) * 2 * (L + .2), BAWAH + TINGGI - .02 - .62 * Math.sin(Math.PI * t) - .16 * Math.sin(Math.PI * s) + .03 * Math.sin(s * 40), 2 - (k + t) * lebarA); u.setXY(i, s * 2.8, .34 + t * .5);
    }
    g.computeVertexNormals(); S.add(new T.Mesh(g, k % 2 ? KUNING : MARUN));
  }

  // Lantai mengilap dan hamparan songket di tengah
  const lantai = new T.Mesh(new T.PlaneGeometry(L * 2 + 1, 2 - UJUNG), new T.MeshStandardMaterial({ color: 0x2b0710, roughness: .3, metalness: .25 })); lantai.rotation.x = -Math.PI / 2; lantai.position.set(0, BAWAH, (2 + UJUNG) / 2); S.add(lantai);
  { const g = new T.PlaneGeometry(2 - UJUNG, 2.3, 1, 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 42 / LEBARPOLA, .34 + .195 * (1 - Math.abs(2 * u.getY(i) - 1)));
    const h = new T.Mesh(g, MARUN); h.rotation.set(-Math.PI / 2, 0, Math.PI / 2); h.position.set(0, BAWAH + .015, (2 + UJUNG) / 2); S.add(h); }

  // Tabir yang tersibak
  const NX = 64, NY = 22;
  const tabir = (z, kiri, kanan) => {
    const d = [[-1, kiri], [1, kanan]].map(([sisi, bahan]) => { const g = new T.PlaneGeometry(1, 1, NX, NY), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * L / LEBARPOLA); const m = new T.Mesh(g, bahan); m.position.z = z; m.frustumCulled = false; S.add(m); return { g, sisi }; });
    const batang = new T.Mesh(new T.CylinderGeometry(.05, .05, L * 2.1, 16), EMAS); batang.rotation.z = Math.PI / 2; batang.position.set(0, BAWAH + TINGGI - .3, z); S.add(batang);
    return (buka, w) => {
      for (const { g, sisi } of d) {
        const a = g.attributes.position;
        for (let j = 0, i = 0; j <= NY; j++) { const y = 1 - j / NY, e = halus(0, 1, buka * 1.35 - (1 - y) * .35), sm = .16 + .84 * (1 - e), A = .07 + .24 * e;
          for (let k = 0; k <= NX; k++, i++) { const s = k / NX, f = s * 34 + y * 1.5 + Math.sin(y * 5 + w * .6) * .4 + w * .25;
            a.setXYZ(i, sisi * (L - (1 - s) * L * sm + Math.sin(f) * .02), BAWAH + y * TINGGI + .02, A * Math.sin(f) + .12 * e * (1 - y) * Math.sin(w * .8)); } }
        a.needsUpdate = true; g.computeVertexNormals();
      }
    };
  };
  const ZA = -7, ZB = -23, ZC = UJUNG;
  const tabirs = [[tabir(ZA, KUNING, KUNING), .07, .19], [tabir(ZB, MARUN, MARUN), .39, .505], [tabir(ZC, KUNING, MARUN), .71, .83]];

  // Potret berbingkai emas yang digantung
  const bingkai = (w, h, b = .075) => {
    const s = new T.Shape(); s.moveTo(-w / 2 - b, -h / 2 - b); s.lineTo(w / 2 + b, -h / 2 - b); s.lineTo(w / 2 + b, h / 2 + b); s.lineTo(-w / 2 - b, h / 2 + b); s.closePath();
    const o = new T.Path(); o.moveTo(-w / 2, -h / 2); o.lineTo(-w / 2, h / 2); o.lineTo(w / 2, h / 2); o.lineTo(w / 2, -h / 2); o.closePath(); s.holes.push(o);
    return new T.Mesh(new T.ExtrudeGeometry(s, { depth: .07, bevelSize: .025, bevelThickness: .03, bevelSegments: 3, curveSegments: 1 }), EMAS);
  };
  // Rangkaian bunga; tepi daun dihaluskan lewat alphaToCoverage agar tidak perlu diurutkan
  const bahanBunga = t => new T.MeshBasicMaterial({ map: t, alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide, toneMapped: false, color: 0xf2e6da });
  const MSUDUT = bahanBunga(bSudut), MUNTAI = bahanBunga(bUntai), GSUDUT = new T.PlaneGeometry(1, 1), GUNTAI = new T.PlaneGeometry(1, 1 / 3);
  const rampai = (induk, untai, x, y, z, s, fx = 1, fy = 1) => { const m = new T.Mesh(untai ? GUNTAI : GSUDUT, untai ? MUNTAI : MSUDUT); m.position.set(x, y, z); m.scale.set(s * fx, s * fy, 1); induk.add(m); return m; };
  const potret = (t, x, y, z, w, h, kain) => {
    const G = new T.Group(); G.position.set(x, BAWAH + TINGGI, z); const dalam = new T.Group(); dalam.position.y = y - BAWAH - TINGGI; G.add(dalam);
    const foto = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, toneMapped: false, fog: false })); dalam.add(foto, bingkai(w, h));
    if (kain) {
      const alas = [].concat(kain), lb = (w + .72) / alas.length;
      alas.forEach((k, n) => {
        const g = new T.PlaneGeometry(lb, h + .72), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * lb / LEBARPOLA, .33 + u.getY(i) * .55);
        const m = new T.Mesh(g, k); m.position.set((n - (alas.length - 1) / 2) * lb, 0, -.05); dalam.add(m);
      });
      dalam.add(bingkai(w + .72, h + .72, .04));
      const bs = w * .66, tx = w / 2 + .5, ty = h / 2 + .5; rampai(dalam, 0, -tx + bs / 2, ty - bs / 2, .16, bs); rampai(dalam, 0, tx - bs / 2, -ty + bs / 2, .16, bs, -1, -1);
      for (const s of [-1, 1]) { const p = BAWAH + TINGGI - y - h / 2 - .3, c = new T.Mesh(new T.CylinderGeometry(.014, .014, p, 8), EMAS); c.position.set(s * w * .42, h / 2 + .36 + p / 2, 0); dalam.add(c); }
    }
    S.add(G); return { G, foto };
  };
  const adi = potret(fAdi, -1.75, .45, -16, 2.4, 3.2, KUNING), dian = potret(fDian, 1.75, .45, -32, 2.4, 3.2, MARUN);

  // Ruang terang di ujung lorong; warnanya sama dengan bagian surat sesudahnya
  const TERANG = new T.Color('#dde7e5'), layar = new T.Mesh(new T.PlaneGeometry(60, 40), new T.MeshBasicMaterial({ color: TERANG, toneMapped: false, fog: false })); layar.position.z = -54; S.add(layar);
  const dua = potret(fDua, -1.15, .4, -50, 3.05, 3.05 * fDua.image.height / fDua.image.width, [KUNING, MARUN]);

  // Pelaminan di ruang terang: dua kain di sisi, disatukan ayunan kain di atas
  const gantung = (x0, x1, y0, y1, z, bahan, ayun) => {
    const g = new T.PlaneGeometry(1, 1, 60, 12), a = g.attributes.position, u = g.attributes.uv, lb = x1 - x0;
    for (let i = 0; i < a.count; i++) {
      const s = u.getX(i), y = u.getY(i), turun = ayun * Math.sin(Math.PI * s);
      a.setXYZ(i, x0 + s * lb, y1 - (1 - y) * (y1 - y0 + turun), z + (ayun ? .1 * Math.sin((1 - y) * 16) * Math.sin(Math.PI * s) : .13 * Math.sin(s * lb * 7.5 + y * .6)));
      u.setXY(i, s * lb / LEBARPOLA * (ayun ? 1 : 1.5), ayun ? .36 + y * .2 : y);
    }
    g.computeVertexNormals(); const m = new T.Mesh(g, bahan); S.add(m); return m;
  };
  const ATAS = BAWAH + TINGGI;
  gantung(-13, -4.1, BAWAH + .2, ATAS + .7, -51.4, KUNING, 0); const kainKanan = gantung(0, 9, BAWAH + .2, ATAS + .7, -51.4, MARUN, 0);
  for (let i = -5; i < 5; i++) gantung(i * 2.6, (i + 1) * 2.6, ATAS - .15, ATAS + .75, -51 + (i & 1) * .12, i & 1 ? KUNING : MARUN, .75);
  const palang = new T.Mesh(new T.CylinderGeometry(.09, .09, 27, 20), EMAS); palang.rotation.z = Math.PI / 2; palang.position.set(0, ATAS + .78, -51.05); S.add(palang);
  // Panggung rendah berlapis songket sebagai pijakan
  { const g = new T.PlaneGeometry(27, 2.6), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 27 / LEBARPOLA, .34 + u.getY(i) * .43);
    const alas = new T.Mesh(g, MARUN); alas.rotation.x = -Math.PI / 2; alas.position.set(0, BAWAH + .15, -50.7); S.add(alas);
    const tepi = new T.Mesh(new T.BoxGeometry(27, .16, .06), EMAS); tepi.position.set(0, BAWAH + .07, -49.4); S.add(tepi); }

  // Gundukan bunga di kedua sisi jalan, untaian di langit-langit tiap tabir, dan bunga di panggung
  for (let z = -2.5, i = 0; z > UJUNG + 1; z -= 2.6, i++) for (const s of [-1, 1]) rampai(S, 1, s * 3.15, BAWAH + .34, z + s * .3, 2.5 + (i % 3) * .25, (i % 2 ? 1 : -1), 1);
  for (const z of [ZA, ZB, ZC]) for (const x of [-2.9, 0, 2.9]) rampai(S, 1, x, BAWAH + TINGGI - .42, z + .55, 3.5, x > 0 ? -1 : 1, 1);
  for (let i = -5; i <= 5; i++) { rampai(S, 1, i * 2.6, ATAS + .5, -50.75, 2.5, i & 1 ? 1 : -1, 1); rampai(S, 1, i * 2.6 + .6, BAWAH + .42, -49.6 + (i & 1) * .1, 3.1, i & 1 ? -1 : 1, 1); }

  // Cahaya: lentera yang dibawa tamu, dan satu di tiap pemberhentian
  S.add(new T.HemisphereLight(0xffe3bd, 0x3a0a12, .75));
  const lentera = new T.PointLight(0xffd09a, 46, 24, 1.7); S.add(lentera);
  for (const [x, z] of [[-1.2, -13.4], [1.2, -29.4], [0, -38]]) { const c = new T.PointLight(0xffdfb5, 26, 13, 1.7); c.position.set(x, 2.3, z); S.add(c); }

  const lampu = new T.PointLight(0xfff0dc, 0, 22, 1.5); lampu.position.set(.5, 2, -45.2); S.add(lampu); // menyala saat tabir terakhir tersibak

  // Kelopak yang melayang di sepanjang lorong, sebagian lewat dekat lensa
  const bentuk = new T.Shape(); bentuk.moveTo(0, .07); bentuk.bezierCurveTo(-.09, .01, -.06, -.08, 0, -.055); bentuk.bezierCurveTo(.06, -.08, .09, .01, 0, .07);
  const N = 110, kel = new T.InstancedMesh(new T.ShapeGeometry(bentuk, 5), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .7 }), N), kd = [], O = new T.Object3D(); kel.frustumCulled = false;
  for (let i = 0; i < N; i++) { const A = Math.random; kd.push([(A() - .5) * 7, A() * TINGGI, 1 - A() * 49, A() * 6.28, .12 + A() * .16, .6 + A() * .7]); kel.setColorAt(i, new T.Color(i % 3 ? 0xfff6e6 : 0xa3213a)); }
  S.add(kel);

  // Daftar bidikan: [progres, nilai]; ponsel berhenti tepat di depan potret, layar lebar memberi ruang untuk teks
  let sempit, zJ, xJ, sJ, W = 0, H = 0, rasio = Math.min(devicePixelRatio || 1, 2);
  const atur = () => {
    W = panggung.clientWidth; H = panggung.clientHeight; sempit = W / H < .95; R.setPixelRatio(rasio); R.setSize(W, H, false);
    K.aspect = W / H; K.fov = sempit ? 60 : 43; K.updateProjectionMatrix();
    const j = sempit ? Math.max(6.1, 3.45 / (2 * Math.tan(Math.PI / 6) * W / H)) : 6.1, jd = sempit ? Math.max(8, 4.0 / (2 * Math.tan(Math.PI / 6) * W / H)) : 8.4;
    zJ = kurva([[0, 1.2], [.08, -.6], [.19, -6.2], [.25, -16 + j + .25], [.36, -16 + j - .15], [.44, -17.5], [.5, -21.6], [.57, -32 + j + .25], [.68, -32 + j - .15], [.76, -33.6], [.83, -38.4], [.905, -50 + jd + .4], [1, -50 + jd]]);
    kainKanan.position.x = Math.max(4.6, (1.4 + jd) * Math.tan(K.fov * Math.PI / 360) * K.aspect * .88); // tidak menutupi teks penutup
    const a = sempit ? 1.75 : 0, l = 1.5, t = sempit ? 1.15 : 0;
    xJ = kurva([[0, 0], [.12, 0], [.24, -a], [.36, -a], [.43, l], [.5, .4], [.56, a], [.68, a], [.755, -l], [.83, 0], [.9, -t], [1, -t]]);
    sJ = kurva([[0, 0], [.14, 0], [.25, .2], [.36, .2], [.43, 0], [.5, 0], [.57, .2], [.68, .2], [.75, 0], [.84, 0], [.905, .16], [1, .16]]);
  };
  atur(); const ro = new ResizeObserver(() => { if (panggung.clientWidth !== W || panggung.clientHeight !== H) atur(); }); ro.observe(panggung);

  const tuju = [0, 0], arah = [0, 0];
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tuju[0] = e.clientX / innerWidth * 2 - 1; tuju[1] = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

  const JENDELA = [[-.012, .012, .07, .12], [.215, .255, .355, .395], [.535, .575, .675, .715], [.875, .915, 2, 3]];
  let p = 0, lalu = 0, terlihat = false, jalan = false, baru = true, lambat = 0, hitung = 0;
  const gambar = w => {
    const t = w / 1000; arah[0] += (tuju[0] - arah[0]) * .05; arah[1] += (tuju[1] - arah[1]) * .05;
    const z = zJ(p), x = xJ(p) + arah[0] * .16; K.position.set(x, .35 - arah[1] * .1 + Math.sin(t * .8) * .015, z);
    K.rotation.set(-arah[1] * .02, -arah[0] * .035 + (xJ(p + .006) - xJ(p - .006)) * -.09, (xJ(p + .006) - xJ(p - .006)) * -.03);
    if (sempit) K.setViewOffset(W, H, 0, H * sJ(p), W, H); else K.clearViewOffset();
    lentera.position.set(x + .5, 1.3, z - .8);
    tabirs.forEach(([f, a, b], i) => { const v = halus(a, b, p); f(i ? v : .34 + .66 * v, t); }); // tabir pertama sedikit tersibak: isi lorong mengintip dari pintu
    for (const [o, a, b] of [[adi, .11, .22], [dian, .42, .54]]) { const v = halus(a, b, p); o.foto.material.color.setRGB(.5 + .5 * v, .36 + .64 * v, .24 + .76 * v); }
    adi.G.rotation.z = Math.sin(t * .7) * .006; dian.G.rotation.z = Math.sin(t * .7 + 1) * .006;
    const c = halus(.8, .9, p); S.fog.density = .034 * (1 - c); lentera.intensity = 46 + 40 * c; lampu.intensity = 80 * halus(.75, .84, p);
    for (let i = 0; i < N; i++) { const k = kd[i]; O.position.set(k[0] + Math.sin(t * k[5] + k[3]) * .3, BAWAH + TINGGI - (k[1] + t * k[4]) % TINGGI, k[2]); O.rotation.set(t * k[5] + k[3], t * .5 + k[3], k[3]); O.updateMatrix(); kel.setMatrixAt(i, O.matrix); }
    kel.instanceMatrix.needsUpdate = true;
    teks.forEach((e, i) => { const [a, b, c, d] = JENDELA[i], v = Math.min(halus(a, b, p), 1 - halus(c, d, p)); e.style.opacity = v; e.style.setProperty('--s', v); e.inert = v < .5; e.style.visibility = v < .01 ? 'hidden' : 'visible'; });
    R.render(S, K);
  };
  const putar = w => {
    if (!terlihat) { jalan = false; return; }
    const r = bagian.getBoundingClientRect(), ov = tumpang(), target = klem((-r.top - ov) / Math.max(1, r.height - H - ov), -.02), dt = klem((w - lalu) / 1000, 0, .05);
    // Perangkat yang tersendat mendapat resolusi lebih rendah, bukan gerak yang patah
    if (!baru) { lambat += w - lalu; if (++hitung === 40) { if (lambat / 40 > 26 && rasio > 1) { rasio = Math.max(1, rasio - .35); atur(); } lambat = hitung = 0; } }
    lalu = w; p = baru ? target : p + (target - p) * (1 - Math.exp(-6 * dt)); baru = false; gambar(w); requestAnimationFrame(putar);
  };
  await R.compileAsync(S, K); if (batal()) { ro.disconnect(); R.dispose(); return; } gambar(performance.now());
  new IntersectionObserver(([e]) => { terlihat = e.isIntersecting; if (terlihat && !jalan) { jalan = baru = true; lalu = performance.now(); requestAnimationFrame(putar); } }).observe(bagian);
  kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); terlihat = false; polos(); });
  bagian.classList.add('im-siap');
}

if (bagian.classList.contains('im-hidup')) mulai().catch(e => { console.warn('Lorong 3D tidak tersedia, memakai tampilan biasa:', e.message); polos(); });

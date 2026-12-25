// Halaman rumah gadang: kamera berjalan dari halaman, menembus kabut, lalu masuk lewat pintu berukir.
// Kanvas ini berada di atas lorong pelaminan; bukaan pintunya benar-benar bening, jadi yang terlihat di baliknya adalah lorong yang asli.
// Semua gambar dirender dari satu kamera Blender di jarak 30 m (lihat rumah.py), satu bidang untuk tiap lapisan.
const hal = document.querySelector('.hal'), panggung = hal.querySelector('.hal-panggung'), kanvas = panggung.querySelector('canvas'), tirai = panggung.querySelector('.hal-kabut');
const teks = [...panggung.querySelectorAll('.hal-teks')], bawah = panggung.querySelector('.hal-bawah');
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), halus = (a, b, x) => { x = klem((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const kurva = k => { // kurva mulus melewati [progres, nilai]
  const n = k.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return p => { p = klem(p, k[0][0], k[n - 1][0]); let i = 0; while (i < n - 2 && p > k[i + 1][0]) i++; const h = k[i + 1][0] - k[i][0], t = (p - k[i][0]) / h, a = t * t, b = a * t;
    return (2 * b - 3 * a + 1) * k[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * k[i + 1][1] + (b - a) * h * m[i + 1]; };
};
const polos = () => { const r = hal.getBoundingClientRect(); hal.classList.remove('hal-hidup', 'hal-siap'); if (r.bottom < 0) scrollBy({ top: hal.getBoundingClientRect().bottom - r.bottom, behavior: 'instant' }); else if (r.top < 0) hal.scrollIntoView({ behavior: 'instant' }); };

async function mulai() {
  let T; try { T = await import('./three.module.min.js'); } catch { T = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js'); }
  const muat = async u => { const r = await fetch('img/' + u); if (!r.ok) throw Error(u); const url = URL.createObjectURL(await r.blob()), g = new Image(); g.src = url; await g.decode(); URL.revokeObjectURL(url);
    const t = new T.Texture(g); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const N = ['langit', 'gunung', 'kabut', 'pohon', 'rumah', 'portal', 'daunkiri', 'daunkanan', 'serambi', 'tangga', 'rangkiang', 'marawa', 'semak'];
  const [tanah, pola, sudut, ...t] = await Promise.all([muat('tanah.webp'), muat('pola-minang.jpg'), muat('bunga-untai.webp'), ...N.map(n => muat(n + '.webp'))]), G = Object.fromEntries(N.map((n, i) => [n, t[i]]));
  pola.colorSpace = T.NoColorSpace; pola.wrapS = pola.wrapT = tanah.wrapS = T.RepeatWrapping; tanah.wrapS = T.MirroredRepeatWrapping; G.kabut.wrapS = T.RepeatWrapping;

  const R = new T.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); R.setClearColor(0, 0);
  const S = new T.Scene(), K = new T.PerspectiveCamera(50, 1, .05, 400), MATA = 2.96; let urut = 0;
  const bahan = (map, o) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, ...o });
  // Bidang dengan batas kiri, kanan, bawah, atas dalam meter; digambar berurutan dari yang terjauh
  const bidang = (map, x0, x1, y0, y1, z, o, balik) => { const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, y1 - y0), bahan(map, o)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); if (balik) { m.scale.x = -1; m.material.side = T.DoubleSide; } m.renderOrder = urut++; m.frustumCulled = false; S.add(m); return m; };

  bidang(G.langit, -190, 190, -18, 190, -170); bidang(null, -300, 300, -80, -1, -169, { color: 0xe6d3a4 }); bidang(G.gunung, -150, 150, -3, 55, -140);
  { const m = new T.Mesh(new T.PlaneGeometry(500, 160), bahan(null, { color: 0xc3b78a })); m.rotation.x = -Math.PI / 2; m.position.set(0, -.02, -74); m.renderOrder = urut++; S.add(m); } // padang di kejauhan
  for (const x of [-46, 0, 46]) bidang(G.pohon, x - 24, x + 24, 0, 19.8, -13, 0, x !== 0);
  const lt = new T.Mesh(new T.PlaneGeometry(72, 42), bahan(tanah)); { const u = lt.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, .5 + (u.getX(i) - .5) * 3); } lt.rotation.x = -Math.PI / 2; lt.position.set(0, 0, 15); lt.renderOrder = urut++; S.add(lt);
  // Hamparan songket menuju tangga, menyambung hamparan di dalam lorong
  { const m = bahan(pola); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 q=texture2D(map,vMapUv);diffuseColor.rgb=mix(vec3(.17,.010,.022)*(.35+q.g),vec3(.82,.52,.17)*(.4+.8*q.g),smoothstep(.2,.8,q.r));'); };
    const g = new T.PlaneGeometry(34, 2.3, 1, 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 34 / 3, .34 + .195 * (1 - Math.abs(2 * u.getY(i) - 1))); const h = new T.Mesh(g, m); h.rotation.set(-Math.PI / 2, 0, Math.PI / 2); h.position.set(0, .02, 21.4); h.renderOrder = urut++; S.add(h); }
  bidang(G.rumah, -8, 8, 0, 11.6, 0); bidang(G.portal, -2, 2, 1.4, 5.2, 0);
  // Lantai dan langit-langit serambi: bidang mendatar yang sungguhan, karena kamera lewat tepat di antaranya
  const papan = document.createElement('canvas'); papan.width = 512; papan.height = 256; { const c = papan.getContext('2d'); for (let i = 0; i < 16; i++) { c.fillStyle = `hsl(${18 + i * 7 % 6},${46 + i * 5 % 9}%,${24 + i * 11 % 8}%)`; c.fillRect(i * 32, 0, 32, 256); c.fillStyle = '#1a0a05'; c.fillRect(i * 32, 0, 2, 256); for (let k = 0; k < 7; k++) { c.fillStyle = `rgba(${k & 1 ? '20,6,2' : '210,140,80'},.07)`; c.fillRect(i * 32 + 3 + (k * 13 + i * 5) % 27, 0, 1.5, 256); } }
    const v = c.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#0d0402b0'); v.addColorStop(.6, '#0d040230'); v.addColorStop(1, '#0d040200'); c.fillStyle = v; c.fillRect(0, 0, 512, 256); }
  const tp = new T.CanvasTexture(papan); tp.colorSpace = T.SRGBColorSpace; tp.anisotropy = 8;
  for (const [y, r, w] of [[1.585, -1, 0xffffff], [4.62, 1, 0x8a6a58]]) { const m = new T.Mesh(new T.PlaneGeometry(3.9, 2.5), bahan(tp, { color: w, side: T.DoubleSide })); m.rotation.x = r * Math.PI / 2; if (r > 0) m.scale.y = -1; m.position.set(0, y, 1.23); m.renderOrder = urut++; S.add(m); }
  // Bukaan pintu: menghapus kanvas sampai bening
  const A = .85, Y0 = 1.6, TP = 2.72; { const m = new T.Mesh(new T.PlaneGeometry(A * 2, TP), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.ZeroFactor })); m.position.set(0, Y0 + TP / 2, 0); m.renderOrder = urut++; S.add(m); }
  const sisi = new T.MeshBasicMaterial({ color: 0x3d1d10, toneMapped: false, transparent: true }), daun = [[-1, G.daunkiri], [1, G.daunkanan]].map(([s, map]) => {
    const g = new T.Group(); g.position.set(s * A, Y0 + TP / 2, -.02); const m = new T.Mesh(new T.BoxGeometry(A, TP, .09), [sisi, sisi, sisi, sisi, new T.MeshBasicMaterial({ map, toneMapped: false, transparent: true }), sisi]); m.position.x = -s * A / 2; m.renderOrder = urut; g.add(m); S.add(g); return { g, s, m }; }); urut++;
  bidang(G.serambi, -3, 3, 0, 8.2, 2.4); bidang(G.tangga, -2.1, 2.1, 0, 2.7, 4);
  const kabut = [];
  const kabutDi = (z, w, y0, y1, a, v) => { const map = G.kabut.clone(); map.needsUpdate = true; const m = bidang(map, -w / 2, w / 2, y0, y1, z, { opacity: a }); m.material.map.repeat.x = w / 26; kabut.push({ m, a, v, y: m.position.y }); };
  kabutDi(5, 70, -1.6, 3.4, .55, .006);
  for (const s of [-1, 1]) bidang(G.rangkiang, s * 7 - 2.2, s * 7 + 2.2, 0, 6.6, 5.5, 0, s > 0);
  const bendera = [];
  const marawa = (z, x) => { for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(1.8, 6.7, 18, 8), bahan(G.marawa, { side: T.DoubleSide })), w = { value: 0 }; m.material.onBeforeCompile = c => { c.uniforms.w = w; c.vertexShader = 'uniform float w;\n' + c.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;float kb=smoothstep(.38,1.,uv.x)*smoothstep(.08,.3,uv.y);transformed.x+=kb*.10*sin(w*1.7+uv.y*5.+uv.x*3.);transformed.y+=kb*.06*sin(w*2.1+uv.x*7.);'); };
    m.scale.x = s; m.position.set(s * (x + .2), 3.35, z); m.renderOrder = urut++; m.frustumCulled = false; S.add(m); bendera.push([w, z + s]); } };
  const semak = (z, x, k) => { for (const s of [-1, 1]) bidang(G.semak, s > 0 ? x : -x - 8.8 * k, s > 0 ? x + 8.8 * k : -x, -.05, 6.4 * k - .05, z, 0, s < 0); };
  semak(8, 3.1, 1); marawa(9.5, 2.75); kabutDi(11, 46, -1.8, 2.6, .5, -.009); semak(14.5, 2.7, .8); marawa(16.5, 1.72); kabutDi(17.5, 34, -1.6, 2.2, .45, .012); semak(22.5, 1.0, .42);

  // Kelopak yang jatuh pelan di halaman
  const bt = new T.Shape(); bt.moveTo(0, .07); bt.bezierCurveTo(-.09, .01, -.06, -.08, 0, -.055); bt.bezierCurveTo(.06, -.08, .09, .01, 0, .07);
  const NK = 70, kel = new T.InstancedMesh(new T.ShapeGeometry(bt, 5), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false, depthTest: false, depthWrite: false, transparent: true }), NK), kd = [], O = new T.Object3D(); kel.frustumCulled = false; kel.renderOrder = urut++;
  for (let i = 0; i < NK; i++) { const r = Math.random; kd.push([(r() - .5) * 11, r() * 9, 4 + r() * 17, r() * 6.28, .22 + r() * .25, .5 + r() * .7]); kel.setColorAt(i, new T.Color(i % 3 ? 0xfffaf0 : 0xa3213a)); } S.add(kel);

  let W = 0, H = 0, rasio = Math.min(devicePixelRatio || 1, 2), zJ, sJ, tegak;
  const atur = () => { W = panggung.clientWidth; H = panggung.clientHeight; tegak = W / H < .95; R.setPixelRatio(rasio); R.setSize(W, H, false); K.aspect = W / H; K.fov = tegak ? 50 : 40; K.updateProjectionMatrix();
    zJ = kurva([[0, 30], [.13, 28.6], [.25, 25.5], [.52, 22.5], [.70, 16.5], [.80, 9.5], [.90, 4.4], [1, .8]]);
    sJ = tegak ? kurva([[0, -.21], [.45, -.20], [.72, -.10], [.86, 0], [1, 0]]) : kurva([[0, -.27], [.45, -.24], [.72, -.10], [.86, 0], [1, 0]]); };
  atur(); const ro = new ResizeObserver(() => { if (panggung.clientWidth !== W || panggung.clientHeight !== H) atur(); }); ro.observe(panggung);
  const tuju = [0, 0], arah = [0, 0]; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tuju[0] = e.clientX / innerWidth * 2 - 1; tuju[1] = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

  const JENDELA = [[-2, -1, .10, .16], [.235, .285, .455, .50], [.53, .57, .665, .71]];
  let p = 0, lalu = 0, terlihat = false, jalan = false, baru = true, lambat = 0, hitung = 0, datang = 0;
  const gambar = w => {
    const t = w / 1000; arah[0] += (tuju[0] - arah[0]) * .05; arah[1] += (tuju[1] - arah[1]) * .05;
    // Saat tabir tersibak, kamera melangkah maju beberapa meter
    if (!datang && !document.documentElement.classList.contains('tertutup')) datang = w; const masuk = datang ? 1 - (1 - klem((w - datang) / 3600)) ** 3 : 0;
    const dekat = halus(.72, .95, p); K.position.set(arah[0] * .55 * (1 - dekat), MATA - arah[1] * .2 * (1 - dekat) + Math.sin(t * .8) * .012 * (1 - dekat), zJ(p) + (1 - masuk) * 7 * (1 - halus(0, .1, p)));
    K.setViewOffset(W, H, 0, H * sJ(p), W, H);
    const naik = Math.min(halus(.13, .27, p), 1 - halus(.66, .77, p)), v = .86 * Math.min(halus(.17, .28, p), 1 - halus(.665, .74, p));
    for (const k of kabut) { k.m.material.map.offset.x = t * k.v; k.m.material.opacity = klem(k.a * (1 - halus(.72, .82, p)) + naik * .5); k.m.scale.y = 1 + naik * 1.5; k.m.position.y = k.y + naik * 2.2; }
    tirai.style.opacity = v; for (const [u, f] of bendera) u.value = t + f;
    const b = halus(.79, .93, p); for (const { g, s, m } of daun) { g.rotation.y = -s * b * 1.5; const l = 1 - .45 * b; m.material[4].color.setRGB(l, l, l); }
    kel.visible = p < .9; if (kel.visible) { for (let i = 0; i < NK; i++) { const k = kd[i]; O.position.set(k[0] + Math.sin(t * k[5] + k[3]) * .5, 9 - (k[1] + t * k[4]) % 9, k[2]); O.rotation.set(t * k[5] + k[3], t * .5 + k[3], k[3]); O.scale.setScalar(.8); O.updateMatrix(); kel.setMatrixAt(i, O.matrix); } kel.instanceMatrix.needsUpdate = true; }
    teks.forEach((e, i) => { const [a, c, d, f] = JENDELA[i], q = Math.min(halus(a, c, p), 1 - halus(d, f, p)); e.style.opacity = q; e.style.setProperty('--s', q); e.style.visibility = q < .01 ? 'hidden' : 'visible'; });
    const q = 1 - halus(.02, .10, p); bawah.style.opacity = q; bawah.style.visibility = q < .05 ? 'hidden' : 'visible'; bawah.inert = q < .5;
    panggung.classList.toggle('hal-lewat', p > .997);
    R.render(S, K);
  };
  const putar = w => {
    if (!terlihat) { jalan = false; return; }
    const r = hal.getBoundingClientRect(), target = klem(-r.top / Math.max(1, r.height - H)), dt = klem((w - lalu) / 1000, 0, .05);
    if (!baru) { lambat += w - lalu; if (++hitung === 40) { if (lambat / 40 > 26 && rasio > 1) { rasio = Math.max(1, rasio - .35); atur(); } lambat = hitung = 0; } }
    // Bila panggung sudah mulai bergeser naik, pintu harus sudah terlewati
    lalu = w; p = baru || -r.top > r.height - H + 2 ? target : p + (target - p) * (1 - Math.exp(-6 * dt)); baru = false; gambar(w); requestAnimationFrame(putar);
  };
  await R.compileAsync(S, K); if (!hal.classList.contains('hal-hidup')) { ro.disconnect(); R.dispose(); return; } gambar(performance.now());
  new IntersectionObserver(([e]) => { terlihat = e.isIntersecting; if (terlihat && !jalan) { jalan = baru = true; lalu = performance.now(); requestAnimationFrame(putar); } }).observe(hal);
  kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); terlihat = false; polos(); });
  hal.classList.add('hal-siap');
}
if (hal.classList.contains('hal-hidup')) mulai().catch(e => { console.warn('Halaman 3D tidak tersedia, memakai tampilan biasa:', e.message); polos(); });

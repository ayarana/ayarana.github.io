/* textos da interface no idioma da pagina (vem de _data/i18n.yml, via <script id="i18n">) */
var L = (function () { try { return JSON.parse(document.getElementById('i18n').textContent) || {}; } catch (e) { return {}; } })();

(function () {
  var root = document.documentElement;

  /* botao de idioma: lembra a escolha para nao redirecionar de novo */
  var lang = document.querySelector('a.lang');
  if (lang) lang.addEventListener('click', function () { try { localStorage.setItem('pro-lang', lang.dataset.lang); } catch (e) {} });

  /* o icone da aba acompanha o tema do site (e nao so o do sistema) */
  var icone = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  function atualizaIcone() {
    if (!icone) return;
    var escuro = root.getAttribute('data-theme') === 'dark';
    var alvo = '/assets/favicons/favicon-' + (escuro ? 'dark' : 'light') + '.svg';
    if (icone.getAttribute('href') !== alvo) {
      /* troca o elemento inteiro: alguns navegadores so releem o icone assim */
      var novo = icone.cloneNode();
      novo.setAttribute('href', alvo);
      icone.parentNode.replaceChild(novo, icone);
      icone = novo;
    }
  }
  atualizaIcone();
  new MutationObserver(atualizaIcone).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  /* tema claro/escuro */
  var btn = document.getElementById('theme');
  if (btn) btn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('pro-theme', next); } catch (e) {}
  });

  /* "Nesta leitura": indice gerado a partir dos titulos do post */
  var prose = document.querySelector('.post .prose');
  var slot = document.getElementById('toc');
  if (prose && slot) {
    var hs = prose.querySelectorAll('h2[id], h3[id]');
    if (hs.length >= 3) {
      var html = '<b>' + (L.toc || 'Nesta leitura') + '</b><ol>';
      hs.forEach(function (h) {
        html += '<li class="' + (h.tagName === 'H3' ? 'l3' : '') + '"><a href="#' + h.id + '">' +
          h.textContent.replace(/</g, '&lt;') + '</a></li>';
      });
      slot.innerHTML = html + '</ol>';
      slot.hidden = false;

      /* ao chegar perto do topo, a caixa gruda e desliza para a lateral (a original fica reservando o espaco) */
      var lado = document.createElement('nav');
      lado.className = 'toc-side';
      lado.setAttribute('aria-label', L.toc || 'Nesta leitura');
      lado.innerHTML = html + '</ol>';
      document.body.appendChild(lado);
      var largo = window.matchMedia('(min-width: 1240px)');
      var lados = lado.querySelectorAll('a');
      var n = hs.length, modo = 'caixa', t = 0, volta = false;
      var destaque = function () {
        var atual = 0;
        for (var i = 0; i < n; i++) { if (hs[i].getBoundingClientRect().top <= 120) atual = i; else break; }
        lados.forEach(function (a, k) { a.classList.toggle('on', k === atual); });
      };
      var vai = function (para) {
        clearTimeout(t);
        if (para === 'lado') {
          volta = false; lado.style.top = ''; lado.classList.remove('volta');
          lado.classList.add('sem-anim', 'dock'); lado.classList.remove('on');
          slot.style.visibility = 'hidden';
          void lado.offsetWidth;
          lado.classList.remove('sem-anim');
          requestAnimationFrame(function () { lado.classList.remove('dock'); lado.classList.add('on'); });
        } else {
          lado.classList.add('volta'); lado.classList.remove('on'); lado.classList.add('dock');
          volta = true;
          t = setTimeout(function () {
            volta = false;
            slot.style.visibility = '';
            lado.classList.add('sem-anim'); lado.classList.remove('dock', 'volta');
            lado.style.top = '';
            void lado.offsetWidth; lado.classList.remove('sem-anim');
          }, 300);
        }
        modo = para;
      };
      var marca = function () {
        destaque();
        if (!largo.matches) {
          if (modo === 'lado') { slot.style.visibility = ''; lado.className = 'toc-side'; modo = 'caixa'; }
          return;
        }
        var topo = slot.getBoundingClientRect().top;
        if (volta) lado.style.top = topo + 'px';   /* na volta, acompanha a caixa original */
        if (modo === 'caixa' && topo <= 110) vai('lado');
        else if (modo === 'lado' && topo > 110) vai('caixa');
      };
      window.addEventListener('scroll', marca, { passive: true });
      window.addEventListener('resize', marca);
      marca();
    }
  }
})();

(function () {
  /* efeito dither: a imagem vira pontos da cor de destaque (matriz de Bayer 8x8) */
  var BAYER = (function () {
    var m = [0];
    for (var n = 1; n < 8; n *= 2) {
      var size = n * 2, out = new Array(size * size);
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        var v = m[(y % n) * n + (x % n)] * 4;
        var q = (y < n ? 0 : 2) + (x < n ? 0 : 1);
        out[y * size + x] = v + [0, 2, 3, 1][q];
      }
      m = out;
    }
    return m;
  })();
  var PIXEL = 3; /* tamanho de cada ponto, em pixels da tela */
  var canvases = document.querySelectorAll('canvas.dither');
  if (!canvases.length) return;

  function desenha(cv, img) {
    var cssW = cv.clientWidth, cssH = cv.clientHeight;
    if (!cssW || !cssH) return;
    var PX = parseFloat(cv.dataset.px || PIXEL), mixv = cv.dataset.mix ? parseFloat(cv.dataset.mix) : 0;
    var w = Math.max(40, Math.round(cssW / PX)), h = Math.max(20, Math.round(cssH / PX));
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    /* recorte "cover" com foco vertical ajustavel */
    var fy = parseFloat(cv.dataset.focusY || '0.5');
    var sr = img.width / img.height, dr = w / h, sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (sr > dr) { sw = img.height * dr; sx = (img.width - sw) / 2; }
    else { sh = img.width / dr; sy = (img.height - sh) * fy; }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    var d = ctx.getImageData(0, 0, w, h), px = d.data;
    var col = getComputedStyle(document.documentElement).getPropertyValue('--dither').trim() || '#9a5b12';
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(col) || [0, '9a', '5b', '12'];
    var R = parseInt(m[1], 16), G = parseInt(m[2], 16), B = parseInt(m[3], 16);
    /* extremos do duotone (mesmos dos filtros SVG das capas): sombra e luz, conforme o tema */
    var escuro = document.documentElement.getAttribute('data-theme') === 'dark';
    var SOM = escuro ? [23, 18, 13] : [51, 31, 13], LUZ = escuro ? [227, 184, 120] : [242, 219, 189];
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var i = (y * w + x) * 4;
        var lum0 = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
        var lum = Math.min(1, Math.pow(lum0, 0.85) * 1.25);
        var t = (BAYER[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
        if (mixv) {
          /* meio dither: mistura a foto em duotone com a versao em pontos (so duas cores) */
          var c = Math.min(1, Math.max(0, (lum0 - 0.5) * 1.5 + 0.5));
          var bit = lum > t ? 1 : 0;
          for (var k = 0; k < 3; k++) {
            var foto = SOM[k] + (LUZ[k] - SOM[k]) * c;
            var pto = bit ? LUZ[k] : SOM[k];
            px[i + k] = foto * (1 - mixv) + pto * mixv;
          }
          px[i + 3] = 255;
        } else if (lum > t) { px[i] = R; px[i + 1] = G; px[i + 2] = B; px[i + 3] = 255; }
        else { px[i + 3] = 0; }
      }
    }
    ctx.putImageData(d, 0, 0);
  }

  canvases.forEach(function (cv) {
    var img = new Image();
    img.onload = function () {
      var go = function () { desenha(cv, img); };
      go();
      var t;
      window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(go, 150); });
      new MutationObserver(go).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    };
    img.src = cv.dataset.src;
  });
})();

(function () {
  /* /posts/?tag=xxx : mostra so os posts daquela tag */
  var sub = document.getElementById('posts-sub');
  if (!sub) return;
  var tag = new URLSearchParams(location.search).get('tag');
  if (!tag) return;
  var items = document.querySelectorAll('.tree li'), n = 0;
  items.forEach(function (li) {
    var ok = (li.dataset.tags || '').split(' ').indexOf(tag) > -1;
    li.hidden = !ok;
    if (ok) n++;
  });
  var tree = document.querySelector('.tree');
  var visiveis = tree.querySelectorAll('li:not([hidden])');
  visiveis.forEach(function (li, i) { li.classList.toggle('last', i === visiveis.length - 1); });
  var base = location.pathname;
  sub.innerHTML = '~/posts · #' + tag.replace(/</g, '&lt;') + ' · ' + n + ' ' + (n === 1 ? (L.file_one || 'arquivo') : (L.file_many || 'arquivos')) +
    ' · <a href="' + base + '">' + (L.clear_filter || 'limpar filtro') + '</a>';
  document.title = '#' + tag + ' · ' + document.title;
})();

(function () {
  /* universo de tags: cena 3D redesenhada em dither (matriz de Bayer) a cada quadro. */
  var uni = document.getElementById('universo');
  var fallback = document.getElementById('tags-fallback');
  if (!uni || !fallback) return;

  var PIXEL = 3;
  var BAYER = (function () {
    var m = [0];
    for (var n = 1; n < 8; n *= 2) {
      var size = n * 2, out = new Array(size * size);
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        var v = m[(y % n) * n + (x % n)] * 4;
        var q = (y < n ? 0 : 2) + (x < n ? 0 : 1);
        out[y * size + x] = v + [0, 2, 3, 1][q];
      }
      m = out;
    }
    return m.map(function (v) { return (v + 0.5) / 64; });
  })();

  var tags = Array.prototype.map.call(fallback.querySelectorAll('a'), function (a) {
    return { href: a.getAttribute('href'), name: a.firstChild.textContent.trim(), n: parseInt(a.dataset.n, 10) || 1 };
  });
  if (!tags.length) return;
  var maxN = Math.max.apply(null, tags.map(function (t) { return t.n; }));

  function rngFrom(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
  function hash(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 233280; return h || 1; }
  function cor() {
    var c = getComputedStyle(document.documentElement).getPropertyValue('--dither').trim() || '#9a5b12';
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c) || [0, '9a', '5b', '12'];
    return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  }

  /* ---- estado ---- */
  var W = 0, H = 0, w = 0, h = 0, col = cor();
  var yaw = 0.4, pitch = -0.25, vyaw = 0, vpitch = 0, zoom = 1, zoomAlvo = 1, alvo = null;
  var drag = null, moved = 0, hover = false, ativo = true, primeiro = true;
  var D = 3.2, t0 = 0, K = 1, orb = 0, ultimo = 0;
  var planetas = [], estrelas = [], cena, ctx, buf, nebulosa;
  var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function monta() {
    W = uni.clientWidth || 640;
    if (uni.classList.contains('cheio')) {
      H = uni.clientHeight || window.innerHeight || 600;
      document.body.classList.add('tem-universo');
    } else {
      H = W < 520 ? 440 : Math.round(W * 0.62);
      uni.style.height = H + 'px';
    }
    K = Math.max(1, Math.min(W, H) / 560);
    uni.innerHTML = '';
    col = cor();
    w = Math.ceil(W / PIXEL); h = Math.ceil(H / PIXEL);

    cena = document.createElement('canvas'); cena.width = w; cena.height = h;
    ctx = cena.getContext('2d'); buf = ctx.createImageData(w, h);
    uni.appendChild(cena);

    /* nebulosa fixa: campo de intensidade em baixa resolucao (tambem em dither) */
    var rnd = rngFrom(42), blobs = [];
    for (var b = 0; b < 3; b++) blobs.push([rnd() * w, rnd() * h, 14 + rnd() * 26, 0.14 + rnd() * 0.1]);
    nebulosa = new Float32Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var f = 0;
      for (var k = 0; k < blobs.length; k++) { var o = blobs[k], dx = x - o[0], dy = y - o[1]; f += o[3] * Math.exp(-(dx * dx + dy * dy) / (2 * o[2] * o[2])); }
      nebulosa[y * w + x] = f;
    }

    var re = rngFrom(7); estrelas = [];
    for (var s = 0; s < 260; s++) {
      var u = re() * 2 - 1, th = re() * Math.PI * 2, r = Math.sqrt(1 - u * u), kk = 1.6 + re() * 1.4;
      estrelas.push([r * Math.cos(th) * kk, u * kk, r * Math.sin(th) * kk, re() < 0.12]);
    }

    var rr = rngFrom(hash(tags.map(function (t) { return t.name; }).join('')));
    var ordem = tags.slice().sort(function (a, b) { return b.n - a.n; });
    planetas = ordem.map(function (t, idx) {
      var N = ordem.length, yy = N === 1 ? 0 : 1 - ((idx + 0.5) / N) * 2, rad = Math.sqrt(Math.max(0, 1 - yy * yy));
      var ang = idx * 2.399963 + rr() * 0.6, orbita = 0.62 + rr() * 0.45;
      var R = Math.round((17 + (t.n / maxN) * 14 + Math.min(t.n, 6) * 2) * K);
      var a = document.createElement('a');
      a.className = 'planeta'; a.href = t.href;
      a.setAttribute('aria-label', t.name + ', ' + t.n + ' ' + (t.n === 1 ? (L.post_one || 'post') : (L.post_many || 'posts')));
      var hit = document.createElement('i'); hit.className = 'hit';
      var nome = document.createElement('span'); nome.className = 'nome';
      nome.innerHTML = t.name.replace(/</g, '&lt;') + '<small>' + t.n + ' ' + (t.n === 1 ? (L.post_one || 'post') : (L.post_many || 'posts')) + '</small>';
      a.appendChild(hit); a.appendChild(nome); uni.appendChild(a);
      var p = { el: a, hit: hit, nome: nome, R: R, tipo: [2, 3, 0, 2, 3, 0][idx % 6], seed: hash(t.name), hot: false,
        ang: ang, rr: rad * orbita, w: 0.17 / Math.pow(orbita, 1.5), x: Math.cos(ang) * rad * orbita, y: yy * orbita, z: Math.sin(ang) * rad * orbita, sx: 0, sy: 0, sz: 0, ss: 1 };
      a.addEventListener('click', function (e) { if (moved > 6) e.preventDefault(); });
      a.addEventListener('mouseenter', function () { hover = true; p.hot = true; primeiro = true; });
      a.addEventListener('mouseleave', function () { hover = false; p.hot = false; primeiro = true; });
      a.addEventListener('focus', function () { p.hot = true; giraAte(p); });
      a.addEventListener('blur', function () { p.hot = false; primeiro = true; });
      return p;
    });

    var ctrl = document.createElement('div'); ctrl.className = 'u-ctrl';
    ctrl.innerHTML = '<button type="button" data-z="1" aria-label="' + (L.zoom_in || 'Aproximar') + '">+</button><button type="button" data-z="-1" aria-label="' + (L.zoom_out || 'Afastar') + '">−</button><button type="button" data-z="0" aria-label="' + (L.recenter || 'Recentralizar') + '">⟲</button>';
    ctrl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    ctrl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var d = parseInt(b.dataset.z, 10);
      if (d === 0) { zoomAlvo = 1; alvo = { yaw: 0.4, pitch: -0.25 }; }
      else { zoomAlvo = Math.min(3.2, Math.max(0.6, zoomAlvo * (d > 0 ? 1.25 : 0.8))); }
      usado();
    });
    uni.appendChild(ctrl);
  }

  function usado() { uni.classList.add('usado'); }

  /* gira a cena para trazer o planeta p ate a frente do centro */
  function giraAte(p) {
    var hh = Math.sqrt(p.x * p.x + p.z * p.z);
    alvo = { yaw: Math.atan2(-p.x, p.z), pitch: Math.atan2(p.y, hh) };
    usado();
  }

  function proj(x, y, z) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    var y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    var s = D / (D - z2), Ux = W * 0.38 * zoom, Uy = H * 0.4 * zoom;
    return { x: W / 2 + x1 * Ux * s, y: H / 2 + y2 * Uy * s, z: z2, s: s * zoom };
  }

  /* escreve um pixel "ligado" (cor do tema) ou "apagado" (transparente) na cena */
  function on(x, y, a) { var i = (y * w + x) * 4; buf.data[i] = col[0]; buf.data[i + 1] = col[1]; buf.data[i + 2] = col[2]; buf.data[i + 3] = a; }
  function off(x, y) { buf.data[(y * w + x) * 4 + 3] = 0; }

  /* desenha uma esfera em dither. cx, cy, r em pixels da grade baixa. */
  function esfera(cx, cy, r, tipo, seed, fade, hot, tempo) {
    var outer = tipo === 2 ? r : r;                 /* raio externo (anel) */
    var pr = tipo === 2 ? r * 0.62 : r;             /* raio do planeta */
    var x0 = Math.max(0, Math.floor(cx - outer - 1)), x1 = Math.min(w - 1, Math.ceil(cx + outer + 1));
    var y0 = Math.max(0, Math.floor(cy - outer - 1)), y1 = Math.min(h - 1, Math.ceil(cy + outer + 1));
    var ph = (seed % 100) / 10, rot = tempo * 0.35 + (seed % 7);
    var cr = Math.cos(rot), sr = Math.sin(rot);
    var craters = [[0.3, 0.1, 0.5, 0.3], [-0.5, 0.45, 0.3, 0.22], [0.1, -0.5, 0.8, 0.18], [-0.1, 0.1, -0.9, 0.3]];
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var u = x + 0.5 - cx, v = y + 0.5 - cy, d2 = (u * u + v * v) / (pr * pr), pintou = false;
      if (d2 <= 1) {
        var nx = u / pr, ny = v / pr, nz = Math.sqrt(1 - d2);
        var l = Math.max(0, (nx * -0.5 + ny * -0.5 + nz * 0.7) / 0.995);
        var b = 0.1 + 0.95 * l;
        /* ponto na superficie, girando em torno do eixo vertical */
        var sx = nx * cr + nz * sr, sz = -nx * sr + nz * cr;
        if (tipo === 1) {
          b *= 0.72 + 0.28 * Math.sin(ny * 9 + ph) * Math.cos(ny * 3 + ph);
          var dd = Math.hypot(sx - 0.45, ny - 0.28); if (sz > 0 && dd < 0.28) b *= 0.45;   /* grande mancha */
        } else if (tipo === 3) {
          for (var k = 0; k < craters.length; k++) {
            var cc = craters[k]; if (Math.hypot(sx - cc[0], ny - cc[1], sz - cc[2]) < cc[3]) b *= 0.45;
          }
        }
        b = Math.min(1, Math.pow(b, 0.8) * 1.15) * fade;
        if (hot) b = Math.min(1, b * 1.3 + 0.08);
        if (b > BAYER[(y & 7) * 8 + (x & 7)]) on(x, y, 255); else off(x, y);
        pintou = true;
      }
      if (tipo === 2) {                              /* anel inclinado */
        var a = -0.38, ru = u * Math.cos(a) - v * Math.sin(a), rv = u * Math.sin(a) + v * Math.cos(a);
        var e = (ru * ru) / (outer * outer) + (rv * rv) / ((outer * 0.3) * (outer * 0.3));
        if (e > 0.5 && e < 1 && !(pintou && rv < 0)) {
          var br = 0.72 * fade * (hot ? 1.3 : 1);
          if (br > BAYER[(y & 7) * 8 + (x & 7)]) on(x, y, 255);
        }
      }
    }
  }

  function desenha(tempo) {
    planetas.forEach(function (pl) { var a = pl.ang + orb * pl.w; pl.x = Math.cos(a) * pl.rr; pl.z = Math.sin(a) * pl.rr; });
    var d = buf.data;
    for (var i = 0; i < d.length; i += 4) d[i + 3] = 0;

    /* nebulosa em dither */
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (nebulosa[y * w + x] > BAYER[(y & 7) * 8 + (x & 7)]) on(x, y, 70);
    }
    /* estrelas */
    for (var si = 0; si < estrelas.length; si++) {
      var e = estrelas[si], p = proj(e[0], e[1], e[2]);
      if (p.z > D - 0.3) continue;
      var x = Math.round(p.x / PIXEL), y = Math.round(p.y / PIXEL);
      if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) continue;
      var al = Math.round(255 * Math.max(0.2, Math.min(1, 0.6 + p.z * 0.25)));
      on(x, y, al); if (e[3]) { on(x + 1, y, al); on(x, y + 1, al); on(x + 1, y + 1, al); }
    }

    /* corpos, do mais longe para o mais perto (o planeta tapa o que esta atras) */
    var corpos = [], c0 = proj(0, 0, 0);
    corpos.push({ z: 0, x: c0.x, y: c0.y, r: 40 * K * c0.s, tipo: 1, seed: 77, hot: false, sol: true });
    planetas.forEach(function (pl) {
      var p = proj(pl.x, pl.y, pl.z), es = Math.max(0.45, p.s);
      pl.sx = p.x; pl.sy = p.y; pl.sz = p.z; pl.ss = es;
      corpos.push({ z: p.z, x: p.x, y: p.y, r: pl.R * es * (pl.tipo === 2 ? 1.5 : 1), pl: pl, tipo: pl.tipo, seed: pl.seed, hot: pl.hot });
    });
    corpos.sort(function (a, b) { return a.z - b.z; });
    corpos.forEach(function (c) {
      var fade = Math.max(0.45, Math.min(1, 0.72 + c.z * 0.3));
      esfera(c.x / PIXEL, c.y / PIXEL, c.r / PIXEL, c.tipo, c.seed, c.sol ? 1 : fade, c.hot, tempo);
    });
    ctx.putImageData(buf, 0, 0);

    /* areas de clique e rotulos (texto de verdade, em cima da cena) */
    planetas.forEach(function (pl) {
      var raio = pl.R * pl.ss * (pl.tipo === 2 ? 1.25 : 1);
      pl.el.style.transform = 'translate(' + pl.sx.toFixed(1) + 'px,' + pl.sy.toFixed(1) + 'px)';
      pl.hit.style.cssText = 'left:' + (-raio).toFixed(1) + 'px;top:' + (-raio).toFixed(1) + 'px;width:' + (raio * 2).toFixed(1) + 'px;height:' + (raio * 2).toFixed(1) + 'px';
      pl.nome.style.top = (raio + 6).toFixed(1) + 'px';
      pl.nome.style.opacity = Math.max(0.4, Math.min(1, 0.7 + pl.sz * 0.4));
      pl.el.style.zIndex = Math.round(50 + pl.sz * 40);
    });
  }

  function passo(ts) {
    if (!ativo) return;
    var mudou = false;
    if (alvo) {
      var dy = alvo.yaw - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      var dp = alvo.pitch - pitch;
      yaw += dy * 0.12; pitch += dp * 0.12; vyaw = vpitch = 0; mudou = true;
      if (Math.abs(dy) < 0.002 && Math.abs(dp) < 0.002) alvo = null;
    } else if (!drag) {
      if (Math.abs(vyaw) > 0.00005 || Math.abs(vpitch) > 0.00005) { yaw += vyaw; pitch += vpitch; vyaw *= 0.94; vpitch *= 0.94; mudou = true; }
      else if (!reduz && !hover) { yaw += 0.0022; mudou = true; }
    }
    pitch = Math.max(-1.3, Math.min(1.3, pitch));
    if (Math.abs(zoomAlvo - zoom) > 0.001) { zoom += (zoomAlvo - zoom) * 0.15; mudou = true; }
    var dt = ultimo ? Math.min(0.05, ((ts || 0) - ultimo) / 1000) : 0; ultimo = ts || 0;
    if (!reduz && !hover) orb += dt;                /* cada planeta orbita o centro na sua velocidade */
    if (!reduz) mudou = true;                       /* os planetas giram sobre si mesmos */
    if (mudou || primeiro) { desenha((ts || 0) / 1000); primeiro = false; }
    requestAnimationFrame(passo);
  }

  /* ---- interacao ---- */
  uni.addEventListener('pointerdown', function (e) {
    drag = { x: e.clientX, y: e.clientY }; moved = 0; alvo = null;
    uni.classList.add('arrastando');
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 3) usado();
    yaw += dx * 0.006; pitch -= dy * 0.006;          /* a cena acompanha o dedo/mouse */
    vyaw = dx * 0.006; vpitch = -dy * 0.006;
  });
  function solta() { if (drag) { drag = null; uni.classList.remove('arrastando'); } }
  window.addEventListener('pointerup', solta);
  window.addEventListener('pointercancel', solta);
  uni.addEventListener('wheel', function (e) {
    e.preventDefault();
    zoomAlvo = Math.min(3.2, Math.max(0.6, zoomAlvo * (e.deltaY < 0 ? 1.12 : 0.89)));
    usado();
  }, { passive: false });
  uni.tabIndex = 0;
  uni.setAttribute('role', 'group');
  uni.setAttribute('aria-label', L.universe_help || 'Universo de tags. Use as setas para girar e + ou - para aproximar.');
  uni.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft') { alvo = null; vyaw = -0.025; }
    else if (k === 'ArrowRight') { alvo = null; vyaw = 0.025; }
    else if (k === 'ArrowUp') { alvo = null; vpitch = 0.025; }
    else if (k === 'ArrowDown') { alvo = null; vpitch = -0.025; }
    else if (k === '+' || k === '=') zoomAlvo = Math.min(3.2, zoomAlvo * 1.2);
    else if (k === '-') zoomAlvo = Math.max(0.6, zoomAlvo * 0.83);
    else return;
    e.preventDefault(); usado();
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !ativo) { ativo = true; requestAnimationFrame(passo); } else if (document.hidden) ativo = false;
  });

  uni.hidden = false;
  fallback.hidden = true;
  monta();
  requestAnimationFrame(passo);
  var rt, lastW = uni.clientWidth, lastH = uni.clientHeight;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (uni.clientWidth !== lastW || Math.abs(uni.clientHeight - lastH) > 100) { lastW = uni.clientWidth; lastH = uni.clientHeight; monta(); primeiro = true; }
    }, 150);
  });
  new MutationObserver(function () { monta(); primeiro = true; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();

(function () {
  /* fractais em dither: cada projeto ganha o seu (gerados no navegador, sem imagem) */
  var cvs = document.querySelectorAll('canvas.fractal');
  if (!cvs.length) return;
  var PIXEL = 3;
  var BAYER = (function () {
    var m = [0];
    for (var n = 1; n < 8; n *= 2) {
      var size = n * 2, out = new Array(size * size);
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        var v = m[(y % n) * n + (x % n)] * 4;
        var q = (y < n ? 0 : 2) + (x < n ? 0 : 1);
        out[y * size + x] = v + [0, 2, 3, 1][q];
      }
      m = out;
    }
    return m.map(function (v) { return (v + 0.5) / 64; });
  })();

  function cor() {
    var c = getComputedStyle(document.documentElement).getPropertyValue('--dither').trim() || '#9a5b12';
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c) || [0, '9a', '5b', '12'];
    return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  }

  /* tempo de escape suave (0..1) para a familia z -> z^2 + c */
  function escape(kind, px, py, maxIt) {
    var zr, zi, cr, ci;
    if (kind === 'julia') { zr = px; zi = py; cr = -0.8; ci = 0.156; }
    else { zr = 0; zi = 0; cr = px; ci = py; }
    var i = 0, r2 = 0;
    for (; i < maxIt; i++) {
      var nr, ni;
      if (kind === 'ship') { nr = zr * zr - zi * zi + cr; ni = 2 * Math.abs(zr * zi) + ci; }
      else { nr = zr * zr - zi * zi + cr; ni = 2 * zr * zi + ci; }
      zr = nr; zi = ni; r2 = zr * zr + zi * zi;
      if (r2 > 256) break;
    }
    if (i >= maxIt) return 0;                          /* dentro do conjunto: vazio */
    var nu = i + 1 - Math.log(Math.log(r2) / 2) / Math.LN2;
    return Math.min(1, Math.max(0, nu / maxIt));
  }

  function escapeTime(kind, w, h, vista) {
    var out = new Float32Array(w * h), asp = w / h;
    var sw = vista.w, sh = vista.w / asp;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var px = vista.cx + (x / w - 0.5) * sw, py = vista.cy + (y / h - 0.5) * sh;
      var t = escape(kind, px, py, vista.it);
      out[y * w + x] = t === 0 ? 0 : Math.min(1, Math.pow(t, 1.0) * 2.1);   /* mais denso perto da fronteira */
    }
    return out;
  }

  /* atrator de Lorenz (caos determinístico): densidade de pontos da trajetoria */
  function lorenz(w, h) {
    var dens = new Float32Array(w * h), x = 0.1, y = 0, z = 0, dt = 0.004, max = 1;
    var sg = 10, rho = 28, be = 8 / 3, asp = w / h;
    var ang = 0, ca = Math.cos(ang), sa = Math.sin(ang);
    for (var k = 0; k < 220000; k++) {
      var dx = sg * (y - x), dy = x * (rho - z) - y, dz = x * y - be * z;
      x += dx * dt; y += dy * dt; z += dz * dt;
      if (k < 500) continue;
      var u = (x * ca - y * sa) / 50 * (asp > 1.6 ? 1 : 1.6 / asp) + 0.5;
      var v = 1 - (z - 2) / 50;
      var ix = Math.floor(u * w), iy = Math.floor(v * h);
      if (ix < 0 || iy < 0 || ix >= w || iy >= h) continue;
      var d = ++dens[iy * w + ix]; if (d > max) max = d;
    }
    for (var i = 0; i < dens.length; i++) dens[i] = dens[i] ? Math.min(1, Math.pow(Math.log(1 + dens[i]) / Math.log(1 + max), 1.6) * 1.2) : 0;
    return dens;
  }

  function campo(kind, w, h) {
    if (kind === 'lorenz') return lorenz(w, h);
    if (kind === 'julia') return escapeTime('julia', w, h, { cx: 0, cy: 0, w: 3.0, it: 90 });
    if (kind === 'ship') return escapeTime('ship', w, h, { cx: -1.7443, cy: -0.0173, w: 0.14, it: 130 });
    return escapeTime('mandelbrot', w, h, { cx: -0.7453, cy: 0.1127, w: 0.045, it: 170 });
  }

  function desenha(cv) {
    var W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    var w = Math.ceil(W / PIXEL), h = Math.ceil(H / PIXEL);
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(w, h), px = img.data, col = cor();
    var f = campo(cv.dataset.kind, w, h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var v = f[y * w + x], i = (y * w + x) * 4;
      if (v > BAYER[(y & 7) * 8 + (x & 7)]) { px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255; }
    }
    ctx.putImageData(img, 0, 0);
  }

  function tudo() { cvs.forEach(desenha); }
  tudo();
  var rt, lw = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (window.innerWidth !== lw) { lw = window.innerWidth; tudo(); } }, 150);
  });
  new MutationObserver(tudo).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();

(function () {
  /* notas laterais: cada nota de rodape aparece na margem direita, alinhada com sua chamada */
  var post = document.querySelector('article.post');
  var refs = post ? post.querySelectorAll('.prose sup a.footnote') : [];
  var lista = post ? post.querySelector('.prose .footnotes') : null;
  if (refs.length && lista) {
    var notas = [];
    refs.forEach(function (ref) {
      var li = document.getElementById((ref.getAttribute('href') || '').slice(1));
      if (!li) return;
      var el = document.createElement('aside');
      el.className = 'sidenote';
      el.setAttribute('aria-hidden', 'true');
      var num = document.createElement('b');
      num.textContent = ref.textContent;
      el.appendChild(num);
      var corpo = document.createElement('span');
      corpo.innerHTML = li.innerHTML;
      var volta = corpo.querySelector('.reversefootnote');
      if (volta) volta.remove();
      el.appendChild(corpo);
      post.appendChild(el);
      var par = { ref: ref, el: el };
      var on = function (v) { el.classList.toggle('lit', v); ref.classList.toggle('lit', v); };
      [el, ref].forEach(function (x) {
        x.addEventListener('mouseenter', function () { on(true); });
        x.addEventListener('mouseleave', function () { on(false); });
      });
      notas.push(par);
    });
    var posiciona = function () {
      var larga = window.matchMedia('(min-width: 1240px)').matches;
      document.documentElement.classList.toggle('com-notas', larga);
      if (!larga) return;
      var base = post.getBoundingClientRect().top + window.pageYOffset;
      var fim = 0;
      notas.forEach(function (n) {
        var y = n.ref.getBoundingClientRect().top + window.pageYOffset - base;
        y = Math.max(y, fim);
        n.el.style.top = y + 'px';
        fim = y + n.el.offsetHeight + 12;
      });
    };
    posiciona();
    window.addEventListener('resize', posiciona);
    window.addEventListener('load', posiciona);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(posiciona);
  }
})();

(function () {
  /* botao de voltar ao topo: aparece depois de rolar um pouco */
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'to-top';
  b.setAttribute('aria-label', L.top || 'voltar ao topo');
  b.title = L.top || 'voltar ao topo';
  b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(b);
  var mostra = function () { b.classList.toggle('on', window.pageYOffset > 500); };
  b.addEventListener('click', function () {
    var calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calmo ? 'auto' : 'smooth' });
  });
  window.addEventListener('scroll', mostra, { passive: true });
  mostra();
})();

(function () {
  /* selecao de texto em dither: o navegador so aceita cor lisa na selecao, entao o destaque e uma
     camada de pontos (matriz de Bayer 4x4, cor de destaque do tema) desenhada por cima do trecho */
  var root = document.documentElement;
  var camada = document.createElement('div');
  camada.id = 'sel-dither';
  camada.setAttribute('aria-hidden', 'true');
  document.body.appendChild(camada);

  var B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var padrao = '';
  function montaPadrao() {
    var c = getComputedStyle(root).getPropertyValue('--accent').trim() || '#9a5b12';
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c) || [0, '9a', '5b', '12'];
    var cv = document.createElement('canvas'); cv.width = cv.height = 4;
    var x = cv.getContext('2d'), im = x.createImageData(4, 4);
    for (var i = 0; i < 16; i++) {
      im.data[i * 4] = parseInt(m[1], 16); im.data[i * 4 + 1] = parseInt(m[2], 16); im.data[i * 4 + 2] = parseInt(m[3], 16);
      im.data[i * 4 + 3] = (B4[i] + 0.5) / 16 < 0.5 ? 150 : 34;     /* pontos fortes e fundo suave */
    }
    x.putImageData(im, 0, 0);
    padrao = 'url(' + cv.toDataURL() + ')';
    camada.style.backgroundImage = '';
  }

  var pendente = false;
  function desenha() {
    pendente = false;
    camada.textContent = '';
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    var alvo = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    if (alvo && alvo.closest && alvo.closest('input,textarea,#universo')) return;
    var rects = sel.getRangeAt(0).getClientRects();
    var sx = window.pageXOffset, sy = window.pageYOffset, vistos = {}, n = 0;
    for (var i = 0; i < rects.length && n < 500; i++) {
      var r = rects[i];
      if (r.width < 2 || r.height < 2) continue;
      var k = Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + ',' + Math.round(r.height);
      if (vistos[k]) continue;
      vistos[k] = 1; n++;
      var d = document.createElement('i');
      d.style.cssText = 'left:' + (r.left + sx).toFixed(1) + 'px;top:' + (r.top + sy).toFixed(1) + 'px;width:' + r.width.toFixed(1) + 'px;height:' + r.height.toFixed(1) + 'px;background-image:' + padrao;
      camada.appendChild(d);
    }
  }
  function agenda() { if (!pendente) { pendente = true; requestAnimationFrame(desenha); } }

  montaPadrao();
  root.classList.add('sel-dither-on');
  document.addEventListener('selectionchange', agenda);
  window.addEventListener('resize', agenda);
  window.addEventListener('scroll', agenda, { passive: true });   /* acompanha trechos em elementos fixos (menu, indice lateral) */
  new MutationObserver(function () { montaPadrao(); agenda(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
})();

(function () {
  /* fundo em dither: um mar de ondas em perspectiva, feito de pontos (leve, em 3D).
     So aparece nas paginas marcadas com data-fundo no <body> (home e sobre). O nivel da agua sobe como uma
     mare conforme a pagina e rolada para baixo, e o fundo fica quase invisivel atras da coluna de texto. */
  if (!document.body.hasAttribute('data-fundo')) return;

  var PIXEL = 3;                 /* tamanho do pontinho (igual ao universo de tags) */
  var ALFA = 120;                /* forca dos pontos (0-255): menor = mais discreto */
  var Z0 = 1.1, Z1 = 15, A = 0.3;
  var MARE_INI = 0.66, MARE_FIM = 0.1;   /* altura do horizonte (0 = topo da tela): comeca baixo e sobe ate quase o topo */
  var COLUNA = 720;                      /* largura da coluna de texto, em pixels da tela */
  var NO_TEXTO = 0.03;                   /* intensidade atras do texto (1 = igual as laterais) */

  var root = document.documentElement;
  var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BAYER = (function () {
    var m = [0];
    for (var n = 1; n < 8; n *= 2) {
      var size = n * 2, out = new Array(size * size);
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        var v = m[(y % n) * n + (x % n)] * 4;
        var qd = (y < n ? 0 : 2) + (x < n ? 0 : 1);
        out[y * size + x] = v + [0, 2, 3, 1][qd];
      }
      m = out;
    }
    return m.map(function (v) { return (v + 0.5) / 64; });
  })();

  var cv = document.createElement('canvas');
  cv.id = 'bg-dither'; cv.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(cv, document.body.firstChild);
  var ctx = cv.getContext('2d'), w = 0, h = 0, im = null, col = [154, 91, 18];
  var alvo = window.pageYOffset, atual = alvo, ultimo = 0, visivel = true;

  function cor() {
    var c = getComputedStyle(root).getPropertyValue('--dither').trim() || '#9a5b12';
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c) || [0, '9a', '5b', '12'];
    col = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  }
  function tamanho() {
    w = Math.ceil(window.innerWidth / PIXEL); h = Math.ceil(window.innerHeight / PIXEL);
    cv.width = w; cv.height = h; im = ctx.createImageData(w, h);
  }

  /* camera: olho a altura 1, olhando para frente. Tela = horizonte + (altura do olho - y) * f / z */
  function altura(wx, z, fase) {
    return A * (0.6 * Math.sin(wx * 1.25 + z * 0.9 - fase) + 0.4 * Math.sin(wx * 0.65 - z * 0.45 + fase * 0.6));
  }
  function ponto(x, y) {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    var k = (y * w + x) * 4, d = im.data;
    d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = ALFA;
  }

  function desenha(ts) {
    im.data.fill(0);
    var s = reduz ? 0 : atual;
    var fase = s * 0.008 + (reduz ? 0 : ts * 0.00045);          /* a crista viaja para longe = sobe na tela */
    var f = h * 0.95, cx = w / 2;
    /* mare: o nivel da agua sobe pela tela conforme a pagina e rolada (topo = agua baixa, fim = agua alta) */
    var maxS = Math.max(1, root.scrollHeight - window.innerHeight);
    var prog = Math.min(1, Math.max(0, s / maxS));
    var horizonte = h * (MARE_INI - (MARE_INI - MARE_FIM) * prog);
    /* coluna central de texto: o fundo fica quase invisivel ali e mais presente nas laterais */
    var meia = COLUNA / 2 / PIXEL, a0 = meia - 8 / PIXEL * 2.5, a1 = meia + 14;
    var R = 30;
    for (var i = 0; i < R; i++) {
      var t = i / (R - 1), z = Z0 * Math.pow(Z1 / Z0, t);
      var fade = Math.pow(1 - t, 1.15);                          /* longe = mais fraco (dither some aos poucos) */
      for (var px = 0; px < w; px++) {
        var wx = (px - cx) * z / f, hy = altura(wx, z, fase);
        var py = Math.round(horizonte + (1 - hy) / z * f);
        var luz = 0.5 + 0.25 * (hy / A) + 0.25;
        var u = Math.min(1, Math.max(0, (Math.abs(px - cx) - a0) / (a1 - a0)));
        u = u * u * (3 - 2 * u);
        var v = fade * luz * 1.15 * (NO_TEXTO + (1 - NO_TEXTO) * u);
        if (v > BAYER[(py & 7) * 8 + (px & 7)]) ponto(px, py);
      }
    }
    ctx.putImageData(im, 0, 0);
  }

  function quadro(ts) {
    if (visivel && ts - ultimo > (reduz ? 1e9 : 33)) {          /* ~30 quadros por segundo: leve */
      ultimo = ts;
      atual += (alvo - atual) * 0.12;                           /* suaviza a rolagem */
      desenha(ts);
    }
    requestAnimationFrame(quadro);
  }

  cor(); tamanho(); desenha(0);
  window.addEventListener('scroll', function () { alvo = window.pageYOffset; }, { passive: true });
  window.addEventListener('resize', function () { tamanho(); desenha(performance.now()); });
  document.addEventListener('visibilitychange', function () { visivel = !document.hidden; });
  new MutationObserver(function () { cor(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  requestAnimationFrame(quadro);
})();

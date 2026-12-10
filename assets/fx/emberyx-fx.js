/* Emberyx FX layer. Plain script, loaded with defer. No dependencies.
   1 intro loader  2 smoke background  3 fire page wipe  4 headline glitch
   5 heading word reveals  6 spotlight surfaces */
(() => {
  'use strict';
  const doc = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
    del(k) { try { sessionStorage.removeItem(k); } catch {} },
  };
  const ease = {
    inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    out: t => 1 - Math.pow(1 - t, 3),
  };

  /* ---------- embers: GPU point sprites (WebGL), 2D canvas fallback ---------- */
  function emberLayer(canvas) {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const MAX = 2400;
    let W = 0, H = 0;
    const P = [];   // {x,y,vx,vy,life,decay,r,seed,tx,ty,heat,mode}
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
    let draw;
    const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; gl && gl.viewport(0, 0, canvas.width, canvas.height); };
    if (gl) {
      const vs = `attribute vec4 a;attribute float h;uniform vec2 R;varying float vA;varying float vH;
        void main(){vec2 c=a.xy/R*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);gl_PointSize=a.z;vA=a.w;vH=h;}`;
      const fs = `precision mediump float;varying float vA;varying float vH;
        void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.;float core=exp(-r*r*9.);float halo=exp(-r*r*2.2)*.45;
        vec3 hot=vec3(1.,.93,.72),mid=vec3(1.,.55,.2),cool=vec3(.7,.16,.05);
        vec3 c=mix(cool,mix(mid,hot,smoothstep(.55,1.,vH)),smoothstep(0.,.6,vH));
        float k=(core+halo)*vA;gl_FragColor=vec4(c*k,k*.9);}`;
      const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
      const buf = gl.createBuffer(), hbuf = gl.createBuffer();
      const data = new Float32Array(MAX * 4), heat = new Float32Array(MAX);
      const la = gl.getAttribLocation(pr, 'a'), lh = gl.getAttribLocation(pr, 'h'), uR = gl.getUniformLocation(pr, 'R');
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      draw = () => {
        const n = Math.min(P.length, MAX);
        for (let i = 0; i < n; i++) { const p = P[i]; data[i * 4] = p.x * dpr; data[i * 4 + 1] = p.y * dpr; data[i * 4 + 2] = p.r * dpr * (4 + 6 * p.life); data[i * 4 + 3] = Math.min(1, p.life * 1.4); heat[i] = p.heat * (.4 + .6 * p.life); }
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(uR, canvas.width, canvas.height);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 4), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 4, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, hbuf); gl.bufferData(gl.ARRAY_BUFFER, heat.subarray(0, n), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(lh); gl.vertexAttribPointer(lh, 1, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.POINTS, 0, n);
      };
    } else {
      const ctx = canvas.getContext('2d');
      draw = () => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
        for (const p of P) { const g = p.r * 3 * p.life + 1; const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, g);
          grd.addColorStop(0, `rgba(255,${150 + 80 * p.heat | 0},90,${.9 * p.life})`); grd.addColorStop(1, 'rgba(179,52,26,0)');
          ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(p.x, p.y, g, 0, 6.283); ctx.fill(); }
        ctx.globalCompositeOperation = 'source-over';
      };
    }
    size(); addEventListener('resize', size);
    const push = o => { if (P.length < MAX) P.push(Object.assign({ vx: 0, vy: 0, life: 1, decay: .01, r: 1, seed: Math.random() * 99, heat: Math.random(), mode: 0 }, o)); };
    return {
      get w() { return W; }, get h() { return H; },
      ambient(n) { for (let i = 0; i < n; i++) push({ x: Math.random() * W, y: H + 8, vx: (Math.random() - .5) * .6, vy: -(.5 + Math.random() * 1.6), decay: .004 + Math.random() * .01, r: .5 + Math.random() * 1.7 }); },
      burst(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = 2 + Math.random() * 7; push({ x: x + (Math.random() - .5) * 40, y: y + (Math.random() - .5) * 60, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, decay: .008 + Math.random() * .014, r: .7 + Math.random() * 2.4, heat: .5 + Math.random() * .5 }); } },
      // Fly particles in from the edges to target points (the logo), then hold them there.
      converge(points) { points.forEach(t => { const a = Math.random() * 6.283, d = Math.max(W, H) * (.55 + Math.random() * .4);
        push({ x: W / 2 + Math.cos(a) * d, y: H / 2 + Math.sin(a) * d, tx: t[0], ty: t[1], heat: t[2], mode: 1, decay: 0, r: .5 + Math.random() * 1.1, delay: Math.random() * 18 }); }); },
      release() { for (const p of P) if (p.mode === 1) { p.mode = 0; p.decay = .02 + Math.random() * .03; const a = Math.random() * 6.283; p.vx = Math.cos(a) * 2.2; p.vy = Math.sin(a) * 2.2 - 1.2; } },
      step(t) {
        for (let i = P.length - 1; i >= 0; i--) {
          const p = P[i];
          if (p.mode === 1) {
            if (p.delay > 0) { p.delay--; continue; }
            p.vx += (p.tx - p.x) * .045; p.vy += (p.ty - p.y) * .045; p.vx *= .8; p.vy *= .8;
            p.x += p.vx + Math.sin(t * .006 + p.seed) * .12; p.y += p.vy;
            continue;
          }
          p.vx += Math.sin(t * .002 + p.seed) * .03; p.vy -= .018; p.vx *= .985; p.vy *= .985;
          p.x += p.vx; p.y += p.vy; p.life -= p.decay;
          if (p.life <= 0 || p.y < -20) P.splice(i, 1);
        }
        draw();
        return P.length;
      },
    };
  }
  // Sample points inside the logo's flame shapes, mapped onto the screen box the logo will occupy.
  function logoPoints(svg, box, n) {
    const vb = (svg.getAttribute('viewBox') || '0 0 128 146').split(/\s+/).map(Number);
    const cw = 256, ch = Math.round(256 * vb[3] / vb[2]);
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const x = c.getContext('2d');
    const heats = [.25, .6, 1];
    const layers = [...svg.querySelectorAll('path.fl')].map(p => new Path2D(p.getAttribute('d')));
    const out = [];
    const s = Math.min(box.w / vb[2], box.h / vb[3]), ox = box.x + (box.w - vb[2] * s) / 2, oy = box.y + (box.h - vb[3] * s) / 2;
    // Weight towards the edges of each flame so the silhouette reads clearly.
    let guard = 0;
    const inside = (px, py) => { let h = -1; layers.forEach((L, i) => { if (x.isPointInPath(L, px, py)) h = heats[i] ?? 1; }); return h; };
    while (out.length < n && guard++ < n * 60) {
      const px = Math.random() * vb[2] + vb[0], py = Math.random() * vb[3] + vb[1];
      const h = inside(px, py);
      if (h < 0) continue;
      const e = 2.2, edge = inside(px + e, py) !== h || inside(px - e, py) !== h || inside(px, py + e) !== h || inside(px, py - e) !== h;
      if (!edge && Math.random() < .55) continue;
      out.push([ox + (px - vb[0]) * s, oy + (py - vb[1]) * s, h]);
    }
    return out;
  }

  /* ---------- 1 intro loader ---------- */
  const intro = document.getElementById('intro-loader');
  const introActive = !!(intro && intro.classList.contains('ex-intro') && !intro.hidden);
  const introDone = new Promise(resolve => {
    if (!introActive) return resolve();
    const num = intro.querySelector('.exi-num');
    const bar = intro.querySelector('.exi-bar i');
    const status = intro.querySelector('.exi-status');
    const embers = emberLayer(intro.querySelector('canvas'));
    const lines = [[0, 'Lighting the grill'], [26, 'Setting the tables'], [54, 'Printing the QR cards'], [82, 'Bringing guests back']];
    const MIN = 1750, t0 = performance.now();
    let loaded = document.readyState === 'complete';
    addEventListener('load', () => { loaded = true; }, { once: true });
    let shown = 0, phase = 0, raf = 0, finished = false, converged = false;

    let released = false, announced = false;
    // The page's own hero reveal starts on this event; firing it while the logo shows
    // lets that reveal finish behind the loader instead of flashing after it.
    const announce = () => { if (announced) return; announced = true; dispatchEvent(new Event('emberyx:intro-finished')); };
    const release = () => {
      // Hand over to the page as the shutters open, so the hero animates under them.
      if (released) return; released = true;
      doc.classList.remove('ex-intro-on');
      announce();
      resolve();
    };
    const finish = () => {
      if (finished) return; finished = true;
      cancelAnimationFrame(raf);
      intro.remove();
      release();
    };
    const exit = () => {
      if (phase >= 2) return; phase = 2;
      intro.classList.add('phase-exit');
      setTimeout(release, 60);
      setTimeout(finish, 1050);
    };
    const logo = () => {
      if (phase >= 1) return; phase = 1;
      num.textContent = '100'; bar.style.transform = 'scaleX(1)';
      intro.classList.add('phase-logo');
      announce();
      setTimeout(() => { embers.release(); embers.burst(embers.w / 2, embers.h * .44, 140); }, 420);
      setTimeout(exit, 1300);
    };
    const tick = now => {
      const tp = Math.min(1, (now - t0) / MIN);
      const target = (loaded ? ease.out(tp) : Math.min(ease.out(tp), .92)) * 100;
      shown += (target - shown) * .14;
      if (target >= 100 && shown > 99.4) shown = 100;
      if (phase === 0) {
        const v = Math.floor(shown);
        num.textContent = String(v);
        bar.style.transform = `scaleX(${shown / 100})`;
        for (let i = lines.length - 1; i >= 0; i--) if (v >= lines[i][0]) { if (status.textContent !== lines[i][1]) status.textContent = lines[i][1]; break; }
        if (!converged && shown >= 72) {
          converged = true;
          const W = embers.w, H = embers.h, w = Math.min(Math.max(120, W * .15), 190), h = w * 346 / 288;
          embers.converge(logoPoints(intro.querySelector('.exi-logo svg'), { x: W / 2 - w / 2, y: H / 2 - .62 * h, w, h }, innerWidth < 700 ? 420 : 760));
        }
        if (shown >= 100) logo();
      }
      embers.ambient(phase === 0 ? (Math.random() < .25 + shown / 160 ? 1 : 0) : 2);
      embers.step(now);
      if (!finished) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const skip = () => { if (phase < 1) logo(); else exit(); };
    addEventListener('pointerdown', skip, { once: true });
    addEventListener('keydown', skip, { once: true });
    setTimeout(() => { if (phase === 0) logo(); }, 4200);
    setTimeout(finish, 7000);
  });

  /* ---------- 2 smoke background (WebGL) ---------- */
  function startSmoke() {
    if (reduced) return;
    const c = document.createElement('canvas');
    c.id = 'ex-bg'; c.setAttribute('aria-hidden', 'true');
    document.body.prepend(c);
    const gl = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) { c.remove(); return; }
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;uniform vec2 R;uniform float T,S,L;uniform vec2 M;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
    void main(){vec2 uv=gl_FragCoord.xy/R;vec2 p=(gl_FragCoord.xy-.5*R)/R.y;p.y+=S;
      vec2 q=vec2(fbm(p*1.5+vec2(0.,T*.035)),fbm(p*1.5+vec2(5.2,1.3)-T*.028));
      float f=fbm(p*1.7+q*1.7+vec2(T*.018,-T*.045));
      float smoke=smoothstep(.32,.96,f);
      float wisp=smoothstep(.55,1.,fbm(p*3.4+q*2.2-vec2(0.,T*.06)));
      vec2 m=(uv-M)*vec2(R.x/R.y,1.);float ml=exp(-dot(m,m)*5.);
      float warm=exp(-uv.y*2.6);
      vec3 dark=vec3(.052,.044,.042)+vec3(.15,.125,.11)*smoke*.6+vec3(.18,.16,.15)*wisp*.12
        +vec3(.62,.2,.05)*(warm*.16+ml*.2)*(.35+smoke);
      vec3 light=vec3(.957,.951,.936)-vec3(.05,.06,.07)*smoke*.7-vec3(.03)*wisp+vec3(.95,.45,.18)*(ml*.07+warm*.03);
      vec3 col=mix(dark,light,L);
      float v=smoothstep(1.25,.35,length((uv-.5)*vec2(1.1,1.)));col*=mix(1.,.72+.28*v,1.-L);
      col+=(h(gl_FragCoord.xy+T)-.5)*.018;
      gl_FragColor=vec4(col,1.);}`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
    const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) { c.remove(); return; }
    const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k);
    const uR = U('R'), uT = U('T'), uS = U('S'), uL = U('L'), uM = U('M');
    const scale = innerWidth < 700 ? .35 : .5;
    const resize = () => { c.width = Math.max(2, innerWidth * scale | 0); c.height = Math.max(2, innerHeight * scale | 0); gl.viewport(0, 0, c.width, c.height); };
    resize(); addEventListener('resize', resize);
    const mouse = { x: .7, y: .6, tx: .7, ty: .6 };
    addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth; mouse.ty = 1 - e.clientY / innerHeight; }, { passive: true });
    const isLight = () => {
      const t = doc.dataset.theme;
      if (t === 'light') return 1; if (t === 'dark') return 0;
      return matchMedia('(prefers-color-scheme: light)').matches ? 1 : 0;
    };
    let light = isLight(), lightNow = light, paused = false, visible = true, last = 0;
    new MutationObserver(() => { light = isLight(); }).observe(doc, { attributes: true, attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) loop(performance.now()); });
    document.addEventListener('click', e => { if (e.target.closest('[data-motion-toggle]')) { paused = !paused; if (!paused) loop(performance.now()); } });
    const t0 = performance.now();
    function loop(now) {
      if (paused || !visible) return;
      requestAnimationFrame(loop);
      if (now - last < 28) return; last = now;
      mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
      lightNow += (light - lightNow) * .08;
      gl.uniform2f(uR, c.width, c.height); gl.uniform1f(uT, (now - t0) / 1000);
      gl.uniform1f(uS, scrollY / innerHeight * .18); gl.uniform1f(uL, lightNow); gl.uniform2f(uM, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    doc.classList.add('ex-has-bg');
    requestAnimationFrame(t => { loop(t); c.classList.add('on'); });
  }

  /* ---------- 3 fire page wipe ---------- */
  let wipeCanvas = null;
  function wipe(mode, dur) {
    return new Promise(done => {
      if (!wipeCanvas) { wipeCanvas = document.createElement('canvas'); wipeCanvas.id = 'ex-wipe'; wipeCanvas.setAttribute('aria-hidden', 'true'); document.body.append(wipeCanvas); }
      const c = wipeCanvas, ctx = c.getContext('2d');
      const dpr = Math.min(devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const embers = [];
      const t0 = performance.now(), A = Math.min(46, H * .06);
      const edgeAt = (x, k, t) => Math.sin(x * .011 + t * .006) * A * .55 + Math.sin(x * .023 - t * .009 + 1.7) * A * .3 + Math.sin(x * .047 + t * .013) * A * .15;
      const frame = now => {
        const t = now - t0, k = Math.min(1, t / dur), e = ease.inOut(k);
        const base = mode === 'in' ? H + A * 2 - e * (H + A * 4) : H + A * 2 - e * (H + A * 4);
        ctx.clearRect(0, 0, W, H);
        ctx.beginPath();
        if (mode === 'in') { ctx.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, base + edgeAt(x, k, t)); ctx.lineTo(W, H); }
        else { ctx.moveTo(0, 0); for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, base + edgeAt(x, k, t)); ctx.lineTo(W, 0); }
        ctx.closePath();
        ctx.fillStyle = '#0d0b0a'; ctx.fill();
        ctx.save();
        ctx.beginPath();
        for (let x = 0; x <= W + 12; x += 12) { const y = base + edgeAt(x, k, t); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.lineWidth = 3; ctx.strokeStyle = '#F6B73C'; ctx.shadowColor = '#E8722A'; ctx.shadowBlur = 26; ctx.stroke();
        ctx.lineWidth = 9; ctx.globalAlpha = .35; ctx.strokeStyle = '#B3341A'; ctx.stroke();
        ctx.restore();
        if (Math.random() < .9) for (let i = 0; i < 3; i++) { const x = Math.random() * W; embers.push({ x, y: base + edgeAt(x, k, t), vy: -(1 + Math.random() * 3), vx: (Math.random() - .5), l: 1 }); }
        ctx.globalCompositeOperation = 'lighter';
        for (let i = embers.length - 1; i >= 0; i--) { const p = embers[i]; p.x += p.vx; p.y += p.vy; p.l -= .03; if (p.l <= 0) { embers.splice(i, 1); continue; } ctx.fillStyle = `rgba(255,${150 + 80 * p.l | 0},70,${p.l})`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * p.l + .4, 0, 6.283); ctx.fill(); }
        ctx.globalCompositeOperation = 'source-over';
        if (k < 1) requestAnimationFrame(frame);
        else { if (mode === 'in') { ctx.fillStyle = '#0d0b0a'; ctx.fillRect(0, 0, W, H); } else ctx.clearRect(0, 0, W, H); done(); }
      };
      requestAnimationFrame(frame);
    });
  }
  function navigable(a, e) {
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (a.target && a.target !== '_self') return false;
    if (a.hasAttribute('download') || a.dataset.noWipe !== undefined) return false;
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || /^(mailto|tel|sms|javascript):/i.test(href)) return false;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin) return false;
    if (u.pathname === location.pathname && u.search === location.search) return false;
    if (/\.(pdf|zip|png|jpe?g|webp|svg|mp4)$/i.test(u.pathname)) return false;
    return true;
  }
  function setupWipe() {
    if (reduced) { doc.classList.remove('ex-arrive'); store.del('ex-wipe'); return; }
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!navigable(a, e)) return;
      e.preventDefault();
      const go = () => { location.href = a.href; };
      store.set('ex-wipe', '1');
      const guard = setTimeout(go, 1100);
      wipe('in', 560).then(() => { clearTimeout(guard); go(); });
    });
    addEventListener('pageshow', ev => { if (ev.persisted && wipeCanvas) { wipeCanvas.remove(); wipeCanvas = null; } });
  }
  function arrive() {
    if (!doc.classList.contains('ex-arrive')) return Promise.resolve();
    store.del('ex-wipe');
    const cover = document.getElementById('ex-cover');
    const p = wipe('out', 680);
    // The canvas now paints the cover, so the CSS cover can go on the next frame.
    requestAnimationFrame(() => requestAnimationFrame(() => { if (cover) cover.remove(); }));
    return p.finally(() => {
      doc.classList.remove('ex-arrive');
      if (wipeCanvas) { wipeCanvas.remove(); wipeCanvas = null; }
    });
  }

  /* ---------- 4 headline glitch ---------- */
  function glitchHeadline() {
    if (reduced) return;
    const h = document.querySelector('main h1');
    if (!h) return;
    const lines = h.querySelectorAll('[data-hero-line]');
    h.dataset.text = lines.length ? [...lines].map(l => l.textContent.trim()).join('\n') : h.textContent.replace(/\s+/g, ' ').trim();
    h.classList.add('ex-glitch');
    requestAnimationFrame(() => h.classList.add('go'));
  }

  /* ---------- 5 heading word reveals ---------- */
  function splitHeadings() {
    if (reduced || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('ex-in'); io.unobserve(en.target); } }), { threshold: .25, rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('main h2').forEach(h => {
      if (h.closest('.phone, details, summary, .exi-stage')) return;
      if ([...h.childNodes].some(n => n.nodeType === 1 && n.tagName !== 'BR')) return;
      const r = h.getBoundingClientRect();
      if (r.top < innerHeight * .9 && r.bottom > 0) return;
      const label = h.textContent.trim();
      let i = 0;
      const frag = document.createDocumentFragment();
      h.childNodes.forEach(n => {
        if (n.nodeType === 1) { frag.append(n.cloneNode()); return; }
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(' '); return; }
          const o = document.createElement('span'); o.className = 'exw'; o.setAttribute('aria-hidden', 'true');
          const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i++);
          o.append(s); frag.append(o);
        });
      });
      h.replaceChildren(frag);
      h.setAttribute('aria-label', label);
      h.classList.add('ex-split');
      io.observe(h);
    });
  }

  /* ---------- 6 spotlight surfaces ---------- */
  function spotlight() {
    if (!finePointer) return;
    document.querySelectorAll('.surface, .plan').forEach(el => {
      el.classList.add('ex-spot');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    });
  }

  /* ---------- boot ---------- */
  const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : fn();
  ready(() => {
    setupWipe();
    splitHeadings();
    spotlight();
    const arrival = introActive ? Promise.resolve() : arrive();
    Promise.all([introDone, arrival]).then(() => setTimeout(glitchHeadline, introActive ? 90 : 120));
    const startBg = () => ('requestIdleCallback' in window ? requestIdleCallback(startSmoke, { timeout: 1200 }) : setTimeout(startSmoke, 400));
    introActive ? introDone.then(startBg) : startBg();
  });
})();

/* Emberyx FX 3D layer: hero shader flame, phone depth, molten break-even number,
   card tilt, ember cursor, final-call embers. Plain script, defer. */
(() => {
  'use strict';
  const doc = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lowPower = (navigator.hardwareConcurrency || 8) < 4 || (navigator.connection && navigator.connection.saveData);
  const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : fn();

  function program(gl, vs, fs) {
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
    const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }

  /* ---------- hero: shader flame that leans to the cursor and lifts away on scroll ---------- */
  function heroFlame() {
    const hero = document.querySelector('.home-hero');
    if (!hero) return;
    const old = hero.querySelector('#embers');
    if (reduced || lowPower) { old && old.classList.add('ex-still'); return; }
    const wrap = document.createElement('div');
    wrap.className = 'ex-hero3d'; wrap.setAttribute('aria-hidden', 'true');
    const c = document.createElement('canvas'); wrap.append(c);
    hero.insertBefore(wrap, hero.querySelector('.hero-copy'));
    const gl = c.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) { wrap.remove(); old && old.classList.add('ex-still'); return; }
    const pr = program(gl, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', `
      precision highp float;uniform vec2 R;uniform float T,LEAN,HOT,LIFT;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+vec2(1.3,7.1);a*=.5;}return s;}
      void main(){
        vec2 p=(gl_FragCoord.xy-vec2(.5*R.x,.1*R.y))/R.y;
        float y=max(p.y,0.);
        p.x-=LEAN*y*y*.22;
        float rise=T*1.25;
        float n1=fbm(vec2(p.x*3.2,p.y*2.6-rise*1.6));
        float n2=fbm(vec2(p.x*7.,p.y*5.5-rise*2.6)+n1);
        float yy=y/(.78+LIFT*.5);
        p.x+=(n1-.5)*.3*yy+(n2-.5)*.08;
        float w=.30*pow(max(1.-yy*.92,0.),.75)*(.62+.38*smoothstep(0.,.22,yy));
        float I=1.-abs(p.x)/max(w,.001);
        I-=pow(yy,1.35)*.72;
        I+=(n2-.5)*.55*yy+(n1-.5)*.25;
        I*=smoothstep(-.04,.05,p.y);
        I*=1.-LIFT*.75;
        float a=smoothstep(0.,.32,I);
        vec3 deep=vec3(.48,.09,.03),red=vec3(.82,.22,.06),org=vec3(.98,.52,.16),gold=vec3(1.,.78,.4),white=vec3(1.,.95,.82);
        vec3 col=mix(deep,red,smoothstep(0.,.22,I));
        col=mix(col,org,smoothstep(.2,.48,I));
        col=mix(col,gold,smoothstep(.45,.72,I));
        col=mix(col,white,smoothstep(.72,1.05,I));
        col*=a;
        float d=length((p-vec2(0.,.2))*vec2(1.,.62));
        float bloom=exp(-d*d*9.)*(.34+.22*HOT)*(1.-LIFT*.7);
        col+=vec3(.95,.36,.08)*bloom*.6;a=max(a,bloom*.45);
        vec2 g=vec2(p.x*10.,p.y*7.-T*2.4);vec2 id=floor(g);vec2 f=fract(g)-.5;
        float r=h(id);float spark=step(.955-LIFT*.15,r)*exp(-dot(f,f)*70.)*smoothstep(.25,.7,p.y)*(1.-smoothstep(.12,.45,abs(p.x)));
        col+=vec3(1.,.66,.3)*spark*(.6+.4*sin(T*9.+r*40.));a=max(a,spark);
        float flick=.93+.07*sin(T*13.)+.05*n(vec2(T*6.,2.));
        col*=flick*(1.+HOT*.3);
        gl_FragColor=vec4(col,clamp(a,0.,1.));}`);
    if (!pr) { wrap.remove(); old && old.classList.add('ex-still'); return; }
    old && old.classList.add('ex-replaced');
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k);
    const uR = U('R'), uT = U('T'), uL = U('LEAN'), uH = U('HOT'), uLi = U('LIFT');
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const size = () => { c.width = c.clientWidth * dpr * .75 | 0; c.height = c.clientHeight * dpr * .75 | 0; gl.viewport(0, 0, c.width, c.height); };
    size(); addEventListener('resize', size);
    let lean = 0, leanT = 0, hot = 0, hotT = 0, onScreen = true, visible = true;
    addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .55;
      leanT = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width * .9)));
      hotT = Math.max(0, 1 - Math.hypot(e.clientX - cx, e.clientY - cy) / (r.width * .9));
    }, { passive: true });
    new IntersectionObserver(es => { onScreen = es[0].isIntersecting; if (onScreen) loop(performance.now()); }).observe(hero);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) loop(performance.now()); });
    const t0 = performance.now();
    let last = 0;
    function loop(now) {
      if (!onScreen || !visible) return;
      requestAnimationFrame(loop);
      if (now - last < 15) return; last = now;
      lean += (leanT - lean) * .06; hot += (hotT - hot) * .08;
      const lift = Math.max(0, Math.min(1, scrollY / (hero.offsetHeight * .85)));
      gl.uniform2f(uR, c.width, c.height); gl.uniform1f(uT, (now - t0) / 1000);
      gl.uniform1f(uL, lean); gl.uniform1f(uH, hot); gl.uniform1f(uLi, lift);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(t => { loop(t); wrap.classList.add('on'); });
  }

  /* ---------- final call: embers drifting up behind the text ---------- */
  function finalEmbers() {
    const band = document.querySelector('.final-call');
    if (!band || reduced) return;
    const c = document.createElement('canvas'); c.className = 'ex-band-embers'; c.setAttribute('aria-hidden', 'true');
    band.prepend(c);
    const ctx = c.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    let W, H; const P = [];
    const size = () => { W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    let on = false;
    new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) { band.classList.add('ex-lit'); loop(); } }, { threshold: .2 }).observe(band);
    function loop() {
      if (!on) return; requestAnimationFrame(loop);
      if (P.length < 70 && Math.random() < .5) P.push({ x: Math.random() * W, y: H + 6, v: .3 + Math.random() * .9, r: .6 + Math.random() * 1.8, s: Math.random() * 9, l: 1 });
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.y -= p.v; p.x += Math.sin(p.y * .02 + p.s) * .35; p.l = Math.min(1, (p.y / H) * 1.6);
        if (p.y < -6) { P.splice(i, 1); continue; }
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5); g.addColorStop(0, `rgba(255,214,150,${.85 * p.l})`); g.addColorStop(1, 'rgba(232,114,42,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 6.283); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* ---------- cards: subtle 3D tilt toward the cursor ---------- */
  function tilt() {
    if (!fine || reduced) return;
    document.querySelectorAll('.feature.surface, .plan, .trust-row').forEach(el => {
      el.classList.add('ex-tilt');
      let raf = 0;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { el.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg'); el.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); });
      }, { passive: true });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- ember cursor ---------- */
  function cursor() {
    if (!fine || reduced) return;
    const dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'ex-cur-dot'; ring.className = 'ex-cur-ring';
    dot.setAttribute('aria-hidden', 'true'); ring.setAttribute('aria-hidden', 'true');
    document.body.append(ring, dot);
    let x = -100, y = -100, rx = x, ry = y, shown = false;
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      if (!shown) { shown = true; rx = x; ry = y; doc.classList.add('ex-cursor'); }
      const hit = e.target.closest && e.target.closest('a, button, summary, select, input, textarea, label, [role=button]');
      ring.classList.toggle('big', !!hit);
      ring.classList.toggle('text', !!(e.target.closest && e.target.closest('input, textarea')));
    }, { passive: true });
    document.addEventListener('pointerleave', () => { doc.classList.remove('ex-cursor'); shown = false; });
    addEventListener('pointerdown', () => ring.classList.add('down'));
    addEventListener('pointerup', () => ring.classList.remove('down'));
    (function loop() {
      requestAnimationFrame(loop);
      rx += (x - rx) * .18; ry += (y - ry) * .18;
      dot.style.transform = `translate3d(${x}px,${y}px,0)`;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    })();
  }

  /* ---------- break-even number fills with molten fire once in view ---------- */
  function molten() {
    const n = document.querySelector('.display-number');
    if (!n) return;
    n.classList.add('ex-molten');
    if (reduced) { n.classList.add('ex-in'); return; }
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { n.classList.add('ex-in'); io.disconnect(); } }, { threshold: .4 }).observe(n);
  }

  ready(() => {
    molten(); tilt(); cursor(); finalEmbers();
    const go = () => ('requestIdleCallback' in window ? requestIdleCallback(heroFlame, { timeout: 900 }) : setTimeout(heroFlame, 300));
    const intro = document.getElementById('intro-loader');
    if (intro && !intro.hidden && intro.isConnected) addEventListener('emberyx:intro-finished', go, { once: true }); else go();
  });
})();

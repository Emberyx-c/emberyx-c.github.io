async function e(e){let t=e.getContext(`webgl2`,{alpha:!0,depth:!1,stencil:!1,antialias:!1,premultipliedAlpha:!1,powerPreference:`low-power`,failIfMajorPerformanceCaveat:!0});if(!t)return;let n=t.createProgram();if(!n)return;for(let[e,r]of[[t.VERTEX_SHADER,`#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`],[t.FRAGMENT_SHADER,`#version 300 es
precision mediump float;
in vec2 uv;
uniform sampler2D noiseField;
uniform vec2 cursor;
uniform vec3 phase;
uniform vec3 base;
uniform vec3 brand;
uniform vec3 violet;
uniform vec3 coral;
uniform float amplitude;
out vec4 colour;

float fbm(vec2 p) {
  return .55 * texture(noiseField, p / 16.0).r
       + .29 * texture(noiseField, p / 7.8 + .27).r
       + .16 * texture(noiseField, p / 3.85 + .55).r;
}

void main() {
  vec2 p = uv * vec2(2.6, 1.9) + vec2(phase.z * .16, 0.0) - cursor * .30;
  vec2 warp = vec2(fbm(p + phase.xy), fbm(p + vec2(7.1, 2.8) - phase.yx));
  float folds = fbm(p + (warp - .5) * 2.5);
  float light = smoothstep(.28, .82, folds);
  float mixLight = smoothstep(.31, .70, warp.x);
  vec3 hue = mix(brand, violet, mixLight * .61);
  hue = mix(hue, coral, smoothstep(.34, .72, warp.y) * .45);
  vec3 lit = mix(base, hue, light * amplitude);
  colour = vec4(lit, .43);
}`]]){let i=t.createShader(e);if(!i)return;t.shaderSource(i,r),t.compileShader(i),t.attachShader(n,i),t.deleteShader(i)}t.linkProgram(n);let r=t.getExtension(`KHR_parallel_shader_compile`);if(r)for(;!t.isContextLost()&&!t.getProgramParameter(n,r.COMPLETION_STATUS_KHR);)await new Promise(e=>requestAnimationFrame(()=>e()));if(t.isContextLost()||!t.getProgramParameter(n,t.LINK_STATUS)){t.deleteProgram(n);return}t.useProgram(n);let i=t.createTexture();if(!i){t.deleteProgram(n);return}let a=new Uint8Array(4096),o=31645;for(let e=0;e<a.length;e++)o=Math.imul(o,1664525)+0x3c6ef35f>>>0,a[e]=o>>>24;t.bindTexture(t.TEXTURE_2D,i),t.texImage2D(t.TEXTURE_2D,0,t.R8,64,64,0,t.RED,t.UNSIGNED_BYTE,a),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR);let s=t.getUniformLocation(n,`cursor`),c=t.getUniformLocation(n,`phase`),l=t.getUniformLocation(n,`base`),u=t.getUniformLocation(n,`amplitude`),d=document.documentElement,f=matchMedia(`(prefers-color-scheme: dark)`),p=matchMedia(`(max-width: 790px), (pointer: coarse)`),m=t.getExtension(`EXT_disjoint_timer_query_webgl2`),h=new AbortController,g=h.signal,_=0,v=0,y=0,b=0,x=!0,S=0,C=0,w=0,T=!0,E=!1,D=null,O=0,k=0,A=1,j=0;function M(){let e=getComputedStyle(d),r=e.backgroundColor.match(/[\d.]+/g)??[`15`,`15`,`16`],i=Number(r[0])>128;t.uniform3f(l,...r.slice(0,3).map(e=>Number(e)/255)),t.uniform1f(u,i?.06:.1);for(let r of[`brand`,`violet`,`coral`]){let i=parseInt(e.getPropertyValue(`--glow-`+r).trim().slice(1),16);t.uniform3f(t.getUniformLocation(n,r),(i>>16)/255,(i>>8&255)/255,(i&255)/255)}x=!1}function N(){let n=54e3*A,r=Math.min(1.25,devicePixelRatio,Math.sqrt(n/(innerWidth*innerHeight)));e.width=Math.max(2,Math.round(innerWidth*r)),e.height=Math.max(2,Math.round(innerHeight*r)),t.viewport(0,0,e.width,e.height),x=!0}function P(){return T&&!E&&!p.matches&&!document.hidden&&!d.hasAttribute(`data-background-paused`)}function F(){let t=P();x&&t&&M();let n=t;e.hidden=!n,n?S||=requestAnimationFrame(L):(cancelAnimationFrame(S),S=0,C=0)}function I(){x=!0,S||F()}function L(e){if(S=0,!P()){F();return}if(x&&M(),e-C<j){S=requestAnimationFrame(L);return}if(m&&D&&t.getQueryParameter(D,t.QUERY_RESULT_AVAILABLE)&&(t.getParameter(m.GPU_DISJOINT_EXT)||(k=Number(t.getQueryParameter(D,t.QUERY_RESULT))>15e5?k+1:Math.max(0,k-1)),t.deleteQuery(D),D=null,k>=2)){if(A<.43){E=!0,F();return}k=0,A*=.66,j=24,N()}w+=C?Math.min(40,e-C)*.001:0,C=e,y+=(_-y)*.045,b+=(v-b)*.045,t.uniform2f(s,y,b),t.uniform3f(c,Math.sin(w*.17)*.82,Math.cos(w*.14)*.69,Math.log1p(scrollY*.0016));let n=m&&!D&&++O%12==0?t.createQuery():null;n&&(D=n,t.beginQuery(m.TIME_ELAPSED_EXT,n)),t.drawArrays(t.TRIANGLES,0,3),n&&t.endQuery(m.TIME_ELAPSED_EXT),S=requestAnimationFrame(L)}let R=e=>{e.pointerType!==`touch`&&(_=e.clientX/innerWidth-.5,v=.5-e.clientY/innerHeight)},z=new MutationObserver(I);z.observe(d,{attributes:!0,attributeFilter:[`data-theme`]}),addEventListener(`resize`,()=>{N(),I()},{passive:!0,signal:g}),addEventListener(`pointermove`,R,{passive:!0,signal:g}),addEventListener(`emberyx:background`,F,{signal:g}),document.addEventListener(`visibilitychange`,F,{signal:g}),f.addEventListener(`change`,I,{signal:g}),p.addEventListener(`change`,F,{signal:g}),e.addEventListener(`webglcontextlost`,()=>{E=!0,F()},{once:!0,signal:g}),addEventListener(`pagehide`,e=>{T=!1,F(),e.persisted||(z.disconnect(),h.abort(),D&&t.deleteQuery(D),t.deleteTexture(i),t.deleteProgram(n))},{signal:g}),addEventListener(`pageshow`,()=>{T=!0,I()},{signal:g}),N(),F()}export{e as mountFirelight};
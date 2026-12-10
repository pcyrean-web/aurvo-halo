/**
 * Hero arka planı: tek bir tam ekran üçgende çalışan küçük bir WebGL parça gölgelendiricisi.
 * Three.js yerine ham WebGL: ~3 KB, ek bağımlılık yok. WebGL yoksa CSS degradesi görünür kalır.
 * Ekran dışında, sekme gizliyken veya kullanıcı durdurduğunda döngü durur; yavaş cihazda çözünürlük düşer.
 */
import { currentTheme } from "./theme";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec3 c;uniform float k;
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  float a=0.;
  for(int i=0;i<6;i++){
    float f=float(i);
    float y=.5+f*.028+.13*sin(uv.x*2.6+t*.32+f*.8)*cos(uv.x*1.15-t*.21+f*1.7);
    float d=abs(uv.y-y);
    a+=exp(-d*d*7000.)*.5+exp(-d*d*260.)*.07;
  }
  a=clamp(a*smoothstep(0.,.35,uv.x),0.,1.)*k;
  gl_FragColor=vec4(c*a,a);
}`;

const COLORS = { dark: [0.5, 0.72, 0.22], light: [0.3, 0.5, 0.14] } as const;

export function initHeroGL(motion: boolean): void {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-hero-gl]");
  const toggle = document.querySelector<HTMLButtonElement>("[data-gl-toggle]");
  const label = document.querySelector<HTMLElement>("[data-gl-label]");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) { if (toggle) toggle.hidden = true; return; }

  const sh = (type: number, src: string): WebGLShader | null => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs) { if (toggle) toggle.hidden = true; return; }
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (toggle) toggle.hidden = true; return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(prog, "r"), uT = gl.getUniformLocation(prog, "t"), uC = gl.getUniformLocation(prog, "c"), uK = gl.getUniformLocation(prog, "k");

  let scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.6;
  const resize = (): void => {
    const w = Math.max(1, Math.round(canvas.clientWidth * scale)), h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uR, w, h);
  };
  const setColor = (): void => {
    const t = currentTheme();
    const c = COLORS[t];
    gl.uniform3f(uC, c[0], c[1], c[2]);
    gl.uniform1f(uK, t === "dark" ? 0.36 : 0.4); // üst sınır: metin arkasındaki en kötü kare için bkz. contrast.mjs
  };
  const draw = (time: number): void => { gl.uniform1f(uT, time); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  resize(); setColor();
  window.addEventListener("resize", () => { resize(); if (!running) draw(frozenAt); }, { passive: true });
  window.addEventListener("themechange", () => { setColor(); if (!running) draw(frozenAt); });

  let running = false, userPaused = !motion, visible = true, raf = 0, last = 0, elapsed = 8, frozenAt = 8;
  let samples = 0, sum = 0;
  const loop = (now: number): void => {
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    elapsed += Math.min(dt, 0.1);
    if (samples < 90 && dt > 0) {
      samples++; sum += dt;
      if (samples === 90 && sum / 90 > 1 / 40 && scale > 0.35) { scale = 0.35; resize(); } // yavaş cihaz: çözünürlüğü düşür
    }
    draw(elapsed);
    raf = requestAnimationFrame(loop);
  };
  const update = (): void => {
    const should = !userPaused && visible && !document.hidden;
    if (should && !running) { running = true; last = 0; raf = requestAnimationFrame(loop); }
    else if (!should && running) { running = false; cancelAnimationFrame(raf); frozenAt = elapsed; }
  };
  new IntersectionObserver((e) => { visible = e[0]?.isIntersecting ?? true; update(); }).observe(canvas);
  document.addEventListener("visibilitychange", update);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); running = false; cancelAnimationFrame(raf); if (toggle) toggle.hidden = true; });

  if (!motion) { if (toggle) toggle.hidden = true; draw(frozenAt); return; }
  // Düğme yalnızca döngü gerçekten çalışabildiğinde görünür (işlevsiz düğme penceresi olmasın).
  if (toggle) toggle.hidden = false;
  toggle?.addEventListener("click", () => {
    userPaused = !userPaused;
    toggle.setAttribute("aria-pressed", String(userPaused));
    if (label) label.textContent = userPaused ? "Arka plan hareketini başlat" : "Arka plan hareketini durdur";
    if (userPaused) draw(elapsed);
    update();
  });
  update();
}

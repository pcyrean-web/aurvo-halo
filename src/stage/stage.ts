import {
  CanvasTexture, Color, DirectionalLight, EquirectangularReflectionMapping, Fog, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping,
  OrthographicCamera, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, ShaderMaterial, SpotLight, SRGBColorSpace,
  Vector3, WebGLRenderTarget, WebGLRenderer, type Texture,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { HorizontalBlurShader } from "three/addons/shaders/HorizontalBlurShader.js";
import { VerticalBlurShader } from "three/addons/shaders/VerticalBlurShader.js";
import type { Shot } from "../lib/shots";
import type { Car } from "./car";

export interface StageTheme { dark: boolean; bg: string }

/** Tek, kalıcı WebGL sahnesi: kamera, ışık, zemin gölgesi ve hikâye yolu. Render talep üzerine yapılır. */
export class Stage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(30, 1, 0.1, 200);
  car: Car | null = null;
  private readonly key = new DirectionalLight("#ffffff", 1.6);
  private readonly beams: SpotLight[] = [];
  private shadow: Mesh<PlaneGeometry, MeshBasicMaterial> | null = null;
  private shadowRT: WebGLRenderTarget | null = null;
  private readonly road: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly fog: Fog;
  private dark = true;
  private bg = new Color("#101513");
  private readonly nightColor = new Color("#070a10");
  private readonly target = new Vector3();
  width = 1; height = 1;

  constructor(readonly canvas: HTMLCanvasElement, maxDpr: number) {
    // MSAA her zaman açık (yüksek DPR'li telefonlarda da): v4'te DPR ≥ 2'de kapalıydı → tırtıklı siluet.
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    // Geçici ortam: stüdyo HDRI gelene kadar RoomEnvironment.
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environmentRotation.y = 2.4;

    this.key.position.set(-4, 8, 5);
    this.scene.add(this.key);
    for (const x of [-0.62, 0.62]) {
      const s = new SpotLight("#eef3ff", 0, 26, 0.48, 0.55, 1.4);
      s.position.set(x, 0.72, 2.2);
      s.target.position.set(x * 1.6, 0, 12);
      this.scene.add(s, s.target);
      this.beams.push(s);
    }


    const roadTex = roadTexture();
    roadTex.wrapS = roadTex.wrapT = RepeatWrapping;
    roadTex.repeat.set(1, 140 / 32);
    roadTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.road = new Mesh(new PlaneGeometry(13, 140), new MeshStandardMaterial({ map: roadTex, roughness: 0.82, metalness: 0, transparent: true, opacity: 0, depthWrite: false }));
    this.road.rotation.x = -Math.PI / 2;
    this.road.position.set(1.9, 0, 0); // araç sağ şeritte
    this.scene.add(this.road);
    this.fog = new Fog(this.bg, 9, 46);
    this.scene.fog = this.fog;
  }

  setCar(car: Car): void {
    this.car = car;
    this.scene.add(car.root);
    this.bakeContactShadow(car);
  }

  /** Stüdyo HDRI'sini (eşdikdörtgen) PMREM ortamına çevirir. */
  setEnvironment(hdr: Texture): void {
    hdr.mapping = EquirectangularReflectionMapping;
    const pmrem = new PMREMGenerator(this.renderer);
    const prev = this.scene.environment;
    this.scene.environment = pmrem.fromEquirectangular(hdr).texture;
    prev?.dispose(); hdr.dispose(); pmrem.dispose();
  }

  /**
   * Temas gölgesi: araç alttan ortografik kamerayla bir kez derinlik olarak çizilir, iki geçişte bulanıklaştırılır.
   * Araç gövdesi değişmediği için (kapı yok) tek seferlik hesap yeterlidir; düzlem araca bağlıdır.
   */
  private bakeContactShadow(car: Car): void {
    const W = car.width + 1.1, L = car.length + 1.2, H = 1.6, RES = 512;
    const rt = new WebGLRenderTarget(RES, RES), blur = new WebGLRenderTarget(RES, RES);
    rt.texture.generateMipmaps = blur.texture.generateMipmaps = false;
    const cam = new OrthographicCamera(-W / 2, W / 2, L / 2, -L / 2, 0, H);
    cam.rotation.x = Math.PI / 2; // aşağıdan yukarı bakar
    cam.position.set(0, 0, 0);
    const depth = new ShaderMaterial({
      vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "void main(){ float a = pow(1.0 - gl_FragCoord.z, 2.2) * 1.15; gl_FragColor = vec4(0.0, 0.0, 0.0, clamp(a, 0.0, 1.0)); }",
      transparent: false,
    });
    const r = this.renderer;
    const tmp = new Scene();
    const parent = car.root.parent;
    tmp.add(car.root);
    const prevPos = car.root.position.clone(), prevRot = car.root.rotation.y;
    car.root.position.set(0, 0, 0); car.root.rotation.y = 0;
    tmp.overrideMaterial = depth;
    const prevClear = r.getClearAlpha();
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(rt); r.clear(); r.render(tmp, cam);
    const hm = new ShaderMaterial(HorizontalBlurShader), vm = new ShaderMaterial(VerticalBlurShader);
    const h = new FullScreenQuad(hm), v = new FullScreenQuad(vm);
    for (let i = 0; i < 3; i++) {
      const amt = (i + 1) * 1.6;
      setU(hm, "tDiffuse", rt.texture); setU(hm, "h", amt / RES);
      r.setRenderTarget(blur); h.render(r);
      setU(vm, "tDiffuse", blur.texture); setU(vm, "v", amt / RES);
      r.setRenderTarget(rt); v.render(r);
    }
    r.setRenderTarget(null);
    r.setClearColor(0x000000, prevClear);
    h.dispose(); v.dispose(); hm.dispose(); vm.dispose(); depth.dispose(); blur.dispose();
    tmp.overrideMaterial = null;
    car.root.position.copy(prevPos); car.root.rotation.y = prevRot;
    (parent ?? this.scene).add(car.root);

    const plane = new Mesh(new PlaneGeometry(W, L), new MeshBasicMaterial({ map: rt.texture, transparent: true, depthWrite: false, toneMapped: false, opacity: 1 }));
    plane.rotation.x = -Math.PI / 2;
    plane.scale.y = -1; // alttan bakış ayna görüntüsü verir
    plane.position.y = 0.003;
    plane.renderOrder = 1;
    car.anchor.add(plane);
    this.shadow = plane; this.shadowRT = rt;
  }

  setTheme(t: StageTheme): void { this.dark = t.dark; this.bg.set(t.bg); this.nightColor.set(t.dark ? "#06090e" : "#1b2230"); this.fog.color.copy(this.bg); }

  setDpr(dpr: number): void { this.renderer.setPixelRatio(dpr); this.resize(this.width, this.height); }

  resize(w: number, h: number): void {
    this.width = w; this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Çekimi sahneye uygular. pointer: −1..1 imleç konumu (CTA ışığı için). */
  apply(s: Shot, yawOffset: number, pointer: { x: number; y: number }, flash: number): void {
    const c = this.car;
    const night = s.night;
    this.fog.color.lerpColors(this.bg, this.nightColor, night * 0.9);
    this.scene.environmentIntensity = (this.dark ? 0.95 : 1.15) * (1 - night * 0.82);
    this.key.intensity = (this.dark ? 0.9 : 1.2) * (1 - night * 0.85);
    this.key.position.set(-4 + pointer.x * 6, 8 - pointer.y * 2, 5);
    const head = Math.min(1, s.head + flash);
    for (const b of this.beams) b.intensity = head * (8 + night * 30);
    if (this.shadow) this.shadow.material.opacity = this.dark ? 0.95 : 0.7;
    this.road.material.opacity = s.road;
    this.road.visible = s.road > 0.001;
    this.road.material.map?.offset.set(0, -s.odo / 32);
    if (c) {
      c.root.position.set(s.carX, 0, s.carZ);
      c.root.rotation.y = s.carYaw + yawOffset;
      c.setWelcome(s.welcome);
      c.setLights(head, Math.max(head * 0.6, night));
      c.setWheelAngle(s.odo / 0.36);
    }
    for (const b of this.beams) { b.position.z = s.carZ + 2.2; b.target.position.z = s.carZ + 12; }

    this.target.set(s.tx, s.ty, s.tz);
    const cam = this.camera;
    cam.fov = s.fov;
    cam.position.set(
      this.target.x + s.dist * Math.cos(s.el) * Math.sin(s.az),
      this.target.y + s.dist * Math.sin(s.el),
      this.target.z + s.dist * Math.cos(s.el) * Math.cos(s.az),
    );
    cam.lookAt(this.target);
    // Sis kameraya göre ölçeklenir: dar ekranda kamera uzaklaşsa da araç soluklaşmaz.
    this.fog.near = s.dist * 0.85 + 2;
    this.fog.far = s.dist * 2.2 + 30;
    const W = this.width, H = this.height;
    cam.setViewOffset(W, H, -s.ox * W, -s.oy * H, W, H);
    cam.updateProjectionMatrix();
  }

  render(): void { this.renderer.render(this.scene, this.camera); }

  dispose(): void { this.car?.dispose(); this.shadowRT?.dispose(); this.renderer.dispose(); }
}

function roadTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 1024;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#2a2d2f"; g.fillRect(0, 0, 256, 1024);
    // ince asfalt dokusu (deterministik)
    let seed = 7;
    const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 9000; i++) { const v = 30 + rnd() * 28; g.fillStyle = "rgb(" + v + "," + (v + 2) + "," + (v + 3) + ")"; g.fillRect(rnd() * 256, rnd() * 1024, 1.4, 1.4); }
    g.fillStyle = "#d9dcd6";
    g.fillRect(18, 0, 5, 1024); g.fillRect(233, 0, 5, 1024);
    for (let y = 0; y < 1024; y += 256) g.fillRect(125, y, 6, 128);
    // kenarlarda yola karışan karartma
    const edge = g.createLinearGradient(0, 0, 256, 0);
    edge.addColorStop(0, "rgba(0,0,0,0.85)"); edge.addColorStop(0.06, "rgba(0,0,0,0)"); edge.addColorStop(0.94, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(0,0,0,0.85)");
    g.fillStyle = edge; g.fillRect(0, 0, 256, 1024);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function setU(m: ShaderMaterial, name: string, value: unknown): void {
  const u = m.uniforms[name];
  if (u) u.value = value;
}

import {
  CanvasTexture, Color, DirectionalLight, Fog, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, SpotLight, SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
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
  private readonly shadow: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly road: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly fog: Fog;
  private dark = true;
  private bg = new Color("#101513");
  private readonly nightColor = new Color("#070a10");
  private readonly target = new Vector3();
  width = 1; height = 1;

  constructor(readonly canvas: HTMLCanvasElement, maxDpr: number) {
    this.renderer = new WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.key.position.set(-4, 8, 5);
    this.scene.add(this.key);
    for (const x of [-0.62, 0.62]) {
      const s = new SpotLight("#eef3ff", 0, 26, 0.48, 0.55, 1.4);
      s.position.set(x, 0.72, 2.2);
      s.target.position.set(x * 1.6, 0, 12);
      this.scene.add(s, s.target);
      this.beams.push(s);
    }

    this.shadow = new Mesh(new PlaneGeometry(6.2, 6.2), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, toneMapped: false, color: "#000000" }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.004;
    this.shadow.renderOrder = 1;
    this.scene.add(this.shadow);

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

  setCar(car: Car): void { this.car = car; this.scene.add(car.root); }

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
    this.scene.environmentIntensity = (this.dark ? 0.85 : 1.15) * (1 - night * 0.8);
    this.key.intensity = (this.dark ? 1.2 : 1.8) * (1 - night * 0.85);
    this.key.position.set(-4 + pointer.x * 6, 8 - pointer.y * 2, 5);
    const head = Math.min(1, s.head + flash);
    for (const b of this.beams) b.intensity = head * (8 + night * 30);
    this.shadow.material.opacity = this.dark ? 0.9 : 0.62;
    this.road.material.opacity = s.road;
    this.road.visible = s.road > 0.001;
    this.road.material.map?.offset.set(0, -s.odo / 32);
    if (c) {
      c.root.position.set(s.carX, 0, s.carZ);
      c.root.rotation.y = s.carYaw + yawOffset;
      c.setDoor(s.door);
      c.setLights(head, Math.max(head * 0.6, night));
      c.setWheelAngle(s.odo / 0.36);
    }
    this.shadow.position.set(s.carX, 0.004, s.carZ);
    this.shadow.rotation.z = s.carYaw + yawOffset;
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

  dispose(): void { this.car?.dispose(); this.renderer.dispose(); }
}

function shadowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  if (g) {
    g.translate(128, 128);
    g.scale(0.62, 1);
    const r = g.createRadialGradient(0, 0, 8, 0, 0, 120);
    r.addColorStop(0, "rgba(0,0,0,1)");
    r.addColorStop(0.5, "rgba(0,0,0,0.8)");
    r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r;
    g.beginPath(); g.arc(0, 0, 128, 0, Math.PI * 2); g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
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

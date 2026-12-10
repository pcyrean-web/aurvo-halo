import { Box3, Color, DataTexture, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, Quaternion, RepeatWrapping, Vector2, Vector3, type Material } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader, DRACO_GLTF_CONFIG } from "three/addons/loaders/DRACOLoader.js";
import type { FinishOption, InteriorOption, PaintOption, RimOption } from "../lib/config";

/**
 * Yüklenmiş araç (vinish.dev "Electric Fastback", CC BY 4.0): malzeme tutamaçları ve tekerlek düğümleri.
 * Model metre ölçeğinde, önü +Z, lastikleri y=0'da.
 */
export interface Car {
  root: Group;
  /** Kökün altına eklenir; araçla birlikte döner (temas gölgesi için). */
  anchor: Group;
  length: number;
  width: number;
  setPaint(p: PaintOption, f: FinishOption): void;
  setRim(r: RimOption): void;
  setInterior(i: InteriorOption): void;
  /** 0..1 ön ışık imzası, 0..1 arka lambalar */
  setLights(head: number, tail: number): void;
  /** 0..1 varış/karşılama: ışık bandı ve kabin aydınlatması */
  setWelcome(t: number): void;
  setWheelAngle(a: number): void;
  dispose(): void;
}

const isPhysical = (m: Material): m is MeshPhysicalMaterial => "isMeshPhysicalMaterial" in m;
const isStandard = (m: Material): m is MeshStandardMaterial => "isMeshStandardMaterial" in m;
const isMesh = (o: Object3D): o is Mesh => "isMesh" in o;
const X = new Vector3(1, 0, 0);

/** Metalik pul için küçük, tekrarlanan rastgele normal dokusu (deterministik). */
function flakeTexture(size = 128): DataTexture {
  const data = new Uint8Array(size * size * 4);
  let seed = 11;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < size * size; i++) {
    const x = (rnd() - 0.5) * 0.9, y = (rnd() - 0.5) * 0.9;
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    data.set([Math.round((x * 0.5 + 0.5) * 255), Math.round((y * 0.5 + 0.5) * 255), Math.round((z * 0.5 + 0.5) * 255), 255], i * 4);
  }
  const t = new DataTexture(data, size, size);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(24, 24);
  t.needsUpdate = true;
  return t;
}

export async function loadCar(url: string, onProgress?: (f: number) => void): Promise<Car> {
  // three r187: glTF'e özel, paketlenmiş Draco çözücüsü (WASM)
  const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const gltf = await loader.loadAsync(url, (e) => { if (e.total > 0) onProgress?.(e.loaded / e.total); });
  draco.dispose();
  const model = gltf.scene;

  const mats = new Map<string, MeshStandardMaterial>();
  let paintHasUv = false as boolean;
  model.traverse((o) => {
    if (!isMesh(o)) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of list) {
      if (!isStandard(m)) continue;
      mats.set(m.name, m);
      if (/^Paint/.test(m.name) && "uv" in o.geometry.attributes) paintHasUv = true;
    }
  });
  const get = (n: string): MeshStandardMaterial | undefined => mats.get(n);
  const byPrefix = (p: string): MeshStandardMaterial | undefined => [...mats.values()].find((m) => m.name.startsWith(p));

  // Boya: fiziksel malzeme (vernik + metalik pul). Pul normali yalnızca alt katmanda; vernik pürüzsüz kalır.
  const src = byPrefix("Paint_");
  const paint = src && isPhysical(src) ? src : new MeshPhysicalMaterial();
  if (paintHasUv) { paint.normalMap = flakeTexture(); paint.normalScale = new Vector2(0.12, 0.12); }
  paint.clearcoatNormalMap = null;
  paint.envMapIntensity = 1.35;

  const rims = ["Alloy", "Cap"].map(get).filter((m): m is MeshStandardMaterial => m !== undefined);
  const seats = ["Seat_Cream", "Seat_Insert_Cream", "Skin", "Trim"].map(get).filter((m): m is MeshStandardMaterial => m !== undefined);
  const led = get("LED"), ledRed = get("LED_Red"), screens = get("Screens");
  const ledBase = led?.emissive.clone() ?? new Color(1, 1, 1), redBase = ledRed?.emissive.clone() ?? new Color(1, 0, 0);
  for (const g of [get("Glass"), get("Glass_Dark")]) if (g) { g.depthWrite = false; g.envMapIntensity = 1.3; }
  for (const m of [get("Chrome"), get("Mirror")]) if (m) m.envMapIntensity = 1.2;

  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  model.position.set(-center.x, -box.min.y, -center.z);
  const root = new Group();
  const anchor = new Group();
  root.add(model, anchor);

  // Sağ tekerlekler Y etrafında 180° döndürülmüş: dönüş yerel X'te ters yönde uygulanır.
  const wheels = ["Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"].map((n) => model.getObjectByName(n)).filter((w): w is Object3D => w !== undefined);
  const wheelBase = wheels.map((w) => w.quaternion.clone());
  const wheelSign = wheels.map((w) => (Math.abs(w.quaternion.y) > 0.7 ? -1 : 1));
  const spin = new Quaternion();
  let welcome = 0, head = 0;
  const applyLights = (): void => {
    if (led) { led.emissive.copy(ledBase); led.emissiveIntensity = 0.15 + Math.max(head, welcome) * 5; }
    if (ledRed) { ledRed.emissive.copy(redBase); ledRed.emissiveIntensity = 0.2 + Math.max(head * 0.6, welcome) * 3; }
    if (screens) screens.emissiveIntensity = 0.35 + welcome * 1.4;
    for (const s of seats) { s.emissive.setRGB(0.6, 0.45, 0.3); s.emissiveIntensity = welcome * 0.05; }
  };

  return {
    root, anchor, length: size.z, width: size.x,
    setPaint(p, f) {
      paint.color.setRGB(p.rgb[0], p.rgb[1], p.rgb[2]);
      paint.roughness = f.roughness; paint.metalness = f.metalness;
      paint.clearcoat = f.clearcoat; paint.clearcoatRoughness = f.clearcoatRoughness;
      paint.normalScale.setScalar(f.clearcoat > 0.5 ? 0.12 : 0.05);
    },
    setRim(r) { for (const m of rims) { m.color.setRGB(r.rgb[0], r.rgb[1], r.rgb[2]); m.roughness = r.roughness; m.metalness = 1; } },
    setInterior(i) { for (const m of seats) m.color.setRGB(i.rgb[0], i.rgb[1], i.rgb[2]); },
    setLights(h) { head = h; applyLights(); },
    setWelcome(t) { welcome = t; applyLights(); },
    setWheelAngle(a) { wheels.forEach((w, i) => { w.quaternion.copy(wheelBase[i] ?? w.quaternion).multiply(spin.setFromAxisAngle(X, a * (wheelSign[i] ?? 1))); }); },
    dispose() {
      root.traverse((o) => {
        if (!isMesh(o)) return;
        o.geometry.dispose();
        const list = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of list) m.dispose();
      });
      paint.normalMap?.dispose();
    },
  };
}

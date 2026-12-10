import { Box3, Color, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, Vector3, type Material } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader, DRACO_GLTF_CONFIG } from "three/addons/loaders/DRACOLoader.js";
import type { FinishOption, InteriorOption, PaintOption, RimOption } from "../lib/config";

/** Yüklenmiş araç: malzeme tutamaçları, tekerlek ve kapı düğümleri. Model önü +Z, tabanı y=0 olacak şekilde normalize edilir. */
/** Makas kapı açılma açısı (rad): menteşe ön tarafta, kapı yukarı kalkar. */
const DOOR_LIFT = 1.15;
export interface Car {
  root: Group;
  length: number;
  setPaint(p: PaintOption, f: FinishOption): void;
  setRim(r: RimOption): void;
  setInterior(i: InteriorOption): void;
  /** 0..1 farlar, 0..1 fren/arka lambalar */
  setLights(head: number, tail: number): void;
  setDoor(t: number): void;
  setWheelAngle(a: number): void;
  dispose(): void;
}

const isPhysical = (m: Material): m is MeshPhysicalMaterial => "isMeshPhysicalMaterial" in m;
const isStandard = (m: Material): m is MeshStandardMaterial => "isMeshStandardMaterial" in m;
const isMesh = (o: Object3D): o is Mesh => "isMesh" in o;

export async function loadCar(url: string, onProgress?: (f: number) => void): Promise<Car> {
  // three r187: glTF'e özel, paketlenmiş Draco çözücüsü (WASM, ~190 kB)
  const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const gltf = await loader.loadAsync(url, (e) => { if (e.total > 0) onProgress?.(e.loaded / e.total); });
  draco.dispose();
  const model = gltf.scene;

  const mats = new Map<string, MeshStandardMaterial>();
  model.traverse((o) => {
    if (!isMesh(o)) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of list) if (isStandard(m)) mats.set(m.name, m);
  });
  const get = (n: string): MeshStandardMaterial | undefined => mats.get(n);

  // Boya: ana gövde fiziksel malzemeye çevrilir (clearcoat). İkinci boya (tavan/aplikler) koyu grafit kalır.
  const paintSrc = get("Paint 1 Carmine");
  const paint = paintSrc && isPhysical(paintSrc) ? paintSrc : new MeshPhysicalMaterial();
  paint.envMapIntensity = 1.1;
  const accent = get("Paint 2 Carmine");
  const rimMat = get("Rim2");
  const interior = get("Interior 3 Carmine");
  const head = get("Headlight"), brake = get("Brakelight"), signal = get("Signallight"), dash = get("Dashboard");
  const glass = get("Glass");
  if (glass) { glass.depthWrite = false; glass.envMapIntensity = 1.4; }
  for (const m of [head, brake, signal]) if (m) { m.emissive = new Color(m === head ? "#f4f7ff" : m === brake ? "#ff1e1e" : "#ff9a1a"); m.emissiveIntensity = 0; }
  if (accent) { accent.color.set("#0b0c0d"); accent.roughness = 0.28; }

  // Normalize: tabanı y=0'a, merkezi orijine taşı; önü +Z'ye çevir.
  const holder = new Group();
  holder.add(model);
  const box = new Box3().setFromObject(model);
  const center = box.getCenter(new Vector3());
  model.position.set(-center.x, -box.min.y, -center.z);
  const headMesh = findByName(model, "BodyHeadlights");
  if (headMesh) {
    const hc = new Box3().setFromObject(headMesh).getCenter(new Vector3());
    if (hc.z - center.z < 0) holder.rotation.y = Math.PI;
  }
  const root = new Group();
  root.add(holder);
  const size = box.getSize(new Vector3());

  const wheels = ["WheelFrontL", "WheelFrontR", "WheelRearL", "WheelRearR"].map((n) => findByName(model, n)).filter((w): w is Object3D => w !== undefined);
  const wheelBase = wheels.map((w) => w.rotation.x);
  const doors = ["BodyDoorLColor1", "BodyDoorRColor1"].map((n) => findByName(model, n)).filter((w): w is Object3D => w !== undefined);
  const doorBase = doors.map((d) => d.rotation.clone());


  return {
    root, length: Math.max(size.x, size.z),
    setPaint(p, f) {
      paint.color.setRGB(p.rgb[0], p.rgb[1], p.rgb[2]);
      paint.roughness = f.roughness; paint.metalness = f.metalness;
      paint.clearcoat = f.clearcoat; paint.clearcoatRoughness = f.clearcoatRoughness;
    },
    setRim(r) { if (rimMat) { rimMat.color.setRGB(r.rgb[0], r.rgb[1], r.rgb[2]); rimMat.roughness = r.roughness; rimMat.metalness = 1; } },
    setInterior(i) { if (interior) interior.color.setRGB(i.rgb[0], i.rgb[1], i.rgb[2]); },
    setLights(h, t) {
      if (head) head.emissiveIntensity = h * 6;
      if (brake) brake.emissiveIntensity = t * 3;
      if (dash) dash.emissiveIntensity = 0.4 + h * 1.6;
    },
    setDoor(t) {
      doors.forEach((d, i) => {
        const b = doorBase[i];
        if (!b) return;
        d.rotation.set(b.x, b.y, b.z);
        d.rotateX(DOOR_LIFT * t);
      });
    },
    setWheelAngle(a) { wheels.forEach((w, i) => { w.rotation.x = (wheelBase[i] ?? 0) + a; }); },
    dispose() {
      root.traverse((o) => {
        if (!isMesh(o)) return;
        o.geometry.dispose();
        const list = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of list) m.dispose();
      });
    },
  };
}

function findByName(root: Object3D, name: string): Object3D | undefined {
  let hit: Object3D | undefined;
  root.traverse((o) => { if (!hit && o.name === name) hit = o; });
  return hit;
}

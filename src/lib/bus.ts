/** Küçük, tipli olay yolu: arayüz modülleri ile 3D yönetmeni birbirinden bağımsız tutar. */
import type { Config } from "./config";

export interface Events {
  config: Config;
  tech: string;
  view: "ext" | "cabin" | "wheel";
  flash: null;
  odo: number;
  stage: "loading" | "ready" | "fallback";
}
type Handler<T> = (v: T) => void;

export function createBus<E extends object>() {
  const map = new Map<keyof E, Set<Handler<never>>>();
  const last = new Map<keyof E, unknown>();
  return {
    on<K extends keyof E>(k: K, h: Handler<E[K]>, replay = true): () => void {
      let set = map.get(k);
      if (!set) { set = new Set(); map.set(k, set); }
      set.add(h);
      if (replay && last.has(k)) h(last.get(k) as E[K]);
      return () => set.delete(h);
    },
    emit<K extends keyof E>(k: K, v: E[K]): void {
      last.set(k, v);
      map.get(k)?.forEach((h) => { (h as Handler<E[K]>)(v); });
    },
    last<K extends keyof E>(k: K): E[K] | undefined { return last.get(k) as E[K] | undefined; },
  };
}

export const bus = createBus<Events>();

/** GSAP + ScrollTrigger + Lenis: yalnızca hareket tercihi açıkken dinamik olarak yüklenir. */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { chapterFor } from "../lib/math";
import { setScroller } from "./scroll";

export function initMotion(): void {
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
  setScroller({
    scrollTo: (el, o) => { lenis.scrollTo(el, { offset: o.offset, duration: 1.1, onComplete: o.onComplete }); },
  });
  lenis.on("scroll", () => { ScrollTrigger.update(); });
  gsap.ticker.add((time) => { lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);
  document.addEventListener("visibilitychange", () => { if (document.hidden) lenis.stop(); else lenis.start(); });
  document.querySelector("[data-dialog]")?.addEventListener("close", () => { lenis.start(); });
  document.querySelectorAll("[data-open-dialog]").forEach((b) => { b.addEventListener("click", () => { lenis.stop(); }); });

  heroIntro();
  reveals();
  story();
  ScrollTrigger.refresh();
}

function heroIntro(): void {
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.fromTo(".hero-title .w > span", { y: 0, yPercent: 110 }, { y: 0, yPercent: 0, duration: 1.2, stagger: 0.08 })
    .fromTo("[data-hero-car]", { x: 140, opacity: 0 }, { x: 0, opacity: 1, duration: 1.6 }, 0.25)
    .fromTo(".hero-sweep", { xPercent: -100, opacity: 1 }, { xPercent: 100, opacity: 0, duration: 1.4, ease: "power2.inOut" }, 0.9)
    .fromTo("[data-hero-fade]", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08 }, 0.55);

  gsap.to("[data-hero-car]", { yPercent: -10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero-title", { yPercent: -18, opacity: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
}

function reveals(): void {
  ScrollTrigger.batch("[data-reveal]", {
    start: "top 88%",
    once: true,
    onEnter: (els) => { gsap.fromTo(els, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.07, overwrite: true }); },
  });
  gsap.set("[data-reveal]", { opacity: 0 });
  // Sayfa yenilendiğinde zaten geçilmiş öğeler görünür kalsın
  ScrollTrigger.addEventListener("refreshInit", () => { gsap.set("[data-reveal]", { y: 0 }); });
}

function story(): void {
  const section = document.querySelector<HTMLElement>("[data-story]");
  if (!section) return;
  section.classList.add("is-scrolly");
  const chapters = Array.from(section.querySelectorAll<HTMLElement>("[data-chapter]"));
  const route = section.querySelector<SVGPathElement>("[data-route]");
  const car = section.querySelector<HTMLElement>("[data-story-car]");
  const battery = section.querySelector<HTMLElement>("[data-battery]");
  const bar = section.querySelector<HTMLElement>("[data-story-progress]");
  const levels = [1, 0.58, 0.21];
  let active = 0;

  if (!car || !battery || !bar) return;
  type Setter = (v: number) => void;
  const setCar = gsap.quickSetter(car, "xPercent") as Setter;
  const setBattery = gsap.quickSetter(battery, "scaleX") as Setter;
  const setBar = gsap.quickSetter(bar, "scaleX") as Setter;

  ScrollTrigger.create({
    trigger: section.querySelector(".story-track"),
    start: "top top",
    end: "bottom bottom",
    scrub: 0.6,
    onUpdate: (self) => {
      const p = self.progress;
      const i = chapterFor(p, chapters.length);
      if (i !== active) {
        chapters[active]?.classList.remove("is-active");
        chapters[i]?.classList.add("is-active");
        active = i;
      }
      route?.style.setProperty("stroke-dashoffset", String(1 - p));
      setCar(p * 160);
      const from = levels[0] ?? 1, to = levels[levels.length - 1] ?? 0;
      setBattery(from + (to - from) * p);
      setBar(p);
    },
  });
}

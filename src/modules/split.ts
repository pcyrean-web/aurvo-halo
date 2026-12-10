/** Başlığı kelimelere böler (maske + iç span). Ekran okuyucu için asıl metin aria-label'da kalır. */
export function splitWords(el: HTMLElement): void {
  const label = el.textContent.replace(/\s+/g, " ").trim();
  el.setAttribute("aria-label", label);
  const walk = (node: Node, into: HTMLElement): void => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = (child.textContent ?? "").split(/(\s+)/);
        for (const part of parts) {
          if (part === "") continue;
          if (/^\s+$/.test(part)) { into.append(" "); continue; }
          const w = document.createElement("span");
          w.className = "w";
          w.setAttribute("aria-hidden", "true");
          const inner = document.createElement("span");
          inner.textContent = part;
          w.append(inner);
          into.append(w);
        }
      } else if (child instanceof HTMLElement) {
        const clone = child.cloneNode(false) as HTMLElement;
        walk(child, clone);
        into.append(clone);
      }
    });
  };
  const frag = document.createElement("span");
  walk(el, frag);
  el.replaceChildren(...Array.from(frag.childNodes));
}

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- querySelector ile aynı genel imza
export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T | null => root.querySelector<T>(sel);
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T[] => [...root.querySelectorAll<T>(sel)];
export const motionOK = (): boolean => document.documentElement.classList.contains("motion");

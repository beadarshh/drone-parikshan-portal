// Text size and dark mode, kept in localStorage and applied to the <html> element.
// Components read it with useSyncExternalStore so server and client markup stay in step.

export type A11y = { fs: number; dark: boolean };

export const A11Y_KEY = "dpp-a11y";
const EVENT = "dpp-a11y-change";
const DEFAULT: A11y = { fs: 100, dark: false };

export const FONT_SIZES = [87.5, 100, 112.5, 125] as const;

let cache: A11y = DEFAULT;
let cacheRaw: string | null = null;

function read(): A11y {
  const raw = window.localStorage.getItem(A11Y_KEY);
  if (raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    cache = raw ? { ...DEFAULT, ...(JSON.parse(raw) as Partial<A11y>) } : DEFAULT;
  } catch {
    cache = DEFAULT;
  }
  return cache;
}

export function subscribeA11y(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export const getA11ySnapshot = read;
export const getA11yServerSnapshot = () => DEFAULT;

function apply(a: A11y) {
  const root = document.documentElement;
  root.style.fontSize = `${a.fs}%`;
  root.classList.toggle("dark", a.dark);
}

export function updateA11y(patch: Partial<A11y>) {
  const next = { ...read(), ...patch };
  window.localStorage.setItem(A11Y_KEY, JSON.stringify(next));
  apply(next);
  window.dispatchEvent(new Event(EVENT));
}

// Runs before first paint (see layout.tsx) so the saved choice does not flash.
export const a11yBootScript = `try{var a=JSON.parse(localStorage.getItem('${A11Y_KEY}')||'{}');var r=document.documentElement;if(a.fs){r.style.fontSize=a.fs+'%'}if(a.dark){r.classList.add('dark')}}catch(e){}`;

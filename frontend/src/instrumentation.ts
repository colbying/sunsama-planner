export function register() {
  // Next.js 15.3 passes --localstorage-file to Node 22+ but with an invalid path,
  // leaving localStorage as an object with non-functional methods. Patch it.
  if (
    typeof globalThis.localStorage !== "undefined" &&
    typeof globalThis.localStorage.getItem !== "function"
  ) {
    const store = new Map<string, string>();
    Object.assign(globalThis.localStorage, {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => { store.set(key, val); },
      removeItem: (key: string) => { store.delete(key); },
      clear: () => { store.clear(); },
      get length() { return store.size; },
      key: (i: number) => [...store.keys()][i] ?? null,
    });
  }
}

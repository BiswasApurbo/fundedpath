"use client";
/** Uploaded files live in this browser's IndexedDB. They are never sent anywhere. */
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open("fundedpath-files", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("files");
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, no) => {
      const t = db.transaction("files", mode), r = fn(t.objectStore("files"));
      t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error);
    });
  } finally { db.close(); }
}
export const putFile = (id: string, f: Blob) => run("readwrite", (s) => s.put(f, id));
export const getFile = (id: string) => run<Blob | undefined>("readonly", (s) => s.get(id));
export const deleteFile = (id: string) => run("readwrite", (s) => s.delete(id));
export const deleteAllFiles = () => run("readwrite", (s) => s.clear()).catch(() => undefined);

export interface PackedFile { id: string; type: string; data: string }
const toBase64 = async (b: Blob) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
/** Adds the stored files to an export, so one file moves everything to another device. */
export async function packFiles(json: string, ids: string[]): Promise<{ json: string; packed: number; missing: number }> {
  const files: PackedFile[] = [];
  for (const id of ids) { const b = await getFile(id); if (b) files.push({ id, type: b.type, data: await toBase64(b) }); }
  return { json: JSON.stringify({ ...JSON.parse(json), files }), packed: files.length, missing: ids.length - files.length };
}
export function readPacked(raw: string): PackedFile[] {
  try { const f = (JSON.parse(raw) as { files?: unknown }).files; return Array.isArray(f) ? f.filter((x): x is PackedFile => typeof x?.id === "string" && typeof x?.type === "string" && typeof x?.data === "string") : []; } catch { return []; }
}
/** Restores packed files and returns how many failed. */
export async function unpackFiles(files: PackedFile[], wanted: Set<string>): Promise<{ restored: number; failed: number }> {
  let restored = 0, failed = 0;
  for (const f of files) { if (!wanted.has(f.id)) continue; try { await putFile(f.id, new Blob([Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0))], { type: f.type })); restored++; } catch { failed++; } }
  return { restored, failed };
}

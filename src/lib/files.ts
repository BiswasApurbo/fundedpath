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

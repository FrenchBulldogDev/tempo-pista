let connection;
function table(name) {
  if (!connection) connection = new Promise((resolve,reject) => {
    const open = indexedDB.open("tempo",1);
    open.onupgradeneeded = () => {
      open.result.createObjectStore("runs",{keyPath:"id"});
      open.result.createObjectStore("photos");
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => resolve(open.result);
  });
  return connection.then(db => db.transaction(name,"readwrite").objectStore(name));
}

async function request(name, fn) {
  const store = await table(name);
  return new Promise((resolve,reject) => {
    const req = fn(store);
    store.transaction.oncomplete = () => resolve(req.result);
    store.transaction.onabort = () => reject(store.transaction.error);
  });
}

export const save = run => request("runs",s => s.put(run));
export const history = () => request("runs",s => s.getAll());
export const savePhoto = (id,blob) => request("photos",s => s.put(blob,id));
export const getPhoto = id => request("photos",s => s.get(id));
export async function remove(run) {
  await Promise.all(run.marks.map(m => request("photos",s => s.delete(m.id))));
  await request("runs",s => s.delete(run.id));
}

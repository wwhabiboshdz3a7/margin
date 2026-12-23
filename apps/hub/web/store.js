// Stockage local (IndexedDB) : fichiers uploadés + clients.
// Tout reste sur la machine, rien n'est envoyé sur Internet.
window.Store = (() => {
  const DB = "atelier", VER = 1;
  let dbp;

  function db() {
    if (!dbp) {
      dbp = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB, VER);
        req.onupgradeneeded = () => {
          const d = req.result;
          const f = d.createObjectStore("files", { keyPath: "id" });
          f.createIndex("client", "client");
          d.createObjectStore("clients", { keyPath: "name" });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbp;
  }

  async function tx(store, mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const t = d.transaction(store, mode);
      const s = t.objectStore(store);
      const out = fn(s);
      t.oncomplete = () => resolve(out && "result" in out ? out.result : out);
      t.onerror = () => reject(t.error);
    });
  }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // Devine une catégorie à partir de l'extension.
  function kindOf(name) {
    const ext = (name.split(".").pop() || "").toLowerCase();
    if (["png", "jpg", "jpeg", "gif", "webp", "svg", "avif", "heic"].includes(ext)) return "image";
    if (["fig", "sketch", "xd", "psd", "ai", "pen"].includes(ext)) return "design";
    if (["pdf", "doc", "docx", "odt", "txt", "md", "rtf"].includes(ext)) return "document";
    if (["xls", "xlsx", "csv", "ods"].includes(ext)) return "tableur";
    if (["mp4", "mov", "webm", "mp3", "wav", "m4a"].includes(ext)) return "média";
    if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "archive";
    if (["js", "ts", "tsx", "jsx", "html", "css", "json", "py", "php", "sql"].includes(ext)) return "code";
    return "autre";
  }

  return {
    kindOf,
    async addFiles(fileList, client, tags = []) {
      const items = [];
      for (const file of fileList) {
        items.push({
          id: uid(),
          name: file.name,
          path: file.webkitRelativePath || file.name,
          type: file.type,
          kind: kindOf(file.name),
          size: file.size,
          client: client || "Sans client",
          tags,
          addedAt: Date.now(),
          blob: file,
        });
      }
      await tx("files", "readwrite", (s) => items.forEach((i) => s.put(i)));
      if (client) await this.addClient(client);
      return items;
    },
    allFiles: () => tx("files", "readonly", (s) => s.getAll()),
    getFile: (id) => tx("files", "readonly", (s) => s.get(id)),
    deleteFile: (id) => tx("files", "readwrite", (s) => s.delete(id)),
    moveFile: async (id, client) => {
      const f = await tx("files", "readonly", (s) => s.get(id));
      if (!f) return;
      f.client = client;
      await tx("files", "readwrite", (s) => s.put(f));
    },
    async addClient(name, extra = {}) {
      const existing = await tx("clients", "readonly", (s) => s.get(name));
      const c = { createdAt: Date.now(), status: "prospect", ...existing, ...extra, name };
      await tx("clients", "readwrite", (s) => s.put(c));
      return c;
    },
    allClients: () => tx("clients", "readonly", (s) => s.getAll()),
    deleteClient: (name) => tx("clients", "readwrite", (s) => s.delete(name)),
  };
})();

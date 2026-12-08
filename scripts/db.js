const DB_NAME = "GeoSwissKnife";
const DB_VERSION = 1;

export function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("projects")) {
        const projects = db.createObjectStore("projects", { keyPath: "id" });
        projects.createIndex("byName", "name", { unique: false });
      }

      if (!db.objectStoreNames.contains("operations")) {
        const operations = db.createObjectStore("operations", { keyPath: "id" });
        operations.createIndex("byProjectId", "projectId", { unique: false });
      }

      if (!db.objectStoreNames.contains("files")) {
        const files = db.createObjectStore("files", { keyPath: "id" });
        files.createIndex("byProjectId", "projectId", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      reject(request.error ?? new Error("No se pudo abrir la base de datos."));
    };
  });
}

function requestAsPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      reject(request.error ?? new Error("Falló una operación de base de datos."));
    };
  });
}

function transactionAsPromise(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => {
      reject(transaction.error ?? new Error("La transacción fue cancelada."));
    };
    transaction.onerror = () => {
      reject(transaction.error ?? new Error("Falló la transacción."));
    };
  });
}

export async function listProjects() {
  const db = await openDatabase();
  const transaction = db.transaction("projects", "readonly");
  const request = transaction.objectStore("projects").getAll();
  const projects = await requestAsPromise(request);
  await transactionAsPromise(transaction);
  db.close();
  return projects.sort((a, b) => a.name.localeCompare(b.name));
}

export async function createProject(name) {
  const db = await openDatabase();
  const project = {
    id: crypto.randomUUID(),
    name,
    createdAt: new Date().toISOString()
  };
  const transaction = db.transaction("projects", "readwrite");
  const request = transaction.objectStore("projects").add(project);
  await requestAsPromise(request);
  await transactionAsPromise(transaction);
  db.close();
  return project;
}

export async function deleteProject(projectId) {
  const db = await openDatabase();
  const transaction = db.transaction(["projects", "operations", "files"], "readwrite");

  const deleteStoreRecords = (storeName, indexName) => {
    const store = transaction.objectStore(storeName);
    if (!indexName) {
      return store.delete(projectId);
    }

    const index = store.index(indexName);
    const cursorRequest = index.openKeyCursor(projectId);

    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (cursor) {
        store.delete(cursor.primaryKey);
        cursor.continue();
      }
    };
  };

  transaction.objectStore("projects").delete(projectId);
  deleteStoreRecords("operations", "byProjectId");
  deleteStoreRecords("files", "byProjectId");

  await transactionAsPromise(transaction);
  db.close();
}

import { DEMO_SESSION_SECRET, DEMO_USER_ID } from "./constants";
import { applyQueries } from "./query";
import {
  createDemoId,
  getDemoStore,
  stampDoc,
  touchDoc,
  type DemoDoc,
} from "./store";

function toUser(user: {
  $id: string;
  name: string;
  email: string;
  prefs: Record<string, unknown>;
}) {
  return {
    $id: user.$id,
    name: user.name,
    email: user.email,
    prefs: user.prefs,
    $createdAt: "2024-10-01T10:00:00.000Z",
    $updatedAt: "2024-10-01T10:00:00.000Z",
  };
}

export function createDemoAccount(sessionUserId?: string) {
  const store = getDemoStore();

  return {
    async get() {
      const user = store.users.find((item) => item.$id === (sessionUserId || DEMO_USER_ID));
      if (!user) {
        throw new Error("Unauthorized");
      }
      return toUser(user);
    },
    async create(userId: string, email: string, password: string, name: string) {
      const existing = store.users.find((item) => item.email === email);
      if (existing) {
        throw new Error("User already exists");
      }
      const user = {
        $id: userId === "unique()" ? createDemoId() : userId,
        email,
        password,
        name,
        prefs: {},
      };
      store.users.push(user);
      return toUser(user);
    },
    async createEmailPasswordSession(email: string, password: string) {
      const user = store.users.find(
        (item) => item.email === email && item.password === password
      );
      if (!user) {
        throw new Error("Invalid credentials");
      }
      return {
        $id: createDemoId(),
        userId: user.$id,
        secret: `${DEMO_SESSION_SECRET}:${user.$id}`,
      };
    },
    async deleteSession() {
      return {};
    },
  };
}

export function createDemoUsers() {
  const store = getDemoStore();

  return {
    async get(userId: string) {
      const user = store.users.find((item) => item.$id === userId);
      if (!user) {
        throw new Error("User not found");
      }
      return toUser(user);
    },
  };
}

export function createDemoDatabases() {
  const store = getDemoStore();

  return {
    async listDocuments<T = DemoDoc>(
      _databaseId: string,
      collectionId: string,
      queries: string[] = []
    ) {
      const docs = store.collections[collectionId] || [];
      const result = applyQueries(docs, queries);
      return {
        total: result.total,
        documents: result.documents as T[],
      };
    },
    async getDocument<T = DemoDoc>(
      _databaseId: string,
      collectionId: string,
      documentId: string
    ) {
      const docs = store.collections[collectionId] || [];
      const doc = docs.find((item) => item.$id === documentId);
      if (!doc) {
        throw new Error("Document not found");
      }
      return doc as T;
    },
    async createDocument(
      _databaseId: string,
      collectionId: string,
      documentId: string,
      data: Record<string, unknown>
    ) {
      if (!store.collections[collectionId]) {
        store.collections[collectionId] = [];
      }
      const id = documentId === "unique()" ? createDemoId() : documentId;
      const doc = stampDoc(data, id);
      store.collections[collectionId].push(doc);
      return doc;
    },
    async updateDocument(
      _databaseId: string,
      collectionId: string,
      documentId: string,
      data: Record<string, unknown>
    ) {
      const docs = store.collections[collectionId] || [];
      const index = docs.findIndex((item) => item.$id === documentId);
      if (index < 0) {
        throw new Error("Document not found");
      }
      const updated = touchDoc(docs[index], data);
      docs[index] = updated;
      return updated;
    },
    async deleteDocument(
      _databaseId: string,
      collectionId: string,
      documentId: string
    ) {
      const docs = store.collections[collectionId] || [];
      store.collections[collectionId] = docs.filter((item) => item.$id !== documentId);
      return {};
    },
  };
}

export function createDemoStorage() {
  const store = getDemoStore();

  return {
    async createFile(_bucketId: string, fileId: string, file: File) {
      const id = fileId === "unique()" ? createDemoId() : fileId;
      const buffer = Buffer.from(await file.arrayBuffer());
      const dataUrl = `data:${file.type || "image/png"};base64,${buffer.toString("base64")}`;
      store.files[id] = { $id: id, dataUrl };
      return { $id: id };
    },
    async getFilePreview(_bucketId: string, fileId: string) {
      const file = store.files[fileId];
      if (!file) {
        return new ArrayBuffer(0);
      }
      const base64 = file.dataUrl.split(",")[1] || "";
      return Buffer.from(base64, "base64");
    },
  };
}

export function parseDemoSession(secret?: string) {
  if (!secret) return null;
  if (secret === DEMO_SESSION_SECRET) {
    return DEMO_USER_ID;
  }
  if (secret.startsWith(`${DEMO_SESSION_SECRET}:`)) {
    return secret.slice(DEMO_SESSION_SECRET.length + 1);
  }
  return null;
}

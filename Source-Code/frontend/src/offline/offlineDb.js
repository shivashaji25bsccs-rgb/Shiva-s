import { openDB } from 'idb';
import { SAMPLE_PLANS } from './seedData.js';

const DB_NAME = 'pawcover-offline';
const DB_VERSION = 1;

let dbPromise = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const users = db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
        users.createIndex('email', 'email', { unique: true });
        const pets = db.createObjectStore('pets', { keyPath: 'id', autoIncrement: true });
        pets.createIndex('user_id', 'user_id');
        db.createObjectStore('insurance_plans', { keyPath: 'id' });
        const policies = db.createObjectStore('user_policies', { keyPath: 'id', autoIncrement: true });
        policies.createIndex('user_id', 'user_id');
        const bills = db.createObjectStore('vet_bills', { keyPath: 'id', autoIncrement: true });
        bills.createIndex('user_id', 'user_id');
        const claims = db.createObjectStore('claims', { keyPath: 'id', autoIncrement: true });
        claims.createIndex('user_id', 'user_id');
        const docs = db.createObjectStore('claim_documents', { keyPath: 'id', autoIncrement: true });
        docs.createIndex('claim_id', 'claim_id');
        const notifications = db.createObjectStore('notifications', { keyPath: 'id', autoIncrement: true });
        notifications.createIndex('user_id', 'user_id');
        db.createObjectStore('files', { keyPath: 'id', autoIncrement: true });
        db.createObjectStore('meta', { keyPath: 'key' });
      },
    }).then(async (db) => {
      const tx = db.transaction('insurance_plans', 'readwrite');
      if ((await tx.store.count()) === 0) {
        SAMPLE_PLANS.forEach((plan, idx) => tx.store.put({ ...plan, id: idx + 1 }));
      }
      await tx.done;
      return db;
    });
  }
  return dbPromise;
}

export async function all(store, index, key) {
  const db = await getDb();
  if (index && key !== undefined) return db.getAllFromIndex(store, index, key);
  return db.getAll(store);
}

export async function get(store, id) {
  return (await getDb()).get(store, Number(id));
}

export async function put(store, record) {
  return (await getDb()).put(store, record);
}

export async function add(store, record) {
  return (await getDb()).add(store, record);
}

export async function remove(store, id) {
  return (await getDb()).delete(store, Number(id));
}

export async function metaGet(key) {
  const row = await get('meta', key);
  return row?.value;
}

export async function metaSet(key, value) {
  await put('meta', { key, value });
}

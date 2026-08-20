import { db, storage } from "./firebase.js";
import { doc, getDoc, setDoc, onSnapshot } from "firebase/firestore";
import { ref, uploadString, getDownloadURL } from "firebase/storage";

// ── Firestore: each data type is one document in 'site_data' collection ──

export function subscribeToData(key, callback) {
  // Real-time listener — fires on every change
  const docRef = doc(db, "site_data", key);
  return onSnapshot(docRef, (snap) => {
    if (snap.exists()) {
      callback(snap.data().items || []);
    } else {
      callback(null); // no data yet — use defaults
    }
  }, (err) => {
    console.warn("Firestore listen error:", err);
    callback(null);
  });
}

export async function saveData(key, items) {
  const docRef = doc(db, "site_data", key);
  await setDoc(docRef, { items, updatedAt: new Date().toISOString() });
}

// ── Firebase Storage: upload image, return download URL ──

export async function uploadImage(path, base64String) {
  // base64String is like "data:image/jpeg;base64,/9j/..."
  const storageRef = ref(storage, path);
  await uploadString(storageRef, base64String, "data_url");
  return await getDownloadURL(storageRef);
}

// Generate a unique-ish image path
export function imagePath(section, id, field) {
  return `images/${section}/${id}_${field}_${Date.now()}`;
}

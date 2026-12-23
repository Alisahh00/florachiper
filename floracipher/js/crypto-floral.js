const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function normalizeKeyMaterial(slots, ribbonId, strictOrder, passphrase) {
  const stemPart = strictOrder
    ? slots.map((s) => s || "empty").join(">")
    : [...slots].sort().join("+");
  return `FLORA_KDF_V1|mode=${strictOrder ? "strict" : "bag"}|ribbon=${ribbonId}|stems=${stemPart}|pass=${passphrase || ""}`;
}

async function deriveAesKey(material, saltBytes) {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(material),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: 120000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptFloralMessage({ plaintext, slots, ribbonId, strictOrder, passphrase }) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const material = normalizeKeyMaterial(slots, ribbonId, strictOrder, passphrase);
  const key = await deriveAesKey(material, salt);

  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plaintext)
  );

  return {
    version: 1,
    strictOrder: Boolean(strictOrder),
    ribbonId,
    salt,
    iv,
    ciphertext: new Uint8Array(cipherBuffer),
    materialPreview: material,
  };
}

export async function decryptFloralMessage({ bundle, slots, passphrase }) {
  const material = normalizeKeyMaterial(slots, bundle.strictOrder, bundle.ribbonId, passphrase);
  // Note: keep ribbonId & strictOrder from bundle metadata so mismatch fails cleanly at AES-GCM
  const actualMaterial = normalizeKeyMaterial(slots, bundle.ribbonId, bundle.strictOrder, passphrase);
  const key = await deriveAesKey(actualMaterial, bundle.salt);

  const plainBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bundle.iv },
    key,
    bundle.ciphertext
  );
  return { plaintext: decoder.decode(plainBuffer), materialPreview: actualMaterial || material };
}

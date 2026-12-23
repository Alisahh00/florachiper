function toBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function encodeFloraPayload(bundle) {
  const mode = bundle.strictOrder ? "1" : "0";
  return [
    "FLORA1",
    bundle.version,
    mode,
    bundle.ribbonId,
    toBase64Url(bundle.salt),
    toBase64Url(bundle.iv),
    toBase64Url(bundle.ciphertext),
  ].join(":");
}

export function decodeFloraPayload(rawText) {
  const trimmed = (rawText || "").trim();
  const hashMatch = trimmed.match(/flora=([^&\s]+)/i);
  const payloadStr = hashMatch ? decodeURIComponent(hashMatch[1]) : trimmed;
  const parts = payloadStr.split(":");
  if (parts.length !== 7 || parts[0] !== "FLORA1") {
    throw new Error("Format payload tidak valid. Gunakan FLORA1:...");
  }
  return {
    version: Number(parts[1]),
    strictOrder: parts[2] === "1",
    ribbonId: parts[3],
    salt: fromBase64Url(parts[4]),
    iv: fromBase64Url(parts[5]),
    ciphertext: fromBase64Url(parts[6]),
  };
}

import { secrets } from "base44:runtime";
// Refresh credentials are encrypted at rest and are never returned to browsers.
async function key() {
  const material = new TextEncoder().encode("osu-oauth-vault:v1:" + secrets.get("OSU_CLIENT_SECRET"));
  const digest = await crypto.subtle.digest("SHA-256", material);
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}
const encode = bytes => btoa(String.fromCharCode(...bytes));
const decode = value => Uint8Array.from(atob(value), ch => ch.charCodeAt(0));
export async function sealCredential(value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(value));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(), data);
  return encode(iv) + "." + encode(new Uint8Array(encrypted));
}
export async function openCredential(value) {
  const [iv, data] = value.split(".");
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode(iv) }, await key(), decode(data));
  return JSON.parse(new TextDecoder().decode(plain));
}
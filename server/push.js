// Web push with nothing but WebCrypto: VAPID sign-in (RFC 8292) and aes128gcm encryption (RFC 8291)
const enc = new TextEncoder();
export const b64u = u => { let s = ''; for (const x of new Uint8Array(u)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const un64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.byteLength, 0)); let i = 0; for (const x of a) { o.set(new Uint8Array(x), i); i += x.byteLength; } return o; };

export async function newKeys() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) };
}
async function vapid(endpoint, keys, sub) {
  const head = b64u(enc.encode('{"typ":"JWT","alg":"ES256"}')), body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub })));
  const k = await crypto.subtle.importKey('jwk', { ...keys.jwk, key_ops: ['sign'] }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `vapid t=${head}.${body}.${b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(`${head}.${body}`)))}, k=${keys.pub}`;
}
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8);
}
export async function encrypt(text, p256dh, auth) {
  const ua = un64u(p256dh), me = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey));
  const them = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: them }, me.privateKey, 256), salt = crypto.getRandomValues(new Uint8Array(16));
  const ikm = await hkdf(un64u(auth), shared, cat(enc.encode('WebPush: info\0'), ua, pub), 32);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, cat(enc.encode(text), new Uint8Array([2])));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, ct);
}
export async function send(sub, msg, keys, contact) {
  // "web_push": 8030 lets iPhones show it even if the page's own worker is asleep; other browsers hand it to sw.js
  const text = JSON.stringify({ web_push: 8030, notification: { title: msg.title, body: msg.body, navigate: msg.url, tag: msg.tag, lang: 'en', data: { url: msg.url, actions: msg.actions } } });
  return fetch(sub.endpoint, { method: 'POST', headers: { Authorization: await vapid(sub.endpoint, keys, contact), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(msg.ttl || 3600), Urgency: msg.urgent ? 'high' : 'normal' }, body: await encrypt(text, sub.keys.p256dh, sub.keys.auth) });
}

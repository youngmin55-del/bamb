// 사용법: node decrypt.mjs "BAMB 백업 복원키.pem" backup.json  → backup-열림.json 생성
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as C } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const [keyFile, inFile, outFile = inFile.replace(/\.json$/, '') + '-열림.json'] = process.argv.slice(2);
const pem = readFileSync(keyFile, 'utf8').replace(/-----[^-]+-----|\s/g, '');
const priv = await C.subtle.importKey('pkcs8', Buffer.from(pem, 'base64'), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
const b = JSON.parse(readFileSync(inFile, 'utf8'));
const raw = await C.subtle.decrypt({ name: 'RSA-OAEP' }, priv, Buffer.from(b.key, 'base64'));
const aes = await C.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
const gz = await C.subtle.decrypt({ name: 'AES-GCM', iv: Buffer.from(b.iv, 'base64') }, aes, Buffer.from(b.data, 'base64'));
const json = gunzipSync(Buffer.from(gz)).toString('utf8');
writeFileSync(outFile, JSON.stringify(JSON.parse(json), null, 1));
console.log(`✅ 열림: ${outFile} (백업 시각 ${b.time})`, b.counts);

#!/usr/bin/env node
// Unlocks the Ampcart Kit with the code from a buyer's dashboard. Writes only into the folder given. Sends nothing anywhere.
import fs from 'node:fs';import path from 'node:path';import{createDecipheriv,scryptSync}from'node:crypto';import{gunzipSync}from'node:zlib';import{fileURLToPath}from'node:url';
const[code,out='ampcart-kit']=process.argv.slice(2),die=m=>{console.error('Problem: '+m);process.exit(1)};if(!code)die('the Kit code is missing. It is in the prompt on the Ampcart dashboard');
const b=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'kit.bin'));
let files;try{const d=createDecipheriv('aes-256-gcm',scryptSync(code.trim(),b.subarray(0,16),32),b.subarray(16,28));d.setAuthTag(b.subarray(28,44));files=JSON.parse(gunzipSync(Buffer.concat([d.update(b.subarray(44)),d.final()])))}catch{die('that code did not work. Copy the newest prompt from the Ampcart dashboard')}
const root=path.resolve(out);for(const[f,c]of Object.entries(files)){const p=path.resolve(root,f);if(!p.startsWith(root+path.sep))die('bad file name');fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,Buffer.from(c,'base64'))}
console.log(`Ready. ${Object.keys(files).length} files. Read ${path.join(out,'START.md')} next.`)

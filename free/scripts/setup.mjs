#!/usr/bin/env node
// Checks the video tools and downloads only what is missing. In Claude's own workspace there is usually nothing to download.
import fs from 'node:fs';import {spawnSync} from 'node:child_process';import {depsDir,state} from './tools.mjs';import {voiceReady,installVoice} from './voice.mjs';
const deps=depsDir(),win=process.platform==='win32',run=(c,a)=>spawnSync(c,a,{cwd:deps,stdio:'inherit',shell:win}).status===0;
if(+process.versions.node.split('.')[0]<18){console.error('Problem: Node 18 or newer is needed. Get it from https://nodejs.org');process.exit(1)}
if(process.argv.includes('--voice')){if(!voiceReady(deps)){const e=installVoice(deps);if(e){console.error('Problem: '+e+'.');process.exit(1)}}console.log('Voice ready.');process.exit(0)}
let s=state(deps);const ok=()=>s.video&&s.drawing&&s.browser;
if(ok()){console.log('Ready. Nothing to install.');process.exit(0)}
if(process.argv.includes('--check')){console.log('Missing: '+Object.entries(s).filter(([,v])=>!v).map(([k])=>k).join(', '));process.exit(0)}
fs.mkdirSync(deps,{recursive:true});const want=[];if(!s.drawing)want.push('playwright@^1.48.0');if(!s.video)want.push('ffmpeg-static@^5.2.0');
if(want.length&&!run('npm',['install','--no-audit','--no-fund','--prefix',deps,...want])){console.error('Problem: the download failed. Check your internet connection and try again.');process.exit(1)}
s=state(deps);if(!s.browser){run('npx',['playwright','install','chromium']);s=state(deps)}
console.log(ok()?'Ready.':'Problem: still missing '+Object.entries(s).filter(([,v])=>!v).map(([k])=>k).join(', ')+'. If it is the browser, install Google Chrome and run this again.');process.exit(ok()?0:1);

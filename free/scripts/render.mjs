#!/usr/bin/env node
// Turns reel.json into reel.mp4, cover.png and one still per scene.
import fs from 'node:fs';import path from 'node:path';import {spawn,spawnSync} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';import {depsDir,ffmpeg,browser} from './tools.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),a=process.argv.slice(2),deps=depsDir(),has=f=>a.includes(f),val=f=>has(f)?a[a.indexOf(f)+1]:null;
const die=m=>{console.error('Problem: '+m);process.exit(1)};
const file=a[0]&&!a[0].startsWith('--')?path.resolve(a[0]):die('give me the path to reel.json');if(!fs.existsSync(file))die('cannot find '+file);
const dir=path.dirname(file);let reel;try{reel=JSON.parse(fs.readFileSync(file,'utf8'))}catch(e){die('reel.json is not valid: '+e.message)}
let brand=reel.brand;if(typeof brand==='string'){const p=path.resolve(dir,brand);if(!fs.existsSync(p))die('cannot find the brand file '+p);brand=JSON.parse(fs.readFileSync(p,'utf8'))}
const colors={bg:'#080D0D',text:'#FFFFFF',accent:'#BBEA3E',panel:'#1B2527',...(brand?.colors||{})};for(const[k,v]of Object.entries(colors))if(!/^#[0-9a-f]{6}$/i.test(v))die(`colour "${k}" must look like #1A2B3C`);
const scenes=reel.scenes||[];if(!scenes.length)die('there are no scenes');
const need={title:['lines'],prompt:['lines','prompt'],list:['heading','items'],same:['heading'],compare:['left','right'],flow:['heading','steps'],number:['value','label'],cta:['word']};
scenes.forEach((s,i)=>{if(!need[s.type])die(`scene ${i+1}: unknown type "${s.type}"`);for(const f of need[s.type])if(!s[f])die(`scene ${i+1} (${s.type}) needs "${f}"`)});
const ff=ffmpeg(deps);if(!ff)die('the video tool is missing. Run setup.mjs first.');
const len=f=>{const m=String(spawnSync(ff,['-i',f]).stderr).match(/Duration: (\d+):(\d+):([\d.]+)/);if(!m)die('cannot read the audio file '+f);return +m[1]*3600+ +m[2]*60+ +m[3]};
const words=s=>(s.say||'').split(/\s+/).filter(Boolean).length;let clips=[],audio=val('--audio');
if(has('--voice')){
  for(let d=dir;;d=path.dirname(d)){const p=path.join(d,'.env');if(fs.existsSync(p)){for(const l of fs.readFileSync(p,'utf8').split('\n')){const m=l.match(/^\s*(ELEVENLABS_\w+)\s*=\s*"?([^"\s]+)/);if(m)process.env[m[1]]??=m[2]}break}if(d===path.dirname(d))break}
  const key=process.env.ELEVENLABS_API_KEY,v=process.env.ELEVENLABS_VOICE_ID;if(!key||!v)die('put ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in ampcart/.env');fs.mkdirSync(path.join(dir,'voice'),{recursive:true});
  for(const[i,s]of scenes.entries()){if(!s.say)continue;const r=await fetch('https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(v),{method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({text:s.say,model_id:'eleven_multilingual_v2'})});if(!r.ok)die(`ElevenLabs said ${r.status}. Check the key, the voice ID and your credits.`);const f=path.join(dir,'voice',`${i+1}.mp3`);fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()));clips[i]=f;s.speech=len(f);s.dur=s.speech+.3}
}else if(audio){audio=path.resolve(audio);if(!fs.existsSync(audio))die('cannot find '+audio);const T=len(audio),W=scenes.reduce((n,s)=>n+words(s),0)||1;scenes.forEach(s=>{s.dur=T*words(s)/W;s.speech=s.dur})}
scenes.forEach(s=>{s.dur??=s.seconds||Math.max(2,words(s)/2.6+.4);s.speech??=s.dur-.3});
const b=await browser(deps);if(!b)die('the drawing tools are missing. Run setup.mjs first.');
const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto(pathToFileURL(path.join(here,'engine.html')).href);const T=await p.evaluate(d=>window.init(d),{colors,scenes,look:reel.look});await p.evaluate(()=>document.fonts.ready);
let t=0,warn=0;for(const[i,s]of scenes.entries()){await p.evaluate(x=>window.seek(x),t+s.dur*.9);const o=await p.evaluate(()=>window.over());if(o.length){warn++;console.log(`Check scene ${i+1}: text may not fit -> ${o.join(' | ')}`)}await p.screenshot({path:path.join(dir,`scene-${i+1}.png`)});t+=s.dur}
await p.evaluate(x=>window.seek(x),scenes[0].dur*.9);await p.evaluate(()=>{for(const i of['cap','bar','track'])document.getElementById(i).style.visibility='hidden'});await p.screenshot({path:path.join(dir,'cover.png')});await p.evaluate(()=>{for(const i of['cap','bar','track'])document.getElementById(i).style.visibility=''});
if(has('--stills')){await b.close();console.log(`Stills ready, ${T.toFixed(1)} seconds planned, ${warn} warning(s).`);process.exit(0)}
const fps=30,N=Math.round(T*fps),out=path.join(dir,'reel.mp4');let ins=[],fl=[],st=0;if(clips.some(Boolean)){let n=1,l=[];scenes.forEach((s,i)=>{if(clips[i]){ins.push('-i',clips[i]);fl.push(`[${n}]adelay=${Math.round(st*1000)}:all=1[a${n}]`);l.push(`[a${n}]`);n++}st+=s.dur});fl.push(`${l.join('')}amix=inputs=${l.length}:normalize=0[a]`)}else if(audio){ins=['-i',audio];fl=['[1]anull[a]']}
const f=spawn(ff,['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','-',...ins,...(fl.length?['-filter_complex',fl.join(';'),'-map','0:v','-map','[a]','-c:a','aac','-b:a','192k']:[]),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','18','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-t',T.toFixed(3),'-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
const done=new Promise((y,n)=>f.on('close',c=>c?n(new Error('ffmpeg stopped')):y()));for(let i=0;i<N;i++){await p.evaluate(x=>window.seek(x),i/fps);const j=await p.screenshot({type:'jpeg',quality:92});if(!f.stdin.write(j))await new Promise(r=>f.stdin.once('drain',r));if(i%90===0)process.stdout.write(`\r${Math.round(i/N*100)}%`)}f.stdin.end();await done;await b.close();console.log(`\rDone: ${out} (${T.toFixed(1)} seconds)`);

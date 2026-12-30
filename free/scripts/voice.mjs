// The free built-in voice: Michael, an American man. Runs on this computer or in Claude's own workspace. No account, no key, no fee.
// Speech model: Kokoro-82M (Apache-2.0). It is downloaded once from npm and checked before it is used.
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const win=process.platform==='win32',VOICE='am_michael',SHA='fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478';
const PACKAGES=['kokoro-js@1.2.1','kokoro-q8-shards@1.0.0','onnxruntime-node@1.21.0'];
// The sounds the model knows, each with its number.
const VOCAB={";":1,":":2,",":3,".":4,"!":5,"?":6,"—":9,"…":10,"\"":11,"(":12,")":13,"“":14,"”":15," ":16,"̃":17,"ʣ":18,"ʥ":19,"ʦ":20,"ʨ":21,"ᵝ":22,"ꭧ":23,"A":24,"I":25,"O":31,"Q":33,"S":35,"T":36,"W":39,"Y":41,"ᵊ":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"ɑ":69,"ɐ":70,"ɒ":71,"æ":72,"β":75,"ɔ":76,"ɕ":77,"ç":78,"ɖ":80,"ð":81,"ʤ":82,"ə":83,"ɚ":85,"ɛ":86,"ɜ":87,"ɟ":90,"ɡ":92,"ɥ":99,"ɨ":101,"ɪ":102,"ʝ":103,"ɯ":110,"ɰ":111,"ŋ":112,"ɳ":113,"ɲ":114,"ɴ":115,"ø":116,"ɸ":118,"θ":119,"œ":120,"ɹ":123,"ɾ":125,"ɻ":126,"ʁ":128,"ɽ":129,"ʂ":130,"ʃ":131,"ʈ":132,"ʧ":133,"ʊ":135,"ʋ":136,"ʌ":138,"ɣ":139,"ɤ":140,"χ":142,"ʎ":143,"ʒ":147,"ʔ":148,"ˈ":156,"ˌ":157,"ː":158,"ʰ":162,"ʲ":164,"↓":169,"→":171,"↗":172,"↘":173,"ᵻ":177};
const home=deps=>path.join(deps,'voice'),modelFile=deps=>path.join(home(deps),'kokoro-q8.onnx');
export const voiceReady=deps=>fs.existsSync(modelFile(deps))&&fs.existsSync(path.join(home(deps),'node_modules','kokoro-js','package.json'));
export function installVoice(deps){
  const dir=home(deps);fs.mkdirSync(dir,{recursive:true});if(!fs.existsSync(path.join(dir,'package.json')))fs.writeFileSync(path.join(dir,'package.json'),'{"private":true}');
  if(spawnSync('npm',['install','--ignore-scripts','--no-audit','--no-fund','--loglevel=error',...PACKAGES],{cwd:dir,stdio:['ignore','ignore','inherit'],shell:win}).status!==0)return'the voice download failed. Check the internet connection and try again';
  const parts=path.join(dir,'node_modules','kokoro-q8-shards'),data=Buffer.concat([0,1,2,3,4,5].map(i=>fs.readFileSync(path.join(parts,`kokoro-q8.part${i}.bin`))));
  if(createHash('sha256').update(data).digest('hex')!==SHA)return'the voice download does not match the original, so it was not used';
  fs.writeFileSync(modelFile(deps),data);fs.rmSync(parts,{recursive:true,force:true});return null}
export async function loadVoice(deps){
  const req=createRequire(path.join(home(deps),'x.js')),ort=req('onnxruntime-node');
  const {KokoroTTS}=await import(pathToFileURL(path.join(home(deps),'node_modules','kokoro-js','dist','kokoro.js')).href);
  const session=await ort.InferenceSession.create(modelFile(deps),{logSeverityLevel:3});
  const tokenizer=p=>{const ids=[0,...[...p].map(c=>VOCAB[c]).filter(n=>n!==undefined).slice(0,510),0];return{input_ids:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length])}};
  const model=async({input_ids,style,speed})=>{const f=t=>new ort.Tensor('float32',Float32Array.from(t.data),[...t.dims]),r=await session.run({input_ids,style:f(style),speed:f(speed)});return{waveform:r[session.outputNames[0]]}};
  const tts=new KokoroTTS(model,tokenizer);
  return async(text,file)=>{const a=await tts.generate(text,{voice:VOICE});fs.writeFileSync(file,wav(a.audio,24000))}}
// Trims the silence at both ends, then writes an ordinary 16-bit WAV file.
function wav(x,rate){let s=0,e=x.length;while(s<e&&Math.abs(x[s])<.01)s++;while(e>s&&Math.abs(x[e-1])<.01)e--;s=Math.max(0,s-rate*.04|0);e=Math.min(x.length,e+rate*.12|0);const n=e-s,b=Buffer.alloc(44+n*2);
  b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x[s+i]))*32767),44+i*2);return b}

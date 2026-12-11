(()=>{
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d',{alpha:false}),CW=1280,CH=720;let W=1280,H=720;
let RS=1; // render scale: canvas pixels per logical pixel (set by the graphics quality)
const $=id=>document.getElementById(id);
 function isPersistentLocalKey(key){return key.indexOf('neonOrbitRedeem_')===0}
const readNum=(k,d,lo,hi)=>{let v=Number(localStorage.getItem(k));return Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):d};
const readList=(k,d)=>{try{let v=JSON.parse(localStorage.getItem(k));return Array.isArray(v)?v:d}catch(e){return d}};
// Original procedural sci-fi soundtrack. Web Audio starts after the first user gesture.
let audioCtx=null,musicMaster=null,sfxMaster=null,musicTimer=null,musicTrack='off',musicStep=0;
let sfxVolume=readNum('neonOrbitSfxVolume',80,0,100),sfxMuted=localStorage.getItem('neonOrbitSfxMuted')==='true';
let musicVolume=readNum('neonOrbitMusicVolume',80,0,100),musicMuted=localStorage.getItem('neonOrbitMusicMuted')==='true';
function initAudio(){if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=new AC();musicMaster=audioCtx.createGain();musicMaster.gain.value=(musicMuted?0:musicVolume/100)*1.0;musicMaster.connect(audioCtx.destination);sfxMaster=audioCtx.createGain();sfxMaster.gain.value=sfxMuted?0:sfxVolume/100*0.85;sfxMaster.connect(audioCtx.destination)}if(audioCtx.state==='suspended')audioCtx.resume();}
// Make sure the first click or key press wakes the audio context, so SFX are never silent after opening index.html.
window.addEventListener('pointerdown',initAudio,{once:true});window.addEventListener('keydown',initAudio,{once:true});
function note(freq,duration,wave,when,level){if(!audioCtx||!musicMaster||musicMuted||musicVolume<=0)return;let o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=wave;o.frequency.setValueAtTime(freq,when);g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(level,when+.025);g.gain.exponentialRampToValueAtTime(.0001,when+duration);o.connect(g);g.connect(musicMaster);o.start(when);o.stop(when+duration+.03)}
const menuNotes=[220,277.18,329.63,440,329.63,277.18,246.94,329.63],battleNotes=[110,164.81,220,164.81,130.81,196,261.63,196,98,146.83,196,146.83,123.47,185,246.94,185];
function musicTick(){if(!audioCtx||musicTrack==='off')return;if(musicTrack==='eclipse')return;if(musicTrack==='insectFrost')return;if(musicTrack==='insectTheme')return;if(musicTrack==='shadow'){shadowTick(musicStep++,audioCtx.currentTime+.025);return}if(musicTrack==='lastPiece'){lastPieceTick(musicStep++,audioCtx.currentTime+.025);return}let battle=musicTrack==='battle',seq=battle?battleNotes:menuNotes,step=musicStep++%(battle?16:8),now=audioCtx.currentTime+.025;let f=seq[step];if(battle){note(f/2,.34,'sawtooth',now,.16);note(f,.19,'triangle',now,.075);if(step%2===0){note(f*2,.14,'square',now,.035);note(f*1.5,.22,'sine',now+.11,.025)}}else{note(f,.58,'sine',now,.07);note(f*2,.24,'triangle',now+.04,.035);if(step===0||step===4)note(f/2,.7,'triangle',now,.055)} }
let _eclipseSfxAudio=null;
const ECLIPSE_TRACK_URL='public/eclipseDomain.mp3',ECLIPSE_TRACK_SECONDS=35;
function eclipseSfxVolume(){return (sfxMuted?0:sfxVolume/100)*.33}
/* King of Curses · Dismantle cut sample (short HTMLAudio pool so rapid cuts can overlap) */
const DISMANTLE_CUT_URL='public/dismantleCut.mp3';
let _dismantleVoices=[],_dismantleVoice=0;
function dismantleCutVolume(scale){return (sfxMuted?0:sfxVolume/100)*.55*(scale||1)}
function newDismantleVoice(){let a=new Audio(DISMANTLE_CUT_URL);a.preload='auto';a.addEventListener('error',()=>console.warn('Dismantle cut audio failed to load',a.error));return a}
function playDismantleCut(scale){if(sfxMuted||sfxVolume<=0)return;if(!_dismantleVoices.length)for(let i=0;i<6;i++)_dismantleVoices.push(newDismantleVoice());let a=_dismantleVoices[_dismantleVoice++%_dismantleVoices.length];a._cutScale=scale||1;try{a.currentTime=0}catch(e){}a.volume=dismantleCutVolume(a._cutScale);let p=a.play();if(p&&p.catch)p.catch(()=>{})}
/* Malevolent Shrine charge · 2s–6s of the domain-expansion theme, fading in and out.
   Open Furnace · 2s–5s of the fuga theme across the 3s charge.
   Both play through <audio> elements so they also work when index.html is opened straight from disk (fetch is blocked on file://). */
const DOMAIN_EXPANSION_URL='public/domainexpansionsukuna.mp3',DOMAIN_EXPANSION_START=2,DOMAIN_EXPANSION_END=6;
const FUGA_URL='public/fugaSukuna.mp3',FUGA_START=2,FUGA_END=5;
let _sectionSfx=[];
function playAudioSection(url,start,end,peak,fadeIn,fadeOut){
 initAudio();if(sfxMuted||sfxVolume<=0)return;
 try{
  let a=new Audio(url);a.preload='auto';
  let ready=()=>{try{a.currentTime=start}catch(e){};let p=a.play();if(p&&p.catch)p.catch(()=>{});
   let t0=performance.now(),iv=setInterval(()=>{
    let tcur=a.currentTime,v=Math.min(1,Math.max(0,(tcur-start)/(fadeIn||.35)))*Math.min(1,Math.max(0,(end-tcur)/(fadeOut||.45)));
    a.volume=Math.max(0,Math.min(1,v))*peak*(sfxMuted?0:sfxVolume/100);
    if(tcur>=end-.02||a.ended||(a.paused&&performance.now()-t0>3000)){try{a.pause()}catch(e){};clearInterval(iv);_sectionSfx=_sectionSfx.filter(x=>x!==a)}
   },50);
   _sectionSfx.push(a)};
  a.addEventListener('error',()=>console.warn('SFX failed to load',url,a.error));
  if(a.readyState>=1)ready();else a.addEventListener('loadedmetadata',ready,{once:true});
 }catch(e){}
}
function playDomainExpansionSfx(){playAudioSection(DOMAIN_EXPANSION_URL,DOMAIN_EXPANSION_START,DOMAIN_EXPANSION_END,.85,.5,.4)}
function playFugaSfx(){playAudioSection(FUGA_URL,FUGA_START,FUGA_END,.8,.35,.45)}
function stopEclipseAudio(){let a=_eclipseSfxAudio;_eclipseSfxAudio=null;if(a){try{a.pause();a.currentTime=0;}catch(e){}}}
function newEclipseAudio(volume){let a=new Audio(ECLIPSE_TRACK_URL);a.preload='auto';a.loop=false;a.volume=volume;a.currentTime=0;
 a.addEventListener('timeupdate',()=>{if(a.currentTime>=ECLIPSE_TRACK_SECONDS){a.pause();a.currentTime=ECLIPSE_TRACK_SECONDS;}});a.addEventListener('error',()=>{console.warn('Eclipse domain audio failed to load',a.error)});return a}
function eclipsePlay(a){let playing=a.play();if(playing&&playing.catch)playing.catch(err=>{console.warn('Eclipse domain audio playback rejected',err);let retry=()=>{window.removeEventListener('pointerdown',retry);window.removeEventListener('keydown',retry);if(_eclipseSfxAudio!==a)return;a.volume=eclipseSfxVolume();eclipsePlay(a)};window.addEventListener('pointerdown',retry);window.addEventListener('keydown',retry)})}
function primeEclipseAudio(){if(!audioCtx)initAudio();if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();if(_eclipseSfxAudio&&!_eclipseSfxAudio.paused)return;stopEclipseAudio();let a=newEclipseAudio(0);_eclipseSfxAudio=a;eclipsePlay(a)}
function playEclipseAudio(){if(!audioCtx)initAudio();if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();let a=_eclipseSfxAudio;if(!a){a=newEclipseAudio(0);_eclipseSfxAudio=a}try{a.currentTime=0}catch(e){}a.volume=eclipseSfxVolume();if(a.paused)eclipsePlay(a)}
/* Insect Frost · Trial 3 Ice Demon wave theme (full mp3) */
const INSECT_FROST_URL='public/insectFrostTheme.mp3';
let _insectFrostAudio=null;
function insectFrostVolume(){return (musicMuted?0:musicVolume/100)*.54}
function insectFrostPlay(a){let p=a.play();if(p&&p.catch)p.catch(err=>{console.warn('Insect Frost theme playback rejected',err);let retry=()=>{window.removeEventListener('pointerdown',retry);window.removeEventListener('keydown',retry);if(_insectFrostAudio!==a)return;a.volume=insectFrostVolume();insectFrostPlay(a)};window.addEventListener('pointerdown',retry);window.addEventListener('keydown',retry)})}
function playInsectFrostAudio(){if(!audioCtx)initAudio();if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();let a=_insectFrostAudio;if(!a){a=new Audio(INSECT_FROST_URL);a.preload='auto';a.loop=true;a.addEventListener('error',()=>console.warn('Insect Frost theme failed to load',a.error));_insectFrostAudio=a}a.volume=insectFrostVolume();if(a.paused)insectFrostPlay(a)}
function stopInsectFrostAudio(){let a=_insectFrostAudio;_insectFrostAudio=null;if(a){try{a.pause();a.currentTime=0}catch(e){}}}
/* Insect Theme · Poison Injection mode theme (full mp3, never plays over Trial 3 wave 3) */
const INSECT_THEME_URL='public/insectTheme.mp3';
let _insectThemeAudio=null;
function insectThemeVolume(){return (musicMuted?0:musicVolume/100)*.54}
function insectThemePlay(a){let p=a.play();if(p&&p.catch)p.catch(err=>{console.warn('Insect theme playback rejected',err);let retry=()=>{window.removeEventListener('pointerdown',retry);window.removeEventListener('keydown',retry);if(_insectThemeAudio!==a)return;a.volume=insectThemeVolume();insectThemePlay(a)};window.addEventListener('pointerdown',retry);window.addEventListener('keydown',retry)})}
function playInsectThemeAudio(){if(!audioCtx)initAudio();if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();let a=_insectThemeAudio;if(!a){a=new Audio(INSECT_THEME_URL);a.preload='auto';a.loop=true;a.addEventListener('error',()=>console.warn('Insect theme failed to load',a.error));_insectThemeAudio=a}a.volume=insectThemeVolume();if(a.paused)insectThemePlay(a)}
function stopInsectThemeAudio(){let a=_insectThemeAudio;_insectThemeAudio=null;if(a){try{a.pause();a.currentTime=0}catch(e){}}}
function setMusic(track){initAudio();if(!audioCtx)return;if(musicTrack===track&&(musicTimer||(track==='eclipse'&&_eclipseSfxAudio&&!_eclipseSfxAudio.paused)||(track==='insectFrost'&&_insectFrostAudio&&!_insectFrostAudio.paused)||(track==='insectTheme'&&_insectThemeAudio&&!_insectThemeAudio.paused)))return;if(musicTimer)clearInterval(musicTimer);musicTimer=null;if(track!=='eclipse')stopEclipseAudio();if(track!=='insectFrost')stopInsectFrostAudio();if(track!=='insectTheme')stopInsectThemeAudio();musicTrack=track;musicStep=0;if(track==='off')return;if(track==='eclipse'){playEclipseAudio();return}if(track==='insectFrost'){playInsectFrostAudio();return}if(track==='insectTheme'){playInsectThemeAudio();return}musicTick();musicTimer=setInterval(musicTick,track==='shadow'?200:track==='lastPiece'?160:track==='battle'?185:310)}
function stopMusic(){if(musicTimer)clearInterval(musicTimer);musicTimer=null;stopEclipseAudio();stopInsectFrostAudio();stopInsectThemeAudio();musicTrack='off'}
function applyMusicSettings(){if(musicMaster)musicMaster.gain.setTargetAtTime((musicMuted?0:musicVolume/100)*1.0,audioCtx.currentTime,.04);if(_insectFrostAudio){try{_insectFrostAudio.volume=insectFrostVolume()}catch(e){}}if(_insectThemeAudio){try{_insectThemeAudio.volume=insectThemeVolume()}catch(e){}}}

let touchMove=null;
let state='menu',last=0,keys={},particles=[],texts=[],rings=[],stars=[],skinImpacts=[],weaponFlashes=[];
const LAST_STAGE=40,CHAPTER3={
 21:{name:'RIFT BREACH',reward:60,types:['gunner','gunner','swordman']},
 22:{name:'STATIC',reward:60,types:['swordman','sniper','swordman']},
 23:{name:'FAULT LINE',reward:65,types:['detonator','gunner','gunner','detonator']},
 24:{name:'VOID TIDE',reward:65,types:['brute','swordman','swordman']},
 25:{name:'EVENT HORIZON',reward:70,types:['sniper','minibrute','sniper']},
 26:{name:'SPLINTERED',reward:70,types:['swordman','swordman','detonator','detonator','swordman']},
 27:{name:'COLLAPSE',reward:75,types:['minibrute','minibrute','gunner','sniper']},
 28:{name:'WARP STORM',reward:75,types:['detonator','sniper','detonator','sniper','gunner']},
 29:{name:'THE SEAL',reward:80,types:['minibrute','detonator','sniper','swordman','gunner']},
 30:{name:'THE RIFT',reward:150,types:['master','minibrute','minibrute']} /* PLACEHOLDER rosters - swap in Chapter 3 enemies later */
},CHAPTER2={11:{name:'CROSSFIRE',reward:25,types:['gunner','swordman','gunner']},12:{name:'BLADE STORM',reward:30,types:['swordman','swordman','swordman']},13:{name:'FULL ASSAULT',reward:40,types:['gunner','swordman','gunner','swordman']}},
CHAPTER4={
 31:{name:'VERDANT RECLAIM',reward:90,types:['lurker','sniper','sniper','sniper']},
 32:{name:'OVERGROWTH',reward:95,types:['lurker','lurker','lurker']},
 33:{name:'CANOPY',reward:100,types:['thornsplitter']},
 34:{name:'ROOT SURGE',reward:105,types:['thornsplitter','thornsplitter','lurker','lurker']},
 35:{name:'VINE MAZE',reward:110,types:['skirmisher','skirmisher']},
 36:{name:'BLOOMING SCAR',reward:115,types:[]},
 37:{name:'FERAL STAGE',reward:120,types:[]},
 38:{name:'SPORE STORM',reward:130,types:[]},
 39:{name:'THE TANGLE',reward:140,types:[]},
 40:{name:'BLOOM COLOSSUS',reward:250,types:[]}
};
const stageLabel=s=>s===101?'TRIAL 1':s===102?'TRIAL 2':s===103?'TRIAL 3':s>30?'4-'+(s-30):s>20?'3-'+(s-20):s>10?'2-'+(s-10):String(s);
let chapter=1,stage=1,unlockedStage=readNum('neonOrbitUnlocked',1,1,LAST_STAGE),enemies=[];
let gameMode='campaign',infiniteWave=1,infiniteIntermission=0;
let infStats={waves:0,coins:0,kills:0},infStartCoins=0;
let coins=readNum('neonOrbitCoins',0,0,1e9),ownedWeapons=readList('neonOrbitWeapons',['basic']),equippedWeapon=localStorage.getItem('neonOrbitEquipped')||'basic',razorVariant=(localStorage.getItem('neonOrbitRazorVariant')==='shadow'?'shadow':'normal'),victoryPaid=false,shots=[],storms=[],slashes=[],slashWaves=[],beams=[],traps=[],homingActive=0,homingTarget=null,weaponCd=0,skillCd=0;
// ---------- Graphics quality presets ----------
// res: canvas resolution · glow: shadow blur strength · parts: burst size · thin: share of other particles kept
const QUALITY={
 // res/resMin: canvas scale (auto-adjusts between them) · glow: shadow blur strength · parts/thin/max*: effect budget · fpsCap: render cap
 low:   {res:.6,resMin:.4,glow:0,  pglow:false,parts:.12,thin:.18,maxP:28,  maxR:3, maxT:4, shake:0,  flash:0,  stars:0,  lite:true, mid:false,bloom:false,motes:0, impact:false,extra:false,fpsCap:30,hint:'LOW · SMOOTHEST · LOWEST RESOLUTION (AUTO-LOWERS FURTHER), NO GLOW, NO SHAKE, 30 FPS RENDER, MINIMAL EFFECTS AND MENU ANIMATIONS'},
 medium:{res:1,  resMin:.72,glow:.3,pglow:false,parts:.55,thin:.6, maxP:150,maxR:12,maxT:14,shake:.6, flash:.6, stars:.7, lite:false,mid:true, bloom:false,motes:0, impact:false,extra:false,fpsCap:60,hint:'MEDIUM · BALANCED · SOFT GLOW AND FULL SKIN EFFECTS, CHEAPER PARTICLES, AUTO-ADJUSTS RESOLUTION TO STAY SMOOTH'},
 high:  {res:1.5,resMin:1,  glow:1, pglow:true, parts:1.5,thin:1,  maxP:1100,maxR:80,maxT:40,shake:1,  flash:1,  stars:1.5,lite:false,mid:false,bloom:true, motes:70,impact:true, extra:true, fpsCap:0, hint:'HIGH · LAPTOP / PC ONLY · FULL HD, BLOOM, DYNAMIC LIGHTING, MOTION TRAILS, LOW-HP GLOW AND EXTRA ANIMATIONS'}};
const isMobileDev=matchMedia('(pointer: coarse)').matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const defaultFx=()=>isMobileDev?'medium':'high';
const MOBILE_QUALITY={...QUALITY.medium,res:.78,resMin:.56,glow:.18,parts:.4,thin:.48,maxP:90,maxR:8,maxT:10,stars:.4};
const qualityForFx=value=>isMobileDev&&value==='medium'?MOBILE_QUALITY:QUALITY[value]||QUALITY.high;
let fx=localStorage.getItem('neonOrbitFX');if(!QUALITY[fx]||(fx==='high'&&isMobileDev))fx=defaultFx();let Q=qualityForFx(fx);
let fpsSetting=readNum('neonOrbitFPS',60,0,120),shake=0,elapsed=0,playerStun=0;
let accShake=localStorage.getItem('neonOrbitAccShake')!=='false',accFlash=localStorage.getItem('neonOrbitAccFlash')!=='false';
function flashMul(){return (Q.flash||0)*(accFlash?1:0)}
function saveAccessibility(){localStorage.setItem('neonOrbitAccShake',accShake?'true':'false');localStorage.setItem('neonOrbitAccFlash',accFlash?'true':'false')}
let skinAbilityCd=0,skinAbilityDuration=0,thunderTimer=10,freezeReady=0,poisonReady=0,projectionFrameCd=0,blackholes=[],toxicClouds=[],poisoned=[];
let flameTrails=[],infernoTrailActive=false,novaBalls=[],burning=[],lightningStrikes=[],meteorCharge=0,meteorImpact=null;
let enemyShots=[],enemySlashes=[];
let shadowDomains=[];let shadowCut=null;let absoluteAuraT=0;let shadowMana=100;const SHADOW_MANA_MAX=100;let shadowSystemOpen=false;let shadowSystemCd=0;
let axePassiveStacks=0,axePassiveTimer=0;
// Special enemies. Cooldowns are in seconds.
const FOES={gunner:{name:'GUNNER',hp:110,speed:4.5,aggressive:true,skill:false,attackCd:3,skillCd:10,firstAttack:1.2,firstSkill:5},
 swordman:{name:'SWORDMAN',hp:110,speed:5.2,aggressive:true,skill:false,attackCd:3,skillCd:10,firstAttack:.8,firstSkill:4},
 master:{name:'MASTER SWORDMAN',hp:320,speed:3,aggressive:true,skill:false,attackCd:2.8,skillCd:7,firstAttack:2.2,firstSkill:7,firstRush:6,r:81}};
function foeLabel(){if(enemies.some(e=>e.iceDemon))return 'ICE DEMON';let c={};for(let e of enemies)if(e.type&&!e.shadowAlly){let k=e.mini?'minibrute':e.type;c[k]=(c[k]||0)+1}return Object.keys(c).map(k=>(c[k]>1?c[k]+'× ':'')+FOES[k].name).join(' + ')}
const SWORD_REACH=118,LASER_SPEED=12;
let chronoPassiveTimer=15,chronoBarrier=0,timeStopActive=0,flameSample=0,chronoStacks=0,chronoStackTimer=10,chronoShards=[],chronoDomain=null,chronoPulse=0;
let blossomPetals=[],blossomShock=0,blossomHits=[],blossomTrail=[],blossomTrailCd=0,rustBarrierT=0,rustBarrierHp=0,rustBarrierCd=0,magneticField=null,projectionFrames=[],frameShatters=[],projectionRush=null,acceleration=null,accelInvuln=0,frameEscape=null,frameEscapeCd=0,frameEscapeGrace=0,selfProjectionStacks=0,selfProjectionTimer=5,selfProjectionFrameTimer=1,selfProjectionFrames=[],rushTrail=[],abyssChains=[],abyssPortal=null,abyssSerpent=null,abyssSwarmCast=null,abyssSwarmFish=[],abyssMarks=[],abyssalPassiveTimer=15,graveTempo=0,gravePulseCd=0,graveNotes=[],graveRequiemCast=null,graveHeartCd=20,graveMarks=[],graveDomain=null;
const skinData={default:{name:'Azure Ball',color:'#42ddff',glow:'#00cfff',accent:'#baf8ff',effect:''},plasma:{name:'Plasma Knight',color:'#a66bff',glow:'#762dff',accent:'#e5caff',effect:''},solar:{name:'Solar Flare',color:'#ffb52e',glow:'#ff6a00',accent:'#fff0a3',effect:''},void:{name:'Void Wraith',color:'#ed5cff',glow:'#a000ff',accent:'#ffd4ff',effect:''},verdant:{name:'Verdant Pulse',color:'#5dff9b',glow:'#00c86a',accent:'#caffdf',effect:''},prism:{name:'Prism Nova',color:'#ffffff',glow:'#55aaff',accent:'#ff8de7',effect:''},frost:{name:'Frostbite',color:'#8cecff',glow:'#168bff',accent:'#e5fbff',effect:''},thunder:{name:'Thunderstrike',color:'#ffe45c',glow:'#806bff',accent:'#ffffff',effect:''},inferno:{name:'Inferno Core',color:'#ff6238',glow:'#e51b12',accent:'#ffd18a',effect:''},toxic:{name:'Toxic Mirage',color:'#c7ff35',glow:'#55c900',accent:'#edff9e',effect:''},chrono:{name:'Chrono Breaker',color:'#55ffe0',glow:'#00a9a2',accent:'#e0fff9',effect:''},blossom:{name:'Blossom Vale',color:'#ffb7d5',glow:'#ff6fae',accent:'#fff0f6',effect:''},rust:{name:'Rust Monarch',color:'#d46a3a',glow:'#8a3b1d',accent:'#ffd0a8',effect:''},projection:{name:'Projection Frame',color:'#ffe45c',glow:'#ffb800',accent:'#5ab6ff',effect:''},abyssal:{name:'Abyssal Choir',color:'#47d7c6',glow:'#0d7f8f',accent:'#cffff7',effect:'',},gravebeat:{name:'Gravebeat Requiem',color:'#ff5f87',glow:'#ff1a3d',accent:'#ffffff',effect:''},shadow:{name:'Shadow Monarch',color:'#5f38a8',glow:'#32105f',accent:'#c7a1ff',effect:''},insecthashira:{name:'Insect Hashira',color:'#b781ff',glow:'#6d28d9',accent:'#f4eaff',effect:''},pride:{name:'The Pride',color:'#fff3b0',glow:'#ffb000',accent:'#ffffff',effect:''}};
let ownedSkins=readList('neonOrbitSkins',['default']).filter(id=>skinData[id]),equippedSkin=skinData[localStorage.getItem('neonOrbitEquippedSkin')]?localStorage.getItem('neonOrbitEquippedSkin'):'default',skinRollCount=0;if(!ownedSkins.includes('default'))ownedSkins.unshift('default');
// Trial 1 is a permanent clear. Restore The Pride if an older save dropped it from the skin list.
if(localStorage.getItem('neonOrbitClr101')==='1'&&!ownedSkins.includes('pride')){ownedSkins.push('pride');try{localStorage.setItem('neonOrbitSkins',JSON.stringify(ownedSkins))}catch(e){}}
let newSkins=readList('neonOrbitNewSkins',[]).filter(id=>skinData[id]&&ownedSkins.includes(id));
let skinBadgeSeen=false;
function saveNewSkins(){localStorage.setItem('neonOrbitNewSkins',JSON.stringify(newSkins));updateSkinBadge()}
function updateSkinBadge(){let b=$('skinNewBadge');if(b)b.style.display=(newSkins.length&&!skinBadgeSeen)?'block':'none'}
const skinRarity={eclipse:'Secret',projection:'Secret',blossom:'Common',plasma:'Common',verdant:'Common',rust:'Rare',frost:'Rare',void:'Rare',inferno:'Rare',toxic:'Epic',thunder:'Epic',abyssal:'Legendary',solar:'Legendary',prism:'Legendary',gravebeat:'Mythic',chrono:'Mythic',insecthashira:'Exclusive',shadow:'Exclusive',pride:'Exclusive'};
const rarityRefund={Common:8,Rare:14,Epic:20,Legendary:35,Mythic:35,Secret:5000};
// COSMIC SHARDS: duplicate-gacha token in five rarity types. Spent on per-skin skill-tree upgrades. When everything is owned AND fully maxed, duplicates refund coins instead.
const SHARD_RARITIES=['Common','Rare','Epic','Legendary','Mythic'];
const SHARD_NAME={Common:'Common Shard',Rare:'Rare Shard',Epic:'Epic Shard',Legendary:'Legendary Shard',Mythic:'Mythic Shard'};
let shards=readShards();
function readShards(){let base={Common:0,Rare:0,Epic:0,Legendary:0,Mythic:0};let v=readObj('neonOrbitShards',{});for(let k of SHARD_RARITIES)base[k]=Math.max(0,Math.floor(Number(v[k])||0));return base}
function shardTotal(){return SHARD_RARITIES.reduce((n,k)=>n+(shards[k]||0),0)}
function saveShards(){localStorage.setItem('neonOrbitShards',JSON.stringify(shards));updateShardLabels()}
function updateShardLabels(){if(equippedSkin==='projection'){let b=$('skinShards');if(b)b.style.display='none';return;}let html=SHARD_RARITIES.map(k=>'<span class="shardchip r-'+k.toLowerCase()+'">'+SHARD_NAME[k]+' <b>'+(shards[k]||0)+'</b></span>').join('');let total='✦ '+shardTotal()+' COSMIC SHARDS';let b=$('skinShards');if(b){b.innerHTML=total+'<span class="shardchips">'+html+'</span>'}}
// Per-skin upgrade path shown as a skill tree. Each duplicate grants one shard matching its skin's rarity.
const SKIN_TREE_NODES=[
 {id:'core',name:'CORE BOOST',desc:'+15% DAMAGE · +50 MAX HP while this skin is equipped.',cost:3,req:[]},
 {id:'edge',name:'FLUX',desc:'-30% cooldown reduction.',cost:5,req:['core']},
 {id:'aura',name:'DRIFT',desc:'+40% movement speed.',cost:5,req:['core']},
 {id:'apex',name:'APEX',desc:'Skin-specific capstone passive.',cost:20,req:[],reqAny:['edge','aura']}
];
let skinUpgrades=readObj('neonOrbitSkinUpgrades',{});
let skinUpgradeCosts=readObj('neonOrbitSkinUpgradeCosts',{});
if(localStorage.getItem('neonOrbitApexCostV2')!=='1'){
 for(let id of Object.keys(skinUpgrades)){if(skinUpgrades[id]&&skinUpgrades[id].apex){if(!skinUpgradeCosts[id])skinUpgradeCosts[id]={};if(!skinUpgradeCosts[id].apex)skinUpgradeCosts[id].apex=8}}
 localStorage.setItem('neonOrbitApexCostV2','1');localStorage.setItem('neonOrbitSkinUpgradeCosts',JSON.stringify(skinUpgradeCosts))
}
function readObj(k,d){try{let v=JSON.parse(localStorage.getItem(k));return (v&&typeof v==='object'&&!Array.isArray(v))?v:d}catch(e){return d}}
function saveSkinUpgrades(){localStorage.setItem('neonOrbitSkinUpgrades',JSON.stringify(skinUpgrades))}
function saveSkinUpgradeCosts(){localStorage.setItem('neonOrbitSkinUpgradeCosts',JSON.stringify(skinUpgradeCosts))}
function nodeBought(skinId,nodeId){return !!(skinUpgrades[skinId]&&skinUpgrades[skinId][nodeId])}
const APEX_PASSIVES={
 default:{name:'Origin Guard',desc:'Take 15% less damage.'},
 plasma:{name:'Masterful Strikes',desc:'Trained Knight deals +5 additional melee damage (+12 total).'},
 solar:{name:'Solar Crown',desc:'Solar Burn deals 13 damage per second instead of 10.'},
 void:{name:'Event Horizon',desc:'Blackholes last 7 seconds and pull from a wider 275px radius.'},
 verdant:{name:'Deep Roots',desc:'Self Heal restores up to 50 HP and recharges in 10 seconds.'},
 prism:{name:'Refraction',desc:'Evasion chance rises to 25%; movement speed increases by 10%.'},
 frost:{name:'Permafrost',desc:'Freezing Touch recharges in 4.5 seconds instead of 5 seconds.'},
 thunder:{name:'Storm Conductor',desc:'Call of Thunder strikes every 8 seconds for 18 damage.'},
 inferno:{name:'Living Ember',desc:'Flame Trail lasts 6 seconds and deals 6 damage on contact.'},
 toxic:{name:'Virulent Strain',desc:'Adds a fourth Toxicity tick and recharges in 8 seconds.'},
 chrono:{name:'Temporal Reserve',desc:'Time Barrier recharges in 15 seconds and lasts 7 seconds.'},
 blossom:{name:'Eternal Bloom',desc:'Petals Draft slows 65% instead of 50%; Blooming Blossom cooldown 16s and larger radius.'},
 rust:{name:'Iron Monarch',desc:'Rusty Barrier absorbs +10 damage and Magnetic Field blast deals +10 damage.'},
 projection:{name:'Perfect Frame',desc:'Art of Projection frames last +1s and shatter for +10 damage. Projection Rush +10 damage.'},
 abyssal:{name:'Leviathan Choir',desc:'Abyssal Swarm releases 12 fish instead of 10; recharges in 18 seconds.'},
 gravebeat:{name:'Final Requiem',desc:'Requiem cooldown reduced to 8s; song-notes deal 12 damage.'},
insecthashira:{name:'Hundred-Legged Tempo',desc:'Centipede: Hundred-Legged Zigzag recharges in 24 seconds and poison damage rises to +45%.'},
};
// APEX additionally grants a small universal edge so the capstone is never worthless: +5% damage on top of each skin-specific effect.
function apexDamageMul(skinId=equippedSkin){return hasApex(skinId)?1.05:1}
const SKIN_TREE_PATHS={
 default:{edge:['PHASE CIRCUIT','Accelerates cooldown recovery by 30%.'],aura:['ORBITAL THRUST','Increases movement speed by 40%.']},
 plasma:{edge:['RAPID RECAST','Accelerates cooldown recovery by 30%.'],aura:['VIOLET SURGE','Increases movement speed by 40%.']},
 solar:{edge:['SUNFIRE RHYTHM','Accelerates cooldown recovery by 30%.'],aura:['SOLAR FLIGHT','Increases movement speed by 40%.']},
 void:{edge:['RIFT RECURRENCE','Accelerates cooldown recovery by 30%.'],aura:['GRAVITY WAKE','Increases movement speed by 40%.']},
 verdant:{edge:['LIFEBLOOM CYCLE','Accelerates cooldown recovery by 30%.'],aura:['ROOTSPRINT','Increases movement speed by 40%.']},
 prism:{edge:['PRISMATIC TEMPO','Accelerates cooldown recovery by 30%.'],aura:['SPECTRUM SHIFT','Increases movement speed by 40%.']},
 frost:{edge:['GLACIAL TEMPO','Accelerates cooldown recovery by 30%.'],aura:['BLIZZARD GLIDE','Increases movement speed by 40%.']},
 thunder:{edge:['STORM CYCLE','Accelerates cooldown recovery by 30%.'],aura:['LIGHTNING STEP','Increases movement speed by 40%.']},
 inferno:{edge:['EMBER RHYTHM','Accelerates cooldown recovery by 30%.'],aura:['CINDER RUSH','Increases movement speed by 40%.']},
 toxic:{edge:['VENOM CYCLE','Accelerates cooldown recovery by 30%.'],aura:['MIASMA FLOW','Increases movement speed by 40%.']},
 chrono:{edge:['TIME DILATION','Accelerates cooldown recovery by 30%.'],aura:['CHRONO SHIFT','Increases movement speed by 40%.']},
 blossom:{edge:['PETAL CADENCE','Accelerates cooldown recovery by 30%.'],aura:['BLOSSOM GALE','Increases movement speed by 40%.']},
 rust:{edge:['CORROSION CYCLE','Accelerates cooldown recovery by 30%.'],aura:['SCRAP SURGE','Increases movement speed by 40%.']},
 projection:{edge:['FRAME RECYCLE','Accelerates cooldown recovery by 30%.'],aura:['PHANTOM STEP','Increases movement speed by 40%.']},
 abyssal:{edge:['TIDAL RECURRENCE','Accelerates cooldown recovery by 30%.'],aura:['DEEP CURRENT','Increases movement speed by 40%.']},
 gravebeat:{edge:['BEAT RECYCLE','Accelerates cooldown recovery by 30%.'],aura:['TEMPO RUSH','Increases movement speed by 40%.']},
insecthashira:{edge:['SCALE DUST','Accelerates cooldown recovery by 30%.'],aura:['BUTTERFLY WINGS','Increases movement speed by 40%.']},
 shadow:{edge:['SHADOW RECYCLE','Accelerates cooldown recovery by 30%.'],aura:['UMBRAL DRIFT','Increases movement speed by 40%.']},
 pride:{edge:['ROYAL CADENCE','Accelerates cooldown recovery by 30%.'],aura:["LION'S STRIDE",'Increases movement speed by 40%.']}
}
function skinTreeNodeName(skinId,node){if(node.id==='apex')return (APEX_PASSIVES[skinId]||{}).name||node.name;let path=SKIN_TREE_PATHS[skinId]&&SKIN_TREE_PATHS[skinId][node.id];return path?path[0]:node.name}
function skinTreeNodeDesc(skinId,node){if(node.id==='apex')return ((APEX_PASSIVES[skinId]||{}).desc||node.desc)+' · +5% damage.';let path=SKIN_TREE_PATHS[skinId]&&SKIN_TREE_PATHS[skinId][node.id];return path?path[1]:node.desc}
function hasApex(skinId=equippedSkin){return !!APEX_PASSIVES[skinId]&&nodeBought(skinId,'apex')}
function meleeSkinBonus(skinId=equippedSkin){return skinId==='plasma'?7+(hasApex(skinId)?5:0):0}
function hasEdge(skinId=equippedSkin){return skinId!=='eclipse'&&skinId!=='pride'&&skinId!=='shadow'&&nodeBought(skinId,'edge')}
function hasAura(skinId=equippedSkin){return skinId!=='eclipse'&&skinId!=='pride'&&skinId!=='shadow'&&nodeBought(skinId,'aura')}
function cdMul(){return hasEdge()?1/0.7:1}              // EDGE: -30% cooldown reduction
function speedMul(){let m=(hasAura()?1.4:1)*(equippedSkin==='prism'&&hasApex('prism')?1.1:1);if(equippedSkin==='projection')m*=(1+selfProjectionStacks*.2);return m} // Skin path speed and Prism APEX
function hasCoreBoost(skinId=equippedSkin){return skinId!=='eclipse'&&skinId!=='pride'&&skinId!=='shadow'&&nodeBought(skinId,'core')}
function nodeUnlocked(skinId,node){return node.req.every(r=>nodeBought(skinId,r))&&(!node.reqAny||!node.reqAny.length||node.reqAny.some(r=>nodeBought(skinId,r)))}
function skinMaxed(skinId){if(!ownedSkins.includes(skinId)||skinId==='eclipse'||skinId==='pride'||skinId==='shadow'||skinId==='insecthashira')return false;let core=nodeBought(skinId,'core'),path=nodeBought(skinId,'edge')||nodeBought(skinId,'aura'),apex=nodeBought(skinId,'apex');return core&&path&&apex}
function isFullyMaxed(){let pool=Object.keys(skinData).filter(id=>id!=='eclipse'&&id!=='pride'&&id!=='shadow');return pool.every(id=>ownedSkins.includes(id))&&pool.every(id=>skinMaxed(id))}
function buySkinNode(skinId,nodeId){let node=SKIN_TREE_NODES.find(n=>n.id===nodeId);if(!node||!ownedSkins.includes(skinId)||skinId==='eclipse'||skinId==='pride'||skinId==='shadow'||skinId==='insecthashira')return;
 if(!skinUpgrades[skinId])skinUpgrades[skinId]={};if(nodeBought(skinId,nodeId))return;if(!nodeUnlocked(skinId,node)){toast('UNLOCK PRIOR NODES FIRST');return}
 if(nodeId==='edge'&&nodeBought(skinId,'aura')){toast('CHOOSE ONE PATH · '+skinTreeNodeName(skinId,SKIN_TREE_NODES.find(n=>n.id==='edge'))+' OR '+skinTreeNodeName(skinId,SKIN_TREE_NODES.find(n=>n.id==='aura')));return}
 if(nodeId==='aura'&&nodeBought(skinId,'edge')){toast('CHOOSE ONE PATH · '+skinTreeNodeName(skinId,SKIN_TREE_NODES.find(n=>n.id==='edge'))+' OR '+skinTreeNodeName(skinId,SKIN_TREE_NODES.find(n=>n.id==='aura')));return}
 let rar=SHARD_RARITIES.includes(skinRarity[skinId])?skinRarity[skinId]:'Common';if((shards[rar]||0)<node.cost){toast('NOT ENOUGH '+SHARD_NAME[rar].toUpperCase());return}shards[rar]-=node.cost;skinUpgrades[skinId][nodeId]=true;if(!skinUpgradeCosts[skinId])skinUpgradeCosts[skinId]={};skinUpgradeCosts[skinId][nodeId]=node.cost;saveShards();saveSkinUpgrades();saveSkinUpgradeCosts();toast(skinTreeNodeName(skinId,node)+' UNLOCKED');renderSkinTree();if(typeof renderSkinInfo==='function')renderSkinInfo()}
function resetSkinTree(skinId){if(!ownedSkins.includes(skinId)||skinId==='eclipse'||skinId==='pride'||skinId==='shadow'||skinId==='insecthashira')return;
 if(coins<200){toast('NOT ENOUGH COINS · NEED 200');return}
 let any=Object.keys(skinUpgrades[skinId]||{}).length>0;if(!any){toast('NOTHING TO RESET');return}
 coins-=200;saveEconomy();
 // refund every Cosmic Shard spent unlocking this skin's tree, back into the matching rarity type
 let rar=SHARD_RARITIES.includes(skinRarity[skinId])?skinRarity[skinId]:'Common',refund=0;
 for(let n of SKIN_TREE_NODES)if(nodeBought(skinId,n.id))refund+=(skinUpgradeCosts[skinId]&&skinUpgradeCosts[skinId][n.id])||n.cost;
 if(refund>0){shards[rar]=(shards[rar]||0)+refund;saveShards()}
 skinUpgrades[skinId]={};delete skinUpgradeCosts[skinId];saveSkinUpgrades();saveSkinUpgradeCosts();toast('SKILL TREE RESET · -200 ◈'+(refund?' · +'+refund+' '+SHARD_NAME[rar].toUpperCase():''));renderSkinTree();if(typeof renderSkinInfo==='function')renderSkinInfo()}
function renderSkinTree(){let box=$('skinTree');if(!box)return;let id=skinTreeSkin||(typeof selSkin!=='undefined'?selSkin:equippedSkin);if(id==='projection'){box.style.display='none';return;}let owned=ownedSkins.includes(id);
 if(id==='eclipse'||id==='pride'||id==='shadow'||id==='insecthashira'){box.innerHTML='';box.style.display='none';let wrap=box.closest('.spbox.skintree');if(wrap)wrap.style.display='none';return}box.style.display='';let wrap=box.closest('.spbox.skintree');if(wrap)wrap.style.display='';
 let nodes=SKIN_TREE_NODES,rar=SHARD_RARITIES.includes(skinRarity[id])?skinRarity[id]:'Common';let html='<div class="treehead">✦ SKILL TREE · '+((skinData[id]||{}).name||id).toUpperCase()+' · '+shardTotal()+' COSMIC SHARDS</div><div class="treenote">Each duplicate gives 1 '+SHARD_NAME[rar].toUpperCase()+'. APEX costs 20.</div>';
 if(!owned){html+='<div class="treenode locked"><b>🔒 LOCKED</b><small>Pull this skin in Gacha to unlock its tree.</small></div>'}
 else{let tiers=[['core'],['edge','aura'],['apex']];
  for(let row=0;row<tiers.length;row++){html+='<div class="treetier">';
   for(let nid of tiers[row]){let n=nodes.find(x=>x.id===nid);if(!n)continue;let bought=nodeBought(id,n.id),unlocked=nodeUnlocked(id,n),cls='treenode'+(bought?' bought':unlocked?' open':' locked'),nodeName=skinTreeNodeName(id,n),nodeDesc=skinTreeNodeDesc(id,n);
     html+='<div class="'+cls+'"><div class="treeconnector"></div><b>'+nodeName+'</b><small>'+nodeDesc+'</small><div class="treecost">'+(bought?'✓ UNLOCKED':'✦ '+n.cost)+'</div>'+(bought?'':'<button class="treebuy" '+(unlocked&&(shards[rar]||0)>=n.cost?'':'disabled')+' onclick="window.__buySkinNode(\''+id+'\',\''+n.id+'\')">'+(unlocked?'UNLOCK':'LOCKED')+'</button>')+'</div>';}
   html+='</div>'}}
 if(owned&&Object.keys(skinUpgrades[id]||{}).length){html+='<button class="treebuy resettree" onclick="window.__resetSkinTree(\''+id+'\')">RESET TREE · 200 ◈ · REFUNDS SHARDS</button>'}
 box.innerHTML=html}
let skinTreeSkin=null;window.__buySkinNode=buySkinNode;window.__resetSkinTree=resetSkinTree;
let legendaryPity=readNum('neonOrbitLegendaryPity',0,0,999),mythicPity=readNum('neonOrbitMythicPity',0,0,999),secretPity=readNum('neonOrbitSecretPity',0,0,999);
function saveSkinPity(){localStorage.setItem('neonOrbitLegendaryPity',String(legendaryPity));localStorage.setItem('neonOrbitMythicPity',String(mythicPity));localStorage.setItem('neonOrbitSecretPity',String(secretPity));
 let lg=Math.max(0,50-legendaryPity),mg=Math.max(0,100-mythicPity),sg=Math.max(0,300-secretPity),sp=clamp(secretPity/300*100,0,100),lp=clamp(legendaryPity/50*100,0,100),mp=clamp(mythicPity/100*100,0,100);
 let p=$('skinPity');if(p)p.innerHTML='<div class="pityrow"><span>LEGENDARY GUARANTEE</span><b>'+lg+' PULLS</b></div><div class="pitybar"><i style="width:'+lp+'%"></i></div><div class="pityrow"><span>MYTHIC GUARANTEE</span><b>'+mg+' PULLS</b></div><div class="pitybar mythic"><i style="width:'+mp+'%"></i></div><div class="pityrow"><span>SECRET GUARANTEE</span><b>'+sg+' PULLS</b></div><div class="pitybar secret"><i style="width:'+sp+'%"></i></div>'}
function currentSkin(){return skinData[equippedSkin]||skinData.default}
function skinShape(id=equippedSkin){return ({pride:'flare',solar:'flare',void:'void',shadow:'spark',verdant:'leaf',prism:'shard',frost:'shard',thunder:'spark',inferno:'flare',toxic:'leaf',chrono:'shard',blossom:'leaf',rust:'shard',projection:'prism',abyssal:'void',gravebeat:'spark',insecthashira:'leaf'})[id]||'spark'}
function skinRingStyle(id=equippedSkin){return ({pride:'solar',solar:'solar',void:'void',shadow:'prism',verdant:'leaf',prism:'prism',frost:'prism',thunder:'void',inferno:'solar',toxic:'leaf',chrono:'prism',blossom:'leaf',rust:'prism',projection:'prism',abyssal:'void',gravebeat:'void',insecthashira:'leaf'})[id]||id}
function saveSkins(){localStorage.setItem('neonOrbitSkins',JSON.stringify(ownedSkins));localStorage.setItem('neonOrbitEquippedSkin',equippedSkin);localStorage.setItem('neonOrbitCoins',String(coins));updateCoinLabels()}
function openSkins(){renderSkins();updateShardLabels();updatePullButtons();show('skins')}
function renderSkins(){updateCoinLabels();$('skinCoins').textContent='◈ '+coins+' COINS';saveSkinPity();if(typeof updatePullButtons==='function')updatePullButtons();let list=$('skinList');list.innerHTML='';for(let id of Object.keys(skinData)){if(id==='eclipse'||id==='pride'||id==='shadow'||id==='insecthashira')continue;let skin=skinData[id],owned=ownedSkins.includes(id),rarity=skinRarity[id]||'Starter',row=document.createElement('div');row.className='skinrow';row.innerHTML='<div><strong style="color:'+skin.color+'">✦ '+skin.name+'</strong><small><b>'+rarity.toUpperCase()+'</b>'+(skin.effect?' · '+skin.effect:'')+' · '+(owned?'OWNED':'UNOWNED')+'</small></div>';let b=document.createElement('button');b.textContent=equippedSkin===id?'EQUIPPED':owned?'EQUIP':'LOCKED';b.disabled=!owned||equippedSkin===id;b.onclick=()=>{equippedSkin=id;saveSkins();renderSkins();toast(skin.name.toUpperCase()+' EQUIPPED')};row.appendChild(b);list.appendChild(row)}}
const LEGENDARY_PITY=50,MYTHIC_PITY=100,SECRET_PITY=300,PULL_COST=100,PULL10_COST=900,PULL_DISCOUNT_N=30,PULL_DISCOUNT_MULT=0.2;
let lastPullCount=0,skinPullCount=readNum('neonOrbitPullCount',0,0,1e9);
function pullCost(n=1){let total=0,full=Math.max(0,Math.min(n,skinPullCount+n-PULL_DISCOUNT_N)),disc=n-full;total=disc*Math.round(PULL_COST*PULL_DISCOUNT_MULT)+full*PULL_COST;if(n===10&&full===n)total=PULL10_COST;return total;}
function pullsLeftDiscount(){return Math.max(0,PULL_DISCOUNT_N-skinPullCount);}
function savePullCount(){localStorage.setItem('neonOrbitPullCount',String(skinPullCount));}
function updatePullButtons(){let left=pullsLeftDiscount();let b1=$('pullSkinBtn');if(b1){let c=pullCost(1);b1.innerHTML='✦ &nbsp;PULL ×1<br><span class="pcost">'+c+' COINS</span>'+(left>0?'<span class="pbadge">80% OFF</span>':'');b1.disabled=coins<c;}let b10=$('pull10Btn');if(b10){let c=pullCost(10),disc=Math.max(0,PULL_COST*10-c);b10.innerHTML='✦ &nbsp;PULL ×10<br><span class="pcost">'+c+' COINS</span>'+(disc>0?'<span class="pbadge">'+(left>=10?'80% OFF':Math.round(disc/(PULL_COST*10)*100)+'% OFF')+'</span>':'');b10.disabled=coins<c;}let pr=$('pullRateNote');if(pr)pr.textContent=left>0?('NEW PLAYER OFFER: '+left+' DISCOUNTED PULL'+(left===1?'':'S')+' LEFT (80% OFF)'):'STANDARD RATES';}
function updatePullAgainButton(){let b=$('pullAgainBtn');if(!b)return;b.style.display=lastPullCount?'block':'none';let cost=pullCost(lastPullCount||1);b.textContent='PULL AGAIN'+(lastPullCount===10?' ×10':' ×1')+' · '+cost+' COINS'+(pullsLeftDiscount()>0?' (80% OFF LEFT: '+pullsLeftDiscount()+')':'');b.disabled=!lastPullCount||coins<cost;updatePullButtons();}
function repeatLastPull(){if(lastPullCount===10)pullSkin10();else if(lastPullCount===1)pullSkin()}
function rollSkinPull(){legendaryPity++;mythicPity++;secretPity++;skinPullCount++;let id;if(secretPity>=SECRET_PITY){let secret=GACHA_POOL.find(g=>g[0]==='Secret');let sids=secret[2];id=sids[Math.floor(Math.random()*sids.length)];secretPity=0}else if(mythicPity>=MYTHIC_PITY){let mythic=GACHA_POOL.find(g=>g[0]==='Mythic');let ids=mythic[2];id=ids[Math.floor(Math.random()*ids.length)]}else if(legendaryPity>=LEGENDARY_PITY){let legendary=GACHA_POOL.find(g=>g[0]==='Legendary');let ids=legendary[2];id=ids[Math.floor(Math.random()*ids.length)]}else{let roll=Math.random()*GACHA_TOTAL,chosen=null;for(let g of GACHA_POOL){roll-=g[1];if(roll<=0){chosen=g;break}}chosen=chosen||GACHA_POOL[0];let ids=chosen[2];id=ids[Math.floor(Math.random()*ids.length)]}let skin=skinData[id],rarity=skinRarity[id],duplicate=ownedSkins.includes(id),msg,tst,gain='',shard=false;if(rarity==='Mythic'){mythicPity=0;legendaryPity=0}else if(rarity==='Legendary'){legendaryPity=0}else if(rarity==='Secret'){secretPity=0}if(duplicate){if(rarity==='Secret'||isFullyMaxed()){let refund=rarityRefund[rarity]||10;coins+=refund;gain='+'+refund+' COINS';msg='DUPLICATE '+rarity.toUpperCase()+': '+skin.name+' · '+refund+' COINS REFUNDED';tst='DUPLICATE · +'+refund+' COINS'}else{let sname=SHARD_NAME[rarity]||'Common Shard',rk=SHARD_RARITIES.includes(rarity)?rarity:'Common';shards[rk]=(shards[rk]||0)+1;shard=true;gain='+1 '+sname.toUpperCase();msg='DUPLICATE '+rarity.toUpperCase()+': '+skin.name+' · +1 '+sname.toUpperCase()+' · saved for skill trees';tst='DUPLICATE · +1 '+sname.toUpperCase()}}else{ownedSkins.push(id);if(!newSkins.includes(id))newSkins.push(id);skinBadgeSeen=false;msg='NEW '+rarity.toUpperCase()+' SKIN: '+skin.name+'! Equip it in Skin Selection.';tst='NEW '+rarity.toUpperCase()+' · '+skin.name.toUpperCase()}return{id,rarity,duplicate,msg,tst,gain,shard}}
function savePullState(){savePullCount();saveShards();saveNewSkins();saveSkinPity();saveSkins();saveEconomy();renderSkins();updatePullButtons();}
function pullSkin(){let cost=pullCost(1);if(coins<cost){toast('NOT ENOUGH COINS · NEED '+cost);return}lastPullCount=1;coins-=cost;let r=rollSkinPull();$('skinResult').textContent=r.msg;$('skinResult').dataset.locked='1';toast(r.tst+(pullsLeftDiscount()>0?' · '+pullsLeftDiscount()+' DISCOUNT PULLS LEFT':''));if(r.shard)sfx('shard');savePullState();updatePullAgainButton();summonFx(r.id,r.rarity,r.duplicate)}
function pullSkin10(){let cost=pullCost(10);if(coins<cost){toast('NOT ENOUGH COINS · NEED '+cost);return}lastPullCount=10;coins-=cost;let res=[];for(let i=0;i<10;i++)res.push(rollSkinPull());let nw=res.filter(r=>!r.duplicate).length;$('skinResult').textContent='×10 SUMMON: '+nw+' NEW · '+(10-nw)+' DUPLICATE'+(pullsLeftDiscount()>0?' · '+pullsLeftDiscount()+' DISCOUNT PULLS LEFT':'');$('skinResult').dataset.locked='1';if(res.some(r=>r.shard))sfx('shard');savePullState();updatePullAgainButton();let RI=['Common','Rare','Epic','Legendary','Mythic','Secret'],best=res[0];for(let r of res){if(RI.indexOf(r.rarity)>RI.indexOf(best.rarity))best=r}summonFx(best.id,best.rarity,best.duplicate,{onClose:()=>showPullSummary(res)})}
function showPullSummary(res){let RI=['Common','Rare','Epic','Legendary','Mythic','Secret'],o=document.createElement('div');o.className='sumov';let nw=res.filter(r=>!r.duplicate).length,best=Math.max(...res.map(r=>RI.indexOf(r.rarity)));let h='<h2>×10 SUMMON</h2><div class="sumsub">'+nw+' NEW · '+(10-nw)+' DUPLICATE · BEST: '+RI[best].toUpperCase()+'</div><div class="sumgrid">';res.forEach((r,n)=>{let sk=skinData[r.id],ri=RI.indexOf(r.rarity);h+='<div class="sumcard'+(r.duplicate?' dup':'')+(ri>=3?' hi':'')+'" style="--c:'+sk.color+';--g:'+sk.glow+';animation-delay:'+(n*.05)+'s"><i></i><b>'+sk.name+'</b><small>'+'★'.repeat(ri+1)+' '+r.rarity.toUpperCase()+'</small><em>'+(r.duplicate?r.gain:'NEW!')+'</em></div>'});h+='</div><button class="sumbtn again">PULL AGAIN</button><button class="sumbtn">CONTINUE</button>';o.innerHTML=h;const kd=e=>{if(e.key==='Escape'||e.key==='Enter')done()};const done=()=>{o.remove();removeEventListener('keydown',kd)};o.querySelector('.sumbtn.again').onclick=()=>{done();pullSkin10()};o.querySelector('.sumbtn:not(.again)').onclick=done;addEventListener('keydown',kd);document.body.appendChild(o)}

function makeStars(){stars.length=0;for(let i=0,n=Math.round(170*Q.stars*W*H/(1280*720));i<n;i++)stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.5+.25,a:Math.random()*.55+.12,p:Math.random()*6.28})}
function setWorld(big){W=big?1664:1280;H=big?936:720;makeStars()}
makeStars();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let obstacles=[];
function isBossFight(){return (gameMode==='campaign'&&(stage===10||stage===20||stage===30||stage===40))||(gameMode==='infinite'&&infiniteWave%10===0)}
// Enemy durability grows with the fight so late waves and Chapter 2 aren't made of squishy balls.
function hpScale(){if(isTrialStage(stage)&&gameMode==='campaign')return 1;if(gameMode==='infinite'){let boss=infiniteWave%10===0;return 1+(infiniteWave-1)*(boss?.04:.07)}if(stage<=3||stage===0)return 1;return 1+(stage-1)*.02}
function genObstacles(){obstacles=[];if(isBossFight())return;let n=3+Math.floor(Math.random()*3),tries=0;while(obstacles.length<n&&tries<300){tries++;let r=34+Math.random()*26,x=110+Math.random()*(W-220),y=110+Math.random()*(H-220);if(Math.hypot(x-350,y-H/2)<200)continue;if(x>W*.55&&Math.abs(y-H/2)<220)continue;if(x<r+40||x>W-r-40||y<r+40||y>H-r-40)continue;let ok=true;for(let o of obstacles){if(Math.hypot(x-o.x,y-o.y)<o.r+r+50){ok=false;break}}if(!ok)continue;obstacles.push({x,y,r})}}
function drawObstacles(){ctx.save();for(let o of obstacles){ctx.shadowBlur=16;ctx.shadowColor='#38dfff';ctx.fillStyle='#0a2236';ctx.strokeStyle='#37dfff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#1a4a6a';ctx.beginPath();ctx.arc(o.x-o.r*.28,o.y-o.r*.32,o.r*.22,0,Math.PI*2);ctx.fill()}ctx.restore()}
const blue={x:350,y:360,vx:0,vy:0,r:27,hp:100,max:100,color:'#42ddff',glow:'#00cfff',dash:0,dashCd:0,dashDir:{x:1,y:0},hitFlash:0,trail:[],dashTrail:[]};
const makeEnemy=(x,y,hp,speed,aggressive,skill)=>({x,y,vx:0,vy:0,r:27,hp,max:hp,color:'#ff4d75',glow:'#ff174f',dash:0,dashCd:0,dashDir:{x:-1,y:0},hitFlash:0,trail:[],dashTrail:[],isEnemy:true,speed,aggressive,skill,frozen:0});
let red=makeEnemy(930,360,50,3.5,false,false);red.max=50;
function spawnInfiniteWave(){
  let count=Math.min(infiniteWave,8),infiniteTypes=null;
  if(infiniteWave%10===0){let n=infiniteWave%20===0?2:1;count=n;infiniteTypes=Array.from({length:n},()=>({type:'master',config:FOES.master}))}
  else {infiniteTypes=[];for(let i=0;i<count;i++){let pick=1+Math.floor(Math.random()*9),pool={1:{hp:50,speed:3.5,aggressive:false,skill:false},2:{hp:50,speed:3.5,aggressive:false,skill:false},3:{hp:50,speed:3.5,aggressive:false,skill:false},4:{hp:50,speed:5.6,aggressive:true,skill:false},5:{hp:50,speed:5.6,aggressive:true,skill:true},6:{type:'gunner',config:FOES.gunner},7:{type:'swordman',config:FOES.swordman},8:{type:'gunner',config:FOES.gunner},9:{type:'swordman',config:FOES.swordman}};infiniteTypes.push(pool[pick])}
  }
  if(infiniteWave%5===0&&infiniteTypes.length)infiniteTypes[Math.floor(Math.random()*infiniteTypes.length)]={type:'brute',config:FOES.brute};
  let spawned=Array.from({length:count},(_,i)=>{
   let spec=infiniteTypes[i];
   let type=spec?.type||null;
   let c=type?FOES[type]:(spec?.config||{hp:50,speed:3.5,aggressive:false,skill:false});
   let x=type==='master'?(infiniteWave%20===0?W-320:W-260):spawnPos(i,count).x;
   let y=type==='master'?(infiniteWave%20===0?H/2+(i===0?-150:150):H/2):spawnPos(i,count).y;
   let hp=Math.round((c.hp||50)*hpScale());
   let e=makeEnemy(x,y,hp,c.speed??5.2,c.aggressive??true,c.skill??false);
   e.max=hp;
   if(type){Object.assign(e,{type,attack:null,attackCd:(FOES[type]?.firstAttack??1.5)+i*.5,specialCd:(FOES[type]?.firstSkill??5)+i*1.7,aim:Math.PI,swing:0,side:i%2?-1:1,rushCd:FOES[type]?.firstRush||0,rushGrace:0}); if(c.r){e.r=c.r;e.heavy=!!(FOES[type]&&FOES[type].r)||c.r>=50}}
   e.aiStyle=i%3===0?'direct':i%3===1?'predict':'flank';e.flankSide=i%2===0?1:-1;return e;
  });
  enemies.push(...spawned);
  red=enemies.find(e=>!e.shadowAlly)||spawned[0]||red;
  victoryPaid=false;
}
let reset=()=>{const S=infKeepSnap();let keep=gameMode==='infinite'&&infiniteWave>1;setWorld(gameMode==='infinite'?infiniteWave%20===0:(stage===103||stage===10||stage>=31&&stage<=40));genObstacles();if(!keep){axePassiveStacks=0;axePassiveTimer=0}Object.assign(blue,{x:keep?clamp(blue.x,62,W-62):350,y:keep?clamp(blue.y,62,H-62):H/2,vx:keep?blue.vx:0,vy:keep?blue.vy:0,hp:equippedSkin==='eclipse'?ECL.hp:(hasCoreBoost()?150:100),max:equippedSkin==='eclipse'?ECL.hp:(hasCoreBoost()?150:100),dash:0,dashCd:0,hitFlash:0,trail:[],dashTrail:[]});eclClear();
 let cfg={
  0:{count:3,hp:500,speed:0,aggressive:false,skill:false},
  1:{count:1,hp:50,speed:3.5,aggressive:false,skill:false},
  2:{count:2,hp:50,speed:3.5,aggressive:false,skill:false},
  3:{count:3,hp:50,speed:3.5,aggressive:false,skill:false},
  4:{count:1,hp:50,speed:5.6,aggressive:true,skill:false},
  5:{count:1,hp:50,speed:5.6,aggressive:true,skill:true},
  6:{count:1,types:['gunner']},
  7:{count:1,types:['swordman']},
  8:{count:2,types:['gunner','swordman']},
  9:{count:3,types:['gunner','gunner','gunner'],stagger:true},
  10:{count:1,types:['master']},101:{count:2,types:['minibrute','minibrute'],stagger:true},102:(()=>{let w=trialWaves(102)[(trialWave(102)||1)-1]||trialWaves(102)[0],types=[];for(let g of w)for(let i=0;i<g.n;i++)types.push(g.type);return {count:types.length,types,stagger:true,wave:trialWave(102)||1}})(),103:(()=>{let w=trialWaves(103)[(trialWave(103)||1)-1]||trialWaves(103)[0],types=[];for(let g of w)for(let i=0;i<g.n;i++)types.push(g.type);return {count:types.length,types,stagger:true,wave:trialWave(103)||1}})(),
  ...Object.fromEntries(Object.entries(CHAPTER2).map(([n,s])=>[n,{count:s.types.length,types:s.types,stagger:true}])),
  ...Object.fromEntries(Object.entries(CHAPTER3).map(([n,s])=>[n,{count:s.types.length,types:s.types,stagger:true}])),
  ...Object.fromEntries(Object.entries(CHAPTER4).map(([n,s])=>[n,{count:s.types.length,types:s.types,stagger:true}]))
 }[stage];
 let infiniteTypes=null;
 if(gameMode==='infinite'){
  if(infiniteWave%10===0){let n=infiniteWave%20===0?2:1;cfg={count:n};infiniteTypes=Array.from({length:n},()=>({type:'master',config:FOES.master}))}
  else {cfg={count:Math.min(infiniteWave,8)};infiniteTypes=[];for(let i=0;i<cfg.count;i++){let pick=1+Math.floor(Math.random()*9),pool={1:{hp:50,speed:3.5,aggressive:false,skill:false},2:{hp:50,speed:3.5,aggressive:false,skill:false},3:{hp:50,speed:3.5,aggressive:false,skill:false},4:{hp:50,speed:5.6,aggressive:true,skill:false},5:{hp:50,speed:5.6,aggressive:true,skill:true},6:{type:'gunner'},7:{type:'swordman'},8:{type:Math.random()<.5?'gunner':'swordman'},9:{type:'gunner'}};infiniteTypes.push({type:pool[pick].type||null,config:pool[pick]});}}
 }
 if(infiniteWave%5===0&&infiniteTypes.length)infiniteTypes[Math.floor(Math.random()*infiniteTypes.length)]={type:'brute',config:FOES.brute};
  let _keepAllies=(gameMode==='infinite'&&infiniteWave>1)?enemies.filter(e=>e&&e.shadowAlly&&e.hp>0):[];
 enemies=Array.from({length:cfg.count},(_,i)=>{
 let spec=gameMode==='infinite'?infiniteTypes[i]:null;
 let type=gameMode==='infinite'?(spec?.type||null):cfg.types?.[i];
 let c=type?FOES[type]:(spec?.config||cfg);
 if(stage===101)c={...FOES.minibrute,hp:400,speed:2.6};
 if(isWaveTrial(stage)&&type==='swordman')c={...FOES.swordman,hp:150};
 if(isWaveTrial(stage)&&type==='gunner')c={...FOES.gunner,hp:100};
 if(isWaveTrial(stage)&&type==='sniper')c={...FOES.sniper,hp:120,speed:4.4};
 if(isWaveTrial(stage)&&type==='detonator')c={...FOES.detonator,hp:50,speed:5.2};
 if(isWaveTrial(stage)&&type==='minibrute'){let w=trialWaves(stage)[(trialWave(stage)||1)-1]||[],g=w.find(x=>x.type==='minibrute');let small=g&&g.small;let boss=g&&g.boss;c=small?{...FOES.minibrute,hp:170,speed:2.6,r:42,name:'SMALL BRUTE'}:boss?{...FOES.minibrute,hp:360,speed:2.2,r:60,name:'MINI-BOSS BRUTE'}:{...FOES.minibrute,hp:220,speed:2.4}}
 if(isWaveTrial(stage)&&type==='master')c={...FOES.master,hp:380,speed:3.1};
 if(isWaveTrial(stage)&&type==='berserker')c={...FOES.berserker,hp:360,speed:2.5};
 let x=type==='master'?(gameMode==='infinite'&&infiniteWave%20===0?W-320:W-260):stage===0?850+(i%2)*100:spawnPos(i,cfg.count).x;
 let y=type==='master'?(gameMode==='infinite'&&infiniteWave%20===0?H/2+(i===0?-150:150):H/2):stage===0?180+i*175:spawnPos(i,cfg.count).y;
 let hp=Math.round((c.hp||50)*hpScale());
 let e=makeEnemy(x,y,hp,c.speed??5.2,c.aggressive??true,c.skill??false);
 e.max=hp;
 if(type){
  Object.assign(e,{type,attack:null,attackCd:(FOES[type]?.firstAttack??1.5)+(cfg.stagger?i*.5:0),specialCd:(FOES[type]?.firstSkill??5)+(cfg.stagger?i*1.7:0),aim:Math.PI,swing:0,side:i%2?-1:1,rushCd:FOES[type]?.firstRush||0,rushGrace:0,chargeCd:stage===101?(2.8+i*2.4):0});
  if(c.r){e.r=c.r;e.heavy=!!(FOES[type]&&FOES[type].r)||c.r>=50}
  if(type==='minibrute'){e.type='brute';e.mini=true;if(isWaveTrial(stage)&&!c.name?.includes('MINI-BOSS')){e.smallBrute=true}}
  if(type==='berserker'){e.berserker=true;e.r=typeof BS_R!=="undefined"?BS_R:81;e.phase=1;e.trans=0;e.transT=0;e.act=null;e.clones=[];e.cracks=[];e.buff=0;e.ghost=false;e.vis=1;e.appear=0;e.sdir=e.sdir||1;e.swMax=.3;e.fx=e.fx||{};e.cd=e.cd||{swing:2.6,smite:7,rapid:5,surge:9,sil:6};e.attackCd=1.8;e.specialCd=3.5;e.x=W-430;e.y=H/2;}
 }
 e.aiStyle=i%3===0?'direct':i%3===1?'predict':'flank';e.flankSide=i%2===0?1:-1;return e});if(_keepAllies.length)enemies.push(..._keepAllies);red=enemies[0];
 particles=[];texts=[];rings=[];skinImpacts=[];weaponFlashes=[];shots=[];storms=[];slashes=[];slashWaves=[];beams=[];traps=[];blackholes=[];shadowDomains=[];shadowCut=null;toxicClouds=[];poisoned=[];flameTrails=[];infernoTrailActive=false;novaBalls=[];burning=[];lightningStrikes=[];meteorCharge=0;meteorImpact=null;graveTempo=0;gravePulseCd=0;graveNotes=[];graveRequiemCast=null;graveHeartCd=20;graveMarks=[];graveDomain=null; chronoPassiveTimer=15;chronoBarrier=0;chronoStacks=0;chronoStackTimer=10;chronoShards=[];chronoDomain=null;chronoPulse=0;enemyShots=[];enemySlashes=[];barrierHits=[];timeStopActive=0;flameSample=0;homingActive=0;homingTarget=null;weaponCd=0;skillCd=0;skinAbilityCd=0;skinAbilityDuration=0;thunderTimer=10;freezeReady=0;poisonReady=0;projectionFrameCd=0;victoryPaid=false;shake=0;elapsed=0;absoluteAuraT=0;shadowMana=100;shadowSystemOpen=false;shadowSystemCd=0;if(typeof hideShadowSystem==="function")hideShadowSystem();clearTransientState();infKeepRestore(S);updateHud()};
function unlockEverything(){
 unlockedStage=LAST_STAGE;localStorage.setItem('neonOrbitUnlocked',String(LAST_STAGE));ch1Clear=true;localStorage.setItem('neonOrbitCh1Clear','1');localStorage.setItem('neonOrbitClr20','1');
 coins=999999;ownedWeapons=['basic','saber','laser','trap','disc','hammer','sunaxe','katana','insectkatana','razor'];equippedWeapon='basic';
 ownedSkins=[...new Set([...ownedSkins,...Object.keys(skinData)])];equippedSkin='chrono';
 saveEconomy();saveSkins();renderStages();renderSkins();renderWeapons();
 $('devCodeResult').textContent='ACCESS GRANTED · ALL STAGES, WEAPONS, SKINS AND 999,999 COINS UNLOCKED!';
 $('devCodeResult').style.color='#70ffbd';$('devPassword').value='';toast('DEVELOPER ACCESS GRANTED');
}
function submitDeveloperCode(){
 let code=$('devPassword').value.trim().toUpperCase();
 if(code==='FRIEDCHICKEN'){unlockEverything();return}
 const rewards={
  TOOMANYFIXES:{coins:2000,message:'+2000 COINS'},
  THEPRIDEUPD:{coins:1000,skin:'solar',message:'+1000 COINS · SOLAR FLARE UNLOCKED'},
  THESHADOWMONARCHUPD:{coins:1000,skin:'plasma',rareShards:10,message:'+1000 COINS · PLASMA KNIGHT UNLOCKED · +10 RARE SHARDS'}
 };
 let reward=rewards[code];
 if(reward){
  let redeemKey='neonOrbitRedeem_'+code;
  if(localStorage.getItem(redeemKey)==='1'){
   $('devCodeResult').textContent='ALREADY REDEEMED · THIS CODE CAN ONLY BE USED ONCE';
   $('devCodeResult').style.color='#ff718b';$('devPassword').value='';return
  }
  coins+=reward.coins;
  if(reward.skin){
   if(!ownedSkins.includes(reward.skin))ownedSkins.push(reward.skin);
   if(!newSkins.includes(reward.skin))newSkins.push(reward.skin);
   skinBadgeSeen=false;saveNewSkins();saveSkins()
  }
  if(reward.rareShards){shards.Rare+=reward.rareShards;saveShards()}
  saveEconomy();localStorage.setItem(redeemKey,'1');renderSkins();
  $('devCodeResult').textContent='CODE REDEEMED · '+reward.message;
  $('devCodeResult').style.color='#70ffbd';$('devPassword').value='';toast(reward.message);return
 }
 $('devCodeResult').textContent='ACCESS DENIED · INCORRECT PASSWORD';
 $('devCodeResult').style.color='#ff718b';$('devPassword').value='';toast('INCORRECT DEVELOPER CODE')
}
// Erases all progress and settings. Gacha skins (and the equipped one) are kept.
function resetProgress(){
 for(let k of ['Ch1Clear','Unlocked','Coins','Weapons','Equipped','LegendaryPity','MythicPity','PullCount','MusicVolume','MusicMuted','Quests','QuestClaims','Purchases'])localStorage.removeItem('neonOrbit'+k);
 for(let i=1;i<=LAST_STAGE;i++)localStorage.removeItem('neonOrbitClr'+i);localStorage.removeItem('neonOrbitClr101');localStorage.removeItem('neonOrbitClr102');
 stage=1;unlockedStage=1;ch1Clear=false;coins=0;ownedWeapons=['basic'];equippedWeapon='basic';legendaryPity=0;mythicPity=0;secretPity=0;skinPullCount=0;
 musicVolume=80;musicMuted=false;sfxVolume=80;sfxMuted=false;fx=defaultFx();applyQuality();fpsSetting=60;localStorage.setItem('neonOrbitFX',fx);localStorage.setItem('neonOrbitFPS','60');$('fx').value=fx;$('fps').value='60';$('musicVolume').value=musicVolume;$('musicMute').checked=musicMuted;$('sfxVolume').value=sfxVolume;$('sfxMute').checked=sfxMuted;applyMusicSettings();applySfxSettings();
 $('skinResult').textContent='Every skin has its own colors, aura and combat effects. Duplicate refunds depend on rarity.';
 questData=questDefault();saveQuests();saveEconomy();saveSkins();menu();toast('PROGRESS RESET · SKINS KEPT')}
function resetEverything(){
 if(!confirm('FULL RESET: permanently erase ALL progress, unlocked skins, equipped skin, weapons, coins, pity counters, and settings? The three listed developer codes can be redeemed once again after this reset. This cannot be undone.'))return;
 for(let i=localStorage.length-1;i>=0;i--){let key=localStorage.key(i);if(key&&key.startsWith('neonOrbit')&&!isPersistentLocalKey(key))localStorage.removeItem(key)}
 for(let code of ['TOOMANYFIXES','THEPRIDEUPD','THESHADOWMONARCHUPD'])localStorage.removeItem('neonOrbitRedeem_'+code);
 location.reload();
}
function show(id){['menu','playmode','stages','weapons','razorPick','skins','skinsel','devcode','quests','resetConfirm','rates','pause','options','result'].forEach(x=>$(x).style.display=x===id?'flex':'none');if(id==='menu'){updateCoinLabels();updateSkinBadge()}}
function hideWaveTimer(){let w=$('waveTimer');if(w)w.style.display='none'}

function hideTrial2Cards(){let el=$('trial2Cards');if(el){el.style.display='none';el.innerHTML='';}}
function trial2CardPool(){return [
 {id:'heal',name:'REPAIR CORE',desc:'Heal 40 HP',apply(){blue.hp=Math.min(blue.max,blue.hp+40);toast('+40 HP');}},
 {id:'maxhp',name:'CORE EXPANSION',desc:'+20 Max HP and heal 20',apply(){blue.max+=20;blue.hp=Math.min(blue.max,blue.hp+20);toast('+20 MAX HP');}},
 {id:'dmg',name:'POWER SURGE',desc:'+6 damage for the rest of this trial',apply(){trial2DmgBonus=(trial2DmgBonus||0)+6;toast('+6 DAMAGE');}},
  {id:'cd',name:'RECHARGE CELL',desc:'Reset dash and reduce cooldowns by 40%',apply(){blue.dashCd=0;weaponCd*=.6;skillCd*=.6;skinAbilityCd*=.6;toast('COOLDOWNS REDUCED');}},
  {id:'overdrive',name:'WAR ENGINE',desc:'+5 damage and +5% speed for the rest of this run',apply(){trial2DmgBonus=(trial2DmgBonus||0)+5;trial2SpeedBonus=(trial2SpeedBonus||0)+0.05;toast('+5 DMG · +5% SPEED');}},
  {id:'speed',name:'THRUSTER BOOST',desc:'+10% movement speed for the rest of this run',apply(){trial2SpeedBonus=(trial2SpeedBonus||0)+0.10;toast('+10% SPEED');}},
  {id:'shield',name:'TITAN PLATING',desc:'+30 Max HP and heal 30',apply(){blue.max+=30;blue.hp=Math.min(blue.max,blue.hp+30);toast('+30 MAX HP');}},
  {id:'pulse',name:'HUNTER DRIVE',desc:'+8% speed and heal 20 HP for the rest of this run',apply(){trial2SpeedBonus=(trial2SpeedBonus||0)+0.08;blue.hp=Math.min(blue.max,blue.hp+20);toast('+8% SPEED · +20 HP');}},
 {id:'haste',name:'QUICKSTEP',desc:'Reset dash and gain +8% speed this trial',apply(){blue.dashCd=0;trial2SpeedBonus=(trial2SpeedBonus||0)+0.08;toast('QUICKSTEP');}},
 {id:'focus',name:'FOCUS CORE',desc:'Reduce weapon/skill cooldowns by 30%',apply(){weaponCd*=.7;skillCd*=.7;skinAbilityCd*=.7;toast('COOLDOWNS REDUCED');}},
 {id:'barrier',name:'PHASE GUARD',desc:'Guard lasts longer for the rest of this trial',apply(){trial2GuardBonus=(trial2GuardBonus||0)+0.35;toast('GUARD EXTENDED');}},
];}
let trial2DmgBonus=0,trial2SpeedBonus=0,trial2GuardBonus=0;
function pickTrial2Cards(){let pool=trial2CardPool();for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}return pool.slice(0,3);}
function updateTrial2CardTimerUI(){let t=$('trial2CardTimer');if(t)t.textContent='AUTO-PICK IN '+Math.max(0,Math.ceil(trial2CardTimer))+'s';}
function waveCardAfterPick(){
 trial2CardPending=false;trial2Cards=[];trial2CardTimer=0;hideTrial2Cards();updateHud();
 if(gameMode==='infinite')infiniteIntermission=3;
 else trial2Intermission=3;
}
function autoPickTrial2Card(){if(!trial2CardPending) return; if(!trial2Cards.length){waveCardAfterPick();return;} let c=trial2Cards[Math.floor(Math.random()*trial2Cards.length)]; c.apply(); toast('AUTO-PICK: '+c.name); waveCardAfterPick();}
function showTrial2Cards(){trial2CardPending=true;trial2Cards=pickTrial2Cards();trial2CardTimer=10;let el=$('trial2Cards');if(!el){el=document.createElement('div');el.id='trial2Cards';el.style.cssText='position:fixed;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;gap:18px;background:rgba(4,8,18,.72);z-index:1200;font-family:Segoe UI,sans-serif;color:#eaf6ff';document.body.appendChild(el);} 
 let cleared=gameMode==='infinite'?infiniteWave:(isWaveTrial(stage)?Math.max(1,(trialWave(stage)||1)-1):(trial2Wave-1));
 el.innerHTML='<div style="font-size:12px;letter-spacing:.35em;color:#9fb7d6">WAVE '+cleared+' CLEARED</div><div style="font-size:34px;font-weight:800;letter-spacing:.08em;color:#baf8ff;text-shadow:0 0 20px #54e5ff88">CHOOSE A REWARD</div><div id="trial2CardTimer" style="font-size:18px;font-weight:700;color:#ffd76a">AUTO-PICK IN 10s</div><div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center;max-width:920px;padding:0 16px">'+trial2Cards.map((c,i)=>'<button data-i="'+i+'" style="width:240px;min-height:140px;padding:18px 16px;border:1px solid #54e5ff66;background:linear-gradient(180deg,#10243d,#0b1628);color:#eaf6ff;cursor:pointer;text-align:left;box-shadow:0 0 24px #0008,inset 0 0 0 1px #ffffff10"><div style="font-size:11px;letter-spacing:.22em;color:#7fdcff;margin-bottom:10px">CARD '+(i+1)+'</div><div style="font-size:20px;font-weight:800;margin-bottom:8px;color:#fff">'+c.name+'</div><div style="font-size:13px;line-height:1.45;color:#b9cee6">'+c.desc+'</div></button>').join('')+'</div><div style="font-size:12px;color:#89a7c4">Pick 1 card to continue · Press 1 / 2 / 3</div>';
 el.style.display='flex';
 el.querySelectorAll('button[data-i]').forEach(btn=>btn.onclick=()=>{let c=trial2Cards[+btn.getAttribute('data-i')]; if(!c||!trial2CardPending) return; c.apply(); waveCardAfterPick();});
}

function spawnTrial2WaveNow(stageFor){ const _twStage = (stageFor===TRIAL3_STAGE||stage===TRIAL3_STAGE)?TRIAL3_STAGE:TRIAL2_STAGE;
 trial2Intermission=0;hideWaveTimer();
 let _waves = trialWaves(_twStage);
 let _waveNum = trialWave(_twStage)||1;
 let cfg=(()=>{let wv=_waves[_waveNum-1]||_waves[0]||[],types=[];for(let g of wv)for(let i=0;i<g.n;i++)types.push(g.type);return {count:types.length,types,stagger:true,wave:_waveNum}})();
 enemies=Array.from({length:cfg.count},(_,i)=>{
  let type=cfg.types?.[i],c=type?FOES[type]:{hp:50,speed:5,aggressive:true,skill:false};
  if(isWaveTrial(_twStage)&&type==='swordman')c={...FOES.swordman,hp:150};
  if(isWaveTrial(_twStage)&&type==='gunner')c={...FOES.gunner,hp:100};
  if(isWaveTrial(_twStage)&&type==='sniper')c={...FOES.sniper,hp:120,speed:4.4};
  if(isWaveTrial(_twStage)&&type==='detonator')c={...FOES.detonator,hp:50,speed:5.2};
  if(_twStage===TRIAL2_STAGE&&type==='minibrute'){let wv=_waves[_waveNum-1]||[],g=wv.find(x=>x.type==='minibrute');let small=g&&g.small;let boss=g&&g.boss;c=small?{...FOES.minibrute,hp:170,speed:2.6,r:42,name:'SMALL BRUTE'}:boss?{...FOES.minibrute,hp:360,speed:2.2,r:60,name:'MINI-BOSS BRUTE'}:{...FOES.minibrute,hp:220,speed:2.4}}
  if(isWaveTrial(_twStage)&&type==='master')c={...FOES.master,hp:380,speed:3.1};
  if(isWaveTrial(_twStage)&&type==='berserker')c={...FOES.berserker,hp:360,speed:2.5};
  let x=type==='master'?W-260:spawnPos(i,cfg.count).x;
  let y=type==='master'?H/2:spawnPos(i,cfg.count).y;
  let hp=Math.round((c.hp||50)*hpScale());
  let e=makeEnemy(x,y,hp,c.speed??5.2,c.aggressive??true,c.skill??false);e.max=hp;
  if(type){Object.assign(e,{type,attack:null,attackCd:(FOES[type]?.firstAttack??1.5)+(cfg.stagger?i*.5:0),specialCd:(FOES[type]?.firstSkill??5)+(cfg.stagger?i*1.7:0),aim:Math.PI,swing:0,side:i%2?-1:1,rushCd:FOES[type]?.firstRush||0,rushGrace:0,chargeCd:0});if(c.r){e.r=c.r;e.heavy=!!(FOES[type]&&FOES[type].r)||c.r>=50}if(type==='minibrute'){e.type='brute';e.mini=true;if(_twStage===TRIAL2_STAGE&&!c.name?.includes('MINI-BOSS'))e.smallBrute=true;if(c.name==='MINI-BOSS BRUTE'||c.r>=60)e.bossBrute=true}if(c.name)e.name=c.name}
  if(type==='frozenlotus'&&_twStage===TRIAL3_STAGE&&equippedSkin==='insecthashira'&&equippedWeapon==='insectkatana'){e.iceDemon=true;e.name='ICE DEMON';e.max=Math.round(e.max*2);e.hp=e.max;e.dmgMul=2}
  e.aiStyle=i%3===0?'direct':i%3===1?'predict':'flank';e.flankSide=i%2===0?1:-1;return e;
 });red=enemies[0];
 enemyShots=[];enemySlashes=[];shots=[];storms=[];slashes=[];slashWaves=[];beams=[];traps=[];blackholes=[];toxicClouds=[];flameTrails=[];infernoTrailActive=false;novaBalls=[];lightningStrikes=[];meteorImpact=null;burning=[];poisoned=[];chronoShards=[];chronoDomain=null;chronoPulse=0;chronoStacks=0;chronoStackTimer=10;blossomPetals=[];blossomShock=0;blossomHits=[];blossomTrail=[];blossomTrailCd=0;rustBarrierT=0;rustBarrierHp=0;
 updateHud();toast('WAVE '+_waveNum+' / '+_waves.length);sfx('portal');
 if(_twStage===TRIAL3_STAGE&&_waveNum===3&&equippedSkin==='insecthashira'&&equippedWeapon==='insectkatana')setMusic('insectFrost');
 else if(musicTrack==='insectFrost')setMusic('battle');
}
function clearTransientState(){trial2DmgBonus=0;trial2SpeedBonus=0;trial2GuardBonus=0;trial2CardPending=false;trial2Cards=[];trial2CardTimer=0;if(typeof hideTrial2Cards==='function')hideTrial2Cards();shadowSystemOpen=false;shadowSystemCd=0;if(typeof hideShadowSystem==='function')hideShadowSystem();discs=[];smashes=[];sunSlams=[];hCharge=0;hCharging=false;hRamp=null;hSwing=0;hFull=false;axeCharging=false;axeCharge=0;axeFull=false;axeMid=false;axeAmb=0;ks=null;kInv=0;kMv=null;kWaves=[];kTr=[];kArcs=[];kBolts=[];kIl=[];kLn=[];kEx=[];kGh=[];kPetals=[];kFlash=0;kDark=0;katanaNoCdUses=0;bWaves=[];sBeams=[];healFx=[];hitStop=0;pFlash=0;kbs=[];guardT=0;guardCd=0;perfectWindow=0;combo=0;comboT=0;odT=0;wFire=0;wSkill=0;wAim=0;razorDash=null;razorCut=null;razorPending=null;razorParryCd=0;projectionFrameCd=0;projectionRush=null;rushTrail=[];acceleration=null;accelInvuln=0;frameEscape=null;frameEscapeCd=0;frameEscapeGrace=0;selfProjectionStacks=0;selfProjectionTimer=5;selfProjectionFrameTimer=1;selfProjectionFrames=[];frameShatters=[];playerFreeze=0;frozenPetals.length=0;lotusScreenT=0;iceLotus.length=0;iceShards.length=0;blue.lotusSlowStacks=0;}
function openStages(){chapter=1;show('stages');renderStages()}
const CHAPTER1={1:{name:'FIRST CONTACT',desc:'1× RED',reward:8},2:{name:'TWIN SPARK',desc:'2× RED',reward:8},3:{name:'TRIPLE THREAT',desc:'3× RED',reward:8},4:{name:'THE HUNTER',desc:'1× RED · AGGRESSIVE',reward:12},5:{name:'AGGRESSOR',desc:'1× RED · AGGRESSIVE + SKILL',reward:12},6:{name:'FIRST SHOT',desc:'1× GUNNER',reward:16},7:{name:'FIRST BLADE',desc:'1× SWORDMAN',reward:16},8:{name:'DUET',desc:'1× GUNNER + 1× SWORDMAN',reward:20},9:{name:'FIRING LINE',desc:'3× GUNNER',reward:24}};
function renderStages(){let grid=$('stageGrid'),two=chapter===2,three=chapter===3,four=chapter===4;grid.innerHTML='';
 $('chapterTitle').textContent='CHAPTER '+chapter;$('chapterSub').textContent=four?'THE WILD HAS TURNED AGAINST YOU. FIGHT THROUGH FOUR NATURE-BOUND SEALS.':three?'THE RIFT HAS OPENED AND IT BROUGHT OUT SOMETHING. TRY TO SEAL IT BACK.':two?'THE GROUND TREMBLES AS YOU FIGHT THROUGH THE ENEMIES':'THE MASTER OF BLADE AWAITS. CLEAR YOUR PATH TO HIM.';
 $('ch1Tab').className='chaptertab'+(two||three||four?'':' on');$('ch2Tab').className='chaptertab two'+(two?' on':'');$('ch2Tab').textContent=(unlockedStage>10?'':'🔒 ')+'CHAPTER 2';$('ch3Tab').className='chaptertab three'+(three?' on':'');$('ch3Tab').textContent=(unlockedStage>20?'':'🔒 ')+'CHAPTER 3';$('ch4Tab').className='chaptertab four'+(four?' on':'');$('ch4Tab').textContent=(unlockedStage>30?'':'🔒 ')+'CHAPTER 4';
 for(let i=four?31:three?21:two?11:1;i<=(four?40:three?30:two?20:10);i++){let b=document.createElement('button'),open=i<=unlockedStage,boss=i===10||i===20||i===30||i===40;b.className='stagebtn'+(boss?' boss':' ch2'+(four?' c4':three?' c3':two?'':' c1'));
  if(boss)b.innerHTML='<span class="bossmain">'+(open?'☠ &nbsp;'+stageLabel(i)+'&nbsp; ☠':'🔒 '+stageLabel(i))+'</span><small>BOSS · '+(i===40?'BLOOM COLOSSUS':i===30?'THE RIFT':i===20?'THE CRIMSON BERSERKER':'MASTER SWORDMAN')+'</small>';
  else if(two||three||four){let s=(four?CHAPTER4:three?CHAPTER3:CHAPTER2)[i],c={};for(let t of s.types)c[t]=(c[t]||0)+1;b.innerHTML=(open?'':'🔒 ')+stageLabel(i)+' &nbsp;·&nbsp; '+s.name+'<small>'+Object.keys(c).map(k=>c[k]+'× '+FOES[k].name).join(' + ')+' · +'+s.reward+' COINS</small>'}
  else{let s=CHAPTER1[i];b.innerHTML=(open?'':'🔒 ')+stageLabel(i)+' &nbsp;·&nbsp; '+s.name+'<small>'+s.desc+' · +'+s.reward+' COINS</small>'}
  b.disabled=!open;b.onclick=()=>{gameMode='campaign';stage=i;start()};grid.appendChild(b)}
 $('stageInfo').textContent=four&&unlockedStage<=30?'Defeat the Stage 3-10 boss to unlock Chapter 4.':three&&unlockedStage<=20?'Defeat the Stage 2-10 boss to unlock Chapter 3.':two&&unlockedStage<=10?'Defeat the Stage 10 boss to unlock Chapter 2.':''}
$('ch1Tab').onclick=()=>{chapter=1;renderStages()};$('ch2Tab').onclick=()=>{chapter=2;renderStages()};$('ch3Tab').onclick=()=>{chapter=3;renderStages()};$('ch4Tab').onclick=()=>{chapter=4;renderStages()};
const weaponData={
 basic:{name:'Basic Blue Ball',type:'Melee',kind:'Starter',attack:'Phase Dash',damage:'Dash impact',cooldown:'Dash cooldown',range:'Close',primary:'Your original Phase Dash. No weapon required. Dash into enemies to deal damage; no separate skill.',skill:'No weapon skill',cost:0},
 saber:{name:'Laser Blade',type:'Melee',kind:'Blade',attack:'Slash',damage:'20',cooldown:'2s',range:'Close',primary:'Impulsing Slash · 10 damage · 5s cooldown.',skill:'Impulsing Slash',cost:30},
 hammer:{name:'Pulse Breaker',type:'Melee',kind:'Heavy',attack:'Ground slam',damage:'20 / 40 charged',cooldown:'3s',range:'Area (AOE)',primary:'Hold up to 2.5s to charge a larger slam.',skill:'Rampaging Smash · 30 wider-AOE damage · 3s stun · 12s cooldown.',cost:50},
 sunaxe:{name:'Sun Axe',type:'Melee',kind:'Axe',attack:'Sun Slam',damage:'20 / 35 / 40 charged',cooldown:'2s',range:'Area (AOE)',primary:'Hold J to charge · 20 base damage · 35 at the half-charge tier · 40 + IGNITE + knockback at 3s full charge. Charging pulls enemies inside the growing impact radius.',skill:'PASSIVE · gains 1% damage reduction every 5 seconds, stacking to 20% for the whole match.',cost:150},
 laser:{name:'Laser Gun',type:'Range',kind:'Projectile',attack:'Laser shot',damage:'9',cooldown:'2s',range:'Long',primary:'Laser shot · 9 damage. Laser Beam · 10 damage per second · 4s duration · 8s cooldown.',skill:'Laser Beam',cost:30},
 trap:{name:'Photon Snare',type:'Range',kind:'Trap',attack:'Trap detonation',damage:'20 AOE',cooldown:'2s',range:'Placed trap',primary:'Place up to 5 traps. Homing Trap makes them chase one enemy for 10s · 20s cooldown.',skill:'Homing Trap',cost:30},
 disc:{name:'Cipher Ring',type:'Range',kind:'Returning disc',attack:'Boomerang disc',damage:'10 per hit',cooldown:'3s',range:'Mid-range',primary:'Pierces once and returns. Scattering Discs: 3 discs for 5s · 10 damage per hit · 15s cooldown.',skill:'Scattering Discs',cost:50},
 razor:{name:'Mono Razors',type:'Melee',kind:'Daggers',attack:'Dual swing',damage:'10 per swing',cooldown:'2s',range:'Close',primary:'Two daggers. Two swings, 10 damage each (0.3s apart). Reflects projectiles and parries well. Parry grants a 1s I-frame (3s CD).',skill:'Flashy Cut - lock + 1s windup - dash through - 5s stun - 5 damage / 0.5s for 5s - up to 3 re-casts - 20s CD',cost:500}
};
const RAZOR_SPECS={
 normal:{
  label:'NORMAL',title:'NORMAL MONO RAZORS',tone:'#7be8ff',rarity:'CLASSIC · BALANCED · DAGGERS',
  desc:'The original twin daggers. Clean, quick and dependable — two alternating swings that weave through a target and turn incoming fire aside.',
  passive:'PARITY · the two blades share one rhythm. A perfect parry grants a 1s I-frame (3s CD).',
  primary:'Left then right. Two swings, 10 damage each (0.3s apart). Reflects projectiles and parries well.',
  skill:'Flashy Cut · lock, 1s windup, dash through, 5s stun, then 5 damage / 0.5s for 5s · up to 3 re-casts · 20s CD.'
 },
 shadow:{
  label:'SHADOW DAGGERS',title:'SHADOW DAGGERS',tone:'#c7a1ff',rarity:'UNIQUE · SHADOW MONARCH · VOID',
  desc:'Twin fangs torn from the Shadow Monarch\'s domain. The left blade burns crimson; the right bleeds void-violet. They never swing together — one shadow strikes while the other waits.',
   passive:'VOIDBOUND · Mana 100 (regen 1/s). Press M to open System (20s CD) and summon allies with mana. Only the Shadow Monarch can unsheathe these blades.',
  primary:'Crimson left fang, then violet right fang. Two 10-damage swings that leave a red / purple afterimage.',
  skill:'Flashy Cut · the shadow variant cuts in both colors. Lock, dash, 5s stun, then 5 damage / 0.5s for 5s · 20s CD.'
 }
};
ownedWeapons=[...new Set(ownedWeapons.filter(id=>weaponData[id]||id==='katana'||id==='insectkatana'))];if(!ownedWeapons.includes('basic'))ownedWeapons.unshift('basic');if(!weaponData[equippedWeapon]&&equippedWeapon!=='katana'&&equippedWeapon!=='insectkatana')equippedWeapon='basic';
function saveEconomy(){localStorage.setItem('neonOrbitCoins',String(coins));localStorage.setItem('neonOrbitWeapons',JSON.stringify(ownedWeapons));localStorage.setItem('neonOrbitEquipped',equippedWeapon);localStorage.setItem('neonOrbitRazorVariant',razorVariant);updateCoinLabels()}
function katanaUnlocked(){return !!(ch1Clear||unlockedStage>=11)}
function razorUnlocked(){return localStorage.getItem('neonOrbitClr20')==='1'}
function updateCoinLabels(){for(let id of ['menuCoins','weaponCoins','coinHud'])if($(id))$(id).textContent='◈ '+coins+' COINS'}
function openWeapons(){renderWeapons();show('weapons')}
function renderWeapons(){updateCoinLabels()}
function nearestEnemy(){let alive=enemies.filter(e=>e.hp>0&&!e.shadowAlly);if(!alive.length)return null;return alive.reduce((a,b)=>Math.hypot(a.x-blue.x,a.y-blue.y)<Math.hypot(b.x-blue.x,b.y-blue.y)?a:b)}
function aimDirection(target=nearestEnemy()){let dx=0,dy=0;if(target){dx=target.x-blue.x;dy=target.y-blue.y}else{dx=(keys['ArrowRight']||keys.d?1:0)-(keys['ArrowLeft']||keys.a?1:0);dy=(keys['ArrowDown']||keys.s?1:0)-(keys['ArrowUp']||keys.w?1:0);if(!dx&&!dy){dx=blue.vx;dy=blue.vy}if(Math.hypot(dx,dy)<.5){dx=1;dy=0}}let d=Math.hypot(dx,dy)||1;return{x:dx/d,y:dy/d}}
function firePrimary(){if(masterIntroActive()||state!=='playing'||equippedWeapon==='basic'||weaponCd>0)return;
 if(equippedWeapon==='trap'){if(traps.length>=5){toast('MAXIMUM 5 TRAPS');return}traps.push({x:blue.x,y:blue.y,vx:0,vy:0,life:Infinity,homing:homingActive>0,target:homingTarget});weaponCd=2;let sk=currentSkin();ring(blue.x,blue.y,sk.glow,48,skinRingStyle());burst(blue.x,blue.y,sk.color,10,3,skinShape());return}
 weaponCd=2;
 if(equippedWeapon==='saber'){let dir=aimDirection(),angle=Math.atan2(dir.y,dir.x);let shielded=equippedSkin==='chrono'&&chronoBarrier>0;slashes.push({x:blue.x,y:blue.y,angle,life:.24,max:.24,color:'#aafaff',radius:shielded?CHRONO_RADIUS+14:88});burst(blue.x+dir.x*48,blue.y+dir.y*48,'#9cfaff',18,5);for(let e of enemies){if(e.hp<=0)continue;let dx=e.x-blue.x,dy=e.y-blue.y,d=Math.hypot(dx,dy),dot=(dx*dir.x+dy*dir.y)/(d||1);if(d<(shielded?CHRONO_RADIUS+e.r+6:112+Math.max(0,e.r-27))&&dot>.35)damage(e,20+meleeSkinBonus(),e.x,e.y,'SABER','#aafaff')}}
 else{let target=nearestEnemy();if(!target){weaponCd=0;return}let dir=aimDirection(target);let skin=currentSkin();sfx('projectile');shots.push({x:wTip(38).x,y:wTip(38).y,vx:dir.x*16,vy:dir.y*16,life:2.2,damage:9,color:skin.color,glow:skin.glow,accent:skin.accent,skinId:equippedSkin,kind:'laser'});burst(blue.x,blue.y,skin.color,8,3,skinShape())}}
function useSkill(){if(masterIntroActive()||state!=='playing'||equippedWeapon==='basic'||skillCd>0)return;let target=nearestEnemy();if(!target)return;
 if(equippedWeapon==='saber'){skillCd=5;let dir=aimDirection(target),angle=Math.atan2(dir.y,dir.x),sk=currentSkin();wFire=1;wSkill=1;sfx('swing');slashes.push({x:blue.x,y:blue.y,angle,life:.32,max:.32,color:sk.accent,radius:126,col:sk.color,core:'#ffffff',glow:sk.glow});slashes.push({x:blue.x,y:blue.y,angle,life:.22,max:.22,color:sk.accent,radius:92,col:sk.accent,core:'#ffffff',glow:sk.glow});slashWaves.push({x:blue.x+dir.x*32,y:blue.y+dir.y*32,vx:dir.x*620,vy:dir.y*620,dirX:dir.x,dirY:dir.y,life:.85,max:.85,hit:[]});burst(blue.x+dir.x*42,blue.y+dir.y*42,sk.accent,22,7,skinShape());ring(blue.x+dir.x*30,blue.y+dir.y*30,sk.glow,90,skinRingStyle());toast('IMPULSING SLASH')}
 else if(equippedWeapon==='laser'){skillCd=8;beams.push({target,life:4,max:4,tick:0});toast('LASER BEAM · TARGET LOCKED')}
 else if(equippedWeapon==='trap'){skillCd=20;homingTarget=target;homingActive=10;for(let t of traps){t.homing=true;t.target=target}toast('HOMING TRAP · 10 SECONDS')}}
function farthestEnemy(){let alive=enemies.filter(e=>e.hp>0&&!e.shadowAlly);if(!alive.length)return null;return alive.reduce((a,b)=>Math.hypot(a.x-blue.x,a.y-blue.y)>Math.hypot(b.x-blue.x,b.y-blue.y)?a:b)}
function startProjectionRush(){
 if(projectionRush||acceleration||frameEscape){toast(projectionRush?'PROJECTION RUSH ALREADY ACTIVE':acceleration?'ACCELERATION ACTIVE':'FRAME ESCAPE ACTIVE');return}
 let target=farthestEnemy();
 if(!target){toast('NO TARGET FOR PROJECTION RUSH');return}
 let apex=hasApex('projection'),dx=target.x-blue.x,dy=target.y-blue.y,d=Math.hypot(dx,dy)||1;
 let n=clamp(Math.round(d/110),3,6),frames=[];
 for(let i=1;i<=n;i++){let k=i/(n+1),off=Math.sin(k*Math.PI*2)*Math.min(22,d*.06);frames.push({x:clamp(blue.x+dx*k-dy/d*off,26,W-26),y:clamp(blue.y+dy*k+dx/d*off,26,H-26),hit:false,shown:false,pop:0,showAt:.2+(i-1)*(1.6/Math.max(1,n-1))})}
 projectionRush={phase:'charge',t:0,target,from:{x:blue.x,y:blue.y},frames,shattered:0,idx:0,tick:0,struck:false,passiveHits:0,apex};
 rushTrail=[];
 projectionFrameCd=Math.min(projectionFrameCd,0.1);
 blue.vx=0;blue.vy=0;blue.dash=0;skinAbilityCd=apex?12:14;
 ring(blue.x,blue.y,'#5ab6ff',115,'prism');burst(blue.x,blue.y,'#bfe4ff',18,6,'shard');
 texts.push({x:blue.x,y:blue.y-blue.r-26,text:'PROJECTION RUSH',color:'#5ab6ff',life:1.1});
 toast('PROJECTION RUSH · LOCKING FARTHEST TARGET');
}
function updateProjectionRush(dt){
 let pr=projectionRush;if(!pr)return;
 if(pr.phase==='charge'){
  pr.t+=dt;blue.vx=0;blue.vy=0;
  for(let f of pr.frames)if(!f.shown&&pr.t>=f.showAt){f.shown=true;f.pop=0;ring(f.x,f.y,'#5ab6ff',38,'prism');burst(f.x,f.y,'#bfe4ff',5,4,'square');}
  for(let f of pr.frames)if(f.shown)f.pop+=dt;
  if(pr.t>=2){pr.phase='dash';pr.t=0;pr.tick=0;pr.idx=0;pr.struck=false;for(let f of pr.frames)f.shown=true;sfx('dash');}
 } else if(pr.phase==='dash'){
  pr.t+=dt;pr.tick+=dt;const step=.075;
  while(pr.tick>=step&&pr.idx<pr.frames.length){
   pr.tick-=step;let f=pr.frames[pr.idx++];f.hit=true;pr.shattered++;
   let px=blue.x,py=blue.y;
   for(let k=1;k<=4;k++)rushTrail.push({x:px+(f.x-px)*k/4,y:py+(f.y-py)*k/4,life:.42,max:.42,r:blue.r*(1-.07*k)});
   blue.x=f.x;blue.y=f.y;blue.vx=0;blue.vy=0;
   frameShatters.push({x:f.x,y:f.y,life:.45,max:.45,rot:Math.random()*Math.PI});
   ring(f.x,f.y,'#5ab6ff',44,'prism');burst(f.x,f.y,'#bfe4ff',10,5,'square');burst(f.x,f.y,'#5ab6ff',6,4,'shard');
   rushFrameEnemies(px,py,f.x,f.y);
  }
  if(pr.idx>=pr.frames.length&&!pr.struck){
   pr.struck=true;let t=pr.target;
   if(t&&t.hp>0){
    let dx=t.x-pr.from.x,dy=t.y-pr.from.y,d=Math.hypot(dx,dy)||1;
    let ex=clamp(t.x+dx/d*(blue.r+t.r+30),blue.r+24,W-blue.r-24),ey=clamp(t.y+dy/d*(blue.r+t.r+30),blue.r+24,H-blue.r-24);
    let px=blue.x,py=blue.y;
    for(let k=1;k<=8;k++)rushTrail.push({x:px+(ex-px)*k/8,y:py+(ey-py)*k/8,life:.5,max:.5,r:blue.r*(1-.05*k)});
    blue.x=ex;blue.y=ey;
    let pf=projectionFrames.find(q=>q.target===t&&q.life>0);if(pf)shatterProjectionFrame(pf,50);
    let dmg=70+10*pr.shattered+(pr.apex?10:0);
    damage(t,dmg,t.x,t.y,'PROJECTION RUSH','#5ab6ff');
    ring(t.x,t.y,'#5ab6ff',150,'prism');ring(t.x,t.y,'#e8f6ff',86,'prism');
    burst(t.x,t.y,'#5ab6ff',30,9,'square');burst(t.x,t.y,'#e8f6ff',20,7,'shard');
    texts.push({x:t.x,y:t.y-t.r-24,text:'PROJECTION RUSH · '+dmg,color:'#bfe4ff',life:1.2});
    if(pr.shattered>0)texts.push({x:t.x,y:t.y-t.r-42,text:'+'+pr.shattered+' FRAMES · +'+(10*pr.shattered)+' DMG',color:'#5ab6ff',life:1.2});
    shake=Math.max(shake,16);hitStop=Math.max(hitStop,.07);
    rushFrameEnemies(px,py,ex,ey);
   }
   pr.phase='recover';pr.t=0;
  }
 } else if(pr.phase==='recover'){
  pr.t+=dt;
  if(pr.t>=.18){
   if(pr.passiveHits>0)projectionFrameCd=13;
   projectionRush=null;
  }
 }
}
function updateSelfProjection(dt,ix,iy){
 if(equippedSkin!=='projection'){selfProjectionFrames=[];return}
 selfProjectionTimer-=dt;
 if(selfProjectionTimer<=0){
  selfProjectionTimer+=5;
  if(selfProjectionStacks<5){
   selfProjectionStacks++;
   ring(blue.x,blue.y,'#5ab6ff',72,'prism');burst(blue.x,blue.y,'#bfe4ff',9,4,'square');
   texts.push({x:blue.x,y:blue.y-blue.r-24,text:'SELF PROJECTION '+(selfProjectionStacks*20)+'%',color:'#bfe4ff',life:.95});
   if(selfProjectionStacks>=5)toast('SELF PROJECTION · MAX SPEED · FRAMES ONLINE');
   updateHud();
  }
 }
 for(let f of selfProjectionFrames)f.life-=dt;
 for(let f of selfProjectionFrames){
  if(f.life<=0)continue;
  for(let e of enemies){
   if(e.hp<=0||!e.isEnemy||e.shadowAlly)continue;
   if(Math.hypot(e.x-f.x,e.y-f.y)<=e.r+28){
    f.life=0;
    projectionFrameOnCollide(e,true,true);
    ring(f.x,f.y,'#5ab6ff',82,'prism');burst(f.x,f.y,'#bfe4ff',12,5,'square');
    frameShatters.push({x:f.x,y:f.y,life:.4,max:.4,rot:Math.random()*Math.PI});
    break;
   }
  }
 }
 selfProjectionFrames=selfProjectionFrames.filter(f=>f.life>0);
 if(selfProjectionStacks>=5&&!frameEscape){
  selfProjectionFrameTimer=Math.max(0,selfProjectionFrameTimer-dt);
  let mvx=ix,mvy=iy;
  if(Math.hypot(mvx,mvy)<.1){mvx=blue.vx;mvy=blue.vy}
  if(selfProjectionFrameTimer<=0&&Math.hypot(mvx,mvy)>.6){
   let dl=Math.hypot(mvx,mvy)||1;
   let px=clamp(blue.x-mvx/dl*(blue.r+9),40,W-40),py=clamp(blue.y-mvy/dl*(blue.r+9),40,H-40);
   selfProjectionFrames.push({x:px,y:py,life:6,max:6,rot:(Math.random()-.5)*.18});
   ring(px,py,'#5ab6ff',46,'prism');
   selfProjectionFrameTimer=1;
  }
 } else selfProjectionFrameTimer=1;
}
function startFrameEscape(){
 if(state!=='playing'||equippedSkin!=='projection'||frameEscape||projectionRush||acceleration)return;
 if(frameEscapeCd>0){toast('FRAME ESCAPE RECHARGING');return}
 frameEscape={t:5,max:5};
 frameEscapeCd=14;
 blue.vx=0;blue.vy=0;blue.dash=0;
 ring(blue.x,blue.y,'#5ab6ff',190,'prism');ring(blue.x,blue.y,'#bfe4ff',120,'prism');
 burst(blue.x,blue.y,'#bfe4ff',26,8,'square');burst(blue.x,blue.y,'#5ab6ff',18,6,'shard');
 texts.push({x:blue.x,y:blue.y-blue.r-30,text:'FRAME ESCAPE',color:'#5ab6ff',life:1.2});
 toast('FRAME ESCAPE · INVINCIBLE 5s');
}
function frameEscapeHit(enemy){
 if(!frameEscape||!enemy||!enemy.isEnemy||enemy.hp<=0||enemy.shadowAlly)return;
 frameEscape=null;frameEscapeGrace=.35;
 let healed=Math.min(10,Math.max(0,blue.max-blue.hp));blue.hp+=healed;
 let dx=enemy.x-blue.x,dy=enemy.y-blue.y,d=Math.hypot(dx,dy)||1;
 if(d<1){let a=Math.random()*TAU;dx=Math.cos(a);dy=Math.sin(a);d=1}
 enemy.x=clamp(enemy.x+dx/d*95,enemy.r+36,W-enemy.r-36);
 enemy.y=clamp(enemy.y+dy/d*95,enemy.r+36,H-enemy.r-36);
 enemy.vx=dx/d*18;enemy.vy=dy/d*18;enemy.kbT=.25;
 ring(blue.x,blue.y,'#bfe4ff',150,'prism');ring(blue.x,blue.y,'#5ab6ff',105,'prism');
 burst(blue.x,blue.y,'#bfe4ff',20,7,'square');burst(blue.x,blue.y,'#5ab6ff',14,5,'shard');
 frameShatters.push({x:blue.x,y:blue.y,life:.6,max:.6,rot:Math.random()*Math.PI});
 texts.push({x:blue.x,y:blue.y-blue.r-26,text:healed>0?'FRAME SHATTERED · +'+healed+' HP':'FRAME SHATTERED',color:'#bfe4ff',life:1.1});
 toast(healed>0?'FRAME SHATTERED · +'+healed+' HP':'FRAME SHATTERED');
 sfx('hit');
}
function startAcceleration(){
 if(state!=='playing'||equippedSkin!=='projection'||projectionRush||acceleration||frameEscape)return;
 if(blue.dashCd>0){toast('ACCELERATION RECHARGING');return}
 let targets=[];
 for(let f of projectionFrames)if(f.life>0&&f.target&&f.target.hp>0&&targets.indexOf(f.target)<0)targets.push(f.target);
 targets.sort((a,b)=>Math.hypot(a.x-blue.x,a.y-blue.y)-Math.hypot(b.x-blue.x,b.y-blue.y));
 if(!targets.length){toast('ACCELERATION CANCELLED · NO FRAMED ENEMIES');return}
 acceleration={phase:'windup',t:0,targets,idx:0,nextAt:0};
 blue.vx=0;blue.vy=0;blue.dash=0;blue.dashCd=3;
 ring(blue.x,blue.y,'#5ab6ff',120,'prism');burst(blue.x,blue.y,'#bfe4ff',16,6,'shard');
 texts.push({x:blue.x,y:blue.y-blue.r-26,text:'ACCELERATION',color:'#5ab6ff',life:1});
 toast(targets.length?'ACCELERATION · '+targets.length+' FRAMED TARGET'+(targets.length>1?'S':''):'ACCELERATION · 0.5s');
}
function updateAcceleration(dt){
 let ac=acceleration;if(!ac)return;
 if(ac.phase==='windup'){
  ac.t+=dt;blue.vx=0;blue.vy=0;
  if(!projectionFrames.some(f=>f.life>0&&f.target&&f.target.hp>0)){acceleration=null;blue.dashCd=0;toast('ACCELERATION CANCELLED');return}
  if(ac.t>=.5){ac.phase='dash';ac.t=0;ac.nextAt=0;sfx('dash');}
 } else if(ac.phase==='dash'){
  ac.t+=dt;
  if(ac.t>=ac.nextAt){
   let t=ac.targets[ac.idx++];
   if(t&&t.hp>0&&projectionFrames.some(f=>f.target===t&&f.life>0)){
    let dx=t.x-blue.x,dy=t.y-blue.y,d=Math.hypot(dx,dy)||1;
    let ex=clamp(t.x+dx/d*(blue.r+t.r+26),blue.r+24,W-blue.r-24),ey=clamp(t.y+dy/d*(blue.r+t.r+26),blue.r+24,H-blue.r-24);
    let px=blue.x,py=blue.y;
    for(let k=1;k<=10;k++)rushTrail.push({x:px+(ex-px)*k/10,y:py+(ey-py)*k/10,life:.42,max:.42,r:blue.r*(1-.05*k)});
    blue.x=ex;blue.y=ey;blue.vx=0;blue.vy=0;
    let f=projectionFrames.find(q=>q.target===t&&q.life>0);if(f)shatterProjectionFrame(f,50);
    ring(t.x,t.y,'#5ab6ff',95,'prism');burst(t.x,t.y,'#bfe4ff',16,6,'square');burst(t.x,t.y,'#5ab6ff',10,5,'shard');
    texts.push({x:t.x,y:t.y-t.r-20,text:'ACCEL · 50',color:'#bfe4ff',life:.85});
    shake=Math.max(shake,10);
   }
   ac.nextAt+=.32;
   if(ac.idx>=ac.targets.length){ac.phase='recover';ac.t=0;}
  }
 } else if(ac.phase==='recover'){
  ac.t+=dt;
  if(ac.t>=.15){accelInvuln=2;acceleration=null;}
 }
}
function useSkinAbility(){if(masterIntroActive()||state!=='playing'||skinAbilityCd>0||acceleration||frameEscape)return;let id=equippedSkin,dir=aimDirection(),target=nearestEnemy();sfx('skill');
 if(id==='frost'){frostAbsoluteZeroCharge();}
 else if(id==='verdant'){let healed=Math.min(hasApex('verdant')?50:35,blue.max-blue.hp);if(healed<=0){toast('HP ALREADY FULL');return}blue.hp+=healed;skinAbilityCd=hasApex('verdant')?10:12;ring(blue.x,blue.y,'#5dff9b',145,'leaf');burst(blue.x,blue.y,'#5dff9b',32,7,'leaf');texts.push({x:blue.x,y:blue.y-42,text:'+'+healed+' HEAL',color:'#8dffba',life:1});toast('SELF HEAL · +'+healed+' HP')}
 else if(id==='void'){let x=clamp(blue.x+dir.x*210,90,W-90),y=clamp(blue.y+dir.y*210,90,H-90),duration=hasApex('void')?7:5,radius=hasApex('void')?275:250;blackholes.push({x,y,life:duration,max:duration,radius,age:0,fx:0,seed:Math.random()*100});skinAbilityCd=10;ring(x,y,'#ffd27a',120,'void');ring(x,y,'#6ef0ff',190,'prism');ring(x,y,'#ed5cff',255,'void');burst(x,y,'#ed5cff',34,6,'void');burst(x,y,'#6ef0ff',22,7,'void');burst(x,y,'#ffd27a',18,8,'flare');shake=Math.max(shake,10);toast('BLACKHOLE · '+duration+' SECONDS')}
 else if(id==='toxic'){let x=target?clamp(target.x,105,W-105):clamp(blue.x+dir.x*190,105,W-105),y=target?clamp(target.y,105,H-105):clamp(blue.y+dir.y*190,105,H-105),duration=8;toxicClouds.push({x,y,life:duration,max:duration,radius:180,tick:0,ticks:0,age:0,fx:0,puffs:Array.from({length:20},()=>({a:Math.random()*6.283,d:Math.random()*.8,sp:(Math.random()-.5)*.9,sz:.32+Math.random()*.3,ph:Math.random()*6.283})),bubbles:Array.from({length:18},()=>({a:Math.random()*6.283,d:Math.random()*.85,ph:Math.random(),sp:.25+Math.random()*.35,sz:2+Math.random()*3.5}))});ring(x,y,'#c7ff35',235,'leaf');burst(x,y,'#9dff26',26,3,'square');skinAbilityCd=24;ring(x,y,'#55c900',200,'leaf');burst(x,y,'#c7ff35',32,5,'leaf');toast('TOXIC CLOUD · '+duration+'s · 70% SLOW')}
 else if(id==='thunder'){skinAbilityDuration=5;skinAbilityCd=15;burst(blue.x,blue.y,'#ffe45c',28,8,'spark');burst(blue.x,blue.y,'#ffffff',22,11,'spark');burst(blue.x,blue.y,'#806bff',18,9,'spark');ring(blue.x,blue.y,'#806bff',130,'void');ring(blue.x,blue.y,'#ffffff',90,'void');ring(blue.x,blue.y,'#ffe45c',240,'void');lightningStrikes.push({kind:'nova',x:blue.x,y:blue.y,life:.6,max:.6,radius:240,seed:Math.random()*100});for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-blue.x,e.y-blue.y)<=240+e.r){damage(e,40,e.x,e.y,'THUNDER FLASH','#ffe45c');e.shock=1.1;e.vx=0;e.vy=0;e.attack=null}}shake=Math.max(shake,20);toast('THUNDER FLASH · 40 DMG + SPEED BOOST')}
 else if(id==='inferno'){let duration=hasApex('inferno')?6:5;flameTrails.push({x:blue.x,y:blue.y,life:duration,max:duration,r:34,seed:Math.random()*10});burst(blue.x,blue.y,'#ffd27a',16,6,'flare');burst(blue.x,blue.y,'#ff9b37',14,4,'flare');shake=Math.max(shake,8);skinAbilityDuration=duration;flameSample=0;skinAbilityCd=10;infernoTrailActive=true;for(let i=0;i<18;i++)burst(blue.x,blue.y,'#ff642d',1,5,'flare');ring(blue.x,blue.y,'#ff4a16',92,'solar');toast('INFERNO TRAIL · '+duration+' SECONDS')}
 else if(id==='prism'){for(let i=0;i<2;i++){let a=i*Math.PI+Math.PI/2;novaBalls.push({x:blue.x+Math.cos(a)*42,y:blue.y+Math.sin(a)*42,vx:0,vy:0,r:13,life:10,nextHit:new Map()})}skinAbilityCd=20;ring(blue.x,blue.y,'#ff8de7',145,'prism');burst(blue.x,blue.y,'#ffffff',28,7,'shard');if(typeof sfx==='function')sfx('novaSummon');toast('NOVA GUARDIANS SUMMONED')}
 else if(id==='chrono'){timeStopActive=7;chronoDomain={life:7,max:7,radius:Math.max(W,H)};for(let e of enemies)if(e.hp>0){e.frozen=Math.max(e.frozen||0,7);e.vx=0;e.vy=0;e.chronoDoom=0;chronoShards.push({x:e.x,y:e.y,t:0,life:7,target:e})}skinAbilityCd=30;ring(blue.x,blue.y,'#55ffe0',210,'prism');burst(blue.x,blue.y,'#bafff5',35,6,'shard');toast('TIME DOMAIN · 7 SECONDS')}
 else if(id==='blossom'){let apex=hasApex('blossom'),R=apex?440:350;blossomShock=1.5;blossomPetals=[];
   // burst of petals, blossoms, leaves and pollen carried outward by the bloom
   for(let i=0;i<64;i++){let a=i/64*TAU+Math.random()*.1,kind=i%8<4?'petal':i%8<6?'blossom':i%8<7?'leaf':'pollen',sp=110+Math.random()*300,l=1.5+Math.random()*1.1;
    blossomPetals.push({x:blue.x+Math.cos(a)*(20+Math.random()*20),y:blue.y+Math.sin(a)*(20+Math.random()*20),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:l,max:l,a,rot:a,spin:(Math.random()-.5)*5,size:kind==='blossom'?4+Math.random()*3:2.4+Math.random()*3,kind,delay:i<18?0:Math.random()*.22,grav:kind==='pollen'?-10:5})}
   for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-blue.x,e.y-blue.y)<R+40){let dx=e.x-blue.x,dy=e.y-blue.y,d=Math.hypot(dx,dy)||1,force=28+Math.random()*8;e.vx=dx/d*force;e.vy=dy/d*force;e.x+=dx/d*24;e.y+=dy/d*24;e.kbT=.22;e.attack=null;e.dashWarn=null;e.blossomSlow=Math.max(e.blossomSlow||0,2);e.blossomSlowMul=.1;texts.push({x:e.x,y:e.y-38,text:'BLOOM SLOW',color:'#ffb7d5',life:.8});ring(e.x,e.y,'#ffb7d5',64,'leaf');blossomHits.push({x:e.x,y:e.y,life:.8,max:.8,rot:Math.random()*TAU,seed:Math.random()*TAU,scale:1});
    for(let j=0;j<6;j++){let a=Math.random()*TAU,l=.5+Math.random()*.45;blossomPetals.push({x:e.x,y:e.y,vx:Math.cos(a)*(50+Math.random()*150),vy:Math.sin(a)*(50+Math.random()*150),life:l,max:l,a,rot:a,spin:(Math.random()-.5)*6,size:2.2+Math.random()*2.4,kind:j%3===0?'blossom':'petal',delay:0,grav:26})}}}
   skinAbilityCd=apex?16:20;shake=Math.max(shake,18);hitStop=Math.max(hitStop,.06);ring(blue.x,blue.y,'#ffb7d5',R,'leaf');ring(blue.x,blue.y,'#fff0f6',R*.6,'leaf');burst(blue.x,blue.y,'#fff0f6',45,12,'leaf');toast('BLOOMING BLOSSOM')}
 else if(id==='rust'){
   let t=nearestEnemy(); if(!t){skinAbilityCd=0;return;}
   magneticField={x:t.x,y:t.y,target:t,life:2,max:2,R:250,seed:Math.random()*6.283};
   skinAbilityCd=17;
   ring(t.x,t.y,'#d46a3a',250,'prism');ring(t.x,t.y,'#ffd0a8',160,'prism');burst(t.x,t.y,'#ffd0a8',24,7,'shard');burst(t.x,t.y,'#d46a3a',16,5,'square');
   toast('MAGNETIC FIELD')
  }
 else if(id==='projection'){startProjectionRush()}
  else if(id==='abyssal'){
    let near=enemies.filter(e=>e.hp>0&&!e.shadowAlly).sort((a,b)=>Math.hypot(a.x-blue.x,a.y-blue.y)-Math.hypot(b.x-blue.x,b.y-blue.y)).slice(0,3);
    if(!near.length)return;
    let apex=hasApex('abyssal');
    let bx=clamp(blue.x-dir.x*70,60,W-60),by=clamp(blue.y-dir.y*70,60,H-60);
    skinAbilityCd=apex?18:20;
    let chained=abyssChains.find(c=>c.passive&&c.target&&c.target.hp>0&&!c.target.shadowAlly);
    if(chained){
     let tg=chained.target,victim=null,best=340;
     for(let e of enemies){if(e===tg||e.hp<=0||e.shadowAlly)continue;let d=Math.hypot(e.x-tg.x,e.y-tg.y);if(d<best){best=d;victim=e}}
     abyssSwarmCast=null;abyssSwarmFish=[];
     abyssPortal={x:bx,y:by,life:victim?3.6:3.4,max:victim?3.6:3.4,t:0,seed:Math.random()*10,scale:1.3};
     let sdir=Math.atan2(tg.y-by,tg.x-bx),strail=[];
     for(let i=4;i>=0;i--)strail.push({x:bx-Math.cos(sdir)*i*6,y:by-Math.sin(sdir)*i*6});
     abyssSerpent={x:bx,y:by,target:tg,victim:victim,t:0,seed:Math.random()*10,dir:sdir,trail:strail,hit:false,locked:false,pierced:false};
     abyssMarks=[{target:tg,life:3.2,max:3.2,seed:Math.random()*10}];
     if(victim)abyssMarks.push({target:victim,life:3.2,max:3.2,seed:Math.random()*10});
     burst(tg.x,tg.y-tg.r-52,'#8ff7ef',12,4,'spark');
     toast('ABYSSAL SERPENT \u00b7 THE DEEP CLAIMS');
    }else{
     let count=apex?12:10,interval=0.22;
     abyssSerpent=null;
     abyssSwarmCast={targets:near,left:count,interval,t:0};
     abyssPortal={x:bx,y:by,life:count*interval+1.4,max:count*interval+1.4,t:0,seed:Math.random()*10};
     abyssMarks=near.map(tg=>({target:tg,life:count*interval+2.5,max:count*interval+2.5,seed:Math.random()*10}));
     for(let tg of near){ring(tg.x,tg.y-tg.r-36,'#47d7c6',30,'void');burst(tg.x,tg.y-tg.r-36,'#8ff7ef',8,3,'spark');burst(tg.x,tg.y,'#47d7c6',8,3,'spark')}
     toast('ABYSSAL SWARM \u00b7 THE DEEP ANSWERS');
    }
    if(state==='playing')sfxNoise(.5,.3,80)
   }
  else if(id==='insecthashira'){ihCast()}
  else if(id==='gravebeat'){skinAbilityCd=35;sfx('lastPiece');setMusic('lastPiece');graveDomain={life:10,max:10,t:0,spawnT:.45,interval:.7,beatT:1.25,lashT:2.4,seed:Math.random()*10,notes:0};if(!graveMarks.some(m=>m.life>0&&m.target&&m.target.hp>0&&!m.target.shadowAlly)){let pool=enemies.filter(e=>e.hp>0&&!e.shadowAlly);if(pool.length){let m=pool.sort((a,b)=>Math.hypot(a.x-blue.x,a.y-blue.y)-Math.hypot(b.x-blue.x,b.y-blue.y))[0];graveMarks=[{target:m,life:10,max:10,seed:Math.random()*10}];burst(m.x,m.y,'#ff5f87',10,3,'spark');texts.push({x:m.x,y:m.y-m.r-24,text:'HEARTBEAT',color:'#ff8ea0',life:.8,font:'bold 11px Segoe UI'});}}ring(blue.x,blue.y,'#ff1a3d',W*.40,'void');ring(blue.x,blue.y,'#ff5f87',W*.26,'void');ring(blue.x,blue.y,'#ffffff',90,'void');burst(blue.x,blue.y,'#ff5f87',20,7,'spark');burst(blue.x,blue.y,'#ffffff',10,4,'spark');burst(blue.x,blue.y,'#8a0016',12,4,'flare');shake=Math.max(shake,7);texts.push({x:blue.x,y:blue.y-blue.r-40,text:'THE LAST PIECE',color:'#ff8ea0',life:1.5,font:'bold 16px Segoe UI'});toast('THE LAST PIECE · 10 SECONDS')}
 else if(id==='solar'){meteorCharge=2;skinAbilityCd=20;toast('METEOR CHARGING · 2 SECONDS')}
  else if(id==='shadow'){shadowDomains.push({x:W/2,y:H/2,life:10,max:10,tick:0,radius:Math.max(W,H),seed:Math.random()*100,fx:[]});skinAbilityCd=30;ring(blue.x,blue.y,'#32105f',300,'prism');ring(blue.x,blue.y,'#c7a1ff',200,'prism');burst(blue.x,blue.y,'#5f38a8',60,12,'spark');burst(blue.x,blue.y,'#c7a1ff',40,9,'shard');shake=Math.max(shake,18);setMusic('shadow');toast('SHADOW DOMAIN · 10 SECONDS')}
 else{toast('NO ACTIVE SKIN ABILITY')}}

function start(){if(stage!==0&&equippedWeapon==='insectkatana'&&!ownedWeapons.includes('insectkatana'))equippedWeapon='basic';if(equippedWeapon==='insectkatana'&&equippedSkin!=='insecthashira')equippedWeapon='basic';if(equippedSkin==='insecthashira'&&equippedWeapon!=='insectkatana'&&ownedWeapons.includes('insectkatana'))equippedWeapon='insectkatana';if(gameMode==='infinite'&&infiniteWave===1)infiniteIntermission=0;if(isWaveTrial(stage)&&trialWave(stage)===1){trial2Intermission=0;trial2CardPending=false;trial2Cards=[];trial2CardTimer=0;hideTrial2Cards();}hideWaveTimer();reset();state='playing';show('');$('hud').style.display='block';setMusic('battle');toast(gameMode==='infinite'?'INFINITE MODE · WAVE '+infiniteWave+(infiniteWave%10===0?' · BOSS WAVE':''):stage===0?'TRAINING STAGE':'STAGE '+stageLabel(stage)+(enemies.some(e=>e.type)?' · '+foeLabel():''));if(gameMode==='campaign'&&stage>=31&&stage<=40&&enemies.length===0){victoryPaid=true;$('infStats').style.display='none';let reward=CHAPTER4[stage]?.reward||15;coins+=reward;saveEconomy();questEvent('coins',reward);questEvent('stage',stage);state='over';graveDomain=null;graveNotes=[];$('hud').style.display='none';if(musicTrack==='lastPiece')setMusic('battle');unlockedStage=Math.max(unlockedStage,Math.min(LAST_STAGE,stage+1));localStorage.setItem('neonOrbitUnlocked',String(unlockedStage));$('resultTitle').textContent='VICTORY';$('resultTitle').style.color='#59eaff';$('resultSub').textContent=(stage===40?'CHAPTER 4 CLEARED · THE NATURAL HABITATS ARE STABILIZED':stage===30?'CHAPTER 3 CLEARED · THE RIFT IS SEALED · CHAPTER 4 UNLOCKED':stage===20?'CHAPTER 2 CLEARED · CHAPTER 3 UNLOCKED!':stage===LAST_STAGE?'ALL STAGES CLEARED':'STAGE '+stageLabel(stage)+' CLEARED · STAGE '+stageLabel(stage+1)+' UNLOCKED')+' · +'+reward+' COINS';$('resultSub').style.color='#59eaff';$('againBtn').style.display='block';$('resultMenuBtn').style.display='block';$('againBtn').textContent='☰  STAGE SELECT';show('result')}}
function menu(){infiniteIntermission=0;trial2Intermission=0;trial2CardPending=false;trial2Cards=[];trial2CardTimer=0;hideTrial2Cards();hideWaveTimer();shadowSystemOpen=false;if(typeof hideShadowSystem==="function")hideShadowSystem();state='menu';setWorld(false);$('hud').style.display='none';show('menu');setMusic('menu')}
function pause(){if(state!=='playing')return;if(shadowSystemOpen)hideShadowSystem();state='paused';hideWaveTimer();show('pause');stopMusic();let rb=$('restartBtn');if(rb)rb.style.display=(gameMode==='campaign'&&isTrialStage())?'none':'block'}
let optionsReturnToPause=false;
function openOptions(fromPause=false){optionsReturnToPause=fromPause;initAudio();setMusic('menu');$('musicVolume').value=musicVolume;$('musicMute').checked=musicMuted;$('fx').value=fx;$('fps').value=String(fpsSetting);show('options')}
function resume(){state='playing';optionsReturnToPause=false;show('');if(ecl.dom)setMusic('eclipse');else if((ecl.domCharge||0)>0){setMusic('off');primeEclipseAudio()}else if(ihPI()&&!(stage===TRIAL3_STAGE&&(trialWave(stage)||1)===3))setMusic('insectTheme');else if(stage===TRIAL3_STAGE&&(trialWave(stage)||1)===3&&equippedSkin==='insecthashira'&&equippedWeapon==='insectkatana')setMusic('insectFrost');else setMusic(graveDomain?'lastPiece':shadowDomains.length?'shadow':'battle')}
function toast(t){$('toast').textContent=t;$('toast').style.opacity=1;clearTimeout(toast._t);toast._t=setTimeout(()=>$('toast').style.opacity=0,650)}
function toastLong(t,ms){$('toast').textContent=t;$('toast').style.opacity=1;clearTimeout(toast._t);toast._t=setTimeout(()=>$('toast').style.opacity=0,ms||1600)}
function projectionReadyPopup(){
 toastLong('ART OF PROJECTION · READY',1700);
 texts.push({x:blue.x,y:blue.y-blue.r-32,text:'FRAME READY',color:'#5ab6ff',life:1.2});
 ring(blue.x,blue.y,'#5ab6ff',78,'prism');ring(blue.x,blue.y,'#bfe4ff',44,'prism');
}
function projectionCdTick(dt,cdm){
 let was=projectionFrameCd;
 projectionFrameCd=Math.max(0,projectionFrameCd-dt*cdm);
 if(was>0&&projectionFrameCd<=0&&equippedSkin==='projection'&&state==='playing'&&!projectionRush)projectionReadyPopup();
 return projectionFrameCd;
}
function updateHud(){
 $('stageNumber').textContent=gameMode==='infinite'?infiniteWave:stageLabel(stage);$('stageMode').textContent=gameMode==='infinite'?(infiniteWave%10===0?'INFINITE · BOSS WAVE':'INFINITE MODE'):stage===101?'SOLAR TRIAL':stage===102?('SHADOW TRIAL - WAVE '+trial2Wave+'/'+trialWaves(102).length):stage===103?('INSECT / FROST TRIAL - WAVE '+trial3Wave+'/'+trialWaves(103).length):stage===10?'BOSS ENCOUNTER':stage===0?'TRAINING':'COMBAT SIMULATION';$('stageMode').style.color=(gameMode==='infinite'&&infiniteWave%10===0)||stage===10?'#ff5c7f':'';
 document.querySelector('.playerbox .name.red').textContent=enemies.some(e=>e.type)?foeLabel():stage===0?'TRAINING DUMMIES':'RED CPU SQUAD';
 $('bluehp').style.width=clamp(blue.hp/blue.max*100,0,100)+'%';
 let sk=currentSkin();$('bluehp').style.background='linear-gradient(90deg,'+sk.color+','+sk.accent+')';$('bluehp').style.boxShadow='0 0 15px '+sk.glow;
 document.querySelector('.playerbox .name.blue').textContent='01 / '+sk.name.toUpperCase();document.querySelector('.playerbox .name.blue').style.color=sk.color;
 $('blueval').textContent=Math.ceil(blue.hp)+' / '+blue.max+' HP';
 $('redhp').style.width=(enemies.length?enemies.reduce((n,e)=>n+Math.max(0,e.hp),0)/enemies.reduce((n,e)=>n+(e.max||50),0)*100:0)+'%';
 $('redval').textContent=enemies.length+' CPU'+(enemies.length>1?'S':'')+' · '+enemies.reduce((n,e)=>n+Math.ceil(Math.max(0,e.hp)),0)+' HP';
 let basic=equippedWeapon==='basic';
 $('abilityLabel').textContent=basic?(equippedSkin==='projection'?'FRAME ESCAPE':'PHASE DASH'):(equippedWeapon==='saber'?'LASER BLADE':equippedWeapon==='laser'?'LASER BEAM':equippedWeapon==='disc'?'SCATTERING DISCS':equippedWeapon==='hammer'?'RAMPAGING SMASH':equippedWeapon==='sunaxe'?'SUN SLAM':equippedWeapon==='razor'?'FLASHY CUT':'HOMING TRAP');
 $('controlHint').textContent=basic?(equippedSkin==='projection'?'FRAME ESCAPE J · ACCELERATION K':'PHASE DASH  SPACE'):equippedWeapon==='trap'?'PLACE TRAP J · HOMING K':equippedWeapon==='hammer'?'HOLD J CHARGE · RELEASE SMASH · K RAMPAGE':equippedWeapon==='sunaxe'?'HOLD J CHARGE · RELEASE SUN SLAM':'PRIMARY J · SKILL K';
 $('weaponHud').textContent='WEAPON: '+weaponData[equippedWeapon].name.toUpperCase()+(equippedWeapon==='trap'?' · '+traps.length+'/5 TRAPS':'');
 if(equippedWeapon==='sunaxe')$('weaponHud').textContent+=' · RESIST '+axePassiveStacks+'%';
 $('skillHud').textContent=basic?(equippedSkin==='projection'?'J FRAME ESCAPE · '+(frameEscapeCd>0?frameEscapeCd.toFixed(1)+'s':'READY')+' · K ACCELERATION · '+(blue.dashCd>0?blue.dashCd.toFixed(1)+'s':(projectionFrames.some(f=>f.life>0&&f.target&&f.target.hp>0)?'READY':'NEED FRAME')):'PHASE DASH · '+(blue.dashCd>0?blue.dashCd.toFixed(1)+'s':'READY')):'J '+(equippedWeapon==='trap'?'PLACE TRAP':equippedWeapon==='hammer'?(hCharging?'CHARGING '+hCharge.toFixed(1)+'s':'HOLD TO CHARGE'):equippedWeapon==='sunaxe'?(axeCharging?'CHARGING '+axeCharge.toFixed(1)+'s':'HOLD TO CHARGE'):'PRIMARY')+' '+(weaponCd>0?weaponCd.toFixed(1)+'s':'READY')+' · K '+(skillCd>0?skillCd.toFixed(1)+'s':'READY');
 let abilityNames={verdant:'SELF HEAL',void:'BLACKHOLE',frost:'ABSOLUTE ZERO',shadow:'SHADOW DOMAIN',toxic:'TOXIC CLOUD',thunder:'THUNDER FLASH',inferno:'FLAME TRAIL',prism:'NOVA GUARDIANS',chrono:'TIME DOMAIN',blossom:'BLOOMING BLOSSOM',rust:'MAGNETIC FIELD',projection:'PROJECTION RUSH',abyssal:'ABYSSAL SWARM',gravebeat:'THE LAST PIECE',solar:'METEOR STRIKE'};
 let passiveNames={projection:'ART OF PROJECTION · '+(projectionFrameCd>0?projectionFrameCd.toFixed(1)+'s':'READY')+' · SELF-PROJ +'+(selfProjectionStacks*20)+'%',plasma:'TRAINED KNIGHT · +'+(7+(hasApex('plasma')?5:0))+' MELEE',frost:'FREEZING TOUCH · '+(freezeReady>0?freezeReady.toFixed(1)+'s':'READY'),toxic:'TOXICITY · '+(poisonReady/(hasApex('toxic')?1.25:1)>0?(poisonReady/(hasApex('toxic')?1.25:1)).toFixed(1)+'s':'READY'),thunder:'CALL OF THUNDER · '+(thunderTimer/(hasApex('thunder')?10/8:1)).toFixed(1)+'s',prism:'EVASION · '+(hasApex('prism')?'25%':'20%')+' DODGE',shadow:'AWAKEN · '+(razorShadowActive()?50:30)+'% ALLY / SHADOW GRASP',chrono:'SLOW-MO '+chronoStacks+'/6 · '+(chronoStacks*10)+'% SLOW · BARRIER '+(chronoBarrier>0?'ACTIVE '+chronoBarrier.toFixed(1)+'s':'IN '+(Math.max(0,chronoPassiveTimer)/(hasApex('chrono')?12/10:1)).toFixed(1)+'s'),rust:'RUSTY BARRIER '+(rustBarrierT>0&&rustBarrierHp>0?('ACTIVE '+rustBarrierHp+' HP · '+rustBarrierT.toFixed(1)+'s'):'CD '+Math.max(0,rustBarrierCd).toFixed(1)+'s'),solar:'SOLAR BURN · '+(hasApex('solar')?'13':'10')+' DAMAGE / S',abyssal:'ABYSSAL CHAINS · '+(Math.max(0,abyssalPassiveTimer)).toFixed(1)+'s',gravebeat:'TEMPO '+(gravePulseCd>0?'· CD '+Math.max(0,gravePulseCd).toFixed(1)+'s':(graveTempo>=15?'· MAX (15/15)':(graveTempo||0)+'/15'))+(graveTempo>=15?' ✦':'')+' · HEARTBEAT '+(graveMarks.some(m=>m.life>0&&m.target&&m.target.hp>0)?'MARKED':'T'+Math.max(0,graveHeartCd).toFixed(1)+'s'),pride:'UNYIELDING AURA · SUN TOUCH · SUN DOWN REVIVE'};
 $('skinAbilityHud').textContent=(abilityNames[equippedSkin]||'NO ACTIVE POWER')+(equippedSkin==='inferno'&&skinAbilityDuration>0?' · ACTIVE '+skinAbilityDuration.toFixed(1)+'s':'')+(equippedSkin==='gravebeat'&&graveDomain?' · DOMAIN '+graveDomain.life.toFixed(1)+'s':'')+(abilityNames[equippedSkin]?' · Q '+(skinAbilityCd>0?skinAbilityCd.toFixed(1)+'s':'READY'):'');
 $('skinPassiveHud').textContent='PASSIVE · '+(passiveNames[equippedSkin]||'NONE')+(hasApex()?' · APEX '+APEX_PASSIVES[equippedSkin].name.toUpperCase():'');
 let cd=basic?(equippedSkin==='projection'?frameEscapeCd:blue.dashCd):skillCd,maxcd=basic?(equippedSkin==='projection'?14:3):equippedWeapon==='laser'?8:equippedWeapon==='trap'?20:equippedWeapon==='sunaxe'?2:(equippedWeapon==='disc'||equippedWeapon==='hammer')?15:5,p=clamp(1-cd/maxcd,0,1);
 $('dashfill').style.width=(p*100)+'%';$('dashstate').textContent=cd<=0?'READY':cd.toFixed(1)+'s · RECHARGING';updateCoinLabels()
}
function burst(x,y,color,n=18,power=5,shape='square'){n=Math.max(1,Math.round(n*Q.parts));for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=Math.random()*power+1;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:Math.random()*.45+.25,max:.7,size:Math.random()*4+1,color,shape,q:1})}}
function fxCount(n,min=1){let scale=Q.lite?.38:Q.mid?.62:1;return Math.max(min,Math.round(n*scale));}
function ring(x,y,color,max=90,style='plain'){if(Q.lite){if(rings.some(r=>r.life>.36&&Math.abs(r.x-x)<24&&Math.abs(r.y-y)<24))return;style='plain'}rings.push({x,y,r:8,max,life:.38,color,style})}
function skinImpact(x,y,skin){sfx('effect');let id=equippedSkin,main=skin.color,glow=skin.glow,accent=skin.accent,heavy=id==='gravebeat'?.55:1;ring(x,y,glow,112*heavy,skinRingStyle(id));ring(x,y,accent,68*heavy,skinRingStyle(id));let shape=skinShape(id);if(id==='insecthashira'){ihButterflyBurst(x,y,Math.round(10*heavy),1.6,3,.9,main,accent);ihButterflyBurst(x,y,Math.round(6*heavy),1.1,2.6,.8,accent,'#ffffff')}else{burst(x,y,main,Math.round(18*heavy),8*heavy,shape);burst(x,y,accent,Math.round(12*heavy),5*heavy,shape)}if(id==='solar'){for(let i=0;i<12;i++){let a=i*Math.PI/6;particles.push({x,y,vx:Math.cos(a)*8,vy:Math.sin(a)*8,life:.38,max:.38,size:3,color:accent,shape:'ray'})}}skinImpacts.push({x,y,id,life:.45,max:.45,seed:Math.random()*100});if(skinImpacts.length>60)skinImpacts.shift()}
// Poison cannot be purged by normal means. Only invincibility or poison immunity (Toxic Mirage) removes it;
// chrono time-stop merely pauses its ticks and lets them resume afterwards.
function playerInvincible(){return !!(ecl.domCharge>0||projectionRush||acceleration||accelInvuln>0||frameEscape||frameEscapeGrace>0||kInv>0||(ks&&(ks.type!=='blossom'||ks.t<.7)))}
function poisonBlocked(){return equippedSkin==='toxic'||playerInvincible()}
let _wisteriaSrc=null,_dmgSilent=0;
/* One clear damage indicator per target: rapid multi-hits add into the same floating number instead of spamming many. */
function pushDmgText(target,x,y,amount,label,color){
 if(_dmgSilent||amount<=0)return;
 if(!target||target===blue||target.shadowAlly){texts.push({x,y:y-24,text:'-'+amount+' '+label,color,life:.9});return}
 let now=elapsed,t=texts.find(t=>t.dmgOn===target&&t.life>0&&now-(t.dmgT||0)<=.55);
 if(t){t.dmgAmt=(t.dmgAmt||amount)+amount;t.text='-'+t.dmgAmt+' '+label;t.life=Math.max(t.life,.6);t.dmgT=now;return}
 texts.push({x,y:y-24,text:'-'+amount+' '+label,color,life:.65,dmgOn:target,dmgAmt:amount,dmgT:now});
}
function fleshMutating(target){return !!target&&target.isEnemy&&((target.type==='lowerdemon'&&target.fleshMutation>0)||(target.iceDemon&&target.iceMut>0))}
function damage(target,amount,x,y,label,color){
  if(fleshMutating(target)&&amount>0&&ihHealBlocked(target)){
    if(elapsed-(target._healBlockT||0)>.7){target._healBlockT=elapsed;texts.push({x:target.x,y:target.y-target.r-26,text:'HEAL BLOCKED',color:'#c084fc',life:.7});}
  } else if(fleshMutating(target)&&amount>0){
    const before=target.hp;
    target.hp=Math.min(target.max, target.hp+amount);
    const healed=Math.max(0,target.hp-before);
    const overheal=amount-healed;
    if(overheal>0){
      target.overhealBuff=Math.max(target.overhealBuff||0,5);
      target.shield=(target.shield||0)+Math.round(overheal);
      if(!target._overhealTextCd||target._overhealTextCd<=0){ texts.push({x:target.x,y:target.y-target.r-28,text:'OVERHEAL BUFF! +'+Math.round(overheal)+' SHIELD',color:'#ff8fb0',life:.8}); target._overhealTextCd=.5; }
    }
    if(!target._mutHealCd||target._mutHealCd<=0){ texts.push({x:target.x,y:target.y-target.r-10,text:'FLESH MUTATION +'+Math.round(amount),color:'#7dffb0',life:.55}); target._mutHealCd=.18; }
    burst(target.x,target.y,'#7dffb0',6,2.5,'mist');
    burst(target.x,target.y,'#b46a7a',4,2,'spark');
    return;
  }
 // Void-ball allies are friendly: the player cannot damage them, and their own attacks cannot hurt each other.
 if(target&&target.shadowAlly&&!_allyDamageOk)return;
 if(target&&target.isEnemy&&target.invuln>0)return;
 if(target&&target.isEnemy&&target.armor>0&&amount>0)amount=Math.max(1,Math.round(amount*(1-target.armor)));
 if(target&&target.isEnemy&&target.shield>0&&amount>0){
  let absorbed=Math.min(target.shield,amount);
  target.shield-=absorbed;amount-=absorbed;
  if(elapsed-(target._shieldTextT||0)>.25){target._shieldTextT=elapsed;texts.push({x:target.x,y:target.y-target.r-22,text:'SHIELD -'+Math.round(absorbed),color:'#b8ffd8',life:.5});}
  burst(target.x,target.y,'#b8ffd8',5,2,'shard');
  if(amount<=0){target.hitFlash=.15;return}
 }
 if(target===blue&&amount>0&&_wisteriaSrc&&_wisteriaSrc.wisteriaPoison)amount=Math.max(1,Math.round(amount*.7));
 if(target===blue&&!_forceFrostDrain&&(ecl.domCharge>0||projectionRush||acceleration||accelInvuln>0||frameEscape||frameEscapeGrace>0))return;
 if(target===blue&&!_forceFrostDrain&&chronoDomain&&amount>0){if(!blue._chronoGuardT||elapsed-blue._chronoGuardT>.35){blue._chronoGuardT=elapsed;texts.push({x:blue.x,y:blue.y-36,text:'TIME GUARD',color:'#55ffe0',life:.5});ring(blue.x,blue.y,'#55ffe0',70,'prism');}return;}
 if(target===blue&&equippedSkin==='rust'&&rustBarrierT>0&&rustBarrierHp>0&&amount>0){let blocked=Math.min(rustBarrierHp,amount);rustBarrierHp-=blocked;amount-=blocked;ring(blue.x,blue.y,'#d46a3a',95,'prism');burst(blue.x,blue.y,'#ffd0a8',8,3,'shard');texts.push({x:blue.x,y:blue.y-36,text:'BARRIER -'+blocked, color:'#ffd0a8',life:.6});if(rustBarrierHp<=0){rustBarrierHp=0;rustBarrierT=0;texts.push({x:blue.x,y:blue.y-54,text:'BARRIER BROKEN',color:'#d46a3a',life:.8});ring(blue.x,blue.y,'#8a3b1d',120,'prism');}if(amount<=0)return;}
 if(target===blue&&equippedSkin==='prism'&&Math.random()<(hasApex('prism') ? .25 : .20)){texts.push({x:blue.x,y:blue.y-36,text:'DODGE!',color:'#ff9df0',life:.65});ring(blue.x,blue.y,'#ff8de7',72,'prism');burst(blue.x,blue.y,'#ffffff',12,4,'shard');return}
 if(target===blue&&equippedSkin==='default'&&hasApex('default')&&amount>0)amount=Math.max(1,Math.round(amount*.85));
 if(target===blue&&equippedWeapon==='sunaxe'&&axePassiveStacks>0){amount=Math.max(1,Math.ceil(amount*(1-axePassiveStacks*.01)))}
 if(target.isEnemy&&equippedSkin==='solar'&&!String(label).includes('BURN')){let burn=burning.find(b=>b.target===target);if(!burn){burning.push({target,life:5,tick:0});ring(target.x,target.y,'#ff9a32',55,'solar');texts.push({x:target.x,y:target.y-38,text:'IGNITED',color:'#ffd18a',life:.7})}}
 if(target.isEnemy&&!target.shadowAlly&&target!==blue&&equippedSkin==='gravebeat'&&gravePulseCd<=0&&amount>0&&!graveRequiemCast&&label!=='SONGNOTE'){let gain=graveDomain?2:1;graveTempo=Math.min(15,(graveTempo||0)+gain);if(graveTempo>=15){triggerGraveRequiem();}}
 if(target.isEnemy&&hasCoreBoost())amount=Math.max(1,Math.round(amount*1.15));if(target.isEnemy&&amount>0&&(trial2DmgBonus||0))amount+=trial2DmgBonus;if(target.isEnemy&&amount>0&&hasApex())amount=Math.max(1,Math.round(amount*apexDamageMul()));if(target===blue&&String(label).includes('ROOT SNARE')&&amount>0){blue.rooted=Math.max(blue.rooted||0,2);blue.vx*=.2;blue.vy*=.2;texts.push({x:blue.x,y:blue.y-blue.r-22,text:'ROOTED · 80% SLOW',color:'#9dffad',life:.9});ring(blue.x,blue.y,'#8cff9c',60,'plain');burst(blue.x,blue.y,'#8cff9c',12,5,'leaf');}if((target===blue||target.shadowAlly)&&shadowDomains.some(d=>d.life>0)&&amount>0)amount=Math.max(1,Math.ceil(amount*0.5));if(_allyDamageOk&&target&&target.isEnemy&&shadowDomains.some(d=>d.life>0)&&amount>0)amount=Math.ceil(amount*1.3);let hadHp=target.hp;target.hp=Math.max(0,target.hp-amount);if(target===blue&&amount>0)absoluteAuraT=0;
 if(target.isEnemy&&equippedSkin==='shadow'&&label!=='SHADOW ALLY'&&hadHp>0&&target.hp<=0&&!target.shadowResolved&&!target.berserker&&!target.phase){
  target.shadowResolved=true;
  let enemiesLeft=()=>(_voidScan||enemies).filter(e=>e!==target&&e.hp>0&&!e.shadowAlly).length;
  let isFinalEnemy=enemiesLeft()===0;
  let awakenChance=razorShadowActive()?0.50:0.30;
  if(!isFinalEnemy&&enemies.filter(e=>e.shadowAlly&&e.hp>0).length<10&&Math.random()<awakenChance){
   target.shadowAlly=true;target.voidBall=true;target.hp=target.max;target.invuln=.75;target.frozen=0;target.stunT=0;target.shock=0;target.attack=null;target.dashWarn=null;target.vx=0;target.vy=0;target.allyCd=0;
   texts.push({x:target.x,y:target.y-target.r-18,text:'AWAKEN!',color:'#c7a1ff',life:1.4});ring(target.x,target.y,'#c7a1ff',125,'prism');burst(target.x,target.y,'#5f38a8',30,8,'spark');burst(target.x,target.y,'#c7a1ff',18,6,'shard');sfx('skill');
  }else if(isFinalEnemy&&gameMode==='campaign'&&stage!==0&&!shadowCut){
   startShadowCut(target);
  }
 }
 if(target.isEnemy&&stage===102&&hadHp>0&&target.hp<=0&&!target.voidRevived&&!target.shadowAlly&&Math.random()<0.5){target.voidRevived=true;target.voidBall=true;target.max=Math.round(target.max*2);target.hp=target.max;target.color='#7b63ff';target.glow='#b59cff';target.invuln=1;target.frozen=0;target.stunT=0;target.shock=0;target.toxSlow=0;target.sunSlow=0;target.blossomSlow=0;target.blossomSlowMul=1;target.waveIce=0;target.kIce=0;target.attack=null;target.dashWarn=null;target.vx=0;target.vy=0;burning=burning.filter(b=>b.target!==target);poisoned=poisoned.filter(p=>p.target!==target);texts.push({x:target.x,y:target.y-target.r-20,text:'VOID REVIVE',color:'#b59cff',life:1.1});ring(target.x,target.y,'#8a6dff',110,'plain');burst(target.x,target.y,'#7b63ff',22,8,'spark');sfx('skill');}
if(target.isEnemy){questEvent('damage',Math.min(amount,hadHp));if(hadHp>0&&target.hp<=0)questEvent('kill',1)} if(amount>0){if(target.isEnemy){if(!ecl.dom)sfx(hadHp>0&&target.hp<=0?'kill':'hit')}else if(target===blue){sfx('hurt')}}if(target.isEnemy&&hadHp>0&&target.hp<=0&&gameMode==='infinite')infStats.kills++;target.hitFlash=.15;let skinHit=target.isEnemy?currentSkin():null,hitColor=skinHit?skinHit.accent:color;pushDmgText(target,x,y,amount,label,hitColor);if(label==='SONGNOTE'){if(Math.random()<.35&&particles.length<240)burst(x,y,'#ff5f87',4,2,'spark');}else if(_frostShatterImpact){}else if(skinHit)skinImpact(x,y,skinHit);else{burst(x,y,color,22,7);ring(x,y,color,105)}shake=Math.max(shake,(graveDomain||equippedSkin==='gravebeat')?4:12);updateHud();
 if(target===blue&&target.hp<=0&&stage===0){train.refilled=true;blue.hp=blue.max;updateHud();toast('HP RESTORED')}
 else if(target===blue&&target.hp<=0){infiniteIntermission=0;trial2Intermission=0;trial2CardPending=false;trial2Cards=[];trial2CardTimer=0;hideTrial2Cards();hideWaveTimer();shadowSystemOpen=false;if(typeof hideShadowSystem==='function')hideShadowSystem();graveDomain=null;graveNotes=[];state='over';stopMusic();$('hud').style.display='none';$('resultTitle').textContent='DEFEAT';$('resultTitle').style.color='#ff6484';$('resultSub').textContent=gameMode==='infinite'?'YOUR CORE HAS BEEN DEACTIVATED IN THE ENDLESS FRONT':'YOUR CORE HAS BEEN DEACTIVATED';$('infStats').style.display=gameMode==='infinite'?'block':'none';if(gameMode==='infinite'){$('infWaves').textContent=infStats.waves;$('infCoins').textContent='◈ '+infStats.coins;$('infKills').textContent=infStats.kills;infiniteWave=1;infiniteIntermission=0}$('againBtn').style.display='block';$('resultMenuBtn').style.display='block';$('againBtn').textContent='☰  STAGE SELECT';show('result')}
 else if(stage!==0&&target.isEnemy&&(_voidScan||enemies).every(e=>e.hp<=0||e.shadowAlly)&&!victoryPaid&&!(isWaveTrial(stage)&& (trialWaves(stage)[(trialWave(stage)||1)-1]||[]).length===0 )){
   if(isWaveTrial(stage)&&trialWave(stage)<trialWaves(stage).length){const clearedWave=trialWave(stage);setTrialWave(stage,clearedWave+1);enemyShots=[];enemySlashes=[];shots=[];storms=[];slashes=[];slashWaves=[];beams=[];traps=[];blackholes=[];toxicClouds=[];flameTrails=[];infernoTrailActive=false;novaBalls=[];lightningStrikes=[];meteorImpact=null;burning=[];poisoned=[];texts.push({x:W/2,y:H/2-40,text:'WAVE '+clearedWave+' CLEARED',color:'#baf8ff',life:1.6});toast('WAVE '+clearedWave+' CLEARED');if(stage===TRIAL2_STAGE||stage===TRIAL3_STAGE){trial2Intermission=0;showTrial2Cards();}else{trial2Intermission=0;spawnTrial2WaveNow(stage);}updateHud();return}
   victoryPaid=true;$('infStats').style.display='none';let reward=gameMode==='infinite'?(infiniteWave%10===0?80:12):(   stage===101?100:stage===102?150:stage===103?2000:stage===10?75:CHAPTER4[stage]?.reward||CHAPTER3[stage]?.reward||CHAPTER2[stage]?.reward||CHAPTER1[stage]?.reward||15);if(gameMode!=='infinite'){let cleared=localStorage.getItem('neonOrbitClr'+stage)==='1';if(stage===101||stage===102){reward=cleared?500:reward;localStorage.setItem('neonOrbitClr'+stage,'1')}else if(stage===103){reward=cleared?1000:2000;localStorage.setItem('neonOrbitClr'+stage,'1')}else if(cleared){reward=Math.ceil(reward/2)}else{localStorage.setItem('neonOrbitClr'+stage,'1')}}coins+=reward;saveEconomy();questEvent('coins',reward);questEvent(gameMode==='infinite'?'wave':'stage',gameMode==='infinite'?infiniteWave:stage);if(gameMode!=='infinite'){state='over';graveDomain=null;graveNotes=[];$('hud').style.display='none';if(musicTrack==='insectFrost'||musicTrack==='insectTheme')stopMusic();else if(musicTrack==='lastPiece')setMusic('battle')}$('resultTitle').textContent='VICTORY';$('resultTitle').style.color='#59eaff';if(gameMode==='infinite'){infStats.waves++;blue.hp=Math.min(blue.max,blue.hp+(infiniteWave%5===0?30:10));infStats.coins+=reward;infiniteIntermission=0;enemyShots=[];enemySlashes=[];shots=[];storms=[];slashes=[];slashWaves=[];beams=[];traps=[];blackholes=[];toxicClouds=[];flameTrails=[];novaBalls=[];lightningStrikes=[];meteorImpact=null;texts.push({x:W/2,y:H/2-40,text:'WAVE '+infiniteWave+' CLEARED',color:'#baf8ff',life:1.6});toast('WAVE '+infiniteWave+' CLEARED');showTrial2Cards();updateHud()}else{if(stage===101)grantPride();else if(stage===102)grantShadow();else if(stage===103){if(!ownedSkins.includes('insecthashira'))grantInsectHashira()}else{unlockedStage=Math.max(unlockedStage,Math.min(LAST_STAGE,stage+1));localStorage.setItem('neonOrbitUnlocked',String(unlockedStage))}if(stage===10){ch1Clear=true;localStorage.setItem('neonOrbitCh1Clear','1')}$('resultSub').textContent=(stage===101?'TRIAL 1 COMPLETE · SKIN UNLOCKED: THE PRIDE':stage===102?'TRIAL 2 COMPLETE · SKIN UNLOCKED: SHADOW MONARCH':stage===103?'TRIAL 3 COMPLETE \u00b7 SKIN UNLOCKED: INSECT HASHIRA':stage===10?'BOSS DEFEATED · CHAPTER 1 CLEARED · CHAPTER 2 AND INFINITE MODE UNLOCKED!':   stage===40?'CHAPTER 4 CLEARED · THE NATURAL HABITATS ARE STABILIZED':stage===30?'CHAPTER 3 CLEARED · THE RIFT IS SEALED · CHAPTER 4 UNLOCKED':stage===20?'CHAPTER 2 CLEARED · CHAPTER 3 UNLOCKED!':stage===LAST_STAGE?'ALL STAGES CLEARED':'STAGE '+stageLabel(stage)+' CLEARED · STAGE '+stageLabel(stage+1)+' UNLOCKED')+' · +'+reward+' COINS';$('againBtn').style.display='block';$('resultMenuBtn').style.display='block';$('againBtn').textContent='☰  STAGE SELECT';show('result')}}}
function projectionFrameOnCollide(enemy,force,noCd){
 if(equippedSkin!=='projection'||acceleration||(!force&&projectionFrameCd>0)||!enemy||!enemy.isEnemy||enemy.hp<=0)return;
 if(projectionFrames.some(f=>f.target===enemy&&f.life>0))return;
 const apex=hasApex('projection'),dur=apex?6:5;
 projectionFrames.push({x:enemy.x,y:enemy.y,life:dur,max:dur,target:enemy});
 enemy.frozen=Math.max(enemy.frozen||0,dur);enemy.stunT=Math.max(enemy.stunT||0,dur);
 enemy.attack=null;enemy.dashWarn=null;enemy.dash=0;enemy.vx=0;enemy.vy=0;
 if(!noCd){projectionFrameCd=projectionRush?0.1:13;if(projectionRush)projectionRush.passiveHits=(projectionRush.passiveHits||0)+1;}
 ring(enemy.x,enemy.y,'#5ab6ff',120,'prism');burst(enemy.x,enemy.y,'#bfe4ff',14,5,'shard');
 texts.push({x:enemy.x,y:enemy.y-enemy.r-16,text:'FRAMED · STUNNED',color:'#5ab6ff',life:.9});
}
function shatterProjectionFrame(f,amount){
 if(!f||f.life<=0)return;
 f.life=0;
 let sx=f.target?f.target.x:f.x,sy=f.target?f.target.y:f.y;
 projectionFrames=projectionFrames.filter(q=>q!==f);
 let canHit=amount>0&&f.target&&f.target.hp>0&&enemies.includes(f.target);
 if(canHit){damage(f.target,amount,sx,sy,'FRAME SHATTER','#5ab6ff');ring(sx,sy,'#e8d8b5',100,'prism');}
 else ring(sx,sy,'#5ab6ff',70,'prism');
 burst(sx,sy,'#5ab6ff',20,8,'square');burst(sx,sy,'#bfe4ff',16,6,'shard');
 frameShatters.push({x:sx,y:sy,life:.5,max:.5,rot:Math.random()*Math.PI});
}
function rushFrameEnemies(x1,y1,x2,y2){
 if(equippedSkin!=='projection')return;
 let dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1;
 for(let e of enemies){
  if(e.hp<=0||!e.isEnemy)continue;
  let t=clamp(((e.x-x1)*dx+(e.y-y1)*dy)/l2,0,1),qx=x1+dx*t,qy=y1+dy*t;
  if(Math.hypot(e.x-qx,e.y-qy)<=e.r+blue.r+6)projectionFrameOnCollide(e,true);
 }
}
function projectionPlayerHit(enemy){
 if(projectionRush)return;
 if(equippedSkin!=='projection'||!enemy||!enemy.isEnemy||enemy.hp<=0)return;
 if(frameEscape){frameEscapeHit(enemy);return}
 let f=projectionFrames.find(q=>q.target===enemy&&q.life>0);
 if(f)shatterProjectionFrame(f,50);
 else projectionFrameOnCollide(enemy);
}
function projectionContactHit(a,b){
 if(equippedSkin!=='projection')return false;
 let pl=(a===blue||b===blue);
 if(!pl)return false;
 let enemy=a===blue?b:a;
 let framed=enemy&&enemy.hp>0&&projectionFrames.some(f=>f.target===enemy&&f.life>0);
 return !!(frameEscape||frameEscapeGrace>0||framed);
}
function collide(a,b,dashHit=false){let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d,over=a.r+b.r-d;if(over>0){let sa=a.heavy?.1:b.heavy?.9:.5,sb=1-sa,ia=a.heavy?.15:1,ib=b.heavy?.15:1;a.x-=nx*over*sa;b.x+=nx*over*sb;a.y-=ny*over*sa;b.y+=ny*over*sb;let rel=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;let impulse=Math.max(5,Math.abs(rel)*.75+4);a.vx-=nx*impulse*ia;b.vx+=nx*impulse*ib;a.vy-=ny*impulse*ia;b.vy+=ny*impulse*ib;
if(dashHit){if(a===blue){let sk=currentSkin(),id=equippedSkin;ring(b.x,b.y,sk.glow,140,skinRingStyle(id));if(id==='insecthashira'){ihButterflyBurst(b.x,b.y,12,1.8,3.1,.95,sk.color,sk.accent)}else{burst(b.x,b.y,sk.accent,20,9,skinShape(id));burst(b.x,b.y,sk.color,14,7,skinShape(id))}skinImpacts.push({x:b.x,y:b.y,id,life:.42,max:.42,seed:Math.random()*100});}if(a===blue&&b.isEnemy)projectionPlayerHit(b);if(b===blue&&a.isEnemy)projectionPlayerHit(a);if(!projectionContactHit(a,b)&&!(a===blue&&equippedSkin==='eclipse')&&!(a&&(a.type==='demon'||a.type==='frozenlotus'))){_wisteriaSrc=a;hostileHit(b,12+(a===blue?meleeSkinBonus():0),b.x,b.y,'DASH',a.glow);_wisteriaSrc=null}a.dash=0;b.dash=0}else{if(a===blue&&b.isEnemy)projectionPlayerHit(b);if(b===blue&&a.isEnemy)projectionPlayerHit(a);if(!(a===blue&&equippedWeapon!=='basic')&&!projectionContactHit(a,b)&&!(a===blue&&equippedSkin==='eclipse')&&!(b&&b.type==='frozenlotus')){_wisteriaSrc=a;hostileHit(b,5+(a===blue?meleeSkinBonus():0),b.x,b.y,'IMPACT',a.glow);_wisteriaSrc=null}if(!projectionContactHit(a,b)&&!(b&&(b.type==='demon'||b.type==='frozenlotus'))){_wisteriaSrc=b;hostileHit(a,5,a===blue?b.x:a.x,a===blue?b.y:a.y,'IMPACT',b.glow);_wisteriaSrc=null}}
}}
function bumpEnemies(a,b){let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d,over=a.r+b.r-d;if(over<=0)return;
 a.x-=nx*over*.5;b.x+=nx*over*.5;a.y-=ny*over*.5;b.y+=ny*over*.5;
 let rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rel<0){let impulse=-rel*.8;a.vx-=nx*impulse;b.vx+=nx*impulse;a.vy-=ny*impulse;b.vy+=ny*impulse}
}
function dash(ball,dir){if(ball===blue&&masterIntroActive())return;if(ball.dashCd>0||ball.dash>0)return;if(ball===blue)sfx('dash');let d=Math.hypot(dir.x,dir.y)||1;ball.dashDir={x:dir.x/d,y:dir.y/d};ball.dash=.22;ball.dashCd=3;ball.vx=ball.dashDir.x*23;ball.vy=ball.dashDir.y*23;
 if(ball===blue){let sk=currentSkin(),id=equippedSkin;ring(ball.x,ball.y,sk.glow,125,skinRingStyle(id));ring(ball.x,ball.y,sk.accent,70,skinRingStyle(id));burst(ball.x,ball.y,sk.color,28,8,skinShape(id));burst(ball.x-ball.dashDir.x*18,ball.y-ball.dashDir.y*18,sk.accent,14,5,skinShape(id));skinImpacts.push({x:ball.x-ball.dashDir.x*10,y:ball.y-ball.dashDir.y*10,id,life:.32,max:.32,seed:Math.random()*100});}
 else{ring(ball.x,ball.y,ball.glow,115);burst(ball.x,ball.y,ball.glow,30,7);burst(ball.x-ball.dashDir.x*18,ball.y-ball.dashDir.y*18,'#ffffff',12,4);}
 if(ball===blue){ball.dashTrail.push({x:ball.x,y:ball.y,life:.34});if(ball.dashTrail.length>26)ball.dashTrail.shift()}}
const METEOR_FALL=.9,METEOR_AFTER=1.1,CHRONO_TIME=7,CHRONO_RADIUS=142;
function chronoBarrierDuration(){return CHRONO_TIME}
function chronoMul(){let m=(equippedSkin==='chrono'&&chronoStacks>0)?(1-Math.min(.6,chronoStacks*.1)):1;if(projectionRush)m=Math.min(m,.2);return m}
// Keeps a round body inside the arena walls and reflects its velocity.
function keepInArena(b){if(b.x<b.r+35){b.x=b.r+35;b.vx=Math.abs(b.vx)*.65}if(b.x>W-b.r-35){b.x=W-b.r-35;b.vx=-Math.abs(b.vx)*.65}if(b.y<b.r+35){b.y=b.r+35;b.vy=Math.abs(b.vy)*.65}if(b.y>H-b.r-35){b.y=H-b.r-35;b.vy=-Math.abs(b.vy)*.65}}
// Separates a Nova orb from another solid body and bounces them apart. share = how much of the push the other body takes.
function solidBounce(n,o,share,minBounce){let dx=n.x-o.x,dy=n.y-o.y,d=Math.hypot(dx,dy),over=n.r+o.r-d;if(over<=0)return 0;let nx=d>.001?dx/d:1,ny=d>.001?dy/d:0;
 n.x+=nx*over*(1-share);n.y+=ny*over*(1-share);o.x-=nx*over*share;o.y-=ny*over*share;
 let rel=(n.vx-o.vx)*nx+(n.vy-o.vy)*ny,hit=0;if(rel<0){let change=Math.max(-rel*.9,minBounce)-rel;n.vx+=nx*change*(1-share);n.vy+=ny*change*(1-share);o.vx-=nx*change*share;o.vy-=ny*change*share;hit=-rel}
 keepInArena(n);keepInArena(o);
 // If a wall stopped the orb from moving away, push the other body instead.
 let ex=n.x-o.x,ey=n.y-o.y,ed=Math.hypot(ex,ey),left=n.r+o.r-ed;if(left>.5&&(n.x<=n.r+35.5||n.x>=W-n.r-35.5||n.y<=n.r+35.5||n.y>=H-n.r-35.5)){let ux=ed>.001?ex/ed:1,uy=ed>.001?ey/ed:0;o.x-=ux*left;o.y-=uy*left;keepInArena(o)}
 return hit}
function resolveNovaCollisions(){let orbs=novaBalls.filter(n=>n.life>0);
 for(let pass=0;pass<3;pass++){
  // Orb against orb: solid, no damage.
  for(let i=0;i<orbs.length;i++)for(let j=i+1;j<orbs.length;j++){let a=orbs[i],b=orbs[j];if(a.stick||b.stick)continue;let force=solidBounce(a,b,.5,2.5);if(force>1.2)burst((a.x+b.x)/2,(a.y+b.y)/2,'#ffd6f6',8,3,'spark')}
  for(let n of orbs){
   // Orb against the player (ally): solid, no damage. The orb gives way and slides around.
   if(!n.stick&&Math.hypot(n.x-blue.x,n.y-blue.y)<n.r+blue.r){solidBounce(n,blue,0,1.5);let t=nearestEnemy(),px=n.x-blue.x,py=n.y-blue.y,pd=Math.hypot(px,py)||1,tx=-py/pd,ty=px/pd,side=t&&(t.x-n.x)*tx+(t.y-n.y)*ty<0?-1:1;n.vx+=tx*side*.5;n.vy+=ty*side*.5}
   // Orb against enemies: collide ONCE, then stick to that enemy until the orb explodes.
   if(n.stick)continue;
   for(let e of enemies){if(e.hp<=0)continue;let touching=Math.hypot(n.x-e.x,n.y-e.y)<n.r+e.r+2;if(!touching)continue;
    n.stick=e;n.vx=n.vy=0;damage(e,20,e.x,e.y,'NOVA ORB','#ff8de7');ring(n.x,n.y,'#ff8de7',48,'prism');break}
  }
 }}
function meteorPos(m){let p=clamp(1-m.delay/METEOR_FALL,0,1),k=Math.pow(p,1.5);return{x:m.sx+(m.x-m.sx)*k,y:m.sy+(m.y-m.sy)*k,p}}
function drawMeteorRock(x,y,size,spin){ctx.save();ctx.translate(x,y);ctx.rotate(spin);let g=ctx.createRadialGradient(-size*.3,-size*.3,2,0,0,size);g.addColorStop(0,'#c8632c');g.addColorStop(.5,'#6e2f17');g.addColorStop(1,'#2a100a');ctx.fillStyle=g;ctx.strokeStyle='#ffb52e';ctx.lineWidth=3;ctx.shadowBlur=22;ctx.shadowColor='#ff6a00';ctx.beginPath();[1,.82,.97,.78,1.04,.86,.95,.8,1,.88].forEach((v,i)=>{let a=i*Math.PI/5,xx=Math.cos(a)*size*v,yy=Math.sin(a)*size*v;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)});ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=8;ctx.strokeStyle='#ffdd6a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-size*.7,-size*.1);ctx.lineTo(-size*.2,size*.1);ctx.lineTo(size*.05,-size*.3);ctx.lineTo(size*.55,-size*.15);ctx.moveTo(-size*.2,size*.1);ctx.lineTo(0,size*.55);ctx.lineTo(size*.4,size*.5);ctx.stroke();ctx.fillStyle='#2a100a';ctx.shadowBlur=0;for(let [cx,cy,cr] of [[.35,.18,.17],[-.35,-.45,.13],[-.4,.4,.11]]){ctx.beginPath();ctx.arc(cx*size,cy*size,cr*size,0,Math.PI*2);ctx.fill()}ctx.restore()}
function drawMeteor(m){ctx.save();
 if(!m.done){let q=meteorPos(m),size=26+22*q.p,a=Math.atan2(m.y-m.sy,m.x-m.sx);
  // Landing zone and growing shadow.
  ctx.globalAlpha=.35+.25*Math.sin(elapsed*20);ctx.strokeStyle='#ffcf58';ctx.lineWidth=3;ctx.shadowBlur=18;ctx.shadowColor='#ff6a00';ctx.setLineDash([14,10]);ctx.beginPath();ctx.arc(m.x,m.y,m.radius,elapsed*1.5,elapsed*1.5+Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=.15+.3*q.p;ctx.fillStyle='#ff6a00';ctx.beginPath();ctx.ellipse(m.x,m.y,20+60*q.p,10+30*q.p,0,0,Math.PI*2);ctx.fill();
  // Flaming tail.
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(a);ctx.globalCompositeOperation='lighter';for(let [len,wid,col] of [[300,1.35,'229,27,18'],[220,1,'255,122,31'],[130,.65,'255,240,163']]){let flick=1+.12*Math.sin(elapsed*40+len),g=ctx.createLinearGradient(0,0,-len*flick,0);g.addColorStop(0,'rgba('+col+',.95)');g.addColorStop(1,'rgba('+col+',0)');ctx.globalAlpha=1;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(size*.2,-size*wid);ctx.quadraticCurveTo(-len*.35,-size*wid*.9,-len*flick,0);ctx.quadraticCurveTo(-len*.35,size*wid*.9,size*.2,size*wid);ctx.arc(size*.2,0,size*wid,Math.PI/2,-Math.PI/2,true);ctx.fill()}ctx.restore();
  ctx.globalAlpha=1;drawMeteorRock(q.x,q.y,size,elapsed*7)}
 else{let fade=clamp(m.life/METEOR_AFTER,0,1),age=1-fade;
  // Scorched crater with glowing cracks and the embedded rock.
  ctx.globalAlpha=fade*.7;ctx.fillStyle='#1c0904';ctx.beginPath();ctx.ellipse(m.x,m.y,82,48,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=fade;ctx.strokeStyle='#ff8a22';ctx.shadowBlur=16;ctx.shadowColor='#ff4b16';ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<9;i++){let a=i*Math.PI*2/9+.3,len=m.radius*(i%2?.82:.58);ctx.moveTo(m.x+Math.cos(a)*34,m.y+Math.sin(a)*22);ctx.lineTo(m.x+Math.cos(a+.13)*len*.65,m.y+Math.sin(a+.13)*len*.65);ctx.lineTo(m.x+Math.cos(a-.04)*len,m.y+Math.sin(a-.04)*len)}ctx.stroke();
  drawMeteorRock(m.x,m.y,34,.6);
  // Shockwave and fireball.
  ctx.globalAlpha=fade;ctx.lineWidth=2+9*fade;ctx.strokeStyle='#ffe29a';ctx.beginPath();ctx.arc(m.x,m.y,m.radius*Math.min(1,.2+age*2.6),0,Math.PI*2);ctx.stroke();
  if(age<.4){let b=1-age/.4,rad=60+m.radius*(age/.4),g=ctx.createRadialGradient(m.x,m.y,0,m.x,m.y,rad);g.addColorStop(0,'rgba(255,255,230,1)');g.addColorStop(.35,'rgba(255,181,46,.85)');g.addColorStop(1,'rgba(229,27,18,0)');ctx.globalCompositeOperation='lighter';ctx.globalAlpha=b;ctx.fillStyle=g;ctx.beginPath();ctx.arc(m.x,m.y,rad,0,Math.PI*2);ctx.fill()}}
 ctx.restore()}
let barrierHits=[];
// Finds the closest point on the barrier shell (starting at the contact angle) that is inside the arena.
function barrierSpot(e,angle,edge){for(let k=0;k<=36;k++)for(let side of [1,-1]){let a=angle+side*k*Math.PI/36,x=blue.x+Math.cos(a)*edge,y=blue.y+Math.sin(a)*edge;if(x>=e.r+35&&x<=W-e.r-35&&y>=e.r+35&&y<=H-e.r-35)return{x,y}}return null}
// The barrier is solid to enemies: bodies and dashes stop at the shell and get time-snared.
function enforceChronoBarrier(){if(equippedSkin!=='chrono'||chronoBarrier<=0)return;
 if(blue.dash>0&&equippedWeapon==='basic')return; // your own Phase Dash can still strike outward
 for(let e of enemies){if(e.hp<=0)continue;let dx=e.x-blue.x,dy=e.y-blue.y,d=Math.hypot(dx,dy),edge=CHRONO_RADIUS+e.r;if(d>edge+1)continue;
  let angle=d>.001?Math.atan2(dy,dx):0,dashing=e.dash>0;if(d<edge){let spot=barrierSpot(e,angle,edge);if(spot){e.x=spot.x;e.y=spot.y;angle=Math.atan2(e.y-blue.y,e.x-blue.x)}}
  if(dashing||e.frozen<=0){barrierHits.push({a:angle,life:.35});texts.push({x:e.x,y:e.y-38,text:dashing?'BLOCKED':'TIME SNARED',color:'#8effe9',life:.8});ring(blue.x+Math.cos(angle)*CHRONO_RADIUS,blue.y+Math.sin(angle)*CHRONO_RADIUS,'#e0fff9',48,'prism');burst(blue.x+Math.cos(angle)*CHRONO_RADIUS,blue.y+Math.sin(angle)*CHRONO_RADIUS,'#bafff5',12,4,'shard')}
  if(e.frozen<=0)e.frozen=3;e.dash=0;e.vx=0;e.vy=0}}
function drawChronoBarrier(){let duration=chronoBarrierDuration(),age=duration-chronoBarrier,grow=clamp(age/.2,0,1),fade=clamp(chronoBarrier/.25,0,1),R=CHRONO_RADIUS*(.45+.55*grow),pulse=1+Math.sin(elapsed*9)*.012;ctx.save();ctx.translate(blue.x,blue.y);ctx.scale(pulse,pulse);ctx.globalAlpha=fade;
 // Energy dome.
 let g=ctx.createRadialGradient(-R*.3,-R*.35,R*.1,0,0,R);g.addColorStop(0,'rgba(224,255,249,.05)');g.addColorStop(.65,'rgba(85,255,224,.09)');g.addColorStop(1,'rgba(85,255,224,.42)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fill();
 // Hexagonal shield plating.
 ctx.save();ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.clip();ctx.strokeStyle='#8effe9';ctx.lineWidth=1.2;let h=24,wide=h*Math.sqrt(3);for(let row=-5;row<=5;row++)for(let col=-4;col<=4;col++){let x=col*wide+(row&1?wide/2:0),y=row*h*1.5,dist=Math.hypot(x,y)/R;if(dist>1.15)continue;ctx.globalAlpha=fade*clamp(dist*dist*.45+.12*Math.sin(elapsed*6-dist*8),.03,.6);ctx.beginPath();for(let i=0;i<6;i++){let a=Math.PI/6+i*Math.PI/3,xx=x+Math.cos(a)*h,yy=y+Math.sin(a)*h;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.closePath();ctx.stroke()}ctx.restore();
 // Solid shell.
 ctx.globalAlpha=fade;ctx.shadowBlur=30;ctx.shadowColor='#00ffe0';ctx.strokeStyle='#55ffe0';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#e0fff9';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,R-4,0,Math.PI*2);ctx.stroke();
 // Rotating highlights and clock ticks.
 ctx.lineCap='round';ctx.lineWidth=5;ctx.strokeStyle='#ffffff';for(let i=0;i<2;i++){let a=elapsed*2.4+i*Math.PI;ctx.beginPath();ctx.arc(0,0,R-12,a,a+.65);ctx.stroke()}ctx.lineWidth=2;ctx.strokeStyle='#bafff5';ctx.beginPath();for(let i=0;i<12;i++){let a=-elapsed*.8+i*Math.PI/6;ctx.moveTo(Math.cos(a)*(R-24),Math.sin(a)*(R-24));ctx.lineTo(Math.cos(a)*(R-(i%3?30:36)),Math.sin(a)*(R-(i%3?30:36)))}ctx.stroke();
 // Flash where an attack was blocked.
 for(let h of barrierHits){let k=clamp(h.life/.35,0,1);ctx.save();ctx.globalAlpha=fade*k;ctx.strokeStyle=h.color||'#ffffff';ctx.shadowBlur=35;ctx.lineWidth=6+10*k;ctx.beginPath();ctx.arc(0,0,R,h.a-.4,h.a+.4);ctx.stroke();ctx.restore()}
 // Remaining time arc.
 ctx.strokeStyle='#e0fff9';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,R+10,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(chronoBarrier/duration,0,1));ctx.stroke();ctx.restore()}
// ---------- Gunner & Swordman ----------
// Direction (and strength) a special enemy wants to move this frame.
function foeMove(e){let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1,ax=dx/d,ay=dy/d,a=e.attack;
 if(e.type==='master'){if(a)return{x:-ax,y:-ay,power:0};return{x:-ax,y:-ay,power:d>200?1:.1}}
 if(e.type==='gunner'){
  let m=e.r+35,zone=170,wx=0,wy=0;if(e.x-m<zone)wx+=1-(e.x-m)/zone;if(W-m-e.x<zone)wx-=1-(W-m-e.x)/zone;if(e.y-m<zone)wy+=1-(e.y-m)/zone;if(H-m-e.y<zone)wy-=1-(H-m-e.y)/zone;
  // Sidestep toward open space so it does not get stuck in corners.
  let open=-ay*(W/2-e.x)+ax*(H/2-e.y);if(open*e.side<-60)e.side=-e.side;let tx=-ay*e.side,ty=ax*e.side,pressure=Math.min(1,Math.hypot(wx,wy));
  if(d>460)return{x:tx*.8+wx,y:ty*.8+wy,power:a?.3:.55};
  return{x:ax+wx*1.5+tx*pressure*1.5,y:ay+wy*1.5+ty*pressure*1.5,power:a?.45:1}}
 // Swordman: close in when a slash is ready, otherwise circle just outside reach.
 let closing=(T.vx-e.vx)*ax+(T.vy-e.vy)*ay,soon=d-Math.max(0,closing)*9; // distance after coasting
 if(a){if(a.kind!=='slash')return{x:-ax,y:-ay,power:0};return soon>88?{x:-ax,y:-ay,power:.45}:{x:ax,y:ay,power:.5}}
 let want=e.attackCd<=.25?86:150;
 if(soon>want+12)return{x:-ax,y:-ay,power:1};
 if(soon<want-24)return{x:ax,y:ay,power:.8};
 return{x:-ay*e.side,y:ax*e.side,power:.45}}
function swordStrike(e,amount,label,big){sfx('enemy');let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy),off=Math.atan2(Math.sin(Math.atan2(dy,dx)-e.aim),Math.cos(Math.atan2(dy,dx)-e.aim));
 enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:big?104:90,arc:big?1.25:1.15,life:.28,max:.28,big,void:!!e.voidBall});e.swing=.28;burst(e.x+Math.cos(e.aim)*60,e.y+Math.sin(e.aim)*60,e.voidBall?'#b59cff':'#ff8fa6',big?22:12,big?8:5,'spark');
 if(d<=SWORD_REACH+(big?8:0)+Math.max(0,T.r-27)&&Math.abs(off)<=(big?1.25:1.15)){if(T===blue&&equippedSkin==='chrono'&&chronoBarrier>0){barrierBlock(Math.atan2(-dy,-dx));return}hostileHit(T,amount,T.x,T.y,label,'#ff4d75')}}
function fireGun(e,kind){let spread=kind==='volley'?[-.22,0,.22]:[0];sfx('enemy');for(let s of spread){let a=e.aim+s,x=e.x+Math.cos(a)*(e.r+16),y=e.y+Math.sin(a)*(e.r+16);enemyShots.push({src:e,x,y,vx:Math.cos(a)*LASER_SPEED,vy:Math.sin(a)*LASER_SPEED,life:2.5,r:6,damage:10,label:kind==='volley'?'TRIPLE LASER':'GUN LASER',void:!!e.voidBall});burst(x,y,e.voidBall?'#9f8cff':'#ff4d75',9,4,'spark')}}
/* --- Shadow Monarch void-ball allies: keep the weapon, skills and AI of the ball they were --- */
var _allyDamageOk=false;var _frostShatterImpact=false;var _forceFrostDrain=false;var _voidScan=null; // unfiltered enemy list for void-ball targeting (wrappers may hide enemies from `enemies`)
// Hostile enemies prefer the nearest void-ball ally; fall back to the player.
function hostileTarget(e){
 let best=null,bd=Infinity;
 for(let o of enemies){if(o===e||o.hp<=0||!o.shadowAlly)continue;let d=Math.hypot(o.x-e.x,o.y-e.y);if(d<bd){bd=d;best=o}}
 return best||blue;
}
function voidTarget(e){
 let best=null,bd=Infinity,pool=_voidScan||enemies;
 for(let o of pool){if(o===e||o.hp<=0||o.shadowAlly)continue;let d=Math.hypot(o.x-e.x,o.y-e.y);if(d<bd){bd=d;best=o}}
 return best;
}
// Only hostile attacks may hurt an ally; player attacks, skills and projectiles cannot.
function damageAlly(t,a,x,y,l,c){if(!t)return;_allyDamageOk=true;try{return damage(t,a,x,y,l,c)}finally{_allyDamageOk=false}}
function hostileHit(t,a,x,y,l,c){return t&&t.shadowAlly?damageAlly(t,a,x,y,l,c):damage(t,a,x,y,l,c)}
function voidAllyMove(e,dt){
 let t=voidTarget(e);if(!t)return;
 let dx=t.x-e.x,dy=t.y-e.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
 if(e.type==='sniper'||e.type==='gunner'){
  let near=e.type==='sniper'?210:150,far=e.type==='sniper'?330:250;
  if(d<near){e.vx-=ux*26*dt;e.vy-=uy*26*dt}
  else if(d>far){e.vx+=ux*26*dt;e.vy+=uy*26*dt}
  else {e.vx+=-uy*e.side*10*dt;e.vy+=ux*e.side*10*dt}
 }else if(d>e.r+t.r+36){e.vx+=ux*30*dt;e.vy+=uy*30*dt}
}
function voidSwordStrike(e,amount,label,big){
 sfx('enemy');e.swing=.28;
 enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:big?104:90,arc:big?1.25:1.15,life:.28,max:.28,big,void:true});
 burst(e.x+Math.cos(e.aim)*60,e.y+Math.sin(e.aim)*60,'#b59cff',big?22:12,big?8:5,'spark');
 for(let o of (_voidScan||enemies)){if(o===e||o.hp<=0||o.shadowAlly)continue;
  let dx=o.x-e.x,dy=o.y-e.y,d=Math.hypot(dx,dy)||1;
  let off=Math.atan2(Math.sin(Math.atan2(dy,dx)-e.aim),Math.cos(Math.atan2(dy,dx)-e.aim));
  if(d<=SWORD_REACH+(big?8:0)+Math.max(0,o.r-27)&&Math.abs(off)<=(big?1.25:1.15))damage(o,amount,o.x,o.y,label,'#c7a1ff');
 }
}
function voidMasterSlash(e){
 sfx('enemy');e.swing=.38;
 enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:M_REACH-26,arc:M_ARC,life:.4,max:.4,big:true,master:true,void:true});
 burst(e.x+Math.cos(e.aim)*(e.r+60),e.y+Math.sin(e.aim)*(e.r+60),'#b59cff',30,9,'spark');ring(e.x,e.y,'#7b63ff',M_REACH,'void');shake=Math.max(shake,14);
 for(let o of (_voidScan||enemies)){if(o===e||o.hp<=0||o.shadowAlly)continue;
  let dx=o.x-e.x,dy=o.y-e.y,d=Math.hypot(dx,dy)||1;
  let off=Math.atan2(Math.sin(Math.atan2(dy,dx)-e.aim),Math.cos(Math.atan2(dy,dx)-e.aim));
  if(d<=M_REACH+o.r&&Math.abs(off)<=M_ARC)damage(o,16,o.x,o.y,'LASER SWORD','#c7a1ff');
 }
}
function voidFireGun(e,kind){
 let spread=kind==='volley'?[-.22,0,.22]:[0];sfx('enemy');
 for(let s of spread){let a=e.aim+s,x=e.x+Math.cos(a)*(e.r+16),y=e.y+Math.sin(a)*(e.r+16);
  enemyShots.push({src:e,x,y,vx:Math.cos(a)*LASER_SPEED,vy:Math.sin(a)*LASER_SPEED,life:2.5,r:6,damage:10,label:kind==='volley'?'TRIPLE LASER':'GUN LASER',friendly:true,friendlyColor:'#c7a1ff',friendlyGlow:'#7b63ff',void:true});
  burst(x,y,'#b59cff',9,4,'spark');
 }
}
function voidSnipe(e,T){
 let a=e.aim,c=Math.cos(a),s=Math.sin(a),x=e.x+c*(e.r+50),y=e.y+s*(e.r+50);
 enemyShots.push({src:e,x,y,vx:c*SNIPE_SPEED,vy:s*SNIPE_SPEED,life:1.6,r:6,damage:25,label:'SNIPER SHOT',friendly:true,friendlyColor:'#c7a1ff',friendlyGlow:'#7b63ff',void:true,allySniper:true});
 sBeams.push({x,y,ang:a,t:.35,friendly:true});
 burst(x,y,'#b59cff',16,8,'spark');ring(x,y,'#7b63ff',60,'void');e.vx-=c*7;e.vy-=s*7;e.rec=.4;shake=Math.max(shake,10);
}
function voidMasterWave(e){
 let a=e.aim,x=e.x+Math.cos(a)*(e.r+34),y=e.y+Math.sin(a)*(e.r+34);
 enemyShots.push({src:e,x,y,vx:Math.cos(a)*11.5,vy:Math.sin(a)*11.5,life:3.4,r:36,damage:14,label:'LASER WAVE',wave:true,ang:a,void:true,friendly:true});
 e.swing=.38;ring(x,y,'#7b63ff',100,'void');burst(x,y,'#b59cff',20,8,'spark');shake=Math.max(shake,9);texts.push({x:e.x,y:e.y-e.r-84,text:'LASER WAVE',color:'#cbb8ff',life:.8});
}
function voidBruteSmash(e,R){
 e.rec=.35;
 bWaves.push({x:e.x,y:e.y,R,t:.6,friendly:true,cr:Array.from({length:11},(_,i)=>{let a=i*.57+Math.random()*.3,p=[];for(let j=1;j<=5;j++){let aa=a+(Math.random()-.5)*.35;p.push([Math.cos(aa)*j*.19,Math.sin(aa)*j*.19])}return p})});
 ring(e.x,e.y,'#7b63ff',R,'void');ring(e.x,e.y,'#c7a1ff',R*.6,'void');burst(e.x,e.y,'#b59cff',26,9,'spark');burst(e.x,e.y,'#4b2a72',24,11,'square');burst(e.x,e.y,'#9a8078',12,3,'mist');shake=Math.max(shake,22);
 for(let o of (_voidScan||enemies)){if(o===e||o.hp<=0||o.shadowAlly)continue;if(Math.hypot(o.x-e.x,o.y-e.y)<=R+o.r*.5)damage(o,e.mini?25:20,o.x,o.y,'GROUND SMASH','#c7a1ff')}
}
function voidDetBoom(e){
 let x=e.x,y=e.y;
 ring(x,y,'#7b63ff',DET.R+20,'void');ring(x,y,'#c7a1ff',DET.R*.55,'void');burst(x,y,'#b59cff',34,10,'flare');burst(x,y,'#7b63ff',22,8,'spark');burst(x,y,'#2a1040',14,6,'square');shake=Math.max(shake,22);
 bWaves.push({x,y,R:DET.R,t:.6,friendly:true,cr:[]});
 e.fuse=null;e.hp=0;
 for(let o of (_voidScan||enemies)){if(o===e||o.hp<=0||o.shadowAlly)continue;if(Math.hypot(o.x-x,o.y-y)<=DET.R+o.r*.5)damage(o,DET.dmg,o.x,o.y,'DETONATION','#c7a1ff')}
}


function hideShadowSystem(){let el=$('shadowSystem'); if(el){el.style.display='none';el.innerHTML='';} shadowSystemOpen=false; }
function shadowSummon(type,cost,count,hpOverride){
  if(!razorShadowActive()||state!=='playing') return;
  if(shadowMana<cost){toast('NOT ENOUGH MANA'); return;}
  let alive=enemies.filter(e=>e.shadowAlly&&e.hp>0).length;
  let space=Math.max(0,10-alive);
  if(space<=0){toast('ALLY LIMIT REACHED'); return;}
  let n=Math.min(count,space);
  shadowMana-=cost;
  for(let i=0;i<n;i++){
    let c=FOES[type]||FOES.swordman;
    let hp=hpOverride||c.hp;
    let a=Math.random()*Math.PI*2,dist=100+i*24;
    let x=clamp(blue.x+Math.cos(a)*dist,60,W-60), y=clamp(blue.y+Math.sin(a)*dist,60,H-60);
    let e=makeEnemy(x,y,hp,c.speed||4,c.aggressive!==false,c.skill!==false);
    let cfg=c;
    if(type==='minibrute') cfg={...FOES.minibrute,hp:hpOverride||360,speed:2.2,r:60};
    if(type==='master') cfg={...FOES.master,hp:hpOverride||800,speed:3.1,r:81};
    Object.assign(e,{type:type==='minibrute'?'brute':type,attack:null,attackCd:(c.firstAttack??1.5)+i*.2,specialCd:(c.firstSkill??5)+i*.4,aim:Math.PI,swing:0,side:i%2?-1:1,rushCd:c.firstRush||0,rushGrace:0,aiStyle:'direct',flankSide:i%2===0?1:-1});
    if(cfg.r){e.r=cfg.r;e.heavy=true;}
    e.max=hp; e.hp=hp; e.shadowAlly=true; e.voidBall=true; e.absoluteAura=false; e.allyCd=0; e.invuln=.5; if(type==='master'){e.color='#6d28d9';e.glow='#4c1d95';} if(type==='minibrute'){e.color='#6d28d9';e.glow='#4c1d95';}
    if(type==='minibrute'){ e.type='brute'; e.mini=true; e.color='#6d28d9'; e.glow='#4c1d95'; }
    enemies.push(e);
  }
  hideShadowSystem();
  texts.push({x:blue.x,y:blue.y-blue.r-30,text:'SYSTEM SUMMON',color:'#c7a1ff',life:1.2});
  ring(blue.x,blue.y,'#7b63ff',180,'prism'); burst(blue.x,blue.y,'#c7a1ff',28,8,'shard');
  sfx('skill'); updateHud();
}
function showShadowSystem(){
  if(!razorShadowActive()||state!=='playing') return;
  if(shadowSystemOpen){ hideShadowSystem(); return; }
  shadowSystemOpen=true;
  let el=$('shadowSystem');
  if(!el){el=document.createElement('div');el.id='shadowSystem';document.body.appendChild(el);}
  const cards=[
    {k:'1',name:'SWORDMEN SQUAD',desc:'Summon 3 swordman void-ball allies.',cost:30,fn:()=>shadowSummon('swordman',30,3)},
    {k:'2',name:'GUNNER UNIT',desc:'Summon 3 gunner void-ball allies.',cost:50,fn:()=>shadowSummon('gunner',50,3)},
    {k:'3',name:'MINI-BOSS BRUTE',desc:'Summon a Mini-Boss Brute void-ball ally.',cost:70,fn:()=>shadowSummon('minibrute',70,1,360)},
    {k:'4',name:'MASTER SWORDMAN',desc:'Summon a Master Swordman void-ball ally · 800 HP.',cost:100,fn:()=>shadowSummon('master',100,1,800)}
  ];
  el.style.cssText='position:fixed;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:18px;background:radial-gradient(ellipse at center,rgba(28,10,52,.88),rgba(3,2,10,.94));z-index:1300;font-family:Segoe UI,sans-serif;color:#eaf6ff;backdrop-filter:blur(4px)';
  el.innerHTML=`
    <div style="font-size:12px;letter-spacing:.45em;color:#a78bfa;text-shadow:0 0 18px #7c3aed">SHADOW MONARCH SYSTEM</div>
    <div style="font-size:42px;font-weight:900;letter-spacing:.12em;color:#ede9fe;text-shadow:0 0 30px #8b5cf6,0 0 60px #4c1d95">ARISE</div>
    <div style="font-size:14px;color:#c4b5fd">MANA <b style="color:#fff">${Math.floor(shadowMana)}</b> / ${SHADOW_MANA_MAX} · Press M or Esc to close</div>
    <div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;max-width:1100px;padding:0 16px">
      ${cards.map(c=>`<button data-sys="${c.k}" style="width:240px;min-height:170px;padding:18px 16px;border:1px solid ${shadowMana>=c.cost?'#8b5cf688':'#ffffff22'};background:linear-gradient(180deg,${shadowMana>=c.cost?'rgba(67,24,120,.55)':'rgba(30,30,40,.45)'},rgba(10,6,20,.85));color:#eaf6ff;cursor:${shadowMana>=c.cost?'pointer':'not-allowed'};text-align:left;box-shadow:0 0 30px ${shadowMana>=c.cost?'#7c3aed33':'#00000033'},inset 0 0 0 1px #ffffff10;position:relative;overflow:hidden;opacity:${shadowMana>=c.cost?1:.55}">
        <div style="position:absolute;inset:0;background:linear-gradient(135deg,rgba(167,139,250,.12),transparent 45%,rgba(76,29,149,.18));pointer-events:none"></div>
        <div style="font-size:11px;letter-spacing:.22em;color:#c4b5fd;margin-bottom:10px">[${c.k}] SUMMON</div>
        <div style="font-size:22px;font-weight:800;margin-bottom:8px;color:#fff;text-shadow:0 0 12px #8b5cf688">${c.name}</div>
        <div style="font-size:13px;line-height:1.45;color:#cbd5e1;margin-bottom:14px">${c.desc}</div>
        <div style="font-size:13px;font-weight:800;color:${shadowMana>=c.cost?'#d8b4fe':'#94a3b8'}">COST ${c.cost} MANA</div>
      </button>`).join('')}
    </div>
    <div style="font-size:12px;color:#94a3b8;letter-spacing:.08em">Void-ball ally cap: ${enemies.filter(e=>e.shadowAlly&&e.hp>0).length}/10</div>`;
  el.style.display='flex';
  el.querySelectorAll('[data-sys]').forEach(btn=>btn.onclick=()=>{ const c=cards.find(x=>x.k===btn.getAttribute('data-sys')); if(c) c.fn(); });
}
function spawnAbsoluteAuraAlly(){
 if(enemies.filter(e=>e.shadowAlly&&e.hp>0).length>=10)return;
 let a=Math.random()*Math.PI*2,dist=90;
 let x=clamp(blue.x+Math.cos(a)*dist,60,W-60), y=clamp(blue.y+Math.sin(a)*dist,60,H-60);
 let c=FOES.swordman;
 let e=makeEnemy(x,y,c.hp,c.speed,c.aggressive,c.skill);
 Object.assign(e,{type:'swordman',attack:null,attackCd:(c.firstAttack??1.5),specialCd:(c.firstSkill??5),aim:Math.PI,swing:0,side:1,rushCd:c.firstRush||0,rushGrace:0,aiStyle:'direct',flankSide:1});
 e.shadowAlly=true;e.voidBall=true;e.absoluteAura=true;e.hp=e.max;e.allyCd=0;e.invuln=.5;
 enemies.push(e);
 texts.push({x:blue.x,y:blue.y-blue.r-28,text:'ABSOLUTE AURA',color:'#c7a1ff',life:1.2});
 ring(blue.x,blue.y,'#7b63ff',140,'prism');burst(blue.x,blue.y,'#c7a1ff',24,7,'shard');burst(blue.x,blue.y,'#5f38a8',16,5,'spark');
 sfx('skill');
}
function voidAllyAI(e,dt){
 e.attackCd=Math.max(0,(e.attackCd||0)-dt);e.specialCd=Math.max(0,(e.specialCd||0)-dt);
 e.swing=Math.max(0,(e.swing||0)-dt);e.rushCd=Math.max(0,(e.rushCd||0)-dt);e.rec=Math.max(0,(e.rec||0)-dt);
 let T=voidTarget(e);
 if(!T){
  e.attack=null;
  let px=blue.x-e.x,py=blue.y-e.y,pd=Math.hypot(px,py)||1;
  e.aim=Math.atan2(py,px);
  let keep=120;
  if(pd>keep){let spd=18*((e.domainBuffT||0)>0?1.3:1);e.vx+=(px/pd)*spd*dt;e.vy+=(py/pd)*spd*dt}
  else{e.vx*=Math.pow(.001,dt);e.vy*=Math.pow(.001,dt)}
  return;
 }
 let dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1,a=e.attack;
 if(!a||(a.phase!=='lunge'&&a.t>(a.kind==='dashSlash'?.2:.12)))e.aim=Math.atan2(dy,dx);
 if(e.type==='gunner'){
  if(!a){if(e.specialCd<=0){e.attack={kind:'volley',t:.5,wind:.5};e.specialCd=FOES.gunner.skillCd;e.attackCd=Math.max(e.attackCd,1)}else if(e.attackCd<=0){e.attack={kind:'shot',t:.45,wind:.45};e.attackCd=FOES.gunner.attackCd}return}
  a.t-=dt;if(a.t>0)return;voidFireGun(e,a.kind);e.attack=null;return;
 }
 if(e.type==='swordman'){
  if(!a){if(e.specialCd<=0&&d>=120&&d<=330){e.attack={kind:'dashSlash',phase:'windup',t:.45,wind:.45};e.specialCd=FOES.swordman.skillCd;e.attackCd=Math.max(e.attackCd,1.2);texts.push({x:e.x,y:e.y-62,text:'DASH SLASH!',color:'#c7a1ff',life:.6})}else if(e.attackCd<=0&&d<=SWORD_REACH-8){e.attack={kind:'slash',phase:'windup',t:.4,wind:.4};e.attackCd=FOES.swordman.attackCd}return}
  if(a.phase==='lunge'){if(d<=100||e.dash<=0){voidSwordStrike(e,20,'DASH SLASH',true);e.dash=0;e.vx*=.15;e.vy*=.15;e.attack=null}return}
  a.t-=dt;if(a.t>0)return;
  if(a.kind==='dashSlash'){a.phase='lunge';e.dashCd=0;dash(e,{x:Math.cos(e.aim),y:Math.sin(e.aim)})}
  else{voidSwordStrike(e,10,'SWORD SLASH',false);e.attack=null}
  return;
 }
 if(e.type==='sniper'){
  if(!a){if(e.attackCd<=0&&d>140)e.attack={kind:'snipe',t:SNIPE_TIME,wind:SNIPE_TIME,locked:false,tx:T.x,ty:T.y};return}
  a.t-=dt;
  if(a.t>SNIPE_LOCK){e.aim=Math.atan2(T.y-e.y,T.x-e.x);a.tx=T.x;a.ty=T.y}
  else if(!a.locked){a.locked=true;ring(e.x,e.y,'#c7a1ff',70,'void');burst(e.x+Math.cos(e.aim)*(e.r+40),e.y+Math.sin(e.aim)*(e.r+40),'#c7a1ff',10,4,'spark');texts.push({x:e.x,y:e.y-e.r-44,text:'LOCKED',color:'#e7dcff',life:.6})}
  if(a.t<=0){voidSnipe(e,T);e.attack=null;e.attackCd=FOES.sniper.attackCd}return;
 }
 if(e.type==='master'){
  if(!a){
   let df=Math.atan2(Math.sin(Math.atan2(dy,dx)-e.aim),Math.cos(Math.atan2(dy,dx)-e.aim));e.aim+=df*Math.min(1,dt*3.2);
   if((e.rushCd||0)<=0&&d>=170){e.attack={kind:'rush',phase:'windup',t:.75,wind:.75};e.rushCd=12;e.attackCd=Math.max(e.attackCd,1.4);texts.push({x:e.x,y:e.y-e.r-84,text:'SWORD DASH!',color:'#c7a1ff',life:.9});shake=Math.max(shake,6);ring(e.x,e.y,'#7b63ff',e.r+80,'void')}
   else if(e.attackCd<=0&&d<=M_REACH-10){e.attack={kind:'slash',phase:'windup',t:.58,wind:.58};e.attackCd=2.8}
   else if(e.specialCd<=0&&d>=150){e.attack={kind:'wave',phase:'windup',t:.55,wind:.55};e.specialCd=7;e.attackCd=Math.max(e.attackCd,1)}
   return;
  }
  if(a.phase==='lunge'){
   a.life=(a.life||0)+dt;
   let wl=e.r+36,wall=(a.dx<0&&e.x<=wl)||(a.dx>0&&e.x>=W-wl)||(a.dy<0&&e.y<=wl)||(a.dy>0&&e.y>=H-wl);
   if(!a.hit&&d<=e.r+T.r+8){a.hit=true;damage(T,26,T.x,T.y,'SWORD DASH','#c7a1ff');T.vx+=a.dx*15;T.vy+=a.dy*15;shake=Math.max(shake,26);ring(T.x,T.y,'#7b63ff',160,'void');ring(T.x,T.y,'#c7a1ff',100,'void');burst(T.x,T.y,'#b59cff',28,10,'spark');e.dash=0;e.vx*=.12;e.vy*=.12;e.attack=null;e.attackCd=Math.max(e.attackCd,1.5);return}
   if(wall&&a.life>.06){shake=Math.max(shake,22);ring(e.x,e.y,'#7b63ff',e.r+110,'void');burst(e.x,e.y,'#c7a1ff',26,9,'spark');e.dash=0;e.vx*=.12;e.vy*=.12;e.attack=null;e.attackCd=Math.max(e.attackCd,1.4);return}
   if(e.dash<=0){e.attack=null;e.attackCd=Math.max(e.attackCd,1.2)}
   return;
  }
  if(a.t>(a.kind==='rush'?.28:.2)){let df=Math.atan2(T.y-e.y,T.x-e.x)-e.aim;e.aim+=Math.atan2(Math.sin(df),Math.cos(df))*Math.min(1,dt*9)}
  a.t-=dt;if(a.t>0)return;
  if(a.kind==='rush'){a.phase='lunge';a.hit=false;a.life=0;a.dx=Math.cos(e.aim);a.dy=Math.sin(e.aim);e.dash=.55;e.vx=a.dx*25;e.vy=a.dy*25;ring(e.x,e.y,'#c7a1ff',e.r+90,'void');burst(e.x,e.y,'#7b63ff',34,10,'flare');shake=Math.max(shake,12)}
  else if(a.kind==='slash'){voidMasterSlash(e);e.attack=null}
  else{voidMasterWave(e);e.attack=null}
  return;
 }
 if(e.type==='brute'){
  let m=e.mini?1.2:1;
  if(!a){if(e.specialCd<=0&&d<BR_R[2]*m+60){e.attack={kind:'triple',step:0,t:e.mini?.85:.75,wind:e.mini?.85:.75,r:BR_R[0]*m};e.specialCd=e.mini?11:FOES.brute.skillCd;e.attackCd=Math.max(e.attackCd,2.5);texts.push({x:e.x,y:e.y-e.r-40,text:'TRIPLE SMASH!',color:'#c7a1ff',life:.8})}else if(e.attackCd<=0&&d<=BR_SMASH*m+e.r){e.attack={kind:'smash',t:e.mini?.7:.6,wind:e.mini?.7:.6,r:BR_SMASH*m};e.attackCd=e.mini?3.2:FOES.brute.attackCd}return}
  a.t-=dt;if(a.t>0)return;voidBruteSmash(e,a.r);
  if(a.kind==='triple'&&a.step<2){a.step++;a.r=BR_R[a.step]*m;a.t=a.wind=e.mini?.7:.6}else e.attack=null;
  return;
 }
 if(e.type==='detonator'){
  if(e.fuse==null){if(d<=e.r+T.r+DET.trig)e.fuse=DET.fuse}
  else{e.fuse-=dt;if(e.fuse<=0)voidDetBoom(e)}
  return;
 }
 // A converted basic ball keeps a simple shadow melee.
 e.allyCd=Math.max(0,(e.allyCd||0)-dt);
 if(d>e.r+T.r+40){e.vx+=dx/d*20*dt;e.vy+=dy/d*20*dt}
 if(e.allyCd<=0&&d<e.r+T.r+80){e.allyCd=1.15;damage(T,14,T.x,T.y,'SHADOW ALLY','#c7a1ff');enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:82,arc:.9,life:.24,max:.24,void:true})}
}
function updateFoes(dt){for(let e of enemies){_wisteriaSrc=e;if(e.hp<=0)continue;if(e.shadowAlly){voidAllyAI(e,dt);continue}if(!e.type)continue;let f=FOES[e.type];
  e.attackCd=Math.max(0,e.attackCd-dt);e.specialCd=Math.max(0,e.specialCd-dt);e.swing=Math.max(0,e.swing-dt);e.rushCd=Math.max(0,(e.rushCd||0)-dt);
  // Time stop and freezes interrupt attacks.
  if(timeStopActive>0||e.frozen>0){e.attack=null;continue}
  if(state!=='playing')return;
  if(e.type==='master'){updateMaster(e,dt);continue}
  if(e.type==='demon' || e.type==='lowerdemon' || e.type==='frozenlotus') continue;
  let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1,a=e.attack;
  // Aim follows its target (void-ball ally first, else the player), then locks just before the attack so it can be dodged.
  if(!a||(a.phase!=='lunge'&&a.t>(a.kind==='dashSlash'?.2:.12)))e.aim=Math.atan2(dy,dx);
  if(!a){
   if(e.type==='gunner'){
    if(e.specialCd<=0){e.attack={kind:'volley',t:.5,wind:.5};e.specialCd=f.skillCd;e.attackCd=Math.max(e.attackCd,1)}
    else if(e.attackCd<=0){e.attack={kind:'shot',t:.45,wind:.45};e.attackCd=f.attackCd}
   }else{
    if(e.specialCd<=0&&d>=120&&d<=330){e.attack={kind:'dashSlash',phase:'windup',t:.45,wind:.45};e.specialCd=f.skillCd;e.attackCd=Math.max(e.attackCd,1.2);texts.push({x:e.x,y:e.y-62,text:'DASH SLASH!',color:'#ffb3c2',life:.6})}
    else if(e.attackCd<=0&&d<=SWORD_REACH-8){e.attack={kind:'slash',phase:'windup',t:.4,wind:.4};e.attackCd=f.attackCd}
   }
   continue}
  if(a.phase==='lunge'){if(d<=100||e.dash<=0){swordStrike(e,20,'DASH SLASH',true);e.dash=0;e.vx*=.15;e.vy*=.15;e.attack=null}continue}
  a.t-=dt;if(a.t>0)continue;
  if(a.kind==='dashSlash'){a.phase='lunge';e.dashCd=0;dash(e,{x:Math.cos(e.aim),y:Math.sin(e.aim)})}
  else{if(a.kind==='slash')swordStrike(e,10,'SWORD SLASH',false);else fireGun(e,a.kind);e.attack=null}}_wisteriaSrc=null;}
function barrierBlock(angle){sfx('block');let sk=currentSkin(),x=blue.x+Math.cos(angle)*CHRONO_RADIUS,y=blue.y+Math.sin(angle)*CHRONO_RADIUS;barrierHits.push({a:angle,life:.35,color:sk.accent||sk.color});texts.push({x,y:y-14,text:'BLOCKED',color:sk.accent||sk.color||'#8effe9',life:.7});ring(x,y,sk.accent||sk.color||'#e0fff9',44,'prism');burst(x,y,sk.color||'#bafff5',14,5,'shard')}
function updateEnemyShots(dt){for(let q of enemyShots){let halted=timeStopActive>0; // lasers hang in the air during Time Stop
  if(!halted){let cm=chronoMul()*(ihQ&&ihQ.slow?0.8:1);q.x+=q.vx*cm;q.y+=q.vy*cm;q.life-=dt*cm;if(q.wave&&Math.random()<.8)particles.push({x:q.x-q.vx*Math.random()*3+(Math.random()-.5)*50*Math.sin(q.ang+1.57),y:q.y-q.vy*Math.random()*3+(Math.random()-.5)*50*Math.cos(q.ang+1.57),vx:(Math.random()-.5)*1.2,vy:(Math.random()-.5)*1.2,life:.4,max:.4,size:1.6+Math.random()*2,color:Math.random()<.5?(q.color||'#ff4d75'):(q.core||'#ffffff'),shape:'spark'})}
  if(q.friendly){for(let e of enemies){if(e.hp>0&&!e.shadowAlly&&Math.hypot(e.x-q.x,e.y-q.y)<e.r+q.r){damage(e,q.damage,e.x,e.y,q.label,q.friendlyColor||currentSkin().accent||'#9cfaff');q.life=0;burst(q.x,q.y,q.friendlyColor||currentSkin().accent||'#9cfaff',16,6,'spark');break}}continue}
  let dx=q.x-blue.x,dy=q.y-blue.y,d=Math.hypot(dx,dy);
  if(equippedSkin==='chrono'&&chronoBarrier>0&&d<=CHRONO_RADIUS+q.r){barrierBlock(Math.atan2(dy,dx));if(!q.friendly){q.friendly=true;let sk=currentSkin();q.friendlyColor=sk.color;q.friendlyGlow=sk.glow;q.color=sk.color;let len=Math.hypot(q.vx,q.vy)||1,nx=dx/d||0,ny=dy/d||0,dot=q.vx*nx+q.vy*ny;q.vx=(q.vx-2*dot*nx);q.vy=(q.vy-2*dot*ny);if(Math.hypot(q.vx,q.vy)<1){q.vx=nx*len;q.vy=ny*len}q.r=q.r||6;sfx('block')}continue}
  if(equippedSkin==='rust'&&rustBarrierT>0&&rustBarrierHp>0&&d<=blue.r+q.r+32){let pd=q.damage||10;let blocked=Math.min(rustBarrierHp,pd);rustBarrierHp-=blocked;ring(blue.x,blue.y,'#d46a3a',100,'prism');burst(blue.x,blue.y,'#ffd0a8',10,4,'shard');texts.push({x:blue.x,y:blue.y-36,text:'BARRIER -'+blocked,color:'#ffd0a8',life:.5});q.life=0;if(rustBarrierHp<=0){rustBarrierHp=0;rustBarrierT=0;texts.push({x:blue.x,y:blue.y-54,text:'BARRIER BROKEN',color:'#d46a3a',life:.8});ring(blue.x,blue.y,'#8a3b1d',120,'prism');}if(blocked>=pd)continue; /* overflow falls through (rare) */}
  if(!halted&&state==='playing'){let ally=null;for(let e of enemies){if(e.shadowAlly&&e.hp>0&&Math.hypot(e.x-q.x,e.y-q.y)<e.r+q.r){ally=e;break}}if(ally){q.life=0;hostileHit(ally,q.damage,ally.x,ally.y,q.label,'#ff4d75')}else if(d<=blue.r+q.r){q.life=0;_wisteriaSrc=q.src||null;damage(blue,q.damage,blue.x,blue.y,q.label,'#ff4d75');_wisteriaSrc=null}}}
 enemyShots=enemyShots.filter(q=>q.life>0&&q.x>20&&q.x<W-20&&q.y>20&&q.y<H-20)}
// Weapons, wind-up warnings and name tags.
function drawFoe(e){if(e.type==='master'){drawMaster(e);return}let a=e.attack;ctx.save();ctx.translate(e.x,e.y);
 ctx.rotate(e.aim);ctx.shadowColor=e.shadowAlly?e.glow:'#ff174f';
 if(e.type==='gunner'){
  if(a){let k=1-clamp(a.t/a.wind,0,1);ctx.save();ctx.globalAlpha=.2+.45*k;ctx.strokeStyle=e.shadowAlly?'#a855f7':'#ff6384';ctx.lineWidth=1.5;ctx.setLineDash([9,8]);for(let s of a.kind==='volley'?[-.22,0,.22]:[0]){ctx.beginPath();ctx.moveTo(Math.cos(s)*(e.r+24),Math.sin(s)*(e.r+24));ctx.lineTo(Math.cos(s)*430,Math.sin(s)*430);ctx.stroke()}ctx.restore()}
  ctx.shadowBlur=14;ctx.fillStyle=e.shadowAlly?'#1e1033':'#2b1523';ctx.strokeStyle=e.shadowAlly?'#c4b5fd':'#ffb3c2';ctx.lineWidth=2;ctx.fillRect(e.r-8,-8,25,16);ctx.strokeRect(e.r-8,-8,25,16);ctx.fillRect(e.r+17,-4,14,8);ctx.strokeRect(e.r+17,-4,14,8);ctx.fillStyle='#4a2233';ctx.fillRect(e.r-4,8,8,10);ctx.strokeRect(e.r-4,8,8,10);ctx.fillStyle='#ff4d75';ctx.fillRect(e.r-4,-3,17,6);
  if(a){let k=1-clamp(a.t/a.wind,0,1);ctx.fillStyle=e.shadowAlly?'#e9d5ff':'#fff';ctx.shadowBlur=28;ctx.beginPath();ctx.arc(e.r+34,0,2+(a.kind==='volley'?9:6)*k,0,Math.PI*2);ctx.fill()}
 }else{
  if(a&&a.kind==='dashSlash'&&a.phase==='windup'){let k=1-clamp(a.t/a.wind,0,1);ctx.save();ctx.globalAlpha=.25+.45*k;ctx.strokeStyle=e.shadowAlly?'#a855f7':'#ff6384';ctx.lineWidth=4;ctx.setLineDash([16,10]);ctx.beginPath();ctx.moveTo(e.r+10,0);ctx.lineTo(300,0);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(282,-16);ctx.lineTo(306,0);ctx.lineTo(282,16);ctx.stroke();ctx.restore()}
  if(a&&a.kind==='slash'){let k=1-clamp(a.t/a.wind,0,1);ctx.save();ctx.strokeStyle=e.shadowAlly?'#a855f7':'#ff6384';ctx.globalAlpha=.35+.5*k;ctx.lineWidth=2;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,SWORD_REACH,-1.15,1.15);ctx.closePath();ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#ff4d75';ctx.globalAlpha=.08+.22*k;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,SWORD_REACH*k,-1.15,1.15);ctx.closePath();ctx.fill();ctx.restore()}
  let off=1.15;if(e.swing>0)off=-1.5+3*(e.swing/.28);else if(a)off=a.phase==='lunge'?1.6:1.9;ctx.rotate(off);
  ctx.shadowBlur=a?28:14;let g=ctx.createLinearGradient(e.r+10,0,e.r+60,0);g.addColorStop(0,e.shadowAlly?'#d8b4fe':'#ffb3c2');g.addColorStop(1,'#ffffff');ctx.fillStyle=g;ctx.strokeStyle=e.shadowAlly?e.color:'#ff4d75';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.r+12,-5);ctx.lineTo(e.r+52,-4);ctx.lineTo(e.r+64,0);ctx.lineTo(e.r+52,4);ctx.lineTo(e.r+12,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#4a2233';ctx.fillRect(e.r-1,-3.5,12,7);ctx.fillStyle='#ffd0da';ctx.fillRect(e.r+9,-11,5,22)}
 ctx.restore()}
function drawEnemyAttacks(){for(let q of enemyShots){if(q.splitThorn){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.lineCap='round';ctx.shadowBlur=16;ctx.shadowColor='#2fd36a';ctx.fillStyle='#7ed957';ctx.strokeStyle='#eaffea';ctx.lineWidth=1.4;let len=11,w=4.2;ctx.beginPath();ctx.moveTo(len,0);ctx.lineTo(-len*.5,-w);ctx.lineTo(-len*.22,0);ctx.lineTo(-len*.5,w);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();continue}if(q.poison){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.lineCap='round';ctx.shadowBlur=14;ctx.shadowColor='#55c900';ctx.strokeStyle='#9dff26';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(6,0);ctx.stroke();ctx.strokeStyle='#eaffd0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(6,0);ctx.stroke();ctx.fillStyle='#c7ff35';ctx.beginPath();ctx.arc(6,0,4,0,TAU);ctx.fill();ctx.restore();continue}if(q.wave){drawMasterWave(q);continue}if(q.friendly){let fc=q.friendlyColor||currentSkin().color||'#9cfaff',fg=q.friendlyGlow||currentSkin().glow||fc;ctx.save();ctx.lineCap='round';ctx.shadowBlur=26;ctx.shadowColor=fg;ctx.strokeStyle=fc;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(q.x-q.vx*2.4,q.y-q.vy*2.4);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(q.x-q.vx*1.2,q.y-q.vy*1.2);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(q.x,q.y,4.5,0,Math.PI*2);ctx.fill();ctx.restore();continue}ctx.save();ctx.lineCap='round';let vc=q.void;ctx.shadowBlur=24;ctx.shadowColor=vc?'#7b63ff':'#ff174f';ctx.strokeStyle=vc?'#9f8cff':'#ff4d75';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(q.x-q.vx*2.4,q.y-q.vy*2.4);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.strokeStyle=vc?'#e7dcff':'#ffffff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(q.x-q.vx*1.2,q.y-q.vy*1.2);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.fillStyle=vc?'#d7c8ff':'#ffffff';ctx.beginPath();ctx.arc(q.x,q.y,4.5,0,Math.PI*2);ctx.fill();ctx.restore()}
 for(let w of enemySlashes){let k=clamp(w.life/w.max,0,1),from=w.angle-w.arc,to=from+w.arc*2*Math.min(1,(1-k)*2.5+.3);ctx.save();ctx.globalAlpha=k;ctx.lineCap='round';let vc=w.void;ctx.shadowBlur=30;ctx.shadowColor=w.glow||(vc?'#7b63ff':'#ff174f');ctx.strokeStyle=w.color||(vc?'#9f8cff':'#ff4d75');ctx.lineWidth=w.master?34:w.big?20:12;ctx.beginPath();ctx.arc(w.x,w.y,w.radius,from,to);ctx.stroke();ctx.strokeStyle=w.core||(vc?'#efe8ff':'#ffffff');ctx.lineWidth=w.master?10:w.big?6:3;ctx.beginPath();ctx.arc(w.x,w.y,w.radius,from+.08,to);ctx.stroke();if(w.big){ctx.strokeStyle=w.accent||(vc?'#cbb8ff':'#ffb3c2');ctx.lineWidth=4;ctx.beginPath();ctx.arc(w.x,w.y,w.radius-24,from+.2,to-.1);ctx.stroke()}ctx.restore()}}
function update(dt){if(masterIntroActive()){elapsed+=dt;return}playerStun=Math.max(0,playerStun-dt);playerFreeze=Math.max(0,playerFreeze-dt);let cdm=cdMul();elapsed+=dt;if(projectionRush)updateProjectionRush(dt);if(acceleration)updateAcceleration(dt);if(accelInvuln>0)accelInvuln=Math.max(0,accelInvuln-dt);if(frameEscape){frameEscape.t-=dt;if(frameEscape.t<=0)frameEscape=null}frameEscapeCd=Math.max(0,frameEscapeCd-dt);frameEscapeGrace=Math.max(0,frameEscapeGrace-dt);if(rushTrail.length){for(let tr of rushTrail)tr.life-=dt;rushTrail=rushTrail.filter(tr=>tr.life>0)}weaponCd=Math.max(0,weaponCd-dt*cdm);skillCd=Math.max(0,skillCd-dt*cdm);skinAbilityCd=Math.max(0,skinAbilityCd-dt*cdm);skinAbilityDuration=Math.max(0,skinAbilityDuration-dt);projectionFrameCd=projectionCdTick(dt,cdm);freezeReady=Math.max(0,freezeReady-dt*cdm*(equippedSkin==='frost'&&hasApex('frost')?5/4.5:1));poisonReady=Math.max(0,poisonReady-dt*cdm*(equippedSkin==='toxic'&&hasApex('toxic')?1.25:1));let actors=[blue,...enemies];for(let e of enemies)e.wisteriaPoison=false;for(let p of poisoned)if(p.insect&&p.life>0&&p.target)p.target.wisteriaPoison=true;
 for(let b of actors){b.dashCd=Math.max(0,b.dashCd-dt);b.dash=Math.max(0,b.dash-dt);b.hitFlash=Math.max(0,b.hitFlash-dt);b.trail.push({x:b.x,y:b.y,life:1});if(b.trail.length>16)b.trail.shift();b.dashTrail.forEach(t=>t.life-=dt);b.dashTrail=b.dashTrail.filter(t=>t.life>0);if(b.dash>0){b.dashTrail.push({x:b.x,y:b.y,life:.26});if(b.dashTrail.length>22)b.dashTrail.shift()}}
 let ix=(keys['ArrowRight']||keys['d']?1:0)-(keys['ArrowLeft']||keys['a']?1:0),iy=(keys['ArrowDown']||keys['s']?1:0)-(keys['ArrowUp']||keys['w']?1:0),il=Math.hypot(ix,iy)||1;if(touchMove){ix=touchMove.x;iy=touchMove.y;il=1}
 if(equippedSkin==='projection')updateSelfProjection(dt,ix,iy);
 if(state==='playing'&&blue.dash<=0&&!projectionRush&&!acceleration&&!frameEscape){let boost=equippedSkin==='thunder'&&skinAbilityDuration>0?1.5:1;if(meteorCharge>0)boost*=.38;if(ecl.domCharge>0)boost*=.3;if(ecl.charge)boost*=.1;boost*=(odT>0?1.5:1);boost*=speedMul();boost*=(1+(trial2SpeedBonus||0));boost*=(1-.1*Math.min(5,blue.lotusSlowStacks||0));if(blue.rooted>0)boost*=.2;if(playerStun>0){boost=0;blue.vx*=Math.pow(.001,dt);blue.vy*=Math.pow(.001,dt);}blue.vx+=ix/il*20*boost*dt;blue.vy+=iy/il*20*boost*dt}
  // Absolute Aura: Shadow Monarch + Shadow Daggers, stand still 5s to summon swordman void-ball
  if(state==='playing'&&razorShadowActive()){let still=Math.hypot(ix,iy)<0.1&&blue.dash<=0;if(still){absoluteAuraT=Math.min(5,absoluteAuraT+dt);if(absoluteAuraT>=5){absoluteAuraT=0;spawnAbsoluteAuraAlly();}}else absoluteAuraT=Math.max(0,absoluteAuraT-dt*2);shadowMana=Math.min(SHADOW_MANA_MAX,shadowMana+dt);shadowSystemCd=Math.max(0,shadowSystemCd-dt);}else{absoluteAuraT=Math.max(0,absoluteAuraT-dt*2);if(!razorShadowActive()){shadowMana=100;shadowSystemCd=0;}}
 for(let e of enemies)if(e.ice)iceUpdate(e,dt);
 for(let enemy of enemies){if(enemy.hp<=0)continue;let targetX=blue.x,targetY=blue.y;
 if(enemy.shadowAlly){voidAllyMove(enemy,dt*(projectionRush?0.2:1))}else{
 // Hostile CPUs prefer the nearest void-ball ally; with none left they hunt the player.
 let HT=hostileTarget(enemy);targetX=HT.x;targetY=HT.y;
 // CPU personalities: direct pursuit, trajectory prediction, or a flanking approach.
 if(enemy.aiStyle==='predict'){targetX+=HT.vx*0.65;targetY+=HT.vy*0.65}
 else if(enemy.aiStyle==='flank'){let pd=Math.hypot(HT.vx,HT.vy);let px=pd>0.35?-HT.vy/pd:0,py=pd>0.35?HT.vx/pd:1;targetX+=px*enemy.flankSide*125-HT.vx*0.25;targetY+=py*enemy.flankSide*125-HT.vy*0.25}
 let dx=targetX-enemy.x,dy=targetY-enemy.y,dist=Math.hypot(dx,dy)||1,accel=enemy.aggressive?34:15;
 if(enemy.type){let m=foeMove(enemy);dx=m.x;dy=m.y;dist=Math.hypot(dx,dy)||1;accel=34*m.power}
 if(enemy.toxSlow>0)accel*=.3;
  if(enemy.blossomSlow>0)accel*=(enemy.blossomSlowMul||.5);
  if(enemy.domainSlowT>0)accel*=.5;
  if(ihQ&&ihQ.slow)accel*=.8;
  if(equippedSkin==='chrono'&&chronoStacks>0)accel*=1-Math.min(.6,chronoStacks*.1);
 if(timeStopActive>0||enemy.frozen>0){enemy.frozen=Math.max(0,enemy.frozen-dt);enemy.vx=0;enemy.vy=0;enemy.dash=0}else if(enemy.dash<=0){enemy.vx+=dx/dist*accel*dt*(projectionRush?0.2:1);enemy.vy+=dy/dist*accel*dt*(projectionRush?0.2:1)}
 if(enemy.skill&&enemy.frozen<=0&&enemy.dashCd<=0&&dist<380&&dist>95&&!enemy.dashWarn&&Math.random()<dt*.9*(projectionRush?0.2:1))enemy.dashWarn={t:.4,wind:.4}
 } }
 for(let b of actors){if(b!==blue&&b.hp<=0)continue; let max=b.dash>0?25:(b===blue?(((equippedSkin==='thunder'&&skinAbilityDuration>0)?8.5:5.6)*(odT>0?1.5:1)*(b===blue?speedMul():1)):b.speed);if(b===blue&&b.rooted>0)max*=.2;if(b===blue&&ecl.domCharge>0)max*=.3;if(b===blue&&ecl.charge)max*=.1;if(b!==blue&&b.toxSlow>0)max*=.3;if(b!==blue&&b.sunSlow>0)max*=.6;if(b!==blue&&b.blossomSlow>0)max*=(b.blossomSlowMul||.5);if(b!==blue&&equippedSkin==='chrono'&&chronoStacks>0)max*=1-Math.min(.6,chronoStacks*.1);if(b!==blue&&ihQ&&ihQ.slow)max*=.8;if(b!==blue&&b.wisteriaPoison)max*=.5;if(b!==blue&&b.kbT>0)max=35;let spd=Math.hypot(b.vx,b.vy);if(spd>max){b.vx=b.vx/spd*max;b.vy=b.vy/spd*max}let mv=b===blue?1:(projectionRush?0.2:1);b.x+=b.vx*mv;b.y+=b.vy*mv;let drag=b.dash>0?.985:(b===blue?.958:.945);b.vx*=Math.pow(drag,dt*60);b.vy*=Math.pow(drag,dt*60);if(b.x<b.r+35){b.x=b.r+35;b.vx=Math.abs(b.vx)*.65}if(b.x>W-b.r-35){b.x=W-b.r-35;b.vx=-Math.abs(b.vx)*.65}if(b.y<b.r+35){b.y=b.r+35;b.vy=Math.abs(b.vy)*.65}if(b.y>H-b.r-35){b.y=H-b.r-35;b.vy=-Math.abs(b.vy)*.65}}
 for(let i=0;i<enemies.length;i++){if(enemies[i].hp<=0)continue;for(let j=i+1;j<enemies.length;j++){if(enemies[j].hp<=0)continue;bumpEnemies(enemies[i],enemies[j])}}
 enforceChronoBarrier();
 updateFoes(dt*(projectionRush?0.2:1)*(ihQ&&ihQ.slow?0.8:1));
 for(let enemy of enemies){if(enemy.hp<=0||enemy.shadowAlly)continue;let dd=Math.hypot(blue.x-enemy.x,blue.y-enemy.y);if(dd<blue.r+enemy.r){
  // A dash slash deals only its slash damage, not extra ramming damage.
  if((enemy.rushGrace>0||(enemy.attack&&enemy.attack.phase==='lunge'))&&!(blue.dash>0&&equippedWeapon==='basic')){bumpEnemies(blue,enemy);continue}
  if(blue.dash>0&&equippedWeapon==='basic')collide(blue,enemy,true);else if(enemy.dash>0)collide(enemy,blue,true);else collide(blue,enemy,false);if(equippedSkin==='frost'&&freezeReady<=0&&enemy.frozen<=0){enemy.frozen=3;freezeReady=hasApex('frost')?4.5:5;iceStart(enemy);texts.push({x:enemy.x,y:enemy.y-38,text:'FROZEN · 3s',color:'#baf6ff',life:.8})}if(equippedSkin==='toxic'&&poisonReady<=0){let existing=poisoned.find(p=>p.target===enemy);if(!existing){let ticks=hasApex('toxic')?4:3;poisoned.push({target:enemy,life:ticks,tick:0,ticks:0,maxTicks:ticks});poisonReady=hasApex('toxic')?8:10;burst(enemy.x,enemy.y,'#c7ff35',16,4,'leaf');burst(enemy.x,enemy.y,'#55c900',10,3,'square');ring(enemy.x,enemy.y,'#c7ff35',80,'leaf');ring(enemy.x,enemy.y,'#55c900',110,'leaf');for(let i=0;i<5;i++)particles.push({x:enemy.x+(Math.random()-.5)*enemy.r,y:enemy.y+(Math.random()-.5)*enemy.r,vx:(Math.random()-.5)*1.5,vy:-.5-Math.random(),life:.9,max:.9,size:4+Math.random()*3,color:'#9dff26',shape:'mist'});texts.push({x:enemy.x,y:enemy.y-38,text:'POISONED',color:'#c7ff35',life:.8})}}}}
 // Hostile balls that are chasing a void-ball ally collide with and damage that ally.
 for(let enemy of enemies){if(enemy.hp<=0||enemy.shadowAlly)continue;let T=hostileTarget(enemy);if(T===blue||T.hp<=0)continue;if(Math.hypot(T.x-enemy.x,T.y-enemy.y)<T.r+enemy.r){if(enemy.dash>0)collide(enemy,T,true);else collide(enemy,T,false)}}
 updateEnemyShots(dt);enemySlashes.forEach(w=>w.life-=dt*chronoMul()*(ihQ&&ihQ.slow?0.8:1));enemySlashes=enemySlashes.filter(w=>w.life>0);
 for(let shot of shots){shot.x+=shot.vx;shot.y+=shot.vy;shot.life-=dt;for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-shot.x,e.y-shot.y)<e.r+(shot.r||7)){damage(e,shot.damage,e.x,e.y,'LASER',shot.color);shot.life=0;break}}}shots=shots.filter(q=>q.life>0&&q.x>0&&q.x<W&&q.y>0&&q.y<H);
 for(let wave of slashWaves){wave.x+=wave.vx*dt;wave.y+=wave.vy*dt;wave.life-=dt;for(let e of enemies){if(e.hp<=0||wave.hit.includes(e)||(wave.cap&&wave.hit.length>=wave.cap))continue;if(Math.hypot(e.x-wave.x,e.y-wave.y)<e.r+34){wave.hit.push(e);damage(e,10+meleeSkinBonus(),e.x,e.y,'SLASH WAVE','#c8ffff');if(wave.frost&&e.hp>0&&!(e.waveIce>0)){e.waveIce=6;e.frozen=Math.max(e.frozen||0,1.5);e.attack=null;e.dashWarn=null;e.vx=e.vy=0;iceStart(e);texts.push({x:e.x,y:e.y-44,text:'FROZEN · 1.5s',color:'#baf6ff',life:.9});ring(e.x,e.y,'#8cecff',90,'prism');burst(e.x,e.y,'#e5fbff',14,6,'shard')}}}}slashWaves=slashWaves.filter(w=>w.life>0&&w.x>-60&&w.x<W+60&&w.y>-60&&w.y<H+60);
 for(let beam of beams){let target=beam.target;if(!target||target.hp<=0){beam.life=0;continue}beam.life-=dt;beam.tick+=dt;while(beam.tick>=1&&target.hp>0){beam.tick-=1;damage(target,10,target.x,target.y,'BEAM','#78faff')}}beams=beams.filter(b=>b.life>0&&b.target&&b.target.hp>0);
 if(homingActive>0){homingActive=Math.max(0,homingActive-dt);if(!homingTarget||homingTarget.hp<=0){homingTarget=nearestEnemy()}if(homingActive<=0){for(let t of traps){t.homing=false;t.target=null}homingTarget=null}}
 for(let trap of traps){if(trap.homing){let target=trap.target&&trap.target.hp>0?trap.target:nearestEnemy();if(target){trap.target=target;let dx=target.x-trap.x,dy=target.y-trap.y,d=Math.hypot(dx,dy)||1;let speed=5.4;trap.vx=dx/d*speed;trap.vy=dy/d*speed;trap.x+=trap.vx;trap.y+=trap.vy}}
   let touched=enemies.find(e=>e.hp>0&&Math.hypot(e.x-trap.x,e.y-trap.y)<e.r+12);if(touched){let x=trap.x,y=trap.y,sk=currentSkin();skinImpact(x,y,sk);ring(x,y,sk.glow,110,skinRingStyle());burst(x,y,sk.color,22,6,skinShape());for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-x,e.y-y)<=110+Math.max(0,e.r-27))damage(e,20,e.x,e.y,'SNARE AOE',sk.accent)}trap.life=0}}
 traps=traps.filter(t=>t.life!==0);
 // Skin-created control and damage zones.
 for(let h of blackholes){let cm=chronoMul();h.life-=dt*cm;h.age=(h.age||0)+dt*cm;h.fx=(h.fx||0)-dt*cm;if(h.fx<=0){h.fx=.07;let a=Math.random()*Math.PI*2,rr=h.radius*(.55+Math.random()*.4),sx=h.x+Math.cos(a)*rr,sy=h.y+Math.sin(a)*rr,sp=2.4+Math.random()*1.6,cols=['#ed5cff','#6ef0ff','#ffd27a','#ffffff'];particles.push({x:sx,y:sy,vx:(h.x-sx)/rr*sp+Math.cos(a+1.57)*1.6,vy:(h.y-sy)/rr*sp+Math.sin(a+1.57)*1.6,life:.55,max:.55,size:1.5+Math.random()*2.5,color:cols[Math.floor(Math.random()*cols.length)],shape:'void'})}for(let e of enemies){if(e.hp<=0)continue;let dx=h.x-e.x,dy=h.y-e.y,d=Math.hypot(dx,dy)||1;if(d<h.radius){let pull=(1-d/h.radius)*520;e.vx+=dx/d*pull*dt;e.vy+=dy/d*pull*dt}}if(h.life<=0){ring(h.x,h.y,'#ffffff',150,'void');ring(h.x,h.y,'#ed5cff',230,'prism');burst(h.x,h.y,'#ffffff',30,9,'flare');burst(h.x,h.y,'#ed5cff',30,8,'void');burst(h.x,h.y,'#6ef0ff',20,7,'void');shake=Math.max(shake,14)}}blackholes=blackholes.filter(h=>h.life>0);
  for(let d of shadowDomains){d.life-=dt;d.tick+=dt;d.age=(d.age||0)+dt;for(let e of enemies){if(e.hp<=0||e.shadowAlly)continue;e.domainSlowT=.2;}for(let e of enemies){if(e.hp<=0||!e.shadowAlly)continue;e.domainBuffT=.2;}if(Math.random()<dt*30)particles.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.8,vy:-.6-Math.random()*1.2,life:.9,max:.9,size:1.5+Math.random()*2.5,color:Math.random()<.5?'#5f38a8':'#c7a1ff',shape:'spark'});}shadowDomains=shadowDomains.filter(d=>d.life>0);if(musicTrack==='shadow'&&!shadowDomains.length&&state==='playing')setMusic(ecl.dom?'eclipse':'battle');
 for(let e of enemies){e.toxSlow=Math.max(0,(e.toxSlow||0)-dt);e.domainSlowT=Math.max(0,(e.domainSlowT||0)-dt);e.domainBuffT=Math.max(0,(e.domainBuffT||0)-dt);e.shock=Math.max(0,(e.shock||0)-dt);e.kbT=Math.max(0,(e.kbT||0)-dt);if(e.invuln>0)e.invuln=Math.max(0,e.invuln-dt)}for(let c of toxicClouds){let cm=chronoMul();c.life-=dt*cm;c.tick+=dt*cm;c.age=(c.age||0)+dt*cm;c.fx=(c.fx||0)-dt*cm;if(c.fx<=0){c.fx=.09;let a=Math.random()*6.283,rr=Math.sqrt(Math.random())*c.radius*.9;particles.push({x:c.x+Math.cos(a)*rr,y:c.y+Math.sin(a)*rr,vx:(Math.random()-.5)*.8,vy:-.6-Math.random()*.9,life:.7,max:.7,size:1.5+Math.random()*2.2,color:Math.random()<.5?'#c7ff35':'#edff9e',shape:'leaf'})}while(c.tick>=1&&c.ticks<Math.ceil(c.max)){c.tick-=1;c.ticks++;for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-c.x,e.y-c.y)<=c.radius)damage(e,5,e.x,e.y,'TOXIC CLOUD','#c7ff35')}}for(let e of enemies){if(e.hp<=0||Math.hypot(e.x-c.x,e.y-c.y)>c.radius)continue;if(!(e.toxSlow>0)){texts.push({x:e.x,y:e.y-38,text:'SLOWED',color:'#c7ff35',life:.8});burst(e.x,e.y,'#9dff26',10,3,'leaf');ring(e.x,e.y,'#55c900',64,'leaf')}e.toxSlow=2;if(!poisoned.find(p=>p.target===e)&&!(typeof ihIceImmune==='function'&&ihIceImmune(e))){poisoned.push({target:e,life:3,tick:0,ticks:0,maxTicks:3});burst(e.x,e.y,'#c7ff35',12,4,'leaf');ring(e.x,e.y,'#55c900',72,'leaf');texts.push({x:e.x,y:e.y-56,text:'POISONED',color:'#c7ff35',life:.8})}}}toxicClouds=toxicClouds.filter(c=>c.life>0);
 for(let p of poisoned){if(!p.target||p.target.hp<=0){p.life=0;continue}if(typeof ihIceImmune==='function'&&ihIceImmune(p.target)){p.life=0;continue}if(p.target===blue&&poisonBlocked()){p.life=0;continue}if(timeStopActive>0)continue;p.life-=dt;p.tick+=dt;while(p.tick>=1&&p.ticks<(p.maxTicks||3)){p.tick-=1;p.ticks++;damage(p.target,(typeof poisonTickDamage==='function'?poisonTickDamage(p):((p&&p.dmg)||5)),p.target.x,p.target.y,p.insect?'WESTERIA POISON':'POISON',p.color||'#c7ff35');p.pulse=.3;if(p.insect){ihButterflyBurst(p.target.x,p.target.y,4,1.3,2.7,.85,'#c084fc','#e9d5ff');ring(p.target.x,p.target.y,'#7c3aed',72,'prism');}else{burst(p.target.x,p.target.y,p.color||'#c7ff35',10,3,'leaf');ring(p.target.x,p.target.y,p.ringColor||'#55c900',70,'leaf')}}p.pulse=Math.max(0,(p.pulse||0)-dt);if(Math.random()<dt*10)particles.push({x:p.target.x+(Math.random()-.5)*p.target.r*1.6,y:p.target.y-p.target.r*.3,vx:(Math.random()-.5)*.5,vy:-.5-Math.random()*.7,life:.8,max:.8,size:p.insect?3+Math.random()*3:1.5+Math.random()*2,color:p.color||'#c7ff35',shape:p.insect?'mist':'leaf'})}poisoned=poisoned.filter(p=>p.life>0);
 if(equippedSkin==='inferno'&&skinAbilityDuration>0){infernoTrailActive=true;flameSample-=dt;if(flameSample<=0){flameSample=.085;let burnTime=Math.max(.5,skinAbilityDuration);flameTrails.push({x:blue.x,y:blue.y,life:burnTime,max:burnTime,r:29,seed:Math.random()*10});if(Math.random()<.7)particles.push({x:blue.x+(Math.random()-.5)*30,y:blue.y+(Math.random()-.5)*20,vx:(Math.random()-.5)*1.2,vy:-1.1-Math.random()*1.6,life:.9,max:.9,size:1.5+Math.random()*2,color:Math.random()<.5?'#ffd27a':'#ff7a2b',shape:'spark'});if(Math.random()<.3)particles.push({x:blue.x+(Math.random()-.5)*20,y:blue.y-8,vx:(Math.random()-.5)*.6,vy:-.6-Math.random()*.6,life:1,max:1,size:5+Math.random()*3,color:'#4a3836',shape:'mist'})}}
 else if(infernoTrailActive&&equippedSkin==='inferno'){infernoTrailActive=false;ring(blue.x,blue.y,'#ff642d',240,'solar');ring(blue.x,blue.y,'#ffd27a',160,'solar');burst(blue.x,blue.y,'#ffb52e',48,12,'flare');burst(blue.x,blue.y,'#e51b12',32,10,'flare');burst(blue.x,blue.y,'#fff0a3',20,8,'spark');for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-blue.x,e.y-blue.y)<=240+e.r){damage(e,20,e.x,e.y,'FLAME BURST','#ff642d');let dx=e.x-blue.x,dy=e.y-blue.y,d=Math.hypot(dx,dy)||1;e.vx+=dx/d*6;e.vy+=dy/d*6;let burn=burning.find(b=>b.target===e);if(burn)burn.life=Math.max(burn.life,3);else burning.push({target:e,life:3,tick:0})}}shake=Math.max(shake,16);sfxNoise(.45,.35,60)}
 for(let e of enemies)e.flameWait=Math.max(0,(e.flameWait||0)-dt);
 for(let f of flameTrails){f.life-=dt*chronoMul();for(let e of enemies){if(e.hp>0&&e.flameWait<=.0001&&Math.hypot(e.x-f.x,e.y-f.y)<e.r+f.r){e.flameWait=1;damage(e,hasApex('inferno')?6:5,e.x,e.y,'FLAME','#ff6b32');burst(f.x,f.y,'#ff9b37',12,4,'flare')}}}
 // Inferno end explosion is triggered at player position when Flame Trail ends.
 flameTrails=flameTrails.filter(f=>f.life>0);
 if(meteorCharge>0){meteorCharge=Math.max(0,meteorCharge-dt);if(meteorCharge===0){let t=nearestEnemy(),dir=aimDirection(),x=t?t.x:blue.x+dir.x*220,y=t?t.y:blue.y+dir.y*220;meteorImpact={x,y,target:t,sx:x<W/2?x+360:x-360,sy:-110,delay:METEOR_FALL,life:METEOR_FALL+METEOR_AFTER,radius:178,done:false};ring(x,y,'#ffb52e',190,'solar');texts.push({x,y:Math.max(70,y-205),text:'METEOR INBOUND',color:'#ffe29a',life:.8})}}
 if(meteorImpact){let m=meteorImpact;m.delay-=dt;m.life-=dt;
  if(!m.done){
   // The meteor follows its victim, then locks its landing spot just before impact.
   if(m.target&&m.target.hp>0&&m.delay>METEOR_FALL*.25){m.x=m.target.x;m.y=m.target.y}
   let p=meteorPos(m);burst(p.x,p.y,'#ff7a1f',3,2.5,'flare');burst(p.x,p.y,'#fff0a3',1,1.5,'spark');
   if(m.delay<=0){m.done=true;m.life=METEOR_AFTER;for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-m.x,e.y-m.y)<=m.radius){damage(e,50,e.x,e.y,'METEOR','#ffb52e');let b=burning.find(z=>z.target===e);if(!b)burning.push({target:e,life:5,tick:0})}}burst(m.x,m.y,'#ffb52e',65,13,'flare');burst(m.x,m.y,'#6b3a22',30,9,'shard');ring(m.x,m.y,'#fff0a3',m.radius,'solar');shake=Math.max(shake,26)}
  }
  if(m.life<=0)meteorImpact=null}
 for(let b of burning){if(!b.target||b.target.hp<=0){b.life=0;continue}b.life-=dt;b.tick+=dt;while(b.tick>=1&&b.life>0){b.tick-=1;damage(b.target,10+(equippedSkin==='solar'&&hasApex('solar')?3:0),b.target.x,b.target.y,'BURN','#ff9a32')}}burning=burning.filter(b=>b.life>0);
 for(let n of novaBalls){n.life-=dt*chronoMul();
 if(n.stick&&n.stick.hp>0){n.x=n.stick.x;n.y=n.stick.y;n.vx=n.vy=0}else{n.stick=null;let t=enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-n.x,a.y-n.y)-Math.hypot(b.x-n.x,b.y-n.y))[0];if(t){let dx=t.x-n.x,dy=t.y-n.y,d=Math.hypot(dx,dy)||1;n.vx+=dx/d*17*dt;n.vy+=dy/d*17*dt;let sp=Math.hypot(n.vx,n.vy);if(sp>5){n.vx=n.vx/sp*5;n.vy=n.vy/sp*5}}else{n.vx*=.96;n.vy*=.96}n.x+=n.vx;n.y+=n.vy;keepInArena(n)}}
 resolveNovaCollisions();
 for(let n of novaBalls){if(n.life<=0){for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-n.x,e.y-n.y)<=95+Math.max(0,e.r-27))damage(e,30,e.x,e.y,'NOVA EXPLOSION','#ff8de7')}ring(n.x,n.y,'#ff8de7',105,'prism');burst(n.x,n.y,'#ffffff',25,7,'shard');if(typeof sfx==='function')sfx('novaExplode');n.dead=true}}
 novaBalls=novaBalls.filter(n=>!n.dead);
 if(equippedSkin==='chrono'){chronoBarrier=Math.max(0,chronoBarrier-dt);chronoPulse=Math.max(0,chronoPulse-dt);if(chronoBarrier<=0)chronoPassiveTimer-=dt; chronoStackTimer-=dt;if(chronoStackTimer<=0){chronoStackTimer=10;if(chronoStacks>=6){chronoPulse=1.2;texts.push({x:blue.x,y:blue.y-58,text:'SLOW-MO OVERLOAD · TIME BURST!',color:'#55ffe0',life:1.35});ring(blue.x,blue.y,'#55ffe0',CHRONO_RADIUS*1.2,'prism');ring(blue.x,blue.y,'#e0fff9',CHRONO_RADIUS*.7,'prism');burst(blue.x,blue.y,'#55ffe0',18,5,'shard');burst(blue.x,blue.y,'#e0fff9',12,4,'spark');for(let e of enemies){if(e.hp<=0)continue;damage(e,30,e.x,e.y,'TIME BURST','#55ffe0');ring(e.x,e.y,'#55ffe0',e.r+46,'prism');ring(e.x,e.y,'#e0fff9',e.r+26,'prism');burst(e.x,e.y,'#55ffe0',14,5,'shard');burst(e.x,e.y,'#e0fff9',8,4,'spark');skinImpacts.push({kind:'chronoBurst',x:e.x,y:e.y,life:.45,max:.45,color:'#55ffe0',r:e.r+18})}}else{chronoStacks=Math.min(6,chronoStacks+1);chronoPulse=1.1;texts.push({x:blue.x,y:blue.y-58,text:'SLOW-MO '+chronoStacks+'/6 · '+(chronoStacks*10)+'% SLOW',color:'#55ffe0',life:1.25});ring(blue.x,blue.y,'#55ffe0',CHRONO_RADIUS,'prism');ring(blue.x,blue.y,'#e0fff9',CHRONO_RADIUS*.6,'prism');burst(blue.x,blue.y,'#55ffe0',12,4,'shard');burst(blue.x,blue.y,'#e0fff9',8,3,'spark');for(let i=0;i<6;i++){let a=i*Math.PI*2/6;particles.push({x:blue.x+Math.cos(a)*28,y:blue.y+Math.sin(a)*28,vx:Math.cos(a)*2.2,vy:Math.sin(a)*2.2,life:.7,max:.7,size:5,color:i%2?'#55ffe0':'#e0fff9',shape:'shard'})}for(let e of enemies){if(e.hp<=0)continue;ring(e.x,e.y,'#55ffe0',e.r+24,'prism');if(enemies.length<=12)burst(e.x,e.y,'#e0fff9',4,2,'shard')}}} if(chronoPassiveTimer<=0){chronoPassiveTimer=15;chronoBarrier=chronoBarrierDuration();barrierHits=[];ring(blue.x,blue.y,'#55ffe0',CHRONO_RADIUS+13,'prism');burst(blue.x,blue.y,'#55ffe0',20,4,'shard')}
  barrierHits.forEach(h=>h.life-=dt);barrierHits=barrierHits.filter(h=>h.life>0);enforceChronoBarrier()}
 timeStopActive=Math.max(0,timeStopActive-dt);
 rustBarrierT=Math.max(0,rustBarrierT-dt);rustBarrierCd=Math.max(0,rustBarrierCd-dt);if(rustBarrierT<=0)rustBarrierHp=0;
  // Rust passive: auto-deploy barrier
  if(equippedSkin==='rust'&&rustBarrierT<=0&&rustBarrierHp<=0&&rustBarrierCd<=0&&state==='playing'){rustBarrierT=5;rustBarrierHp=30;rustBarrierCd=15;ring(blue.x,blue.y,'#d46a3a',120,'prism');ring(blue.x,blue.y,'#ffd0a8',80,'prism');burst(blue.x,blue.y,'#ffd0a8',16,5,'shard');texts.push({x:blue.x,y:blue.y-58,text:'RUSTY BARRIER',color:'#ffd0a8',life:1});}
  // Magnetic Field (Rust Q) - blackhole pull, then explosion
  if(magneticField){let mf=magneticField,R=mf.R||320;mf.life-=dt;
   for(let e of enemies){if(e.hp<=0)continue;let dx=mf.x-e.x,dy=mf.y-e.y,d=Math.hypot(dx,dy)||1;if(d<R){let pull=(1-d/R)*180+60;e.vx+=dx/d*pull*dt;e.vy+=dy/d*pull*dt;e.kbT=Math.max(e.kbT||0,.06);if(d<40){e.vx*=Math.pow(.75,dt*60);e.vy*=Math.pow(.75,dt*60);}}
   }
   if(mf.life<=0){
    for(let e of enemies){if(e.hp<=0)continue;let dx=e.x-mf.x,dy=e.y-mf.y,d=Math.hypot(dx,dy)||1;if(d<R+e.r+30){damage(e,30,e.x,e.y,'MAGNETIC BLAST','#d46a3a');e.vx=dx/d*18;e.vy=dy/d*18;e.kbT=.3;ring(e.x,e.y,'#ffd0a8',50,'prism');}}
    ring(mf.x,mf.y,'#ffd0a8',R*1.05,'prism');ring(mf.x,mf.y,'#d46a3a',R*.7,'prism');ring(mf.x,mf.y,'#ffecd0',R*.35,'prism');burst(mf.x,mf.y,'#ffd0a8',36,10,'shard');burst(mf.x,mf.y,'#d46a3a',24,8,'square');burst(mf.x,mf.y,'#b87343',18,7,'square');shake=Math.max(shake,18);
    magneticField=null;
   }
  }
 if(chronoDomain){chronoDomain.life-=dt;if(chronoDomain.life<=0){chronoDomain=null;for(let e of enemies){if(e.hp>0){e.chronoDoom=10;ring(e.x,e.y,'#55ffe0',40,'prism');}}toast('TIME MARK · 10s')}}
 for(let s0 of chronoShards){s0.life-=dt;s0.t+=dt;if(s0.target&&s0.target.hp>0){s0.x=s0.target.x;s0.y=s0.target.y}}chronoShards=chronoShards.filter(s0=>s0.life>0&&(!s0.target||s0.target.hp>0));
 for(let e of enemies){if(e.hp<=0||!(e.chronoDoom>0))continue;e.chronoDoom-=dt;if(e.chronoDoom<=0){e.chronoDoom=0;e.frozen=Math.max(e.frozen||0,7);e.vx=0;e.vy=0;ring(e.x,e.y,'#55ffe0',54,'prism');burst(e.x,e.y,'#e0fff9',10,4,'shard');texts.push({x:e.x,y:e.y-e.r-18,text:'TIME STUN!',color:'#55ffe0',life:1});}}
 for(let p of blossomPetals){p.life-=dt;if(p.delay>0){p.delay-=dt;continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.965,dt*60);p.vy=p.vy*Math.pow(.965,dt*60)+(p.grav||0)*dt;p.rot=(p.rot||0)+(p.spin||0)*dt}blossomPetals=blossomPetals.filter(p=>p.life>0);blossomShock=Math.max(0,blossomShock-dt);for(let h of blossomHits)h.life-=dt;blossomHits=blossomHits.filter(h=>h.life>0);
// Blossom passive: Petals Draft trail
if(equippedSkin==='blossom'&&state==='playing'){
 blossomTrailCd-=dt;
 let spd=Math.hypot(blue.vx,blue.vy);
 if(blossomTrailCd<=0&&spd>0.8){blossomTrailCd=.08;for(let i=0;i<2;i++){let a=Math.random()*TAU,rr=Math.random()*blue.r*.6;blossomTrail.push({x:blue.x+Math.cos(a)*rr,y:blue.y+Math.sin(a)*rr,life:2.8,max:2.8,a:Math.random()*TAU,size:3+Math.random()*2.5,vy:8+Math.random()*10,vx:(Math.random()-.5)*16,kind:Math.random()<.5?'petal':'leaf'})}}
}
for(let p of blossomTrail){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=dt*1.5;}
blossomTrail=blossomTrail.filter(p=>p.life>0);
for(let e of enemies){e.blossomSlow=Math.max(0,(e.blossomSlow||0)-dt);if(!(e.blossomSlow>0))e.blossomSlowMul=1;}
if(equippedSkin==='blossom'&&state==='playing'){
 let apex=hasApex('blossom');
 for(let p of blossomTrail){if(p.life<=0)continue;for(let e of enemies){if(e.hp<=0||Math.hypot(e.x-p.x,e.y-p.y)>e.r+12)continue;let mul=apex?.35:.5;e.blossomSlow=Math.max(e.blossomSlow||0,.45);if((e.blossomSlowMul||1)>mul)e.blossomSlowMul=mul;}}
}
 for(let f of projectionFrames){
  f.life-=dt;
  let gone=!f.target||!enemies.includes(f.target);
  let dead=gone||f.target.hp<=0;
  if(f.target&&f.target.hp>0){f.x=f.target.x;f.y=f.target.y;}
  if(f.life<=0||dead)shatterProjectionFrame(f,dead?0:(hasApex('projection')?40:30));
 }
 projectionFrames=projectionFrames.filter(f=>f.life>0);
 for(let fs2 of frameShatters)fs2.life-=dt;frameShatters=frameShatters.filter(fs2=>fs2.life>0);
  for(let c of abyssChains){
   if(c.passive&&(!c.target||c.target.hp<=0)){c.life=0;continue}
   c.life-=dt;
   if(c.target&&c.target.hp>0){
    c.target.vx=0;c.target.vy=0;c.target.frozen=Math.max(c.target.frozen||0,.1);
    if(c.passive){
     // four chains drag the captive: each side yanks it as its lash snaps taut
     c.t=(c.t||0)+dt;let e=c.target,jx=0,jy=0;
     for(let i=0;i<4;i++){let ct=c.t-i*.1,p=clamp(ct/.26,0,1);
      if(p>0&&p<1){let an=c.anchors[i],ax=an.x-c.pinX,ay=an.y-c.pinY,al=Math.hypot(ax,ay)||1,k=Math.sin(p*Math.PI);
       jx+=ax/al*15*k;jy+=ay/al*15*k}}
     e.x+=(c.pinX+jx-e.x)*Math.min(1,dt*14);
     e.y+=(c.pinY+jy-e.y)*Math.min(1,dt*14);
     if(c.t>.5){e.x+=(Math.random()-.5)*1.1;e.y+=(Math.random()-.5)*1.1}
     e.vx=0;e.vy=0;e.attack=null;e.dashWarn=null;
     // abyssal miasma trickles down the chains toward the pin
     if(Math.random()<dt*20){let an=c.anchors[Math.floor(Math.random()*4)],u=Math.random();
      burst(an.x+(e.x-an.x)*u,an.y+(e.y-an.y)*u,Math.random()<.5?'#47d7c6':'#cffff7',1,3,'spark')}
     // the chains constrict: 5 damage per second while pinned
     c.dmgT=(c.dmgT||0)+dt;
     if(c.dmgT>=1){c.dmgT-=1;damage(e,5,e.x,e.y,'ABYSSAL CHAIN','#47d7c6')}
    }
   }
  }
  abyssChains=abyssChains.filter(c=>c.life>0);
   // Abyssal Chain passive (Abyssal) - drag the nearest enemy in place with four chains, stun 5s, 15s CD
   if(equippedSkin==='abyssal'){
    abyssalPassiveTimer-=dt;
    if(abyssalPassiveTimer<=0){
     let activeEnemies=enemies.filter(e=>e.hp>0&&!e.shadowAlly);
     if(activeEnemies.length>0){
      abyssalPassiveTimer=15;
      let target=activeEnemies[0],best=Infinity;
      for(let e of activeEnemies){let d=Math.hypot(e.x-blue.x,e.y-blue.y);if(d<best){best=d;target=e}}
      // pin it where it stands: abyssal gates open on all four sides
      let pinX=target.x,pinY=target.y,rad=Math.max(target.r+70,100);
      target.frozen=Math.max(target.frozen||0,5);
      target.attack=null;target.vx=0;target.vy=0;target.dashWarn=null;
      let anchors=[{x:pinX,y:pinY-rad},{x:pinX+rad,y:pinY},{x:pinX,y:pinY+rad},{x:pinX-rad,y:pinY}];
      abyssChains.push({target,life:5,max:5,passive:true,pinX,pinY,t:0,anchors});
      // gates flare open + chain cast VFX (player -> target)
      for(let an of anchors){
       ring(an.x,an.y,'#47d7c6',54,'void');ring(an.x,an.y,'#0d7f8f',32,'prism');
       burst(an.x,an.y,'#47d7c6',14,5,'shard');burst(an.x,an.y,'#0d7f8f',10,4,'void');
       burst(an.x,an.y,'#cffff7',6,3,'spark');
      }
      let dx=target.x-blue.x,dy=target.y-blue.y,dist=Math.hypot(dx,dy)||1,steps=Math.max(6,Math.floor(dist/28));
      for(let i=0;i<=steps;i++){let u=i/steps,px=blue.x+dx*u,py=blue.y+dy*u;burst(px,py,i%2?'#47d7c6':'#0d7f8f',2,2.2,'shard')}
      // target lock VFX
      texts.push({x:target.x,y:target.y-target.r-34,text:'ABYSSAL CHAINS!',color:'#8ff7ef',life:1.4,font:'bold 12px Segoe UI'});
      ring(target.x,target.y,'#47d7c6',target.r+46,'prism');
      ring(target.x,target.y,'#0d7f8f',target.r+28,'void');
      burst(target.x,target.y,'#47d7c6',20,6,'void');
      burst(target.x,target.y,'#0d7f8f',18,5,'shard');
      burst(target.x,target.y,'#cffff7',10,4,'spark');
      shake=Math.max(shake,6);
      sfxNoise(.24,.2,60);
     }
    }
   }
  // Abyssal Swarm: a portal opens at your position; fish pour out of it in staggered waves
  if(abyssPortal){abyssPortal.t+=dt;abyssPortal.life-=dt;if(abyssPortal.life<=0)abyssPortal=null}
  for(let m of abyssMarks)m.life-=dt;
  abyssMarks=abyssMarks.filter(m=>m.life>0&&m.target&&m.target.hp>0&&!m.target.shadowAlly);
  // Abyssal Serpent: hauls itself out of the portal, spears the chained prey, then crushes the nearest bystander
  if(abyssSerpent){
   let s=abyssSerpent,tg=s.target;s.t+=dt;
   if(!(tg&&tg.hp>0&&!tg.shadowAlly)&&!s.pierced)s.target=null;
   if(!(s.victim&&s.victim.hp>0&&!s.victim.shadowAlly))s.victim=null;
   if(!s.hit){
    let dest=s.pierced?(s.victim||s.target):s.target;
    if(dest){
     let dx=dest.x-s.x,dy=dest.y-s.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
     let speed=s.t<1?60:490,wig=Math.sin(s.t*6.5+s.seed)*(s.t<1?.5:.16);
     s.dir=Math.atan2(uy,ux);
     if(!s.locked&&s.t>=1&&tg){
      s.locked=true;
      ring(tg.x,tg.y,'#47d7c6',tg.r+76,'prism');ring(tg.x,tg.y,'#0d7f8f',tg.r+44,'void');
      burst(tg.x,tg.y,'#cffff7',16,5,'spark');burst(tg.x,tg.y,'#0d7f8f',12,4,'void');
      texts.push({x:tg.x,y:tg.y-tg.r-40,text:'SERPENT LOCK',color:'#8ff7ef',life:.9,font:'bold 11px Segoe UI'});
      shake=Math.max(shake,9);sfxNoise(.3,.25,70);
     }
     // spear straight through the chained captive
     if(!s.pierced&&tg&&s.t>=1.2&&d<tg.r+30){
      s.pierced=true;
      let full=!s.victim;
      damage(tg,full?70:20,tg.x,tg.y,full?'ABYSSAL SERPENT':'SERPENT PIERCE','#47d7c6');
      tg.frozen=Math.max(tg.frozen||0,1.6);tg.attack=null;tg.dashWarn=null;
      ring(tg.x,tg.y,'#8ff7ef',tg.r+96,'prism');ring(tg.x,tg.y,'#0d7f8f',tg.r+54,'void');
      burst(tg.x,tg.y,'#cffff7',28,9,'spark');burst(tg.x,tg.y,'#0d7f8f',20,7,'void');burst(tg.x,tg.y,'#47d7c6',14,5,'shard');
      texts.push({x:tg.x,y:tg.y-tg.r-40,text:full?'ABYSSAL SERPENT':'PIERCED',color:'#8ff7ef',life:.9,font:'bold 12px Segoe UI'});
      shake=Math.max(shake,full?24:13);sfxNoise(full?.5:.3,full?.4:.3,full?45:60);
      if(full){s.hit=true;s.impactT=0}
     }
     // then come down on the bystander beside the chained enemy
     if(!s.hit&&s.pierced&&s.victim&&s.t>=1.35){
      let vt=s.victim,dv=Math.hypot(vt.x-s.x,vt.y-s.y);
      if(dv<vt.r+34){
       s.hit=true;s.impactT=0;
       damage(vt,70,vt.x,vt.y,'ABYSSAL SERPENT','#47d7c6');
       vt.frozen=Math.max(vt.frozen||0,1.6);vt.attack=null;vt.dashWarn=null;
       ring(vt.x,vt.y,'#cffff7',230,'prism');ring(vt.x,vt.y,'#0d7f8f',150,'void');ring(vt.x,vt.y,'#47d7c6',300,'prism');
       burst(vt.x,vt.y,'#cffff7',40,11,'spark');burst(vt.x,vt.y,'#47d7c6',30,9,'void');burst(vt.x,vt.y,'#0d7f8f',26,8,'shard');
       texts.push({x:vt.x,y:vt.y-vt.r-40,text:'70',color:'#8ff7ef',life:.9,font:'bold 20px Segoe UI'});
       shake=Math.max(shake,28);sfxNoise(.6,.45,40);
      }
     }
     if(!s.hit){
      let crawl=!s.pierced;
      if(crawl){
       let brace=s.t>=1&&s.t<1.22,hold=s.t<1&&tg&&d<tg.r+50;
       if(!brace&&!hold){
        let sp=Math.min(speed*dt,Math.max(0,d-(dest.r+20))),ca=Math.cos(wig),sa=Math.sin(wig);
        s.x+=(ux*ca-uy*sa)*sp;s.y+=(ux*sa+uy*ca)*sp;
       }
      }else{
       let sp=Math.min(speed*dt,Math.max(0,d-(dest.r+18)));
       s.x+=ux*sp;s.y+=uy*sp;
      }
     }
    }
   }
   if(s.trail){
    if(!s.trail.length)s.trail.push({x:s.x,y:s.y});
    let tx=s.trail[0].x,ty=s.trail[0].y,dd=Math.hypot(s.x-tx,s.y-ty);
    if(dd>6){
     let n=Math.min(12,Math.max(1,Math.round(dd/6)));
     for(let k=1;k<=n;k++)s.trail.unshift({x:tx+(s.x-tx)*k/n,y:ty+(s.y-ty)*k/n});
    }
    while(s.trail.length>70)s.trail.pop();
   }
   // miasma and bubbles shed by the crawling body
   if(!s.hit&&s.trail.length>1&&Math.random()<dt*(s.t<1?26:70)){
    let q=s.trail[1+Math.floor(Math.random()*(s.trail.length-1))];
    burst(q.x+(Math.random()-.5)*20,q.y+(Math.random()-.5)*20,Math.random()<.3?'#cffff7':'#0d7f8f',1,1.5,'spark');
   }
   if(s.hit)s.impactT=(s.impactT||0)+dt;
   if((s.hit&&s.impactT>.9)||s.t>5||((!s.target&&!s.victim)&&s.t>2.2))abyssSerpent=null;
  }
  if(abyssSwarmCast){
   let sc=abyssSwarmCast;sc.t-=dt;sc.targets=sc.targets.filter(t=>t&&t.hp>0&&!t.shadowAlly);
   while(sc.left>0&&sc.t<=0&&sc.targets.length){
    sc.left--;sc.t+=sc.interval;
    let tg=sc.targets[Math.floor(Math.random()*sc.targets.length)],a=Math.random()*TAU,r0=6+Math.random()*20;
    let px=abyssPortal?abyssPortal.x:blue.x,py=abyssPortal?abyssPortal.y:blue.y,ox=px+Math.cos(a)*r0,oy=py+Math.sin(a)*r0;
    abyssSwarmFish.push({x:ox,y:oy,target:tg,life:4,max:4,size:11+Math.random()*5,seed:Math.random()*10,dir:Math.atan2(tg.y-oy,tg.x-ox),age:0});
    burst(ox,oy,'#47d7c6',2,2,'spark');
   }
   if(sc.left<=0||!sc.targets.length)abyssSwarmCast=null;
  }
  for(let f of abyssSwarmFish){
   f.life-=dt;f.age=(f.age||0)+dt;
   if(!(f.target&&f.target.hp>0&&!f.target.shadowAlly)){let alive=enemies.filter(e=>e.hp>0&&!e.shadowAlly);if(alive.length)f.target=alive[Math.floor(Math.random()*alive.length)];else f.life=0}
   if(f.life>0&&f.target){
    let dx=f.target.x-f.x,dy=f.target.y-f.y,d=Math.hypot(dx,dy)||1,sp=520*dt;
    f.dir=Math.atan2(dy,dx);
    f.x+=dx/d*sp+Math.cos(elapsed*7+f.seed)*.9;
    f.y+=dy/d*sp+Math.sin(elapsed*7+f.seed)*.9;
    if(d<f.target.r+12){damage(f.target,10,f.target.x,f.target.y,'ABYSSAL FISH','#47d7c6');ring(f.target.x,f.target.y,'#47d7c6',44,'void');burst(f.target.x,f.target.y,'#cffff7',6,3,'spark');f.life=0}
   }
  }
  abyssSwarmFish=abyssSwarmFish.filter(f=>f.life>0);
 if(graveRequiemCast){graveRequiemCast.t-=dt;while(graveRequiemCast.t<=0&&graveRequiemCast.left>0){graveRequiemCast.t+=graveRequiemCast.interval;graveRequiemCast.left--;spawnOneGraveRequiemNote()}if(graveRequiemCast.left<=0)graveRequiemCast=null;}
 if(graveDomain){graveDomain.t=(graveDomain.t||0)+dt;graveDomain.life-=dt;graveDomain.spawnT-=dt;graveDomain.beatT=(graveDomain.beatT===undefined?1.25:graveDomain.beatT)-dt;if(graveDomain.beatT<=0){graveDomain.beatT+=1.25;sfx('lastBeat')}graveDomain.lashT=(graveDomain.lashT===undefined?2.4:graveDomain.lashT)-dt;if(graveDomain.lashT<=0){graveDomain.lashT+=2.6;sfx('lastLash')}if(graveDomain.life>0&&graveDomain.spawnT<=0){graveDomain.spawnT+=graveDomain.interval;spawnGraveDomainNote()}if(graveDomain.life<=0){for(let n of graveNotes)if(n.domain)n.life=Math.min(n.life,.25);graveDomain=null;sfx('lastEnd');setMusic(ecl.dom?'eclipse':shadowDomains.length?'shadow':'battle');ring(blue.x,blue.y,'#ff1a3d',W*.26,'void');burst(blue.x,blue.y,'#ff5f87',8,3,'spark');toast('THE LAST PIECE ENDS')}}
 let marked=graveNotes.length?graveMarks.find(m=>m.target&&m.target.hp>0&&!m.target.shadowAlly):null,markedTarget=marked?marked.target:null,pool=markedTarget||!graveNotes.length?[]:enemies.filter(e=>e.hp>0&&!e.shadowAlly);
 for(let n of graveNotes){n.life-=dt;n.t=(n.t||0)+dt;if(markedTarget){n.target=markedTarget;}else if(!(n.target&&n.target.hp>0&&!n.target.shadowAlly)){n.target=pool.length?pool[Math.floor(Math.random()*pool.length)]:null}if(n.target){let dx=n.target.x-n.x,dy=n.target.y-n.y,d=Math.hypot(dx,dy)||1,sp=n.speed||11,nx=-dy/d,ny=dx/d,wave=Math.sin(n.t*(n.waveRate||10)+(n.seed||0))*(n.waveAmp||3.5);n.x+=dx/d*sp+nx*wave;n.y+=dy/d*sp+ny*wave;n.vx=dx/d*sp;n.vy=dy/d*sp;if(d<18){damage(n.target,n.dmg||12,n.target.x,n.target.y,'SONGNOTE','#ff5f87');if(particles.length<220)particles.push({x:n.target.x,y:n.target.y,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,life:.25,max:.25,size:3,color:'#ff5f87',shape:'spark'});n.life=0}}}graveNotes=graveNotes.filter(n=>n.life>0);
 if(equippedSkin==='gravebeat'){
  gravePulseCd=Math.max(0,gravePulseCd-dt);
  graveHeartCd-=dt;
  if(graveHeartCd<=0){
   graveHeartCd=20;
   let pool=enemies.filter(e=>e.hp>0&&!e.shadowAlly);
   if(pool.length){let m=pool[Math.floor(Math.random()*pool.length)];graveMarks=[{target:m,life:5,max:5,seed:Math.random()*10}];burst(m.x,m.y,'#ff5f87',10,3,'spark');texts.push({x:m.x,y:m.y-m.r-24,text:'HEARTBEAT',color:'#ff8ea0',life:.8,font:'bold 11px Segoe UI'});}}
 }
 for(let m of graveMarks)m.life-=dt;
 graveMarks=graveMarks.filter(m=>m.life>0&&m.target&&m.target.hp>0&&!m.target.shadowAlly);
 for(let l of lightningStrikes)l.life-=dt*chronoMul();lightningStrikes=lightningStrikes.filter(l=>l.life>0);
 if(equippedSkin==='thunder')thunderFx(dt);
 if(equippedSkin==='thunder'){thunderTimer-=dt*(hasApex('thunder')?10/8:1);if(thunderTimer<=0){let targets=enemies.filter(e=>e.hp>0);if(targets.length){let victim=targets[Math.floor(Math.random()*targets.length)];lightningStrikes.push({kind:'strike',x:victim.x,y:victim.y,life:2.6,max:2.6,radius:130,hit:false,seed:Math.random()*100});ring(victim.x,victim.y,'#ffe45c',120,'void');ring(victim.x,victim.y,'#ffffff',70,'void');ring(victim.x,victim.y,'#806bff',160,'prism');burst(victim.x,victim.y,'#ffe45c',36,9,'spark');burst(victim.x,victim.y,'#ffffff',24,12,'spark');burst(victim.x,victim.y,'#806bff',18,8,'spark');shake=Math.max(shake,22);for(let e of targets){if(Math.hypot(e.x-victim.x,e.y-victim.y)<=130){damage(e,hasApex('thunder')?18:14,e.x,e.y,'CALL OF THUNDER','#ffe45c');e.shock=1.1}}}thunderTimer=10}}
 slashes.forEach(x=>x.life-=dt);slashes=slashes.filter(x=>x.life>0);
 particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vx*=.96;p.vy*=.96;p.life-=dt});particles=particles.filter(p=>p.life>0);
 skinImpacts.forEach(f=>f.life-=dt);skinImpacts=skinImpacts.filter(f=>f.life>0);
 weaponFlashes.forEach(f=>f.life-=dt);weaponFlashes=weaponFlashes.filter(f=>f.life>0);
 texts.forEach(t=>{t.y-=28*dt;t.life-=dt});texts=texts.filter(t=>t.life>0);
 rings.forEach(r=>{r.r+=(r.max-r.r)*dt*8;r.life-=dt});rings=rings.filter(r=>r.life>0);
 shake=Math.max(0,shake-dt*30);
 if(gameMode==='infinite'&&infiniteIntermission>0){infiniteIntermission=Math.max(0,infiniteIntermission-dt);if(infiniteIntermission<=0){infiniteWave++;spawnInfiniteWave();updateHud();return}}
 if(isWaveTrial(stage)&&gameMode==='campaign'&&!trial2CardPending&&trial2Intermission>0){trial2Intermission=Math.max(0,trial2Intermission-dt);if(trial2Intermission<=0){spawnTrial2WaveNow(stage);return}}
 updateHud()}
function hazardTape(x,y,w,h,off,alpha){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.globalAlpha=alpha;ctx.fillStyle='#ffcf33';ctx.fillRect(x,y,w,h);ctx.fillStyle='#14060b';let sp=h*1.6;for(let i=-2;i<w/sp+3;i++){let sx=x+i*sp+(off%sp);ctx.beginPath();ctx.moveTo(sx,y+h);ctx.lineTo(sx+sp*.5,y+h);ctx.lineTo(sx+sp*.5+h,y);ctx.lineTo(sx+h,y);ctx.closePath();ctx.fill()}ctx.restore()}
function drawFrostArena(){let t=elapsed,sx=W/1280;
 ctx.fillStyle='#071a2a';ctx.fillRect(0,0,W,H);
 let g=ctx.createRadialGradient(W*.5,H*.48,50,W*.5,H*.5,Math.max(W,H)*.52);g.addColorStop(0,'#245c78');g.addColorStop(.55,'#123453');g.addColorStop(1,'#071424');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.globalAlpha=.18;ctx.strokeStyle='#8cecff';ctx.lineWidth=1;for(let i=-9;i<=9;i++){ctx.beginPath();ctx.moveTo(i*60*sx,0);ctx.lineTo(i*60*sx,H);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*40*sx);ctx.lineTo(W,i*40*sx);ctx.stroke();}ctx.restore();
 // frost patches on the stage floor
 let patchN=fxCount(12,4);for(let i=0;i<patchN;i++){let x=(i*83.7+Math.sin(i*4.3)*20)%W,y=(i*47.3+Math.cos(i*2.1)*18)%H;ctx.save();ctx.globalAlpha=.12;ctx.fillStyle='#e5fbff';ctx.beginPath();ctx.arc(x,y,18+(i%4)*9,0,TAU);ctx.fill();ctx.restore();}
 // snow + ice drifting through the stage background
 let snowN=fxCount(24,12);for(let i=0;i<snowN;i++){let x=((i*97.3+Math.sin(t*.72+i)*14)%(W+50))-25;let y=((t*(24+(i%4)*5)+i*79.1)%(H+55))-30;drawSnowflake(x,y,3.2+(i%3)*1.4,t*1.3+i,.62,i%4?'#e5fbff':'#ffffff');}
 let iceN=fxCount(12,4);for(let i=0;i<iceN;i++){let x=((i*61.7+Math.sin(t*.5+i*1.3)*18)%(W+70))-35;let y=((t*(34+(i%3)*4)+i*47.3)%(H+50))-25;drawIceShard(x,y,4.5+(i%3)*2.4,i*.87+t*.42,.46,'#8cecff','#ffffff');}
 ctx.save();ctx.globalAlpha=.45;ctx.strokeStyle='#8cecff';ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor='#8cecff';ctx.strokeRect(26,26,W-52,H-52);ctx.globalAlpha=.18;ctx.lineWidth=8;ctx.strokeRect(31,31,W-62,H-62);ctx.restore();ctx.globalAlpha=1;
 ctx.fillStyle='#baf6ff';ctx.font='10px Segoe UI';ctx.textAlign='left';ctx.fillText('FROSTBITE  /  ABSOLUTE ZERO',48,54);ctx.textAlign='right';ctx.fillText('FROZEN SIMULATION  •  ICE + FROST',W-48,54);ctx.textAlign='left';}
function drawArena(){if(frostScreenT>0&&equippedSkin==='frost'&&state!=='menu'&&state!=='stages'){drawFrostArena();return}let boss=stage===10&&state!=='menu'&&state!=='stages',four=stage>30&&state!=='menu'&&state!=='stages',th=stage>20&&stage<=30&&state!=='menu'&&state!=='stages',two=stage>10&&state!=='menu'&&state!=='stages',bossAny=(stage===10||stage===20||stage===30||stage===40)&&state!=='menu'&&state!=='stages',sx=W/1280,t=elapsed;
ctx.fillStyle=boss?'#0b0308':four?'#04130a':th?'#150707':two?'#0d0819':'#071020';ctx.fillRect(0,0,W,H);
let g=ctx.createRadialGradient(W/2,H/2,50,W/2,H/2,Math.max(W,H)*.485);g.addColorStop(0,boss?'#2e0b1b':four?'#123d24':th?'#4d1a22':two?'#2a1650':'#102541');g.addColorStop(1,boss?'#0a0207':four?'#020a05':th?'#0f0408':two?'#090514':'#050b17');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
for(let s of stars){let tw=.6+Math.sin(t*1.8+s.p)*.3;ctx.globalAlpha=s.a*tw;ctx.fillStyle=boss?'#ffb3c2':four?'#b8ffd0':th?'#ffc9a8':two?'#d9c4ff':'#9eeaff';ctx.fillRect(s.x,s.y,s.r,s.r)}ctx.globalAlpha=1;
ctx.save();ctx.translate(W/2,H/2);ctx.strokeStyle=boss?'#a02a50':four?'#2e8a52':th?'#c0452e':two?'#7a55c8':'#2b7890';ctx.globalAlpha=.16;ctx.lineWidth=1;for(let i=-9;i<=9;i++){ctx.beginPath();ctx.moveTo(i*60*sx,-H/2);ctx.lineTo(i*60*sx,H/2);ctx.stroke();ctx.beginPath();ctx.moveTo(-W/2,i*40*sx);ctx.lineTo(W/2,i*40*sx);ctx.stroke()}ctx.restore();
ctx.strokeStyle=boss?'#ff3d6e':four?'#49d67a':th?'#ff6a3d':two?'#b98bff':'#35cde8';ctx.globalAlpha=.42;ctx.lineWidth=2;ctx.strokeRect(26,26,W-52,H-52);ctx.globalAlpha=.14;ctx.lineWidth=8;ctx.strokeRect(31,31,W-62,H-62);ctx.globalAlpha=1;
for(let i=0;i<4;i++){let r=(130+i*78)*sx+Math.sin(t*.8+i)*4;ctx.beginPath();ctx.ellipse(W/2,H/2,r,r*.52,0,0,Math.PI*2);ctx.strokeStyle=boss?(i%2?'#ffb3c2':'#ff416e'):(i%2?'#ff416e':four?'#63f28f':th?'#ff3d8e':two?'#9b6bff':'#20bce6');ctx.globalAlpha=.07;ctx.lineWidth=2;ctx.stroke()}ctx.globalAlpha=1;
if(boss){
 let vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.62);vg.addColorStop(0,'rgba(255,0,60,0)');vg.addColorStop(1,'rgba(255,23,79,'+(.17+.07*Math.sin(t*2.4))+')');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(W/2,H/2);ctx.lineWidth=2.5;ctx.strokeStyle='#ff4d75';ctx.shadowBlur=14;ctx.shadowColor='#ff174f';
 ctx.globalAlpha=.2+.06*Math.sin(t*3);ctx.beginPath();ctx.arc(0,0,330*sx,0,TAU);ctx.stroke();ctx.globalAlpha=.14;ctx.beginPath();ctx.arc(0,0,300*sx,0,TAU);ctx.stroke();
 ctx.rotate(t*.12);ctx.globalAlpha=.2;ctx.beginPath();for(let i=0;i<5;i++){let a=i*3*TAU/8,x=Math.cos(a)*300*sx,y=Math.sin(a)*300*sx;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.stroke();
 ctx.rotate(-t*.24);ctx.globalAlpha=.3;for(let i=0;i<24;i++){let a=i*TAU/24,r1=330*sx,r2=r1+(i%3?8:18)*sx;ctx.beginPath();ctx.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);ctx.stroke()}
 ctx.restore();
 hazardTape(10,8,W-20,12,t*30,.38);hazardTape(10,H-20,W-20,12,t*30+17,.38)}
ctx.fillStyle=boss?'#ff7d98':four?'#7ed9a0':th?'#e0967a':two?'#b79ae8':'#76a9c8';ctx.font='10px Segoe UI';ctx.textAlign='left';ctx.fillText(boss?'SECTOR 13  /  BOSS ARENA':four?'SECTOR 41  /  HEART OF GREEN':th?'SECTOR 31  /  THE RIFT':two?'SECTOR 21  /  OUTER FRONTIER':'SECTOR 07  /  ORBITAL COMBAT DECK',48,54);ctx.textAlign='right';ctx.fillText(bossAny?'BOSS ENCOUNTER  •  1v'+Math.max(1,enemies.length):stage===0&&state!=='menu'&&state!=='stages'?'TRAINING MODE  •  NO REWARDS':'LIVE SIMULATION  •  1v'+Math.max(1,enemies.length),W-48,54);ctx.textAlign='left'}
/* ===== COMBAT ALERTS · enemy tags, attack warnings, skill-ready pop-ups ===== */
let notes=[],rdPrev=null;
const readyNames={verdant:'SELF HEAL',void:'BLACKHOLE',frost:'ABSOLUTE ZERO',toxic:'TOXIC CLOUD',thunder:'THUNDER FLASH',inferno:'FLAME TRAIL',prism:'NOVA GUARDIANS',chrono:'TIME DOMAIN',blossom:'BLOOMING BLOSSOM',rust:'MAGNETIC FIELD',projection:'PROJECTION RUSH',abyssal:'ABYSSAL SWARM',gravebeat:'THE LAST PIECE',solar:'METEOR STRIKE'};
const noteWeapon={saber:'IMPULSING SLASH',laser:'LASER BEAM',trap:'HOMING TRAP',disc:'SCATTERING DISCS',hammer:'RAMPAGING SMASH',razor:'FLASHY CUT',insectkatana:'BEE STING: TRUE FLUTTER'};
function enemyWarn(e){let a=e.attack;if(a&&a.phase!=='lunge')return 1-clamp(a.t/a.wind,0,1);if(e.dashWarn)return 1-clamp(e.dashWarn.t/e.dashWarn.wind,0,1);return null}
function drawEnemyTag(e){let name=e.iceDemon?'ICE DEMON':e.type?FOES[e.type].name:stage===0?'DUMMY':'RED',pct=clamp(e.hp/e.max,0,1),k=enemyWarn(e),t=elapsed,x=e.x,y=e.type==='master'?Math.max(e.y-e.r-24,70):e.y-e.r-24,bw=e.type==='master'?170:66,hw=bw/2;
 ctx.save();ctx.textAlign='center';ctx.lineJoin='round';
 if(k!==null){
  ctx.save();ctx.strokeStyle=e.shadowAlly?'#a855f7':'#ff4d75';ctx.shadowBlur=16;ctx.shadowColor=e.shadowAlly?'#7c3aed':'#ff174f';ctx.lineWidth=2.5;ctx.globalAlpha=.3+.6*k;ctx.beginPath();ctx.arc(e.x,e.y,e.r+8+34*(1-k),0,6.3);ctx.stroke();
  if(e.dashWarn){let a=Math.atan2(blue.y-e.y,blue.x-e.x),c=Math.cos(a),s=Math.sin(a);ctx.globalAlpha=.25+.45*k;ctx.lineWidth=4;ctx.setLineDash([16,10]);ctx.beginPath();ctx.moveTo(e.x+c*(e.r+10),e.y+s*(e.r+10));ctx.lineTo(e.x+c*300,e.y+s*300);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(e.x+c*282-s*16,e.y+s*282+c*16);ctx.lineTo(e.x+c*306,e.y+s*306);ctx.lineTo(e.x+c*282+s*16,e.y+s*282-c*16);ctx.stroke()}
  ctx.restore();
  let sc=.75+.35*k+.08*Math.sin(t*34),ix=x+Math.sin(t*50)*1.2*k,iy=y-38;ctx.save();ctx.translate(ix,iy);ctx.scale(sc,sc);ctx.shadowBlur=18;ctx.shadowColor=e.shadowAlly?'#7c3aed':'#ff174f';ctx.fillStyle=e.shadowAlly?'#1e1033':'#2b0d18';ctx.strokeStyle=k>.65?'#ffffff':(e.shadowAlly?'#a855f7':'#ff4d75');ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(13,10);ctx.lineTo(-13,10);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#ffffff';ctx.font='bold 15px Segoe UI';ctx.fillText('!',0,8);ctx.restore()}
 ctx.font='bold 11px Segoe UI';ctx.shadowBlur=8;ctx.shadowColor='#ff174f';ctx.fillStyle='#ffd0da';ctx.fillText(name,x,y-7);
 ctx.shadowBlur=0;ctx.fillStyle='#35101d';ctx.fillRect(x-hw,y-3,bw,6);
 ctx.shadowBlur=8;ctx.shadowColor=e.frozen>0?'#8cecff':'#ff174f';ctx.fillStyle=e.hitFlash>0?'#ffffff':e.frozen>0?'#8cecff':pct<.3?'#ff2d55':'#ff4d75';ctx.fillRect(x-hw,y-3,bw*pct,6);
 ctx.shadowBlur=0;ctx.strokeStyle='#ff4d7566';ctx.lineWidth=1;ctx.strokeRect(x-hw-.5,y-3.5,bw+1,7);
 ctx.textAlign='left';ctx.font='bold 9px Segoe UI';ctx.fillStyle='#ffb3c2';ctx.fillText(Math.ceil(e.hp),x+hw+4,y+4);
  // Chrono time-stop doom timer (visible countdown above enemy)
  if(e.chronoDoom>0){let cd=e.chronoDoom,ty=y-28;ctx.save();ctx.textAlign='center';ctx.globalAlpha=.95;ctx.strokeStyle='#55ffe0';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,ty,11,-Math.PI/2,-Math.PI/2+TAU*(cd/10));ctx.stroke();ctx.globalAlpha=.25;ctx.strokeStyle='#55ffe0';ctx.beginPath();ctx.arc(x,ty,11,0,TAU);ctx.stroke();drawClockTicks(x,ty,11,8,.55,'#e0fff9',2);ctx.globalAlpha=1;ctx.fillStyle='#e0fff9';ctx.font='bold 9px Segoe UI';ctx.shadowBlur=8;ctx.shadowColor='#55ffe0';ctx.fillText(Math.ceil(cd),x,ty+3);ctx.restore();}
  ctx.restore()}
function snapReady(){return{skill:equippedWeapon!=='basic'&&skillCd<=0,power:!!readyNames[equippedSkin]&&skinAbilityCd<=0,frost:equippedSkin==='frost'&&freezeReady<=0,toxic:equippedSkin==='toxic'&&poisonReady<=0,chrono:equippedSkin==='chrono'&&chronoBarrier>0,thunder:equippedSkin==='thunder'&&thunderTimer<=1.5,frame:equippedSkin==='projection'&&projectionFrameCd<=0&&!projectionRush}}
function readyNote(key){let T={skill:['K',(noteWeapon[equippedWeapon]||'')+' READY'],power:['Q',(readyNames[equippedSkin]||'')+' READY'],frost:['◆','FREEZING TOUCH READY'],toxic:['◆','TOXICITY READY'],chrono:['◆','TIME BARRIER UP'],thunder:['◆','THUNDER STRIKE INCOMING'],frame:['◆','ART OF PROJECTION READY']}[key];
 if(!T||notes.some(n=>n.text===T[1]))return;notes.push({key:T[0],text:T[1],life:1.9,max:1.9});if(notes.length>3)notes.shift();let sk=currentSkin();ring(blue.x,blue.y,sk.glow,66,skinRingStyle());burst(blue.x,blue.y-blue.r,sk.accent,8,4,skinShape())}
function drawReadyNotes(){if(!notes.length)return;let sk=currentSkin(),acc=equippedSkin==='prism'?'hsl('+((elapsed*90)%360|0)+',100%,80%)':sk.accent;
 ctx.save();ctx.textAlign='left';ctx.font='bold 11px Segoe UI';ctx.lineJoin='round';
 for(let i=0;i<notes.length;i++){let n=notes[i],age=n.max-n.life,pop=clamp(age/.15,0,1),fade=clamp(n.life/.4,0,1),idx=notes.length-1-i,w=ctx.measureText(n.text).width+46,h=22,
  x=clamp(blue.x,w/2+6,W-w/2-6),y=Math.max(20,blue.y-blue.r-50-idx*27-Math.min(age*16,10));
  ctx.save();ctx.translate(x,y);ctx.scale(.7+.3*pop,.7+.3*pop);ctx.globalAlpha=fade;
  ctx.shadowBlur=16;ctx.shadowColor=sk.glow;ctx.fillStyle='#07182bdd';ctx.strokeStyle=sk.glow;ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(-w/2+h/2,-h/2);ctx.lineTo(w/2-h/2,-h/2);ctx.arc(w/2-h/2,0,h/2,-1.5708,1.5708);ctx.lineTo(-w/2+h/2,h/2);ctx.arc(-w/2+h/2,0,h/2,1.5708,4.7124);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle=sk.color;ctx.beginPath();ctx.arc(-w/2+h/2+1,0,8,0,6.3);ctx.fill();ctx.fillStyle='#07182b';ctx.textAlign='center';ctx.font='bold 10px Segoe UI';ctx.fillText(n.key,-w/2+h/2+1,3.6);
  ctx.textAlign='left';ctx.font='bold 11px Segoe UI';ctx.shadowBlur=8;ctx.fillStyle=acc;ctx.fillText(n.text,-w/2+h+6,4);ctx.restore()}
 ctx.restore()}
{const _u2=update;update=function(dt){
 for(let e of enemies){let d=e.dashWarn;if(!d)continue;if(e.hp<=0||e.frozen>0||timeStopActive>0){e.dashWarn=null;continue}d.t-=dt*(projectionRush?0.2:1)*(ihQ&&ihQ.slow?0.8:1);e.vx*=.8;e.vy*=.8;if(d.t<=0){e.dashWarn=null;dash(e,{x:blue.x-e.x,y:blue.y-e.y})}}
 _u2(dt);
 let sn=snapReady();if(!rdPrev||elapsed<=dt*1.5){rdPrev=sn;notes=[]}else{for(let k in sn)if(sn[k]&&!rdPrev[k])readyNote(k);rdPrev=sn}
 for(let n of notes)n.life-=dt;notes=notes.filter(n=>n.life>0)}}
/* ===== WEAPON UI · held weapons on the player's ball, tinted by the equipped skin ===== */
let wAim=0,wFire=0,wSkill=0,wAmb=0;
const wMotif={default:'dia',plasma:'dia',verdant:'leaf',toxic:'leaf',frost:'hex',prism:'hex',chrono:'gear',void:'orb',inferno:'sun',solar:'sun',thunder:'orb',blossom:'leaf'};
function wTip(len){let r=blue.r+(len||32);return{x:blue.x+Math.cos(wAim)*r,y:blue.y+Math.sin(wAim)*r}}
function wShape(k,s,c,a,g){ctx.save();ctx.shadowBlur=14;ctx.shadowColor=g;ctx.fillStyle=c;ctx.strokeStyle=a;ctx.lineWidth=1.6;ctx.beginPath();
 if(k==='dia'){ctx.moveTo(0,-s);ctx.lineTo(s,0);ctx.lineTo(0,s);ctx.lineTo(-s,0);ctx.closePath()}
 else if(k==='hex'){for(let i=0;i<6;i++){let q=i*Math.PI/3;ctx[i?'lineTo':'moveTo'](Math.cos(q)*s,Math.sin(q)*s)}ctx.closePath()}
 else if(k==='leaf'){ctx.ellipse(0,0,s*1.4,s*.6,0,0,Math.PI*2)}
 else if(k==='sun'){for(let i=0;i<8;i++){let q=i*Math.PI/4,r=i%2?s*.55:s*1.3;ctx[i?'lineTo':'moveTo'](Math.cos(q)*r,Math.sin(q)*r)}ctx.closePath()}
 else if(k==='gear'){for(let i=0;i<12;i++){let q=i*Math.PI/6,r=i%2?s*.8:s*1.15;ctx[i?'lineTo':'moveTo'](Math.cos(q)*r,Math.sin(q)*r)}ctx.closePath()}
 else{ctx.arc(0,0,s*.8,0,Math.PI*2)}
 ctx.globalAlpha*=.5;ctx.fill();ctx.globalAlpha*=2;ctx.stroke();ctx.restore()}
function drawWeaponUI(b){let w=equippedWeapon;if(w==='basic')return;if(equippedSkin==='projection')return;if(w==='razor'){drawMonoRazorsUI(b);return}if(w==='disc'){drawNewWeaponUI(b);return}
  if(w==='hammer'){drawNewWeaponUI(b);return}
  if(w==='sunaxe'){drawSunAxeUI(b);return}
 let sk=currentSkin(),id=equippedSkin,R=b.r,t=elapsed,col=sk.color,glow=sk.glow,k=wMotif[id]||'dia',
 acc=id==='prism'?'hsl('+((t*90)%360|0)+',100%,78%)':sk.accent,ready=weaponCd<=0,boost=Math.max(wFire,wSkill);
 ctx.save();ctx.translate(b.x,b.y);ctx.lineCap='round';ctx.lineJoin='round';
 /* cooldown arc in front of the ball */
 if(w!=='trap'){let fr=clamp(1-weaponCd/2,0,1);ctx.save();ctx.rotate(wAim);ctx.lineWidth=3;ctx.shadowBlur=0;ctx.strokeStyle=glow;ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(0,0,R+29,-.6,.6);ctx.stroke();ctx.globalAlpha=ready?.55+.3*Math.sin(t*8):.9;ctx.strokeStyle=acc;ctx.shadowBlur=12;ctx.shadowColor=glow;ctx.beginPath();ctx.arc(0,0,R+29,-.6,-.6+1.2*fr);ctx.stroke();ctx.restore()}
 ctx.globalAlpha=ready?1:.78;
 if(w==='saber'){
  let sw=wFire>0?Math.sin((1-wFire)*Math.PI):0,L=46+14*boost,x0=R+13;
  ctx.rotate(wAim+.7-1.5*sw+Math.sin(t*2)*.04);
  ctx.shadowBlur=10;ctx.shadowColor=glow;ctx.fillStyle='#0d2238';ctx.strokeStyle=acc;ctx.lineWidth=2;
  ctx.beginPath();ctx.rect(R-3,-3,15,6);ctx.fill();ctx.stroke();
  ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(R+12,-8);ctx.lineTo(R+12,8);ctx.stroke();
  ctx.shadowBlur=24+16*boost;ctx.shadowColor=glow;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x0,-4.5);ctx.lineTo(x0+L*.86,-3);ctx.lineTo(x0+L,0);ctx.lineTo(x0+L*.86,3);ctx.lineTo(x0,4.5);ctx.closePath();ctx.fill();
  ctx.shadowBlur=8;ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x0,0);ctx.lineTo(x0+L*.94,0);ctx.stroke();
  ctx.strokeStyle=acc;ctx.lineWidth=1.6;
  if(id==='thunder'){ctx.beginPath();ctx.moveTo(x0,0);for(let i=1;i<=7;i++)ctx.lineTo(x0+L*i/7.5,(i%2?-1:1)*5.5);ctx.stroke()}
  if(k==='sun'){for(let i=0;i<5;i++){let u=x0+L*(.15+i*.17);ctx.beginPath();ctx.moveTo(u,-4);ctx.lineTo(u+L*.08,-9-4*Math.sin(t*14+i*2));ctx.lineTo(u+L*.16,-4);ctx.stroke()}}
  ctx.save();ctx.translate(x0+L*.38,-9);wShape(k,3,col,acc,glow);ctx.restore();ctx.save();ctx.translate(x0+L*.7,9);wShape(k,3,col,acc,glow);ctx.restore();
  if(id==='void'){ctx.beginPath();ctx.arc(R+2,9,5,-1,3.6);ctx.stroke();ctx.beginPath();ctx.arc(R+9,-10,4,.5,5);ctx.stroke()}
  if(id==='chrono'){for(let i=0;i<5;i++){let u=x0+L*(.12+i*.17);ctx.beginPath();ctx.moveTo(u,-4.6);ctx.lineTo(u,-8);ctx.stroke()}}
  if(boost>.05){ctx.globalAlpha=boost*.8;ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x0+L*.1,0);ctx.lineTo(x0+L*1.25,0);ctx.stroke()}
 }else if(w==='laser'){
  ctx.rotate(wAim);ctx.translate(-5*wFire,0);let x0=R-4,m=x0+30,charge=beams.length>0||wSkill>0;
  ctx.shadowBlur=14;ctx.shadowColor=glow;ctx.fillStyle='#0d2238';ctx.strokeStyle=col;ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(x0+3,-7);ctx.lineTo(m-4,-7);ctx.lineTo(m,-4);ctx.lineTo(m,4);ctx.lineTo(m-4,7);ctx.lineTo(x0+3,7);ctx.quadraticCurveTo(x0-3,0,x0+3,-7);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(m,-3.5);ctx.lineTo(m+10,-3.5);ctx.lineTo(m+10,3.5);ctx.lineTo(m,3.5);ctx.stroke();
  ctx.strokeStyle=acc;ctx.lineWidth=2;ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(x0+10,0);ctx.lineTo(m-6,0);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x0+7,7);ctx.lineTo(x0+4,15);ctx.lineTo(x0+10,15);ctx.lineTo(x0+13,7);ctx.stroke();
  ctx.save();ctx.translate(x0+9,-10);wShape(k,2.6,col,acc,glow);ctx.restore();ctx.save();ctx.translate(x0+19,-10);wShape(k,2.6,col,acc,glow);ctx.restore();
  if(id==='thunder'){ctx.beginPath();ctx.moveTo(x0+8,-4);for(let i=1;i<6;i++)ctx.lineTo(x0+8+i*3.4,(i%2?-1:1)*3.5);ctx.stroke()}
  if(k==='sun'){ctx.beginPath();ctx.moveTo(m+10,0);ctx.lineTo(m+17+3*Math.sin(t*20),-3);ctx.moveTo(m+10,0);ctx.lineTo(m+18+3*Math.cos(t*17),3);ctx.stroke()}
  if(id==='toxic'||id==='frost'){for(let i=0;i<3;i++){ctx.globalAlpha=.55;ctx.beginPath();ctx.arc(m+12+i*5,-5-i*2+Math.sin(t*4+i)*2,2+i*.7,0,6.3);ctx.stroke()}ctx.globalAlpha=1}
  let lens=7+3*Math.sin(t*10)*(charge?1:0)+wFire*5;ctx.globalAlpha=charge?1:ready?.9:.5;ctx.fillStyle='#ffffff';ctx.shadowBlur=20+wFire*20;ctx.shadowColor=glow;ctx.beginPath();ctx.arc(m+11,0,charge?lens*.55:3.2,0,6.3);ctx.fill();
  if(wFire>.05||charge){ctx.strokeStyle=acc;ctx.globalAlpha=Math.max(wFire,charge?.8:0);ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<6;i++){let q=i*Math.PI/3+t*3,r=10+10*Math.max(wFire,.3);ctx.moveTo(m+11+Math.cos(q)*4,Math.sin(q)*4);ctx.lineTo(m+11+Math.cos(q)*r,Math.sin(q)*r)}ctx.stroke()}
 }else{
  let have=Math.max(0,5-traps.length),open=.3+wFire*.5;
  if(homingActive>0){ctx.save();ctx.rotate(t*.8);ctx.setLineDash([9,7]);ctx.strokeStyle=col;ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor=glow;ctx.globalAlpha=.55+.25*Math.sin(t*6);ctx.beginPath();ctx.arc(0,0,R+40,0,6.3);ctx.stroke();ctx.restore()}
  for(let i=0;i<5;i++){let a=t*1.1+i*Math.PI*2/5,x=Math.cos(a)*(R+23),y=Math.sin(a)*(R+23);ctx.save();ctx.translate(x,y);
   if(i<have){ctx.rotate(t*2+i);wShape(k,4.6,col,acc,glow)}else{ctx.globalAlpha=.3;ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,1.8,0,6.3);ctx.fill()}ctx.restore()}
  ctx.rotate(wAim);ctx.shadowBlur=12;ctx.shadowColor=glow;ctx.strokeStyle=col;ctx.lineWidth=2.4;ctx.fillStyle='#0d2238';
  ctx.beginPath();ctx.rect(R-2,-5,11,10);ctx.fill();ctx.stroke();
  for(let s of[-1,1]){ctx.strokeStyle=col;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(R+9,s*3);ctx.quadraticCurveTo(R+20,s*(7+open*14),R+30,s*(3+open*9));ctx.stroke();ctx.strokeStyle=acc;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(R+30,s*(3+open*9),2,0,6.3);ctx.stroke()}
  ctx.fillStyle='#ffffff';ctx.shadowBlur=18;ctx.globalAlpha=ready?.6+.4*Math.sin(t*6):.4;ctx.beginPath();ctx.arc(R+19,0,3+wFire*3,0,6.3);ctx.fill();
  if(homingActive>0&&homingTarget&&homingTarget.hp>0){ctx.restore();ctx.save();ctx.translate(b.x,b.y);ctx.setLineDash([2,7]);ctx.lineWidth=2;ctx.strokeStyle=acc;ctx.shadowBlur=10;ctx.shadowColor=glow;ctx.globalAlpha=.7;ctx.beginPath();ctx.moveTo(Math.cos(wAim)*(R+30),Math.sin(wAim)*(R+30));ctx.lineTo(homingTarget.x-b.x,homingTarget.y-b.y);ctx.stroke()}
 }
 ctx.restore()}
/* hook: aim smoothing, fire pulses and skin-flavoured particles around the held weapon */
{const _fp=firePrimary,_sk=useSkill,_up=update;
 const face=()=>{let d=aimDirection();wAim=Math.atan2(d.y,d.x)};
 firePrimary=function(){let c=weaponCd;if(state==='playing'&&equippedWeapon!=='basic')face();_fp();if(weaponCd>c){wFire=1;let sk=currentSkin(),p=wTip(equippedWeapon==='saber'?56:equippedWeapon==='laser'?38:30);ring(p.x,p.y,sk.glow,equippedWeapon==='saber'?64:42,skinRingStyle());burst(p.x,p.y,sk.accent,10,5,skinShape());weaponFlashes.push({x:p.x,y:p.y,id:equippedSkin,sk,life:.28,max:.28});}};
 useSkill=function(){let c=skillCd;if(state==='playing'&&equippedWeapon!=='basic')face();_sk();if(skillCd>c){wSkill=1;let sk=currentSkin(),p=wTip(40);ring(p.x,p.y,sk.accent,70,skinRingStyle());burst(p.x,p.y,sk.color,16,6,skinShape());weaponFlashes.push({x:p.x,y:p.y,id:equippedSkin,sk,life:.34,max:.34});}};
 update=function(dt){_up(dt);wFire=Math.max(0,wFire-dt/.3);wSkill=Math.max(0,wSkill-dt/.6);
  if(state!=='playing'||equippedWeapon==='basic')return;
  let d=aimDirection(),ta=Math.atan2(d.y,d.x),df=Math.atan2(Math.sin(ta-wAim),Math.cos(ta-wAim));wAim+=df*Math.min(1,dt*14);
  wAmb-=dt;if(wAmb<=0){wAmb=.07;let sk=currentSkin(),id=equippedSkin,p=wTip(equippedWeapon==='saber'?54:equippedWeapon==='laser'?38:26),L=.5+Math.random()*.25;
   let o={x:p.x+(Math.random()-.5)*8,y:p.y+(Math.random()-.5)*8,vx:(Math.random()-.5)*1.4,vy:(Math.random()-.5)*1.4,life:L,max:L,size:1.6+Math.random()*2.2,color:Math.random()<.5?sk.color:sk.accent,shape:skinShape(id)};
   if(id==='inferno'||id==='solar')o.vy-=1.5;if(id==='frost')o.vy+=.6;if(id==='thunder')o.vx*=2.2;if(id==='chrono'){o.vx*=.4;o.vy*=.4}
   particles.push(o)}}}
/* ===== DISC & HAMMER · boomerang discs and chargeable smash, drawn in the equipped skin's style ===== */
let discs=[],smashes=[],sunSlams=[],hCharge=0,hCharging=false,hSwing=0,hRamp=null,hFull=false,hAmb=0,axeCharging=false,axeCharge=0,axeFull=false,axeMid=false,axeAmb=0;
const TAU=Math.PI*2;
function prismAcc(sk,id){return id==='prism'?'hsl('+((elapsed*90)%360|0)+',100%,80%)':sk.accent}
function drawDisc(x,y,r,spin,sk,id,acc){let k=wMotif[id]||'dia',col=sk.color,glow=sk.glow;
 ctx.save();ctx.translate(x,y);ctx.shadowBlur=18;ctx.shadowColor=glow;ctx.rotate(spin);ctx.fillStyle=col;ctx.strokeStyle=acc;ctx.lineWidth=1.6;ctx.lineJoin='round';ctx.beginPath();
 if(k==='sun'){for(let i=0;i<16;i++){let q=i*Math.PI/8,rr=i%2?r*.8:r*1.38;ctx[i?'lineTo':'moveTo'](Math.cos(q)*rr,Math.sin(q)*rr)}ctx.closePath()}
 else if(k==='gear'){for(let i=0;i<20;i++){let q=i*Math.PI/10,rr=(i%4<2)?r*1.22:r*.95;ctx[i?'lineTo':'moveTo'](Math.cos(q)*rr,Math.sin(q)*rr)}ctx.closePath()}
 else if(k==='dia'){for(let i=0;i<8;i++){let q=i*Math.PI/4,rr=i%2?r*.85:r*1.42;ctx[i?'lineTo':'moveTo'](Math.cos(q)*rr,Math.sin(q)*rr)}ctx.closePath()}
 else if(k==='hex'){for(let i=0;i<6;i++){let q=i*Math.PI/3;ctx[i?'lineTo':'moveTo'](Math.cos(q)*r*1.2,Math.sin(q)*r*1.2)}ctx.closePath()}
 else if(k==='leaf'){for(let i=0;i<12;i++){let q=i*Math.PI/6,rr=i%2?r*.8:r*1.34;ctx[i?'lineTo':'moveTo'](Math.cos(q)*rr,Math.sin(q)*rr)}ctx.closePath()}
 else{ctx.arc(0,0,r*1.1,0,TAU)}
 ctx.globalAlpha*=.8;ctx.fill();ctx.globalAlpha/=.8;ctx.stroke();
 if(k==='orb'){ctx.fillStyle=acc;for(let i=0;i<3;i++){let q=i*TAU/3;ctx.beginPath();ctx.arc(Math.cos(q)*r*1.55,Math.sin(q)*r*1.55,id==='void'?2.6:2,0,TAU);ctx.fill()}}
 ctx.shadowBlur=6;ctx.fillStyle='#0d2238';ctx.beginPath();ctx.arc(0,0,r*.62,0,TAU);ctx.fill();ctx.strokeStyle=acc;ctx.beginPath();ctx.arc(0,0,r*.62,0,TAU);ctx.stroke();
 if(id==='thunder'){ctx.beginPath();ctx.moveTo(-r*.4,-r*.15);ctx.lineTo(-r*.1,r*.15);ctx.lineTo(r*.1,-r*.15);ctx.lineTo(r*.4,r*.15);ctx.stroke()}
 if(id==='void'){ctx.beginPath();ctx.arc(0,0,r*.35,0,4.4);ctx.stroke()}
 ctx.fillStyle='#ffffff';ctx.shadowBlur=10;ctx.beginPath();ctx.arc(0,0,Math.max(1.6,r*.2),0,TAU);ctx.fill();ctx.restore()}
function discFx(x,y,small){let sk=currentSkin();ring(x,y,sk.glow,small?42:60,skinRingStyle());burst(x,y,sk.accent,small?6:10,small?4:6,skinShape());weaponFlashes.push({x,y,id:equippedSkin,sk,life:.26,max:.26});}
function throwDisc(){let d=aimDirection(),r=blue.r;discs.push({kind:'main',x:blue.x+d.x*(r+22),y:blue.y+d.y*(r+22),dx:d.x,dy:d.y,vx:0,vy:0,phase:'out',t:0,bt:0,r:14,spin:0,trail:[],hit:new Map(),outSet:new Set()});discFx(blue.x+d.x*(r+22),blue.y+d.y*(r+22))}
function scatterDiscs(){let d=aimDirection(),a0=Math.atan2(d.y,d.x);for(let i=-1;i<=1;i++){let a=a0+i*.38;discs.push({kind:'scatter',x:blue.x+Math.cos(a)*(blue.r+20),y:blue.y+Math.sin(a)*(blue.r+20),vx:Math.cos(a)*540,vy:Math.sin(a)*540,phase:'out',t:0,bt:0,r:11,spin:i,trail:[],hit:new Map()})}discFx(blue.x,blue.y)}
function discBack(d){d.phase='back';d.bt=0;d.vx=0;d.vy=0;if(d.kind==='scatter'){d.hit=new Map();d.t=0}}
function updateDiscs(dt){let sk=currentSkin(),id=equippedSkin,x0=44,x1=W-44,y0=44,y1=H-44;
 for(let d of discs){d.t+=dt;d.spin+=dt*(d.phase==='back'?26:18);d.trail.push({x:d.x,y:d.y});if(d.trail.length>12)d.trail.shift();
  if(Math.random()<.7)particles.push({x:d.x,y:d.y,vx:(Math.random()-.5)*1.6,vy:(Math.random()-.5)*1.6,life:.35,max:.35,size:1.4+Math.random()*2,color:Math.random()<.5?sk.color:sk.accent,shape:skinShape(id)});
  let hitWall=false;
  if(d.phase==='out'){
   if(d.kind==='main'){let sp=1100*Math.max(0,1-d.t/.7);d.x+=d.dx*sp*dt;d.y+=d.dy*sp*dt;if(d.t>=.7)discBack(d)}
   else{d.x+=d.vx*dt;d.y+=d.vy*dt;if(d.t>=5){discBack(d);continue}}
   if(d.x<x0){d.x=x0;d.vx=Math.abs(d.vx);d.dx=Math.abs(d.dx);hitWall=true}else if(d.x>x1){d.x=x1;d.vx=-Math.abs(d.vx);d.dx=-Math.abs(d.dx);hitWall=true}
   if(d.y<y0){d.y=y0;d.vy=Math.abs(d.vy);d.dy=Math.abs(d.dy);hitWall=true}else if(d.y>y1){d.y=y1;d.vy=-Math.abs(d.vy);d.dy=-Math.abs(d.dy);hitWall=true}
   if(hitWall){discFx(d.x,d.y,true);if(d.kind==='main'){discBack(d)}}
  }
  if(d.phase==='back'){let tx=blue.x-d.x,ty=blue.y-d.y,dist=Math.hypot(tx,ty)||1;d.bt+=dt;let sp=Math.min(1250,380+d.bt*1700),k=Math.min(1,dt*9);d.vx+=(tx/dist*sp-d.vx)*k;d.vy+=(ty/dist*sp-d.vy)*k;d.x+=d.vx*dt;d.y+=d.vy*dt;if(dist<blue.r+16||d.bt>4){d.done=true;discFx(blue.x,blue.y,true);continue}}
  let cool=d.kind==='main'?.45:.5;
  for(let e of enemies){if(e.hp<=0)continue;let lh=d.hit.get(e);if(lh!==undefined&&d.t-lh<cool)continue;
   if(Math.hypot(e.x-d.x,e.y-d.y)<e.r+d.r+3){d.hit.set(e,d.t);damage(e,10,e.x,e.y,d.kind==='main'?'DISC':'SCATTER',sk.accent);
    if(d.kind==='main'&&d.phase==='out'&&!d.outSet.has(e)){d.outSet.add(e);if(d.outSet.size>=2){discBack(d);break}}}}
 }
 discs=discs.filter(d=>!d.done)}
function doSmash(cx,cy,R,dmg,label,stun,p){let sk=currentSkin();dmg+=meleeSkinBonus(); // Trained Knight melee bonus
 smashes.push({x:cx,y:cy,R,life:.7,max:.7,p,seed:Math.random()*TAU,big:!!stun});
 ring(cx,cy,sk.glow,R*1.05,skinRingStyle());ring(cx,cy,sk.accent,R*.6,skinRingStyle());burst(cx,cy,sk.color,16+Math.round(p*18),9,skinShape());burst(cx,cy,sk.accent,10,6,skinShape());
 shake=Math.max(shake,8+p*10+(stun?8:0));
 for(let e of enemies){if(e.hp<=0)continue;if(Math.hypot(e.x-cx,e.y-cy)<=R+e.r){damage(e,dmg,e.x,e.y,label,sk.accent);if(stun&&e.hp>0){e.frozen=Math.max(e.frozen,2);e.stunT=2;e.vx=0;e.vy=0;e.attack=null;texts.push({x:e.x,y:e.y-64,text:'STUNNED',color:'#fff5a0',life:.9})}}}}
function releaseHammer(){if(!hCharging)return;hCharging=false;let p=hCharge<.25?0:clamp(hCharge/2.5,0,1);hCharge=0;hFull=false;weaponCd=1.5;hSwing=1;wFire=1;
  let cx=blue.x+Math.cos(wAim)*(blue.r+30),cy=blue.y+Math.sin(wAim)*(blue.r+30);doSmash(cx,cy,95+80*p,Math.round(20+20*p),'SMASH',false,p)}
function sunKb(e,cx,cy,power){let dx=e.x-cx,dy=e.y-cy,d=Math.hypot(dx,dy)||1;kbs.push({t:e,vx:dx/d*power,vy:dy/d*power});e.vx+=dx/d*8;e.vy+=dy/d*8}
function ignite(e,secs){if(!e||e.hp<=0)return;let b=burning.find(z=>z.target===e);if(!b)burning.push({target:e,life:secs,tick:0});else b.life=Math.max(b.life,secs);texts.push({x:e.x,y:e.y-42,text:'IGNITE',color:'#ffd36e',life:.75});ring(e.x,e.y,'#ff9a32',46,'solar')}
function spawnSunSlam(x,y,R,full,wave){let life=full?0.72:0.48;sunSlams.push({x,y,R,wave:wave||0,full:!!full,life,max:life,seed:Math.random()*TAU});
 ring(x,y,full?'#fff6c8':'#ffd36e',R*(full?1.2:1.05),'solar');if(wave)ring(x,y,'#ff9a32',wave,'solar');
 burst(x,y,'#fff6c8',full?36:16,full?13:7,'flare');burst(x,y,'#ff6a00',full?24:10,full?10:5,'flare');burst(x,y,'#ffd36e',full?18:8,6,'spark');
 for(let i=0;i<(full?18:10);i++){let a=i*TAU/(full?18:10)+(Math.random()-.5)*.2,sp=4+Math.random()*(full?10:6);particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-1.2,life:.45+Math.random()*.25,max:.7,size:2+Math.random()*3,color:i%2?'#fff0a3':'#ff7a1a',shape:'flare'})}
 shake=Math.max(shake,full?18:9);hitStop=Math.max(hitStop,full?0.08:0.04);if(full)pFlash=Math.max(pFlash,.24)}
function updateSunAxe(dt){if(equippedWeapon!=='sunaxe')return;if(!axeCharging)return;
 axeCharge=Math.min(3,axeCharge+dt);
 if(axeCharge>=1.5&&!axeMid){axeMid=true;texts.push({x:blue.x,y:blue.y-68,text:'SUN AXE HEATED',color:'#ffb347',life:.75});ring(blue.x,blue.y,'#ff9a32',95,'solar');sfx('sunMid')}
 if(axeCharge>=3&&!axeFull){axeFull=true;texts.push({x:blue.x,y:blue.y-68,text:'SUN CHARGED',color:'#fff0a3',life:.9});ring(blue.x,blue.y,'#fff0a3',130,'solar');burst(blue.x,blue.y,'#ffd36e',16,6,'flare');shake=Math.max(shake,5);sfx('sunReady')}
 if(Math.floor((axeCharge-dt)/.32)!==Math.floor(axeCharge/.32))sfx('sunTick');
 let slow=Math.pow(.55,dt*60);blue.vx*=slow;blue.vy*=slow;
 let cx=blue.x+Math.cos(wAim)*(blue.r+30),cy=blue.y+Math.sin(wAim)*(blue.r+30),p=clamp(axeCharge/3,0,1),pullRange=95+80*p;
 for(let e of enemies){if(e.hp<=0||e.frozen>0)continue;let dx=cx-e.x,dy=cy-e.y,d=Math.hypot(dx,dy)||1;if(d<pullRange+e.r){let pull=clamp((1-d/(pullRange+e.r))*180*dt,0,180*dt);e.x=clamp(e.x+dx/d*pull,40,W-40);e.y=clamp(e.y+dy/d*pull,40,H-40);let bd=Math.hypot(e.x-blue.x,e.y-blue.y)||1,minB=blue.r+e.r+4;if(bd<minB){e.x=clamp(blue.x+(e.x-blue.x)/bd*minB,40,W-40);e.y=clamp(blue.y+(e.y-blue.y)/bd*minB,40,H-40);e.vx*=.5;e.vy*=.5}e.vx*=.82;e.vy*=.82}}
 axeAmb-=dt;if(axeAmb<=0){axeAmb=.045;let p=clamp(axeCharge/3,0,1),a=Math.random()*TAU,rad=70+40*p,hx=blue.x+Math.cos(wAim)*(blue.r+34),hy=blue.y+Math.sin(wAim)*(blue.r+34);
  particles.push({x:hx+Math.cos(a)*rad,y:hy+Math.sin(a)*rad,vx:-Math.cos(a)*(2+p*4),vy:-Math.sin(a)*(2+p*4),life:.28+p*.12,max:.4,size:1.4+Math.random()*2.2+p*2,color:Math.random()<.45?'#fff6c8':'#ff8a1a',shape:Math.random()<.5?'flare':'spark'});
  if(axeFull)particles.push({x:hx+(Math.random()-.5)*16,y:hy+(Math.random()-.5)*16,vx:(Math.random()-.5)*2,vy:-2-Math.random()*3,life:.35,max:.35,size:2+Math.random()*2,color:'#fff0a3',shape:'flare'})}
 if(!keys.j)releaseSunAxe()}
function releaseSunAxe(){if(!axeCharging)return;axeCharging=false;let p=axeCharge<0.25?0:clamp(axeCharge/3,0,1),full=p>=1;axeCharge=0;axeFull=false;axeMid=false;weaponCd=2;hSwing=1;wFire=1;
 let cx=blue.x+Math.cos(wAim)*(blue.r+30),cy=blue.y+Math.sin(wAim)*(blue.r+30),sk=currentSkin();
 if(!full){let R=95+80*p,wave=R+48,mid=p>=.5,dmg=mid?35:20;
  spawnSunSlam(cx,cy,R,false,wave);sfx(mid?'sunMid':'sunSlam');sfx('sunBurst');
  doSmash(cx,cy,R,dmg,mid?'SUN SLAM · HEATED':'SUN SLAM',false,p);
  for(let e of enemies){if(e.hp<=0)continue;if(Math.hypot(e.x-cx,e.y-cy)<=wave+e.r)damage(e,mid?12:10,e.x,e.y,'SHOCKWAVE',sk.accent)}
 }else{let R=175;
  spawnSunSlam(cx,cy,R,true,R+70);sfx('sunImpact');sfx('sunBurst');
  doSmash(cx,cy,R,40,'SUN BURST',false,1);
  ring(cx,cy,'#ffffff',R*.55,'solar');
  for(let e of enemies){if(e.hp<=0)continue;if(Math.hypot(e.x-cx,e.y-cy)<=R+e.r){ignite(e,2.05);sunKb(e,cx,cy,28)}}}}

function updateHammer(dt){let sk=currentSkin();
 if(hCharging){hCharge=Math.min(2.5,hCharge+dt);
  if(hCharge>=2.5&&!hFull){hFull=true;texts.push({x:blue.x,y:blue.y-64,text:'FULL CHARGE',color:sk.accent,life:.9});ring(blue.x,blue.y,sk.glow,110,skinRingStyle());burst(blue.x,blue.y,sk.accent,18,6,skinShape());shake=Math.max(shake,4)}
  let f=Math.pow(.55,dt*60);blue.vx*=f;blue.vy*=f;
  hAmb-=dt;if(hAmb<=0){hAmb=.05;let a=Math.random()*TAU,hx=blue.x+Math.cos(wAim-1.7)*(blue.r+30),hy=blue.y+Math.sin(wAim-1.7)*(blue.r+30);particles.push({x:hx+Math.cos(a)*60,y:hy+Math.sin(a)*60,vx:-Math.cos(a)*3,vy:-Math.sin(a)*3,life:.3,max:.3,size:1.6+Math.random()*2,color:Math.random()<.5?sk.color:sk.accent,shape:skinShape()})}
  if(!keys.j)releaseHammer()}
 if(hRamp){hRamp.t-=dt;if(blue.dash>0)hRamp.armed=true;if((hRamp.armed&&blue.dash<=0)||hRamp.t<=0){hRamp=null;hSwing=1;doSmash(blue.x,blue.y,200,30,'RAMPAGE',true,1)}}}
function drawNewWeaponEffects(){let sk=currentSkin(),id=equippedSkin,acc=prismAcc(sk,id),t=elapsed;
 for(let d of discs){ctx.save();ctx.lineCap='round';ctx.shadowBlur=16;ctx.shadowColor=sk.glow;
  for(let i=1;i<d.trail.length;i++){let a=d.trail[i-1],b=d.trail[i],f=i/d.trail.length;ctx.globalAlpha=f*.55;ctx.strokeStyle=sk.color;ctx.lineWidth=d.r*.9*f;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
  if(d.phase==='back'){ctx.globalAlpha=.3;ctx.strokeStyle=acc;ctx.lineWidth=1.5;ctx.setLineDash([4,8]);ctx.beginPath();ctx.moveTo(blue.x,blue.y);ctx.lineTo(d.x,d.y);ctx.stroke();ctx.setLineDash([])}
  if(d.kind==='scatter'&&d.phase==='out'){ctx.globalAlpha=.7;ctx.strokeStyle=acc;ctx.lineWidth=2;ctx.beginPath();ctx.arc(d.x,d.y,d.r+8,-1.5708,-1.5708+TAU*(1-d.t/5));ctx.stroke()}
  ctx.restore();drawDisc(d.x,d.y,d.r,d.spin,sk,id,acc)}
 for(let s of smashes){let k=1-s.life/s.max,a=clamp(s.life/s.max,0,1),g=Math.min(1,k*3),k2=wMotif[id]||'dia';ctx.save();ctx.translate(s.x,s.y);ctx.lineJoin='round';ctx.lineCap='round';
  let gr=ctx.createRadialGradient(0,0,2,0,0,s.R*(.3+.7*g));gr.addColorStop(0,sk.accent);gr.addColorStop(.5,sk.glow);gr.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha=a*.38;ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,s.R*(.3+.7*g),0,TAU);ctx.fill();
  ctx.shadowBlur=20;ctx.shadowColor=sk.glow;ctx.globalAlpha=a;ctx.strokeStyle=acc;ctx.lineWidth=2+7*a;ctx.beginPath();ctx.arc(0,0,s.R*Math.min(1,k*2.2),0,TAU);ctx.stroke();ctx.strokeStyle=sk.color;ctx.lineWidth=3;
  let n=s.big?14:10;for(let i=0;i<n;i++){let q=i*TAU/n+s.seed,len=s.R*(.5+.45*((i*7)%5)/5)*Math.min(1,k*4);ctx.beginPath();ctx.moveTo(0,0);for(let j=1;j<=5;j++){let u=len*j/5,o=Math.sin(i*3.1+j*2.3)*(id==='thunder'?11:6);ctx.lineTo(Math.cos(q)*u-Math.sin(q)*o,Math.sin(q)*u+Math.cos(q)*o)}ctx.stroke();
   if(k2==='sun'){ctx.strokeStyle=acc;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(Math.cos(q+.1)*len*1.02,Math.sin(q+.1)*len*1.02);ctx.lineTo(Math.cos(q+.1)*len*1.2,Math.sin(q+.1)*len*1.2);ctx.stroke();ctx.strokeStyle=sk.color;ctx.lineWidth=3}
   else if(k2==='hex'||k2==='gear'){ctx.fillStyle=acc;ctx.beginPath();ctx.arc(Math.cos(q)*len,Math.sin(q)*len,3.2,0,TAU);ctx.fill()}
   else if(k2==='leaf'){ctx.strokeStyle=acc;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(Math.cos(q)*len*.8,Math.sin(q)*len*.8,6*a+2,0,TAU);ctx.stroke();ctx.strokeStyle=sk.color;ctx.lineWidth=3}}
  if(id==='void'){ctx.globalAlpha=a*.8;ctx.fillStyle='#08000f';ctx.beginPath();ctx.arc(0,0,s.R*.28*g,0,TAU);ctx.fill()}
  if(id==='chrono'){ctx.globalAlpha=a;ctx.strokeStyle=acc;ctx.lineWidth=2;for(let i=0;i<12;i++){let q=i*TAU/12,r1=s.R*.85*Math.min(1,k*2.2),r2=r1+(i%3?5:10);ctx.beginPath();ctx.moveTo(Math.cos(q)*r1,Math.sin(q)*r1);ctx.lineTo(Math.cos(q)*r2,Math.sin(q)*r2);ctx.stroke()}}
  ctx.restore()}
 if(hCharging){let p=clamp(hCharge/2.5,0,1),R=95+80*p,cx=blue.x+Math.cos(wAim)*(blue.r+30),cy=blue.y+Math.sin(wAim)*(blue.r+30);ctx.save();ctx.shadowBlur=14;ctx.shadowColor=sk.glow;
  ctx.globalAlpha=.08+.12*p;ctx.fillStyle=sk.glow;ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.fill();
  ctx.globalAlpha=.35+.4*p;ctx.strokeStyle=acc;ctx.lineWidth=2;ctx.setLineDash([12,9]);ctx.lineDashOffset=-t*30;ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.stroke();ctx.setLineDash([]);
  ctx.globalAlpha=.9;ctx.lineWidth=4;ctx.strokeStyle=hFull?'#ffffff':acc;ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+36,-1.5708,-1.5708+TAU*p);ctx.stroke();ctx.restore()}
  if(equippedWeapon==='sunaxe'&&axeCharging){let p=clamp(axeCharge/3,0,1),R=95+80*p,cx=blue.x+Math.cos(wAim)*(blue.r+30),cy=blue.y+Math.sin(wAim)*(blue.r+30);ctx.save();ctx.globalCompositeOperation='lighter';ctx.shadowBlur=18;ctx.shadowColor='#ff8a1a';
   let cg=ctx.createRadialGradient(cx,cy,8,cx,cy,R);cg.addColorStop(0,'rgba(255,246,200,'+(.12+.28*p)+')');cg.addColorStop(.6,'rgba(255,120,20,'+(.05+.12*p)+')');cg.addColorStop(1,'rgba(255,60,0,0)');ctx.fillStyle=cg;ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.fill();
   ctx.globalAlpha=.4+.45*p;ctx.strokeStyle=axeFull?'#ffffff':'#ffd36e';ctx.lineWidth=2;ctx.setLineDash([10,8]);ctx.lineDashOffset=-t*(40+p*80);ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.stroke();ctx.setLineDash([]);
   ctx.lineWidth=2;for(let i=0;i<10;i++){let q=t*(1.5+p*3)+i*TAU/10,len=R*(.72+.28*((i*5)%3)/3);ctx.globalAlpha=.25+.55*p;ctx.strokeStyle=i%2?'#fff0a3':'#ff7a1a';ctx.beginPath();ctx.moveTo(cx+Math.cos(q)*R*.25,cy+Math.sin(q)*R*.25);ctx.lineTo(cx+Math.cos(q)*len,cy+Math.sin(q)*len);ctx.stroke()}
   ctx.globalAlpha=.95;ctx.lineWidth=4;ctx.strokeStyle=axeFull?'#ffffff':'#ffd36e';ctx.shadowBlur=16;ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+36,-1.5708,-1.5708+TAU*p);ctx.stroke();ctx.restore()}
 for(let s of sunSlams){let k=1-s.life/s.max,a=clamp(s.life/s.max,0,1),rad=s.R*Math.min(1,k*1.65);ctx.save();ctx.translate(s.x,s.y);ctx.globalCompositeOperation='lighter';
  let g=ctx.createRadialGradient(0,0,rad*.08,0,0,Math.max(8,rad));g.addColorStop(0,'rgba(255,250,220,'+(.55*a)+')');g.addColorStop(.4,'rgba(255,150,40,'+(.32*a)+')');g.addColorStop(1,'rgba(255,50,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,Math.max(4,rad),0,TAU);ctx.fill();
  ctx.globalAlpha=a;ctx.lineCap='round';ctx.strokeStyle='#fff6c8';ctx.lineWidth=2;ctx.shadowBlur=16;ctx.shadowColor='#ff8a1a';
  let rays=s.full?20:12;for(let i=0;i<rays;i++){let q=s.seed+i*TAU/rays,len=rad*(.78+.34*((i*5)%4)/4);ctx.beginPath();ctx.moveTo(Math.cos(q)*rad*.2,Math.sin(q)*rad*.2);ctx.lineTo(Math.cos(q)*len,Math.sin(q)*len);ctx.stroke()}
  ctx.lineWidth=3+7*a;ctx.strokeStyle=s.full?'#ffffff':'#ffd36e';ctx.beginPath();ctx.arc(0,0,Math.max(2,rad),0,TAU);ctx.stroke();
  if(s.wave){ctx.globalAlpha=a*.75;ctx.strokeStyle='#ff7a1a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,s.wave*Math.min(1,k*1.35),0,TAU);ctx.stroke()}
  ctx.globalAlpha=a*.65;ctx.strokeStyle='#ffb347';ctx.lineWidth=2;for(let i=0;i<8;i++){let q=s.seed*1.7+i*TAU/8;ctx.beginPath();ctx.moveTo(Math.cos(q)*14,Math.sin(q)*14);ctx.lineTo(Math.cos(q+.25)*rad*.62,Math.sin(q+.25)*rad*.62);ctx.lineTo(Math.cos(q-.12)*rad,Math.sin(q-.12)*rad);ctx.stroke()}
  ctx.restore()}
 for(let b of burning){let e=b.target;if(!e||e.hp<=0)continue;ctx.save();ctx.globalCompositeOperation='lighter';ctx.shadowBlur=12;ctx.shadowColor='#ff6a00';
  for(let i=0;i<3;i++){let ox=Math.cos(t*7+i*2.1)*e.r*.4,oy=Math.sin(t*5+i)*e.r*.25,h=14+Math.sin(t*14+i)*5;ctx.globalAlpha=.45+.25*Math.sin(t*12+i);ctx.fillStyle=i%2?'#fff0a3':'#ff6a00';ctx.beginPath();ctx.moveTo(e.x+ox,e.y-e.r*.15+oy);ctx.quadraticCurveTo(e.x+ox+7,e.y-h*.6+oy,e.x+ox,e.y-h+oy);ctx.quadraticCurveTo(e.x+ox-7,e.y-h*.6+oy,e.x+ox,e.y-e.r*.15+oy);ctx.fill()}ctx.restore()}
 for(let e of enemies){if(e.hp<=0||!(e.stunT>0))continue;ctx.save();ctx.shadowBlur=10;ctx.shadowColor='#ffe45c';ctx.fillStyle='#fff5a0';for(let i=0;i<3;i++){let q=t*4+i*TAU/3,x=e.x+Math.cos(q)*17,y=e.y-e.r-58+Math.sin(q)*5,s=3.4;ctx.beginPath();for(let j=0;j<8;j++){let w=j*Math.PI/4,r=j%2?s*.45:s;ctx[j?'lineTo':'moveTo'](x+Math.cos(w)*r,y+Math.sin(w)*r)}ctx.closePath();ctx.fill()}ctx.restore()}}
function drawSunAxeUI(b){let sk=currentSkin(),R=b.r,t=elapsed,glow=sk.glow,acc=prismAcc(sk,equippedSkin),ready=weaponCd<=0;
  ctx.save();ctx.translate(b.x,b.y);ctx.lineCap='round';ctx.lineJoin='round';
  let fr=clamp(1-weaponCd/2,0,1);ctx.save();ctx.rotate(wAim);ctx.lineWidth=3;ctx.shadowBlur=0;ctx.strokeStyle='#ff8a1a';ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(0,0,R+29,-.6,.6);ctx.stroke();ctx.globalAlpha=ready?.55+.3*Math.sin(t*8):.9;ctx.strokeStyle='#fff0a3';ctx.shadowBlur=12;ctx.shadowColor='#ff6a00';ctx.beginPath();ctx.arc(0,0,R+29,-.6,-.6+1.2*fr);ctx.stroke();ctx.restore();
  ctx.globalAlpha=ready?1:.78;
  let ch=axeCharging,p=clamp(axeCharge/3,0,1),off;
  if(ch)off=p*-2.6+.85+Math.sin(t*60)*.03*(1+p*3);else if(hSwing>0){let q=1-hSwing;off=-1.75+(q<.6?1.85*Math.pow(q/.6,2):1.85+.75*((q-.6)/.4))}else off=.85+Math.sin(t*2)*.04;
  ctx.rotate(wAim+off);
  ctx.shadowBlur=8+p*14;ctx.shadowColor='#ff8a1a';ctx.strokeStyle='#6a3a16';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(R-4,0);ctx.lineTo(R+50,0);ctx.stroke();
  ctx.strokeStyle='#ffd36e';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(R+6,0);ctx.lineTo(R+46,0);ctx.stroke();
  ctx.strokeStyle=acc;ctx.lineWidth=1.4;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(R+10+i*8,-3.2);ctx.lineTo(R+10+i*8,3.2);ctx.stroke()}
  ctx.translate(R+46,0);ctx.rotate(-.55);ctx.shadowBlur=18+p*22+(hSwing>0?16:0);ctx.shadowColor='#ff6a00';
  let blade=ctx.createLinearGradient(-8,-26,16,26);blade.addColorStop(0,'#fff6c8');blade.addColorStop(.45,'#ffb52e');blade.addColorStop(1,'#ff6a00');
  ctx.fillStyle=blade;ctx.strokeStyle='#fff6c8';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.arc(2,0,24,-1.25,1.25);ctx.arc(-8,0,13,1.05,-1.05,true);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff6c8';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(-1,0,4.2+p*2.4,0,TAU);ctx.fill();
  if(p>0.05||axeFull){ctx.globalAlpha=.35+.5*p;ctx.strokeStyle='#fff0a3';ctx.lineWidth=1.5;for(let i=0;i<8;i++){let q=i*TAU/8+t*(axeFull?6:2);ctx.beginPath();ctx.moveTo(Math.cos(q)*8,Math.sin(q)*8);ctx.lineTo(Math.cos(q)*(16+p*8),Math.sin(q)*(16+p*8));ctx.stroke()}ctx.globalAlpha=1}
  ctx.restore()}
function drawNewWeaponUI(b){let w=equippedWeapon,sk=currentSkin(),id=equippedSkin,R=b.r,t=elapsed,col=sk.color,glow=sk.glow,k=wMotif[id]||'dia',acc=prismAcc(sk,id),ready=weaponCd<=0;
 ctx.save();ctx.translate(b.x,b.y);ctx.lineCap='round';ctx.lineJoin='round';
 let fr=clamp(1-weaponCd/(w==='disc'?3:4),0,1);ctx.save();ctx.rotate(wAim);ctx.lineWidth=3;ctx.shadowBlur=0;ctx.strokeStyle=glow;ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(0,0,R+29,-.6,.6);ctx.stroke();ctx.globalAlpha=ready?.55+.3*Math.sin(t*8):.9;ctx.strokeStyle=acc;ctx.shadowBlur=12;ctx.shadowColor=glow;ctx.beginPath();ctx.arc(0,0,R+29,-.6,-.6+1.2*fr);ctx.stroke();ctx.restore();
 ctx.globalAlpha=ready?1:.8;
 if(w==='disc'){let out=discs.some(d=>d.kind==='main'),sc=discs.some(d=>d.kind==='scatter');
  if(skillCd<=0&&!sc){for(let i=0;i<3;i++){let q=t*1.5+i*TAU/3;drawDisc(Math.cos(q)*(R+25),Math.sin(q)*(R+25),4.6,t*8+i,sk,id,acc)}}
  ctx.rotate(wAim);ctx.translate(-5*wFire,0);ctx.shadowBlur=12;ctx.shadowColor=glow;ctx.strokeStyle=col;ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(R-3,0);ctx.lineTo(R+6,0);ctx.stroke();ctx.beginPath();ctx.arc(R+21,0,17,2.3,3.98);ctx.stroke();ctx.beginPath();ctx.arc(R+21,0,17,-.84,.84);ctx.stroke();
  if(!out){drawDisc(R+21,0,11,t*(ready?7:3),sk,id,acc)}else{ctx.strokeStyle=acc;ctx.globalAlpha=.4+.3*Math.sin(t*8);ctx.setLineDash([3,5]);ctx.beginPath();ctx.arc(R+21,0,11,0,TAU);ctx.stroke()}
 }else{let ch=hCharging||(equippedWeapon==='sunaxe'&&axeCharging),p=clamp((equippedWeapon==='sunaxe'?axeCharge:hCharge)/(equippedWeapon==='sunaxe'?3:2.5),0,1),off;
  if(ch)off=(hCharging?clamp(hCharge/.35,0,1):clamp(axeCharge/3,0,1))*-2.6+.85+Math.sin(t*60)*.03*(1+p*3);else if(hSwing>0){let q=1-hSwing;off=-1.75+(q<.6?1.85*Math.pow(q/.6,2):1.85+.75*((q-.6)/.4))}else off=.85+Math.sin(t*2)*.04;
  ctx.rotate(wAim+off);ctx.shadowBlur=10+p*18;ctx.shadowColor=glow;ctx.strokeStyle=col;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(R-3,0);ctx.lineTo(R+34,0);ctx.stroke();ctx.strokeStyle='#0d2238';ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(R-3,0);ctx.lineTo(R+34,0);ctx.stroke();
  ctx.strokeStyle=acc;ctx.lineWidth=1.6;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(R+2+i*5,-2.8);ctx.lineTo(R+2+i*5,2.8);ctx.stroke()}
  ctx.translate(R+38,0);ctx.shadowBlur=16+p*26+(hSwing>0?20:0);ctx.fillStyle='#0d2238';ctx.strokeStyle=col;ctx.lineWidth=2.6;
  ctx.beginPath();ctx.moveTo(-9,-13);ctx.lineTo(9,-13);ctx.lineTo(12,-9);ctx.lineTo(12,9);ctx.lineTo(9,13);ctx.lineTo(-9,13);ctx.lineTo(-12,9);ctx.lineTo(-12,-9);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle=acc;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-12,-6);ctx.lineTo(12,-6);ctx.moveTo(-12,6);ctx.lineTo(12,6);ctx.stroke();
  if(p>0){ctx.globalAlpha=.2+.45*p;ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,16+p*10,0,TAU);ctx.fill();ctx.globalAlpha=1}
  wShape(k,4.2,col,acc,glow);
  if(id==='thunder'){ctx.beginPath();ctx.moveTo(-9,0);for(let i=1;i<=6;i++)ctx.lineTo(-9+i*3,(i%2?-1:1)*3.5);ctx.stroke()}
  if(k==='sun'){for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(12,-6+i*6);ctx.lineTo(18+3*Math.sin(t*16+i),-6+i*6);ctx.stroke()}}
 }
 ctx.restore()}
{const _fp3=firePrimary,_sk3=useSkill,_up3=update,_dw=drawWeaponEffects;
 const face2=()=>{let d=aimDirection();wAim=Math.atan2(d.y,d.x)};
 firePrimary=function(){
  if(equippedWeapon==='disc'){if(state!=='playing'||weaponCd>0||discs.some(d=>d.kind==='main'))return;face2();throwDisc();weaponCd=3;wFire=1;return}
  if(equippedWeapon==='hammer'){if(state!=='playing'||weaponCd>0||hCharging)return;face2();hCharging=true;hCharge=0;hFull=false;return}
  if(equippedWeapon==='sunaxe'){if(state!=='playing'||weaponCd>0||axeCharging)return;face2();axeCharging=true;axeCharge=0;axeFull=false;axeMid=false;axeAmb=0;sfx('sunWhoosh');return}
  _fp3()};
 useSkill=function(){
  if(equippedWeapon==='disc'){if(state!=='playing'||skillCd>0)return;face2();scatterDiscs();skillCd=15;wSkill=1;toast('SCATTERING DISCS · 5 SECONDS');return}
  if(equippedWeapon==='hammer'){if(state!=='playing'||skillCd>0||hRamp)return;face2();hCharging=false;hCharge=0;skillCd=12;wSkill=1;blue.dashCd=0;blue.dash=0;dash(blue,{x:Math.cos(wAim),y:Math.sin(wAim)});hRamp={t:.6,armed:false};toast('RAMPAGING SMASH');return}
   if(equippedWeapon==='sunaxe'){if(state==='playing')toast('SUN AXE · USE HOLD J TO CHARGE');return}
  _sk3()};
 update=function(dt){_up3(dt);
  if(elapsed<=dt*1.5){discs=[];smashes=[];sunSlams=[];hCharging=false;hCharge=0;hRamp=null;hSwing=0;hFull=false;axeCharging=false;axeCharge=0;axeFull=false;axeMid=false;axeAmb=0}
  hSwing=Math.max(0,hSwing-dt/.3);for(let e of enemies)if(e.stunT>0)e.stunT=Math.max(0,e.stunT-dt);
  for(let s of smashes)s.life-=dt;smashes=smashes.filter(s=>s.life>0);
  for(let s of sunSlams)s.life-=dt;sunSlams=sunSlams.filter(s=>s.life>0);
  if(equippedWeapon==='sunaxe'&&axePassiveStacks<20){
    axePassiveTimer+=dt;
    if(axePassiveTimer>=5){axePassiveTimer-=5;axePassiveStacks=Math.min(20,axePassiveStacks+1);texts.push({x:blue.x,y:blue.y-58,text:'SUN WARD '+axePassiveStacks+'%',color:'#fff0a3',life:.8});ring(blue.x,blue.y,'#ffd36e',82,'solar');sfx('sunReady')}
  }
  updateDiscs(dt);updateHammer(dt);updateSunAxe(dt)};
 drawWeaponEffects=function(){_dw();drawNewWeaponEffects()};
 /* the player's own Rampaging Smash dash never hurts the player when ramming enemies */
 const _dm=damage;damage=function(t,a,x,y,l,c){if(t===blue&&hRamp&&l==='IMPACT')return;return _dm(t,a,x,y,l,c)}}
/* ===== PLAY MENU · spawn layout · KATANA ===== */
document.head.insertAdjacentHTML('beforeend','');
let ch1Clear=localStorage.getItem('neonOrbitCh1Clear')==='1';
// Saves that already beat the boss get Chapter 2 straight away.
if(ch1Clear&&unlockedStage<11){unlockedStage=11;localStorage.setItem('neonOrbitUnlocked','11')}
function openPlay(){let i=$('playInf');i.disabled=!ch1Clear;i.innerHTML=ch1Clear?'♾ &nbsp; Infinite':'🔒 &nbsp; Infinite<small>CLEAR CHAPTER 1 · STAGE 10 TO UNLOCK</small>';show('playmode')}
$('playStages').onclick=()=>{initAudio();gameMode='campaign';openStages()};
$('playInf').onclick=()=>{if(!ch1Clear){toast('CLEAR CHAPTER 1 · STAGE 10 FIRST');return}initAudio();gameMode='infinite';infiniteWave=1;stage=1;infStats={waves:0,coins:0,kills:0};infStartCoins=coins;start()};
$('playBack').onclick=menu;
// Enemies appear in a centred formation on the right side, facing the player (never in a corner).
function spawnPos(i,n){let rows=Math.max(1,Math.floor((H-220)/84)),cols=Math.ceil(n/rows),col=Math.floor(i/rows),inCol=Math.min(rows,n-col*rows),row=i-col*rows,cx=W*.72+(col-(cols-1)/2)*76,cy=H/2+(row-(inCol-1)/2)*84+(col%2&&inCol>=rows?42:0);return{x:clamp(cx,W*.45,W-110),y:clamp(cy,115,H-115)}}

let ks=null,kInv=0,kInvMax=3,kMv=null,kWaves=[],kTr=[],kArcs=[],kBolts=[],kIl=[],kLn=[],kEx=[],kGh=[],kPetals=[],kFlash=0,kDark=0,katanaNoCdUses=0;
const KS={
 frost:{name:'Trail of Ice',cd:10,desc:'Slash a target, then leave a trail of ice behind that freezes enemies you cut through.'},
 plasma:{name:'Phantom Slashes',cd:10,desc:'Summon phantom slashes that cleave outward from your sword for extra cuts.'},
 chrono:{name:'Fractured Time',cd:20,desc:'Fracture time around the arena: a flurry of chrono slashes hits every enemy at once.'},
 thunder:{name:'Thunder Clap and Flash',cd:18,desc:'A thunder clap chains lightning through up to several foes with a screen flash.'},
 blossom:{name:'Blossom Waves',cd:25,desc:'Bloom a wide cherry-blossom field for 10s; 20 petal-bladed swords slowly rain one by one onto enemies inside.'},
 pale:{name:'Pale Moon',cd:20,desc:'Conjure pale phantom moons that slash every enemy around you.'}};
const KAT={cd:2.5,slash:20,frost:25,phantom:12,moon:7};
const katKey=()=>equippedSkin==='shadow'?null:(KS[equippedSkin]?equippedSkin:'pale'),pb=()=>meleeSkinBonus(),kExec=e=>e.hp>0&&e.hp/e.max<=.1;
Object.defineProperty(noteWeapon,'katana',{get:()=>{let k=katKey();return k?KS[k].name:'NO SKILL'},enumerable:true});
weaponData.insectkatana={name:'Insect Katana',type:'Melee',kind:'Needle Katana',attack:'Venom Thrust',damage:'J 7 + Wisteria Poison - K 34 + stronger Wisteria Poison (Poison Injection: J sixfold + final 2x + dash away - K smoke)',cooldown:'J 2.6s - K 9s (Poison Injection: J 5s - K 30s)',range:'J 380 - K 640',primary:'Caprice (J): dash through the nearest enemy, hit for 7, and splash nearby enemies with Wisteria Poison (50% slow, -30% damage dealt). 2.6s CD; range 380. In Poison Injection this becomes Sixfold Thrust: six rapid thrusts (one every 0.1s), then dash away from the target. Hits are 5 damage each; the final hit is doubled. A small Wisteria Poison mist cloud remains at the target position, and the target is stunned for 2s. The overall damage of the move is displayed when it ends. 5s CD.',skill:'True Flutter (K): dash to the nearest enemy for 34 damage, inflict stronger Wisteria Poison, and stun for 2s. 9s CD; range 640. In Poison Injection this becomes Dance of the Horsefly: after a 1s delay (you cannot move while charging), a large remade purple smoke cloud forms around you with swirling mist, butterflies and wisteria flowers; it lasts 10s. You are invincible inside it and enemies inside take +20% damage from all sources, including poison. +20% crit chance during Horsefly. 30s CD. Toggle Poison Injection with L (50s switch cooldown); press E to swap between the Poison Injection and normal movesets. Insect Hashira only.',cost:500};
weaponData.katana={name:'Katana',type:'Melee',kind:'Blade',attack:'Dash Slash',damage:'20 slash / 10 wave',cooldown:'2.5s',range:'Dash + wave',primary:'Dash and slash · 20 dmg up close, then a slash-wave · 10 dmg · pierces 2. EXECUTION: skill instantly kills enemies under 10% HP. Skill depends on your skin: Plasma Knight · Chrono Breaker · Thunderstrike · Shadow Monarch = no skill · Blossom Vale = Blossom Waves · Frostbite = Trail of Ice · any other skin = Pale Moon.',skill:'Skin-exclusive skill',cost:150};
const segD=(px,py,x0,y0,x1,y1)=>{let dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1,u=clamp(((px-x0)*dx+(py-y0)*dy)/l,0,1);return Math.hypot(px-(x0+dx*u),py-(y0+dy*u))};
const angD=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
function kTarget(){let ex=enemies.filter(kExec);return ex.length?ex.reduce((a,b)=>Math.hypot(a.x-blue.x,a.y-blue.y)<Math.hypot(b.x-blue.x,b.y-blue.y)?a:b):nearestEnemy()}
function kFace(p){wAim=Math.atan2(p.y-blue.y,p.x-blue.x)}
function reflectProjectiles(){let sk=currentSkin();for(let q of enemyShots){if(!q||q.friendly)continue;let dx=q.x-blue.x,dy=q.y-blue.y,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d,len=Math.hypot(q.vx,q.vy)||1,dot=q.vx*nx+q.vy*ny;q.friendly=true;q.friendlyColor=sk.color;q.friendlyGlow=sk.glow;q.color=sk.color;q.vx=q.vx-2*dot*nx;q.vy=q.vy-2*dot*ny;if(Math.hypot(q.vx,q.vy)<1){q.vx=nx*len;q.vy=ny*len}sfx('block')}}
function kHit(e,amt,label,skill){if(!e||e.hp<=0)return;let sk=currentSkin(),x=e.x,y=e.y;reflectProjectiles();
 if(skill&&kExec(e)){kEx.push({x,y,life:.7,max:.7,a:Math.random()*3});ring(x,y,'#ffffff',150,skinRingStyle());ring(x,y,sk.accent,100,skinRingStyle());burst(x,y,'#ffffff',26,10,skinShape());burst(x,y,sk.color,18,8,skinShape());texts.push({x,y:y-50,text:'EXECUTED',color:'#ffffff',life:1.1});shake=Math.max(shake,16);damage(e,e.hp,x,y,'EXECUTE','#ffffff');return}
 damage(e,amt+pb(),x,y,label,sk.accent)}
function kGo(tx,ty,dur){kMv={sx:blue.x,sy:blue.y,tx:clamp(tx,62,W-62),ty:clamp(ty,62,H-62),t:0,dur};blue.vx=blue.vy=0}
function kJag(x0,y0,x1,y1){let p=[],n=9,dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1;for(let i=0;i<=n;i++){let o=i&&i<n?(Math.random()-.5)*36:0;p.push({x:x0+dx*i/n-dy/l*o,y:y0+dy*i/n+dx/l*o})}return p}
function katPrimary(){let t=nearestEnemy();if(!t)return;weaponCd=KAT.cd;kFace(t);let d=Math.hypot(t.x-blue.x,t.y-blue.y)||1,ux=(t.x-blue.x)/d,uy=(t.y-blue.y)/d,sk=currentSkin();wFire=1;
 ring(blue.x,blue.y,sk.glow,90,skinRingStyle());burst(blue.x,blue.y,sk.accent,14,6,skinShape());let run=clamp(d-(t.r+blue.r+30),0,190);kGo(blue.x+ux*run,blue.y+uy*run,.12);
 kMv.done=()=>{let close=[];slashes.push({x:blue.x,y:blue.y,angle:Math.atan2(uy,ux),life:.24,max:.24,color:sk.accent,radius:92});
  for(let e of enemies){if(e.hp<=0)continue;let dx=e.x-blue.x,dy=e.y-blue.y,dd=Math.hypot(dx,dy)||1;if(dd<125+Math.max(0,e.r-27)&&(dx*ux+dy*uy)/dd>.35){close.push(e);damage(e,KAT.slash+pb(),e.x,e.y,'KATANA SLASH',sk.accent)}}
  // slash wave (same wave as the Laser Blade): 10 dmg, pierces 2; enemies already cut up close are skipped
  sfx('projectile');slashWaves.push({x:blue.x+ux*32,y:blue.y+uy*32,vx:ux*620,vy:uy*620,dirX:ux,dirY:uy,life:.85,max:.85,hit:close.slice(),cap:2+close.length,frost:equippedSkin==='frost'});
  burst(blue.x+ux*48,blue.y+uy*48,sk.accent,18,5,skinShape());ring(blue.x,blue.y,sk.accent,70,skinRingStyle());shake=Math.max(shake,6)}}
function katSkill(){let key=katKey();if(!key){toast('SHADOW MONARCH HAS NO KATANA SKILL');return}let T=kTarget(),sk=currentSkin();if(!T)return;skillCd=KS[key].cd;wSkill=1;kFace(T);toast(KS[key].name.toUpperCase());ring(blue.x,blue.y,sk.glow,140,skinRingStyle());ring(blue.x,blue.y,sk.accent,90,skinRingStyle());burst(blue.x,blue.y,sk.accent,22,7,skinShape());
 if(key==='frost')ks={type:'frost',t:0,tgt:T,fired:false};
 else if(key==='plasma')ks={type:'plasma',t:0,n:0};
 else if(key==='chrono'){ks={type:'chrono',t:0,ln:0};timeStopActive=Math.max(timeStopActive,2);shake=Math.max(shake,10)}
 else if(key==='thunder'){let pool=enemies.filter(e=>e.hp>0),list=[],cx=blue.x,cy=blue.y;while(list.length<8&&pool.length){pool.sort((a,b)=>Math.hypot(a.x-cx,a.y-cy)-Math.hypot(b.x-cx,b.y-cy));let e=pool.shift();list.push(e);cx=e.x;cy=e.y}
  // balance: 8 dashes. Damage per dash grows with the number of targets: 7 for one (56 total), 16 for eight (128 total)
  ks={type:'thunder',t:0,i:0,list,dmg:[7,9,11,12,13,14,15,16][list.length-1],seq:Array.from({length:8},(_,i)=>list[i%list.length])}}
 else if(key==='blossom'){ks={type:'blossom',t:0,dur:10,x:blue.x,y:blue.y,R:Math.min(430,Math.max(340,Math.min(W,H)*.52)),cd:.3,left:20,bloom:0};kFlash=.42;shake=Math.max(shake,11);
   ring(blue.x,blue.y,'#ffb7d5',ks.R,'leaf');ring(blue.x,blue.y,'#fff0f6',ks.R*.72,'leaf');ring(blue.x,blue.y,'#ff6fae',ks.R*.42,'leaf');burst(blue.x,blue.y,'#ffd2e0',46,11,'leaf');burst(blue.x,blue.y,'#fff0f6',26,7,'leaf');burst(blue.x,blue.y,'#ff9fc1',18,5,'leaf')}
  else{ks={type:'pale',t:0,tgt:T,n:0,ang:0,fade:0};kIl=[0,1,2,3,4].map(i=>({a:i*TAU/5,lunge:0}))}}
// Blossom Waves field test: swords only drop for enemies standing inside it.
function inBlossomWave(x,y,z){return Math.hypot(x-z.x,y-z.y)<=z.R}
function kUpdate(dt){
 if(elapsed<=dt*1.5){ks=null;kInv=0;kMv=null;kWaves=[];kTr=[];kArcs=[];kBolts=[];kIl=[];kLn=[];kEx=[];kGh=[];kPetals=[];kFlash=0;kDark=0}
 if(state!=='playing')return;let sk=currentSkin();
 kInv=Math.max(0,kInv-dt);kFlash=Math.max(0,kFlash-dt);
 for(let a of [kWaves,kTr,kArcs,kBolts,kEx,kGh,kPetals])for(let o of a)o.life-=dt;
 kWaves=kWaves.filter(o=>o.life>0);kTr=kTr.filter(o=>o.life>0);kArcs=kArcs.filter(o=>o.life>0);kBolts=kBolts.filter(o=>o.life>0);kEx=kEx.filter(o=>o.life>0);kGh=kGh.filter(o=>o.life>0);kPetals=kPetals.filter(o=>o.life>0);
 kLn=kLn.filter(l=>!l.fin||elapsed-l.fin<.6);for(let il of kIl)il.lunge=Math.max(0,il.lunge-dt);
 if(!(ks&&ks.type==='chrono'))kDark=Math.max(0,kDark-dt*3);
 for(let e of enemies){if(e.kIce>0)e.kIce-=dt;if(e.waveIce>0)e.waveIce-=dt}
 for(let w of kWaves){w.x+=w.dx*1000*dt;w.y+=w.dy*1000*dt;if(Math.random()<.8)particles.push({x:w.x,y:w.y,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,life:.3,max:.3,size:2+Math.random()*2,color:Math.random()<.5?sk.color:sk.accent,shape:skinShape()});
  for(let e of enemies){if(e.hp<=0||w.hit.includes(e)||w.hit.length>=2)continue;if(Math.hypot(e.x-w.x,e.y-w.y)<e.r+38){w.hit.push(e);kHit(e,10,'KATANA WAVE',false);if(w.hit.length>=2)w.life=Math.min(w.life,.1)}}}
 // ice trail freezes anything that touches it
 for(let q of kTr)for(let e of enemies){if(e.hp<=0||e.frozen>0||e.kIce>0)continue;if(Math.hypot(e.x-q.x,e.y-q.y)<q.r+e.r*.8){e.frozen=3;e.kIce=3.5;e.attack=null;e.dashWarn=null;e.vx=e.vy=0;iceStart(e);texts.push({x:e.x,y:e.y-44,text:'FROZEN · 3s',color:'#baf6ff',life:.9});ring(e.x,e.y,sk.glow,100,skinRingStyle());burst(e.x,e.y,sk.accent,16,6,'shard')}}
 if(kMv){let m=kMv,px=blue.x,py=blue.y;m.t+=dt;let p=clamp(m.t/m.dur,0,1),q=1-Math.pow(1-p,2.2);blue.x=m.sx+(m.tx-m.sx)*q;blue.y=m.sy+(m.ty-m.sy)*q;blue.vx=blue.vy=0;kGh.push({x:blue.x,y:blue.y,life:.28,max:.28});
  if(m.hit)m.hit(px,py,blue.x,blue.y,p);if(p>=1){kMv=null;m.done&&m.done()}}
 // Blossom Waves: petal-bladed swords drift down, tracking their target until they land
 for(let p of kPetals){if(p.hit)continue;let tg=p.target;
  if(tg&&tg.hp>0){p.tx=tg.x;p.ty=tg.y;
   // target left the bloom field -> the sword dissolves instead of dropping
   if(!inBlossomWave(tg.x,tg.y,p.z)){p.hit=true;p.life=.3;burst(p.tx,p.ty-120,'#ffb7d5',10,5,'leaf');burst(p.tx,p.ty-120,'#fff0f6',6,4,'leaf');continue}}
  p.vy+=190*dt;p.y+=p.vy*dt;p.x+=(p.tx-p.x)*dt*5.2;p.spin=(p.spin||0)+dt*.45;
  if(p.y>=p.ty){p.hit=true;p.life=.24;
   ring(p.tx,p.ty,'#ff6fae',92,'leaf');ring(p.tx,p.ty,'#fff0f6',54,'leaf');
   blossomHits.push({x:p.tx,y:p.ty,life:.6,max:.6,rot:Math.random()*TAU,seed:Math.random()*TAU,scale:.9});
    for(let j=0;j<7;j++){let a=Math.random()*TAU,l=.45+Math.random()*.4;blossomPetals.push({x:p.tx,y:p.ty,vx:Math.cos(a)*(60+Math.random()*150),vy:Math.sin(a)*(60+Math.random()*150),life:l,max:l,a,rot:a,spin:(Math.random()-.5)*6,size:2+Math.random()*2.4,kind:j%3===0?'blossom':'petal',delay:0,grav:30})}
   kArcs.push({x:p.tx,y:p.ty,a:Math.random()*TAU,R:58,life:.28,max:.28,side:Math.random()<.5?1:-1,kind:'blossom'});
   for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-p.tx,e.y-p.ty)<e.r+30)kHit(e,5,'BLOSSOM WAVE',true)}
   shake=Math.max(shake,4)}}
 if(!ks)return;
 if(ks.type==='frost'){let T=ks.tgt;ks.t+=dt;
  if(!ks.fired){if(T.hp<=0){T=kTarget();if(!T){ks=null;return}ks.tgt=T}kFace(T);blue.vx*=.9;blue.vy*=.9;
   if(Math.random()<dt*45){let a=Math.random()*TAU;particles.push({x:blue.x+Math.cos(a)*110,y:blue.y+Math.sin(a)*110,vx:-Math.cos(a)*6,vy:-Math.sin(a)*6,life:.32,max:.32,size:2+Math.random()*2.5,color:Math.random()<.5?sk.color:sk.accent,shape:skinShape()})}
   if(ks.t>=1){ks.fired=true;let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;shake=Math.max(shake,8);ring(blue.x,blue.y,'#ffffff',130,skinRingStyle());
    kGo(blue.x+ux*(d+260),blue.y+uy*(d+260),.26);kMv.h=new Set();kMv.hit=(x0,y0,x1,y1)=>{let n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/14));for(let i=1;i<=n;i++)kTr.push({x:x0+(x1-x0)*i/n,y:y0+(y1-y0)*i/n,life:2,max:2,r:30});
     for(let e of enemies){if(e.hp<=0||kMv.h.has(e))continue;if(segD(e.x,e.y,x0,y0,x1,y1)<e.r+blue.r+6){kMv.h.add(e);kHit(e,KAT.frost,'FROST SLASH',true)}}};
    kMv.done=()=>{ring(blue.x,blue.y,sk.glow,120,skinRingStyle());burst(blue.x,blue.y,sk.accent,24,8,'shard');ks=null}}}}
 else if(ks.type==='plasma'){ks.t+=dt;
  if(ks.n<3&&ks.t>=ks.n*.24){let T=kTarget();if(!T){ks=null;return}ks.n++;kFace(T);let a=Math.atan2(T.y-blue.y,T.x-blue.x),big=ks.n===3,R=big?215:175;kGo(blue.x+Math.cos(a)*60,blue.y+Math.sin(a)*60,.08);wFire=1;
   kArcs.push({x:blue.x,y:blue.y,a,R,life:.34,max:.34,side:ks.n%2?1:-1,big,kind:'plasma'});burst(blue.x+Math.cos(a)*90,blue.y+Math.sin(a)*90,sk.accent,big?26:16,9,skinShape());shake=Math.max(shake,big?14:8);ring(blue.x,blue.y,sk.glow,R,skinRingStyle());
   for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-blue.x,e.y-blue.y)<R+e.r&&angD(Math.atan2(e.y-blue.y,e.x-blue.x),a)<(big?1.5:1.1))kHit(e,KAT.phantom,'PHANTOM SLASH',true)}}
  if(ks.n>=3&&ks.t>.9)ks=null}
 else if(ks.type==='chrono'){ks.t+=dt;kDark=Math.min(1,kDark+dt*4);
  if(ks.t<2&&ks.t>=ks.ln*.11){ks.ln++;let al=enemies.filter(e=>e.hp>0),e=al.length?al[Math.floor(Math.random()*al.length)]:null;kLn.push({x:e?e.x+(Math.random()-.5)*50:Math.random()*W,y:e?e.y+(Math.random()-.5)*50:Math.random()*H,a:Math.random()*Math.PI,t0:elapsed});shake=Math.max(shake,3);if(e)burst(e.x,e.y,sk.accent,6,5,'shard')}
  if(ks.t>=2){kFlash=.7;for(let l of kLn)l.fin=elapsed;for(let e of enemies.filter(e=>e.hp>0)){ring(e.x,e.y,sk.glow,160,skinRingStyle());burst(e.x,e.y,'#ffffff',20,10,'shard');kHit(e,50,'FRACTURED TIME',true)}shake=26;toast('TIME RESUMES');ks=null}}
 else if(ks.type==='thunder'){ks.t+=dt;
  if(ks.i<8&&ks.t>=.3+ks.i*.5){let T=ks.seq[ks.i];ks.i++;if(!T||T.hp<=0)T=nearestEnemy();
   if(T){let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,sx=blue.x,sy=blue.y,ex=clamp(T.x+ux*135,62,W-62),ey=clamp(T.y+uy*135,62,H-62);kFace(T);kGo(ex,ey,.13);
    kMv.hit=(x0,y0,x1,y1,p)=>{if(p>=.5&&!kMv.did){kMv.did=1;kHit(T,ks?ks.dmg:10,'THUNDERCLAP',true)}};
    kBolts.push({pts:kJag(sx,sy,ex,ey),life:.35});kFlash=.22;shake=Math.max(shake,10);ring(sx,sy,sk.glow,110,skinRingStyle());ring(ex,ey,'#ffffff',90,skinRingStyle());burst(sx,sy,sk.accent,14,9,'spark')}}
  if(ks.i>=8&&ks.t>=4.1)ks=null}
 else if(ks.type==='blossom'){let z=ks;z.t+=dt;z.cd-=dt;z.bloom=Math.min(1,(z.bloom||0)+dt*2.4);
  // enemies standing in the cherry field are slowed 70%
  for(let e of enemies){if(e.hp>0&&inBlossomWave(e.x,e.y,z)){e.blossomSlow=Math.max(e.blossomSlow||0,.3);e.blossomSlowMul=Math.min(e.blossomSlowMul||1,.3)}}
  if(z.t<z.dur&&z.left>0&&z.cd<=0){let inside=enemies.filter(e=>e.hp>0&&inBlossomWave(e.x,e.y,z));
   if(inside.length){let e=inside[Math.floor(Math.random()*inside.length)];z.left--;z.cd=.5;
    let tx=e.x+(Math.random()-.5)*18,ty=e.y+(Math.random()-.5)*14;
    kPetals.push({x:tx+(Math.random()-.5)*34,y:ty-370,ty,tx,vy:70,life:3,hit:false,target:e,spin:Math.random()*TAU,z:{x:z.x,y:z.y,R:z.R}});
    ring(tx,ty-370,'#ffd2e0',30,'leaf');burst(tx,ty-370,'#fff0f6',7,4,'leaf')}
   else z.cd=.2}
  if(z.t>=z.dur&&z.left>0)z.left=0;
  if(z.t>=z.dur+2.8)ks=null}
 else if(ks.type==='pale'){ks.t+=dt;let T=ks.tgt;ks.fade=Math.min(1,ks.t/.45);ks.ang+=dt*.9;
  if(T.hp<=0&&!ks.done){let nx=ks.n<10?kTarget():null;if(nx){T=ks.tgt=nx}else{ks.done=ks.t;ks.n=10}}
  if(ks.n<10&&ks.t>=.55+ks.n*.17){let il=kIl[ks.n%5],sx=T.x+Math.cos(il.a+ks.ang)*125,sy=T.y+Math.sin(il.a+ks.ang)*125,dd=Math.hypot(T.x-sx,T.y-sy)||1,ux=(T.x-sx)/dd,uy=(T.y-sy)/dd;Object.assign(il,{lunge:.2,sx,sy,ex:T.x+ux*115,ey:T.y+uy*115,ux,uy,pend:true,side:ks.n<5?1:-1});ks.n++;ring(sx,sy,sk.accent,60,skinRingStyle())}
  for(let il of kIl)if(il.pend&&il.lunge<=.1){il.pend=false;let a0=Math.atan2(il.uy,il.ux);kArcs.push({x:T.x,y:T.y,a:a0+Math.PI,R:72,life:.3,max:.3,side:il.side,kind:'moon',line:[Math.cos(a0+.6*il.side),Math.sin(a0+.6*il.side)]});shake=Math.max(shake,5);burst(T.x,T.y,sk.accent,10,8,skinShape());kHit(T,KAT.moon,'MOON SLASH',true)}
  if(ks.n>=10&&ks.t>=Math.min(.55+10*.17+.15,(ks.done||99)+.25)){for(let il of kIl){let x=T.x+Math.cos(il.a+ks.ang)*125,y=T.y+Math.sin(il.a+ks.ang)*125;ring(x,y,sk.accent,70,skinRingStyle());burst(x,y,sk.accent,12,6,skinShape())}kIl=[];kInv=kInvMax=3;ring(blue.x,blue.y,sk.glow,130,skinRingStyle());texts.push({x:blue.x,y:blue.y-48,text:'INVINCIBLE · 3s',color:sk.accent,life:1});ks=null}}}
function kCrescent(x,y,a,R,w,fill,stroke,al){ctx.save();ctx.globalAlpha=Math.max(0,al);ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,R,a-w,a+w);ctx.arc(x-Math.cos(a)*R*.38,y-Math.sin(a)*R*.38,R*.85,a+w*.92,a-w*.92,true);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
// cherry-flower zone: 5 rounded petals, radius varies with angle
// Blossom Waves sword: real curved katana (blade, hamon, tsuba, wrapped hilt) wreathed in petals
function drawPetalSword(x,y,rot,fade,prog,sp){
 let t=elapsed;ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(1.18,1.18);ctx.globalAlpha=fade;
 // soft petal aura around the falling blade (single cheap gradient, no shadowBlur)
 ctx.save();ctx.globalCompositeOperation='lighter';
 let halo=ctx.createLinearGradient(0,-34,0,50);halo.addColorStop(0,'rgba(255,240,246,0)');halo.addColorStop(.45,'rgba(255,183,213,.3)');halo.addColorStop(1,'rgba(255,111,174,.05)');
 ctx.fillStyle=halo;ctx.beginPath();ctx.ellipse(0,8,9,44,0,0,TAU);ctx.fill();ctx.restore();
 // blade (tip down, gentle katana curve)
 ctx.fillStyle='#eaf7ff';
 ctx.beginPath();ctx.moveTo(-2.1,-4);ctx.bezierCurveTo(-3.1,13,-1.3,33,1.2,47);ctx.bezierCurveTo(3.1,31,3.4,12,2.2,-4);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#9fb9c8';ctx.lineWidth=.8;ctx.stroke();
 // hamon temper line
 ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-1.5,-1);for(let i2=1;i2<=7;i2++){let u=i2/7;ctx.lineTo(-1.3+Math.sin(u*9)*.9,4+u*38)}ctx.stroke();
 // glowing cutting edge
 ctx.strokeStyle='#ffb7d5';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(-2.1,-4);ctx.bezierCurveTo(-3.1,13,-1.3,33,1.2,47);ctx.stroke();
 // tsuba (guard)
 ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.ellipse(0,-5,7.2,2.5,0,0,TAU);ctx.fill();
 ctx.fillStyle='#8a5a2b';ctx.beginPath();ctx.ellipse(0,-5,5.2,1.6,0,0,TAU);ctx.fill();
 drawSakura(0,-5,2.2,t*3,'#fff0f6',1,'#ff6fae');
 // wrapped hilt
 ctx.fillStyle='#33192a';ctx.fillRect(-2.6,-20,5.2,15);
 ctx.strokeStyle='#ffb7d5';ctx.lineWidth=1;for(let i2=0;i2<4;i2++){let yy=-18.6+i2*3.6;ctx.beginPath();ctx.moveTo(-2.6,yy);ctx.lineTo(2.6,yy+2);ctx.moveTo(2.6,yy);ctx.lineTo(-2.6,yy+2);ctx.stroke()}
 ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(0,-21,2.2,0,TAU);ctx.fill();
 // petals caught along the blade & trailing above the hilt
 ctx.globalAlpha=fade*.95;
 drawSakuraPetal(-3.6,-9,2.8,-.5+t*.3,'#ffd2e0',1);drawSakuraPetal(3.1,7,2.4,.6-t*.2,'#ff9fc1',.95);
 for(let i2=0;i2<2;i2++){let ph=((t*.55+i2*.45)%1),yy=-26-ph*78,xx=Math.sin(t*2+i2*1.7)*10;drawSakuraPetal(xx,yy,2.6,t*.8+i2,'#ffd2e0',(1-ph)*.8)}
 drawCherryLeaf(2.6,-15,3.4,.9+t*.2,.7,'#7ecf8a','#3f8a52');
 ctx.restore();
}
function drawKatanaFx(){let sk=currentSkin(),id=equippedSkin,acc=prismAcc(sk,id),t=elapsed;if(!(kDark>0||kLn.length||kTr.length||kWaves.length||kArcs.length||kBolts.length||kEx.length||kGh.length||kPetals.length||kFlash>0||kInv>0||ks))return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 if(kDark>0){ctx.globalAlpha=kDark*.28*(accFlash?1:0);ctx.fillStyle='#02121a';ctx.fillRect(0,0,W,H)}
 for(let q of kTr){let a=clamp(q.life/q.max,0,1),g=sk.color;if(!Q.lite){g=ctx.createRadialGradient(q.x,q.y,2,q.x,q.y,q.r);g.addColorStop(0,'#ffffff');g.addColorStop(.5,sk.color);g.addColorStop(1,'rgba(0,0,0,0)')}ctx.globalAlpha=a*(Q.lite?.25:.55);ctx.fillStyle=g;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,TAU);ctx.fill();ctx.globalAlpha=a;ctx.strokeStyle=acc;ctx.lineWidth=1.5;ctx.beginPath();for(let i=0;i<6;i++){let w=i*Math.PI/3+q.x;ctx.moveTo(q.x,q.y);ctx.lineTo(q.x+Math.cos(w)*q.r*.7,q.y+Math.sin(w)*q.r*.7)}ctx.stroke()}
 for(let g of kGh){ctx.globalAlpha=clamp(g.life/g.max,0,1)*.4;ctx.fillStyle=sk.color;ctx.shadowBlur=14;ctx.shadowColor=sk.glow;ctx.beginPath();ctx.arc(g.x,g.y,blue.r,0,TAU);ctx.fill()}
 for(let l of kLn){let dr=clamp((elapsed-l.t0)/.12,0,1),fade=l.fin?clamp(1-(elapsed-l.fin)/.6,0,1):1,c=Math.cos(l.a),s=Math.sin(l.a),L=Math.hypot(W,H);ctx.globalAlpha=fade;ctx.shadowBlur=18;ctx.shadowColor=sk.glow;ctx.strokeStyle=sk.color;ctx.lineWidth=l.fin?7*fade+1:3;ctx.beginPath();ctx.moveTo(l.x-c*L*dr,l.y-s*L*dr);ctx.lineTo(l.x+c*L*dr,l.y+s*L*dr);ctx.stroke();ctx.strokeStyle='#ffffff';ctx.lineWidth=l.fin?3:1.2;ctx.stroke()}
 for(let w of kWaves){ctx.shadowBlur=22;ctx.shadowColor=sk.glow;let a=clamp(w.life/.3,0,1);kCrescent(w.x,w.y,w.ang,46,1,sk.color,acc,a);kCrescent(w.x-w.dx*24,w.y-w.dy*24,w.ang,40,.85,sk.glow,acc,a*.4)}
 for(let r of kArcs){let p=1-r.life/r.max,R=r.R*(.55+.45*Math.min(1,p*3)),al=1-p,w=r.kind==='moon'?.9:r.big?1.5:1.1;ctx.shadowBlur=24;ctx.shadowColor=sk.glow;for(let j=0;j<3;j++)kCrescent(r.x,r.y,r.a+(r.side||0)*j*.2,R,w,j?sk.glow:sk.color,j?sk.color:'#ffffff',al*(1-j*.3));
  if(r.line){ctx.globalAlpha=al;ctx.strokeStyle='#ffffff';ctx.lineWidth=7*al+1;ctx.shadowBlur=24;ctx.beginPath();ctx.moveTo(r.x-r.line[0]*100,r.y-r.line[1]*100);ctx.lineTo(r.x+r.line[0]*100,r.y+r.line[1]*100);ctx.stroke()}
  if(r.big){ctx.globalAlpha=al;ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(r.x+Math.cos(r.a-.9)*R*1.1,r.y+Math.sin(r.a-.9)*R*1.1);ctx.lineTo(r.x+Math.cos(r.a+.9)*R*1.1,r.y+Math.sin(r.a+.9)*R*1.1);ctx.stroke()}}
 for(let b of kBolts){let a=clamp(b.life/.35,0,1);ctx.shadowBlur=26;ctx.shadowColor=sk.glow;for(let pass=0;pass<2;pass++){ctx.globalAlpha=a;ctx.strokeStyle=pass?'#ffffff':sk.color;ctx.lineWidth=pass?2:7;ctx.beginPath();b.pts.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](p.x,p.y));ctx.stroke()}}
 for(let x of kEx){let p=1-x.life/x.max,L=130*Math.min(1,p*4);ctx.globalAlpha=1-p;ctx.shadowBlur=24;ctx.shadowColor='#ffffff';for(let k=0;k<2;k++){let q=x.a+k*1.2+.4;ctx.strokeStyle=k?sk.color:'#ffffff';ctx.lineWidth=5-2*p;ctx.beginPath();ctx.moveTo(x.x-Math.cos(q)*L,x.y-Math.sin(q)*L);ctx.lineTo(x.x+Math.cos(q)*L,x.y+Math.sin(q)*L);ctx.stroke()}}
 if(ks&&ks.type==='blossom'){let z=ks,R=z.R*(.55+.45*z.bloom),rot=t*.18,lifeA=z.t>z.dur?Math.max(0,1-(z.t-z.dur)/2.8):1;
  ctx.save();ctx.globalAlpha=lifeA;
  // spring glow under the whole field (2 gradients per frame, no shadowBlur)
  let zg=ctx.createRadialGradient(z.x,z.y,R*.08,z.x,z.y,R*1.05);zg.addColorStop(0,'rgba(255,255,255,.10)');zg.addColorStop(.55,'rgba(255,196,222,.10)');zg.addColorStop(1,'rgba(255,111,174,0)');ctx.fillStyle=zg;ctx.beginPath();ctx.arc(z.x,z.y,R*1.05,0,TAU);ctx.fill();
  // scalloped petal rim (single path, cheap layered strokes)
  ctx.globalCompositeOperation='lighter';
  let rim=()=>{ctx.beginPath();for(let i=0;i<=72;i++){let a=rot+i/72*TAU,rr=R+Math.sin(a*10-rot*3)*7+Math.sin(a*3+rot*2)*4,px=z.x+Math.cos(a)*rr,py=z.y+Math.sin(a)*rr;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath()};
  rim();ctx.strokeStyle='rgba(255,183,213,.95)';ctx.lineWidth=3.6;ctx.stroke();
  ctx.strokeStyle='#ff6fae';ctx.lineWidth=13;ctx.globalAlpha=lifeA*(.16+.05*Math.sin(t*3.2));ctx.stroke();
  ctx.strokeStyle='#ffd2e0';ctx.lineWidth=6;ctx.globalAlpha=lifeA*(.34+.10*Math.sin(t*3.2));ctx.stroke();
  ctx.globalAlpha=lifeA;
  ctx.globalAlpha=lifeA*.16;ctx.strokeStyle='#ffd2e0';ctx.lineWidth=1.4;ctx.setLineDash([3,9]);ctx.lineDashOffset=-t*24;
  ctx.beginPath();ctx.arc(z.x,z.y,R*.34,0,TAU);ctx.stroke();ctx.beginPath();ctx.arc(z.x,z.y,R*.68,0,TAU);ctx.stroke();
  ctx.setLineDash([]);ctx.lineDashOffset=0;
  // blossoms + leaves studding the rim
  ctx.globalCompositeOperation='source-over';
  for(let i=0;i<6;i++){let a=rot*1.4+i*TAU/6,rr=R+Math.sin(t*2+i)*4,px=z.x+Math.cos(a)*rr,py=z.y+Math.sin(a)*rr;
   if(i%2===0)drawSakura(px,py,6.2,a+t*.4,'#ffd2e0',.9*lifeA,'#fff5b0');
   else drawCherryLeaf(px,py,5.6,a+Math.PI/2+t*.3,.8*lifeA,'#4fae5c','#2a7a3a')}
  // petals, leaves + pollen drifting inside the field
  for(let i=0;i<8;i++){let ph=((t*.3+i/8)%1),px=z.x+Math.sin(i*1.7+t*.6)*R*.92,py=z.y-R+ph*R*2;
   if(Math.hypot(px-z.x,py-z.y)<R)drawSakuraPetal(px,py,3.2,Math.sin(t+i)*.9+i,i%3===0?'#ff9fc1':'#ffd7e6',.5*(1-Math.abs(ph-.5)*1.2)*lifeA)}
  for(let i=0;i<3;i++){let ph=((t*.22+i/3)%1),px=z.x+Math.cos(i*1.9-t*.4)*R*.74,py=z.y-R*.9+ph*R*1.8;
   if(Math.hypot(px-z.x,py-z.y)<R)drawCherryLeaf(px,py,3.6,Math.sin(t*.8+i)+i,.36*(1-Math.abs(ph-.5)*1.1)*lifeA,'#7ecf8a','#3f8a52')}
  for(let i=0;i<4;i++){let ph=((t*.24+i/4)%1),px=z.x+Math.cos(i*1.7+t*.3)*R*.66,py=z.y+R*.7-ph*R*1.4;
   if(Math.hypot(px-z.x,py-z.y)<R)drawPollen(px,py,1.2+Math.sin(t*4+i)*.4,.45*(1-ph)*lifeA,i%2?'#fff3b0':'#ffd2e0')}
  drawButterfly(z.x+Math.cos(t*.5)*R*.5,z.y+Math.sin(t*.42)*R*.38,7,t*.15,t*7,.6*lifeA,'#ff9ec7','#fff0f6');
  // petal wind arcs + center sigil + remaining blade readout
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.28*lifeA;ctx.strokeStyle='#ffd2e0';ctx.lineWidth=1.5;
  for(let i=0;i<2;i++){let a0=rot*1.6+i*Math.PI;ctx.beginPath();ctx.arc(z.x,z.y,R*.54,a0,a0+1.15);ctx.stroke()}
  ctx.globalAlpha=.5*lifeA;ctx.strokeStyle='#ff6fae';ctx.lineWidth=2;ctx.beginPath();ctx.arc(z.x,z.y,R*.12,0,TAU);ctx.stroke();
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.85*lifeA;ctx.fillStyle='#fff0f6';ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.fillText('BLOSSOM WAVES · '+z.left+' / 20',z.x,z.y-R*.84);
  ctx.restore();}
 if(ks&&ks.type==='frost'&&!ks.fired){let T=ks.tgt,p=clamp(ks.t,0,1);ctx.globalAlpha=.5+.5*p;ctx.strokeStyle=acc;ctx.lineWidth=3;ctx.shadowBlur=14;ctx.shadowColor=sk.glow;ctx.beginPath();ctx.arc(T.x,T.y,T.r+60-40*p,0,TAU);ctx.stroke();for(let i=0;i<4;i++){let q=i*Math.PI/2+t*2;ctx.beginPath();ctx.moveTo(T.x+Math.cos(q)*(T.r+8),T.y+Math.sin(q)*(T.r+8));ctx.lineTo(T.x+Math.cos(q)*(T.r+24),T.y+Math.sin(q)*(T.r+24));ctx.stroke()}ctx.setLineDash([10,10]);ctx.globalAlpha=.4;ctx.beginPath();ctx.moveTo(blue.x,blue.y);ctx.lineTo(T.x,T.y);ctx.stroke();ctx.setLineDash([])}
 if(ks&&ks.type==='thunder'){ctx.shadowBlur=14;ctx.shadowColor=sk.glow;ctx.strokeStyle=acc;ctx.fillStyle='#ffffff';ctx.font='bold 14px Segoe UI';ctx.textAlign='center';ctx.lineWidth=2;ks.seq.forEach((T,i)=>{if(i<ks.i||!T||T.hp<=0)return;ctx.globalAlpha=.6+.4*Math.sin(t*20+i);ctx.beginPath();ctx.arc(T.x,T.y,T.r+12+Math.sin(t*12)*2,0,TAU);ctx.stroke();ctx.fillText(i+1,T.x+Math.cos(i*1.3)*(T.r+24),T.y+Math.sin(i*1.3)*(T.r+24)+5)})}
 if(ks&&ks.type==='pale'){let T=ks.tgt;if(T.hp>0||ks.done!==undefined){for(let il of kIl){let ang=il.a+ks.ang,pp=il.lunge>0?1-il.lunge/.2:0,lp=pp>0?Math.sin(Math.PI*pp):0,ee=1-Math.pow(1-pp,2),x=pp>0?il.sx+(il.ex-il.sx)*ee:T.x+Math.cos(ang)*125,y=pp>0?il.sy+(il.ey-il.sy)*ee:T.y+Math.sin(ang)*125,g=ctx.createRadialGradient(x-8,y-8,2,x,y,blue.r*1.1);g.addColorStop(0,'#ffffff');g.addColorStop(.35,sk.color);g.addColorStop(1,sk.glow);ctx.globalAlpha=ks.fade*.72;ctx.shadowBlur=22;ctx.shadowColor=sk.glow;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,blue.r,0,TAU);ctx.fill();ctx.strokeStyle=acc;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,blue.r+5,0,TAU);ctx.stroke();kCrescent(x,y,ang+Math.PI,12,1,'#ffffff',acc,ks.fade*.9);
   if(pp>0){ctx.globalAlpha=1-pp*.5;ctx.shadowBlur=26;ctx.strokeStyle=sk.color;ctx.lineWidth=9*(1-pp*.6);ctx.beginPath();ctx.moveTo(il.sx,il.sy);ctx.lineTo(x,y);ctx.stroke();ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.stroke();let sa=Math.atan2(il.uy,il.ux)+il.side*(1.2-2.4*pp);ctx.globalAlpha=1;ctx.strokeStyle='#ffffff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x+Math.cos(sa)*blue.r,y+Math.sin(sa)*blue.r);ctx.lineTo(x+Math.cos(sa)*(blue.r+58),y+Math.sin(sa)*(blue.r+58));ctx.stroke();ctx.strokeStyle=sk.color;ctx.lineWidth=2;ctx.stroke()}}
  ctx.globalAlpha=ks.fade;ctx.strokeStyle=acc;ctx.lineWidth=2;ctx.setLineDash([6,8]);ctx.beginPath();ctx.arc(T.x,T.y,125,0,TAU);ctx.stroke();ctx.setLineDash([]);kCrescent(T.x,T.y-T.r-72,-1.57+Math.sin(t*3)*.2,20,1.2,'#ffffff',acc,ks.fade)}}
 for(let p of kPetals){if(p.hit)continue;let prog=clamp(1-(p.ty-p.y)/370,0,1);
  // target reticle with orbiting petals
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.6;ctx.strokeStyle='#ffb7d5';ctx.lineWidth=1.6;ctx.shadowBlur=14;ctx.shadowColor='#ff6fae';ctx.setLineDash([4,6]);ctx.lineDashOffset=-t*22;ctx.beginPath();ctx.arc(p.tx,p.ty,10+prog*16,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;
  for(let i=0;i<3;i++){let a=t*1.6+i*TAU/3;drawSakuraPetal(p.tx+Math.cos(a)*(13+prog*15),p.ty+Math.sin(a)*(13+prog*15),2.6,a+t,'#ffd2e0',.6)}
  // falling shaft of petals
  ctx.fillStyle='rgba(255,183,213,'+(0.10+prog*0.16)+')';ctx.fillRect(p.tx-2.2,p.y-40,4.4,p.ty-p.y+40);
  for(let i=0;i<2;i++){let ph=((t*.7+i*.5)%1);drawSakuraPetal(p.x+Math.sin(t*2+i*2)*14,p.y-30-ph*60,2.4,t+i,'#ffd2e0',.5*(1-ph))}
  ctx.restore();
  drawPetalSword(p.x,p.y,Math.sin(t*1.5+(p.spin||0))*.2,.96,prog,p.spin);
 }
 if((kInv>0||(ks&&(ks.type!=='blossom'||ks.t<.7)))){ctx.globalAlpha=.5+.3*Math.sin(t*14);ctx.strokeStyle=acc;ctx.lineWidth=3;ctx.shadowBlur=22;ctx.shadowColor=sk.glow;ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+13,0,TAU);ctx.stroke();ctx.globalAlpha=.14;ctx.fillStyle=sk.glow;ctx.fill();if(kInv>0){ctx.globalAlpha=.9;ctx.lineWidth=4;ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+20,-1.5708,-1.5708+TAU*kInv/kInvMax);ctx.stroke()}}
 if(kFlash>0){ctx.globalAlpha=Math.min(.8,kFlash*1.6)*flashMul();ctx.fillStyle=id==='thunder'?'#fff7b0':(id==='blossom'?'#ffe0ee':'#e8ffff');ctx.fillRect(0,0,W,H)}
 ctx.restore()}
function drawKatanaUI(b){let sk=currentSkin(),id=equippedSkin,R=b.r,t=elapsed,col=sk.color,glow=sk.glow,acc=prismAcc(sk,id),k=wMotif[id]||'dia',ready=weaponCd<=0,sw=wFire>0?Math.sin((1-wFire)*Math.PI):0,bo=Math.max(wFire,wSkill);
 ctx.save();ctx.translate(b.x,b.y);ctx.lineCap='round';ctx.lineJoin='round';
 let fr=clamp(1-weaponCd/KAT.cd,0,1);ctx.save();ctx.rotate(wAim);ctx.lineWidth=3;ctx.shadowBlur=0;ctx.strokeStyle=glow;ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(0,0,R+29,-.6,.6);ctx.stroke();ctx.globalAlpha=ready?.55+.3*Math.sin(t*8):.9;ctx.strokeStyle=acc;ctx.shadowBlur=12;ctx.shadowColor=glow;ctx.beginPath();ctx.arc(0,0,R+29,-.6,-.6+1.2*fr);ctx.stroke();ctx.restore();
 ctx.globalAlpha=ready?1:.8;ctx.rotate(wAim+.95-2.1*sw+Math.sin(t*2)*.04);
 ctx.shadowBlur=8;ctx.shadowColor=glow;ctx.strokeStyle='#0d2238';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(R-6,0);ctx.lineTo(R+12,0);ctx.stroke();ctx.strokeStyle=acc;ctx.lineWidth=1.5;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(R-3+i*4.5,-3);ctx.lineTo(R+1+i*4.5,3);ctx.stroke()}
 ctx.save();ctx.translate(R+14,0);ctx.rotate(Math.PI/2);wShape(k,5.5,col,acc,glow);ctx.restore();
 let L=62+10*bo,x0=R+17;ctx.shadowBlur=20+14*bo;ctx.shadowColor=glow;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x0,-3.2);ctx.quadraticCurveTo(x0+L*.6,-6,x0+L,-1);ctx.quadraticCurveTo(x0+L*.6,.8,x0,3.2);ctx.closePath();ctx.fill();
 ctx.shadowBlur=6;ctx.strokeStyle='#ffffff';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x0+2,-.4);ctx.quadraticCurveTo(x0+L*.6,-3,x0+L*.95,-1);ctx.stroke();ctx.strokeStyle=acc;ctx.lineWidth=1.4;
 if(id==='thunder'){ctx.beginPath();ctx.moveTo(x0+3,0);for(let i=1;i<=8;i++)ctx.lineTo(x0+L*i/8.5,(i%2?-1:1)*(3.2-i*.15)-2);ctx.stroke()}
 else if(id==='frost'){for(let i=0;i<4;i++){let u=x0+L*(.2+i*.2);ctx.beginPath();ctx.moveTo(u,-4);ctx.lineTo(u+3,-10-2*(i%2));ctx.lineTo(u+6,-4);ctx.stroke()}}
 else if(id==='plasma'){for(let i=0;i<3;i++){ctx.globalAlpha=.5+.4*Math.sin(t*10+i);ctx.beginPath();ctx.arc(x0+L*(.3+i*.25),8+Math.sin(t*5+i)*3,2.2,0,TAU);ctx.stroke()}ctx.globalAlpha=1}
 else if(id==='chrono'){ctx.beginPath();for(let i=0;i<6;i++){let u=x0+L*(.1+i*.15);ctx.moveTo(u,-4.4);ctx.lineTo(u,-7.5)}ctx.stroke()}
 else if(k==='sun'){ctx.beginPath();ctx.moveTo(x0+L,-1);ctx.lineTo(x0+L+8+3*Math.sin(t*18),-4);ctx.stroke()}
 ctx.restore()}
{const _fpK=firePrimary,_skK=useSkill,_upK=update,_uhK=updateHud,_dwu=drawWeaponUI,_dwe=drawWeaponEffects,_det=drawEnemyTag,_dkk=damage;
 firePrimary=function(){if(equippedWeapon!=='katana')return _fpK();let free=equippedSkin==='frost'&&frostScreenT>0&&katanaNoCdUses>0;if(state!=='playing'||(weaponCd>0&&!free)||(kMv&&!free)||(ks&&ks.type!=='blossom'&&!free))return;if(free){if(!nearestEnemy())return;katanaNoCdUses=Math.max(0,katanaNoCdUses-1);kMv=null;ks=null;katPrimary();weaponCd=0;skillCd=0;}else katPrimary()};
 useSkill=function(){if(equippedWeapon!=='katana')return _skK();let free=equippedSkin==='frost'&&frostScreenT>0&&katanaNoCdUses>0;if(state!=='playing'||(skillCd>0&&!free)||(ks&&!free)||(kMv&&!free))return;if(free){if(!kTarget())return;katanaNoCdUses=Math.max(0,katanaNoCdUses-1);kMv=null;ks=null;katSkill();weaponCd=0;skillCd=0;}else katSkill()};
 update=function(dt){_upK(dt);kUpdate(dt)};
 drawWeaponUI=function(b){if(equippedWeapon==='katana'){drawKatanaUI(b);return}_dwu(b)};
 drawWeaponEffects=function(){_dwe();drawKatanaFx()};
 updateHud=function(){_uhK();if(equippedWeapon!=='katana'||equippedSkin==='projection')return;let key=katKey(),s=key?KS[key]:null;if(!s){$('abilityLabel').textContent='NO KATANA SKILL';$('weaponHud').textContent='WEAPON: KATANA';$('dashfill').style.width='0%';$('dashstate').textContent='SHADOW MONARCH';return}$('abilityLabel').textContent=s.name.toUpperCase();$('weaponHud').textContent='WEAPON: KATANA · EXECUTION';$('dashfill').style.width=(clamp(1-skillCd/s.cd,0,1)*100)+'%';$('dashstate').textContent=skillCd<=0?'READY':skillCd.toFixed(1)+'s · RECHARGING'};
 // Execution marker over the head of any enemy at or below 10% HP
 drawEnemyTag=function(e){_det(e);if(equippedWeapon!=='katana'||!kExec(e))return;let y=(e.type==='master'?Math.max(e.y-e.r-24,70):e.y-e.r-24)-(enemyWarn(e)!==null?66:32),p=1+.12*Math.sin(elapsed*10);ctx.save();ctx.translate(e.x,y);ctx.scale(p,p);ctx.shadowBlur=16;ctx.shadowColor='#ff174f';ctx.fillStyle='#2b0d18ee';ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.beginPath();ctx.rect(-36,-10,72,20);ctx.fill();ctx.stroke();ctx.fillStyle='#ffffff';ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.fillText('☠ EXECUTE',0,4);ctx.restore()};
 // Illusions, katana dashes and the Pale Moon window protect the player
 damage=function(t,a,x,y,l,c){if(t===blue&&!_forceFrostDrain&&(kInv>0||(ks&&(ks.type!=='blossom'||ks.t<.7))||(kMv&&l==='IMPACT')))return;return _dkk(t,a,x,y,l,c)}}

/* ===== MOMENTUM + SMARTER ENEMIES ===== */
// Enemies no longer avoid hazardous zones (Toxic Cloud, Flame Trail, Blackhole, slashes, meteors, ice, ...) or incoming projectiles.
// They still avoid walls, spread out, and retreat when badly hurt, and hold their attacks while the player is invincible.
function enemyBrain(dt){
 if(state!=='playing'||timeStopActive>0)return;
 let alive=enemies.filter(e=>e.hp>0);
 for(let e of alive){if(e.type==='master'||e.type==='brute'||e.type==='sniper'||e.type==='detonator'||e.frozen>0)continue;
  if(e.type&&(kInv>0||(ks&&(ks.type!=='blossom'||ks.t<.7)))){e.attackCd=Math.max(e.attackCd||0,.4);e.specialCd=Math.max(e.specialCd||0,.4)}
  if(e.dash>0||e.attack||e.dashWarn)continue;
  let fx=0,fy=0,dp=Math.hypot(blue.x-e.x,blue.y-e.y)||1;
  if(e.hp/e.max<.1&&dp<300){fx-=(blue.x-e.x)/dp*.6;fy-=(blue.y-e.y)/dp*.6}
  for(let o of alive){if(o===e)continue;let dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy)||1;if(d<110){fx+=dx/d*(1-d/110)*.8;fy+=dy/d*(1-d/110)*.8}}
  let m=e.r+35,z=130;if(e.x-m<z)fx+=1.2*(1-(e.x-m)/z);if(W-m-e.x<z)fx-=1.2*(1-(W-m-e.x)/z);if(e.y-m<z)fy+=1.2*(1-(e.y-m)/z);if(H-m-e.y<z)fy-=1.2*(1-(H-m-e.y)/z);
  e.vx+=fx*60*dt;e.vy+=fy*60*dt}}
{const _ub=update;update=function(dt){enemyBrain(dt);_ub(dt)}}

/* ===== INFINITE · next-wave countdown (player keeps position between waves) ===== */
{const wt=document.createElement('div');wt.id='waveTimer';wt.style.cssText='position:fixed;left:50%;top:24%;transform:translateX(-50%);text-align:center;pointer-events:none;z-index:6;display:none;font-family:"Segoe UI",sans-serif;font-weight:800;letter-spacing:.2em;color:#baf8ff;text-shadow:0 0 18px #00cfff,0 0 40px #0077ff';document.body.appendChild(wt);
 const _uw=update;update=function(dt){_uw(dt);let on=gameMode==='infinite'&&state==='playing'&&infiniteIntermission>0;if(!on){if(wt.style.display!=='none')wt.style.display='none';return}
  let n=Math.ceil(infiniteIntermission),f=infiniteIntermission-Math.floor(infiniteIntermission),sc=1+.35*(f>0?f:0);
  wt.style.display='block';wt.innerHTML='<div style="font-size:15px;opacity:.85">WAVE '+infiniteWave+' CLEARED</div><div style="font-size:78px;line-height:1;transform:scale('+sc.toFixed(2)+')">'+n+'</div><div style="font-size:13px;opacity:.8">NEXT WAVE IN '+infiniteIntermission.toFixed(1)+'s</div>'}}

function drawBall(b,isBlue){let skin=isBlue?currentSkin():null,c=isBlue?skin.color:b.color,gl=isBlue?skin.glow:b.glow;
if(b.dashTrail.length>1){
  /* Smooth comet ribbon: tapered glow, skin-tinted body, white-hot core, energy streaks and a head flare. */
  let pts=b.dashTrail,n=pts.length,L=[],R=[],L2=[],R2=[];
  for(let i=0;i<n;i++){let p=pts[i],a=pts[Math.max(0,i-1)],q=pts[Math.min(n-1,i+1)],dx=q.x-a.x,dy=q.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d,u=i/(n-1),fade=Math.min(1,p.life/.26),w=b.r*(.16+.82*u)*(.5+.5*fade);
    L.push({x:p.x+nx*w,y:p.y+ny*w});R.push({x:p.x-nx*w,y:p.y-ny*w});L2.push({x:p.x+nx*w*.38,y:p.y+ny*w*.38});R2.push({x:p.x-nx*w*.38,y:p.y-ny*w*.38})}
  let ribbon=(A,B)=>{ctx.beginPath();ctx.moveTo(A[0].x,A[0].y);for(let i=1;i<n;i++)ctx.lineTo(A[i].x,A[i].y);for(let i=n-1;i>=0;i--)ctx.lineTo(B[i].x,B[i].y);ctx.closePath()};
  let h0=pts[0],h1=pts[n-1];
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineJoin='round';ctx.lineCap='round';
  let g1=ctx.createLinearGradient(h0.x,h0.y,h1.x,h1.y);g1.addColorStop(0,hexA(gl,0));g1.addColorStop(.55,hexA(gl,.28));g1.addColorStop(1,hexA(gl,.85));
  ribbon(L,R);ctx.fillStyle=g1;ctx.shadowBlur=30;ctx.shadowColor=gl;ctx.fill();
  let g2=ctx.createLinearGradient(h0.x,h0.y,h1.x,h1.y);g2.addColorStop(0,hexA(c,0));g2.addColorStop(.5,hexA(c,.34));g2.addColorStop(1,hexA(c,.9));
  ribbon(L2,R2);ctx.fillStyle=g2;ctx.shadowBlur=16;ctx.shadowColor=c;ctx.fill();
  ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<n;i++)ctx.lineTo(pts[i].x,pts[i].y);
  let g3=ctx.createLinearGradient(h0.x,h0.y,h1.x,h1.y);g3.addColorStop(0,'rgba(255,255,255,0)');g3.addColorStop(.6,'rgba(255,255,255,.25)');g3.addColorStop(1,'rgba(255,255,255,.95)');
  ctx.strokeStyle=g3;ctx.lineWidth=Math.max(2,b.r*.22);ctx.shadowBlur=14;ctx.shadowColor='#ffffff';ctx.stroke();
  for(let k=0;k<3;k++){
    ctx.beginPath();
    for(let i=0;i<n;i++){let p=pts[i],a=pts[Math.max(0,i-1)],q=pts[Math.min(n-1,i+1)],dx=q.x-a.x,dy=q.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d,u=i/(n-1),off=Math.sin(u*7+k*2.1)*b.r*(.22+.18*u),x=p.x+nx*off,y=p.y+ny*off;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
    ctx.strokeStyle=k===1?'rgba(255,255,255,.5)':hexA(c,.45);ctx.lineWidth=k===1?1.4:2.2;ctx.globalAlpha=.5;ctx.stroke();
  }
  ctx.globalAlpha=1;let hf=ctx.createRadialGradient(h1.x,h1.y,0,h1.x,h1.y,b.r*2.1);hf.addColorStop(0,'rgba(255,255,255,.85)');hf.addColorStop(.35,hexA(c,.5));hf.addColorStop(1,hexA(gl,0));
  ctx.fillStyle=hf;ctx.beginPath();ctx.arc(h1.x,h1.y,b.r*2.1,0,TAU);ctx.fill();
  ctx.restore();ctx.globalAlpha=1;ctx.shadowBlur=0
}
for(let i=0;i<b.trail.length;i++){let t=b.trail[i],alpha=(i/b.trail.length)*.17;ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(t.x,t.y,b.r*(i/b.trail.length)*.85,0,Math.PI*2);ctx.fillStyle=gl;ctx.fill()}ctx.globalAlpha=1;
ctx.save();ctx.shadowBlur=32;ctx.shadowColor=gl;let vc=b.voidBall&&!isBlue;let shadowSkin=isBlue&&equippedSkin==='shadow';let grad=ctx.createRadialGradient(b.x-b.r*.35,b.y-b.r*.4,2,b.x,b.y,b.r*1.2);grad.addColorStop(0,vc?'#efe8ff':'#ffffff');grad.addColorStop(.18,vc?'#9b7bff':c);grad.addColorStop(1,vc?'#24104a':shadowSkin?'#05040a':(isBlue?'#07517e':'#790e35'));ctx.beginPath();ctx.arc(b.x,b.y,b.r+(b.hitFlash>0?5:0),0,Math.PI*2);ctx.fillStyle=grad;ctx.fill();if(shadowSkin){ctx.save();ctx.globalCompositeOperation='source-over';ctx.fillStyle='rgba(5,4,10,.55)';ctx.beginPath();ctx.arc(b.x,b.y,b.r*.78,0,TAU);ctx.fill();ctx.strokeStyle=skin.accent;ctx.globalAlpha=.9;ctx.lineWidth=2.5;ctx.shadowBlur=18;ctx.shadowColor=skin.glow;ctx.beginPath();ctx.arc(b.x,b.y,b.r+3,0,TAU);ctx.stroke();ctx.restore()}if(vc){ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(181,156,255,.75)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,b.r+4,elapsed*2.4,elapsed*2.4+Math.PI*1.5);ctx.stroke();ctx.strokeStyle='rgba(84,229,255,.35)';ctx.beginPath();ctx.arc(b.x,b.y,b.r+8,-elapsed*1.8,-elapsed*1.8+Math.PI*1.2);ctx.stroke();ctx.restore();}ctx.restore();
ctx.beginPath();ctx.arc(b.x,b.y,b.r+7+Math.sin(elapsed*7)*2,0,Math.PI*2);ctx.strokeStyle=gl;ctx.globalAlpha=.65;ctx.lineWidth=2;ctx.stroke();ctx.globalAlpha=1;
ctx.beginPath();ctx.arc(b.x,b.y,b.r+13,elapsed*1.7,elapsed*1.7+Math.PI*.75);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.globalAlpha=.8;ctx.stroke();ctx.globalAlpha=1;
ctx.beginPath();ctx.arc(b.x,b.y,5,0,Math.PI*2);ctx.fillStyle=isBlue?skin.accent:'#fff';ctx.shadowBlur=12;ctx.shadowColor=gl;ctx.fill();ctx.shadowBlur=0;if(isBlue&&equippedSkin!=='default'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(elapsed*(equippedSkin==='solar'?2.8:1.5));ctx.strokeStyle=skin.accent;ctx.shadowBlur=18;ctx.shadowColor=gl;ctx.lineWidth=2;ctx.globalAlpha=.8;ctx.beginPath();ctx.ellipse(0,0,b.r+17,b.r*.48,0,0,Math.PI*2);ctx.stroke();for(let i=0;i<4;i++){let a=elapsed*2+i*Math.PI/2;ctx.fillStyle=skin.accent;ctx.beginPath();ctx.arc(Math.cos(a)*(b.r+19),Math.sin(a)*(b.r+12),3.5,0,Math.PI*2);ctx.fill()}ctx.restore()}
if(isBlue&&equippedSkin==='shadow'){ctx.save();ctx.translate(b.x,b.y);ctx.shadowBlur=20;ctx.shadowColor=skin.glow;ctx.strokeStyle=skin.accent;ctx.globalAlpha=.85;ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<8;i++){let a=i*Math.PI/4+elapsed*.7,r1=b.r+18,r2=b.r+34;ctx.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.quadraticCurveTo(Math.cos(a+1)*r2*.7,Math.sin(a+1)*r2*.7,Math.cos(a+2)*r2,Math.sin(a+2)*r2)}ctx.stroke();ctx.fillStyle=skin.glow;for(let i=0;i<6;i++){let a=i*Math.PI/3-elapsed*.9,r=b.r+24;ctx.globalAlpha=.35+.35*Math.sin(elapsed*3+i);ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,2.5,0,TAU);ctx.fill()}ctx.globalAlpha=1;ctx.restore()}
if(b.dash>0){ctx.beginPath();ctx.arc(b.x,b.y,b.r+19,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.globalAlpha=.8;ctx.stroke();ctx.globalAlpha=1}
if(!isBlue&&b.shadowAlly){ctx.save();ctx.translate(b.x,b.y);ctx.strokeStyle='#c7a1ff';ctx.fillStyle='#c7a1ff';ctx.shadowBlur=18;ctx.shadowColor='#32105f';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,b.r+10,elapsed*.9,elapsed*.9+Math.PI*1.25);ctx.stroke();for(let i=0;i<3;i++){let a=elapsed*1.4+i*Math.PI*2/3;ctx.beginPath();ctx.moveTo(Math.cos(a)*(b.r+8),Math.sin(a)*(b.r+8));ctx.lineTo(Math.cos(a)*(b.r+18),Math.sin(a)*(b.r+18));ctx.stroke()}ctx.restore()}
if(isBlue)drawWeaponUI(b);
if(isBlue&&razorShadowActive()&&absoluteAuraT>0){let p=absoluteAuraT/5;ctx.save();ctx.translate(b.x,b.y);ctx.rotate(-Math.PI/2);ctx.beginPath();ctx.arc(0,0,b.r+28,0,Math.PI*2*p);ctx.strokeStyle='#c7a1ff';ctx.lineWidth=4;ctx.shadowBlur=16;ctx.shadowColor='#7b63ff';ctx.globalAlpha=.9;ctx.stroke();ctx.globalAlpha=1;ctx.font='bold 10px monospace';ctx.fillStyle='#d7d0ff';ctx.textAlign='center';ctx.fillText('AURA',0,-b.r-34);ctx.restore();}
if(isBlue&&razorShadowActive()){let mp=clamp(shadowMana/SHADOW_MANA_MAX,0,1),bw=64,bh=6,bx=b.x-bw/2,by=b.y-b.r-(absoluteAuraT>0?64:52);ctx.save();ctx.globalAlpha=.92;ctx.fillStyle='rgba(20,8,40,.72)';ctx.fillRect(bx-2,by-2,bw+4,bh+4);ctx.strokeStyle='rgba(167,139,250,.55)';ctx.lineWidth=1;ctx.strokeRect(bx-2,by-2,bw+4,bh+4);ctx.fillStyle='rgba(76,29,149,.45)';ctx.fillRect(bx,by,bw,bh);let mg=ctx.createLinearGradient(bx,by,bx+bw,by);mg.addColorStop(0,'#7c3aed');mg.addColorStop(1,'#c084fc');ctx.fillStyle=mg;ctx.fillRect(bx,by,bw*mp,bh);ctx.fillStyle='#ede9fe';ctx.font='bold 9px Segoe UI';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText('MANA '+Math.floor(shadowMana)+'/'+SHADOW_MANA_MAX,b.x,by-3);ctx.restore();}
}

/* ===== BLOSSOM VALE · remade · CHERRY + LEAVES + BLOSSOM themes ===== */
// one cherry-blossom petal
function drawSakuraPetal(cx,cy,size,rot,color,alpha){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle=color;
 ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(size*.5,-size*.18,size*.5,size*.32);ctx.quadraticCurveTo(size*.5,size*1.02,0,size*1.12);ctx.quadraticCurveTo(-size*.5,size*1.02,-size*.5,size*.32);ctx.quadraticCurveTo(-size*.5,-size*.18,0,0);ctx.fill();
 ctx.restore();
}
// a full sakura cherry blossom (5 petals + center)
function drawSakura(cx,cy,size,rot,color,alpha,centerColor){
 for(let i=0;i<5;i++)drawSakuraPetal(cx,cy,size,rot+i*TAU/5,color,alpha);
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=centerColor||'#fff';ctx.beginPath();ctx.arc(cx,cy,size*.24,0,TAU);ctx.fill();ctx.restore();
}
// a cherry leaf (pointed, with a vein + soft serration)
function drawCherryLeaf(cx,cy,size,rot,alpha,color,vein){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle=color||'#3fa34d';
 ctx.beginPath();ctx.moveTo(0,-size);ctx.quadraticCurveTo(size*.95,size*.05,0,size);ctx.quadraticCurveTo(-size*.95,size*.05,0,-size);ctx.fill();
 // leaf vein
 ctx.globalAlpha=alpha*.8;ctx.strokeStyle=vein||'#2a7a3a';ctx.lineWidth=Math.max(.5,size*.12);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,-size*.85);ctx.quadraticCurveTo(size*.12,0,0,size*.8);ctx.stroke();
 ctx.restore();
}
// a cherry fruit (red cherry with tiny highlight + optional tiny stem)
function drawCherryFruit(cx,cy,size,alpha,withStem){
 ctx.save();ctx.globalAlpha=alpha;ctx.shadowBlur=6;ctx.shadowColor='#ff4d6d';ctx.fillStyle='#d81b4a';
 ctx.beginPath();ctx.arc(cx,cy,size,0,TAU);ctx.fill();
 ctx.globalAlpha=alpha*.85;ctx.shadowBlur=0;ctx.fillStyle='#ff8aa6';ctx.beginPath();ctx.arc(cx-size*.32,cy-size*.32,size*.3,0,TAU);ctx.fill();
 if(withStem){ctx.strokeStyle='#3a7a3a';ctx.lineWidth=Math.max(.6,size*.16);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(cx,cy-size);ctx.quadraticCurveTo(cx+size*.5,cy-size*1.4,cx+size*.7,cy-size*1.2);ctx.stroke();}
 ctx.restore();
}
// a golden pollen mote
function drawPollen(cx,cy,size,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color||'#fff3b0';ctx.shadowBlur=6;ctx.shadowColor='#ffd36e';ctx.beginPath();ctx.arc(cx,cy,size,0,TAU);ctx.fill();ctx.restore();
}
// a fluttering spring butterfly
function drawButterfly(cx,cy,size,rot,flap,alpha,c1,c2){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;
 let spread=Math.max(.18,Math.abs(Math.sin(flap)));
 ctx.fillStyle=c1||'#ff9ec7';
 ctx.beginPath();ctx.ellipse(-size*.5,0,size*.62*spread,size*.85,0,0,TAU);ctx.fill();
 ctx.beginPath();ctx.ellipse(size*.5,0,size*.62*spread,size*.85,0,0,TAU);ctx.fill();
 ctx.fillStyle=c2||'#fff0f6';
 ctx.beginPath();ctx.ellipse(-size*.45,size*.08,size*.34*spread,size*.5,0,0,TAU);ctx.fill();
 ctx.beginPath();ctx.ellipse(size*.45,size*.08,size*.34*spread,size*.5,0,0,TAU);ctx.fill();
 ctx.fillStyle='#5a2a3a';ctx.beginPath();ctx.ellipse(0,0,size*.1,size*.5,0,0,TAU);ctx.fill();
 ctx.strokeStyle='#5a2a3a';ctx.lineWidth=Math.max(.5,size*.06);ctx.beginPath();ctx.moveTo(0,-size*.45);ctx.lineTo(-size*.25,-size*.85);ctx.moveTo(0,-size*.45);ctx.lineTo(size*.25,-size*.85);ctx.stroke();
 ctx.restore();
}
// a curved cherry branch decorated with blossoms and leaves
function drawBlossomBranch(cx,cy,radius,a0,a1,alpha,t,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#6b3b2a';ctx.lineWidth=3;ctx.lineCap='round';
 ctx.beginPath();ctx.arc(cx,cy,radius,a0,a1);ctx.stroke();
 let n=8;
 for(let i=0;i<=n;i++){let a=a0+(a1-a0)*i/n,px=cx+Math.cos(a)*radius,py=cy+Math.sin(a)*radius;
  ctx.strokeStyle='#6b3b2a';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(a+1.4)*5,py+Math.sin(a+1.4)*5);ctx.stroke();
  if(i%2===0)drawSakura(px,py,3.6,a+i*.5,'#ffd2e0',.9,'#fff');
  else if(i%3===0)drawCherryLeaf(px,py,3.4,a+Math.PI/2,.8,'#4fae5c','#2a7a3a');
 }
 ctx.restore();
}
function drawBlossomBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // warm spring sun + pink blossom halo
 let g=ctx.createRadialGradient(x,y,r*.3,x,y,r*3.4);g.addColorStop(0,'rgba(255,246,214,.45)');g.addColorStop(.35,'rgba(255,183,213,.32)');g.addColorStop(.7,'rgba(255,111,174,.16)');g.addColorStop(1,'rgba(255,111,174,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3.4,0,TAU);ctx.fill();
 // soft spring light rays
 ctx.globalAlpha=.16;ctx.strokeStyle='#fff0f6';ctx.lineWidth=1.4;
 for(let i=0;i<10;i++){let a=t*.15+i*TAU/10,rr=r*2.8;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*(r+12),y+Math.sin(a)*(r+12));ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);ctx.stroke();}
 ctx.globalAlpha=1;
 ctx.globalCompositeOperation='source-over';
 // cherry branch arc behind the ball
 drawBlossomBranch(x,y,r*1.45,-2.5,2.5,.8,t,'#6b3b2a');
 // orbiting leaves + blossoms + fruit
 for(let i=0;i<12;i++){let a=t*.5+i*TAU/12,orb=r+16+Math.sin(t*2+i)*4,px=x+Math.cos(a)*orb,py=y+Math.sin(a)*orb;let kind=i%3;
  if(kind===0)drawCherryLeaf(px,py,5.2,a+Math.PI/2+t*.5,.85,i%6?'#3fa34d':'#5fb86a','#2a7a3a');
  else if(kind===1)drawSakura(px,py,4.2,a+t*.8,'#ffd2e0',.92,'#fff');
  else drawCherryFruit(px,py,2.8,.95,false);}
 // swirling petal spiral
 for(let i=0;i<14;i++){let a=t*1.1+i*.62,rr=r*.9+(i/14)*r*1.5;drawSakuraPetal(x+Math.cos(a)*rr,y+Math.sin(a)*rr,2.6,a+t*.4,i%4?'#ffd2e0':sk.accent,.55);}
 // drifting petals, leaves and golden pollen
 for(let i=0;i<12;i++){let ph=(t*.4+i/12)%1,px=x+Math.sin(i*1.9+t*.7)*r*1.5,py=y-r*1.2+ph*r*2.6;
  if(i%3===0)drawSakuraPetal(px,py,3,Math.sin(t*2+i)*.6+i,i%4===0?'#ff8aa6':sk.accent,.55*(1-ph));
  else if(i%3===1)drawCherryLeaf(px,py,3.4,Math.sin(t*1.5+i)+.6*i,.5*(1-ph),'#4fae5c','#2a7a3a');
  else drawPollen(px,py,1.3,.5*(1-ph),'#fff3b0');}
 // active Bloom Shockwave petals
 // particle petals drawn by drawBloomingBlossom()
 // giant sakura unfurling beneath the ball while the Q blooms
 if(blossomShock>0){let u=clamp(1-blossomShock/1.5,0,1),a=Math.min(1,blossomShock/.55);
  ctx.save();ctx.globalAlpha=a*.38;
  drawSakura(x,y,r*(1.6+1.1*u),u*2,'#ff9fc1',.5*a,'#ffe0ee');
  for(let i=0;i<5;i++){let ang=-Math.PI/2+i*TAU/5+u*.4;drawSakuraPetal(x+Math.cos(ang)*r*2.9,y+Math.sin(ang)*r*2.9,r*.95,ang+Math.PI/2,'#ffb7d5',.45*a)}
  ctx.restore();}
 ctx.restore();
}
function drawBlossomFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();
 // small cherry branch wrapped under the ball
 drawBlossomBranch(x,y,r*1.28,.5,2.6,.6,t,'#6b3b2a');
 // rim: cherry LEAVES + sakura BLOSSOMS + CHERRY fruit interleaved
 for(let i=0;i<10;i++){let a=-t*.45+i*TAU/10,px=x+Math.cos(a)*(r+3),py=y+Math.sin(a)*(r+3),kind=i%4;
  if(kind===0)drawCherryLeaf(px,py,5,a+Math.PI/2,.9,'#3fa34d','#2a7a3a');
  else if(kind===1||kind===3)drawSakura(px,py,4.2,a+Math.PI/2,'#ffd2e0',.94,'#fff');
  else drawCherryFruit(px,py,3,.95,true);}
 // inner sakura core + glowing pollen
 drawSakura(x,y-r*.04,r*.26,t*.6,'#fff',.6,'#fff5b0');
 drawPollen(x,y,r*.1,.85,'#fff3b0');
 // fluttering butterflies
 drawButterfly(x-r*.55,y-r*.5,5.5,Math.sin(t*1.5)*.4,t*10,.9,'#ff9ec7','#fff0f6');
 drawButterfly(x+r*.6,y+r*.45,4.5,-Math.sin(t*1.7)*.4,t*11+2,.8,'#ffc2d9','#ffffff');
 ctx.restore();
}
{const _dbBlossom=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='blossom'&&state!=='menu'&&state!=='stages';if(on)drawBlossomBack(b);_dbBlossom(b,isBlue);if(on)drawBlossomFront(b)}}

/* ===== CHRONO BREAKER · remade · TIME + SHARDS + CLOCK themes ===== */
// a clock shard (diamond crystal shard with a glint)
function drawClockShard(cx,cy,size,rot,alpha,color,core){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle=color;
 ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.55,0);ctx.lineTo(0,size);ctx.lineTo(-size*.55,0);ctx.closePath();ctx.fill();
 ctx.globalAlpha=alpha*.75;ctx.strokeStyle=core||'#e0fff9';ctx.lineWidth=Math.max(.5,size*.14);ctx.stroke();
 ctx.restore();
}
// clock ticks around a radius
function drawClockTicks(cx,cy,radius,n,alpha,color,long){
 ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.lineCap='round';
 for(let i=0;i<n;i++){let a=i/n*TAU,l=i%(long||4)===0?5:2.5;ctx.beginPath();ctx.moveTo(Math.cos(a)*(radius-l),Math.sin(a)*(radius-l));ctx.lineTo(Math.cos(a)*radius,Math.sin(a)*radius);ctx.stroke();}
 ctx.restore();
}
// a live clock face: bezel, ticks, 12 numerals + rotating hour/minute/second hands
function drawClockFace(cx,cy,radius,t,alpha,sk){
 ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=alpha;
 // dial
 ctx.fillStyle='rgba(4,26,26,.92)';ctx.strokeStyle=sk.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.fill();ctx.stroke();
 ctx.strokeStyle=sk.accent;ctx.lineWidth=.8;ctx.globalAlpha=alpha*.5;ctx.beginPath();ctx.arc(0,0,radius*.9,0,TAU);ctx.stroke();ctx.globalAlpha=alpha;
 // ticks
 drawClockTicks(0,0,radius*.86,12,alpha*.9,sk.accent,3);
 // numerals
 ctx.fillStyle=sk.accent;ctx.font='bold '+Math.max(6,radius*.18|0)+'px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';
 for(let i=1;i<=12;i++){let a=i*TAU/12-Math.PI/2;let num=radius*.72;ctx.fillText(String(i),Math.cos(a)*num,Math.sin(a)*num);}
 // hands
 let aH=t*.5-Math.PI/2,aM=t*4-Math.PI/2,aS=t*30-Math.PI/2;ctx.lineCap='round';
 ctx.strokeStyle=sk.color;ctx.lineWidth=Math.max(1.4,radius*.07);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(aH)*radius*.42,Math.sin(aH)*radius*.42);ctx.stroke();
 ctx.strokeStyle=sk.accent;ctx.lineWidth=Math.max(1,radius*.05);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(aM)*radius*.62,Math.sin(aM)*radius*.62);ctx.stroke();
 ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(.7,radius*.03);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(aS)*radius*.74,Math.sin(aS)*radius*.74);ctx.stroke();
 ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(0,0,Math.max(1,radius*.07),0,TAU);ctx.fill();
 ctx.restore();
}
function drawChronoBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin(),stacks=typeof chronoStacks!=='undefined'?chronoStacks:0;
 ctx.save();ctx.globalCompositeOperation='lighter';
 // time-fracture rings
 for(let i=0;i<3;i++){ctx.globalAlpha=.12+.06*Math.sin(t*2+i);ctx.strokeStyle=i%2?sk.accent:sk.color;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,r+12+i*8+Math.sin(t*3+i)*2,0,TAU);ctx.stroke();}
 // clock ticks orbiting on a rotating ring
 ctx.save();ctx.translate(x,y);ctx.rotate(t*.4);drawClockTicks(0,0,r+34,12,.5,sk.accent,3);ctx.restore();
 // orbiting clock shards
 for(let i=0;i<8;i++){let a=t*1.2+i*TAU/8;drawClockShard(x+Math.cos(a)*(r+26),y+Math.sin(a)*(r+26),5.5,a+t*2,.85,i%2?sk.accent:sk.color,'#e0fff9');}
 // time-stack slow shimmer
 if(stacks>0){ctx.globalAlpha=Math.min(.3,stacks*.05);ctx.strokeStyle=sk.color;ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,r+44,0,TAU);ctx.stroke();}
 ctx.restore();
}
function drawChronoFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();
 // live clock face on the core
 drawClockFace(x,y,r*.62,t,.9,sk);
 // clock-shard rim
 for(let i=0;i<6;i++){let a=-t*.6+i*TAU/6;drawClockShard(x+Math.cos(a)*(r+4),y+Math.sin(a)*(r+4),4.5,a+Math.PI/2,.9,sk.accent,sk.color);}
 ctx.restore();
}
{const _dbChrono=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='chrono'&&state!=='menu'&&state!=='stages';if(on)drawChronoBack(b);_dbChrono(b,isBlue);if(on)drawChronoFront(b)}}

/* ===== FROSTBITE · remade · FROST + ICE + FROZEN + WINTER themes ===== */
let frostScreenT=0,frostScreenHpDrain=0,frostChargeT=0;
let _frostScreenGradKey='',_frostScreenWash=null,_frostScreenVignette=null;
const FROST_CORNER_ANG=[Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4];
// a glacial ice shard
function drawIceShard(cx,cy,size,rot,alpha,color,core){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.shadowBlur=0;ctx.fillStyle=color||'#8cecff';
 ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.5,size*.6);ctx.lineTo(-size*.5,size*.6);ctx.closePath();ctx.fill();
 ctx.globalAlpha=alpha*.8;ctx.strokeStyle=core||'#e5fbff';ctx.lineWidth=Math.max(.5,size*.14);ctx.stroke();
 ctx.restore();
}
// a snowflake (6 arms + branches)
function drawSnowflake(cx,cy,size,rot,alpha,color){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.shadowBlur=0;ctx.strokeStyle=color||'#e5fbff';ctx.lineWidth=Math.max(.5,size*.16);ctx.lineCap='round';
 for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(0,size);ctx.stroke();ctx.rotate(Math.PI/3);}
 for(let i=0;i<6;i++){let a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(Math.cos(a)*size*.5,Math.sin(a)*size*.5);ctx.lineTo(Math.cos(a+.4)*size*.78,Math.sin(a+.4)*size*.78);ctx.moveTo(Math.cos(a)*size*.5,Math.sin(a)*size*.5);ctx.lineTo(Math.cos(a-.4)*size*.78,Math.sin(a-.4)*size*.78);ctx.stroke();}
 ctx.restore();
}
function drawFrostBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // icy halo + cold mist
 let g=ctx.createRadialGradient(x,y,r*.4,x,y,r*3);g.addColorStop(0,hexA(sk.glow,.30));g.addColorStop(1,hexA(sk.glow,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,TAU);ctx.fill();
 // orbiting ice shards + snowflakes
 let orbN=fxCount(8,3);for(let i=0;i<orbN;i++){let a=t*1.0+i*TAU/orbN,orb=r+16+Math.sin(t*2+i)*4,px=x+Math.cos(a)*orb,py=y+Math.sin(a)*orb;if(i%2)drawIceShard(px,py,5.5,a+t*1.5,.85,sk.color,sk.accent);else drawSnowflake(px,py,4.2,t+i,.8,sk.accent);}
 // falling snow + frost mist
 let fallN=fxCount(6,3);for(let i=0;i<fallN;i++){let ph=(t*.45+i/fallN)%1,px=x+Math.sin(i*1.7+t*.6)*r*1.3,py=y-r*1.1+ph*r*2.3;drawSnowflake(px,py,2.4,t*2+i,.5*(1-ph),'#ffffff');}
 ctx.restore();
}
function drawFrostFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // frozen ice-shell rim + inner crystal facets
 ctx.strokeStyle=sk.accent;ctx.lineWidth=2;ctx.globalAlpha=.7;ctx.beginPath();ctx.arc(x,y,r+2,0,TAU);ctx.stroke();
 ctx.globalAlpha=.5;ctx.strokeStyle=sk.color;ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,r*.55,0,TAU);ctx.stroke();
 let facetN=fxCount(4,2);for(let i=0;i<facetN;i++){let a=t*.5+i*Math.PI/facetN;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2);ctx.lineTo(x+Math.cos(a)*(r*.92),y+Math.sin(a)*(r*.92));ctx.stroke();}
 // shard crown + snowflake center
 let shardN=fxCount(4,2);for(let i=0;i<shardN;i++){let a=-t*.6+i*TAU/shardN;drawIceShard(x+Math.cos(a)*(r+4),y+Math.sin(a)*(r+4),4.5,a+Math.PI/2,.9,sk.color,sk.accent);}
 drawSnowflake(x,y,r*.32,t*.8,.8,'#ffffff');
 ctx.restore();
}
{const _dbFrost=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='frost'&&state!=='menu'&&state!=='stages';if(on)drawFrostBack(b);_dbFrost(b,isBlue);if(on)drawFrostFront(b)}}

/* ===== VERDANT PULSE · remade · LEAVES + GREEN + NATURE themes ===== */
// a nature leaf (pointed, veined; optional serrated edge)
function drawLeaf(cx,cy,size,rot,alpha,color,vein){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle=color||'#5dff9b';
 ctx.beginPath();ctx.moveTo(0,-size);ctx.quadraticCurveTo(size*.95,size*.05,0,size);ctx.quadraticCurveTo(-size*.95,size*.05,0,-size);ctx.fill();
 ctx.globalAlpha=alpha*.8;ctx.strokeStyle=vein||'#0a8a4a';ctx.lineWidth=Math.max(.5,size*.12);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,-size*.85);ctx.quadraticCurveTo(size*.12,0,0,size*.8);ctx.stroke();
 ctx.restore();
}
// a small green blossom
function drawNatureFlower(cx,cy,size,rot,alpha,petal,center){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle=petal||'#caffdf';
 for(let i=0;i<5;i++){let a=i*TAU/5;ctx.save();ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,-size*.55,size*.4,size*.62,0,0,TAU);ctx.fill();ctx.restore();}
 ctx.fillStyle=center||'#fff5b0';ctx.beginPath();ctx.arc(0,0,size*.28,0,TAU);ctx.fill();
 ctx.restore();
}
// a vine arc
function drawVine(cx,cy,len,ang,alpha,color){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#2fae6a';ctx.lineWidth=1.4;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(0,0);let n=4;for(let i=1;i<=n;i++){let u=i/n;ctx.quadraticCurveTo(len*u*.6,Math.sin(u*3.2)*4*(i%2?1:-1),len*u,Math.sin(u*2.4)*3);}ctx.stroke();
 ctx.restore();
}
function drawVerdantBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // emerald nature halo
 let g=ctx.createRadialGradient(x,y,r*.4,x,y,r*3);g.addColorStop(0,hexA(sk.glow,.32));g.addColorStop(1,hexA(sk.glow,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,TAU);ctx.fill();
 ctx.globalCompositeOperation='source-over';
 // orbiting LEAVES + green blossoms + vines
 for(let i=0;i<12;i++){let a=t*.6+i*TAU/12,orb=r+16+Math.sin(t*2+i)*4,px=x+Math.cos(a)*orb,py=y+Math.sin(a)*orb;let kind=i%3;
  if(kind===0)drawLeaf(px,py,5.5,a+Math.PI/2+t*.5,.88,i%6?'#5dff9b':'#7bffb0','#0a8a4a');
  else if(kind===1)drawNatureFlower(px,py,3.4,a+t,.85,sk.accent,'#fff5b0');
  else drawVine(px,py,9,a,.6,'#2fae6a');}
 // floating spores + falling leaves
 for(let i=0;i<10;i++){let ph=(t*.4+i/10)%1,px=x+Math.sin(i*1.8+t*.6)*r*1.3,py=y-r*1.1+ph*r*2.3;if(i%2)drawLeaf(px,py,3.2,Math.sin(t*1.5+i)+.5*i,.5*(1-ph),'#4fcf87','#0a8a4a');else{ctx.globalAlpha=.5*(1-ph);ctx.fillStyle=sk.accent;ctx.beginPath();ctx.arc(px,py,1.6,0,TAU);ctx.fill();}}
 ctx.restore();
}
function drawVerdantFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin(),pulse=1+.12*Math.sin(t*3);
 ctx.save();ctx.globalCompositeOperation='lighter';
 // emerald pulse ring + leafy rim
 ctx.globalAlpha=.55;ctx.strokeStyle=sk.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r*pulse+2,0,TAU);ctx.stroke();
 ctx.globalAlpha=.45;ctx.strokeStyle=sk.accent;ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,r*.55,0,TAU);ctx.stroke();
 // leaf crown
 for(let i=0;i<8;i++){let a=-t*.5+i*TAU/8;drawLeaf(x+Math.cos(a)*(r+3),y+Math.sin(a)*(r+3),5,a+Math.PI/2,.9,i%2?'#5dff9b':'#7bffb0','#0a8a4a');}
 // inner blossom core
 drawNatureFlower(x,y,r*.24,t*.5,.7,sk.accent,'#fff5b0');
 ctx.restore();
}
{const _dbVerdant=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='verdant'&&state!=='menu'&&state!=='stages';if(on)drawVerdantBack(b);_dbVerdant(b,isBlue);if(on)drawVerdantFront(b)}}

/* ===== INFERNO CORE · remade · FIRE + SCORCHING + FLAME themes ===== */
// a flame tongue
function drawFlame(cx,cy,h,w,alpha,fill,edge){
 ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=alpha;ctx.fillStyle=fill;
 ctx.beginPath();ctx.moveTo(-w,0);ctx.quadraticCurveTo(-w*.9,h*.45,0,h);ctx.quadraticCurveTo(w*.9,h*.45,w,0);ctx.quadraticCurveTo(w*.6,h*.12,0,h*.18);ctx.quadraticCurveTo(-w*.6,h*.12,-w,0);ctx.fill();
 ctx.globalAlpha=alpha*.85;ctx.strokeStyle=edge||'#fff0a3';ctx.lineWidth=Math.max(.5,w*.18);ctx.stroke();
 ctx.restore();
}
// a glowing ember
function drawEmber(cx,cy,size,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color||'#ffd27a';ctx.beginPath();ctx.arc(cx,cy,size,0,TAU);ctx.fill();ctx.restore();
}
// a scorched mark
function drawScorch(cx,cy,rx,ry,alpha){
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#1c0a05';ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,TAU);ctx.fill();ctx.restore();
}
function drawInfernoBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // scorched fire halo + flaming glow
 let g=ctx.createRadialGradient(x,y,r*.4,x,y,r*3.2);g.addColorStop(0,hexA(sk.glow,.36));g.addColorStop(.45,'rgba(255,90,30,.22)');g.addColorStop(.75,'rgba(229,27,18,.16)');g.addColorStop(1,'rgba(229,27,18,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3.2,0,TAU);ctx.fill();
 // scorched mark beneath
 ctx.globalCompositeOperation='source-over';drawScorch(x,y+r*.5,r*1.15,r*.5,.55);ctx.globalCompositeOperation='lighter';
 // orbiting flaming flame tongues + embers
 for(let i=0;i<12;i++){let a=t*.9+i*TAU/12,orb=r+15+Math.sin(t*3+i)*4,px=x+Math.cos(a)*orb,py=y+Math.sin(a)*orb;if(i%2)drawFlame(px,py,9+Math.sin(t*5+i)*2.5,4.5,.88,i%4===0?'#ff9b37':sk.color,sk.accent);else drawEmber(px,py,1.9,.92,i%3===0?'#fff0a3':'#ffd27a');}
 // rising flaming embers + smoke
 for(let i=0;i<12;i++){let ph=(t*.55+i/12)%1,px=x+Math.sin(i*1.7+t*.7)*r*.95,py=y+r*.3-ph*r*1.9;drawEmber(px,py,1.5+(1-ph)*1.3,(1-ph)*.85,i%2?'#ff7a2b':'#ffd27a');}
 ctx.restore();
}
function drawInfernoFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // scorching rim + flaming flame crown
 ctx.globalAlpha=.65;ctx.strokeStyle='#ff4a16';ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(x,y,r+2,0,TAU);ctx.stroke();
 ctx.globalAlpha=.4;ctx.strokeStyle='#ff9b37';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,r+7+Math.sin(t*8)*1.5,0,TAU);ctx.stroke();ctx.globalAlpha=1;
 for(let i=0;i<10;i++){let a=t*1.3+i*TAU/10;drawFlame(x+Math.cos(a)*(r+3),y+Math.sin(a)*(r+3),12+Math.sin(t*9+i)*3.5,5,.92,i%2?'#ff9b37':sk.color,sk.accent);}
 // inner molten scorching fire core
 let g=ctx.createRadialGradient(x,y,0,x,y,r*.55);g.addColorStop(0,'rgba(255,245,200,.9)');g.addColorStop(.45,'rgba(255,150,50,.55)');g.addColorStop(.8,'rgba(229,27,18,.25)');g.addColorStop(1,'rgba(229,27,18,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*.55,0,TAU);ctx.fill();
 ctx.restore();
}
{const _dbInferno=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='inferno'&&state!=='menu'&&state!=='stages';if(on)drawInfernoBack(b);_dbInferno(b,isBlue);if(on)drawInfernoFront(b)}}

/* ===== SOLAR FLARE · remade · METEOR + FIRE + LAVA + MOLTEN ROCK themes ===== */
// a molten rock fragment (jagged, scorched, glowing lava cracks)
function drawMoltenRock(cx,cy,size,rot,alpha){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;
 let g=ctx.createRadialGradient(-size*.3,-size*.3,1,0,0,size);g.addColorStop(0,'#c8632c');g.addColorStop(.5,'#6e2f17');g.addColorStop(1,'#2a100a');ctx.fillStyle=g;ctx.strokeStyle='#ffb52e';ctx.lineWidth=1.4;
 ctx.beginPath();let pts=[1,.82,.97,.78,1.04,.86,.95,.8,1,.88];for(let i=0;i<pts.length;i++){let a=i*TAU/pts.length,xx=Math.cos(a)*size*pts[i],yy=Math.sin(a)*size*pts[i];i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}ctx.closePath();ctx.fill();ctx.stroke();
 // lava cracks
 ctx.strokeStyle='#ffd36a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-size*.5,0);ctx.lineTo(0,size*.15);ctx.lineTo(size*.3,-size*.1);ctx.moveTo(0,size*.15);ctx.lineTo(size*.1,size*.4);ctx.stroke();
 ctx.restore();
}
// lava glow blob
function drawLava(cx,cy,size,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;let g=ctx.createRadialGradient(cx,cy,0,cx,cy,size);g.addColorStop(0,'rgba(255,240,170,.9)');g.addColorStop(.45,'rgba(255,150,40,.7)');g.addColorStop(1,color||'rgba(229,27,18,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,size,0,TAU);ctx.fill();ctx.restore();
}
// a solar flare spike
function drawSolarSpike(cx,cy,len,w,rot,alpha,color){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle=color||'#fff8d8';ctx.shadowBlur=8;ctx.shadowColor='#ffb000';
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-w,len*.18);ctx.lineTo(0,len);ctx.lineTo(w,len*.18);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.restore();
}
// a small sun
function drawSolarSun(cx,cy,size,alpha,color,glow){
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color||'#fff8d8';ctx.shadowBlur=12;ctx.shadowColor=glow||'#ffb000';ctx.beginPath();ctx.arc(cx,cy,size,0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.restore();
}
function drawSolarBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // solar (not flame) golden halo
 let g=ctx.createRadialGradient(x,y,r*.4,x,y,r*3.0);g.addColorStop(0,'rgba(255,248,216,.5)');g.addColorStop(.4,'rgba(255,190,80,.28)');g.addColorStop(1,'rgba(255,110,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3.0,0,TAU);ctx.fill();
 // dashed solar orbit rings (cleaner than flame clutter)
 ctx.globalAlpha=.5;ctx.strokeStyle=sk.accent;ctx.lineWidth=1.2;ctx.setLineDash([4,7]);
 ctx.beginPath();ctx.arc(x,y,r+20,t*.3,t*.3+TAU);ctx.stroke();ctx.beginPath();ctx.arc(x,y,r+34,-t*.22,-t*.22+TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
 // orbiting suns + molten rock meteors (no flame tongues / ember rain)
 for(let i=0;i<6;i++){let a=t*.7+i*TAU/6,orb=r+24+Math.sin(t*2+i)*3,px=x+Math.cos(a)*orb,py=y+Math.sin(a)*orb;if(i%2)drawSolarSun(px,py,2.6,.95,'#fff8d8',sk.glow);else drawMoltenRock(px,py,4,a+t*1.4,.9);}
 // meteor streaks (different from Inferno ember rain)
 ctx.strokeStyle='rgba(255,214,120,.6)';ctx.lineWidth=2;ctx.lineCap='round';
 for(let i=0;i<3;i++){let a=t*.5+i*TAU/3+.4;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*(r+46),y+Math.sin(a)*(r+46));ctx.lineTo(x+Math.cos(a)*(r+14),y+Math.sin(a)*(r+14));ctx.stroke();}
 ctx.restore();
}
function drawSolarFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // solar corona spikes (not a flame crown, not molten rock crown)
 let spikes=24;ctx.shadowBlur=10;ctx.shadowColor='#ffb000';
 for(let i=0;i<spikes;i++){let a=i*TAU/spikes+t*.25,len=r*(i%2?.42:.66)+Math.sin(t*4+i)*2;ctx.fillStyle=i%2?'#fff8d8':sk.accent;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(r+3,0);ctx.lineTo(r+len,2.2);ctx.lineTo(r+len,-2.2);ctx.closePath();ctx.fill();ctx.restore();}
 ctx.shadowBlur=0;
 // inner sun core (not molten-rock/lava core like Inferno)
 ctx.fillStyle='#fff8d8';ctx.beginPath();ctx.arc(x,y,r*.34,0,TAU);ctx.fill();
 ctx.strokeStyle=sk.accent;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,r*.5,0,TAU);ctx.stroke();
 // a couple of solar suns
 drawSolarSun(x+Math.cos(t*1.5)*(r*.6),y+Math.sin(t*1.5)*(r*.6),2.4,.85,'#fff8d8',sk.glow);
 ctx.restore();
}
{const _dbSolar=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='solar'&&state!=='menu'&&state!=='stages';if(on)drawSolarBack(b);_dbSolar(b,isBlue);if(on)drawSolarFront(b)}}

/* ===== AZURE BALL · remade · SPEED + ENERGY + FLASHY themes ===== */
// a speed streak
function drawAzureSpeed(cx,cy,len,ang,alpha,color){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#baf8ff';ctx.lineWidth=2;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-len,0);ctx.lineTo(0,0);ctx.stroke();ctx.restore();
}
// an energy spark
function drawAzureSpark(cx,cy,size,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color||'#ffffff';ctx.shadowBlur=10;ctx.shadowColor='#37dfff';
 ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size,0);ctx.lineTo(0,size);ctx.lineTo(-size,0);ctx.closePath();ctx.translate(cx,cy);ctx.fill();ctx.shadowBlur=0;ctx.restore();
}
// a flashy ring
function drawAzureFlash(cx,cy,radius,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#baf8ff';ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor='#37dfff';ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.restore();
}
function drawAzureBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin(),sp=Math.hypot(b.vx||0,b.vy||0),motion=Math.min(1,sp/6),ang=Math.atan2(b.vy||0,b.vx||0)||t;
 ctx.save();ctx.globalCompositeOperation='lighter';
 // angular energy shield + speed field
 ctx.globalAlpha=.18;ctx.fillStyle=sk.color;ctx.beginPath();ctx.arc(x,y,r*2.4,0,TAU);ctx.fill();ctx.globalAlpha=1;
 // rotating hex energy ring
 ctx.save();ctx.translate(x,y);ctx.rotate(t*.8);ctx.strokeStyle=sk.accent;ctx.lineWidth=1.5;ctx.globalAlpha=.5;ctx.beginPath();for(let i=0;i<6;i++){let a=i*TAU/6;i?ctx.lineTo(Math.cos(a)*(r+24),Math.sin(a)*(r+24)):ctx.moveTo(Math.cos(a)*(r+24),Math.sin(a)*(r+24));}ctx.closePath();ctx.stroke();ctx.restore();
 // flashy speed rays (not soft circles)
 for(let i=0;i<12;i++){let a=t*1.4+i*TAU/12;drawAzureSpeed(x,y,r+14+motion*22+Math.sin(t*5+i)*3,a,.3+.35*motion,i%2?sk.accent:'#ffffff');}
 ctx.restore();
}
function drawAzureFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // bright energy core + 4-point flash star
 ctx.fillStyle='#ffffff';ctx.shadowBlur=18;ctx.shadowColor=sk.glow;ctx.beginPath();ctx.arc(x,y,r*.28,0,TAU);ctx.fill();ctx.shadowBlur=0;
 drawAzureSpark(x,y,r*.5,.75,sk.accent);drawAzureSpark(x,y,r*.34,.6,'#ffffff');
 // speed chevron rim
 ctx.strokeStyle=sk.color;ctx.lineWidth=1.5;ctx.globalAlpha=.6;for(let i=0;i<16;i++){let a=i*TAU/16+t*1.5;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*(r+2),y+Math.sin(a)*(r+2));ctx.lineTo(x+Math.cos(a)*(r+11),y+Math.sin(a)*(r+11));ctx.stroke();}ctx.globalAlpha=1;
 ctx.restore();
}
{const _dbAzure=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='default'&&state!=='menu'&&state!=='stages';if(on)drawAzureBack(b);_dbAzure(b,isBlue);if(on)drawAzureFront(b)}}

/* ===== THUNDERSTRIKE · remade · THUNDER + FLASHY + LIGHTNING themes ===== */
// a jagged lightning bolt (reuses bolt(); draws two passes)
function drawLightningArc(x1,y1,x2,y2,segs,amp,seed,w,al){
 let pts=bolt(x1,y1,x2,y2,segs,amp,seed);ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor='#ffe45c';ctx.shadowBlur=18;ctx.globalAlpha=al;
 ctx.strokeStyle='#806bff';ctx.lineWidth=w*2.4;strokePts(pts);ctx.strokeStyle='#ffe45c';ctx.lineWidth=w*1.2;strokePts(pts);ctx.shadowBlur=0;ctx.strokeStyle='#ffffff';ctx.lineWidth=w*.5;strokePts(pts);ctx.restore();return pts;
}
// a spark
function drawThunderSpark(cx,cy,size,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color||'#ffffff';ctx.shadowBlur=10;ctx.shadowColor='#ffe45c';
 ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.4,0);ctx.lineTo(0,size);ctx.lineTo(-size*.4,0);ctx.closePath();ctx.translate(cx,cy);ctx.fill();ctx.shadowBlur=0;ctx.restore();
}
function drawThunderBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin(),fl=Math.floor(t*24);
 ctx.save();ctx.globalCompositeOperation='lighter';
 // storm halo
 let g=ctx.createRadialGradient(x,y,r*.4,x,y,r*3);g.addColorStop(0,'rgba(255,228,92,.45)');g.addColorStop(.5,'rgba(128,107,255,.22)');g.addColorStop(1,'rgba(128,107,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,TAU);ctx.fill();
 // crackling lightning arcs around the core
 for(let i=0;i<5;i++){let a0=(fl*1.9+i*TAU/5)%TAU,a1=a0+.5+((fl+i)%3)*.25;drawLightningArc(x+Math.cos(a0)*(r+2),y+Math.sin(a0)*(r+2),x+Math.cos(a1)*(r+16),y+Math.sin(a1)*(r+16),4,7,fl*.37+i*1.9,1.4,.9);}
 // flashy sparks + thunder ring
 for(let i=0;i<6;i++){let a=t*2+i*TAU/6;drawThunderSpark(x+Math.cos(a)*(r+18),y+Math.sin(a)*(r+18),2.4,.85,i%2?'#ffffff':sk.color);}
 ctx.strokeStyle='#fff6a8';ctx.lineWidth=1.5;ctx.globalAlpha=.45;ctx.beginPath();ctx.arc(x,y,r+10,t*2,t*2+TAU*.66);ctx.stroke();ctx.globalAlpha=1;
 ctx.restore();
}
function drawThunderFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin(),fl=Math.floor(t*24);
 ctx.save();ctx.globalCompositeOperation='lighter';
 // electric rim + lightning flash core
 ctx.strokeStyle='#fff6a8';ctx.lineWidth=1.6;ctx.globalAlpha=.6;ctx.shadowBlur=12;ctx.shadowColor='#806bff';ctx.beginPath();ctx.arc(x,y,r+4,0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1;
 // bolt crown
 for(let i=0;i<8;i++){let a=t*1.2+i*TAU/8;let px=x+Math.cos(a)*(r+4),py=y+Math.sin(a)*(r+4);ctx.strokeStyle=i%2?'#ffffff':sk.color;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(px,py);for(let k=1;k<=4;k++){let u=k/4;ctx.lineTo(px+Math.cos(a+u*1.2)*8*u,py+Math.sin(a+u*1.2)*8*u);}ctx.stroke();}
 // white-hot energy pulse
 ctx.globalAlpha=.4+.3*Math.sin(t*14);ctx.fillStyle='#ffffff';ctx.shadowBlur=16;ctx.shadowColor='#ffe45c';ctx.beginPath();ctx.arc(x,y,r*.3,0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1;
 ctx.restore();
}
{const _dbThunder=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='thunder'&&state!=='menu'&&state!=='stages';if(on)drawThunderBack(b);_dbThunder(b,isBlue);if(on)drawThunderFront(b)}}

/* ===== VOID WRAITH · remade · VOID + DARKNESS + BLACKHOLE themes ===== */
// a void spark / shard
function drawVoidSpark(cx,cy,size,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color||'#ffd4ff';ctx.shadowBlur=10;ctx.shadowColor='#a000ff';
 ctx.beginPath();ctx.arc(0,0,size*.7,0,Math.PI*1.5);ctx.strokeStyle=color||'#ffd4ff';ctx.lineWidth=1.5;ctx.translate(cx,cy);ctx.stroke();ctx.fillStyle=color||'#ffd4ff';ctx.beginPath();ctx.arc(cx,cy,size*.3,0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.restore();
}
// darkness vignette
function drawVoidDarkness(cx,cy,r,alpha){
 ctx.save();ctx.globalAlpha=alpha;let g=ctx.createRadialGradient(cx,cy,r*.3,cx,cy,r*2.4);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(5,0,12,.9)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r*2.4,0,TAU);ctx.fill();ctx.restore();
}
function drawVoidBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();
 // darkness underlay + void halo
 drawVoidDarkness(x,y,r,.55);ctx.globalCompositeOperation='lighter';
 let g=ctx.createRadialGradient(x,y,r*.3,x,y,r*3.2);g.addColorStop(0,'rgba(237,92,255,.4)');g.addColorStop(.5,'rgba(160,0,255,.22)');g.addColorStop(1,'rgba(160,0,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3.2,0,TAU);ctx.fill();
 // blackhole gravity rings (contracting)
 for(let i=0;i<3;i++){let ph=((t*.5)+i/3)%1,rr=r+8+(1-ph)*r*1.4;ctx.strokeStyle='rgba(237,92,255,'+(.4*Math.sin(ph*Math.PI))+')';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,rr,0,TAU);ctx.stroke();}
 // dashed void ring + orbiting void sparks
 ctx.strokeStyle='#ed5cff';ctx.lineWidth=1;ctx.globalAlpha=.4;ctx.setLineDash([4,8]);ctx.beginPath();ctx.arc(x,y,r+18,t*.3,t*.3+TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
 for(let i=0;i<6;i++){let a=t*1.4+i*TAU/6;drawVoidSpark(x+Math.cos(a)*(r+20),y+Math.sin(a)*(r+20),2.4,.85,i%2?sk.accent:'#ed5cff');}
 ctx.restore();
}
function drawVoidFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // void rim + inner dark core + void spark
 ctx.strokeStyle='#ed5cff';ctx.lineWidth=1.6;ctx.globalAlpha=.55;ctx.shadowBlur=12;ctx.shadowColor='#a000ff';ctx.beginPath();ctx.arc(x,y,r+4,0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1;
 ctx.fillStyle='rgba(5,0,12,.55)';ctx.beginPath();ctx.arc(x,y,r*.55,0,TAU);ctx.fill();
 // void-ball arcs
 for(let i=0;i<2;i++){ctx.strokeStyle=i?'rgba(84,229,255,.35)':'rgba(181,156,255,.6)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,r+8,t*2.4+i*Math.PI,t*2.4+i*Math.PI+Math.PI*1.5);ctx.stroke();}
 drawVoidSpark(x,y,r*.22,.8,'#ffffff');
 ctx.restore();
}
{const _dbVoid=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='void'&&state!=='menu'&&state!=='stages';if(on)drawVoidBack(b);_dbVoid(b,isBlue);if(on)drawVoidFront(b)}}

/* ===== TOXIC MIRAGE · remade · TOXICITY + POISONOUS themes ===== */
// a toxic acid spark
function drawToxicSpark(cx,cy,size,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color||'#edff9e';ctx.shadowBlur=8;ctx.shadowColor='#55c900';
 ctx.beginPath();ctx.arc(0,0,size*.5,0,TAU);ctx.strokeStyle=color||'#c7ff35';ctx.lineWidth=1.2;ctx.translate(cx,cy);ctx.stroke();ctx.fillStyle=color||'#c7ff35';ctx.beginPath();ctx.arc(0,0,size*.3,0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.restore();
}
// a poison bubble
function drawPoisonBubble(cx,cy,size,alpha){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle='#edff9e';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,size,0,TAU);ctx.stroke();ctx.fillStyle='#ffffff';ctx.globalAlpha=alpha*.7;ctx.beginPath();ctx.arc(cx-size*.3,cy-size*.3,size*.2,0,TAU);ctx.fill();ctx.restore();
}
// toxic vein
function drawToxicVein(cx,cy,r,a,alpha){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle='rgba(30,120,0,.6)';ctx.lineWidth=1.4;ctx.lineCap='round';ctx.beginPath();let x=cx,y=cy;ctx.moveTo(x,y);for(let j=1;j<=4;j++){let u=j/4;ctx.lineTo(cx+Math.cos(a)*r*u+Math.sin(a*2+j)*3,cy+Math.sin(a)*r*u+Math.cos(a+j)*3);}ctx.stroke();ctx.restore();
}
function drawToxicBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // toxic halo
 let g=ctx.createRadialGradient(x,y,r*.4,x,y,r*3);g.addColorStop(0,'rgba(199,255,53,.45)');g.addColorStop(.5,'rgba(85,201,0,.22)');g.addColorStop(1,'rgba(85,201,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,TAU);ctx.fill();
 // poisonous slime tint
 ctx.globalCompositeOperation='source-over';let s=ctx.createRadialGradient(x,y,r*.3,x,y,r+8);s.addColorStop(0,'rgba(157,255,38,0)');s.addColorStop(1,'rgba(157,255,38,.3)');ctx.fillStyle=s;ctx.beginPath();ctx.arc(x,y,r+8,0,TAU);ctx.fill();ctx.globalCompositeOperation='lighter';
 // orbiting acid sparks + poison bubbles
 for(let i=0;i<6;i++){let a=t*1.3+i*TAU/6;if(i%2)drawToxicSpark(x+Math.cos(a)*(r+18),y+Math.sin(a)*(r+18),2.4,.85,sk.color);else drawPoisonBubble(x+Math.cos(a)*(r+16),y+Math.sin(a)*(r+16),2.2,.8);}
 // rising poison mist + drips
 for(let i=0;i<8;i++){let ph=(t*.4+i/8)%1,px=x+Math.sin(i*1.5+t*.5)*r*.9,py=y+r*.3-ph*r*1.6;ctx.globalAlpha=(1-ph)*.5;ctx.fillStyle='#c7ff35';ctx.beginPath();ctx.arc(px,py,1.4,0,TAU);ctx.fill();}
 ctx.restore();
}
function drawToxicFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // toxic rim + infected veins + poison
 ctx.strokeStyle='#c7ff35';ctx.lineWidth=1.5;ctx.globalAlpha=.5;ctx.beginPath();ctx.arc(x,y,r+4,0,TAU);ctx.stroke();ctx.globalAlpha=1;
 for(let i=0;i<6;i++){let a=i*TAU/6+(x*.01%1);drawToxicVein(x,y,r,a,.5);}
 // poison bubbles on the surface + slow drip
 for(let i=0;i<4;i++){let ph=(t*.7+i*.25)%1;drawPoisonBubble(x+Math.cos(i*2.4+t*.4)*r*.7,y+Math.sin(i*2.4+t*.4)*r*.5-ph*r*.8,1.8,.8*Math.sin(ph*Math.PI));}
 drawToxicSpark(x,y,r*.22,.8,'#edff9e');
 ctx.restore();
}
{const _dbToxic=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='toxic'&&state!=='menu'&&state!=='stages';if(on)drawToxicBack(b);_dbToxic(b,isBlue);if(on)drawToxicFront(b)}}

/* ===== PRISM NOVA · remade · NOVA + PURE ENERGY + CELESTIAL + ANGELIC themes ===== */
// prismatic accent
function drawPrismAcc(elapsed,fallback){return 'hsl('+(((elapsed||0)*90)%360|0)+',100%,80%)'}
// a nova spark / celestial shard
function drawPrismSpark(cx,cy,size,alpha,color){
 ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=alpha;ctx.fillStyle=color||'#fff';ctx.shadowBlur=10;ctx.shadowColor='#55aaff';
 ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.5,0);ctx.lineTo(0,size);ctx.lineTo(-size*.5,0);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.restore();
}
// an angelic halo
function drawAngelicHalo(cx,cy,radius,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#fff';ctx.lineWidth=1.4;ctx.shadowBlur=12;ctx.shadowColor='#55aaff';ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.restore();
}
// cinematic nova burst ring
function drawNovaBurst(cx,cy,radius,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#fff';ctx.lineWidth=2.5;ctx.shadowBlur=24;ctx.shadowColor=color||'#55aaff';ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.restore();
}
// angelic cinematic wing
function drawCelestialWing(cx,cy,side,t,alpha,color){
 ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#fff';ctx.lineWidth=1.6;ctx.lineCap='round';ctx.shadowBlur=14;ctx.shadowColor='#55aaff';
 let fl=Math.sin(t*4)*3;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(side*18,fl-14,side*30,fl-2);ctx.quadraticCurveTo(side*22,fl+6,side*32,fl+14);ctx.quadraticCurveTo(side*14,fl+8,0,0);ctx.stroke();
 for(let i=1;i<=3;i++){ctx.globalAlpha=alpha*(.6-i*.12);ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(side*(10+i*6),fl-8-i*2,side*(14+i*8),fl-2);ctx.stroke();}
 ctx.shadowBlur=0;ctx.restore();
}
function drawPrismBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin(),acc=drawPrismAcc(t,sk.accent),pulse=1+.12*Math.sin(t*3);
 ctx.save();ctx.globalCompositeOperation='lighter';
 // big cinematic celestial pure-energy halo
 let g=ctx.createRadialGradient(x,y,r*.3,x,y,r*3.6);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.3,'rgba(85,170,255,.30)');g.addColorStop(.55,'rgba(255,141,231,.18)');g.addColorStop(.8,'rgba(255,255,255,.06)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3.6,0,TAU);ctx.fill();
 // multiple angelic halos + nova rings + dashed orbits
 drawAngelicHalo(x,y,r+10+Math.sin(t*3)*2,.5,'#fff');drawAngelicHalo(x,y,(r+24)*pulse,.32,acc);drawAngelicHalo(x,y,r+38,.18,'#55aaff');
 drawNovaBurst(x,y,r+16+Math.sin(t*4)*3,.35,acc);
 ctx.strokeStyle=acc;ctx.lineWidth=1;ctx.globalAlpha=.45;ctx.setLineDash([3,6]);ctx.beginPath();ctx.arc(x,y,r+18,t*.5,t*.5+TAU);ctx.stroke();ctx.beginPath();ctx.arc(x,y,r+30,-t*.3,-t*.3+TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
 // orbiting prism shards + pure-energy sparks
 for(let i=0;i<10;i++){let a=t*1.2+i*TAU/10;drawPrismSpark(x+Math.cos(a)*(r+22+Math.sin(t*3+i)*3),y+Math.sin(a)*(r+22+Math.sin(t*3+i)*3),3,.9,i%2?acc:'#fff');}
 // cinematic angelic celestial wings
 drawCelestialWing(x-r,y,1,t,.5,'#fff');drawCelestialWing(x+r,y,-1,t,.5,'#fff');
 ctx.restore();
}
function drawPrismFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin(),acc=drawPrismAcc(t,sk.accent);
 ctx.save();ctx.globalCompositeOperation='lighter';
 // prismatic rim + inner pure-energy core + nova flash
 ctx.strokeStyle=acc;ctx.lineWidth=2;ctx.globalAlpha=.7;ctx.shadowBlur=16;ctx.shadowColor=sk.glow;ctx.beginPath();ctx.arc(x,y,r+4,0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1;
 // rotating prism facets
 for(let i=0;i<6;i++){let a=t*1.5+i*Math.PI/3;ctx.strokeStyle=i%2?acc:'#fff';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2);ctx.lineTo(x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95);ctx.stroke();}
 // nova core + angelic pulse + cinematic spark
 ctx.fillStyle='#ffffff';ctx.shadowBlur=18;ctx.shadowColor='#55aaff';ctx.beginPath();ctx.arc(x,y,r*.32,0,TAU);ctx.fill();ctx.shadowBlur=0;drawPrismSpark(x,y,r*.28,.9,acc);drawPrismSpark(x,y,r*.16,.7,'#fff');
 // pulsing white flash
 ctx.globalAlpha=.25+.25*Math.sin(t*14);ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,r*.4,0,TAU);ctx.fill();ctx.globalAlpha=1;
 ctx.restore();
}
{const _dbPrism=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='prism'&&state!=='menu'&&state!=='stages';if(on)drawPrismBack(b);_dbPrism(b,isBlue);if(on)drawPrismFront(b)}}

/* ===== RUST MONARCH · remade · BRONZE + RUST + METAL themes ===== */
// metallic gradient fill for a circle
function drawMetalFill(cx,cy,radius,alpha){
 ctx.save();ctx.globalAlpha=alpha;
 let g=ctx.createRadialGradient(cx-radius*.35,cy-radius*.35,radius*.1,cx,cy,radius);
 g.addColorStop(0,'#ffe6c4');g.addColorStop(.35,'#d46a3a');g.addColorStop(.7,'#8a3b1d');g.addColorStop(1,'#3a1a0c');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,radius,0,TAU);ctx.fill();ctx.restore();
}
// a rust flake / oxide speck
function drawRustFlake(cx,cy,size,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color||'#8a3b1d';ctx.shadowBlur=6;ctx.shadowColor='#3a1a0c';
 ctx.beginPath();for(let i=0;i<5;i++){let a=i*TAU/5+size*.3,rr=size*(i%2?.5:1);ctx.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.restore();
}
// a magnetic field arc (iron-filing style)
function drawMagnetArc(cx,cy,radius,a0,span,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#ffd0a8';ctx.lineWidth=1.2;ctx.lineCap='round';ctx.shadowBlur=8;ctx.shadowColor='#d46a3a';
 ctx.beginPath();ctx.arc(cx,cy,radius,a0,a0+span);ctx.stroke();ctx.shadowBlur=0;ctx.restore();
}
// a rivet / bolt stud
function drawRivet(cx,cy,size,alpha){
 ctx.save();ctx.globalAlpha=alpha;let g=ctx.createRadialGradient(cx-size*.3,cy-size*.3,size*.1,cx,cy,size);
 g.addColorStop(0,'#fff0dc');g.addColorStop(.5,'#c98a5a');g.addColorStop(1,'#5a2a14');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,size,0,TAU);ctx.fill();ctx.restore();
}
function drawRustBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();
 // muted bronze aura (matte, not shiny)
 ctx.globalCompositeOperation='source-over';
 let g=ctx.createRadialGradient(x,y,r*.3,x,y,r*2.6);g.addColorStop(0,'rgba(160,90,50,.16)');g.addColorStop(.5,'rgba(120,55,24,.10)');g.addColorStop(1,'rgba(40,18,8,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*2.6,0,TAU);ctx.fill();
 // slow rotating gear ring
 ctx.save();ctx.translate(x,y);ctx.rotate(t*.25);
 ctx.globalAlpha=.38;ctx.strokeStyle='#8a5a3a';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,0,r+20,0,TAU);ctx.stroke();
 for(let i=0;i<14;i++){let a=i*TAU/14;ctx.fillStyle=i%2?'#9a6340':'#6a3a1e';ctx.fillRect(Math.cos(a)*(r+17)-3,Math.sin(a)*(r+17)-2.5,6,5);} 
 ctx.restore();
 // magnetic field arcs (subtle)
 for(let i=0;i<3;i++){let ph=(t*.22+i/3)%1,rr=r+14+ph*r*1.1;drawMagnetArc(x,y,rr,t*.4+i*2.1,TAU*.55,(1-ph)*.28,i%2?'#cfa07a':'#a65a34');}
 // orbiting metal scraps
 for(let i=0;i<8;i++){let a=t*.55+i*TAU/8,rr=r+24+Math.sin(t*1.2+i)*3,px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;
  if(i%3===0) drawRivet(px,py,2.0,.75);
  else if(i%3===1) drawRustFlake(px,py,3.0,.72,i%2?'#a24a22':'#7a3316');
  else {ctx.save();ctx.translate(px,py);ctx.rotate(a+t*.5);ctx.globalAlpha=.7;ctx.fillStyle='#8a5a38';ctx.fillRect(-4,-2,8,4);ctx.restore();}}
 ctx.restore();
}
function drawRustFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();
 // forged bronze body plate (matte)
 drawMetalFill(x,y,r*1.02,.96);
 // dull armor bands
 ctx.save();ctx.globalAlpha=.12;
 for(let i=-2;i<=2;i++){let yy=y+i*r*.28;ctx.fillStyle=i%2?'#d8b58a':'#6a3a1e';ctx.fillRect(x-r,yy-r*.07,r*2,r*.14);} 
 ctx.restore();
 // rust/oxidation patches
 for(let i=0;i<7;i++){let a=i*TAU/7+t*.08,rr=r*(.22+((i*29)%42)/100);drawRustFlake(x+Math.cos(a)*rr,y+Math.sin(a)*rr,3.0+((i*13)%3)*.4,.38,i%3?'#6f2f14':'#8a3b1d');}
 // rim (low glow)
 ctx.globalAlpha=.55;ctx.strokeStyle='#c89a70';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
 ctx.globalAlpha=.22;ctx.strokeStyle='#6a3a1e';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,r*.86,0,TAU);ctx.stroke();
 // rivets
 for(let i=0;i<8;i++){let a=t*.25+i*TAU/8;drawRivet(x+Math.cos(a)*r*.82,y+Math.sin(a)*r*.82,1.8,.8);}
 // inner gear
 ctx.save();ctx.translate(x,y);ctx.rotate(-t*.55);
 ctx.globalAlpha=.28;ctx.strokeStyle='#b07a55';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,r*.46,0,TAU);ctx.stroke();
 for(let i=0;i<8;i++){let a=i*TAU/8;ctx.globalAlpha=.45;ctx.fillStyle=i%2?'#9a6340':'#6a3a1e';ctx.fillRect(Math.cos(a)*r*.44-2,Math.sin(a)*r*.44-1.5,4,3);} 
 ctx.restore();
 // slow magnetic arc
 drawMagnetArc(x,y,r*.54,t*.8,Math.PI*1.1,.28,'#cfa07a');
 drawMagnetArc(x,y,r*.54,t*.8+Math.PI,Math.PI*1.1,.22,'#8a4a2a');
 // muted core
 ctx.globalAlpha=.28+.08*Math.sin(t*4);let cg=ctx.createRadialGradient(x-r*.08,y-r*.08,0,x,y,r*.46);cg.addColorStop(0,'rgba(255,228,190,.7)');cg.addColorStop(.5,'rgba(190,110,70,.28)');cg.addColorStop(1,'rgba(120,55,24,0)');ctx.fillStyle=cg;ctx.beginPath();ctx.arc(x,y,r*.46,0,TAU);ctx.fill();
 ctx.globalAlpha=1;drawRivet(x,y,2.4,.85);
 // rusty barrier (passive) when active - floating metal scraps
 if(rustBarrierT>0&&rustBarrierHp>0){
  let ba=.22+.1*Math.sin(t*4),BR=r+24;
  ctx.save();ctx.globalCompositeOperation='source-over';
  // barrier shell (matte metal)
  ctx.globalAlpha=ba+.12;ctx.strokeStyle='#c89a70';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,BR,0,TAU);ctx.stroke();
  ctx.globalAlpha=.12+.06*Math.sin(t*3);ctx.strokeStyle='#8a4a2a';ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,BR,0,TAU);ctx.stroke();
  // rotating segmented plates
  for(let i=0;i<6;i++){let a0=t*.6+i*TAU/6;ctx.globalAlpha=.32+.08*Math.sin(t*2+i);ctx.strokeStyle=i%2?'#cfa07a':'#8a5a3a';ctx.lineWidth=2.6;ctx.lineCap='round';ctx.beginPath();ctx.arc(x,y,BR,a0,a0+TAU/10);ctx.stroke();}
  // HP arc
  ctx.globalAlpha=.3;ctx.strokeStyle='#d2a57a';ctx.setLineDash([6,5]);ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,BR+6,-Math.PI/2,-Math.PI/2+TAU*(rustBarrierHp/30));ctx.stroke();ctx.setLineDash([]);
  ctx.restore();
  // small metal scraps floating around player (helpers)
  for(let i=0;i<12;i++){
   let ang=t*.9+i*TAU/12,rr=BR+6+Math.sin(t*1.8+i*1.7)*4,px=x+Math.cos(ang)*rr,py=y+Math.sin(ang)*rr;
   if(i%3===0) drawRivet(px,py,2.2,.82);
   else if(i%3===1) drawRustFlake(px,py,3.0,.78,i%2?'#a24a22':'#7a3316');
   else {ctx.save();ctx.translate(px,py);ctx.rotate(ang+t*1.2);ctx.globalAlpha=.74;ctx.fillStyle=i%2?'#9a6340':'#6a3a1e';ctx.fillRect(-4.5,-2,9,4);ctx.strokeStyle='#b07a55';ctx.lineWidth=.5;ctx.strokeRect(-4.5,-2,9,4);ctx.restore();}
  }
  drawMagnetArc(x,y,BR+12,t*1.1,TAU*.3,.26,'#cfa07a');
  drawMagnetArc(x,y,BR+12,t*1.1+Math.PI,TAU*.3,.22,'#8a4a2a');
  ctx.globalAlpha=.82;ctx.fillStyle='#d8b58a';ctx.font='bold 9px Segoe UI';ctx.textAlign='center';ctx.fillText(rustBarrierHp+' HP', x, y-BR-10);
 }
 ctx.restore();
}
{const _dbRust=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='rust'&&state!=='menu'&&state!=='stages';if(on)drawRustBack(b);_dbRust(b,isBlue);if(on)drawRustFront(b)}}

/* ===== PROJECTION FRAME · remade · BLUE CORES + BLUE FRAMES ===== */
// a hollow blue projection frame (film-cell rectangle)
function drawFrameRect(cx,cy,w,h,rot,alpha,color,lw){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#5ab6ff';ctx.lineWidth=lw||1.4;ctx.shadowBlur=8;ctx.shadowColor='#1e6bff';
 ctx.strokeRect(-w/2,-h/2,w,h);ctx.shadowBlur=0;ctx.restore();
}
// a blue projection core
function drawProjectionCore(cx,cy,radius,alpha,pulse){
 ctx.save();ctx.globalAlpha=alpha;
 let g=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);g.addColorStop(0,'rgba(235,248,255,1)');g.addColorStop(.35,'rgba(90,182,255,.95)');g.addColorStop(.7,'rgba(30,107,255,.45)');g.addColorStop(1,'rgba(10,60,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,radius*(pulse||1),0,TAU);ctx.fill();ctx.restore();
}
// a blue square breaking apart
function drawFrameShatter(fs,t){
 let k=Math.max(0,fs.life/fs.max),size=20+(1-k)*56;
 ctx.save();ctx.translate(fs.x,fs.y);ctx.rotate(fs.rot+(1-k)*.6);ctx.globalAlpha=k;
 ctx.strokeStyle='#5ab6ff';ctx.lineWidth=2.4;ctx.shadowBlur=18;ctx.shadowColor='#1e6bff';
 ctx.strokeRect(-size/2,-size/2,size,size);
 ctx.globalAlpha=k*.55;ctx.strokeStyle='#e8f6ff';ctx.lineWidth=1;
 ctx.strokeRect(-size/2+5,-size/2+5,size-10,size-10);
 ctx.restore();
}
// a live projection-frame marker on an enemy
function drawFrameEscape(t){
 if(!frameEscape)return;
 let k=clamp(frameEscape.t/5,0,1);
 let sz=blue.r+26+Math.sin(t*5)*3;
 ctx.save();
 ctx.shadowBlur=22;ctx.shadowColor='#1e6bff';
 ctx.globalAlpha=.18;ctx.fillStyle='#1e6bff';ctx.fillRect(blue.x-sz,blue.y-sz,sz*2,sz*2);
 ctx.globalAlpha=.95;ctx.strokeStyle='#5ab6ff';ctx.lineWidth=3;ctx.strokeRect(blue.x-sz,blue.y-sz,sz*2,sz*2);
 ctx.globalAlpha=.6;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=1.6;ctx.strokeRect(blue.x-sz+6,blue.y-sz+6,sz*2-12,sz*2-12);
 ctx.globalAlpha=1;ctx.strokeStyle='#e8f6ff';ctx.lineWidth=4;let c=15;
 for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){ctx.beginPath();ctx.moveTo(blue.x+sx*sz,blue.y+sy*(sz-c));ctx.lineTo(blue.x+sx*sz,blue.y+sy*sz);ctx.lineTo(blue.x+sx*(sz-c),blue.y+sy*sz);ctx.stroke();}
 ctx.fillStyle='#e8f6ff';ctx.font='bold 12px Segoe UI';ctx.textAlign='center';
 ctx.fillText('FRAME '+frameEscape.t.toFixed(1)+'s',blue.x,blue.y-blue.r-38);
 ctx.globalAlpha=.8;ctx.fillStyle='#1e6bff';ctx.fillRect(blue.x-sz,blue.y+sz+10,sz*2*k,4);
 ctx.globalAlpha=.35;ctx.strokeStyle='#5ab6ff';ctx.lineWidth=1;ctx.strokeRect(blue.x-sz,blue.y+sz+10,sz*2,4);
 ctx.restore();
}
function drawAcceleration(t){
 let ac=acceleration;
 if(!ac&&accelInvuln<=0)return;
 ctx.save();
 ctx.shadowBlur=18;ctx.shadowColor='#1e6bff';
 ctx.globalAlpha=.8;ctx.strokeStyle=accelInvuln>0?'#e8f6ff':'#5ab6ff';ctx.lineWidth=2.4;
 ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+15+Math.sin(t*10)*1.5,0,TAU);ctx.stroke();
 ctx.globalAlpha=.35;ctx.strokeStyle='#1e6bff';ctx.lineWidth=1.4;
 ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+23+Math.sin(t*6)*2,0,TAU);ctx.stroke();
 if(ac){
  if(ac.phase==='windup'){
   let k=clamp(ac.t/.5,0,1);
   ctx.globalAlpha=.95;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+26,-Math.PI/2,-Math.PI/2+TAU*k);ctx.stroke();
   ctx.globalAlpha=1;ctx.fillStyle='#e8f6ff';ctx.font='bold 12px Segoe UI';ctx.textAlign='center';
   ctx.fillText('ACCEL '+(.5-ac.t).toFixed(1)+'s',blue.x,blue.y-blue.r-36);
  }
  for(let i=ac.idx;i<ac.targets.length;i++){
   let e=ac.targets[i];if(!e||e.hp<=0)continue;
   let r=e.r+14+Math.sin(t*8+i)*2;
   ctx.globalAlpha=.85;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(e.x,e.y,r,t*1.3,t*1.3+4.4);ctx.stroke();
   ctx.globalAlpha=.4;ctx.strokeStyle='#5ab6ff';ctx.lineWidth=1;
   ctx.beginPath();ctx.arc(e.x,e.y,r+7,0,TAU);ctx.stroke();
  }
 }
 ctx.restore();
}
function drawRushTrail(t){
 if(!rushTrail.length)return;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let tr of rushTrail){let k=clamp(tr.life/tr.max,0,1);
  ctx.globalAlpha=k*.5;ctx.fillStyle='#1e6bff';ctx.beginPath();ctx.arc(tr.x,tr.y,tr.r*1.25,0,TAU);ctx.fill();
  ctx.globalAlpha=k*.85;ctx.strokeStyle='#5ab6ff';ctx.lineWidth=1.6;ctx.shadowBlur=12;ctx.shadowColor='#1e6bff';
  ctx.strokeRect(tr.x-tr.r*.72,tr.y-tr.r*.72,tr.r*1.44,tr.r*1.44);
  ctx.globalAlpha=k*.35;ctx.strokeStyle='#e8f6ff';ctx.lineWidth=1;ctx.strokeRect(tr.x-tr.r*.5,tr.y-tr.r*.5,tr.r,tr.r);
 }
 ctx.restore();
}
function drawProjectionRush(t){
 let pr=projectionRush;if(!pr)return;
 ctx.save();
 ctx.globalAlpha=.10+.025*Math.sin(t*6);ctx.fillStyle='#1e6bff';ctx.fillRect(0,0,W,H);
 let tgt=pr.target&&pr.target.hp>0?pr.target:null;
 if(tgt){ctx.globalAlpha=.35;ctx.strokeStyle='#5ab6ff';ctx.lineWidth=1.4;ctx.setLineDash([7,9]);ctx.beginPath();ctx.moveTo(pr.from.x,pr.from.y);ctx.lineTo(tgt.x,tgt.y);ctx.stroke();ctx.setLineDash([]);
  let r=tgt.r+16;ctx.globalAlpha=.9;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor='#1e6bff';
  ctx.beginPath();ctx.arc(tgt.x,tgt.y,r,t*.9,t*.9+4.9);ctx.stroke();
  let c=9;for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){ctx.beginPath();ctx.moveTo(tgt.x+sx*r,tgt.y+sy*(r-c));ctx.lineTo(tgt.x+sx*r,tgt.y+sy*r);ctx.lineTo(tgt.x+sx*(r-c),tgt.y+sy*r);ctx.stroke();}}
 ctx.shadowBlur=16;ctx.shadowColor='#1e6bff';
 for(let i=0;i<pr.frames.length;i++){let f=pr.frames[i];if(f.hit||!f.shown)continue;let pop=clamp((f.pop||0)/.34,0,1),sz=(23+3.2*Math.sin(t*6+i*1.7))*(.1+.9*pop);
  ctx.globalAlpha=.9*pop;ctx.strokeStyle='#5ab6ff';ctx.lineWidth=2.6;ctx.strokeRect(f.x-sz,f.y-sz,sz*2,sz*2);
  ctx.globalAlpha=.65*pop;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=1.4;ctx.strokeRect(f.x-sz+5,f.y-sz+5,sz*2-10,sz*2-10);
  ctx.globalAlpha=pop;ctx.strokeStyle='#e8f6ff';ctx.lineWidth=3;let c=8;
  for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){ctx.beginPath();ctx.moveTo(f.x+sx*sz,f.y+sy*(sz-c));ctx.lineTo(f.x+sx*sz,f.y+sy*sz);ctx.lineTo(f.x+sx*(sz-c),f.y+sy*sz);ctx.stroke();}}
 if(pr.phase==='charge'){
  let k=1-clamp(pr.t/2,0,1);
  ctx.globalAlpha=.95;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=3;ctx.shadowBlur=14;ctx.shadowColor='#1e6bff';
  ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+16,-Math.PI/2,-Math.PI/2+TAU*k);ctx.stroke();
  ctx.fillStyle='#e8f6ff';ctx.font='bold 12px Segoe UI';ctx.textAlign='center';ctx.fillText('RUSH '+(2-pr.t).toFixed(1)+'s',blue.x,blue.y-blue.r-30);
 }
 ctx.restore();
}
function drawProjectionMarker(f,t){
 let life=Math.max(0,f.life/f.max),fl=.7+.3*Math.sin(t*24+f.x),tr=f.target,tx=tr?tr.x:f.x,ty=tr?tr.y:f.y;
 // half-size is always larger than the enemy radius, so the square swallows the whole foe
 let size=(tr?tr.r:27)+11+2.5*Math.sin(t*6+f.y);
 ctx.save();ctx.translate(tx,ty);
 // blue containment tint over the trapped enemy
 ctx.globalAlpha=.24*life;ctx.fillStyle='#1e6bff';ctx.fillRect(-size,-size,size*2,size*2);
 let pg=ctx.createRadialGradient(0,0,size*.2,0,0,size*1.5);pg.addColorStop(0,'rgba(30,107,255,0)');pg.addColorStop(.7,'rgba(30,107,255,'+(.18*life)+')');pg.addColorStop(1,'rgba(90,182,255,0)');ctx.fillStyle=pg;ctx.fillRect(-size*1.5,-size*1.5,size*3,size*3);
 // solid blue frame swallowing the target
 ctx.globalAlpha=life;ctx.strokeStyle='#5ab6ff';ctx.lineWidth=2.6;ctx.shadowBlur=20;ctx.shadowColor='#1e6bff';ctx.strokeRect(-size,-size,size*2,size*2);
 // inner glow line
 ctx.globalAlpha=life*.6;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=1;ctx.strokeRect(-size+4,-size+4,size*2-8,size*2-8);
 // bright corner brackets
 ctx.globalAlpha=life;ctx.strokeStyle='#e8f6ff';ctx.lineWidth=3;let c=Math.max(9,size*.3);
 for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){ctx.beginPath();ctx.moveTo(sx*size,sy*(size-c));ctx.lineTo(sx*size,sy*size);ctx.lineTo(sx*(size-c),sy*size);ctx.stroke();}
 // moving scanline inside the cell
 ctx.globalAlpha=life*(.3+.3*Math.sin(t*18+f.x));ctx.strokeStyle='#bfe4ff';ctx.lineWidth=1.2;
 let sy=Math.sin(t*7+f.y)*size*.72;ctx.beginPath();ctx.moveTo(-size+3,sy);ctx.lineTo(size-3,sy);ctx.stroke();
 // remaining-time bar along the top edge
 ctx.globalAlpha=life;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-size,-size-5);ctx.lineTo(-size+size*2*life,-size-5);ctx.stroke();
 drawProjectionCore(0,0,10*life+4,life,1);
 ctx.restore();
}
function drawProjectionBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 // blue halo + blue core glow behind the ball
 let hg=ctx.createRadialGradient(x,y,r*.4,x,y,r*2.6);hg.addColorStop(0,'rgba(90,182,255,.32)');hg.addColorStop(.55,'rgba(30,107,255,.16)');hg.addColorStop(1,'rgba(30,107,255,0)');ctx.fillStyle=hg;ctx.beginPath();ctx.arc(x,y,r*2.6,0,TAU);ctx.fill();
 drawProjectionCore(x,y,r*2.2,.5,1+.06*Math.sin(t*4));
 // perspective blue frame lines radiating outward
 ctx.strokeStyle='rgba(90,182,255,.32)';ctx.lineWidth=1;for(let i=0;i<8;i++){let a=i*TAU/8+t*.15,rr=r*1.2+r*1.5;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*(r+6),y+Math.sin(a)*(r+6));ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);ctx.stroke();}
 // orbiting blue projection frames (film cells)
 for(let i=0;i<8;i++){let a=t*.7+i*TAU/8,rr=r+24+Math.sin(t*2+i)*4;drawFrameRect(x+Math.cos(a)*rr,y+Math.sin(a)*rr,17,12,a+t*.5,.85,i%2?'#5ab6ff':'#bfe4ff',1.3);}
 ctx.restore();
}
function drawProjectionFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin(),fl=.85+.15*Math.sin(t*20);
 ctx.save();ctx.globalCompositeOperation='lighter';
 // bright blue core
 drawProjectionCore(x,y,r*.62,.95,fl);
 // blue frame ring + dashed orbit
 ctx.strokeStyle='#5ab6ff';ctx.lineWidth=2;ctx.globalAlpha=.8;ctx.shadowBlur=14;ctx.shadowColor='#1e6bff';ctx.beginPath();ctx.arc(x,y,r*.98,0,TAU);ctx.stroke();ctx.shadowBlur=0;
 ctx.globalAlpha=.55;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(x,y,r*1.18,t*.9,t*.9+TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
 // blue viewfinder corner brackets around the model
 ctx.strokeStyle='#bfe4ff';ctx.lineWidth=2;ctx.shadowBlur=12;ctx.shadowColor='#1e6bff';let o=r+7,c=8;
 for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){ctx.beginPath();ctx.moveTo(x+sx*o,y+sy*(o-c));ctx.lineTo(x+sx*o,y+sy*o);ctx.lineTo(x+sx*(o-c),y+sy*o);ctx.stroke();}
 // blue frame cross lines
 ctx.globalAlpha=.45;ctx.strokeStyle='#5ab6ff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-r*.55,y-r*.55);ctx.lineTo(x+r*.55,y+r*.55);ctx.moveTo(x+r*.55,y-r*.55);ctx.lineTo(x-r*.55,y+r*.55);ctx.stroke();
 // horizontal scanline flicker
 ctx.globalAlpha=.25+.2*Math.sin(t*30);ctx.strokeStyle='#bfe4ff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-r*.9,y+Math.sin(t*9)*r*.4);ctx.lineTo(x+r*.9,y+Math.sin(t*9)*r*.4);ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1;
 ctx.restore();
}
{const _dbProjection=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='projection'&&state!=='menu'&&state!=='stages';if(on)drawProjectionBack(b);_dbProjection(b,isBlue);if(on)drawProjectionFront(b)}}
function drawSelfProjectionFrame(f,t){
 let life=clamp(f.life/f.max,0,1),size=25+2.2*Math.sin(t*4+f.y);
 ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.rot||0);
 ctx.globalAlpha=.16*life;ctx.fillStyle='#1e6bff';ctx.fillRect(-size,-size,size*2,size*2);
 ctx.globalAlpha=.9*life;ctx.strokeStyle='#5ab6ff';ctx.lineWidth=2.4;ctx.shadowBlur=16;ctx.shadowColor='#1e6bff';ctx.strokeRect(-size,-size,size*2,size*2);
 ctx.shadowBlur=0;ctx.globalAlpha=.65*life;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=1.1;ctx.strokeRect(-size+6,-size+6,size*2-12,size*2-12);
 ctx.globalAlpha=.9*life;ctx.strokeStyle='#e8f6ff';ctx.lineWidth=3;let c=Math.max(8,size*.32);
 for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){ctx.beginPath();ctx.moveTo(sx*size,sy*(size-c));ctx.lineTo(sx*size,sy*size);ctx.lineTo(sx*(size-c),sy*size);ctx.stroke();}
 drawProjectionCore(0,0,8*life+4,life*.9,1);
 ctx.globalAlpha=life;ctx.strokeStyle='#bfe4ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-size,size+6);ctx.lineTo(-size+size*2*life,size+6);ctx.stroke();
 ctx.restore();
}
function drawProjectionFramesOnTop(){if(equippedSkin!=='projection'||state==='menu'||state==='stages')return;if(rushTrail.length)drawRushTrail(elapsed);if(projectionRush)drawProjectionRush(elapsed);if(acceleration||accelInvuln>0)drawAcceleration(elapsed);if(frameEscape)drawFrameEscape(elapsed);for(let f of selfProjectionFrames)drawSelfProjectionFrame(f,elapsed);for(let f of projectionFrames)drawProjectionMarker(f,elapsed);for(let fs2 of frameShatters)drawFrameShatter(fs2,elapsed);}
{const _drnProjection=drawReadyNotes;drawReadyNotes=function(){_drnProjection();drawProjectionFramesOnTop()}}

/* ===== ABYSSAL CHOIR · remade · DEEP SEA + ABYSSAL MONSTER + DARK CYAN ===== */
// spectral deep-sea fish
function drawAbyssFish(cx,cy,size,dir,alpha,color,t){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(dir);ctx.globalAlpha=alpha;ctx.fillStyle=color||'#47d7c6';ctx.shadowBlur=10;ctx.shadowColor='#0d7f8f';
 // body
 ctx.beginPath();ctx.ellipse(0,0,size,size*.42,0,0,TAU);ctx.fill();
 // wiggling tail
 let wig=Math.sin((t||0)*10+cx*.1)*size*.25;
 ctx.beginPath();ctx.moveTo(-size*.85,0);ctx.lineTo(-size*1.6,-size*.5+wig);ctx.lineTo(-size*1.3,0);ctx.lineTo(-size*1.6,size*.5+wig);ctx.closePath();ctx.fill();
 // dorsal fin
 ctx.beginPath();ctx.moveTo(0,-size*.35);ctx.lineTo(size*.2,-size*.8);ctx.lineTo(size*.5,-size*.3);ctx.closePath();ctx.fill();
 // glowing eye
 ctx.shadowBlur=0;ctx.fillStyle='#eaffff';ctx.beginPath();ctx.arc(size*.45,-size*.08,size*.12,0,TAU);ctx.fill();
 ctx.restore();
}
// menacing abyssal swarm fish: oversized silhouette, bared teeth, spined dorsal ridge
function drawAbyssSwarmFish(f,t){
 let s=f.size*clamp((f.age||0)/.2,.3,1);
 ctx.save();ctx.globalCompositeOperation='lighter';
 let g=ctx.createRadialGradient(f.x,f.y,2,f.x,f.y,s*3.6);
 g.addColorStop(0,'rgba(13,127,143,.45)');g.addColorStop(1,'rgba(4,40,52,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,s*3.6,0,TAU);ctx.fill();
 ctx.restore();
 drawAbyssFish(f.x,f.y,s*1.2,f.dir,.25,'#0d7f8f',t+f.seed);
 drawAbyssFish(f.x,f.y,s,f.dir,.98,'#47d7c6',t+f.seed);
 ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.dir);ctx.globalCompositeOperation='lighter';
 ctx.fillStyle='#eaffff';
 for(let i=0;i<3;i++){let ty=-s*.16+i*s*.16;ctx.beginPath();ctx.moveTo(s*.62,ty);ctx.lineTo(s*.42,ty+s*.07);ctx.lineTo(s*.62,ty+s*.14);ctx.closePath();ctx.fill()}
 ctx.strokeStyle='#8ff7ef';ctx.lineWidth=Math.max(1.2,s*.11);ctx.beginPath();
 for(let i=0;i<4;i++){let u=i/3,bx=-s*.25+u*s*.55;ctx.moveTo(bx,-s*.3);ctx.lineTo(bx+s*.08,-s*.62*(1-u*.55))}
 ctx.stroke();
 ctx.restore();
}
// abyssal chain wrapping an enemy (active skill) or four chains pinning it in place (passive)
function drawAbyssChain(c,t){
 if(c.passive){drawPinnedChain(c,t);return}
 let e=c.target;if(!e)return;let a=Math.max(0,c.life/c.max),r=e.r+10;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let side=-1;side<=1;side+=2){
  for(let i=0;i<9;i++){let u=i/8,ang=-Math.PI/2+side*(u-.5)*2.4+Math.sin(t*3+i)*.15,rr=r+Math.sin(u*Math.PI)*6;
   let px=e.x+Math.cos(ang)*rr,py=e.y+Math.sin(ang)*rr;
   ctx.save();ctx.translate(px,py);ctx.rotate(ang+u*2);ctx.globalAlpha=a*.9;
   ctx.strokeStyle='#0d7f8f';ctx.lineWidth=2.4;ctx.beginPath();ctx.ellipse(0,0,4.2,2.4,0,0,TAU);ctx.stroke();
   ctx.strokeStyle='#8ff7ef';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,4.2,2.4,0,0,TAU);ctx.stroke();
   ctx.restore();}
 }
 // anchor glow
 ctx.globalAlpha=a*.5;ctx.strokeStyle='#47d7c6';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(e.x,e.y,r+4,0,TAU);ctx.stroke();
 ctx.restore();
}
// four abyssal chains dragging a captive enemy in place
function drawPinnedChain(c,t){
 let e=c.target;if(!e||!c.anchors)return;let a=clamp(c.life/.6,0,1),t0=c.t||0;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<4;i++){
  let an=c.anchors[i],ct=t0-i*.1,p=clamp(ct/.26,0,1);
  // abyssal gate: pulses before the lash, anchors the chain after
  let ga=a*(p<1?.5+.5*p:1);
  ctx.globalAlpha=ga*.4;ctx.fillStyle='rgba(13,127,143,.5)';
  ctx.beginPath();ctx.arc(an.x,an.y,13,0,TAU);ctx.fill();
  ctx.globalAlpha=ga;ctx.strokeStyle='#47d7c6';ctx.lineWidth=2.2;
  ctx.beginPath();ctx.arc(an.x,an.y,13+Math.sin(t*7+i*1.7)*3,0,TAU);ctx.stroke();
  ctx.globalAlpha=ga*.75;ctx.strokeStyle='#8ff7ef';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(an.x,an.y,7.5+Math.cos(t*5+i)*2,0,TAU);ctx.stroke();
  if(p<=0)continue;
  // chain path anchor -> captive, sagging under tension
  let dx=e.x-an.x,dy=e.y-an.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
  let tx=an.x+dx*p,ty=an.y+dy*p;
  let wob=Math.sin(t*9+i*1.6)*4.5*a;
  let mx=(an.x+tx)/2+nx*(11*a+wob),my=(an.y+ty)/2+ny*(11*a+wob);
  let segs=Math.max(1,Math.floor(d*p/15));
  ctx.globalAlpha=.95*a;
  for(let j=0;j<segs;j++){
   let u0=j/segs,u1=(j+1)/segs,i0=1-u0,i1=1-u1;
   let x0=i0*i0*an.x+2*i0*u0*mx+u0*u0*tx,y0=i0*i0*an.y+2*i0*u0*my+u0*u0*ty;
   let x1=i1*i1*an.x+2*i1*u1*mx+u1*u1*tx,y1=i1*i1*an.y+2*i1*u1*my+u1*u1*ty;
   let ang=Math.atan2(y1-y0,x1-x0);
   ctx.save();ctx.translate((x0+x1)/2,(y0+y1)/2);ctx.rotate(ang+(j%2?Math.PI/2:0));
   ctx.strokeStyle='#0d7f8f';ctx.lineWidth=2.6;ctx.beginPath();ctx.ellipse(0,0,7.2,3.1,0,0,TAU);ctx.stroke();
   ctx.strokeStyle='#8ff7ef';ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(0,0,7.2,3.1,0,0,TAU);ctx.stroke();
   ctx.restore();
  }
  // lash sparks as the chain snaps taut
  if(ct>0&&ct<.3){let sp=1-ct/.3,uu=clamp(ct/.26,0,1),iu=1-uu;
   let px=iu*iu*an.x+2*iu*uu*mx+uu*uu*tx,py=iu*iu*an.y+2*iu*uu*my+uu*uu*ty;
   ctx.globalAlpha=sp*a;ctx.fillStyle='#cffff7';
   for(let s=0;s<5;s++){ctx.beginPath();ctx.arc(px+Math.sin(s*2.4+t*18)*8,py+Math.cos(s*1.7+t*18)*8,1.7,0,TAU);ctx.fill()}}
 }
 // pin sigil grinding around the captive
 let pulse=Math.sin(t*5)*.5+.5;
 ctx.globalAlpha=a*(.5+.3*pulse);ctx.strokeStyle='#47d7c6';ctx.lineWidth=1.6;
 ctx.beginPath();ctx.arc(e.x,e.y,e.r+16,0,TAU);ctx.stroke();
 ctx.globalAlpha=a*(.28+.2*pulse);ctx.strokeStyle='#0d7f8f';ctx.lineWidth=1;
 ctx.setLineDash([6,10]);ctx.lineDashOffset=-t*30;
 ctx.beginPath();ctx.arc(e.x,e.y,e.r+26,0,TAU);ctx.stroke();
 ctx.setLineDash([]);
 ctx.restore();
}
// abyssal fin / spine
function drawAbyssFin(cx,cy,size,rot,alpha,color){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle=color||'#47d7c6';ctx.shadowBlur=8;ctx.shadowColor='#0d7f8f';
 ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(size*.5,-size*.9,size,0);ctx.quadraticCurveTo(size*.45,size*.35,0,0);ctx.fill();ctx.restore();
}
// abyssal portal: a jagged tear ripped open onto the deep, ringed with fangs and tentacles
function drawAbyssPortal(p,t){
 let open=clamp(p.t/.34,0,1),close=clamp(p.life/.55,0,1),a=Math.min(open,close);
 if(a<=0)return;
 let x=p.x,y=p.y,R=Math.pow(a,.6),S=p.scale||1,H=94*R*S,W=31*R*S;
 let wob=k=>Math.sin(t*3.1+k*1.7+p.seed)*3.2+Math.sin(t*6.3+k*3.7+p.seed*2)*1.2;
 let N=10,L=[],Rt=[];
 for(let i=0;i<=N;i++){let u=i/N,yy=y-H+2*H*u,bulge=Math.sin(u*Math.PI);
  L.push([x-bulge*W*(.82+.18*Math.sin(i*2.1+p.seed))+wob(i)*(.35+.65*bulge),yy]);}
 for(let i=N;i>=0;i--){let u=i/N,yy=y-H+2*H*u,bulge=Math.sin(u*Math.PI);
  Rt.push([x+bulge*W*(.82+.18*Math.sin(i*2.7+p.seed))+wob(i+7)*(.35+.65*bulge),yy]);}
 let path=()=>{ctx.beginPath();ctx.moveTo(x,y-H+1);for(let q of L)ctx.lineTo(q[0],q[1]);ctx.lineTo(x,y+H-1);for(let q of Rt)ctx.lineTo(q[0],q[1]);ctx.closePath()};
 // abyssal haze leaking out of the tear
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*.55;
 let hz=ctx.createRadialGradient(x,y,3,x,y,H*1.3);
 hz.addColorStop(0,'rgba(71,215,198,.20)');hz.addColorStop(.45,'rgba(13,127,143,.13)');hz.addColorStop(1,'rgba(4,40,52,0)');
 ctx.fillStyle=hz;ctx.beginPath();ctx.ellipse(x,y,W*2.9,H*1.45,0,0,TAU);ctx.fill();ctx.restore();
 // ink bleeding out of the rift mouth
 ctx.save();ctx.globalAlpha=a*.5;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#04161b';
 for(let i=0;i<5;i++){let ph=(t*.32+i/5)%1,ang=(i*2.4+p.seed)%TAU,rad=W*.7+ph*W*2.1;
  ctx.beginPath();ctx.arc(x+Math.cos(ang)*rad,y+Math.sin(ang)*rad*.8,3+ph*9,0,TAU);ctx.fill();}
 ctx.restore();
 // the rift: a vertical lens of deep black water
 ctx.save();ctx.globalAlpha=a;ctx.globalCompositeOperation='source-over';
 let g=ctx.createLinearGradient(x,y-H,x,y+H);
 g.addColorStop(0,'rgba(2,10,15,.97)');g.addColorStop(.42,'rgba(1,18,24,.98)');g.addColorStop(.62,'rgba(0,8,12,.99)');g.addColorStop(1,'rgba(0,3,6,1)');
 path();ctx.fillStyle=g;ctx.fill();
 path();ctx.strokeStyle='rgba(2,12,16,.95)';ctx.lineWidth=7;ctx.stroke();
 ctx.restore();
 // the deep inside: throat glow, angler lights, waiting silhouettes
 ctx.save();path();ctx.clip();ctx.globalAlpha=a;ctx.globalCompositeOperation='source-over';
 let th=ctx.createRadialGradient(x,y+H*.45,2,x,y+H*.45,W*2.2);
 th.addColorStop(0,'rgba(13,127,143,.38)');th.addColorStop(.5,'rgba(4,52,62,.28)');th.addColorStop(1,'rgba(0,4,8,0)');
 ctx.fillStyle=th;ctx.beginPath();ctx.arc(x,y+H*.45,W*2.2,0,TAU);ctx.fill();
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<7;i++){let ph=(t*.25+i/7)%1,px=x+Math.sin(i*3.3+p.seed+t*.5)*W*.55,py=y+H*.7-ph*H*1.5;
  ctx.globalAlpha=a*.7*(1-ph);ctx.fillStyle=i%3?'#47d7c6':'#cffff7';ctx.beginPath();ctx.arc(px,py,1.1+((i*5)%3)*.6,0,TAU);ctx.fill();}
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=a*.42;
 for(let i=0;i<3;i++){let ph=(t*.55+i/3)%1,py=y+H*.55-ph*H*1.1,px=x+Math.sin(t*1.4+i*2.2)*W*.45;
  drawAbyssFish(px,py,6.5,i%2?.2:-.2,.5,'#0a4550',t+i);}
 ctx.restore();
 // fangs of the rift rim
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=1;i<N;i++){let u=i/N,bulge=Math.sin(u*Math.PI);if(bulge<.25)continue;
  drawAbyssFin(L[i][0],L[i][1],8+9*bulge,i%2?.4:-.4,a*.7,'#47d7c6');
  drawAbyssFin(Rt[N-i][0],Rt[N-i][1],8+9*bulge,Math.PI+(i%2?-.4:.4),a*.7,'#47d7c6');}
 // bright torn rim
 ctx.globalAlpha=a;ctx.strokeStyle='#47d7c6';ctx.lineWidth=2;ctx.shadowBlur=20;ctx.shadowColor='#47d7c6';
 path();ctx.stroke();ctx.shadowBlur=0;
 ctx.globalAlpha=a*.85;ctx.strokeStyle='#bffdf7';ctx.lineWidth=.9;path();ctx.stroke();
 ctx.restore();
 // tentacles prying the tear open
 ctx.save();ctx.lineCap='round';
 for(let i=0;i<3;i++){
  let sgn=i%2?1:-1,u=.3+i*.22,by2=y-H+2*H*u;
  let bx2=x+sgn*(W*Math.sin(u*Math.PI)*.9+wob(i)*.4);
  let len=30+18*Math.sin(t*1.6+i+p.seed),sway=Math.sin(t*2.2+i*1.7)*12;
  ctx.globalAlpha=a*.85;ctx.strokeStyle=i===1?'#0d7f8f':'#1aa6a6';ctx.lineWidth=4.5-i*.6;
  ctx.beginPath();ctx.moveTo(bx2,by2);
  ctx.bezierCurveTo(bx2+sgn*16,by2-8+sway*.4,bx2+sgn*(len*.6),by2-16+sway,bx2+sgn*len,by2-4+sway*1.3);
  ctx.stroke();
  ctx.globalAlpha=a*.9;ctx.fillStyle='#8ff7ef';ctx.beginPath();ctx.arc(bx2+sgn*len,by2-4+sway*1.3,1.8,0,TAU);ctx.fill();
 }
 ctx.restore();
 // flecks pulled into the mouth
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<10;i++){
  let ph=(t*.5+i/10)%1,ang=i*2.399+p.seed,rad=(1-ph)*W*2.4;
  let px=x+Math.cos(ang)*rad,py=y+Math.sin(ang)*rad*.9;
  ctx.globalAlpha=a*.6*ph;ctx.fillStyle=i%4?'#47d7c6':'#cffff7';ctx.beginPath();ctx.arc(px,py,1.1+.7*ph,0,TAU);ctx.fill();
 }
 ctx.restore();
}
// abyssal serpent: a leviathan dragged out of the tear to crush a chained enemy
function drawAbyssSerpent(s,t){
 if(!s.trail||!s.trail.length)return;
 let fade=s.hit?clamp(1-(s.impactT||0)/.9,0,1):1;
 if(fade<=0)return;
 let M=Math.min(60,s.trail.length),pts=[],ang=(s.dir||0)+Math.PI/2;
 for(let i=0;i<M;i++){
  let q=s.trail[i],u=M>1?i/(M-1):0,amp=i===0?0:(4+14*Math.sin(Math.PI*u))*(.35+.65*u);
  let w=Math.sin(t*3.4-i*.42+s.seed)*amp;
  pts.push({x:q.x+Math.cos(ang)*w,y:q.y+Math.sin(ang)*w});
 }
 if(pts.length)pts[0]={x:s.x,y:s.y};
 let N=[],WD=[],U=[];
 for(let i=0;i<M;i++){
  let a=pts[Math.max(0,i-1)],b=pts[Math.min(M-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,u=M>1?i/(M-1):0;
  N.push({x:-dy/d,y:dx/d});WD.push(68*Math.pow(1-u,.78)+5);U.push(u);
 }
 let hx=pts[0].x,hy=pts[0].y;
 // fleshy tube: black silhouette, cold hide, pale underside, armored plates
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=fade;
 if(M>1){
  for(let i=0;i<M-1;i++){
   let wd=(WD[i]+WD[i+1])*.5;
   ctx.strokeStyle='#021419';ctx.lineWidth=wd+12;
   ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[i+1].x,pts[i+1].y);ctx.stroke();
  }
  for(let i=0;i<M-1;i++){
   let wd=(WD[i]+WD[i+1])*.5;
   ctx.strokeStyle=i%2?'#062a33':'#05242c';ctx.lineWidth=wd;
   ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[i+1].x,pts[i+1].y);ctx.stroke();
  }
  // pale belly on the side away from the crest
  for(let i=0;i<M-1;i++){
   let wd=(WD[i]+WD[i+1])*.5,n=N[i];
   ctx.strokeStyle='rgba(17,80,92,.4)';ctx.lineWidth=wd*.4;
   ctx.beginPath();ctx.moveTo(pts[i].x-n.x*wd*.27,pts[i].y-n.y*wd*.27);ctx.lineTo(pts[i+1].x-n.x*wd*.27,pts[i+1].y-n.y*wd*.27);ctx.stroke();
  }
  // chitin plates
  for(let i=1;i<M-1;i++){
   let p=pts[i],a=pts[i-1],b=pts[Math.min(M-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,n=N[i],wd=WD[i];
   ctx.strokeStyle=i%2?'rgba(52,178,172,.38)':'rgba(12,74,86,.7)';ctx.lineWidth=2.8;
   ctx.beginPath();ctx.moveTo(p.x+n.x*wd*.52,p.y+n.y*wd*.52);
   ctx.quadraticCurveTo(p.x+dx/d*9,p.y+dy/d*9,p.x-n.x*wd*.52,p.y-n.y*wd*.52);ctx.stroke();
  }
 }
 ctx.restore();
 // dorsal membrane crest
 ctx.save();ctx.globalAlpha=fade;
 if(M>6){
  let spikes=[];
  for(let i=2;i<M-4;i+=2){
   let p=pts[i],n=N[i],wd=WD[i],u=U[i],h=(38*(1-u)+6)*(.65+.35*Math.abs(Math.sin(i*.9+s.seed)));
   spikes.push({bx:p.x+n.x*wd*.5,by:p.y+n.y*wd*.5,pk:{x:p.x+n.x*(wd*.5+h),y:p.y+n.y*(wd*.5+h)}});
  }
  if(spikes.length>1){
   ctx.beginPath();ctx.moveTo(spikes[0].bx,spikes[0].by);
   for(let i=0;i<spikes.length;i++){
    ctx.lineTo(spikes[i].pk.x,spikes[i].pk.y);
    if(i<spikes.length-1)ctx.lineTo(spikes[i+1].bx,spikes[i+1].by);
   }
   let last=pts[M-3],ln=N[M-3];
   ctx.lineTo(last.x+ln.x*WD[M-3]*.5,last.y+ln.y*WD[M-3]*.5);
   ctx.closePath();
   ctx.fillStyle='rgba(6,42,52,.92)';ctx.fill();
   ctx.strokeStyle='rgba(71,215,198,.34)';ctx.lineWidth=1.5;ctx.stroke();
   ctx.globalCompositeOperation='lighter';
   for(let i=0;i<spikes.length;i+=2){
    let pk=spikes[i].pk;
    ctx.globalAlpha=fade*.55;ctx.fillStyle='#8ff7ef';
    ctx.beginPath();ctx.arc(pk.x,pk.y,1.8,0,TAU);ctx.fill();
   }
  }
 }
 ctx.restore();
 // cold glow, spine and bioluminescent lures
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
 if(M>1){
  ctx.globalAlpha=.17*fade;ctx.strokeStyle='#0d7f8f';ctx.lineWidth=72;ctx.shadowBlur=28;ctx.shadowColor='#0d7f8f';
  ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<M;i++)ctx.lineTo(pts[i].x,pts[i].y);ctx.stroke();ctx.shadowBlur=0;
  ctx.globalAlpha=.5*fade;ctx.strokeStyle='#8ff7ef';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<M;i++)ctx.lineTo(pts[i].x,pts[i].y);ctx.stroke();
  for(let i=2;i<M-1;i+=2){
   let u=U[i],p=pts[i],n=N[i],wd=WD[i];
   ctx.globalAlpha=(.55-.32*u)*fade;ctx.fillStyle=i%4?'#47d7c6':'#cffff7';
   ctx.beginPath();ctx.arc(p.x-n.x*wd*.3,p.y-n.y*wd*.3,1.5+1.4*(1-u),0,TAU);ctx.fill();
  }
 }
 // two escorting deep fish
 for(let i=0;i<2;i++){
  let a2=t*2.4+i*Math.PI+s.seed,fx=hx+Math.cos(a2)*(62+i*14),fy=hy+Math.sin(a2)*(44+i*8);
  drawAbyssFish(fx,fy,5.5,Math.atan2(hy-fy,hx-fx),.4*fade,i%2?'#47d7c6':'#8ff7ef',t+i);
 }
 ctx.restore();
 // head: bigger, jaw first, crowned with fins and a glowing lure
 let jaw=s.hit?clamp(1-(s.impactT||0)/.16,0,1):(s.t<1?.16+.07*Math.sin(t*3):clamp((s.t-1.05)/.25,0,1));
 ctx.save();ctx.translate(hx,hy);ctx.rotate(s.dir||0);ctx.scale(1.5,1.5);ctx.globalAlpha=fade;
 drawAbyssFin(-22,-20,36,-2.7,fade*.75,'#2fb7ad');
 drawAbyssFin(-22,20,36,2.7,fade*.75,'#2fb7ad');
 drawAbyssFin(-14,0,30,-Math.PI/2,fade*.4,'#0d7f8f');
 // black throat
 ctx.fillStyle='#010709';ctx.beginPath();ctx.ellipse(10,4,34,16,0,0,TAU);ctx.fill();
 // lower jaw
 ctx.save();ctx.translate(-8,6);ctx.rotate(jaw*.68);ctx.fillStyle='#041f26';
 ctx.beginPath();ctx.moveTo(-6,-2);ctx.lineTo(52,4);ctx.quadraticCurveTo(28,16,-8,12);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(71,215,198,.35)';ctx.lineWidth=1.3;ctx.stroke();
 ctx.restore();
 // upper skull and brow
 ctx.fillStyle='#041d24';ctx.beginPath();ctx.moveTo(-34,-22);ctx.quadraticCurveTo(12,-34,56,-6);ctx.quadraticCurveTo(28,-1,-4,4);ctx.quadraticCurveTo(-30,3,-34,-22);ctx.fill();
 ctx.fillStyle='#0a3b45';ctx.beginPath();ctx.moveTo(-26,-15);ctx.quadraticCurveTo(12,-22,46,-4);ctx.quadraticCurveTo(10,1,-26,-5);ctx.fill();
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.shadowBlur=14;ctx.shadowColor='#0d7f8f';
 ctx.strokeStyle='rgba(71,215,198,.6)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-34,-22);ctx.quadraticCurveTo(12,-34,56,-6);ctx.quadraticCurveTo(28,-1,-4,4);ctx.quadraticCurveTo(-30,3,-34,-22);ctx.stroke();
 // fangs
 ctx.fillStyle='#eaffff';
 for(let i=0;i<7;i++){let bx=10+i*6,by=3-i*.6;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+2.4,by+7.6);ctx.lineTo(bx+4.8,by);ctx.closePath();ctx.fill();}
 ctx.save();ctx.translate(-8,6);ctx.rotate(jaw*.68);ctx.fillStyle='#d8fffa';
 for(let i=0;i<6;i++){let bx=16+i*5.4,by=4+i*.2;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+2.4,by-6.4);ctx.lineTo(bx+4.8,by);ctx.closePath();ctx.fill();}
 ctx.restore();
 // eye
 let flare=s.t>=.9&&!s.hit?clamp((s.t-.9)/.35,0,1):0;
 ctx.shadowBlur=22+20*flare;ctx.shadowColor='#8ff7ef';
 ctx.fillStyle=flare>.5?'#ffffff':'#cffff7';ctx.beginPath();ctx.ellipse(6,-12,5.6+2*flare,3.4+1.2*flare,-.3,0,TAU);ctx.fill();
 ctx.fillStyle='#011014';ctx.beginPath();ctx.ellipse(7.6,-12,1.4,3.2,-.3,0,TAU);ctx.fill();
 ctx.globalAlpha=fade*.9;ctx.fillStyle='#8ff7ef';ctx.beginPath();ctx.arc(25,-7,1.9,0,TAU);ctx.fill();ctx.fillStyle='#011014';ctx.beginPath();ctx.arc(25.4,-7,.8,0,TAU);ctx.fill();
 // barbels
 ctx.shadowBlur=0;ctx.globalAlpha=fade*.55;ctx.strokeStyle='#47d7c6';ctx.lineWidth=1.4;
 ctx.beginPath();ctx.moveTo(36,1);ctx.quadraticCurveTo(52,12,58,30);ctx.stroke();
 ctx.beginPath();ctx.moveTo(30,3);ctx.quadraticCurveTo(42,22,40,40);ctx.stroke();
 ctx.globalAlpha=fade;
 // lure
 ctx.strokeStyle='rgba(143,247,239,.65)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(4,-30);ctx.quadraticCurveTo(18,-44,31,-35);ctx.stroke();
 ctx.shadowBlur=26;ctx.shadowColor='#8ff7ef';ctx.fillStyle='#eaffff';ctx.beginPath();ctx.arc(32,-34,3.6,0,TAU);ctx.fill();ctx.shadowBlur=0;
 ctx.restore();
 ctx.restore();
 // the strike: a maw of black water closing on the prey
 if(s.hit){let bt=s.victim||s.target;if(bt){let k=clamp((s.impactT||0)/.55,0,1);if(k<1)drawAbyssBite(bt.x,bt.y,bt.r+70+30*k,1-k,s.impactT||0)}}
}
// abyssal bite: a ring of fangs and black water where the serpent strikes
function drawAbyssBite(x,y,R,fade,age){
 ctx.save();ctx.translate(x,y);
 ctx.globalAlpha=fade*.75;
 let g=ctx.createRadialGradient(0,0,R*.2,0,0,R);
 g.addColorStop(0,'rgba(0,3,6,.85)');g.addColorStop(.7,'rgba(2,16,22,.5)');g.addColorStop(1,'rgba(4,40,52,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.fill();
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<12;i++){let a2=i*TAU/12+age*1.4,s=R*.82;
  drawAbyssFin(Math.cos(a2)*s,Math.sin(a2)*s,R*.3,a2+Math.PI,fade*.9,i%2?'#eaffff':'#8ff7ef');}
 ctx.globalAlpha=fade*.7;ctx.strokeStyle='#cffff7';ctx.lineWidth=3;
 ctx.beginPath();ctx.arc(0,0,R*(.45+.2*(1-fade)),0,TAU);ctx.stroke();
 ctx.restore();
}
// abyssal mark: a watching deep-sea eye that hovers above a marked enemy
function drawAbyssEyeMark(m,t){
 let e=m.target;if(!e||e.hp<=0)return;
 let a=clamp(m.life/.4,0,1),bob=Math.sin(t*3+m.seed)*3;
 let x=e.x,y=e.y-e.r-52+bob;
 let ph=(t*.8+m.seed)%2.8,blink=ph>2.55?Math.sin((ph-2.55)/.25*Math.PI):0;
 let sy=Math.max(.06,1-blink*.92);
 let lx=clamp((blue.x-x)/420,-1,1)*2.4,ly=clamp((blue.y-y)/420,-1,1)*1.6;
 ctx.save();
 // eerie glow
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*.5;
 let g=ctx.createRadialGradient(x,y,2,x,y,30);
 g.addColorStop(0,'rgba(71,215,198,.5)');g.addColorStop(1,'rgba(4,40,52,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,30,0,TAU);ctx.fill();ctx.restore();
 // sclera almond
 ctx.globalAlpha=a;ctx.fillStyle='#03191f';
 ctx.beginPath();ctx.ellipse(x,y,16,9*sy,0,0,TAU);ctx.fill();
 // iris + slit pupil
 ctx.fillStyle='#0d7f8f';ctx.beginPath();ctx.ellipse(x+lx,y+ly,7.5,7.5*sy,0,0,TAU);ctx.fill();
 ctx.fillStyle='#47d7c6';ctx.beginPath();ctx.ellipse(x+lx,y+ly,5.2,5.2*sy,0,0,TAU);ctx.fill();
 ctx.fillStyle='#011014';ctx.beginPath();ctx.ellipse(x+lx,y+ly,1.7,5.2*sy,0,0,TAU);ctx.fill();
 // glint
 if(blink<.6){ctx.globalAlpha=a*(1-blink);ctx.fillStyle='#eaffff';ctx.beginPath();ctx.arc(x+lx-2,y+ly-2,1.1,0,TAU);ctx.fill();}
 // rim glow
 ctx.globalAlpha=a*.9;ctx.strokeStyle='#8ff7ef';ctx.lineWidth=1.3;
 ctx.beginPath();ctx.ellipse(x,y,16,9*sy,0,0,TAU);ctx.stroke();
 // watching tendrils
 ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*.4;ctx.strokeStyle='#0d7f8f';ctx.lineWidth=1.6;
 for(let i=0;i<3;i++){let ang=-Math.PI/2+(i-1)*.7;
  ctx.beginPath();ctx.moveTo(x+Math.cos(ang)*10,y+Math.sin(ang)*7);
  ctx.quadraticCurveTo(x+Math.cos(ang)*20,y+Math.sin(ang)*15-6,x+Math.cos(ang)*27,y+Math.sin(ang)*21+Math.sin(t*5+i+m.seed)*3);ctx.stroke();}
 ctx.restore();
}
function drawAbyssMarks(){if(abyssSerpent)drawAbyssSerpent(abyssSerpent,elapsed);for(let m of abyssMarks)drawAbyssEyeMark(m,elapsed)}
{const _drnAbyss=drawReadyNotes;drawReadyNotes=function(){_drnAbyss();drawAbyssMarks()}}
function drawAbyssBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // dark cyan bioluminescent halo
 let g=ctx.createRadialGradient(x,y,r*.4,x,y,r*3);g.addColorStop(0,'rgba(71,215,198,.30)');g.addColorStop(.5,'rgba(13,127,143,.18)');g.addColorStop(1,'rgba(4,40,52,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,TAU);ctx.fill();
 // deep-sea pressure rings
 for(let i=0;i<3;i++){let ph=(t*.3+i/3)%1,rr=r+10+ph*r*1.3;ctx.strokeStyle='rgba(71,215,198,'+(.35*(1-ph))+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x,y,rr,0,TAU);ctx.stroke();}
 // spectral fish school
 for(let i=0;i<7;i++){let a=t*.5+i*TAU/7,rr=r+26+Math.sin(t*2+i)*5;drawAbyssFish(x+Math.cos(a)*rr,y+Math.sin(a)*rr,4.2,a+Math.PI/2,.8,i%2?'#47d7c6':'#8ff7ef',t+i);}
 // rising bubbles
 for(let i=0;i<9;i++){let ph=(t*.35+i/9)%1,px=x+Math.sin(i*1.7+t*.6)*r*1.2,py=y+r*.9-ph*r*2;ctx.globalAlpha=(1-ph)*.45;ctx.fillStyle='#cffff7';ctx.beginPath();ctx.arc(px,py,1.2+((i*7)%3),0,TAU);ctx.fill();}
 ctx.globalAlpha=1;
 // abyssal kelp tendrils
 for(let i=0;i<5;i++){let bx=x-r+i*r*.5,by=y+r*.7;ctx.strokeStyle='rgba(13,127,143,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(bx,by);for(let k=1;k<=5;k++){let u=k/5;ctx.lineTo(bx+Math.sin(t*2+i+u*3)*8*u,by-u*r*1.1);}ctx.stroke();}
 // active chains
 for(let c of abyssChains)drawAbyssChain(c,t);
  if(abyssPortal)drawAbyssPortal(abyssPortal,t);
  for(let f of abyssSwarmFish)drawAbyssSwarmFish(f,t);
// spectral abyssal fish
if(equippedSkin==='abyssal'){
 let apex=hasApex('abyssal');
 for(let i=0;i<(apex?6:3);i++){
  let fx=blue.x+Math.cos(t*2+i)*120,fy=blue.y+Math.sin(t*3+i)*120;
  drawAbyssFish(fx,fy,apex?3:2.5,Math.atan2(fy-blue.y,fx-blue.x),.7,apex?'#0affff':'#0d7f8f',elapsed);
 }
}
 ctx.restore();
}
function drawAbyssFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // dark cyan rim
 ctx.strokeStyle='#0d7f8f';ctx.lineWidth=3;ctx.globalAlpha=.8;ctx.shadowBlur=16;ctx.shadowColor='#47d7c6';ctx.beginPath();ctx.arc(x,y,r+2,0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1;
 // scale plates
 for(let i=0;i<10;i++){let a=t*.4+i*TAU/10;ctx.strokeStyle='rgba(143,247,239,.55)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x+Math.cos(a)*r*.86,y+Math.sin(a)*r*.86,4.5,a-.6,a+.6);ctx.stroke();}
 // side fins
 drawAbyssFin(x-r*.85,y,8,-.4,.8,'#47d7c6');drawAbyssFin(x+r*.85,y,8,Math.PI+.4,.8,'#47d7c6');
 // abyssal monster eye
 ctx.fillStyle='rgba(4,40,52,.7)';ctx.beginPath();ctx.arc(x,y,r*.55,0,TAU);ctx.fill();
 ctx.strokeStyle='#8ff7ef';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r*.5,0,TAU);ctx.stroke();
 ctx.fillStyle='#eaffff';ctx.shadowBlur=16;ctx.shadowColor='#47d7c6';ctx.beginPath();ctx.ellipse(x,y,r*.12,r*.3,0,0,TAU);ctx.fill();
 ctx.fillStyle='#041e24';ctx.beginPath();ctx.ellipse(x,y,r*.055,r*.22,0,0,TAU);ctx.fill();
 // teeth maw ring
 ctx.fillStyle='rgba(207,255,247,.85)';for(let i=0;i<12;i++){let a=t*.5+i*TAU/12;ctx.save();ctx.translate(x+Math.cos(a)*r*.72,y+Math.sin(a)*r*.72);ctx.rotate(a+Math.PI/2);ctx.beginPath();ctx.moveTo(-2.4,0);ctx.lineTo(0,4.2);ctx.lineTo(2.4,0);ctx.closePath();ctx.fill();ctx.restore();}
 ctx.shadowBlur=0;ctx.restore();
}
{const _dbAbyss=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='abyssal'&&state!=='menu'&&state!=='stages';if(on)drawAbyssBack(b);_dbAbyss(b,isBlue);if(on)drawAbyssFront(b)}}

/* ===== GRAVEBEAT REQUIEM · remade · MUSICAL + SCARLET + EERIE + ORCHESTRAL ===== */
// a glowing eighth note
function drawMusicNote(cx,cy,size,rot,alpha,color){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle=color||'#ff5f87';ctx.shadowBlur=Q.lite?0:8;ctx.shadowColor='#ff1a3d';
 // note head
 ctx.beginPath();ctx.ellipse(0,0,size*.5,size*.34,-.4,0,TAU);ctx.fill();
 // stem
 ctx.fillRect(size*.36,-size*1.8,size*.14,size*1.8);
 // flag
 if(!Q.lite){ctx.beginPath();ctx.moveTo(size*.5,-size*1.8);ctx.quadraticCurveTo(size*1.1,-size*1.5,size*.7,-size*.9);ctx.quadraticCurveTo(size*.85,-size*1.3,size*.5,-size*1.2);ctx.closePath();ctx.fill();}
 ctx.restore();
}
// an eerie treble clef
function drawTrebleClef(cx,cy,size,alpha,color){
 ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#ff5f87';ctx.lineWidth=1.8;ctx.lineCap='round';ctx.shadowBlur=12;ctx.shadowColor='#ff1a3d';
 ctx.beginPath();
 ctx.moveTo(0,size*.6);
 ctx.bezierCurveTo(size*.55,size*.35,size*.35,-size*.1,0,-size*.05);
 ctx.bezierCurveTo(-size*.4,0,-size*.25,size*.45,size*.05,size*.4);
 ctx.bezierCurveTo(size*.35,size*.35,size*.3,-size*.2,0,-size*.5);
 ctx.bezierCurveTo(-size*.15,-size*.65,-size*.05,-size*.85,0,-size*.95);
 ctx.stroke();
 ctx.restore();
}
// a five-line orchestral staff arc
function drawStaffArc(cx,cy,radius,alpha,color,rot){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#ff5f87';ctx.lineWidth=1;
 for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(0,0,radius+i*3,0,2.2);ctx.stroke();}
 ctx.restore();
}
// an eerie sound wave
function drawGraveWave(cx,cy,radius,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#ff5f87';ctx.lineWidth=1.4;ctx.shadowBlur=8;ctx.shadowColor='#ff1a3d';
 for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(cx,cy,radius+i*7,-.9,.9);ctx.stroke();}
 ctx.shadowBlur=0;ctx.restore();
}
// A writhing blood tentacle: tapered segmented body, glossy ridge, dripping tip.
let _bloodTentaclePts=[];
function drawBloodTentacle(x,y,ang,len,wid,phase,t,alpha){
 let segs=Q.lite?4:Q.mid?6:9,pts=_bloodTentaclePts;pts.length=segs+1;
 for(let i=0;i<=segs;i++){
  let u=i/segs;
  let sway=Math.sin(t*2.1+phase+u*3.7)*len*.15*Math.pow(u,.85);
  let curl=Math.cos(t*1.5+phase*1.3+u*2.7)*len*.06*u;
  let p=pts[i]||(pts[i]={x:0,y:0});p.x=u*len;p.y=sway+curl;
 }
 ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.lineCap='round';ctx.lineJoin='round';
 ctx.globalCompositeOperation='source-over';
 // dark outer flesh
 for(let i=0;i<segs;i++){
  let u=i/segs,w=wid*(1-u*.9);
  ctx.globalAlpha=alpha*(.92-u*.30);ctx.strokeStyle='#4c000c';ctx.lineWidth=w;
  ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[i+1].x,pts[i+1].y);ctx.stroke();
 }
 // scarlet core
 for(let i=0;i<segs;i++){
  let u=i/segs,w=wid*(1-u*.9)*.58;
  ctx.globalAlpha=alpha*(.78-u*.24);ctx.strokeStyle=i%2?'#ff1a3d':'#b3001c';ctx.lineWidth=w;
  ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[i+1].x,pts[i+1].y);ctx.stroke();
 }
 // additive gloss + suckers + tip
 ctx.globalCompositeOperation='lighter';
 if(!Q.lite){ctx.globalAlpha=alpha*.55;ctx.strokeStyle='#ff8ea0';ctx.lineWidth=Math.max(1,wid*.15);ctx.beginPath();for(let i=0;i<=segs;i++){let p=pts[i],o=wid*.10*(1-i/segs);i?ctx.lineTo(p.x,p.y-o):ctx.moveTo(p.x,p.y-o);}ctx.stroke();}
 if(!Q.lite&&!Q.mid){for(let i=2;i<segs;i+=2){
  let u=i/segs,p=pts[i],w=wid*(1-u*.9);
  ctx.globalAlpha=alpha*.34*(1-u*.6);ctx.fillStyle='#ffc2cd';
  ctx.beginPath();ctx.arc(p.x,p.y-w*.20,Math.max(1,w*.17),0,TAU);ctx.fill();
 }}
 let tip=pts[segs];
 ctx.globalAlpha=alpha;ctx.fillStyle='#ff1a3d';ctx.beginPath();ctx.arc(tip.x,tip.y,Math.max(2,wid*.34),0,TAU);ctx.fill();
 ctx.globalAlpha=alpha*.8;ctx.fillStyle='#ffc2cd';ctx.beginPath();ctx.arc(tip.x,tip.y-wid*.10,Math.max(1,wid*.13),0,TAU);ctx.fill();
 ctx.restore();
}
// Tentacles clawing in from the arena edges. front=false = deep background layer.
function drawBloodTentacles(a,t,cx,cy,R,front,beat){
 if(front){
  let n=fxCount(5,3);
  for(let i=0;i<n;i++){
   let s=i*1.91+.7,side=i%2?1:-1,bx=side>0?W+18:-18,by=H*(.20+.52*((i*.37+.13)%1));
   let ang=side>0?Math.PI+.42+Math.sin(s*1.3)*.16:-.42+Math.sin(s*1.3)*.16;
   let len=R*(.19+.10*Math.abs(Math.sin(s*2.1)))*(1+.08*beat);
   drawBloodTentacle(bx,by,ang,len,(Q.lite?12:20)+5*(i%3),s,t,a*(.42+.16*Math.sin(t*1.3+i)));
  }
  // big tentacles rising from the floor
  for(let i=0;i<fxCount(2,1);i++){
   let s=i*2.3+5.1,bx=W*(.18+.30*i),by=H+16;
   drawBloodTentacle(bx,by,-Math.PI/2+Math.sin(s)*.35,R*(.22+.06*i),(Q.lite?14:22),s,t,a*.48);
  }
  return;
 }
 let n=fxCount(8,3);
 for(let i=0;i<n;i++){
  let s=i*1.37+.2,bx,by,ang;
  if(i%3===0){bx=(i*197+60)%W;by=H+14;ang=-Math.PI/2+Math.sin(s)*.55;}
  else if(i%3===1){bx=-14;by=H*(.30+((i*.29)%0.55));ang=-.35+Math.sin(s*1.4)*.4;}
  else{bx=W+14;by=H*(.26+((i*.31)%0.58));ang=Math.PI+.35+Math.sin(s*1.6)*.4;}
  let len=R*(.20+.12*Math.abs(Math.sin(s*1.8)))*(1+.10*beat);
  drawBloodTentacle(bx,by,ang,len,(Q.lite?10:16)+4*(i%3),s,t,a*(.40+.14*Math.sin(t*1.1+i)));
 }
}
// scarlet tempo pips around the ball
function drawTempoPips(x,y,r,t){
 let maxT=15;for(let i=0;i<maxT;i++){let a=-Math.PI/2+i*TAU/maxT,px=x+Math.cos(a)*(r+10),py=y+Math.sin(a)*(r+10),on=i<graveTempo;
  ctx.save();ctx.globalAlpha=on?1:.35;ctx.fillStyle=on?'#ff5f87':'#5a1020';ctx.shadowBlur=on?10:0;ctx.shadowColor='#ff1a3d';
  ctx.beginPath();ctx.arc(px,py,on?2.6:2,0,TAU);ctx.fill();ctx.restore();}
}
// a vibrating musical string wrapped around the ball
function drawWrappedString(cx,cy,radius,rot,tilt,alpha,color,t){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color||'#ff5f87';ctx.lineWidth=1.2;ctx.shadowBlur=8;ctx.shadowColor='#ff1a3d';
 let vib=Math.sin(t*14+rot*3)*.012;
 ctx.beginPath();ctx.ellipse(cx,cy,radius*(1+vib),radius*tilt*(1+vib),rot,0,TAU);ctx.stroke();
 ctx.shadowBlur=0;ctx.restore();
}
function triggerGraveRequiem(){
 graveTempo=0;
 gravePulseCd=hasApex('gravebeat')?8:10;
 let near=enemies.filter(e=>e.hp>0&&!e.shadowAlly).sort((a,b)=>Math.hypot(a.x-blue.x,a.y-blue.y)-Math.hypot(b.x-blue.x,b.y-blue.y))[0];
 if(near){
  let d=Math.hypot(near.x-blue.x,near.y-blue.y);
  if(d<220){let dx=blue.x-near.x,dy=blue.y-near.y,dd=Math.hypot(dx,dy)||1;blue.vx=dx/dd*28;blue.vy=dy/dd*28;blue.dash=0.2;burst(blue.x,blue.y,'#ff5f87',12,5,'spark');}
 }
 graveRequiemCast={left:10,t:0,interval:0.18};
 ring(blue.x,blue.y,'#ff5f87',160,'void');ring(blue.x,blue.y,'#ffffff',80,'void');
 burst(blue.x,blue.y,'#ff5f87',12,4,'spark');burst(blue.x,blue.y,'#ffffff',6,3,'spark');
 texts.push({x:blue.x,y:blue.y-blue.r-36,text:'TEMPO REQUIEM',color:'#ff8ea0',life:1.1,font:'bold 15px Segoe UI'});
 shake=Math.max(shake,4);
}
function spawnOneGraveRequiemNote(){
 let pool=enemies.filter(e=>e.hp>0&&!e.shadowAlly);
 if(!pool.length){pool=enemies.filter(e=>e.hp>0)}
 let apex=hasApex('gravebeat');
 let marked=graveMarks.find(m=>m.target&&m.target.hp>0&&!m.target.shadowAlly);let target=marked?marked.target:(pool.length?pool[Math.floor(Math.random()*pool.length)]:null);
 let a=Math.random()*Math.PI*2,dist=20+Math.random()*24;
 graveNotes.push({x:blue.x+Math.cos(a)*dist,y:blue.y+Math.sin(a)*dist,vx:0,vy:0,life:6,max:6,target,dmg:apex?12:10,speed:5.2,waveAmp:6.5,waveRate:7,seed:Math.random()*10,t:0,big:true});
 burst(blue.x,blue.y,'#ff5f87',6,3,'spark');
}
// The Last Piece: a domain note blooms at a random point on the arena and hunts a random foe (or the HeartBeat mark).
function spawnGraveDomainNote(){
 let pool=enemies.filter(e=>e.hp>0&&!e.shadowAlly);
 if(!pool.length)return;
 let marked=graveMarks.find(m=>m.target&&m.target.hp>0&&!m.target.shadowAlly);
 let target=marked?marked.target:pool[Math.floor(Math.random()*pool.length)];
 let x=90+Math.random()*(W-180),y=90+Math.random()*(H-180);
 for(let i=0;i<6&&Math.hypot(x-blue.x,y-blue.y)<110;i++){x=90+Math.random()*(W-180);y=90+Math.random()*(H-180);}
 let apex=hasApex('gravebeat');
 graveNotes.push({x,y,vx:0,vy:0,life:6,max:6,target,dmg:apex?12:10,speed:5.2,waveAmp:6.5,waveRate:7,seed:Math.random()*10,t:0,big:true,domain:true});
 sfx('lastNote');
 skinImpacts.push({x,y,id:'graveDomain',life:.42,max:.42,seed:Math.random()*100});
 ring(x,y,'#ff5f87',24,'void');
 burst(x,y,'#ff5f87',4,2,'spark');burst(x,y,'#ffffff',2,1,'spark');
}
function drawGraveMarks(){
 if(!graveMarks.length)return;
 ctx.save();
 for(let m of graveMarks){
  let e=m.target;if(!e||e.hp<=0)continue;
  let t=elapsed,pulse=1+0.08*Math.sin(t*4+m.seed),noteN=fxCount(4,2);
  for(let i=0;i<noteN;i++){
   let a=t*1.8+i*Math.PI/noteN+m.seed;
   let rr=(e.r+18)*pulse;
   let x=e.x+Math.cos(a)*rr, y=e.y+Math.sin(a)*rr*0.72;
   drawMusicNote(x,y,4.2,a+Math.PI/2,0.85,i%2?'#ff5f87':'#ffffff');
  }
  ctx.globalAlpha=0.18+0.08*Math.sin(t*5+m.seed);
  ctx.strokeStyle='#ff5f87';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(e.x,e.y,(e.r+18)*pulse,0,Math.PI*2);ctx.stroke();
 }
 ctx.restore();
}
function drawGraveBack(b){
 drawGraveMarks();
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // scarlet eerie halo
 let g=ctx.createRadialGradient(x,y,r*.4,x,y,r*3);g.addColorStop(0,'rgba(255,95,135,.32)');g.addColorStop(.5,'rgba(255,26,61,.18)');g.addColorStop(1,'rgba(80,0,16,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,TAU);ctx.fill();
 // musical strings wrapped behind the ball
 for(let i=0;i<3;i++){let rot=t*.5+i*TAU/3,tilt=.28+.14*Math.sin(i*1.7+t*.8);drawWrappedString(x,y,r*1.03,rot,tilt,.4,i%2?'#ff5f87':'#ffffff',t+i);}
 // rotating orchestral staff arcs
 for(let i=0;i<3;i++)drawStaffArc(x,y,r+16+i*2,t*.3+i*2.1,.35,i%2?'#ff5f87':'#ffffff',t*.2+i*1.4);
 // orbiting music notes
 let orbitN=fxCount(6,3);for(let i=0;i<orbitN;i++){let a=t*.55+i*TAU/orbitN,rr=r+26+Math.sin(t*2+i)*5;drawMusicNote(x+Math.cos(a)*rr,y+Math.sin(a)*rr,4.2,a+Math.PI/2+t*.3,.9,i%2?'#ff5f87':'#ffffff');}
 // eerie floating specks
 let speckN=fxCount(6,3);for(let i=0;i<speckN;i++){let ph=(t*.35+i/speckN)%1,px=x+Math.sin(i*1.9+t*.6)*r*1.3,py=y-r*1.1+ph*r*2.2;ctx.globalAlpha=(1-ph)*.4;ctx.fillStyle=i%2?'#ff5f87':'#ffffff';ctx.beginPath();ctx.arc(px,py,1.4,0,TAU);ctx.fill();}
 ctx.globalAlpha=1;
 // tempo pips
 drawTempoPips(x,y,r,t);
 // active homing songnotes with trails
 for(let n of graveNotes){let a=Math.max(0,n.life/n.max);ctx.globalAlpha=a*.4;ctx.strokeStyle='#ff5f87';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(n.x-n.vx*3,n.y-n.vy*3);ctx.lineTo(n.x,n.y);ctx.stroke();ctx.globalAlpha=1;drawMusicNote(n.x,n.y,(n.big?13:5),t*3,.95,'#ff5f87');}
 ctx.restore();
}
function drawGraveFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y,sk=currentSkin();
 ctx.save();ctx.globalCompositeOperation='lighter';
 // scarlet rim
 ctx.strokeStyle='#ff5f87';ctx.lineWidth=2.2;ctx.globalAlpha=.75;ctx.shadowBlur=16;ctx.shadowColor='#ff1a3d';ctx.beginPath();ctx.arc(x,y,r+3,0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1;
 // rotating treble clef over the core
 drawTrebleClef(x,y,r*.72,.55,'#ff5f87');
 // white-hot note head core
 ctx.fillStyle='#ffffff';ctx.shadowBlur=16;ctx.shadowColor='#ff1a3d';ctx.beginPath();ctx.ellipse(x,y,r*.22,r*.15,-.4,0,TAU);ctx.fill();
 ctx.fillRect(x+r*.16,y-r*.55,r*.07,r*.55);
 // eerie sound waves
 drawGraveWave(x+r*.4,y,r*.5,.5,'#ffffff');
 drawGraveWave(x-r*.4,y,r*.5,.35,'#ff5f87');
 // musical strings wrapped across the front of the ball
 for(let i=0;i<3;i++){let rot=-t*.45+i*TAU/3,tilt=.3+.12*Math.sin(i*2.1+t);drawWrappedString(x,y,r*.98,rot,tilt,.55,i%2?'#ffffff':'#ff5f87',t+i+3);}
 // pulsing scarlet ring wrapped around the ball
 ctx.globalAlpha=.5+.2*Math.sin(t*8);ctx.strokeStyle='#ff5f87';ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor='#ff1a3d';
 ctx.beginPath();ctx.ellipse(x,y,r*1.02,r*.42,t*.5,0,TAU);ctx.stroke();
 ctx.globalAlpha=.32;ctx.beginPath();ctx.ellipse(x,y,r*.42,r*1.02,-t*.35,0,TAU);ctx.stroke();
 ctx.shadowBlur=0;ctx.globalAlpha=1;
 ctx.restore();
}
// The Last Piece domain: a layered bloody-scarlet orchestral arena.
// Layers: blood wash · crawling veins · blood moon · staff rings + clefs · heartbeat shockwaves · timer pips · notes · embers · drips · blood rain.
function drawGraveDomainBg(){
 if(!graveDomain||state==='menu'||state==='stages'||state==='over')return;
 let d=graveDomain,t=elapsed,open=Math.min(1,(d.t||0)/.7),fade=clamp(d.life/.7,0,1),a=open*fade;
 let u=1-d.life/(d.max||10),cx=W/2,cy=H/2,R=Math.min(W,H);
 let beat=Math.pow(Math.max(0,Math.sin(t*Math.PI*1.6)),12);
 ctx.save();
 // ── blood curtain base ──
 let g=ctx.createRadialGradient(cx,cy,R*.04,cx,cy,R*.82);
 g.addColorStop(0,'rgba(112,0,24,'+(.54*a).toFixed(3)+')');
 g.addColorStop(.42,'rgba(58,0,14,'+(.46*a).toFixed(3)+')');
 g.addColorStop(1,'rgba(6,0,2,'+(.80*a).toFixed(3)+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // ── crawling blood veins from the edges ──
 let veinN=fxCount(8,5);
 for(let i=0;i<veinN;i++){
  let ang=i*TAU/veinN+Math.sin(t*.25+i*1.7)*.09;
  let sx=cx+Math.cos(ang)*R*.78,sy=cy+Math.sin(ang)*R*.58;
  let ex=cx+Math.cos(ang+.2)*R*.16,ey=cy+Math.sin(ang+.2)*R*.14;
  let mx=(sx+ex)/2+Math.cos(ang+1.25)*R*.10,my=(sy+ey)/2+Math.sin(ang+1.25)*R*.08;
  ctx.globalAlpha=a*(.10+.06*Math.sin(t*1.6+i));
  ctx.strokeStyle=i%3?'#8a0016':'#ff1a3d';ctx.lineWidth=1+(i%2)*.6;
  ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(mx,my,ex,ey);ctx.stroke();
  let bx=mx+(ex-mx)*.45+Math.cos(ang+2.2)*18,by=my+(ey-my)*.45+Math.sin(ang+2.2)*14;
  ctx.globalAlpha=a*.08;ctx.beginPath();ctx.moveTo(mx,my);ctx.quadraticCurveTo((mx+bx)/2+8,(my+by)/2-6,bx,by);ctx.stroke();
 }
 // ── blood tentacles rising from the arena edges ──
 drawBloodTentacles(a,t,cx,cy,R,false,beat);
 // ── blood pools creeping in at the floor ──
 for(let i=0;i<fxCount(4,3);i++){
  let px=(i%2?1:-1)*W*(.10+.16*((i*.37)%1))+cx,py=H-4+Math.sin(t*.8+i)*3;
  let rx=W*(.10+.05*Math.sin(t*.6+i)),ry=26+8*Math.sin(t*.9+i);
  let g2=ctx.createRadialGradient(px,py,2,px,py,rx);
  g2.addColorStop(0,'rgba(140,0,26,'+(.34*a).toFixed(3)+')');
  g2.addColorStop(.55,'rgba(80,0,16,'+(.26*a).toFixed(3)+')');
  g2.addColorStop(1,'rgba(20,0,4,0)');
  ctx.fillStyle=g2;ctx.beginPath();ctx.ellipse(px,py,rx,ry,0,0,TAU);ctx.fill();
  ctx.globalAlpha=a*.38;ctx.strokeStyle='#ff1a3d';ctx.lineWidth=1.1;
  ctx.beginPath();ctx.ellipse(px,py,rx*.8,ry*.8,0,0,TAU);ctx.stroke();
 }
 // ── dried blood splatter across the arena ──
 for(let i=0;i<fxCount(12,8);i++){
  let sx=((i*263+71)%W),sy=((i*181+53)%H),r=1.5+((i*13)%5)*.9;
  ctx.globalAlpha=a*(.06+.10*Math.abs(Math.sin(i*1.7+t*.6)));
  ctx.fillStyle=i%4?'#8a0016':'#ff1a3d';
  ctx.beginPath();ctx.ellipse(sx,sy,r*1.6,r,((i*37)%90)*.017,0,TAU);ctx.fill();
 }
 // ── blood moon / eclipse disc ──
 let mr=R*(.185+.008*Math.sin(t*.6));
 let mg=ctx.createRadialGradient(cx,cy,mr*.06,cx,cy,mr);
 mg.addColorStop(0,'rgba(255,120,140,'+(.16*a).toFixed(3)+')');
 mg.addColorStop(.45,'rgba(170,0,34,'+(.13*a).toFixed(3)+')');
 mg.addColorStop(.82,'rgba(90,0,18,'+(.10*a).toFixed(3)+')');
 mg.addColorStop(1,'rgba(40,0,8,0)');
 ctx.fillStyle=mg;ctx.beginPath();ctx.arc(cx,cy,mr,0,TAU);ctx.fill();
 ctx.globalAlpha=a*(.16+.08*beat);ctx.strokeStyle='#ff5f87';ctx.lineWidth=1.6;
 ctx.beginPath();ctx.arc(cx,cy,mr,0,TAU);ctx.stroke();
 // dark crescent bite
 ctx.globalCompositeOperation='source-over';
 ctx.globalAlpha=a*.35;ctx.fillStyle='#120004';
 ctx.beginPath();ctx.arc(cx+mr*.30,cy-mr*.18,mr*.86,0,TAU);ctx.fill();
 ctx.globalCompositeOperation='lighter';
 // ── orchestral staff rings + giant rotating clefs ──
 for(let i=0;i<fxCount(3,2);i++)drawStaffArc(cx,cy,R*(.30+i*.075),a*(.16+.06*Math.sin(t*.55+i*1.7)),i%2?'#ff5f87':'#ffffff',t*.05+i*1.9);
 ctx.save();ctx.translate(W*.14,H*.2);ctx.rotate(Math.sin(t*.32)*.22);drawTrebleClef(0,0,Q.lite?20:30,a*.22,'#ff5f87');ctx.restore();
 ctx.save();ctx.translate(W*.86,H*.78);ctx.rotate(Math.sin(t*.27+2)*-.26);drawTrebleClef(0,0,Q.lite?26:40,a*.16,'#ffffff');ctx.restore();
 // ── notes orbiting the blood moon ──
 let orbN=fxCount(5,4);
 for(let i=0;i<orbN;i++){
  let oa=t*.9+i*TAU/orbN,orr=mr*(1.18+.12*Math.sin(t*1.7+i));
  let ox=cx+Math.cos(oa)*orr,oy=cy+Math.sin(oa)*orr*.72;
  drawMusicNote(ox,oy,3+1.4*Math.sin(t*2+i),oa+Math.PI/2,a*(.40+.30*Math.sin(t*3+i)),i%2?'#ff5f87':'#ffffff');
 }
 // ── drifting orchestral staff lines ──
 for(let band=0;band<fxCount(2,1);band++){
  let by=H*(.24+band*.52)+Math.sin(t*.3+band)*6,off=(t*(12+band*6))%W;
  ctx.globalAlpha=a*(.05+.03*Math.sin(t*.8+band*2));
  ctx.strokeStyle='#ff5f87';ctx.lineWidth=1;
  for(let l=0;l<5;l++){
   let yy=by+l*7;
   ctx.beginPath();ctx.moveTo(-60+off,yy);ctx.lineTo(W+60+off,yy);ctx.stroke();
   ctx.beginPath();ctx.moveTo(-60+off-W,yy);ctx.lineTo(60+off-W,yy);ctx.stroke();
  }
 }
 // ── heartbeat shockwaves ──
 let hp=(t%1.25)/1.25;
 ctx.globalAlpha=a*(1-hp)*.30;ctx.strokeStyle='#ff1a3d';ctx.lineWidth=2+2*beat;
 ctx.beginPath();ctx.arc(cx,cy,R*(.10+hp*.55),0,TAU);ctx.stroke();
 let hp2=((t+.62)%1.25)/1.25;
 ctx.globalAlpha=a*(1-hp2)*.16;ctx.strokeStyle='#ff8ea0';ctx.lineWidth=1.4;
 ctx.beginPath();ctx.arc(cx,cy,R*(.08+hp2*.42),0,TAU);ctx.stroke();
 // ── domain timer pips (one per remaining second) ──
 let pipR=R*.335;
 for(let i=0;i<10;i++){
  let ang=-Math.PI/2+i*TAU/10,on=i<Math.ceil(d.life);
  ctx.globalAlpha=a*(on?1:.28);ctx.fillStyle=on?'#ff5f87':'#4a0010';ctx.shadowBlur=on?10:0;ctx.shadowColor='#ff1a3d';
  ctx.beginPath();ctx.arc(cx+Math.cos(ang)*pipR,cy+Math.sin(ang)*pipR,on?3.2:2.2,0,TAU);ctx.fill();
 }
 ctx.shadowBlur=0;
 // ── rising song-notes ──
 let nN=fxCount(10,7);
 for(let i=0;i<nN;i++){
  let ph=(t*.15+i/nN)%1,x=((i*151+53)%W)+Math.sin(t*.7+i*1.6)*26,y=H+60-ph*(H+120);
  drawMusicNote(x,y,3.2+2.4*Math.sin(i*1.3+t*.9),Math.sin(t*.8+i)*.55,a*(.20+.22*Math.sin(i*2.1+t*2)),i%3?'#ff5f87':'#ffffff');
 }
 // ── blood embers ──
 let eN=fxCount(14,10);
 for(let i=0;i<eN;i++){
  let ph=(t*.11+i/eN)%1,x=((i*97+31)%W)+Math.sin(t*.45+i)*22,y=H+40-ph*(H+80);
  ctx.globalAlpha=a*(.18+.30*Math.sin(i*2.3+t*2.1));ctx.fillStyle=i%3?'#ff1a3d':'#ffb3c0';
  ctx.beginPath();ctx.arc(x,y,1+(i%3)*.7,0,TAU);ctx.fill();
 }
 // ── hanging blood drips ──
 for(let i=0;i<fxCount(8,6);i++){
  let x=(i*137+41)%W,len=30+((i*67)%80)+Math.sin(t*1.2+i)*10;
  ctx.globalAlpha=a*.30;ctx.strokeStyle='#8a0016';ctx.lineWidth=1.8+(i%3);
  ctx.beginPath();ctx.moveTo(x,-8);ctx.quadraticCurveTo(x+Math.sin(t+i)*8,len*.55,x,len);ctx.stroke();
  ctx.globalAlpha=a*.5;ctx.fillStyle='#ff1a3d';ctx.beginPath();ctx.arc(x,len,2+(i%3)*.6,0,TAU);ctx.fill();
 }
 // ── background blood rain ──
 for(let i=0;i<fxCount(12,8);i++){
  let sp=70+((i*37)%110),x=(i*89+((t*sp)%W))%W,y=((t*sp*1.7+i*53)%(H+90))-45;
  ctx.globalAlpha=a*(.08+.12*(i%3));ctx.strokeStyle=i%3?'#8a0016':'#ff1a3d';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+7+(i%4)*4);ctx.stroke();
 }
 // ── spectral equaliser along the floor ──
 let eqN=fxCount(12,10);
 for(let i=0;i<eqN;i++){
  let bx=W*(.05+.90*i/(eqN-1)),h=(10+30*Math.abs(Math.sin(t*2.6+i*.85)))*(1+.55*beat);
  ctx.globalAlpha=a*(.08+.13*Math.abs(Math.sin(t*3.1+i*1.3)));
  ctx.fillStyle=i%3?'#ff1a3d':'#ff8ea0';
  ctx.fillRect(bx-2,H-h,4,h);
 }
 // ── closing implosion ──
 if(d.life<1.2){
  let c=1-d.life/1.2;
  ctx.globalAlpha=a*c*.5;ctx.strokeStyle='#ff5f87';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(cx,cy,R*(.7-.55*c),0,TAU);ctx.stroke();
 }
 ctx.globalAlpha=1;ctx.restore();
}
// Foreground domain layer: edge bloom, heartbeat flash, blood rain, foreground notes and top-edge drips.
function drawGraveDomainFront(){
 if(!graveDomain||state==='menu'||state==='stages'||state==='over')return;
 let d=graveDomain,t=elapsed,open=Math.min(1,(d.t||0)/.7),fade=clamp(d.life/.7,0,1),a=open*fade;
 let beat=Math.pow(Math.max(0,Math.sin(t*Math.PI*1.6)),12),cx=W/2,cy=H/2,R=Math.min(W,H);
 ctx.save();
 // crimson edge bloom
 let eg=ctx.createRadialGradient(cx,cy,R*.45,cx,cy,R*.78);
 eg.addColorStop(0,'rgba(0,0,0,0)');eg.addColorStop(.75,'rgba(150,0,28,'+(.10*a).toFixed(3)+')');eg.addColorStop(1,'rgba(60,0,12,'+(.42*a).toFixed(3)+')');
 ctx.fillStyle=eg;ctx.fillRect(0,0,W,H);
 // heartbeat flash
 if(accFlash){ctx.globalAlpha=a*beat*.07;ctx.fillStyle='#ff1a3d';ctx.fillRect(0,0,W,H);}
 ctx.globalCompositeOperation='lighter';
 // foreground blood tentacles lashing in from the edges
 drawBloodTentacles(a,t,cx,cy,R,true,beat);
 // foreground blood rain streaks
 for(let i=0;i<fxCount(10,6);i++){
  let sp=140+((i*53)%160),x=(i*113+((t*sp*.7)%W))%W,y=((t*sp+i*71)%(H+120))-60;
  ctx.globalAlpha=a*(.10+.18*(i%3));ctx.strokeStyle=i%3?'#8a0016':'#ff5f87';ctx.lineWidth=1+(i%2);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2,y+12+(i%4)*6);ctx.stroke();
 }
 // foreground floating notes
 for(let i=0;i<fxCount(4,3);i++){
  let ph=(t*.22+i/7)%1,x=((i*211+90)%W)+Math.sin(t*.9+i*2)*30,y=H+30-ph*(H+60);
  drawMusicNote(x,y,4.5+2*Math.sin(i+t),Math.sin(t+i)*.6,a*(.18+.18*Math.sin(i*2+t*1.8)),i%2?'#ff5f87':'#ffffff');
 }
 // top-edge blood curtain
 for(let i=0;i<fxCount(6,5);i++){
  let x=(i*151+19)%W,len=18+((i*47)%64)+Math.sin(t*1.5+i)*6;
  ctx.globalAlpha=a*.38;ctx.strokeStyle='#8a0016';ctx.lineWidth=2+(i%3);
  ctx.beginPath();ctx.moveTo(x,-6);ctx.quadraticCurveTo(x+Math.sin(t*1.1+i)*6,len*.6,x,len);ctx.stroke();
  ctx.globalAlpha=a*.6;ctx.fillStyle='#ff1a3d';ctx.beginPath();ctx.arc(x,len,2.2+(i%3)*.5,0,TAU);ctx.fill();
 }
 // heavy blood droplets falling from the tentacles
 for(let i=0;i<fxCount(8,5);i++){
  let sp=120+((i*61)%140),x=((i*149+((t*sp*.6)%W))%W),y=((t*sp+i*83)%(H+140))-70,len=8+((i*7)%10);
  ctx.globalAlpha=a*(.16+.14*(i%3));ctx.strokeStyle='#ff1a3d';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+len);ctx.stroke();
  ctx.globalAlpha=a*(.22+.18*(i%3));ctx.fillStyle='#ff8ea0';
  ctx.beginPath();ctx.arc(x,y+len,1.6+(i%3)*.5,0,TAU);ctx.fill();
 }
 ctx.globalAlpha=1;ctx.restore();
}
{const _dbGrave=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='gravebeat'&&state!=='menu'&&state!=='stages';if(on)drawGraveBack(b);_dbGrave(b,isBlue);if(on)drawGraveFront(b)}}

function drawShadowDomainBg(){
 let d=shadowDomains.find(x=>x.life>0); if(!d) return;
 let fade=Math.min(1,(d.age||0)/.6)*Math.min(1,d.life/.8),t=elapsed;
 ctx.save();
 ctx.globalAlpha=.45*fade; ctx.fillStyle='#0a0014'; ctx.fillRect(0,0,W,H);
 let g=ctx.createRadialGradient(W/2,H/2,60,W/2,H/2,Math.max(W,H)*.75);
 g.addColorStop(0,'rgba(80,20,140,'+(0.18*fade)+')'); g.addColorStop(.6,'rgba(30,0,60,'+(0.12*fade)+')'); g.addColorStop(1,'rgba(10,0,20,'+(0.32*fade)+')');
 ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
 let vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.72);
 vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(40,0,70,'+(0.45*fade)+')');
 ctx.fillStyle=vg; ctx.fillRect(0,0,W,H);
 ctx.restore();
}
function drawShadowDomain(d){
 let fade=Math.min(1,(d.age||0)/.6)*Math.min(1,d.life/.8),t=elapsed;
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 ctx.translate(W/2,H/2);
 let R=Math.min(W,H)*.28;
 ctx.globalAlpha=.18*fade; ctx.strokeStyle='#8b5cf6'; ctx.lineWidth=2; ctx.shadowBlur=18; ctx.shadowColor='#7c3aed';
 ctx.beginPath(); ctx.arc(0,0,R,0,Math.PI*2); ctx.stroke();
 ctx.beginPath(); ctx.arc(0,0,R*1.35,0,Math.PI*2); ctx.stroke();
 ctx.globalAlpha=.12*fade; ctx.beginPath(); ctx.arc(0,0,R*0.7,0,Math.PI*2); ctx.stroke();
 ctx.save(); ctx.rotate(t*.25);
 for(let i=0;i<12;i++){let a=i*Math.PI/6; ctx.globalAlpha=(.15+.08*Math.sin(t*2+i))*fade; ctx.strokeStyle=i%2?'#c7a1ff':'#7c3aed'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(Math.cos(a)*R*.72,Math.sin(a)*R*.72); ctx.lineTo(Math.cos(a)*R*1.32,Math.sin(a)*R*1.32); ctx.stroke();
  ctx.beginPath(); ctx.arc(Math.cos(a)*R*1.35,Math.sin(a)*R*1.35,6,0,Math.PI*2); ctx.stroke(); }
 ctx.restore();
 ctx.save(); ctx.rotate(-t*.18); ctx.globalAlpha=.22*fade; ctx.strokeStyle='#a78bfa'; ctx.lineWidth=1.5;
 for(let i=0;i<6;i++){let a=i*Math.PI/3; let x1=Math.cos(a)*R,y1=Math.sin(a)*R,x2=Math.cos(a+Math.PI*2/3)*R,y2=Math.sin(a+Math.PI*2/3)*R; ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); }
 ctx.restore();
 let pulse=.5+.5*Math.sin(t*3); ctx.globalAlpha=(.08+.06*pulse)*fade; ctx.fillStyle='#4c1d95'; ctx.beginPath(); ctx.arc(0,0,R*.55*(1+.05*pulse),0,Math.PI*2); ctx.fill();
 ctx.restore();
 ctx.save(); ctx.globalCompositeOperation='lighter';
 for(let i=0;i<18;i++){let x=((i*97.3+t*18)%W+W)%W, y=((i*71.7-t*22)%H+H)%H; ctx.globalAlpha=(.12+.08*Math.sin(t*3+i))*fade; ctx.fillStyle=i%3===0?'#e9d5ff':i%3===1?'#7c3aed':'#4c1d95'; ctx.beginPath(); ctx.arc(x,y,1.5+(i%3),0,Math.PI*2); ctx.fill(); }
 ctx.restore();
 ctx.save(); ctx.globalAlpha=.25*fade; ctx.fillStyle='#120024'; ctx.fillRect(0,0,W,36); ctx.fillRect(0,H-36,W,36); ctx.globalAlpha=.5*fade; ctx.fillStyle='#7c3aed'; ctx.fillRect(0,34,W,2); ctx.fillRect(0,H-36,W,2); ctx.restore();
}
// per-skin impact VFX: each skin's hit burst matches its theme
function drawSkinImpactFx(f,t){
 let u=1-f.life/f.max,a=1-u,x=f.x,y=f.y,s=f.seed,id=f.id;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;
 switch(id){
  case 'default':{
   drawAzureFlash(x,y,10+u*34,a*.8,'#42ddff');
   for(let i=0;i<6;i++){let ang=s+i*TAU/6;drawAzureSpeed(x+Math.cos(ang)*u*26,y+Math.sin(ang)*u*26,10+u*14,ang,a*.9,'#baf8ff');}
   drawAzureSpark(x,y,5+u*6,a,'#baf8ff');break;}
  case 'plasma':{
   for(let i=0;i<6;i++){let ang=s+i*TAU/6+u*1.5;ctx.strokeStyle=i%2?'#e5caff':'#a66bff';ctx.lineWidth=2;ctx.shadowBlur=12;ctx.shadowColor='#762dff';ctx.beginPath();ctx.arc(x,y,8+u*36,ang,ang+.8);ctx.stroke();}break;}
  case 'solar':{
   drawSolarSun(x,y,10+u*30,a*.9,'#ffd18a','#ff6a00');
   for(let i=0;i<10;i++){let ang=s+i*TAU/10;drawSolarSpike(x,y,10+u*34,2.4,ang,a*.8,'#ffb52e');}break;}
  case 'void':{
   drawVoidDarkness(x,y,10+u*26,a*.7);
   for(let i=0;i<5;i++){let ang=s+i*TAU/5;drawVoidSpark(x+Math.cos(ang)*u*24,y+Math.sin(ang)*u*24,2.6,a,'#ed5cff');}
   ctx.strokeStyle='#ed5cff';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,y,8+u*40,0,TAU);ctx.stroke();break;}
  case 'verdant':{
   for(let i=0;i<6;i++){let ang=s+i*TAU/6;drawLeaf(x+Math.cos(ang)*u*24,y+Math.sin(ang)*u*24,4.5,ang+u*2,a,'#5dff9b','#00c86a');}
   drawNatureFlower(x,y,6+u*12,u*3,a,'#caffdf','#5dff9b');break;}
  case 'prism':{
   drawNovaBurst(x,y,10+u*36,a*.8,'#ff8de7');
   for(let i=0;i<6;i++){let ang=s+i*TAU/6;drawPrismSpark(x+Math.cos(ang)*u*24,y+Math.sin(ang)*u*24,4,a,i%2?'#fff':'#ff8de7');}break;}
  case 'frost':{
   for(let i=0;i<6;i++){let ang=s+i*TAU/6;drawIceShard(x+Math.cos(ang)*u*22,y+Math.sin(ang)*u*22,5,ang,a,'#8cecff','#e5fbff');}
   drawSnowflake(x,y,6+u*12,u*2,a,'#e5fbff');break;}
  case 'thunder':{
   for(let i=0;i<5;i++){let ang=s+i*TAU/5;drawLightningArc(x,y,x+Math.cos(ang)*(14+u*30),y+Math.sin(ang)*(14+u*30),4,7,s+i,1.4,a*.9);}
   drawThunderSpark(x,y,6+u*6,a,'#ffffff');break;}
  case 'inferno':{
   drawScorch(x,y,12+u*26,10+u*20,a*.4);
   for(let i=0;i<5;i++){let ang=s+i*TAU/5;drawFlame(x+Math.cos(ang)*u*18,y+Math.sin(ang)*u*18,10+u*12,6+u*5,a*.8,'#ff6238','#ffd18a');}
   for(let i=0;i<4;i++)drawEmber(x+(Math.random()-.5)*30,y+(Math.random()-.5)*30,2,a,'#ffd18a');break;}
  case 'toxic':{
   for(let i=0;i<5;i++){let ang=s+i*TAU/5;drawPoisonBubble(x+Math.cos(ang)*u*22,y+Math.sin(ang)*u*22,3+u*3,a);}
   drawToxicVein(x,y,10+u*26,s,.8);drawToxicSpark(x,y,5+u*5,a,'#c7ff35');break;}
  case 'chrono':{
   drawClockTicks(x,y,10+u*30,12,a,'#55ffe0',4);
   for(let i=0;i<4;i++){let ang=s+i*TAU/4;drawClockShard(x+Math.cos(ang)*u*22,y+Math.sin(ang)*u*22,5,ang+u*2,a,'#55ffe0','#e0fff9');}break;}
  case 'blossom':{
   for(let i=0;i<7;i++){let ang=s+i*TAU/7;drawSakuraPetal(x+Math.cos(ang)*u*26,y+Math.sin(ang)*u*26,4,ang+u*2,i%2?'#ffd2e0':'#ff8aa6',a);}
   drawSakura(x,y,6+u*10,u*2,a,'#ffd2e0','#fff5b0');break;}
  case 'rust':{
   for(let i=0;i<6;i++){let ang=s+i*TAU/6;drawRustFlake(x+Math.cos(ang)*u*24,y+Math.sin(ang)*u*24,3.6,a,i%2?'#d46a3a':'#ffd0a8');}
   drawMagnetArc(x,y,10+u*32,s,TAU*.7,a*.8,'#ffd0a8');break;}
  case 'projection':{
   for(let i=0;i<4;i++){let ang=s+i*TAU/4;drawFrameRect(x+Math.cos(ang)*u*22,y+Math.sin(ang)*u*22,14,10,ang+u*2,a,'#5ab6ff',1.3);}
   drawProjectionCore(x,y,10+u*18,a,'#5ab6ff');break;}
  case 'abyssal':{
   for(let i=0;i<4;i++){let ang=s+i*TAU/4;drawAbyssFish(x+Math.cos(ang)*u*26,y+Math.sin(ang)*u*26,4,ang,a,'#47d7c6',t+i);}
   ctx.strokeStyle='#47d7c6';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,8+u*36,0,TAU);ctx.stroke();break;}
  case 'gravebeat':{
   drawGraveWave(x,y,8+u*30,a,'#ff5f87');
   for(let i=0;i<4;i++){let ang=s+i*TAU/4;drawMusicNote(x+Math.cos(ang)*u*24,y+Math.sin(ang)*u*24,4,ang,a,i%2?'#ff5f87':'#ffffff');}break;}
  case 'shadow':{
   for(let i=0;i<5;i++){let ang=s+i*TAU/5;ctx.strokeStyle=i%2?'#c7a1ff':'#5f38a8';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+Math.cos(ang)*u*18,y+Math.sin(ang)*u*18,5,0,Math.PI*1.5);ctx.stroke();}
   ctx.strokeStyle='#c7a1ff';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,y,8+u*34,0,TAU);ctx.stroke();break;}
  case 'pride':{
   for(let i=0;i<10;i++){let ang=s+i*TAU/10;ctx.strokeStyle='#fff3b0';ctx.lineWidth=2;ctx.shadowBlur=10;ctx.shadowColor='#ffb000';ctx.beginPath();ctx.moveTo(x+Math.cos(ang)*8,y+Math.sin(ang)*8);ctx.lineTo(x+Math.cos(ang)*(12+u*32),y+Math.sin(ang)*(12+u*32));ctx.stroke();}break;}
  case 'graveDomain':{
   ctx.globalAlpha=a*.65;
   drawStaffArc(x,y,8+u*22,a*.42,'#ff5f87',s+u*1.6);
   drawTrebleClef(x,y,7+u*12,a*.6,'#ff5f87');
   for(let i=0;i<3;i++){let ang=s+i*TAU/3;drawMusicNote(x+Math.cos(ang)*u*26,y+Math.sin(ang)*u*26,3.2,ang+u*2,a*.7,i%2?'#ff5f87':'#ffffff');}
   drawGraveWave(x,y,8+u*18,a*.4,'#ff1a3d');
   ctx.globalAlpha=a*.5;ctx.strokeStyle='#ff5f87';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,8+u*30,0,TAU);ctx.stroke();
   // scarlet blood spray
   ctx.globalCompositeOperation='source-over';
   for(let i=0;i<5;i++){
    let ang=s+i*TAU/5+u*1.1,rr=5+u*30,dr=2+(1-u)*1.6;
    ctx.globalAlpha=a*(.6-u*.25);ctx.fillStyle=i%3?'#8a0016':'#ff1a3d';
    ctx.beginPath();ctx.arc(x+Math.cos(ang)*rr,y+Math.sin(ang)*rr,dr,0,TAU);ctx.fill();
   }
   ctx.globalCompositeOperation='lighter';
   break;}
  default:{drawAzureFlash(x,y,10+u*30,a*.7,'#42ddff');}
 }
 ctx.restore();
}
function drawWeaponFlash(cx,cy,id,sk,a,t){
 ctx.save();ctx.globalAlpha=a;ctx.globalCompositeOperation='lighter';
 let col=sk.color,glow=sk.glow,acc=sk.accent,r=10+Math.random()*6;
 switch(id){
  case 'default':{drawAzureFlash(cx,cy,r,a,col);break;}
  case 'plasma':{
   ctx.strokeStyle=acc;ctx.lineWidth=2.2;ctx.shadowBlur=14;ctx.shadowColor=glow;
   ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.stroke();
   for(let i=0;i<6;i++){let q=t*4+i*TAU/6;ctx.fillStyle=i%2?col:acc;ctx.beginPath();ctx.arc(cx+Math.cos(q)*r*1.5,cy+Math.sin(q)*r*1.5,2.6,0,TAU);ctx.fill();}break;}
  case 'solar':{
   drawSolarSun(cx,cy,r*.9,a,acc,glow);
   for(let i=0;i<8;i++){let q=i*Math.PI/4;drawSolarSpike(cx+Math.cos(q)*r,cy+Math.sin(q)*r,r*.7,r*.3,q,a,col);}break;}
  case 'void':{
   drawVoidDarkness(cx,cy,r*1.7,a*.6);
   for(let i=0;i<5;i++){let q=t*2+i*TAU/5;drawVoidSpark(cx+Math.cos(q)*(r+6),cy+Math.sin(q)*(r+6),3,a,col);}break;}
  case 'verdant':{
   for(let i=0;i<7;i++){let q=t*3+i*TAU/7;drawLeaf(cx+Math.cos(q)*(r+4),cy+Math.sin(q)*(r+4),4.5,q+a*6,a,col,'#00c86a');}
   drawNatureFlower(cx,cy,r*.7,t*2,a,'#caffdf',col);break;}
  case 'prism':{
   drawNovaBurst(cx,cy,r*.8,a,acc);
   for(let i=0;i<6;i++){let q=t*2+i*TAU/6;drawPrismSpark(cx+Math.cos(q)*(r+5),cy+Math.sin(q)*(r+5),3.4,a,i%2?acc:'#fff');}break;}
  case 'frost':{
   for(let i=0;i<5;i++){let q=t*2+i*TAU/5;drawIceShard(cx+Math.cos(q)*(r+6),cy+Math.sin(q)*(r+6),4.5,q,a,col,'#e5fbff');}
   drawSnowflake(cx,cy,r*.7,t*2,a,'#e5fbff');break;}
  case 'thunder':{
   for(let i=0;i<5;i++){let q=t*2+i*TAU/5;drawLightningArc(cx,cy,cx+Math.cos(q)*(r+8),cy+Math.sin(q)*(r+8),4,7,t*.3+i*2,1.6,a);}
   drawThunderSpark(cx,cy,5+a*6,a,'#ffffff');break;}
  case 'inferno':{
   drawScorch(cx,cy,r*1.2,r*.8,a*.4);
   for(let i=0;i<5;i++){let q=t*2+i*TAU/5;drawFlame(cx+Math.cos(q)*(r+8),cy+Math.sin(q)*(r+8),9+a*8,5+a*4,a*.9,col,'#ffd18a');}
   for(let i=0;i<4;i++){drawEmber(cx+(Math.random()-.5)*30,cy+(Math.random()-.5)*30,2,a,col);}break;}
  case 'toxic':{
   for(let i=0;i<5;i++){let q=t*2+i*TAU/5;drawPoisonBubble(cx+Math.cos(q)*(r+6),cy+Math.sin(q)*(r+6),3+a*3,a);}
   drawToxicVein(cx,cy,r*1.2,t+a*3,.9);drawToxicSpark(cx,cy,5+a*5,a,col);break;}
  case 'chrono':{
   drawClockTicks(cx,cy,r*.9,12,a,col,4);
   for(let i=0;i<4;i++){let q=t*1.5+i*TAU/4;drawClockShard(cx+Math.cos(q)*(r+6),cy+Math.sin(q)*(r+6),5,q+t*2,a,col,'#e0fff9');}break;}
  case 'blossom':{
   for(let i=0;i<7;i++){let q=t*3+i*TAU/7;drawSakuraPetal(cx+Math.cos(q)*(r+8),cy+Math.sin(q)*(r+8),4,q+a*2,i%2?'#ffd2e0':acc,a);}
   drawSakura(cx,cy,r*.8,t*2,a,col,'#fff5b0');break;}
  case 'rust':{
   for(let i=0;i<6;i++){let q=t*2+i*TAU/6;drawRustFlake(cx+Math.cos(q)*(r+6),cy+Math.sin(q)*(r+6),3.6,a,i%2?col:acc);}
   drawMagnetArc(cx,cy,r*1.1,t*2,TAU*.7,a*.8,acc);break;}
  case 'projection':{
   for(let i=0;i<4;i++){let q=t*2+i*TAU/4;drawFrameRect(cx+Math.cos(q)*(r+8),cy+Math.sin(q)*(r+8),14,10,q+a*2,a,col,1.3);}
   drawProjectionCore(cx,cy,r*.7,a,1+t*.3);break;}
  case 'abyssal':{
   for(let i=0;i<4;i++){let q=t*2+i*TAU/4;drawAbyssFish(cx+Math.cos(q)*(r+10),cy+Math.sin(q)*(r+10),4,q+a*2,a,col,t+i);}
   ctx.strokeStyle=col;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(cx,cy,r*.9,0,TAU);ctx.stroke();break;}
  case 'gravebeat':{
   drawGraveWave(cx,cy,r*.9,a,col);
   for(let i=0;i<4;i++){let q=t*3+i*TAU/4;drawMusicNote(cx+Math.cos(q)*(r+8),cy+Math.sin(q)*(r+8),4,q+a*2,a,i%2?col:'#ffffff');}break;}
  case 'shadow':{
   for(let i=0;i<5;i++){let q=t*2+i*TAU/5;ctx.strokeStyle=i%2?acc:col;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx+Math.cos(q)*(r+12),cy+Math.sin(q)*(r+12),5,0,Math.PI*1.5);ctx.stroke();}
   ctx.strokeStyle=acc;ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(cx,cy,r*.9,0,TAU);ctx.stroke();break;}
  case 'pride':{
   for(let i=0;i<10;i++){let q=t*2+i*TAU/10;ctx.strokeStyle='#fff3b0';ctx.lineWidth=2;ctx.shadowBlur=10;ctx.shadowColor=glow;ctx.beginPath();ctx.moveTo(cx+Math.cos(q)*8,cy+Math.sin(q)*8);ctx.lineTo(cx+Math.cos(q)*(12+a*32),cy+Math.sin(q)*(12+a*32));ctx.stroke();}break;}
  default:{drawAzureFlash(cx,cy,r,a,col);}
 }
 ctx.restore();
}
function drawWeaponFlashes(){
 if(!weaponFlashes.length)return;
 let t=elapsed;
 for(let f of weaponFlashes){let u=1-f.life/f.max,a=1-u;drawWeaponFlash(f.x,f.y,f.id,f.sk,a,t);}
}
function drawSkinImpacts(){
 if(!skinImpacts.length)return;
 let t=elapsed;
 for(let f of skinImpacts)drawSkinImpactFx(f,t);
}
// per-enemy bloom impact: opening sakura + petal ring + leaves (helpers)
function drawBlossomHitFx(h,t){
 let u=1-h.life/h.max,a=clamp(h.life/h.max,0,1),s=h.scale||1;
 let grow=Math.sin(Math.PI*Math.min(1,u*1.3)),open=Math.min(1,u*2.2);
 ctx.save();ctx.translate(h.x,h.y);
 // white pop, then a leafy shock ring
 ctx.globalCompositeOperation='lighter';
 if(u<.3){ctx.globalAlpha=(1-u/.3)*a*.55;ctx.fillStyle='#fff0f6';ctx.beginPath();ctx.arc(0,0,26*s*(1-u*.5),0,TAU);ctx.fill()}
 ctx.globalAlpha=a*.7;ctx.strokeStyle='#ffb7d5';ctx.lineWidth=3.6*(1-u)+1;ctx.beginPath();ctx.arc(0,0,(10+52*Math.pow(u,.6))*s,0,TAU);ctx.stroke();
 ctx.globalAlpha=a*.4;ctx.strokeStyle='#fff5b0';ctx.lineWidth=1.2;ctx.setLineDash([4,8]);ctx.beginPath();ctx.arc(0,0,(14+62*Math.pow(u,.6))*s,0,TAU);ctx.stroke();ctx.setLineDash([]);
 // sakura blooms open, then its petals scatter outward
 ctx.globalCompositeOperation='source-over';
 drawSakura(0,0,(8+26*grow)*s,h.rot+u*2.2,a*.98,'#ffd2e0','#fff5b0');
 drawSakura(0,0,(5+16*grow)*s,h.rot-u*1.4+.7,a*.75,'#ff9fc1','#fff0f6');
 for(let i=0;i<8;i++){let ang=h.seed+i*TAU/8+u*1.3,rr=(8+54*Math.pow(u,.7))*s;
  if(i%4===0)drawCherryLeaf(Math.cos(ang)*rr,Math.sin(ang)*rr,6*s,ang+u*3,a*.8,'#7ecf8a','#3f8a52');
  else drawSakuraPetal(Math.cos(ang)*rr,Math.sin(ang)*rr,4.6*s,ang+u*2.6,i%2?'#ffd2e0':'#ff9fc1',a*.9)}
 drawCherryLeaf(Math.cos(h.seed+1.2)*30*s,Math.sin(h.seed+1.2)*30*s,7*s,h.seed+u*3,a*.7,'#7ecf8a','#3f8a52');
 drawPollen(Math.cos(h.seed)*14*s,Math.sin(h.seed)*14*s,2.4*s,a*.85,'#fff3b0');
 drawPollen(Math.cos(h.seed+.9)*22*s,Math.sin(h.seed+.9)*22*s,2*s,a*.6,'#ffd2e0');
 ctx.restore();
}
// Blossoming Blossom Q: petal shockwave, wavefront blossoms and a full petal bloom (helper-driven)
function drawBloomingBlossom(){
 let t=elapsed,apex=hasApex('blossom'),R=apex?440:350;
 if(blossomShock>0){
  let u=clamp(1-blossomShock/1.5,0,1),fade=Math.min(1,blossomShock/.5),ease=1-Math.pow(1-u,2.2);
  ctx.save();
  // soft pink impact flash + ground flower sigil
  ctx.globalCompositeOperation='lighter';
  if(u<.42){let fg=ctx.createRadialGradient(blue.x,blue.y,0,blue.x,blue.y,R*.9);fg.addColorStop(0,'rgba(255,240,246,'+(.5*(1-u/.42)).toFixed(3)+')');fg.addColorStop(1,'rgba(255,111,174,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.arc(blue.x,blue.y,R*.9,0,TAU);ctx.fill()}
  ctx.globalAlpha=.5*fade;
  for(let i=0;i<5;i++){let a=-Math.PI/2+i*TAU/5+u*.3;drawSakuraPetal(blue.x+Math.cos(a)*blue.r*1.9,blue.y+Math.sin(a)*blue.r*1.9,blue.r*.95,a+Math.PI/2,'#ffb7d5',.55)}
  // fast white core ring + slower petal wavefront (scalloped, flower-like)
  let r1=R*(.16+.84*ease),r2=R*(.08+.7*u);
  let scallop=(rr,n,amp)=>{ctx.beginPath();for(let i=0;i<=96;i++){let a=i/96*TAU,q=rr+Math.sin(a*n+t*2)*amp,px=blue.x+Math.cos(a)*q,py=blue.y+Math.sin(a)*q;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath()};
  ctx.globalAlpha=(1-u)*.8;ctx.strokeStyle='#ffd7e6';ctx.lineWidth=8*(1-u)+2;scallop(r1,10,10);ctx.stroke();
  ctx.globalAlpha=(1-u)*.55;ctx.strokeStyle='#ff6fae';ctx.lineWidth=4;scallop(r2,5,14);ctx.stroke();
  // five huge bloom petals opening at the wavefront
  ctx.globalAlpha=.5*fade;
  for(let i=0;i<5;i++){let a=-Math.PI/2+i*TAU/5+t*.22;drawSakuraPetal(blue.x+Math.cos(a)*r1*.82,blue.y+Math.sin(a)*r1*.82,19*(.65+.35*(1-u)),a+Math.PI/2,'#ffb7d5',.55)}
  // bloom sigil around the player
  ctx.globalAlpha=.55*fade;
  for(let i=0;i<5;i++){let a=-Math.PI/2+i*TAU/5-u*.6;drawSakuraPetal(blue.x+Math.cos(a)*(blue.r+18),blue.y+Math.sin(a)*(blue.r+18),9,a+Math.PI/2,i%2?'#ffd2e0':'#ff9fc1',.65)}
  // blossoms and petals riding the expanding wavefront
  ctx.globalCompositeOperation='source-over';
  for(let i=0;i<14;i++){let a=t*.32+i*TAU/14,rr=r1+Math.sin(i*2.1+t*3)*14;
   drawSakura(blue.x+Math.cos(a)*rr,blue.y+Math.sin(a)*rr,5.6*(.6+.4*(1-u)),a+t,'#ffd2e0',.9*fade*(1-u*.45),'#fff5b0');}
  for(let i=0;i<20;i++){let a=t*.5+i*TAU/20+.15,rr=r1*(.86+Math.sin(i)*.1);drawSakuraPetal(blue.x+Math.cos(a)*rr,blue.y+Math.sin(a)*rr,3.2,a,'#fff0f6',u*.6*fade)}
  // cherry branch arcs + butterflies carried by the bloom
  for(let i=0;i<3;i++){let a=t*.28+i*TAU/3;drawBlossomBranch(blue.x,blue.y,blue.r*2.7,a-.55,a+.35,.5*fade,t,'#6b3b2a')}
  drawButterfly(blue.x+Math.cos(t*.9)*r1*.8,blue.y+Math.sin(t*.8)*r1*.6,6,t*.2,t*9,.7*fade,'#ff9ec7','#fff0f6');
  drawButterfly(blue.x+Math.cos(t*.7+2.4)*r1*.65,blue.y+Math.sin(t*.95+1.2)*r1*.55,4.8,t*.2+2,t*10+1,.6*fade,'#ffd2e0','#fff5b0');
  ctx.restore();
 }
 // petals, blossoms, leaves and pollen blown outward (helpers)
 for(let p of blossomPetals){if(p.delay>0)continue;let a=clamp(p.life/p.max,0,1),k=p.kind;
  if(k==='blossom')drawSakura(p.x,p.y,p.size*1.7,p.rot||0,a*.95,'#ffd2e0','#fff5b0');
  else if(k==='leaf')drawCherryLeaf(p.x,p.y,p.size,p.rot||0,a*.9,'#7ecf8a','#3f8a52');
  else if(k==='pollen')drawPollen(p.x,p.y,p.size*.55,a*.85,'#fff3b0');
  else drawSakuraPetal(p.x,p.y,p.size,p.rot||0,((p.a|0)%2)?'#ffd2e0':'#ff9fc1',a*.9);
 }
 for(let h of blossomHits)drawBlossomHitFx(h,t);
}
function drawSkinAbilityEffects(){
 for(let d of shadowDomains)drawShadowDomain(d);
 if(meteorCharge>0){ctx.save();ctx.globalAlpha=.35+.25*Math.sin(elapsed*18);ctx.strokeStyle='#ffb52e';ctx.shadowBlur=24;ctx.shadowColor='#ff6a00';ctx.lineWidth=5;ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+22+Math.sin(elapsed*15)*6,0,Math.PI*2);ctx.stroke();ctx.restore()}
 for(let f of flameTrails)drawFlameTrail(f);
 if(equippedSkin==='inferno'&&skinAbilityDuration>0)drawFlameAura();
 for(let n of novaBalls){ctx.save();ctx.translate(n.x,n.y);ctx.shadowBlur=24;ctx.shadowColor='#ff8de7';let g=ctx.createRadialGradient(-4,-5,1,0,0,n.r*1.4);g.addColorStop(0,'#fff');g.addColorStop(.3,'#ff8de7');g.addColorStop(1,'#527dff');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,n.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,n.r+5,elapsed*3,elapsed*3+Math.PI*1.5);ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 9px Arial';ctx.textAlign='center';ctx.fillText(Math.ceil(Math.max(0,n.life))+'s',0,-n.r-8);ctx.restore()}
  // Magnetic Field (stationary blackhole, detailed animation with helpers)
  if(magneticField){
   let mf=magneticField,t=elapsed,R=mf.R||250,pulse=1+.04*Math.sin(t*8),R2=R*1.6;
   ctx.save();
   // outer field glow
   ctx.globalCompositeOperation='lighter';
   let g=ctx.createRadialGradient(mf.x,mf.y,R*.06,mf.x,mf.y,R2);g.addColorStop(0,'rgba(255,220,170,.07)');g.addColorStop(.2,'rgba(212,106,58,.11)');g.addColorStop(.45,'rgba(140,55,22,.07)');g.addColorStop(.7,'rgba(60,20,10,.04)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(mf.x,mf.y,R2,0,TAU);ctx.fill();
   // dark core (blackhole) with subtle pulse
   let core=ctx.createRadialGradient(mf.x,mf.y,0,mf.x,mf.y,R*.35);core.addColorStop(0,'rgba(18,6,4,.97)');core.addColorStop(.5,'rgba(48,16,10,.72)');core.addColorStop(1,'rgba(0,0,0,0)');ctx.globalCompositeOperation='source-over';ctx.fillStyle=core;ctx.beginPath();ctx.arc(mf.x,mf.y,R*.35*pulse,0,TAU);ctx.fill();
   // three-layer swirling magnetic field at different speeds
   ctx.globalCompositeOperation='lighter';
   let speeds=[.22,.33,.44], cols=['#ffd0a8','#d46a3a','#cfa07a'];
   for(let layer=0;layer<3;layer++){
    ctx.globalAlpha=.25+.04*Math.sin(t*3+layer*1.5);ctx.strokeStyle=cols[layer];ctx.lineWidth=layer*.7+1.3;
    for(let i=0;i<10;i++){let ph=(t*.55+i/10+layer*0.15)%1,rr=R*.6+ph*(R*.4+8);drawMagnetArc(mf.x,mf.y,rr,t*.9+i*.1+layer* speeds[layer],TAU*(.45+.3*layer),(1-ph)*.6,cols[layer]);}
   }
   // inward spiral lines (blackhole pull)
   ctx.globalAlpha=.22+.08*Math.sin(t*10);ctx.strokeStyle='#ffd0a8';ctx.lineWidth=1.2;
   for(let i=0;i<12;i++){let a0=t*1.2+i*TAU/12;ctx.beginPath();
    for(let s2=0;s2<=16;s2++){let p=s2/16,ang=a0+p*2.6,rr=R*(1-p)+18,px=mf.x+Math.cos(ang)*rr,py=mf.y+Math.sin(ang)*rr;s2?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.stroke();}
   // metal scraps/shards being sucked in (animated)
   ctx.globalCompositeOperation='source-over';
   for(let i=0;i<18;i++){
    let ph=((t*.42+i/18)%1),ang=t*2.0+i*2.399,rr=R*(1-ph)+16,px=mf.x+Math.cos(ang)*rr,py=mf.y+Math.sin(ang)*rr,spin=ang+t*3;
    if(i%3===0) drawRivet(px,py,2.2,(1-ph*.35)*.9);
    else if(i%3===1) drawRustFlake(px,py,3.2,(1-ph*.3)*.9,i%2?'#d46a3a':'#ffd0a8');
    else {ctx.save();ctx.translate(px,py);ctx.rotate(spin);ctx.globalAlpha=(1-ph*.35)*.85;ctx.fillStyle=i%2?'#b87343':'#8a3b1d';ctx.fillRect(-5,-2,10,4);ctx.strokeStyle='#ffd0a8';ctx.lineWidth=.5;ctx.strokeRect(-5,-2,10,4);ctx.restore();}
   }
   // event-horizon ring
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55;ctx.strokeStyle='#ffd0a8';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(mf.x,mf.y,R*.2*pulse,0,TAU);ctx.stroke();
   ctx.globalAlpha=.28;ctx.strokeStyle='#d46a3a';ctx.lineWidth=8;ctx.beginPath();ctx.arc(mf.x,mf.y,R*.2*pulse,0,TAU);ctx.stroke();
   // outer boundary ring
   ctx.globalAlpha=.35;ctx.strokeStyle='#c98a5a';ctx.lineWidth=1.8;ctx.setLineDash([10,8]);ctx.lineDashOffset=-t*30;ctx.beginPath();ctx.arc(mf.x,mf.y,R,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;
   // core + timer
   ctx.globalCompositeOperation='source-over';drawRivet(mf.x,mf.y,8,.95);
   ctx.globalAlpha=.85;ctx.fillStyle='#ffd0a8';ctx.font='bold 12px Segoe UI';ctx.textAlign='center';ctx.fillText(mf.life.toFixed(1)+'s',mf.x,mf.y-R-14);
   ctx.restore();
  }
  for(let l of lightningStrikes)drawLightning(l);if(equippedSkin==='thunder'&&state!=='menu'&&state!=='stages')drawThunderAura();
 if(meteorImpact)drawMeteor(meteorImpact);
 if(equippedSkin==='chrono'&&chronoBarrier>0)drawChronoBarrier();
  if(equippedSkin==='chrono'&&(chronoPulse>0||chronoStacks>0||chronoDomain||chronoShards.length)){
   let t=elapsed,sk=currentSkin();
   // Slow-mo pulse when a stack is gained (clock-tick shockwave + orbiting shards)
   if(chronoPulse>0){
    let u=clamp(1-chronoPulse/1.1,0,1),a=Math.max(0,chronoPulse/1.1),R=CHRONO_RADIUS*(.5+1.8*u);
    ctx.save();
    // faint screen time-warp tint
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=a*.10;ctx.fillStyle=sk.color;ctx.fillRect(0,0,W,H);
    ctx.globalAlpha=a*.07;ctx.strokeStyle=sk.accent;ctx.lineWidth=1;
    for(let i=0;i<6;i++){let yy=H*(i+1)/7;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(W,yy);ctx.stroke();}
    // big clock-face animation at screen center (faint, sells "time slowed")
    ctx.globalAlpha=a*.22;ctx.strokeStyle=sk.accent;ctx.lineWidth=2;ctx.beginPath();ctx.arc(W/2,H/2,Math.min(W,H)*.22,0,TAU);ctx.stroke();
    drawClockTicks(W/2,H/2,Math.min(W,H)*.22,12,a*.35,sk.accent,8);
    ctx.globalAlpha=a*.28;ctx.strokeStyle=sk.color;ctx.lineWidth=3;ctx.lineCap='round';
    let hc=-Math.PI/2+u*TAU*1.2;ctx.beginPath();ctx.moveTo(W/2,H/2);ctx.lineTo(W/2+Math.cos(hc)*Math.min(W,H)*.16,H/2+Math.sin(hc)*Math.min(W,H)*.16);ctx.stroke();
    ctx.globalAlpha=a*.22;ctx.strokeStyle=sk.accent;ctx.lineWidth=2;let hc2=-Math.PI/2+u*TAU*6;ctx.beginPath();ctx.moveTo(W/2,H/2);ctx.lineTo(W/2+Math.cos(hc2)*Math.min(W,H)*.11,H/2+Math.sin(hc2)*Math.min(W,H)*.11);ctx.stroke();
    ctx.globalAlpha=a*.35;ctx.fillStyle=sk.accent;ctx.beginPath();ctx.arc(W/2,H/2,4,0,TAU);ctx.fill();
    // local shockwave around player
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=a*.55;ctx.strokeStyle=sk.color;ctx.lineWidth=3*(1-u)+1;ctx.beginPath();ctx.arc(blue.x,blue.y,R,0,TAU);ctx.stroke();
    ctx.globalAlpha=a*.35;ctx.strokeStyle=sk.accent;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(blue.x,blue.y,R*.72,0,TAU);ctx.stroke();
    ctx.globalCompositeOperation='source-over';
    drawClockTicks(blue.x,blue.y,R,12,.75*a,sk.accent,3+2*(1-u));
    for(let i=0;i<6;i++){let ang=t*2.2+i*TAU/6,rr=R*.86;drawClockShard(blue.x+Math.cos(ang)*rr,blue.y+Math.sin(ang)*rr,6*(.6+.4*a),ang+t*3,a*.9,sk.color,sk.accent)}
    // sweeping clock hand
    ctx.save();ctx.globalAlpha=a*.7;ctx.strokeStyle=sk.accent;ctx.lineWidth=2.5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(blue.x,blue.y);ctx.lineTo(blue.x+Math.cos(-Math.PI/2+u*TAU*1.5)*R*.55,blue.y+Math.sin(-Math.PI/2+u*TAU*1.5)*R*.55);ctx.stroke();ctx.restore();
    ctx.restore();
   }
   // Time Domain (Time Stop) — holographic clock domain in middle of map
   if(chronoDomain){
    let life=chronoDomain.life,max=chronoDomain.max||7,u=1-life/max,open=Math.min(1,u/.12),fade=clamp(life/.35,0,1),a=open*fade;
    let cx=W/2,cy=H/2,R=Math.min(W,H)*.34;
    ctx.save();
    // holographic ambient glow (translucent, no solid cover)
    ctx.globalCompositeOperation='lighter';
    let bg=ctx.createRadialGradient(cx,cy,R*.05,cx,cy,R*1.25);bg.addColorStop(0,'rgba(85,255,224,'+(0.06*a).toFixed(3)+')');bg.addColorStop(.6,'rgba(0,169,162,'+(0.04*a).toFixed(3)+')');bg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=bg;ctx.fillRect(cx-R*1.25,cy-R*1.25,R*2.5,R*2.5);
    // holographic scanlines (clipped feel by low alpha)
    ctx.globalAlpha=a*.07;ctx.strokeStyle=sk.accent;ctx.lineWidth=1;
    for(let i=-14;i<=14;i++){let yy=cy+i*14+((t*30)%14);if(Math.abs(yy-cy)>R*1.05)continue;let hw=Math.sqrt(Math.max(0,R*R-(yy-cy)*(yy-cy)));ctx.beginPath();ctx.moveTo(cx-hw,yy);ctx.lineTo(cx+hw,yy);ctx.stroke();}
    // outer hologram rings
    ctx.globalAlpha=a*(.28+.08*Math.sin(t*6));ctx.strokeStyle=sk.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.stroke();
    ctx.globalAlpha=a*.18;ctx.strokeStyle=sk.accent;ctx.lineWidth=1;ctx.setLineDash([8,10]);ctx.lineDashOffset=-t*22;ctx.beginPath();ctx.arc(cx,cy,R*.82,0,TAU);ctx.stroke();
    ctx.globalAlpha=a*.14;ctx.beginPath();ctx.arc(cx,cy,R*1.02,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;
    // clock ticks / shards (helpers) - holographic
    ctx.globalCompositeOperation='source-over';
    drawClockTicks(cx,cy,R,60,a*.22,sk.accent,5);
    drawClockTicks(cx,cy,R,12,a*.48,sk.color,11);
    for(let i=0;i<12;i++){let ang=-Math.PI/2+i*TAU/12,rr=R*.9;drawClockShard(cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr,4.8,ang+Math.PI/2,a*.42,i%3===0?sk.color:sk.accent,'#e0fff9')}
    // inner rotating gear/ring
    ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.28);
    ctx.globalAlpha=a*.18;ctx.strokeStyle=sk.color;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,R*.56,0,TAU);ctx.stroke();
    for(let i=0;i<12;i++){let ang=i*TAU/12;ctx.globalAlpha=a*.28;ctx.fillStyle=i%2?sk.color:sk.accent;ctx.fillRect(Math.cos(ang)*R*.56-2.5,Math.sin(ang)*R*.56-1.5,5,3);}
    ctx.restore();
    // holographic hands (no solid clock face)
    ctx.globalAlpha=a*(.35+.06*Math.sin(t*8));ctx.strokeStyle=sk.accent;ctx.lineWidth=3;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(-Math.PI/2+u*.5)*R*.38,cy+Math.sin(-Math.PI/2+u*.5)*R*.38);ctx.stroke();
    ctx.globalAlpha=a*.30;ctx.strokeStyle='#e0fff9';ctx.lineWidth=1.8;
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(-Math.PI/2+u*3.5)*R*.56,cy+Math.sin(-Math.PI/2+u*3.5)*R*.56);ctx.stroke();
    ctx.globalAlpha=a*.38;ctx.fillStyle=sk.accent;ctx.beginPath();ctx.arc(cx,cy,3,0,TAU);ctx.fill();
    // orbiting shards
    for(let i=0;i<8;i++){let ang=t*.7+i*TAU/8,rr=R*.68;drawClockShard(cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr,5,ang+t*1.2,a*.45,i%2?sk.color:sk.accent,'#e0fff9')}
    // domain label
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=a*.5;ctx.fillStyle=sk.accent;ctx.font='bold 12px Segoe UI';ctx.textAlign='center';ctx.fillText('TIME DOMAIN · '+life.toFixed(1)+'s',cx,cy+R+22);
    ctx.restore();
   }
   // floating chrono shards on frozen targets
   if(chronoShards.length){
    for(let s0 of chronoShards){let a=Math.max(0,Math.min(1,s0.life/.4));let bob=Math.sin(t*2+s0.x*.01)*4;drawClockShard(s0.x,s0.y-34+bob,7,t*1.8+s0.y*.01,a*.95,'#55ffe0','#e0fff9');}
   }
   // per-enemy slow-mo markers: faint clock ticks + spinning hand to show time is slowed
   if(chronoStacks>0){
    let al=Math.min(.55,.18+chronoStacks*.05);
    for(let e of enemies){if(e.hp<=0)continue;
     ctx.save();ctx.globalAlpha=al;ctx.strokeStyle=sk.color;ctx.lineWidth=1.2;
     ctx.beginPath();ctx.arc(e.x,e.y,e.r+10,0,TAU);ctx.stroke();
     drawClockTicks(e.x,e.y,e.r+10,8,al*.9,sk.accent,2);
     // slow hand (slowed rotation sells the slow-mo)
     let ha=-Math.PI/2+t*(1.2-chronoStacks*.12);ctx.strokeStyle=sk.accent;ctx.lineWidth=1.6;ctx.lineCap='round';
     ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(ha)*(e.r+6),e.y+Math.sin(ha)*(e.r+6));ctx.stroke();
     ctx.restore();
    }
   }
  }
 if(blossomTrail.length){ctx.save();for(let p of blossomTrail){let a=clamp(p.life/p.max,0,1);if(p.kind==='leaf')drawCherryLeaf(p.x,p.y,p.size,p.a,.75*a,'#6fcf7a','#2f8a45'); else drawSakuraPetal(p.x,p.y,p.size,p.a,'#ffb7d5',.75*a);}ctx.restore();}
  if(equippedSkin==='blossom'&&(blossomShock>0||blossomPetals.length||blossomHits.length))drawBloomingBlossom();
if(timeStopActive>0){ctx.save();ctx.globalAlpha=.12+.05*Math.sin(elapsed*15);ctx.fillStyle='#55ffe0';ctx.fillRect(0,0,W,H);ctx.restore()}
}
function drawWeaponEffects(){for(let q of shots){let sid=q.skinId||equippedSkin,ang=Math.atan2(q.vy,q.vx),t=elapsed;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 // themed trail
 ctx.strokeStyle=q.glow||q.color;ctx.shadowBlur=28;ctx.shadowColor=q.glow||q.color;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(q.x-q.vx*1.1,q.y-q.vy*1.1);ctx.lineTo(q.x,q.y);ctx.stroke();
 ctx.strokeStyle=q.accent||'#ffffff';ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(q.x-q.vx*.55,q.y-q.vy*.55);ctx.lineTo(q.x,q.y);ctx.stroke();
 // themed head
 ctx.save();ctx.translate(q.x,q.y);ctx.rotate(ang);ctx.globalCompositeOperation='lighter';
 if(sid==='default'){ctx.fillStyle=q.accent;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-4,-4);ctx.lineTo(-2,0);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.strokeStyle=q.color;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(-2,0);ctx.stroke();}
 else if(sid==='plasma'){ctx.fillStyle=q.accent;ctx.shadowBlur=18;ctx.shadowColor=q.glow;ctx.beginPath();ctx.arc(0,0,5,0,TAU);ctx.fill();for(let i=0;i<3;i++){let a=i*TAU/3+t*6;ctx.strokeStyle=q.color;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(Math.cos(a)*7,Math.sin(a)*7,2.2,0,TAU);ctx.stroke();}}
 else if(sid==='solar'){ctx.fillStyle='#fff6bf';ctx.beginPath();ctx.arc(0,0,5,0,TAU);ctx.fill();for(let i=0;i<8;i++){let a=i*Math.PI/4;ctx.strokeStyle=i%2?q.color:q.accent;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(Math.cos(a)*5,Math.sin(a)*5);ctx.lineTo(Math.cos(a)*10,Math.sin(a)*10);ctx.stroke();}}
 else if(sid==='void'){ctx.strokeStyle=q.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,6,0,TAU);ctx.stroke();ctx.fillStyle='#12061f';ctx.beginPath();ctx.arc(0,0,4,0,TAU);ctx.fill();ctx.strokeStyle=q.accent;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,8,t*4,t*4+Math.PI*1.4);ctx.stroke();}
 else if(sid==='verdant'){ctx.fillStyle=q.color;ctx.beginPath();ctx.moveTo(8,0);ctx.quadraticCurveTo(0,-6,-7,0);ctx.quadraticCurveTo(0,6,8,0);ctx.fill();ctx.strokeStyle=q.accent;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(6,0);ctx.stroke();}
 else if(sid==='prism'){ctx.rotate(t*5);for(let i=0;i<4;i++){let a=i*Math.PI/2;ctx.fillStyle=i%2?q.accent:q.color;ctx.beginPath();ctx.moveTo(Math.cos(a)*8,Math.sin(a)*8);ctx.lineTo(Math.cos(a+.5)*3,Math.sin(a+.5)*3);ctx.lineTo(0,0);ctx.closePath();ctx.fill();}ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,2.5,0,TAU);ctx.fill();}
 else if(sid==='frost'){ctx.strokeStyle=q.accent;ctx.lineWidth=1.5;for(let i=0;i<3;i++){let a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(Math.cos(a)*8,Math.sin(a)*8);ctx.lineTo(-Math.cos(a)*8,-Math.sin(a)*8);ctx.stroke();}ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,2.5,0,TAU);ctx.fill();}
 else if(sid==='thunder'){ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-8,-4);ctx.lineTo(-2,0);ctx.lineTo(-8,4);ctx.moveTo(2,-5);ctx.lineTo(8,0);ctx.lineTo(2,5);ctx.stroke();ctx.fillStyle=q.color;ctx.beginPath();ctx.arc(0,0,2.5,0,TAU);ctx.fill();}
 else if(sid==='inferno'){ctx.fillStyle=q.color;ctx.beginPath();ctx.moveTo(10,0);ctx.quadraticCurveTo(2,-5,-8,-2);ctx.quadraticCurveTo(-4,0,-8,2);ctx.quadraticCurveTo(2,5,10,0);ctx.fill();ctx.fillStyle=q.accent;ctx.beginPath();ctx.arc(0,0,3,0,TAU);ctx.fill();}
 else if(sid==='toxic'){ctx.fillStyle=q.color;ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(0,0,5,0,TAU);ctx.fill();ctx.fillStyle=q.accent;for(let i=0;i<3;i++){let a=i*TAU/3;ctx.beginPath();ctx.arc(Math.cos(a)*3,Math.sin(a)*3,1.8,0,TAU);ctx.fill();}}
 else if(sid==='chrono'){ctx.strokeStyle=q.color;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,6,0,TAU);ctx.stroke();ctx.strokeStyle=q.accent;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-4);ctx.moveTo(0,0);ctx.lineTo(3,2);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,1.5,0,TAU);ctx.fill();}
 else if(sid==='blossom'){ctx.fillStyle='#ffd2e0';for(let i=0;i<5;i++){let a=i*TAU/5;ctx.beginPath();ctx.ellipse(Math.cos(a)*4,Math.sin(a)*4,2.6,1.8,a,0,TAU);ctx.fill();}ctx.fillStyle='#fff5b0';ctx.beginPath();ctx.arc(0,0,2,0,TAU);ctx.fill();}
 else if(sid==='rust'){ctx.fillStyle=q.color;ctx.strokeStyle=q.accent;ctx.lineWidth=1.2;ctx.beginPath();for(let i=0;i<6;i++){let a=i*TAU/6,rr=i%2?4:7;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#ffd0a8';ctx.beginPath();ctx.arc(0,0,2,0,TAU);ctx.fill();}
 else if(sid==='projection'){ctx.strokeStyle=q.color;ctx.lineWidth=1.6;ctx.strokeRect(-7,-5,14,10);ctx.fillStyle=q.accent;ctx.shadowBlur=10;ctx.shadowColor=q.accent;ctx.beginPath();ctx.arc(0,0,3,0,TAU);ctx.fill();}
 else if(sid==='abyssal'){ctx.fillStyle=q.color;ctx.beginPath();ctx.moveTo(8,0);ctx.quadraticCurveTo(0,-5,-7,-2);ctx.lineTo(-10,0);ctx.lineTo(-7,2);ctx.quadraticCurveTo(0,5,8,0);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(2,-1,1.2,0,TAU);ctx.fill();}
 else if(sid==='gravebeat'){ctx.fillStyle=q.color;ctx.beginPath();ctx.ellipse(0,1,4,3,-.4,0,TAU);ctx.fill();ctx.fillRect(3,-9,1.5,10);ctx.strokeStyle=q.accent;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(4.5,-9);ctx.quadraticCurveTo(9,-7,6,-3);ctx.stroke();}
 else if(sid==='shadow'){ctx.fillStyle='rgba(95,56,168,.8)';ctx.shadowBlur=14;ctx.shadowColor=q.glow;ctx.beginPath();ctx.arc(0,0,6,0,TAU);ctx.fill();ctx.strokeStyle=q.accent;ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,8,t*3,t*3+Math.PI*1.3);ctx.stroke();}
 else if(sid==='pride'){ctx.fillStyle='#fff3b0';ctx.shadowBlur=16;ctx.shadowColor='#ffb000';ctx.beginPath();ctx.arc(0,0,4.5,0,TAU);ctx.fill();for(let i=0;i<8;i++){let a=i*Math.PI/4;ctx.strokeStyle=i%2?'#fff3b0':'#ffb000';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(Math.cos(a)*5,Math.sin(a)*5);ctx.lineTo(Math.cos(a)*9,Math.sin(a)*9);ctx.stroke();}}
 else{ctx.fillStyle=q.accent||'#fff';ctx.beginPath();ctx.arc(0,0,4.5,0,TAU);ctx.fill();}
 ctx.restore();ctx.restore()}for(let s of slashes){let a=s.angle,alpha=s.life/s.max;ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=s.col||currentSkin().accent;ctx.shadowBlur=28;ctx.shadowColor=s.glow||currentSkin().glow;ctx.lineCap='round';ctx.lineWidth=11;ctx.beginPath();ctx.arc(s.x,s.y,s.radius,a-.82,a+.82);ctx.stroke();ctx.strokeStyle=s.core||'#ffffff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.x,s.y,s.radius,a-.72,a+.72);ctx.stroke();ctx.restore()}for(let w of slashWaves){let a=Math.atan2(w.dirY,w.dirX),alpha=w.life/w.max,sk=currentSkin(),sid=equippedSkin;ctx.save();ctx.translate(w.x,w.y);ctx.rotate(a);ctx.globalAlpha=alpha;ctx.lineCap='round';ctx.shadowBlur=30;ctx.shadowColor=sk.glow;ctx.strokeStyle=sk.color;ctx.lineWidth=14;ctx.beginPath();ctx.arc(0,0,34,-1.1,1.1);ctx.stroke();ctx.strokeStyle=sk.accent;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,34,-.95,.95);ctx.stroke();ctx.strokeStyle='#ffffff';ctx.globalAlpha=alpha*.55;ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,0,30,-.75,.75);ctx.stroke();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='lighter';
 if(sid==='thunder'){for(let i=0;i<3;i++){let ang=-.8+i*.8;drawLightningArc(Math.cos(ang)*20,Math.sin(ang)*20,Math.cos(ang)*48,Math.sin(ang)*48,3,5,elapsed+i,1.2,alpha*.8)}}
 else if(sid==='inferno'||sid==='solar'){for(let i=0;i<5;i++){let ang=-.9+i*.45;drawEmber(Math.cos(ang)*30,Math.sin(ang)*30,2.5,alpha,sid==='solar'?'#ffd18a':sk.accent)}}
 else if(sid==='frost'){for(let i=0;i<4;i++){let ang=-.8+i*.53;drawSnowflake(Math.cos(ang)*28,Math.sin(ang)*28,4,ang,alpha,'#e5fbff')}}
 else if(sid==='blossom'){for(let i=0;i<4;i++){let ang=-.8+i*.53;drawSakuraPetal(Math.cos(ang)*28,Math.sin(ang)*28,3.5,ang,sk.accent,alpha)}}
 else if(sid==='verdant'){for(let i=0;i<4;i++){let ang=-.8+i*.53;drawLeaf(Math.cos(ang)*28,Math.sin(ang)*28,4,ang+1.5,alpha,sk.color,'#00c86a')}}
 else if(sid==='toxic'){for(let i=0;i<4;i++){let ang=-.8+i*.53;drawPoisonBubble(Math.cos(ang)*28,Math.sin(ang)*28,2.5,alpha)}}
 else if(sid==='prism'){for(let i=0;i<4;i++){let ang=-.8+i*.53;drawPrismSpark(Math.cos(ang)*28,Math.sin(ang)*28,3.5,alpha,i%2?'#fff':sk.accent)}}
 else if(sid==='abyssal'){for(let i=0;i<3;i++){let ang=-.7+i*.7;drawAbyssFish(Math.cos(ang)*30,Math.sin(ang)*30,3.5,ang,alpha,sk.color,elapsed+i)}}
 else if(sid==='gravebeat'){for(let i=0;i<3;i++){let ang=-.7+i*.7;drawMusicNote(Math.cos(ang)*28,Math.sin(ang)*28,3.5,ang,alpha,i%2?sk.color:'#fff')}}
 else if(sid==='rust'){for(let i=0;i<4;i++){let ang=-.8+i*.53;drawRustFlake(Math.cos(ang)*28,Math.sin(ang)*28,3,alpha,i%2?sk.color:sk.accent)}}
 else if(sid==='projection'){for(let i=0;i<3;i++){let ang=-.7+i*.7;drawFrameRect(Math.cos(ang)*30,Math.sin(ang)*30,10,8,ang,alpha,sk.color,1)}}
 else if(sid==='chrono'){for(let i=0;i<3;i++){let ang=-.7+i*.7;drawClockShard(Math.cos(ang)*28,Math.sin(ang)*28,4,ang,alpha,sk.color,sk.accent)}}
 else if(sid==='void'){ctx.strokeStyle=sk.accent;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,22,-.9,.9);ctx.stroke();}
 else if(sid==='shadow'){ctx.strokeStyle='#c7a1ff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,22,-.9,.9);ctx.stroke();}
 else if(sid==='pride'){for(let i=0;i<5;i++){let ang=-.9+i*.45;ctx.strokeStyle='#fff3b0';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(Math.cos(ang)*20,Math.sin(ang)*20);ctx.lineTo(Math.cos(ang)*44,Math.sin(ang)*44);ctx.stroke();}}
 ctx.restore()}for(let t of traps){let sk=currentSkin(),sid=equippedSkin;ctx.save();ctx.translate(t.x,t.y);ctx.rotate(elapsed*(sid==='solar'||sid==='inferno'?2.4:1.25));ctx.shadowBlur=27;ctx.shadowColor=sk.glow;let orb=ctx.createRadialGradient(-3,-4,1,0,0,12);orb.addColorStop(0,'#ffffff');orb.addColorStop(.3,sk.accent);orb.addColorStop(1,sk.color);ctx.fillStyle=orb;ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();ctx.strokeStyle=sk.color;ctx.lineWidth=2.5;ctx.beginPath();if(sid==='solar'||sid==='inferno'){for(let i=0;i<8;i++){let a=i*Math.PI/4;ctx.moveTo(Math.cos(a)*11,Math.sin(a)*11);ctx.lineTo(Math.cos(a)*18,Math.sin(a)*18)}}else if(sid==='void'||sid==='thunder'){ctx.arc(0,0,16,elapsed*3,elapsed*3+Math.PI*1.45)}else if(sid==='verdant'||sid==='toxic'){ctx.ellipse(0,0,17,9,elapsed,0,Math.PI*2)}else{ctx.rect(-13,-13,26,26)}ctx.stroke();ctx.strokeStyle=sk.accent;ctx.globalAlpha=.75;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,14+Math.sin(elapsed*7)*2,0,Math.PI*2);ctx.stroke();ctx.restore();if(t.homing){ctx.save();ctx.globalAlpha=.55;ctx.strokeStyle=sk.glow;ctx.shadowBlur=12;ctx.shadowColor=sk.glow;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(t.x,t.y);ctx.lineTo(t.target?.x||t.x,t.target?.y||t.y);ctx.stroke();ctx.restore()}}for(let beam of beams){if(!beam.target||beam.target.hp<=0)continue;let t=beam.target,alpha=Math.min(1,beam.life/4);ctx.save();ctx.globalAlpha=alpha;ctx.lineCap='round';ctx.shadowBlur=30;ctx.shadowColor=currentSkin().glow;ctx.strokeStyle=currentSkin().color;ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(wTip(38).x,wTip(38).y);ctx.lineTo(t.x,t.y);ctx.stroke();ctx.strokeStyle=currentSkin().accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(wTip(38).x,wTip(38).y);ctx.lineTo(t.x,t.y);ctx.stroke();ctx.restore()}}

// ================== TOXIC MIRAGE visuals ==================
function drawToxicCloud(c){
 let age=c.age||0,grow=clamp(age/.45,0,1),ease=1-Math.pow(1-grow,3),fade=clamp(c.life/.9,0,1),R=c.radius*(.55+.45*ease),A=ease*fade,t=elapsed;
 ctx.save();
 // soft ground haze
 let g=ctx.createRadialGradient(c.x,c.y,R*.1,c.x,c.y,R*1.12);g.addColorStop(0,'rgba(157,255,38,'+(.34*A)+')');g.addColorStop(.6,'rgba(85,201,0,'+(.22*A)+')');g.addColorStop(1,'rgba(40,120,0,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(c.x,c.y,R*1.12,0,6.283);ctx.fill();
 // billowing fog puffs
 ctx.shadowBlur=22;ctx.shadowColor='#55c900';
 for(let p of c.puffs){let a=p.a+t*p.sp,d=p.d*R*.78+Math.sin(t*1.7+p.ph)*R*.06,px=c.x+Math.cos(a)*d,py=c.y+Math.sin(a)*d,sz=R*p.sz*(1+.14*Math.sin(t*2.3+p.ph));
  let pg=ctx.createRadialGradient(px,py,0,px,py,sz);pg.addColorStop(0,'rgba(220,255,110,'+(.3*A)+')');pg.addColorStop(.55,'rgba(130,230,20,'+(.16*A)+')');pg.addColorStop(1,'rgba(80,190,0,0)');
  ctx.fillStyle=pg;ctx.beginPath();ctx.arc(px,py,sz,0,6.283);ctx.fill()}
 ctx.shadowBlur=0;
 // wobbling toxic edge
 ctx.globalAlpha=.85*A;ctx.strokeStyle='#c7ff35';ctx.lineWidth=2.5;ctx.shadowBlur=18;ctx.shadowColor='#55c900';ctx.beginPath();
 for(let i=0;i<=72;i++){let a=i/72*6.283,w=1+.045*Math.sin(a*5+t*3.2)+.03*Math.sin(a*8-t*2.1),x=c.x+Math.cos(a)*R*w,y=c.y+Math.sin(a)*R*w;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.stroke();
 ctx.shadowBlur=0;
 // counter-rotating dashed rings
 ctx.globalAlpha=.7*A;ctx.strokeStyle='#c7ff35';ctx.lineWidth=2;ctx.setLineDash([8,8]);ctx.beginPath();ctx.arc(c.x,c.y,R*.8,t,t+Math.PI*1.8);ctx.stroke();
 ctx.strokeStyle='#edff9e';ctx.lineWidth=1.5;ctx.setLineDash([3,9]);ctx.beginPath();ctx.arc(c.x,c.y,R*.58,-t*1.4,-t*1.4+Math.PI*1.6);ctx.stroke();ctx.setLineDash([]);
 // faint biohazard-style glyph
 ctx.save();ctx.translate(c.x,c.y);ctx.rotate(t*.5);ctx.globalAlpha=.2*A;ctx.strokeStyle='#edff9e';ctx.lineWidth=3;ctx.lineCap='round';
 for(let i=0;i<3;i++){ctx.rotate(Math.PI*2/3);ctx.beginPath();ctx.arc(0,-R*.2,R*.18,Math.PI*.15,Math.PI*1.85);ctx.stroke()}
 ctx.beginPath();ctx.arc(0,0,R*.07,0,6.283);ctx.stroke();ctx.restore();
 // rising bubbles
 for(let b of c.bubbles){let ph=(t*b.sp+b.ph)%1,bx=c.x+Math.cos(b.a)*b.d*R+Math.sin(t*2+b.ph*9)*4,by=c.y+Math.sin(b.a)*b.d*R*.8-ph*R*.5+R*.12,al=Math.sin(ph*Math.PI)*A;
  ctx.globalAlpha=al*.85;ctx.strokeStyle='#edff9e';ctx.lineWidth=1.4;ctx.shadowBlur=8;ctx.shadowColor='#c7ff35';ctx.beginPath();ctx.arc(bx,by,b.sz*(.6+ph*.7),0,6.283);ctx.stroke();
  ctx.globalAlpha=al;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(bx-b.sz*.25,by-b.sz*.25,b.sz*.2,0,6.283);ctx.fill()}
 ctx.restore()}
function drawToxSlow(e){
 let t=elapsed,a=clamp(e.toxSlow/.5,0,1);
 ctx.save();ctx.globalAlpha=a;
 // slime tint
 let g=ctx.createRadialGradient(e.x,e.y,e.r*.3,e.x,e.y,e.r+6);g.addColorStop(0,'rgba(157,255,38,0)');g.addColorStop(1,'rgba(157,255,38,.38)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(e.x,e.y,e.r+6,0,6.283);ctx.fill();
 // sticky ring
 ctx.strokeStyle='#c7ff35';ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor='#55c900';ctx.setLineDash([5,6]);ctx.beginPath();ctx.arc(e.x,e.y,e.r+10,-t*1.3,-t*1.3+Math.PI*1.7);ctx.stroke();ctx.setLineDash([]);
 // dripping slime
 ctx.fillStyle='#9dff26';
 for(let i=0;i<4;i++){let ph=(t*.9+i*.25)%1,ang=Math.PI*(.2+i*.2),dx=e.x+Math.cos(ang)*e.r*.8,dy=e.y+Math.sin(ang)*e.r*.8+ph*14;ctx.globalAlpha=a*(1-ph);ctx.beginPath();ctx.ellipse(dx,dy,2.2,3.4+ph*2,0,0,6.283);ctx.fill()}
 // down chevrons (slow indicator)
 ctx.globalAlpha=a*.9;ctx.strokeStyle='#edff9e';ctx.lineWidth=2.2;ctx.lineCap='round';ctx.lineJoin='round';let bob=Math.sin(t*5)*2;
 for(let i=0;i<2;i++){let yy=e.y-e.r-44+i*7+bob;ctx.beginPath();ctx.moveTo(e.x-6,yy);ctx.lineTo(e.x,yy+5);ctx.lineTo(e.x+6,yy);ctx.stroke()}
 ctx.restore()}

// ================== FROSTBITE visuals ==================
function frostShatterFx(e){let x=e.x,y=e.y;
 ring(x,y,'#8cecff',140,'prism');ring(x,y,'#ffffff',78,'prism');
 burst(x,y,'#e5fbff',22,7,'shard');burst(x,y,'#8cecff',10,4,'shard');burst(x,y,'#ffffff',8,4,'snow');
 shake=Math.max(shake,e.hp>0?9:4);sfx('shard');}
function frostShatter(e,dmg=20,label='FROST SHATTER'){if(!e)return;e.frozen=0;e.ice=false;e.frostShatterOnExpire=0;frostShatterFx(e);if(dmg>0&&e.hp>0){let prev=_frostShatterImpact;_frostShatterImpact=true;try{damage(e,dmg,e.x,e.y,label,'#8cecff');}finally{_frostShatterImpact=prev;}}}
function iceStart(e){
 e.ice=true;e.iceAge=0;e.iceSeed=Math.random()*100;
 ring(e.x,e.y,'#ffffff',60,'prism');ring(e.x,e.y,'#8cecff',90,'prism');ring(e.x,e.y,'#168bff',125,'prism');
 burst(e.x,e.y,'#e5fbff',20,6,'shard');burst(e.x,e.y,'#8cecff',16,4,'shard');burst(e.x,e.y,'#ffffff',12,3,'snow');
 let mistN=fxCount(4,2);for(let i=0;i<mistN;i++)particles.push({x:e.x+(Math.random()-.5)*e.r,y:e.y+(Math.random()-.5)*e.r,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,life:.9,max:.9,size:5+Math.random()*4,color:'#bfeeff',shape:'mist'});
 shake=Math.max(shake,8)}
function iceUpdate(e,dt){
 e.iceAge+=dt;
 if(e.hp<=0||e.frozen<=0){ // shatter
  let shatterDmg=e.frozen<=0&&e.hp>0?(e.frostShatterOnExpire||0):0;
  if(shatterDmg>0){frostShatter(e,shatterDmg,'ABSOLUTE ZERO');}
  else{e.ice=false;e.frostShatterOnExpire=0;frostShatterFx(e);}
  return}
 if(Math.random()<dt*16)particles.push({x:e.x+(Math.random()-.5)*e.r*2.2,y:e.y-e.r*.4+(Math.random()-.5)*e.r*1.2,vx:(Math.random()-.5)*.5,vy:.25+Math.random()*.5,life:.9,max:.9,size:1.6+Math.random()*2,color:Math.random()<.5?'#e5fbff':'#8cecff',shape:'snow'});
 if(Math.random()<dt*7)particles.push({x:e.x+(Math.random()-.5)*e.r*2,y:e.y+e.r*.7,vx:(Math.random()-.5)*1.2,vy:.2+Math.random()*.4,life:.8,max:.8,size:4+Math.random()*3,color:'#9fdcff',shape:'mist'})}
function drawIce(e){
 let t=elapsed,age=e.iceAge||0,grow=clamp(age/.32,0,1),k=1+2.2*Math.pow(grow-1,3)+1.2*Math.pow(grow-1,2),gr=clamp(k,0,1.12),left=e.frozen,cracking=left<.5,flick=cracking?(.55+.45*Math.sin(t*60)):1,r=e.r,seed=e.iceSeed||0;
 ctx.save();ctx.translate(e.x,e.y);
 // frosted ground patch
 ctx.save();ctx.globalAlpha=.65*gr;let fg=ctx.createRadialGradient(0,r*.85,2,0,r*.85,r*1.9);fg.addColorStop(0,'rgba(220,250,255,.75)');fg.addColorStop(.6,'rgba(120,200,255,.28)');fg.addColorStop(1,'rgba(60,150,255,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.ellipse(0,r*.85,r*1.9*gr,r*.7*gr,0,0,6.283);ctx.fill();ctx.restore();
 // ice shell
 ctx.globalAlpha=flick;let sr=(r+7)*gr;let sg=ctx.createRadialGradient(-sr*.3,-sr*.35,sr*.1,0,0,sr);sg.addColorStop(0,'rgba(255,255,255,.55)');sg.addColorStop(.55,'rgba(140,236,255,.3)');sg.addColorStop(1,'rgba(60,170,255,.55)');
 ctx.shadowBlur=26;ctx.shadowColor='#168bff';ctx.fillStyle=sg;ctx.beginPath();ctx.arc(0,0,sr,0,6.283);ctx.fill();
 ctx.strokeStyle='#e5fbff';ctx.lineWidth=2.5;ctx.stroke();ctx.shadowBlur=0;
 // crystal facets
 ctx.strokeStyle='rgba(229,251,255,.55)';ctx.lineWidth=1.2;ctx.beginPath();
 for(let i=0;i<6;i++){let a=seed+i*Math.PI/3;ctx.moveTo(Math.cos(a)*sr*.28,Math.sin(a)*sr*.28);ctx.lineTo(Math.cos(a)*sr,Math.sin(a)*sr)}ctx.stroke();
 ctx.beginPath();for(let i=0;i<6;i++){let a=seed+i*Math.PI/3+Math.PI/6,x=Math.cos(a)*sr*.58,y=Math.sin(a)*sr*.58;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.stroke();
 // ice spikes
 ctx.shadowBlur=14;ctx.shadowColor='#8cecff';
 for(let i=0;i<10;i++){let a=seed*1.7+i*Math.PI*2/10+Math.sin(seed+i*2.3)*.12,len=(i%2?.55:.95)*r*gr*(.85+.15*Math.sin(seed+i*5)),w=r*.16,bx=Math.cos(a)*sr*.92,by=Math.sin(a)*sr*.92;
  ctx.save();ctx.translate(bx,by);ctx.rotate(a);let sgd=ctx.createLinearGradient(0,0,len,0);sgd.addColorStop(0,'rgba(140,236,255,.85)');sgd.addColorStop(1,'rgba(255,255,255,.95)');ctx.fillStyle=sgd;ctx.beginPath();ctx.moveTo(-2,-w);ctx.lineTo(len,0);ctx.lineTo(-2,w);ctx.closePath();ctx.fill();ctx.restore()}
 ctx.shadowBlur=0;
 // glint sweep
 let gs=((t*.9+seed)%1.6)/1.6;if(gs<1){ctx.save();ctx.beginPath();ctx.arc(0,0,sr,0,6.283);ctx.clip();ctx.globalAlpha=.55*Math.sin(gs*Math.PI)*flick;ctx.fillStyle='#ffffff';ctx.rotate(-.6);ctx.fillRect(-sr+gs*sr*2.4-sr*.35,-sr,sr*.22,sr*2);ctx.restore()}
 // cracks near the end
 if(cracking){ctx.globalAlpha=1-left/.5;ctx.strokeStyle='#ffffff';ctx.lineWidth=1.8;ctx.beginPath();for(let i=0;i<5;i++){let a=seed+i*1.26,x=0,y=0;ctx.moveTo(0,0);for(let j=1;j<=4;j++){let rr=sr*j/4,aa=a+Math.sin(seed*3+i*7+j*2.1)*.35;x=Math.cos(aa)*rr;y=Math.sin(aa)*rr;ctx.lineTo(x,y)}}ctx.stroke()}
 // orbiting snowflakes
 ctx.globalAlpha=.95*flick;ctx.strokeStyle='#e5fbff';ctx.lineWidth=1.4;ctx.shadowBlur=10;ctx.shadowColor='#8cecff';
 for(let i=0;i<3;i++){let a=t*1.4+i*Math.PI*2/3,rr=r+24+Math.sin(t*3+i)*3,cx=Math.cos(a)*rr,cy=Math.sin(a)*rr*.85;ctx.save();ctx.translate(cx,cy);ctx.rotate(t*2+i);ctx.beginPath();for(let j=0;j<3;j++){let q=j*Math.PI/3;ctx.moveTo(Math.cos(q)*6,Math.sin(q)*6);ctx.lineTo(-Math.cos(q)*6,-Math.sin(q)*6)}ctx.stroke();ctx.restore()}
 ctx.shadowBlur=0;
 // remaining-freeze ring
 ctx.globalAlpha=.9;ctx.strokeStyle='#baf6ff';ctx.lineWidth=3;ctx.lineCap='round';ctx.shadowBlur=12;ctx.shadowColor='#8cecff';ctx.beginPath();ctx.arc(0,0,r+17,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(left/(e.frostShatterOnExpire?4:3),0,1));ctx.stroke();
 // freeze flash
 if(age<.22){ctx.globalAlpha=(1-age/.22)*.85;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(0,0,r+10+age*80,0,6.283);ctx.fill()}
 ctx.restore()}

// ================== VOID WRAITH visuals ==================
function drawBlackhole(h){
 let age=h.age||0,grow=clamp(age/.55,0,1),ease=1-Math.pow(1-grow,3),collapse=clamp(h.life/.6,0,1),sz=ease*(.35+.65*collapse),R=h.radius,t=elapsed,cx=h.x,cy=h.y,core=22*sz,pulse=1+Math.sin(t*9)*.05;
 ctx.save();
 // gravity well shading across pull range
 let wg=ctx.createRadialGradient(cx,cy,core,cx,cy,R*ease);wg.addColorStop(0,'rgba(5,0,15,'+(.55*collapse)+')');wg.addColorStop(.45,'rgba(60,10,110,'+(.22*collapse)+')');wg.addColorStop(1,'rgba(90,20,160,0)');
 ctx.fillStyle=wg;ctx.beginPath();ctx.arc(cx,cy,R*ease,0,6.283);ctx.fill();
 // contracting pull rings (show range + suction)
 for(let i=0;i<4;i++){let ph=((t*.55)+i/4)%1,rr=core+(R*ease-core)*(1-ph),al=Math.sin(ph*Math.PI)*.5*collapse,col=i%2?'110,240,255':'237,92,255';
  ctx.strokeStyle='rgba('+col+','+al+')';ctx.lineWidth=1.5+ph*2.5;ctx.shadowBlur=12;ctx.shadowColor='rgba('+col+',1)';ctx.beginPath();ctx.arc(cx,cy,rr,0,6.283);ctx.stroke()}
 // outer range edge
 ctx.shadowBlur=0;ctx.globalAlpha=.25*collapse;ctx.strokeStyle='#ed5cff';ctx.lineWidth=1.5;ctx.setLineDash([4,10]);ctx.beginPath();ctx.arc(cx,cy,R*ease,t*.3,t*.3+6.283);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
 // inflowing debris streaks
 ctx.lineCap='round';let cols=['#ed5cff','#6ef0ff','#ffd27a','#ffffff'];
 for(let i=0;i<46;i++){let sd=(i*37.17+h.seed)%1,sp=.16+((i*13)%7)/40,ph=((t*sp+sd)%1),r1=core*1.8+(R*.97*ease-core*1.8)*Math.pow(1-ph,1.5),ang=i*2.399+ph*5.5*(1+.4*(1-ph)),a2=ang-.18*(1.4-ph),r2=r1*(1+.04);
  let x1=cx+Math.cos(ang)*r1,y1=cy+Math.sin(ang)*r1*.92,x2=cx+Math.cos(a2)*r2,y2=cy+Math.sin(a2)*r2*.92;ctx.globalAlpha=Math.sin(ph*Math.PI)*.85*collapse;ctx.strokeStyle=cols[i%4];ctx.lineWidth=1+ph*2;ctx.shadowBlur=8;ctx.shadowColor=cols[i%4];ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x1,y1);ctx.stroke()}
 ctx.globalAlpha=1;
 // spiral arms
 ctx.save();ctx.translate(cx,cy);ctx.scale(pulse,pulse);
 for(let arm=0;arm<5;arm++){let base=t*2.2+arm*Math.PI*2/5,hue=arm%3,col=hue==0?'237,92,255':hue==1?'110,240,255':'255,190,90';ctx.strokeStyle='rgba('+col+',.8)';ctx.lineWidth=3;ctx.shadowBlur=16;ctx.shadowColor='rgba('+col+',1)';ctx.beginPath();
  for(let j=0;j<=26;j++){let u=j/26,rr=(core*1.5+u*R*.42*sz),a=base+u*2.6;let x=Math.cos(a)*rr,y=Math.sin(a)*rr;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.globalAlpha=.75*collapse;ctx.stroke()}
 ctx.restore();ctx.globalAlpha=1;
 // tilted accretion disk with doppler-bright side
 ctx.save();ctx.translate(cx,cy);ctx.rotate(-.38);ctx.lineCap='butt';
 let bands=[[1.55,'255,255,230',3],[1.95,'255,214,120',5],[2.4,'255,140,60',6],[2.95,'237,92,255',7],[3.6,'110,200,255',5]];
 for(let b of bands){let rx=core*b[0]*1.05,ry=rx*.34;
  for(let k=0;k<40;k++){let a0=k/40*6.283,a1=(k+1.15)/40*6.283,bright=.5+.5*Math.cos(a0+t*1.6);ctx.strokeStyle='rgba('+b[1]+','+(.18+.8*bright*bright)*collapse+')';ctx.lineWidth=b[2]*(.6+.6*bright);ctx.shadowBlur=14;ctx.shadowColor='rgba('+b[1]+',1)';ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,a0,a1);ctx.stroke()}}
 ctx.restore();
 // photon ring + lensed halo over the top
 ctx.shadowBlur=30;ctx.shadowColor='#ffb84d';ctx.strokeStyle='rgba(255,236,190,'+(.95*collapse)+')';ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(cx,cy,core*1.18*pulse,0,6.283);ctx.stroke();
 ctx.shadowColor='#ed5cff';ctx.strokeStyle='rgba(237,92,255,'+(.7*collapse)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,core*1.5*pulse+Math.sin(t*6)*2,0,6.283);ctx.stroke();
 // event horizon
 ctx.shadowBlur=0;let eg=ctx.createRadialGradient(cx,cy,0,cx,cy,core);eg.addColorStop(0,'#000000');eg.addColorStop(.8,'#020005');eg.addColorStop(1,'#12002a');ctx.fillStyle=eg;ctx.beginPath();ctx.arc(cx,cy,core,0,6.283);ctx.fill();
 // collapse flash
 if(h.life<.25){ctx.globalAlpha=(1-h.life/.25)*.8;ctx.fillStyle='#ffffff';ctx.shadowBlur=40;ctx.shadowColor='#ed5cff';ctx.beginPath();ctx.arc(cx,cy,core*2.2*(1+(1-h.life/.25)),0,6.283);ctx.fill()}
 ctx.restore();
 // gravitational tendrils to pulled enemies
 ctx.save();ctx.lineCap='round';
 for(let e of enemies){if(e.hp<=0)continue;let dx=e.x-cx,dy=e.y-cy,d=Math.hypot(dx,dy);if(d>=R*ease||d<core)continue;let str=1-d/R,segs=14,nx=-dy/d,ny=dx/d;
  for(let pass=0;pass<2;pass++){ctx.beginPath();for(let j=0;j<=segs;j++){let u=j/segs,w=Math.sin(u*Math.PI)*8*str*Math.sin(t*10+u*8+pass*2),x=cx+dx*u+nx*w,y=cy+dy*u+ny*w;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}
   ctx.strokeStyle=pass?'rgba(255,255,255,'+(.35*str*collapse)+')':'rgba(180,90,255,'+(.55*str*collapse)+')';ctx.lineWidth=pass?1:2+str*3;ctx.shadowBlur=14;ctx.shadowColor='#ed5cff';ctx.stroke()}}
 ctx.restore()}

// ================== INFERNO CORE flame trail ==================
function drawFlameTrail(f){
 let a=clamp(f.life/f.max,0,1),age=f.max-f.life,grow=clamp(age/.18,0,1),dying=clamp(a/.3,0,1),sc=grow*(.35+.65*dying),r=f.r,t=elapsed,sd=f.seed||0;
 ctx.save();
 // smoke as it dies out
 if(a<.35){let k=1-a/.35;ctx.globalAlpha=.22*k;ctx.fillStyle='#3b2c2a';ctx.beginPath();ctx.arc(f.x+Math.sin(sd+t)*4,f.y-k*r*1.1,r*(.7+.5*k),0,6.283);ctx.fill();ctx.globalAlpha=1}
 ctx.globalCompositeOperation='lighter';
 // heat glow
 let rg=r*1.8*sc;if(rg>1){let g=ctx.createRadialGradient(f.x,f.y,1,f.x,f.y,rg);g.addColorStop(0,'rgba(255,235,150,'+(.28*dying)+')');g.addColorStop(.4,'rgba(255,110,30,'+(.18*dying)+')');g.addColorStop(1,'rgba(229,27,18,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,rg,0,6.283);ctx.fill()}
 // flame tongues
 for(let i=0;i<4;i++){let ph=sd+i*1.9,sway=Math.sin(t*7+ph)*r*.28,h=r*(1.45+.5*Math.sin(t*11+ph*1.7))*sc*(i==1||i==2?1.15:.8),w=r*(.4-.04*i)*sc,bx=f.x+(i-1.5)*r*.4,by=f.y+r*.3;if(h<2)continue;
  let fg=ctx.createLinearGradient(bx,by,bx+sway,by-h);fg.addColorStop(0,'rgba(255,235,170,.5)');fg.addColorStop(.35,'rgba(255,150,40,.45)');fg.addColorStop(.75,'rgba(230,60,15,.3)');fg.addColorStop(1,'rgba(180,20,10,0)');
  ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(bx-w,by);ctx.quadraticCurveTo(bx-w*.9+sway*.4,by-h*.55,bx+sway,by-h);ctx.quadraticCurveTo(bx+w*.9+sway*.4,by-h*.55,bx+w,by);ctx.quadraticCurveTo(bx,by+w*.8,bx-w,by);ctx.fill()}
 // white-hot core
 ctx.globalAlpha=.3*dying;ctx.fillStyle='rgba(255,245,200,.8)';ctx.beginPath();ctx.ellipse(f.x,f.y+r*.05,r*.28*sc,r*.2*sc*(1+.2*Math.sin(t*14+sd)),0,0,6.283);ctx.fill();
 // rising embers
 for(let i=0;i<3;i++){let ph=((t*.8+sd*.37+i/3)%1),ex=f.x+Math.sin(sd*5+i*2.4+ph*6)*r*.8,ey=f.y-ph*r*2.8;ctx.globalAlpha=(1-ph)*dying;ctx.fillStyle=i%2?'#ffd27a':'#ff7a2b';ctx.beginPath();ctx.arc(ex,ey,1.1+(1-ph)*1.6,0,6.283);ctx.fill()}
 ctx.restore()}
function drawFlameAura(){
 let t=elapsed,r=blue.r;ctx.save();ctx.globalCompositeOperation='lighter';
 let g=ctx.createRadialGradient(blue.x,blue.y,r*.6,blue.x,blue.y,r*2.3);g.addColorStop(0,'rgba(255,200,90,.35)');g.addColorStop(.5,'rgba(255,100,30,.22)');g.addColorStop(1,'rgba(229,27,18,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(blue.x,blue.y,r*2.3,0,6.283);ctx.fill();
 for(let i=0;i<8;i++){let a=t*2.2+i*Math.PI/4,bx=blue.x+Math.cos(a)*(r+2),by=blue.y+Math.sin(a)*(r+2),len=r*(.9+.35*Math.sin(t*12+i*1.7)),w=r*.26,tx=bx+Math.cos(a)*len,ty=by+Math.sin(a)*len,pa=a+Math.PI/2,sw=Math.sin(t*9+i)*w*.6;
  let fg=ctx.createLinearGradient(bx,by,tx,ty);fg.addColorStop(0,'rgba(255,240,170,.85)');fg.addColorStop(.5,'rgba(255,120,35,.6)');fg.addColorStop(1,'rgba(200,30,10,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(bx+Math.cos(pa)*w,by+Math.sin(pa)*w);ctx.quadraticCurveTo(bx+Math.cos(a)*len*.6+Math.cos(pa)*sw,by+Math.sin(a)*len*.6+Math.sin(pa)*sw,tx,ty);ctx.quadraticCurveTo(bx+Math.cos(a)*len*.6+Math.cos(pa)*sw,by+Math.sin(a)*len*.6+Math.sin(pa)*sw,bx-Math.cos(pa)*w,by-Math.sin(pa)*w);ctx.closePath();ctx.fill()}
 ctx.restore()}

// ================== TOXIC MIRAGE poison status ==================
function drawPoison(e,pz){
 if(pz&&pz.insect){drawWisteriaPoison(e,pz);return}
 let t=elapsed,r=e.r,fade=clamp(pz.life/.5,0,1),pulse=clamp((pz.pulse||0)/.3,0,1);
 ctx.save();ctx.globalAlpha=fade;
 // sickly tint
 let g=ctx.createRadialGradient(e.x,e.y,r*.2,e.x,e.y,r+8);g.addColorStop(0,'rgba(120,255,40,'+(.12+.25*pulse)+')');g.addColorStop(1,'rgba(60,200,0,'+(.42+.3*pulse)+')');ctx.fillStyle=g;ctx.beginPath();ctx.arc(e.x,e.y,r+8,0,6.283);ctx.fill();
 // infected veins
 ctx.strokeStyle='rgba(30,120,0,'+(.55+.4*pulse)+')';ctx.lineWidth=1.8;ctx.lineCap='round';ctx.beginPath();
 for(let i=0;i<6;i++){let a=i*Math.PI/3+(e.x*.013)%1;let x=e.x,y=e.y;ctx.moveTo(x,y);for(let j=1;j<=4;j++){let rr=r*j/4,aa=a+Math.sin(i*3.7+j*1.9)*.35;ctx.lineTo(e.x+Math.cos(aa)*rr,e.y+Math.sin(aa)*rr)}}ctx.stroke();
 // fumes
 ctx.strokeStyle='rgba(199,255,53,.55)';ctx.lineWidth=2.2;ctx.shadowBlur=10;ctx.shadowColor='#55c900';
 for(let i=0;i<3;i++){let ph=(t*.9+i/3)%1,bx=e.x+(i-1)*r*.55;ctx.globalAlpha=fade*(1-ph)*.8;ctx.beginPath();for(let j=0;j<=10;j++){let u=j/10,yy=e.y-r*.7-ph*34-u*18,xx=bx+Math.sin(u*6+t*5+i*2)*4*(1+u);j?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.stroke()}
 ctx.globalAlpha=fade;ctx.shadowBlur=0;
 // bubbles on the surface
 for(let i=0;i<5;i++){let ph=(t*.7+i*.21)%1,bx=e.x+Math.cos(i*2.4+t*.4)*r*.7,by=e.y+Math.sin(i*2.4+t*.4)*r*.5-ph*r*.8;ctx.globalAlpha=fade*Math.sin(ph*Math.PI);ctx.strokeStyle='#edff9e';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(bx,by,2+ph*3,0,6.283);ctx.stroke()}
 ctx.globalAlpha=fade;
 // orbiting poison drops
 ctx.fillStyle='#9dff26';ctx.shadowBlur=10;ctx.shadowColor='#c7ff35';
 for(let i=0;i<3;i++){let a=-t*2.2+i*Math.PI*2/3,rr=r+16,dx=e.x+Math.cos(a)*rr,dy=e.y+Math.sin(a)*rr;ctx.save();ctx.translate(dx,dy);ctx.rotate(a+Math.PI);ctx.beginPath();ctx.moveTo(6,0);ctx.quadraticCurveTo(0,-4,-3,0);ctx.quadraticCurveTo(0,4,6,0);ctx.fill();ctx.restore()}
 // remaining poison time
 ctx.shadowBlur=12;ctx.strokeStyle='#c7ff35';ctx.lineWidth=2.5;ctx.lineCap='round';ctx.beginPath();ctx.arc(e.x,e.y,r+9,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(pz.life/3,0,1));ctx.stroke();
 // drips
 ctx.fillStyle='#9dff26';for(let i=0;i<3;i++){let ph=(t*.8+i*.33)%1,dx=e.x+(i-1)*r*.5,dy=e.y+r*.6+ph*18;ctx.globalAlpha=fade*(1-ph);ctx.beginPath();ctx.ellipse(dx,dy,2,3+ph*2,0,0,6.283);ctx.fill()}
 ctx.restore()}
function drawWisteriaPoison(e,pz){
 let t=elapsed,r=e.r,fade=clamp(pz.life/.5,0,1),pulse=clamp((pz.pulse||0)/.3,0,1);
 ctx.save();ctx.globalAlpha=fade;
 // violet aura
 let g=ctx.createRadialGradient(e.x,e.y,r*.2,e.x,e.y,r+14);
 g.addColorStop(0,'rgba(192,132,252,'+(.12+.22*pulse)+')');
 g.addColorStop(.62,'rgba(124,58,237,'+(.16+.2*pulse)+')');
 g.addColorStop(1,'rgba(76,29,149,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(e.x,e.y,r+14,0,TAU);ctx.fill();
 // infected violet veins
 ctx.strokeStyle='rgba(124,58,237,'+(.5+.35*pulse)+')';ctx.lineWidth=1.8;ctx.lineCap='round';ctx.beginPath();
 for(let i=0;i<6;i++){let a=i*Math.PI/3+(e.x*.013)%1;ctx.moveTo(e.x,e.y);for(let j=1;j<=4;j++){let rr=r*j/4,aa=a+Math.sin(i*3.7+j*1.9)*.35;ctx.lineTo(e.x+Math.cos(aa)*rr,e.y+Math.sin(aa)*rr)}}ctx.stroke();
 // rising purple mist
 ctx.shadowBlur=14;ctx.shadowColor='#7c3aed';
 for(let i=0;i<4;i++){
  let ph=(t*.55+i/4)%1,bx=e.x+Math.sin(t*.8+i*2.1)*r*.75;
  ctx.globalAlpha=fade*(1-ph)*.45;ctx.strokeStyle=i%2?'#c084fc':'#a78bfa';ctx.lineWidth=3.4;ctx.beginPath();
  for(let j=0;j<=10;j++){let u=j/10,yy=e.y-r*.2-ph*r*1.5-u*r*.15,xx=bx+Math.sin(u*6+t*4+i*2)*6*(1+u);j?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}
  ctx.stroke();
 }
 ctx.globalAlpha=fade;ctx.shadowBlur=0;
 // drifting vapor
 for(let i=0;i<5;i++){
  let ph=(t*.5+i*.19)%1,bx=e.x+Math.cos(i*2.4+t*.35)*r*.72,by=e.y+Math.sin(i*2.1+t*.45)*r*.4-ph*r*1.25;
  ctx.globalAlpha=fade*(1-ph)*.3;ctx.fillStyle='#c084fc';ctx.beginPath();ctx.arc(bx,by,2.6+ph*5,0,TAU);ctx.fill();
 }
 ctx.globalAlpha=fade;
 // orbiting butterflies
 for(let i=0;i<3;i++){let a=-t*1.6+i*TAU/3,rr=r+16,dx=e.x+Math.cos(a)*rr,dy=e.y+Math.sin(a)*rr;drawButterfly(dx,dy,3.2,a+Math.PI/2,t*11+i*2,.8,'#d8b4fe','#f4eaff')}
 // remaining poison time
 ctx.shadowBlur=12;ctx.shadowColor='#7c3aed';ctx.strokeStyle='#c084fc';ctx.lineWidth=2.5;ctx.lineCap='round';ctx.beginPath();ctx.arc(e.x,e.y,r+9,-Math.PI/2,-Math.PI/2+TAU*clamp(pz.life/3,0,1));ctx.stroke();
 ctx.restore();
}

// ================== THUNDERSTRIKE effects ==================
function bolt(x1,y1,x2,y2,segs,amp,seed){
 let pts=[{x:x1,y:y1}],dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 for(let i=1;i<segs;i++){let u=i/segs,r=Math.sin(seed*12.9898+i*78.233)*43758.5453;r-=Math.floor(r);let o=((r-.5)*2*amp)*(.35+.65*Math.sin(u*Math.PI));pts.push({x:x1+dx*u+nx*o,y:y1+dy*u+ny*o})}
 pts.push({x:x2,y:y2});return pts}
function strokePts(pts){ctx.beginPath();for(let i=0;i<pts.length;i++)i?ctx.lineTo(pts[i].x,pts[i].y):ctx.moveTo(pts[i].x,pts[i].y);ctx.stroke()}
function zap(x1,y1,x2,y2,segs,amp,seed,w,al){
 let pts=bolt(x1,y1,x2,y2,segs,amp,seed);ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor='#ffe45c';ctx.shadowBlur=22;
 ctx.globalAlpha=al*.4;ctx.strokeStyle='#806bff';ctx.lineWidth=w*3.2;strokePts(pts);
 ctx.globalAlpha=al;ctx.strokeStyle='#ffe45c';ctx.lineWidth=w*1.7;strokePts(pts);
 ctx.shadowBlur=0;ctx.strokeStyle='#ffffff';ctx.lineWidth=w*.65;strokePts(pts);return pts}
function jagRing(cx,cy,R,t,amp){ctx.beginPath();for(let i=0;i<=56;i++){let a=i/56*TAU,w=1+amp*Math.sin(i*5+t*40)*Math.cos(i*3-t*23),x=cx+Math.cos(a)*R*w,y=cy+Math.sin(a)*R*w;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.stroke()}
function drawLightning(l){
 let age=l.max-l.life,t=elapsed,fl=Math.floor(t*28),sd=l.seed||0;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 if(l.kind==='zap'){zap(l.x,l.y,l.tx,l.ty,6,20,sd+fl*.37,1.7,clamp(l.life/l.max,0,1));ctx.restore();return}
 if(l.kind==='nova'){
  let k=clamp(age/l.max,0,1),a=1-k;
  if(age<.1){ctx.globalAlpha=(1-age/.1)*.42*flashMul();ctx.fillStyle='#fffbd0';ctx.fillRect(0,0,W,H)}
  let g=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,l.radius*.8);g.addColorStop(0,'rgba(255,250,200,'+(.55*a)+')');g.addColorStop(1,'rgba(128,107,255,0)');ctx.globalAlpha=1;ctx.fillStyle=g;ctx.beginPath();ctx.arc(l.x,l.y,l.radius*.8,0,TAU);ctx.fill();
  for(let i=0;i<10;i++){let ang=i/10*TAU+sd,len=l.radius*(.55+.45*((i*7)%5)/4)*Math.min(1,k*5);zap(l.x,l.y,l.x+Math.cos(ang)*len,l.y+Math.sin(ang)*len,6,16,sd+i*3.1+fl*.21,2.2,a)}
  ctx.globalAlpha=a;ctx.strokeStyle='#ffe45c';ctx.lineWidth=3.5;ctx.shadowBlur=20;ctx.shadowColor='#806bff';jagRing(l.x,l.y,l.radius*(1-Math.pow(1-k,3)),t,.05);
  ctx.restore();return}
 // sky strike
 let R=l.radius,bk=clamp(age/.55,0,1),k2=clamp(age/.42,0,1),ea=1-Math.pow(1-k2,3),sx=l.x+Math.sin(sd)*70,top=40;
 // scorch mark + glowing cracks left on the ground
 let sc=clamp(l.life/l.max,0,1);ctx.save();ctx.translate(l.x,l.y);ctx.scale(1,.62);let sg=ctx.createRadialGradient(0,0,2,0,0,R*.55);sg.addColorStop(0,'rgba(8,4,18,'+(.6*sc)+')');sg.addColorStop(1,'rgba(8,4,18,0)');ctx.fillStyle=sg;ctx.beginPath();ctx.arc(0,0,R*.55,0,TAU);ctx.fill();ctx.restore();
 if(age<1.4){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(1-age/1.4)*.7;ctx.strokeStyle='#ffe45c';ctx.lineWidth=2;ctx.shadowBlur=12;ctx.shadowColor='#ffe45c';for(let i=0;i<7;i++){let a0=sd+i*TAU/7;strokePts(bolt(l.x,l.y,l.x+Math.cos(a0)*R*.7,l.y+Math.sin(a0)*R*.7*.8,5,10,sd+i*5.3))}ctx.globalCompositeOperation='source-over'}
 ctx.shadowBlur=0;
 if(age<.55){
  let a=1-bk,fk=(.7+.3*Math.sin(fl*2.9+sd));
  if(age<.14){ctx.globalAlpha=(1-age/.14)*.55;ctx.fillStyle='#fffbd0';ctx.fillRect(0,0,W,H)}
  ctx.globalAlpha=a*.7;let sky=ctx.createRadialGradient(sx,0,0,sx,0,200);sky.addColorStop(0,'rgba(255,245,170,.85)');sky.addColorStop(1,'rgba(128,107,255,0)');ctx.fillStyle=sky;ctx.beginPath();ctx.arc(sx,0,200,0,TAU);ctx.fill();
  let pts=zap(sx,top,l.x,l.y,13,46,sd+fl*.13,5,a*fk);zap(sx,top,l.x,l.y,13,38,sd*1.7+fl*.19,2.6,a*fk);
  for(let i=0;i<5;i++){let b=pts[2+i*2];if(!b)continue;let dir=(i%2?1:-1),len=70+((i*37)%60);zap(b.x,b.y,b.x+dir*len*.8,b.y+len*.7,5,16,sd+i*4.1+fl*.2,2,a*fk)}
  // white-hot core at the impact
  ctx.globalAlpha=a;ctx.fillStyle='#ffffff';ctx.shadowBlur=40;ctx.shadowColor='#ffe45c';ctx.beginPath();ctx.arc(l.x,l.y,14+(1-a)*18,0,TAU);ctx.fill();ctx.shadowBlur=0}
 // expanding electric dome + ground arcs (shows the damage radius)
 if(k2<1){
  ctx.globalAlpha=(1-k2)*.4;let dg=ctx.createRadialGradient(l.x,l.y,R*.1,l.x,l.y,R*ea);dg.addColorStop(0,'rgba(255,250,200,.7)');dg.addColorStop(.7,'rgba(255,228,92,.25)');dg.addColorStop(1,'rgba(128,107,255,.0)');ctx.fillStyle=dg;ctx.beginPath();ctx.arc(l.x,l.y,R*ea,0,TAU);ctx.fill();
  ctx.globalAlpha=1-k2;ctx.strokeStyle='#fff6a8';ctx.lineWidth=4;ctx.shadowBlur=22;ctx.shadowColor='#806bff';jagRing(l.x,l.y,R*ea,t,.06);ctx.strokeStyle='#806bff';ctx.lineWidth=2;jagRing(l.x,l.y,R*ea*.72,t+1,.08);
  for(let i=0;i<8;i++){let a0=sd+i*TAU/8,len=R*.95*ea;zap(l.x,l.y,l.x+Math.cos(a0)*len,l.y+Math.sin(a0)*len*.8,6,12,sd+i*2.7+fl*.3,1.8,1-k2)}}
 ctx.restore()}
function drawShock(e){
 let k=clamp(e.shock/.45,0,1),t=elapsed,fl=Math.floor(t*30),r=e.r;
 ctx.save();ctx.globalAlpha=k;
 if(fl%3===0){ctx.fillStyle='rgba(255,255,220,.38)';ctx.beginPath();ctx.arc(e.x,e.y,r+3,0,TAU);ctx.fill()}
 for(let i=0;i<5;i++){let a0=(fl*1.7+i*1.26+e.x*.01)%TAU,a1=a0+.6+((fl+i)%3)*.3;zap(e.x+Math.cos(a0)*r,e.y+Math.sin(a0)*r,e.x+Math.cos(a1)*(r+14),e.y+Math.sin(a1)*(r+14),4,7,fl*.31+i*2.9,1.5,k)}
 ctx.restore()}
function thunderFx(dt){
 let boost=skinAbilityDuration>0,sp=Math.hypot(blue.vx,blue.vy);
 if(boost){
  if(Math.random()<dt*45)particles.push({x:blue.x+(Math.random()-.5)*blue.r*2,y:blue.y+(Math.random()-.5)*blue.r*2,vx:(Math.random()-.5)*5-blue.vx*.3,vy:(Math.random()-.5)*5-blue.vy*.3,life:.35,max:.35,size:2+Math.random()*2,color:Math.random()<.5?'#ffe45c':'#ffffff',shape:'spark'});
  if(Math.random()<dt*14){let a=Math.random()*TAU,d=70+Math.random()*70;lightningStrikes.push({kind:'zap',x:blue.x,y:blue.y,tx:blue.x+Math.cos(a)*d,ty:blue.y+Math.sin(a)*d,life:.16,max:.16,seed:Math.random()*100})}
  if(sp>2.5&&Math.random()<dt*34)particles.push({x:blue.x,y:blue.y,vx:-blue.vx*.5,vy:-blue.vy*.5,life:.4,max:.4,size:3+Math.random()*2,color:'#806bff',shape:'ray'})}
 if(blue.tfPrev>0&&!boost){ring(blue.x,blue.y,'#ffe45c',150,'void');ring(blue.x,blue.y,'#806bff',110,'void');burst(blue.x,blue.y,'#ffe45c',26,8,'spark');lightningStrikes.push({kind:'nova',x:blue.x,y:blue.y,life:.4,max:.4,radius:110,seed:Math.random()*100})}
 blue.tfPrev=skinAbilityDuration}
function drawThunderAura(){
 let t=elapsed,fl=Math.floor(t*24),boost=skinAbilityDuration>0,r=blue.r,cx=blue.x,cy=blue.y;
 ctx.save();ctx.globalCompositeOperation='lighter';
 // Call of Thunder charge ring: fills up as the next strike approaches
 let ch=clamp(1-thunderTimer/10,0,1);ctx.globalAlpha=.3+.5*(thunderTimer<1.5?Math.abs(Math.sin(t*20)):0);ctx.strokeStyle='#ffe45c';ctx.lineWidth=2;ctx.shadowBlur=10;ctx.shadowColor='#806bff';ctx.beginPath();ctx.arc(cx,cy,r+27,-Math.PI/2,-Math.PI/2+TAU*ch);ctx.stroke();
 // crackling arcs on the ball
 let n=boost?5:1;
 for(let i=0;i<n;i++){if(!boost&&(fl+i*5)%7!==0)continue;let a0=(fl*2.3+i*TAU/n)%TAU,a1=a0+.5+((fl+i)%3)*.25,r0=r+2,r1=r+14+(boost?8:0);zap(cx+Math.cos(a0)*r0,cy+Math.sin(a0)*r0,cx+Math.cos(a1)*r1,cy+Math.sin(a1)*r1,4,6,fl*.37+i*1.9,1.3,boost?1:.7)}
 if(boost){
  let g=ctx.createRadialGradient(cx,cy,r*.5,cx,cy,r*2.6);g.addColorStop(0,'rgba(255,240,120,.4)');g.addColorStop(.5,'rgba(128,107,255,.22)');g.addColorStop(1,'rgba(128,107,255,0)');ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r*2.6,0,TAU);ctx.fill();
  ctx.globalAlpha=.9;ctx.strokeStyle='#fff6a8';ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor='#ffe45c';jagRing(cx,cy,r+10,t,.07);
  let tr=blue.trail;if(tr&&tr.length>2){ctx.lineCap='round';for(let i=1;i<tr.length;i++){let a=i/tr.length,j=Math.sin(fl*3+i*2.1)*7*a,p0=tr[i-1],p1=tr[i];ctx.globalAlpha=.65*a;ctx.strokeStyle='#ffe45c';ctx.lineWidth=2+5*a;ctx.beginPath();ctx.moveTo(p0.x+j,p0.y-j);ctx.lineTo(p1.x-j,p1.y+j);ctx.stroke();ctx.globalAlpha=.8*a;ctx.strokeStyle='#ffffff';ctx.lineWidth=1+2*a;ctx.stroke()}}}
 ctx.restore()}
function render(){ctx.setTransform(RS,0,0,RS,0,0);ctx.save();if(shake>0&&accShake){let s=shake*Q.shake;ctx.translate((Math.random()-.5)*s,(Math.random()-.5)*s)}ctx.scale(CW/W,CH/H);drawArena();drawShadowDomainBg();drawGraveDomainBg();if(state!=='menu'&&state!=='stages'){drawBall(blue,true);{let bpz=poisoned.find(q=>q.target===blue);if(bpz)drawPoison(blue,bpz)}for(let e of enemies)if(e.hp>0){drawBall(e,false);if(e.type)drawFoe(e);{let pz=poisoned.find(q=>q.target===e);if(pz)drawPoison(e,pz)}if(e.shock>0)drawShock(e);if(e.toxSlow>0)drawToxSlow(e);if(e.ice&&e.frozen>0)drawIce(e)}for(let e of enemies)if(e.hp>0)drawEnemyTag(e);drawReadyNotes()}drawGraveDomainFront();for(let r of rings){let a=clamp(r.life/.38,0,1);ctx.save();ctx.globalAlpha=a;ctx.strokeStyle=r.color;ctx.lineWidth=r.style==='solar'?2.5:3;ctx.shadowBlur=18;ctx.shadowColor=r.color;ctx.beginPath();if(r.style==='solar'){for(let i=0;i<16;i++){let ang=i*Math.PI/8,inner=r.r*.72,outer=r.r*(i%2?1:.88);ctx.moveTo(r.x+Math.cos(ang)*inner,r.y+Math.sin(ang)*inner);ctx.lineTo(r.x+Math.cos(ang)*outer,r.y+Math.sin(ang)*outer)}}else if(r.style==='void'){ctx.arc(r.x,r.y,r.r,elapsed*2,elapsed*2+Math.PI*1.55)}else if(r.style==='leaf'){ctx.ellipse(r.x,r.y,r.r,r.r*.58,elapsed,0,Math.PI*2)}else if(r.style==='prism'){for(let i=0;i<6;i++){let ang=i*Math.PI/3;let xx=r.x+Math.cos(ang)*r.r,yy=r.y+Math.sin(ang)*r.r;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.closePath()}else{ctx.arc(r.x,r.y,r.r,0,Math.PI*2)}ctx.stroke();ctx.restore()}ctx.globalAlpha=1;
if(Q.lite){for(let p of particles){let s=p.shape==='mist'?0:p.size+1;if(!s)continue;ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x-s/2,p.y-s/2,s,s)}}else if(Q.mid){midParticles()}else for(let p of particles){let a=clamp(p.life/p.max,0,1);ctx.save();ctx.globalAlpha=a;ctx.fillStyle=p.color;ctx.strokeStyle=p.color;ctx.shadowBlur=Q.pglow?10:0;ctx.shadowColor=p.color;ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));if(p.shape==='shard'||p.shape==='leaf'){ctx.beginPath();ctx.moveTo(p.size*2,0);ctx.lineTo(-p.size,-p.size);ctx.lineTo(-p.size*1.5,p.size);ctx.closePath();ctx.fill()}else if(p.shape==='flare'||p.shape==='ray'){ctx.lineWidth=p.shape==='ray'?2:1.5;ctx.beginPath();ctx.moveTo(-p.size,0);ctx.lineTo(p.size*2,0);ctx.stroke()}else if(p.shape==='void'){ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,p.size*1.5,0,Math.PI*1.5);ctx.stroke()}else if(p.shape==='spark'){ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-p.size,0);ctx.lineTo(p.size,0);ctx.moveTo(0,-p.size);ctx.lineTo(0,p.size);ctx.stroke()}else if(p.shape==='snow'){ctx.rotate(elapsed*3+p.size);ctx.lineWidth=1.3;ctx.beginPath();for(let i=0;i<3;i++){let q=i*Math.PI/3;ctx.moveTo(Math.cos(q)*p.size*1.6,Math.sin(q)*p.size*1.6);ctx.lineTo(-Math.cos(q)*p.size*1.6,-Math.sin(q)*p.size*1.6)}ctx.stroke()}else if(p.shape==='mist'){ctx.globalAlpha=a*.28;ctx.beginPath();ctx.arc(0,0,p.size*3,0,6.283);ctx.fill()}else{ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size)}ctx.restore()}ctx.shadowBlur=0;ctx.globalAlpha=1;
for(let h of blackholes)drawBlackhole(h);for(let c of toxicClouds)drawToxicCloud(c);drawSkinImpacts();drawWeaponFlashes();drawSkinAbilityEffects();drawWeaponEffects();if(state!=='menu'&&state!=='stages')drawEnemyAttacks();for(let t of texts){ctx.globalAlpha=clamp(t.life,0,1);ctx.font='bold 17px Segoe UI';ctx.textAlign='center';ctx.fillStyle=t.color;ctx.shadowBlur=15;ctx.shadowColor=t.color;ctx.fillText(t.text,t.x,t.y)}ctx.shadowBlur=0;ctx.globalAlpha=1;if(gameMode==='campaign'&&stage===10&&state==='playing')drawBossIntro();ctx.restore()}
let frameDebt=0,lastRenderAt=0;
function loop(ts){frameDebt+=Math.min((ts-last)/1000||0,.1);last=ts;let n=0;while(frameDebt>=1/60-.002&&n<4){tick(1/60);frameDebt-=1/60;n++}if(n===4)frameDebt=0;let ef=fpsSetting>0?fpsSetting:999;if(Q.fpsCap)ef=Math.min(ef,Q.fpsCap);let interval=ef<999?1000/ef:0;if(n&&(!interval||ts-lastRenderAt>=interval-1)){render();lastRenderAt=ts}requestAnimationFrame(loop)}
function tick(dt){if(state==='playing')update(dt);else if(state==='menu'||state==='paused'||state==='over'){if(state==='over'&&meteorImpact&&meteorImpact.done){elapsed+=dt;meteorImpact.life-=dt;if(meteorImpact.life<=0)meteorImpact=null}particles.forEach(p=>{p.x+=p.vx*.25;p.y+=p.vy*.25;p.life-=dt*.5});particles=particles.filter(p=>p.life>0);rings.forEach(r=>{r.r+=1;r.life-=dt});rings=rings.filter(r=>r.life>0)}}
requestAnimationFrame(loop);
window.addEventListener('pointerdown',()=>{initAudio();if(musicTrack==='off'&&state==='menu')setMusic('menu')},{once:true});
window.addEventListener('keydown',e=>{let k=e.key.length===1?e.key.toLowerCase():e.key;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();keys[k]=true;if(trial2CardPending && (k==='1'||k==='2'||k==='3')){let idx=+k-1;if(trial2Cards[idx]){trial2Cards[idx].apply();waveCardAfterPick();}return}if(shadowSystemOpen){if(k==='m'||k==='Escape'){hideShadowSystem();return}if(k==='1'||k==='2'||k==='3'||k==='4'){let btn=document.querySelector('[data-sys="'+k+'"]');if(btn)btn.click();return}return}if(k==='Escape'){if($('resetConfirm').style.display==='flex')menu();else if(state==='playing')pause();else if(state==='paused')resume()}if(k===' '&&state==='playing'&&equippedWeapon==='basic'&&equippedSkin!=='projection'){let x=(keys['ArrowRight']||keys.d?1:0)-(keys['ArrowLeft']||keys.a?1:0),y=(keys['ArrowDown']||keys.s?1:0)-(keys['ArrowUp']||keys.w?1:0);if(!x&&!y){x=blue.vx;y=blue.vy;if(Math.hypot(x,y)<.5){let t=nearestEnemy();if(t){x=t.x-blue.x;y=t.y-blue.y}}}dash(blue,{x,y})}if(k==='j'){if(equippedSkin==='projection')startFrameEscape();else firePrimary()}if(k==='k'){if(equippedSkin==='projection')startAcceleration();else useSkill()}if(k==='q')useSkinAbility();if(k==='m'&&!shadowSystemOpen)showShadowSystem();});
window.addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false});
$('devCodeBtn').onclick=()=>{initAudio();setMusic('menu'); $('devCodeResult').textContent='Enter a code above to redeem its reward.';$('devCodeResult').style.color='';$('devPassword').value='';show('devcode');$('devPassword').focus()};$('devSubmit').onclick=submitDeveloperCode;$('devPassword').addEventListener('keydown',e=>{if(e.key==='Enter')submitDeveloperCode()});$('devBack').onclick=menu;
$('startBtn').onclick=()=>{initAudio();openPlay();setMusic('menu')};$('skinsBtn').onclick=()=>{initAudio();setMusic('menu');openSkins()};$('pullSkinBtn').onclick=pullSkin;$('pull10Btn').onclick=pullSkin10;$('pullAgainBtn').onclick=repeatLastPull;$('skinsBack').onclick=menu;$('weaponsBtn').onclick=()=>{initAudio();setMusic('menu');openWeapons()};$('weaponsBack').onclick=menu;$('stageBack').onclick=()=>show('playmode');$('pauseBtn').onclick=pause;$('resumeBtn').onclick=resume;$('pauseOptionsBtn').onclick=()=>openOptions(true);$('restartBtn').onclick=()=>{if(stage===0)startTraining();else start()};$('menuBtn').onclick=menu;$('againBtn').onclick=()=>{gameMode='campaign';openPlay()};$('resultMenuBtn').onclick=menu;
$('optionsBtn').onclick=()=>openOptions(false);$('backOptions').onclick=()=>{if(optionsReturnToPause){show('pause');stopMusic()}else{show('menu');setMusic('menu')}optionsReturnToPause=false};$('fx').value=fx;$('fps').value=String(fpsSetting);$('fx').onchange=e=>{fx=e.target.value;localStorage.setItem('neonOrbitFX',fx);applyQuality()};$('fps').onchange=e=>{fpsSetting=Number(e.target.value);localStorage.setItem('neonOrbitFPS',String(fpsSetting))};$('musicVolume').value=musicVolume;$('musicMute').checked=musicMuted;$('musicVolume').oninput=e=>{musicVolume=Number(e.target.value);localStorage.setItem('neonOrbitMusicVolume',String(musicVolume));applyMusicSettings()};$('musicMute').onchange=e=>{musicMuted=e.target.checked;localStorage.setItem('neonOrbitMusicMuted',String(musicMuted));applyMusicSettings()};
$('sfxMute').onchange=e=>{sfxMuted=e.target.checked;applySfxSettings();sfx('click')};$('sfxVolume').oninput=e=>{sfxVolume=Number(e.target.value);applySfxSettings()};$('sfxVolume').onchange=e=>{sfx('click')};
$('accShake').onchange=e=>{accShake=e.target.checked;saveAccessibility()};$('accFlash').onchange=e=>{accFlash=e.target.checked;saveAccessibility()};
$('sfxMute').checked=sfxMuted;$('sfxVolume').value=sfxVolume;$('accShake').checked=accShake;$('accFlash').checked=accFlash;
$('resetBtn').onclick=()=>{initAudio();setMusic('menu');show('resetConfirm');$('resetCancelBtn').focus()};
$('exitBtn').onclick=()=>{
  // stop everything
  try{stopMusic();if(audioCtx&&audioCtx.suspend)audioCtx.suspend();}catch(e){}
  // prefer an app-provided hook if present
  if(typeof window.neonExit==='function'){window.neonExit();return}
  // actually close the tab; fall back for blocked popups
  try{window.close()}catch(e){}
  try{window.open('','_self');window.close()}catch(e){}
  setTimeout(()=>{if(!window.closed){document.body.innerHTML='<div style="position:fixed;inset:0;background:#050914;color:#9fefff;display:flex;align-items:center;justify-content:center;font:900 24px Segoe UI;letter-spacing:.2em;text-align:center;padding:20px">NEON ORBIT CLOSED<br><small style="font-size:12px;color:#8ea9c7">You can close this tab.</small></div>'}},150)
};$('resetCancelBtn').onclick=menu;$('resetYesBtn').onclick=resetProgress;$('resetEverythingBtn').onclick=resetEverything;
/* ===== STAGE 10 BOSS · MASTER SWORDMAN ===== */
const M_REACH=250,M_ARC=1.4,M_LEN=196;
// Blade angle relative to the boss's aim: rests at the side, raises on wind-up, sweeps across on a slash.
function masterOff(e){let a=e.attack,k=a?1-clamp(a.t/a.wind,0,1):0;if(e.swing>0)return -1.45+2.9*(e.swing/.38);if(a){if(a.phase==='lunge')return 0;if(a.kind==='rush')return 1.1*(1-k);return 1.1+1.0*k}return 1.1+.05*Math.sin(elapsed*2)}
function masterTip(e,len){let a=e.aim+masterOff(e);return{x:e.x+Math.cos(a)*(e.r+30+len),y:e.y+Math.sin(a)*(e.r+30+len)}}
// Laser Sword wide-arc slash · 16 damage
function masterSlash(e){sfx('enemy');let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),off=Math.atan2(Math.sin(ang-e.aim),Math.cos(ang-e.aim));
 enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:M_REACH-26,arc:M_ARC,life:.4,max:.4,big:true,master:true,void:!!e.voidBall});e.swing=.38;
 burst(e.x+Math.cos(e.aim)*(e.r+60),e.y+Math.sin(e.aim)*(e.r+60),'#ff8fa6',30,9,'spark');ring(e.x,e.y,'#ff4d75',M_REACH,'plain');shake=Math.max(shake,14);
 if(d<=M_REACH+T.r&&Math.abs(off)<=M_ARC){if(T===blue&&equippedSkin==='chrono'&&chronoBarrier>0){barrierBlock(Math.atan2(-dy,-dx));return}hostileHit(T,16,T.x,T.y,'LASER SWORD','#ff4d75')}}
// Laser Sword skill · energy wave · 14 damage
function fireMasterWave(e){sfx('enemy');let a=e.aim,x=e.x+Math.cos(a)*(e.r+34),y=e.y+Math.sin(a)*(e.r+34);
 enemyShots.push({src:e,x,y,vx:Math.cos(a)*11.5,vy:Math.sin(a)*11.5,life:3.4,r:36,damage:14,label:'LASER WAVE',wave:true,ang:a,void:!!e.voidBall});
 e.swing=.38;ring(x,y,'#ff4d75',100,'plain');burst(x,y,e.voidBall?'#b59cff':'#ff8fa6',20,8,'spark');shake=Math.max(shake,9);texts.push({x:e.x,y:e.y-e.r-84,text:'LASER WAVE',color:e.voidBall?'#cbb8ff':'#ffb3c2',life:.8})}
function updateMaster(e,dt){
 let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1,ang=Math.atan2(dy,dx),a=e.attack;
 e.rushGrace=Math.max(0,(e.rushGrace||0)-dt);
 e.amb=(e.amb||0)-dt;if(e.amb<=0){e.amb=fx==='low'?.14:fx==='medium'?.085:.05;let q=Math.random()*TAU,rr=e.r*(.4+Math.random()*.6);
  particles.push({x:e.x+Math.cos(q)*rr,y:e.y+Math.sin(q)*rr,vx:(Math.random()-.5)*.8,vy:-.7-Math.random()*1.1,life:.9,max:.9,size:1.6+Math.random()*2.4,color:Math.random()<.5?'#ff4d75':'#ffd0da',shape:'spark'});
  let tp=masterTip(e,M_LEN*(.35+Math.random()*.65));particles.push({x:tp.x,y:tp.y,vx:(Math.random()-.5)*1.5,vy:(Math.random()-.5)*1.5,life:.4,max:.4,size:1.5+Math.random()*2,color:Math.random()<.5?'#ff8fa6':'#ffffff',shape:'flare'})}
 const track=rate=>{let df=Math.atan2(Math.sin(ang-e.aim),Math.cos(ang-e.aim));e.aim+=df*Math.min(1,dt*rate)};
 if(!a){track(3.2);
  if(e.rushCd<=0&&d>=170){e.attack={kind:'rush',phase:'windup',t:.75,wind:.75};e.rushCd=12;e.attackCd=Math.max(e.attackCd,1.4);texts.push({x:e.x,y:e.y-e.r-84,text:'SWORD DASH!',color:'#ffb3c2',life:.9});shake=Math.max(shake,6);ring(e.x,e.y,'#ff4d75',e.r+80,'plain')}
  else if(e.attackCd<=0&&d<=M_REACH-10){e.attack={kind:'slash',phase:'windup',t:.58,wind:.58};e.attackCd=2.8}
  else if(e.specialCd<=0&&d>=150&&(e.attackCd>0||d>M_REACH+20)){e.attack={kind:'wave',phase:'windup',t:.55,wind:.55};e.specialCd=7;e.attackCd=Math.max(e.attackCd,1)}
  return}
 if(a.phase==='lunge'){
  a.life=(a.life||0)+dt;e.rushGrace=Math.max(e.rushGrace,.15);
  if(Math.random()<.9)particles.push({x:e.x-a.dx*e.r*.6+(Math.random()-.5)*e.r,y:e.y-a.dy*e.r*.6+(Math.random()-.5)*e.r,vx:-a.dx*2,vy:-a.dy*2,life:.4,max:.4,size:2+Math.random()*3,color:Math.random()<.5?'#ff4d75':'#ffffff',shape:'flare'});
  let wl=e.r+36,wall=(a.dx<0&&e.x<=wl)||(a.dx>0&&e.x>=W-wl)||(a.dy<0&&e.y<=wl)||(a.dy>0&&e.y>=H-wl);
  if(!a.hit&&d<=e.r+T.r+8){a.hit=true;
   if(T===blue&&equippedSkin==='chrono'&&chronoBarrier>0)barrierBlock(Math.atan2(-dy,-dx));else hostileHit(T,26,T.x,T.y,'SWORD DASH','#ff4d75');
   T.vx+=a.dx*15;T.vy+=a.dy*15;shake=Math.max(shake,26);ring(T.x,T.y,'#ff4d75',160,'plain');ring(T.x,T.y,'#ffffff',100,'plain');burst(T.x,T.y,'#ff8fa6',28,10,'spark');
   e.dash=0;e.vx*=.12;e.vy*=.12;e.attack=null;e.attackCd=Math.max(e.attackCd,1.5);e.rushGrace=.3;return}
  if(wall&&a.life>.06){shake=Math.max(shake,22);ring(e.x,e.y,'#ff4d75',e.r+110,'plain');burst(e.x,e.y,'#ffd0da',26,9,'spark');e.dash=0;e.vx*=.12;e.vy*=.12;e.attack=null;e.attackCd=Math.max(e.attackCd,1.4);return}
  if(e.dash<=0){e.attack=null;e.attackCd=Math.max(e.attackCd,1.2)}
  return}
 // wind-up: aim follows the player, then locks just before the attack so it can be dodged
 if(a.t>(a.kind==='rush'?.28:.2)){ // aims at, or ahead of, the player (picked per attack)
  let eta=a.t+(a.kind==='rush'?d/1500:a.kind==='wave'?d/690:0),lead=a.lead??(a.lead=Math.random()<.5?.1:.65),px=clamp(T.x+T.vx*60*eta*lead,62,W-62),py=clamp(T.y+T.vy*60*eta*lead,62,H-62),df=Math.atan2(py-e.y,px-e.x)-e.aim;
  e.aim+=Math.atan2(Math.sin(df),Math.cos(df))*Math.min(1,dt*9)}
 a.t-=dt;if(a.t>0)return;
 if(a.kind==='rush'){a.phase='lunge';a.hit=false;a.life=0;a.dx=Math.cos(e.aim);a.dy=Math.sin(e.aim);e.dash=.55;e.vx=a.dx*25;e.vy=a.dy*25;e.rushGrace=.4;ring(e.x,e.y,'#ffffff',e.r+90,'plain');burst(e.x,e.y,'#ff4d75',34,10,'flare');shake=Math.max(shake,12)}
 else if(a.kind==='slash'){masterSlash(e);e.attack=null}
 else{fireMasterWave(e);e.attack=null}}
function drawMasterWave(q){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.ang);ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 let c1=q.color||(q.void?'#7b63ff':'#ff2d55'),c2=q.core||(q.void?'#cbb8ff':'#ff8fa6'),cg=q.glow||(q.void?'#7b63ff':'#ff174f');
 for(let i=4;i>=0;i--){ctx.globalAlpha=(1-i/5)*.55;ctx.strokeStyle=i?c1:c2;ctx.shadowBlur=26;ctx.shadowColor=cg;ctx.lineWidth=(i?11:17)*(1-i*.1);ctx.beginPath();ctx.arc(-i*26,0,q.r+4+i*3,-1.15,1.15);ctx.stroke()}
 ctx.globalAlpha=1;ctx.strokeStyle='#ffffff';ctx.lineWidth=4;ctx.shadowBlur=22;ctx.beginPath();ctx.arc(0,0,q.r+4,-1,1);ctx.stroke();
 let g=ctx.createRadialGradient(0,0,0,0,0,q.r);g.addColorStop(0,hexA(c1,.35));g.addColorStop(1,hexA(c1,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,q.r,0,TAU);ctx.fill();
 ctx.restore()}
function drawMaster(e){if(e.shadowAlly){e.color='#6d28d9';e.glow='#4c1d95';}else{e.color='#ff4d75';e.glow='#ff174f';}let a=e.attack,t=elapsed,r=e.r,k=a?1-clamp(a.t/a.wind,0,1):0,warn=a&&a.phase!=='lunge';if(e.shadowAlly){ctx.save();ctx.filter='hue-rotate(265deg) saturate(1.4) brightness(0.92)';}
 /* --- attack telegraphs (under the body) --- */
 if(warn){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.aim);ctx.lineJoin='round';
  if(a.kind==='slash'){
   ctx.strokeStyle='#ff6384';ctx.globalAlpha=.4+.5*k;ctx.lineWidth=3;ctx.setLineDash([14,10]);ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,M_REACH,-M_ARC,M_ARC);ctx.closePath();ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle='#ff2d55';ctx.globalAlpha=.07+.18*k;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,M_REACH,-M_ARC,M_ARC);ctx.closePath();ctx.fill();
   ctx.globalAlpha=.2+.35*k;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,M_REACH*k,-M_ARC,M_ARC);ctx.closePath();ctx.fill()}
  else if(a.kind==='rush'){
   let LEN=680,hw=r+hostileTarget(e).r,fl=.5+.5*Math.sin(t*(12+34*k));
   ctx.save();ctx.beginPath();ctx.rect(r,-hw,LEN,hw*2);ctx.clip();
   ctx.globalAlpha=.10+.16*k+.12*fl*k;ctx.fillStyle='#ff1744';ctx.fillRect(r,-hw,LEN,hw*2);
   ctx.globalAlpha=.14+.2*k;ctx.fillStyle='#ffcf33';for(let i=-3;i<LEN/46+3;i++){let sx=r+i*46+(t*120)%46;ctx.beginPath();ctx.moveTo(sx,hw);ctx.lineTo(sx+20,hw);ctx.lineTo(sx+20+hw*2,-hw);ctx.lineTo(sx+hw*2,-hw);ctx.closePath();ctx.fill()}
   ctx.restore();
   ctx.strokeStyle='#ff4d75';ctx.shadowBlur=14;ctx.shadowColor='#ff174f';ctx.globalAlpha=.55+.4*fl;ctx.lineWidth=3;ctx.setLineDash([22,12]);ctx.lineDashOffset=-t*60;ctx.beginPath();ctx.moveTo(r,-hw);ctx.lineTo(r+LEN,-hw);ctx.moveTo(r,hw);ctx.lineTo(r+LEN,hw);ctx.stroke();ctx.setLineDash([]);
   ctx.lineWidth=6;ctx.globalAlpha=.3+.55*k;ctx.strokeStyle='#ffd0da';for(let i=0;i<6;i++){let cx=r+70+i*105+((t*140)%105);if(cx>r+LEN-20)continue;ctx.beginPath();ctx.moveTo(cx-20,-30);ctx.lineTo(cx,0);ctx.lineTo(cx-20,30);ctx.stroke()}
   ctx.globalAlpha=.5+.5*fl;ctx.fillStyle='#ffffff';ctx.font='bold 15px Segoe UI';ctx.textAlign='center';ctx.shadowBlur=0}
  else{ctx.strokeStyle='#ff6384';ctx.globalAlpha=.25+.45*k;ctx.lineWidth=2;ctx.setLineDash([10,9]);ctx.beginPath();ctx.moveTo(r+40,0);ctx.lineTo(760,0);ctx.stroke();ctx.setLineDash([]);
   ctx.globalAlpha=.4+.5*k;ctx.fillStyle='#ffffff';ctx.shadowBlur=24;ctx.shadowColor='#ff174f';ctx.beginPath();ctx.arc(r+50,0,3+16*k,0,TAU);ctx.fill()}
  ctx.restore()}
 ctx.save();ctx.translate(e.x,e.y);ctx.lineJoin='round';
 /* --- aura --- */
 ctx.globalCompositeOperation='lighter';let ag=ctx.createRadialGradient(0,0,r*.8,0,0,r*2.4);ag.addColorStop(0,'rgba(255,40,80,'+(.26+.09*Math.sin(t*3)+.22*(warn?k:0))+')');ag.addColorStop(1,'rgba(120,0,40,0)');ctx.fillStyle=ag;ctx.beginPath();ctx.arc(0,0,r*2.4,0,TAU);ctx.fill();ctx.globalCompositeOperation='source-over';
 /* --- crown spikes behind --- */
 ctx.save();ctx.rotate(e.aim+Math.PI);ctx.shadowBlur=16;ctx.shadowColor='#ff174f';ctx.fillStyle='#1b0912';ctx.strokeStyle='#ff4d75';ctx.lineWidth=2.5;
 for(let i=-2;i<=2;i++){let q=i*.4,len=r+34+(i===0?30:Math.abs(i)===1?14:0)+3*Math.sin(t*5+i);ctx.beginPath();ctx.moveTo(Math.cos(q-.1)*r*.88,Math.sin(q-.1)*r*.88);ctx.lineTo(Math.cos(q)*len,Math.sin(q)*len);ctx.lineTo(Math.cos(q+.1)*r*.88,Math.sin(q+.1)*r*.88);ctx.closePath();ctx.fill();ctx.stroke()}ctx.restore();
 /* --- armour shell --- */
 let sg=ctx.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);sg.addColorStop(0,'#5a1630');sg.addColorStop(.6,'#2a0b18');sg.addColorStop(1,'#0e0308');ctx.globalAlpha=.92;ctx.fillStyle=sg;ctx.beginPath();ctx.arc(0,0,r*.97,0,TAU);ctx.fill();ctx.globalAlpha=1;
 ctx.strokeStyle='rgba(255,77,117,.55)';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<8;i++){let q=i*TAU/8+.2;ctx.moveTo(Math.cos(q)*r*.36,Math.sin(q)*r*.36);ctx.lineTo(Math.cos(q)*r*.95,Math.sin(q)*r*.95)}ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,r*.62,0,TAU);ctx.stroke();
 /* --- rotating plates --- */
 for(let i=0;i<6;i++){let q=t*.45+i*TAU/6;ctx.beginPath();ctx.arc(0,0,r+12,q-.34,q+.34);ctx.arc(0,0,r+34,q+.28,q-.28,true);ctx.closePath();ctx.fillStyle='#1b0912';ctx.strokeStyle='#ff4d75';ctx.lineWidth=2.5;ctx.shadowBlur=16;ctx.shadowColor='#ff174f';ctx.fill();ctx.stroke()}
 ctx.shadowBlur=10;ctx.setLineDash([4,9]);ctx.lineDashOffset=t*20;ctx.strokeStyle='#ffb3c2';ctx.globalAlpha=.6;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r+44,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
 /* --- core + visor --- */
 let cp=.5+.5*Math.sin(t*3),cg=ctx.createRadialGradient(0,0,0,0,0,r*.34);cg.addColorStop(0,'rgba(255,255,255,'+(.7+.3*cp)+')');cg.addColorStop(.4,'rgba(255,60,100,.8)');cg.addColorStop(1,'rgba(255,23,79,0)');ctx.globalCompositeOperation='lighter';ctx.fillStyle=cg;ctx.beginPath();ctx.arc(0,0,r*.34,0,TAU);ctx.fill();ctx.globalCompositeOperation='source-over';
 ctx.save();ctx.rotate(e.aim);let vg=ctx.createLinearGradient(r*.25,0,r*.9,0);vg.addColorStop(0,'#ff174f');vg.addColorStop(1,'#ffffff');ctx.shadowBlur=22;ctx.shadowColor='#ff174f';ctx.fillStyle=vg;ctx.beginPath();ctx.moveTo(r*.25,-r*.2);ctx.lineTo(r*.9,-r*.08);ctx.lineTo(r*.9,r*.08);ctx.lineTo(r*.25,r*.2);ctx.closePath();ctx.fill();ctx.restore();
 if(e.hitFlash>0){ctx.globalAlpha=.45;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.globalAlpha=1}
 ctx.restore();
 /* --- laser sword --- */
 ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.aim+masterOff(e));ctx.lineJoin='round';
 let gk=.3+.7*(warn?k:0)+(e.swing>0?1:0),x0=r+30,L=M_LEN;
 ctx.shadowBlur=14;ctx.shadowColor='#ff174f';ctx.fillStyle='#1b0912';ctx.strokeStyle='#ff4d75';ctx.lineWidth=2.5;
 ctx.beginPath();ctx.rect(r-10,-6,30,12);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(r+18,-30);ctx.lineTo(r+30,-22);ctx.lineTo(r+30,22);ctx.lineTo(r+18,30);ctx.lineTo(r+12,16);ctx.lineTo(r+12,-16);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.globalCompositeOperation='lighter';ctx.shadowBlur=30+30*gk;ctx.fillStyle='rgba(255,40,80,'+(.3+.22*gk)+')';
 ctx.beginPath();ctx.moveTo(x0,-17);ctx.lineTo(x0+L*.9,-13);ctx.lineTo(x0+L*1.06,0);ctx.lineTo(x0+L*.9,13);ctx.lineTo(x0,17);ctx.closePath();ctx.fill();ctx.globalCompositeOperation='source-over';
 let bg=ctx.createLinearGradient(x0,0,x0+L,0);bg.addColorStop(0,'#ff5c7f');bg.addColorStop(.6,'#ffd0da');bg.addColorStop(1,'#ffffff');ctx.fillStyle=bg;ctx.shadowBlur=24+24*gk;
 ctx.beginPath();ctx.moveTo(x0,-9);ctx.lineTo(x0+L*.88,-7);ctx.lineTo(x0+L,0);ctx.lineTo(x0+L*.88,7);ctx.lineTo(x0,9);ctx.closePath();ctx.fill();
 ctx.shadowBlur=8;ctx.strokeStyle='#ffffff';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x0,0);ctx.lineTo(x0+L*.95,0);ctx.stroke();
 ctx.fillStyle='#ffffff';for(let i=0;i<3;i++){let u=(t*1.4+i/3)%1;ctx.globalAlpha=Math.sin(u*Math.PI);ctx.beginPath();ctx.arc(x0+L*u,0,3.2,0,TAU);ctx.fill()}
  ctx.restore();if(e.shadowAlly)ctx.restore();}
function masterIntroActive(){return gameMode==='campaign'&&stage===10&&state==='playing'&&elapsed<3.2}
function drawBossIntro(){let T=elapsed;if(T>3.2)return;ctx.save();ctx.setTransform(RS,0,0,RS,0,0);
 let boss=enemies.find(e=>e.type==='master'),bossHP=boss?Math.ceil(boss.max||boss.hp||320):320;
 let a=T<.35?T/.35:T>2.5?clamp((3.2-T)/.7,0,1):1,cy=CH*.3,sl=1-Math.pow(1-clamp(T/.4,0,1),3);
 ctx.globalAlpha=a;ctx.fillStyle='rgba(18,0,8,.78)';ctx.fillRect(0,cy-62,CW,124);
 hazardTape(-40+(1-sl)*-CW,cy-74,CW+80,14,T*70,1);hazardTape(-40+(1-sl)*CW,cy+60,CW+80,14,-T*70+999,1);
 ctx.textAlign='center';ctx.shadowColor='#ff174f';ctx.shadowBlur=28;
 let fl=Math.sin(T*18)>0?1:.55;ctx.globalAlpha=a*fl;ctx.fillStyle='#ff5c7f';ctx.font='bold 17px Segoe UI';ctx.fillText('⚠   W A R N I N G   ⚠',CW/2,cy-28);
 ctx.globalAlpha=a;ctx.fillStyle='#ffffff';ctx.font='900 46px Segoe UI';ctx.fillText('MASTER SWORDMAN',CW/2,cy+20);
 ctx.fillStyle='#ffb3c2';ctx.shadowBlur=10;ctx.font='bold 12px Segoe UI';ctx.fillText('BOSS ENCOUNTER  ·  '+bossHP+' HP  ·  STAGE 10',CW/2,cy+44);
 ctx.restore()}
function masterDeathFx(e){shake=Math.max(shake,34);for(let i=0;i<5;i++){ring(e.x,e.y,i%2?'#ffffff':'#ff4d75',e.r*(2+i*.8),'plain')}
 burst(e.x,e.y,'#ffffff',60,14,'flare');burst(e.x,e.y,'#ff4d75',70,12,'spark');burst(e.x,e.y,'#ffd0da',40,9,'shard');burst(e.x,e.y,'#2a0b18',30,8,'shard');texts.push({x:e.x,y:e.y-e.r-30,text:'MASTER SWORDMAN DEFEATED',color:'#ffd0da',life:1.6})}
{const _dm2=damage;damage=function(t,a,x,y,l,c){let was=t&&t.type==='master'&&t.hp>0;_dm2(t,a,x,y,l,c);if(was&&t.hp<=0)masterDeathFx(t)}}

/* ===== VERDANT PULSE · self-heal VFX ===== */
let healFx=[];
function hexA(h,al){let n=parseInt(h.slice(1),16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+al+')'}
function healFxStart(pal){pal=pal||{};let A=pal.a||'#5dff9b',B=pal.b||'#caffdf',C=pal.c||'#00c86a',SH=pal.shape||'leaf',RS=pal.ring||'leaf';
 healFx.push({t:0,life:1.9,n:0,sp:0,cr:[],A,B,C,SH,RS});
 let bar=$('bluehp');bar.classList.remove('healflash');void bar.offsetWidth;bar.classList.add('healflash');shake=Math.max(shake,3);
 for(let i=0;i<28;i++){let a=Math.random()*TAU,s=2+Math.random()*5;particles.push({x:blue.x+Math.cos(a)*blue.r*.6,y:blue.y+Math.sin(a)*blue.r*.6,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1.2,life:.9+Math.random()*.5,max:1.4,size:2+Math.random()*3,color:Math.random()<.5?A:B,shape:SH})}
 ring(blue.x,blue.y,B,80,RS);ring(blue.x,blue.y,C,210,RS)}
function healFxUpdate(dt){const TT=[.16,.34,.52],SS=[150,185,235];
 for(let h of healFx){h.t+=dt;
  if(h.n<3&&h.t>=TT[h.n]){ring(blue.x,blue.y,[h.A,h.B,h.C][h.n],SS[h.n],h.RS);h.n++}
  h.sp-=dt;if(h.t<1.3&&h.sp<=0){h.sp=fx==='low'?.14:fx==='medium'?.085:.055;h.cr.push({x:(Math.random()-.5)*blue.r*3.6,y:blue.r*.7,vy:-(40+Math.random()*55),life:1.1,max:1.1,s:6+Math.random()*6,ph:Math.random()*TAU})}
  for(let c of h.cr){c.y+=c.vy*dt;c.life-=dt}h.cr=h.cr.filter(c=>c.life>0);
  if(h.t<1.4&&Math.random()<dt*45)particles.push({x:blue.x+(Math.random()-.5)*blue.r*2.6,y:blue.y+blue.r*.4,vx:(Math.random()-.5)*.6,vy:-1.2-Math.random()*1.6,life:.8,max:.8,size:1.5+Math.random()*2,color:Math.random()<.5?h.B:h.A,shape:'spark'})}
 healFx=healFx.filter(h=>h.t<h.life)}
function drawHealFx(h){let t=h.t,k=t/h.life,fade=1-k,r=blue.r,cx=blue.x,cy=blue.y,T=elapsed;ctx.save();
 if(t<.35){ctx.globalAlpha=(1-t/.35)*.10;ctx.fillStyle=h.A;ctx.fillRect(0,0,W,H)}
 ctx.globalCompositeOperation='lighter';
 let hp=1+.12*Math.sin(T*14),hr=r*(1.8+1.2*Math.min(1,t*3))*hp,hg=ctx.createRadialGradient(cx,cy,r*.4,cx,cy,hr);hg.addColorStop(0,hexA(h.B,.5*fade));hg.addColorStop(.5,hexA(h.A,.28*fade));hg.addColorStop(1,hexA(h.C,0));ctx.globalAlpha=1;ctx.fillStyle=hg;ctx.beginPath();ctx.arc(cx,cy,hr,0,TAU);ctx.fill();
 // ground rune
 let gr=Math.min(1,t/.3),rx=70+34*gr,ry=rx*.36;ctx.save();ctx.translate(cx,cy+r*.85);ctx.globalAlpha=fade*.9;ctx.strokeStyle=h.A;ctx.lineWidth=2.5;ctx.shadowBlur=16;ctx.shadowColor=h.C;ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,TAU);ctx.stroke();ctx.strokeStyle=h.B;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,rx*.62,ry*.62,0,0,TAU);ctx.stroke();
 ctx.fillStyle=h.B;for(let i=0;i<6;i++){let q=T*1.8+i*TAU/6;ctx.save();ctx.translate(Math.cos(q)*rx*.8,Math.sin(q)*ry*.8);ctx.rotate(q);ctx.globalAlpha=fade*.85;ctx.beginPath();ctx.ellipse(0,0,7,3,0,0,TAU);ctx.fill();ctx.restore()}ctx.restore();
 // rising light column
 let ch=50+180*Math.min(1,t/.35),cw=r*1.5*(1-k*.55),by=cy+r*.85,cg=ctx.createLinearGradient(0,by,0,cy-ch);cg.addColorStop(0,hexA(h.B,.65));cg.addColorStop(.5,hexA(h.A,.25));cg.addColorStop(1,hexA(h.A,0));
 ctx.globalAlpha=fade;ctx.fillStyle=cg;ctx.beginPath();ctx.moveTo(cx-cw,by);ctx.lineTo(cx-cw*.35,cy-ch);ctx.lineTo(cx+cw*.35,cy-ch);ctx.lineTo(cx+cw,by);ctx.closePath();ctx.fill();
 // twin leaf helix
 for(let s=0;s<2;s++)for(let j=0;j<9;j++){let p=(T*.9+j/9)%1,ang=T*5.5+p*8+s*Math.PI,rad=r+12+10*Math.sin(p*Math.PI),x=cx+Math.cos(ang)*rad,y=cy+r*.7-p*r*3.4;ctx.save();ctx.translate(x,y);ctx.rotate(ang+Math.PI/2);ctx.globalAlpha=Math.sin(p*Math.PI)*fade;ctx.fillStyle=s?h.B:h.A;ctx.shadowBlur=10;ctx.shadowColor=h.C;ctx.beginPath();ctx.ellipse(0,0,6.5,2.8,0,0,TAU);ctx.fill();ctx.restore()}
 // floating plus signs
 ctx.fillStyle=h.B;ctx.shadowBlur=12;ctx.shadowColor=h.A;
 for(let c of h.cr){let al=clamp(c.life/c.max,0,1)*Math.min(1,(c.max-c.life)/.12),x=cx+c.x+Math.sin(T*4+c.ph)*5,y=cy+c.y,s=c.s;ctx.globalAlpha=al;ctx.fillRect(x-s/2,y-s*.18,s,s*.36);ctx.fillRect(x-s*.18,y-s/2,s*.36,s)}
 ctx.restore()}
{const _dsa=drawSkinAbilityEffects;drawSkinAbilityEffects=function(){_dsa();for(let h of healFx)drawHealFx(h)}}

/* ===== PLASMA KNIGHT · always-on passive VFX ===== */
function pbolt(x1,y1,x2,y2,seed,w,al){let pts=bolt(x1,y1,x2,y2,5,9,seed);ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor='#762dff';ctx.shadowBlur=16;ctx.globalAlpha=al*.5;ctx.strokeStyle='#762dff';ctx.lineWidth=w*3;strokePts(pts);ctx.globalAlpha=al;ctx.strokeStyle='#e5caff';ctx.lineWidth=w*1.3;strokePts(pts);ctx.shadowBlur=0;ctx.strokeStyle='#ffffff';ctx.lineWidth=w*.5;strokePts(pts)}
// Layer behind the ball: aura, ribbon trail, rune ring, plume, floating armour shards, comet orbs
function drawPlasmaBack(b){let t=elapsed,r=b.r,x=b.x,y=b.y;ctx.save();ctx.globalCompositeOperation='lighter';
 let pu=1+.08*Math.sin(t*4),ag=ctx.createRadialGradient(x,y,r*.5,x,y,r*2.7*pu);ag.addColorStop(0,'rgba(200,150,255,.4)');ag.addColorStop(.45,'rgba(118,45,255,.22)');ag.addColorStop(1,'rgba(118,45,255,0)');ctx.fillStyle=ag;ctx.beginPath();ctx.arc(x,y,r*2.7*pu,0,TAU);ctx.fill();
 let tr=b.trail;if(tr&&tr.length>2){ctx.lineCap='round';ctx.lineJoin='round';for(let i=1;i<tr.length;i++){let f=i/tr.length,w=Math.sin(t*9+i*.9)*2.5*f;ctx.globalAlpha=.4*f;ctx.strokeStyle='#762dff';ctx.lineWidth=4+r*.9*f;ctx.beginPath();ctx.moveTo(tr[i-1].x+w,tr[i-1].y);ctx.lineTo(tr[i].x+w,tr[i].y);ctx.stroke();ctx.globalAlpha=.55*f;ctx.strokeStyle='#e5caff';ctx.lineWidth=1.5+r*.28*f;ctx.beginPath();ctx.moveTo(tr[i-1].x,tr[i-1].y);ctx.lineTo(tr[i].x,tr[i].y);ctx.stroke()}}
 ctx.globalCompositeOperation='source-over';ctx.translate(x,y);
 // rune ring
 ctx.save();ctx.rotate(t*.35);ctx.shadowBlur=10;ctx.shadowColor='#762dff';ctx.strokeStyle='#a66bff';ctx.globalAlpha=.55;ctx.lineWidth=1.6;ctx.setLineDash([5,8]);ctx.beginPath();ctx.arc(0,0,r+40,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=.8;ctx.lineWidth=2;for(let i=0;i<8;i++){let q=i*TAU/8;ctx.beginPath();ctx.moveTo(Math.cos(q)*(r+37),Math.sin(q)*(r+37));ctx.lineTo(Math.cos(q)*(r+(i%2?43:48)),Math.sin(q)*(r+(i%2?43:48)));ctx.stroke()}ctx.restore();
 // helm plume of plasma fire
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<5;i++){let sw=Math.sin(t*6+i*1.3)*r*.22,bx=(i-2)*r*.26,by=-r*.78+Math.abs(i-2)*r*.1,h=r*(1.35+.35*Math.sin(t*9+i*2.1))*(i===2?1.35:i%2?.85:1),w=r*.2,fg=ctx.createLinearGradient(bx,by,bx+sw,by-h);fg.addColorStop(0,'rgba(229,202,255,.85)');fg.addColorStop(.45,'rgba(166,107,255,.6)');fg.addColorStop(1,'rgba(118,45,255,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(bx-w,by);ctx.quadraticCurveTo(bx-w*.8+sw*.4,by-h*.55,bx+sw,by-h);ctx.quadraticCurveTo(bx+w*.8+sw*.4,by-h*.55,bx+w,by);ctx.closePath();ctx.fill()}
 ctx.globalCompositeOperation='source-over';
 // floating armour shards (kite shields)
 for(let i=0;i<6;i++){let q=t*.85+i*TAU/6,R=r+24+2.5*Math.sin(t*3+i);ctx.save();ctx.translate(Math.cos(q)*R,Math.sin(q)*R);ctx.rotate(q+Math.PI/2);ctx.shadowBlur=14;ctx.shadowColor='#762dff';ctx.fillStyle='rgba(48,12,98,.82)';ctx.strokeStyle='#e5caff';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(6,-2);ctx.lineTo(0,9);ctx.lineTo(-6,-2);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle='#a66bff';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(0,5);ctx.stroke();ctx.restore()}
 // comet orbs on a tilted orbit
 ctx.globalCompositeOperation='lighter';for(let o=0;o<2;o++){let base=t*2.1*(o?-1:1)+o*Math.PI,rx=r+34,ry=rx*.45,tilt=o?.6:-.6;for(let j=10;j>=0;j--){let q=base-(o?-1:1)*j*.1,ex=Math.cos(q)*rx,ey=Math.sin(q)*ry,px=ex*Math.cos(tilt)-ey*Math.sin(tilt),py=ex*Math.sin(tilt)+ey*Math.cos(tilt),f=1-j/11;ctx.globalAlpha=f*.9;ctx.fillStyle=j?'#a66bff':'#ffffff';ctx.shadowBlur=14;ctx.shadowColor='#762dff';ctx.beginPath();ctx.arc(px,py,(j?3.6:5.4)*f+.6,0,TAU);ctx.fill()}}
 ctx.restore()}
// Layer on top of the ball: inner plasma swirl + crackling arcs
function drawPlasmaFront(b){let t=elapsed,r=b.r,x=b.x,y=b.y,fl=Math.floor(t*20);ctx.save();ctx.translate(x,y);
 ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.clip();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.strokeStyle='#e5caff';
 for(let i=0;i<3;i++){ctx.globalAlpha=.5;ctx.lineWidth=3;ctx.shadowBlur=10;ctx.shadowColor='#a66bff';ctx.beginPath();ctx.arc(0,0,r*(.4+i*.17),t*(2.2-i*.5)+i*2,t*(2.2-i*.5)+i*2+1.7);ctx.stroke()}ctx.restore();
 ctx.globalCompositeOperation='lighter';
 let n=fx==='low'?1:fx==='medium'?2:3;for(let i=0;i<n;i++){if((fl+i*4)%5!==0)continue;let a0=(fl*2.3+i*TAU/n)%TAU,a1=a0+.45+((fl+i)%3)*.25;pbolt(Math.cos(a0)*(r+1),Math.sin(a0)*(r+1),Math.cos(a1)*(r+16),Math.sin(a1)*(r+16),fl*.37+i*1.9,1.4,.85)}
 ctx.restore()}
let pAmb=0;
function plasmaFxUpdate(dt){if(equippedSkin!=='plasma'||state!=='playing')return;pAmb-=dt;if(pAmb>0)return;pAmb=fx==='low'?.16:fx==='medium'?.085:.045;
 let a=Math.random()*TAU,rr=blue.r*(.5+Math.random()*.7);particles.push({x:blue.x+Math.cos(a)*rr,y:blue.y+Math.sin(a)*rr,vx:(Math.random()-.5)*.7,vy:-.9-Math.random()*1.3,life:.85,max:.85,size:1.6+Math.random()*2.4,color:Math.random()<.5?'#a66bff':'#e5caff',shape:Math.random()<.5?'spark':'flare'});
 if(Math.hypot(blue.vx,blue.vy)>1.5)particles.push({x:blue.x-blue.vx*2,y:blue.y-blue.vy*2,vx:-blue.vx*.25+(Math.random()-.5),vy:-blue.vy*.25+(Math.random()-.5),life:.55,max:.55,size:3+Math.random()*3,color:'#762dff',shape:'mist'})}
{const _db=drawBall;drawBall=function(b,isBlue){let pl=isBlue&&equippedSkin==='plasma'&&state!=='menu'&&state!=='stages';if(pl)drawPlasmaBack(b);_db(b,isBlue);if(pl)drawPlasmaFront(b)}}

/* ===== hooks ===== */
{const _usa=useSkinAbility,_u9=update;
 useSkinAbility=function(){let c=skinAbilityCd;_usa();if(equippedSkin==='verdant'&&skinAbilityCd>c)healFxStart()};
 update=function(dt){_u9(dt);if(elapsed<=dt*1.5)healFx=[];healFxUpdate(dt);plasmaFxUpdate(dt)}}


/* ===== GACHA RATES · must match the weights used in pullSkin() (total 96.1) ===== */
const GACHA_POOL=[['Common',50,['blossom','verdant','plasma']],['Rare',30,['rust','frost','void','inferno']],['Epic',10,['toxic','thunder']],['Legendary',5,['abyssal','solar','prism']],['Mythic',1,['gravebeat','chrono']],['Secret',0.2,['projection','eclipse']]];
const GACHA_TOTAL=GACHA_POOL.reduce((n,g)=>n+g[1],0);
const RARITY_COLOR={Starter:'#8ea9c7',Common:'#c3d4e6',Rare:'#5ab8ff',Epic:'#c88aff',Legendary:'#ffc94d',Mythic:'#55ffe0',Secret:'#ffe9a8',Exclusive:'#ff8de2'};
const pct=w=>(w/GACHA_TOTAL*100).toFixed(2)+'%';
function rarityHead(r,right){let h=document.createElement('div');h.className='rarityhead';h.style.color=RARITY_COLOR[r];h.innerHTML='<span>'+r.toUpperCase()+'</span><span>'+right+'</span>';return h}
function openRates(){let list=$('rateList');list.innerHTML='';
 for(let [r,w,ids] of GACHA_POOL){list.appendChild(rarityHead(r,pct(w)+' <i>· DUPLICATE +1 SHARD</i>'));
  for(let id of ids){let row=document.createElement('div');row.className='raterow';row.innerHTML='<span style="color:'+skinData[id].color+'">✦ '+skinData[id].name+(ownedSkins.includes(id)?' <em>OWNED</em>':'')+'</span><span>'+pct(w/ids.length)+'</span>';list.appendChild(row)}}
 show('rates')}
renderSkins=function(){updateCoinLabels();$('skinCoins').textContent='◈ '+coins+' COINS';saveSkinPity();let list=$('skinList');list.innerHTML='';
 let groups=[['Starter','',['default']],...GACHA_POOL.map(([r,w,ids])=>[r,pct(w),ids])];
 for(let [rarity,right,ids] of groups){list.appendChild(rarityHead(rarity,right));
  for(let id of ids){let skin=skinData[id],owned=ownedSkins.includes(id),row=document.createElement('div');row.className='skinrow';let w=GACHA_POOL.find(g=>g[0]===rarity);
   row.innerHTML='<div><strong style="color:'+skin.color+'">✦ '+skin.name+'</strong><small>'+(w?'<b>'+pct(w[1]/w[2].length)+'</b>'+(skin.effect?' · '+skin.effect:'')+' · '+(owned?'OWNED':'UNOWNED')+'</small></div>':'');
   let b=document.createElement('button');b.textContent=equippedSkin===id?'EQUIPPED':owned?'EQUIP':'LOCKED';b.disabled=!owned||equippedSkin===id;b.onclick=()=>{equippedSkin=id;saveSkins();renderSkins();toast(skin.name.toUpperCase()+' EQUIPPED')};row.appendChild(b);list.appendChild(row)}}};
$('ratesBtn').onclick=openRates;$('ratesBack').onclick=openSkins;

/* ===== KING OF CURSES · ECLIPSE skin · secret developer-code core ===== */
skinData.eclipse={name:'KING OF CURSES',color:'#ff1f4f',glow:'#ff4d75',accent:'#ffb3c2',effect:''};
skinRarity.eclipse='Secret';readyNames.eclipse='MALEVOLENT SHRINE';noteWeapon.basic='OPEN FURNACE';
const ECL={hp:200,cutDmg:20,cutCd:2,lanceDmg:100,lanceCd:20,lanceR:280,burnDmg:5,burnTicks:5,domDur:35,domTick:.5,domDmg:5,domCd:80,domCharge:4,flurryCd:10,flurryDmg:2};
let ecl={cuts:[],lances:[],booms:[],burns:[],blasts:[],scorches:[],slices:[],charge:null,flurry:null,cutHold:0,cutHoldArmed:false,cutHoldUsed:false,disgrace:null,disgraceUsed:false,dom:null,domCharge:0,domChargeMax:0,amb:0,spawn:0};
const isEcl=()=>equippedSkin==='eclipse';
function eclClear(){for(let a of _sectionSfx){try{a.pause()}catch(e){}}_sectionSfx=[];ecl={cuts:[],lances:[],booms:[],burns:[],blasts:[],scorches:[],slices:[],charge:null,flurry:null,cutHold:0,cutHoldArmed:false,cutHoldUsed:false,disgrace:null,disgraceUsed:false,dom:null,domCharge:0,domChargeMax:0,amb:0,spawn:0}}
function grantEclipse(){if(!ownedSkins.includes('eclipse'))ownedSkins.push('eclipse');equippedSkin='eclipse';saveSkins();
 $('devCodeResult').textContent='SECRET AWAKENED · KING OF CURSES UNLOCKED AND EQUIPPED!';$('devCodeResult').style.color='#ffd978';$('devPassword').value='';toast('THE ECLIPSE ANSWERS')}
// This core seals every weapon, so the loadout always falls back to the basic core (which keeps Phase Dash).
const isPride=()=>equippedSkin==='pride';
const isProjection=()=>equippedSkin==='projection';
const isShadow=()=>equippedSkin==='shadow';
// The Shadow Daggers are a Mono Razors variant that only the Shadow Monarch can awaken.
function razorShadowActive(){return isShadow()&&razorVariant==='shadow'}
{const _ss=saveSkins;saveSkins=function(){_ss();let changed=false;
 if(isEcl()&&equippedWeapon!=='basic'){equippedWeapon='basic';changed=true}
 if(isProjection()&&equippedWeapon!=='basic'){equippedWeapon='basic';changed=true}
 if(isPride()){if(!ownedWeapons.includes('sunaxe')){ownedWeapons.push('sunaxe');changed=true}if(equippedWeapon!=='sunaxe'){equippedWeapon='sunaxe';changed=true}}
 if(!isPride()&&equippedWeapon==='sunaxe'){equippedWeapon='basic';changed=true}
 if(isShadow()){if(!ownedWeapons.includes('razor')){ownedWeapons.push('razor');changed=true}if(equippedWeapon!=='razor'){equippedWeapon='razor';changed=true}}
 if(!isShadow()&&razorVariant==='shadow'){razorVariant='normal';changed=true}
 if(changed)saveEconomy()}}
if(isEcl()||isProjection())equippedWeapon='basic';
if(isPride()){if(!ownedWeapons.includes('sunaxe'))ownedWeapons.push('sunaxe');equippedWeapon='sunaxe'}
if(!isPride()&&!isEcl()&&equippedWeapon==='sunaxe')equippedWeapon='basic';
if(isShadow()){if(!ownedWeapons.includes('razor'))ownedWeapons.push('razor');equippedWeapon='razor'}
if(!isShadow()&&razorVariant==='shadow')razorVariant='normal';

/* --- sound helpers + skin-specific tracks --- */
function voice(f,dur,type,when,level,attack,f2){if(!audioCtx||!musicMaster||musicMuted||musicVolume<=0)return;let o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(f,when);if(f2)o.frequency.exponentialRampToValueAtTime(f2,when+dur*.8);g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(level,when+attack);g.gain.exponentialRampToValueAtTime(.0001,when+dur);o.connect(g);g.connect(musicMaster);o.start(when);o.stop(when+dur+.05)}
/* Eclipse domain theme: bundled audio track, first 35 seconds. */
const SHADOW_CHORDS=[[73.42,110,146.83],[65.41,98,130.81],[58.27,87.31,116.54],[69.3,103.83,138.59]],SHADOW_BELLS=[293.66,0,220,0,0,349.23,0,0,261.63,0,0,0,329.63,0,293.66,0];
function shadowTick(step,now){let s=step%64,bar=Math.floor(s/16),q=s%16,ch=SHADOW_CHORDS[bar];
 if(q===0){for(let f of ch){voice(f,2.8,'sawtooth',now,.032,.6);voice(f*1.004,2.8,'triangle',now,.018,.7)}voice(ch[0]/2,2.8,'sine',now,.07,.4);voice(ch[0]/4,2.2,'sawtooth',now,.06,.3)}
 if(q===0||q===8){voice(q===0?55:65.41,1.1,'sine',now,.18,.03,28)}
 if([0,4,8,12].includes(q))voice(90,.22,'square',now,.045,.005,45);
 if([2,6,10,14].includes(q))voice(70,.18,'triangle',now,.03,.008,38);
 voice(ch[0]/(q%4===2?1:2),.16,'sawtooth',now,q%4===0?.09:.045,.01);
 if(q%2===0)voice(ch[2]*2,.08,'triangle',now,.012,.004);
 let b=SHADOW_BELLS[q];if(b){let f=bar===2?b*.75:b;voice(f,1.2,'sine',now,.055,.01);voice(f*1.5,.8,'sine',now,.02,.008);voice(f*2,.5,'triangle',now,.012,.006)}
 if(q===15&&bar===3){voice(55,1.8,'sawtooth',now,.04,.08,32);voice(110,1.4,'sine',now,.025,.06)}
}
/* --- The Last Piece · 10-second eerie scarlet requiem (D minor, 64 steps @160ms) --- */
const LAST_CHORDS=[[146.83,174.61,220],[116.54,146.83,174.61],[98,116.54,146.83],[110,138.59,164.81]],LAST_ROOTS=[73.42,58.27,49,55],LAST_MELODY=[587.33,0,698.46,0,880,0,698.46,0,587.33,0,523.25,0,659.25,0,587.33,0];
function lastPieceTick(step,now){
 let s=step%64,bar=Math.floor(s/16),q=s%16,ch=LAST_CHORDS[bar],root=LAST_ROOTS[bar];
 // low cello ostinato + opening choir pad
 if(q%4===0){voice(root,.6,'sawtooth',now,.10,.02,root*.5);voice(root*.5,.8,'sine',now,.07,.03,root*.25)}
 if(q===0){for(let f of ch){voice(f,2.4,'sawtooth',now,.024,.6);voice(f*2.003,2.4,'triangle',now,.028,.8)}voice(root/2,2.2,'sine',now,.05,.3)}
 // heartbeat thumps
 if(q===0||q===8){voice(52,.34,'sine',now,.17,.006,26);voice(104,.2,'triangle',now,.045,.004,52)}
 if(q===3||q===11)voice(46,.24,'sine',now,.08,.006,30);
 // music-box requiem melody
 let m=LAST_MELODY[q];if(m){voice(m,.24,'triangle',now,.05,.004);voice(m*2,.12,'sine',now,.02,.002);voice(m*3.01,.08,'square',now,.008,.002)}
 // tremolo strings
 if(q%2===0)voice(ch[((q/2)|0)%3]*2,.14,'sawtooth',now,.014,.008);
 // low brass stabs
 if(q===6||q===14)voice(root*1.5,.3,'square',now,.032,.008,root);
 // blood-drip bell
 if(q===5||q===13){let b=ch[2]*4;voice(b,.75,'sine',now,.028,.006);voice(b*1.5,.4,'sine',now,.012,.004)}
 // final-bar swell
 if(bar===3&&q>=12){voice(ch[0]*2,.7,'sawtooth',now,.018+(q-12)*.005,.02,ch[0]*3)}
}
function boomSound(big){if(!audioCtx)return;let n=audioCtx.currentTime+.01;voice(big?170:260,big?1.4:.5,'sine',n,big?.7:.35,.008,30);voice(big?90:520,big?.9:.18,'sawtooth',n,big?.22:.08,.006,big?28:110)}

/* --- abilities --- */
function eclReflectCut(){let sk=currentSkin();for(let q of enemyShots){if(!q||q.friendly)continue;let dx=q.x-blue.x,dy=q.y-blue.y,d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d,len=Math.hypot(q.vx,q.vy)||1,dot=q.vx*nx+q.vy*ny;q.friendly=true;q.friendlyColor=sk.color;q.friendlyGlow=sk.glow;q.color=sk.color;q.vx=q.vx-2*dot*nx;q.vy=q.vy-2*dot*ny;if(Math.hypot(q.vx,q.vy)<1){q.vx=nx*len;q.vy=ny*len}sfx('block')}}
function eclCut(){let d=aimDirection(),a=Math.atan2(d.y,d.x);weaponCd=ECL.cutCd;eclReflectCut();ecl.cutHold=0;ecl.cutHoldArmed=true;ecl.cutHoldUsed=false;playDismantleCut(1);ecl.cuts.push({x:blue.x+d.x*40,y:blue.y+d.y*40,dx:d.x,dy:d.y,a,life:1.5,age:0,hit:new Set(),dmg:ECL.cutDmg});
 burst(blue.x+d.x*44,blue.y+d.y*44,'#ffffff',16,8,'spark');burst(blue.x+d.x*44,blue.y+d.y*44,'#000000',12,5,'shard');ring(blue.x,blue.y,'#ffffff',95,'plain');shake=Math.max(shake,7);boomSound(false)}
// One cut of the held-Dismantle flurry: a fanned-out crescent with its own hit list.
function eclFlurryCut(){let d=aimDirection(),a=Math.atan2(d.y,d.x)+(Math.random()-.5)*.6;ecl.cuts.push({x:blue.x+Math.cos(a)*40,y:blue.y+Math.sin(a)*40,dx:Math.cos(a),dy:Math.sin(a),a,life:1.5,age:0,hit:new Set(),dmg:ECL.flurryDmg});playDismantleCut(.65);
 particles.push({x:blue.x+Math.cos(a)*44,y:blue.y+Math.sin(a)*44,vx:Math.cos(a)*6,vy:Math.sin(a)*6,life:.3,max:.3,size:2+Math.random()*3,color:'#ffffff',shape:'flare'})}
function eclLance(){if(!nearestEnemy())return;skillCd=ECL.lanceCd;ecl.charge={t:3,max:3,a:0};toast('OPEN FURNACE');playFugaSfx()}
function eclDomain(){if(ecl.dom||(ecl.domCharge||0)>0||ecl.charge)return;ecl.domCharge=ECL.domCharge;ecl.domChargeMax=ECL.domCharge;skinAbilityCd=ECL.domCd;shake=Math.max(shake,8);
 ring(blue.x,blue.y,'#ff4d3d',110,'solar');ring(blue.x,blue.y,'#ff1f4f',150,'plain');toast('CHARGING · MALEVOLENT SHRINE');setMusic('off');primeEclipseAudio();playDomainExpansionSfx()}
function eclDomainOpen(){ecl.domCharge=0;ecl.domChargeMax=0;ecl.dom={t:0,ticks:0};boomSound(true);shake=Math.max(shake,30);
 for(let i=0;i<6;i++)ring(blue.x,blue.y,['#ffffff','#ffd978','#7650ff'][i%3],120+i*90,'plain');burst(blue.x,blue.y,'#fff6d8',70,15,'flare');burst(blue.x,blue.y,'#7650ff',60,12,'shard');setMusic('eclipse')}
function eclExplode(x,y){ecl.booms.push({x,y,age:0,life:1.5,seed:Math.random()*100});ecl.blasts.push({x,y,age:0,life:1.3,seed:Math.random()*100,r:ECL.lanceR});ecl.scorches.push({x,y,age:0,life:6,r:ECL.lanceR*.8,seed:Math.random()*100});boomSound(true);shake=Math.max(shake,34);
 for(let i=0;i<5;i++)ring(x,y,['#ffffff','#ffd978','#ff9d4d','#ff5a2a','#fff6d8'][i],90+i*60,'solar');
 burst(x,y,'#ffffff',60,17,'flare');burst(x,y,'#ffd978',80,13,'flare');burst(x,y,'#ff8a3d',50,10,'spark');burst(x,y,'#ff3d1a',45,9,'shard');
 for(let e of enemies){if(e.hp<=0||Math.hypot(e.x-x,e.y-y)>ECL.lanceR+e.r)continue;damage(e,ECL.lanceDmg,e.x,e.y,'OPEN FURNACE','#ffd978');ecl.burns=ecl.burns.filter(b=>b.e!==e);if(e.hp>0)ecl.burns.push({e,t:0,ticks:0})}}
function slice(x,y,a,len,w,life,color,core){ecl.slices.push({x,y,a,len,w,life,max:life,color:color||null,core:core||null})}
function eclipseUpdate(dt){
 for(let b of ecl.booms)b.age+=dt;ecl.booms=ecl.booms.filter(b=>b.age<b.life);
 for(let b of ecl.blasts)b.age+=dt;ecl.blasts=ecl.blasts.filter(b=>b.age<b.life);
 for(let s of ecl.scorches)s.age+=dt;ecl.scorches=ecl.scorches.filter(s=>s.age<s.life);
 for(let s of ecl.slices)s.life-=dt;ecl.slices=ecl.slices.filter(s=>s.life>0);
 if(state!=='playing')return;
 // Hold Dismantle (J) for one second after a cut to unleash ten consecutive cuts.
 if(!isEcl()||ecl.domCharge>0||ecl.charge){ecl.cutHold=0;ecl.cutHoldArmed=false;ecl.cutHoldUsed=false}
 else if(!keys.j){ecl.cutHold=0;ecl.cutHoldArmed=false;ecl.cutHoldUsed=false}
 else if(ecl.cutHoldArmed&&!ecl.cutHoldUsed){ecl.cutHold+=dt;if(ecl.cutHold>=1){ecl.cutHoldUsed=true;ecl.flurry={left:10,t:0};weaponCd=Math.max(weaponCd,ECL.flurryCd);ring(blue.x,blue.y,'#ffffff',120,'plain');shake=Math.max(shake,6)}}
 if(ecl.flurry){ecl.flurry.t-=dt;while(ecl.flurry.left>0&&ecl.flurry.t<=0){ecl.flurry.left--;ecl.flurry.t+=.07;eclFlurryCut()}if(ecl.flurry.left<=0)ecl.flurry=null}
 // The Disgraced One: once HP falls below 30%, surge for 5s: -30% cooldowns and heal 5 HP every 0.5s.
 if(isEcl()){
  if(!ecl.disgraceUsed&&blue.hp>0&&blue.max>0&&blue.hp<=blue.max*.3){ecl.disgraceUsed=true;ecl.disgrace={t:5,heal:0};toast('THE DISGRACED ONE');ring(blue.x,blue.y,'#ff1f4f',160,'plain');burst(blue.x,blue.y,'#ff4d75',30,9,'flare');healFxStart({a:'#ffffff',b:'#ffffff',c:'#ffffff',shape:'spark',ring:'plain'})}
  if(ecl.disgrace){let dg=ecl.disgrace;dg.t-=dt;dg.heal+=dt;
   let boost=dt*.3;weaponCd=Math.max(0,weaponCd-boost);skillCd=Math.max(0,skillCd-boost);skinAbilityCd=Math.max(0,skinAbilityCd-boost);
   while(dg.heal>=.5&&dg.t>0){dg.heal-=.5;if(blue.hp>0&&blue.hp<blue.max){blue.hp=Math.min(blue.max,blue.hp+5);particles.push({x:blue.x+(Math.random()-.5)*blue.r*2,y:blue.y+(Math.random()-.5)*blue.r,vx:0,vy:-1.2,life:.6,max:.6,size:2+Math.random()*2,color:'#ffffff',shape:'spark'})}}
   if(dg.t<=0)ecl.disgrace=null}
 }
 if(ecl.domCharge>0){let max=ecl.domChargeMax||ECL.domCharge,p=1-Math.max(0,ecl.domCharge)/max;ecl.domCharge=Math.max(0,ecl.domCharge-dt);
  for(let i=0;i<2;i++){let q=Math.random()*TAU,R=54+(1-p)*42;particles.push({x:blue.x+Math.cos(q)*R,y:blue.y+Math.sin(q)*R,vx:-Math.cos(q)*R/8,vy:-Math.sin(q)*R/8,life:.32,max:.32,size:1.5+Math.random()*2.4,color:i?'#ff1f4f':'#ff5a3d',shape:'flare'})}
  shake=Math.max(shake,1.5+p*3);if(ecl.domCharge<=0)eclDomainOpen()}
 if(isEcl()){ecl.amb-=dt;if(ecl.amb<=0){ecl.amb=fx==='low'?.16:fx==='medium'?.09:.05;let q=Math.random()*TAU,rr=blue.r*(1+Math.random());particles.push({x:blue.x+Math.cos(q)*rr,y:blue.y+Math.sin(q)*rr,vx:(Math.random()-.5)*.6,vy:-.5-Math.random(),life:.8,max:.8,size:1.4+Math.random()*2.2,color:Math.random()<.5?'#ffd978':'#9a7bff',shape:Math.random()<.5?'spark':'flare'})}}
 for(let c of ecl.cuts){c.age+=dt;c.life-=dt;c.x+=c.dx*1150*dt;c.y+=c.dy*1150*dt;
  if(Math.random()<.9)particles.push({x:c.x+(Math.random()-.5)*30,y:c.y+(Math.random()-.5)*30,vx:-c.dx*3,vy:-c.dy*3,life:.35,max:.35,size:1.5+Math.random()*3,color:Math.random()<.5?'#ffffff':'#000000',shape:'flare'});
  for(let e of enemies){if(e.hp<=0||c.hit.has(e)||Math.hypot(e.x-c.x,e.y-c.y)>e.r+48)continue;c.hit.add(e);slice(e.x,e.y,c.a+1.25,e.r*5,9,.3);slice(e.x,e.y,c.a-1.25,e.r*3.6,6,.26);damage(e,c.dmg||ECL.cutDmg,e.x,e.y,'CUT','#fff6d8')}
  if(c.x<-80||c.x>W+80||c.y<-80||c.y>H+80)c.life=0}
 ecl.cuts=ecl.cuts.filter(c=>c.life>0);
 let ch=ecl.charge;if(ch){ch.t-=dt;let d=aimDirection();ch.a=Math.atan2(d.y,d.x);
  for(let i=0;i<4;i++){let q=Math.random()*TAU,R=56+Math.random()*78;particles.push({x:blue.x+Math.cos(q)*R,y:blue.y+Math.sin(q)*R,vx:-Math.cos(q)*R/12,vy:-Math.sin(q)*R/12-1.1,life:.35+Math.random()*.3,max:.65,size:2+Math.random()*3.4,color:['#fff3c4','#ffd978','#ff9d4d','#ff5a2a'][i%4],shape:'flare'})}
  shake=Math.max(shake,3);if(ch.t<=0){ecl.charge=null;ecl.lances.push({x:blue.x+d.x*46,y:blue.y+d.y*46,dx:d.x,dy:d.y,a:ch.a,age:0});ecl.blasts.push({x:blue.x+d.x*34,y:blue.y+d.y*34,age:0,life:.8,seed:Math.random()*100,r:150});ring(blue.x,blue.y,'#ffd978',150,'solar');ring(blue.x,blue.y,'#ff5a2a',110,'solar');burst(blue.x,blue.y,'#ffffff',26,10,'spark');burst(blue.x,blue.y,'#ff7a2d',42,13,'flare');blue.vx-=d.x*6;blue.vy-=d.y*6;shake=Math.max(shake,14);boomSound(false)}}
 for(let l of ecl.lances){l.age+=dt;let steps=3;for(let s=0;s<steps&&!l.done;s++){l.x+=l.dx*1050*dt/steps;l.y+=l.dy*1050*dt/steps;
   if(l.x<40||l.x>W-40||l.y<40||l.y>H-40||enemies.some(e=>e.hp>0&&Math.hypot(e.x-l.x,e.y-l.y)<e.r+20)){l.done=true;eclExplode(clamp(l.x,40,W-40),clamp(l.y,40,H-40))}}
  for(let i=0;i<3;i++)particles.push({x:l.x-l.dx*20+(Math.random()-.5)*16,y:l.y-l.dy*20+(Math.random()-.5)*16,vx:-l.dx*3+(Math.random()-.5)*3,vy:-l.dy*3+(Math.random()-.5)*3,life:.45,max:.45,size:2+Math.random()*3,color:['#ffd978','#ff8a3d','#ff3d1a'][i],shape:'flare'})}
 ecl.lances=ecl.lances.filter(l=>!l.done);
 for(let b of ecl.burns){b.t+=dt;while(b.ticks<ECL.burnTicks&&b.t>=b.ticks+1-1e-6&&b.e.hp>0&&state==='playing'){b.ticks++;damage(b.e,ECL.burnDmg,b.e.x,b.e.y,'BURN','#ff9d4d')}}
 ecl.burns=ecl.burns.filter(b=>b.ticks<ECL.burnTicks&&b.e.hp>0);
 let dm=ecl.dom;if(dm&&state==='playing'){dm.t+=dt;
  ecl.spawn-=dt;while(ecl.spawn<=0){ecl.spawn+=fx==='low'?.16:fx==='medium'?.085:.045;slice(Math.random()*W,Math.random()*H,Math.random()*Math.PI,140+Math.random()*520,2+Math.random()*5,.2+Math.random()*.16)}
  // Everything hostile is cut, wherever it is: enemies take damage and their shots are sliced out of the air.
  for(let q of enemyShots){burst(q.x,q.y,'#fff6d8',14,7,'shard');slice(q.x,q.y,Math.random()*Math.PI,130,5,.22)}enemyShots=[];
  let total=Math.round(ECL.domDur/ECL.domTick);
  while(dm.ticks<total&&dm.t>=(dm.ticks+1)*ECL.domTick-1e-6&&state==='playing'){dm.ticks++;playDismantleCut(.3);for(let e of enemies){if(e.hp<=0)continue;let a=Math.random()*Math.PI;for(let i=0;i<3;i++)slice(e.x+(Math.random()-.5)*e.r,e.y+(Math.random()-.5)*e.r,a+i*1.05,e.r*3+Math.random()*80,7,.28);damage(e,ECL.domDmg,e.x+(Math.random()-.5)*50,e.y,'ECLIPSE','#fff6d8');}}
  if(dm.ticks>=total){ecl.dom=null;ring(W/2,H/2,'#fff6d8',700,'plain');toast('MALEVOLENT SHRINE FADES');if(state==='playing')setMusic('battle')}}}
{const _fp=firePrimary,_sk=useSkill,_pow=useSkinAbility,_up=update,_snap=snapReady,_hud=updateHud,_dmg=damage;
 firePrimary=function(){if(!isEcl())return _fp();if(state==='playing'&&weaponCd<=0&&!(ecl.domCharge>0)&&!ecl.charge&&!ecl.flurry)eclCut()};
 useSkill=function(){if(!isEcl())return _sk();if(state==='playing'&&skillCd<=0&&!(ecl.domCharge>0)&&!ecl.charge)eclLance()};
 useSkinAbility=function(){if(!isEcl())return _pow();if(state==='playing'&&skinAbilityCd<=0&&!ecl.charge)eclDomain()};
 update=function(dt){_up(dt);eclipseUpdate(dt)};
 snapReady=function(){let s=_snap();if(isEcl())s.skill=skillCd<=0;return s};
 updateHud=function(){_hud();if(!isEcl())return;let cd=v=>v>0?v.toFixed(1)+'s':'READY';
  $('controlHint').textContent='J DISMANTLE · K OPEN FURNACE · Q MALEVOLENT SHRINE · SPACE DASH';$('weaponHud').textContent='WEAPONS SEALED';
  $('skillHud').textContent='J DISMANTLE '+cd(weaponCd)+' · K OPEN FURNACE '+cd(skillCd);
  $('skinAbilityHud').textContent='Q MALEVOLENT SHRINE · '+(ecl.domCharge>0?'CHARGING '+ecl.domCharge.toFixed(1)+'s':ecl.dom?'ACTIVE '+Math.max(0,ECL.domDur-ecl.dom.t).toFixed(1)+'s':cd(skinAbilityCd));
  $('skinPassiveHud').textContent='PASSIVE · 200 HP · 30% DODGE · THE DISGRACED ONE'+(ecl.disgrace?' · SURGE '+ecl.disgrace.t.toFixed(1)+'s':'')+(ecl.flurry?' · FLURRY':'')};
 // Passive (King of Curses): 30% chance to dodge incoming damage.
 damage=function(t,a,x,y,l,c){if(isEcl()&&t===blue){
   if(Math.random()<.3){texts.push({x:blue.x+(Math.random()-.5)*30,y:blue.y-44,text:'EVADED',color:'#ffffff',life:.7});ring(blue.x,blue.y,'#ff1f4f',80,'plain');burst(blue.x,blue.y,'#ff4d75',12,5,'shard');return}}
  _dmg(t,a,x,y,l,c);if(state==='over'&&musicTrack==='eclipse')setMusic('battle')}}

/* --- visuals --- */
function drawSukunaEye(cx,cy,s,flip=1){ctx.save();ctx.translate(cx,cy);ctx.scale(flip,1);ctx.fillStyle='#4da3ff';ctx.beginPath();ctx.ellipse(0,0,s*.115,s*.06,-.18,0,TAU);ctx.fill();ctx.fillStyle='#0a3f88';ctx.beginPath();ctx.arc(0,0,s*.032,0,TAU);ctx.fill();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(s*.025,-s*.018,s*.012,0,TAU);ctx.fill();ctx.strokeStyle='#07060a';ctx.lineWidth=s*.025;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-s*.11,-s*.015);ctx.quadraticCurveTo(0,-s*.075,s*.11,s*.01);ctx.stroke();ctx.restore();}
function drawSukunaFace(cx,cy,s,flip=1){ctx.save();ctx.translate(cx,cy);ctx.scale(flip,1);ctx.fillStyle='#f1e3d9';ctx.beginPath();ctx.ellipse(0,.02*s,.36*s,.45*s,0,0,TAU);ctx.fill();
 // black hair sweeping over the crown + sides
 ctx.strokeStyle='#07050a';ctx.lineWidth=.055*s;ctx.lineCap='round';for(let i=-3;i<=3;i++){let u=i/3;ctx.beginPath();ctx.moveTo(u*.25*s,-.34*s);ctx.quadraticCurveTo(u*.55*s,-.52*s,u*.45*s,-.12*s);ctx.stroke();ctx.beginPath();ctx.moveTo(u*.25*s,-.32*s);ctx.quadraticCurveTo(-.42*s,-.1*s+u*.08*s,-.38*s,.1*s+u*.04*s);ctx.stroke();}
 drawSukunaEye(-.115*s,0,s);drawSukunaEye(.115*s,0,s);ctx.strokeStyle='#05040a';ctx.lineWidth=.035*s;ctx.beginPath();ctx.moveTo(-.20*s,-.075*s);ctx.quadraticCurveTo(-.11*s,-.12*s,0,-.075*s);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-.075*s);ctx.quadraticCurveTo(.11*s,-.12*s,.20*s,-.075*s);ctx.stroke();ctx.strokeStyle='rgba(90,45,55,.45)';ctx.lineWidth=.012*s;ctx.beginPath();ctx.moveTo(0,.02*s);ctx.lineTo(-.015*s,.10*s);ctx.lineTo(.015*s,.10*s);ctx.stroke();ctx.strokeStyle='#9b1530';ctx.lineWidth=.028*s;ctx.beginPath();ctx.arc(0,.12*s,.07*s,.15,Math.PI-.15);ctx.stroke();ctx.strokeStyle='rgba(122,18,42,.62)';ctx.lineWidth=.014*s;ctx.beginPath();ctx.moveTo(-.27*s,.16*s);ctx.quadraticCurveTo(-.31*s,.28*s,-.22*s,.36*s);ctx.moveTo(.27*s,.16*s);ctx.quadraticCurveTo(.31*s,.28*s,.22*s,.36*s);ctx.stroke();ctx.restore();}
function drawSukunaArm(angle,reach,phase,side=1){ctx.save();ctx.rotate(angle);let swing=Math.sin(elapsed*1.45+phase)*.16*side,w=reach*.065;ctx.strokeStyle='#07050a';ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(reach*.12,0);ctx.quadraticCurveTo(reach*.48,swing*reach,reach*.78,swing*reach*.25);ctx.lineTo(reach*.94,swing*reach*.12);ctx.stroke();ctx.strokeStyle='rgba(214,31,61,.34)';ctx.lineWidth=w*.28;ctx.beginPath();ctx.moveTo(reach*.16,0);ctx.quadraticCurveTo(reach*.48,swing*reach,reach*.82,swing*reach*.25);ctx.stroke();ctx.strokeStyle='#05040a';ctx.lineWidth=w*.30;for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(reach*.94,swing*reach*.12+i*w*.38);ctx.quadraticCurveTo(reach*1.02,swing*reach*.12+i*w*.5,reach*1.12,swing*reach*.12+i*w*.32);ctx.stroke();}ctx.restore();}
function crescent(R,half,thick){ctx.beginPath();ctx.arc(0,0,R,-half,half);ctx.quadraticCurveTo(2*(R-thick)-R*Math.cos(half),0,R*Math.cos(half),-R*Math.sin(half));ctx.closePath()}
function corona(x,y,r,reach,n,spin,alpha){ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
 let g=ctx.createRadialGradient(0,0,r*.9,0,0,r+reach);g.addColorStop(0,'rgba(255,240,200,'+.8*alpha+')');g.addColorStop(.25,'rgba(255,190,80,'+.38*alpha+')');g.addColorStop(.6,'rgba(118,80,255,'+.2*alpha+')');g.addColorStop(1,'rgba(118,80,255,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r+reach,0,TAU);ctx.fill();ctx.beginPath();
 for(let i=0;i<n;i++){let q=spin+i*TAU/n,len=r+reach*(.45+.55*Math.abs(Math.sin(i*2.7+elapsed*2.2))),w=2.1/n;ctx.moveTo(Math.cos(q-w)*r,Math.sin(q-w)*r);ctx.quadraticCurveTo(Math.cos(q+w*1.6)*(r+len)*.5,Math.sin(q+w*1.6)*(r+len)*.5,Math.cos(q+w*.8)*len,Math.sin(q+w*.8)*len);ctx.lineTo(Math.cos(q+w)*r,Math.sin(q+w)*r)}
 ctx.fill();ctx.restore()}
function drawEclBack(b){let t=elapsed,r=b.r,x=b.x,y=b.y;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 let tr=b.trail;for(let i=1;i<tr.length;i++){let f=i/tr.length;ctx.globalAlpha=.32*f;ctx.strokeStyle=i%2?'#ffb3c2':'#ff4d75';ctx.lineWidth=1.5+r*f*.55;ctx.beginPath();ctx.moveTo(tr[i-1].x,tr[i-1].y);ctx.lineTo(tr[i].x,tr[i].y);ctx.stroke();}ctx.globalAlpha=1;
 // Pink cursed aura + animated glow sparks. No facial or limb overlays.
 let aura=ctx.createRadialGradient(x,y,r*.35,x,y,r*2.35);aura.addColorStop(0,'rgba(255,143,184,.32)');aura.addColorStop(.42,'rgba(255,77,117,.17)');aura.addColorStop(1,'rgba(255,23,79,0)');ctx.fillStyle=aura;ctx.beginPath();ctx.arc(x,y,r*2.35,0,TAU);ctx.fill();
 let sparkN=fxCount(14,6);for(let i=0;i<sparkN;i++){let a=t*.55+i*TAU/sparkN,rr=r+14+Math.sin(t*2+i)*5,px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;ctx.globalAlpha=.25+.35*(.5+.5*Math.sin(t*3+i));ctx.fillStyle=i%3?'#ffb3c2':'#ff4d75';ctx.beginPath();ctx.arc(px,py,1.2+(i%2)*.8,0,TAU);ctx.fill();}ctx.globalAlpha=1;
 ctx.strokeStyle='rgba(255,179,194,.45)';ctx.lineWidth=1.3;ctx.shadowBlur=14;ctx.shadowColor='#ff4d75';ctx.beginPath();ctx.arc(x,y,r+8+Math.sin(t*3)*1.5,0,TAU);ctx.stroke();ctx.shadowBlur=0;ctx.restore();}
function drawEclFront(b){let t=elapsed,r=b.r,pulse=.5+.5*Math.sin(t*4);ctx.save();ctx.translate(b.x,b.y);ctx.globalCompositeOperation='source-over';ctx.shadowBlur=0;
 // Dark core + clean white outer ring. Pink aura comes from drawEclBack; no facial rendering.
 ctx.fillStyle='#05040a';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
 ctx.shadowBlur=14+pulse*10;ctx.shadowColor='#ff4d75';ctx.strokeStyle='#ffffff';ctx.lineWidth=1.9;ctx.beginPath();ctx.arc(0,0,r-1,0,TAU);ctx.stroke();ctx.shadowBlur=0;
 if(b.hitFlash>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.45;ctx.strokeStyle='#ffffff';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(0,0,r+3,0,TAU);ctx.stroke();ctx.globalAlpha=1;}ctx.restore();}
{const _db=drawBall;drawBall=function(b,isBlue){let on=isBlue&&isEcl()&&state!=='menu'&&state!=='stages';if(on)drawEclBack(b);_db(b,isBlue);if(on)drawEclFront(b)}}
function drawDomainSky(){let d=ecl.dom,t=elapsed,k=Math.min(1,d.t/.6)*Math.min(1,(ECL.domDur-d.t)/.8+.15),cx=W/2,horizon=H*.555,sunY=horizon-H*.105;ctx.save();
 ctx.globalAlpha=k;
 /* ── blood-red sky: deep crimson overhead, molten scarlet at the horizon ── */
 let sky=ctx.createLinearGradient(0,0,0,horizon);
 sky.addColorStop(0,'#1b0209');sky.addColorStop(.2,'#4a0714');sky.addColorStop(.44,'#8c1224');sky.addColorStop(.66,'#c02632');sky.addColorStop(.84,'#ef5546');sky.addColorStop(.95,'#ff9a70');sky.addColorStop(1,'#8d1220');
 ctx.fillStyle=sky;ctx.fillRect(-40,-40,W+80,horizon+80);
 /* ── slow horizontal cloud strata ── */
 let band=(y,h,a,col,seed,span)=>{let x0=((t*(4+(seed%5)*1.4)+seed*137)%(W+span*2))-span;ctx.globalAlpha=a*k;ctx.fillStyle=col;ctx.beginPath();for(let j=0;j<7;j++){let bx=x0+j*span*.72+Math.sin(j*2.1+seed)*24,by=y+Math.sin(j*1.7+seed*1.7)*4,rw=span*(.24+.1*Math.sin(j*1.3+seed)),rh=Math.max(2,h*(.7+.35*Math.sin(j*2.3+seed)));ctx.ellipse(bx,by,rw,rh,0,0,TAU)}ctx.fill()};
 let dn=fxCount(11,6);for(let i=0;i<dn;i++){let p=(i+.5)/dn;band(horizon*(.07+p*.68),5+((i*31)%16),.20+.05*Math.sin(t*.35+i*2),i%2?'rgba(45,0,10,1)':'rgba(120,10,24,1)',i*13+7,W*.24)}
 /* ── veiled blood sun low on the horizon ── */
 ctx.globalAlpha=k;let halo=ctx.createRadialGradient(cx,sunY,H*.008,cx,sunY,H*.46);
 halo.addColorStop(0,'rgba(255,214,160,.72)');halo.addColorStop(.16,'rgba(255,128,86,.46)');halo.addColorStop(.48,'rgba(200,40,40,.18)');halo.addColorStop(1,'rgba(120,10,20,0)');
 ctx.fillStyle=halo;ctx.fillRect(cx-W*.5,sunY-H*.5,W,H);
 let sunR=H*.058,sg=ctx.createRadialGradient(cx-sunR*.3,sunY-sunR*.32,2,cx,sunY,sunR);
 sg.addColorStop(0,'#ffe1b4');sg.addColorStop(.38,'#ff8a5c');sg.addColorStop(.72,'#c42a2c');sg.addColorStop(1,'#590912');
 ctx.fillStyle=sg;ctx.beginPath();ctx.arc(cx,sunY,sunR,0,TAU);ctx.fill();
 ctx.globalAlpha=.65*k;ctx.strokeStyle='#ffd2a8';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,sunY,sunR+.8,0,TAU);ctx.stroke();
 /* lit cloud rims drifting in front of the sun */
 let ln=fxCount(7,4);for(let i=0;i<ln;i++){let y=horizon*(.34+((i*29)%44)/1000*6)+sunR*.9+Math.sin(t*.22+i)*4;band(y,4+((i*17)%11),.13+.04*Math.sin(t*.5+i*2),i%3?'rgba(255,150,115,1)':'rgba(255,206,166,1)',i*23+3,W*.3)}
 /* ── warm haze hugging the horizon ── */
 ctx.globalAlpha=k;let haze=ctx.createLinearGradient(0,horizon-H*.12,0,horizon+H*.03);
 haze.addColorStop(0,'rgba(255,120,88,0)');haze.addColorStop(.55,'rgba(255,150,112,.17)');haze.addColorStop(1,'rgba(95,10,24,0)');
 ctx.fillStyle=haze;ctx.fillRect(-40,horizon-H*.12,W+80,H*.15+40);
 /* ── charcoal ridge line ── */
 ctx.fillStyle='#160208';ctx.beginPath();ctx.moveTo(-40,horizon+34);
 for(let x=-40;x<=W+40;x+=W/26){let n=Math.sin(x*.031+1.3)*.55+Math.sin(x*.083+3.6)*.3;ctx.lineTo(x,horizon-7-n*10)}
 ctx.lineTo(W+40,horizon+34);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(4,0,4,.55)';ctx.fillRect(-40,horizon-2,W+80,4);
 /* ── still cobalt water ── */
 let water=ctx.createLinearGradient(0,horizon,0,H+40);
 water.addColorStop(0,'#16071a');water.addColorStop(.06,'#1b2449');water.addColorStop(.26,'#0e4f9a');water.addColorStop(.58,'#0a7ccb');water.addColorStop(.84,'#129fe0');water.addColorStop(1,'#2fc2f0');
 ctx.fillStyle=water;ctx.fillRect(-40,horizon,W+80,H-horizon+80);
 /* scarlet reflection bleeding into the water */
 let rr=ctx.createLinearGradient(0,horizon,0,horizon+H*.34);
 rr.addColorStop(0,'rgba(255,135,95,.34)');rr.addColorStop(.22,'rgba(210,55,55,.18)');rr.addColorStop(1,'rgba(80,20,70,0)');
 ctx.fillStyle=rr;ctx.fillRect(-40,horizon,W+80,H*.34);
 /* sun glitter path */
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 for(let i=0;i<fxCount(9,5);i++){let y=horizon+8+i*((H-horizon)/9.5),w=(26+i*12)*(.65+.35*Math.sin(t*1.3+i));ctx.globalAlpha=k*(.19-i*.015)*(.6+.4*Math.sin(t*2.1+i*1.7));ctx.fillStyle=i%2?'#ffb089':'#ffe0b8';ctx.beginPath();ctx.ellipse(cx+Math.sin(t*.7+i*1.2)*12,y,w,1.6+i*.35,0,0,TAU);ctx.fill()}
 /* animated current lines */
 let rn=fxCount(24,12);for(let i=0;i<rn;i++){let p=(i+.35)/rn,y=horizon+14+p*p*(H-horizon),x=((i*167+t*(7+p*22))%(W+260))-130,len=(34+((i*71)%170))*(.35+p),amp=1.5+p*4;ctx.globalAlpha=k*(.05+.055*p);ctx.strokeStyle=i%3?'#a8ecff':'#ffffff';ctx.lineWidth=.7+p*1.1;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len*.5,y-amp,x+len,y);ctx.stroke()}
 ctx.restore();
 /* ── black shards breaking the surface ── */
 let spike=(x,by,h,w,seed)=>{let tip=x+Math.sin(seed*2.3+1)*w*.16;ctx.globalAlpha=k;ctx.fillStyle='#070105';ctx.beginPath();ctx.moveTo(x-w/2,by);ctx.quadraticCurveTo(x-w*.28,by-h*.36,x-w*.1,by-h*.62);ctx.lineTo(tip,by-h);ctx.quadraticCurveTo(x+w*.22,by-h*.48,x+w/2,by);ctx.closePath();ctx.fill();
  /* mirrored shard in the water */
  ctx.globalAlpha=k*.3;ctx.fillStyle='#03010a';ctx.beginPath();ctx.moveTo(x-w/2,by);ctx.quadraticCurveTo(x-w*.28,by+h*.26,x-w*.08,by+h*.46);ctx.lineTo(tip+Math.sin(seed)*w*.1,by+h*.62);ctx.quadraticCurveTo(x+w*.2,by+h*.3,x+w/2,by);ctx.closePath();ctx.fill();
  ctx.globalAlpha=k*.24;ctx.strokeStyle='#bff4ff';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,by,.5*w,2.2+seed%3,0,0,TAU);ctx.stroke()};
 let spikes=[[.042,.70,28,.028],[.085,.82,46,.04],[.128,.93,66,.05],[.178,.77,21,.022],[.022,.94,50,.038],[.215,.99,60,.045],[.792,.78,24,.024],[.842,.90,55,.044],[.892,.80,36,.034],[.932,.95,70,.052],[.972,.84,40,.036],[.748,.98,46,.036]];
 spikes.forEach((s,i)=>spike(W*s[0],H*s[1],s[2]*(H/720),W*s[3],i+3));
 /* ── dead trees framing the arena ── */
 let tree=(x,y,h,lean,seed)=>{let paint=mir=>{ctx.save();ctx.translate(x,y);ctx.scale(1,mir?-.5:1);ctx.globalAlpha=mir?k*.24:k;ctx.strokeStyle=mir?'#05010a':'#080105';ctx.lineCap='round';
  let grow=(x0,y0,ang,len,w,dep)=>{let x1=x0+Math.cos(ang)*len,y1=y0-Math.sin(ang)*len;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(x0+Math.cos(ang)*len*.5+Math.sin(seed+dep)*len*.13,y0-Math.sin(ang)*len*.5,x1,y1);ctx.stroke();
   if(dep<=0)return;grow(x1,y1,ang+.42+Math.sin(seed+dep*1.7)*.26,len*.66,w*.62,dep-1);grow(x1,y1,ang-.38+Math.cos(seed+dep*2.1)*.24,len*.58,w*.58,dep-1);if(dep===2&&seed%2>1)grow(x1,y1,ang+.1,len*.5,w*.42,dep-1)};
  grow(0,0,Math.PI/2+lean,h*.44,Math.max(2.4,h*.022),3);ctx.restore()};paint(false);paint(true)};
 tree(W*.045,horizon+2,H*.33,-.06,4);tree(W*.112,horizon+2,H*.26,.08,9);tree(W*.952,horizon+2,H*.36,.05,12);tree(W*.888,horizon+2,H*.25,-.09,17);
 /* ── darken the HUD shelf so the bottom readouts stay legible ── */
 ctx.globalAlpha=k;let shelf=ctx.createLinearGradient(0,H*.8,0,H);
 shelf.addColorStop(0,'rgba(2,6,20,0)');shelf.addColorStop(.5,'rgba(2,6,20,.2)');shelf.addColorStop(1,'rgba(2,6,20,.46)');
 ctx.fillStyle=shelf;ctx.fillRect(-40,H*.8,W+80,H*.2+40);
 /* ── soft red vignette + rising embers ── */
 ctx.globalAlpha=k;let vig=ctx.createRadialGradient(cx,H*.48,H*.18,cx,H*.48,W*.7);
 vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(.68,'rgba(18,0,4,.12)');vig.addColorStop(1,'rgba(5,0,2,.5)');
 ctx.fillStyle=vig;ctx.fillRect(-40,-40,W+80,H+80);
 ctx.save();ctx.globalCompositeOperation='lighter';let en=fxCount(26,12);
 for(let i=0;i<en;i++){let ph=(t*(.035+.045*(i%5))+i/en)%1,x=(i*149%W)+Math.sin(t*.35+i*1.7)*24,y=H+20-ph*(H+120);ctx.globalAlpha=k*Math.sin(ph*Math.PI)*(.30+.30*Math.sin(t*3+i*2.1));ctx.fillStyle=i%3?'#ff6a3d':'#ffd0a0';ctx.beginPath();ctx.arc(x,y,1+(i%3)*.7,0,TAU);ctx.fill()}
 ctx.restore();ctx.restore()}
{const _da=drawArena;drawArena=function(){_da();if(ecl.dom&&state!=='menu'&&state!=='stages')drawDomainSky()}}
function drawEclipseEffects(){let t=elapsed;ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 for(let b of ecl.burns){let e=b.e;ctx.save();ctx.translate(e.x,e.y);ctx.globalCompositeOperation='lighter';for(let i=0;i<11;i++){let q=i*TAU/11+t*.8,x=Math.cos(q)*e.r*.9,y=Math.sin(q)*e.r*.9,h=20+16*Math.abs(Math.sin(t*9+i*1.7)),g=ctx.createLinearGradient(x,y,x,y-h);g.addColorStop(0,'rgba(255,230,150,.9)');g.addColorStop(.5,'rgba(255,120,60,.6)');g.addColorStop(1,'rgba(118,80,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-6,y);ctx.quadraticCurveTo(x-5,y-h*.5,x+Math.sin(t*7+i)*5,y-h);ctx.quadraticCurveTo(x+5,y-h*.5,x+6,y);ctx.closePath();ctx.fill()}ctx.restore()}
 for(let c of ecl.cuts){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);let grow=Math.min(1,.45+c.age*5);ctx.scale(grow,grow);ctx.globalCompositeOperation='source-over';ctx.shadowBlur=18;ctx.shadowColor='#ffffff';ctx.fillStyle='#000000';ctx.strokeStyle='#ffffff';ctx.lineWidth=1.4;
  for(let i=4;i>=0;i--){ctx.save();ctx.translate(-i*24-52,0);ctx.globalAlpha=i?.42*(1-i/5):1;crescent(78-i*3,1.3,30-i*3);ctx.fill();ctx.stroke();ctx.restore()}
  ctx.translate(-52,0);ctx.globalAlpha=1;crescent(76,1.18,13);ctx.fill();ctx.stroke();for(let i=-2;i<=2;i++){ctx.globalAlpha=.55;ctx.beginPath();ctx.moveTo(30-Math.abs(i)*14,i*26);ctx.lineTo(-60-((t*600+i*37)%50),i*26);ctx.stroke()}ctx.restore()}
 let ch=ecl.charge;if(ch){let p=1-ch.t/ch.max;ctx.save();ctx.translate(blue.x,blue.y);ctx.globalCompositeOperation='lighter';
  for(let i=0;i<18;i++){let q=i*TAU/18+t*3.2,rr=30+20*Math.sin(t*9+i*1.7),h=28+36*Math.abs(Math.sin(t*11+i*1.3))*(.5+.5*p),fg=ctx.createLinearGradient(Math.cos(q)*rr,Math.sin(q)*rr,Math.cos(q)*rr,Math.sin(q)*rr-h);fg.addColorStop(0,'rgba(255,220,120,.85)');fg.addColorStop(.45,'rgba(255,110,40,.5)');fg.addColorStop(1,'rgba(255,40,0,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(Math.cos(q)*rr-7,Math.sin(q)*rr);ctx.quadraticCurveTo(Math.cos(q)*rr-4,Math.sin(q)*rr-h*.5,Math.cos(q)*rr+Math.sin(t*8+i)*6,Math.sin(q)*rr-h);ctx.quadraticCurveTo(Math.cos(q)*rr+5,Math.sin(q)*rr-h*.5,Math.cos(q)*rr+7,Math.sin(q)*rr);ctx.closePath();ctx.fill()}
  let cr=18+30*p,cg=ctx.createRadialGradient(0,0,0,0,0,cr);cg.addColorStop(0,'rgba(255,255,240,'+(.55+.45*p)+')');cg.addColorStop(.35,'rgba(255,210,110,.9)');cg.addColorStop(.7,'rgba(255,90,30,.55)');cg.addColorStop(1,'rgba(255,40,0,0)');ctx.fillStyle=cg;ctx.beginPath();ctx.arc(0,0,cr,0,TAU);ctx.fill();
  ctx.rotate(ch.a);ctx.shadowBlur=24;ctx.shadowColor='#ffd978';
  ctx.strokeStyle='#ffd978';ctx.globalAlpha=.25+.4*p;ctx.lineWidth=2;ctx.setLineDash([14,10]);ctx.beginPath();ctx.moveTo(100,0);ctx.lineTo(620,0);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
  ctx.strokeStyle='#fff6d8';ctx.lineWidth=5;ctx.beginPath();ctx.arc(18-14*p,0,62,-1.15,1.15);ctx.stroke();ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(18-14*p+62*Math.cos(1.15),-62*Math.sin(1.15));ctx.lineTo(38-34*p,0);ctx.lineTo(18-14*p+62*Math.cos(1.15),62*Math.sin(1.15));ctx.stroke();
  drawLanceShape(48-28*p,.55+.45*p);ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(104-28*p,0,3+11*p,0,TAU);ctx.fill();
  for(let i=0;i<3;i++){let k=(t*1.4+i/3)%1;ctx.globalAlpha=(1-k)*.45*p;ctx.strokeStyle=i?'#ff9d4d':'#fff3c4';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,30+k*90,0,TAU);ctx.stroke()}ctx.globalAlpha=1;ctx.restore()}
 for(let l of ecl.lances){ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.a);ctx.globalCompositeOperation='lighter';
  let g=ctx.createLinearGradient(-260,0,0,0);g.addColorStop(0,'rgba(120,10,0,0)');g.addColorStop(.6,'rgba(255,110,40,.6)');g.addColorStop(1,'rgba(255,240,190,.95)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(12,-26);ctx.quadraticCurveTo(-90,-24,-260,0);ctx.quadraticCurveTo(-90,24,12,26);ctx.closePath();ctx.fill();
  ctx.lineWidth=2.5;for(let s=-1;s<=1;s+=2){ctx.strokeStyle=s<0?'#ffd978':'#ff5a2a';ctx.beginPath();for(let x=0;x>-190;x-=6){let y=Math.sin(x*.07+l.age*30)*22*s*(1+x/220);ctx[x?'lineTo':'moveTo'](x,y)}ctx.stroke()}
  ctx.shadowBlur=30;ctx.shadowColor='#ffd978';ctx.translate(-30,0);drawLanceShape(0,1);ctx.restore()}
 for(let b of ecl.booms){let k=b.age/b.life,o=1-Math.pow(1-Math.min(1,k*2.6),3),R=ECL.lanceR;ctx.save();ctx.translate(b.x,b.y);ctx.globalCompositeOperation='lighter';
  let g=ctx.createRadialGradient(0,0,0,0,0,R*(.25+.8*o));g.addColorStop(0,'rgba(255,255,255,'+(1-k)+')');g.addColorStop(.3,'rgba(255,210,100,'+.85*(1-k)+')');g.addColorStop(.65,'rgba(255,90,50,'+.5*(1-k)+')');g.addColorStop(1,'rgba(120,10,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R*(.25+.8*o),0,TAU);ctx.fill();
  ctx.shadowBlur=26;ctx.shadowColor='#ffd978';for(let i=0;i<3;i++){let q=Math.max(0,o-i*.16);ctx.globalAlpha=(1-k)*(1-i*.25);ctx.strokeStyle=['#ffffff','#ffd978','#ff5a2a'][i];ctx.lineWidth=(1-k)*(16-i*4)+1;ctx.beginPath();ctx.arc(0,0,R*q,0,TAU);ctx.stroke()}
  ctx.globalAlpha=1-k;ctx.fillStyle='#fff6d8';for(let i=0;i<14;i++){let q=b.seed+i*TAU/14+b.age*.5,len=R*(.7+.55*Math.abs(Math.sin(i*5.1+b.seed)))*o;ctx.beginPath();ctx.moveTo(Math.cos(q-.045)*24,Math.sin(q-.045)*24);ctx.lineTo(Math.cos(q)*len,Math.sin(q)*len);ctx.lineTo(Math.cos(q+.045)*24,Math.sin(q+.045)*24);ctx.closePath();ctx.fill()}
  /* pillar of falling starlight */
  let w=70*(1-k)+4,pg=ctx.createLinearGradient(-w,0,w,0);pg.addColorStop(0,'rgba(255,200,90,0)');pg.addColorStop(.5,'rgba(255,250,225,'+(1-k)+')');pg.addColorStop(1,'rgba(255,200,90,0)');ctx.globalAlpha=1;ctx.fillStyle=pg;ctx.fillRect(-w,-H,w*2,H);
  if(k<.18){ctx.globalAlpha=(1-k/.18)*.55;ctx.fillStyle='#fff6d8';ctx.fillRect(-b.x-40,-b.y-40,W+80,H+80)}ctx.restore()}
 for(let s of ecl.scorches){let k=s.age/s.life,o=1-Math.pow(1-Math.min(1,k*4),3);ctx.save();ctx.translate(s.x,s.y);ctx.globalAlpha=(1-k)*.65*o;let g=ctx.createRadialGradient(0,0,0,0,0,s.r);g.addColorStop(0,'rgba(12,3,0,.85)');g.addColorStop(.55,'rgba(26,7,2,.55)');g.addColorStop(1,'rgba(44,12,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,s.r,0,TAU);ctx.fill();
  ctx.globalCompositeOperation='lighter';for(let i=0;i<10;i++){let q=s.seed+i*TAU/10+k*1.6,rr=s.r*(.2+.6*Math.abs(Math.sin(i*3.7+s.seed)));ctx.globalAlpha=(1-k)*.4*Math.abs(Math.sin(t*3+i+s.seed));ctx.fillStyle=i%2?'#ff5a2a':'#ffb45a';ctx.beginPath();ctx.arc(Math.cos(q)*rr,Math.sin(q)*rr,1.5+i%3,0,TAU);ctx.fill()}ctx.restore()}
 for(let b of ecl.blasts){let k=b.age/b.life,o=1-Math.pow(1-Math.min(1,k*3),3),R=b.r;ctx.save();ctx.translate(b.x,b.y);ctx.globalCompositeOperation='lighter';
  let g=ctx.createRadialGradient(0,0,0,0,0,R*(.3+.9*o));g.addColorStop(0,'rgba(255,255,235,'+(1-k)+')');g.addColorStop(.25,'rgba(255,220,120,'+.9*(1-k)+')');g.addColorStop(.55,'rgba(255,110,40,'+.55*(1-k)+')');g.addColorStop(1,'rgba(120,10,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R*(.3+.9*o),0,TAU);ctx.fill();
  for(let i=0;i<14;i++){let q=b.seed+i*TAU/14+t*1.5,len=R*(.4+.5*Math.abs(Math.sin(i*4.1+b.seed)))*o;ctx.globalAlpha=(1-k)*.6;let fg=ctx.createLinearGradient(0,0,Math.cos(q)*len,Math.sin(q)*len);fg.addColorStop(0,'rgba(255,240,190,.9)');fg.addColorStop(1,'rgba(255,60,0,0)');ctx.strokeStyle=fg;ctx.lineWidth=2+3*Math.abs(Math.sin(i*2.3+b.age*6));ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(Math.cos(q+.3)*len*.6,Math.sin(q+.3)*len*.6,Math.cos(q)*len,Math.sin(q)*len);ctx.stroke()}
  ctx.restore()}
 ctx.globalCompositeOperation='source-over';ctx.strokeStyle='#ffffff';ctx.lineWidth=1.15;for(let s of ecl.slices){let _sc='#000000',k=s.life/s.max,g=Math.min(1,(1-k)*3.5),c=Math.cos(s.a),n=Math.sin(s.a),L=s.len/2,w=s.w*k,x0=s.x-c*L,y0=s.y-n*L,x1=x0+c*s.len*g,y1=y0+n*s.len*g,mx=(x0+x1)/2,my=(y0+y1)/2;
  ctx.shadowBlur=12;ctx.shadowColor='#ffffff';
  ctx.globalAlpha=k*.55;ctx.fillStyle=_sc;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(mx-n*w*2.4,my+c*w*2.4);ctx.lineTo(x1,y1);ctx.lineTo(mx+n*w*2.4,my-c*w*2.4);ctx.closePath();ctx.fill();ctx.stroke();}
 ctx.shadowBlur=0;ctx.restore()}
function drawLanceShape(x,s){ctx.save();ctx.translate(x,0);ctx.scale(s,s);ctx.fillStyle='#fff6d8';ctx.beginPath();ctx.moveTo(-40,-3);ctx.lineTo(34,-4);ctx.lineTo(28,-15);ctx.lineTo(72,0);ctx.lineTo(28,15);ctx.lineTo(34,4);ctx.lineTo(-40,3);ctx.closePath();ctx.fill();
 ctx.fillStyle='#ffd978';for(let i=-1;i<=1;i+=2){ctx.beginPath();ctx.moveTo(-26,i*3);ctx.lineTo(-52,i*16);ctx.lineTo(-40,i*3);ctx.closePath();ctx.fill()}ctx.restore()}
{const _dw=drawWeaponEffects;drawWeaponEffects=function(){_dw();if(state!=='menu'&&state!=='stages')drawEclipseEffects()}}
// Screen-space title card and duration bar for the ultimate.
function drawDomainHud(){let d=ecl.dom,T=d.t;ctx.save();ctx.setTransform(RS,0,0,RS,0,0);ctx.textAlign='center';
 let left=clamp(1-T/ECL.domDur,0,1);ctx.shadowBlur=14;ctx.shadowColor='#ffd978';ctx.fillStyle='#1a0d3acc';ctx.fillRect(CW/2-180,104,360,5);ctx.fillStyle='#ffd978';ctx.fillRect(CW/2-180*left,104,360*left,5);ctx.font='bold 11px Segoe UI';ctx.fillStyle='#fff6d8';ctx.fillText('MALEVOLENT SHRINE  ·  '+Math.max(0,ECL.domDur-T).toFixed(1)+'s',CW/2,124);
 if(T<1.5){let a=T<.2?T/.2:T>1.1?(1.5-T)/.4:1,y=CH*.74,sl=1-Math.pow(1-clamp(T/.35,0,1),3);ctx.globalAlpha=a*.85;ctx.fillStyle='#05020f';ctx.fillRect(0,y-58,CW*sl,112);ctx.globalAlpha=a;ctx.fillStyle='#ffd978';ctx.fillRect(0,y-58,CW*sl,2);ctx.fillRect(CW*(1-sl),y+52,CW*sl,2);
  ctx.font='bold 13px Segoe UI';ctx.fillStyle='#c9b8ff';ctx.fillText('K I N G   O F   C U R S E S',CW/2,y-26);ctx.shadowBlur=34;ctx.font='900 '+Math.round(52+10*(1-sl))+'px Segoe UI';ctx.fillStyle='#ffffff';ctx.fillText('MALEVOLENT SHRINE',CW/2,y+30)}
 if(T<.35){ctx.globalAlpha=(1-T/.35)*flashMul();ctx.fillStyle='#fff6d8';ctx.fillRect(0,0,CW,CH)}ctx.restore()}
{const _r=render;render=function(){_r();if(ecl.dom&&state==='playing')drawDomainHud()}}


/* ===== TRAINING STAGE (stage 0) · three still dummies for damage testing ===== */
let train={last:0,total:0,taken:0,hits:[]};
function trainPanelUpdate(){train.hits=train.hits.filter(h=>elapsed-h.t<=5);$('tLast').textContent=train.last;$('tTotal').textContent=train.total;$('tDps').textContent=(train.hits.reduce((n,h)=>n+h.d,0)/5).toFixed(1);$('tTaken').textContent=train.taken}
{const _s=damage,_u=update,_h=updateHud;
 damage=function(t,a,x,y,l,c){let before=t.hp,mine=t===blue;
  // measure HP actually removed (dodges count as 0; a hit that triggers the refill counts as the HP that was left)
  train.refilled=false;_s(t,a,x,y,l,c);if(stage!==0)return;
  let dealt=train.refilled?before:Math.max(0,before-t.hp);
  if(mine)train.taken+=dealt;else if(dealt>0){train.last=dealt;train.total+=dealt;train.hits.push({t:elapsed,d:dealt})}
  trainPanelUpdate()};
 update=function(dt){_u(dt);if(stage!==0)return;
  for(let e of enemies){if(e.hx===undefined)continue;
   // dummies never move, whatever pushes or pulls them
   e.x=e.hx;e.y=e.hy;e.vx=0;e.vy=0;
   if(e.hp<=0){e.down+=dt;if(e.down>=2){e.down=0;e.hp=e.max;e.frozen=0;e.stunT=0;ring(e.x,e.y,'#ffd76a',110,'plain');burst(e.x,e.y,'#ffd76a',24,6,'spark');texts.push({x:e.x,y:e.y-52,text:'RESTORED',color:'#ffd76a',life:.9});updateHud()}}}
  trainPanelUpdate()};
 updateHud=function(){_h();$('trainPanel').style.display=stage===0?'block':'none'}}
function startTraining(){stage=0;start();train={last:0,total:0,taken:0,hits:[]};for(let e of enemies){e.hx=e.x;e.hy=e.y;e.heavy=true;e.down=0}trainPanelUpdate();renderTrainSelectors()}
$('trainBtn').onclick=()=>{initAudio();startTraining()};
$('trainReset').onclick=e=>{e.currentTarget.blur();if(state==='playing')startTraining()};
$('restartBtn').onclick=()=>{if(stage===0)startTraining();else start()};

/* ===== TRAINING STAGE · Weapon Selection + Skin Selection ===== */
// Compact in-panel pickers that reuse the normal equip path. Mirrors saveSkins() restrictions
// (Eclipse seals all weapons; The Pride wields only Sun Axe; Shadow Monarch wields only Mono Razors).
function renderTrainSelectors(){
 let wp=$('trainWepSel'),sk=$('trainSkinSel');if(!wp&&!sk)return;
 let ecl=typeof isEcl==='function'&&isEcl(),pride=typeof isPride==='function'&&isPride(),shadow=typeof isShadow==='function'&&isShadow();
 let order=typeof WP_ORDER!=='undefined'?WP_ORDER.slice():['basic'];
 let ids=order.filter(id=>weaponData[id]);
 let avail=ids.filter(id=>id==='basic'||ownedWeapons.includes(id)||(id==='insectkatana'&&ownedSkins.includes('insecthashira')));
 if(ecl)avail=['basic'];else if(pride)avail=['sunaxe'];else if(shadow)avail=['razor'];
 if(wp){
  wp.innerHTML='';let head=document.createElement('div');head.className='trainSelHead';head.textContent='WEAPON SELECTION';wp.appendChild(head);
  let list=document.createElement('div');list.className='trainSelList';
  for(let id of avail){let w=weaponData[id],on=equippedWeapon===id,trial=id==='insectkatana'&&!ownedWeapons.includes(id),b=document.createElement('button');b.type='button';b.className='trainSelBtn'+(on?' on':'');b.textContent=(on?'✓ ':'')+(w.name||id)+(trial?' • TRIAL':'');
   b.onclick=()=>{
    if(id==='insectkatana'){
     if(!ownedSkins.includes('insecthashira')){if(typeof toast==='function')toast('UNLOCK INSECT HASHIRA FIRST');return}
     // Training is a sandbox: if Insect Hashira is owned, auto-equip it so the katana can be tested.
     if(equippedSkin!=='insecthashira'&&ownedSkins.includes('insecthashira')){equippedSkin='insecthashira';if(typeof saveSkins==='function')saveSkins()}
     equippedWeapon=id;
     if(ownedWeapons.includes(id)){if(typeof saveEconomy==='function')saveEconomy()}
     else if(typeof toast==='function')toast('TRAINING TRIAL · INSECT KATANA');
    }else{
     if(equippedSkin==='insecthashira'){if(typeof toast==='function')toast('INSECT HASHIRA WIELDS ONLY THE INSECT KATANA');return}
     equippedWeapon=id;if(typeof saveSkins==='function')saveSkins();if(typeof saveEconomy==='function')saveEconomy();
    }
    if(typeof updateHud==='function')updateHud();renderTrainSelectors()};
   list.appendChild(b)}
  wp.appendChild(list)}
 if(sk){
  let skins=ownedSkins.filter(id=>skinData[id]);
  sk.innerHTML='';let head=document.createElement('div');head.className='trainSelHead';head.textContent='SKIN SELECTION';sk.appendChild(head);
  let list=document.createElement('div');list.className='trainSelList';
  for(let id of skins){let s=skinData[id],on=equippedSkin===id,b=document.createElement('button');b.type='button';b.className='trainSelBtn'+(on?' on':'');b.style.color=s.color;
   b.innerHTML='<span class="orb" style="background:radial-gradient(circle at 35% 30%,#fff,'+s.color+' 32%,'+s.glow+');width:13px;height:13px;border-radius:50%;display:inline-block;margin-right:5px;vertical-align:middle"></span>'+(on?'✓ ':'')+s.name;
   b.onclick=()=>{equippedSkin=id;if(id==='insecthashira'){equippedWeapon='insectkatana'}else if(equippedWeapon==='insectkatana'){equippedWeapon='basic'}if(typeof saveSkins==='function')saveSkins();if(typeof updateHud==='function')updateHud();renderTrainSelectors()};
   list.appendChild(b)}
  sk.appendChild(list)}
}


/* ===== GRAPHICS QUALITY · Low / Medium / High ===== */
document.head.insertAdjacentHTML('beforeend','');
// Every glow in the game goes through shadowBlur, so one scale controls them all.
{const d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'shadowBlur');
 Object.defineProperty(ctx,'shadowBlur',{configurable:true,get(){return d.get.call(this)},set(v){d.set.call(this,v*Q.glow*RS)}})}
const bloomA=document.createElement('canvas'),bloomB=document.createElement('canvas');bloomA.width=320;bloomA.height=180;bloomB.width=160;bloomB.height=90;
const bxA=bloomA.getContext('2d'),bxB=bloomB.getContext('2d');let impacts=[];
function applyQuality(){Q=qualityForFx(fx);RS=Q.res;canvas.width=Math.round(CW*RS);canvas.height=Math.round(CH*RS);
 document.documentElement.dataset.gfx=fx;arenaKey='';$('gfxHint').textContent=Q.hint;impacts=[];limitFx();makeStars()}
// Keeps the number of live effects within the budget of the chosen quality.
function limitFx(){
 if(Q.thin<1)particles=particles.filter(p=>{if(p.q)return true;p.q=1;return Math.random()<Q.thin});
 if(particles.length>Q.maxP)particles.splice(0,particles.length-Q.maxP);
 if(rings.length>Q.maxR)rings.splice(0,rings.length-Q.maxR);
 if(texts.length>Q.maxT)texts.splice(0,texts.length-Q.maxT);
 if(Q.lite){if(ecl.slices.length>8)ecl.slices.splice(0,ecl.slices.length-8);if(kGh.length>3)kGh.splice(0,kGh.length-3)}}
/* --- Low: simplified drawing --- */
function disc2(x,y,r,fill,alpha){ctx.globalAlpha=alpha;ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,TAU);ctx.fill()}
function hoop(x,y,r,stroke,w,alpha){ctx.globalAlpha=alpha;ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,TAU);ctx.stroke()}
function liteArena(){let fight=state!=='menu'&&state!=='stages',boss=fight&&stage===10,two=fight&&stage>10,th=fight&&stage>20;
 ctx.fillStyle=boss?'#14050c':th?'#170808':two?'#100a1f':'#081326';ctx.fillRect(0,0,W,H);
 ctx.strokeStyle=boss?'#a02a50':th?'#c0452e':two?'#7a55c8':'#2b7890';ctx.globalAlpha=.14;ctx.lineWidth=1;ctx.beginPath();
 for(let x=W/2%120;x<W;x+=120){ctx.moveTo(x,26);ctx.lineTo(x,H-26)}for(let y=H/2%120;y<H;y+=120){ctx.moveTo(26,y);ctx.lineTo(W-26,y)}ctx.stroke();
 ctx.globalAlpha=.55;ctx.strokeStyle=boss?'#ff3d6e':th?'#ff6a3d':two?'#b98bff':'#35cde8';ctx.lineWidth=2;ctx.strokeRect(26,26,W-52,H-52);ctx.globalAlpha=1;
 if(fight&&ecl.dom)drawDomainSky()}
function liteBall(b,isBlue){let sk=currentSkin(),c=isBlue?sk.color:b.color,gl=isBlue?sk.accent:'#ffb3c2';ctx.save();
 if(b.dashTrail.length>1){let a=b.dashTrail[0];ctx.globalAlpha=.45;ctx.strokeStyle=c;ctx.lineWidth=b.r;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
 disc2(b.x,b.y,b.r+(b.hitFlash>0?5:0),b.hitFlash>0?'#ffffff':c,1);
 if(isBlue&&isEcl())disc2(b.x,b.y,b.r*.82,'#0b0618',1);
 hoop(b.x,b.y,b.r+4,gl,2.5,.85);disc2(b.x-b.r*.3,b.y-b.r*.32,b.r*.22,'#ffffff',.75);
 if(b.dash>0)hoop(b.x,b.y,b.r+16,'#ffffff',3,.8);ctx.restore();if(isBlue)drawWeaponUI(b)}
// Medium: the arena background is painted once and reused, which is much cheaper than redrawing it every frame.
const arenaCache=document.createElement('canvas'),arenaCtx=arenaCache.getContext('2d');let arenaKey='';
{const _da=drawArena;drawArena=function(){if(Q.lite)return liteArena();
 if(fx==='medium'&&!ecl.dom){let fight=state!=='menu'&&state!=='stages',key=[W,canvas.width,fight,fight?stage:'',fight?enemies.length:0].join();
  if(key!==arenaKey){ctx.save();ctx.setTransform(RS*CW/W,0,0,RS*CH/H,0,0);_da();ctx.restore();arenaCache.width=canvas.width;arenaCache.height=canvas.height;arenaCtx.drawImage(canvas,0,0);arenaKey=key}
  ctx.drawImage(arenaCache,0,0,W,H);return}
 _da();
 // High: drifting light motes
 if(Q.motes){let t=elapsed;ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=stage===10?'#ff7d98':stage>20?'#ffa07a':stage>10?'#c9a6ff':'#6fdcff';
  for(let i=0;i<Q.motes;i++){let sp=7+(i%7)*4,x=(i*197.3+t*sp)%W,y=((i*113.7-t*sp*.55)%H+H)%H,r=1+(i%4)*.7,a=.16+.14*Math.sin(t*1.5+i);ctx.globalAlpha=a*.35;ctx.beginPath();ctx.arc(x,y,r*3.2,0,TAU);ctx.fill();ctx.globalAlpha=a+.2;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}ctx.restore()}}}
{const _db=drawBall;drawBall=function(b,isBlue){if(Q.lite)return liteBall(b,isBlue);_db(b,isBlue)}}
{const _f=drawFlameTrail;drawFlameTrail=function(f){if(!Q.lite)return _f(f);let a=clamp(f.life/f.max*3,0,1);ctx.save();disc2(f.x,f.y,f.r*.85,'#ff6b22',.35*a);disc2(f.x,f.y,f.r*.4,'#ffd27a',.55*a);ctx.restore()}}
{const _f=drawFlameAura;drawFlameAura=function(){if(!Q.lite)return _f();ctx.save();hoop(blue.x,blue.y,blue.r+12,'#ff7a2b',4,.8);ctx.restore()}}
{const _f=drawThunderAura;drawThunderAura=function(){if(!Q.lite)return _f();ctx.save();ctx.strokeStyle='#ffe45c';ctx.lineWidth=2;ctx.globalAlpha=.75;ctx.beginPath();ctx.arc(blue.x,blue.y,blue.r+27,-Math.PI/2,-Math.PI/2+TAU*clamp(1-thunderTimer/10,0,1));ctx.stroke();if(skinAbilityDuration>0)hoop(blue.x,blue.y,blue.r+12,'#fff6a8',3,.9);ctx.restore()}}
{const _f=drawToxicCloud;drawToxicCloud=function(c){if(!Q.lite)return _f(c);let a=clamp(c.life/.9,0,1);ctx.save();disc2(c.x,c.y,c.radius,'#6fd40a',.2*a);hoop(c.x,c.y,c.radius,'#c7ff35',2.5,.85*a);ctx.restore()}}
{const _f=drawBlackhole;drawBlackhole=function(h){if(!Q.lite)return _f(h);let a=clamp(h.life/.6,0,1),g=clamp((h.age||0)/.55,0,1);ctx.save();disc2(h.x,h.y,h.radius*g,'#3c0a6e',.18*a);hoop(h.x,h.y,h.radius*g,'#ed5cff',1.5,.5*a);hoop(h.x,h.y,h.radius*g*(1-(elapsed*.7)%1),'#6ef0ff',2,.45*a);disc2(h.x,h.y,22*g*a,'#000000',1);hoop(h.x,h.y,24*g*a,'#ffd27a',3,a);ctx.restore()}}
{const _f=drawDomainSky;drawDomainSky=function(){if(!Q.lite)return _f();let d=ecl.dom,t=elapsed,k=Math.min(1,d.t/.6)*Math.min(1,(ECL.domDur-d.t)/.8+.15),cx=W/2,horizon=H*.555,sunY=horizon-H*.105;ctx.save();ctx.globalAlpha=k;
 let sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#2b0410');sky.addColorStop(.5,'#9a1828');sky.addColorStop(.82,'#e64a40');sky.addColorStop(.95,'#ff9a70');sky.addColorStop(1,'#8d1220');ctx.fillStyle=sky;ctx.fillRect(-40,-40,W+80,horizon+80);
 let halo=ctx.createRadialGradient(cx,sunY,4,cx,sunY,H*.4);halo.addColorStop(0,'rgba(255,210,160,.55)');halo.addColorStop(.45,'rgba(210,50,44,.18)');halo.addColorStop(1,'rgba(120,10,20,0)');ctx.fillStyle=halo;ctx.fillRect(cx-W*.5,sunY-H*.5,W,H);
 disc2(cx,sunY,H*.058,'#ff7a50',k*.9);hoop(cx,sunY,H*.058,'#ffd2a8',1.5,k*.7);ctx.globalAlpha=k;
 let water=ctx.createLinearGradient(0,horizon,0,H);water.addColorStop(0,'#16071a');water.addColorStop(.2,'#0e4f9a');water.addColorStop(.62,'#0a7ccb');water.addColorStop(1,'#2fc2f0');ctx.fillStyle=water;ctx.fillRect(-40,horizon,W+80,H-horizon+80);
 ctx.fillStyle='#160208';ctx.beginPath();ctx.moveTo(-40,horizon+30);for(let x=-40;x<=W+40;x+=W/18){let n=Math.sin(x*.031+1.3)*.55+Math.sin(x*.083+3.6)*.3;ctx.lineTo(x,horizon-7-n*10)}ctx.lineTo(W+40,horizon+30);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(168,236,255,.3)';ctx.lineWidth=1;for(let i=0;i<10;i++){let y=horizon+18+i*((H-horizon)/11),x=((i*167+t*(9+i*2))%(W+180))-90,len=100+(i*53)%180;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len*.5,y-2,x+len,y);ctx.stroke()}
 ctx.restore()}}
{const _f=drawPlasmaBack;drawPlasmaBack=function(b){if(!Q.lite)_f(b)}}
{const _f=corona;corona=function(...a){if(!Q.lite)_f(...a)}}
/* --- High: impact light and bloom --- */
{const _d=damage;damage=function(t,a,x,y,l,c){let before=t.hp;_d(t,a,x,y,l,c);if(Q.impact&&t.hp<before){impacts.push({x,y,r:Math.min(190,60+a*3.2),t0:performance.now(),c:t===blue?'255,70,110':'200,245,255'});if(impacts.length>10)impacts.shift()}}}
{const _w=drawWeaponEffects;drawWeaponEffects=function(){_w();if(!impacts.length)return;let now=performance.now();impacts=impacts.filter(i=>now-i.t0<180);ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i of impacts){let k=(now-i.t0)/180,R=i.r*(.45+.55*k),g=ctx.createRadialGradient(i.x,i.y,0,i.x,i.y,R);g.addColorStop(0,'rgba(255,255,255,'+.6*(1-k)+')');g.addColorStop(.25,'rgba('+i.c+','+.38*(1-k)+')');g.addColorStop(1,'rgba('+i.c+',0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(i.x,i.y,R,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,'+.7*(1-k)+')';ctx.lineWidth=2;ctx.beginPath();for(let j=0;j<6;j++){let q=j*TAU/6+i.x;ctx.moveTo(i.x+Math.cos(q)*R*.3,i.y+Math.sin(q)*R*.3);ctx.lineTo(i.x+Math.cos(q)*R*.75,i.y+Math.sin(q)*R*.75)}ctx.stroke()}ctx.restore()}}
{const _r=render;render=function(){_r();if(!Q.bloom||state==='menu')return;
 // keep only the bright parts (multiply the small copy by itself), soften, then add back on top
 bxA.globalCompositeOperation='source-over';bxA.drawImage(canvas,0,0,320,180);bxA.globalCompositeOperation='multiply';bxA.drawImage(bloomA,0,0);
 bxB.drawImage(bloomA,0,0,160,90);bxA.globalCompositeOperation='lighter';bxA.drawImage(bloomB,0,0,320,180);
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=true;ctx.globalAlpha=.32;ctx.drawImage(bloomA,0,0,canvas.width,canvas.height);ctx.restore()}}
{const _u=update;update=function(dt){_u(dt);limitFx()}}
applyQuality();


/* ===== v1.3 · PERFORMANCE LAYER ===== */
// 1) The HUD used to rewrite ~20 DOM values every frame. It now refreshes on a timer that depends on the quality.
{const _h=updateHud;let last=0,dirty=false;const gap=()=>fx==='low'?170:fx==='medium'?90:34;
 updateHud=function(){let n=performance.now();if(n-last<gap()){dirty=true;return}last=n;dirty=false;_h()};
 const _r=render;render=function(){if(dirty)updateHud();_r()}}
// 2) Low-HP red edge glow (High only)
{const _r=render;render=function(){_r();if(!Q.extra||state!=='playing'||blue.hp<=0)return;let f=blue.hp/blue.max;if(f>.4)return;let p=Math.min(.5,(.4-f)/.4*(.55+.25*Math.sin(performance.now()/160)));ctx.save();ctx.setTransform(RS,0,0,RS,0,0);let g=ctx.createRadialGradient(CW/2,CH/2,CH*.38,CW/2,CH/2,CH*.95);g.addColorStop(0,'rgba(255,30,80,0)');g.addColorStop(1,'rgba(255,30,80,'+p.toFixed(3)+')');ctx.fillStyle=g;ctx.fillRect(0,0,CW,CH);ctx.restore()}}
// 3) Menus, pause and result screens do not need a full-rate canvas
{const _r=render;let lt=0;render=function(){if(state!=='playing'){let n=performance.now(),g=Q.lite?125:fx==='medium'?66:0;if(g&&n-lt<g)return;lt=n}_r()}}
// 4) Adaptive resolution: if the device cannot keep ~50 FPS the canvas gets smaller (down to the quality's minimum); when it recovers it grows back slowly.
let fxLast=0,fxN=0,fxSum=0,fxFast=0,fxNeed=4,sinceUp=99;
function setRes(r){r=Math.round(r*100)/100;if(r===RS)return;RS=r;canvas.width=Math.round(CW*RS);canvas.height=Math.round(CH*RS);arenaKey='';try{render()}catch(e){}}
{const _a=applyQuality;applyQuality=function(){_a();fxN=fxSum=fxFast=0;fxNeed=4;sinceUp=99}}
(function sample(ts){requestAnimationFrame(sample);let d=ts-fxLast;fxLast=ts;
 if(!Q.resMin||state!=='playing'||document.hidden||d>250||d<=0){fxN=fxSum=0;return}
 fxSum+=d;fxN++;if(fxN<40)return;let avg=fxSum/fxN;fxN=fxSum=0;sinceUp++;
 if(avg>20.5){fxFast=0;if(RS>Q.resMin+.001){if(sinceUp<4)fxNeed=Math.min(48,fxNeed*2);setRes(Math.max(Q.resMin,RS*.85))}}
 else if(avg<17.9&&RS<Q.res-.001){if(++fxFast>=fxNeed){fxFast=0;sinceUp=0;setRes(Math.min(Q.res,RS*1.08))}}
 else fxFast=0})(0);
// 5) Medium: particles without save/restore/rotate per particle
function midParticles(){ctx.lineCap='round';
 for(let p of particles){let a=clamp(p.life/p.max,0,1);if(a<.03)continue;let sh=p.shape,s=p.size,x=p.x,y=p.y;
  if(sh==='mist'){ctx.globalAlpha=a*.28;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(x,y,s*3,0,TAU);ctx.fill();continue}
  ctx.globalAlpha=a;ctx.fillStyle=ctx.strokeStyle=p.color;
  if(sh==='shard'||sh==='leaf'||sh==='flare'||sh==='ray'||sh==='spark'||sh==='void'){
   if(p.cc===undefined){let an=Math.atan2(p.vy,p.vx);p.cc=Math.cos(an);p.cs=Math.sin(an);p.an=an}
   let cc=p.cc,cs=p.cs;
   if(sh==='shard'||sh==='leaf'){ctx.beginPath();ctx.moveTo(x+cc*s*2,y+cs*s*2);ctx.lineTo(x+(-s*cc+s*cs),y+(-s*cs-s*cc));ctx.lineTo(x+(-1.5*s*cc-s*cs),y+(-1.5*s*cs+s*cc));ctx.closePath();ctx.fill()}
   else if(sh==='flare'||sh==='ray'){ctx.lineWidth=sh==='ray'?2:1.5;ctx.beginPath();ctx.moveTo(x-cc*s,y-cs*s);ctx.lineTo(x+cc*s*2,y+cs*s*2);ctx.stroke()}
   else if(sh==='void'){ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,s*1.5,p.an,p.an+4.7);ctx.stroke()}
   else{ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-s,y);ctx.lineTo(x+s,y);ctx.moveTo(x,y-s);ctx.lineTo(x,y+s);ctx.stroke()}}
  else if(sh==='snow'){ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x-s*1.6,y);ctx.lineTo(x+s*1.6,y);ctx.moveTo(x,y-s*1.6);ctx.lineTo(x,y+s*1.6);ctx.stroke()}
  else ctx.fillRect(x-s/2,y-s/2,s,s)}
 ctx.globalAlpha=1}
// 6) Phones cannot use High (laptop-only effects)
if(isMobileDev){let o=$('fx').querySelector('option[value=high]');if(o){o.disabled=true;o.textContent='High · laptop only'}}

/* ===== v1.3 · HIGH (LAPTOP) EXTRAS ===== */
function hexA(h,a){h=String(h).replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');let n=parseInt(h,16)||0;return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')'}
// dynamic light around every orb + motion afterimages
{const _d=drawBall;drawBall=function(b,isBlue){
 if(Q.extra&&state!=='menu'&&state!=='stages'){
  let col=isBlue?currentSkin().color:'#ff4d75',gl=isBlue?currentSkin().glow:'#ff174f',g=b.gh||(b.gh=[]);
  if(g.length&&Math.hypot(g[g.length-1].x-b.x,g[g.length-1].y-b.y)>220)g.length=0;
  g.push({x:b.x,y:b.y});if(g.length>8)g.shift();
  ctx.save();ctx.globalCompositeOperation='lighter';
  let R=b.r*(isBlue?4.4:3.4),h=ctx.createRadialGradient(b.x,b.y,b.r*.4,b.x,b.y,R);h.addColorStop(0,hexA(gl,isBlue?.34:.22));h.addColorStop(1,hexA(gl,0));ctx.fillStyle=h;ctx.beginPath();ctx.arc(b.x,b.y,R,0,TAU);ctx.fill();
  ctx.fillStyle=col;for(let i=0;i<g.length-1;i++){if(Math.hypot(g[i].x-b.x,g[i].y-b.y)<3)continue;let k=i/g.length;ctx.globalAlpha=k*.28;ctx.beginPath();ctx.arc(g[i].x,g[i].y,b.r*(.55+.4*k),0,TAU);ctx.fill()}
  ctx.restore()}
 _d(b,isBlue)}}
// slow light sweep across the arena
{const _a=drawArena;drawArena=function(){_a();if(!Q.extra)return;let n=performance.now()/1000,y=((n*70)%(H+160))-80,fight=state!=='menu'&&state!=='stages',c=fight?(stage===10?'255,90,130':stage>20?'255,140,90':stage>10?'190,150,255':'120,230,255'):'120,230,255';
 ctx.save();let g=ctx.createLinearGradient(0,y-50,0,y+50);g.addColorStop(0,'rgba('+c+',0)');g.addColorStop(.5,'rgba('+c+',.055)');g.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=g;ctx.fillRect(0,y-50,W,100);ctx.restore()}}

/* ===== v1.3 · SKIN SELECTION MENU ===== */
const SKIN_INFO={
 pride:{p:['Unyielding Aura','Within an average-sized orbit, enemies are pulled toward you and take 5 damage per second.'],pl:[['Sun Touch','When an enemy touches you, it gets knocked back, slowed by 40% for 3 seconds and Ignited for 5 seconds. Global cooldown: 8 seconds.'],['Who Decided That?','Once per stage, lethal damage revives you at 30% HP, grants invincibility for 5 seconds and +10 damage to every attack. Triggers a Sun Down: 200 damage to every enemy on the map and Ignite for 10 seconds.']],a:[]},
 default:{p:['Origin Core','Base Azure Ball: speed, energy, flashy cyan orbit. Phase Dash is always available, and the Katana skill is Pale Moon.']},
 plasma:{p:['Trained Knight','+7 damage on every melee hit: dash, impact, saber, hammer, katana and razor.']},
 solar:{p:['Solar Burn','Enemies you hit ignite: 10 damage per second for 5 seconds. APEX raises this to 13 damage per second.'],a:['Meteor Strike','Charge for 2s (you move slowly), then a meteor crashes down: 50 damage in a wide blast and Ignite for 5s.',20]},
 void:{p:['Void Wraith','Dark void aura; blackhole gravity, darkness and dark magenta energy.'],a:['Blackhole','Opens a blackhole ahead of you for 5s that drags nearby enemies toward its core.',10]},
 verdant:{p:['Verdant Pulse','Emerald nature aura; leaves, vines and green blossoms.'],a:['Self Heal','Instantly restores up to 35 HP.',12]},
 prism:{p:['Evasion','20% chance to dodge incoming damage.'],a:['Nova Guardians','Summons 2 angelic nova guardians for 10s: each collides once (20 damage), then sticks to the enemy until it bursts for 30.',20]},
 frost:{p:['Freezing Touch','Touching an enemy freezes it for 3s. Attacking a frozen enemy shatters it for 20 damage. 5s cooldown.'],a:['Absolute Zero','Freeze every enemy on screen for 4s. Afterward, shatter them for 20 damage.',20]},
 thunder:{p:['Call of Thunder','Every 10s lightning strikes a random enemy: 14 damage in an area.'],a:['Thunder Flash','A 40-damage lightning nova that cancels current attacks and gives a 5s speed boost.',15]},
 inferno:{p:['Living Ember','Scorched fire core; flame crown, ember trails and molten firebursts.'],a:['Flame Trail','For 5s you leave a burning trail that deals 5 damage to enemies crossing it. When the trail ends, you unleash an explosion that deals 20 damage in a big area. APEX extends the trail to 6s and raises contact damage to 6.',10]},
 toxic:{p:['Toxicity & Poison Immunity','Touching an enemy poisons it for 3s (5 damage per tick). 10s cooldown. You are immune to poison.'],a:['Toxic Cloud','Drops a large 8s venom cloud on the nearest enemy: 5 damage per tick, poisons for 3s, and 70% slow.',24]},
 chrono:{p:['Slow-mo','Every 10 seconds, everything slows by 10% (max 60%, lasts the whole stage; excludes the player). At max slow, the next tick triggers a Time Burst that explodes enemies for 30 damage.'],pl:[['Time Barrier','Every 15s a clock-shard barrier surrounds you for 7s (cooldown pauses while active). Blocks incoming attacks and reflects projectiles. Reflected lasers match your equipped skin.']],a:['Time Domain','Opens a holographic clock domain for 7s: enemies are frozen in time and you are invincible (no damage). When it ends, a 10s timer appears above enemies, then they are stunned for 7s.',30]},
 blossom:{p:['Petals Draft','Leaves a trail of cherry blossom leaves as you move. Enemies touching the trail are slowed by 50%.'],a:['Blooming Blossom','Unleashes a big shockwave that knocks enemies far away and slows them by 90% for 2 seconds. Deals no damage.',20]},
 rust:{p:['Rusty Barrier','Every 15s deploys a small barrier around you that blocks 30 total incoming damage for 5 seconds.'],a:['Magnetic Field','Locks onto the nearest enemy and creates a magnetic field that drags all enemies into the core for 2s, then blasts and repulses them for 30 damage.',17]},
 projection:{p:['Art of Projection','Touch an enemy to trap it in a blue Frame for 5s; the Frame then shatters for 30 damage. A popup tells you when it is ready.'],pl:[['Frame Escape','J: Become an invincible Frame for 5s; when an enemy touches it, the Frame shatters and heals +10 HP.'],['Acceleration','K: Dash through framed enemies; invincible while dashing and 2s after.'],['Self Projection','Every 5s you gain +20% speed up to +100%; at max, leave Frames that frame enemies.']],a:['Projection Rush','Farthest enemy locks, time slows to 0.2x, frames follow the path, then you shatter them into the target for 70 damage (+10 per frame). Invincible while rushing.',14]},
 abyssal:{p:['Abyssal Chains','Targets the nearest enemy and drags it in place with four abyssal chains, stunning it for 5 seconds and dealing 5 damage per second. 15s cooldown.'],a:['Abyssal Swarm','Marks the 3 nearest enemies and releases 10 abyssal fish that bite for 10 damage. If an enemy is chained, a serpent bursts out, spears through it and crushes a nearby foe for 70.',20]},
 gravebeat:{p:['Tempo Requiem','Hitting enemies builds Tempo (up to 15). At max, 10 song-notes home in on random enemies in wavy paths, dealing 10 damage each. Tempo resets and enters a 10s cooldown.'],pl:[['HeartBeat','Every 20 seconds, marks a random enemy for 5 seconds (small song-notes surround it). Requiem song-notes prioritize the marked enemy.']],a:['The Last Piece','Opens an eerie scarlet requiem domain for 10 seconds. Song-notes spawn one by one at random points and home on random enemies; if an enemy is marked by HeartBeat, every note hunts it instead. Tempo gained from hits is doubled while the domain is active.',35]},
 insecthashira:{p:["Butterfly's Grace",' Move 20% faster and dash 15% faster. Deal 30% more poison damage from any poison source (Apex: +45%). If you get poisoned, Wisteria Poison is reapplied to the attacker. Butterflies follow your movement; fast movement leaves afterimages.'],pl:[
  ['Butterfly\'s Embrace',' Poisoned enemies cannot heal while the poison is active: regeneration, Flesh Mutation healing and sap pulses are blocked.'],
  ['Poison Injection',' Press L to toggle Poison Injection (50s switch cooldown). While active you lose 1 HP per second down to 1 HP, but gain +50% speed, +100% poison damage, -40% skill cooldowns, +30% crit chance and +150% crit damage. Press E to swap between the Poison Injection and normal movesets.'],
  ['Dance of the Dragonfly · Q',' While in Poison Injection: dash to one enemy, then thrust through it 8 times for 20 damage each from random sides like Caprice. Short pauses separate each dash and thrust. The enemy is stunned for 5 seconds. Finish with a dash away. Invincible throughout. 20s cooldown.'],
  ['Sixfold Thrust · J',' While in Poison Injection: target one enemy in short range and thrust 6 times, one thrust every 0.1s. Hits are 5 damage each; the final hit is doubled. Then dash away from the enemy. A small Wisteria Poison mist cloud remains at its position. The enemy is stunned for 2 seconds. The total damage of the whole move is shown. 5s cooldown.'],
  ['Dance of the Horsefly · K',' While in Poison Injection: after a 1s delay, spawn a remade large purple smoke cloud around you, filled with swirling mist, butterflies and wisteria flowers. It lasts 10 seconds. You are invincible inside it, and enemies inside take +20% damage from all sources, including poison. +20% crit chance during Horsefly. 30s cooldown.']
 ],a:['Centipede: Hundred-Legged Zigzag',' Dash away from the target, then zigzag 4 times, slash up to 8 enemies, and throw the enemy with the lowest health percentage into the nearest wall. Enemies move and attack at 80% speed during the skill. Stun for 3s. 30s CD; 24s with Apex. In Poison Injection, Q becomes Dance of the Dragonfly.'],tag:'Fast poison duelist',tips:['Butterflies and trails appear while you move.','Group enemies before using Q.','Press L for Poison Injection, then E to swap movesets.'],play:'Keep moving, poison a target, then use Q when enemies are grouped or you need to stop the weakest one. Poison Injection turns you into a glass cannon at 1 HP.',lore:'A butterfly dancer who strikes like a centipede.'},
 shadow:{p:['AWAKEN!','On an eligible kill, a non-final enemy has a 30% chance to become a void-ball instead of remaining defeated; 50% with Shadow Daggers. Requires an eligible kill and at most 10 void-balls.'],pl:[['Shadow Grasp','When the final enemy is slain, a skippable assassination cutscene plays before the battle ends. The final kill cannot trigger Awaken.'],['Absolute Aura','With Shadow Daggers equipped, stand still for 5 seconds to summon a swordman void-ball ally. No cooldown (max 10).']],a:['Shadow Domain','Covers the entire map for 10 seconds. Enemies are slowed by 50% and deal 50% less damage. Allies deal +30% damage, move 30% faster, and take 50% less damage; the player also takes 50% less damage.',30]},
 eclipse:{p:['King of Curses',' · 200 HP · 30% dodge · your body deals no collision damage to enemies.'],pl:[
  ['Dismantle (J)','Send a crescent cut: 20 damage, 2s cooldown.'],
  ['Dismantle · Held','Hold J for 1s after a cut to unleash 10 consecutive cuts, 2 damage each. The flurry puts Dismantle on a 10s cooldown.'],
  ['Open Furnace (K)','Charge 3s (90% slower, other skills locked), then launch a burning blast: 100 damage in a large area + burn (5 damage × 5 ticks). 20s cooldown.'],
  ['The Disgraced One','Below 30% HP, once per stage: -30% cooldown on all attacks for 5s and heal 5 HP every 0.5s for 5s.']
 ],a:['Malevolent Shrine','Charge 4s (70% slower, invincible, other skills locked), then open a 35s domain: every 0.5s all enemies are cut for 5 damage and all enemy projectiles are destroyed. Plays the 2s–6s section of the domain-expansion theme while charging, then the first 35s of the domain SFX.',80]}
};
const pvc=$('skinPrev'),pvx=pvc.getContext('2d');let selSkin='default',prevRaf=0,prevT=0,pvTime=0,pvAcc=0,pvParts=[],pvBolt=null,pvBoltT=0;
function openSkinSel(){selSkin=skinData[equippedSkin]?equippedSkin:'default';pvParts=[];skinBadgeSeen=true;updateSkinBadge();renderSkinSel();updateShardLabels();show('skinsel');if(!prevRaf){prevT=performance.now();prevRaf=requestAnimationFrame(previewLoop)}}
function renderSkinSel(){let list=$('skinSelList');list.innerHTML='';
 let groups=[['Starter',['default']],...GACHA_POOL.filter(g=>g[0]!=='Secret').map(([r,w,ids])=>[r,ids])]; let secIds=((GACHA_POOL.find(g=>g[0]==='Secret')||[])[2]||[]).slice(); if(!secIds.includes('eclipse'))secIds.push('eclipse'); groups.push(['Secret',secIds]); groups.push(['Exclusive',['pride','shadow','insecthashira']]);
 for(let [rar,ids] of groups){list.appendChild(rarityHead(rar,''));
  for(let id of ids){let sk=skinData[id],owned=ownedSkins.includes(id),b=document.createElement('button');b.className='selcard'+(id===selSkin?' on':'');b.style.setProperty('--c',sk.color);
   b.innerHTML='<span class="orb" style="background:radial-gradient(circle at 35% 30%,#fff,'+sk.color+' 32%,'+sk.glow+');opacity:'+(owned?1:.45)+'"></span><span><strong style="color:'+sk.color+'">'+sk.name+'</strong><small>'+(equippedSkin===id?'EQUIPPED':owned?'OWNED':id==='pride'?'🔒 TRIAL 1 REWARD':id==='shadow'?'🔒 TRIAL 2 REWARD':'🔒 LOCKED')+(newSkins.includes(id)?' · <b style="color:#5eff9b">NEW</b>':'')+'</small></span>';
   b.onclick=()=>{selSkin=id;pvParts=[];if(newSkins.includes(id)){newSkins=newSkins.filter(x=>x!==id);saveNewSkins()}renderSkinSel()};list.appendChild(b)}}
 renderSkinInfo()}
function renderSkinInfo(){let id=selSkin,sk=skinData[id],info=SKIN_INFO[id]||{},owned=ownedSkins.includes(id),rar=skinRarity[id]||'Starter';
 $('spName').textContent=sk.name;$('spName').style.color=sk.color;
  let exNote = id==='pride'?' EXCLUSIVE TRIAL 1 REWARD - NOT IN GACHA':id==='shadow'?' EXCLUSIVE TRIAL 2 REWARD - NOT IN GACHA':id==='insecthashira'?' EXCLUSIVE TRIAL 3 REWARD - NOT IN GACHA':'';
  $('spRarity').innerHTML='<span style="color:'+(RARITY_COLOR[rar]||'#c3d4e6')+'">'+rar.toUpperCase()+'</span>'+(sk.effect?' - '+sk.effect.toUpperCase():'')+exNote+(newSkins.includes(id)?' - <b style="color:#5eff9b">NEW</b>':'');
 $('spPassive').innerHTML=info.p?'<b>'+info.p[0]+'</b>'+info.p[1]+(info.pl||[]).map(x=>'<br><br><b>'+x[0]+'</b>'+x[1]).join(''):'<em>This core has no passive.</em>';
 $('spActive').innerHTML=info.a&&info.a.length?'<b>'+info.a[0]+'</b>'+info.a[1]:'<em>This core has no active power.</em>';
 $('spActiveTag').textContent=(info.a&&info.a.length)?'ACTIVE · Q KEY'+(info.a[2]?' · '+info.a[2]+'s COOLDOWN':''):'NO ACTIVE POWER · Q LOCKED';
 let ks=(id==='eclipse'||id==='pride'||id==='shadow'||id==='insecthashira'||id==='projection')?null:KS[KS[id]?id:'pale'];$('spKatBox').style.display=ks?'block':'none';if(ks)$('spKat').innerHTML='<b>'+ks.name+'</b>'+(ks.desc||'')+'<br><small>Used when the Katana is equipped · '+ks.cd+'s cooldown.</small>';
 let shb=$('skinShards');if(shb)shb.style.display=(id==='pride'||id==='eclipse'||id==='shadow'||id==='projection')?'none':'';
  let eb=$('spEquip');eb.disabled=!owned||equippedSkin===id;
  updateShardLabels();renderSkinTree();eb.textContent=equippedSkin===id?'EQUIPPED':owned?'EQUIP THIS SKIN':(id==='pride'?'EXCLUSIVE - CLEAR TRIAL 1':id==='shadow'?'EXCLUSIVE - CLEAR TRIAL 2':id==='insecthashira'?'EXCLUSIVE - CLEAR TRIAL 3':'LOCKED - PULL IT IN GACHA')}
$('spEquip').onclick=()=>{if(!ownedSkins.includes(selSkin)||equippedSkin===selSkin)return;if(selSkin==='insecthashira'&&!ownedWeapons.includes('insectkatana')){toast('INSECT HASHIRA REQUIRES THE INSECT KATANA');return}equippedSkin=selSkin;let weaponChanged=false;if(selSkin==='insecthashira'){if(equippedWeapon!=='insectkatana'){equippedWeapon='insectkatana';weaponChanged=true}}else if(equippedWeapon==='insectkatana'){equippedWeapon='basic';weaponChanged=true}if(newSkins.includes(selSkin)){newSkins=newSkins.filter(x=>x!==selSkin);saveNewSkins()}saveSkins();if(weaponChanged){saveEconomy();renderWeapons();if(typeof renderSkinInfo==='function')renderSkinInfo()}renderSkinSel();toast(skinData[selSkin].name.toUpperCase()+' EQUIPPED'+(weaponChanged?(selSkin==='insecthashira'?' - INSECT KATANA EQUIPPED':' - INSECT KATANA SEALED'):''))};
$('skinSelBtn').onclick=()=>{initAudio();setMusic('menu');openSkinSel()};$('skinselBack').onclick=menu;
function previewLoop(ts){if($('skinsel').style.display==='none'){prevRaf=0;return}
 prevRaf=requestAnimationFrame(previewLoop);let gap=fx==='low'?50:fx==='medium'?33:0;if(ts-prevT<gap)return;let dt=Math.min(.05,(ts-prevT)/1000||.016);prevT=ts;drawPreview(dt)}
function drawPreview(dt){let id=selSkin,sk=skinData[id]||skinData.default,S=240,c=S/2,hi=fx==='high',lo=fx==='low';pvTime+=dt;let t=pvTime;pvx.clearRect(0,0,S,S);
 let bg=pvx.createRadialGradient(c,c,8,c,c,c);bg.addColorStop(0,hexA(sk.glow,.34));bg.addColorStop(1,hexA(sk.glow,0));pvx.fillStyle=bg;pvx.fillRect(0,0,S,S);
 pvx.globalAlpha=1;pvx.strokeStyle=hexA(sk.glow,.35);pvx.lineWidth=2;pvx.beginPath();pvx.ellipse(c,c+70,58,13,0,0,TAU);pvx.stroke();
 let R=40,by=c-6+Math.sin(t*2)*4,acc=id==='prism'?'hsl('+((t*90)%360|0)+',100%,80%)':sk.accent,up=id==='inferno'||id==='toxic'||id==='verdant',snow=id==='frost';
 if(!lo){pvAcc+=dt*(hi?46:20);while(pvAcc>=1){pvAcc--;if(pvParts.length>=70)break;let a=Math.random()*TAU,sp=.6+Math.random()*1.2,o={x:c+Math.cos(a)*R*1.05,y:by+Math.sin(a)*R*1.05,vx:Math.cos(a)*sp*.5,vy:Math.sin(a)*sp*.5,life:1,max:.9+Math.random()*.7,size:2+Math.random()*2.6,color:Math.random()<.5?sk.color:sk.accent,shape:id==='toxic'?'bubble':skinShape(id)};
   if(up){o.x=c+(Math.random()-.5)*R*1.6;o.y=by+R*.5*Math.random();o.vx=(Math.random()-.5)*.6;o.vy=-.7-Math.random()*1.3}
   if(snow){o.x=c+(Math.random()-.5)*S*.8;o.y=8;o.vx=(Math.random()-.5)*.4;o.vy=.5+Math.random()*.6;o.max=2.2;o.shape='snow'}
   pvParts.push(o)}}
 for(let i=pvParts.length-1;i>=0;i--){let p=pvParts[i];p.life-=dt/p.max;if(p.life<=0){pvParts.splice(i,1);continue}p.x+=p.vx*dt*60;p.y+=p.vy*dt*60;let s=p.size;
  pvx.save();pvx.globalAlpha=Math.min(1,p.life*1.6);pvx.fillStyle=pvx.strokeStyle=p.color;pvx.translate(p.x,p.y);pvx.rotate(Math.atan2(p.vy,p.vx));
  switch(p.shape){case 'shard':pvx.beginPath();pvx.moveTo(s*2,0);pvx.lineTo(-s,-s);pvx.lineTo(-s*1.5,s);pvx.closePath();pvx.fill();break;
   case 'leaf':pvx.beginPath();pvx.ellipse(0,0,s*1.6,s*.8,0,0,TAU);pvx.fill();break;
   case 'flare':pvx.lineWidth=1.6;pvx.beginPath();pvx.moveTo(-s,0);pvx.lineTo(s*2,0);pvx.stroke();break;
   case 'spark':pvx.lineWidth=2;pvx.beginPath();pvx.moveTo(-s,0);pvx.lineTo(s,0);pvx.moveTo(0,-s);pvx.lineTo(0,s);pvx.stroke();break;
   case 'void':pvx.lineWidth=2;pvx.beginPath();pvx.arc(0,0,s*1.5,0,4.7);pvx.stroke();break;
   case 'bubble':pvx.lineWidth=1.4;pvx.beginPath();pvx.arc(0,0,s*1.3,0,TAU);pvx.stroke();break;
   case 'snow':pvx.lineWidth=1.3;pvx.beginPath();for(let k=0;k<3;k++){let q=k*Math.PI/3;pvx.moveTo(Math.cos(q)*s*1.6,Math.sin(q)*s*1.6);pvx.lineTo(-Math.cos(q)*s*1.6,-Math.sin(q)*s*1.6)}pvx.stroke();break;
   default:pvx.fillRect(-s/2,-s/2,s,s)}pvx.restore()}
 // body
 pvx.save();if(hi){pvx.shadowBlur=34;pvx.shadowColor=sk.glow}
 let g=pvx.createRadialGradient(c-R*.35,by-R*.4,2,c,by,R*1.2);g.addColorStop(0,sk.accent);g.addColorStop(.18,sk.color);g.addColorStop(1,id==='eclipse'?'#2a1a66':id==='shadow'?'#05040a':'#07517e');pvx.fillStyle=g;pvx.beginPath();pvx.arc(c,by,R,0,TAU);pvx.fill();pvx.restore();
 if(id==='eclipse'){pvx.fillStyle='#0b0618';pvx.beginPath();pvx.arc(c,by,R*.82,0,TAU);pvx.fill();pvx.strokeStyle=sk.color;pvx.lineWidth=3;pvx.globalAlpha=.9;pvx.beginPath();pvx.arc(c,by,R+3,0,TAU);pvx.stroke()}
  if(id==='shadow'){pvx.fillStyle='rgba(5,4,10,.55)';pvx.beginPath();pvx.arc(c,by,R*.78,0,TAU);pvx.fill();pvx.strokeStyle=sk.accent;pvx.lineWidth=2.5;pvx.globalAlpha=.9;pvx.beginPath();pvx.arc(c,by,R+3,0,TAU);pvx.stroke()}
 pvx.globalAlpha=.65;pvx.strokeStyle=sk.glow;pvx.lineWidth=2;pvx.beginPath();pvx.arc(c,by,R+7+Math.sin(t*7)*2,0,TAU);pvx.stroke();
 pvx.globalAlpha=.8;pvx.strokeStyle=sk.color;pvx.beginPath();pvx.arc(c,by,R+13,t*1.7,t*1.7+Math.PI*.75);pvx.stroke();pvx.globalAlpha=1;
 pvx.fillStyle=sk.accent;pvx.beginPath();pvx.arc(c,by,5,0,TAU);pvx.fill();
 // skin orbit ring
 if(id!=='default'){pvx.save();pvx.translate(c,by);pvx.rotate(t*(id==='solar'?2.8:1.5));pvx.strokeStyle=acc;pvx.fillStyle=acc;pvx.lineWidth=2;pvx.globalAlpha=.8;pvx.beginPath();pvx.ellipse(0,0,R+17,R*.48,0,0,TAU);pvx.stroke();
  for(let i=0;i<4;i++){let a=t*2+i*Math.PI/2;pvx.beginPath();pvx.arc(Math.cos(a)*(R+19),Math.sin(a)*(R+12),3.5,0,TAU);pvx.fill()}pvx.restore()}
 // per-skin signature
 pvx.save();pvx.translate(c,by);
 if(id==='chrono'){pvx.strokeStyle=sk.accent;pvx.globalAlpha=.7;pvx.lineWidth=2;pvx.beginPath();pvx.arc(0,0,R+30,0,TAU);pvx.stroke();for(let i=0;i<12;i++){let a=i*Math.PI/6;pvx.beginPath();pvx.moveTo(Math.cos(a)*(R+26),Math.sin(a)*(R+26));pvx.lineTo(Math.cos(a)*(R+33),Math.sin(a)*(R+33));pvx.stroke()}pvx.lineWidth=3;pvx.beginPath();pvx.moveTo(0,0);pvx.lineTo(Math.cos(t*2-1.57)*(R+28),Math.sin(t*2-1.57)*(R+28));pvx.stroke()}
 else if(id==='shadow'){pvx.strokeStyle=sk.accent;pvx.globalAlpha=.8;pvx.lineWidth=2;pvx.beginPath();for(let i=0;i<8;i++){let a=i*Math.PI/4+t*.7,r1=R+18,r2=R+34;pvx.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);pvx.quadraticCurveTo(Math.cos(a+1)*r2*.7,Math.sin(a+1)*r2*.7,Math.cos(a+2)*r2,Math.sin(a+2)*r2)}pvx.stroke();pvx.fillStyle=sk.glow;for(let i=0;i<6;i++){let a=i*Math.PI/3-t*.9,r=R+24;pvx.globalAlpha=.35+.35*Math.sin(t*3+i);pvx.beginPath();pvx.arc(Math.cos(a)*r,Math.sin(a)*r,2.5,0,TAU);pvx.fill()}pvx.globalAlpha=1}
 else if(id==='solar'){pvx.strokeStyle=sk.accent;pvx.globalAlpha=.8;pvx.lineWidth=2;pvx.beginPath();for(let i=0;i<10;i++){let a=i*Math.PI/5+t*.8;pvx.moveTo(Math.cos(a)*(R+24),Math.sin(a)*(R+24));pvx.lineTo(Math.cos(a)*(R+34+4*Math.sin(t*6+i)),Math.sin(a)*(R+34+4*Math.sin(t*6+i)))}pvx.stroke()}
 else if(id==='void'){pvx.strokeStyle=sk.accent;pvx.lineWidth=2;pvx.globalAlpha=.6;pvx.beginPath();pvx.arc(0,0,R+32,t*2,t*2+2.4);pvx.stroke();pvx.beginPath();pvx.arc(0,0,R+26,-t*2.6,-t*2.6+2);pvx.stroke()}
 else if(id==='thunder'&&!lo){pvBoltT-=dt;if(pvBoltT<=0){pvBoltT=.45+Math.random()*.6;let a=Math.random()*TAU,pts=[],r0=R+4,r1=R+42,n=6;for(let i=0;i<=n;i++){let r=r0+(r1-r0)*i/n,j=i&&i<n?(Math.random()-.5)*.35:0;pts.push([Math.cos(a+j)*r,Math.sin(a+j)*r])}pvBolt={pts,life:.14}}
  if(pvBolt){pvBolt.life-=dt;if(pvBolt.life<=0)pvBolt=null;else{pvx.strokeStyle='#fff';pvx.lineWidth=2.4;pvx.shadowBlur=hi?14:0;pvx.shadowColor=sk.glow;pvx.beginPath();pvBolt.pts.forEach((q,i)=>pvx[i?'lineTo':'moveTo'](q[0],q[1]));pvx.stroke()}}}
 else if(id==='prism'){pvx.lineWidth=2;pvx.globalAlpha=.7;for(let i=0;i<3;i++){pvx.strokeStyle='hsl('+(((t*80)+i*120)%360|0)+',100%,75%)';pvx.beginPath();pvx.arc(0,0,R+26+i*5,t*(1+i*.4),t*(1+i*.4)+1.6);pvx.stroke()}}
 else if(id==='frost'){pvx.strokeStyle=sk.accent;pvx.globalAlpha=.7;pvx.lineWidth=2;pvx.rotate(t*.4);pvx.beginPath();for(let i=0;i<6;i++){let a=i*Math.PI/3;pvx.moveTo(Math.cos(a)*(R+22),Math.sin(a)*(R+22));pvx.lineTo(Math.cos(a)*(R+36),Math.sin(a)*(R+36))}pvx.stroke()}
 pvx.restore();pvx.globalAlpha=1}


/* ===== PHONE SUPPORT · touch controls and landscape layout ===== */
const TOUCH=matchMedia('(pointer: coarse)').matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
// Back button of the Android app: step back one screen, or report that the app may close.
window.neonBack=()=>{if(state==='playing'){pause();return true}if(state==='paused'){resume();return true}if($('menu').style.display==='none'){menu();return true}return false};
// Pauses the fight and silences audio when the app or tab goes to the background.
window.neonSleep=hidden=>{if(hidden){if(state==='playing')pause();stopMusic();if(audioCtx)audioCtx.suspend()}else if(audioCtx){audioCtx.resume();if(state==='menu')setMusic('menu')}};
document.addEventListener('visibilitychange',()=>window.neonSleep(document.hidden));
if(TOUCH){document.documentElement.classList.add('touch');
 const shell=$('shell'),ui=document.createElement('div');ui.id='touchUI';
 ui.innerHTML='<div id="stickZone"></div><div id="stickBase"><div id="stickKnob"></div></div>'+['J','K','Q','D','G'].map(k=>'<button class="tbtn" id="t'+k+'"><b></b><span></span></button>').join('');
 const turn=document.createElement('div');turn.id='rotate';turn.innerHTML='<div>⟳</div>ROTATE YOUR PHONE<br><small>NEON ORBIT PLAYS IN LANDSCAPE</small>';
 document.body.append(ui,turn);
 const portrait=()=>innerHeight>innerWidth;
 const fit=()=>{let a=document.activeElement;if(a&&a.tagName==='INPUT'&&!portrait())return; // keep size while the keyboard is open
  shell.style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/960,innerHeight/540)+')';turn.style.display=portrait()?'flex':'none';if(portrait()&&state==='playing')pause()};
 addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,250));fit();
 addEventListener('contextmenu',e=>e.preventDefault());
 const goFull=()=>{try{let p=document.documentElement.requestFullscreen?.();p?.then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{})}catch(e){}};
 for(let id of ['startBtn','trainBtn','resumeBtn'])$(id).addEventListener('click',goFull);
 /* floating joystick */
 const zone=$('stickZone'),base=$('stickBase'),knob=$('stickKnob');let stickId=null,ox=0,oy=0;
 const stickEnd=()=>{stickId=null;touchMove=null;base.style.left=base.style.top='';base.classList.remove('on');knob.style.transform=''};
 const stickMove=e=>{if(e.pointerId!==stickId)return;let R=base.offsetWidth/2,dx=e.clientX-ox,dy=e.clientY-oy,d=Math.hypot(dx,dy),m=Math.min(d,R),ux=d?dx/d:0,uy=d?dy/d:0;
  knob.style.transform='translate('+ux*m+'px,'+uy*m+'px)';let s=d<R*.15?0:Math.min(1,d/(R*.7));touchMove=s?{x:ux*s,y:uy*s}:null};
 zone.addEventListener('pointerdown',e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;zone.setPointerCapture(e.pointerId);ox=e.clientX;oy=e.clientY;base.style.left=ox-base.offsetWidth/2+'px';base.style.top=oy-base.offsetHeight/2+'px';base.classList.add('on')});
 zone.addEventListener('pointermove',stickMove);for(let ev of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(ev,e=>{if(e.pointerId===stickId)stickEnd()});
 /* action buttons */
 let attackHeld=false;
 const touchDash=()=>{if(state!=='playing'||equippedWeapon!=='basic'||equippedSkin==='projection')return;let x=touchMove?touchMove.x:blue.vx,y=touchMove?touchMove.y:blue.vy;if(!touchMove&&Math.hypot(x,y)<.5){let t=nearestEnemy();if(t){x=t.x-blue.x;y=t.y-blue.y}}dash(blue,{x,y})};
 const press={J:()=>{if(equippedSkin==='projection')startFrameEscape();else{attackHeld=true;keys.j=true;firePrimary()}},K:()=>equippedSkin==='projection'?startAcceleration():useSkill(),Q:()=>useSkinAbility(),D:touchDash,G:()=>startGuard()};
 for(let k of ['J','K','Q','D','G']){let b=$('t'+k),id=null;
  b.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;b.setPointerCapture(id);b.classList.add('down');initAudio();press[k]();try{navigator.vibrate?.(12)}catch(x){}});
  for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{if(e.pointerId!==id)return;id=null;b.classList.remove('down');if(k==='J'){attackHeld=false;keys.j=false}})}
 // Holding ATTACK keeps firing (the hammer instead charges until released).
 {const _u=update;update=function(dt){if(attackHeld&&equippedWeapon!=='hammer'&&weaponCd<=0&&!(equippedWeapon==='trap'&&traps.length>=5))firePrimary();_u(dt)}}
 const NAMES={saber:['SLASH','IMPULSE'],laser:['SHOOT','BEAM'],trap:['TRAP','HOMING'],disc:['DISC','SCATTER'],hammer:['HOLD','RAMPAGE'],sunaxe:['HOLD','NO SKILL'],katana:['SLASH','SKILL'],insectkatana:['THRUST','STING'],razor:['SWING','CUT']};
 const POWER={verdant:'HEAL',void:'HOLE',frost:'ZERO',shadow:'SEAL',toxic:'CLOUD',thunder:'FLASH',inferno:'TRAIL',prism:'NOVA',chrono:'DOMAIN',blossom:'BLOOM',rust:'FIELD',projection:'FRAME',abyssal:'CHOIR', gravebeat:'LAST PIECE',solar:'METEOR',eclipse:'SHRINE'};
 const btnC={};const setBtn=(k,show,name,cd)=>{let b=$('t'+k),c=btnC[k]||(btnC[k]={}),sd=show?'flex':'none';if(c.d!==sd){b.style.display=sd;c.d=sd}if(!show)return;if(c.n!==name){b.firstChild.textContent=name;c.n=name}let tx=cd>0?(cd<10?cd.toFixed(1):Math.ceil(cd))+'s':'';if(c.t!==tx){b.lastChild.textContent=tx;c.t=tx}let cl=cd>0;if(c.c!==cl){b.classList.toggle('cool',cl);c.c=cl}};
 {const _r=render;render=function(){_r();let on=state==='playing'&&!portrait(),was=ui.style.display==='block';if(was!==on)ui.style.display=on?'block':'none';
   if(!on){if(was){attackHeld=false;keys.j=false;stickEnd();for(let b of ui.querySelectorAll('.tbtn'))b.classList.remove('down')}return}
   let ecl_=isEcl(),basic=equippedWeapon==='basic',n=ecl_?['CUT','FURNACE']:NAMES[equippedWeapon];
   ui.classList.toggle('dashmain',!n);
   setBtn('J',!!n,n&&n[0],weaponCd);setBtn('K',!!n,n&&n[1],skillCd);setBtn('Q',!!POWER[equippedSkin],POWER[equippedSkin],skinAbilityCd);setBtn('D',basic,'DASH',blue.dashCd);setBtn('G',true,'GUARD',guardCd>0?guardCd:0)}}
}


/* ===== v1.4 · Gacha menu + summon FX · Weapon selection UI · Chapter 2 (stages 11-20) · Infinite continuity · Guard & Parry · flicker fix ===== */
// --- Flicker fix: resizing a canvas wipes it; redraw at once so no blank frame is ever shown (adaptive resolution used to cause this mid-battle)
// --- Chapter 2: stages 14-20
Object.assign(CHAPTER2,{14:{name:'PINCER',reward:25,types:['swordman','gunner','swordman','gunner']},15:{name:'CROSSHAIRS',reward:30,types:['gunner','gunner','gunner','gunner']},16:{name:'STEEL RAIN',reward:30,types:['swordman','swordman','swordman','swordman']},17:{name:'SQUAD LEADER',reward:35,types:['master','gunner']},18:{name:'TWIN BLADES',reward:35,types:['swordman','swordman','gunner','gunner','gunner']},19:{name:'IRON WALL',reward:40,types:['master','swordman','swordman']},20:{name:'DOUBLE MASTER',reward:60,types:['master','master']}});
// --- Infinite: the player carries HP, cooldowns and position between waves
function infKeepSnap(){if(!(gameMode==='infinite'&&infiniteWave>1&&state==='playing'))return null;return{b:{hp:blue.hp,max:blue.max,dash:blue.dash,dashCd:blue.dashCd,vx:blue.vx,vy:blue.vy},wc:weaponCd,sc:skillCd,sa:skinAbilityCd,sd:skinAbilityDuration,th:thunderTimer,fr:freezeReady,pr:poisonReady,cp:chronoPassiveTimer,sp:selfProjectionStacks,spt:selfProjectionTimer}}
function infKeepRestore(S){clearTransientState();if(!S)return;Object.assign(blue,S.b);weaponCd=S.wc;skillCd=S.sc;skinAbilityCd=S.sa;skinAbilityDuration=S.sd;thunderTimer=S.th;freezeReady=S.fr;poisonReady=S.pr;chronoPassiveTimer=S.cp;selfProjectionStacks=S.sp||0;selfProjectionTimer=S.spt||5}
// --- Gacha: skins can no longer be equipped here
renderSkins=function(){updateCoinLabels();$('skinCoins').textContent='◈ '+coins+' COINS';saveSkinPity();let list=$('skinList');list.innerHTML='';for(let id of Object.keys(skinData)){if(id==='pride'||id==='shadow'||id==='insecthashira')continue;let s=skinData[id],owned=ownedSkins.includes(id),row=document.createElement('div');row.className='skinrow';row.innerHTML='<div><strong style="color:'+s.color+'">✦ '+s.name+'</strong>'+(newSkins.includes(id)?'<span style="margin-left:8px;padding:1px 6px;border-radius:4px;background:#0d3a24;color:#5eff9b;font-size:9px;font-weight:900;letter-spacing:.14em">NEW</span>':'')+'<small><b>'+(skinRarity[id]||'Starter').toUpperCase()+'</b>'+(s.effect?' · '+s.effect:'')+' · '+(owned?'OWNED':'UNOWNED')+'</small></div>';let b=document.createElement('button');b.textContent=owned?'OWNED':'LOCKED';b.disabled=true;row.appendChild(b);list.appendChild(row)}}
// --- Summon animation (longer and more spectacular the rarer the pull)
function summonFx(id,rar,dup,opts){let ri=['Common','Rare','Epic','Legendary','Mythic'].indexOf(rar);let sec=rar==='Secret';ri=sec?4:ri;if(ri<0)return;let sk=skinData[id],T=sec?7.6:[1.8,2.6,3.5,4.6,6.4][ri],Tc=T*.62,cols=sec?['#3a0a0a','#6b1010','#a31313','#d11f1f','#ff3b2e']:['#c3d4e6','#5ab8ff','#c88aff','#ffc94d','#55ffe0'],col=sec?'#b31217':cols[ri],lo=Q.lite||fx==='low';
 let o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:9999;background:#02040c;cursor:pointer';let cv=document.createElement('canvas');cv.width=innerWidth;cv.height=innerHeight;cv.style.cssText='width:100%;height:100%;display:block';o.appendChild(cv);document.body.appendChild(o);
 let g=cv.getContext('2d'),w=cv.width,h=cv.height,cx=w/2,cy=h*.44,t0=performance.now(),ps=[],burst0=false,closed=false,u=Math.min(w,h)/700;
 const close=sk=>{if(closed)return;closed=true;o.remove();removeEventListener('keydown',kd);if(opts&&opts.onClose)opts.onClose(sk===true)},kd=e=>{if(e.key==='Escape')close(true)};addEventListener('keydown',kd);
 if(opts&&opts.total){let sb=document.createElement('button');sb.className='skipbtn';sb.textContent='SKIP ALL ▶▶';sb.onclick=e=>{e.stopPropagation();close(true)};o.appendChild(sb);let ct=document.createElement('div');ct.className='skipcnt';ct.textContent=opts.idx+' / '+opts.total;o.appendChild(ct)}
 o.onclick=()=>{let t=(performance.now()-t0)/1000;if(t<Tc)t0=performance.now()-Tc*1000;else if(t<T)t0=performance.now()-T*1000;else close(false)};
 (function f(){if(closed)return;requestAnimationFrame(f);let t=(performance.now()-t0)/1000,k=Math.min(1,t/Tc),ci=Math.min(ri,Math.floor(k*(ri+1))),cc=sec&&t<Tc?'rgb('+(120+Math.floor(135*Math.abs(Math.sin(t*4))))+',18,18)':(ri===4&&!sec&&t<Tc?'hsl('+(t*300%360|0)+',100%,70%)':cols[ci]);
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.fillStyle=sec?'rgba(30,2,4,.35)':'rgba(2,4,12,.35)';g.fillRect(0,0,w,h);
  if(t>Tc*.7&&t<Tc){let a=(t-Tc*.7)/(Tc*.3)*(ri+1)*1.6;g.translate((Math.random()-.5)*a,(Math.random()-.5)*a)}
  if(t>=Tc&&t<Tc+.45){let a=(ri+1)*5*(1-(t-Tc)/.45);g.translate((Math.random()-.5)*a,(Math.random()-.5)*a)}
  g.globalCompositeOperation='lighter';
  if(t<Tc){let n=lo?1:2+ri*2;for(let i=0;i<n;i++){let a=Math.random()*6.283,d=(Math.max(w,h)*.55)*(.6+Math.random()*.5);ps.push({x:cx+Math.cos(a)*d,y:cy+Math.sin(a)*d,c:cc,s:1.5+Math.random()*2.5,k:0,in:true})}
   let R=(16+k*k*46)*u*(1+Math.sin(t*(12+ri*3))*.06),gr=g.createRadialGradient(cx,cy,0,cx,cy,R*3.2);gr.addColorStop(0,'#fff');gr.addColorStop(.25,cc);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,R*3.2,0,6.283);g.fill();
   g.strokeStyle=cc;g.lineWidth=2*u;for(let i=0;i<=ri;i++){g.beginPath();g.ellipse(cx,cy,R*(1.5+i*.45),R*(.5+i*.22),t*(1.4+i*.7)*(i%2?-1:1),0,6.283);g.stroke()}}
  else{if(!burst0){burst0=true;let n=lo?30:50+ri*45;for(let i=0;i<n;i++){let a=Math.random()*6.283,s=(3+Math.random()*9)*(1+ri*.2)*u;ps.push({x:cx,y:cy,vx:Math.cos(a)*s,vy:Math.sin(a)*s,c:Math.random()<.5?col:'#fff',s:2+Math.random()*3,k:0})}}
   let b=t-Tc,fl=Math.max(0,1-b/(.35+ri*.12));if(fl>0){g.fillStyle=sec?'rgba(120,10,10,'+fl+')':'rgba(255,255,255,'+fl+')';g.fillRect(0,0,w,h)}
   for(let i=0;i<=ri;i++){let rr=(b-i*.18)*(520+ri*90)*u;if(rr>0){g.strokeStyle=col;g.globalAlpha=Math.max(0,1-rr/(w*.7));g.lineWidth=(10-i)*u;g.beginPath();g.arc(cx,cy,rr,0,6.283);g.stroke();g.globalAlpha=1}}
   let rays=8+ri*8,ra=Math.min(1,b*2)*(ri>=3?.55:.32)*Math.min(1,(T+1.2-t)/1);g.save();g.translate(cx,cy);g.rotate(t*.35);g.fillStyle=col;g.globalAlpha=Math.max(0,ra);for(let i=0;i<rays;i++){g.rotate(6.283/rays);g.beginPath();g.moveTo(0,0);g.lineTo(Math.max(w,h),-9*u*(1+ri*.4));g.lineTo(Math.max(w,h),9*u*(1+ri*.4));g.fill()}g.restore();g.globalAlpha=1;
   let rv=Math.min(1,b/.5),R=74*u*(.4+.6*Math.min(1,b*3)),gr=g.createRadialGradient(cx,cy,0,cx,cy,R*2.4);gr.addColorStop(0,sk.glow);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,R*2.4,0,6.283);g.fill();
   g.globalCompositeOperation='source-over';let og=g.createRadialGradient(cx-R*.3,cy-R*.35,2,cx,cy,R);og.addColorStop(0,'#fff');og.addColorStop(.3,sk.color);og.addColorStop(1,sk.glow);g.fillStyle=og;g.shadowBlur=40;g.shadowColor=sk.glow;g.beginPath();g.arc(cx,cy,R,0,6.283);g.fill();g.shadowBlur=0;
   g.strokeStyle=sk.accent;g.lineWidth=3*u;g.beginPath();g.ellipse(cx,cy,R*1.5,R*.55,t*1.6,0,6.283);g.stroke();
   g.globalAlpha=Math.min(1,Math.max(0,(b-.35)*2.5));g.textAlign='center';g.fillStyle='#fff';g.font='900 '+(44*u|0)+'px Segoe UI,sans-serif';g.fillStyle=sk.color;g.shadowBlur=24;g.shadowColor=sk.glow;g.fillText(sk.name.toUpperCase(),cx,cy+R+80*u);g.shadowBlur=0;
   g.fillStyle=col;g.font='900 '+(22*u|0)+'px Segoe UI,sans-serif';g.fillText('★'.repeat(sec?6:ri+1)+'  '+rar.toUpperCase()+'  '+'★'.repeat(sec?6:ri+1),cx,cy+R+120*u);g.fillStyle='#cfe8ff';g.font='700 '+(16*u|0)+'px Segoe UI,sans-serif';g.fillText(dup?'DUPLICATE · +'+(rarityRefund[rar]||10)+' COINS REFUNDED':'NEW SKIN! · EQUIP IT IN SKIN SELECTION',cx,cy+R+152*u);
   if(t>T){g.fillStyle='#8ea9c7';g.font='12px Segoe UI,sans-serif';g.fillText(opts&&opts.total?(opts.idx<opts.total?'CLICK FOR NEXT':'CLICK TO SEE ALL'):'CLICK TO CLOSE',cx,h-30)}g.globalAlpha=1}
  g.globalCompositeOperation='lighter';for(let i=ps.length-1;i>=0;i--){let p=ps[i];if(p.in){let dx=cx-p.x,dy=cy-p.y,d=Math.hypot(dx,dy);p.x+=dx*.035*(1+k*2);p.y+=dy*.035*(1+k*2);if(d<12||t>=Tc){ps.splice(i,1);continue}}else{p.x+=p.vx;p.y+=p.vy;p.vx*=.97;p.vy*=.97;p.vy+=.03;p.k+=.012;if(p.k>1){ps.splice(i,1);continue}}g.globalAlpha=p.in?.9:1-p.k;g.fillStyle=p.c;g.fillRect(p.x-p.s,p.y-p.s,p.s*2,p.s*2)}g.globalAlpha=1})()}
// --- Weapon selection (same layout as skin selection)
const WP_ORDER=['basic','saber','hammer','sunaxe','katana','insectkatana','laser','trap','disc','razor'];let wpSel='basic',wpRaf=0,wpT=0,wpPrevT=0;const wpx=$('wpPrev').getContext('2d');
openWeapons=function(){wpSel=isPride()?'sunaxe':isShadow()?'razor':(weaponData[equippedWeapon]?equippedWeapon:'basic');renderWeapons();show('weapons');if(!wpRaf){wpPrevT=performance.now();wpRaf=requestAnimationFrame(wpLoop)}}
renderWeapons=function(){updateCoinLabels();let list=$('wpList');list.innerHTML='';let sk=currentSkin(),pride=isPride(),shadow=isShadow();
 for(let type of ['Melee','Range']){list.appendChild(rarityHead(type==='Melee'?'⚔ MELEE':'➤ RANGE',''));for(let id of WP_ORDER.filter(k=>weaponData[k]&&weaponData[k].type===type)){let w=weaponData[id],owned=ownedWeapons.includes(id),b=document.createElement('button');let prideOnly=id==='sunaxe'&&!pride,prideSealed=pride&&id!=='sunaxe',shadowSealed=shadow&&id!=='razor';b.className='selcard'+(id===wpSel?' on':'');b.style.setProperty('--c',sk.color);let note=equippedWeapon===id?(id==='razor'?(razorVariant==='shadow'?'EQUIPPED · SHADOW':'EQUIPPED · NORMAL'):'EQUIPPED'):shadowSealed?'SEALED · SHADOW MONARCH WIELDS ONLY MONO RAZORS':prideSealed?'SEALED · PRIDE ONLY WIELDS SUN AXE':prideOnly?'🔒 ONLY THE PRIDE CAN WIELD THIS':owned?'OWNED':(id==='insectkatana'&&!ownedSkins.includes('insecthashira')?'🔒 INSECT HASHIRA':id==='insectkatana'?w.cost+' ◈':id==='katana'&&!katanaUnlocked()?'🔒 STAGE 10 BOSS':id==='razor'&&!razorUnlocked()?'🔒 CH.2 STAGE 10':'🔒 '+w.cost+' ◈');b.innerHTML='<span class="orb" style="background:radial-gradient(circle at 35% 30%,#fff,'+sk.color+' 32%,'+sk.glow+');opacity:'+((owned||id==='sunaxe'||id==='razor')&&!prideOnly&&!prideSealed&&!shadowSealed?1:.4)+'"></span><span><strong style="color:'+sk.color+'">'+w.name+'</strong><small>'+note+' · '+w.kind.toUpperCase()+' · '+(type==='Melee'?'⚔':'➤')+'</small></span>';b.onclick=()=>{wpSel=id;renderWeapons()};list.appendChild(b)}}
 let w=weaponData[wpSel],owned=ownedWeapons.includes(wpSel),katanaLocked=(wpSel==='katana'&&!katanaUnlocked()),razorLocked=(wpSel==='razor'&&!razorUnlocked()&&!isShadow()),prideOnly=wpSel==='sunaxe'&&!pride,prideSealed=pride&&wpSel!=='sunaxe',shadowSealed=shadow&&wpSel!=='razor',insectKatana=wpSel==='insectkatana',insectSkinUnlocked=ownedSkins.includes('insecthashira'),insectBlocked=insectKatana&&(owned?!ikCanWield():!insectSkinUnlocked);
 let spec=wpSel==='razor'?RAZOR_SPECS[razorVariant==='shadow'?'shadow':'normal']:null;
 $('wpName').textContent=spec?spec.title:w.name;$('wpName').style.color=spec?spec.tone:sk.color;
 $('wpRar').textContent=spec?spec.rarity:w.type.toUpperCase()+' · '+w.kind.toUpperCase()+(shadowSealed?' · SEALED BY THE SHADOW MONARCH':prideOnly?' · PRIDE EXCLUSIVE':prideSealed?' · SEALED BY THE PRIDE':owned?'':(coins>=w.cost?' · BUY '+w.cost+' ◈':' · NEED '+w.cost+' ◈'));
 $('wpStats').innerHTML='<div class="wpgrid"><div class="wpstat"><em>Attack</em><b>'+w.attack+'</b></div><div class="wpstat"><em>Damage</em><b>'+w.damage+'</b></div><div class="wpstat"><em>Cooldown</em><b>'+w.cooldown+'</b></div><div class="wpstat"><em>Range</em><b>'+w.range+'</b></div><div class="wpstat wide"><em>Skill</em><b>'+(w.cleanName||w.skill||'—')+'</b></div></div>';
 if(spec){
  $('wpMoves').innerHTML='<b style="color:'+spec.tone+'">'+spec.label+' · '+spec.title+'</b><div class="moveline"><em>PRIMARY</em><span>'+spec.primary+'</span></div><div class="moveline"><em>PASSIVE</em><span style="color:'+spec.tone+'">'+spec.passive+'</span></div><div class="moveline"><em>SKILL</em><span>'+spec.skill+'</span></div><div class="moveline"><em>LORE</em><span style="color:'+spec.tone+';opacity:.9">'+spec.desc+'</span></div>';
 }else{
  $('wpMoves').innerHTML='<b>PRIMARY / SKILL</b><div class="moveline"><em>PRIMARY</em><span>'+(w.cleanP||w.primary)+'</span></div><div class="moveline"><em>SKILL</em><span>'+(w.cleanS||w.skill||'-')+'</span></div>';
 }
 let eb=$('wpEquip');let razorEquipped=wpSel==='razor'&&equippedWeapon==='razor';
 const projSealed=isProjection();
  let insectText='';
  if(insectKatana){
   if(owned)insectText=ikCanWield()?'EQUIP THIS WEAPON':'OWNED · ONLY INSECT HASHIRA';
   else if(!insectSkinUnlocked)insectText='🔒 UNLOCK INSECT HASHIRA';
   else if(coins<w.cost)insectText='NEED '+w.cost+' ◈';
   else if(!ikCanWield())insectText='BUY · '+w.cost+' ◈';
   else insectText='BUY & EQUIP · '+w.cost+' ◈';
   if(equippedWeapon===wpSel)insectText='EQUIPPED';
  }
  eb.disabled=isEcl()||projSealed||insectBlocked||prideOnly||prideSealed||shadowSealed||katanaLocked||razorLocked||(!owned&&coins<w.cost&&!prideOnly)||(equippedWeapon===wpSel&&!razorEquipped);
 eb.textContent=isEcl()?'SEALED · ECLIPSE CORE':projSealed?'SEALED · PROJECTION FRAME USES ONLY BASIC DASH':insectKatana?insectText:shadowSealed?'SEALED · SHADOW MONARCH WIELDS ONLY THE MONO RAZORS':prideOnly?'🔒 ONLY THE PRIDE CAN WIELD THIS':prideSealed?'SEALED · THE PRIDE WIELDS ONLY THE SUN AXE':katanaLocked?'🔒 BEAT STAGE 10 BOSS':razorLocked?'🔒 BEAT CH.2 STAGE 10':razorEquipped?'CHANGE BLADES · '+(razorVariant==='shadow'?'SHADOW DAGGERS':'NORMAL'):owned?'EQUIP THIS WEAPON':'BUY & EQUIP · '+w.cost+' ◈'}
$('wpEquip').onclick=()=>{if(isEcl()||isProjection())return;if(isPride()&&wpSel!=='sunaxe'){toast('THE PRIDE WIELDS ONLY THE SUN AXE');return}if(wpSel==='sunaxe'&&!isPride()){toast('ONLY THE PRIDE CAN WIELD THE SUN AXE');return}if(isShadow()&&wpSel!=='razor'){toast('THE SHADOW MONARCH WIELDS ONLY THE MONO RAZORS');return}if(equippedSkin==='insecthashira'&&wpSel!=='insectkatana'){toast('INSECT HASHIRA WIELDS ONLY THE INSECT KATANA');return}if(wpSel==='insectkatana'){
 let insectOwned=ownedWeapons.includes('insectkatana');
 if(insectOwned){
  if(!ikCanWield()){toast('ONLY INSECT HASHIRA CAN WIELD THE INSECT KATANA');return}
 }else if(!ownedSkins.includes('insecthashira')){toast('UNLOCK INSECT HASHIRA FIRST');return}
 else if(!ikCanWield()){ // buy while another skin is equipped; Insect Hashira is required only to wield
  let w=weaponData.insectkatana;
  if(coins<w.cost){toast('NOT ENOUGH COINS');return}
  coins-=w.cost;ownedWeapons.push('insectkatana');saveEconomy();renderWeapons();toast(w.name.toUpperCase()+' PURCHASED');return
 }
}
if(wpSel==='katana'&&!katanaUnlocked()){toast('🔒 BEAT THE STAGE-10 BOSS TO UNLOCK KATANA');return}if(wpSel==='razor'&&!razorUnlocked()&&!isShadow()){toast('🔒 CLEAR CHAPTER 2 STAGE 10 TO UNLOCK MONO RAZORS');return}if(wpSel==='razor'){openRazorPick();return}if(equippedWeapon===wpSel)return;let w=weaponData[wpSel];if(!ownedWeapons.includes(wpSel)){if(coins<w.cost)return;coins-=w.cost;ownedWeapons.push(wpSel);toast(w.name.toUpperCase()+' PURCHASED')}equippedWeapon=wpSel;saveEconomy();renderWeapons();toast(w.name.toUpperCase()+' EQUIPPED')};
function openRazorPick(){
 let sh=isShadow();
 $('razorPickSub').textContent=sh?'Choose the blades the Shadow Monarch will carry.':'Choose the classic Mono Razors. Shadow Daggers require the Shadow Monarch.';
 $('razorNormalBtn').disabled=false;$('razorShadowBtn').disabled=!sh;
 $('razorShadowNote').textContent=sh?'LEFT CRIMSON · RIGHT VOID-VIOLET':('REQUIRES SHADOW MONARCH');
 $('razorNormalDesc').textContent=RAZOR_SPECS.normal.desc;
 $('razorShadowDesc').textContent=RAZOR_SPECS.shadow.desc;
 $('razorNormalDesc').style.color='';
 $('razorShadowDesc').style.color='#c7a1ff';
 $('razorNormalBtn').style.boxShadow=razorVariant==='normal'?'0 0 22px #38dfff88':'';
 $('razorShadowBtn').style.boxShadow=razorVariant==='shadow'?'0 0 24px #a855ff88':'';
 show('razorPick');
}
function pickRazorVariant(kind){
 if(kind==='shadow'&&!isShadow()){toast('EQUIP SHADOW MONARCH TO AWAKEN THE SHADOW DAGGERS');return}
 if(!ownedWeapons.includes('razor')){let cost=weaponData.razor.cost;if(coins<cost){toast('NEED '+cost+' ◈ FOR MONO RAZORS');return}coins-=cost;ownedWeapons.push('razor');toast('MONO RAZORS PURCHASED')}
 razorVariant=kind==='shadow'?'shadow':'normal';equippedWeapon='razor';
 saveEconomy();show('weapons');renderWeapons();if(!wpRaf){wpPrevT=performance.now();wpRaf=requestAnimationFrame(wpLoop)}
 toast(kind==='shadow'?'SHADOW DAGGERS EQUIPPED':'NORMAL MONO RAZORS EQUIPPED');
}
$('razorNormalBtn').onclick=()=>pickRazorVariant('normal');
$('razorShadowBtn').onclick=()=>pickRazorVariant('shadow');
$('razorPickBack').onclick=()=>{show('weapons');renderWeapons();if(!wpRaf){wpPrevT=performance.now();wpRaf=requestAnimationFrame(wpLoop)}};
function wpLoop(ts){if($('weapons').style.display==='none'){wpRaf=0;return}wpRaf=requestAnimationFrame(wpLoop);let gap=fx==='low'?50:fx==='medium'?33:0;if(ts-wpPrevT<gap)return;let dt=Math.min(.05,(ts-wpPrevT)/1000||.016);wpPrevT=ts;wpDraw(dt)}
function wpDraw(dt){let g=wpx,sk=currentSkin(),t=wpT+=dt,c=120,id=wpSel,bx=c-34,by=c+Math.sin(t*2)*3,ph=(t%1.6)/1.6;g.clearRect(0,0,240,240);g.globalCompositeOperation='source-over';let bg=g.createRadialGradient(c,c,8,c,c,c);bg.addColorStop(0,hexA(sk.glow,.34));bg.addColorStop(1,hexA(sk.glow,0));g.fillStyle=bg;g.fillRect(0,0,240,240);
 g.lineCap='round';g.strokeStyle=sk.accent;g.fillStyle=sk.color;g.shadowBlur=14;g.shadowColor=sk.glow;
 if(id==='basic'){for(let i=1;i<5;i++){g.globalAlpha=.5-i*.09;g.beginPath();g.arc(bx-i*14+ph*20,by,26-i*3,0,6.283);g.fill()}g.globalAlpha=1}
 else if(id==='insectkatana'){
  let a=-1+Math.min(ph*1.6,1)*2,R=30;g.save();g.translate(bx,by);g.rotate(a);
  g.strokeStyle='#3b2140';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(R-4,0);g.lineTo(R+16,0);g.stroke();
  g.strokeStyle='#e9d5ff';g.lineWidth=1.4;for(let i=0;i<4;i++){g.beginPath();g.moveTo(R+1+i*4,-4);g.lineTo(R+5+i*4,4);g.stroke()}
  let flap=.6+.4*Math.sin(elapsed*5);g.fillStyle='#c084fc';g.shadowBlur=14;g.shadowColor='#7c3aed';
  g.beginPath();g.ellipse(R+20,-8,10*flap,6,-.6,0,TAU);g.fill();g.beginPath();g.ellipse(R+20,8,10*flap,6,.6,0,TAU);g.fill();
  g.shadowBlur=18;g.shadowColor='#7c3aed';g.strokeStyle='#b781ff';g.lineWidth=3;g.beginPath();g.moveTo(R+26,0);g.quadraticCurveTo(R+72,-4,R+116,-10);g.stroke();
  g.strokeStyle='#ffffff';g.lineWidth=1.1;g.shadowBlur=0;g.beginPath();g.moveTo(R+28,-1);g.lineTo(R+112,-9);g.stroke();
  g.fillStyle='#f4eaff';g.beginPath();g.arc(R+116,-10,2.4,0,TAU);g.fill();g.restore();
  g.globalAlpha=Math.max(0,1-ph*1.4);g.lineWidth=4;g.strokeStyle='#d8a8ff';g.beginPath();g.arc(bx,by,84,-1,a);g.stroke();g.globalAlpha=1;
 }
 else if(id==='saber'||id==='katana'){let a=-1+Math.min(ph*1.6,1)*2;g.save();g.translate(bx,by);g.rotate(a);g.lineWidth=id==='saber'?8:4;g.beginPath();g.moveTo(26,0);if(id==='katana')g.quadraticCurveTo(70,-10,104,-24);else g.lineTo(96,0);g.stroke();g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(30,0);g.lineTo(id==='saber'?92:98,id==='saber'?0:-21);g.stroke();g.restore();g.globalAlpha=Math.max(0,1-ph*1.4);g.lineWidth=5;g.beginPath();g.arc(bx,by,84,-1,a);g.stroke();g.globalAlpha=1}
 else if(id==='razor'){
   let shadow=razorShadowActive();
   let pal=s=>shadow?(s<0?{c:'#ff2d55',g:'#a3002b',a:'#ffd6dd'}:{c:'#a855ff',g:'#521a99',a:'#e8d6ff'}):{c:sk.color,g:sk.glow,a:sk.accent};
   let cyc=(ph*2)%1,side=Math.floor(ph*2)%2?-1:1;
   for(let s=-1;s<=1;s+=2){
     let P=pal(s),ang;
     if(s===side){
       let q=cyc;
       if(q<.18){let k=q/.18;ang=s*.62+(s*1.5-s*.62)*(k*k)}
       else if(q<.7){let k=(q-.18)/.52;ang=s*1.5+(-s*.78-s*1.5)*(1-Math.pow(1-k,3))}
       else{let k=(q-.7)/.3;ang=-s*.78+(s*.62+s*.78)*(k*k*(3-2*k))}
     }else ang=s*.55+Math.sin(t*2+s)*.06;
     g.save();g.translate(bx,by);g.rotate(ang);g.translate(6,0);
     g.shadowBlur=s===side?26:16;g.shadowColor=P.g;
     g.fillStyle='#0d2238';g.strokeStyle=P.a;g.lineWidth=1.6;g.fillRect(2,-3,11,6);g.strokeRect(2,-3,11,6);
     g.strokeStyle=P.g;g.lineWidth=2.2;g.beginPath();g.moveTo(13,-6);g.lineTo(13,6);g.stroke();
     let grd=g.createLinearGradient(13,0,52,0);grd.addColorStop(0,P.c);grd.addColorStop(.55,P.a);grd.addColorStop(1,'#ffffff');g.fillStyle=grd;
     g.beginPath();g.moveTo(14,-3.4);g.lineTo(42,-1.6);g.lineTo(52,0);g.lineTo(42,1.6);g.lineTo(14,3.4);g.closePath();g.fill();
     g.strokeStyle='#ffffff';g.lineWidth=1.1;g.beginPath();g.moveTo(16,0);g.lineTo(50,0);g.stroke();
     g.restore();
   }
   if(cyc<.82){let P=pal(side);g.globalCompositeOperation='lighter';g.shadowBlur=20;g.shadowColor=P.g;g.strokeStyle=P.a;g.lineWidth=3;g.globalAlpha=.3+.3*Math.sin(cyc*Math.PI);g.beginPath();g.arc(bx,by,62,side*1.3,-side*.8,side>0);g.stroke();g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 }
 else if(id==='hammer'){let a=-1.3+Math.min(ph*1.5,1)*1.8;g.save();g.translate(bx,by);g.rotate(a);g.lineWidth=6;g.beginPath();g.moveTo(26,0);g.lineTo(76,0);g.stroke();g.fillRect(70,-20,28,40);g.restore();if(ph>.6){g.globalAlpha=(1-ph)*2;g.beginPath();g.ellipse(bx+60,by+34,(ph-.6)*180,(ph-.6)*44,0,0,6.283);g.stroke();g.globalAlpha=1}}
 else if(id==='sunaxe'){let a=-1.4+Math.min(ph*1.4,1)*2.1;g.save();g.translate(bx,by);g.rotate(a);g.strokeStyle='#ffd36e';g.lineWidth=5;g.beginPath();g.moveTo(24,0);g.lineTo(78,0);g.stroke();g.translate(78,0);g.rotate(-.5);g.fillStyle='#ffb52e';g.strokeStyle='#fff6c8';g.lineWidth=1.5;g.beginPath();g.arc(0,0,18,-1.2,1.2);g.arc(-6,0,10,.95,-.95,true);g.closePath();g.fill();g.stroke();g.fillStyle='#fff6c8';g.beginPath();g.arc(-1,0,4,0,6.283);g.fill();g.restore();if(ph>.55){g.globalCompositeOperation='lighter';g.globalAlpha=(1-ph)*2;g.strokeStyle='#ffd36e';g.lineWidth=3;g.beginPath();g.arc(bx+70,by+28,(ph-.55)*220,0,6.283);g.stroke();for(let i=0;i<8;i++){let q=i*Math.PI/4+t;g.beginPath();g.moveTo(bx+70+Math.cos(q)*20,by+28+Math.sin(q)*12);g.lineTo(bx+70+Math.cos(q)*(ph-.55)*200,by+28+Math.sin(q)*(ph-.55)*90);g.stroke()}g.globalAlpha=1;g.globalCompositeOperation='source-over'}}
 else if(id==='laser'){g.fillRect(bx+22,by-6,38,12);if(ph>.35&&ph<.8){g.lineWidth=7;g.beginPath();g.moveTo(bx+60,by);g.lineTo(230,by);g.stroke();g.strokeStyle='#fff';g.lineWidth=2;g.stroke()}}
 else if(id==='trap'){g.lineWidth=3;for(let i=0;i<3;i++){let x=bx+54+i*30,y=by+28-i*26;g.beginPath();g.arc(x,y,9,0,6.283);g.fill();g.save();g.translate(x,y);g.rotate(t*(1+i*.4));g.strokeRect(-14,-14,28,28);g.restore()}}
 else if(id==='disc'){let a=ph*6.283,x=bx+60+Math.cos(a)*70-70*(1-Math.cos(a))*.2,y=by+Math.sin(a)*34;g.lineWidth=4;g.save();g.translate(x,y);g.rotate(t*10);g.beginPath();g.arc(0,0,15,0,6.283);g.stroke();g.beginPath();g.moveTo(-15,0);g.lineTo(15,0);g.moveTo(0,-15);g.lineTo(0,15);g.stroke();g.restore()}
 g.shadowBlur=24;let gr=g.createRadialGradient(bx-8,by-9,2,bx,by,32);gr.addColorStop(0,'#fff');gr.addColorStop(.25,sk.color);gr.addColorStop(1,sk.glow);g.fillStyle=gr;g.beginPath();g.arc(bx,by,30,0,6.283);g.fill();g.shadowBlur=0}
// --- Guard (G / Shift, 0.5s) and Parry (attacks colliding)
var guardT=0,guardCd=0,hitStop=0,pFlash=0,kbs=[],perfectWindow=0;const GUARD_TIME=.5,GUARD_CD=5,PERFECT_WINDOW=.22;
const angDiff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
function startGuard(){if(masterIntroActive()||state!=='playing'||guardT>0||guardCd>0||blue.hp<=0)return;guardT=GUARD_TIME+(trial2GuardBonus||0);guardCd=GUARD_CD;perfectWindow=PERFECT_WINDOW;sfx('guard');ring(blue.x,blue.y,'#7be8ff',74,'prism')}
addEventListener('keydown',e=>{if(e.repeat)return;if(e.key==='g'||e.key==='G'||e.key==='Shift')startGuard()});
{const _dm=damage;damage=function(t,a,x,y,l,c){if(t===blue&&guardT>0&&a>0){
  if(perfectWindow>0){perfectWindow=0;texts.push({x:blue.x,y:blue.y-52,text:'PERFECT PARRY!',color:'#fff3b0',life:1.2});doParry(x,y,nearestFoe(x,y));return}
  ring(blue.x,blue.y,'#bff6ff',96,'prism');burst(blue.x,blue.y,'#ffffff',16,6,'shard');texts.push({x:blue.x,y:blue.y-40,text:'BLOCKED',color:'#9fefff',life:.7});shake=Math.max(shake,6);comboBump();return}return _dm.apply(this,arguments)}}
function nearestFoe(x,y){let b=null,bd=1e9;for(let e of enemies){if(e.hp<=0)continue;let d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;b=e}}return b}
function doParry(x,y,foe){comboBump();sfx('parry')
 // Knock the player and the attacker apart along the same axis, never in the same direction.
 let a=Math.atan2(blue.y-y,blue.x-x);
 if(foe){let dx=x-foe.x,dy=y-foe.y,d=Math.hypot(dx,dy);a=d>1?Math.atan2(dy,dx):Math.atan2(blue.y-foe.y,blue.x-foe.x)}
 kbs.push({t:blue,vx:Math.cos(a)*24,vy:Math.sin(a)*24});
 if(foe)kbs.push({t:foe,vx:-Math.cos(a)*28,vy:-Math.sin(a)*28});
 ring(x,y,'#ffffff',150,'plain');ring(x,y,'#ffd76a',110,'solar');ring(x,y,'#7be8ff',80,'prism');burst(x,y,'#ffffff',34,11,'spark');burst(x,y,'#ffd76a',22,9,'flare');texts.push({x,y:y-18,text:'PARRIED!',color:'#fff3b0',life:1});shake=Math.max(shake,30);hitStop=.09;pFlash=.2;if(guardCd>3)guardCd=3}
function parryCheck(){if(state!=='playing')return;
 for(let q of enemyShots){if(q.life<=0||q.friendly)continue;let r=q.r||6,slash=slashes.find(s=>{if(s.life<=0)return false;let d=Math.hypot(q.x-s.x,q.y-s.y);return d<s.radius+r+8&&d>s.radius*.3&&angDiff(Math.atan2(q.y-s.y,q.x-s.x),s.angle)<1.05}),wave=slashWaves.find(w=>w.life>0&&Math.hypot(w.x-q.x,w.y-q.y)<r+34),hit=shots.find(s=>s.life>0&&Math.hypot(s.x-q.x,s.y-q.y)<r+14)||wave||slash;
  if(!hit)continue;
  let shooter=nearestFoe(q.x-(q.vx||0)*12,q.y-(q.vy||0)*12);
  if((equippedWeapon==='saber'||equippedWeapon==='razor')&&!q.wave&&(slash||wave)){
    q.vx=-q.vx;q.vy=-q.vy;q.friendly=true;q.damage=Math.max(20,q.damage*2);q.label='REFLECTED LASER';q.life=Math.max(q.life,2.5);
    ring(q.x,q.y,'#9cfaff',72,'prism');burst(q.x,q.y,'#c8ffff',14,5,'spark');texts.push({x:q.x,y:q.y-24,text:'REFLECT!',color:'#9cfaff',life:.8});
  }else{q.life=0;q.damage=0;if(hit.damage!==undefined&&!hit.radius&&!hit.dirX)hit.life=0}
  doParry(q.x,q.y,shooter)}}
function meleeParried(e,reach){for(let s of slashes){if(s.life<=0)continue;let d=Math.hypot(e.x-s.x,e.y-s.y);if(d<s.radius+reach&&angDiff(Math.atan2(e.y-s.y,e.x-s.x),s.angle)<1.25)return s}return null}
{const _ss=swordStrike;swordStrike=function(e,a,l,big){if(meleeParried(e,big?104:90)){e.swing=.28;doParry((e.x+blue.x)/2,(e.y+blue.y)/2,e);return}return _ss.apply(this,arguments)}}
{const _ms=masterSlash;masterSlash=function(e){if(meleeParried(e,M_REACH-26)){e.swing=.38;doParry((e.x+blue.x)/2,(e.y+blue.y)/2,e);return}return _ms.apply(this,arguments)}}
function applyKb(dt){for(let k of kbs){let t=k.t;t.x=clamp(t.x+k.vx,40,W-40);t.y=clamp(t.y+k.vy,40,H-40);k.vx*=.87;k.vy*=.87;k.l=(k.l||0)+dt}kbs=kbs.filter(k=>k.l<.4&&Math.hypot(k.vx,k.vy)>.6)}
{const _up=update;update=function(dt){if(hitStop>0){hitStop-=dt;return}guardT=Math.max(0,guardT-dt);guardCd=Math.max(0,guardCd-dt);perfectWindow=Math.max(0,perfectWindow-dt);pFlash=Math.max(0,pFlash-dt);parryCheck();_up(dt);applyKb(dt);let gh=document.getElementById('guardHud');if(gh){let s='GUARD · G / SHIFT · '+(guardT>0?('ACTIVE'+(perfectWindow>0?' · PERFECT':'')):guardCd>0?guardCd.toFixed(1)+'s':'READY');if(gh.textContent!==s)gh.textContent=s}}}
document.getElementById('hud').insertAdjacentHTML('beforeend','<div id="guardHud" style="position:absolute;right:calc(50% + 140px);bottom:42px;white-space:nowrap;font:900 11px Segoe UI,sans-serif;letter-spacing:.16em;color:#9fefff;text-shadow:0 0 8px #00cfff;pointer-events:none"></div>');
{const _r=render;render=function(){_r();if(state!=='playing'&&state!=='paused')return;ctx.save();ctx.setTransform(RS,0,0,RS,0,0);ctx.scale(CW/W,CH/H);if(guardT>0){let a=Math.min(1,guardT/.12),R=blue.r+20+Math.sin(elapsed*30)*1.5;ctx.globalCompositeOperation='lighter';ctx.shadowBlur=22;ctx.shadowColor='#7be8ff';ctx.strokeStyle='rgba(160,240,255,'+(.85*a)+')';ctx.lineWidth=4;ctx.beginPath();for(let i=0;i<6;i++){let q=i*Math.PI/3+elapsed*2;i?ctx.lineTo(blue.x+Math.cos(q)*R,blue.y+Math.sin(q)*R):ctx.moveTo(blue.x+Math.cos(q)*R,blue.y+Math.sin(q)*R)}ctx.closePath();ctx.stroke();ctx.fillStyle='rgba(120,220,255,'+(.14*a)+')';ctx.fill()}
 if(pFlash>0){ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(255,246,210,'+(pFlash/.2*.4*(accFlash?1:0))+')';ctx.fillRect(0,0,W,H)}ctx.restore()}}


/* ===== v1.5 · Combo + Overdrive · Brute Ball · Guard 5s/3s ===== */
Object.assign(FOES,{brute:{name:'BRUTE BALL',hp:170,speed:3.4,aggressive:true,skill:false,attackCd:3.6,skillCd:14,firstAttack:2,firstSkill:6,r:40}});
Object.assign(FOES,{demon:{name:'DEMON',hp:200,speed:3.0,aggressive:true,skill:false,attackCd:2.4,skillCd:10,firstAttack:1.4,firstSkill:10,r:28}});
Object.assign(FOES,{lowerdemon:{name:'LOWER DEMON',hp:400,speed:2.1,aggressive:true,skill:false,attackCd:2.8,skillCd:20,firstAttack:1.8,firstSkill:20,r:34}});
Object.assign(FOES,{frozenlotus:{name:'FROZEN LOTUS',hp:900,speed:2.4,aggressive:true,skill:false,attackCd:99,skillCd:99,firstAttack:99,firstSkill:99,r:44}});
Object.assign(FOES,{
 lurker:{name:'VINE LURKER',hp:120,speed:5.4,aggressive:true,skill:false,attackCd:2.8,skillCd:9,firstAttack:1.4,firstSkill:4.5,dmg:20},
 skirmisher:{name:'SKIRMISHER',hp:100,speed:5.2,aggressive:true,skill:false,attackCd:3,skillCd:6,firstAttack:1.2,firstSkill:1.2,dmg:8},
 thornsplitter:{name:'THORN SPLITTER',hp:120,speed:5.4,aggressive:true,skill:false,attackCd:3.0,skillCd:99,firstAttack:1.5,firstSkill:99,dmg:30},
 spore:{name:'SPORE BOMBER',hp:95,speed:4.0,aggressive:true,skill:false,attackCd:3.5,skillCd:12,firstAttack:1.8,firstSkill:6},
 thornsentinel:{name:'THORN SENTINEL',hp:140,speed:3.6,aggressive:true,skill:false,attackCd:2.2,skillCd:10,firstAttack:1.2,firstSkill:5,r:30},
 grovewarden:{name:'GROVE WARDEN',hp:280,speed:2.6,aggressive:true,skill:false,attackCd:3.2,skillCd:14,firstAttack:2.2,firstSkill:7,r:54},
 bloomcolossus:{name:'BLOOM COLOSSUS',hp:520,speed:2.2,aggressive:true,skill:false,attackCd:3.0,skillCd:12,firstAttack:2.2,firstSkill:6,r:88}
});
CHAPTER2[13]={name:'BRUTE FORCE',reward:40,types:['brute','swordman','swordman']};
var combo=0,comboT=0,odT=0,bWaves=[];const COMBO_TIME=8,COMBO_NEED=20,OD_TIME=8,BR_R=[125,185,250],BR_SMASH=125;
// combo counts every direct hit on an enemy (damage-over-time ticks excluded)
{const _dm2=damage;damage=function(t,a,x,y,l,c){let direct=t&&t.isEnemy&&a>0&&state==='playing'&&!/BURN|POISON|TOX|CLOUD|ECLIPSE|BEAM|FLAME/i.test(String(l)),hit=direct;_dm2.call(this,t,direct&&odT>0?a+10:a,x,y,l,c);if(hit){comboT=COMBO_TIME;if(odT<=0){combo++;if(combo>=COMBO_NEED){combo=0;comboT=0;odT=OD_TIME;toast('OVERDRIVE!');ring(blue.x,blue.y,'#ff9a1f',170,'solar');ring(blue.x,blue.y,'#fff2c0',110,'plain');burst(blue.x,blue.y,'#ffb347',36,10,'flare');texts.push({x:blue.x,y:blue.y-48,text:'OVERDRIVE!',color:'#ffb347',life:1.2});shake=Math.max(shake,18)}}}}}
{const _up2=update;update=function(dt){if(hitStop<=0&&state==='playing'){if(comboT>0){comboT-=dt;if(comboT<=0)combo=0}if(odT>0){odT=Math.max(0,odT-dt);let x=dt*(1/.7-1);weaponCd=Math.max(0,weaponCd-x);skillCd=Math.max(0,skillCd-x);skinAbilityCd=Math.max(0,skinAbilityCd-x);blue.dashCd=Math.max(0,blue.dashCd-x);guardCd=Math.max(0,guardCd-x);freezeReady=Math.max(0,freezeReady-x);poisonReady=Math.max(0,poisonReady-x);if(equippedSkin==='thunder')thunderTimer-=x;if(equippedSkin==='chrono')chronoPassiveTimer-=x;if(Math.random()<.5)particles.push({x:blue.x+(Math.random()-.5)*34,y:blue.y+(Math.random()-.5)*34,vx:(Math.random()-.5)*1.5,vy:-1-Math.random()*2,life:.45,max:.45,size:2+Math.random()*3,color:Math.random()<.5?'#ff9a1f':'#ffd36a',shape:'flare'})}
 let cf=document.getElementById('comboFill'),cl=document.getElementById('comboLbl');if(cf){let od=odT>0;cf.style.width=(od?odT/OD_TIME:comboT/COMBO_TIME)*100+'%';cf.style.background=od?'linear-gradient(90deg,#ff3d1f,#ffb347,#fff2c0)':'linear-gradient(90deg,#ff7a00,#ffb347)';let s=od?'OVERDRIVE · '+odT.toFixed(1)+'s · +10 DAMAGE · +50% SPEED · -30% CD':'COMBO ×'+combo+' / '+COMBO_NEED;if(cl.textContent!==s)cl.textContent=s;cl.style.color=od?'#fff2c0':'#ffb347';cf.parentNode.style.opacity=od||combo>0?1:.45}}_up2(dt)}}
document.getElementById('hud').insertAdjacentHTML('beforeend','<div id="comboHud"><div id="comboLbl" style="font:900 10px Segoe UI,sans-serif;letter-spacing:.16em;color:#ffb347;text-shadow:0 0 8px #ff7a00;margin-bottom:2px">COMBO ×0 / 20</div><div class="dashbar" style="opacity:.45"><div id="comboFill" style="height:100%;width:0;background:linear-gradient(90deg,#ff7a00,#ffb347);box-shadow:0 0 14px #ff8a1f;transition:width .08s"></div></div></div>');
{const _r3=render;render=function(){_r3();if(state!=='playing'&&state!=='paused')return;ctx.save();ctx.setTransform(RS,0,0,RS,0,0);ctx.scale(CW/W,CH/H);ctx.globalCompositeOperation='lighter';
 if(odT>0){let R=blue.r+14+Math.sin(elapsed*18)*3;ctx.shadowBlur=26;ctx.shadowColor='#ff7a00';ctx.strokeStyle='rgba(255,170,60,.9)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(blue.x,blue.y,R,0,6.283);ctx.stroke();ctx.strokeStyle='rgba(255,240,190,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(blue.x,blue.y,R+8,elapsed*6,elapsed*6+2.4);ctx.stroke()}
 for(let w of bWaves){let k=1-w.t/.6,R=w.R*(.2+.8*Math.min(1,k*2.6)),fa=Math.max(0,1-k);ctx.shadowBlur=26;ctx.shadowColor='#ff5a1f';ctx.globalAlpha=fa*.8;ctx.fillStyle='rgba(255,90,40,.16)';ctx.beginPath();ctx.arc(w.x,w.y,R,0,6.283);ctx.fill();ctx.strokeStyle='#ffd0a0';ctx.lineWidth=9*fa+2;ctx.beginPath();ctx.arc(w.x,w.y,R,0,6.283);ctx.stroke();ctx.strokeStyle='#ff6a3a';ctx.lineWidth=4*fa+1;ctx.beginPath();ctx.arc(w.x,w.y,R*.72,0,6.283);ctx.stroke();ctx.globalAlpha=Math.min(1,fa*1.6);ctx.strokeStyle='#ff9a4a';ctx.lineWidth=3;ctx.shadowBlur=12;for(let c of w.cr){ctx.beginPath();ctx.moveTo(w.x,w.y);let reach=Math.min(1,k*3);for(let q of c)ctx.lineTo(w.x+q[0]*w.R*reach,w.y+q[1]*w.R*reach);ctx.stroke()}ctx.globalAlpha=1}
 ctx.restore()}}
// ----- Brute Ball
function bruteSmash(e,R){let T=hostileTarget(e),d=Math.hypot(T.x-e.x,T.y-e.y);e.rec=.35;bWaves.push({x:e.x,y:e.y,R,t:.6,cr:Array.from({length:11},(_,i)=>{let a=i*.57+Math.random()*.3,p=[];for(let j=1;j<=5;j++){let aa=a+(Math.random()-.5)*.35;p.push([Math.cos(aa)*j*.19,Math.sin(aa)*j*.19])}return p})});ring(e.x,e.y,'#ff6a3a',R,'plain');ring(e.x,e.y,'#ffd0a0',R*.6,'plain');burst(e.x,e.y,'#ffb347',26,9,'spark');burst(e.x,e.y,'#5a3040',24,11,'square');burst(e.x,e.y,'#9a8078',12,3,'mist');shake=Math.max(shake,22);
 if(T===blue&&meleeParried(e,e.r+25)){doParry((e.x+blue.x)/2,(e.y+blue.y)/2,e);return}
 if(d<=R+T.r*.5){if(T===blue&&equippedSkin==='chrono'&&chronoBarrier>0){barrierBlock(Math.atan2(blue.y-e.y,blue.x-e.x));return}hostileHit(T,e.mini?25:20,T.x,T.y,'GROUND SMASH','#ff6a3a')}}
function updateBrute(e,dt){e.rec=Math.max(0,(e.rec||0)-dt);if(e.hp/e.max<.5&&Math.random()<.3)particles.push({x:e.x+(Math.random()-.5)*e.r,y:e.y-e.r*.4,vx:(Math.random()-.5)*.8,vy:-.8-Math.random(),life:.7,max:.7,size:3+Math.random()*3,color:'#8a6a60',shape:'mist'});let T=hostileTarget(e),m=e.mini?1.2:1,f=FOES.brute,d=Math.hypot(T.x-e.x,T.y-e.y),a=e.attack;e.aim=Math.atan2(T.y-e.y,T.x-e.x);
 // Trial mini-brutes: telegraphed charge toward the player, 5s cooldown, punishable recovery.
 if(e.mini&&stage===101){
  let c=e.charge;
  if(c){
   if(c.phase==='wind'){
    c.t-=dt;
    if(c.t<=0){e.vx=c.dx*21;e.vy=c.dy*21;e.dash=.38;e.rushGrace=.55;c.phase='dash';c.t=.38;c.hit=false;ring(e.x,e.y,'#ffd36e',e.r+44,'plain');burst(e.x,e.y,'#ffb347',24,10,'spark');sfx('dash');shake=Math.max(shake,9)}
   }else{
    c.t-=dt;
    if(!c.hit&&Math.hypot(T.x-e.x,T.y-e.y)<e.r+T.r+10){
     c.hit=true;let hx=T.x-e.x,hy=T.y-e.y,hd=Math.hypot(hx,hy)||1;
     hostileHit(T,12,T.x,T.y,'BRUTE CHARGE','#ffb347');
     T.vx=hx/hd*15;T.vy=hy/hd*15;
     shake=Math.max(shake,12);burst(T.x,T.y,'#ffd36e',18,8,'flare');
    }
    if(c.t<=0){e.charge=null;e.chargeCd=5;e.dash=0;e.vx*=.25;e.vy*=.25;e.rec=.45;e.attackCd=Math.max(e.attackCd,1.2)}
   }
   return;
  }
  e.chargeCd=Math.max(0,(e.chargeCd||0)-dt);
  if(!a&&e.chargeCd<=0&&d>165&&d<820){
   let ax=T.x-e.x,ay=T.y-e.y,ad=Math.hypot(ax,ay)||1;
   e.charge={phase:'wind',t:.55,wind:.55,dx:ax/ad,dy:ay/ad};
   e.chargeCd=5;
   texts.push({x:e.x,y:e.y-e.r-34,text:'BRUTE CHARGE',color:'#ffd36e',life:.85});
   ring(e.x,e.y,'#ffb347',e.r+70,'plain');
   sfx('effect');shake=Math.max(shake,5);
   return;
  }
 }
 if(!a){if(e.specialCd<=0&&d<BR_R[2]*m+60){e.attack={kind:'triple',step:0,t:e.mini?.85:.75,wind:e.mini?.85:.75,r:BR_R[0]*m};e.specialCd=e.mini?11:f.skillCd;e.attackCd=Math.max(e.attackCd,2.5);texts.push({x:e.x,y:e.y-e.r-40,text:'TRIPLE SMASH!',color:'#ffb347',life:.8})}
  else if(e.attackCd<=0&&d<=BR_SMASH*m+e.r){e.attack={kind:'smash',t:e.mini?.7:.6,wind:e.mini?.7:.6,r:BR_SMASH*m};e.attackCd=e.mini?3.2:f.attackCd}return}
 a.t-=dt;if(a.t>0)return;bruteSmash(e,a.r);
 if(a.kind==='triple'&&a.step<2){a.step++;a.r=BR_R[a.step]*m;a.t=a.wind=e.mini?.7:.6}else e.attack=null}
{const _fm=foeMove;foeMove=function(e){if(e.type==='brute'&&!e.shadowAlly){let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1;return (e.attack||e.charge)?{x:0,y:0,power:0}:{x:-dx/d,y:-dy/d,power:d>e.r+T.r+70?1:.45}}return _fm(e)}}
{const _uf=updateFoes;updateFoes=function(dt){for(let w of bWaves)w.t-=dt*chronoMul();bWaves=bWaves.filter(w=>w.t>0);for(let e of enemies){if(e.type==='brute'&&!e.shadowAlly&&e.hp>0&&!(timeStopActive>0||e.frozen>0)&&state==='playing'){e.attackCd=Math.max(0,e.attackCd-dt);e.specialCd=Math.max(0,e.specialCd-dt);updateBrute(e,dt);e._skip=1}else if(e.type==='brute'&&!e.shadowAlly&&(timeStopActive>0||e.frozen>0))e.attack=null}
 let saved=enemies;enemies=enemies.filter(e=>e.type!=='brute'||e.shadowAlly);try{_uf(dt)}finally{enemies=saved}}}
// ----- Brute Ball: redesigned body + slam animation. Never retreats: always pushes toward the player at any HP.
{const _db=drawBall;drawBall=function(b,isBlue){if(!isBlue&&b.type==='brute')return;_db(b,isBlue)}}
const BR_CRACKS=Array.from({length:7},(_,i)=>{let a=i*.9+.3,p=[];for(let j=1;j<=4;j++)p.push([Math.cos(a+(j%2?.14:-.14))*j*.2,Math.sin(a+(j%2?.14:-.14))*j*.2]);return p});
function drawBrute(e){if(e.natureTheme)return drawBruteNature(e);let nat=!!e.natureTheme,a=e.attack,r=e.r,t=elapsed,k=a?1-clamp(a.t/a.wind,0,1):0,rise=a?(k<.8?Math.sin(k/.8*1.5708):Math.max(0,1-(k-.8)/.2)):0,slam=a&&k>=.8,rec=Math.max(0,e.rec||0)/.35,dmg=1-clamp(e.hp/e.max,0,1),rage=dmg>.5,pu=.5+.5*Math.sin(t*(rage?14:5));
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.translate(e.x,e.y);
 if(e.charge&&e.charge.phase==='wind'){let ck=1-clamp(e.charge.t/e.charge.wind,0,1);ctx.save();ctx.globalAlpha=.28+.5*ck;ctx.strokeStyle=nat?'#8fdc6a':'#ffd36e';ctx.lineWidth=3+4*ck;ctx.setLineDash([16,12]);ctx.lineDashOffset=-t*46;ctx.beginPath();ctx.moveTo(e.charge.dx*r*.7,e.charge.dy*r*.7);ctx.lineTo(e.charge.dx*760,e.charge.dy*760);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=.35+.55*ck;ctx.beginPath();ctx.arc(0,0,r*(1.05+ck*.45),0,TAU);ctx.stroke();ctx.restore()}
 if(a){ctx.save();ctx.lineWidth=3;ctx.shadowBlur=nat?7:18;ctx.shadowColor=nat?'#2e8f4e':'#ff3d1f';if(a.kind==='triple'){ctx.globalAlpha=.25;ctx.strokeStyle=nat?'#4fbf6d':'#ff9a5a';ctx.setLineDash([6,10]);for(let i=a.step+1;i<3;i++){ctx.beginPath();ctx.arc(0,0,BR_R[i]*(e.mini?1.2:1),0,6.283);ctx.stroke()}ctx.globalAlpha=1}
  ctx.setLineDash([14,9]);ctx.lineDashOffset=-t*30;ctx.strokeStyle=nat?'#2e8f4e':'#ff6a3a';ctx.fillStyle=nat?'rgba(40,140,70,'+(.05+.14*k)+')':'rgba(255,60,30,'+(.05+.14*k)+')';ctx.beginPath();ctx.arc(0,0,a.r,0,6.283);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle=nat?'rgba(170,240,180,'+(.35+.5*k)+')':'rgba(255,200,120,'+(.35+.5*k)+')';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,a.r*k,0,6.283);ctx.stroke();ctx.restore()}
 ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();ctx.ellipse(0,r*.6+rise*12,r*(1.05-rise*.28),r*.38*(1-rise*.3),0,0,6.283);ctx.fill();
 let s=1+rise*.3-rec*.16+Math.sin(t*3)*.015;ctx.translate(0,-rise*16);ctx.scale(s,s);
 if(rage){let g=ctx.createRadialGradient(0,0,r*.8,0,0,r*2);g.addColorStop(0,(nat?'rgba(40,140,70,':'rgba(255,60,30,')+(.25+.2*pu)+')');g.addColorStop(1,nat?'rgba(40,140,70,0)':'rgba(255,60,30,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*2,0,6.283);ctx.fill()}
 ctx.shadowBlur=nat?6:18;ctx.shadowColor=nat?'#2e8f4e':rage?'#ff3d1f':'#ff7a4a';let bg=ctx.createRadialGradient(-r*.35,-r*.4,2,0,0,r*1.1);bg.addColorStop(0,nat?'#3f6a46':'#6b4256');bg.addColorStop(.55,nat?'#1f3f28':'#341a28');bg.addColorStop(1,nat?'#0b1a10':'#12060d');ctx.fillStyle=bg;ctx.beginPath();ctx.arc(0,0,r,0,6.283);ctx.fill();ctx.shadowBlur=0;
 ctx.lineCap='round';for(let i=0;i<6;i++){let q=i*Math.PI/3+.3;ctx.strokeStyle=nat?'#2f6a42':'#8a5468';ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,r*.84,q-.42,q+.42);ctx.stroke();ctx.strokeStyle=nat?'#9fd8b0':'#c98aa0';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,r*.9,q-.34,q+.34);ctx.stroke();ctx.fillStyle=nat?'#b8f0c8':'#ffb3c2';ctx.beginPath();ctx.arc(Math.cos(q)*r*.84,Math.sin(q)*r*.84,1.8,0,6.283);ctx.fill()}
 ctx.strokeStyle=nat?'#4fbf6d':'#ff4d75';ctx.lineWidth=2.5;ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(0,0,r+2,0,6.283);ctx.stroke();ctx.globalAlpha=1;
 if(dmg>.12){ctx.save();ctx.shadowBlur=nat?4:10;ctx.shadowColor=nat?'#4fbf6d':'#ff7a1f';ctx.strokeStyle=nat?'rgba(110,'+(170+pu*40|0)+',130,'+clamp(dmg*1.3,0,1)+')':'rgba(255,'+(140+pu*60|0)+',50,'+clamp(dmg*1.3,0,1)+')';ctx.lineWidth=2;let n=Math.min(7,Math.ceil(dmg*8));for(let i=0;i<n;i++){ctx.beginPath();ctx.moveTo(0,0);for(let p of BR_CRACKS[i])ctx.lineTo(p[0]*r*1.1,p[1]*r*1.1);ctx.stroke()}ctx.restore()}
 ctx.save();ctx.rotate(e.aim);let eg=a?1:.55+.25*pu;ctx.shadowBlur=nat?6:18;ctx.shadowColor=nat?'#3f9f58':'#ff5a1f';ctx.fillStyle=nat?'rgba(120,'+(a?230:180+pu*40|0)+',150,'+(.7+.3*eg)+')':'rgba(255,'+(a?210:120+pu*50|0)+',60,'+(.7+.3*eg)+')';ctx.beginPath();ctx.ellipse(r*.38,0,r*.34,r*.12+(a?r*.05*k:0),0,0,6.283);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle=nat?'#0b1a10':'#12060d';ctx.beginPath();ctx.moveTo(r*.05,-r*.34);ctx.lineTo(r*.78,-r*.1);ctx.lineTo(r*.78,-r*.22);ctx.lineTo(r*.12,-r*.5);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(r*.05,r*.34);ctx.lineTo(r*.78,r*.1);ctx.lineTo(r*.78,r*.22);ctx.lineTo(r*.12,r*.5);ctx.closePath();ctx.fill();ctx.restore();
 for(let sd of[-1,1]){let ang=e.aim+sd*(1.2-rise*.8),dist=r*(1.04-.5*rise)+(slam?r*.55:0),fr=13+rise*9+(slam?4:0),fx=Math.cos(ang)*dist,fy=Math.sin(ang)*dist;ctx.shadowBlur=nat?5:14;ctx.shadowColor=nat?'#3f9f58':'#ff5a1f';let fg=ctx.createRadialGradient(fx-3,fy-4,1,fx,fy,fr);fg.addColorStop(0,nat?'#5fbf72':'#a06a80');fg.addColorStop(.6,nat?'#23422d':'#3a1c2b');fg.addColorStop(1,nat?'#0b1a10':'#14070f');ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx,fy,fr,0,6.283);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle=nat?'rgba(120,'+(180+rise*60|0)+',140,'+(.55+.45*rise)+')':'rgba(255,'+(110+rise*120|0)+',70,'+(.55+.45*rise)+')';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(fx,fy,fr,0,6.283);ctx.stroke();ctx.fillStyle=nat?'#b8f0c8':'#ffb3c2';for(let q=-1;q<=1;q++){let aa=ang+q*.5;ctx.beginPath();ctx.moveTo(fx+Math.cos(aa-.2)*fr,fy+Math.sin(aa-.2)*fr);ctx.lineTo(fx+Math.cos(aa)*(fr+6),fy+Math.sin(aa)*(fr+6));ctx.lineTo(fx+Math.cos(aa+.2)*fr,fy+Math.sin(aa+.2)*fr);ctx.fill()}}
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.4)';ctx.beginPath();ctx.arc(0,0,r,0,6.283);ctx.fill()}
 ctx.restore()}
// Chapter 4 Brute Ball: a mossy stone orb wrapped in vines and moss (only drawn when e.natureTheme is set).
function drawBruteNatureFX(e,r,t,slam,rage){
 // drifting spores
 for(let i=0;i<9;i++){let ph=(t*.22+i/9)%1,ang=i*2.1+t*.3,rad=r*(.9+ph*.55);ctx.globalAlpha=Math.sin(ph*Math.PI)*.45;ctx.fillStyle=i%3?'#9fe8a8':(rage?'#ffd28a':'#cfff9a');ctx.beginPath();ctx.arc(Math.cos(ang)*rad,Math.sin(ang)*rad*.92-ph*r*.9,1.1+(i%3)*.7,0,TAU);ctx.fill()}
 ctx.globalAlpha=1;
 // small blossoms opening and closing on the moss
 for(let i=0;i<3;i++){let ang=i*2.3+.9+Math.sin(t*.5+i)*.1,rr=r*.72,x=Math.cos(ang)*rr,y=Math.sin(ang)*rr*.9,open=.35+.35*Math.sin(t*1.6+i*2.1);ctx.save();ctx.translate(x,y);for(let p=0;p<5;p++){ctx.rotate(TAU/5);ctx.fillStyle=i===1?'#eaffd0':'#ffd7ea';ctx.beginPath();ctx.ellipse(0,-2.5-open*2,1.5,2.6+open*1.5,0,0,TAU);ctx.fill()}ctx.fillStyle='#ffd978';ctx.beginPath();ctx.arc(0,0,1.2,0,TAU);ctx.fill();ctx.restore()}
 // leaves carried around the rim
 for(let i=0;i<5;i++){let ph=(t*.35+i/5)%1,ang=i*1.7-t*.5,rr=r*(.85+.3*ph);drawLeaf(Math.cos(ang)*rr,Math.sin(ang)*rr*.9-ph*r*.4,2.6+1.6*Math.sin(ph*Math.PI),ang+t*.9,Math.sin(ph*Math.PI)*.8,i%2?'#8fd06a':'#5f9a4a','#23422d')}
 ctx.globalAlpha=1;
 // slam scatters a ring of leaves
 if(slam){for(let i=0;i<10;i++){let ang=i*TAU/10+.35,rr=r*(1.05+.3*((i*7)%5)/5);drawLeaf(Math.cos(ang)*rr,Math.sin(ang)*rr,3.6+((i*3)%4),ang+i,.75,i%2?'#b8f0c8':'#6fae4f','#2f5a3a')}}
 // taking a hit sheds leaf shards
 if(e.hitFlash>0){let al=Math.min(1,e.hitFlash/.15);for(let i=0;i<6;i++){let ang=i*1.05+1.2,rr=r*(1+.22*(1-al));drawLeaf(Math.cos(ang)*rr,Math.sin(ang)*rr,3.1,ang,.65*al,'#eaffd0','#4f7a3f')}}
 // cursed embers at low HP
 if(rage){for(let i=0;i<6;i++){let ph=(t*.7+i/6)%1,ang=i*2.4+t;ctx.globalAlpha=(1-ph)*.6;ctx.fillStyle=i%2?'#ff9d4d':'#c7ff9a';ctx.beginPath();ctx.arc(Math.cos(ang)*r*(.5+.4*ph),Math.sin(ang)*r*(.5+.4*ph)-ph*r,1.4+ph*1.8,0,TAU);ctx.fill()}}
 ctx.globalAlpha=1;
}
function drawBruteNature(e){
 let a=e.attack,r=e.r,t=elapsed,k=a?1-clamp(a.t/a.wind,0,1):0,rise=a?(k<.8?Math.sin(k/.8*1.5708):Math.max(0,1-(k-.8)/.2)):0,slam=a&&k>=.8,rec=Math.max(0,e.rec||0)/.35,dmg=1-clamp(e.hp/e.max,0,1),rage=dmg>.5,pu=.5+.5*Math.sin(t*(rage?14:5));
 ctx.save();ctx.translate(e.x,e.y);
 if(e.charge&&e.charge.phase==='wind'){let ck=1-clamp(e.charge.t/e.charge.wind,0,1);ctx.save();ctx.globalAlpha=.25+.4*ck;ctx.strokeStyle='#8fdc6a';ctx.lineWidth=3+3*ck;ctx.setLineDash([16,12]);ctx.lineDashOffset=-t*46;ctx.beginPath();ctx.moveTo(e.charge.dx*r*.7,e.charge.dy*r*.7);ctx.lineTo(e.charge.dx*760,e.charge.dy*760);ctx.stroke();ctx.restore()}
 if(a){ctx.save();ctx.lineWidth=3;ctx.shadowBlur=0;ctx.setLineDash([14,9]);ctx.lineDashOffset=-t*30;ctx.strokeStyle='rgba(130,210,130,'+(.35+.45*k)+')';ctx.fillStyle='rgba(40,140,70,'+(.04+.1*k)+')';ctx.beginPath();ctx.arc(0,0,a.r,0,TAU);ctx.fill();ctx.stroke();ctx.restore()}
 ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();ctx.ellipse(0,r*.6+rise*12,r*(1.05-rise*.28),r*.38*(1-rise*.3),0,0,TAU);ctx.fill();
 let s=1+rise*.3-rec*.16+Math.sin(t*3)*.015;ctx.translate(0,-rise*16);ctx.scale(s,s);
 // faint mossy aura, kept low
 let ag=ctx.createRadialGradient(0,0,r*.7,0,0,r*1.45);ag.addColorStop(0,'rgba(70,140,70,'+(.03+.02*pu)+')');ag.addColorStop(1,'rgba(40,90,40,0)');ctx.fillStyle=ag;ctx.beginPath();ctx.arc(0,0,r*1.45,0,TAU);ctx.fill();
 // mossy stone body
 let bg=ctx.createRadialGradient(-r*.35,-r*.45,2,0,0,r*1.08);bg.addColorStop(0,'#6f9a60');bg.addColorStop(.4,'#466b42');bg.addColorStop(.75,'#2a462c');bg.addColorStop(1,'#101f13');
 ctx.fillStyle=bg;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
 ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.clip();
 // stone facets
 for(let i=0;i<7;i++){let q=i*2.4+1.3,rr=r*(.2+.62*((i*37)%10)/10),x=Math.cos(q)*rr*.7,y=Math.sin(q)*rr*.7-2,w=r*(.22+.14*((i*53)%7)/7);
  ctx.fillStyle=i%3===0?'rgba(20,40,22,.32)':'rgba(120,160,110,.13)';ctx.beginPath();ctx.moveTo(x-w,y-w*.4);ctx.lineTo(x+w*.6,y-w*.7);ctx.lineTo(x+w,y+w*.5);ctx.lineTo(x-w*.3,y+w);ctx.closePath();ctx.fill()}
 // moss patches
 for(let i=0;i<9;i++){let q=i*2.399+.6,rr=r*(.15+.75*((i*29)%11)/11),x=Math.cos(q)*rr,y=Math.sin(q)*rr*.92,w=r*(.14+.12*((i*13)%5)/5);
  let mg=ctx.createRadialGradient(x,y,1,x,y,w);mg.addColorStop(0,i%2?'#7fbf5e':'#5f9a4a');mg.addColorStop(.6,i%2?'#4f7a3f':'#3f6634');mg.addColorStop(1,'rgba(40,70,36,0)');
  ctx.fillStyle=mg;ctx.beginPath();ctx.arc(x,y,w,0,TAU);ctx.fill();
  for(let j=0;j<4;j++){let aa=j*1.7+i;ctx.fillStyle='rgba(150,200,120,.5)';ctx.beginPath();ctx.arc(x+Math.cos(aa)*w*.5,y+Math.sin(aa)*w*.45,1.2+((i+j)%2),0,TAU);ctx.fill()}}
 // vines wrapping the orb
 for(let v=0;v<5;v++){let ph=v*1.9,sw=.5+.18*Math.sin(t*.6+v);
  ctx.strokeStyle='#264d26';ctx.lineWidth=3.2;ctx.beginPath();
  for(let u=0;u<=1.001;u+=.08){let ang=ph+u*Math.PI*.9,rad=r*.92*(1-.1*Math.sin(u*Math.PI)),x=Math.cos(ang)*rad,y=Math.sin(ang)*rad*.96+Math.sin(u*Math.PI)*r*.10*sw;ctx[u?'lineTo':'moveTo'](x,y)}
  ctx.stroke();ctx.strokeStyle='#6fae4f';ctx.lineWidth=1.2;ctx.stroke();
  for(let u=.15;u<1;u+=.22){let ang=ph+u*Math.PI*.9,rad=r*.92*(1-.1*Math.sin(u*Math.PI)),x=Math.cos(ang)*rad,y=Math.sin(ang)*rad*.96+Math.sin(u*Math.PI)*r*.10*sw;
   ctx.save();ctx.translate(x,y);ctx.rotate(ang+1.4);ctx.fillStyle=u%2<1?'#8fd06a':'#5f9a4a';ctx.beginPath();ctx.ellipse(0,0,5.5,2.4,0,0,TAU);ctx.fill();ctx.restore()}}
 // moss tufts along the top rim
 for(let i=0;i<7;i++){let x=(-.6+i*.2)*r,y=-Math.sqrt(Math.max(0,r*r-x*x))*.92;ctx.fillStyle=i%2?'#6fae4f':'#4f7a3f';ctx.beginPath();ctx.ellipse(x,y,4+((i*7)%4),2+((i*5)%3),-.3+i*.1,0,TAU);ctx.fill()}
 ctx.restore();
 // faint glowing cracks (low glow)
 ctx.save();ctx.shadowBlur=0;ctx.strokeStyle='rgba(140,220,120,'+(.28+dmg*.35)+')';ctx.lineWidth=1.4;
 for(let i=0;i<4;i++){let q=i*1.7+.4;ctx.beginPath();ctx.moveTo(Math.cos(q)*r*.15,Math.sin(q)*r*.15);for(let j=1;j<=3;j++){let aa=q+(j%2?-.2:.22);ctx.lineTo(Math.cos(aa)*r*(.15+j*.2),Math.sin(aa)*r*(.15+j*.2))}ctx.stroke()}
 ctx.restore();
 ctx.strokeStyle='#4f8f4a';ctx.lineWidth=2;ctx.globalAlpha=.65;ctx.beginPath();ctx.arc(0,0,r-1,0,TAU);ctx.stroke();ctx.globalAlpha=1;
 // eye follows the aim
 ctx.save();ctx.rotate(e.aim);let eg=a?1:.55+.25*pu;
 ctx.fillStyle='rgba(150,'+(210+pu*40|0)+',120,'+(.7+.3*eg)+')';ctx.beginPath();ctx.ellipse(r*.4,0,r*.3,r*.11+(a?r*.05*k:0),0,0,TAU);ctx.fill();
 ctx.fillStyle='#0b1a10';ctx.beginPath();ctx.ellipse(r*.42,0,r*.16,r*.05,0,0,TAU);ctx.fill();
 ctx.fillStyle='#d8ffd0';ctx.beginPath();ctx.arc(r*.5,-r*.02,2+1.5*eg,0,TAU);ctx.fill();ctx.restore();
 // root-knot fists with thorn tips
 for(let sd of[-1,1]){let ang=e.aim+sd*(1.2-rise*.8),dist=r*(1.02-.5*rise)+(slam?r*.55:0),fr=12+rise*8+(slam?4:0),fx=Math.cos(ang)*dist,fy=Math.sin(ang)*dist;
  let fg=ctx.createRadialGradient(fx-3,fy-4,1,fx,fy,fr);fg.addColorStop(0,'#8fd06a');fg.addColorStop(.55,'#3f6634');fg.addColorStop(1,'#13240f');ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx,fy,fr,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(150,220,130,.6)';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(fx,fy,fr,0,TAU);ctx.stroke();
  for(let q=-1;q<=1;q++){let aa=ang+q*.5;ctx.fillStyle='#a8e07f';ctx.beginPath();ctx.moveTo(fx+Math.cos(aa-.2)*fr,fy+Math.sin(aa-.2)*fr);ctx.lineTo(fx+Math.cos(aa)*(fr+6),fy+Math.sin(aa)*(fr+6));ctx.lineTo(fx+Math.cos(aa+.2)*fr,fy+Math.sin(aa+.2)*fr);ctx.fill()}}
 drawBruteNatureFX(e,r,t,slam,rage);
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.4)';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill()}
 ctx.restore()}
{const _df=drawFoe;drawFoe=function(e){if(e.type==='brute')drawBrute(e);else _df(e)}}


/* ===== v1.6 · Sniper ===== */
Object.assign(FOES,{sniper:{name:'SNIPER',hp:85,speed:4.2,aggressive:true,skill:false,attackCd:4.5,skillCd:99,firstAttack:2.2,firstSkill:99}});
CHAPTER2[14]={name:'DEADEYE',reward:40,types:['sniper','swordman','swordman']};
var sBeams=[];const SNIPE_TIME=2,SNIPE_LOCK=.5,SNIPE_SPEED=28;
function updateSniper(e,dt){let f=FOES.sniper,a=e.attack,T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy);e.rec=Math.max(0,(e.rec||0)-dt);
 if(!a){e.aim=Math.atan2(dy,dx);if(e.attackCd<=0&&d>140){e.attack={kind:'snipe',t:SNIPE_TIME,wind:SNIPE_TIME,locked:false,tx:T.x,ty:T.y}}return}
 a.t-=dt;if(a.t>SNIPE_LOCK){e.aim=Math.atan2(dy,dx);a.tx=T.x;a.ty=T.y}
 else if(!a.locked){a.locked=true;ring(e.x,e.y,'#ffffff',70,'prism');burst(e.x+Math.cos(e.aim)*(e.r+40),e.y+Math.sin(e.aim)*(e.r+40),'#ffffff',10,4,'spark');texts.push({x:e.x,y:e.y-e.r-44,text:'LOCKED',color:'#ffe3ea',life:.6})}
 if(a.t<=0){let c=Math.cos(e.aim),s=Math.sin(e.aim),mx=e.x+c*(e.r+50),my=e.y+s*(e.r+50);enemyShots.push({src:e,x:mx,y:my,vx:c*SNIPE_SPEED,vy:s*SNIPE_SPEED,life:1.6,r:6,damage:25,label:'SNIPER SHOT',sniper:true,void:!!e.voidBall});sBeams.push({x:mx,y:my,ang:e.aim,t:.35,void:!!e.voidBall});burst(mx,my,'#ffffff',16,8,'spark');burst(mx,my,e.voidBall?'#9f8cff':'#ff4d75',12,6,'flare');ring(mx,my,e.voidBall?'#b59cff':'#ff8fa6',60,'plain');e.vx-=c*7;e.vy-=s*7;e.rec=.4;shake=Math.max(shake,10);e.attack=null;e.attackCd=f.attackCd}}
{const _fm2=foeMove;foeMove=function(e){if(e.type!=='sniper'||e.shadowAlly)return _fm2(e);if(e.attack)return{x:0,y:0,power:0};let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1,ax=dx/d,ay=dy/d,m=e.r+40,zone=190,wx=0,wy=0;if(e.x-m<zone)wx+=1-(e.x-m)/zone;if(W-m-e.x<zone)wx-=1-(W-m-e.x)/zone;if(e.y-m<zone)wy+=1-(e.y-m)/zone;if(H-m-e.y<zone)wy-=1-(H-m-e.y)/zone;
 let want=440,bx,by,pw;if(d<want-80){bx=ax;by=ay;pw=1}else if(d>want+140){bx=-ax;by=-ay;pw=.7}else{bx=-ay*e.side;by=ax*e.side;pw=.3}return{x:bx+wx*1.8,y:by+wy*1.8,power:pw}}}
// run the sniper's own AI and keep it out of the stock enemy loop
{const _uf2=updateFoes;updateFoes=function(dt){for(let w of sBeams)w.t-=dt;sBeams=sBeams.filter(w=>w.t>0);for(let e of enemies){if(e.type==='sniper'&&!e.shadowAlly&&e.hp>0&&state==='playing'){e.attackCd=Math.max(0,e.attackCd-dt);if(timeStopActive>0||e.frozen>0)e.attack=null;else updateSniper(e,dt)}}
 let saved=enemies;enemies=enemies.filter(e=>e.type!=='sniper'||e.shadowAlly);try{_uf2(dt)}finally{enemies=saved}}}
function drawSniper(e){let a=e.attack,r=e.r,t=elapsed,k=a?1-clamp(a.t/a.wind,0,1):0,lock=a&&a.locked,rec=Math.max(0,e.rec||0)/.4,aim=e.aim||0;
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 if(a){let c=Math.cos(aim),s=Math.sin(aim),mx=e.x+c*(r+54),my=e.y+s*(r+54);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.shadowColor='#ff174f';ctx.shadowBlur=lock?22:10;
  if(lock){let fl=.65+.35*Math.sin(t*60);ctx.strokeStyle='rgba(255,70,100,'+fl+')';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(mx+c*1800,my+s*1800);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,'+fl+')';ctx.lineWidth=1.8;ctx.stroke()}
  else{ctx.strokeStyle='rgba(255,90,120,'+(.14+.4*k)+')';ctx.lineWidth=1.4;ctx.setLineDash([14,10]);ctx.lineDashOffset=-t*60;ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(mx+c*1800,my+s*1800);ctx.stroke();ctx.setLineDash([])}
  ctx.restore();
  let px=a.tx,py=a.ty,rr=26+70*(1-k)*(1-k),col=lock?'#ffffff':'#ff6384';ctx.save();ctx.strokeStyle=col;ctx.lineWidth=lock?3:2;ctx.shadowBlur=14;ctx.shadowColor='#ff174f';ctx.globalAlpha=.5+.5*k;ctx.beginPath();ctx.arc(px,py,rr,0,6.283);ctx.stroke();ctx.translate(px,py);ctx.rotate(lock?.785:k*3);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(rr-8,0);ctx.lineTo(rr+10,0);ctx.stroke()}if(lock){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,3,0,6.283);ctx.fill()}ctx.restore()}
 ctx.translate(e.x,e.y);
 // targeting halo
 ctx.save();ctx.rotate(t*(a?3:.8));ctx.strokeStyle='rgba(255,140,165,'+(.45+.4*k)+')';ctx.lineWidth=2;ctx.shadowBlur=10;ctx.shadowColor='#ff174f';let hr=r+13-k*3;for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(0,0,hr,i*Math.PI/2+.15,i*Math.PI/2+1.2);ctx.stroke()}ctx.restore();
 // hood (back armor)
 ctx.save();ctx.rotate(aim);ctx.fillStyle='#1d0d18';ctx.strokeStyle='#ffb3c2';ctx.lineWidth=2;ctx.shadowBlur=10;ctx.shadowColor='#ff174f';ctx.beginPath();ctx.arc(0,0,r+3,Math.PI*.62,Math.PI*1.38);ctx.lineTo(-r*.35,0);ctx.closePath();ctx.fill();ctx.stroke();
 // rifle
 let bx=r*.2-rec*6;ctx.fillStyle='#2b1523';ctx.fillRect(bx,-5,r+34,10);ctx.strokeRect(bx,-5,r+34,10);ctx.fillStyle='#4a2233';ctx.fillRect(bx+r+30,-3.5,16,7);ctx.strokeRect(bx+r+30,-3.5,16,7);ctx.fillStyle='#14070f';ctx.fillRect(bx+r+44,-5.5,5,11);
 ctx.strokeStyle='#ffb3c2';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(bx+r*.7,5);ctx.lineTo(bx+r*.7-6,14);ctx.moveTo(bx+r*.7,5);ctx.lineTo(bx+r*.7+6,14);ctx.stroke();
 // scope
 ctx.fillStyle='#3a1b2b';ctx.strokeStyle='#ffb3c2';ctx.lineWidth=2;ctx.fillRect(bx+r*.55,-15,22,8);ctx.strokeRect(bx+r*.55,-15,22,8);let lg=.5+.5*k+(lock?.5:0);ctx.shadowBlur=14+lg*18;ctx.shadowColor='#ff174f';ctx.fillStyle='rgba(255,'+(90+lg*140|0)+','+(110+lg*130|0)+',1)';ctx.beginPath();ctx.arc(bx+r*.55+22,-11,4.2+k*1.6,0,6.283);ctx.fill();
 if(a){ctx.fillStyle='#fff';ctx.shadowBlur=26;ctx.beginPath();ctx.arc(bx+r+50,0,2+9*k*k,0,6.283);ctx.fill()}
 ctx.restore();
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(0,0,r,0,6.283);ctx.fill()}
 ctx.restore()}
{const _df2=drawFoe;drawFoe=function(e){if(e.type==='sniper')drawSniper(e);else _df2(e)}}
{const _dea=drawEnemyAttacks;drawEnemyAttacks=function(){_dea();for(let q of enemyShots){if(!q.sniper)continue;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.shadowBlur=30;ctx.shadowColor=q.friendly?'#7b63ff':'#ff174f';ctx.strokeStyle=q.friendly?'rgba(199,161,255,.65)':'rgba(255,70,110,.55)';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(q.x-q.vx*3.2,q.y-q.vy*3.2);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(q.x-q.vx*1.6,q.y-q.vy*1.6);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(0,-5);ctx.lineTo(-6,0);ctx.lineTo(0,5);ctx.closePath();ctx.fill();ctx.restore()}}}
{const _r4=render;render=function(){_r4();if(!sBeams.length||(state!=='playing'&&state!=='paused'))return;ctx.save();ctx.setTransform(RS,0,0,RS,0,0);ctx.scale(CW/W,CH/H);ctx.globalCompositeOperation='lighter';ctx.lineCap='round';for(let w of sBeams){let k=w.t/.35;ctx.globalAlpha=k;ctx.shadowBlur=24;ctx.shadowColor=w.friendly?'#7b63ff':'#ff174f';ctx.strokeStyle=w.friendly?'#c7a1ff':'#ff4d75';ctx.lineWidth=10*k+2;ctx.beginPath();ctx.moveTo(w.x,w.y);ctx.lineTo(w.x+Math.cos(w.ang)*1800,w.y+Math.sin(w.ang)*1800);ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=3*k;ctx.stroke()}ctx.restore()}}

/* ===== v1.7 · Mini-boss (2-5) · Double Trouble (2-6) · Next Stage / Retry ===== */
// Brute Titan: a bigger, tougher, slower Brute Ball. Real boss (Master Swordman) is 300 HP / r81, so this sits between Brute Ball (150 HP / r40) and the boss.
Object.assign(FOES,{minibrute:{name:'MINI-BOSS BRUTE',hp:240,speed:2.3,aggressive:true,skill:false,attackCd:3.2,skillCd:11,firstAttack:3,firstSkill:7,r:58}});
CHAPTER2[15]={name:'CROSSHAIRS',reward:45,types:['gunner','gunner','minibrute','gunner','gunner']};
CHAPTER2[16]={name:'DOUBLE TROUBLE',reward:45,types:['sniper','swordman','swordman','swordman','swordman','sniper']};
{const _det=drawEnemyTag;drawEnemyTag=function(e){if(e.type==='brute'&&e.mini){let o=FOES.brute.name;FOES.brute.name='MINI-BOSS BRUTE';try{_det(e)}finally{FOES.brute.name=o}}else _det(e)}}
{const _dfm=drawFoe;drawFoe=function(e){_dfm(e);if(e.type!=='brute'||!e.mini||e.hp<=0)return;let t=elapsed,r=e.r,pu=.5+.5*Math.sin(t*4);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1;ctx.translate(e.x,e.y);
 ctx.shadowBlur=26;ctx.shadowColor='#ffb347';ctx.strokeStyle='rgba(255,190,80,'+(.4+.35*pu)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r+8+pu*3,0,6.283);ctx.stroke();
 ctx.strokeStyle='rgba(255,240,200,.55)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,r+15+pu*3,t,t+2.2);ctx.stroke();
 ctx.rotate(t*.55);ctx.fillStyle='rgba(255,205,110,.85)';for(let i=0;i<8;i++){ctx.save();ctx.rotate(i*Math.PI/4);ctx.beginPath();ctx.moveTo(r+4,-7);ctx.lineTo(r+22,0);ctx.lineTo(r+4,7);ctx.closePath();ctx.fill();ctx.restore()}
 ctx.restore()}}
// Result screen buttons: Next Stage after a win, Retry after a loss
function resultButtons(){let won=$('resultTitle').textContent==='VICTORY',camp=gameMode==='campaign';
 $('nextBtn').style.display=(won&&camp&&stage>=1&&stage<LAST_STAGE)?'block':'none';
 $('retryBtn').style.display=(camp&&stage!==0&&!isTrialStage())?'block':'none'}
{const _show=show;show=function(id){_show(id);if(id==='result')resultButtons()}}
$('nextBtn').onclick=()=>{initAudio();gameMode='campaign';stage=Math.min(LAST_STAGE,stage+1);start()};
$('retryBtn').onclick=()=>{initAudio();if(gameMode==='infinite'){infiniteWave=1;stage=1;infStats={waves:0,coins:0,kills:0};infStartCoins=coins}start()};
// Result-screen keyboard shortcuts: Space = next stage, R = retry current stage.
addEventListener('keydown',e=>{
 if(e.repeat||state!=='over'||$('result').style.display!=='flex'||gameMode!=='campaign')return;
 const tag=(e.target&&e.target.tagName||'').toLowerCase();
 if(tag==='input'||tag==='textarea'||e.target?.isContentEditable)return;
 if(e.code==='Space'&&$('nextBtn').style.display!=='none'){
  e.preventDefault();$('nextBtn').click();
 }else if(e.key.toLowerCase()==='r'&&$('retryBtn').style.display!=='none'){
  e.preventDefault();$('retryBtn').click();
 }
});

/* ===== v1.8 · Detonator (2-7) ===== */
// Kamikaze ball: chases at any HP, never retreats, and self-destructs after a short fuse for 30 damage. Faster than normal balls, slower than the player (5.6).
Object.assign(FOES,{detonator:{name:'DETONATOR',hp:70,speed:5,aggressive:true,skill:false,attackCd:99,skillCd:99,firstAttack:99,firstSkill:99}});
const DET={fuse:.85,trig:48,R:115,dmg:30};
CHAPTER2[17]={name:'SQUAD LEADER',reward:55,types:['gunner','sniper','detonator','detonator','detonator']};
CHAPTER2[18]={name:'BOOM!',reward:55,types:['detonator','detonator','detonator','detonator','detonator']};
CHAPTER2[19]={name:'IRON WALL',reward:60,types:['minibrute','detonator','sniper','detonator','detonator']};
function detBoom(e){let x=e.x,y=e.y;ring(x,y,'#ff7a00',DET.R+20,'plain');ring(x,y,'#fff2c0',DET.R*.55,'plain');burst(x,y,'#ffb347',34,10,'flare');burst(x,y,'#ff3d1f',22,8,'spark');burst(x,y,'#3a1a10',14,6,'square');shake=Math.max(shake,22);
 bWaves.push({x,y,R:DET.R,t:.6,cr:[]});
 e.fuse=null;
 for(let o of enemies){if(o!==e&&o.shadowAlly&&o.hp>0&&Math.hypot(o.x-x,o.y-y)<=DET.R+o.r*.5)hostileHit(o,DET.dmg,o.x,o.y,'DETONATION','#ff9a1f')}
 let hitBlue=Math.hypot(blue.x-x,blue.y-y)<=DET.R+blue.r*.5;
 if(hitBlue){if(equippedSkin==='chrono'&&chronoBarrier>0)barrierBlock(Math.atan2(blue.y-y,blue.x-x));else{_wisteriaSrc=e;damage(blue,DET.dmg,blue.x,blue.y,'DETONATION','#ff9a1f');_wisteriaSrc=null}}
 // the detonator is spent; if the blast just defeated the player, don't also trigger a victory screen
 if(state!=='playing'){e.hp=0;return}
 damage(e,e.hp,x,y,'BURNOUT','#ff9a1f')}
function updateDet(e,dt){if(!e.dc){e.dc=1;e.color='#ffb21f';e.glow='#ff6a00'}
 if(timeStopActive>0||e.frozen>0||kInv>0||(ks&&(ks.type!=='blossom'||ks.t<.7)))return;
 if(e.fuse==null){let T=hostileTarget(e);if(Math.hypot(T.x-e.x,T.y-e.y)<=e.r+T.r+DET.trig){e.fuse=DET.fuse;texts.push({x:e.x,y:e.y-e.r-34,text:'!',color:'#ffb347',life:.7})}}
 else{e.fuse-=dt;if(e.fuse<=0)detBoom(e)}}
{const _fmd=foeMove;foeMove=function(e){if(e.type==='detonator'&&!e.shadowAlly){let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1;return{x:-dx/d,y:-dy/d,power:e.fuse!=null?.55:1}}return _fmd(e)}}
{const _ufd=updateFoes;updateFoes=function(dt){for(let e of enemies){if(e.type==='detonator'&&!e.shadowAlly&&e.hp>0&&state==='playing')updateDet(e,dt)}
 let saved=enemies;enemies=enemies.filter(e=>e.type!=='detonator'||e.shadowAlly);try{_ufd(dt)}finally{enemies=saved}}}
{const _dfd=drawFoe;drawFoe=function(e){if(e.type!=='detonator'){_dfd(e);return}
 let t=elapsed,r=e.r,f=e.fuse!=null,k=f?1-clamp(e.fuse/DET.fuse,0,1):0,fl=f&&Math.sin(t*(18+34*k))>0;
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.translate(e.x,e.y);
 if(f){ctx.save();ctx.shadowBlur=16;ctx.shadowColor='#ff3d1f';ctx.setLineDash([10,8]);ctx.lineDashOffset=-t*40;ctx.strokeStyle='rgba(255,90,40,.9)';ctx.fillStyle='rgba(255,60,30,'+(.06+.18*k)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,DET.R,0,6.283);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='rgba(255,225,160,'+(.4+.5*k)+')';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,DET.R*k,0,6.283);ctx.stroke();ctx.restore()}
 ctx.lineCap='butt';ctx.lineWidth=5;for(let i=0;i<8;i++){ctx.strokeStyle=i%2?'#1a0d00':'#ffe45c';let a=i*Math.PI/4+t*(f?3:.8);ctx.beginPath();ctx.arc(0,0,r-3,a,a+Math.PI/4);ctx.stroke()}
 ctx.shadowBlur=18;ctx.shadowColor=fl?'#ffffff':'#ff5a1f';ctx.fillStyle=fl?'#ffffff':'#ff4a1a';ctx.beginPath();ctx.arc(0,0,r*.38+(f?3*Math.sin(t*30):0),0,6.283);ctx.fill();
 ctx.restore()}}

// Guarding and parrying also feed the combo (same rules as landing a hit)
function comboBump(){if(state!=='playing')return;comboT=COMBO_TIME;if(odT>0)return;combo++;if(combo>=COMBO_NEED){combo=0;comboT=0;odT=OD_TIME;toast('OVERDRIVE!');ring(blue.x,blue.y,'#ff9a1f',170,'solar');ring(blue.x,blue.y,'#fff2c0',110,'plain');burst(blue.x,blue.y,'#ffb347',36,10,'flare');texts.push({x:blue.x,y:blue.y-48,text:'OVERDRIVE!',color:'#ffb347',life:1.2});shake=Math.max(shake,18)}}


/* ===== v2.0 · STAGE 2-10 · THE BERSERKER (final boss) · Enemy Index · Weapon Shop removed ===== */
CHAPTER2[20]={name:'BERSERKER',reward:120,types:['master']};
FOES.berserker={name:'BERSERKER',hp:300,speed:2.4};
const BS_INTRO=6.6,BS_REACH=320,BS_ARC=1.45,BS_R=81;let bsStart=false,bsFin=false;
const B=()=>enemies.find(e=>e.berserker),bsOn=()=>gameMode==='campaign'&&(stage===20||(stage===102&&!!B()))&&state!=='menu'&&state!=='stages';
const _sw=setWorld;setWorld=function(b){_sw(b);if(bsStart){W=1920;H=1080;makeStars()}};
const _st=start;start=function(){bsStart=gameMode==='campaign'&&stage===20;bsFin=false;_st.apply(this,arguments);if(bsStart){let e=enemies[0];Object.assign(e,{berserker:true,hp:300,max:300,speed:2.4,r:BS_R,phase:1,trans:0,transT:0,act:null,clones:[],cracks:[],buff:0,ghost:false,vis:1,appear:0,sdir:1,swMax:.3,fx:{},cd:{swing:2.6,smite:7,rapid:5,surge:9,sil:6}});e.x=W-430;e.y=H/2;blue.x=360;blue.y=H/2;e.attackCd=e.specialCd=99;$('toast').style.opacity=0}if(stage===102&&gameMode==='campaign'){let e=B();if(e){Object.assign(e,{berserker:true,hp:e.hp||360,max:e.max||360,speed:e.speed||2.5,r:BS_R,phase:1,trans:0,transT:0,act:null,clones:e.clones||[],cracks:e.cracks||[],buff:0,ghost:false,vis:1,appear:0,sdir:e.sdir||1,swMax:.3,fx:e.fx||{},cd:e.cd||{swing:2.6,smite:7,rapid:5,surge:9,sil:6}});e.attackCd=Math.max(e.attackCd,1.5);e.specialCd=Math.max(e.specialCd,3);}}bsStart=false;markSeen()};
const _fl=foeLabel;foeLabel=function(){return enemies.some(e=>e.berserker)?'THE BERSERKER':_fl()};
const _um=updateMaster;updateMaster=function(e,dt){if(e.berserker)bsUpdate(e,dt);else _um(e,dt)};
const _dmf=drawMaster;drawMaster=function(e){if(e.berserker)drawBerserker(e);else _dmf(e)};
{const _dbb=drawBall;drawBall=function(b,isBlue){if(!isBlue&&b.berserker)return;_dbb(b,isBlue)}}
const _det2=drawEnemyTag;drawEnemyTag=function(e){if(!e.berserker)_det2(e)};
const _mdf=masterDeathFx;masterDeathFx=function(e){if(!e.berserker)return _mdf(e)};
{const _d=damage;damage=function(t,a,x,y,l,c){let e=B();if(t===blue&&e&&(elapsed<BS_INTRO||e.trans>0||e.dying))return;
 if(t&&t.berserker){if(elapsed<BS_INTRO||t.trans>0||t.ghost||t.dying)return;
  if(t.phase===1&&stage!==102){let dm={hp:1,max:1,isEnemy:true,x:-9e3,y:-9e3,r:1};enemies.push(dm);let r;try{r=_d(t,a,x,y,l,c)}finally{let idx=enemies.indexOf(dm);if(idx>=0)enemies.splice(idx,1)}if(t.hp<=0)bsPhase2(t);return r}
  if(t.phase===2&&!bsFin){let dm={hp:1,max:1,isEnemy:true,x:-9e3,y:-9e3,r:1};enemies.push(dm);let r;try{r=_d(t,a,x,y,l,c)}finally{let idx=enemies.indexOf(dm);if(idx>=0)enemies.splice(idx,1)}if(t.hp<=0)bsDeath(t);return r}}
 return _d(t,a,x,y,l,c)}}
function bsHurt(e,base,label){if(equippedSkin==='chrono'&&chronoBarrier>0){barrierBlock(Math.atan2(e.y-blue.y,e.x-blue.x));return}damage(blue,base+(e.buff>0?((label==='RAPID SWING'||label==='SILHOUETTE')?6:15):0),blue.x,blue.y,label,'#ff7a2d')}
function bsCone(e,reach,arc,dmg,label,sw){e.swing=e.swMax=sw||.3;enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:reach-26,arc,life:.4,max:.4,big:true,master:true,void:!!e.voidBall});
 burst(e.x+Math.cos(e.aim)*(e.r+90),e.y+Math.sin(e.aim)*(e.r+90),'#ffb347',26,9,'spark');ring(e.x,e.y,'#ff7a2d',reach,'plain');shake=Math.max(shake,16);
 if(meleeParried(e,reach)){doParry((e.x+blue.x)/2,(e.y+blue.y)/2,e);return}
 let dx=blue.x-e.x,dy=blue.y-e.y,d=Math.hypot(dx,dy),off=Math.atan2(Math.sin(Math.atan2(dy,dx)-e.aim),Math.cos(Math.atan2(dy,dx)-e.aim));
 if(d<=reach+blue.r&&Math.abs(off)<=arc)bsHurt(e,dmg,label)}
function bsPhase2(e){e.phase=2;e.trans=4.6;e.transT=0;e.hp=1;e.act=null;e.clones=[];e.ghost=false;e.vis=1;enemyShots=[];enemySlashes=[];shake=40;
 for(let i=0;i<5;i++)ring(e.x,e.y,i%2?'#fff':'#ff7a2d',e.r*(2+i),'plain');burst(e.x,e.y,'#ffffff',70,15,'flare');texts.push({x:e.x,y:e.y-e.r-60,text:'IT WILL NOT FALL...',color:'#ffd27a',life:2})}
function bsUpdate(e,dt){let T=elapsed,dx=blue.x-e.x,dy=blue.y-e.y,d=Math.hypot(dx,dy)||1,ang=Math.atan2(dy,dx),p2=e.phase===2,f=e.fx;
 e.appear=clamp((T-2.6)/1.1,0,1);e.buff=Math.max(0,e.buff-dt);for(let k in e.cd)e.cd[k]-=dt;e.attack=null;
 for(let c of e.cracks)c.life-=dt;e.cracks=e.cracks.filter(c=>c.life>0);
 if(Math.random()<.5)particles.push({x:e.x+(Math.random()-.5)*e.r*2,y:e.y+e.r*.5,vx:(Math.random()-.5)*.8,vy:-1-Math.random()*1.6,life:1,max:1,size:2+Math.random()*3,color:Math.random()<.5?(p2?'#ffd27a':'#ff7a2d'):'#ff3d2d',shape:'spark'});
 if(e.dying){bsDie(e,dt);return}if(T<BS_INTRO){e.speed=0;e.vx=e.vy=0;e.aim=Math.PI;let m=(k,fn)=>{if(!f[k]&&T>=k){f[k]=1;fn()}};
  m(1.8,()=>{shake=34;for(let i=0;i<3;i++)ring(e.x,e.y-40,i?'#ffcf33':'#fff',200+i*140,'plain');burst(e.x,e.y,'#ffb347',50,13,'flare')});
  m(3.6,()=>{shake=30;for(let i=0;i<4;i++)ring(e.x,e.y,i%2?'#fff':'#ff7a2d',e.r*(2+i),'plain');burst(e.x,e.y,'#ff3d2d',60,12,'spark')});
  m(4.2,()=>{shake=36;ring(e.x,e.y,'#ffcf33',420,'plain');burst(e.x,e.y,'#ffcf33',50,16,'flare')});
  m(5.9,()=>{shake=22});if(T<1.8&&Math.random()<.2)shake=Math.max(shake,5+T*3);return}
 if(e.trans>0){e.trans-=dt;e.transT+=dt;e.speed=0;e.max=360;e.hp=Math.max(1,360*clamp(e.transT/3.6,0,1));e.aim+=((ang-e.aim))*.04;shake=Math.max(shake,8+8*Math.sin(T*40));
  for(let i=0;i<3;i++){let q=Math.random()*TAU,r0=500+Math.random()*200;particles.push({x:e.x+Math.cos(q)*r0,y:e.y+Math.sin(q)*r0,vx:-Math.cos(q)*14,vy:-Math.sin(q)*14,life:.45,max:.45,size:3+Math.random()*3,color:Math.random()<.5?'#ffd27a':'#ff4d2d',shape:'flare'})}
  if(Math.floor(e.transT*2)!==Math.floor((e.transT-dt)*2))ring(e.x,e.y,'#ffd27a',e.r*3,'plain');
  if(e.trans<=0){e.cd={swing:1.2,smite:5,rapid:2.5,surge:3,sil:6};shake=30;ring(e.x,e.y,'#fff',700,'plain');toast('PHASE II · FIGHT!')}return}
 e.speed=p2?2.8:2.4;let a=e.act,tr=(r)=>{e.aim+=Math.atan2(Math.sin(ang-e.aim),Math.cos(ang-e.aim))*Math.min(1,dt*r)};
 if(e.rec>0){e.rec-=dt;e.speed=1;tr(2);return}
 if(!a){tr(3);
  if(p2&&e.cd.sil<=0&&d>200){e.act={k:'sil',t:.9,wait:.9};e.cd.sil=12;texts.push({x:e.x,y:e.y-e.r-80,text:'SILHOUETTE',color:'#ff9a7a',life:1})}
  else if(p2&&e.buff<=0&&e.cd.surge<=0){e.act={k:'surge',t:1.7,wind:1.7};e.cd.surge=20;texts.push({x:e.x,y:e.y-e.r-80,text:'SURGE',color:'#ffd27a',life:1})}
  else if(e.cd.smite<=0&&d>150){e.act={k:'smite',t:1.5,wind:1.5,tx:blue.x,ty:blue.y};e.cd.smite=p2?7:7.2;texts.push({x:e.x,y:e.y-e.r-80,text:'SMITE',color:'#ff9a7a',life:1})}
  else if(p2&&e.cd.rapid<=0&&d<=BS_REACH-20){e.act={k:'rapid',n:4,t:.6,wind:.6};e.cd.rapid=6}
  else if(e.cd.swing<=0&&d<=BS_REACH-20){e.act={k:'swing',t:.8,wind:.8};e.cd.swing=p2?4.5:2.9}
  return}
 e.speed=0;
 if(a.k==='swing'||a.k==='rapid'){if(a.t>.16)tr(a.k==='rapid'?7:5);a.t-=dt;if(a.t>0)return;
  if(a.k==='swing'){bsCone(e,BS_REACH,BS_ARC,20,'BROAD SWING');e.act=null;e.rec=.5;return}
  bsCone(e,BS_REACH-30,1.25,16,'RAPID SWING',.22);e.vx+=Math.cos(e.aim)*9;e.vy+=Math.sin(e.aim)*9;e.sdir*=-1;a.n--;a.t=.36;a.wind=.36;if(a.n<=0){e.act=null;e.rec=.8}return}
 if(a.k==='smite'){a.t-=dt;let tt=a.t;if(tt>.55){a.tx+=(blue.x-a.tx)*Math.min(1,dt*7);a.ty+=(blue.y-a.ty)*Math.min(1,dt*7)}
  e.ghost=a.t<a.wind-.3;e.vis=e.ghost?0:clamp(1-(a.wind-a.t)/.3,0,1);if(!a.ds&&e.ghost){a.ds=1;burst(e.x,e.y,'#ff7a2d',40,10,'flare');ring(e.x,e.y,'#ff7a2d',e.r*2.5,'plain')}
  if(tt<=0){e.x=clamp(a.tx,100,W-100);e.y=clamp(a.ty,100,H-100);e.ghost=false;e.vis=1;shake=40;let R=200;
   for(let i=0;i<4;i++)ring(e.x,e.y,i%2?'#fff':'#ff7a2d',R*(.6+i*.35),'plain');burst(e.x,e.y,'#ffcf33',70,15,'flare');burst(e.x,e.y,'#3a1008',40,12,'shard');
   e.cracks.push({x:e.x,y:e.y,life:6,max:6,a:Math.random()*TAU});
   if(Math.hypot(blue.x-e.x,blue.y-e.y)<=R+blue.r){
     bsHurt(e,35,'SMITE');
     // Smite lands on the player: separate the bodies and launch the player clear, or they collide forever.
     let dx=blue.x-e.x,dy=blue.y-e.y,dist=Math.hypot(dx,dy),ux=dist>2?dx/dist:-Math.cos(e.aim),uy=dist>2?dy/dist:-Math.sin(e.aim),need=e.r+blue.r+48;
     blue.x=clamp(e.x+ux*need,blue.r+38,W-blue.r-38);blue.y=clamp(e.y+uy*need,blue.r+38,H-blue.r-38);
     if(Math.hypot(blue.x-e.x,blue.y-e.y)<e.r+blue.r+6){e.x=clamp(e.x-ux*need,e.r+38,W-e.r-38);e.y=clamp(e.y-uy*need,e.r+38,H-e.r-38)}
     blue.vx=ux*34;blue.vy=uy*34;blue.dash=0;kbs.push({t:blue,vx:ux*14,vy:uy*14});shake=Math.max(shake,32);
     ring(blue.x,blue.y,'#ffd27a',150,'solar');burst(blue.x,blue.y,'#ff7a2d',22,8,'flare');
   }
   e.swing=.4;e.swMax=.4;e.rec=1;e.act=null}return}
 if(a.k==='surge'){a.t-=dt;tr(2);for(let i=0;i<4;i++){let q=Math.random()*TAU;particles.push({x:e.x+Math.cos(q)*380,y:e.y+Math.sin(q)*380,vx:-Math.cos(q)*12,vy:-Math.sin(q)*12,life:.3,max:.3,size:3,color:'#ffd27a',shape:'flare'})}shake=Math.max(shake,5);
  if(a.t<=0){e.buff=9;e.act=null;e.rec=.4;shake=30;for(let i=0;i<4;i++)ring(e.x,e.y,i%2?'#fff':'#ffcf33',e.r*(2+i*1.3),'plain');burst(e.x,e.y,'#ffcf33',60,14,'flare');texts.push({x:e.x,y:e.y-e.r-80,text:'DAMAGE +15',color:'#ffd27a',life:1.6})}return}
 if(a.k==='sil'){a.t-=dt;if(!a.sp&&a.t<=0){a.sp=1;for(let i=0;i<4;i++){let q=Math.random()*TAU;e.clones.push({x:clamp(blue.x+Math.cos(q)*520,60,W-60),y:clamp(blue.y+Math.sin(q)*520,60,H-60),w:.55+i*.5,st:0,aim:0,t:0})}}
  if(a.sp){let live=0;for(let c of e.clones){if(c.st===2)continue;live++;c.w-=dt;if(c.st===0){c.aim=Math.atan2(blue.y-c.y,blue.x-c.x);if(c.w<=0){c.st=1;c.t=.34;c.lx=Math.cos(c.aim);c.ly=Math.sin(c.aim);c.hit=false}}
    else{c.t-=dt;c.trail=c.trail||[];c.trail.push({x:c.x,y:c.y});if(c.trail.length>9)c.trail.shift();c.x+=c.lx*2900*dt;c.y+=c.ly*2900*dt;burst(c.x,c.y,'#ff4d2d',2,5,'spark');
     if(!c.hit&&Math.hypot(blue.x-c.x,blue.y-c.y)<blue.r+55){c.hit=true;bsHurt(e,16,'SILHOUETTE');shake=Math.max(shake,16);ring(blue.x,blue.y,'#ff4d2d',130,'plain')}
     if(c.t<=0){c.st=2;burst(c.x,c.y,'#ff7a2d',24,9,'flare')}}}
   if(!live){e.clones=[];e.act=null;e.rec=.6}}}}
/* ---------- drawing ---------- */
function bsBlade(L,gk,p2){let x0=BS_R+26,w=30;ctx.save();ctx.lineJoin='round';ctx.shadowColor=p2?'#ffb347':'#ff4d2d';ctx.shadowBlur=22+22*gk;
 ctx.fillStyle='#2a0d08';ctx.strokeStyle=p2?'#ffd27a':'#ff7a2d';ctx.lineWidth=3;ctx.beginPath();ctx.rect(BS_R-14,-8,44,16);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(x0-10,-62);ctx.lineTo(x0+10,-48);ctx.lineTo(x0+14,0);ctx.lineTo(x0+10,48);ctx.lineTo(x0-10,62);ctx.lineTo(x0-4,0);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#ffcf33';ctx.beginPath();ctx.arc(x0+2,0,7,0,TAU);ctx.fill();
 ctx.globalCompositeOperation='lighter';ctx.fillStyle=p2?'rgba(255,170,40,'+(.3+.25*gk)+')':'rgba(255,70,40,'+(.25+.22*gk)+')';ctx.beginPath();ctx.moveTo(x0+12,-w-12);ctx.lineTo(x0+L*.85,-w-8);ctx.lineTo(x0+L*1.08,0);ctx.lineTo(x0+L*.85,w+8);ctx.lineTo(x0+12,w+12);ctx.closePath();ctx.fill();ctx.globalCompositeOperation='source-over';
 let g=ctx.createLinearGradient(x0,0,x0+L,0);g.addColorStop(0,'#8a8f9c');g.addColorStop(.5,'#e8ecf5');g.addColorStop(1,'#fff');ctx.fillStyle=g;ctx.strokeStyle=p2?'#ffd27a':'#ff9a6a';ctx.lineWidth=2.5;
 ctx.beginPath();ctx.moveTo(x0+12,-w);ctx.lineTo(x0+L*.86,-w+3);ctx.lineTo(x0+L,0);ctx.lineTo(x0+L*.86,w-3);ctx.lineTo(x0+12,w);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle=p2?'#ff8a1d':'#ff3d2d';ctx.lineWidth=5;ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(x0+22,0);ctx.lineTo(x0+L*.9,0);ctx.stroke();ctx.restore()}
function bsOff(e){let a=e.act;if(e.swing>0)return e.sdir*(-1.5+3*(e.swing/e.swMax));if(a&&(a.k==='swing'||a.k==='rapid'))return e.sdir*(1+.5*(1-clamp(a.t/a.wind,0,1)));if(a&&a.k==='surge')return -1.57+.2*Math.sin(elapsed*30);return 1.05+.06*Math.sin(elapsed*2)}
function drawBerserker(e){let t=elapsed,r=e.r,p2=e.phase===2,ap=e.appear,vis=e.vis*ap;if(vis<=.01)return;let a=e.act,warn=a&&(a.k==='swing'||a.k==='rapid'),k=a&&a.wind?1-clamp(a.t/a.wind,0,1):0,col=p2?'255,170,40':'255,60,30';
 if(warn&&t>=BS_INTRO){let R=a.k==='rapid'?BS_REACH-30:BS_REACH,A=a.k==='rapid'?1.25:BS_ARC;ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.aim);ctx.strokeStyle='rgb('+col+')';ctx.globalAlpha=.4+.5*k;ctx.lineWidth=3;ctx.setLineDash([14,10]);ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,-A,A);ctx.closePath();ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='rgb('+col+')';ctx.globalAlpha=.07+.2*k;ctx.fill();ctx.globalAlpha=.2+.4*k;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R*k,-A,A);ctx.closePath();ctx.fill();ctx.restore()}
 ctx.save();ctx.translate(e.x,e.y);let sc=.55+.45*ap;ctx.scale(sc,sc);ctx.globalAlpha=vis;
 let ex=(e.buff>0||(a&&a.k==='surge')||e.trans>0)?1:0,ag=ctx.createRadialGradient(0,0,r*.7,0,0,r*(2.6+ex));ag.addColorStop(0,'rgba('+col+','+(.34+.1*Math.sin(t*4)+.3*ex)+')');ag.addColorStop(1,'rgba(120,0,0,0)');ctx.globalCompositeOperation='lighter';ctx.fillStyle=ag;ctx.beginPath();ctx.arc(0,0,r*(2.6+ex),0,TAU);ctx.fill();
 if(ex){ctx.strokeStyle='rgba(255,220,120,.7)';ctx.lineWidth=3;for(let i=0;i<10;i++){let q=t*2+i*TAU/10,h=60+40*Math.sin(t*9+i);ctx.beginPath();ctx.moveTo(Math.cos(q)*r*1.1,Math.sin(q)*r*1.1);ctx.lineTo(Math.cos(q+.1)*(r+h),Math.sin(q+.1)*(r+h));ctx.stroke()}}
 ctx.globalCompositeOperation='source-over';ctx.shadowColor=p2?'#ffb347':'#ff3d1d';ctx.shadowBlur=18;
 let N=p2?18:14;ctx.fillStyle='#1c0707';ctx.strokeStyle=p2?'#ffd27a':'#ff7a2d';ctx.lineWidth=2.5;for(let i=0;i<N;i++){let q=t*.15+i*TAU/N,len=r+30+(i%2?18:0)+(p2?16:0)+3*Math.sin(t*5+i);ctx.beginPath();ctx.moveTo(Math.cos(q-.13)*r*.9,Math.sin(q-.13)*r*.9);ctx.lineTo(Math.cos(q)*len,Math.sin(q)*len);ctx.lineTo(Math.cos(q+.13)*r*.9,Math.sin(q+.13)*r*.9);ctx.closePath();ctx.fill();ctx.stroke()}
 let sg=ctx.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);sg.addColorStop(0,p2?'#7a2410':'#6a1410');sg.addColorStop(.6,'#2a0806');sg.addColorStop(1,'#0e0303');ctx.fillStyle=sg;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.stroke();
 ctx.strokeStyle='rgba('+col+',.7)';ctx.lineWidth=2.5;ctx.beginPath();for(let i=0;i<9;i++){let q=i*TAU/9+.3;ctx.moveTo(Math.cos(q)*r*.3,Math.sin(q)*r*.3);ctx.lineTo(Math.cos(q+.2)*r*.62,Math.sin(q+.2)*r*.62);ctx.lineTo(Math.cos(q)*r*.96,Math.sin(q)*r*.96)}ctx.stroke();ctx.beginPath();ctx.arc(0,0,r*.6,0,TAU);ctx.stroke();
 ctx.save();ctx.rotate(e.aim);ctx.fillStyle='#ffd23a';ctx.shadowColor='#ffd23a';ctx.shadowBlur=22;for(let s=-1;s<=1;s+=2){ctx.beginPath();ctx.moveTo(r*.3,s*r*.12);ctx.lineTo(r*.78,s*r*.28);ctx.lineTo(r*.6,s*r*.05);ctx.closePath();ctx.fill()}ctx.restore();
 if(e.hitFlash>0){ctx.globalAlpha=.4;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill()}ctx.restore();
 if(!(t<3.6)||ap>=1){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.aim+bsOff(e));ctx.globalAlpha=vis;bsBlade(300,.3+.7*(warn?k:0)+(e.swing>0?1:0)+ex,p2);ctx.restore()}}
function bsClone(c){ctx.save();if(c.st===0){ctx.strokeStyle='rgba(255,60,40,'+(.3+.5*(1-clamp(c.w,0,1)))+')';ctx.lineWidth=3;ctx.setLineDash([16,10]);ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x+Math.cos(c.aim)*1500,c.y+Math.sin(c.aim)*1500);ctx.stroke();ctx.setLineDash([])}
 for(let i=0;i<(c.trail||[]).length;i++){ctx.globalAlpha=.07*i;ctx.fillStyle='#ff3d2d';ctx.beginPath();ctx.arc(c.trail[i].x,c.trail[i].y,BS_R*.9,0,TAU);ctx.fill()}
 ctx.globalAlpha=c.st===0?.35+.3*Math.sin(elapsed*20):.8;ctx.translate(c.x,c.y);ctx.fillStyle='#1a0305';ctx.strokeStyle='#ff3d2d';ctx.lineWidth=3;ctx.shadowColor='#ff1d1d';ctx.shadowBlur=22;ctx.beginPath();ctx.arc(0,0,BS_R*.9,0,TAU);ctx.fill();ctx.stroke();ctx.rotate(c.aim+(c.st?0:1));ctx.globalAlpha*=.8;bsBlade(240,.8,false);ctx.restore()}
function bsDrawFx(){let e=B();if(!e)return;let T=elapsed;
 for(let c of e.cracks){ctx.save();ctx.translate(c.x,c.y);ctx.globalAlpha=Math.min(1,c.life/c.max*2);ctx.strokeStyle='#ff7a2d';ctx.shadowColor='#ff3d1d';ctx.shadowBlur=14;ctx.lineWidth=4;for(let i=0;i<9;i++){let q=c.a+i*TAU/9,l=140+(i*53%110);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(q)*l*.5,Math.sin(q)*l*.5+8);ctx.lineTo(Math.cos(q+.2)*l,Math.sin(q+.2)*l);ctx.stroke()}ctx.restore()}
 if(T<BS_INTRO){let n=Math.min(1,T/1.6);ctx.save();ctx.translate(e.x,e.y);ctx.strokeStyle='#ff7a2d';ctx.shadowColor='#ff3d1d';ctx.shadowBlur=16;ctx.lineWidth=3;for(let i=0;i<14;i++){let q=i*TAU/14+.2,l=(110+(i*67%160))*n*(T>1.8?1.6:1);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(q)*l*.5,Math.sin(q)*l*.5+10);ctx.lineTo(Math.cos(q+.18)*l,Math.sin(q+.18)*l);ctx.stroke()}ctx.restore();
  if(T>1.4&&T<3.6){let k=clamp((T-1.4)/.4,0,1);ctx.save();ctx.translate(e.x-10,e.y-340-(1-k)*(1-k)*900);ctx.rotate(Math.PI/2);bsBlade(300,1.2,false);ctx.restore()}
  if(T>4.1&&T<4.9){let k=(T-4.1)/.8;ctx.save();ctx.translate(e.x,e.y);ctx.globalCompositeOperation='lighter';ctx.shadowColor='#ffcf33';ctx.shadowBlur=40;for(let i=0;i<4;i++){ctx.strokeStyle=i?'rgba(255,120,30,.5)':'#fff4c0';ctx.lineWidth=i?24-i*5:10;ctx.globalAlpha=1-k;ctx.beginPath();ctx.arc(0,0,260+k*260-i*10,2.6-k*2.4,3.7-k*2.4);ctx.stroke()}ctx.restore()}}
 for(let c of e.clones)bsClone(c);
 let a=e.act;if(a&&a.k==='smite'&&a.t>0){let k=1-a.t/a.wind,R=200;ctx.save();ctx.translate(a.tx,a.ty);ctx.strokeStyle='#ff4d2d';ctx.fillStyle='#ff2d1d';ctx.lineWidth=4;ctx.shadowColor='#ff1d1d';ctx.shadowBlur=22;ctx.globalAlpha=.55+.4*Math.sin(T*24);ctx.setLineDash([18,10]);ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=.1+.28*k;ctx.fill();ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(0,0,R*(1-k*.85),0,TAU);ctx.stroke();ctx.globalAlpha=.7;ctx.fillStyle='#fff';ctx.font='900 40px Segoe UI';ctx.textAlign='center';ctx.fillText('!',0,14);
  if(a.t<.55){let q=a.t/.55;ctx.globalAlpha=1;ctx.translate(0,-q*q*1000-60);ctx.rotate(Math.PI/2);bsBlade(300,1.4,e.phase===2)}ctx.restore()}}
function bsOverlay(){let e=B();if(!e)return;let T=elapsed;ctx.save();ctx.setTransform(RS,0,0,RS,0,0);ctx.textAlign='center';
 let bar=(y,h)=>{ctx.fillStyle='#000';ctx.fillRect(0,y,CW,h)},intro=T<BS_INTRO,tr=e.trans>0;
 if(intro){let s=clamp(T/.5,0,1)*(T>BS_INTRO-.4?clamp((BS_INTRO-T)/.4,0,1):1);bar(0,70*s);bar(CH-70*s,70*s);
  let cap=T<1.7?'THE GROUND TREMBLES ONE LAST TIME...':T>2.0&&T<3.6?'THE WAR ITSELF HAS COME FOR YOU.':'';if(cap){ctx.fillStyle='#ffb27a';ctx.shadowColor='#ff3d1d';ctx.shadowBlur=14;ctx.font='bold 15px Segoe UI';ctx.fillText(cap.split('').join(' '),CW/2,CH-100)}
  if(Math.abs(T-1.8)<.12||Math.abs(T-4.2)<.1){ctx.fillStyle='rgba(255,240,220,'+(.8-Math.abs(T-(T<3?1.8:4.2))*7)+')';ctx.fillRect(0,0,CW,CH)}
  if(T>4.7){let k=clamp((T-4.7)/.35,0,1)*clamp((5.85-T)/.35,0,1),cy=CH*.5;ctx.fillStyle='rgba(18,0,0,.82)';ctx.fillRect(0,cy-70,CW,140*k);hazardTape(-40,cy-82,CW+80,14,T*70,k);hazardTape(-40,cy+68,CW+80,14,-T*70+999,k);
   ctx.globalAlpha=k;ctx.shadowColor='#ff3d1d';ctx.shadowBlur=34;ctx.fillStyle='#ffb347';ctx.font='bold 14px Segoe UI';ctx.fillText('▲  F I N A L   B O S S  ▲',CW/2,cy-34);ctx.fillStyle='#fff';ctx.font='900 66px Segoe UI';ctx.fillText('BERSERKER',CW/2,cy+22);ctx.fillStyle='#ffc9a0';ctx.shadowBlur=8;ctx.font='bold 12px Segoe UI';ctx.fillText('WARLORD OF THE OUTER FRONTIER',CW/2,cy+50);ctx.globalAlpha=1}
  if(T>5.9){let k=clamp((T-5.9)/.15,0,1),z=1+(1-k)*.8;ctx.save();ctx.translate(CW/2,CH/2);ctx.scale(z,z);ctx.fillStyle='#fff';ctx.shadowColor='#ff3d1d';ctx.shadowBlur=40;ctx.font='900 96px Segoe UI';ctx.fillText('FIGHT!',0,30);ctx.restore()}
  ctx.shadowBlur=0;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(CW-110,CH-34,92,22);ctx.fillStyle='#ccd';ctx.font='bold 10px Segoe UI';ctx.fillText('SKIP ▶▶  (ENTER)',CW-64,CH-19)}
 else if(tr){let s=clamp(e.transT/.4,0,1)*clamp(e.trans/.4,0,1);bar(0,70*s);bar(CH-70*s,70*s);if(e.transT<.25){ctx.fillStyle='rgba(255,255,255,'+(1-e.transT/.25)+')';ctx.fillRect(0,0,CW,CH)}
  if(e.transT>.5){let k=clamp((e.transT-.5)/.4,0,1)*clamp(e.trans/.5,0,1),cy=CH*.45;ctx.fillStyle='rgba(30,10,0,'+.8*k+')';ctx.fillRect(0,cy-62,CW,124);hazardTape(-40,cy-74,CW+80,14,T*80,k);hazardTape(-40,cy+60,CW+80,14,-T*80+999,k);ctx.globalAlpha=k;ctx.shadowColor='#ffb347';ctx.shadowBlur=36;ctx.fillStyle='#ffd27a';ctx.font='bold 14px Segoe UI';ctx.fillText('P H A S E   I I',CW/2,cy-28);ctx.fillStyle='#fff';ctx.font='900 54px Segoe UI';ctx.fillText('THE BERSERKER AWAKENS',CW/2,cy+22);ctx.font='bold 12px Segoe UI';ctx.fillStyle='#ffe0a8';ctx.fillText('THE WAR IS NOT OVER',CW/2,cy+46);ctx.globalAlpha=1}}
 if(!intro&&e.hp>0&&!e.dying||tr){let w=620,x=(CW-w)/2,y=22,p2=e.phase===2;ctx.shadowBlur=0;ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(x-4,y-4,w+8,30);ctx.fillStyle='#2a0a08';ctx.fillRect(x,y,w,16);let g=ctx.createLinearGradient(x,0,x+w,0);g.addColorStop(0,p2?'#ff8a1d':'#ff3d2d');g.addColorStop(1,p2?'#ffd27a':'#ff7a2d');ctx.fillStyle=g;ctx.fillRect(x,y,w*clamp(e.hp/e.max,0,1),16);
  ctx.fillStyle='#fff';ctx.font='900 11px Segoe UI';ctx.shadowColor='#ff3d1d';ctx.shadowBlur=8;ctx.fillText('THE BERSERKER'+(e.buff>0?'  ·  SURGE +15 DMG':''),CW/2,y-8);ctx.font='bold 10px Segoe UI';ctx.fillText(Math.ceil(e.hp)+' / '+e.max,CW/2,y+12);ctx.fillStyle=p2?'#ffd27a':'#555';ctx.fillRect(x+w+10,y+3,10,10);ctx.fillStyle='#ff7a2d';ctx.fillRect(x+w+24,y+3,10,10)}
 ctx.restore()}
const _dea=drawEnemyAttacks;drawEnemyAttacks=function(){_dea();if(bsOn()){bsDrawFx();bsOverlay()}};
const _da2=drawArena;drawArena=function(){if(bsOn()){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#050000';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore()}_da2();if(!bsOn())return;let t=elapsed;ctx.save();ctx.fillStyle='rgba(110,8,12,.24)';ctx.fillRect(0,0,W,H);let g=ctx.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.95);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(40,0,0,.7)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.translate(W/2,H/2);ctx.strokeStyle='rgba(255,90,40,.28)';ctx.shadowColor='#ff3d1d';ctx.shadowBlur=12;ctx.lineWidth=3;ctx.save();ctx.rotate(t*.06);ctx.setLineDash([30,18]);ctx.beginPath();ctx.arc(0,0,430,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(0,0,330,0,TAU);ctx.stroke();for(let i=0;i<12;i++){ctx.rotate(TAU/12);ctx.beginPath();ctx.moveTo(330,0);ctx.lineTo(430,0);ctx.stroke()}ctx.restore();
 ctx.lineWidth=14;ctx.strokeStyle='rgba(255,90,40,.14)';for(let s=-1;s<=1;s+=2){ctx.save();ctx.rotate(s*.78);ctx.beginPath();ctx.moveTo(-380,0);ctx.lineTo(380,0);ctx.moveTo(-60,-40);ctx.lineTo(-60,40);ctx.stroke();ctx.restore()}ctx.restore()};

/* ===== FINAL BOSS CINEMATICS · intro VFX · phase 2 VFX · death cutscene ===== */
const bsR=s=>{let x=Math.sin(s*127.1)*43758.5453;return x-Math.floor(x)},BS_DEATH=7.2;
function bsBolt(x0,y0,x1,y1,sd,w,col){ctx.beginPath();ctx.moveTo(x0,y0);for(let i=1;i<10;i++){let k=i/10;ctx.lineTo(x0+(x1-x0)*k+(bsR(sd+i)-.5)*90,y0+(y1-y0)*k+(bsR(sd+i*3)-.5)*30)}ctx.lineTo(x1,y1);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
function bsDeath(e){e.dying=true;e.dT=0;e.boom=0;e.hp=1;e.act=null;e.clones=[];e.ghost=false;e.vis=1;e.buff=0;e.ax=e.x;e.ay=e.y;enemyShots=[];enemySlashes=[];hitStop=.4;shake=50;ring(e.x,e.y,'#fff',e.r*4,'plain');burst(e.x,e.y,'#ffffff',60,14,'flare');texts.push({x:e.x,y:e.y-e.r-50,text:'FINAL BLOW',color:'#ffd27a',life:1.4})}
function bsDie(e,dt){let T=e.dT+=dt,k=clamp(T/4.4,0,1);blue.vx*=.5;blue.vy*=.5;blue.dash=0;e.vx=e.vy=0;e.speed=0;e.hitFlash=0;
 if(T<4.4){e.x=e.ax+(Math.random()-.5)*(3+k*12);e.y=e.ay+(Math.random()-.5)*(3+k*12);shake=Math.max(shake,5+k*16);
  if(Math.random()<.35+k*.5){let q=Math.random()*TAU,d=Math.random()*e.r;burst(e.x+Math.cos(q)*d,e.y+Math.sin(q)*d,Math.random()<.5?'#ffd27a':'#fff',6,8,'spark')}
  if(Math.floor(T*3+k*4)!==Math.floor((T-dt)*3+k*4)){ring(e.x+(Math.random()-.5)*e.r,e.y+(Math.random()-.5)*e.r,'#ffcf33',90+k*160,'plain');burst(e.x,e.y,'#ff6a2d',14,10,'flare')}
  for(let i=0;i<2;i++){let q=Math.random()*TAU,sp=10+k*14;particles.push({x:e.x+Math.cos(q)*600,y:e.y+Math.sin(q)*600,vx:-Math.cos(q)*sp,vy:-Math.sin(q)*sp,life:.5,max:.5,size:3+k*3,color:'#ffd27a',shape:'flare'})}}
 if(T>=4.4&&!e.boom){e.boom=1;e.vis=0;e.x=e.ax;e.y=e.ay;hitStop=.3;shake=70;for(let i=0;i<10;i++)ring(e.ax,e.ay,i%2?'#ffffff':i%3?'#ffb347':'#ff4d2d',e.r*(2+i*1.1),'plain');burst(e.ax,e.ay,'#ffffff',120,18,'flare');burst(e.ax,e.ay,'#ff6a2d',140,15,'spark');burst(e.ax,e.ay,'#ffd27a',80,12,'shard');burst(e.ax,e.ay,'#2a0806',60,11,'shard');let a=Math.atan2(blue.y-e.ay,blue.x-e.ax);blue.vx+=Math.cos(a)*18;blue.vy+=Math.sin(a)*18}
 if(T>=4.4){for(let i=0;i<2;i++)particles.push({x:Math.random()*W,y:H+10,vx:(Math.random()-.5)*1.5,vy:-2-Math.random()*4,life:1.6,max:1.6,size:2+Math.random()*3,color:Math.random()<.5?'#ffd27a':'#ff7a2d',shape:'spark'})}
 if(T>=BS_DEATH&&!e.fin){e.fin=1;bsFin=true;e.dying=false;e.hp=0;damage(e,0,e.ax,e.ay,'','#fff');texts.length=0}}
function bsWorld(){let e=B();if(!e)return;let T=elapsed,x=e.x,y=e.y;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.shadowColor='#ff5a1d';ctx.shadowBlur=24;
 if(T<BS_INTRO&&T>1.7){let n=Math.floor(T*14);for(let i=0;i<3;i++)if(bsR(n*3+i)>.45){let bx=x+(bsR(n+i*9)-.5)*W*.9;bsBolt(bx,0,bx+(bsR(n+i)-.5)*200,y+60,n*7+i,3+bsR(n+i)*4,i?'rgba(255,170,80,.85)':'#fff')}}
 if(T<BS_INTRO&&T>3.6){let g=clamp((T-3.6)/.8,0,1);ctx.strokeStyle='rgba(255,90,30,'+.7*g+')';ctx.lineWidth=5;for(let i=0;i<18;i++){let q=i*TAU/18+bsR(i)*.3,l=(220+bsR(i+5)*380)*g;ctx.beginPath();ctx.moveTo(x,y+e.r*.5);ctx.lineTo(x+Math.cos(q)*l*.5,y+e.r*.5+Math.sin(q)*l*.3);ctx.lineTo(x+Math.cos(q+.1)*l,y+e.r*.5+Math.sin(q+.1)*l*.55);ctx.stroke()}}
 if(e.trans>0){let k=clamp(e.transT/1.2,0,1),f=clamp(e.trans/.6,0,1),n=Math.floor(T*16);
  for(let i=0;i<14;i++){let q=i*TAU/14+e.transT*.4,px=x+Math.cos(q)*(380+60*Math.sin(T*3+i)),py=y+Math.sin(q)*(380+60*Math.sin(T*3+i))*.8,h=(260+160*bsR(i+n*.1))*k*f,w=44+20*Math.sin(T*8+i),g=ctx.createLinearGradient(0,py,0,py-h);g.addColorStop(0,'rgba(255,150,30,.7)');g.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=g;ctx.fillRect(px-w/2,py-h,w,h)}
  let bw=70*k*f,g2=ctx.createLinearGradient(0,y,0,0);g2.addColorStop(0,'rgba(255,240,190,.9)');g2.addColorStop(1,'rgba(255,150,40,0)');ctx.fillStyle=g2;ctx.fillRect(x-bw/2,0,bw,y);
  for(let i=0;i<3;i++)if(bsR(n*3+i)>.4){let bx=x+(bsR(n+i*7)-.5)*700;bsBolt(bx,0,x+(bsR(n+i)-.5)*120,y,n*5+i,3,i?'rgba(255,200,90,.9)':'#fff')}}
 if(e.dying){let t2=e.dT;if(t2<4.4){let k=t2/4.4;for(let i=0;i<14;i++){ctx.save();ctx.translate(e.ax,e.ay);ctx.rotate(t2*.4+i*TAU/14);ctx.fillStyle='rgba(255,220,150,'+(.05+.22*k)+')';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(1500,-30-60*k);ctx.lineTo(1500,30+60*k);ctx.fill();ctx.restore()}
   for(let i=0;i<4;i++)bsBolt(e.x,e.y,e.x+(bsR(Math.floor(t2*20)+i)-.5)*900,e.y+(bsR(Math.floor(t2*20)+i*5)-.5)*700,i*11,2+k*3,'rgba(255,230,160,.8)')}
  else{let m=clamp((t2-4.4)/1.4,0,1),w=240*(1-m),g=ctx.createLinearGradient(0,0,0,e.ay);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,240,200,.9)');ctx.fillStyle=g;ctx.fillRect(e.ax-w/2,0,w,e.ay);
   ctx.globalCompositeOperation='source-over';ctx.shadowBlur=30;ctx.shadowColor='#ffb347';ctx.globalAlpha=clamp(1-(t2-5.2)/1.6,0,1);ctx.translate(e.ax,e.ay+Math.sin(t2*3)*4);ctx.rotate(-Math.PI/2+.12);bsBlade(300,1,true)}}
 ctx.restore()}
function bsScreen(){let e=B();if(!e)return;let T=elapsed;ctx.save();ctx.setTransform(RS,0,0,RS,0,0);ctx.textAlign='center';
 let glitch=(txt,sz,cy,g)=>{ctx.globalCompositeOperation='lighter';ctx.font='900 '+sz+'px Segoe UI';for(let s of [[-1,'rgba(255,40,40,'],[1,'rgba(40,200,255,']]){ctx.fillStyle=s[1]+.55*g+')';ctx.fillText(txt,CW/2+s[0]*g*24+(bsR(Math.floor(T*60)+s[0])-.5)*10*g,cy)}ctx.globalCompositeOperation='source-over'},
  vig=(c,a)=>{let g=ctx.createRadialGradient(CW/2,CH/2,CH*.25,CW/2,CH/2,CH*.95);g.addColorStop(0,'rgba('+c+',0)');g.addColorStop(1,'rgba('+c+','+a+')');ctx.fillStyle=g;ctx.fillRect(0,0,CW,CH)};
 if(T<BS_INTRO){if(T<.7){ctx.fillStyle='rgba(0,0,0,'+(1-T/.7)+')';ctx.fillRect(0,0,CW,CH)}vig('120,0,0',.35+.2*Math.sin(T*6));if(T>4.7&&T<5.5)glitch('BERSERKER',66,CH*.5+22,(5.5-T)/.8);
  if(T>4.2&&T<4.9){ctx.strokeStyle='rgba(255,230,180,'+(1-(T-4.2)/.7)*.5+')';ctx.lineWidth=2;for(let i=0;i<40;i++){let q=i*TAU/40,r0=160+(T-4.2)*900;ctx.beginPath();ctx.moveTo(CW/2+Math.cos(q)*r0,CH/2+Math.sin(q)*r0*.6);ctx.lineTo(CW/2+Math.cos(q)*(r0+220),CH/2+Math.sin(q)*(r0+220)*.6);ctx.stroke()}}}
 else if(e.trans>0){vig('255,90,0',.3+.25*Math.sin(T*10));if(e.transT>.5&&e.transT<1.3)glitch('THE BERSERKER AWAKENS',54,CH*.45+22,(1.3-e.transT)/.8);
  if(e.transT>3.4){let k=clamp((e.transT-3.4)/.5,0,1)*clamp(e.trans/.5,0,1);ctx.fillStyle='rgba(255,230,170,'+.55*k+')';ctx.fillRect(0,0,CW,CH)}}
 else if(e.dying){let t2=e.dT,k=clamp(t2/4.4,0,1),s=clamp(t2/.5,0,1)*(t2>6.6?clamp((BS_DEATH-t2)/.6,0,1):1);
  ctx.fillStyle='#000';ctx.fillRect(0,0,CW,70*s);ctx.fillRect(0,CH-70*s,CW,70*s);
  if(t2<4.4)vig('255,230,170',.12+.5*k*(.5+.5*Math.sin(t2*(8+k*22))));
  let fl=t2<.18?1-t2/.18:t2>4&&t2<4.4?(t2-4)/.4:t2>=4.4&&t2<5.4?1-(t2-4.4)/1:0;if(fl>0){ctx.fillStyle='rgba(255,246,225,'+clamp(fl,0,1)*(accFlash?1:0)+')';ctx.fillRect(0,0,CW,CH)}
  let cap=t2>.5&&t2<2.4?'IMPOSSIBLE...':t2>2.5&&t2<4.2?'THE WAR... ENDS HERE.':'';if(cap){ctx.fillStyle='#ffd9a8';ctx.shadowColor='#ff7a2d';ctx.shadowBlur=14;ctx.font='bold 16px Segoe UI';ctx.fillText(cap.split('').join(' '),CW/2,CH-100);ctx.shadowBlur=0}
  if(t2>5.2){let q=clamp((t2-5.2)/.5,0,1),cy=CH*.5;ctx.fillStyle='rgba(18,8,0,.82)';ctx.fillRect(0,cy-70,CW,140*q);hazardTape(-40,cy-82,CW+80,14,T*70,q);hazardTape(-40,cy+68,CW+80,14,-T*70+999,q);ctx.globalAlpha=q;ctx.shadowColor='#ffb347';ctx.shadowBlur=34;ctx.fillStyle='#ffd27a';ctx.font='bold 14px Segoe UI';ctx.fillText('▲  V I C T O R Y  ▲',CW/2,cy-34);ctx.fillStyle='#fff';ctx.font='900 60px Segoe UI';ctx.fillText('THE BERSERKER FALLS',CW/2,cy+20);ctx.fillStyle='#ffe0a8';ctx.shadowBlur=8;ctx.font='bold 12px Segoe UI';ctx.fillText('C H A P T E R   2   C O M P L E T E',CW/2,cy+48);ctx.globalAlpha=1}}
 ctx.restore()}
{const _dea3=drawEnemyAttacks;drawEnemyAttacks=function(){let on=bsOn(),e=on&&B();document.body.classList.toggle('bsfight',!!on);document.body.classList.toggle('bscine',!!(e&&state==='playing'&&stage!==102&&(elapsed<BS_INTRO||e.trans>0||e.dying)));if(e)bsWorld();_dea3();if(e)bsScreen()}}
addEventListener('keydown',ev=>{if(ev.key==='Enter'&&bsOn()&&elapsed<BS_INTRO&&B()){elapsed=BS_INTRO;toast('FIGHT!')}});canvas.addEventListener('pointerdown',()=>{if(bsOn()&&elapsed<BS_INTRO&&B()){elapsed=BS_INTRO;toast('FIGHT!')}});
/* ---------- Weapon shop removed · Enemy Index ---------- */
const SEEN_KEY='neonOrbitSeen';let seen=[];try{seen=JSON.parse(localStorage.getItem(SEEN_KEY)||'[]')}catch(_){}
function markSeen(){if(stage===0)return;let ch=false;for(let e of enemies){let k=e.berserker?'berserker':e.mini?'minibrute':e.type||'red';if(!seen.includes(k)){seen.push(k);ch=true}}if(ch)localStorage.setItem(SEEN_KEY,JSON.stringify(seen))}
const EIDX=[
 {id:'red',name:'RED BALL',hp:'50',speed:'3.5–5.6',r:27,dmg:'5–12',role:'Chaser',color:'#ff4d75',glow:'#ff174f',skills:'Bumps into you. The Stage 5 variant is aggressive and has a dash skill.'},
 {id:'gunner',name:'GUNNER',hp:'100',speed:'4.5',r:27,dmg:'10 / shot',role:'Ranged',color:'#ff4d75',glow:'#ff174f',skills:'LASER SHOT — fires red lasers from range. VOLLEY — a 3-shot spread on its skill cooldown.'},
 {id:'swordman',name:'SWORDMAN',hp:'100',speed:'5.2',r:27,dmg:'10 / 20',role:'Melee',color:'#ff4d75',glow:'#ff174f',skills:'SLASH — close-range arc attack. DASH SLASH — lunges at you from mid-range.'},
 {id:'master',name:'MASTER SWORDMAN',hp:'320',speed:'3.0',r:81,dmg:'16 / 14 / 26',role:'Boss · Stage 1-10',color:'#ff5c7f',glow:'#ff174f',skills:'LASER SWORD — 16 dmg wide arc. LASER WAVE — 14 dmg advancing wave. SWORD DASH — 26 dmg charge.'},
 {id:'brute',name:'BRUTE BALL',hp:'150',speed:'3.4',r:40,dmg:'20 / 25',role:'Heavy',color:'#ff6a3a',glow:'#ff3d1f',skills:'GROUND SMASH — 20 dmg shockwave, or a 25 dmg mini variant. TRIPLE SMASH — three expanding rings. Never retreats.'},
 {id:'minibrute',name:'MINI BRUTE',hp:'240',speed:'2.3',r:58,dmg:'20 / 25',role:'Heavy · Mini-boss',color:'#ffb347',glow:'#ff3d1f',skills:'A tougher Brute Ball with golden armour and the same slam pattern.'},
 {id:'sniper',name:'SNIPER',hp:'50',speed:'4.2',r:27,dmg:'25',role:'Ranged',color:'#ff6384',glow:'#ff174f',skills:'SNIPER SHOT — 25 dmg long-range laser. The aim line locks for 0.5s before firing — dodge sideways.'},
 {id:'detonator',name:'DETONATOR',hp:'50',speed:'5.0',r:27,dmg:'40 blast',role:'Suicide',color:'#ffb21f',glow:'#ff6a00',skills:'Rushes you and detonates after a short fuse for 40 damage in a wide blast.'},
 {id:'berserker',name:'THE BERSERKER',hp:'300 → 360',speed:'2.4',r:81,dmg:'20 / 35 / 16',role:'Final Boss · Stage 2-10',color:'#ff8a1d',glow:'#ff3d1d',skills:'PHASE 1 — BROAD SWING 20 dmg · SMITE 35 dmg drops on your position and knocks you back.\nPHASE 2 — RAPID SWING 4× 18 dmg · SURGE grants +15 dmg · SILHOUETTE clones lunge for 18 dmg each.'},
  {id:'demon',name:'DEMON BALL',hp:'200',speed:'3.0',r:28,dmg:'10/14 (20/28 enraged)',role:'Melee - Trial 3',color:'#6b6b6b',glow:'#8b1010',skills:'DEMON DASH - frequently dashes toward you, then slashes.\nDEMON SLASH - close-range slash attack.\nENRAGE - below 50% HP it becomes enraged and deals 2x damage.\nAppearance: grey ball with spikes and blood particles.'},
  {id:'lowerdemon',name:'LOWER DEMON',hp:'400',speed:'2.1 (4.2 buffed)',r:34,dmg:'10 smash',role:'Heavy / Trial 3 Wave 2',color:'#6b5a5a',glow:'#b34a5a',skills:'FLESH SMASH - bruteball-style ground smash. If it hits you, you are stunned for 1 second.\nFLESH MUTATION - every 20s enters mutation for 3.5s; during mutation, damage dealt to it heals it instead.\nOVERHEAL BUFF - if mutation healing overheals past max HP, it gains a 5s buff (2x speed) and a shield equal to the overheal amount.\nAppearance: demon-ball style with bruteball cracks/spikes and flesh mutation aura.'},
  {id:'frozenlotus',name:'FROZEN LOTUS',hp:'900',speed:'2.4 (enraged faster)',r:44,dmg:'8 petal / 14 slash',role:'Boss - Trial 3 Wave 3',color:'#dff4ff',glow:'#8cecff',skills:'FREEZING BREATHE - every 10s applies a 10% slow stack (max 50%). At max slow the frost screen stays. LOTUS PETALS - telegraphed petal that locks on; on hit 8 damage + 0.5s freeze. ENRAGE - at max slow it moves faster and dash-slashes for 14.\nAppearance: frost/ice lotus with white petals, orbiting snowflakes and ice shards, frost branches and a drifting ice trail.'},
 {id:'lurker',name:'VINE LURKER',hp:'120',speed:'5.4',r:27,dmg:'20 + poison',role:'Melee · Stage 4-1',color:'#3f9f5c',glow:'#2fd36a',skills:'VINE SWORD — 20 dmg arc that poisons you for 2s.\nVINE WAVE — a green slash wave that roots you for 2s (80% slow) on contact.\nVINE BARRIER — below 50% HP it raises a barrier with 25% damage reduction.'},
 {id:'thornsplitter',name:'THORN SPLITTER',hp:'120',speed:'5.4',r:27,dmg:'30 AOE + thorns',role:'Melee · Stages 4-3 / 4-4',color:'#3f9f5c',glow:'#2fd36a',skills:'THORN SMASH — charges for 1s, then smashes the ground for 30 AOE damage.\nSPLIT THORNS — every 5 hits it receives, it shoots out 5 green thorns in random directions.\nVine Lurker model, wielding a Pulse Breaker hammer.'},
 {id:'skirmisher',name:'SKIRMISHER',hp:'100',speed:'5.2',r:27,dmg:'8 / shot + poison',role:'Ranged · Stage 4-5',color:'#3f9f5c',glow:'#2fd36a',skills:'VENOM BARRAGE — teleports next to you, winds up, then fires three poisonous bolts in a spread. Each bolt deals 8 damage and poisons you for 2s (5 damage per tick).\nWeaponless Vine Lurker model.'}];
document.head.insertAdjacentHTML('beforeend','');
{let d=document.createElement('div');d.className='overlay';d.id='enemyidx';d.style.display='none';d.innerHTML='<div class="panel"><div class="eyebrow">/// threat database</div><h1>ENEMY INDEX</h1><div class="sub" id="eidxSub"></div><div class="selwrap"><div class="selcol" id="eidxList"></div><div class="selinfo wpinfo"><div class="wpleft"><canvas id="eidxPrev" width="240" height="240"></canvas><div class="spname" id="eidxName"></div><div class="sprar" id="eidxRar"></div></div><div class="wpright"><div class="spbox pas"><div class="sptag">STATS</div><div id="eidxStats"></div></div><div class="spbox act"><div class="sptag">THREAT PROFILE</div><div id="eidxMoves"></div></div></div></div></div><button class="btn secondary" id="eidxBack">↩ &nbsp; Back</button></div>';document.body.appendChild(d);$('eidxBack').onclick=menu}
const _show=show;show=function(id){$('enemyidx').style.display=id==='enemyidx'?'flex':'none';_show(id==='enemyidx'?'':id)};
let eidxSel='red',eidxRaf=0,idxT=0,idxPrevT=0;const idxPvx=$('eidxPrev').getContext('2d');
function idxLoop(ts){if($('enemyidx').style.display==='none'){eidxRaf=0;return}eidxRaf=requestAnimationFrame(idxLoop);let gap=fx==='low'?50:fx==='medium'?33:0;if(ts-idxPrevT<gap)return;let dt=Math.min(.05,(ts-idxPrevT)/1000||.016);idxPrevT=ts;idxDraw(dt)}
function idxDraw(dt){let e=EIDX.find(x=>x.id===eidxSel)||EIDX[0],g=idxPvx,t=idxT+=dt,c=120,known=seen.includes(e.id),R=e.r===81?50:e.r===58?40:e.r===40?34:30,by=c+Math.sin(t*2)*3;
 g.clearRect(0,0,240,240);g.globalCompositeOperation='source-over';
 let bg=g.createRadialGradient(c,c,8,c,c,c);bg.addColorStop(0,hexA(e.glow,known?.34:.12));bg.addColorStop(1,hexA(e.glow,0));g.fillStyle=bg;g.fillRect(0,0,240,240);
 g.save();g.translate(c,by);g.lineCap='round';g.lineJoin='round';
 if(!known){g.globalAlpha=.6;g.strokeStyle='#45617d';g.lineWidth=2;g.setLineDash([6,8]);g.beginPath();g.arc(0,0,R,0,TAU);g.stroke();g.setLineDash([]);g.fillStyle='#16283f';g.beginPath();g.arc(0,0,R*.82,0,TAU);g.fill();g.fillStyle='#8ea9c7';g.font='900 30px Segoe UI';g.textAlign='center';g.fillText('?',0,11);g.restore();return}
 g.globalCompositeOperation='lighter';let ag=g.createRadialGradient(0,0,R*.7,0,0,R*1.8);ag.addColorStop(0,hexA(e.glow,.28));ag.addColorStop(1,hexA(e.glow,0));g.fillStyle=ag;g.beginPath();g.arc(0,0,R*1.8,0,TAU);g.fill();g.globalCompositeOperation='source-over';
 g.globalAlpha=.7;g.strokeStyle=e.color;g.lineWidth=2;g.beginPath();g.ellipse(0,0,R+14,(R+14)*.42,t*.9,0,TAU);g.stroke();g.globalAlpha=1;
 let boss=e.id==='master'||e.id==='berserker';
 if(boss){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,R*.7,R*1.15,R*.35,0,0,TAU);g.fill();g.shadowBlur=16;g.shadowColor=e.glow;let n=e.id==='berserker'?14:8;g.fillStyle=e.id==='berserker'?'#2a0a08':'#2b0d18';g.strokeStyle=e.color;g.lineWidth=2;for(let i=0;i<n;i++){let q=t*.15+i*TAU/n,len=R+(e.id==='berserker'?24:18);g.beginPath();g.moveTo(Math.cos(q-.13)*R*.85,Math.sin(q-.13)*R*.85);g.lineTo(Math.cos(q)*len,Math.sin(q)*len);g.lineTo(Math.cos(q+.13)*R*.85,Math.sin(q+.13)*R*.85);g.closePath();g.fill();g.stroke()}}
 let body=g.createRadialGradient(-R*.35,-R*.4,2,0,0,R*1.1);body.addColorStop(0,'#ffffff');body.addColorStop(.18,e.color);body.addColorStop(1,e.id==='lurker'?'#0c2a16':e.id==='berserker'?'#2a0604':e.id==='master'?'#2b0d18':'#1c0812');g.fillStyle=body;g.shadowBlur=14;g.shadowColor=e.glow;g.beginPath();g.arc(0,0,R,0,TAU);g.fill();g.shadowBlur=0;
 g.strokeStyle=e.color;g.lineWidth=2;g.globalAlpha=.8;g.beginPath();g.arc(0,0,R+2,0,TAU);g.stroke();g.globalAlpha=1;g.fillStyle='#ffffff';g.globalAlpha=.7;g.beginPath();g.arc(-R*.3,-R*.32,R*.2,0,TAU);g.fill();g.globalAlpha=1;
 if(e.id==='gunner'){g.save();g.rotate(Math.sin(t)*.12);g.fillStyle='#2b1523';g.strokeStyle='#ffb3c2';g.lineWidth=2;g.fillRect(R-6,-7,R*.8,14);g.strokeRect(R-6,-7,R*.8,14);g.fillStyle='#ff4d75';g.fillRect(R-2,-3,R*.45,6);g.restore()}
 else if(e.id==='swordman'){g.save();g.rotate(.9+Math.sin(t*2)*.15);let gr=g.createLinearGradient(R,0,R+70,0);gr.addColorStop(0,'#ffb3c2');gr.addColorStop(1,'#fff');g.fillStyle=gr;g.beginPath();g.moveTo(R,-4);g.lineTo(R+62,-3);g.lineTo(R+70,0);g.lineTo(R+62,3);g.lineTo(R,4);g.closePath();g.fill();g.restore()}
 else if(e.id==='lurker'||e.id==='skirmisher'){
  for(let i=0;i<6;i++){let a0=t*.4+i*TAU/6;g.save();g.rotate(a0);g.fillStyle=i%2?'#2e8f4e':'#4fbf6d';g.shadowBlur=10;g.shadowColor='#2fd36a';g.beginPath();g.moveTo(R*.28,0);g.quadraticCurveTo(R*.66,-R*.22,R*.98,0);g.quadraticCurveTo(R*.66,R*.22,R*.28,0);g.fill();g.restore()}
  if(e.id!=='skirmisher'){g.save();g.rotate(.9+Math.sin(t*1.6)*.18);let lgr=g.createLinearGradient(R,0,R+70,0);lgr.addColorStop(0,'#2e8f4e');lgr.addColorStop(1,'#baffc2');g.fillStyle=lgr;g.shadowBlur=12;g.shadowColor='#2fd36a';g.beginPath();g.moveTo(R,-4);g.lineTo(R+58,-3);g.lineTo(R+68,0);g.lineTo(R+58,3);g.lineTo(R,4);g.closePath();g.fill();g.fillStyle='#2aa85a';g.fillRect(R-4,-6,10,12);g.restore();}
  g.shadowBlur=14;g.shadowColor='#b6ffcb';g.fillStyle='#d9ffe4';g.beginPath();g.ellipse(R*.3,-R*.18,R*.17,R*.085,0,0,TAU);g.fill();g.beginPath();g.ellipse(R*.3,R*.18,R*.17,R*.085,0,0,TAU);g.fill();g.shadowBlur=0;g.fillStyle='#fff';g.beginPath();g.arc(R*.34,-R*.18,R*.035,0,TAU);g.arc(R*.34,R*.18,R*.035,0,TAU);g.fill();
 }
 else if(e.id==='thornsplitter'){
   for(let i=0;i<6;i++){let a0=t*.4+i*TAU/6;g.save();g.rotate(a0);g.fillStyle=i%2?'#2e8f4e':'#4fbf6d';g.shadowBlur=10;g.shadowColor='#2fd36a';g.beginPath();g.moveTo(R*.28,0);g.quadraticCurveTo(R*.66,-R*.22,R*.98,0);g.quadraticCurveTo(R*.66,R*.22,R*.28,0);g.fill();g.restore()}
   let ph=.5+.5*Math.sin(t*3);let off=-1.4+ph*1.5;g.save();g.rotate(off);g.lineWidth=4;g.strokeStyle='#5c9a52';g.shadowBlur=10;g.shadowColor='#7ed957';g.beginPath();g.moveTo(R-3,0);g.lineTo(R+34,0);g.stroke();g.translate(R+38,0);g.fillStyle='#14301f';g.strokeStyle='#8cdc9a';g.lineWidth=2;g.beginPath();g.moveTo(-9,-13);g.lineTo(9,-13);g.lineTo(12,-9);g.lineTo(12,9);g.lineTo(9,13);g.lineTo(-9,13);g.lineTo(-12,9);g.lineTo(-12,-9);g.closePath();g.fill();g.stroke();g.restore();g.shadowBlur=0;
  }
 else if(boss){g.save();g.rotate(.9+Math.sin(t*1.4)*.2);let L=e.id==='berserker'?78:66,bg2=g.createLinearGradient(R,0,R+L,0);bg2.addColorStop(0,e.id==='berserker'?'#8a8f9c':'#ff5c7f');bg2.addColorStop(1,'#fff');g.fillStyle=bg2;g.beginPath();g.moveTo(R,-7);g.lineTo(R+L,-5);g.lineTo(R+L+8,0);g.lineTo(R+L,5);g.lineTo(R,7);g.closePath();g.fill();g.restore();g.fillStyle='#ffd23a';g.beginPath();g.arc(R*.45,0,5,0,TAU);g.fill()}
 else if(e.id==='brute'||e.id==='minibrute'){for(let s of[-1,1]){let a=s*1.25,fx=Math.cos(a)*R*1.05,fy=Math.sin(a)*R*1.05+6;g.fillStyle='#3a1c2b';g.strokeStyle=e.color;g.lineWidth=2;g.beginPath();g.arc(fx,fy,R*.32,0,TAU);g.fill();g.stroke()}if(e.id==='minibrute'){g.strokeStyle='#ffd27a';g.lineWidth=3;g.beginPath();g.arc(0,0,R+8,0,TAU);g.stroke()}}
 else if(e.id==='sniper'){g.save();g.rotate(Math.sin(t*.8)*.25);g.fillStyle='#2b1523';g.strokeStyle='#ffb3c2';g.lineWidth=2;g.fillRect(R-6,-5,R*.9,10);g.strokeRect(R-6,-5,R*.9,10);g.fillStyle='#3a1b2b';g.fillRect(R*.6,-14,18,8);g.strokeRect(R*.6,-14,18,8);g.fillStyle='#fff';g.shadowBlur=12;g.shadowColor=e.glow;g.beginPath();g.arc(R*.6+20,-10,3,0,TAU);g.fill();g.restore()}
 else if(e.id==='detonator'){g.save();g.rotate(t);for(let i=0;i<8;i++){g.strokeStyle=i%2?'#1a0d00':'#ffe45c';g.lineWidth=5;g.beginPath();g.arc(0,0,R-3,i*Math.PI/4,i*Math.PI/4+Math.PI/4);g.stroke()}g.restore();let pulse=.7+.3*Math.sin(t*18);g.fillStyle='#ff4a1a';g.shadowBlur=18;g.shadowColor='#ff5a1f';g.beginPath();g.arc(0,0,R*.36*pulse,0,TAU);g.fill()}
  else if(e.id==='frozenlotus'){
    for(let i=0;i<8;i++){let a0=t*.3+i*TAU/8;g.save();g.rotate(a0);g.globalAlpha=.85;g.fillStyle=i%2?'#f4fdff':'#dff4ff';g.strokeStyle='#bfeaff';g.lineWidth=1;g.beginPath();g.ellipse(R*.72,0,R*.34,R*.14,0,0,TAU);g.fill();g.stroke();g.restore()}
    g.globalAlpha=.8;g.strokeStyle='#bfeaff';g.lineWidth=1.4;
    for(let i=0;i<3;i++){let a0=t*.5+i*Math.PI/3;g.beginPath();g.moveTo(Math.cos(a0)*R*.2,Math.sin(a0)*R*.2);g.lineTo(Math.cos(a0)*R*1.15,Math.sin(a0)*R*1.15);g.stroke()}
    g.globalAlpha=1;
  }
 g.shadowBlur=0;g.restore()}
function openIndex(){let L=$('eidxList');L.innerHTML='';$('eidxSub').textContent='DISCOVERED '+EIDX.filter(x=>seen.includes(x.id)).length+' / '+EIDX.length;
 for(let e of EIDX){let ok=seen.includes(e.id),b=document.createElement('button');b.className='selcard'+(e.id===eidxSel?' on':'');b.style.setProperty('--c',e.color);b.innerHTML='<span class="orb" style="background:radial-gradient(circle at 35% 30%,#fff,'+e.color+' 32%,'+e.glow+');opacity:'+(ok?1:.4)+'"></span><span><strong style="color:'+(ok?e.color:'#8ea9c7')+'">'+(ok?e.name:'? ? ?')+'</strong><small>'+(ok?e.role.toUpperCase():'🔒 NOT YET ENCOUNTERED')+'</small></span>';b.onclick=()=>{eidxSel=e.id;openIndex()};L.appendChild(b)}
 let e=EIDX.find(x=>x.id===eidxSel)||EIDX[0],ok=seen.includes(e.id);
 $('eidxName').textContent=ok?e.name:'UNKNOWN TARGET';$('eidxName').style.color=ok?e.color:'#8ea9c7';$('eidxRar').textContent=ok?e.role.toUpperCase()+' · '+e.hp+' HP':'LOCKED · ENCOUNTER IT IN BATTLE';
 $('eidxStats').innerHTML=ok?'<div class="weapon-stats"><div class="weapon-stat"><em>HP</em><b>'+e.hp+'</b></div><div class="weapon-stat"><em>Speed</em><b>'+e.speed+'</b></div><div class="weapon-stat"><em>Radius</em><b>'+e.r+'</b></div><div class="weapon-stat"><em>Damage</em><b>'+e.dmg+'</b></div></div>':'<em style="color:#7696b3">No data recorded yet.</em>';
 $('eidxMoves').innerHTML=ok?'<b>THREAT</b><br>'+e.skills.replace(/\n/g,'<br>'):'Encounter this enemy in battle to unlock its threat profile.';
 show('enemyidx');if(!eidxRaf){idxPrevT=performance.now();eidxRaf=requestAnimationFrame(idxLoop)}}
$('indexBtn').onclick=()=>{initAudio();setMusic('menu');openIndex()};
$('skinSelBtn').insertAdjacentHTML('beforeend','<span id="skinNewBadge" class="newdot">NEW</span>');updateSkinBadge();


/* ===== SFX (quiet synthesized channel; separate from music) ===== */
function sfxNoise(dur,level,hp){initAudio();if(!audioCtx||!sfxMaster||sfxMuted||sfxVolume<=0)return;let n=audioCtx.currentTime+.005,len=Math.max(1,Math.floor(audioCtx.sampleRate*dur)),buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++){d[i]=(Math.random()*2-1)*(1-i/len)}let src=audioCtx.createBufferSource();src.buffer=buf;let g=audioCtx.createGain();g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(level,n+.004);g.gain.exponentialRampToValueAtTime(.0001,n+dur);let node=g;if(hp&&audioCtx.createBiquadFilter){let f=audioCtx.createBiquadFilter();f.type='highpass';f.frequency.value=hp;src.connect(f);f.connect(g);node=f}else{src.connect(g)}g.connect(sfxMaster);src.start(n);src.stop(n+dur+.02)}
function sfxVoice(freq,dur,type,level,attack,f2){initAudio();if(!audioCtx||!sfxMaster||sfxMuted||sfxVolume<=0)return;let o=audioCtx.createOscillator(),g=audioCtx.createGain(),n=audioCtx.currentTime+.005;o.type=type;o.frequency.setValueAtTime(freq,n);if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(1,f2),n+dur*.8);g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(level,n+attack);g.gain.exponentialRampToValueAtTime(.0001,n+dur);o.connect(g);g.connect(sfxMaster);o.start(n);o.stop(n+dur+.05)}
function sfxThud(dur,level,freq){initAudio();if(!audioCtx||!sfxMaster||sfxMuted||sfxVolume<=0||!audioCtx.createBiquadFilter)return;let n=audioCtx.currentTime+.005,len=Math.max(1,Math.floor(audioCtx.sampleRate*dur)),buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,1.65);let src=audioCtx.createBufferSource();src.buffer=buf;let f=audioCtx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(Math.max(80,freq),n);f.frequency.exponentialRampToValueAtTime(Math.max(48,freq*.2),n+dur*.85);let g=audioCtx.createGain();g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(level,n+.012);g.gain.exponentialRampToValueAtTime(.0001,n+dur);src.connect(f);f.connect(g);g.connect(sfxMaster);src.start(n);src.stop(n+dur+.02)}
function sfx(name){initAudio();if(!audioCtx||!sfxMaster||sfxMuted||sfxVolume<=0)return;
 switch(name){
  case 'hit':sfxVoice(420,.07,'square',.10,.002,180);break;
  case 'kill':sfxVoice(240,.12,'sawtooth',.12,.003,90);sfxVoice(620,.10,'triangle',.06,.003,320);break;
  case 'dash':sfxVoice(140,.13,'sawtooth',.10,.002,820);sfxVoice(520,.07,'square',.06,.001,1180);sfxNoise(.09,.07,1500);sfxVoice(90,.10,'triangle',.05,.003,60);break;
  case 'hurt':sfxVoice(150,.16,'sawtooth',.12,.003,70);break;
  case 'shoot':sfxVoice(900,.05,'square',.05,.001,500);break;
  case 'sword':sfxVoice(520,.09,'sawtooth',.07,.002,1200);break;
  case 'razorcut':sfxVoice(1500,.05,'sawtooth',.04,.001,700);sfxNoise(.035,.03,2200);break;
  case 'razordash':sfxVoice(180,.12,'sawtooth',.07,.002,900);sfxNoise(.10,.08,1200);sfxVoice(900,.06,'triangle',.04,.001,1600);break;
  case 'block':sfxVoice(1000,.06,'sine',.08,.001,600);sfxVoice(300,.08,'square',.05,.002,150);break;
  case 'parry':sfxVoice(1180,.16,'square',.10,.001,1180);sfxVoice(1770,.13,'triangle',.07,.001,1770);sfxVoice(2640,.11,'sawtooth',.05,.001,2640);sfxVoice(3300,.09,'square',.04,.001,3300);sfxNoise(.05,.09,2600);break;
  case 'guard':sfxVoice(260,.14,'triangle',.09,.003,520);break;
  case 'projectile':sfxVoice(880,.05,'square',.045,.001,420);break;
  case 'effect':sfxVoice(520,.10,'sine',.05,.003,1040);break;
  case 'enemy':sfxVoice(220,.10,'sawtooth',.06,.003,110);break;
  case 'skill':sfxVoice(330,.18,'triangle',.09,.004,660);sfxVoice(660,.14,'sine',.05,.004,990);break;
  case 'coin':sfxVoice(1200,.06,'square',.05,.001,1800);sfxVoice(1600,.07,'sine',.04,.002,2200);break;
  case 'shard':sfxVoice(880,.10,'triangle',.07,.002,1760);break;
  case 'pull':sfxVoice(200,.22,'sawtooth',.10,.004,800);sfxVoice(800,.18,'sine',.06,.004,1200);break;
  case 'click':sfxVoice(660,.04,'square',.04,.001,440);break;
  case 'victory':sfxVoice(523,.14,'triangle',.09,.003);sfxVoice(659,.14,'triangle',.08,.003);sfxVoice(784,.22,'triangle',.09,.004);break;
  case 'defeat':sfxVoice(330,.18,'sawtooth',.10,.003,165);sfxVoice(196,.26,'sine',.09,.005,98);break;
  case 'prideOpen':sfxVoice(52,.85,'sine',.14,.006,34);sfxVoice(156,.7,'triangle',.05,.03,78);sfxNoise(.55,.06,220);break;
  case 'prideWho':sfxVoice(44,.9,'sine',.16,.004,28);sfxVoice(116,.55,'sawtooth',.055,.01,58);sfxNoise(.7,.07,180);break;
  case 'prideDecide':sfxVoice(98,.7,'sawtooth',.075,.02,196);sfxVoice(147,.7,'sawtooth',.06,.02,294);sfxVoice(392,.55,'triangle',.055,.02,784);sfxNoise(.5,.05,700);break;
  case 'prideSummon':sfxVoice(320,1.3,'sine',.05,.2,1440);sfxVoice(480,1.3,'triangle',.04,.25,2160);sfxNoise(1.25,.045,1400);break;
  case 'prideFall':sfxVoice(1400,.95,'sawtooth',.06,.02,140);sfxVoice(520,.95,'sine',.05,.02,70);sfxNoise(.95,.10,700);break;
  case 'sunImpact':sfxThud(.6,.26,280);sfxNoise(.9,.24,70);sfxVoice(58,1.05,'sine',.2,.004,24);sfxVoice(116,.7,'sawtooth',.09,.004,36);sfxNoise(.28,.14,1600);sfxVoice(1760,.22,'triangle',.04,.002,420);break;
  case 'sunBurst':sfxNoise(.22,.09,180);sfxVoice(96,.26,'sine',.06,.004,40);sfxVoice(740,.14,'triangle',.04,.002,220);sfxThud(.18,.08,900);break;
  case 'sunWhoosh':sfxNoise(.26,.09,700);sfxVoice(160,.3,'sawtooth',.055,.012,780);sfxVoice(70,.34,'sine',.05,.02,36);break;
  case 'sunTick':sfxVoice(480+Math.min(3,axeCharge)*220,.045,'triangle',.03,.001,860+Math.min(3,axeCharge)*280);break;
  case 'sunReady':sfxVoice(523,.1,'triangle',.06,.002,784);sfxVoice(784,.16,'sine',.05,.003,1176);sfxNoise(.1,.045,2000);break;
  case 'sunSlam':sfxThud(.32,.22,460);sfxVoice(128,.22,'sine',.11,.004,42);sfxNoise(.11,.09,1500);sfxVoice(920,.07,'triangle',.035,.001,260);break;
  case 'sunMid':sfxThud(.42,.24,520);sfxVoice(104,.30,'sine',.12,.004,38);sfxNoise(.18,.12,900);sfxVoice(640,.12,'triangle',.05,.002,1880);break;
  case 'nova':case 'prism':sfxVoice(880,.18,'sine',.08,.004,1760);sfxVoice(1320,.14,'triangle',.05,.004,2640);sfxNoise(.05,.04,2600);break;
  case 'novaSummon':sfxVoice(660,.2,'sine',.09,.004,1320);sfxVoice(990,.18,'triangle',.06,.004,1980);sfxVoice(1320,.16,'sine',.04,.006,2640);sfxNoise(.08,.05,2400);break;
  case 'novaExplode':sfxVoice(330,.26,'sine',.11,.003,165);sfxVoice(990,.16,'triangle',.06,.003,1980);sfxNoise(.14,.08,1800);break;
  case 'angelic':sfxVoice(1046.5,.2,'sine',.07,.004,2093);sfxVoice(1318.5,.18,'triangle',.04,.004,2637);sfxNoise(.05,.03,3000);break;
  case 'celestial':sfxVoice(784,.2,'sine',.07,.004,1568);sfxVoice(1174.7,.16,'triangle',.04,.004,2349);sfxNoise(.05,.03,2800);break;
  case 'pureEnergy':sfxVoice(1200,.14,'square',.05,.001,2400);sfxVoice(600,.16,'sine',.05,.003,1200);sfxNoise(.06,.04,2200);break;
  case 'shadowOpen':sfxVoice(46,.9,'sine',.15,.01,26);sfxVoice(98,.7,'triangle',.05,.02,49);sfxNoise(.7,.07,260);break;
  case 'shadowRift':sfxNoise(.2,.06,900);sfxVoice(220,.3,'sawtooth',.05,.01,90);break;
  case 'shadowSlash':sfxVoice(1500,.06,'sawtooth',.05,.001,600);sfxNoise(.045,.04,2400);sfxVoice(240,.08,'triangle',.04,.002,110);break;
  case 'shadowEngulf':sfxVoice(60,.9,'sine',.13,.02,30);sfxVoice(120,.9,'sawtooth',.05,.03,55);sfxNoise(.8,.08,300);break;
  case 'shadowSlam':sfxThud(.5,.25,300);sfxNoise(.6,.2,90);sfxVoice(48,.9,'sine',.18,.004,22);sfxVoice(1440,.2,'triangle',.04,.002,360);break;
  case 'lastPiece':sfxVoice(55,1.7,'sine',.16,.012,27.5);sfxVoice(110,1.25,'sawtooth',.07,.02,55);sfxVoice(220,1.0,'triangle',.045,.03,110);sfxNoise(.9,.08,180);sfxVoice(880,.55,'sine',.03,.05,440);break;
  case 'lastBeat':sfxThud(.24,.16,90);sfxVoice(52,.20,'sine',.09,.004,32);break;
  case 'lastNote':{let lf=[440,523.25,587.33,659.25,783.99,880,987.77][Math.floor(Math.random()*7)];sfxVoice(lf,.16,'triangle',.05,.003,lf*1.5);sfxVoice(lf*2,.09,'sine',.022,.002,lf*2.5);break;}
  case 'lastEnd':sfxVoice(220,.85,'sawtooth',.07,.01,55);sfxVoice(110,1.2,'sine',.10,.02,27.5);sfxNoise(.6,.06,200);break;
  case 'lastLash':sfxNoise(.22,.05,700);sfxVoice(140,.26,'sawtooth',.05,.004,60);sfxVoice(70,.32,'sine',.05,.012,35);break;
   case 'vine':sfxNoise(.12,.05,900);sfxVoice(220,.18,'sawtooth',.05,.003,90);break;
   case 'root':sfxThud(.18,.12,160);sfxVoice(90,.22,'square',.05,.01,45);break;
   case 'spore':sfxNoise(.16,.06,1200);sfxVoice(520,.14,'sine',.04,.01,260);break;
   case 'thorn':sfxVoice(900,.08,'triangle',.05,.002,500);sfxNoise(.05,.03,2200);break;
   case 'bloom':sfxVoice(180,.5,'sine',.07,.02,90);sfxNoise(.25,.05,800);sfxVoice(520,.25,'triangle',.04,.04,260);break;
   case 'warden':sfxThud(.28,.18,120);sfxVoice(70,.35,'sawtooth',.06,.01,35);break;
  default:sfxVoice(600,.06,'sine',.05,.002,300);
 }}
function applySfxSettings(){if(!audioCtx)return;if(sfxMaster)sfxMaster.gain.setTargetAtTime(sfxMuted?0:sfxVolume/100*0.85,audioCtx.currentTime,.03);if(_eclipseSfxAudio){try{_eclipseSfxAudio.volume=eclipseSfxVolume()}catch(e){}}localStorage.setItem('neonOrbitSfxVolume',String(sfxVolume));localStorage.setItem('neonOrbitSfxMuted',sfxMuted?'true':'false')}

/* ===== CINEMATICS: Berserker death skip + letterbox; Master Swordman cinematic bar ===== */
function bsSkipDeath(){let e=B();if(e&&e.dying){e.dT=BS_DEATH;}}
window.__bsSkipDeath=bsSkipDeath;
function msSkip(){if(gameMode==='campaign'&&stage===10&&state==='playing'&&elapsed<3.2){elapsed=3.2;}}
window.__msSkip=msSkip;






{const _dea4=drawEnemyAttacks;drawEnemyAttacks=function(){_dea4.apply(this,arguments);
 let e=B(),dying=!!(e&&state==='playing'&&e.dying),msCine=gameMode==='campaign'&&stage===10&&state==='playing'&&elapsed<3.2;
 let skip=$('cineSkip');if(skip){let cut=dying||msCine||!!shadowCut;skip.style.display=cut?'block':'none';skip.textContent=(dying||shadowCut)?'SKIP CUTSCENE ▶':'SKIP'}
 document.body.classList.toggle('bscine',document.body.classList.contains('bscine')||msCine);
 if(msCine){ctx.save();ctx.setTransform(RS,0,0,RS,0,0);let s=clamp(elapsed/0.4,0,1);ctx.fillStyle='#000';ctx.fillRect(0,0,CW,70*s);ctx.fillRect(0,CH-70*s,CW,70*s);ctx.restore()}}}

/* ===== MONO RAZORS - dual daggers (clean rebuild) ===== */
let razorDash=null,razorCut=null,razorPending=null,razorParryCd=0,razorSwingAnim=null;
const RAZOR_SWING_CD=2,RAZOR_SKILL_CD=20,RAZOR_CUT_TIME=5,RAZOR_CUT_DMG=5,RAZOR_CUT_TICK=.5,RAZOR_MAX_CHAIN=3,RAZOR_WINDUP=1,RAZOR_RETRIGGER=.5,RAZOR_REACH=94;

function razorSkin(){return currentSkin()}
// The Shadow Monarch wields two different blades: the left dagger burns red, the right one violet.
// Every other skin keeps its own palette on both daggers.
function razorPalette(side){
  if(razorShadowActive())return side<0
    ?{color:'#ff2d55',glow:'#a3002b',accent:'#ffd6dd'}
    :{color:'#a855ff',glow:'#521a99',accent:'#e8d6ff'};
  let sk=currentSkin();
  return {color:sk.color,glow:sk.glow,accent:sk.accent};
}
function razorFindTarget(exclude){let best=null,bd=Infinity;for(let e of enemies){if(e.hp<=0||e===exclude||e.shadowAlly)continue;let d=Math.hypot(e.x-blue.x,e.y-blue.y);if(d<bd){bd=d;best=e}}return best}
function razorStartSwing(side){razorSwingAnim={side:side<0?-1:1,t:0,max:.34}}
function razorSwingArc(side){
  let pal=razorPalette(side),a=wAim+side*.16;
  // A real slash arc is added so projectile reflection, sword parries and the visual sweep all work.
  slashes.push({x:blue.x,y:blue.y,angle:a,life:.24,max:.24,radius:86,col:pal.color,core:pal.accent,glow:pal.glow});
  for(let i=0;i<12;i++){let ang=a+(Math.random()-.5)*1.9,rr=blue.r+28+Math.random()*46;particles.push({x:blue.x+Math.cos(ang)*rr,y:blue.y+Math.sin(ang)*rr,vx:Math.cos(ang)*4.8,vy:Math.sin(ang)*4.8,life:.26,max:.26,size:1.8+Math.random()*2.4,color:Math.random()<.5?pal.accent:pal.color,shape:skinShape()})}
}
function razorSwingHit(side){
  let pal=razorPalette(side),dmg=10+meleeSkinBonus(),a=wAim+side*.16;
  for(let e of enemies){
    if(e.hp<=0)continue;
    let dx=e.x-blue.x,dy=e.y-blue.y,d=Math.hypot(dx,dy)||1;
    let dot=(dx*Math.cos(a)+dy*Math.sin(a))/d;
    if(d<=blue.r+e.r+RAZOR_REACH+Math.max(0,e.r-27)&&dot>.15)damage(e,dmg,e.x,e.y,'RAZOR SWING',pal.accent);
  }
}
function razorSwing(side){
  if(state!=='playing'||equippedWeapon!=='razor')return;
  side=side<0?-1:1;
  wFire=1;
  razorStartSwing(side);
  razorSwingArc(side);
  razorSwingHit(side);
  sfx('sword');
  let pal=razorPalette(side);
  burst(blue.x+Math.cos(wAim+side*.16)*54,blue.y+Math.sin(wAim+side*.16)*54,pal.accent,8,4,skinShape());
}
function razorPrimary(){
  if(state!=='playing'||equippedWeapon!=='razor'||weaponCd>0)return;
  let t=nearestEnemy();
  if(!t)return;
  weaponCd=RAZOR_SWING_CD;
  wAim=Math.atan2(t.y-blue.y,t.x-blue.x);
  // Left dagger first, right dagger follows 0.3s later. Each dagger animates on its own swing.
  razorSwing(-1);
  razorPending={t:.3,target:t,nextSide:1};
}
function razorDashThrough(t,chain){
  let sk=razorSkin();
  let dx=t.x-blue.x,dy=t.y-blue.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
  let from={x:blue.x,y:blue.y};
  let to={x:clamp(t.x+ux*(t.r+blue.r+22),blue.r+40,W-blue.r-40),y:clamp(t.y+uy*(t.r+blue.r+22),blue.r+40,H-blue.r-40)};
  blue.x=to.x;blue.y=to.y;blue.vx=ux*8;blue.vy=uy*8;
  // Visible dash streak.
  for(let i=0;i<=10;i++){let u=i/10;blue.dashTrail.push({x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u,life:.32})}
  if(blue.dashTrail.length>32)blue.dashTrail=blue.dashTrail.slice(-32);
  for(let i=0;i<26;i++){let u=Math.random(),a=Math.random()*TAU,rr=6+Math.random()*26;particles.push({x:from.x+(to.x-from.x)*u+Math.cos(a)*rr,y:from.y+(to.y-from.y)*u+Math.sin(a)*rr,vx:Math.cos(a)*2.2-ux*3,vy:Math.sin(a)*2.2-uy*3,life:.5,max:.5,size:1.6+Math.random()*3,color:Math.random()<.5?sk.accent:sk.color,shape:skinShape()})}
  ring(from.x,from.y,sk.glow,90,skinRingStyle());
  ring(to.x,to.y,sk.accent,110,skinRingStyle());
  burst(t.x,t.y,sk.accent,22,7,skinShape());
  shake=Math.max(shake,10);hitStop=Math.max(hitStop,.05);pFlash=Math.max(pFlash,.18);
  sfx('skill');sfx('razordash');
  damage(t,10+meleeSkinBonus(),t.x,t.y,'FLASHY CUT',sk.accent);
  if(t.hp>0){
    t.frozen=Math.max(t.frozen||0,5);
    t.stunT=5;
    t.attack=null;t.dashWarn=null;t.vx=0;t.vy=0;
    for(let i=0;i<5;i++)slice(t.x+(Math.random()-.5)*t.r,t.y+(Math.random()-.5)*t.r,Math.random()*TAU,t.r*3.2+Math.random()*70,7,.3,sk.color,sk.accent);
    texts.push({x:t.x,y:t.y-58,text:'STUNNED 5s',color:'#fff5a0',life:1});
    toast('FLASHY CUT - 5s CUT');
  }
  razorCut={target:t,t:RAZOR_CUT_TIME,tick:0,slash:0,chain:chain||0};
}
function razorSkill(){
  if(state!=='playing'||equippedWeapon!=='razor'||skillCd>0||razorDash||razorCut)return;
  let t=nearestEnemy();
  if(!t)return;
  skillCd=RAZOR_SKILL_CD;wSkill=1;
  wAim=Math.atan2(t.y-blue.y,t.x-blue.x);
  razorDash={t:RAZOR_WINDUP,target:t,chain:0};
  kInv=Math.max(kInv,2);
  let sk=razorSkin();
  sfx('skill');
  ring(blue.x,blue.y,sk.glow,96,skinRingStyle());
  burst(blue.x,blue.y,sk.accent,16,5,skinShape());
  texts.push({x:blue.x,y:blue.y-54,text:'FLASHY CUT - LOCK',color:sk.accent,life:1});
  toast('FLASHY CUT - TARGET LOCKED');
}
function razorUpdate(dt){
  if(state!=='playing')return;
  razorParryCd=Math.max(0,razorParryCd-dt);
  if(razorSwingAnim){razorSwingAnim.t+=dt;if(razorSwingAnim.t>=razorSwingAnim.max)razorSwingAnim=null}
  // Delayed second swing: the other dagger takes over so the two blades never move as one.
  if(razorPending){
    razorPending.t-=dt;
    if(razorPending.t<=0){
      let t=razorPending.target,side=razorPending.nextSide||1;razorPending=null;
      if(equippedWeapon==='razor'){
        if(!t||t.hp<=0)t=nearestEnemy();
        if(t){wAim=Math.atan2(t.y-blue.y,t.x-blue.x);razorSwing(side)}
      }
    }
  }
  // Flashy Cut windup: player moves at 50% speed.
  if(razorDash&&blue.dash<=0){
    let cap=5.6*speedMul()*(odT>0?1.5:1)*(equippedSkin==='thunder'&&skinAbilityDuration>0?1.5:1)*.5;
    let sp=Math.hypot(blue.vx,blue.vy);
    if(cap>0&&sp>cap){blue.vx=blue.vx/sp*cap;blue.vy=blue.vy/sp*cap}
  }
  // Windup timer and retarget if the locked enemy dies.
  if(razorDash){
    let t=razorDash.target;
    if(!t||t.hp<=0){
      let ch=razorDash.chain||0,n=razorFindTarget(t);razorDash=null;
      if(n&&ch<RAZOR_MAX_CHAIN){razorDash={t:RAZOR_RETRIGGER,target:n,chain:ch+1};kInv=Math.max(kInv,2);toast('FLASHY CUT - RETARGET')}
    }else{
      razorDash.t-=dt;
      if(razorDash.t<=0){let ch=razorDash.chain||0;razorDash=null;razorDashThrough(t,ch)}
    }
  }
  // Cutting phase: Eclipse-style slashes and 5 damage every 0.5s for 5s.
  if(razorCut){
    let e=razorCut.target;
    if(e&&e.hp>0){
      let sk=razorSkin();
      razorCut.t-=dt;razorCut.tick+=dt;razorCut.slash-=dt;
      if(razorCut.slash<=0){
        razorCut.slash=.14;
        for(let i=0;i<3;i++)slice(e.x+(Math.random()-.5)*e.r*1.4,e.y+(Math.random()-.5)*e.r*1.4,Math.random()*TAU,e.r*3+Math.random()*90,6+Math.random()*3,.28,sk.color,sk.accent);
        if(Math.random()<.6)particles.push({x:e.x+(Math.random()-.5)*e.r*2,y:e.y+(Math.random()-.5)*e.r*2,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,life:.4,max:.4,size:1.5+Math.random()*2.5,color:Math.random()<.5?sk.accent:sk.color,shape:skinShape()});
      }
      while(razorCut.tick>=RAZOR_CUT_TICK&&e.hp>0){razorCut.tick-=RAZOR_CUT_TICK;sfx('razorcut');damage(e,RAZOR_CUT_DMG+meleeSkinBonus(),e.x,e.y,'RAZOR CUT','#fff6d8')}
      if(razorCut.t<=0)razorCut=null;
    }
    if(razorCut&&(!razorCut.target||razorCut.target.hp<=0)){
      let ch=razorCut.chain||0,dead=razorCut.target;razorCut=null;
      let n=razorFindTarget(dead);
      if(n&&ch<RAZOR_MAX_CHAIN){razorDash={t:RAZOR_RETRIGGER,target:n,chain:ch+1};kInv=Math.max(kInv,2);toast('FLASHY CUT - RETARGET')}
    }
  }
}
// Swing curve for a single dagger: tiny wind-up, fast cross-body slash, settle back to guard.
function razorSwingAngle(side,p){
  let rest=side*.62,wind=side*1.5,follow=-side*.78;
  p=clamp(p,0,1);
  if(p<.18){let k=p/.18;return rest+(wind-rest)*(k*k)}
  if(p<.7){let k=(p-.18)/.52;return wind+(follow-wind)*(1-Math.pow(1-k,3))}
  let k=(p-.7)/.3;return follow+(rest-follow)*(k*k*(3-2*k));
}
function drawMonoRazorsUI(b){
  let sk=currentSkin(),R=b.r,t=elapsed,ready=weaponCd<=0,shadow=razorShadowActive();
  let anim=(razorSwingAnim&&razorSwingAnim.t<razorSwingAnim.max)?razorSwingAnim:null;
  let ap=anim?clamp(anim.t/anim.max,0,1):0;
  ctx.save();ctx.translate(b.x,b.y);ctx.lineCap='round';ctx.lineJoin='round';
  let fr=clamp(1-weaponCd/RAZOR_SWING_CD,0,1);
  // Readiness ring: front red arc for Shadow Monarch, single accent otherwise.
  ctx.save();ctx.rotate(wAim);ctx.lineWidth=3;
  if(shadow){
    let pal=razorPalette(-1);
    ctx.shadowBlur=0;ctx.globalAlpha=.22;ctx.strokeStyle=pal.glow;
    ctx.beginPath();ctx.arc(0,0,R+29,-.62,.62);ctx.stroke();
    ctx.globalAlpha=ready?.75:.95;ctx.shadowBlur=12;ctx.shadowColor=pal.glow;ctx.strokeStyle=pal.color;
    ctx.beginPath();ctx.arc(0,0,R+29,-.62,-.62+1.24*fr);ctx.stroke();
  }else{
    let pal=razorPalette(-1);
    ctx.strokeStyle=pal.glow;ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(0,0,R+29,-.6,.6);ctx.stroke();
    ctx.globalAlpha=ready?.62:.9;ctx.strokeStyle=pal.accent;ctx.shadowBlur=12;ctx.shadowColor=pal.glow;
    ctx.beginPath();ctx.arc(0,0,R+29,-.6,-.6+1.2*fr);ctx.stroke();
  }
  ctx.restore();
  for(let s=-1;s<=1;s+=2){
    let pal=razorPalette(s),active=!!(anim&&anim.side===s);
    let ang=active?razorSwingAngle(s,ap):s*.62+Math.sin(t*2.2+s)*.03;
    let powered=active?Math.sin(clamp(ap*1.15,0,1)*Math.PI):0;
    // Motion trail follows only the dagger that is actually swinging.
    if(active&&ap>.1&&ap<.84){
      ctx.save();ctx.rotate(wAim);ctx.globalCompositeOperation='lighter';
      let fade=1-Math.abs(ap-.47)*1.5;
      for(let k=0;k<3;k++){
        ctx.globalAlpha=Math.max(0,(.3-.075*k)*fade);
        ctx.strokeStyle=k===0?pal.accent:pal.color;ctx.shadowBlur=26-6*k;ctx.shadowColor=pal.glow;ctx.lineWidth=7-2*k;
        ctx.beginPath();ctx.arc(0,0,R+40+k*7,s*1.5,ang,s>0);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.rotate(wAim+ang);
    ctx.translate(R-2,s*5);
    ctx.globalAlpha=ready?1:.85;
    ctx.shadowBlur=18+30*powered;ctx.shadowColor=pal.glow;
    ctx.fillStyle='#0d2238';ctx.strokeStyle=pal.accent;ctx.lineWidth=1.6;
    ctx.fillRect(2,-3,11,6);ctx.strokeRect(2,-3,11,6);
    ctx.strokeStyle=pal.glow;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(13,-7);ctx.lineTo(13,7);ctx.stroke();
    let grd=ctx.createLinearGradient(13,0,52,0);grd.addColorStop(0,pal.color);grd.addColorStop(.55,pal.accent);grd.addColorStop(1,'#ffffff');
    ctx.fillStyle=grd;
    ctx.beginPath();ctx.moveTo(14,-3.4);ctx.lineTo(42,-1.6);ctx.lineTo(52,0);ctx.lineTo(42,1.6);ctx.lineTo(14,3.4);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#ffffff';ctx.lineWidth=1.2;ctx.globalAlpha*=.85;ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(50,0);ctx.stroke();
    if(active&&powered>.02){ctx.strokeStyle=pal.accent;ctx.lineWidth=2.4;ctx.globalAlpha*=.55+.4*powered;ctx.beginPath();ctx.arc(0,0,50,-.4,.4);ctx.stroke()}
    ctx.restore();
  }
  // Bright crescent, aligned with the active dagger's real sweep.
  if(anim&&ap<.9){
    let s=anim.side,pal=razorPalette(s),k=Math.sin(clamp(ap,0,1)*Math.PI);
    ctx.save();ctx.rotate(wAim);ctx.globalCompositeOperation='lighter';ctx.shadowBlur=24;ctx.shadowColor=pal.glow;
    ctx.strokeStyle=pal.accent;ctx.lineWidth=4;ctx.globalAlpha=.5*k;
    ctx.beginPath();ctx.arc(0,0,R+44,s*1.35,-s*.85,s>0);ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function drawMonoRazorsFx(){
  if(state!=='playing')return;
  let sk=currentSkin(),t=elapsed,shadow=razorShadowActive(),palL=razorPalette(-1),palR=razorPalette(1);
  if(razorDash&&razorDash.target&&razorDash.target.hp>0){
    let T=razorDash.target,span=razorDash.chain?RAZOR_RETRIGGER:RAZOR_WINDUP,p=clamp(1-razorDash.t/span,0,1);
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let s=-1;s<=1;s+=2){
      let pal=razorPalette(s);
      ctx.shadowBlur=18;ctx.shadowColor=pal.glow;ctx.strokeStyle=pal.color;ctx.lineWidth=2.6;
      ctx.globalAlpha=.4+.4*Math.sin(t*30+s);
      ctx.beginPath();ctx.arc(T.x,T.y,T.r+13+(s<0?0:8)-(T.r+18)*p*.3,s*1.7,s*1.7+TAU*.58,s>0);ctx.stroke();
    }
    ctx.globalAlpha=.35;ctx.strokeStyle=palL.color;ctx.lineWidth=2;ctx.setLineDash([8,8]);
    ctx.beginPath();ctx.moveTo(blue.x,blue.y);ctx.lineTo(T.x,T.y);ctx.stroke();
    if(shadow){ctx.strokeStyle=palR.color;ctx.beginPath();ctx.moveTo(blue.x,blue.y);ctx.lineTo(T.x,T.y);ctx.stroke()}
    ctx.setLineDash([]);
    ctx.globalAlpha=.7;ctx.strokeStyle=shadow?palR.accent:sk.accent;
    ctx.beginPath();ctx.moveTo(T.x-6,T.y);ctx.lineTo(T.x+6,T.y);ctx.moveTo(T.x,T.y-6);ctx.lineTo(T.x,T.y+6);ctx.stroke();
    ctx.restore();
  }
  if(razorCut&&razorCut.target&&razorCut.target.hp>0){
    let T=razorCut.target,pulse=.5+.5*Math.sin(t*18);
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let s=-1;s<=1;s+=2){
      let pal=razorPalette(s);
      ctx.shadowBlur=20;ctx.shadowColor=pal.glow;ctx.strokeStyle=pal.color;ctx.lineWidth=2.2;
      ctx.globalAlpha=.3+.3*pulse;
      ctx.beginPath();ctx.arc(T.x,T.y,T.r+10+pulse*4+(s<0?0:8),0,TAU);ctx.stroke();
    }
    ctx.globalAlpha=.22;ctx.setLineDash([5,9]);ctx.strokeStyle=shadow?palR.accent:sk.accent;
    ctx.beginPath();ctx.arc(T.x,T.y,T.r+22,t*2,t*2+TAU*.7);ctx.stroke();ctx.setLineDash([]);
    ctx.restore();
  }
}

/* Hooks: primary, skill, parry passive, update, drawing, selection preview */
{const _fpR=firePrimary;firePrimary=function(){if(state==='playing'&&equippedWeapon==='razor'){razorPrimary();return}return _fpR.apply(this,arguments)}}
{const _skR=useSkill;useSkill=function(){if(state==='playing'&&equippedWeapon==='razor'){razorSkill();return}return _skR.apply(this,arguments)}}
{const _dpR=doParry;doParry=function(x,y,foe){
  _dpR.apply(this,arguments);
  if(equippedWeapon==='razor'&&razorParryCd<=0){
    razorParryCd=3;
    kInv=Math.max(kInv,1);
    let sk=razorSkin();
    ring(blue.x,blue.y,sk.accent,86,skinRingStyle());
    burst(blue.x,blue.y,sk.color,14,5,skinShape());
    texts.push({x:blue.x,y:blue.y-56,text:'MONO PARRY - I-FRAME',color:sk.accent,life:1});
    toast('MONO PARRY - 1s I-FRAME');
  }
}}
{const _upR=update;update=function(dt){_upR(dt);razorUpdate(dt)}}
{const _dweR=drawWeaponEffects;drawWeaponEffects=function(){_dweR();drawMonoRazorsFx()}}


/* ===== clean weapon descriptions ===== */
(function(){
 const CLEAN={
  basic:{n:'None',p:'Dash into enemies to damage them.',s:'No weapon skill. Phase Dash is always available.'},
  saber:{n:'Impulsing Slash',p:'Slash in front of you for 20 damage.',s:'A stronger slash that stuns on hit.'},
  hammer:{n:'Rampaging Smash',p:'Slam nearby enemies. Hold J up to 2.5s to charge a heavier slam.',s:'Wide AOE, 30 damage, 3s stun.'},
  laser:{n:'Laser Beam',p:'A quick shot that deals 7 damage.',s:'10 damage per second for 4s.'},
  trap:{n:'Homing Trap',p:'Place a trap that explodes for 20 AOE damage. Max 5 traps.',s:'Traps chase one enemy for 10s.'},
  disc:{n:'Scattering Discs',p:'Throw a disc that pierces once and returns. 10 damage per hit.',s:'3 discs for 5s, 10 damage per hit.'},
  razor:{n:'Flashy Cut',p:'Two swings, 10 damage each. Reflects shots and parries well.',s:'Stun a target for 5s, then slash through it.'}
 };
 for(const id in CLEAN){const w=weaponData[id];if(w){w.cleanName=CLEAN[id].n;w.cleanP=CLEAN[id].p;w.cleanS=CLEAN[id].s}}
})();

/* ===== QUEST SYSTEM ===== */
const QUEST_KEY='neonOrbitQuests';
const QUEST_DAILY=[
 {id:'dq_kill',name:'Warm Up',desc:'Defeat 15 enemies',stat:'kills',target:15,reward:80,icon:'&#10022;'},
 {id:'dq_dmg',name:'Heavy Hitter',desc:'Deal 750 damage',stat:'damage',target:750,reward:100,icon:'&#9889;'},
 {id:'dq_stage',name:'Field Duty',desc:'Clear 2 stages',stat:'stages',target:2,reward:120,icon:'&#9873;'},
 {id:'dq_coin',name:'Payday',desc:'Earn 100 coins in battle',stat:'coins',target:100,reward:90,icon:'&#9670;'}
];
const QUEST_ACH=[
 {id:'aq_stage1',name:'First Contact',desc:'Clear Stage 1',stat:'stageBest',target:1,reward:100,icon:'&#9873;'},
 {id:'aq_boss',name:'Boss Breaker',desc:'Clear Stage 10',stat:'stageBest',target:10,reward:350,icon:'&#9760;'},
 {id:'aq_kill25',name:'First Squad',desc:'Defeat 25 enemies',stat:'kills',target:25,reward:120,icon:'&#10022;'},
 {id:'aq_kill100',name:'Exterminator',desc:'Defeat 100 enemies',stat:'kills',target:100,reward:250,icon:'&#10022;'},
 {id:'aq_kill500',name:'Annihilator',desc:'Defeat 500 enemies',stat:'kills',target:500,reward:600,icon:'&#9760;'},
 {id:'aq_dmg2500',name:'Damage Dealer',desc:'Deal 2,500 damage',stat:'damage',target:2500,reward:140,icon:'&#9889;'},
 {id:'aq_dmg10k',name:'Overclocked',desc:'Deal 10,000 damage',stat:'damage',target:10000,reward:300,icon:'&#9889;'},
 {id:'aq_coins1k',name:'War Chest',desc:'Earn 1,000 coins in battle',stat:'coins',target:1000,reward:200,icon:'&#9670;'},
 {id:'aq_weap4',name:'Arsenal',desc:'Own 4 weapons',stat:'weapons',target:4,reward:200,icon:'&#9876;'},
 {id:'aq_weap8',name:'Fully Loaded',desc:'Own 8 weapons',stat:'weapons',target:8,reward:350,icon:'&#9876;'},
 {id:'aq_skin6',name:'Collector',desc:'Own 6 skins',stat:'skins',target:6,reward:250,icon:'&#9670;'},
 {id:'aq_wave10',name:'Wave Rider',desc:'Reach Infinite wave 10',stat:'waveBest',target:10,reward:400,icon:'&#8734;'},
 {id:'aq_stage20',name:'Campaign Veteran',desc:'Clear Stage 20',stat:'stageBest',target:20,reward:500,icon:'&#9873;'},
 {id:'aq_stage30',name:'Rift Savior',desc:'Clear Stage 30',stat:'stageBest',target:30,reward:800,icon:'&#9760;'},
 {id:'aq_kill1000',name:'Obliterator',desc:'Defeat 1,000 enemies',stat:'kills',target:1000,reward:900,icon:'&#10022;'},
 {id:'aq_wave25',name:'Endless Survivor',desc:'Reach Infinite wave 25',stat:'waveBest',target:25,reward:600,icon:'&#8734;'},
 {id:'aq_wave50',name:'Infinite Vanguard',desc:'Reach Infinite wave 50',stat:'waveBest',target:50,reward:1000,icon:'&#8734;'},
 {id:'aq_wave100',name:'Eternal Orbit',desc:'Reach Infinite wave 100',stat:'waveBest',target:100,reward:2000,icon:'&#8734;'},
 {id:'aq_wave200',name:'Singularity',desc:'Reach Infinite wave 200',stat:'waveBest',target:200,reward:4000,icon:'&#8734;'},
 {id:'aq_lion_sin',name:'The Lion Sin',desc:'Obtain The Pride and the Sun Axe',stat:'prideSunAxe',target:1,reward:2000,icon:'&#9733;'},
 {id:'aq_s_rank_hunter',name:'S-Rank Hunter',desc:'Obtain the Shadow Monarch and Shadow Daggers',stat:'shadowDaggers',target:1,reward:2000,icon:'&#9733;'}
];
function questDay(){let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function questDefault(){
 let stageBest=ch1Clear?10:Math.max(0,unlockedStage-1);
 return {day:questDay(),daily:{kills:0,damage:0,stages:0,coins:0,claimed:[]},life:{kills:0,damage:0,coins:0,stageBest:stageBest,waveBest:0,claimed:[]}};
}
let questData=(function(){
 let d=null;
 try{d=JSON.parse(localStorage.getItem(QUEST_KEY)||'null')}catch(e){d=null}
 if(!d||!d.daily||!d.life)d=questDefault();
 if(!d.daily.claimed)d.daily.claimed=[];
 if(!d.life.claimed)d.life.claimed=[];
 try{
  let b=JSON.parse(localStorage.getItem('neonOrbitQuestClaims')||'null');
  if(b&&b.ach)d.life.claimed=[...new Set([...d.life.claimed,...b.ach])];
  if(b&&b.daily&&b.daily.day===d.day&&b.daily.ids)d.daily.claimed=[...new Set([...d.daily.claimed,...b.daily.ids])];
 }catch(e){}
 return d;
})();
let questSaveT=0;
function saveQuests(){
 try{
  let prev=null;
  try{prev=JSON.parse(localStorage.getItem(QUEST_KEY)||'null')}catch(e){prev=null}
  if(prev&&prev.daily&&prev.life){
   let pd=prev.daily.claimed||[],pl=prev.life.claimed||[];
   questData.daily.claimed=[...new Set([...questData.daily.claimed,...pd])];
   questData.life.claimed=[...new Set([...questData.life.claimed,...pl])];
   if(prev.day===questData.day){
    for(const k of ['kills','damage','stages','coins'])questData.daily[k]=Math.max(questData.daily[k]||0,prev.daily[k]||0);
   }
   for(const k of ['kills','damage','coins','stageBest','waveBest'])questData.life[k]=Math.max(questData.life[k]||0,prev.life[k]||0);
  }
  localStorage.setItem(QUEST_KEY,JSON.stringify(questData));
  localStorage.setItem('neonOrbitQuestClaims',JSON.stringify({daily:{day:questData.day,ids:questData.daily.claimed},ach:questData.life.claimed}));
 }catch(e){}
}
function saveQuestsSoon(){let now=Date.now();if(now-questSaveT>1400){questSaveT=now;saveQuests()}}
function questRoll(){let today=questDay();if(questData.day!==today){questData.day=today;questData.daily={kills:0,damage:0,stages:0,coins:0,claimed:[]};saveQuests()}}
function questEvent(type,amount){
 questRoll();
 if(type==='kill'){questData.daily.kills+=amount;questData.life.kills+=amount}
 else if(type==='damage'){questData.daily.damage+=amount;questData.life.damage+=amount}
 else if(type==='coins'){questData.daily.coins+=amount;questData.life.coins+=amount}
 else if(type==='stage'){questData.daily.stages+=1;if(amount>questData.life.stageBest)questData.life.stageBest=amount}
 else if(type==='wave'){if(amount>questData.life.waveBest)questData.life.waveBest=amount}
 if(type==='damage')saveQuestsSoon();else{saveQuests();updateQuestBadges()}
}
function questReady(q,cat){let claimed=cat==='daily'?questData.daily.claimed.includes(q.id):questData.life.claimed.includes(q.id);return !claimed&&questVal(q,cat)>=q.target}
function questAnyReady(cat){
 if(cat==='daily')return QUEST_DAILY.some(q=>questReady(q,'daily'));
 return QUEST_ACH.some(q=>questReady(q,'ach'));
}
function updateQuestBadges(){
 questRoll();
 $('questsBtn').classList.toggle('qhas',questAnyReady('daily')||questAnyReady('ach'));
 $('qtabDaily').classList.toggle('qhas',questAnyReady('daily'));
 $('qtabAch').classList.toggle('qhas',questAnyReady('ach'));
}
function questVal(q,cat){
 if(q.stat==='weapons')return ownedWeapons.length;
 if(q.stat==='skins')return ownedSkins.length;
 if(q.stat==='prideSunAxe')return ownedSkins.includes('pride')&&ownedWeapons.includes('sunaxe')?1:0;
 if(q.stat==='shadowDaggers')return ownedSkins.includes('shadow')&&ownedWeapons.includes('razor')&&razorVariant==='shadow'?1:0;
 let src=cat==='daily'?questData.daily:questData.life;
 return Math.max(0,Math.floor(src[q.stat]||0));
}
function questClaim(cat,id){
 questRoll();
 let list=cat==='daily'?QUEST_DAILY:QUEST_ACH,q=list.find(x=>x.id===id);
 if(!q)return;
 let src=cat==='daily'?questData.daily:questData.life;
 if(src.claimed.includes(id))return;
 if(questVal(q,cat)<q.target){toast('QUEST NOT COMPLETE');return}
 src.claimed.push(id);coins+=q.reward;saveEconomy();saveQuests();renderQuests();toast('QUEST CLAIMED - +'+q.reward+' COINS');sfx('coin');
}
let questTab='daily';
function questResetText(){let now=new Date(),end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1),s=Math.max(0,Math.floor((end-now)/1000)),h=Math.floor(s/3600),m=Math.floor((s%3600)/60);return 'RESETS IN '+h+'h '+m+'m'}
function questRowHtml(q,cat){
 let cur=questVal(q,cat),claimed=cat==='daily'?questData.daily.claimed.includes(q.id):questData.life.claimed.includes(q.id),done=cur>=q.target,pct=Math.min(100,Math.round(cur/q.target*100));
 let btn=claimed?'<button class="qclaim" disabled>CLAIMED</button>':done?'<button class="qclaim" data-cat="'+cat+'" data-claim="'+q.id+'">CLAIM +'+q.reward+'</button>':'<button class="qclaim" disabled>IN PROGRESS</button>';
 return '<div class="questrow'+(done?' done':'')+(claimed?' claimed':'')+'"><div class="qicon">'+q.icon+(done&&!claimed?'<i class="qrowdot">!</i>':'')+'</div><div class="qbody"><div class="qhead"><b>'+q.name.toUpperCase()+'</b><span class="qreward">+'+q.reward+' &#9670;</span></div><div class="qdesc">'+q.desc+'</div><div class="qbar"><i style="width:'+pct+'%"></i></div><div class="qfoot"><span>'+Math.min(cur,q.target)+' / '+q.target+'</span>'+btn+'</div></div></div>';
}
function renderQuests(){
 questRoll();
 $('qtabDaily').className='chaptertab'+(questTab==='daily'?' on':'');
 $('qtabSkin').className='chaptertab'+(questTab==='skin'?' on':'');
 $('qtabAch').className='chaptertab'+(questTab==='ach'?' on':'');
 let list=$('questList');
 if(questTab==='skin'){
  $('questTimer').textContent='CORE TRIALS';
  list.className='questlist skinmode';
  list.innerHTML='<div class="skinq"><div class="sq-core">&#9670;</div><div class="sq-eyebrow">/// CORE TRIALS</div><div class="sq-title">TRIALS</div><div class="sq-sub">CHALLENGE STAGES AND LONG QUESTS</div><div class="sq-chip">FORGING SOON</div><div class="sq-nodes"><div class="sq-node"><span>01</span><b>???</b></div><div class="sq-node"><span>02</span><b>???</b></div><div class="sq-node"><span>03</span><b>???</b></div></div><div class="sq-note">Complete Challenges and Finish Trials To Earn Exclusive Skins And Weapons</div><div class="sq-bar"><i></i></div></div>';
  return;
 }
 list.className='questlist';
 if(questTab==='daily'){
  $('questTimer').textContent=questResetText();
  list.innerHTML=QUEST_DAILY.map(q=>questRowHtml(q,'daily')).join('');
 }else{
  $('questTimer').textContent='LIFETIME PROGRESS - CLAIM EACH MILESTONE ONCE';
  list.innerHTML=QUEST_ACH.map(q=>questRowHtml(q,'ach')).join('');
 }
 updateQuestBadges();
 list.querySelectorAll('[data-claim]').forEach(function(b){b.onclick=function(){questClaim(b.getAttribute('data-cat'),b.getAttribute('data-claim'))}});
}
function openQuests(){questTab='daily';renderQuests();show('quests')}
$('questsBtn').onclick=function(){initAudio();setMusic('menu');openQuests()};
$('questsBack').onclick=menu;
$('qtabDaily').onclick=function(){questTab='daily';renderQuests()};
$('qtabSkin').onclick=function(){questTab='skin';renderQuests()};
$('qtabAch').onclick=function(){questTab='ach';renderQuests()};
{const _qsShow=show;show=function(id){_qsShow(id);if(id==='menu')updateQuestBadges()}}
questRoll();updateQuestBadges();

/* ===== durable purchase + quest saves ===== */
const BUY_KEY='neonOrbitPurchases';
function purchaseSnapshot(){return {weapons:ownedWeapons.slice(),skins:ownedSkins.slice(),equippedWeapon:equippedWeapon,equippedSkin:equippedSkin,coins:coins}}
try{
 let b=JSON.parse(localStorage.getItem(BUY_KEY)||'null');
 if(b){
  if(b.weapons)ownedWeapons=[...new Set([...ownedWeapons,...b.weapons.filter(function(id){if(id==='razor')return razorUnlocked();return weaponData[id]||id==='katana'})])];
  if(b.skins)ownedSkins=[...new Set([...ownedSkins,...b.skins.filter(function(id){return skinData[id]})])];
  if(b.coins!=null)coins=Math.max(coins,Number(b.coins)||0);
  if(!ownedWeapons.includes(equippedWeapon)&&equippedWeapon!=='katana')equippedWeapon='basic';
 }
}catch(e){}
function savePurchases(){try{localStorage.setItem(BUY_KEY,JSON.stringify(purchaseSnapshot()))}catch(e){}}
const _saveEcoBak=saveEconomy;saveEconomy=function(){_saveEcoBak();savePurchases()};
const _saveSkinsBak=saveSkins;saveSkins=function(){_saveSkinsBak();savePurchases()};
savePurchases();
function flushSaves(){
 if(!localStorage.getItem('neonOrbitQuests')&&!localStorage.getItem('neonOrbitPurchases')&&!localStorage.getItem('neonOrbitCoins'))return;
 try{saveQuests();savePurchases()}catch(e){}
}
window.addEventListener('pagehide',flushSaves);
window.addEventListener('beforeunload',flushSaves);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')flushSaves()});

/* ===== max audio on every launch ===== */
musicVolume=100;sfxVolume=100;
try{localStorage.setItem('neonOrbitMusicVolume','100');localStorage.setItem('neonOrbitSfxVolume','100')}catch(e){}
if($('musicVolume'))$('musicVolume').value='100';
if($('sfxVolume'))$('sfxVolume').value='100';
initAudio();applyMusicSettings();applySfxSettings();


/* ===== TRIAL 1 · THE PRIDEFUL SUN  +  THE PRIDE (Exclusive skin) ===== */
const TRIAL_STAGE=101,TRIAL2_STAGE=102,TRIAL3_STAGE=103,PRIDE_HALO=175;
let trialPrevSkin=null,trialPrevWeapon=null,prideTick=0,prideSpark=0,prideSunCd=0,prideReviveDone=false,prideReviveReady=true,prideInvuln=0,prideCut=null;
const TRIAL2_WAVES=[
  [{type:'swordman',n:3},{type:'gunner',n:3}],
  [{type:'sniper',n:2},{type:'minibrute',n:3}],
  [{type:'minibrute',n:5}],
  [{type:'minibrute',n:1,boss:true},{type:'detonator',n:3}],
  [{type:'master',n:1},{type:'gunner',n:3}],
];
const TRIAL3_WAVES=[
  [{type:'demon',n:2}],
  [{type:'lowerdemon',n:2}],
  [{type:'frozenlotus',n:1}],
];
let trial2Wave=1,trial3Wave=1,trial2Intermission=0,trial2CardPending=false,trial2Cards=[],trial2CardTimer=0;

function grantPride(){
 if(!ownedSkins.includes('pride'))ownedSkins.push('pride');
 if(!newSkins.includes('pride'))newSkins.push('pride');
 skinBadgeSeen=false;saveNewSkins();saveSkins();
 localStorage.setItem('neonOrbitClr101','1');
}
function grantShadow(){
 if(!ownedSkins.includes('shadow'))ownedSkins.push('shadow');
 if(!newSkins.includes('shadow'))newSkins.push('shadow');
 skinBadgeSeen=false;saveNewSkins();saveSkins();
 localStorage.setItem('neonOrbitClr102','1');
}
function grantInsectHashira(){
 if(!ownedSkins.includes('insecthashira'))ownedSkins.push('insecthashira');
 if(!newSkins.includes('insecthashira'))newSkins.push('insecthashira');
 skinBadgeSeen=false;saveNewSkins();saveSkins();
 localStorage.setItem('neonOrbitClr103','1');
}
const TRIAL_COST=1000,TRIAL2_COST=1500,TRIAL3_COST=1000;
function isTrialStage(s=stage){return s===TRIAL_STAGE||s===TRIAL2_STAGE||s===TRIAL3_STAGE}
function isWaveTrial(s=stage){return s===TRIAL2_STAGE||s===TRIAL3_STAGE}
function trialWaves(s=stage){return s===TRIAL3_STAGE?TRIAL3_WAVES:TRIAL2_WAVES}
function trialWave(s=stage){return s===TRIAL3_STAGE?(trial3Wave||1):(trial2Wave||1)}
function setTrialWave(s,v){if(s===TRIAL3_STAGE)trial3Wave=v; else trial2Wave=v}
function startTrial(){
 if(!ownedWeapons.includes('hammer')){toast('TRIAL LOCKED · NEED PULSE BREAKER');return}
 if(coins<TRIAL_COST){toast('NEED '+TRIAL_COST+' COINS TO ENTER');return}
 if(trialPrevSkin===null){trialPrevSkin=equippedSkin;trialPrevWeapon=equippedWeapon}
 coins-=TRIAL_COST;saveEconomy();
 equippedSkin='solar';
 equippedWeapon='hammer';
 gameMode='campaign';stage=TRIAL_STAGE;
 start();
}
function startTrial2(){
 if(!ownedWeapons.includes('razor')){toast('TRIAL LOCKED · NEED MONO RAZORS');return}
 if(coins<TRIAL2_COST){toast('NEED '+TRIAL2_COST+' COINS TO ENTER');return}
 if(trialPrevSkin===null){trialPrevSkin=equippedSkin;trialPrevWeapon=equippedWeapon}
 coins-=TRIAL2_COST;saveEconomy();
 equippedSkin='plasma';
 equippedWeapon='razor';
 trial2Wave=1;trial2Intermission=0;
 gameMode='campaign';stage=TRIAL2_STAGE;
 start();
}
function startTrial3(){
 if(coins<TRIAL3_COST){toast('NEED '+TRIAL3_COST+' COINS TO ENTER');return}
 if(trialPrevSkin===null){trialPrevSkin=equippedSkin;trialPrevWeapon=equippedWeapon}
 coins-=TRIAL3_COST;saveEconomy();
 equippedSkin=!['thunder','frost','blossom','insecthashira'].includes(equippedSkin)?'default':equippedSkin;
 if(equippedSkin==='insecthashira'&&!ownedWeapons.includes('insectkatana'))equippedSkin='default';
 equippedWeapon='katana'; saveSkins();
 trial3Wave=1;trial2Intermission=0; trial2CardPending=false; trial2Cards=[]; trial2CardTimer=0; if(typeof hideTrial2Cards==='function')hideTrial2Cards();
 gameMode='campaign';stage=TRIAL3_STAGE;
 start();
}
// leaving an unfinished trial (defeat, quitting to menu) counts as a failure: no retries
function endTrial(){
 if(trialPrevSkin===null)return;
 equippedSkin=trialPrevSkin;equippedWeapon=trialPrevWeapon||'basic';
 trialPrevSkin=null;trialPrevWeapon=null;
 saveEconomy();
}
{const _showT=show;show=function(id){if(['menu','playmode','stages','result','skins','skinsel','weapons'].includes(id))endTrial();_showT(id);if(id==='result')$('againBtn').style.display=isTrialStage()?'none':''}}


/* --- trial cards live in TRIALS tab --- */
{const _rqT=renderQuests;renderQuests=function(){
 _rqT();
 if(questTab!=='skin')return;
  let list=$('questList'),hasHammer=ownedWeapons.includes('hammer'),cleared=localStorage.getItem('neonOrbitClr101')==='1',canPay=coins>=TRIAL_COST;
  let hasRazor=ownedWeapons.includes('razor'),cleared2=localStorage.getItem('neonOrbitClr102')==='1',canPay2=coins>=TRIAL2_COST;
  let cleared3=localStorage.getItem('neonOrbitClr103')==='1',canPay3=coins>=TRIAL3_COST;
  $('questTimer').textContent='CORE TRIALS';
  list.className='questlist';
  list.style.overflowY='auto';list.style.gap='12px';
  let note=!hasHammer?'NEED PULSE BREAKER TO ENTER':cleared?'THE PRIDEFUL SUN HAS BEEN CONQUERED':'THE PRIDEFUL SUN - 2x MINI-BOSS - +100 COINS';
  let chip=cleared?'CLEARED':'REWARD - THE PRIDE (EXCLUSIVE)';
  let can=hasHammer&&canPay;
  let btnLabel=!hasHammer?'NEEDS PULSE BREAKER':!canPay?'NEED '+TRIAL_COST+' COINS':'ENTER - '+TRIAL_COST+' COINS';
  let t1='<div class="skinq"><div class="sq-core">&#9728;</div><div class="sq-eyebrow">/// CORE TRIALS - TRIAL 1</div><div class="sq-title">THE PRIDEFUL SUN</div><div class="sq-sub">2x MINI-BOSS BRUTE - +100 COINS</div><div class="sq-chip">'+chip+'</div><div class="sq-note">'+note+'</div><button class="btn" id="trialStartBtn" style="margin-top:10px;max-width:280px"'+(can?'':' disabled')+'>'+btnLabel+'</button></div>';
  let note2=!hasRazor?'LOCKED - NEED MONO RAZORS TO ENTER':cleared2?'CLEARED - THE SHADOW SHOWDOWN HAS BEEN CONQUERED':'5 WAVES - BUFFED ENEMIES - NO RETRIES';
  let chip2=cleared2?'CLEARED':'REWARD - SHADOW MONARCH (EXCLUSIVE)';
  let can2=hasRazor&&canPay2;
  let btn2=!hasRazor?'NEEDS MONO RAZORS':!canPay2?'NEED '+TRIAL2_COST+' COINS':'ENTER - '+TRIAL2_COST+' COINS';
  let t2='<div class="skinq" style="filter:saturate(.9)"><div class="sq-core" style="background:radial-gradient(circle at 35% 30%,#d7d0ff,#7b63ff 30%,#3b2a86 62%,#120a24 100%);box-shadow:0 0 32px #7b63ff99,0 0 70px #3b2a8644">&#9789;</div><div class="sq-eyebrow">/// CORE TRIALS - TRIAL 2</div><div class="sq-title" style="background:linear-gradient(90deg,#d7d0ff,#9f8cff,#54e5ff,#d7d0ff);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent">THE SHADOW SHOWDOWN</div><div class="sq-sub">5 WAVES - WAVE REWARDS - +150 COINS</div><div class="sq-chip">'+chip2+'</div><div class="sq-note">'+note2+'</div><button class="btn" id="trial2StartBtn" style="margin-top:10px;max-width:280px"'+(can2?'':' disabled')+'>'+btn2+'</button></div>';
  let note3=cleared3?'CLEARED - THE WISTERIA FROST TRIAL HAS BEEN CONQUERED':'3 WAVES - KATANA LOCKED - THUNDERSTRIKE / FROSTBITE / BLOSSOM VALE SKINS ALLOWED - INSECT HASHIRA + INSECT KATANA AWAKENS THE ICE DEMON: 1800 HP, 2X SPEED + DAMAGE BELOW 60%, POISON IMMUNE, FLESH MUTATION EVERY 10s - NO RETRIES';
  let chip3=cleared3?'CLEARED':'REWARD - INSECT HASHIRA (EXCLUSIVE)';
  let can3=canPay3;
  let btn3=!canPay3?'NEED '+TRIAL3_COST+' COINS':'ENTER - '+TRIAL3_COST+' COINS';
  let t3='<div class="skinq" style="filter:saturate(1)"><div class="sq-core" style="background:radial-gradient(circle at 35% 30%,#f4eaff,#c084fc 28%,#67d8ff 62%,#1a1030 100%);box-shadow:0 0 32px #c084fc99,0 0 70px #67d8ff44">&#10022;</div><div class="sq-eyebrow">/// CORE TRIALS - TRIAL 3</div><div class="sq-title" style="background:linear-gradient(90deg,#e9d5ff,#c084fc,#9be7ff,#67d8ff,#e9d5ff);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent">WISTERIA FROST TRIAL</div><div class="sq-sub">3 WAVES - INSECT + ICE/FROST - +200 COINS</div><div class="sq-chip">'+chip3+'</div><div class="sq-note">'+note3+'</div><button class="btn" id="trial3StartBtn" style="margin-top:10px;max-width:280px"'+(can3?'':' disabled')+'>'+btn3+'</button></div>';
  list.innerHTML=t1+t2+t3;
  let tb=$('trialStartBtn');if(tb)tb.onclick=function(){startTrial();renderQuests()};
  let tb2=$('trial2StartBtn');if(tb2)tb2.onclick=function(){startTrial2();renderQuests()};
  let tb3=$('trial3StartBtn');if(tb3)tb3.onclick=function(){startTrial3();renderQuests()};
}}

/* --- abilities & passive --- */
// The Pride no longer has an active power: the Noon Decree was removed and Q is retired for this skin.
{const _powP=useSkinAbility;useSkinAbility=function(){
 if(equippedSkin==='pride')return;
 return _powP();
}}

const SUN_DOWN_DMG=200;
function prideUpdate(dt){
 if(masterIntroActive())return;
 for(let e of enemies){if(e.sunSlow>0)e.sunSlow=Math.max(0,e.sunSlow-dt)}
 if(equippedSkin!=='pride'||state!=='playing')return;
 if(prideInvuln>0)prideInvuln-=dt;
 if(prideSunCd>0)prideSunCd-=dt;
 prideTick-=dt;
 for(let e of enemies){
  if(e.hp<=0)continue;
  let dx=blue.x-e.x,dy=blue.y-e.y,d=Math.hypot(dx,dy)||1;
  if(d<=PRIDE_HALO+e.r){
   let pull=Math.min(d-(blue.r+e.r)*.6,38*dt);
   if(pull>0){e.x=clamp(e.x+dx/d*pull,40,W-40);e.y=clamp(e.y+dy/d*pull,40,H-40)}
  }
  if(d<=blue.r+e.r+10&&prideSunCd<=0){
   prideSunCd=8;e.sunSlow=3;e.attack=null;
   kbs.push({t:e,vx:-dx/d*46,vy:-dy/d*46});
   if(!burning.find(b=>b.target===e))burning.push({target:e,life:5,tick:0});
   texts.push({x:e.x,y:e.y-36,text:'SUN TOUCH',color:'#ffd36e',life:.8});
   ring(e.x,e.y,'#ffb000',60,'solar');
   burst(e.x,e.y,'#ffd36e',18,9,'flare');
   shake=Math.max(shake,10);
  }
 }
 if(prideTick<=0){
  prideTick=1;
  for(let e of enemies){if(e.hp>0&&Math.hypot(e.x-blue.x,e.y-blue.y)<=PRIDE_HALO+e.r)damage(e,5,e.x,e.y,'AURA','#ffe58a')}
 }
 prideSpark-=dt;
 if(prideSpark<=0){
  prideSpark=.07;
  let a=Math.random()*TAU,rr=blue.r+4;
  particles.push({x:blue.x+Math.cos(a)*rr,y:blue.y+Math.sin(a)*rr,vx:Math.cos(a)*1.6,vy:Math.sin(a)*1.6-.3,life:.7,max:.7,size:1.8+Math.random()*2,color:Math.random()<.5?'#fff3b0':'#ffb000',shape:'spark'});
 }
}
// Who Decided That?: once per stage, lethal damage is cancelled and the Sun Down cinematic plays.
const PRIDE_CUT_LIFT=3.0,PRIDE_CUT_SUN=6.3,PRIDE_CUT_FALL=7.35,PRIDE_CUT_IMPACT=8.25,PRIDE_CUT_END=9.9;
function prideCutStart(){
 prideCut={t:0,hit:false,oy:blue.y,bursts:0};
 blue.vx=0;blue.vy=0;blue.dash=0;
 for(let e of enemies){if(e.hp>0){e.attack=null;e.vx=0;e.vy=0}}
 prideInvuln=PRIDE_CUT_END+5;
 $('hud').style.display='none';
 sfx('skill');sfx('prideOpen');shake=Math.max(shake,12);
 ring(blue.x,blue.y,'#fff3b0',70,'solar');
}
function prideCutImpact(){
 prideCut.hit=true;
 shake=Math.max(shake,38);boomSound(true);sfx('sunImpact');
 for(let e of [...enemies]){
  if(e.hp<=0)continue;
  damage(e,SUN_DOWN_DMG,e.x,e.y,'SUN DOWN','#fff3b0');
  if(e.hp>0&&!burning.find(b=>b.target===e))burning.push({target:e,life:10,tick:0});
 }
 for(let k=0;k<6;k++)ring(blue.x,blue.y,['#fff3b0','#ffb000','#ffffff'][k%3],80+k*110,'solar');
 burst(blue.x,blue.y,'#fff3b0',60,16,'flare');
 burst(blue.x,blue.y,'#ffffff',34,11,'spark');
}
function prideCutFinish(){
 if(!prideCut)return;
 let pending=prideCut.pendingResult;
 blue.hp=Math.round(blue.max*.3);
 blue.y=prideCut.oy;
 blue.vx=0;blue.vy=0;
 // Sun Down aftermath: hurl every survivor away from the player
 for(let e of enemies){
  if(e.hp<=0)continue;
  let dx=e.x-blue.x,dy=e.y-blue.y,d=Math.hypot(dx,dy)||1;
  kbs.push({t:e,vx:dx/d*42,vy:dy/d*42});
  e.vx=0;e.vy=0;e.attack=null;e.shock=Math.max(e.shock||0,1);e.sunSlow=Math.max(e.sunSlow||0,4);
  ring(e.x,e.y,'#ffd36e',90,'solar');burst(e.x,e.y,'#fff3b0',16,9,'flare');
  texts.push({x:e.x,y:e.y-40,text:'REPELLED',color:'#ffd36e',life:.9});
 }
 shake=Math.max(shake,22);
 prideReviveDone=true;prideInvuln=5;
 prideCut=null;
 updateHud();
 if(pending)show('result');else{$('hud').style.display='block';toast('WHO DECIDED THAT? · REVIVED')}
}
function prideCutUpdate(dt){
 if(!prideCut)return;
 let P=prideCut;
 P.t+=dt;
 let up=clamp((P.t-.15)/(PRIDE_CUT_LIFT-.15),0,1);
 let down=P.t<PRIDE_CUT_IMPACT?0:clamp((P.t-PRIDE_CUT_IMPACT)/.85,0,1);
 blue.y=Math.max(90,P.oy-130*up*(1-down));
 // sound cues locked to the visuals
 if(P.t>=.72&&!P.sWho){P.sWho=1;sfx('prideWho')}
 if(P.t>=3.2&&!P.sDecide){P.sDecide=1;sfx('prideDecide')}
 if(P.t>=PRIDE_CUT_SUN&&!P.sSummon){P.sSummon=1;sfx('prideSummon')}
 if(P.t>=PRIDE_CUT_FALL&&!P.sFall){P.sFall=1;sfx('prideFall')}
 if(P.t>=PRIDE_CUT_IMPACT)while(P.bursts<5&&P.t>=PRIDE_CUT_IMPACT+.13+P.bursts*.13){P.bursts++;sfx('sunBurst')}
 if(!P.hit&&P.t>=PRIDE_CUT_IMPACT)prideCutImpact();
 if(P.t>=PRIDE_CUT_END)prideCutFinish();
}
function prideSkipCut(){
 if(!prideCut)return;
 if(!prideCut.hit)prideCutImpact();
 prideCutFinish();
}
window.__prideSkipCut=prideSkipCut;
{const _showP=show;show=function(id){if(id==='result'&&prideCut){prideCut.pendingResult=true;return}_showP(id)}}
{const _dmgR=damage;damage=function(t,a,x,y,l,c){
 if(t===blue&&state==='playing'&&(prideInvuln>0||prideCut))return;
 if(t===blue&&state==='playing'&&equippedSkin==='pride'&&prideReviveReady&&blue.hp>0&&blue.hp-a<=0){
  prideReviveReady=false;prideCutStart();return;
 }
 return _dmgR(t,a+(prideReviveDone&&t.isEnemy?10:0),x,y,l,c);
}}
{const _stP=start;start=function(){prideReviveReady=true;prideInvuln=0;prideReviveDone=false;prideCut=null;prideSunCd=0;prideTick=0;prideSpark=0;_stP()}}
{const _updP=update;update=function(dt){if(prideCut&&state==='playing'){prideCutUpdate(dt);return}_updP(dt);prideUpdate(dt)}}
{const _tickP=tick;tick=function(dt){if(prideCut&&state==='over')prideCutUpdate(dt);_tickP(dt)}}

/* --- visuals --- */
function drawPrideBack(b){
 let t=elapsed,R=b.r;
 ctx.save();
 let g=ctx.createRadialGradient(b.x,b.y,R*.4,b.x,b.y,R*3.4);
 g.addColorStop(0,'rgba(255,246,190,.55)');g.addColorStop(.45,'rgba(255,170,40,.2)');g.addColorStop(1,'rgba(255,110,0,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,R*3.4,0,TAU);ctx.fill();
 ctx.translate(b.x,b.y);ctx.rotate(t*.55);
 ctx.lineCap='round';
 for(let i=0;i<16;i++){
  let a=i*TAU/16,long=i%2?R*1.9:R*2.7+Math.sin(t*4+i)*4;
  ctx.strokeStyle=i%2?'rgba(255,214,110,.5)':'rgba(255,255,225,.8)';
  ctx.lineWidth=i%2?2:3.5;
  ctx.beginPath();ctx.moveTo(Math.cos(a)*(R+6),Math.sin(a)*(R+6));ctx.lineTo(Math.cos(a)*long,Math.sin(a)*long);ctx.stroke();
 }
 ctx.rotate(-t*1.1);ctx.setLineDash([6,9]);ctx.strokeStyle='rgba(255,211,110,.35)';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.arc(0,0,PRIDE_HALO,0,TAU);ctx.stroke();ctx.setLineDash([]);
 ctx.restore();
}
function drawPrideFront(b){
 let t=elapsed,R=b.r;
 ctx.save();ctx.translate(b.x,b.y);
 ctx.rotate(t*.35);ctx.beginPath();
 for(let i=0;i<=12;i++){
  let a=i*TAU/12,rr=R+10+(i%2?0:6)*(.6+.4*Math.sin(t*3+i));
  if(i)ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);else ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);
 }
 ctx.strokeStyle='#fff3b0';ctx.lineWidth=2.2;ctx.shadowBlur=18;ctx.shadowColor='#ffb000';ctx.stroke();
 ctx.rotate(-t*.35);
 for(let k=0;k<3;k++){
  let a=t*2+k*TAU/3,x=Math.cos(a)*(R+24),y=Math.sin(a)*(R+14);
  ctx.shadowBlur=16;ctx.shadowColor='#ffb000';ctx.fillStyle='#fff8d8';
  ctx.beginPath();ctx.arc(x,y,3.6+Math.sin(t*6+k)*.8,0,TAU);ctx.fill();
 }
 ctx.shadowBlur=0;ctx.restore();
}
{const _dbP=drawBall;drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='pride'&&state!=='menu'&&state!=='stages';if(on)drawPrideBack(b);_dbP(b,isBlue);if(on)drawPrideFront(b)}}

function drawTrialArena(){
  let t=elapsed,R=Math.max(W,H),sx=W/1280,shadow=stage===102,insect=stage===103;
  ctx.fillStyle=shadow?'#06040d':insect?'#08101a':'#120500';ctx.fillRect(0,0,W,H);
  let g=ctx.createRadialGradient(W/2,H/2,30,W/2,H/2,R*.62);
  if(shadow){g.addColorStop(0,'#24104a');g.addColorStop(.35,'#120826');g.addColorStop(.7,'#090414');g.addColorStop(1,'#020108');}
  else if(insect){g.addColorStop(0,'#2a1242');g.addColorStop(.35,'#141a34');g.addColorStop(.7,'#08101d');g.addColorStop(1,'#02060b');}
  else{g.addColorStop(0,'#7a3a00');g.addColorStop(.4,'#3a1606');g.addColorStop(1,'#0a0302');}
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate(W/2,H/2);ctx.rotate(t*(shadow?.018:insect?.03:.04));
  for(let i=0;i<24;i++){
   ctx.rotate(Math.PI/12);
   let col;
   if(shadow) col = i%2?'rgba(132,88,255,.045)':'rgba(84,229,255,.05)';
   else if(insect) col = (i<12)?(i%2?'rgba(192,132,252,.06)':'rgba(233,213,255,.05)'):(i%2?'rgba(120,210,255,.055)':'rgba(180,240,255,.06)');
   else col = i%2?'rgba(255,176,40,.045)':'rgba(255,240,170,.07)';
   ctx.fillStyle=col;
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-46,-R);ctx.lineTo(46,-R);ctx.closePath();ctx.fill();
  }
  ctx.restore();
  for(let s0 of stars){let tw=.6+Math.sin(t*2+s0.p)*.35;ctx.globalAlpha=s0.a*tw;ctx.fillStyle=shadow?(s0.p%2?'#c7b5ff':'#7fefff'):insect?(s0.x < W/2 ? (s0.p%2?'#e9d5ff':'#c084fc') : (s0.p%2?'#d7f4ff':'#7fdcff')):'#ffe7a0';ctx.fillRect(s0.x,s0.y,s0.r,s0.r)}
  ctx.globalAlpha=1;
  if(shadow){
   for(let i=0;i<5;i++){let px=W*(.15+i*.17)+Math.sin(t*.25+i*1.7)*70*sx,py=H*(.25+(i%3)*.22)+Math.cos(t*.22+i)*40*sx,rr=(180+i*35)*sx;
    let vg=ctx.createRadialGradient(px,py,0,px,py,rr);vg.addColorStop(0,'rgba(120,70,255,'+(0.08+i*.008)+')');vg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=vg;ctx.fillRect(px-rr,py-rr,rr*2,rr*2);}
   ctx.save();ctx.globalCompositeOperation='lighter';
   for(let i=0;i<4;i++){let a=t*.35+i*Math.PI/2, x1=W/2+Math.cos(a)*(120*sx), y1=H/2+Math.sin(a)*(80*sx), x2=W/2+Math.cos(a+2.2)*(R*.55), y2=H/2+Math.sin(a+2.2)*(R*.45);
    ctx.strokeStyle=i%2?'rgba(140,90,255,.16)':'rgba(84,229,255,.10)';ctx.lineWidth=2+Math.sin(t*1.6+i)*1;ctx.beginPath();ctx.moveTo(x1,y1);ctx.quadraticCurveTo(W/2+Math.cos(a+1)*180*sx,H/2+Math.sin(a+1)*120*sx,x2,y2);ctx.stroke();}
   ctx.restore();
   ctx.save();for(let i=0;i<36;i++){let px=(i*97%1280)/1280*W,py=((i*53%720)/720*H + t*18*(.4+(i%5)*.12))%H;let a2=.25+.35*(.5+.5*Math.sin(t*1.2+i));ctx.globalAlpha=a2;ctx.fillStyle=i%3===0?'#54e5ff':i%3===1?'#a98bff':'#6d4cff';ctx.beginPath();ctx.arc(px,py,1.2+(i%3)*.5,0,TAU);ctx.fill();}ctx.restore();
   ctx.globalAlpha=1;
  }
  if(insect){
   // left half: wisteria / butterfly mist
   ctx.save();ctx.beginPath();ctx.rect(0,0,W/2,H);ctx.clip();
   for(let i=0;i<5;i++){let px=W*(.08+i*.08)+Math.sin(t*.3+i*1.3)*40*sx,py=H*(.2+(i%3)*.22)+Math.cos(t*.2+i)*35*sx,rr=(150+i*28)*sx;
    let vg=ctx.createRadialGradient(px,py,0,px,py,rr);vg.addColorStop(0,'rgba(192,132,252,'+(0.10+i*.01)+')');vg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=vg;ctx.fillRect(px-rr,py-rr,rr*2,rr*2);}
   for(let i=0;i<14;i++){let px=(i*71%640)/640*(W/2),py=((i*57%720)/720*H + t*14*(.3+(i%4)*.1))%H;ctx.globalAlpha=.18+.18*Math.sin(t*1.5+i);drawButterfly(px,py,4+i%3,Math.sin(t+i)*.4,t*6+i,.7,'#d8b4fe','#f4eaff');}
   ctx.restore();
   // right half: ice / frost
   ctx.save();ctx.beginPath();ctx.rect(W/2,0,W/2,H);ctx.clip();
   for(let i=0;i<5;i++){let px=W*(.58+i*.08)+Math.sin(t*.25+i*1.7)*45*sx,py=H*(.22+(i%3)*.2)+Math.cos(t*.22+i)*38*sx,rr=(160+i*30)*sx;
    let vg=ctx.createRadialGradient(px,py,0,px,py,rr);vg.addColorStop(0,'rgba(120,215,255,'+(0.09+i*.01)+')');vg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=vg;ctx.fillRect(px-rr,py-rr,rr*2,rr*2);}
   ctx.strokeStyle='rgba(190,240,255,.18)';ctx.lineWidth=1;
   for(let i=0;i<10;i++){let x=W/2+((i*97)%640)/640*(W/2),y=((i*83)%720)/720*H;ctx.save();ctx.translate(x,y);ctx.rotate((i%5)*Math.PI/5+t*.05);for(let k=0;k<6;k++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(10+(i%3)*4,0);ctx.stroke();}ctx.restore();}
   for(let i=0;i<22;i++){let px=W/2+((i*89)%640)/640*(W/2),py=((i*61%720)/720*H - t*20*(.2+(i%4)*.08)%H+H)%H;ctx.globalAlpha=.25+.25*Math.sin(t+i);ctx.fillStyle=i%2?'#d7f4ff':'#9be7ff';ctx.fillRect(px,py,2,2);}
   ctx.restore();
   // divider glow
   ctx.save();ctx.globalCompositeOperation='lighter';let dg=ctx.createLinearGradient(W/2-40,0,W/2+40,0);dg.addColorStop(0,'rgba(192,132,252,0)');dg.addColorStop(.5,'rgba(220,245,255,.18)');dg.addColorStop(1,'rgba(103,216,255,0)');ctx.fillStyle=dg;ctx.fillRect(W/2-40,0,80,H);ctx.restore();
   ctx.globalAlpha=1;
  }
  ctx.strokeStyle=shadow?'#8a6dff':insect?'#9be7ff':'#ffb000';ctx.globalAlpha=.45;ctx.lineWidth=2;ctx.strokeRect(26,26,W-52,H-52);ctx.globalAlpha=1;
  for(let i=0;i<5;i++){
   let rr=(120+i*80)*sx+Math.sin(t*.9+i)*5;
   ctx.beginPath();ctx.arc(W/2,H/2,rr,0,TAU);
   ctx.strokeStyle=shadow?(i%2?'#8a6dff':'#54e5ff'):insect?(i%2?'#c084fc':'#7fdcff'):(i%2?'#ffd36e':'#ff8a2b');ctx.globalAlpha=shadow?.13:insect?.11:.09;ctx.lineWidth=2;ctx.stroke();
  }
  ctx.globalAlpha=1;
  ctx.font='10px Segoe UI';ctx.fillStyle=shadow?'#cbb8ff':insect?'#dbefff':'#ffd36e';
  ctx.textAlign='left';ctx.fillText(shadow?'SECTOR 00  /  SHADOW TRIAL':insect?'SECTOR 00  /  WISTERIA FROST TRIAL':'SECTOR 00  /  SOLAR TRIAL',48,54);
  ctx.textAlign='right';ctx.fillText(shadow?'TRIAL 2  -  THE SHADOW SHOWDOWN':insect?'TRIAL 3  -  WISTERIA FROST':'TRIAL 1  -  THE PRIDEFUL SUN',W-48,54);
  ctx.textAlign='left';
  if(t<3.5){
   let a=t<2.7?1:(3.5-t)/.8;
   ctx.save();ctx.globalAlpha=clamp(a,0,1);ctx.textAlign='center';
   ctx.font='bold 34px Segoe UI';ctx.fillStyle=shadow?'#e7dcff':insect?'#eef8ff':'#fff3c4';ctx.shadowBlur=24;ctx.shadowColor=shadow?'#7b63ff':insect?'#9be7ff':'#ffb000';
   ctx.fillText(shadow?'THE SHADOW SHOWDOWN':insect?'WISTERIA FROST TRIAL':'THE PRIDEFUL SUN',W/2,H*.3);
   ctx.font='12px Segoe UI';ctx.fillStyle=shadow?'#9f8cff':insect?'#c9a7ff':'#ffd36e';ctx.shadowBlur=10;
   ctx.fillText(insect?'BUTTERFLIES AND ICE COLLIDE':'PROVE YOUR WORTHINESS',W/2,H*.3+28);
   ctx.restore();
  }
}
{const _daT=drawArena;drawArena=function(){
 if(isTrialStage()&&gameMode==='campaign'&&state!=='menu'&&state!=='stages'){drawTrialArena();return}
 return _daT();
}}

/* --- Shadow Monarch · Shadow Grasp assassination cinematic --- */
const SHADOW_CUT_END=10.5;
function shadowHome(c,i){
 let side=i<2?-1:1,row=(i%2)?1:-1;
 // two illusions hover on each side of the caster, nudged apart in depth
 return {
  x:clamp(c.p0.x+side*(112+(i%2)*28), 64, W-64),
  y:clamp(c.p0.y+row*(66+(i%2)*16), 64, H-64),
  side,row
 };
}
function shadowOrb(x,y,r,a,spin){
 if(a<=0||r<=0)return;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;
 let g=ctx.createRadialGradient(x,y,0,x,y,r*3);
 g.addColorStop(0,'rgba(244,238,255,.95)');
 g.addColorStop(.26,'rgba(176,150,255,.62)');
 g.addColorStop(.6,'rgba(96,58,184,.28)');
 g.addColorStop(1,'rgba(26,8,53,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,TAU);ctx.fill();
 let core=ctx.createRadialGradient(x,y,0,x,y,r);
 core.addColorStop(0,'#ffffff');core.addColorStop(.3,'#d6c4ff');core.addColorStop(.66,'#6a42cc');core.addColorStop(1,'#1a0835');
 ctx.fillStyle=core;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
 ctx.shadowBlur=26;ctx.shadowColor='#9c78ff';
 ctx.strokeStyle='rgba(234,224,255,.95)';ctx.lineWidth=2.2;
 ctx.beginPath();ctx.arc(x,y,r+4,spin,spin+TAU*.72);ctx.stroke();
 ctx.strokeStyle='rgba(84,229,255,.55)';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.arc(x,y,r+8,-spin*1.3,-spin*1.3+TAU*.5);ctx.stroke();
 ctx.shadowBlur=0;ctx.restore();
}
// Redraws a combatant above the domain veil so both duelists stay readable.
function shadowDuelBody(x,y,r,col,glow,alpha,hot,T){
 if(alpha<=0||r<=0)return;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.42*alpha;
 let ag=ctx.createRadialGradient(x,y,r*.15,x,y,r*2.7);
 ag.addColorStop(0,glow);ag.addColorStop(.5,glow);ag.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=ag;ctx.beginPath();ctx.arc(x,y,r*2.7,0,TAU);ctx.fill();
 ctx.restore();
 ctx.save();ctx.globalAlpha=alpha;
 let bg=ctx.createRadialGradient(x-r*.38,y-r*.44,1,x,y,r*1.06);
 bg.addColorStop(0,'#ffffff');bg.addColorStop(.2,col);bg.addColorStop(.8,col);bg.addColorStop(1,glow);
 ctx.fillStyle=bg;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
 ctx.lineWidth=2.6;ctx.strokeStyle='rgba(248,243,255,'+(.9*alpha)+')';
 ctx.shadowBlur=26;ctx.shadowColor=glow;
 ctx.beginPath();ctx.arc(x,y,r+2,0,TAU);ctx.stroke();
 ctx.shadowBlur=0;
 ctx.globalAlpha=.72*alpha;ctx.strokeStyle=glow;ctx.lineWidth=3;
 ctx.beginPath();ctx.arc(x,y,r+7,T*1.4,T*1.4+2.0);ctx.stroke();
 ctx.beginPath();ctx.arc(x,y,r+11,-T*1.1,-T*1.1+1.5);ctx.stroke();
 if(hot>0){ctx.globalAlpha=alpha*hot*.8;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,r*.86,0,TAU);ctx.fill()}
 ctx.restore();
}
function shadowFissures(x,y,r,a,T,n){
 if(a<=0||n<=0)return;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 for(let i=0;i<n;i++){
  let ang=i*TAU/n+((i%2)?.13:-.09)+T*.06;
  let len=r*(1.15+((i*37)%10)/14)+Math.sin(T*3+i)*8;
  ctx.strokeStyle=i%3?'rgba(206,184,255,'+a+')':'rgba(84,229,255,'+(a*.62)+')';
  ctx.lineWidth=i%3?2.2:1.3;
  ctx.beginPath();ctx.moveTo(x+Math.cos(ang)*(r*.55),y+Math.sin(ang)*(r*.55));
  for(let j=1;j<=4;j++){
   let aa=ang+Math.sin(i*3.1+j*2.2+T*4)*.18;
   ctx.lineTo(x+Math.cos(aa)*(r*.55+len*j/4),y+Math.sin(aa)*(r*.55+len*j/4));
  }
  ctx.stroke();
 }
 ctx.restore();
}
function startShadowCut(target){
 if(!target)return;
 shadowCut={t:0,end:SHADOW_CUT_END,target,p0:{x:blue.x,y:blue.y},slashes:[],slashAcc:.3,slashCount:0,pMove:0,sEng:0,sSlam:0,cleared:0};
 target.hp=1;target.invuln=999;target.frozen=Math.max(target.frozen||0,999);target.stunT=Math.max(target.stunT||0,999);
 target.attack=null;target.dashWarn=null;target.vx=0;target.vy=0;
 blue.vx=0;blue.vy=0;blue.dash=0;
 for(let e of enemies){if(e!==target&&e.hp>0){e.attack=null;e.dashWarn=null;e.vx=0;e.vy=0}}
 let sk=$('cineSkip');if(sk){sk.style.display='block';sk.textContent='SKIP CUTSCENE ▶'}
 $('hud').style.display='none';
 shake=Math.max(shake,12);
 sfx('shadowOpen');
}
function shadowSkipCut(){if(shadowCut)finishShadowCut()}
window.__shadowSkipCut=shadowSkipCut;
function finishShadowCut(){
 if(!shadowCut)return;
 let t=shadowCut.target;
 shadowCut=null;
 let sk=$('cineSkip');if(sk)sk.style.display='none';
 blue.vx=0;blue.vy=0;
 if(t){
  t.invuln=0;t.hp=1;
  t.shadowResolved=true;t.voidRevived=true;t.voidBall=true;
  t.color='#7b63ff';t.glow='#b59cff';t.stunT=0;t.frozen=0;
  damage(t,1,t.x,t.y,'SHADOW GRASP','#c7a1ff');
 }
 if(state==='playing')$('hud').style.display='block';
}
function updateShadowCut(dt){
 if(!shadowCut)return;
 let c=shadowCut,t=c.target;
 c.t+=dt;
 if(!c.cleared){c.cleared=1;texts=[]}
 shake=Math.max(0,shake-dt*30);
 blue.vx=0;blue.vy=0;blue.dash=0;
 for(let e of enemies){e.vx=0;e.vy=0;e.attack=null;e.dashWarn=null;e.frozen=Math.max(e.frozen||0,.08)}
 if(t){t.vx=0;t.vy=0;t.attack=null;t.dashWarn=null;t.invuln=999;t.stunT=Math.max(t.stunT||0,.08);t.hp=Math.max(1,t.hp)}
 if(t&&c.t>=2.5&&c.t<7.55){
  c.slashAcc+=dt;
  while(c.slashAcc>=.3&&c.slashCount<17){
   c.slashAcc-=.3;
   let i=c.slashCount%4,h=shadowHome(c,i);
   let dx=t.x-h.x,dy=t.y-h.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
   let reach=d+t.r+175;
   c.slashes.push({i,start:c.t,dur:.24,from:{x:h.x,y:h.y},to:{x:t.x+ux*(t.r+175),y:t.y+uy*(t.r+175)},hitP:d/reach,hit:false});
   c.slashCount++;
   sfx('shadowSlash');
  }
  for(let s of c.slashes){
   let p=clamp((c.t-s.start)/s.dur,0,1);
   if(!s.hit&&p>=s.hitP){s.hit=true;shake=Math.max(shake,10);sfx('hit')}
  }
  if(c.slashes.length>36)c.slashes=c.slashes.slice(-36);
 }
 if(t&&c.t>=7.5){
  let p=clamp((c.t-7.5)/1.45,0,1),e2=p*p*(3-2*p);
  let dx=t.x-c.p0.x,dy=t.y-c.p0.y,d=Math.hypot(dx,dy)||1;
  let dist=Math.max(0,d-t.r-blue.r-24);
  blue.x=c.p0.x+dx/d*dist*e2;
  blue.y=c.p0.y+dy/d*dist*e2;
  if(!c.pMove&&c.t>=7.55){c.pMove=1;sfx('shadowRift')}
 }
 if(c.t>=8.55&&!c.sEng){c.sEng=1;sfx('shadowEngulf')}
 if(c.t>=9.7&&!c.sSlam){c.sSlam=1;shake=Math.max(shake,22);sfx('shadowSlam')}
 if(c.t<c.end)return;
 finishShadowCut();
}
function drawShadowCut(){
 if(!shadowCut||state==='menu'||state==='stages')return;
 let c=shadowCut,T=c.t,E=c.end,t=c.target;
 let sx=CW/W,sy=CH/H;
 let tx=(t?t.x:blue.x)*sx,ty=(t?t.y:blue.y)*sy;
 let px=blue.x*sx,py=blue.y*sy;
 let fade=clamp(T/.75,0,1),out=clamp((E-T)/.55,0,1),k=fade*out;
 if(k<=0)return;
 let flash=accFlash?1:0;
 let lite=(typeof Q!=='undefined'&&Q.lite);

 ctx.save();
 ctx.setTransform(RS,0,0,RS,0,0);
 ctx.lineCap='round';

 // letterbox
 let bar=62*clamp(T/.6,0,1)*clamp((E-T)/.7+.35,0,1);
 ctx.fillStyle='#040208';ctx.fillRect(0,0,CW,bar);ctx.fillRect(0,CH-bar,CW,bar);
 ctx.fillStyle='rgba(139,111,255,'+(.35*bar/62)+')';ctx.fillRect(0,bar-1.5,CW,1.5);ctx.fillRect(0,CH-bar,CW,1.5);

 // whole-map shadow domain
 ctx.fillStyle='rgba(3,1,9,'+(.58*k)+')';ctx.fillRect(0,0,CW,CH);
 let neb=ctx.createRadialGradient(CW*.5,CH*.48,30,CW*.5,CH*.48,Math.max(CW,CH)*.78);
 neb.addColorStop(0,'rgba(104,46,186,'+(.20*k)+')');
 neb.addColorStop(.42,'rgba(52,20,104,'+(.30*k)+')');
 neb.addColorStop(.72,'rgba(22,8,46,'+(.34*k)+')');
 neb.addColorStop(1,'rgba(2,1,8,'+(.52*k)+')');
 ctx.fillStyle=neb;ctx.fillRect(0,0,CW,CH);

 // soft violet pools keep the duel readable under the veil
 ctx.save();ctx.globalCompositeOperation='lighter';
 let pools=[[px,py,blue.r*sx*4.5],[tx,ty,(t?t.r*sx:60)*4]];
 for(let q=0;q<pools.length;q++){
  let pz=pools[q];
  let pg=ctx.createRadialGradient(pz[0],pz[1],0,pz[0],pz[1],pz[2]);
  pg.addColorStop(0,'rgba(120,84,210,'+(.16*k)+')');
  pg.addColorStop(.5,'rgba(80,44,160,'+(.08*k)+')');
  pg.addColorStop(1,'rgba(30,10,70,0)');
  ctx.fillStyle=pg;ctx.beginPath();ctx.arc(pz[0],pz[1],pz[2],0,TAU);ctx.fill();
 }
 ctx.restore();

 // domain eruption
 let wv=clamp(T/.95,0,1);
 if(wv<1){
  ctx.save();ctx.globalCompositeOperation='lighter';
  let rr=wv*Math.max(CW,CH)*1.05;
  ctx.strokeStyle='rgba(167,142,255,'+(.5*(1-wv)*k)+')';ctx.lineWidth=7*(1-wv)+1;
  ctx.beginPath();ctx.arc(px,py,rr,0,TAU);ctx.stroke();
  ctx.strokeStyle='rgba(84,229,255,'+(.22*(1-wv)*k)+')';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(px,py,rr*.7,0,TAU);ctx.stroke();
  ctx.restore();
 }

 // drifting nebulae + violet rifts
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<5;i++){
  let a=T*.12+i*TAU/5,rad=Math.max(CW,CH)*(.20+.05*(i%3));
  let gx=CW*.5+Math.cos(a)*CW*.28,gy=CH*.5+Math.sin(a*1.13)*CH*.22;
  let rg=ctx.createRadialGradient(gx,gy,0,gx,gy,rad);
  rg.addColorStop(0,'rgba(128,78,214,'+(.11*k)+')');
  rg.addColorStop(.6,'rgba(70,28,140,'+(.06*k)+')');
  rg.addColorStop(1,'rgba(30,10,70,0)');
  ctx.fillStyle=rg;ctx.beginPath();ctx.arc(gx,gy,rad,0,TAU);ctx.fill();
 }
 let rifts=lite?5:9;
 for(let i=0;i<rifts;i++){
  let a=i*TAU/rifts+T*.13;
  let r0=Math.max(CW,CH)*(.05+.022*(i%3));
  let r1=Math.max(CW,CH)*(.55+.09*Math.sin(i*1.7+T*.35));
  ctx.strokeStyle=i%2?'rgba(150,112,255,'+(.11*k)+')':'rgba(84,229,255,'+(.065*k)+')';
  ctx.lineWidth=i%2?2.4:1.2;
  ctx.beginPath();
  ctx.moveTo(px+Math.cos(a)*r0,py+Math.sin(a)*r0);
  ctx.quadraticCurveTo(px+Math.cos(a+.55)*r1*.48,py+Math.sin(a+.55)*r1*.48,px+Math.cos(a+1.05)*r1,py+Math.sin(a+1.05)*r1);
  ctx.stroke();
 }
 ctx.restore();

 // edge vignette sits under the duelists so they are never swallowed by it
 let vig0=ctx.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*.36,CW/2,CH/2,Math.max(CW,CH)*.72);
 vig0.addColorStop(0,'rgba(0,0,0,0)');
 vig0.addColorStop(1,'rgba(2,0,6,'+(.42*k)+')');
 ctx.fillStyle=vig0;ctx.fillRect(0,0,CW,CH);

 // creeping shadow mist along the floor
 let mist=ctx.createLinearGradient(0,CH*.58,0,CH);
 mist.addColorStop(0,'rgba(34,12,74,0)');
 mist.addColorStop(.55,'rgba(56,22,112,'+(.16*k)+')');
 mist.addColorStop(1,'rgba(92,42,172,'+(.30*k)+')');
 ctx.fillStyle=mist;ctx.fillRect(0,CH*.58,CW,CH*.42);

 // shadow tendrils and violet lightning clawing toward the target
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 let tendrils=lite?6:10;
 for(let i=0;i<tendrils;i++){
  let edgeX=(i%4<2)?-30:CW+30,edgeY=CH*(.16+.68*((i*13)%7)/7);
  if(i%2){edgeY=(i%4===1)?-30:CH+30;edgeX=CW*(.14+.72*((i*17)%9)/9)}
  let ex=tx,ey=ty;
  let c1x=(edgeX+ex)/2+Math.sin(T*.9+i)*80;
  let c1y=(edgeY+ey)/2+Math.cos(T*.8+i)*54;
  let al=(.08+.05*Math.sin(T*2+i))*k;
  ctx.strokeStyle=i%3?'rgba(150,112,255,'+al+')':'rgba(84,229,255,'+(al*.6)+')';
  ctx.lineWidth=1.4+(i%3)*.7;
  ctx.beginPath();ctx.moveTo(edgeX,edgeY);ctx.quadraticCurveTo(c1x,c1y,ex,ey);ctx.stroke();
 }
 let bolts=lite?4:7;
 for(let i=0;i<bolts;i++){
  let ang=i*TAU/bolts+T*.35;
  let bx=tx+Math.cos(ang)*Math.max(CW,CH)*(.55+.08*Math.sin(T*2+i));
  let by=ty+Math.sin(ang)*Math.max(CW,CH)*(.55+.08*Math.sin(T*2+i));
  let flick=.5+.5*Math.sin(T*22+i*3.7);
  ctx.strokeStyle='rgba(196,168,255,'+(.16*flick*k)+')';
  ctx.lineWidth=1.8+(i%3);
  ctx.beginPath();ctx.moveTo(bx,by);
  for(let j=1;j<=5;j++){
   let f=j/5;
   ctx.lineTo(tx+(bx-tx)*f+Math.sin(T*8+i*5+j*2.3)*27*(1-f),ty+(by-ty)*f+Math.cos(T*7+i*3+j*1.7)*27*(1-f));
  }
  ctx.stroke();
 }
 let shards=lite?8:16;
 for(let i=0;i<shards;i++){
  let a=i*2.399+T*(.18+.04*(i%3));
  let rr=(80+i*26)*(.7+.3*Math.sin(T*.7+i));
  let xx=tx+Math.cos(a)*rr,yy=ty+Math.sin(a)*rr*.62,s=2+(i%3)*1.6;
  ctx.save();ctx.translate(xx,yy);ctx.rotate(a+T*.8);
  ctx.globalAlpha=(.13+.2*(.5+.5*Math.sin(T*3+i)))*k;
  ctx.fillStyle=i%3?'#b59cff':'#54e5ff';
  ctx.beginPath();ctx.moveTo(0,-s);ctx.lineTo(s*.7,0);ctx.lineTo(0,s);ctx.lineTo(-s*.7,0);ctx.closePath();ctx.fill();
  ctx.restore();
 }
 ctx.restore();

 // afterimages of the caster during the approach
 if(t&&T>=7.5){
  let pr=clamp((T-7.5)/1.45,0,1),sm=pr*pr*(3-2*pr);
  let dxw=t.x-c.p0.x,dyw=t.y-c.p0.y,dw=Math.hypot(dxw,dyw)||1;
  let limit=Math.max(0,dw-t.r-blue.r-24),skn=currentSkin();
  for(let q=4;q>=1;q--){
   let pp=Math.max(0,sm-q*.055);
   let ax=(c.p0.x+dxw/dw*limit*pp)*sx,ay=(c.p0.y+dyw/dw*limit*pp)*sy;
   shadowDuelBody(ax,ay,blue.r*sx*.8,skn.color,skn.accent,Math.max(0,.1*q/4)*k,0,T);
  }
 }

 // duelists drawn above the veil
 let skn=currentSkin();
 shadowDuelBody(tx,ty,(t?t.r*sx:44),t?(t.color||'#ff4d75'):'#ff4d75',t?(t.glow||'#ff174f'):'#ff174f',k,0,T);
 if(t)shadowFissures(tx,ty,(t.r*sx)+8,.30*k,T,Math.min(lite?5:9,3+Math.floor(c.slashCount/2)));
 shadowDuelBody(px,py,blue.r*sx,skn.color,skn.accent,k,0,T);

 // seals + stasis around the stunned target
 if(t){
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<3;i++){
   let r=(t.r*sx)+54+i*46+Math.sin(T*1.3+i)*4;
   ctx.globalAlpha=(.30-i*.075)*k;
   ctx.strokeStyle=i%2?'#d0bcff':'#8b6fff';ctx.lineWidth=i?1.4:2.4;
   ctx.beginPath();ctx.arc(tx,ty,r,T*.55+i,-T*.4+i+TAU*.7);ctx.stroke();
  }
  ctx.globalAlpha=.45*k;ctx.strokeStyle='#b9a2ff';ctx.lineWidth=1.2;
  for(let g=0;g<16;g++){
   let a=g*TAU/16-T*.35,r0=(t.r*sx)+48,r1=r0+9+((g%3)*4);
   ctx.beginPath();ctx.moveTo(tx+Math.cos(a)*r0,ty+Math.sin(a)*r0);ctx.lineTo(tx+Math.cos(a)*r1,ty+Math.sin(a)*r1);ctx.stroke();
  }
  for(let i=0;i<6;i++){
   let a=i*TAU/6+T*.7,r=(t.r*sx)+34+Math.sin(T*2.4+i)*6;
   let x=tx+Math.cos(a)*r,y=ty+Math.sin(a)*r*.7;
   ctx.globalAlpha=.6*k;ctx.fillStyle='#c0a8ff';
   ctx.save();ctx.translate(x,y);ctx.rotate(a+T*.5);ctx.fillRect(-2.5,-7,5,14);ctx.restore();
  }
  ctx.restore();
 }

 // void motes
 ctx.save();ctx.globalCompositeOperation='lighter';
 let n=lite?24:58;
 for(let i=0;i<n;i++){
  let a=i*2.399963+T*(.22+.05*(i%3));
  let rr=(28+i*12)*(1+Math.sin(T*.75+i)*.04);
  let x=px+Math.cos(a)*rr*.85,y=py+Math.sin(a)*rr*.48;
  let tw=.22+.24*(.5+.5*Math.sin(T*4.2+i*1.7));
  ctx.globalAlpha=tw*k;
  ctx.fillStyle=i%3===0?'#efe8ff':i%3===1?'#8b6fff':'#54e5ff';
  ctx.beginPath();ctx.arc(x,y,1+(i%3)*.65,0,TAU);ctx.fill();
 }
 ctx.restore();

 // cinematic text
 let say=function(str,y0,from,to,size,col1,col2){
  let a=clamp((T-from)/.28,0,1)*clamp((to-T)/.34,0,1);
  if(a<=0)return;
  let pop=1+(1-a)*.06;
  ctx.save();ctx.globalAlpha=a*k;ctx.textAlign='center';
  ctx.translate(CW/2,y0);ctx.scale(pop,pop);
  ctx.font='900 '+size+'px Segoe UI';
  let g=ctx.createLinearGradient(-CW*.24,0,CW*.24,0);
  g.addColorStop(0,col1);g.addColorStop(.5,'#ffffff');g.addColorStop(1,col2);
  ctx.fillStyle=g;ctx.shadowBlur=30;ctx.shadowColor=col2;
  ctx.fillText(str,0,0);
  ctx.restore();
 };
 if(T>=.6&&T<=2.7){
  let a=clamp((T-.6)/.4,0,1)*clamp((2.7-T)/.4,0,1);
  ctx.save();ctx.globalAlpha=a*k;ctx.textAlign='center';
  ctx.font='800 15px Segoe UI';ctx.fillStyle='#b9a2ff';
  ctx.shadowBlur=18;ctx.shadowColor='#6d4cff';
  ctx.fillText('S H A D O W   M O N A R C H',CW/2,CH*.30);
  ctx.fillRect(CW*.5-86,CH*.30+12,172,1.2);
  ctx.restore();
 }
 say('THE WEAKER YOU ARE.',CH*.385,.78,2.62,46,'#f4eeff','#9f8cff');
 say('THE FARTHER YOU WILL GET THROWN.',CH*.385+60,1.02,2.62,34,'#d8c8ff','#54e5ff');

 // summon 4 void-ball illusions
 let homes=[];
 for(let i=0;i<4;i++)homes.push(shadowHome(c,i));
 if(T>=2.05&&T<2.7){
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<4;i++){
   let h=homes[i],ap=clamp((T-2.05-i*.06)/.3,0,1);
   if(ap<=0)continue;
   let hx=h.x*sx,hy=h.y*sy,rr=(1-ap)*70+10;
   ctx.globalAlpha=.7*ap*k;ctx.strokeStyle='#c7a9ff';ctx.lineWidth=2.5;
   ctx.beginPath();ctx.arc(hx,hy,rr,0,TAU);ctx.stroke();
   for(let q=0;q<4;q++){
    let a=q*TAU/4+T*3;
    ctx.beginPath();ctx.moveTo(hx+Math.cos(a)*rr,hy+Math.sin(a)*rr);ctx.lineTo(hx+Math.cos(a)*12,hy+Math.sin(a)*12);ctx.stroke();
   }
  }
  ctx.restore();
 }

 // idle illusions
 if(T>=2.15){
  let idleA=clamp((T-2.15)/.35,0,1)*clamp((8.3-T)/.5,0,1)*k;
  for(let i=0;i<4;i++){
   let h=homes[i],bob=Math.sin(T*2.2+i*1.7)*4;
   let busy=c.slashes.some(function(s){return s.i===i&&(T-s.start)<(s.dur+.18)});
   shadowOrb(h.x*sx,(h.y+bob)*sy,(6.5+(i%2)*1.4)*(busy?.45:1),idleA*(busy?.35:.9),T*2.4+i);
  }
 }

 // relentless slashes
 if(t&&c.slashes.length){
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let s of c.slashes){
   let p=(T-s.start)/s.dur;
   if(p<0||p>1)continue;
   let x=(s.from.x+(s.to.x-s.from.x)*p)*sx;
   let y=(s.from.y+(s.to.y-s.from.y)*p)*sy;
   let a=(1-clamp((p-.66)/.34,0,1))*k;
   ctx.globalAlpha=a;
   let tp=Math.max(0,p-.24);
   let tX=(s.from.x+(s.to.x-s.from.x)*tp)*sx;
   let tY=(s.from.y+(s.to.y-s.from.y)*tp)*sy;
   let gr=ctx.createLinearGradient(tX,tY,x,y);
   gr.addColorStop(0,'rgba(90,52,176,0)');
   gr.addColorStop(.55,'rgba(167,142,255,.45)');
   gr.addColorStop(1,'rgba(244,238,255,.9)');
   ctx.strokeStyle=gr;ctx.lineWidth=lite?12:16;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(tX,tY);ctx.lineTo(x,y);ctx.stroke();
   if(!lite){
    ctx.strokeStyle='rgba(84,229,255,.32)';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(tX,tY);ctx.lineTo(x,y);ctx.stroke();
   }
   shadowOrb(x,y,10+(s.i%2)*2,a,T*3.4+s.i);
   let hp=s.hitP||.5;
   if(p>=hp-.1&&p<=hp+.1){
    let fp=1-Math.abs(p-hp)/.1;
    ctx.globalAlpha=.9*fp*k;
    ctx.strokeStyle='#f6f1ff';ctx.lineWidth=6;ctx.shadowBlur=26;ctx.shadowColor='#b59cff';
    ctx.save();ctx.translate(tx,ty);ctx.rotate((s.i%2?.8:-.8));
    let rr=(t.r*sx)+34;
    ctx.beginPath();ctx.arc(0,0,rr,-1.15,1.15);ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,rr*.82,1.4,3.5);ctx.stroke();
    ctx.restore();
    let rays=lite?3:7;
    for(let q=0;q<rays;q++){
     let a2=q*TAU/rays+T*5,L=(t.r*sx)*(.6+fp*.9);
     ctx.beginPath();ctx.moveTo(tx+Math.cos(a2)*10,ty+Math.sin(a2)*10);ctx.lineTo(tx+Math.cos(a2)*L,ty+Math.sin(a2)*L);ctx.strokeStyle='rgba(220,205,255,'+(.5*fp)+')';ctx.lineWidth=2;ctx.stroke();
    }
    // interlocking cross-cuts sell the kill window
    ctx.strokeStyle='rgba(246,241,255,'+(.8*fp)+')';ctx.lineWidth=2.6;ctx.shadowBlur=22;ctx.shadowColor='#9c78ff';
    let cw=(t.r*sx)+24;
    ctx.beginPath();ctx.moveTo(tx-cw*.85,ty-cw*.5);ctx.lineTo(tx+cw*.85,ty+cw*.5);ctx.stroke();
    ctx.beginPath();ctx.moveTo(tx-cw*.6,ty+cw*.8);ctx.lineTo(tx+cw*.6,ty-cw*.8);ctx.stroke();
    ctx.beginPath();ctx.arc(tx,ty,cw*(.55+fp*.55),0,TAU);ctx.stroke();
   }
  }
  ctx.restore();
 }

 // player shadow aura
 ctx.save();ctx.globalCompositeOperation='lighter';
 let pulse=1+Math.sin(T*6)*.05;
 let gg=ctx.createRadialGradient(px,py,2,px,py,blue.r*sx*3.4);
 gg.addColorStop(0,'rgba(24,10,46,'+(.6*k)+')');
 gg.addColorStop(.45,'rgba(96,52,186,'+(.26*k)+')');
 gg.addColorStop(1,'rgba(20,8,44,0)');
 ctx.fillStyle=gg;ctx.beginPath();ctx.arc(px,py,blue.r*sx*3.4,0,TAU);ctx.fill();
 for(let i=0;i<3;i++){
  ctx.strokeStyle=i%2?'rgba(167,142,255,'+((.5-i*.12)*k)+')':'rgba(84,229,255,'+((.26-i*.07)*k)+')';
  ctx.lineWidth=2+i*.8;
  ctx.beginPath();ctx.arc(px,py,blue.r*sx*(1.18+i*.32)*pulse,T*(.9+i*.28),T*(.9+i*.28)+TAU*.66);ctx.stroke();
 }
 for(let i=0;i<7;i++){
  let a=i*TAU/7+T*.8,rr=blue.r*sx*(.8+.35*Math.sin(T*2+i));
  let x1=px+Math.cos(a)*rr,y1=py+Math.sin(a)*rr;
  ctx.strokeStyle='rgba(159,140,255,'+(.22*k)+')';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.quadraticCurveTo(x1+Math.cos(a+.8)*30,y1-30-Math.sin(T+i)*12,x1+Math.cos(a+1.4)*16,y1-62);ctx.stroke();
 }
 ctx.restore();

 // approach trail
 if(t&&c.t>=7.5){
  let hx=c.p0.x*sx,hy=c.p0.y*sy;
  let gr=ctx.createLinearGradient(hx,hy,px,py);
  gr.addColorStop(0,'rgba(70,28,140,0)');
  gr.addColorStop(.6,'rgba(120,78,220,'+(.22*k)+')');
  gr.addColorStop(1,'rgba(200,180,255,'+(.4*k)+')');
  ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.strokeStyle=gr;ctx.lineWidth=10;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(px,py);ctx.stroke();
  ctx.restore();
 }

 // engulf + transform
 if(t&&T>=8.55){
  let p=clamp((T-8.55)/1.2,0,1);
  let R=(t.r*sx)+24+p*Math.max(CW,CH)*.15;
  ctx.save();
  let vg=ctx.createRadialGradient(tx,ty,0,tx,ty,R);
  vg.addColorStop(0,'rgba(0,0,0,'+(.97*p)+')');
  vg.addColorStop(.5,'rgba(28,8,54,'+(.9*p)+')');
  vg.addColorStop(.8,'rgba(96,50,186,'+(.45*p)+')');
  vg.addColorStop(1,'rgba(30,10,70,0)');
  ctx.fillStyle=vg;ctx.beginPath();ctx.arc(tx,ty,R,0,TAU);ctx.fill();
  ctx.fillStyle='rgba(2,1,6,'+clamp(p*1.15,0,1)+')';
  ctx.beginPath();ctx.arc(tx,ty,Math.max(2,(t.r*sx)*(1.02-p*.45)),0,TAU);ctx.fill();
  ctx.restore();

  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<11;i++){
   let a=i*TAU/11+T*.55,len=R*(.55+.28*Math.sin(T*2+i));
   ctx.strokeStyle=i%2?'rgba(167,142,255,'+(.32*p)+')':'rgba(84,229,255,'+(.16*p)+')';
   ctx.lineWidth=2+i%3;
   ctx.beginPath();
   ctx.moveTo(tx+Math.cos(a)*R*.16,ty+Math.sin(a)*R*.16);
   ctx.quadraticCurveTo(tx+Math.cos(a+.55)*len*.6,ty+Math.sin(a+.55)*len*.6,tx+Math.cos(a+.9)*len,ty+Math.sin(a+.9)*len);
   ctx.stroke();
  }
  for(let i=0;i<16;i++){
   let a=i*2.399+p*4,rr=R*(1.05-.7*p)*(1+((i*37)%10)/22);
   let x2=tx+Math.cos(a)*rr,y2=ty+Math.sin(a)*rr*.85;
   ctx.strokeStyle='rgba(220,205,255,'+(.4*p)+')';ctx.lineWidth=1.6;
   ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2+(tx-x2)*.18,y2+(ty-y2)*.18);ctx.stroke();
  }
  ctx.restore();

  if(p>.28){
   let q=clamp((p-.28)/.72,0,1);
   shadowOrb(tx,ty,15+11*q,q*k,T*3.2);
   ctx.save();ctx.globalCompositeOperation='lighter';
   for(let i=0;i<2;i++){
    let rr2=(t.r*sx)+30+i*26+Math.sin(T*3+i)*5;
    ctx.strokeStyle=i?'rgba(84,229,255,'+(.35*q)+')':'rgba(220,205,255,'+(.5*q)+')';
    ctx.lineWidth=i?1.6:2.4;
    ctx.beginPath();ctx.arc(tx,ty,rr2,-T*2+i,-T*2+i+TAU*.7);ctx.stroke();
   }
   ctx.restore();
  }
 }

 // final detonation
 if(T>=9.55){
  let f=clamp((T-9.55)/.45,0,1);
  ctx.save();ctx.globalCompositeOperation='lighter';
  let rr=Math.max(CW,CH)*(.06+f*.85);
  let fg=ctx.createRadialGradient(tx,ty,0,tx,ty,rr);
  fg.addColorStop(0,'rgba(255,255,255,'+(.85*(1-f)*flash*k)+')');
  fg.addColorStop(.18,'rgba(210,190,255,'+(.5*(1-f)*flash*k)+')');
  fg.addColorStop(.5,'rgba(120,70,220,'+(.22*(1-f)*k)+')');
  fg.addColorStop(1,'rgba(40,14,90,0)');
  ctx.fillStyle=fg;ctx.beginPath();ctx.arc(tx,ty,rr,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(240,232,255,'+(.7*(1-f)*k)+')';ctx.lineWidth=5*(1-f)+1;
  ctx.beginPath();ctx.arc(tx,ty,rr*.8,0,TAU);ctx.stroke();
  ctx.restore();
 }

 // title sting
 if(T>=9.0){
  let a=clamp((T-9.0)/.35,0,1)*clamp((E-T)/.35,0,1);
  if(a>0){
   ctx.save();ctx.globalAlpha=a*k;ctx.textAlign='center';
   ctx.font='900 44px Segoe UI';
   let g=ctx.createLinearGradient(CW*.35,0,CW*.65,0);
   g.addColorStop(0,'#c7a9ff');g.addColorStop(.5,'#ffffff');g.addColorStop(1,'#8b6fff');
   ctx.fillStyle=g;ctx.shadowBlur=30;ctx.shadowColor='#6d4cff';
   ctx.fillText('SHADOW GRASP',CW/2,CH*.60);
   ctx.font='800 13px Segoe UI';ctx.fillStyle='#9f8cff';ctx.shadowBlur=14;
   ctx.fillText('THE SHADOW MONARCH CLAIMS ANOTHER',CW/2,CH*.60+24);
   ctx.restore();
  }
 }

 // vignette
 let vig=ctx.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*.32,CW/2,CH/2,Math.max(CW,CH)*.72);
 vig.addColorStop(0,'rgba(0,0,0,0)');
 vig.addColorStop(1,'rgba(0,0,0,'+(.5*k)+')');
 ctx.fillStyle=vig;ctx.fillRect(0,0,CW,CH);
 ctx.restore();
}
{const _rrS=render;render=function(){_rrS();drawShadowCut()}}
{const _uuS=update;update=function(dt){if(shadowCut){updateShadowCut(dt);return}_uuS(dt)}}
{const _stS=start;start=function(){shadowCut=null;let sk=$('cineSkip');if(sk)sk.style.display='none';_stS()}}
{const _mnS=menu;menu=function(){shadowCut=null;let sk=$('cineSkip');if(sk)sk.style.display='none';_mnS()}}

/* --- Who Decided That? · full-screen Sun Down cinematic --- */
function drawPrideCut(){
 if(!prideCut||(state!=='playing'&&state!=='over'))return;
 let T=prideCut.t,cx=CW/2,cy=CH/2;
 let px=blue.x*CW/W,py=blue.y*CH/H;
 let k=clamp(T/.45,0,1)*clamp((PRIDE_CUT_END-T)/.55,0,1);
 if(k<=0)return;
 let impact=clamp((T-PRIDE_CUT_IMPACT)/.4,0,1);
 let lift=0;
 ctx.save();ctx.setTransform(RS,0,0,RS,0,0);
 // letterbox
 let bar=clamp(T/.4,0,1)*(T>PRIDE_CUT_END-.6?clamp((PRIDE_CUT_END-T)/.6,0,1):1)*58;
 ctx.fillStyle='#050300';ctx.fillRect(0,0,CW,bar);ctx.fillRect(0,CH-bar,CW,bar);
 // apocalyptic sky + colossal sun looming behind the arena
 let sky=clamp((T-.15)/1.2,0,1)*k;
 if(sky>0){
  let sg2=ctx.createLinearGradient(0,0,0,CH);
  sg2.addColorStop(0,'rgba(146,30,0,'+(.58*sky)+')');
  sg2.addColorStop(.45,'rgba(74,13,0,'+(.32*sky)+')');
  sg2.addColorStop(1,'rgba(20,2,0,'+(.18*sky)+')');
  ctx.fillStyle=sg2;ctx.fillRect(0,0,CW,CH);
  let grow=clamp((T-.3)/(PRIDE_CUT_IMPACT-.3),0,1);
  let bsx=cx,bsy=-CH*.11+grow*CH*.24;
  let br=(110+grow*150)*CW/720;
  let breathe=1+Math.sin(T*2.2)*.02;
  let bA=sky*(.36+.15*Math.sin(T*1.7));
  let bsg=ctx.createRadialGradient(bsx,bsy,br*.1,bsx,bsy,br*2.1*breathe);
  bsg.addColorStop(0,'rgba(255,252,238,'+bA+')');
  bsg.addColorStop(.22,'rgba(255,222,116,'+(bA*.95)+')');
  bsg.addColorStop(.52,'rgba(255,140,20,'+(bA*.48)+')');
  bsg.addColorStop(1,'rgba(255,80,0,0)');
  ctx.fillStyle=bsg;ctx.beginPath();ctx.arc(bsx,bsy,br*2.1*breathe,0,TAU);ctx.fill();
  // corona spikes
  ctx.save();ctx.translate(bsx,bsy);ctx.rotate(T*.14);
  for(let i=0;i<28;i++){
   ctx.rotate(TAU/28);
   let L=br*(i%2?1.4:2.1)*(1+Math.sin(T*3+i)*.06);
   ctx.fillStyle=i%2?'rgba(255,180,50,'+(bA*.32)+')':'rgba(255,245,205,'+(bA*.55)+')';
   ctx.beginPath();ctx.moveTo(-br*.06,0);ctx.lineTo(0,-L);ctx.lineTo(br*.06,0);ctx.closePath();ctx.fill();
  }
  ctx.restore();
  // pulsing heat rings around the great sun
  ctx.save();ctx.globalAlpha=sky*.5;
  for(let i=0;i<4;i++){
   let rr=br*(1.5+i*.5)+Math.sin(T*4+i)*7;
   ctx.strokeStyle=i%2?'rgba(255,170,40,.26)':'rgba(255,230,150,.18)';
   ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(bsx,bsy,rr,rr*.82,0,0,TAU);ctx.stroke();
  }
  ctx.restore();
  // lens flare along the sun -> arena axis
  ctx.save();ctx.translate(bsx,bsy);
  let fa=Math.atan2(cy-bsy,cx-bsx);
  for(let i=1;i<=5;i++){
   let d=i*br*.5;
   ctx.globalAlpha=sky*(.15-i*.018);
   ctx.fillStyle=i%2?'#ffd36e':'#fff3b0';
   ctx.beginPath();ctx.arc(Math.cos(fa)*d,Math.sin(fa)*d,br*(.05+i*.018),0,TAU);ctx.fill();
  }
  ctx.restore();
  // drifting embers and solar wind
  for(let i=0;i<36;i++){
   let seed=i*37.7,fx=Math.sin(seed)*.5+.5,fy=Math.cos(seed*1.7)*.5+.5;
   let ex2=(fx*CW+T*(10+(i%6)*7))%CW;
   let ey2=(((fy*CH-T*(16+(i%7)*10))%CH)+CH)%CH;
   ctx.globalAlpha=sky*(.16+.42*(.5+.5*Math.sin(T*3+i)));
   ctx.fillStyle=i%3?'#ffb347':'#fff3b0';
   ctx.fillRect(ex2,ey2,2.4,2.4);
  }
  ctx.globalAlpha=1;
 }
 // warm vignette
 let veil=k*(.74+impact*.18),vg=ctx.createRadialGradient(px,py,24,px,py,CW*.8);
 vg.addColorStop(0,'rgba(30,12,0,0)');vg.addColorStop(.42,'rgba(14,6,0,'+(veil*.6)+')');vg.addColorStop(1,'rgba(3,1,0,'+veil+')');
 ctx.fillStyle=vg;ctx.fillRect(0,0,CW,CH);
 // rotating god-rays behind the player
 let beam=k*clamp((T-.15)/.9,0,1);
 if(beam>0){
  ctx.save();ctx.translate(px,py-lift);ctx.rotate(T*.16);
  for(let i=0;i<30;i++){
   ctx.rotate(TAU/30);
   let a=(i%2?.045:.095)*beam;
   ctx.fillStyle=i%2?'rgba(255,176,40,'+a+')':'rgba(255,246,190,'+(a*1.6)+')';
   ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-76,-CH*1.7);ctx.lineTo(76,-CH*1.7);ctx.closePath();ctx.fill();
  }
  ctx.restore();
 }
 // halo around the ascended core
 let hr=blue.r*CW/W;
 ctx.save();ctx.translate(px,py-lift);
 let hg=ctx.createRadialGradient(0,0,hr*.25,0,0,hr*4.4);
 hg.addColorStop(0,'rgba(255,250,214,'+(.9*k)+')');hg.addColorStop(.32,'rgba(255,198,74,'+(.42*k)+')');hg.addColorStop(1,'rgba(255,120,0,0)');
 ctx.fillStyle=hg;ctx.beginPath();ctx.arc(0,0,hr*4.4,0,TAU);ctx.fill();
 // crown points
 ctx.rotate(T*.55);
 for(let i=0;i<12;i++){
  ctx.rotate(TAU/12);
  let L=hr*(i%2?1.55:2.15);
  ctx.strokeStyle=i%2?'rgba(255,214,110,'+(.5*k)+')':'rgba(255,255,225,'+(.85*k)+')';
  ctx.lineWidth=i%2?2:3;ctx.beginPath();ctx.moveTo(hr+5,0);ctx.lineTo(L,0);ctx.stroke();
 }
 // orbiting suns
 ctx.rotate(-T*.55);
 for(let i=0;i<3;i++){
  let a=T*2.2+i*TAU/3;
  ctx.fillStyle='rgba(255,248,216,'+(.95*k)+')';ctx.shadowBlur=22;ctx.shadowColor='#ffb000';
  ctx.beginPath();ctx.arc(Math.cos(a)*hr*2.15,Math.sin(a)*hr*1.25,3.6+Math.sin(T*6+i)*.9,0,TAU);ctx.fill();
 }
 ctx.shadowBlur=0;ctx.restore();
 // summoning beam + target marker at the centre
 let summonA=clamp((T-PRIDE_CUT_SUN)/(PRIDE_CUT_IMPACT-PRIDE_CUT_SUN),0,1)*k;
 if(summonA>0&&T<PRIDE_CUT_IMPACT){
  let pulse=.5+.5*Math.sin(T*9);
  ctx.save();ctx.globalAlpha=summonA*(.32+.3*pulse);
  let bg=ctx.createLinearGradient(cx,0,cx,cy);
  bg.addColorStop(0,'rgba(255,220,120,0)');bg.addColorStop(.55,'rgba(255,190,60,.35)');bg.addColorStop(1,'rgba(255,230,150,.75)');
  ctx.fillStyle=bg;ctx.beginPath();ctx.moveTo(cx-70,0);ctx.lineTo(cx+70,0);ctx.lineTo(cx+140,cy);ctx.lineTo(cx-140,cy);ctx.closePath();ctx.fill();
  ctx.restore();
  ctx.save();ctx.globalAlpha=summonA;ctx.strokeStyle='#ffd36e';ctx.lineWidth=3;
  ctx.beginPath();ctx.ellipse(cx,cy,120+pulse*40,36+pulse*12,0,0,TAU);ctx.stroke();
  ctx.globalAlpha=summonA*.6;ctx.lineWidth=1.6;
  ctx.beginPath();ctx.ellipse(cx,cy,80,24,0,0,TAU);ctx.stroke();
  ctx.restore();
  for(let i=0;i<18;i++){
   let a=i*TAU/18+T*1.7,rr=290-summonA*270;
   let sx2=cx+Math.cos(a)*rr,sy2=cy+Math.sin(a)*rr*.42;
   ctx.globalAlpha=summonA*.9;ctx.fillStyle=i%2?'#ffe7a0':'#ffb347';
   ctx.fillRect(sx2-2,sy2-2,4,4);
  }
  ctx.globalAlpha=1;
 }
 // the summoned sun dives in from the player's side and slams into the centre
 let sunA=clamp((T-PRIDE_CUT_SUN)/.5,0,1)*k;
 if(sunA>0){
  let fall=clamp((T-PRIDE_CUT_FALL)/(PRIDE_CUT_IMPACT-PRIDE_CUT_FALL),0,1);
  let fp=Math.pow(fall,1.25);
  let side=px>=cx?1:-1;
  let startX=clamp(px+side*Math.max(340,CW*.27),70,CW-70),startY=CH*.05;
  let ctrlX=startX+(cx-startX)*.7,ctrlY=startY+(cy-startY)*.25;
  const onPath=(q)=>{let u=1-q;return{x:u*u*startX+2*u*q*ctrlX+q*q*cx,y:u*u*startY+2*u*q*ctrlY+q*q*cy}};
  let pt=onPath(fp),sx=pt.x,sy=pt.y;
  if(T>=PRIDE_CUT_IMPACT){sx=cx;sy=cy}
  let sr=(T>=PRIDE_CUT_IMPACT?(78+clamp((T-PRIDE_CUT_IMPACT)/.45,0,1)*150):(28+clamp((T-PRIDE_CUT_SUN)/.7,0,1)*26+fp*30))*CW/720;
  let sa=T>=PRIDE_CUT_IMPACT?k*(1-clamp((T-PRIDE_CUT_IMPACT)/.8,0,1)):sunA;
  // blazing arc trail carved across the sky
  if(fall>0&&T<PRIDE_CUT_IMPACT){
   ctx.save();ctx.globalCompositeOperation='lighter';
   for(let i=1;i<=22;i++){
    let g=1-i/23;if(g<=0)break;
    let q=fp*g,cp=onPath(q);
    ctx.globalAlpha=sa*g*g*.9;
    ctx.fillStyle=i%4===0?'#fff8dc':(i%2?'#ffd36e':'#ff9d2e');
    ctx.beginPath();ctx.arc(cp.x,cp.y,Math.max(1.4,sr*g*.9),0,TAU);ctx.fill();
   }
   ctx.globalAlpha=sa*.5;
   ctx.strokeStyle='#ffca6a';ctx.lineWidth=Math.max(2,sr*.22);ctx.lineCap='round';
   ctx.beginPath();
   for(let i=0;i<=12;i++){let q=fp*(i/12),cp=onPath(q);i?ctx.lineTo(cp.x,cp.y):ctx.moveTo(cp.x,cp.y)}
   ctx.stroke();
   ctx.globalAlpha=1;ctx.restore();
  }
  let sg=ctx.createRadialGradient(sx,sy,sr*.08,sx,sy,sr*2.3);
  sg.addColorStop(0,'rgba(255,255,246,'+sa+')');sg.addColorStop(.3,'rgba(255,228,128,'+(sa*.95)+')');sg.addColorStop(.66,'rgba(255,150,28,'+(sa*.5)+')');sg.addColorStop(1,'rgba(255,110,0,0)');
  ctx.fillStyle=sg;ctx.beginPath();ctx.arc(sx,sy,sr*2.3,0,TAU);ctx.fill();
  // sun spikes
  ctx.save();ctx.translate(sx,sy);ctx.rotate(-T*1.25);
  for(let i=0;i<16;i++){
   ctx.rotate(TAU/16);
   let L=sr*(i%2?1.55:2.2);
   ctx.fillStyle=i%2?'rgba(255,204,88,'+(sa*.5)+')':'rgba(255,255,236,'+(sa*.8)+')';
   ctx.beginPath();ctx.moveTo(-sr*.12,0);ctx.lineTo(0,-L);ctx.lineTo(sr*.12,0);ctx.closePath();ctx.fill();
  }
  ctx.restore();
 }
 // ascended core
 let cr=hr*(1+impact*.12);
 ctx.save();ctx.translate(px,py-lift);
 let cg=ctx.createRadialGradient(-cr*.3,-cr*.35,1,0,0,cr*1.15);
 cg.addColorStop(0,'#ffffff');cg.addColorStop(.35,'#fff3b0');cg.addColorStop(1,'#ff9d1c');
 ctx.fillStyle=cg;ctx.shadowBlur=34+impact*34;ctx.shadowColor='#ffb000';
 ctx.beginPath();ctx.arc(0,0,cr,0,TAU);ctx.fill();ctx.restore();
 // impact shockwaves from the centre
 if(impact>0){
  ctx.save();ctx.translate(cx,cy);
  for(let i=0;i<5;i++){
   let rr=Math.max(1,impact*(150+i*150)*CW/720);
   ctx.globalAlpha=(1-impact)*k*(.9-i*.12);
   ctx.strokeStyle=i%2?'#fff3b0':'#ffb000';ctx.lineWidth=5-i*.7;
   ctx.beginPath();ctx.arc(0,0,rr,0,TAU);ctx.stroke();
  }
  ctx.globalAlpha=1;ctx.restore();
 }
 // map-wide bursting explosions
 if(T>=PRIDE_CUT_IMPACT){
  let since=T-PRIDE_CUT_IMPACT,maxD=Math.hypot(CW/2,CH/2);
  for(let i=0;i<22;i++){
   let h1=Math.sin(i*12.9898)*43758.5453,h2=Math.cos(i*78.233)*12345.678;
   let fx=h1-Math.floor(h1),fy=h2-Math.floor(h2);
   let ex=(.08+fx*.84)*CW,ey=(.16+fy*.68)*CH;
   let dc=Math.hypot(ex-cx,ey-cy)/maxD;
   let age=since-(dc*.34+((i*7)%5)*.035);
   if(age<0)continue;
   let p=clamp(age/.6,0,1),fade=(1-p)*k;
   if(fade<=0)continue;
   let er=(16+p*64)*CW/720*(.7+fx*.7);
   let eg=ctx.createRadialGradient(ex,ey,0,ex,ey,er*1.9);
   eg.addColorStop(0,'rgba(255,255,242,'+fade+')');
   eg.addColorStop(.3,'rgba(255,224,120,'+(fade*.95)+')');
   eg.addColorStop(.65,'rgba(255,130,24,'+(fade*.55)+')');
   eg.addColorStop(1,'rgba(255,70,0,0)');
   ctx.fillStyle=eg;ctx.beginPath();ctx.arc(ex,ey,er*1.9,0,TAU);ctx.fill();
   ctx.globalAlpha=fade*.8;ctx.strokeStyle='#fff0b8';ctx.lineWidth=2.2*(1-p)+.5;
   for(let j=0;j<7;j++){
    let a=i*1.7+j*TAU/7,r0=er*(.45+p*.6),r1=er*(2+p*2.4);
    ctx.beginPath();ctx.moveTo(ex+Math.cos(a)*r0,ey+Math.sin(a)*r0);ctx.lineTo(ex+Math.cos(a)*r1,ey+Math.sin(a)*r1);ctx.stroke();
   }
   ctx.globalAlpha=fade*.9;ctx.strokeStyle=i%3?'#ffd36e':'#fff3c4';ctx.lineWidth=2.4*(1-p)+.6;
   ctx.beginPath();ctx.arc(ex,ey,er*(1.1+p*1.5),0,TAU);ctx.stroke();
   ctx.globalAlpha=fade;
   for(let j=0;j<5;j++){
    let a=i*1.7+j*1.256,dist=er*(1+p*2.1);
    ctx.fillStyle=j%2?'#fff6d2':'#ff9d2e';
    ctx.fillRect(ex+Math.cos(a)*dist-2,ey+Math.sin(a)*dist-2,4,4);
   }
  }
  ctx.globalAlpha=1;
 }
 // impact flash
 if(T>=PRIDE_CUT_IMPACT){
  let f=clamp(1-(T-PRIDE_CUT_IMPACT)/.45,0,1);
  if(f>0){ctx.fillStyle='rgba(255,250,228,'+(f*.72)+')';ctx.fillRect(0,0,CW,CH)}
 }
 // cinematic text
 let say=function(txt,from,to){
  let a=clamp((T-from)/.28,0,1)*clamp((to-T)/.34,0,1);
  if(a<=0)return;
  ctx.save();ctx.globalAlpha=a*k;ctx.textAlign='center';
  let pop=.9+clamp((T-from)/.36,0,1)*.1;
  ctx.translate(cx,CH*.8);ctx.scale(pop,pop);
  ctx.font='900 52px Segoe UI';
  let g=ctx.createLinearGradient(-320,0,320,0);
  g.addColorStop(0,'#fff3b0');g.addColorStop(.5,'#ffcf4d');g.addColorStop(1,'#fff3b0');
  ctx.fillStyle=g;ctx.shadowBlur=28;ctx.shadowColor='#ff9d1c';
  ctx.fillText(txt,0,0);ctx.restore();
 };
 if(T<PRIDE_CUT_IMPACT){
  say('WHO DECIDED THAT?',.7,2.7);
  say('I AM THE ONE TO DECIDE!',3.2,6.2);
 }else{
  say('SUN DOWN',PRIDE_CUT_IMPACT+.04,PRIDE_CUT_END-.3);
 }
 // skip control
 let sk=$('cineSkip');if(sk){sk.style.display='block';sk.textContent='SKIP CUTSCENE'}
 ctx.restore();
}
{const _rndC=render;render=function(){_rndC();drawPrideCut()}}


{const _uc=update;update=function(dt){if(trial2CardPending){trial2CardTimer-=dt;if(trial2CardTimer<=0)autoPickTrial2Card();else if(typeof updateTrial2CardTimerUI==='function')updateTrial2CardTimerUI();return}if(shadowSystemOpen){return}_uc(dt)}}
// Outermost damage gate: everything the player controls is ignored by void-ball allies.
{const _dmgAllyGate=damage;damage=function(t,a,x,y,l,c){if(t&&t.shadowAlly&&!_allyDamageOk)return;return _dmgAllyGate(t,a,x,y,l,c)}}

/* ===== Chapter 4 Nature Enemies ===== */
var naturePods=[],natureMists=[],thornWalls=[],rootPillars=[],thornZones=[];
function nClear(){naturePods=[];natureMists=[];thornWalls=[];rootPillars=[];thornZones=[];if(typeof blue!=='undefined')blue.rooted=0;if(typeof frostScreenT!=='undefined')frostScreenT=0;if(typeof frostScreenHpDrain!=='undefined')frostScreenHpDrain=0;if(typeof frostChargeT!=='undefined')frostChargeT=0;}
{const _r=reset;reset=function(){nClear();_r();};}
{const _c=clearTransientState;clearTransientState=function(){nClear();_c();};}

function nKeepRange(e,T,min,max){let dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1; if(d<min) return{x:dx/d,y:dy/d,power:1}; if(d>max) return{x:-dx/d,y:-dy/d,power:1}; return{x:-dy/d* (e.side||1),y:dx/d*(e.side||1),power:.35};}
function drawLeafBlade(x,y,ang,len,col){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,-4);ctx.quadraticCurveTo(len*.5,-10,len,0);ctx.quadraticCurveTo(len*.5,10,0,4);ctx.closePath();ctx.fill();ctx.strokeStyle='#eaffea';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(len-4,0);ctx.stroke();ctx.restore();}

function updateLurker(e,dt){let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1;e.aim=Math.atan2(dy,dx);e.attackCd=Math.max(0,e.attackCd-dt);e.specialCd=Math.max(0,e.specialCd-dt);e.rooted=Math.max(0,(e.rooted||0)-dt);e.swMax=e.swMax||.34;e.swing=Math.max(0,(e.swing||0)-dt);if(e.rooted>0){e.vx*=.2;e.vy*=.2;return;}if(e.hp/e.max<0.5&&!e.barrierUsed){e.barrierUsed=true;e.barrierOn=true;e.armor=0.25;e.attack=null;e.attackCd=FOES.lurker.attackCd;e.specialCd=FOES.lurker.skillCd;ring(e.x,e.y,'#8ff0a0',e.r+46,'plain');burst(e.x,e.y,'#8ff0a0',30,9,'leaf');texts.push({x:e.x,y:e.y-e.r-24,text:'VINE BARRIER · -25% DMG',color:'#9dffad',life:1.4});sfx('skill');}let a=e.attack;
 if(a){a.t-=dt; if(a.k==='vinesword'){ if(!a.hit&&a.t<=a.wind*.35){a.hit=true; let dd=Math.hypot(T.x-e.x,T.y-e.y),off=Math.atan2(Math.sin(Math.atan2(T.y-e.y,T.x-e.x)-e.aim),Math.cos(Math.atan2(T.y-e.y,T.x-e.x)-e.aim)); if(dd<=e.r+T.r+58&&Math.abs(off)<0.75){ if(T===blue&&equippedSkin==='chrono'&&chronoBarrier>0){barrierBlock(Math.atan2(blue.y-e.y,blue.x-e.x));} else { hostileHit(T,FOES.lurker.dmg,T.x,T.y,'VINE SWORD','#7ee081'); 
      if(T===blue&&poisonBlocked()){ring(T.x,T.y,'#c7ff35',60,'leaf');texts.push({x:T.x,y:T.y-38,text:equippedSkin==='toxic'?'POISON IMMUNE':'POISON BLOCKED',color:'#c7ff35',life:.85});}
      else { if(!poisoned.find(p=>p.target===T))poisoned.push({target:T,life:2,tick:0,ticks:0,maxTicks:2});ring(T.x,T.y,'#8cff9c',90,'leaf');burst(T.x,T.y,'#8cff9c',14,5,'leaf');texts.push({x:T.x,y:T.y-38,text:'POISONED',color:'#8cff9c',life:.8}); if(T===blue&&equippedSkin==='insecthashira') ihReflectPoison(e);} } } e.swing=e.swMax;enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:e.r+46,arc:1.15,life:.3,max:.3,big:true,color:'#7ee081',core:'#eaffea',glow:'#39c96a',accent:'#baffc2'}); burst(e.x+Math.cos(e.aim)*(e.r+26),e.y+Math.sin(e.aim)*(e.r+26),'#8ff0a0',10,5,'leaf'); sfx('vine'); } if(a.t<=0)e.attack=null; return; }
 if(a.k==='snare'){ if(a.t<=0){enemyShots.push({src:e,x:e.x+Math.cos(e.aim)*(e.r+18),y:e.y+Math.sin(e.aim)*(e.r+18),vx:Math.cos(e.aim)*9.5,vy:Math.sin(e.aim)*9.5,life:1.9,r:26,damage:8,label:'VINE WAVE',wave:true,ang:e.aim,rootSnare:true,color:'#7ee081',glow:'#39c96a',core:'#eaffea'}); e.swing=e.swMax;enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:e.r+52,arc:1.35,life:.32,max:.32,big:true,color:'#7ee081',core:'#eaffea',glow:'#39c96a',accent:'#baffc2'}); ring(e.x,e.y,'#8cff9c',70,'plain'); burst(e.x,e.y,'#8cff9c',12,4,'leaf'); sfx('root'); e.attack=null;} return; }
 }
 if(e.specialCd<=0&&d>120&&d<420){e.attack={k:'snare',t:.35,wind:.35};e.specialCd=FOES.lurker.skillCd; texts.push({x:e.x,y:e.y-e.r-18,text:'ROOT SNARE',color:'#9dffad',life:.7}); return;}
 if(e.attackCd<=0&&d<=e.r+T.r+64){e.attack={k:'vinesword',t:.45,wind:.45,hit:false};e.attackCd=FOES.lurker.attackCd; ring(e.x,e.y,'#7ee081',50,'plain');}
}
function updateSkirmisher(e,dt){
 let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y;e.aim=Math.atan2(dy,dx);
 e.teleCd=(e.teleCd===undefined?1.4:e.teleCd)-dt;
 let a=e.attack;
 if(a){a.t-=dt;
  if(a.k==='barrage'){
   if(Math.random()<.6){let q=Math.random()*TAU,rr=e.r+6+Math.random()*12;particles.push({x:e.x+Math.cos(q)*rr,y:e.y+Math.sin(q)*rr,vx:-Math.cos(q)*2,vy:-Math.sin(q)*2,life:.3,max:.3,size:1.4+Math.random()*2,color:Math.random()<.5?'#9dff26':'#eaffd0',shape:'spark'})}
   if(a.t<=0){
    for(let i=-1;i<=1;i++){let ang=e.aim+i*.24,spd=8.5;
     enemyShots.push({src:e,x:e.x+Math.cos(ang)*(e.r+12),y:e.y+Math.sin(ang)*(e.r+12),vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,life:2.6,r:6,damage:8,label:'VENOM SHOT',poison:true,color:'#9dff26',glow:'#55c900',core:'#eaffd0'});
     burst(e.x+Math.cos(ang)*(e.r+10),e.y+Math.sin(ang)*(e.r+10),'#9dff26',6,3,'spark')}
    ring(e.x,e.y,'#9dff26',e.r+40,'plain');sfx('spore');e.attack=null;e.teleCd=2.6+Math.random()*1.6;
   }}
  return;
 }
 if(e.teleCd<=0){
  let ang=Math.random()*TAU,dist=150+Math.random()*90;
  let nx=clamp(T.x+Math.cos(ang)*dist,e.r+36,W-e.r-36),ny=clamp(T.y+Math.sin(ang)*dist,e.r+36,H-e.r-36);
  burst(e.x,e.y,'#8cff9c',16,6,'leaf');ring(e.x,e.y,'#2fd36a',e.r+30,'plain');
  e.x=nx;e.y=ny;e.vx=0;e.vy=0;e.aim=Math.atan2(T.y-e.y,T.x-e.x);
  burst(e.x,e.y,'#baffc2',16,7,'spark');ring(e.x,e.y,'#8cff9c',e.r+46,'plain');
  sfx('dash');e.attack={k:'barrage',t:.55,wind:.55};e.teleCd=1.2;
 }
}
function drawSkirmisher(e){
 // Feral weaponless Skirmisher: mossy thorn beast with snarling maw (nature palette).
 let t=elapsed,a=e.aim||0;
 let jaw=e.attack&&e.attack.k==='barrage'?Math.min(1,Math.max(0,1-(e.attack.t/(e.attack.wind||1)))):0;
 let pulse=.5+.5*Math.sin(t*3.2);
 ctx.save();ctx.translate(e.x,e.y);
 ctx.save();ctx.globalCompositeOperation='lighter';
 let ag=ctx.createRadialGradient(0,0,e.r*.45,0,0,e.r*2.1);
 ag.addColorStop(0,'rgba(150,255,140,'+(.25+.12*pulse).toFixed(3)+')');
 ag.addColorStop(.5,'rgba(70,180,90,'+(.12+.05*pulse).toFixed(3)+')');
 ag.addColorStop(1,'rgba(10,40,18,0)');
 ctx.fillStyle=ag;ctx.beginPath();ctx.arc(0,0,e.r*2.1,0,TAU);ctx.fill();
 ctx.strokeStyle='rgba(150,255,160,'+(.08+.06*pulse).toFixed(3)+')';ctx.lineWidth=2;
 for(let i=0;i<8;i++){let ang=t*.5+i*TAU/8;ctx.beginPath();ctx.moveTo(Math.cos(ang)*(e.r+9),Math.sin(ang)*(e.r+9));ctx.lineTo(Math.cos(ang)*(e.r+20+6*pulse),Math.sin(ang)*(e.r+20+6*pulse));ctx.stroke();}
 ctx.restore();
 ctx.shadowBlur=14;ctx.shadowColor='#2fd36a';
 for(let i=0;i<7;i++){let ang=t*.9+i*TAU/7,l=e.r*.8+5*Math.sin(t*2.6+i*1.7);drawLeafBlade(Math.cos(ang)*(e.r-7),Math.sin(ang)*(e.r-7),ang,l,i%2?'#2aa85a':'#39c96a');}
 ctx.shadowBlur=26;ctx.shadowColor='#38e07a';
 let g=ctx.createRadialGradient(-e.r*.28,-e.r*.3,2,0,0,e.r);g.addColorStop(0,'#a8e07f');g.addColorStop(.32,'#57a85c');g.addColorStop(.68,'#2a6b42');g.addColorStop(1,'#14260f');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);ctx.fill();
 ctx.shadowBlur=0;
 ctx.strokeStyle='#0e2a12';ctx.lineWidth=3;ctx.stroke();
 ctx.strokeStyle='rgba(170,255,195,.9)';ctx.lineWidth=1.6;ctx.stroke();
 ctx.strokeStyle='rgba(150,255,180,'+(.35+.25*pulse).toFixed(3)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,e.r+6+2*Math.sin(t*3),0,TAU);ctx.stroke();
 ctx.fillStyle='rgba(200,255,215,'+(.2+.18*pulse).toFixed(3)+')';ctx.beginPath();ctx.arc(0,0,e.r*.46,0,TAU);ctx.fill();
 ctx.strokeStyle='rgba(160,255,190,'+(.4+.3*pulse).toFixed(3)+')';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,e.r*.62,t*1.4,t*1.4+Math.PI*1.2);ctx.stroke();
 let ex=Math.cos(a)*e.r*.36,ey=Math.sin(a)*e.r*.36,epx=Math.cos(a+Math.PI/2)*e.r*.28,epy=Math.sin(a+Math.PI/2)*e.r*.28;
 for(let s=-1;s<=1;s+=2){ctx.save();ctx.translate(ex+epx*s,ey+epy*s);ctx.rotate(a);ctx.shadowBlur=16;ctx.shadowColor='#eaff9a';ctx.fillStyle='#c8ff7a';ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(0,-3.8,7,0);ctx.quadraticCurveTo(0,3.8,-6,0);ctx.fill();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(2,0,1.7,0,TAU);ctx.fill();ctx.restore();}
 ctx.shadowBlur=0;
 ctx.shadowBlur=12;ctx.shadowColor='#5fe88a';ctx.strokeStyle='#8dffb0';ctx.lineWidth=1.5;
 for(let i=0;i<8;i++){let ang=t*.35+i*TAU/8;ctx.beginPath();ctx.moveTo(Math.cos(ang)*(e.r-2),Math.sin(ang)*(e.r-2));ctx.lineTo(Math.cos(ang)*(e.r+6),Math.sin(ang)*(e.r+6));ctx.stroke();}
 ctx.shadowBlur=0;
 if(jaw>0.03){
  ctx.save();ctx.rotate(a);
  let mx=Math.cos(a)*e.r*.42,my=Math.sin(a)*e.r*.42,ry=(0.3+jaw*0.7)*e.r;
  ctx.fillStyle='#0a2412';ctx.beginPath();ctx.ellipse(mx,0,e.r*.27,ry,0,0,TAU);ctx.fill();
  ctx.fillStyle='#9dff26';ctx.shadowBlur=12;ctx.shadowColor='#b6ffcb';ctx.beginPath();ctx.ellipse(mx,0,e.r*.2,ry*.45,0,0,TAU);ctx.fill();
  let dirx=Math.cos(a),diry=Math.sin(a),px3=-diry,py3=dirx;
  for(let i=0;i<5;i++){let off=(i-2)*0.42;let bx1=mx+dirx*e.r*.2+px3*off,by1=my+diry*e.r*.2+py3*off;let bx2=mx-dirx*e.r*.2+px3*off,by2=my-diry*e.r*.2+py3*off;let tx=mx+dirx*(e.r*.2+6)+px3*off,ty=my+diry*(e.r*.2+6)+py3*off;ctx.beginPath();ctx.moveTo(bx1,by1);ctx.lineTo(tx,ty);ctx.lineTo(bx2,by2);ctx.closePath();ctx.fill();}
  ctx.restore();
 }
 if(e.barrierOn){ctx.save();ctx.strokeStyle='#5fe88a';ctx.lineWidth=3;ctx.shadowBlur=18;ctx.shadowColor='#2fd36a';ctx.globalAlpha=.75+.15*Math.sin(t*5);ctx.beginPath();ctx.arc(0,0,e.r+34,0,TAU);ctx.stroke();ctx.restore();ctx.globalAlpha=1;}
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);ctx.fill();}
 ctx.restore();}
function drawLurker(e){
 // Locked nature palette: glowing green / dark green, never tinted by the player's skin.
 let t=elapsed,a=e.aim||0;
 let sw=.14*Math.sin(t*1.7);
 if(e.attack&&(e.attack.k==='vinesword'||e.attack.k==='snare')){let k=clamp(1-e.attack.t/e.attack.wind,0,1);sw=(e.attack.k==='vinesword'&&e.attack.hit)?(-1.4+2.8*clamp(e.swing/(e.swMax||.34),0,1)):(-.18-1.05*k);}
 else if(e.swing>0)sw=-1.4+2.8*clamp(e.swing/(e.swMax||.34),0,1);
 let pulse=.5+.5*Math.sin(t*3.2);
 ctx.save();ctx.translate(e.x,e.y);
 // outer additive aura
 ctx.save();ctx.globalCompositeOperation='lighter';
 let ag=ctx.createRadialGradient(0,0,e.r*.45,0,0,e.r*2.1);
 ag.addColorStop(0,'rgba(110,240,150,'+(.3+.14*pulse).toFixed(3)+')');
 ag.addColorStop(.5,'rgba(40,170,90,'+(.14+.06*pulse).toFixed(3)+')');
 ag.addColorStop(1,'rgba(8,50,22,0)');
 ctx.fillStyle=ag;ctx.beginPath();ctx.arc(0,0,e.r*2.1,0,TAU);ctx.fill();
 ctx.strokeStyle='rgba(130,255,165,'+(.1+.08*pulse).toFixed(3)+')';ctx.lineWidth=2;
 for(let i=0;i<8;i++){let ang=t*.5+i*TAU/8;ctx.beginPath();ctx.moveTo(Math.cos(ang)*(e.r+9),Math.sin(ang)*(e.r+9));ctx.lineTo(Math.cos(ang)*(e.r+20+6*pulse),Math.sin(ang)*(e.r+20+6*pulse));ctx.stroke();}
 ctx.restore();
 // glowing root tendrils
 ctx.shadowBlur=14;ctx.shadowColor='#2fd36a';
 for(let i=0;i<5;i++){let ang=t*.85+i*TAU/5,l=e.r*.6+4*Math.sin(t*2.4+i*1.3);drawLeafBlade(Math.cos(ang)*(e.r-6),Math.sin(ang)*(e.r-6),ang,l,i%2?'#2aa85a':'#39c96a');}
 // luminous leaf armour
 ctx.shadowBlur=18;ctx.shadowColor='#39e07a';
 for(let i=0;i<6;i++){let ang=t*.35+i*TAU/6;drawLeafBlade(Math.cos(ang)*e.r*.48,Math.sin(ang)*e.r*.48,ang,e.r*.98,i%2?'#2e8f4e':'#4fbf6d');}
 // glowing body
 ctx.shadowBlur=30;ctx.shadowColor='#38e07a';
 let g=ctx.createRadialGradient(-e.r*.28,-e.r*.3,2,0,0,e.r);g.addColorStop(0,'#b8ffcb');g.addColorStop(.32,'#57d47a');g.addColorStop(.68,'#22874a');g.addColorStop(1,'#0c2a16');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);ctx.fill();
 ctx.shadowBlur=0;
 ctx.strokeStyle='#0e3a20';ctx.lineWidth=3;ctx.stroke();
 ctx.strokeStyle='rgba(170,255,195,.9)';ctx.lineWidth=1.6;ctx.stroke();
 // halo ring
 ctx.strokeStyle='rgba(150,255,180,'+(.35+.25*pulse).toFixed(3)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,e.r+6+2*Math.sin(t*3),0,TAU);ctx.stroke();
 // luminous inner core
 ctx.fillStyle='rgba(200,255,215,'+(.2+.18*pulse).toFixed(3)+')';ctx.beginPath();ctx.arc(0,0,e.r*.46,0,TAU);ctx.fill();
 ctx.strokeStyle='rgba(160,255,190,'+(.4+.3*pulse).toFixed(3)+')';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,e.r*.62,t*1.4,t*1.4+Math.PI*1.2);ctx.stroke();
 // glowing eyes · no black outlines
 let ex=Math.cos(a)*e.r*.36,ey=Math.sin(a)*e.r*.36,px=Math.cos(a+Math.PI/2)*e.r*.28,py=Math.sin(a+Math.PI/2)*e.r*.28;
 for(let s=-1;s<=1;s+=2){ctx.save();ctx.translate(ex+px*s,ey+py*s);ctx.rotate(a);ctx.shadowBlur=16;ctx.shadowColor='#b6ffcb';ctx.fillStyle='#d9ffe4';ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(0,-3.8,7,0);ctx.quadraticCurveTo(0,3.8,-6,0);ctx.fill();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(2,0,1.7,0,TAU);ctx.fill();ctx.restore();}
 ctx.shadowBlur=0;
 // glowing thorn collar
 ctx.shadowBlur=12;ctx.shadowColor='#5fe88a';ctx.strokeStyle='#8dffb0';ctx.lineWidth=1.5;
 for(let i=0;i<8;i++){let ang=t*.35+i*TAU/8;ctx.beginPath();ctx.moveTo(Math.cos(ang)*(e.r-2),Math.sin(ang)*(e.r-2));ctx.lineTo(Math.cos(ang)*(e.r+6),Math.sin(ang)*(e.r+6));ctx.stroke();}
 ctx.shadowBlur=0;
 // vine barrier
 if(e.barrierOn){ctx.save();ctx.strokeStyle='#5fe88a';ctx.lineWidth=3;ctx.shadowBlur=18;ctx.shadowColor='#2fd36a';ctx.globalAlpha=.75+.15*Math.sin(t*5);ctx.beginPath();ctx.arc(0,0,e.r+34,0,TAU);ctx.stroke();ctx.restore();ctx.globalAlpha=1;}
 // vine-sword arm + glowing leaf blade
 if(!e.noWeapon&&e.type!=='skirmisher'){let sa=a+sw,bx=Math.cos(sa)*(e.r-3),by=Math.sin(sa)*(e.r-3);
 ctx.shadowBlur=14;ctx.shadowColor='#2fd36a';ctx.strokeStyle='#2aa85a';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(Math.cos(sa)*(e.r*.55),Math.sin(sa)*(e.r*.55));ctx.lineTo(bx,by);ctx.stroke();
 ctx.save();ctx.translate(bx,by);ctx.rotate(sa);
 ctx.strokeStyle='#3a5f2a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(9,0);ctx.stroke();
 ctx.shadowBlur=12;ctx.shadowColor='#8dffb0';ctx.strokeStyle='#b6ffcb';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(10,-7);ctx.lineTo(10,7);ctx.stroke();
 drawLeafBlade(11,0,0,e.r*.92,'#5fe88a');
 ctx.restore();ctx.shadowBlur=0;}
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);ctx.fill();}
 ctx.restore();}

/* ===== THORN SPLITTER · Vine Lurker body + Pulse Breaker hammer ===== */
const TS_AOE=110, TS_SMASH_DMG=30, TS_SPLIT_COUNT=5, TS_SPLIT_DMG=8;
function thornSplitterSmash(e,T){let R=TS_AOE;e.swing=.3;e.swingMax=.3;
 ring(e.x,e.y,'#8dffb0',R,'plain');ring(e.x,e.y,'#39c96a',R*.62,'plain');ring(e.x,e.y,'#eaffea',R*.3,'plain');
 burst(e.x,e.y,'#8dffb0',24,9,'leaf');burst(e.x,e.y,'#4fbf6d',18,7,'spark');burst(e.x,e.y,'#7a5a3a',10,5,'square');
 shake=Math.max(shake,16);sfx('warden');
 let dd=Math.hypot(blue.x-e.x,blue.y-e.y);if(dd<=R+blue.r*.5){
   if(meleeParried(e,R)){doParry((e.x+blue.x)/2,(e.y+blue.y)/2,e);return;}
   if(equippedSkin==='chrono'&&chronoBarrier>0){barrierBlock(Math.atan2(blue.y-e.y,blue.x-e.x));return;}
   hostileHit(blue,TS_SMASH_DMG,blue.x,blue.y,'THORN SMASH','#8dffb0'); }}
function thornSplitBurst(e){let n=TS_SPLIT_COUNT;ring(e.x,e.y,'#8dffb0',e.r+30,'plain');burst(e.x,e.y,'#8dffb0',14,6,'leaf');burst(e.x,e.y,'#39c96a',10,4,'spark');
 for(let i=0;i<n;i++){let spawn=Math.random()*TAU,fire=Math.random()*TAU,spd=14,ox=Math.cos(spawn)*(e.r*.65),oy=Math.sin(spawn)*(e.r*.65);
   enemyShots.push({src:e,x:e.x+ox,y:e.y+oy,vx:Math.cos(fire)*spd,vy:Math.sin(fire)*spd,life:1.5,r:5,damage:TS_SPLIT_DMG,label:'SPLIT THORN',splitThorn:true,color:'#8dffb0',glow:'#2fd36a',core:'#eaffea'}); }
 sfx('thorn');texts.push({x:e.x,y:e.y-e.r-20,text:'SPLIT THORNS',color:'#baffc2',life:.7});}
function updateThornSplitter(e,dt){let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1;e.aim=Math.atan2(dy,dx);e.attackCd=Math.max(0,(e.attackCd||0)-dt);e.swing=Math.max(0,(e.swing||0)-dt);let a=e.attack;
 if(a){a.t-=dt; if(a.k==='smash'){ if(!a.hit&&a.t<=0){a.hit=true; thornSplitterSmash(e,T);} if(a.t<=0)e.attack=null; } else if(a.t<=0)e.attack=null; return; }
 // pure melee: 1s hammer charge → ground smash
 if(e.attackCd<=0&&d<=e.r+T.r+52){e.attack={k:'smash',t:1.0,wind:1.0,hit:false};e.attackCd=FOES.thornsplitter.attackCd||3;ring(e.x,e.y,'#8dffb0',46,'plain');texts.push({x:e.x,y:e.y-e.r-18,text:'THORN SMASH',color:'#baffc2',life:.6});}}
function drawThornSplitter(e){
 // Vine Lurker model · fixed green / dark-green palette · Pulse Breaker hammer
 let t=elapsed,a=e.aim||0;
 let pulse=.5+.5*Math.sin(t*3.2);
 ctx.save();ctx.translate(e.x,e.y);
 // outer additive aura
 ctx.save();ctx.globalCompositeOperation='lighter';
 let ag=ctx.createRadialGradient(0,0,e.r*.45,0,0,e.r*2.1);
 ag.addColorStop(0,'rgba(110,240,150,'+(.3+.14*pulse).toFixed(3)+')');
 ag.addColorStop(.5,'rgba(40,170,90,'+(.14+.06*pulse).toFixed(3)+')');
 ag.addColorStop(1,'rgba(8,50,22,0)');
 ctx.fillStyle=ag;ctx.beginPath();ctx.arc(0,0,e.r*2.1,0,TAU);ctx.fill();
 ctx.strokeStyle='rgba(130,255,165,'+(.1+.08*pulse).toFixed(3)+')';ctx.lineWidth=2;
 for(let i=0;i<8;i++){let ang=t*.5+i*TAU/8;ctx.beginPath();ctx.moveTo(Math.cos(ang)*(e.r+9),Math.sin(ang)*(e.r+9));ctx.lineTo(Math.cos(ang)*(e.r+20+6*pulse),Math.sin(ang)*(e.r+20+6*pulse));ctx.stroke();}
 ctx.restore();
 // glowing root tendrils
 ctx.shadowBlur=14;ctx.shadowColor='#2fd36a';
 for(let i=0;i<5;i++){let ang=t*.85+i*TAU/5,l=e.r*.6+4*Math.sin(t*2.4+i*1.3);drawLeafBlade(Math.cos(ang)*(e.r-6),Math.sin(ang)*(e.r-6),ang,l,i%2?'#2aa85a':'#39c96a');}
 // luminous leaf armour
 ctx.shadowBlur=18;ctx.shadowColor='#39e07a';
 for(let i=0;i<6;i++){let ang=t*.35+i*TAU/6;drawLeafBlade(Math.cos(ang)*e.r*.48,Math.sin(ang)*e.r*.48,ang,e.r*.98,i%2?'#2e8f4e':'#4fbf6d');}
 // glowing body
 ctx.shadowBlur=30;ctx.shadowColor='#38e07a';
 let g=ctx.createRadialGradient(-e.r*.28,-e.r*.3,2,0,0,e.r);g.addColorStop(0,'#b8ffcb');g.addColorStop(.32,'#57d47a');g.addColorStop(.68,'#22874a');g.addColorStop(1,'#0c2a16');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);ctx.fill();
 ctx.shadowBlur=0;
 ctx.strokeStyle='#0e3a20';ctx.lineWidth=3;ctx.stroke();
 ctx.strokeStyle='rgba(170,255,195,.9)';ctx.lineWidth=1.6;ctx.stroke();
 // halo ring
 ctx.strokeStyle='rgba(150,255,180,'+(.35+.25*pulse).toFixed(3)+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,e.r+6+2*Math.sin(t*3),0,TAU);ctx.stroke();
 // luminous inner core
 ctx.fillStyle='rgba(200,255,215,'+(.2+.18*pulse).toFixed(3)+')';ctx.beginPath();ctx.arc(0,0,e.r*.46,0,TAU);ctx.fill();
 ctx.strokeStyle='rgba(160,255,190,'+(.4+.3*pulse).toFixed(3)+')';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,e.r*.62,t*1.4,t*1.4+Math.PI*1.2);ctx.stroke();
 // glowing eyes · no black outlines
 let ex=Math.cos(a)*e.r*.36,ey=Math.sin(a)*e.r*.36,px=Math.cos(a+Math.PI/2)*e.r*.28,py=Math.sin(a+Math.PI/2)*e.r*.28;
 for(let s=-1;s<=1;s+=2){ctx.save();ctx.translate(ex+px*s,ey+py*s);ctx.rotate(a);ctx.shadowBlur=16;ctx.shadowColor='#b6ffcb';ctx.fillStyle='#d9ffe4';ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(0,-3.8,7,0);ctx.quadraticCurveTo(0,3.8,-6,0);ctx.fill();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(2,0,1.7,0,TAU);ctx.fill();ctx.restore();}
 ctx.shadowBlur=0;
 // glowing thorn collar
 ctx.shadowBlur=12;ctx.shadowColor='#5fe88a';ctx.strokeStyle='#8dffb0';ctx.lineWidth=1.5;
 for(let i=0;i<8;i++){let ang=t*.35+i*TAU/8;ctx.beginPath();ctx.moveTo(Math.cos(ang)*(e.r-2),Math.sin(ang)*(e.r-2));ctx.lineTo(Math.cos(ang)*(e.r+6),Math.sin(ang)*(e.r+6));ctx.stroke();}
 ctx.shadowBlur=0;
 // vine barrier
 if(e.barrierOn){ctx.save();ctx.strokeStyle='#5fe88a';ctx.lineWidth=3;ctx.shadowBlur=18;ctx.shadowColor='#2fd36a';ctx.globalAlpha=.75+.15*Math.sin(t*5);ctx.beginPath();ctx.arc(0,0,e.r+34,0,TAU);ctx.stroke();ctx.restore();ctx.globalAlpha=1;}
 // ---- Pulse Breaker hammer arm + head · swing animation ----
 let R=e.r,charging=!!(e.attack&&e.attack.k==='smash'),prog=charging?clamp(1-e.attack.t/(e.attack.wind||1),0,1):0,off;
 if(charging){let armPull=clamp(prog/.35,0,1);off=armPull*-2.6+.85+Math.sin(t*60)*.03*(1+prog*3);}
 else if(e.swing>0){let hSw=e.swing/(e.swingMax||.3),q=1-hSw;off=-1.75+(q<.6?1.85*Math.pow(q/.6,2):1.85+.75*((q-.6)/.4));}
 else off=.85+Math.sin(t*2)*.04;
 let ang=a+off;
 ctx.save();ctx.rotate(ang);
 ctx.shadowBlur=10+prog*18;ctx.shadowColor='#7ed957';ctx.strokeStyle='#5c9a52';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(R-3,0);ctx.lineTo(R+34,0);ctx.stroke();
 ctx.strokeStyle='#0f2a18';ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(R-3,0);ctx.lineTo(R+34,0);ctx.stroke();
 ctx.strokeStyle='#baffc2';ctx.lineWidth=1.6;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(R+2+i*5,-2.8);ctx.lineTo(R+2+i*5,2.8);ctx.stroke();}
 ctx.translate(R+38,0);ctx.shadowBlur=16+prog*26+(e.swing>0?20:0);ctx.fillStyle='#14301f';ctx.strokeStyle='#8cdc9a';ctx.lineWidth=2.6;
 ctx.beginPath();ctx.moveTo(-9,-13);ctx.lineTo(9,-13);ctx.lineTo(12,-9);ctx.lineTo(12,9);ctx.lineTo(9,13);ctx.lineTo(-9,13);ctx.lineTo(-12,9);ctx.lineTo(-12,-9);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle='#baffc2';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-12,-6);ctx.lineTo(12,-6);ctx.moveTo(-12,6);ctx.lineTo(12,6);ctx.stroke();
 if(prog>0){ctx.globalAlpha=.2+.45*prog;ctx.fillStyle='#7ed957';ctx.beginPath();ctx.arc(0,0,16+prog*10,0,TAU);ctx.fill();ctx.globalAlpha=1;}
 ctx.restore();
 // slam shockwave telegraph while charging
 if(charging){let k=prog;ctx.save();ctx.strokeStyle='#baffc2';ctx.globalAlpha=.15+.3*k;ctx.lineWidth=3;ctx.setLineDash([8,8]);ctx.beginPath();ctx.arc(0,0,TS_AOE*k,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;ctx.restore();}
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);ctx.fill();}
 ctx.restore();}

function updateSpore(e,dt){let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1;e.aim=Math.atan2(dy,dx);e.attackCd=Math.max(0,e.attackCd-dt);e.specialCd=Math.max(0,e.specialCd-dt);let a=e.attack;
 if(a){a.t-=dt; if(a.k==='lob'){ if(a.t<=0){ naturePods.push({src:e,x:e.x,y:e.y,tx:a.tx,ty:a.ty,t:0,dur:.7,r:90}); ring(e.x,e.y,'#b8ff7a',40,'plain'); sfx('spore'); e.attack=null;} return; }
  if(a.k==='burst'){ if(!a.done){a.done=true; for(let i=0;i<6;i++){let ang=i*TAU/6; enemyShots.push({src:e,x:e.x+Math.cos(ang)*(e.r+10),y:e.y+Math.sin(ang)*(e.r+10),vx:Math.cos(ang)*6.5,vy:Math.sin(ang)*6.5,life:1.8,r:6,damage:8,label:'SPORE',sporeShot:true,color:'#d8ff8a',glow:'#8bcf3a'});} burst(e.x,e.y,'#d8ff8a',18,6,'leaf'); ring(e.x,e.y,'#d8ff8a',90,'plain'); sfx('spore'); }
    if(a.t<=0)e.attack=null; return; }
 }
 if(e.specialCd<=0&&d<260){e.attack={k:'burst',t:.5,wind:.5,done:false};e.specialCd=FOES.spore.skillCd; texts.push({x:e.x,y:e.y-e.r-18,text:'BURST BLOOM',color:'#d8ff8a',life:.7}); return;}
 if(e.attackCd<=0&&d>120&&d<520){e.attack={k:'lob',t:.55,wind:.55,tx:T.x,ty:T.y};e.attackCd=FOES.spore.attackCd; ring(e.x,e.y,'#9fe85a',45,'plain');}
}
function drawSpore(e){let t=elapsed,a=e.aim||0,p=1+.08*Math.sin(t*4); ctx.save();ctx.translate(e.x,e.y); ctx.shadowBlur=18;ctx.shadowColor='#8bcf3a'; let g=ctx.createRadialGradient(-e.r*.2,-e.r*.4,2,0,0,e.r*p); g.addColorStop(0,'#efffb0'); g.addColorStop(.6,'#9edc52'); g.addColorStop(1,'#4d7f1f'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,e.r*p,0,TAU); ctx.fill(); ctx.shadowBlur=0; ctx.strokeStyle='#d9ff9a';ctx.lineWidth=2;ctx.stroke();
 for(let i=0;i<5;i++){let ang=i*TAU/5+t*.6,rr=e.r*.55; ctx.fillStyle=i%2?'#d8ff8a':'#7fc93a'; ctx.beginPath(); ctx.arc(Math.cos(ang)*rr,Math.sin(ang)*rr,4.5,0,TAU); ctx.fill(); }
 ctx.save();ctx.rotate(a);ctx.fillStyle='#5f8a2a';ctx.fillRect(e.r-2,-5,14,10);ctx.restore();
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(0,0,e.r*p,0,TAU);ctx.fill();}
 ctx.restore();}

function updateThornSentinel(e,dt){let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1;e.aim=Math.atan2(dy,dx);e.attackCd=Math.max(0,e.attackCd-dt);e.specialCd=Math.max(0,e.specialCd-dt);let a=e.attack;
 if(a){a.t-=dt; if(a.k==='shot'){ if(a.t<=0){enemyShots.push({src:e,x:e.x+Math.cos(e.aim)*(e.r+16),y:e.y+Math.sin(e.aim)*(e.r+16),vx:Math.cos(e.aim)*16,vy:Math.sin(e.aim)*16,life:1.6,r:5,damage:9,label:'THORN SHOT',thornShot:true,color:'#d8ffbf',glow:'#7ed957'}); burst(e.x+Math.cos(e.aim)*(e.r+10),e.y+Math.sin(e.aim)*(e.r+10),'#d8ffbf',8,4,'spark'); sfx('thorn'); e.attack=null;} return; }
  if(a.k==='wall'){ if(!a.done){a.done=true; thornWalls.push({owner:e,x:e.x+Math.cos(e.aim)*(e.r+40),y:e.y+Math.sin(e.aim)*(e.r+40),ang:e.aim,life:2.5,max:2.5,w:110}); ring(e.x,e.y,'#8ef59a',80,'plain'); burst(e.x,e.y,'#baffc2',14,5,'leaf'); sfx('root'); texts.push({x:e.x,y:e.y-e.r-18,text:'THORN BARRIER',color:'#baffc2',life:.7}); } if(a.t<=0)e.attack=null; return; }
 }
 if(e.specialCd<=0&&d<420){e.attack={k:'wall',t:.35,wind:.35,done:false};e.specialCd=FOES.thornsentinel.skillCd; return;}
 if(e.attackCd<=0&&d<560){e.attack={k:'shot',t:.25,wind:.25};e.attackCd=FOES.thornsentinel.attackCd;}
}
function drawThornSentinel(e){let t=elapsed,a=e.aim||0; ctx.save();ctx.translate(e.x,e.y); ctx.shadowBlur=16;ctx.shadowColor='#5ecf72'; let g=ctx.createRadialGradient(-e.r*.2,-e.r*.3,2,0,0,e.r); g.addColorStop(0,'#b7ffbf');g.addColorStop(1,'#2f7d43'); ctx.fillStyle=g; ctx.beginPath(); for(let i=0;i<8;i++){let ang=i*TAU/8,rr=e.r*(i%2?1:.72); ctx.lineTo(Math.cos(ang)*rr,Math.sin(ang)*rr);} ctx.closePath(); ctx.fill(); ctx.strokeStyle='#ddffe2';ctx.lineWidth=2;ctx.stroke(); ctx.shadowBlur=0;
 ctx.save();ctx.rotate(a); ctx.fillStyle='#5c8f42'; ctx.fillRect(e.r-4,-4,18,8); ctx.fillStyle='#d8ffbf'; ctx.beginPath(); ctx.moveTo(e.r+14,0); ctx.lineTo(e.r+24,-4); ctx.lineTo(e.r+24,4); ctx.closePath(); ctx.fill(); ctx.restore();
 ctx.fillStyle='#173d20'; ctx.beginPath(); ctx.arc(Math.cos(a-.4)*e.r*.3,Math.sin(a-.4)*e.r*.3,2.8,0,TAU); ctx.arc(Math.cos(a+.4)*e.r*.3,Math.sin(a+.4)*e.r*.3,2.8,0,TAU); ctx.fill();
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);ctx.fill();}
 ctx.restore();}

function updateGroveWarden(e,dt){let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1;e.aim=Math.atan2(dy,dx);e.attackCd=Math.max(0,e.attackCd-dt);e.specialCd=Math.max(0,e.specialCd-dt);e.healCd=Math.max(0,(e.healCd||0)-dt);let a=e.attack;
 if(a){a.t-=dt; if(a.k==='slam'){ if(!a.hit&&a.t<=a.wind*.3){a.hit=true; let R=220; ring(e.x,e.y,'#9effb3',R,'plain'); ring(e.x,e.y,'#5ed67e',R*.6,'plain'); burst(e.x,e.y,'#b9ffcc',24,8,'leaf'); burst(e.x,e.y,'#7a5a3a',10,5,'square'); shake=Math.max(shake,14); sfx('warden'); if(Math.hypot(T.x-e.x,T.y-e.y)<=R+T.r*.5){ if(!(T===blue&&equippedSkin==='chrono'&&chronoBarrier>0)) hostileHit(T,18,T.x,T.y,'ROOT SLAM','#8fffab'); else barrierBlock(Math.atan2(blue.y-e.y,blue.x-e.x)); } }
   if(a.t<=0)e.attack=null; return; }
  if(a.k==='pillars'){ if(!a.done){a.done=true; for(let i=0;i<3;i++){let ang=e.aim+(i-1)*0.8, dist=120+i*20; rootPillars.push({x:clamp(e.x+Math.cos(ang)*dist,70,W-70),y:clamp(e.y+Math.sin(ang)*dist,70,H-70),r:28,life:6,max:6,hp:45,maxHp:45}); } ring(e.x,e.y,'#8fffab',120,'plain'); burst(e.x,e.y,'#9dffb8',16,6,'leaf'); sfx('root'); texts.push({x:e.x,y:e.y-e.r-22,text:'ROOT WALL',color:'#baffc2',life:.8}); } if(a.t<=0)e.attack=null; return; }
 }
 if(e.healCd<=0 && e.hp/e.max<.6){ e.healCd=16; let healed=false; if(ihHealBlocked(e)){texts.push({x:e.x,y:e.y-e.r-26,text:'HEAL BLOCKED',color:'#c084fc',life:.8})}else{e.hp=Math.min(e.max,e.hp+20)} for(let o of enemies){if(o!==e&&o.hp>0&&!o.shadowAlly&&Math.hypot(o.x-e.x,o.y-e.y)<260&&!ihHealBlocked(o)){o.hp=Math.min(o.max,o.hp+10); ring(o.x,o.y,'#7dff9c',50,'plain'); healed=true;}} ring(e.x,e.y,'#9fffba',100,'plain'); burst(e.x,e.y,'#baffc2',18,5,'leaf'); texts.push({x:e.x,y:e.y-e.r-26,text:'SAP PULSE',color:'#baffc2',life:.9}); sfx('bloom'); }
 if(e.specialCd<=0&&d<360){e.attack={k:'pillars',t:.5,wind:.5,done:false}; e.specialCd=FOES.grovewarden.skillCd; return;}
 if(e.attackCd<=0&&d<=e.r+120){e.attack={k:'slam',t:.85,wind:.85,hit:false}; e.attackCd=FOES.grovewarden.attackCd; ring(e.x,e.y,'#8fffab',70,'plain'); texts.push({x:e.x,y:e.y-e.r-20,text:'ROOT SLAM',color:'#baffc2',life:.6}); }
}
function drawGroveWarden(e){let t=elapsed,a=e.aim||0; ctx.save();ctx.translate(e.x,e.y); ctx.shadowBlur=24;ctx.shadowColor='#49d67a'; let g=ctx.createRadialGradient(-e.r*.3,-e.r*.4,4,0,0,e.r); g.addColorStop(0,'#c8ffd2'); g.addColorStop(.5,'#5fb86f'); g.addColorStop(1,'#214d2c'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,e.r,0,TAU); ctx.fill(); ctx.shadowBlur=0; ctx.strokeStyle='#d9ffe3';ctx.lineWidth=3;ctx.stroke();
 ctx.strokeStyle='rgba(60,35,20,.65)';ctx.lineWidth=2; for(let i=0;i<5;i++){let ang=i*1.25+t*.05; ctx.beginPath(); ctx.moveTo(Math.cos(ang)*e.r*.2,Math.sin(ang)*e.r*.2); ctx.lineTo(Math.cos(ang+.2)*e.r*.7,Math.sin(ang+.2)*e.r*.7); ctx.stroke(); }
 for(let i=0;i<8;i++){let ang=i*TAU/8+t*.2; drawLeafBlade(Math.cos(ang)*e.r*.75,Math.sin(ang)*e.r*.75,ang,e.r*.7,i%2?'#72e28e':'#49c86f'); }
 ctx.fillStyle='#15361d'; ctx.beginPath(); ctx.arc(Math.cos(a-.35)*e.r*.28,Math.sin(a-.35)*e.r*.28,4,0,TAU); ctx.arc(Math.cos(a+.35)*e.r*.28,Math.sin(a+.35)*e.r*.28,4,0,TAU); ctx.fill();
 if(e.attack&&e.attack.k==='slam'){let k=1-e.attack.t/e.attack.wind; ctx.globalAlpha=.2+.25*k; ctx.strokeStyle='#baffc2'; ctx.lineWidth=5; ctx.beginPath(); ctx.arc(0,0,220*k,0,TAU); ctx.stroke(); ctx.globalAlpha=1;}
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);ctx.fill();}
 ctx.restore();}

function updateBloomColossus(e,dt){let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1;e.aim=Math.atan2(dy,dx);e.attackCd=Math.max(0,e.attackCd-dt);e.specialCd=Math.max(0,e.specialCd-dt);e.rageCd=Math.max(0,(e.rageCd||0)-dt);
 if(!e.phase2 && e.hp/e.max<=.5){ e.phase2=true; e.invuln=1.0; e.speed=2.8; ring(e.x,e.y,'#ff9de2',260,'plain'); ring(e.x,e.y,'#baffc2',180,'plain'); burst(e.x,e.y,'#ffb7ec',40,10,'spark'); burst(e.x,e.y,'#9fffba',30,8,'leaf'); shake=Math.max(shake,18); texts.push({x:e.x,y:e.y-e.r-50,text:'BLOOM RAGE',color:'#ffb7ec',life:1.4}); sfx('bloom'); e.attack=null; e.attackCd=1.5; e.specialCd=4; if(Math.hypot(blue.x-e.x,blue.y-e.y)<260+blue.r) hostileHit(blue,10,blue.x,blue.y,'BLOOM PULSE','#ff9de2'); }
 let a=e.attack;
 if(a){a.t-=dt; if(a.k==='cannon'){ if(a.t<=0){ let n=e.phase2?7:5,spread=e.phase2?0.7:0.5; for(let i=0;i<n;i++){let ang=e.aim-spread/2 + spread*(i/(n-1||1)); enemyShots.push({src:e,x:e.x+Math.cos(ang)*(e.r+10),y:e.y+Math.sin(ang)*(e.r+10),vx:Math.cos(ang)*8.5,vy:Math.sin(ang)*8.5,life:2.2,r:7,damage:e.phase2?9:8,label:'PETAL CANNON',petalShot:true,color:'#ffb7ec',glow:'#ff7fc8'});} burst(e.x+Math.cos(e.aim)*(e.r+18),e.y+Math.sin(e.aim)*(e.r+18),'#ffb7ec',16,6,'leaf'); ring(e.x,e.y,'#ff9de2',90,'plain'); sfx('spore'); e.attack=null;} return; }
  if(a.k==='vinecrash'){ if(!a.dashed && a.t<=a.wind*.45){a.dashed=true; e.dash=.28; e.vx=Math.cos(a.ang)*18; e.vy=Math.sin(a.ang)*18; sfx('vine'); }
    if(a.dashed && Math.hypot(T.x-e.x,T.y-e.y)<e.r+T.r+18 && !a.hit){a.hit=true; if(!(T===blue&&equippedSkin==='chrono'&&chronoBarrier>0)) hostileHit(T,24,T.x,T.y,'VINE CRASH','#9fffba'); else barrierBlock(Math.atan2(blue.y-e.y,blue.x-e.x)); burst(T.x,T.y,'#9fffba',18,8,'leaf'); shake=Math.max(shake,12);} 
    if(a.t<=0){e.attack=null;} return; }
  if(a.k==='garden'){ if(!a.done){a.done=true; for(let i=0;i<4;i++){let ang=Math.random()*TAU,dist=80+Math.random()*260; thornZones.push({src:e,x:clamp(e.x+Math.cos(ang)*dist,90,W-90),y:clamp(e.y+Math.sin(ang)*dist,90,H-90),r:120,life:5,max:5,tick:0}); } ring(e.x,e.y,'#8fffab',160,'plain'); burst(e.x,e.y,'#baffc2',24,7,'leaf'); texts.push({x:e.x,y:e.y-e.r-28,text:'GARDEN OF THORNS',color:'#baffc2',life:1.0}); sfx('bloom'); } if(a.t<=0)e.attack=null; return; }
  if(a.k==='pollen'){ if(!a.done){a.done=true; e.pollen=4; texts.push({x:e.x,y:e.y-e.r-28,text:'POLLEN STORM',color:'#ffb7ec',life:1.1}); ring(e.x,e.y,'#ffb7ec',220,'plain'); burst(e.x,e.y,'#ffd7f3',30,6,'spark'); sfx('bloom'); } if(a.t<=0)e.attack=null; return; }
 }
 if(e.phase2&&e.rageCd<=0&&d<520){e.attack={k:'pollen',t:.7,wind:.7,done:false}; e.rageCd=18; return;}
 if(e.specialCd<=0){e.attack={k:'garden',t:.8,wind:.8,done:false}; e.specialCd=FOES.bloomcolossus.skillCd; return;}
 if(e.attackCd<=0 && d<560){ if(d<260 && Math.random()<0.45){e.attack={k:'vinecrash',t:.9,wind:.9,ang:Math.atan2(T.y-e.y,T.x-e.x),dashed:false,hit:false}; texts.push({x:e.x,y:e.y-e.r-24,text:'VINE CRASH',color:'#9fffba',life:.7}); e.attackCd=4.5;} else {e.attack={k:'cannon',t:.6,wind:.6}; e.attackCd=FOES.bloomcolossus.attackCd;} }
}
function drawBloomColossus(e){let t=elapsed,a=e.aim||0,p2=!!e.phase2; ctx.save();ctx.translate(e.x,e.y);
 ctx.shadowBlur=28;ctx.shadowColor=p2?'#ff8fd6':'#63e28a'; let g=ctx.createRadialGradient(-e.r*.3,-e.r*.35,6,0,0,e.r); g.addColorStop(0,p2?'#ffe0f5':'#d8ffe4'); g.addColorStop(.45,p2?'#d86da8':'#66c97d'); g.addColorStop(1,p2?'#5a1f42':'#1f5a31'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,e.r,0,TAU); ctx.fill(); ctx.strokeStyle=p2?'#ffd4ef':'#d9ffe6'; ctx.lineWidth=4; ctx.stroke(); ctx.shadowBlur=0;
 for(let i=0;i<10;i++){let ang=i*TAU/10+t*(p2?.5:.25),len=e.r*(.75+.08*Math.sin(t*2+i)); drawLeafBlade(Math.cos(ang)*e.r*.65,Math.sin(ang)*e.r*.65,ang,len,i%2?(p2?'#ff9fd8':'#8ef2a8'):(p2?'#ff72c2':'#57d67d')); }
 ctx.strokeStyle=p2?'#ffb7ec':'#baffc2'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,0,e.r+10,0,TAU); ctx.stroke();
 ctx.fillStyle='#2a1a24'; ctx.beginPath(); ctx.arc(Math.cos(a-.3)*e.r*.25,Math.sin(a-.3)*e.r*.25,6,0,TAU); ctx.arc(Math.cos(a+.3)*e.r*.25,Math.sin(a+.3)*e.r*.25,6,0,TAU); ctx.fill();
 ctx.strokeStyle=p2?'#ffb7ec':'#baffc2'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,e.r*.18,e.r*.18,0,Math.PI); ctx.stroke();
 if(e.phase2){ctx.globalAlpha=.25+.1*Math.sin(t*8); ctx.fillStyle='#ff9de2'; ctx.beginPath(); ctx.arc(0,0,e.r*1.25,0,TAU); ctx.fill(); ctx.globalAlpha=1;}
 if(e.attack&&e.attack.k==='vinecrash'){ctx.strokeStyle='#baffc2';ctx.lineWidth=4;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(Math.cos(e.attack.ang)*e.r,Math.sin(e.attack.ang)*e.r);ctx.lineTo(Math.cos(e.attack.ang)*(e.r+240),Math.sin(e.attack.ang)*(e.r+240));ctx.stroke();ctx.setLineDash([]);} 
 if(e.hitFlash>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);ctx.fill();}
 ctx.restore();}

function updateNatureEnemies(dt){
 for(let p of naturePods){p.t+=dt; let k=Math.min(1,p.t/p.dur); p.cx=p.x+(p.tx-p.x)*k; p.cy=p.y+(p.ty-p.y)*k - Math.sin(k*Math.PI)*90; if(p.t>=p.dur){ natureMists.push({src:p.src,x:p.tx,y:p.ty,r:p.r,life:3,max:3,tick:0}); burst(p.tx,p.ty,'#cfff8a',16,5,'leaf'); ring(p.tx,p.ty,'#b8ff7a',p.r*.7,'plain'); sfx('spore'); p.dead=true; } }
 naturePods=naturePods.filter(p=>!p.dead);
 for(let m of natureMists){m.life-=dt; m.tick-=dt; if(m.tick<=0){m.tick=1; if(Math.hypot(blue.x-m.x,blue.y-m.y)<m.r+blue.r){_wisteriaSrc=m.src||null;hostileHit(blue,3,blue.x,blue.y,'SPORE MIST','#b8ff7a');_wisteriaSrc=null}; } if(Math.random()<.3) particles.push({x:m.x+(Math.random()-.5)*m.r*1.4,y:m.y+(Math.random()-.5)*m.r*1.2,vx:(Math.random()-.5)*.4,vy:-.3-Math.random()*.5,life:.8,max:.8,size:3+Math.random()*3,color:Math.random()<.5?'#cfff8a':'#8fd85a',shape:'leaf'}); }
 natureMists=natureMists.filter(m=>m.life>0);
 for(let w of thornWalls){w.life-=dt; for(let sShot of shots){ if(sShot.life>0){ let dx=sShot.x-w.x,dy=sShot.y-w.y,ca=Math.cos(-w.ang),sa=Math.sin(-w.ang),lx=dx*ca-dy*sa,ly=dx*sa+dy*ca; if(Math.abs(lx)<26&&Math.abs(ly)<w.w/2){sShot.life=0; burst(sShot.x,sShot.y,'#baffc2',6,3,'leaf');} } } }
 thornWalls=thornWalls.filter(w=>w.life>0 && (!w.owner || w.owner.hp>0));
 for(let p of rootPillars){p.life-=dt; let dx=blue.x-p.x,dy=blue.y-p.y,d=Math.hypot(dx,dy)||1,min=p.r+blue.r; if(d<min){ let push=min-d; blue.x+=dx/d*push; blue.y+=dy/d*push; }
  for(let en of enemies){ if(en.hp>0&&!en.shadowAlly&&en.type!=='grovewarden'){ let dx2=en.x-p.x,dy2=en.y-p.y,d2=Math.hypot(dx2,dy2)||1,min2=p.r+en.r; if(d2<min2){en.x+=dx2/d2*(min2-d2); en.y+=dy2/d2*(min2-d2);} } }
 }
 rootPillars=rootPillars.filter(p=>p.life>0&&p.hp>0);
 for(let z of thornZones){z.life-=dt; z.tick-=dt; if(Math.hypot(blue.x-z.x,blue.y-z.y)<z.r){ if(z.tick<=0){z.tick=1;_wisteriaSrc=z.src||null;hostileHit(blue,6,blue.x,blue.y,'THORNS','#9fffba');_wisteriaSrc=null; blue.vx*=.9; blue.vy*=.9; } }
  if(Math.random()<.4) particles.push({x:z.x+(Math.random()-.5)*z.r*1.5,y:z.y+(Math.random()-.5)*z.r*1.5,vx:0,vy:-.2-Math.random()*.4,life:.7,max:.7,size:2+Math.random()*2,color:'#8fffab',shape:'leaf'}); }
 thornZones=thornZones.filter(z=>z.life>0);
 // venom shots poison on contact
 for(let q of enemyShots){ if(q.poison && q.life>0 && Math.hypot(blue.x-q.x,blue.y-q.y)<blue.r+q.r+4){ 
   if(!poisonBlocked()){if(!poisoned.find(p=>p.target===blue))poisoned.push({target:blue,life:2,tick:0,ticks:0,maxTicks:2});texts.push({x:blue.x,y:blue.y-blue.r-22,text:'POISONED',color:'#c7ff35',life:.8});burst(blue.x,blue.y,'#c7ff35',10,4,'leaf');ring(blue.x,blue.y,'#55c900',60,'leaf'); if(equippedSkin==='insecthashira') ihReflectPoison(q.src);} q.life=0; } }
 // root snare apply root on proximity (damage is handled by normal enemyShots system)
 for(let q of enemyShots){ if(q.rootSnare && q.life>0 && Math.hypot(blue.x-q.x,blue.y-q.y)<blue.r+q.r+4){ if(!(equippedSkin==='chrono'&&chronoBarrier>0)){ blue.rooted=Math.max(blue.rooted||0,2); blue.vx*=.2; blue.vy*=.2; texts.push({x:blue.x,y:blue.y-blue.r-22,text:'ROOTED · 80% SLOW',color:'#9dffad',life:.9}); ring(blue.x,blue.y,'#8cff9c',60,'plain'); burst(blue.x,blue.y,'#8cff9c',12,5,'leaf'); } }
 }
 let boss=enemies.find(e=>e.type==='bloomcolossus'&&e.hp>0);
 if(boss){ boss.pollen=Math.max(0,(boss.pollen||0)-dt); if(boss.pollen>0 && Math.random()<.8) particles.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.8,vy:.3+Math.random()*.6,life:1.2,max:1.2,size:2+Math.random()*2,color:Math.random()<.5?'#ffd7f3':'#d4ffcf',shape:'spark'}); }
 if(blue.rooted>0){blue.rooted=Math.max(0,blue.rooted-dt);}
}

function drawNatureEnemies(){
 ctx.save(); ctx.globalCompositeOperation='source-over';
 for(let z of thornZones){let a=clamp(z.life/z.max,0,1); ctx.globalAlpha=.18*a; ctx.fillStyle='#4fd36f'; ctx.beginPath(); ctx.arc(z.x,z.y,z.r,0,TAU); ctx.fill(); ctx.globalAlpha=.55*a; ctx.strokeStyle='#9fffba'; ctx.lineWidth=2; ctx.setLineDash([8,8]); ctx.beginPath(); ctx.arc(z.x,z.y,z.r,0,TAU); ctx.stroke(); ctx.setLineDash([]); }
 for(let m of natureMists){let a=clamp(m.life/m.max,0,1); ctx.globalAlpha=.18*a; ctx.fillStyle='#b8ff7a'; ctx.beginPath(); ctx.arc(m.x,m.y,m.r,0,TAU); ctx.fill(); ctx.globalAlpha=.35*a; ctx.strokeStyle='#d8ff9a'; ctx.lineWidth=2; ctx.stroke(); }
 for(let p of naturePods){ ctx.globalAlpha=1; ctx.fillStyle='#cfff8a'; ctx.beginPath(); ctx.arc(p.cx||p.x,p.cy||p.y,8,0,TAU); ctx.fill(); ctx.strokeStyle='#7fbf3a'; ctx.lineWidth=2; ctx.stroke(); }
 for(let w of thornWalls){ let a=clamp(w.life/w.max,0,1); ctx.save(); ctx.translate(w.x,w.y); ctx.rotate(w.ang); ctx.globalAlpha=.75*a; ctx.fillStyle='#3f8f55'; ctx.fillRect(-10,-w.w/2,20,w.w); ctx.strokeStyle='#caffd5'; ctx.lineWidth=2; ctx.strokeRect(-10,-w.w/2,20,w.w); for(let i=0;i<6;i++){let yy=-w.w/2+10+i*(w.w-20)/5; ctx.fillStyle='#d9ffe2'; ctx.beginPath(); ctx.moveTo(10,yy); ctx.lineTo(22,yy-5); ctx.lineTo(22,yy+5); ctx.closePath(); ctx.fill(); } ctx.restore(); }
 for(let p of rootPillars){ let a=clamp(p.life/p.max,0,1); ctx.globalAlpha=.9*a; ctx.fillStyle='#6a4a2f'; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,TAU); ctx.fill(); ctx.strokeStyle='#baffc2'; ctx.lineWidth=2.5; ctx.stroke(); ctx.strokeStyle='#8a6a45'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(p.x-p.r*.4,p.y-p.r*.6); ctx.lineTo(p.x+p.r*.2,p.y+p.r*.7); ctx.stroke(); ctx.globalAlpha=a; ctx.fillStyle='#d9ffe6'; ctx.font='bold 10px Segoe UI'; ctx.textAlign='center'; ctx.fillText(Math.ceil(p.hp),p.x,p.y+4); }
 if(blue.rooted>0){ ctx.globalAlpha=.8; ctx.strokeStyle='#8cff9c'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(blue.x,blue.y,blue.r+10,0,TAU); ctx.stroke(); ctx.strokeStyle='#cfff9a'; ctx.lineWidth=2; for(let i=0;i<4;i++){let ang=i*TAU/4+elapsed*2; ctx.beginPath(); ctx.moveTo(blue.x+Math.cos(ang)*(blue.r+4),blue.y+Math.sin(ang)*(blue.r+4)); ctx.lineTo(blue.x+Math.cos(ang)*(blue.r+18),blue.y+Math.sin(ang)*(blue.r+18)); ctx.stroke(); } }
 let boss=enemies.find(e=>e.type==='bloomcolossus'&&e.hp>0);
 if(boss && boss.pollen>0){ ctx.globalAlpha=.12*clamp(boss.pollen/4,0,1); ctx.fillStyle='#ffd7f3'; ctx.fillRect(0,0,W,H); ctx.globalAlpha=.35*clamp(boss.pollen/4,0,1); ctx.fillStyle='#ffeef9'; ctx.font='bold 18px Segoe UI'; ctx.textAlign='center'; ctx.fillText('POLLEN STORM',W/2,86); }
 ctx.restore(); ctx.globalAlpha=1; ctx.textAlign='left';
}

{const _dmTS=damage;damage=function(t,a,x,y,l,c){
   let track=!!(t&&t.isEnemy&&t.type==='thornsplitter'&&a>0&&t.hp>0&&!t.shadowAlly&&!t.invuln&&state==='playing');
   let r=_dmTS.call(this,t,a,x,y,l,c);
   if(track){ t.hitCount=(t.hitCount||0)+1; if(t.hitCount>=5){ t.hitCount-=5; thornSplitBurst(t); } }
   return r;
};}

{const _fm=foeMove;foeMove=function(e){
 if(e.type==='lurker'&&!e.shadowAlly){ if(e.attack||e.rooted>0) return{x:0,y:0,power:0}; let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1,spd=d<90?-.6:1; return{x:-dx/d*spd,y:-dy/d*spd,power:spd===1?1:.5,spdMul:(e.hp/e.max<.4?1.15:1)}; }
 if(e.type==='skirmisher'&&!e.shadowAlly){ if(e.attack) return{x:0,y:0,power:0}; return nKeepRange(e,hostileTarget(e),220,340); }
 if(e.type==='thornsplitter'&&!e.shadowAlly){ if(e.attack) return{x:0,y:0,power:0}; let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1; return{x:-dx/d,y:-dy/d,power:d<e.r+T.r+52?.45:1}; }
 if(e.type==='spore'&&!e.shadowAlly){ if(e.attack) return{x:0,y:0,power:0}; return nKeepRange(e,hostileTarget(e),180,320); }
 if(e.type==='thornsentinel'&&!e.shadowAlly){ if(e.attack) return{x:0,y:0,power:0}; return nKeepRange(e,hostileTarget(e),200,340); }
 if(e.type==='grovewarden'&&!e.shadowAlly){ if(e.attack) return{x:0,y:0,power:0}; let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1; return{x:-dx/d,y:-dy/d,power:d>e.r+T.r+90?1:.25}; }
 if(e.type==='bloomcolossus'&&!e.shadowAlly){ if(e.attack && e.attack.k!=='vinecrash') return{x:0,y:0,power:0}; let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1; return{x:-dx/d,y:-dy/d,power:d>e.r+T.r+120?1:.2,spdMul:(e.phase2?1.27:1)}; }
 return _fm(e);
};}

{const _uf=updateFoes;updateFoes=function(dt){
 for(let e of enemies){ if(!(e.hp>0)||e.shadowAlly) continue; if(timeStopActive>0||e.frozen>0){ if(['lurker','thornsplitter','spore','thornsentinel','grovewarden','bloomcolossus','skirmisher'].includes(e.type)) e.attack=null; continue; }
  if(e.type==='lurker') updateLurker(e,dt);
  else if(e.type==='skirmisher') updateSkirmisher(e,dt);
  else if(e.type==='thornsplitter') updateThornSplitter(e,dt);
  else if(e.type==='spore') updateSpore(e,dt);
  else if(e.type==='thornsentinel') updateThornSentinel(e,dt);
  else if(e.type==='grovewarden') updateGroveWarden(e,dt);
  else if(e.type==='bloomcolossus') updateBloomColossus(e,dt);
 }
 if(state==='playing') updateNatureEnemies(dt);
 let saved=enemies; enemies=enemies.filter(e=>!(['lurker','thornsplitter','spore','thornsentinel','grovewarden','bloomcolossus','skirmisher'].includes(e.type))||e.shadowAlly); try{_uf(dt)}finally{enemies=saved}
};}

{const _ufScan=updateFoes;updateFoes=function(dt){
  let savedScan=_voidScan;_voidScan=enemies.slice(); // always let void-balls see enemies hidden by other wrappers
  try{return _ufScan(dt)}finally{_voidScan=savedScan}
};}

{const _df=drawFoe;drawFoe=function(e){
 if(e.type==='lurker') return drawLurker(e);
 if(e.type==='skirmisher') return drawSkirmisher(e);
 if(e.type==='thornsplitter') return drawThornSplitter(e);
 if(e.type==='spore') return drawSpore(e);
 if(e.type==='thornsentinel') return drawThornSentinel(e);
 if(e.type==='grovewarden') return drawGroveWarden(e);
 if(e.type==='bloomcolossus') return drawBloomColossus(e);
 return _df(e);
};}

{const _db=drawBall;drawBall=function(b,isBlue){ if(!isBlue && b && ['lurker','thornsplitter','spore','thornsentinel','grovewarden','bloomcolossus','skirmisher'].includes(b.type)) return; return _db(b,isBlue); };}

{const _r=render;render=function(){ _r(); if(state==='menu'||state==='stages') return; ctx.save(); ctx.setTransform(RS,0,0,RS,0,0); ctx.scale(CW/W,CH/H); drawNatureEnemies(); ctx.restore(); };}

{const _up=update;update=function(dt){
 _up(dt);
 if(state!=='playing') return;
 for(let p of rootPillars){ for(let sh of shots){ if(sh.life>0 && Math.hypot(sh.x-p.x,sh.y-p.y)<p.r+8){ p.hp-=(sh.damage||7); sh.life=0; burst(sh.x,sh.y,'#baffc2',8,4,'leaf'); if(p.hp<=0){ burst(p.x,p.y,'#9fffba',18,6,'leaf'); ring(p.x,p.y,'#baffc2',60,'plain'); sfx('break'); } } } if(blue.dash>0 && Math.hypot(blue.x-p.x,blue.y-p.y)<p.r+blue.r){ p.hp-=1.2*dt*60; if(p.hp<=0){burst(p.x,p.y,'#9fffba',18,6,'leaf'); ring(p.x,p.y,'#baffc2',60,'plain'); sfx('break');} } }
};}


{const _rsN=reset;reset=function(){_rsN(); if(gameMode==='campaign'&&stage>=31&&stage<=40){for(let e of enemies){if(!e||e.shadowAlly)continue; e.color='#1f5a2a'; e.glow='#2ea34f'; e.natureTheme=true;}}};}


{const _dfn=drawFoe;drawFoe=function(e){
 _dfn(e);
 if(!e||!e.natureTheme||e.hp<=0||e.type==='lurker'||e.type==='thornsplitter'||e.type==='skirmisher') return;
 // dark-green nature weapon overlay for chapter 4 stages
 let t=elapsed,a=e.aim||0,r=e.r||27;
 ctx.save(); ctx.translate(e.x,e.y); ctx.rotate(a);
 ctx.globalAlpha=.9; ctx.shadowBlur=10; ctx.shadowColor='#2ea34f';
 if(e.type==='gunner'){
  ctx.fillStyle='#355f2a'; ctx.fillRect(r*.2,-5,r+20,10); ctx.fillStyle='#7ed957'; ctx.fillRect(r+16,-7,6,14);
  ctx.strokeStyle='#baffc2'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(r*.5,-7); ctx.lineTo(r*.8,-13); ctx.lineTo(r+8,-7); ctx.stroke();
 } else if(e.type==='swordman'){
  ctx.fillStyle='#4d6a2a'; ctx.fillRect(r-2,-3,12,6);
  let sw=(e.attack? (1-clamp(e.attack.t/e.attack.wind,0,1)) : 0);
  ctx.save(); ctx.rotate(-0.7 + sw*1.4); ctx.fillStyle='#6fbf4a'; ctx.beginPath(); ctx.moveTo(r+10,-4); ctx.lineTo(r+42,-2); ctx.lineTo(r+48,0); ctx.lineTo(r+42,2); ctx.lineTo(r+10,4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='#d9ffd0'; ctx.lineWidth=1.2; ctx.stroke(); ctx.restore();
 } else if(e.type==='sniper'){
  ctx.fillStyle='#355f2a'; ctx.fillRect(r*.1,-4,r+36,8); ctx.fillStyle='#8cff9c'; ctx.fillRect(r+30,-2,10,4);
  ctx.strokeStyle='#baffc2'; ctx.strokeRect(r*.6,-10,14,6);
 } else if(e.type==='brute'||e.type==='minibrute'){
  ctx.fillStyle='#5a3a1f'; ctx.fillRect(r*.1,-7,r*.9,14); ctx.fillStyle='#6ea84a'; ctx.beginPath(); ctx.arc(r+8,0,16,0,TAU); ctx.fill(); ctx.strokeStyle='#d9ffd0'; ctx.lineWidth=2; ctx.stroke();
 } else if(e.type==='detonator'){
  ctx.strokeStyle='#7ed957'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,0,r+8,0,TAU); ctx.stroke(); for(let i=0;i<6;i++){let ang=i*TAU/6; ctx.beginPath(); ctx.moveTo(Math.cos(ang)*(r+2),Math.sin(ang)*(r+2)); ctx.lineTo(Math.cos(ang)*(r+12),Math.sin(ang)*(r+12)); ctx.stroke();}
 } else if(e.type==='master'){
  ctx.fillStyle='#4d6a2a'; ctx.fillRect(r-4,-4,16,8); ctx.fillStyle='#8cff72'; ctx.fillRect(r+10,-5,52,10); ctx.strokeStyle='#eaffd8'; ctx.strokeRect(r+10,-5,52,10);
 } else {
  // generic thorn weapon
  ctx.fillStyle='#4d7a33'; ctx.fillRect(r*.1,-3,r+10,6); ctx.fillStyle='#9dff8a'; ctx.beginPath(); ctx.moveTo(r+10,-5); ctx.lineTo(r+24,0); ctx.lineTo(r+10,5); ctx.closePath(); ctx.fill();
 }
 ctx.restore();
};}


{const _dfc=drawFoe;drawFoe=function(e){
 if(!e||!e.natureTheme||e.type==='lurker'||e.type==='thornsplitter'||e.type==='skirmisher') return _dfc(e);
 const mapColor=(v)=>{
  if(typeof v!=='string') return v;
  let s=v;
  const reps=[
   ['#ff4d75','#2f8f4f'],['#ff174f','#1f7a3f'],['#ff3d6e','#2f9a55'],['#ff2d55','#2f8f4f'],['#ff7d98','#7fdc9a'],['#ffb3c2','#b8f0c8'],
   ['#ff6a3a','#4fb86a'],['#ff6a3d','#4fb86a'],['#ff5a1f','#3f9f58'],['#ff7a1f','#66c96f'],['#ff7a2d','#4fb86a'],['#ff9a1f','#7ed957'],
   ['#ffb347','#8fdc6a'],['#ffd0a0','#d8ffd8'],['#ff4a1a','#2f8f4f'],['#ff3d2d','#2f8f4f'],['#ff3d1f','#2f8f4f'],['#ff9a4a','#8fdc6a'],
   ['#ffd27a','#cfff9a'],['#ff9a7a','#9fe8a8'],['#ffcf33','#b8f06a'],['#fff2c0','#eaffd0'],['#ff7a4a','#5fbf72'],
   ['#5a3040','#2f5a35'],['#6b4256','#3f6a46'],['#341a28','#1f3f28'],['#12060d','#09140d'],['#8a5468','#4f8f62'],['#c98aa0','#9fd8b0'],
   ['#1d0d18','#13261a'],['#2b1523','#1f3a25'],['#4a2233','#2f5a3a'],['#3a1b2b','#23422d'],['#3a1c2b','#23422d'],['#14070f','#0b1a10']
  ];
  for(const [a,b] of reps){ if(s.indexOf(a)!==-1) s=s.split(a).join(b); }
  if(s.indexOf('rgba(255,')!==-1) s=s.replace(/rgba\(255,(\d{1,3}),(\d{1,3}),/g,(m,g1,g2)=>{const gg=Math.min(220,90+Number(g1)); const bb=Math.min(160,60+Math.floor(Number(g2)*0.5)); return 'rgba(60,'+gg+','+bb+',';});
  if(s.indexOf('rgba(120,0,0,')!==-1) s=s.split('rgba(120,0,0,').join('rgba(20,70,30,');
  return s;
 };
 const props=['fillStyle','strokeStyle','shadowColor'];
 const store={};
 for(const k of props){ store[k]={v:ctx[k], mapped:ctx[k]}; Object.defineProperty(ctx,k,{configurable:true,get(){return store[k].mapped;},set(v){store[k].v=v; store[k].mapped=mapColor(v);}}); }
 try { return _dfc(e); }
 finally { for(const k of props){ delete ctx[k]; ctx[k]=store[k].v; } }
};}

function frostOnScreen(e){return !!e&&e.x+(e.r||0)>=0&&e.x-(e.r||0)<=W&&e.y+(e.r||0)>=0&&e.y-(e.r||0)<=H;}
function frostAbsoluteZeroCharge(){if(frostChargeT>0)return;frostChargeT=2;}
function frostAbsoluteZero(){let katana=equippedWeapon==='katana';if(katana){weaponCd=0;skillCd=0;katanaNoCdUses=3;wSkill=1;}for(let e of enemies){if(e.hp<=0||e.shadowAlly||!frostOnScreen(e))continue;e.frozen=4;e.vx=e.vy=0;e.dash=0;e.attack=null;e.dashWarn=null;e.frostShatterOnExpire=20;iceStart(e);}skinAbilityCd=20;frostScreenT=4;frostScreenHpDrain=0;frostChargeT=0;ring(blue.x,blue.y,'#8cecff',W*.62,'prism');burst(blue.x,blue.y,'#e5fbff',28,9,'shard');burst(blue.x,blue.y,'#ffffff',16,6,'snow');shake=Math.max(shake,18);sfx('skill');if(!katana)toast('ABSOLUTE ZERO · FREEZING THE ARENA');}
function frostScreenDrain(dt){
 if(!blue||blue.hp<=0)return;frostScreenHpDrain+=dt;while(frostScreenHpDrain>=.5){frostScreenHpDrain-=.5;if(blue.hp<=0)break;let prevFx=_frostShatterImpact,prevForce=_forceFrostDrain;_frostShatterImpact=true;_forceFrostDrain=true;try{damage(blue,1,blue.x,blue.y,'ABSOLUTE ZERO','#8cecff');}finally{_frostShatterImpact=prevFx;_forceFrostDrain=prevForce;}if(blue.hp<=0){frostScreenHpDrain=0;break;}}}
function drawFrostBranch(x,y,ang,len,alpha,width=1.4){
 if(len<=0||alpha<=0)return;let ctxSave=ctx.globalAlpha;ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle='rgba(229,251,255,.92)';ctx.shadowBlur=12;ctx.shadowColor='#8cecff';ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
 let px=x,py=y,steps=4;ctx.beginPath();ctx.moveTo(px,py);for(let i=1;i<=steps;i++){let u=i/steps,wob=Math.sin(i*2.37+x*.013+y*.017)*.17;let nx=x+Math.cos(ang+wob*.32)*len*u,ny=y+Math.sin(ang+wob*.32)*len*u;ctx.lineTo(nx,ny);if(i<steps&&i%2===1){let side=i%4===1?1:-1,bl=.25+.1*i,ba=ang+side*(.55+.12*i);ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(ba)*len*bl,py+Math.sin(ba)*len*bl);ctx.moveTo(nx,ny);}px=nx;py=ny;}ctx.stroke();ctx.restore();ctx.globalAlpha=ctxSave;}
function drawFrostBankai(){
 let msg=frostChargeT>0?'BANKAI!':frostScreenT>0?'HAKKA NO TOGAME':'';if(!msg)return;let pulse=1+Math.sin(elapsed*14)*.055,k=frostChargeT>0?1-clamp(frostChargeT/2,0,1):clamp(1-frostScreenT/4,0,1);
 ctx.save();ctx.translate(blue.x,blue.y-blue.r-36);ctx.scale(pulse,pulse);ctx.lineCap='round';ctx.lineJoin='round';ctx.font='900 14px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';
 let w=Math.max(64,ctx.measureText(msg).width+26),h=25;ctx.shadowBlur=16;ctx.shadowColor='#8cecff';ctx.fillStyle='rgba(4,25,45,.88)';ctx.strokeStyle='rgba(140,236,255,.72)';ctx.lineWidth=1.4;ctx.fillRect(-w/2,-h/2,w,h);ctx.strokeRect(-w/2,-h/2,w,h);ctx.fillStyle='#e5fbff';ctx.fillText(msg,0,1);ctx.shadowBlur=0;
 // little charging ice spinner / activation shards above the pill
 if(frostChargeT>0){ctx.strokeStyle='#8cecff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-h/2-8,6,-Math.PI/2,-Math.PI/2+Math.PI*2*k);ctx.stroke();drawSnowflake(-w*.38,-h/2-8,3,elapsed*4,.7,'#ffffff');drawSnowflake(w*.38,-h/2-8,3,-elapsed*4,.7,'#e5fbff');}
 else{drawIceShard(-w*.42,0,4,elapsed*2,.5,'#8cecff','#ffffff');drawIceShard(w*.42,0,4,-elapsed*2,.5,'#8cecff','#ffffff');}
 ctx.restore();}
function drawFrostScreen(){
 let total=4,remain=clamp(frostScreenT,0,total),t=elapsed,inT=total-remain;
 let intro=clamp(inT/.58,0,1),outro=clamp(remain/.45,0,1),a=.94*Math.min(intro,outro),spread=clamp(inT/.9,0,1);
 let shatter=remain<.42?1-clamp(remain/.42,0,1):0,flash=clamp(1-inT/.32,0,1),melt=1-outro;
 ctx.save();ctx.setTransform(RS,0,0,RS,0,0);ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowBlur=0;
 // full-screen cold wash + icy blue vignette + freezing scanlines
 ctx.globalAlpha=a*.19;ctx.fillStyle='#8cecff';ctx.fillRect(0,0,CW,CH);
 let gradKey=CW+'x'+CH;if(gradKey!==_frostScreenGradKey){_frostScreenWash=ctx.createLinearGradient(0,0,CW,CH);_frostScreenWash.addColorStop(0,'rgba(229,251,255,.10)');_frostScreenWash.addColorStop(.45,'rgba(22,139,255,.03)');_frostScreenWash.addColorStop(1,'rgba(140,236,255,.13)');_frostScreenVignette=ctx.createRadialGradient(CW/2,CH/2,Math.min(CW,CH)*.18,CW/2,CH/2,Math.max(CW,CH)*.66);_frostScreenVignette.addColorStop(0,'rgba(140,236,255,0)');_frostScreenVignette.addColorStop(.55,'rgba(22,139,255,.05)');_frostScreenVignette.addColorStop(1,'rgba(22,139,255,.34)');_frostScreenGradKey=gradKey;}
 ctx.globalAlpha=a;ctx.fillStyle=_frostScreenWash;ctx.fillRect(0,0,CW,CH);ctx.fillStyle=_frostScreenVignette;ctx.fillRect(0,0,CW,CH);
 ctx.globalAlpha=a*.16;ctx.strokeStyle='#e5fbff';ctx.lineWidth=1;for(let y=((t*18)%24);y<CH;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(CW,y);ctx.stroke();}
 // frozen frame + ice rim
 ctx.globalAlpha=a*.88;ctx.strokeStyle='rgba(229,251,255,.68)';ctx.shadowBlur=22;ctx.shadowColor='#8cecff';ctx.lineWidth=5;ctx.strokeRect(3,3,CW-6,CH-6);ctx.lineWidth=1.4;ctx.strokeStyle='rgba(140,236,255,.52)';ctx.strokeRect(12,12,CW-24,CH-24);ctx.shadowBlur=0;
 // corner frost crystallizing inward + edge frost branches
 let reach=Math.max(90,Math.min(CW,CH)*.30)*spread;ctx.globalAlpha=a;
 let cornerN=fxCount(24,8);for(let i=0;i<cornerN;i++){let corner=i%4,lane=Math.floor(i/4),x=corner===1||corner===2?CW:0,y=corner===2||corner===3?CH:0;let ang=FROST_CORNER_ANG[corner]+(lane-1.2)*.18;let len=reach*(.62+.12*lane)+Math.sin(t*1.2+i)*4*spread;drawFrostBranch(x,y,ang,len,a*(.55+.12*(lane%3)),i%3===0?1.8:1.15);}
 let edgeN=fxCount(12,4);for(let i=0;i<edgeN;i++){let top=i%4===0,bottom=i%4===1,left=i%4===2,x=left?0:bottom||top?CW*((i*.618)%1):CW,y=top?0:bottom?CH:CH*((i*.618)%1);let ang=top?Math.PI/2+(i%2?.24:-.24):bottom?-Math.PI/2+(i%2?.24:-.24):left?(i%2?.24:-.24):Math.PI+(i%2?.24:-.24);drawFrostBranch(x,y,ang,reach*.42*spread,a*.42,1);}
 // ice shards + snow falling / drifting across the screen
 let snowN=fxCount(32,12);for(let i=0;i<snowN;i++){let x=((i*97.3+Math.sin(t*.72+i)*14)%(CW+50))-25;let y=((t*(24+(i%4)*5)+i*79.1)%(CH+55))-30;drawSnowflake(x,y,3.1+(i%3)*1.5,t*1.35+i,a*.58,i%4?'#e5fbff':'#ffffff');}
 let iceN=fxCount(14,6);for(let i=0;i<iceN;i++){let x=((i*61.7+Math.sin(t*.5+i*1.3)*18)%(CW+70))-35;let y=((t*(34+(i%3)*4)+i*47.3)%(CH+50))-25;drawIceShard(x,y,4.5+(i%3)*2.4,i*.87+t*.42,a*.48,'#8cecff','#ffffff');}
 // sparkling ice crown + breathing frost at center edge
 let crownN=fxCount(8,4);for(let i=0;i<crownN;i++){let ang=i*TAU/crownN+t*.22,rr=(Math.min(CW,CH)*.46)*(1-melt*.05);drawIceShard(CW/2+Math.cos(ang)*rr,CH/2+Math.sin(ang)*rr*.58,5+(i%2)*3,ang+t*.3,a*.20,'#e5fbff','#ffffff');}
 // starting freeze flash + ending shatter bursts
 if(flash>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=flash*.22;ctx.fillStyle='#ffffff';ctx.fillRect(0,0,CW,CH);ctx.globalCompositeOperation='source-over';}
 if(shatter>0){let k=shatter;ctx.globalCompositeOperation='lighter';
  let shatterN=fxCount(24,12);for(let i=0;i<shatterN;i++){let ang=i*TAU/shatterN+k*.35,dist=Math.max(CW,CH)*.48*k,x=CW/2+Math.cos(ang)*dist,y=CH/2+Math.sin(ang)*dist*.62;drawIceShard(x,y,5+(i%3)*3,ang+k*1.4,a*(1-k*.3)*.65,'#8cecff','#ffffff');if(i%3===0)drawSnowflake(x,y,4+(i%4),ang+k*3,a*.55,'#ffffff');}
  ctx.globalAlpha=a*(1-k)*.18;ctx.fillStyle='#ffffff';ctx.fillRect(0,0,CW,CH);ctx.globalCompositeOperation='source-over';}
 ctx.restore();}
{const _dmFrostShatter=damage;damage=function(t,a,x,y,l,c){
   let label=String(l||''),frozen=!!(t&&t.isEnemy&&!t.shadowAlly&&t.hp>0&&(t.frozen||0)>0&&!t.invuln);
   let trigger=equippedSkin==='frost'&&frozen&&a>0&&!_frostShatterImpact&&!/^(IMPACT|DASH|FROST SHATTER|ABSOLUTE ZERO|POISON|TOXIC CLOUD|BURN|FLAME)$/i.test(label);
   let prevFrostImpact=_frostShatterImpact;if(trigger)_frostShatterImpact=true;
   let r=_dmFrostShatter.apply(this,arguments);_frostShatterImpact=prevFrostImpact;
   if(trigger)frostShatter(t,20,'FROST SHATTER');
   return r;
};}
{const _rFrostScreen=render;render=function(){_rFrostScreen();let katanaBankai=equippedSkin==='frost'&&equippedWeapon==='katana'&&(frostChargeT>0||frostScreenT>0);if(frostScreenT>0&&state!=='menu'&&state!=='stages'&&equippedSkin==='frost')drawFrostScreen();if(katanaBankai&&state!=='menu'&&state!=='stages'){ctx.save();ctx.setTransform(RS,0,0,RS,0,0);ctx.scale(CW/W,CH/H);drawFrostBankai();ctx.restore();}}}
{const _uFrostScreen=update;update=function(dt){
 let playing=state==='playing',wasScreen=frostScreenT;
 if(playing&&frostChargeT>0){frostChargeT=Math.max(0,frostChargeT-dt);if(frostChargeT===0)frostAbsoluteZero();}
 if(playing&&wasScreen>0){frostScreenDrain(dt);frostScreenT=Math.max(0,frostScreenT-dt);}
 if(playing&&wasScreen>0&&frostScreenT>0){for(let e of enemies){if(e.hp<=0||e.shadowAlly||!frostOnScreen(e))continue;e.frozen=frostScreenT;e.ice=true;e.frostShatterOnExpire=20;e.vx=e.vy=0;e.dash=0;e.attack=null;e.dashWarn=null;}}
 if(playing&&wasScreen>0&&frostScreenT<=0){katanaNoCdUses=0;frostScreenHpDrain=0;}
 _uFrostScreen(dt);}}


/* ===== LOWER DEMON (Trial 3 enemy) ===== */
function lowerDemonSmash(e,R){
  let T=hostileTarget(e),d=Math.hypot(T.x-e.x,T.y-e.y);
  e.rec=.35;
  bWaves.push({x:e.x,y:e.y,R,t:.6,cr:Array.from({length:11},(_,i)=>{let a=i*.57+Math.random()*.3,p=[];for(let j=1;j<=5;j++){let aa=a+(Math.random()-.5)*.35;p.push([Math.cos(aa)*j*.19,Math.sin(aa)*j*.19])}return p})});
  ring(e.x,e.y,'#8a1a2a',R,'plain');ring(e.x,e.y,'#d8a0aa',R*.6,'plain');
  burst(e.x,e.y,'#b34a5a',26,9,'spark');burst(e.x,e.y,'#6a2030',20,6,'smoke');
  if(T===blue&&meleeParried(e,e.r+25)){doParry((e.x+blue.x)/2,(e.y+blue.y)/2,e);return}
  if(d<=R+T.r*.5){
    if(T===blue&&equippedSkin==='chrono'&&chronoBarrier>0){barrierBlock(Math.atan2(blue.y-e.y,blue.x-e.x));return}
    hostileHit(T,10,T.x,T.y,'FLESH SMASH','#b34a5a');
    if(T===blue && blue.hp>0){ playerStun=Math.max(playerStun,1); blue.vx*=.1; blue.vy*=.1; texts.push({x:blue.x,y:blue.y-blue.r-22,text:'STUNNED 1s',color:'#ffb3c2',life:.8}); ring(blue.x,blue.y,'#b34a5a',70,'plain'); }
  }
}
{const _fm=foeMove; foeMove=function(e){
  if(e.type==='lowerdemon' && !e.shadowAlly){
    if(e.attack) return {x:0,y:0,power:0};
    let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1;
    let speed=d>120?1:0.15;
    return {x:-dx/d*speed,y:-dy/d*speed,power:speed};
  }
  return _fm(e);
};}
function updateLowerDemon(e,dt){
  let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1;
  e.aim=Math.atan2(dy,dx);
  e.attackCd=Math.max(0,(e.attackCd||0)-dt);
  e.specialCd=Math.max(0,(e.specialCd||0)-dt);
  e._mutHealCd=Math.max(0,(e._mutHealCd||0)-dt);
  e._overhealTextCd=Math.max(0,(e._overhealTextCd||0)-dt);
  e.overhealBuff=Math.max(0,(e.overhealBuff||0)-dt);
  e.fleshMutation=Math.max(0,(e.fleshMutation||0)-dt);
  e.mutationCd=Math.max(0,(e.mutationCd==null?20:e.mutationCd)-dt);
  e.speed = (e.overhealBuff>0?4.2:2.1);
  // blood / flesh particles
  if(Math.random() < dt*(e.fleshMutation>0?14:3)){
    particles.push({x:e.x+(Math.random()-.5)*e.r*1.2,y:e.y+(Math.random()-.5)*e.r*1.2,vx:(Math.random()-.5)*.5,vy:(Math.random()-.5)*.5,life:.8,max:.8,size:2+Math.random()*2.5,color:e.fleshMutation>0?(Math.random()<.5?'#7dffb0':'#d86a7a'):(Math.random()<.5?'#7a1018':'#b34a5a'),shape:Math.random()<.5?'mist':'spark'});
  }
  // enter flesh mutation
  if(e.fleshMutation<=0 && e.mutationCd<=0 && !e.attack){
    e.fleshMutation=3.5;
    e.mutationCd=20;
    e.vx*=.2; e.vy*=.2;
    e.attack=null;
    texts.push({x:e.x,y:e.y-e.r-34,text:'FLESH MUTATION',color:'#7dffb0',life:1.0});
    ring(e.x,e.y,'#7dffb0',e.r+70,'plain');
    burst(e.x,e.y,'#7dffb0',18,5,'mist');
    sfx('skill');
  }
  if(e.fleshMutation>0){
    // mutation stage: slow down and regenerate look; no smash attack while mutating
    e.vx*=Math.pow(.001,dt); e.vy*=Math.pow(.001,dt);
    if(Math.random()<dt*10) ring(e.x,e.y,'rgba(125,255,176,'+(0.15+Math.random()*.15)+')',e.r+20+Math.random()*20,'plain');
    return;
  }
  let a=e.attack;
  if(a){
    a.t-=dt;
    // bruteball-like jump slam feel: slight pullback then slam
    if(a.t<=0){
      lowerDemonSmash(e, a.r||170);
      e.attack=null;
      e.attackCd=3.2;
    }
    return;
  }
  // trigger smash
  if(e.specialCd<=0 && d < 220){
    e.attack={kind:'smash',t:.75,wind:.75,r:170};
    e.specialCd=7.5;
    e.attackCd=Math.max(e.attackCd,2.2);
    texts.push({x:e.x,y:e.y-e.r-40,text:'FLESH SMASH',color:'#d88a96',life:.7});
    ring(e.x,e.y,'#b34a5a',e.r+40,'plain');
  } else if(e.attackCd<=0 && d < 210){
    e.attack={kind:'smash',t:.85,wind:.85,r:150};
    e.attackCd=3.4;
    texts.push({x:e.x,y:e.y-e.r-40,text:'SMASH',color:'#d88a96',life:.6});
  }
}
{const _uf=updateFoes; updateFoes=function(dt){
  _uf(dt);
  for(let e of enemies){
    if(!e || e.hp<=0 || e.shadowAlly || e.type!=='lowerdemon') continue;
    if(timeStopActive>0||e.frozen>0){ e.attack=null; continue; }
    updateLowerDemon(e,dt);
  }
};}
function drawLowerDemon(e){
  let t=elapsed, r=e.r, mut=e.fleshMutation>0, buff=e.overhealBuff>0;
  ctx.save(); ctx.translate(e.x,e.y);
  // glow
  let gg=ctx.createRadialGradient(0,0,r*.2,0,0,r*2.4);
  gg.addColorStop(0, mut?'rgba(125,255,176,.28)':(buff?'rgba(255,120,150,.25)':'rgba(90,20,30,.18)'));
  gg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gg; ctx.beginPath(); ctx.arc(0,0,r*2.4,0,TAU); ctx.fill();
  // bruteball-like cracks / spikes ring
  ctx.save();
  ctx.shadowBlur=mut?18:10; ctx.shadowColor=mut?'#7dffb0':'#6a202a';
  for(let i=0;i<10;i++){
    let a=i*TAU/10 + t*(buff?.35:.15);
    let len=r*(0.35 + (i%2)*0.22) + (mut?5:0);
    let bx=Math.cos(a)*(r-2), by=Math.sin(a)*(r-2);
    let tx=Math.cos(a)*(r+len), ty=Math.sin(a)*(r+len);
    let px=Math.cos(a+Math.PI/2)*5, py=Math.sin(a+Math.PI/2)*5;
    ctx.fillStyle=i%2? '#6b5a5a':'#4a3f42';
    ctx.beginPath(); ctx.moveTo(bx+px,by+py); ctx.lineTo(tx,ty); ctx.lineTo(bx-px,by-py); ctx.closePath(); ctx.fill();
    ctx.strokeStyle=mut?'#9dffca':'#a06a72'; ctx.lineWidth=1; ctx.stroke();
  }
  ctx.restore();
  // body (demon style, heavier)
  let g=ctx.createRadialGradient(-r*.35,-r*.35,r*.2,0,0,r);
  g.addColorStop(0, mut?'#a8c0b0':'#8a7a7a'); g.addColorStop(.55, mut?'#5f7a68':'#5a4d50'); g.addColorStop(1,'#2f2a2c');
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,r,0,TAU); ctx.fill();
  ctx.strokeStyle=mut?'#7dffb0':(buff?'#ff8fa8':'#8a5a60'); ctx.lineWidth=2.5; ctx.stroke();
  // inner flesh veins / bruteball cracks
  ctx.strokeStyle=mut?'rgba(125,255,176,.85)':'rgba(150,40,55,.75)'; ctx.lineWidth=1.8;
  for(let i=0;i<5;i++){ let a=i*TAU/5 + .3; ctx.beginPath(); ctx.moveTo(Math.cos(a)*r*.15,Math.sin(a)*r*.15); ctx.lineTo(Math.cos(a+.25)*r*.55,Math.sin(a+.25)*r*.55); ctx.lineTo(Math.cos(a-.1)*r*.9,Math.sin(a-.1)*r*.9); ctx.stroke(); }
  // bruteball-like core
  ctx.fillStyle=mut?'rgba(125,255,176,.25)':'rgba(120,20,30,.35)';
  ctx.beginPath(); ctx.arc(0,0,r*.42,0,TAU); ctx.fill();
  ctx.strokeStyle=mut?'#b8ffd8':'#c46a76'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(0,0,r*.42,0,TAU); ctx.stroke();
  // mutation aura
  if(mut){
    let pulse=1+Math.sin(t*8)*.06;
    ctx.globalAlpha=.35 + .15*Math.sin(t*10);
    ctx.strokeStyle='#7dffb0'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,0,(r+10)*pulse,0,TAU); ctx.stroke();
    ctx.globalAlpha=.18; ctx.fillStyle='#7dffb0'; ctx.beginPath(); ctx.arc(0,0,(r+18)*pulse,0,TAU); ctx.fill();
    ctx.globalAlpha=1;
    // healing plus sign
    ctx.strokeStyle='#d9ffe9'; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(0,-r*.18); ctx.lineTo(0,r*.18); ctx.moveTo(-r*.18,0); ctx.lineTo(r*.18,0); ctx.stroke();
  }
  // overheal buff aura
  if(buff){
    ctx.globalAlpha=.28 + .12*Math.sin(t*10);
    ctx.strokeStyle='#ff8fa8'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(0,0,r+12+Math.sin(t*7)*2,0,TAU); ctx.stroke();
    ctx.globalAlpha=1;
  }
  // mutation shield
  if((e.shield||0)>0){
    let sh=Math.min(1,e.shield/300);
    ctx.globalAlpha=.25+.35*sh;
    ctx.strokeStyle='#b8ffd8'; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.arc(0,0,r+8+Math.sin(t*5)*2,0,TAU); ctx.stroke();
    ctx.globalAlpha=.1+.12*sh; ctx.fillStyle='#7dffb0';
    ctx.beginPath(); ctx.arc(0,0,r+6,0,TAU); ctx.fill();
    ctx.globalAlpha=.35+.3*sh; ctx.strokeStyle='#d9ffe9'; ctx.lineWidth=1.2;
    for(let i=0;i<6;i++){let a=i*TAU/6+t*.3; ctx.beginPath(); ctx.moveTo(Math.cos(a)*(r+8),Math.sin(a)*(r+8)); ctx.lineTo(Math.cos(a+.4)*(r+8),Math.sin(a+.4)*(r+8)); ctx.stroke();}
    ctx.globalAlpha=1;
  }
  // smash telegraph
  if(e.attack && e.attack.kind==='smash'){
    let k=1-clamp((e.attack.t||0)/(e.attack.wind||.8),0,1);
    ctx.save(); ctx.globalAlpha=.12+.2*k; ctx.fillStyle='rgba(179,74,90,.35)';
    ctx.beginPath(); ctx.arc(0,0,(e.attack.r||160)*(0.25+0.75*k),0,TAU); ctx.fill();
    ctx.strokeStyle='#d88a96'; ctx.lineWidth=2; ctx.setLineDash([8,8]); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  }
  ctx.restore();
}
{const _df=drawFoe; drawFoe=function(e){ if(e.type==='lowerdemon') return drawLowerDemon(e); return _df(e); };}

/* ===== DEMON (Trial 3 enemy) ===== */
function demonRage(e){ return e && e.hp>0 && e.max>0 && (e.hp/e.max) <= 0.5; }
function demonDmg(e,base){ return Math.round(base * (demonRage(e)?2:1)); }
function demonSlash(e,range,dmg,label){
  let T=hostileTarget(e); if(!T) return;
  e.aim=Math.atan2(T.y-e.y,T.x-e.x);
  enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:range,arc:1.05,life:.28,max:.28,big:false,color:'#7a0010',core:'#ffe0e4',glow:'#3d0008',accent:'#dc143c'});
  e.swing=.28;
  let dd=Math.hypot(T.x-e.x,T.y-e.y), off=Math.atan2(Math.sin(Math.atan2(T.y-e.y,T.x-e.x)-e.aim), Math.cos(Math.atan2(T.y-e.y,T.x-e.x)-e.aim));
  if(dd<=range+T.r && Math.abs(off)<1.0){
    damage(T,demonDmg(e,dmg),T.x,T.y,label||'DEMON SLASH','#b01020');
    burst(T.x,T.y,'#b3001b',12,5,'spark');
    burst(T.x,T.y,'#dc143c',8,4,'mist');
  }
  burst(e.x+Math.cos(e.aim)*Math.min(range-10,50), e.y+Math.sin(e.aim)*Math.min(range-10,50), '#8a0015', 10, 4, 'spark');
  sfx('hit');
}
{const _fm=foeMove; foeMove=function(e){
  if(e.type==='demon' && !e.shadowAlly){
    if(e.attack && (e.attack.phase==='lunge' || e.attack.kind==='slash')) return {x:0,y:0,power:0};
    let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1;
    let speed=d>90?1:0.25;
    return {x:-dx/d*speed,y:-dy/d*speed,power:speed};
  }
  return _fm(e);
};}
function updateDemon(e,dt){
  let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1;
  e.aim=Math.atan2(dy,dx);
  e.attackCd=Math.max(0,(e.attackCd||0)-dt);
  e.specialCd=Math.max(0,(e.specialCd||0)-dt);
  e.swing=Math.max(0,(e.swing||0)-dt);
  e.rage=demonRage(e);
  // blood particles
  if(Math.random() < dt*(e.rage?10:4)){
    particles.push({x:e.x+(Math.random()-.5)*e.r*1.2,y:e.y+(Math.random()-.5)*e.r*1.2,vx:(Math.random()-.5)*.6,vy:.3+Math.random()*1.2,life:.7+Math.random()*.4,max:1.1,size:2+Math.random()*2.5,color:Math.random()<.5?'#8b1010':'#c42020',shape:'spark'});
  }
  let a=e.attack;
  // lunge phase
  if(a && a.phase==='lunge'){
    a.life=(a.life||0)+dt;
    if(a.life > .06 && d <= e.r + T.r + 18 && !a.hit){
      a.hit=true;
      demonSlash(e, 95, a.dmg||14, e.rage?'ENRAGED DEMON SLASH':'DEMON SLASH');
    }
    // end lunge when dash ends or timeout
    if(e.dash<=0 || a.life>.32){
      e.dash=0; e.vx*=.2; e.vy*=.2;
      if(!a.hit && d <= e.r + T.r + 60) demonSlash(e, 95, a.dmg||14, e.rage?'ENRAGED DEMON SLASH':'DEMON SLASH');
      e.attack=null;
      e.attackCd = 2.4;
    }
    return;
  }
  // windup
  if(a){
    a.t-=dt;
    if(a.t<=0){
      if(a.kind==='dSlash'){
        a.phase='lunge'; a.life=0; a.hit=false;
        let sp = 20;
        e.dash=.26; e.vx=Math.cos(e.aim)*sp; e.vy=Math.sin(e.aim)*sp;
        ring(e.x,e.y,'#dc143c',e.r+50,'plain');
        burst(e.x,e.y,'#b3001b',10,4,'spark');
        burst(e.x,e.y,'#7a0010',6,3,'mist');
      } else {
        demonSlash(e, 90, a.dmg||10, e.rage?'ENRAGED DEMON SLASH':'DEMON SLASH');
        e.attack=null;
        e.attackCd = 2.6;
      }
    }
    return;
  }
  // choose attack
  if(d < e.r + T.r + 55 && e.attackCd<=0){
    e.attack={kind:'slash',t:.5,wind:.5,dmg:10};
    e.vx*=.3; e.vy*=.3;
  } else if(d < 360 && e.specialCd<=0){
    e.attack={kind:'dSlash',t:.5,wind:.5,dmg:14};
    e.specialCd = 10;
    e.vx*=.2; e.vy*=.2;
    texts.push({x:e.x,y:e.y-e.r-28,text:e.rage?'ENRAGED DASH!':'DEMON DASH!',color:'#dc143c',life:.45});
  } else if(d < 110 && e.attackCd<=0){
    e.attack={kind:'slash',t:.45,wind:.45,dmg:10};
  }
}
{const _uf=updateFoes; updateFoes=function(dt){
  _uf(dt);
  for(let e of enemies){
    if(!e || e.hp<=0 || e.shadowAlly || e.type!=='demon') continue;
    if(timeStopActive>0||e.frozen>0){ e.attack=null; continue; }
    updateDemon(e,dt);
  }
};}
function drawDemon(e){
  let t=elapsed, r=e.r, rage=demonRage(e);
  ctx.save(); ctx.translate(e.x,e.y);
  // glow
  let gg=ctx.createRadialGradient(0,0,r*.2,0,0,r*2.2);
  gg.addColorStop(0, rage?'rgba(140,20,20,.35)':'rgba(90,90,90,.18)');
  gg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gg; ctx.beginPath(); ctx.arc(0,0,r*2.2,0,TAU); ctx.fill();
  // spikes
  ctx.save();
  ctx.shadowBlur=rage?18:10; ctx.shadowColor=rage?'#8b1010':'#555';
  for(let i=0;i<10;i++){
    let a=i*TAU/10 + t*.15;
    let len=r*(0.55 + (i%2)*0.25) + (rage?4:0);
    let bx=Math.cos(a)*(r-2), by=Math.sin(a)*(r-2);
    let tx=Math.cos(a)*(r+len), ty=Math.sin(a)*(r+len);
    let px=Math.cos(a+Math.PI/2)*5, py=Math.sin(a+Math.PI/2)*5;
    ctx.fillStyle=i%2? '#5a5a5a':'#3f3f3f';
    ctx.beginPath(); ctx.moveTo(bx+px,by+py); ctx.lineTo(tx,ty); ctx.lineTo(bx-px,by-py); ctx.closePath(); ctx.fill();
    ctx.strokeStyle=rage?'#a82828':'#7a7a7a'; ctx.lineWidth=1; ctx.stroke();
  }
  ctx.restore();
  // body
  let g=ctx.createRadialGradient(-r*.35,-r*.35,r*.2,0,0,r);
  g.addColorStop(0,'#8a8a8a'); g.addColorStop(.55,'#5a5a5a'); g.addColorStop(1,'#2f2f2f');
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,r,0,TAU); ctx.fill();
  ctx.strokeStyle=rage?'#b33030':'#6b6b6b'; ctx.lineWidth=2.5; ctx.stroke();
  // cracks / blood veins
  ctx.strokeStyle=rage?'rgba(180,30,30,.85)':'rgba(120,20,20,.55)'; ctx.lineWidth=1.6;
  for(let i=0;i<4;i++){ let a=i*TAU/4 + .4; ctx.beginPath(); ctx.moveTo(Math.cos(a)*r*.2,Math.sin(a)*r*.2); ctx.lineTo(Math.cos(a+.25)*r*.6,Math.sin(a+.25)*r*.6); ctx.lineTo(Math.cos(a-.1)*r*.92,Math.sin(a-.1)*r*.92); ctx.stroke(); }
  // blood drips
  ctx.fillStyle='rgba(150,10,24,.85)';
  for(let i=0;i<4;i++){ let bx=(i-1.5)*r*.28; ctx.beginPath(); ctx.ellipse(bx, r*.1 + (i%2?5:0), 2.2, 5, 0, 0, TAU); ctx.fill(); }
  // rage aura (crimson)
  if(rage){
    let aura=ctx.createRadialGradient(0,0,r*.6,0,0,r+26);
    aura.addColorStop(0,'rgba(120,0,10,0)');
    aura.addColorStop(.6,'rgba(160,0,20,.12)');
    aura.addColorStop(1,'rgba(220,20,60,'+(0.18+.10*Math.sin(t*8))+')');
    ctx.fillStyle=aura; ctx.beginPath(); ctx.arc(0,0,r+26,0,TAU); ctx.fill();
    ctx.globalAlpha=.45 + .2*Math.sin(t*8);
    ctx.strokeStyle='#dc143c'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(0,0,r+9+Math.sin(t*6)*2,0,TAU); ctx.stroke();
    ctx.globalAlpha=.22 + .12*Math.sin(t*8+1);
    ctx.strokeStyle='#8b0000'; ctx.lineWidth=5; ctx.beginPath(); ctx.arc(0,0,r+16+Math.sin(t*6+1)*2,0,TAU); ctx.stroke();
    ctx.globalAlpha=1;
  }
  ctx.restore();
}
{const _df=drawFoe; drawFoe=function(e){ if(e.type==='demon') return drawDemon(e); return _df(e); };}
{const _db=drawBall; drawBall=function(b,isBlue){ if(!isBlue && b && b.type==='demon') return; return _db(b,isBlue); };}
/* ===== FROZEN LOTUS (Trial 3 Wave 3) ===== */
{const _fm=foeMove; foeMove=function(e){
  if(e.type==='frozenlotus' && !e.shadowAlly){
    if(e.attack) return {x:0,y:0,power:0};
    let T=hostileTarget(e),dx=e.x-T.x,dy=e.y-T.y,d=Math.hypot(dx,dy)||1;
    let fast=Math.min(5,blue.lotusSlowStacks||0)>=5;
    let speed=d>(fast?110:150)?(fast?1.7:0.6):(fast?0.5:0.1);
    speed*=(e.iceHaste||1);
    return {x:-dx/d*speed,y:-dy/d*speed,power:speed};
  }
  return _fm(e);
};}
let frozenPetals=[],playerFreeze=0,lotusScreenT=0,iceLotus=[],iceShards=[];
function lotusSlash(e,dmg){
  let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy),off=Math.atan2(Math.sin(Math.atan2(dy,dx)-e.aim),Math.cos(Math.atan2(dy,dx)-e.aim));
  sfx('enemy');
  enemySlashes.push({x:e.x,y:e.y,angle:e.aim,radius:e.r+62,arc:1.2,life:.3,max:.3,big:true,color:'#dff4ff',core:'#ffffff',glow:'#8cecff',accent:'#bfeaff'});
  e.swing=.28;
  burst(e.x+Math.cos(e.aim)*70,e.y+Math.sin(e.aim)*70,'#dff4ff',16,6,'snow');
  burst(e.x+Math.cos(e.aim)*70,e.y+Math.sin(e.aim)*70,'#bfeaff',10,4,'shard');
  if(d<=e.r+blue.r+95 && Math.abs(off)<=1.2){
    if(T===blue&&equippedSkin==='chrono'&&chronoBarrier>0){barrierBlock(Math.atan2(-dy,-dx));return}
    hostileHit(T,dmg,T.x,T.y,'LOTUS SLASH','#dff4ff');
  }
}
function updateFrozenLotus(e,dt){
  let T=hostileTarget(e),dx=T.x-e.x,dy=T.y-e.y;
  e.aim=Math.atan2(dy,dx);
  e.color='#dff4ff'; e.glow='#8cecff';
  let dm=e.dmgMul||1;
  e._lotusFx=Math.max(0,(e._lotusFx||0)-dt);
  e._bloomCd=Math.max(0,((e._bloomCd==null)?4:e._bloomCd)-dt);
  e._bloomT=Math.max(0,(e._bloomT||0)-dt);
  e._breathT=Math.max(0,(e._breathT||0)-dt);
  e._petalFlash=Math.max(0,(e._petalFlash||0)-dt);
  // drifting ice trail
  if(Math.random()<dt*14){
    particles.push({x:e.x+(Math.random()-.5)*e.r, y:e.y+(Math.random()-.5)*e.r, vx:(Math.random()-.5)*.4, vy:.15+Math.random()*.3, life:.9+Math.random()*.6, max:1.5, size:2+Math.random()*2.5, color:Math.random()<.5?'#dff6ff':'#bfeaff', shape:Math.random()<.6?'mist':'snow'});
  }
  // floating ice shards / petals
  if(Math.random()<dt*4){
    particles.push({x:e.x+(Math.random()-.5)*e.r*1.4, y:e.y+(Math.random()-.5)*e.r*1.4, vx:(Math.random()-.5)*.3, vy:-.1-Math.random()*.25, life:1+Math.random()*.6, max:1.6, size:2.5+Math.random()*2, color:'#eafcff', shape:Math.random()<.5?'shard':'leaf'});
  }
  // frost pulse
  if(e._lotusFx<=0){
    e._lotusFx=1.8;
    ring(e.x,e.y,'#bfeaff',e.r+36,'plain');
    burst(e.x,e.y,'#dff6ff',6,2.2,'shard');
  }
  // lotus bloom pulse
  if(e._bloomCd<=0){
    e._bloomCd=6;
    e._bloomT=.9;
    ring(e.x,e.y,'#eafcff',e.r+60,'prism');
    burst(e.x,e.y,'#ffffff',12,3.4,'leaf');
    burst(e.x,e.y,'#bfeaff',8,2.4,'snow');
    sfx('effect');
  }
  // FREEZING BREATHE - every 10s, +10% slow stack on the player (max 50%)
  e._breathCd=Math.max(0,((e._breathCd==null)?10:e._breathCd)-dt);
  if(e._breathCd<=0){
    e._breathCd=10;
    e._breathT=.9;
    lotusScreenT=3;
    let stacks=Math.min(5,(blue.lotusSlowStacks||0)+1);
    blue.lotusSlowStacks=stacks;
    let a0=Math.atan2(T.y-e.y,T.x-e.x);
    for(let i=0;i<18;i++){
      let a=a0+(Math.random()-.5)*.9, sp=1.5+Math.random()*3;
      particles.push({x:e.x+Math.cos(a)*e.r*.4, y:e.y+Math.sin(a)*e.r*.4, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp, life:.5+Math.random()*.35, max:.9, size:2+Math.random()*3, color:Math.random()<.5?'#eafcff':'#bfeaff', shape:Math.random()<.6?'mist':'snow'});
    }
    texts.push({x:blue.x,y:blue.y-blue.r-24,text:stacks>=5?'FREEZING BREATHE · MAX SLOW 50%':'FREEZING BREATHE · SLOW '+stacks*10+'%',color:'#bfeaff',life:1.1});
    ring(e.x,e.y,'#bfeaff',e.r+50,'plain');
    ring(blue.x,blue.y,'#eafcff',blue.r+30,'plain');
    sfx('skill');
  }
  // LOTUS PETALS - telegraph, then fire a 3-petal volley
  e._petalCd=Math.max(0,((e._petalCd==null)?2.5:e._petalCd)-dt);
  if(e._petalCd<=0 && !e._petalWind){
    e._petalCd=4.5;
    e._petalWind=.7;
    texts.push({x:e.x,y:e.y-e.r-26,text:'LOTUS PETALS!',color:'#dff4ff',life:.7});
    ring(e.x,e.y,'#eafcff',e.r+22,'plain');
    sfx('enemy');
  }
  if(e._petalWind){
    e._petalWind-=dt;
    if(e._petalWind<=0){
      e._petalWind=0;
      e._petalFlash=.4;
      let base=Math.atan2(T.y-e.y,T.x-e.x);
      frozenPetals.push({x:e.x+Math.cos(base)*(e.r+8), y:e.y+Math.sin(base)*(e.r+8), vx:Math.cos(base)*8.5, vy:Math.sin(base)*8.5, life:4, rot:base, spin:(Math.random()-.5)*.2, size:7.5, dmg:8*dm});
      ring(e.x,e.y,'#eafcff',e.r+30,'plain');
      burst(e.x,e.y,'#ffffff',8,2.6,'leaf');
      sfx('enemy');
    }
  }
  // ENRAGE at max slow: faster movement + dash slash
  let enraged=Math.min(5,blue.lotusSlowStacks||0)>=5;
  e._enraged=enraged;
  if(enraged){
    e._dashCd=Math.max(0,((e._dashCd==null)?1:e._dashCd)-dt);
    let da=e.attack;
    if(da && da.kind==='lotusDash'){
      if(da.phase==='windup'){
        da.t-=dt;
        if(da.t<=0){
          da.phase='lunge'; da.life=0; da.hit=false;
          dash(e,{x:Math.cos(e.aim),y:Math.sin(e.aim)});
          ring(e.x,e.y,'#bfeaff',e.r+55,'plain');
          burst(e.x,e.y,'#dff4ff',14,5,'snow');
          burst(e.x,e.y,'#bfeaff',10,4,'shard');
        }
      } else {
        da.life=(da.life||0)+dt;
        let dd=Math.hypot(blue.x-e.x,blue.y-e.y);
        if(da.life>.05 && dd<e.r+blue.r+18 && !da.hit){ da.hit=true; lotusSlash(e,14*dm); }
        if(e.dash<=0 || da.life>.32){
          e.dash=0; e.vx*=.15; e.vy*=.15;
          if(!da.hit && dd<e.r+blue.r+70) lotusSlash(e,14*dm);
          e.attack=null; e._dashCd=6;
        }
      }
    } else if(!da && e._dashCd<=0){
      let dd=Math.hypot(blue.x-e.x,blue.y-e.y);
      if(dd<380 && dd>50){
        e.attack={kind:'lotusDash',phase:'windup',t:.45};
        e.vx*=.2; e.vy*=.2;
        texts.push({x:e.x,y:e.y-e.r-28,text:'LOTUS DASH!',color:'#bfeaff',life:.5});
        ring(e.x,e.y,'#bfeaff',e.r+35,'plain');
      }
    }
  }
  // close-range slash
  e._meleeCd=Math.max(0,((e._meleeCd==null)?1.2:e._meleeCd)-dt);
  if(e._meleeCd<=0 && !e.attack && Math.hypot(blue.x-e.x,blue.y-e.y) < e.r+blue.r+55){
    e._meleeCd=2.4;
    lotusSlash(e,10*dm);
  }
  // ICE DEMON phase 2: below 60% HP, summon Ice Lotus once and become twice as fast
  if(e.iceDemon&&!e._icePhase&&e.hp>0&&e.hp<=e.max*.6){
    e._icePhase=true;e.iceHaste=2;e.speed=(e.speed||2.4)*2;e._summonCd=30;e._iceMutCd=10;e.iceMut=0;
    poisoned=poisoned.filter(p=>p.target!==e);
    spawnIceLotus(e);
    texts.push({x:e.x,y:e.y-e.r-52,text:'ICE DEMON · AWAKENED',color:'#dff6ff',life:1.8,font:'bold 15px Segoe UI'});
    toast('ICE DEMON · ICE LOTUS SUMMONED · DOUBLE SPEED · POISON IMMUNE · FLESH MUTATION');
    ring(e.x,e.y,'#eafcff',e.r+100,'prism');ring(e.x,e.y,'#bfeaff',e.r+60,'plain');
    burst(e.x,e.y,'#ffffff',26,6,'snow');burst(e.x,e.y,'#bfeaff',18,5,'shard');
    shake=Math.max(shake,12);hitStop=Math.max(hitStop,.05);sfx('skill');
  }
  // ICE LOTUS summon at max slow (10s life, respawns every 30s)
  e._summonCd=Math.max(0,((e._summonCd==null)?0:e._summonCd)-dt);
  if(Math.min(5,blue.lotusSlowStacks||0)>=5 && iceLotus.length===0 && e._summonCd<=0){
    spawnIceLotus(e);
    e._summonCd=30;
  }
}
function spawnIceLotus(e){
  let a=Math.random()*TAU, rr=e.r+90;
  iceLotus.push({x:clamp(e.x+Math.cos(a)*rr,60,W-60), y:clamp(e.y+Math.sin(a)*rr,60,H-60), life:10, max:10, shotCd:1, rot:Math.random()*TAU, dmg:6*(e.dmgMul||1)});
  ring(e.x,e.y,'#eafcff',e.r+70,'prism');
  ring(e.x,e.y,'#bfeaff',e.r+40,'plain');
  burst(e.x,e.y,'#dff4ff',16,4,'snow');
  burst(e.x,e.y,'#bfeaff',10,3,'shard');
  texts.push({x:e.x,y:e.y-e.r-40,text:'ICE LOTUS',color:'#eafcff',life:.9});
  sfx('skill');
}
function updateIceLotus(dt){
  if(!iceLotus.length && !iceShards.length) return;
  let cm=chronoMul()*(ihQ&&ihQ.slow?0.8:1);
  for(let L of iceLotus){
    L.life-=dt; L.rot+=dt*.8;
    L.shotCd-=dt*cm;
    // drifting frost aura
    if(Math.random()<dt*10) particles.push({x:L.x+(Math.random()-.5)*46, y:L.y+(Math.random()-.5)*46, vx:(Math.random()-.5)*.3, vy:-.1-Math.random()*.2, life:.9+Math.random()*.5, max:1.4, size:2+Math.random()*2, color:Math.random()<.5?'#eafcff':'#bfeaff', shape:Math.random()<.5?'mist':'snow'});
    if(L.shotCd<=0 && L.life>0){
      L.shotCd=1.1;
      let a=Math.atan2(blue.y-L.y,blue.x-L.x);
      iceShards.push({x:L.x+Math.cos(a)*20,y:L.y+Math.sin(a)*20,vx:Math.cos(a)*6,vy:Math.sin(a)*6,life:3,rot:a,dmg:L.dmg||6});
      ring(L.x,L.y,'#eafcff',34,'plain');
      burst(L.x,L.y,'#dff4ff',5,1.8,'snow');
    }
    if(L.life<=0){
      burst(L.x,L.y,'#dff4ff',14,3.5,'snow');
      burst(L.x,L.y,'#bfeaff',8,2.5,'shard');
      ring(L.x,L.y,'#bfeaff',70,'plain');
    }
  }
  iceLotus=iceLotus.filter(L=>L.life>0);
  for(let q of iceShards){
    q.x+=q.vx*dt*60*cm; q.y+=q.vy*dt*60*cm; q.life-=dt;
    if(Math.random()<dt*25) particles.push({x:q.x,y:q.y,vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3,life:.35,max:.35,size:1.4+Math.random(),color:'#eafcff',shape:'snow'});
    if(blue.hp>0 && q.life>0 && Math.hypot(blue.x-q.x,blue.y-q.y)<blue.r+7){
      damage(blue,q.dmg||6,q.x,q.y,'ICICLE','#dff4ff');
      burst(q.x,q.y,'#eafcff',8,2.5,'shard');
      ring(blue.x,blue.y,'#bfeaff',55,'plain');
      q.life=0;
    }
    if(q.x<30||q.x>W-30||q.y<30||q.y>H-30) q.life=0;
  }
  iceShards=iceShards.filter(q=>q.life>0);
}
function drawIceLotus(){
  if(!iceLotus.length && !iceShards.length) return;
  let t=elapsed;
  ctx.save(); ctx.setTransform(RS,0,0,RS,0,0); ctx.scale(CW/W,CH/H);
  for(let L of iceLotus){
    let fade=clamp(L.life/.6,0,1)*clamp((L.max-L.life)/.4,0,1);
    ctx.save(); ctx.translate(L.x,L.y);
    // frost branches
    for(let i=0;i<5;i++){
      let a=L.rot+i*TAU/5+Math.sin(t*.7+i)*.08;
      drawFrostBranch(Math.cos(a)*14, Math.sin(a)*14, a, 26+4*Math.sin(t*1.4+i), .35*fade, 1.1);
    }
    // blooming petals
    for(let layer=0;layer<2;layer++){
      let petals=layer?8:6;
      for(let i=0;i<petals;i++){
        let a=(i/petals)*TAU + L.rot*(layer?-1:1);
        ctx.save(); ctx.rotate(a);
        ctx.globalAlpha=fade*((layer?.4:.7)+.1*Math.sin(t*2+i));
        ctx.fillStyle=layer?'#dff4ff':'#ffffff';
        ctx.strokeStyle='#bfeaff'; ctx.lineWidth=1;
        ctx.beginPath(); ctx.moveTo(0,8); ctx.quadraticCurveTo(10,-16,0,-34); ctx.quadraticCurveTo(-10,-16,0,8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
    // ice core
    ctx.globalAlpha=fade;
    ctx.fillStyle='#dff4ff'; ctx.strokeStyle='#eafcff'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.arc(0,0,13+Math.sin(t*4)*1.5,0,TAU); ctx.fill(); ctx.stroke();
    // orbiting snowflakes
    for(let i=0;i<4;i++){ let a=t*1.2+i*TAU/4; drawSnowflake(Math.cos(a)*30, Math.sin(a)*30*.8, 3.5, a+t, .6*fade, '#eafcff'); }
    // orbiting ice shards
    for(let i=0;i<2;i++){ let a=-t*.9+i*Math.PI; drawIceShard(Math.cos(a)*36, Math.sin(a)*36*.85, 4, a, .7*fade, '#bfeaff', '#ffffff'); }
    // life ring
    ctx.globalAlpha=fade*.7; ctx.strokeStyle='#bfeaff'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(0,0,44,-Math.PI/2,-Math.PI/2+TAU*(L.life/L.max)); ctx.stroke();
    ctx.restore();
  }
  // icicles
  for(let q of iceShards){
    ctx.save(); ctx.translate(q.x,q.y); ctx.rotate(q.rot);
    ctx.globalAlpha=.95;
    ctx.fillStyle='#eafcff'; ctx.strokeStyle='#bfeaff'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(9,0); ctx.lineTo(-6,-3.5); ctx.lineTo(-2,0); ctx.lineTo(-6,3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha=1;
  ctx.restore();
}
function lotusScreenActive(){return lotusScreenT>0 || Math.min(5,blue.lotusSlowStacks||0)>=5}
function updateLotusPetals(dt){
  // Freezing Breathe screen frost: 3s, permanent at max slow stacks
  if(lotusScreenT>0 && Math.min(5,blue.lotusSlowStacks||0)<5) lotusScreenT=Math.max(0,lotusScreenT-dt);
  if(lotusScreenActive() && state==='playing'){
    if(Math.random()<dt*40) particles.push({x:Math.random()*W, y:-10, vx:(Math.random()-.5)*.6, vy:2+Math.random()*2, life:3.5, max:3.5, size:1.8+Math.random()*2.2, color:Math.random()<.5?'#eafcff':'#bfeaff', shape:'snow'});
    if(Math.random()<dt*6) particles.push({x:Math.random()*W, y:-10, vx:(Math.random()-.5)*.4, vy:1.2+Math.random()*1.2, life:4, max:4, size:6+Math.random()*5, color:'#dff4ff', shape:'mist'});
  }
  if(!frozenPetals.length) return;
  let cm=chronoMul()*(ihQ&&ihQ.slow?0.8:1);
  for(let p of frozenPetals){
    p.life-=dt*cm; p.rot+=p.spin*dt*60;
    let dx=blue.x-p.x,dy=blue.y-p.y,d=Math.hypot(dx,dy)||1;
    let sp=Math.hypot(p.vx,p.vy)||1;
    p.vx+=(dx/d*sp-p.vx)*Math.min(1,dt*8);
    p.vy+=(dy/d*sp-p.vy)*Math.min(1,dt*8);
    p.x+=p.vx*dt*60*cm; p.y+=p.vy*dt*60*cm;
    if(Math.random()<dt*30) particles.push({x:p.x,y:p.y,vx:(Math.random()-.5)*.4,vy:(Math.random()-.5)*.4,life:.4,max:.4,size:1.5+Math.random()*1.5,color:'#eafcff',shape:'snow'});
    if(blue.hp>0 && d<blue.r+9 && p.life>0){
      damage(blue,p.dmg||8,p.x,p.y,'LOTUS PETAL','#dff4ff');
      if(!playerInvincible()){
        playerFreeze=Math.max(playerFreeze,.5);
        playerStun=Math.max(playerStun,.5);
        texts.push({x:blue.x,y:blue.y-blue.r-24,text:'FROZEN 0.5s',color:'#bfeaff',life:.8});
        ring(blue.x,blue.y,'#bfeaff',70,'plain');
        burst(blue.x,blue.y,'#eafcff',10,3,'snow');
        burst(blue.x,blue.y,'#bfeaff',6,2,'shard');
      }
      p.life=0;
    }
    if(p.x<40||p.x>W-40||p.y<40||p.y>H-40) p.life=0;
  }
  frozenPetals=frozenPetals.filter(p=>p.life>0);
}
{const _uf=updateFoes; updateFoes=function(dt){
  _uf(dt);
  for(let e of enemies){
    if(!e || e.hp<=0 || e.shadowAlly || e.type!=='frozenlotus') continue;
    if(timeStopActive>0||e.frozen>0) continue;
    // ICE DEMON hell-form: immune to poison and mutates its flesh every 10s (wisteria cannot stop it)
    if(e.iceDemon&&e._icePhase&&e.hp>0&&e.hp<=e.max*.6){
      e._iceMutCd=Math.max(0,((e._iceMutCd==null)?10:e._iceMutCd)-dt);
      e.iceMut=Math.max(0,(e.iceMut||0)-dt);
      if(e.iceMut<=0&&e._iceMutCd<=0&&!e.attack){
        e.iceMut=2.6;e._iceMutCd=10;e.vx*=.2;e.vy*=.2;e.attack=null;
        texts.push({x:e.x,y:e.y-e.r-34,text:'FLESH MUTATION',color:'#7dffb0',life:1.0});
        ring(e.x,e.y,'#7dffb0',e.r+70,'plain');
        burst(e.x,e.y,'#7dffb0',18,5,'mist');
        sfx('skill');
      }
      if(e.iceMut>0){
        e.vx*=Math.pow(.001,dt);e.vy*=Math.pow(.001,dt);
        if(Math.random()<dt*10)ring(e.x,e.y,'rgba(125,255,176,'+(0.15+Math.random()*.15)+')',e.r+20+Math.random()*20,'plain');
        continue;
      }
    }
    updateFrozenLotus(e,dt*(e.iceHaste||1));
  }
  updateLotusPetals(dt);
  updateIceLotus(dt);
};}
function drawFrozenLotus(e){
  let t=elapsed, r=e.r;
  let bloomK=e._bloomT>0?Math.sin((1-e._bloomT/.9)*Math.PI):0;
  let petalK=e._petalFlash>0?e._petalFlash/.4:0;
  let bob=Math.sin(t*1.6)*3, breathe=1+Math.sin(t*2.2)*.035+bloomK*.08;
  ctx.save(); ctx.translate(e.x,e.y+bob);
  // frost branches behind (sway + pulse)
  for(let i=0;i<6;i++){
    let a=i*TAU/6 + t*.08;
    let sway=Math.sin(t*1.2+i)*.12;
    let len=r*(.7+.25*(.5+.5*Math.sin(t*1.5+i)));
    drawFrostBranch(Math.cos(a)*r*.55, Math.sin(a)*r*.55, a+sway, len, .35+.2*Math.sin(t*1.5+i), 1.1);
  }
  // FREEZING BREATHE cone
  if(e._breathT>0){
    let k=clamp(e._breathT/.9,0,1);
    ctx.save(); ctx.rotate(e.aim);
    ctx.globalAlpha=.16*k;
    ctx.fillStyle='#eafcff';
    ctx.beginPath(); ctx.moveTo(r*.4,0); ctx.arc(0,0,r*2.6,-.42,.42); ctx.closePath(); ctx.fill();
    for(let i=0;i<5;i++){
      let u=(i/5+r*.3)%1, aa=Math.sin(t*6+i*1.7)*.32*u;
      drawSnowflake(r*(.8+u*1.7), Math.sin(aa)*r*(.35+u*.7), 3+u*2.5, t*3+i, .45*k*(1-u*.5), '#eafcff');
    }
    ctx.restore();
  }
  // LOTUS PETALS telegraph
  if(e._petalWind>0){
    let k=1-e._petalWind/.7;
    ctx.save(); ctx.rotate(e.aim);
    ctx.globalAlpha=.25+.35*k;
    ctx.strokeStyle='#eafcff'; ctx.lineWidth=2;
    ctx.setLineDash([10,8]);
    ctx.beginPath(); ctx.arc(0,0,r+34+18*k,-.5,.5); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha=.12+.18*k; ctx.fillStyle='#dff4ff';
    ctx.beginPath(); ctx.moveTo(r*.5,0); ctx.arc(0,0,r+52*k,-.45,.45); ctx.closePath(); ctx.fill();
    drawSnowflake(r+20+26*k, 0, 4+k*3, elapsed*4, .5+.5*k, '#eafcff');
    ctx.restore();
  }
  // LOTUS DASH telegraph
  if(e.attack && e.attack.kind==='lotusDash' && e.attack.phase==='windup'){
    let k=1-clamp(e.attack.t/.45,0,1);
    ctx.save(); ctx.rotate(e.aim);
    ctx.globalAlpha=.2+.5*k;
    ctx.strokeStyle='#dff4ff'; ctx.lineWidth=3;
    ctx.setLineDash([14,10]);
    ctx.beginPath(); ctx.moveTo(r+10,0); ctx.lineTo(r+90+k*30,0); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(0,0,r+62,-1.2,1.2); ctx.stroke();
    ctx.restore();
  }
  ctx.save(); ctx.scale(breathe,breathe);
  // orbiting snowflakes (orbit pulse + spin)
  for(let i=0;i<6;i++){
    let a=t*.5 + i*TAU/6;
    let orb=r+22+Math.sin(t*2+i)*5;
    drawSnowflake(Math.cos(a)*orb, Math.sin(a)*orb*.8, 4.2+Math.sin(t*3+i)*.8, a+t*.4, .7+.2*Math.sin(t*2+i), '#eafcff');
  }
  // white lotus petals (two layers, blooming)
  for(let layer=0; layer<2; layer++){
    let petals = layer?8:6, dir = layer?-1:1;
    for(let i=0;i<petals;i++){
      let a=(i/petals)*TAU + t*.06*dir + layer*.3;
      let rad=(layer? r*1.3 : r*1.05)*(1+Math.sin(t*1.8+i*.7+layer)*.06+bloomK*.2+petalK*.18);
      ctx.save(); ctx.rotate(a + Math.sin(t*1.4+i)*.05);
      ctx.globalAlpha = (layer? .5 : .8) + bloomK*.15 + petalK*.15;
      ctx.fillStyle = layer? '#dff4ff' : '#ffffff';
      ctx.strokeStyle = petalK>0?'#eafcff':'#bfeaff'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, r*.25);
      ctx.quadraticCurveTo(r*.30, -rad*.55, 0, -rad);
      ctx.quadraticCurveTo(-r*.30, -rad*.55, 0, r*.25);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  // ice core (pulsing)
  let corePulse=r*(.7+.03*Math.sin(t*3)+bloomK*.06+petalK*.05);
  ctx.fillStyle='#dff4ff'; ctx.strokeStyle='#eafcff'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(0,0,corePulse,0,TAU); ctx.fill(); ctx.stroke();
  // rotating frost crystal facets
  ctx.strokeStyle='rgba(140,236,255,.85)'; ctx.lineWidth=1.4;
  for(let i=0;i<6;i++){
    let a=i*TAU/6 + t*.35;
    ctx.beginPath(); ctx.moveTo(Math.cos(a)*r*.14,Math.sin(a)*r*.14); ctx.lineTo(Math.cos(a+.12)*r*.44,Math.sin(a+.12)*r*.44); ctx.lineTo(Math.cos(a-.05)*r*.64,Math.sin(a-.05)*r*.64); ctx.stroke();
  }
  // twinkling frost sparks
  for(let i=0;i<3;i++){
    let a=t*.9+i*TAU/3;
    ctx.globalAlpha=.4+.4*Math.sin(t*4+i);
    ctx.fillStyle='#ffffff';
    ctx.beginPath(); ctx.arc(Math.cos(a)*r*.4, Math.sin(a)*r*.4, 1.6, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha=1;
  // orbiting ice shards (front, animated radius + spin)
  for(let i=0;i<4;i++){
    let a=-t*.7 + i*TAU/4;
    let orb=r+10+Math.sin(t*2.4+i)*4;
    drawIceShard(Math.cos(a)*orb, Math.sin(a)*orb*.85, 4.5+Math.sin(t*3+i), a+t*1.2, .8, '#bfeaff', '#ffffff');
  }
  // base mist (pulsing)
  ctx.globalAlpha=.3+.08*Math.sin(t*2)+bloomK*.12;
  ctx.fillStyle='#eafcff';
  ctx.beginPath(); ctx.ellipse(0, r*.8-bob, r*1.05, r*.3, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha=1;
  ctx.restore();
  ctx.restore();
}
{const _df=drawFoe; drawFoe=function(e){ if(e.type==='frozenlotus') return drawFrozenLotus(e); return _df(e); };}
{const _db=drawBall; drawBall=function(b,isBlue){ if(!isBlue && b && b.type==='frozenlotus') return; return _db(b,isBlue); };}
function drawLotusPetals(){
  if(!frozenPetals.length) return;
  ctx.save(); ctx.setTransform(RS,0,0,RS,0,0); ctx.scale(CW/W,CH/H);
  for(let p of frozenPetals){
    ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot);
    let a=clamp(p.life/1.2,0,1);
    ctx.globalAlpha=.85*a;
    ctx.fillStyle='#f4fdff'; ctx.strokeStyle='#bfeaff'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(0,-p.size); ctx.quadraticCurveTo(p.size*.75,0,0,p.size); ctx.quadraticCurveTo(-p.size*.75,0,0,-p.size); ctx.fill(); ctx.stroke();
    ctx.globalAlpha=.45*a; ctx.strokeStyle='#eafcff';
    ctx.beginPath(); ctx.moveTo(0,-p.size*.7); ctx.lineTo(0,p.size*.7); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function drawLotusPlayerFx(){
  let stacks=Math.min(5,blue.lotusSlowStacks||0);
  let lock=0;
  for(let e of enemies){ if(e&&e.hp>0&&!e.shadowAlly&&e.type==='frozenlotus'&&e._petalWind>0) lock=Math.max(lock,1-e._petalWind/.7); }
  if(!(playerFreeze>0) && !stacks && lock<=0) return;
  ctx.save(); ctx.setTransform(RS,0,0,RS,0,0); ctx.scale(CW/W,CH/H);
  // petal target lock reticle
  if(lock>0){
    let a0=elapsed*3;
    ctx.globalAlpha=.3+.6*lock;
    for(let i=0;i<4;i++){
      let a=a0+i*TAU/4;
      drawIceShard(blue.x+Math.cos(a)*(blue.r+18-6*lock), blue.y+Math.sin(a)*(blue.r+18-6*lock), 5, a, .7, '#eafcff', '#ffffff');
    }
    drawSnowflake(blue.x, blue.y, blue.r+14-4*lock, a0, .4+.4*lock, '#bfeaff');
    ctx.globalAlpha=1;
  }
  // stacking slow: orbiting snowflakes around the player
  for(let i=0;i<stacks;i++){
    let a=elapsed*1.2+i*TAU/Math.max(stacks,1);
    drawSnowflake(blue.x+Math.cos(a)*(blue.r+10), blue.y+Math.sin(a)*(blue.r+10)*.8, 3.2, a+elapsed, .55, '#bfeaff');
  }
  // frozen cage
  if(playerFreeze>0){
    let k=clamp(playerFreeze/.5,0,1);
    ctx.globalAlpha=.55*k;
    for(let i=0;i<6;i++){
      let a=elapsed*.6+i*TAU/6;
      drawIceShard(blue.x+Math.cos(a)*(blue.r+6), blue.y+Math.sin(a)*(blue.r+6), 6.5, a, .8*k, '#bfeaff', '#ffffff');
    }
    ctx.globalAlpha=.25*k;
    ctx.fillStyle='#dff4ff';
    ctx.beginPath(); ctx.arc(blue.x,blue.y,blue.r+4,0,TAU); ctx.fill();
    ctx.globalAlpha=1;
  }
  ctx.restore();
}
function drawLotusScreen(){
  if(!lotusScreenActive() || state!=='playing') return;
  let t=elapsed;
  let maxed=Math.min(5,blue.lotusSlowStacks||0)>=5;
  let k=maxed?1:clamp(lotusScreenT/3,0,1);
  ctx.save(); ctx.setTransform(RS,0,0,RS,0,0); ctx.scale(CW/W,CH/H);
  // icy tint
  ctx.globalAlpha=.08+.05*k;
  ctx.fillStyle='#bfeaff';
  ctx.fillRect(0,0,W,H);
  // frost branches creeping from the edges
  let ea=.22+.22*k;
  for(let i=0;i<4;i++){
    let u=(i+.5)/4;
    drawFrostBranch(u*W, 0, Math.PI/2+Math.sin(t*.5+i)*.1, 70+40*k, ea, 1.2);
    drawFrostBranch(u*W, H, -Math.PI/2+Math.cos(t*.5+i)*.1, 70+40*k, ea, 1.2);
    drawFrostBranch(0, u*H, Math.sin(t*.6+i)*.1, 60+40*k, ea, 1.2);
    drawFrostBranch(W, u*H, Math.PI+Math.cos(t*.6+i)*.1, 60+40*k, ea, 1.2);
  }
  // drifting snowflakes overlay
  for(let i=0;i<10;i++){
    let u=(t*.05+i*.37)%1, x=((i*.618+t*.02)%1)*W;
    drawSnowflake(x, u*H, 3+(i%3), t*2+i, .12+.15*k, '#eafcff');
  }
  ctx.globalAlpha=1;
  ctx.restore();
}
{const _r=render; render=function(){_r();drawLotusScreen();drawLotusPetals();drawIceLotus();drawLotusPlayerFx();};}



/* ===== INSECT KATANA + INSECT HASHIRA - butterfly venom blade and centipede dance ===== */
const IH={qCd:30,qApexCd:24,kCd:9,qPrep:.45,qRetreat:1400,kPrep:.38,kDash:.14,zigN:4,zigSeg:.085,hitDmg:7,burst:40,kDmg:34,qDmg:40,pTicks:4,pDmg:6,kTicks:5,kDmgTick:8,qTicks:5,qDmgTick:10,stun:3};
let ihQ=null,ihInvuln=0,ihGhosts=[],ihThrusts=[],ihHex=[],ihButterflies=[],ihAmbT=0,ihGhostT=0,ihMoteT=0,ihCracks=[];
let ihEnraged=false,ihPiSkills=true,ihAct=null,ihSmoke=null,ihEnrageTipShown=false,ihWisteria=[],ihPiCd=0,ihPoisonMist=[];
function ihClear(){ihQ=null;ihInvuln=0;ihGhosts=[];ihThrusts=[];ihHex=[];ihButterflies=[];ihAmbT=0;ihGhostT=0;ihMoteT=0;ihCracks=[];ihEnraged=false;ihPiSkills=true;ihAct=null;ihSmoke=null;ihEnrageTipShown=false;ihWisteria=[];ihPiCd=0;ihPoisonMist=[]}
function poisonTickDamage(p){let d=(p&&p.dmg)||5;if(equippedSkin==='insecthashira'){d*=hasApex('insecthashira')?1.45:1.3;if(ihEnraged)d*=2}return Math.max(1,Math.round(d))}
function ihPI(){return equippedSkin==='insecthashira'&&ihEnraged}
function ihPiMoves(){return ihPI()&&ihPiSkills}
function ihInSmoke(x,y){return !!ihSmoke&&ihSmoke.life>0&&Math.hypot(x-ihSmoke.x,y-ihSmoke.y)<=ihSmoke.r}
function ihHorseflyCritBonus(){return ((ihAct&&ihAct.kind==='horsefly')||(equippedSkin==='insecthashira'&&ihInSmoke(blue.x,blue.y)))? .2 : 0}
function ihHealBlocked(t){return equippedSkin==='insecthashira'&&!!t&&!t.iceDemon&&poisoned.some(p=>p.target===t&&p.life>0)}
function ihIceImmune(t){return !!t&&!!t.iceDemon&&t.hp>0&&t.hp<=t.max*.6}
function ihStunTarget(t,sec){if(!t||t.hp<=0)return;sec=sec||5;t.frozen=Math.max(t.frozen||0,sec);t.stunT=Math.max(t.stunT||0,sec);t.vx=0;t.vy=0;t.attack=null;t.dashWarn=null;t._ihStunUntil=Math.max(t._ihStunUntil||0,elapsed+sec)}
function ikCanWield(){return equippedSkin==='insecthashira'}
function ihApplyPoison(t,ticks,dmg){if(!t||t.hp<=0)return;
 if(ihIceImmune(t)){
  if(elapsed-(t._iceImmuneTextT||0)>.8){t._iceImmuneTextT=elapsed;texts.push({x:t.x,y:t.y-t.r-30,text:'POISON IMMUNE',color:'#dff6ff',life:.8});ring(t.x,t.y,'#eafcff',70,'plain')}
  return;
 }
 ticks=ticks||IH.pTicks;dmg=dmg||IH.pDmg;let e=poisoned.find(p=>p.target===t);
 if(e){e.life=ticks;e.maxTicks=ticks;e.ticks=0;e.tick=0;e.dmg=Math.max(e.dmg||0,dmg);e.insect=true;e.color='#c084fc';e.ringColor='#7c3aed'}
 else poisoned.push({target:t,life:ticks,tick:0,ticks:0,maxTicks:ticks,dmg,insect:true,color:'#c084fc',ringColor:'#7c3aed'});
 texts.push({x:t.x,y:t.y-t.r-26,text:'WESTERIA POISON',color:'#c084fc',life:.9});
 ihButterflyBurst(t.x,t.y,6,1.2,2.9,.8,'#c084fc','#e9d5ff');ring(t.x,t.y,'#7c3aed',72,'prism');}
function ihReflectPoison(src){
 if(equippedSkin!=='insecthashira')return false;
 if(src&&src.hp>0&&!src.shadowAlly)ihApplyPoison(src,IH.pTicks,IH.pDmg);
 texts.push({x:blue.x,y:blue.y-blue.r-22,text:src&&src.hp>0?'POISON REFLECTED':'POISONED',color:'#c084fc',life:.9});
 ihButterflyBurst(blue.x,blue.y,10,1.8,3.1,.95,'#c084fc','#e9d5ff');ring(blue.x,blue.y,'#7c3aed',80,'prism');
 return true;
}
function ihHexPath(x,y,r,rot){ctx.beginPath();for(let i=0;i<6;i++){let a=rot+i*Math.PI/3,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath()}
function ihPushButterfly(x,y,vx,vy,size,life,c1,c2){if(ihButterflies.length>fxCount(90,20))return;ihButterflies.push({x,y,vx,vy,size,life,max:life,rot:Math.random()*TAU,flap:Math.random()*TAU,c1:c1||'#d8b4fe',c2:c2||'#f4eaff'})}
function ihButterflyBurst(x,y,n,power,size,life,c1,c2){if(!(Q.parts>0))return;n=Math.max(1,Math.round((n||8)*Math.min(1,Q.parts)));for(let i=0;i<n;i++){let a=Math.random()*TAU,s=(power||1.5)*(.35+Math.random()*1.05),sz=(size||3)*(.75+Math.random()*.5);ihPushButterfly(x+(Math.random()-.5)*16,y+(Math.random()-.5)*16,Math.cos(a)*s,Math.sin(a)*s-.35,sz,(life||.9)*(.7+Math.random()*.5),i%2?(c1||'#c084fc'):(c2||'#f4eaff'),i%2?(c2||'#f4eaff'):(c1||'#c084fc'))}}
/* Horsefly smoke cloud · reusable spawn / animation helpers */
function ihPushWisteria(x,y,size,life,vx,vy,seed,rot){if(ihWisteria.length>fxCount(90,24))return;ihWisteria.push({x,y,vx:vx??(Math.random()-.5)*.35,vy:vy??(-.35-Math.random()*.5),size,life,max:life,rot:rot??Math.random()*TAU,seed:seed??Math.random()*10})}
function ihSmokePuff(x,y,n,color,power,shape){let partScale=Q.parts??1;if(partScale<=0)return;n=Math.round((n||1)*Math.min(1,partScale));if(n<=0)return;for(let i=0;i<n;i++){let a=Math.random()*TAU,s=(power||.5)*(.35+Math.random());particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-.12,life:.75+Math.random()*.5,max:1.2,size:2+Math.random()*3,color:color||(Math.random()<.5?'#c084fc':'#7c3aed'),shape:shape||'mist'})}}
function ihSpawnWisteriaMist(x,y,r,duration){let life=duration||3;ihPoisonMist.push({x,y,r:r||48,life,max:life,t:0,tick:.15});ihSmokePuff(x,y,8,'#c084fc',1.2,'mist');ihSmokePuff(x,y,4,'#e9d5ff',1,'mist')}
function ihSmokeCloud(x,y,r,duration){return {x,y,r:r||320,life:duration||10,max:duration||10,t:0}}
function ihSmokeBurst(sm){if(!sm)return;ihSmokePuff(sm.x,sm.y,18,'#c084fc',5,'mist');ihSmokePuff(sm.x,sm.y,8,'#7c3aed',4,'mist');ihButterflyBurst(sm.x,sm.y,12,2.4,3.4,1.2,'#c084fc','#f4eaff')}
function ihUpdateSmokeCloud(sm,dt){if(!sm)return;sm.t=(sm.t||0)+dt;let a=Math.random()*TAU,rr=Math.sqrt(Math.random())*sm.r*.9;if(Math.random()<dt*10){let px=sm.x+Math.cos(a)*rr,py=sm.y+Math.sin(a)*rr;ihSmokePuff(px,py,1,Math.random()<.5?'#c084fc':'#7c3aed',.45,'mist')}if(Math.random()<dt*6){let a2=Math.random()*TAU,rr2=Math.sqrt(Math.random())*sm.r*.82;ihPushButterfly(sm.x+Math.cos(a2)*rr2,sm.y+Math.sin(a2)*rr2,(Math.random()-.5)*.7,-.4-Math.random()*.6,2.4+Math.random()*2.2,1+Math.random()*.6,Math.random()<.5?'#c084fc':'#d8b4fe','#f4eaff')}}
function ihDrawWisteriaFlower(w,alphaScale){let a=clamp((w.life||1)/(w.max||1),0,1)*(alphaScale??1);ctx.save();ctx.translate(w.x,w.y);ctx.rotate((w.rot||0)+Math.sin(elapsed*1.5+(w.seed||0))*.25);ctx.globalAlpha=a*.85;ctx.fillStyle='#c084fc';ctx.shadowBlur=12;ctx.shadowColor='#7c3aed';for(let i=0;i<5;i++){let an=i*TAU/5;ctx.beginPath();ctx.ellipse(Math.cos(an)*(w.size||3)*.9,Math.sin(an)*(w.size||3)*.9,(w.size||3)*.6,(w.size||3)*.35,an,0,TAU);ctx.fill()}ctx.globalAlpha=a;ctx.fillStyle='#f4eaff';ctx.beginPath();ctx.arc(0,0,(w.size||3)*.32,0,TAU);ctx.fill();ctx.globalAlpha=a*.5;ctx.strokeStyle='#e9d5ff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,(w.size||3)*.4);ctx.quadraticCurveTo((w.size||3)*.3,(w.size||3)*1.4,(w.size||3)*.1,(w.size||3)*2.1);ctx.stroke();ctx.restore()}
function ihDrawWisteriaMist(m){
 let remaining=clamp((m.life||0)/(m.max||1),0,1),age=clamp(1-remaining,0,1),k=Math.min(clamp(age/.2,0,1),clamp((m.life||0)/.5,0,1),remaining,1);if(k<=0)return;
 let r=m.r||48,t=m.t||0,sprite=ihSmokeMistSprite();ctx.save();ctx.globalCompositeOperation='lighter';
 let puffs=Q.lite?3:4;for(let i=0;i<puffs;i++){
  let an=i*TAU/puffs+t*.25,rr=r*(.12+.22*(i%3)),x=m.x+Math.cos(an)*rr,y=m.y+Math.sin(an)*rr*.75,pr=r*(.20+.04*(i%3))*(1+Math.sin(t*1.5+i)*.06),pw=pr*1.3,ph=pr*.82;
  ctx.globalAlpha=.12*k;ctx.drawImage(sprite,x-pw/2,y-ph/2,pw,ph);
 }
 ctx.restore();}
let _ihSmokeMistSprite=null;
function ihSmokeMistSprite(){
 if(_ihSmokeMistSprite)return _ihSmokeMistSprite;
 let c=document.createElement('canvas');c.width=c.height=256;let x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,128);
 g.addColorStop(0,'rgba(192,132,252,.20)');g.addColorStop(.45,'rgba(124,58,237,.14)');g.addColorStop(.78,'rgba(76,29,149,.05)');g.addColorStop(1,'rgba(76,29,149,0)');x.fillStyle=g;x.fillRect(0,0,256,256);_ihSmokeMistSprite=c;return c;
}
function ihDrawSmokeCloud(sm){
 if(!sm)return;
 let r=sm.r,t=sm.t||((sm.max||1)-(sm.life||0)),fadeIn=clamp(t/.45,0,1),fadeOut=clamp((sm.life||0)/.85,0,1),k=Math.min(fadeIn,fadeOut,1);if(k<=0)return;
 let sprite=ihSmokeMistSprite();ctx.save();ctx.globalCompositeOperation='lighter';
 // cached soft mist sprite; scattered puffs fill the range without per-frame gradients, shadows, glowing orb, or extra rings
 let puffs=fxCount(16,8);for(let i=0;i<puffs;i++){
  let an=i*2.39996+t*.025+Math.sin(t*.18+i)*.10,radial=Math.sqrt((i+.5)/puffs)*r*.94;
  let x=sm.x+Math.cos(an)*radial+Math.sin(t*.35+i*1.7)*r*.022,y=sm.y+Math.sin(an)*radial*.92+Math.cos(t*.30+i*1.3)*r*.022;
  let pr=r*(.15+.045*(i%5))*(1+Math.sin(t*.5+i)*.06),pw=pr*1.45,ph=pr*.96;
  ctx.globalAlpha=k*.42;ctx.drawImage(sprite,x-pw/2,y-ph/2,pw,ph);
 }
 let vr=r*1.08;ctx.globalAlpha=k*.34;ctx.drawImage(sprite,sm.x-vr/2,sm.y-vr/2,vr,vr);ctx.restore();
 // thin range outline marking the exact inside/outside boundary
 ctx.save();ctx.globalAlpha=k*.38;ctx.strokeStyle='rgba(244,234,255,.78)';ctx.lineWidth=1.5;ctx.shadowBlur=0;ctx.beginPath();ctx.arc(sm.x,sm.y,r,0,TAU);ctx.stroke();ctx.restore();
 let flN=Q.lite?2:4;for(let i=0;i<flN;i++){let an=elapsed*.5+i*TAU/flN,rr=r*(.15+.30*(i%3))+Math.sin(elapsed*1.3+i)*6,x=sm.x+Math.cos(an)*rr,y=sm.y+Math.sin(an)*rr*.78+Math.sin(elapsed*1.8+i)*4;ihDrawWisteriaFlower({x,y,size:3.6+(i%3)*.55,rot:elapsed*.25+i*.7,seed:i*1.3,life:1,max:1},k*.95)}
 let bN=Q.lite?3:5;for(let i=0;i<bN;i++){let an=elapsed*1.12+i*TAU/bN,rr=r*(.22+.20*(i%3))+Math.sin(elapsed*1.5+i)*7,x=sm.x+Math.cos(an)*rr,y=sm.y+Math.sin(an)*rr*.76+Math.sin(elapsed*2.2+i)*5;drawButterfly(x,y,4+(i%3),an+Math.PI/2,elapsed*11+i*.4,k*.92,'#d8b4fe','#f4eaff')}
}
function ihFace(t){if(t)wAim=Math.atan2(t.y-blue.y,t.x-blue.x)}
function ihAttack(){
 if(ihPiMoves())return ihSixfold();
 if(state!=='playing'||ihQ||weaponCd>0)return;
 if(!ikCanWield()){toast('ONLY INSECT HASHIRA CAN WIELD THE INSECT KATANA');return}
 let T=nearestEnemy();if(!T){toast('NO TARGET');return}
 let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1;
 if(d>380){toast('OUT OF REACH');return}
 weaponCd=2.6;wFire=1;wAim=Math.atan2(dy,dx);sfx('sword');
 let base=Math.atan2(dy,dx),ox=blue.x,oy=blue.y;
 let riseX=clamp(blue.x+Math.cos(base)*Math.min(d*.28,80),42,W-42);
 let riseY=clamp(blue.y+Math.sin(base)*Math.min(d*.28,80)-72,42,H-42);
 let ex=clamp(T.x-Math.cos(base)*(T.r+blue.r+10),42,W-42);
 let ey=clamp(T.y-Math.sin(base)*(T.r+blue.r+10),42,H-42);
 ihInvuln=Math.max(ihInvuln,.35);
 ihQ={phase:'jrise',t:0,target:T,sx:ox,sy:oy,rx:riseX,ry:riseY,ex,ey,px:ox,py:oy,stabs:0,stabT:0,base,hit:[]};
 ihGhosts.push({x:ox,y:oy,life:.28,max:.28,r:blue.r,wing:true});
 ihHex.push({x:ox,y:oy,r:10,max:72,life:.45,maxLife:.45,rot:base});
 ihButterflyBurst(ox,oy,8,1.4,3,.9,'#c084fc','#f4eaff');ring(ox,oy,'#c084fc',64,'prism');
 for(let i=0;i<5;i++){let a=Math.random()*TAU,s=.5+Math.random()*.8;ihPushButterfly(ox,oy-8,Math.cos(a)*s,-1.4-Math.random()*1.2,2.8+Math.random()*2.2,1+Math.random()*.5)}
 texts.push({x:ox,y:oy-blue.r-28,text:'BUTTERFLY DANCE',color:'#e9d5ff',life:1.0});
}
function ihZig(T){
 let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,px=-uy,py=ux,pts=[];
 for(let i=1;i<=IH.zigN;i++){
  let k=i/(IH.zigN+1),side=i%2?1:-1,off=side*(34+Math.random()*24)*(1-k*.3);
  pts.push({x:clamp(blue.x+dx*k+px*off,42,W-42),y:clamp(blue.y+dy*k+py*off,42,H-42)});
 }
 return pts;
}
function ihSting(){
 if(ihPiMoves())return ihHorsefly();
 if(state!=='playing'||ihQ)return;
 if(!ikCanWield()){toast('ONLY INSECT HASHIRA CAN WIELD THE INSECT KATANA');return}
 if(skillCd>0)return;
 let T=nearestEnemy();if(!T){toast('NO TARGET FOR BEE STING');return}
 let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1;
 if(d>640){toast('OUT OF REACH');return}
 skillCd=IH.kCd;wSkill=1;ihFace(T);ihInvuln=Math.max(ihInvuln,.2);
 ihQ={phase:'kprep',t:0,target:T,sx:blue.x,sy:blue.y,ex:blue.x,ey:blue.y};
 ring(blue.x,blue.y,'#7c3aed',124,'prism');ring(blue.x,blue.y,'#f4eaff',84,'prism');
 ihButterflyBurst(blue.x,blue.y,14,1.8,3.2,1,'#c084fc','#f4eaff');
 texts.push({x:blue.x,y:blue.y-blue.r-34,text:'BEE STING: TRUE FLUTTER',color:'#e9d5ff',life:1.1});
 toast('BEE STING: TRUE FLUTTER');
}
function ihEnterPI(){
 ihEnraged=true;ihPiSkills=true;ihEnrageTipShown=true;ihPiCd=50;
 texts.push({x:blue.x,y:blue.y-blue.r-48,text:'POISON INJECTION',color:'#e9d5ff',life:1.6});
 ring(blue.x,blue.y,'#7c3aed',220,'prism');ring(blue.x,blue.y,'#c084fc',150,'prism');ring(blue.x,blue.y,'#f4eaff',90,'prism');
 ihButterflyBurst(blue.x,blue.y,30,2.8,4,1.4,'#c084fc','#f4eaff');
 ihHex.push({x:blue.x,y:blue.y,r:30,max:220,life:1,maxLife:1,rot:0});
 burst(blue.x,blue.y,'#c084fc',28,8,'mist');
 shake=Math.max(shake,16);hitStop=Math.max(hitStop,.06);sfx('skill');
 toast('POISON INJECTION ON · 50s SWITCH CD');
}
function ihExitPI(){
 ihEnraged=false;ihPiSkills=true;ihAct=null;ihWisteria=[];ihPiCd=50;
 texts.push({x:blue.x,y:blue.y-blue.r-42,text:'POISON INJECTION OFF',color:'#c084fc',life:1.2});
 ring(blue.x,blue.y,'#7c3aed',150,'prism');ring(blue.x,blue.y,'#c084fc',90,'prism');
 toast('POISON INJECTION OFF · 50s SWITCH CD');
}
function ihTogglePI(){
 if(state!=='playing'||equippedSkin!=='insecthashira')return;
 if(ihPiCd>0){toast('POISON INJECTION SWITCH RECHARGING · '+Math.ceil(ihPiCd)+'s');return}
 if(ihEnraged)ihExitPI();else ihEnterPI();
 updateHud();
}
/* Poison Injection theme: plays while the mode is on, except Trial 3 wave 3 (Ice Demon) where the frost theme owns the fight. */
function ihPiMusicWanted(){
 if(state!=='playing'||equippedSkin!=='insecthashira'||!ihEnraged)return false;
 if(stage===TRIAL3_STAGE&&(trialWave(stage)||1)===3)return false;
 if(ecl.dom||graveDomain||shadowDomains.length||(ecl.domCharge||0)>0)return false;
 return true;
}
function ihSyncPiMusic(){
 if(ihPiMusicWanted()){if(musicTrack==='battle'||musicTrack==='insectTheme')setMusic('insectTheme');return}
 if(musicTrack!=='insectTheme')return;
 if(state!=='playing')return;
 if(ecl.dom)setMusic('eclipse');
 else if((ecl.domCharge||0)>0)setMusic('off');
 else if(stage===TRIAL3_STAGE&&(trialWave(stage)||1)===3&&equippedSkin==='insecthashira'&&equippedWeapon==='insectkatana')setMusic('insectFrost');
 else setMusic(graveDomain?'lastPiece':shadowDomains.length?'shadow':'battle');
}
function ihDragonfly(){
 if(state!=='playing'||ihQ||ihAct)return;
 if(!ikCanWield()){toast('ONLY INSECT HASHIRA CAN WIELD THE INSECT KATANA');return}
 let T=nearestEnemy();if(!T){toast('NO TARGET FOR DANCE OF THE DRAGONFLY');return}
 skinAbilityCd=20;
 let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1;
 ihFace(T);
 let sideA=Math.random()*TAU,sideD=(T.r||24)+blue.r+90,base=Math.atan2(dy,dx);
 ihAct={kind:'dragon',phase:'approach',t:0,target:T,sx:blue.x,sy:blue.y,base,hits:0,hitT:0,invuln:true,
  ex:clamp(T.x+Math.cos(sideA)*sideD,42,W-42),ey:clamp(T.y+Math.sin(sideA)*sideD,42,H-42)};
 ihInvuln=Math.max(ihInvuln,.1);
 ring(blue.x,blue.y,'#c084fc',130,'prism');ring(blue.x,blue.y,'#f4eaff',78,'prism');
 ring(T.x,T.y,'#7c3aed',118,'prism');
 ihButterflyBurst(blue.x,blue.y,18,2.1,3.4,1.1,'#c084fc','#f4eaff');
 ihHex.push({x:T.x,y:T.y,r:22,max:130,life:.6,maxLife:.6,rot:Math.random()*.6});
 texts.push({x:blue.x,y:blue.y-blue.r-36,text:'DANCE OF THE DRAGONFLY',color:'#e9d5ff',life:1.3});
 toast('DANCE OF THE DRAGONFLY');sfx('sword');
}
function ihSixfold(){
 if(state!=='playing'||ihQ||ihAct)return;
 if(!ikCanWield()){toast('ONLY INSECT HASHIRA CAN WIELD THE INSECT KATANA');return}
 if(weaponCd>0)return;
 let T=nearestEnemy();if(!T){toast('NO TARGET');return}
 let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1;
 if(d>300){toast('OUT OF REACH');return}
 weaponCd=5;wFire=1;ihFace(T);sfx('sword');
 ihAct={kind:'sixfold',phase:'thrust',t:0,target:T,hits:0,hitT:.1,total:0,invuln:false,base:Math.atan2(dy,dx)};
 ring(T.x,T.y,'#c084fc',86,'prism');ihButterflyBurst(blue.x,blue.y,10,1.5,3,.9,'#c084fc','#f4eaff');
 ihThrusts.push({x1:blue.x,y1:blue.y,x2:T.x,y2:T.y,life:.2,max:.2,c:'#f4eaff'});
 texts.push({x:blue.x,y:blue.y-blue.r-30,text:'SIXFOLD THRUST',color:'#e9d5ff',life:1});
 toast('SIXFOLD THRUST');
}
function ihHorsefly(){
 if(state!=='playing'||ihQ||ihAct)return;
 if(!ikCanWield()){toast('ONLY INSECT HASHIRA CAN WIELD THE INSECT KATANA');return}
 if(skillCd>0)return;
 skillCd=30;wSkill=1;blue.vx=0;blue.vy=0;
 ihAct={kind:'horsefly',phase:'delay',t:0,invuln:false};
 ihSmokePuff(blue.x,blue.y,4,'#c084fc',1.2,'mist');
 ihButterflyBurst(blue.x,blue.y,6,1.9,3.3,1,'#c084fc','#f4eaff');
 texts.push({x:blue.x,y:blue.y-blue.r-34,text:'DANCE OF THE HORSEFLY',color:'#e9d5ff',life:1.1});
 toast('DANCE OF THE HORSEFLY · CHARGING');
}
function ihUpdateAct(dt){
 let q=ihAct;if(!q)return;
 if(q.kind==='dragon'){
  let T=ihLiveTarget(q);
  if(q.phase==='approach'){
   q.t+=dt;let p=clamp(q.t/.2,0,1),e=1-Math.pow(1-p,3);
   blue.x=q.sx+(q.ex-q.sx)*e;blue.y=q.sy+(q.ey-q.sy)*e;blue.vx=0;blue.vy=0;
   if(ihGhosts.length<32)ihGhosts.push({x:blue.x,y:blue.y,life:.22,max:.22,r:blue.r,wing:true});
   if(p>=1){q.phase='slash';q.t=0;q.hits=0;q.hitT=0;q.stage='dash';ring(blue.x,blue.y,'#f4eaff',90,'prism')}
   return;
  }
  if(!T&&q.phase!=='retreat'){
   q.phase='retreat';q.t=0;q.sx=blue.x;q.sy=blue.y;let a=q.base+Math.PI;
   q.ex=clamp(blue.x+Math.cos(a)*190,42,W-42);q.ey=clamp(blue.y+Math.sin(a)*190,42,H-42);
  }
  if(q.phase==='slash'){
   ihFace(T);q.t+=dt;q.hitT=(q.hitT||0)+dt;
   let dashStep=.12,thrustStep=.10;
   function finishThrust(){
    q.hitT=0;q.stage='dash';q.hits=(q.hits||0)+1;
    if(q.hits>=8){
     let away=q.base+Math.PI;
     q.phase='retreat';q.t=0;q.sx=blue.x;q.sy=blue.y;
     q.ex=clamp(blue.x+Math.cos(away)*210,42,W-42);q.ey=clamp(blue.y+Math.sin(away)*210,42,H-42);
     ihThrusts.push({x1:blue.x,y1:blue.y,x2:q.ex,y2:q.ey,life:.2,max:.2,c:'#f4eaff'});
     ring(blue.x,blue.y,'#7c3aed',120,'prism');sfx('dash');
    }
   }
   if(q.stage==='through'){
    q.throughT=(q.throughT||0)+dt;let p=clamp(q.throughT/(q.throughDur||.18),0,1),e=p*p*(3-2*p);
    blue.x=q.throughSx+(q.throughEx-q.throughSx)*e;blue.y=q.throughSy+(q.throughEy-q.throughSy)*e;blue.vx=0;blue.vy=0;
    if(ihGhosts.length<36)ihGhosts.push({x:blue.x,y:blue.y,life:.22,max:.22,r:blue.r,wing:true});
    ihThrusts.push({x1:q.throughSx,y1:q.throughSy,x2:blue.x,y2:blue.y,life:.14,max:.14,c:'#d8b4fe'});
    if(!q.throughHit&&p>=.45){
     q.throughHit=true;
     if(T.hp>0){
      damage(T,20+meleeSkinBonus(),T.x,T.y,'DRAGONFLY THRUST','#c084fc');ihApplyPoison(T,IH.pTicks,IH.pDmg);ihStunTarget(T,5);
      if(!q.stunShown){q.stunShown=true;texts.push({x:T.x,y:T.y-(T.r||24)-34,text:'STUNNED 5s',color:'#ffe45c',life:1.0})}
     }
     ring(T.x,T.y,'#c084fc',58,'prism');ihButterflyBurst(T.x,T.y,8,1.6,3,.9,'#c084fc','#f4eaff');
     for(let i=0;i<3;i++){let ba=Math.random()*TAU,s=.8+Math.random()*1.2;ihPushButterfly(T.x+(Math.random()-.5)*20,T.y+(Math.random()-.5)*20,Math.cos(ba)*s,Math.sin(ba)*s-.2,2.6+Math.random()*2.2,.75+Math.random()*.4)}
     shake=Math.max(shake,4);hitStop=Math.max(hitStop,.012);
    }
    if(p>=1)finishThrust();
   }else if(q.stage==='thrust'){
    if(q.hitT>=thrustStep){
     q.hitT=0;q.stage='through';q.throughT=0;q.throughHit=false;
     let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
     let through=((T.r||24)+blue.r+90);
     q.throughSx=blue.x;q.throughSy=blue.y;
     q.throughEx=clamp(T.x+ux*through,42,W-42);q.throughEy=clamp(T.y+uy*through,42,H-42);
     q.throughDur=.18;
     ihThrusts.push({x1:q.throughSx,y1:q.throughSy,x2:q.throughEx,y2:q.throughEy,life:.18,max:.18,c:'#ffffff'});
    }
   }else if(q.hitT>=dashStep){
    q.hitT=0;q.stage='thrust';
    let ox=blue.x,oy=blue.y;
    let a=Math.random()*TAU,rr=(T.r||24)+blue.r+80+Math.random()*45;
    if(ihGhosts.length<34)ihGhosts.push({x:ox,y:oy,life:.22,max:.22,r:blue.r,wing:true});
    blue.x=clamp(T.x+Math.cos(a)*rr,42,W-42);blue.y=clamp(T.y+Math.sin(a)*rr,42,H-42);blue.vx=0;blue.vy=0;
    if(ihGhosts.length<34)ihGhosts.push({x:blue.x,y:blue.y,life:.22,max:.22,r:blue.r,wing:true});
   }
   return;
  }
  if(q.phase==='retreat'){
   q.t+=dt;let p=clamp(q.t/.24,0,1),e=1-Math.pow(1-p,3);
   blue.x=q.sx+(q.ex-q.sx)*e;blue.y=q.sy+(q.ey-q.sy)*e;blue.vx=0;blue.vy=0;
   if(ihGhosts.length<30&&Math.random()<.7)ihGhosts.push({x:blue.x,y:blue.y,life:.2,max:.2,r:blue.r,wing:true});
   if(p>=1){ihAct=null;ihInvuln=Math.max(ihInvuln,.2);ring(blue.x,blue.y,'#c084fc',90,'prism')}
   return;
  }
  return;
 }
 if(q.kind==='sixfold'){
  if(q.phase==='through'){
   q.t+=dt;let p=clamp(q.t/.18,0,1),e=1-Math.pow(1-p,3);
   blue.x=q.sx+(q.ex-q.sx)*e;blue.y=q.sy+(q.ey-q.sy)*e;blue.vx=0;blue.vy=0;
   if(ihGhosts.length<36)ihGhosts.push({x:blue.x,y:blue.y,life:.22,max:.22,r:blue.r,wing:true});
   ihThrusts.push({x1:q.sx,y1:q.sy,x2:blue.x,y2:blue.y,life:.16,max:.16,c:'#e9d5ff'});
   if(!q.pierced&&p>=.42){
    q.pierced=true;
    if(q.target&&q.target.hp>0){let bh=q.target.hp,bsh=q.target.shield||0;_dmgSilent++;damage(q.target,10+meleeSkinBonus(),q.tx,q.ty,'SIXFOLD · 2X','#e9d5ff');_dmgSilent--;q.total=(q.total||0)+Math.max(0,bh-q.target.hp)+Math.max(0,bsh-(q.target.shield||0));ihStunTarget(q.target,2)}
    ihSpawnWisteriaMist(q.tx,q.ty,48,3);
    ring(q.tx,q.ty,'#e9d5ff',86,'prism');ring(q.tx,q.ty,'#c084fc',52,'prism');
    ihButterflyBurst(q.tx,q.ty,12,1.8,3.4,1,'#c084fc','#f4eaff');
    for(let i=0;i<6;i++){let ba=Math.random()*TAU;ihPushButterfly(q.tx+Math.cos(ba)*16,q.ty+Math.sin(ba)*16,Math.cos(ba)*2.2,Math.sin(ba)*2.2-.3,2.6+Math.random()*2,.8+Math.random()*.5)}
    shake=Math.max(shake,7);hitStop=Math.max(hitStop,.02);
   }
   if(p>=1){
    ihAct=null;ihInvuln=Math.max(ihInvuln,.08);
    let tot=Math.round(q.total||0);
    texts.push({x:blue.x,y:blue.y-blue.r-56,text:'SIXFOLD · '+tot+' TOTAL',color:'#e9d5ff',life:1.8,font:'bold 15px Segoe UI'});
    toast('SIXFOLD THRUST · '+tot+' TOTAL DAMAGE');
   }
   return;
  }
  let T=ihLiveTarget(q);
  if(!T){if(q.total>0){let tot=Math.round(q.total);texts.push({x:blue.x,y:blue.y-blue.r-56,text:'SIXFOLD · '+tot+' TOTAL',color:'#e9d5ff',life:1.8,font:'bold 15px Segoe UI'});toast('SIXFOLD THRUST · '+tot+' TOTAL DAMAGE')}ihAct=null;return}
  ihFace(T);q.t+=dt;q.hitT+=dt;
  let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1;
  if(d>T.r+blue.r+26){let sp=Math.min(d-(T.r+blue.r+26),dt*520);blue.x+=dx/d*sp;blue.y+=dy/d*sp;blue.vx=0;blue.vy=0}
  while(q.hits<6&&q.hitT>=.1){
   q.hitT-=.1;q.hits++;
   let ox=blue.x+(Math.random()-.5)*20,oy=blue.y+(Math.random()-.5)*20;
   ihThrusts.push({x1:ox,y1:oy,x2:T.x,y2:T.y,life:.16,max:.16,c:'#ffffff'});
   if(q.hits<6){
    ring(T.x,T.y,'#c084fc',48,'prism');ihButterflyBurst(T.x,T.y,5,1.3,2.8,.8,'#c084fc','#f4eaff');
    if(T.hp>0){let bh=T.hp,bsh=T.shield||0;_dmgSilent++;damage(T,5+meleeSkinBonus(),T.x,T.y,'SIXFOLD','#c084fc');_dmgSilent--;q.total=(q.total||0)+Math.max(0,bh-T.hp)+Math.max(0,bsh-(T.shield||0))}
    shake=Math.max(shake,3);
   }else{
    q.phase='through';q.t=0;q.sx=blue.x;q.sy=blue.y;
    let tx=T.x,ty=T.y;
    let awayA=Math.atan2(dy,dx)+Math.PI,awayDist=210;q.ex=clamp(blue.x+Math.cos(awayA)*awayDist,42,W-42);q.ey=clamp(blue.y+Math.sin(awayA)*awayDist,42,H-42);
    q.tx=tx;q.ty=ty;q.tr=T.r;q.pierced=false;
    ring(tx,ty,'#e9d5ff',66,'prism');ihButterflyBurst(tx,ty,6,1.4,3,.8,'#c084fc','#f4eaff');
    shake=Math.max(shake,4);
   }
  }
  return;
 }
 if(q.kind==='horsefly'){
  q.t+=dt;
  if(Math.random()<dt*12){let a=Math.random()*TAU,rr=blue.r+20+Math.random()*26;particles.push({x:blue.x+Math.cos(a)*rr,y:blue.y+Math.sin(a)*rr,vx:-Math.cos(a)*.7,vy:-.5-Math.random()*.6,life:.8,max:.8,size:2+Math.random()*2.6,color:Math.random()<.5?'#c084fc':'#e9d5ff',shape:'mist'})}
  if(Math.random()<dt*6){let a=Math.random()*TAU;ihPushButterfly(blue.x+Math.cos(a)*(blue.r+16),blue.y+Math.sin(a)*(blue.r+16),-Math.cos(a)*.6,-.5-Math.random()*.5,2.6+Math.random()*2,1+Math.random()*.4,'#c084fc','#f4eaff')}
  if(q.t>=1){
   ihSmoke=ihSmokeCloud(blue.x,blue.y,320,10);   ihSmokeBurst(ihSmoke);
   texts.push({x:blue.x,y:blue.y-blue.r-40,text:'HORSEFLY SMOKE · 10s',color:'#e9d5ff',life:1.2});
   shake=Math.max(shake,10);hitStop=Math.max(hitStop,.04);sfx('skill');
   ihAct=null;
  }
  return;
 }
}
function ihLiveTarget(q){let T=q&&q.target;if(T&&T.hp>0&&!T.shadowAlly)return T;T=nearestEnemy();if(q)q.target=T;return T||null}
function ihCast(){
 if(ihPiMoves())return ihDragonfly();
 if(state!=='playing'||ihQ)return;
 let T=nearestEnemy();if(!T){toast('NO TARGET FOR HUNDRED-LEGGED ZIGZAG');return}
 skinAbilityCd=hasApex('insecthashira')?IH.qApexCd:IH.qCd;
 wSkill=1;ihFace(T);ihInvuln=Math.max(ihInvuln,.35);
 ihQ={phase:'qprep',t:0,target:T,sx:blue.x,sy:blue.y,ex:blue.x,ey:blue.y,px:blue.x,py:blue.y,pts:[],idx:0,segT:0,slash:[],slashI:0,slam:null,slow:true};
 ring(blue.x,blue.y,'#c084fc',155,'prism');ring(blue.x,blue.y,'#f4eaff',96,'prism');
 ring(T.x,T.y,'#7c3aed',135,'prism');
 ihButterflyBurst(blue.x,blue.y,20,2.1,3.4,1.1,'#c084fc','#f4eaff');
 ihHex.push({x:blue.x,y:blue.y,r:16,max:160,life:.72,maxLife:.72,rot:0});
 ihHex.push({x:T.x,y:T.y,r:24,max:150,life:.7,maxLife:.7,rot:.45});
 for(let i=0;i<7;i++){let a=Math.random()*TAU,s=.8+Math.random()*1.6;ihPushButterfly(blue.x+Math.cos(a)*30,blue.y+Math.sin(a)*30,Math.cos(a)*s,Math.sin(a)*s,3+Math.random()*3,1+Math.random()*.6)}
 texts.push({x:blue.x,y:blue.y-blue.r-36,text:'HUNDRED-LEGGED ZIGZAG',color:'#e9d5ff',life:1.4});
 toast('CENTIPEDE: HUNDRED-LEGGED ZIGZAG');
}
function ihUpdate(dt){
 if(elapsed<=dt*1.5){ihClear();return}
 ihSyncPiMusic();
 // Dragonfly stuns use an explicit expiry because ordinary frozen countdown only ticks on contact.
 for(let e of enemies){
  if(!e||e.hp<=0||!e._ihStunUntil)continue;
  let rem=e._ihStunUntil-elapsed;
  if(rem<=0){e._ihStunUntil=0;e.frozen=0;e.stunT=0}
  else{e.frozen=Math.max(1e-4,rem);e.stunT=Math.max(e.stunT||0,rem);e.vx=0;e.vy=0;e.attack=null;e.dashWarn=null}
 }
 ihInvuln=Math.max(0,ihInvuln-dt);
 for(let a of [ihGhosts,ihThrusts,ihHex,ihButterflies])for(let o of a)o.life-=dt;
 for(let c of ihCracks)c.life-=dt*(ihQ?.2:1);
 ihGhosts=ihGhosts.filter(o=>o.life>0);ihThrusts=ihThrusts.filter(o=>o.life>0);ihHex=ihHex.filter(o=>o.life>0);ihButterflies=ihButterflies.filter(o=>o.life>0);ihCracks=ihCracks.filter(o=>o.life>0);
 if(ihCracks.length>12)ihCracks.splice(0,ihCracks.length-12);
 if(ihGhosts.length>36)ihGhosts.splice(0,ihGhosts.length-36);if(ihThrusts.length>24)ihThrusts.splice(0,ihThrusts.length-24);if(ihHex.length>16)ihHex.splice(0,ihHex.length-16);if(ihButterflies.length>120)ihButterflies.splice(0,ihButterflies.length-120);
 for(let b of ihButterflies){b.x+=b.vx;b.y+=b.vy;b.vx*=.985;b.vy*=.985;b.vy-=.008;b.rot+=dt*.5;b.flap+=dt*13}
 if(state==='playing'&&equippedWeapon==='insectkatana'){
  ihMoteT-=dt;
  if(ihMoteT<=0&&weaponCd<=0){ihMoteT=Q.lite?.5:.16;let a=Math.random()*TAU,rr=blue.r+22+Math.random()*10;particles.push({x:blue.x+Math.cos(a)*rr,y:blue.y+Math.sin(a)*rr,vx:(Math.random()-.5)*.4,vy:-.35-Math.random()*.6,life:.85,max:.85,size:1.4+Math.random()*2,color:Math.random()<.5?'#c084fc':'#f4eaff',shape:'leaf'})}
 }
 if(state==='playing'&&equippedSkin==='insecthashira'){
  let sp=Math.hypot(blue.vx,blue.vy);
  if(sp>1.1&&ihButterflies.length<fxCount(40,10)){
   ihAmbT-=dt;
   if(ihAmbT<=0){ihAmbT=Q.lite?.3:.1;let a=Math.random()*TAU;ihPushButterfly(blue.x+Math.cos(a)*blue.r*.9,blue.y+Math.sin(a)*blue.r*.9,-blue.vx*.10+(Math.random()-.5)*.8,-blue.vy*.10-.35-Math.random()*.7,2.4+Math.random()*2.4,.85+Math.random()*.6,Math.random()<.5?'#c084fc':'#d8b4fe','#f4eaff')}
  }
  if((sp>4.4||blue.dash>0)&&ihGhosts.length<fxCount(20,6)){
   ihGhostT-=dt;
   if(ihGhostT<=0){ihGhostT=.05;ihGhosts.push({x:blue.x,y:blue.y,life:.22,max:.22,r:blue.r,wing:true})}
  }
 }
 if(state==='playing')ihPiCd=Math.max(0,ihPiCd-dt);
 if(state==='playing'&&equippedSkin==='insecthashira'&&ihEnraged){
  if(blue.hp>1){blue.hp=Math.max(1,blue.hp-dt)}
  if(Math.random()<dt*22){let a=Math.random()*TAU,rr=blue.r+10+Math.random()*18;particles.push({x:blue.x+Math.cos(a)*rr,y:blue.y+Math.sin(a)*rr,vx:(Math.random()-.5)*.5,vy:-.4-Math.random()*.6,life:.8,max:.8,size:2+Math.random()*2.4,color:Math.random()<.5?'#c084fc':'#e9d5ff',shape:'mist'})}
   // screen-wide wisteria, butterflies and purple mist
   if(Math.random()<dt/(Q.lite?.35:.12))ihPushWisteria(Math.random()*W,H+16,2.6+Math.random()*3,5+Math.random()*3,(Math.random()-.5)*.35,-.35-Math.random()*.55,Math.random()*10,Math.random()*TAU)
   if(Math.random()<dt/(Q.lite?.6:.22)){let x=Math.random()*W;ihPushButterfly(x,H+10,(Math.random()-.5)*.6,-.6-Math.random()*.8,2.4+Math.random()*2.4,2+Math.random()*1.5,Math.random()<.5?'#c084fc':'#d8b4fe','#f4eaff')}
   if(Math.random()<dt/(Q.lite?.5:.16)){particles.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.4,vy:-.2-Math.random()*.4,life:1.4,max:1.4,size:4+Math.random()*5,color:Math.random()<.5?'#c084fc':'#7c3aed',shape:'mist'})}
 }
 if(ihWisteria.length){
  for(let w of ihWisteria){w.life-=dt;w.x+=w.vx+Math.sin(elapsed*1.2+w.seed)*.25;w.y+=w.vy;w.rot+=dt*.4}
  ihWisteria=ihWisteria.filter(w=>w.life>0);
 }
 if(ihPoisonMist.length){
  for(let m of ihPoisonMist){
   m.life-=dt;m.t=(m.t||0)+dt;
   if(m.life>0){
    if(Math.random()<dt*8){let a=Math.random()*TAU,rr=Math.sqrt(Math.random())*m.r*.7;ihSmokePuff(m.x+Math.cos(a)*rr,m.y+Math.sin(a)*rr,1,Math.random()<.5?'#c084fc':'#e9d5ff',.25,'mist')}
    // a short persistent poison mist keeps reapplying Wisteria Poison without duplicating afflictions.
    m.tick=(m.tick||0)+dt;
    if(m.tick>=.8){m.tick=0;for(let e of enemies){if(!e||e.hp<=0||e.shadowAlly)continue;if(Math.hypot(e.x-m.x,e.y-m.y)<=m.r+(e.r||0))ihApplyPoison(e,IH.pTicks,IH.pDmg)}}
   }
  }
  ihPoisonMist=ihPoisonMist.filter(m=>m.life>0);
 }
 if(ihSmoke){
  ihSmoke.life-=dt;
  if(ihSmoke.life<=0){ihSmoke=null}else{ihUpdateSmokeCloud(ihSmoke,dt)}
 }
 if(ihAct){ihUpdateAct(dt);return}
 if(!ihQ)return;
 let q=ihQ;
 if(q.phase==='out'){
  q.t+=dt;let p=clamp(q.t/.22,0,1),e=1-Math.pow(1-p,3);
  blue.x=q.sx+(q.ex-q.sx)*e;blue.y=q.sy+(q.ey-q.sy)*e;blue.vx=0;blue.vy=0;
  if(ihGhosts.length<30)ihGhosts.push({x:blue.x,y:blue.y,life:.2,max:.2,r:blue.r,wing:true});
  if(p>=1){ihQ=null;ihInvuln=Math.max(ihInvuln,.18)}
  return;
 }
 let T=ihLiveTarget(q);
 if(!T){ihQ=null;ihInvuln=Math.max(ihInvuln,.15);return}
 ihFace(T);blue.vx=0;blue.vy=0;ihInvuln=Math.max(ihInvuln,.12);
 if(q.phase==='jrise'){
  q.t+=dt;let p=clamp(q.t/.22,0,1),e=1-Math.pow(1-p,3);
  blue.x=q.sx+(q.rx-q.sx)*e;blue.y=q.sy+(q.ry-q.sy)*e - Math.sin(p*Math.PI)*26;blue.vx=0;blue.vy=0;
  if(ihGhosts.length<30)ihGhosts.push({x:blue.x,y:blue.y,life:.22,max:.22,r:blue.r,wing:true});
  if(Math.random()<dt*20)ihPushButterfly(blue.x+(Math.random()-.5)*18,blue.y+(Math.random()-.5)*18,(Math.random()-.5)*.8,-.9-Math.random()*.9,2.6+Math.random()*2.2,.9+Math.random()*.5);
  if(p>=1){q.phase='jfloat';q.t=0;q.sx=blue.x;q.sy=blue.y;ring(blue.x,blue.y,'#c084fc',78,'prism');}
 }
 else if(q.phase==='jfloat'){
  q.t+=dt;
  blue.x=q.sx+Math.sin(elapsed*2.4)*4;blue.y=q.sy+Math.sin(elapsed*4.2)*5;blue.vx=0;blue.vy=0;
  ihInvuln=Math.max(ihInvuln,.08);
  if(Math.random()<dt*16){let a=Math.random()*TAU;ihPushButterfly(blue.x+Math.cos(a)*14,blue.y+Math.sin(a)*10,(Math.random()-.5)*.5,-.35-Math.random()*.5,2.4+Math.random()*2,.9+Math.random()*.5)}
  if(Math.random()<dt*10){particles.push({x:blue.x+(Math.random()-.5)*20,y:blue.y+(Math.random()-.5)*20,vx:(Math.random()-.5)*.3,vy:-.2-Math.random()*.4,life:.7,max:.7,size:1.8+Math.random()*1.8,color:'#c084fc',shape:'leaf'})}
  if(q.t>=.42){
   let TT=ihLiveTarget(q); if(TT)q.target=TT; else TT=T;
   let dx=TT.x-blue.x,dy=TT.y-blue.y,d=Math.hypot(dx,dy)||1;
   q.phase='jdive';q.t=0;q.sx=blue.x;q.sy=blue.y;q.px=blue.x;q.py=blue.y;
   q.ex=clamp(TT.x+dx/d*(TT.r+blue.r+90),42,W-42);
   q.ey=clamp(TT.y+dy/d*(TT.r+blue.r+90),42,H-42);
   q.base=Math.atan2(dy,dx);q.hit=[];q.stabs=0;q.stabT=.08;
   ihThrusts.push({x1:blue.x,y1:blue.y,x2:q.ex,y2:q.ey,life:.28,max:.28,c:'#d8b4fe'});
   ring(blue.x,blue.y,'#f4eaff',110,'prism');shake=Math.max(shake,5);sfx('dash');
   texts.push({x:blue.x,y:blue.y-blue.r-30,text:'CAPRICE!',color:'#e9d5ff',life:.8});
  }
 }
 else if(q.phase==='jdive'){
  q.t+=dt;let dur=.48,p=clamp(q.t/dur,0,1),e=p*p*(3-2*p);
  let nx=q.sx+(q.ex-q.sx)*e, ny=q.sy+(q.ey-q.sy)*e;
  if(ihGhosts.length<34)ihGhosts.push({x:blue.x,y:blue.y,life:.24,max:.24,r:blue.r,wing:true});
  ihThrusts.push({x1:blue.x,y1:blue.y,x2:nx,y2:ny,life:.16,max:.16,c:(q.stabs%2)?'#ffffff':'#d8b4fe'});
  blue.x=nx;blue.y=ny;blue.vx=0;blue.vy=0;q.px=nx;q.py=ny;
  if(Math.random()<dt*35){let a=Math.atan2(q.ey-q.sy,q.ex-q.sx)+Math.PI+(Math.random()-.5)*.8;ihPushButterfly(blue.x,blue.y,Math.cos(a)*(1+Math.random()*1.5),Math.sin(a)*(1+Math.random()*1.5)-.2,2.8+Math.random()*2.4,.9+Math.random()*.5)}
  for(let en of enemies){
   if(!en||en.hp<=0||en.shadowAlly||q.hit.includes(en)) continue;
   if(Math.hypot(en.x-blue.x,en.y-blue.y) < en.r + blue.r + 18){
    q.hit.push(en); q.stabs++;
    let aa=Math.atan2(en.y-q.sy,en.x-q.sx);
    ihThrusts.push({x1:en.x-Math.cos(aa)*34,y1:en.y-Math.sin(aa)*34,x2:en.x+Math.cos(aa)*34,y2:en.y+Math.sin(aa)*34,life:.18,max:.18,c:'#ffffff'});
    damage(en,IH.hitDmg+meleeSkinBonus(),en.x,en.y,'CAPRICE','#c084fc');
    ihApplyPoison(en,IH.pTicks,IH.pDmg);
    ring(en.x,en.y,'#c084fc',72,'prism');ihButterflyBurst(en.x,en.y,10,1.7,3.2,.95,'#c084fc','#f4eaff');
    for(let i=0;i<4;i++){let ba=Math.random()*TAU,s=.7+Math.random()*1.2;ihPushButterfly(en.x+(Math.random()-.5)*18,en.y+(Math.random()-.5)*18,Math.cos(ba)*s,Math.sin(ba)*s-.25,2.8+Math.random()*2.4,.9+Math.random()*.45)}
    shake=Math.max(shake,5);hitStop=Math.max(hitStop,.02);
   }
  }
  if(p>=1){
   let fx=blue.x,fy=blue.y;
   ring(fx,fy,'#7c3aed',130,'prism');ihButterflyBurst(fx,fy,22,2.2,3.6,1.1,'#c084fc','#f4eaff');
   ihHex.push({x:fx,y:fy,r:20,max:140,life:.6,maxLife:.6,rot:Math.random()*.8});
   ihPushButterfly(fx,fy-10,0,-.35,15,1.5,'#d8b4fe','#ffffff');
   for(let i=0;i<10;i++){let a=i/10*TAU;ihPushButterfly(fx+(Math.random()-.5)*26,fy+(Math.random()-.5)*26,Math.cos(a)*(1+Math.random()),Math.sin(a)*(1+Math.random())-.35,3+Math.random()*3.2,1.1+Math.random()*.6,i%2?'#c084fc':'#f4eaff','#ffffff')}
   if(q.hit.length===0){
    let TT=ihLiveTarget(q);
    if(TT && Math.hypot(TT.x-blue.x,TT.y-blue.y) < TT.r+blue.r+70){ q.hit.push(TT); damage(TT,IH.hitDmg+meleeSkinBonus(),TT.x,TT.y,'CAPRICE','#c084fc'); ihApplyPoison(TT,IH.pTicks,IH.pDmg); ring(TT.x,TT.y,'#c084fc',80,'prism'); ihButterflyBurst(TT.x,TT.y,10,1.7,3.2,.95,'#c084fc','#f4eaff'); }
   }
   texts.push({x:fx,y:fy-blue.r-30,text:'CAPRICE',color:'#e9d5ff',life:1.0});
   shake=Math.max(shake,9);hitStop=Math.max(hitStop,.04);
   blue.x=clamp(fx,42,W-42); blue.y=clamp(fy,42,H-42);
   ihQ=null; ihInvuln=Math.max(ihInvuln,.18);
  }
 }
 else if(q.phase==='qprep'||q.phase==='kprep'){
  q.t+=dt;
  if(Math.random()<dt*28){let a=Math.random()*TAU;particles.push({x:blue.x+Math.cos(a)*(blue.r+24),y:blue.y+Math.sin(a)*(blue.r+24),vx:-Math.cos(a)*.6,vy:-Math.sin(a)*.6-.2,life:.6,max:.6,size:2+Math.random()*2,color:'#c084fc',shape:'leaf'})}
  let k=q.phase==='kprep';
  if(q.t>=(k?IH.kPrep:IH.qPrep)){
   if(k){
    let dx=T.x-blue.x,dy=T.y-blue.y,d=Math.hypot(dx,dy)||1;
    let away=Math.atan2(blue.y-T.y,blue.x-T.x);
    let back=clamp(Math.max(220,d*.55),220,420);
    q.phase='kback';q.t=0;q.sx=blue.x;q.sy=blue.y;
    q.ex=clamp(blue.x+Math.cos(away)*back,42,W-42);q.ey=clamp(blue.y+Math.sin(away)*back,42,H-42);
    q.backDur=clamp(back/1500,.12,.22);
    ihThrusts.push({x1:q.sx,y1:q.sy,x2:q.ex,y2:q.ey,life:.18,max:.18,c:'#f4eaff'});
    ihHex.push({x:q.sx,y:q.sy,r:12,max:90,life:.35,maxLife:.35,rot:away});
    ring(blue.x,blue.y,'#c084fc',100,'prism');shake=Math.max(shake,4);sfx('dash');
   }else{
    let away=Math.atan2(blue.y-T.y,blue.x-T.x),d0=Math.hypot(T.x-blue.x,T.y-blue.y)||1,back=clamp(d0*.55,140,380);
    q.phase='qretreat';q.t=0;q.sx=blue.x;q.sy=blue.y;q.retreatDur=clamp(back/IH.qRetreat,.18,.32);
    q.ex=clamp(blue.x+Math.cos(away)*back,42,W-42);q.ey=clamp(blue.y+Math.sin(away)*back,42,H-42);
    ihThrusts.push({x1:q.sx,y1:q.sy,x2:q.ex,y2:q.ey,life:.2,max:.2,c:'#f4eaff'});
    ihHex.push({x:q.sx,y:q.sy,r:12,max:96,life:.4,maxLife:.4,rot:away});
    ring(blue.x,blue.y,'#f4eaff',120,'prism');shake=Math.max(shake,6);sfx('dash');
   }
  }
 }
 else if(q.phase==='qretreat'){
  q.t+=dt;let p=clamp(q.t/(q.retreatDur||.22),0,1),e=1-Math.pow(1-p,3);
  blue.x=q.sx+(q.ex-q.sx)*e;blue.y=q.sy+(q.ey-q.sy)*e;blue.vx=0;blue.vy=0;
  if(ihGhosts.length<30&&Math.random()<.7)ihGhosts.push({x:blue.x,y:blue.y,life:.22,max:.22,r:blue.r,wing:true});
  if(p>=1){
   q.phase='zig';q.t=0;q.idx=0;q.segT=0;q.px=blue.x;q.py=blue.y;q.pts=ihZig(T);q.slash=[];q.slashI=0;
   ring(blue.x,blue.y,'#f4eaff',120,'prism');ring(T.x,T.y,'#c084fc',110,'prism');shake=Math.max(shake,7);
  }
 }
 else if(q.phase==='kback'){
  q.t+=dt;let p=clamp(q.t/(q.backDur||.16),0,1),e=1-Math.pow(1-p,3);
  blue.x=q.sx+(q.ex-q.sx)*e;blue.y=q.sy+(q.ey-q.sy)*e;blue.vx=0;blue.vy=0;
  ihInvuln=Math.max(ihInvuln,.08);
  if(ihGhosts.length<30&&Math.random()<.7)ihGhosts.push({x:blue.x,y:blue.y,life:.2,max:.2,r:blue.r,wing:true});
  if(p>=1){
   let T2=ihLiveTarget(q)||T;
   let dx=T2.x-blue.x,dy=T2.y-blue.y,d=Math.hypot(dx,dy)||1;
   q.phase='kdash';q.t=0;q.sx=blue.x;q.sy=blue.y;
   q.ex=clamp(T2.x-dx/d*(T2.r+blue.r+6),42,W-42);q.ey=clamp(T2.y-dy/d*(T2.r+blue.r+6),42,H-42);
   ihThrusts.push({x1:blue.x,y1:blue.y,x2:q.ex,y2:q.ey,life:.2,max:.2,c:'#ffffff'});
   ihHex.push({x:blue.x,y:blue.y,r:12,max:96,life:.4,maxLife:.4,rot:Math.atan2(dy,dx)});
   ring(blue.x,blue.y,'#f4eaff',120,'prism');shake=Math.max(shake,6);sfx('dash');
  }
 }
 else if(q.phase==='kdash'){
  q.t+=dt;let p=clamp(q.t/IH.kDash,0,1),e=p*p;
  blue.x=q.sx+(q.ex-q.sx)*e;blue.y=q.sy+(q.ey-q.sy)*e;blue.vx=0;blue.vy=0;
  if(ihGhosts.length<30)ihGhosts.push({x:blue.x,y:blue.y,life:.24,max:.24,r:blue.r,wing:true});
  if(p>=1){
   if(T.hp>0){damage(T,IH.kDmg+meleeSkinBonus(),T.x,T.y,'BEE STING','#f4eaff');if(T.hp>0){ihApplyPoison(T,IH.kTicks,IH.kDmgTick);T.frozen=Math.max(T.frozen||0,2);T.stunT=Math.max(T.stunT||0,2);T.vx=0;T.vy=0;T.attack=null;texts.push({x:T.x,y:T.y-T.r-30,text:'STUNNED 2s',color:'#ffe45c',life:.9});}}
   ihThrusts.push({x1:blue.x,y1:blue.y,x2:T.x,y2:T.y,life:.3,max:.3,c:'#ffffff'});
   ihHex.push({x:T.x,y:T.y,r:20,max:140,life:.6,maxLife:.6,rot:Math.random()*.6});
   ihPushButterfly(T.x,T.y-8,0,-.4,15,1.6,'#d8b4fe','#ffffff');
   for(let i=0;i<9;i++){let ba=i/9*TAU;ihPushButterfly(T.x+(Math.random()-.5)*26,T.y+(Math.random()-.5)*26,Math.cos(ba)*(1+Math.random()),Math.sin(ba)*(1+Math.random())-.4,3+Math.random()*3.6,1+Math.random()*.5,i%2?'#c084fc':'#f4eaff','#ffffff')}
   texts.push({x:T.x,y:T.y-T.r-40,text:'TRUE FLUTTER',color:'#e9d5ff',life:1});
   shake=Math.max(shake,11);hitStop=Math.max(hitStop,.05);
   let ex=blue.x-T.x,ey=blue.y-T.y,ed=Math.hypot(ex,ey)||1;
   q.phase='out';q.t=0;q.sx=blue.x;q.sy=blue.y;
   q.ex=clamp(blue.x+ex/ed*160,42,W-42);q.ey=clamp(blue.y+ey/ed*160,42,H-42);
  }
 }
 else if(q.phase==='zig'){
  q.t+=dt;q.segT+=dt;
  let cp=q.pts[q.idx];
  if(!cp){q.phase='slash';q.t=0;q.slashI=0;q.slash=enemies.filter(e=>e&&e.hp>0&&!e.shadowAlly).slice(0,8);q.sx=blue.x;q.sy=blue.y;return}
  let p=clamp(q.segT/IH.zigSeg,0,1),e=1-Math.pow(1-p,2);
  blue.x=q.px+(cp.x-q.px)*e;blue.y=q.py+(cp.y-q.py)*e;blue.vx=0;blue.vy=0;
  if(ihGhosts.length<30&&Math.random()<.7)ihGhosts.push({x:blue.x+(Math.random()-.5)*8,y:blue.y+(Math.random()-.5)*8,life:.22,max:.22,r:blue.r,wing:true});
  if(p>=1){
   ihThrusts.push({x1:q.px,y1:q.py,x2:cp.x,y2:cp.y,life:.18,max:.18,c:'#d8b4fe'});
   ihHex.push({x:cp.x,y:cp.y,r:8,max:60,life:.4,maxLife:.4,rot:Math.random()*TAU});
   for(let i=0;i<3;i++){let ba=Math.random()*TAU,s=.6+Math.random();ihPushButterfly(cp.x+(Math.random()-.5)*18,cp.y+(Math.random()-.5)*18,Math.cos(ba)*s,Math.sin(ba)*s-.15,2.4+Math.random()*2.2,.7+Math.random()*.4)}
   q.px=cp.x;q.py=cp.y;q.segT=0;q.idx++;
   if(q.idx>=q.pts.length){q.phase='slash';q.t=0;q.slashI=0;q.slash=enemies.filter(e=>e&&e.hp>0&&!e.shadowAlly).slice(0,8);q.sx=blue.x;q.sy=blue.y}
  }
 }
 else if(q.phase==='slash'){
  q.t+=dt; q.segT=(q.segT||0)+dt;
  // rapidly slash all enemies
  if(q.segT>=.055){
   q.segT=0;
   // pick next living enemy in list (skip dead)
   while(q.slashI < q.slash.length && (!q.slash[q.slashI] || q.slash[q.slashI].hp<=0 || q.slash[q.slashI].shadowAlly)) q.slashI++;
   if(q.slashI < q.slash.length){
    let E=q.slash[q.slashI++]; let ox=blue.x,oy=blue.y;
    let a=Math.random()*TAU, rr=(E.r||24)+blue.r+18;
    blue.x=clamp(E.x+Math.cos(a)*rr,42,W-42); blue.y=clamp(E.y+Math.sin(a)*rr,42,H-42); blue.vx=0;blue.vy=0; ihFace(E);
    ihThrusts.push({x1:ox,y1:oy,x2:blue.x,y2:blue.y,life:.14,max:.14,c:'#d8b4fe'});
    ihThrusts.push({x1:blue.x,y1:blue.y,x2:E.x,y2:E.y,life:.16,max:.16,c:'#ffffff'});
    ihGhosts.push({x:ox,y:oy,life:.2,max:.2,r:blue.r,wing:true});
    ring(E.x,E.y,'#c084fc',62,'prism'); ihButterflyBurst(E.x,E.y,8,1.5,3,.9,'#c084fc','#f4eaff');
    for(let i=0;i<3;i++){let ba=Math.random()*TAU,s=.7+Math.random()*1.1;ihPushButterfly(E.x+(Math.random()-.5)*20,E.y+(Math.random()-.5)*20,Math.cos(ba)*s,Math.sin(ba)*s-.2,2.6+Math.random()*2.2,.75+Math.random()*.4)}
    if(E.hp>0){damage(E,IH.hitDmg+2+meleeSkinBonus(),E.x,E.y,'ZIGZAG SLASH','#c084fc'); ihApplyPoison(E,IH.pTicks,IH.pDmg);}
    shake=Math.max(shake,4);
   } else {
    // choose lowest HP enemy to slam
    let pool=enemies.filter(e=>e&&e.hp>0&&!e.shadowAlly);
    let slam=pool.length?pool.reduce((a,b)=>((a.hp/a.max)<=(b.hp/b.max)?a:b)):null;
    if(!slam){ let ex=blue.x-W/2,ey=blue.y-H/2,ed=Math.hypot(ex,ey)||1; q.phase='out';q.t=0;q.sx=blue.x;q.sy=blue.y;q.ex=clamp(blue.x+ex/ed*160,42,W-42);q.ey=clamp(blue.y+ey/ed*160,42,H-42); return; }
    // determine nearest wall and strike point
    let left=slam.x, right=W-slam.x, top=slam.y, bot=H-slam.y, m=Math.min(left,right,top,bot);
    let wx=slam.x, wy=slam.y, nx=0, ny=0;
    if(m===left){wx=slam.r+10; ny=0; nx=-1;} else if(m===right){wx=W-slam.r-10; nx=1; ny=0;} else if(m===top){wy=slam.r+10; ny=-1; nx=0;} else {wy=H-slam.r-10; ny=1; nx=0;}
    q.phase='slam';q.t=0;q.target=slam;q.slam={sx:slam.x,sy:slam.y,wx,wy,nx,ny,hit:false};q.sx=blue.x;q.sy=blue.y;
    // move player behind enemy to strike toward wall
    let dx=wx-slam.x,dy=wy-slam.y,dd=Math.hypot(dx,dy)||1;
    blue.x=clamp(slam.x-dx/dd*(slam.r+blue.r+18),42,W-42); blue.y=clamp(slam.y-dy/dd*(slam.r+blue.r+18),42,H-42);
    ihFace(slam); ring(slam.x,slam.y,'#f4eaff',120,'prism');
    texts.push({x:slam.x,y:slam.y-slam.r-34,text:'FINISHING STRIKE',color:'#e9d5ff',life:.8});
   }
  }
 }
 else if(q.phase==='slam'){
  q.t+=dt; let S=q.slam, E=q.target;
  if(!S){ihQ=null;return}
  if(!E || E.hp<=0){ // still show crack where slam would land
   E=null;
  }
  let dur=.22, p=clamp(q.t/dur,0,1), e2=p*p; // full force
  if(E){
   // drag/strike enemy toward wall
   let nx=S.sx+(S.wx-S.sx)*e2, ny=S.sy+(S.wy-S.sy)*e2;
   let ox=E.x,oy=E.y;
   E.x=nx; E.y=ny; E.vx=(S.nx|| (S.wx-S.sx?Math.sign(S.wx-S.sx):0))*2; E.vy=(S.ny|| (S.wy-S.sy?Math.sign(S.wy-S.sy):0))*2; E.attack=null; E.dashWarn=null;
   // player follows behind
   let dx=S.wx-S.sx,dy=S.wy-S.sy,dd=Math.hypot(dx,dy)||1;
   blue.x=clamp(E.x-dx/dd*(E.r+blue.r+14),42,W-42); blue.y=clamp(E.y-dy/dd*(E.r+blue.r+14),42,H-42); blue.vx=0;blue.vy=0; ihFace(E);
   ihThrusts.push({x1:ox,y1:oy,x2:E.x,y2:E.y,life:.16,max:.16,c:'#ffffff'});
   if(ihGhosts.length<34)ihGhosts.push({x:blue.x,y:blue.y,life:.2,max:.2,r:blue.r,wing:true});
   if(p>=1 && !S.hit){
    S.hit=true;
    // wall impact
    let impactX = S.nx<0 ? 8 : S.nx>0 ? W-8 : E.x;
    let impactY = S.ny<0 ? 8 : S.ny>0 ? H-8 : E.y;
    damage(E,IH.qDmg+24+meleeSkinBonus(),impactX,impactY,'WALL CRASH','#f4eaff');
    if(E.hp>0){ ihApplyPoison(E,IH.qTicks,IH.qDmgTick); E.frozen=Math.max(E.frozen||0,IH.stun); E.stunT=Math.max(E.stunT||0,IH.stun); E.vx=0;E.vy=0;E.attack=null;E.dashWarn=null; texts.push({x:E.x,y:E.y-E.r-56,text:'STUNNED',color:'#ffe45c',life:1.0}); }
    // crack VFX on wall
    ihCracks.push({x:impactX,y:impactY,nx:S.nx,ny:S.ny,life:2.6,max:2.6,seed:Math.random()*10});
    ring(E.x,E.y,'#d8b4fe',140,'prism'); ring(E.x,E.y,'#7c3aed',90,'prism');
    ihButterflyBurst(E.x,E.y,20,2.3,3.6,1.15,'#c084fc','#f4eaff');
    ihHex.push({x:E.x,y:E.y,r:18,max:170,life:.65,maxLife:.65,rot:Math.random()*.6});
    for(let i=0;i<10;i++){let a=Math.random()*TAU,s=1+Math.random()*2;ihPushButterfly(E.x+(Math.random()-.5)*24,E.y+(Math.random()-.5)*24,Math.cos(a)*s,Math.sin(a)*s-.4,3+Math.random()*3.4,1.1+Math.random()*.6,i%2?'#c084fc':'#f4eaff','#ffffff')}
    shake=Math.max(shake,18); hitStop=Math.max(hitStop,.07);
    texts.push({x:Math.max(60,Math.min(W-60,impactX+(S.nx?-S.nx*50:0))),y:Math.max(50,Math.min(H-40,impactY+(S.ny?-S.ny*40:0))),text:'WALL IMPACT',color:'#e9d5ff',life:1.1});
    // recovery
    q.phase='out';q.t=0;q.sx=blue.x;q.sy=blue.y; let ax=-S.nx, ay=-S.ny; if(ax===0&&ay===0){ax=-dx/dd;ay=-dy/dd;}
    q.ex=clamp(blue.x+ax*170,42,W-42); q.ey=clamp(blue.y+ay*170,42,H-42);
   }
  } else {
   // target gone mid-slam
   if(p>=1){ q.phase='out';q.t=0;q.sx=blue.x;q.sy=blue.y;q.ex=clamp(blue.x+(blue.x-W/2)*0.2,42,W-42);q.ey=clamp(blue.y+(blue.y-H/2)*0.2,42,H-42); }
  }
 }
}
function ihDraw(){
 if(state==='menu'||state==='stages')return;
 for(let m of ihPoisonMist)ihDrawWisteriaMist(m);
 if(ihSmoke)ihDrawSmokeCloud(ihSmoke);
 for(let w of ihWisteria){ihDrawWisteriaFlower(w)}
 for(let c of ihCracks){let a=clamp(c.life/c.max,0,1);ctx.save();ctx.globalAlpha=a*.9;ctx.strokeStyle='#e9d5ff';ctx.shadowBlur=16;ctx.shadowColor='#7c3aed';ctx.lineWidth=2.2;ctx.lineCap='round';
  let bx=c.x,by=c.y,nx=c.nx||0,ny=c.ny||0,px=-ny,py=nx; // along wall uses perp
  // if on vertical wall (nx!=0) cracks extend in y and inward x; if horizontal extend in x and inward y
  let lines=6; for(let i=0;i<lines;i++){let s=(i-(lines-1)/2)*10; let sx=bx + px*s*0.9, sy=by + py*s*0.9; ctx.beginPath(); ctx.moveTo(sx,sy); let len=18+((i*17+c.seed*40)%28); let jx=-nx*len, jy=-ny*len; let mx=sx+jx*0.45+px*((i%2?.5:-.5)*10), my=sy+jy*0.45+py*((i%2?.5:-.5)*10); ctx.lineTo(mx,my); ctx.lineTo(sx+jx+px*((i%3-1)*8), sy+jy+py*((i%3-1)*8)); ctx.stroke(); }
  ctx.globalAlpha=a*.35;ctx.strokeStyle='#c084fc';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(bx+px*26,by+py*26);ctx.lineTo(bx-px*26,by-py*26);ctx.stroke();
  ctx.restore();}

 for(let p of poisoned){let t=p.target;if(!p.insect||!t||t.hp<=0)continue;
  let pulse=.5+.5*Math.sin(elapsed*6+t.x*.04);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.22+.2*pulse;ctx.strokeStyle='#c084fc';ctx.shadowBlur=16;ctx.shadowColor='#7c3aed';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.x,t.y,t.r+10+pulse*3,0,TAU);ctx.stroke();
  ctx.globalAlpha=.14+.16*pulse;ctx.lineWidth=1.6;ihHexPath(t.x,t.y,t.r+17,elapsed*.9);ctx.stroke();
  ctx.globalAlpha=.6;for(let i=0;i<2;i++){let an=elapsed*1.8+i*Math.PI;drawButterfly(t.x+Math.cos(an)*(t.r+22),t.y+Math.sin(an)*(t.r+22),3.4,an,elapsed*12+i,.75,'#d8b4fe','#f4eaff')}
  ctx.restore();
 }
 for(let g of ihGhosts){let a=clamp(g.life/g.max,0,1);ctx.save();ctx.globalAlpha=a*.3;ctx.fillStyle='#7c3aed';ctx.beginPath();ctx.arc(g.x,g.y,g.r,0,TAU);ctx.fill();ctx.globalAlpha=a*.25;ctx.strokeStyle='#e9d5ff';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(g.x,g.y,g.r+3,0,TAU);ctx.stroke();if(g.wing){ctx.globalAlpha=a*.3;ctx.fillStyle='#c084fc';ctx.beginPath();ctx.ellipse(g.x-g.r*.62,g.y,g.r*.45,g.r*.78,-.3,0,TAU);ctx.fill();ctx.beginPath();ctx.ellipse(g.x+g.r*.62,g.y,g.r*.45,g.r*.78,.3,0,TAU);ctx.fill()}ctx.restore()}
 for(let h of ihThrusts){let a=clamp(h.life/h.max,0,1);ctx.save();ctx.globalAlpha=a;ctx.lineCap='round';ctx.shadowBlur=18;ctx.shadowColor='#7c3aed';ctx.strokeStyle='#7c3aed';ctx.lineWidth=7*a+1;ctx.beginPath();ctx.moveTo(h.x1,h.y1);ctx.lineTo(h.x2,h.y2);ctx.stroke();ctx.strokeStyle=h.c||'#f4eaff';ctx.lineWidth=2.4*a+.6;ctx.stroke();ctx.restore()}
 for(let h of ihHex){let p=clamp(1-h.life/h.maxLife,0,1),a=clamp(h.life/h.maxLife,0,1),r=h.r+(h.max-h.r)*(1-Math.pow(1-p,2));ctx.save();ctx.globalAlpha=a*.85;ctx.strokeStyle='#d8b4fe';ctx.shadowBlur=18;ctx.shadowColor='#7c3aed';ctx.lineWidth=2.2;ihHexPath(h.x,h.y,r,h.rot+p*1.2);ctx.stroke();ctx.globalAlpha=a*.32;ctx.strokeStyle='#ffffff';ctx.lineWidth=1;ihHexPath(h.x,h.y,r*.68,-h.rot-p*.9);ctx.stroke();ctx.restore()}
 for(let b of ihButterflies){let a=clamp(b.life/b.max,0,1);drawButterfly(b.x,b.y,b.size||3,b.rot||0,b.flap||elapsed*10,a,b.c1,b.c2)}
 if(ihQ&&ihQ.target&&ihQ.target.hp>0){let T=ihQ.target;ctx.save();ctx.globalAlpha=.6+.25*Math.sin(elapsed*10);ctx.strokeStyle='#c084fc';ctx.shadowBlur=18;ctx.shadowColor='#7c3aed';ctx.lineWidth=1.8;ihHexPath(T.x,T.y,T.r+20,elapsed*1.3);ctx.stroke();if(ihQ.phase==='qprep'||ihQ.phase==='kprep'){ctx.globalAlpha=.35;ctx.setLineDash([7,9]);ctx.lineDashOffset=-elapsed*26;ctx.beginPath();ctx.moveTo(blue.x,blue.y);ctx.lineTo(T.x,T.y);ctx.stroke();ctx.setLineDash([])}ctx.restore()}
}
function ihSkinBack(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y;
 ctx.save();ctx.globalCompositeOperation='lighter';
 let g=ctx.createRadialGradient(x,y,r*.25,x,y,r*3.1);g.addColorStop(0,'rgba(244,234,255,.30)');g.addColorStop(.45,'rgba(183,129,255,.18)');g.addColorStop(1,'rgba(109,40,217,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3.1,0,TAU);ctx.fill();
 for(let side=-1;side<=1;side+=2){let flap=.55+.35*Math.sin(t*3.2+side*1.2);
  ctx.save();ctx.translate(x,y);ctx.rotate(side*.22);ctx.scale(side,1);ctx.globalAlpha=.19+.06*Math.sin(t*2.4+side);
  ctx.fillStyle='#b781ff';ctx.beginPath();ctx.ellipse(r*1.02,-r*.12,r*.72*flap,r*1.04,-.5,0,TAU);ctx.fill();
  ctx.fillStyle='#6d28d9';ctx.beginPath();ctx.ellipse(r*.8,r*.55,r*.46*flap,r*.62,.25,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(244,234,255,.5)';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(r*1.02,-r*.12,r*.72*flap,r*1.04,-.5,0,TAU);ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*1.55,-r*.52);ctx.moveTo(0,0);ctx.lineTo(r*1.38,r*.38);ctx.stroke();ctx.restore();
 }
 ctx.globalAlpha=.16;ctx.strokeStyle='#c084fc';ctx.lineWidth=1.4;ctx.setLineDash([3,9]);ctx.lineDashOffset=-t*10;ihHexPath(x,y,r+26,t*.2);ctx.stroke();ctx.setLineDash([]);ctx.restore();
}
function ihSkinFront(b){
 let t=elapsed,r=b.r,x=b.x,y=b.y;
 ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
 for(let side=-1;side<=1;side+=2){let flap=.5+.5*Math.abs(Math.sin(t*4+(side>0?1.2:0)));
  ctx.save();ctx.scale(side,1);ctx.rotate(-.35);ctx.globalAlpha=.36;
  ctx.fillStyle='#f4eaff';ctx.beginPath();ctx.ellipse(r*.42,-r*.18,r*.28*flap,r*.5,-.45,0,TAU);ctx.fill();
  ctx.fillStyle='#c084fc';ctx.beginPath();ctx.ellipse(r*.4,r*.34,r*.2*flap,r*.32,.3,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(59,33,72,.65)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(r*.16,-r*.5);ctx.quadraticCurveTo(r*.3,-r*.1,r*.56,r*.24);ctx.stroke();ctx.restore();
 }
 ctx.globalAlpha=.95;drawButterfly(r*.05,-r*1.02,4.6,Math.sin(t*2)*.25,t*9,.95,'#e9d5ff','#ffffff');
 ctx.globalAlpha=.8;ctx.strokeStyle='#f4eaff';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-r*.1,-r*.9);ctx.quadraticCurveTo(-r*.4,-r*1.4,-r*.48,-r*1.5);ctx.moveTo(r*.1,-r*.9);ctx.quadraticCurveTo(r*.4,-r*1.4,r*.48,-r*1.5);ctx.stroke();
 ctx.globalAlpha=.6;ctx.strokeStyle='#2a1238';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r+5,0,TAU);ctx.stroke();
 ctx.globalAlpha=.55;ctx.strokeStyle='#c084fc';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r+7.5,t*1.4,t*1.4+Math.PI*1.2);ctx.stroke();ctx.restore();
}
function ihWeaponUI(b){
 let R=b.r,t=elapsed,ready=weaponCd<=0,fr=clamp(1-weaponCd/2.6,0,1);
 ctx.save();ctx.translate(b.x,b.y);ctx.lineCap='round';ctx.lineJoin='round';
 ctx.save();ctx.rotate(wAim);ctx.globalAlpha=ready?.85:.5;ctx.strokeStyle='#c084fc';ctx.shadowBlur=12;ctx.shadowColor='#6d28d9';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,R+29,-.55,-.55+1.1*fr);ctx.stroke();ctx.restore();
 ctx.rotate(wAim+Math.sin(t*1.6)*.05);
 ctx.strokeStyle='#2a1238';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(R-4,0);ctx.lineTo(R+16,0);ctx.stroke();
 ctx.strokeStyle='#e9d5ff';ctx.lineWidth=1.4;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(R+1+i*4,-4);ctx.lineTo(R+5+i*4,4);ctx.stroke()}
 let flap=.6+.4*Math.sin(t*5);ctx.fillStyle='#c084fc';ctx.shadowBlur=14;ctx.shadowColor='#7c3aed';
 ctx.beginPath();ctx.ellipse(R+20,-8,10*flap,6,-.6,0,TAU);ctx.fill();ctx.beginPath();ctx.ellipse(R+20,8,10*flap,6,.6,0,TAU);ctx.fill();
 ctx.strokeStyle='#f4eaff';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(R+20,-8,6*flap,3,-.6,0,TAU);ctx.stroke();ctx.beginPath();ctx.ellipse(R+20,8,6*flap,3,.6,0,TAU);ctx.stroke();
 ctx.shadowBlur=18;ctx.shadowColor='#7c3aed';ctx.strokeStyle='#b781ff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(R+26,0);ctx.quadraticCurveTo(R+72,-4,R+116,-10);ctx.stroke();
 ctx.shadowBlur=6;ctx.strokeStyle='#ffffff';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(R+28,-1);ctx.lineTo(R+112,-9);ctx.stroke();
 ctx.fillStyle='#f4eaff';ctx.beginPath();ctx.arc(R+116,-10,2.6,0,TAU);ctx.fill();
 ctx.fillStyle='#c084fc';for(let i=0;i<3;i++){let u=(t*.5+i/3)%1;ctx.globalAlpha=.5*(1-u);ctx.beginPath();ctx.arc(R+34+u*76,-2-u*8,1.6,0,TAU);ctx.fill()}ctx.globalAlpha=1;
 ctx.restore();
}
{const _fpIH=firePrimary,_usIH=useSkill,_usaIH=useSkinAbility,_dashIH=dash,_smIH=speedMul,_piIH=playerInvincible,_dmgIH=damage,_upIH=update,_rsIH=reset,_dweIH=drawWeaponEffects,_dwuIH=drawWeaponUI,_hudIH=updateHud,_dbIH=drawBall;
 firePrimary=function(){if(equippedWeapon!=='insectkatana')return _fpIH();if(ihQ||ihAct)return;ihAttack()};
  useSkill=function(){if(equippedWeapon==='insectkatana'){if(ihQ||ihAct)return;ihSting();return}return _usIH()};
 useSkinAbility=function(){if(ihQ||ihAct)return;return _usaIH()};
 dash=function(ball,dir){if(ball===blue&&(ihQ||ihAct))return;let boost=ball===blue&&equippedSkin==='insecthashira';_dashIH(ball,dir);if(boost&&ball.dash>0){ball.vx*=1.15;ball.vy*=1.15}};
 speedMul=function(){if(ihAct&&ihAct.kind==='horsefly'&&ihAct.phase==='delay')return 0;let m=_smIH();if(equippedSkin==='insecthashira'){m*=1.2;if(ihEnraged)m*=1.5}return m};
 playerInvincible=function(){return _piIH()||ihInvuln>0||!!ihQ||(!!ihAct&&!!ihAct.invuln)||(equippedSkin==='insecthashira'&&ihInSmoke(blue.x,blue.y))};
 damage=function(t,a,x,y,l,c){
  if(t===blue&&!_forceFrostDrain&&(ihInvuln>0||ihQ||(ihAct&&ihAct.invuln)||(equippedSkin==='insecthashira'&&ihInSmoke(blue.x,blue.y))))return;
  if(t&&t.isEnemy&&!t.shadowAlly&&a>0){
   if(equippedSkin==='insecthashira'&&ihInSmoke(t.x,t.y))a=Math.max(1,Math.round(a*1.2));
   if(ihPI()&&Math.random()<(.3+ihHorseflyCritBonus())){a=Math.max(1,Math.round(a*2.5));l=String(l||'HIT')+' · CRIT';c='#ffe45c'}
  }
  return _dmgIH.call(this,t,a,x,y,l,c);
 };
 update=function(dt){_upIH(dt);ihUpdate(dt);if(ihPI()&&state==='playing'&&hitStop<=0){let ex=dt*(1/0.6-1);weaponCd=Math.max(0,weaponCd-ex);skillCd=Math.max(0,skillCd-ex);skinAbilityCd=Math.max(0,skinAbilityCd-ex);blue.dashCd=Math.max(0,blue.dashCd-ex)}};
 reset=function(){_rsIH();ihClear()};
 drawWeaponEffects=function(){_dweIH();ihDraw()};
 drawWeaponUI=function(b){if(equippedWeapon==='insectkatana'){ihWeaponUI(b);return}_dwuIH(b)};
 drawBall=function(b,isBlue){let on=isBlue&&equippedSkin==='insecthashira'&&state!=='menu'&&state!=='stages';if(on)ihSkinBack(b);_dbIH(b,isBlue);if(on)ihSkinFront(b)};
 updateHud=function(){_hudIH();
  if(equippedWeapon==='insectkatana'){
   if(ihPiMoves()){
    $('weaponHud').textContent='WEAPON: INSECT KATANA - POISON INJECTION';
    $('abilityLabel').textContent='INSECT KATANA - SIXFOLD THRUST / DANCE OF THE HORSEFLY';
    $('controlHint').textContent='J SIXFOLD THRUST - K DANCE OF THE HORSEFLY - E SWAP MOVESET';
    $('skillHud').textContent='J SIXFOLD THRUST '+(weaponCd>0?weaponCd.toFixed(1)+'s':'READY')+' - K HORSEFLY '+(skillCd>0?skillCd.toFixed(1)+'s':'READY');
    $('dashfill').style.width=(clamp(1-weaponCd/5,0,1)*100)+'%';
    $('dashstate').textContent=weaponCd>0?weaponCd.toFixed(1)+'s - RECHARGING':'READY';
   }else{
    $('weaponHud').textContent='WEAPON: INSECT KATANA - VENOM NEEDLE'+(ihPI()?' · E: POISON MOVESET':'');
    $('abilityLabel').textContent='INSECT KATANA - BUTTERFLY DANCE / BEE STING';
    $('controlHint').textContent='J BUTTERFLY DANCE: CAPRICE - K BEE STING: TRUE FLUTTER'+(ihPI()?' - E SWAP MOVESET':'');
    $('skillHud').textContent='J CAPRICE '+(weaponCd>0?weaponCd.toFixed(1)+'s':'READY')+' - K TRUE FLUTTER '+(skillCd>0?skillCd.toFixed(1)+'s':'READY');
    $('dashfill').style.width=(clamp(1-weaponCd/2.6,0,1)*100)+'%';
    $('dashstate').textContent=weaponCd>0?weaponCd.toFixed(1)+'s - RECHARGING':'READY';
   }
  }
  if(equippedSkin==='insecthashira'){
   if(ihEnraged){
    $('skinAbilityHud').textContent=(ihPiSkills?'DANCE OF THE DRAGONFLY':'CENTIPEDE: HUNDRED-LEGGED ZIGZAG')+' - Q '+(skinAbilityCd>0?skinAbilityCd.toFixed(1)+'s':'READY');
    $('skinPassiveHud').textContent="POISON INJECTION - 1 HP/s DRAIN - +50% SPEED - +100% POISON - -40% CD - +30% CRIT / +150% CRIT DMG"+(ihPiSkills?' - E: NORMAL MOVESET':' - E: POISON MOVESET')+' - L: OFF'+(ihPiCd>0?' ('+Math.ceil(ihPiCd)+'s)':'');
   }else{
    $('skinAbilityHud').textContent='CENTIPEDE: HUNDRED-LEGGED ZIGZAG - Q '+(skinAbilityCd>0?skinAbilityCd.toFixed(1)+'s':'READY');
    $('skinPassiveHud').textContent="PASSIVE - BUTTERFLY'S GRACE - +20% SPEED - +15% DASH - +30% POISON - REFLECT POISON - EMBRACE: POISONED ENEMIES CANNOT HEAL"+(hasApex('insecthashira')?' - APEX +45% / 24s':'')+' - L: POISON INJECTION'+(ihPiCd>0?' ('+Math.ceil(ihPiCd)+'s)':'');
   }
  }
 };
 addEventListener('keydown',e=>{
  let k=e.key&&e.key.length===1?e.key.toLowerCase():e.key;
  if(e.repeat)return;
  let ae=document.activeElement;if(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'))return;
  if(k==='e'){if(state!=='playing'||!ihPI())return;ihPiSkills=!ihPiSkills;toast(ihPiSkills?'POISON INJECTION MOVESET':'NORMAL MOVESET');updateHud();return}
  if(k==='l'){ihTogglePI();return}
 });
}


})();

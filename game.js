// Chicken Chicken Bawk Bawk — Chapter 1 (personal use; progress stays on this phone)
const PW_HASH='aa99a404b865b8dfbeed83b7ff711c2db3a042ff1ad729d5d5810d8e1f36a1a9'; // light deterrent only
const W=1280,H=720;
const SAVE_KEY='ccbb_save_v1';
const save=(()=>{let d={eggs:0,coins:0,hearts:5,level:1,stars:{},lastDaily:'',recipes:[],golden:0};
 try{Object.assign(d,JSON.parse(localStorage.getItem(SAVE_KEY)||'{}'))}catch(e){}
 return {d,flush(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(d))}catch(e){}}}})();

// ---------- sound (synthesised, no files) ----------
let AC=null;
function tone(f,t0,dur,type='square',vol=.12,slide=0){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,AC.currentTime+t0);
 if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,AC.currentTime+t0+dur);g.gain.setValueAtTime(vol,AC.currentTime+t0);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+t0+dur);o.connect(g).connect(AC.destination);o.start(AC.currentTime+t0);o.stop(AC.currentTime+t0+dur)}
const SFX={bawk(){tone(520,0,.09,'sawtooth',.1,.6);tone(480,.13,.12,'sawtooth',.1,.55)},
 pop(){tone(660,0,.08,'sine',.15,1.5)},match(n=3){for(let i=0;i<n;i++)tone(500+i*120,i*.05,.12,'triangle',.15)},
 woof(){tone(220,0,.12,'sawtooth',.12,.5)}, // PLACEHOLDER dog sound — replace with real recording
 win(){[523,659,784,1047].forEach((f,i)=>tone(f,i*.12,.2,'triangle',.15))},lose(){[400,330,260].forEach((f,i)=>tone(f,i*.16,.22,'sawtooth',.1))}};

// ---------- helpers ----------
function bubble(scene,x,y,text,ms=1600){const t=scene.add.text(0,0,text,{fontSize:'26px',color:'#4a2a1a',fontFamily:'Trebuchet MS',align:'center',wordWrap:{width:300}}).setOrigin(.5);
 const w=t.width+28,h=t.height+18;const g=scene.add.graphics();g.fillStyle(0xffffff,1).lineStyle(4,0xe9a23b).fillRoundedRect(-w/2,-h/2,w,h,16).strokeRoundedRect(-w/2,-h/2,w,h,16);
 g.fillTriangle(-8,h/2-2,8,h/2-2,0,h/2+14);const c=scene.add.container(x,y,[g,t]).setDepth(100);c.setScale(.2);
 scene.tweens.add({targets:c,scale:1,duration:160,ease:'Back.Out'});scene.time.delayedCall(ms,()=>scene.tweens.add({targets:c,alpha:0,y:y-20,duration:250,onComplete:()=>c.destroy()}));return c}
function button(scene,x,y,label,cb,w=260,color=0xe9a23b){const g=scene.add.graphics();g.fillStyle(color,1).fillRoundedRect(-w/2,-34,w,68,20);
 const t=scene.add.text(0,0,label,{fontSize:'30px',color:'#fff',fontFamily:'Trebuchet MS',fontStyle:'bold'}).setOrigin(.5);
 const c=scene.add.container(x,y,[g,t]).setSize(w,68).setInteractive({useHandCursor:true});
 c.on('pointerdown',()=>{AC&&AC.resume();SFX.pop();scene.tweens.add({targets:c,scale:.92,yoyo:true,duration:80,onComplete:cb})});return c}
function hud(scene){const s=save.d;const t=scene.add.text(20,14,'',{fontSize:'28px',color:'#4a2a1a',fontFamily:'Trebuchet MS',fontStyle:'bold'}).setDepth(50);
 const u=()=>t.setText(`🥚 ${s.eggs}   🪙 ${s.coins}   ❤️ ${s.hearts}`);u();scene.events.on('hud',u);return u}
function snow(scene){const p=[];for(let i=0;i<60;i++){const c=scene.add.circle(Math.random()*W,Math.random()*H,2+Math.random()*3,0xffffff,.9).setDepth(60);p.push(c)}
 scene.events.on('update',()=>p.forEach(c=>{c.y+=1+c.radius*.3;c.x+=Math.sin(c.y/40)*.5;if(c.y>H){c.y=-5;c.x=Math.random()*W}}))}
function winterBg(scene){const g=scene.add.graphics();g.fillGradientStyle(0xbfe0f5,0xbfe0f5,0xeaf5fb,0xeaf5fb,1).fillRect(0,0,W,H);
 g.fillStyle(0xffffff,1).fillEllipse(300,470,900,260).fillEllipse(950,500,1000,280);g.fillStyle(0xf4fbff,1).fillRect(0,480,W,240);
 for(let i=0;i<7;i++){const x=80+i*190,y=330+(i%2)*30;g.fillStyle(0x7a5230,1).fillRect(x-8,y,16,50);g.fillStyle(0x2f7a4a,1).fillTriangle(x-45,y+10,x+45,y+10,x,y-90);g.fillStyle(0xffffff,1).fillTriangle(x-30,y-35,x+30,y-35,x,y-90)}}

// ---------- scenes ----------
class Boot extends Phaser.Scene{constructor(){super('Boot')}
 preload(){const b=this.add.text(W/2,H/2,'Loading chickens…',{fontSize:'36px',color:'#b23a2a'}).setOrigin(.5);
  ['ryan','vanessa','lana','lana_wave','ace','sam','sam_run','piper','ryan_point','ryan_cowboy','vanessa_chicken','vanessa_chicken_cheer','lana_farmer','lana_pink'].forEach(k=>this.load.image(k,`assets/${k}.png`));
  for(let i=0;i<12;i++)this.load.image('hen'+i,`assets/hen${i}.png`)}
 create(){this.scene.start('Title')}}

class Title extends Phaser.Scene{constructor(){super('Title')}
 create(){winterBg(this);snow(this);
  this.add.text(W/2,110,'Chicken Chicken\nBawk Bawk',{fontSize:'84px',color:'#b23a2a',fontFamily:'Trebuchet MS',fontStyle:'bold',align:'center',stroke:'#fff',strokeThickness:10}).setOrigin(.5);
  const l=this.add.image(W/2,470,'lana_wave').setOrigin(.5,1);l.setScale(520/l.height);
  this.tweens.add({targets:l,angle:{from:-3,to:3},yoyo:true,repeat:-1,duration:700});
  this.add.image(260,640,'ace').setOrigin(.5,1).setScale(300/this.textures.get('ace').getSourceImage().height);
  this.add.image(1020,640,'sam').setOrigin(.5,1).setScale(300/this.textures.get('sam').getSourceImage().height);
  button(this,W/2,640,save.d.level>1?'Continue':'Play!',()=>this.scene.start(save.d.seenIntro?'Hub':'Intro'),300)}}

const STORY=[
 {who:'ryan',t:"Ryan: Welcome to the farm! Fresh snow, fresh eggs, fresh start."},
 {who:'vanessa',t:"Vanessa: I run this place. Ryan cooks. Lana supervises. The chickens… negotiate."},
 {who:'lana',t:"Lana: Bawk bawk! (She means 'good morning'.)"},
 {who:'ace',t:"Ace: *drops tennis ball at your feet* …Play?"},
 {who:'sam',t:"Sam: *sniffs the air* …I smell chicken. Do not chase. Do not chase. Do not—"},
 {who:'piper',t:"Piper: Ha! The fence is just a suggestion. The coop? Mine now. 🐾"},
 {who:'ryan',t:"Ryan: Piper! …She always comes back. But let's fix up the farm before she wrecks it."}];
class Intro extends Phaser.Scene{constructor(){super('Intro')}
 create(){this.i=0;winterBg(this);snow(this);this.spr=null;this.box=this.add.text(W/2,620,'',{fontSize:'32px',color:'#4a2a1a',fontFamily:'Trebuchet MS',wordWrap:{width:1000},align:'center',backgroundColor:'#fffdf5',padding:{x:20,y:16}}).setOrigin(.5).setDepth(5);
  this.input.on('pointerdown',()=>{AC&&AC.resume();this.next()});this.show();}
 show(){const s=STORY[this.i];if(this.spr)this.spr.destroy();const h=this.textures.get(s.who).getSourceImage().height;
  this.spr=this.add.image(W/2,540,s.who).setOrigin(.5,1).setScale(440/h);this.spr.y=600;this.tweens.add({targets:this.spr,y:540,duration:250,ease:'Back.Out'});
  this.box.setText(s.t+'\n(tap)');if(s.who==='ace'||s.who==='sam'||s.who==='piper')SFX.woof();else SFX.bawk()}
 next(){this.i++;if(this.i>=STORY.length){save.d.seenIntro=true;save.flush();this.scene.start('Hub')}else this.show()}}

const BUILDINGS=[{k:'coop',n:'Chicken Coop',x:250,y:430,cost:3,e:'🛖'},{k:'barn',n:'Barn',x:640,y:400,cost:6,e:'🏚️'},{k:'market',n:'Market Stall',x:1030,y:430,cost:9,e:'🏪'},{k:'kitchen',n:"Ryan's Kitchen",x:640,y:560,cost:12,e:'🍳'}];
class Hub extends Phaser.Scene{constructor(){super('Hub')}
 create(){winterBg(this);snow(this);this.upd=hud(this);this.taps=0;this.hens=[];this.sam=null;
  this.add.text(W/2,40,'Your Farm',{fontSize:'34px',color:'#b23a2a',fontStyle:'bold'}).setOrigin(.5);
  save.d.built=save.d.built||{};
  BUILDINGS.forEach(b=>{const built=save.d.built[b.k];const g=this.add.text(b.x,b.y,b.e,{fontSize:built?'120px':'90px'}).setOrigin(.5).setAlpha(built?1:.45);
   const lbl=this.add.text(b.x,b.y+80,built?b.n:`${b.n}\nFix: ${b.cost} 🥚`,{fontSize:'22px',color:'#4a2a1a',align:'center',fontStyle:'bold'}).setOrigin(.5);
   if(!built)g.setInteractive({useHandCursor:true}).on('pointerdown',()=>{if(save.d.eggs>=b.cost){save.d.eggs-=b.cost;save.d.built[b.k]=1;save.flush();SFX.win();this.scene.restart()}else{SFX.lose();bubble(this,b.x,b.y-70,`Need ${b.cost} 🥚 — go win some matches!`)}})});
  for(let i=0;i<6;i++){const k='hen'+Phaser.Math.Between(0,11);const h=this.add.image(Phaser.Math.Between(150,1130),Phaser.Math.Between(560,680),k).setOrigin(.5,1);h.setScale(85/h.height);h.setInteractive({useHandCursor:true});
   h.vx=Phaser.Math.FloatBetween(-.6,.6);h.on('pointerdown',()=>this.tapHen(h));this.hens.push(h)}
  this.add.image(110,690,'lana').setOrigin(.5,1).setScale(180/this.textures.get('lana').getSourceImage().height);
  button(this,W-190,660,'Play ▶',()=>this.scene.start('Match',{level:save.d.level}),280);
  button(this,W-190,580,'🎁 Daily',()=>this.daily(),280,0x6aa84f);
  button(this,W-190,500,'📖 Book',()=>this.scene.start('Book'),280,0x7a5ab8);
  button(this,W-190,420,save.d.huntDone?'🔍 Chicks ✔':'🔍 Lost Chicks',()=>this.scene.start('Hunt'),280,0xd9734a);
  const rc=this.add.image(640,700,'ryan_cowboy').setOrigin(.5,1);rc.setScale(150/rc.height)}
 tapHen(h){AC&&AC.resume();SFX.bawk();const lines=['bawk bawk!','buk-buk-BAWK!','cluck? CLUCK.','(unimpressed bawk)','bawk! (snack?)'];bubble(this,h.x,h.y-h.displayHeight-20,Phaser.Utils.Array.GetRandom(lines));
  this.tweens.add({targets:h,y:h.y-20,yoyo:true,duration:120});this.taps++;if(this.taps===3)this.samChase()}
 samChase(){SFX.woof();bubble(this,200,330,"Sam: CHICKEN! (sorry!!)",2000);const s=this.add.image(-100,640,'sam_run').setOrigin(.5,1).setScale(150/this.textures.get('sam_run').getSourceImage().height).setDepth(20);
  this.tweens.add({targets:s,x:W+150,duration:3200,onComplete:()=>{s.destroy();this.taps=0}});this.hens.forEach(h=>{h.vx=Phaser.Math.FloatBetween(2,3.5)*(Math.random()<.5?-1:1)});this.time.delayedCall(3500,()=>this.hens.forEach(h=>h.vx=Phaser.Math.FloatBetween(-.6,.6)))}
 daily(){const today=new Date().toDateString();if(save.d.lastDaily===today){bubble(this,W-190,440,'Already collected today! Come back tomorrow 🐔');return}
  save.d.lastDaily=today;save.d.eggs+=3;save.d.coins+=10;const first=!save.d.recipes.includes('ryan_pot_pie');if(first)save.d.recipes.push('ryan_pot_pie');save.flush();SFX.win();this.upd();
  bubble(this,W-190,440,first?'+3 🥚 +10 🪙 and a NEW recipe card!':'+3 🥚 +10 🪙',2400)}
 update(){this.hens.forEach(h=>{h.x+=h.vx;h.setFlipX(h.vx<0);if(h.x<80||h.x>W-300){h.vx*=-1}});this.events.emit('update')}}

const COL=['🥚','🌽','🍎','🥕','🌻','🍓'];
const LEVELS=Array.from({length:12},(_,i)=>({moves:Math.max(10,22-Math.floor(i*1)),goal:600+i*350,cols:Math.min(6,4+Math.floor(i/3))}));
class Match extends Phaser.Scene{constructor(){super('Match')}
 init(d){this.lv=d.level||1}
 create(d){const L=LEVELS[Math.min(this.lv,12)-1];this.L=L;this.moves=L.moves;this.score=0;this.N=7;this.S=76;this.ox=W/2-this.N*this.S/2+this.S/2-120;this.oy=110;this.busy=false;
  winterBg(this);this.upd=hud(this);
  this.info=this.add.text(W-250,160,'',{fontSize:'30px',color:'#4a2a1a',fontStyle:'bold',backgroundColor:'#fffdf5',padding:{x:14,y:10}});
  this.add.text(W-250,320,`Level ${this.lv}`,{fontSize:'34px',color:'#b23a2a',fontStyle:'bold'});
  this.add.image(W-120,700,'vanessa').setOrigin(.5,1).setScale(260/this.textures.get('vanessa').getSourceImage().height);
  button(this,W-170,500,'Quit',()=>this.scene.start('Hub'),180,0xaa6666);
  this.g=[];for(let r=0;r<this.N;r++){this.g[r]=[];for(let c=0;c<this.N;c++)this.g[r][c]=this.mk(r,c,this.rnd(r,c))}
  this.input.on('pointerdown',p=>{if(this.busy)return;AC&&AC.resume();this.pick(p)});this.sel=null;this.refresh()
  bubble(this,W-130,440,this.lv===1?"Ryan: Match 3 to collect! Tap one, then a neighbor.":`Goal: ${L.goal} pts in ${L.moves} moves`,3500)}
 rnd(r,c){let v;do{v=Phaser.Math.Between(0,this.L.cols-1)}while((c>1&&this.g[r][c-1]&&this.g[r][c-2]&&this.g[r][c-1].v===v&&this.g[r][c-2].v===v)||(r>1&&this.g[r-1]&&this.g[r-1][c]&&this.g[r-2]&&this.g[r-1][c].v===v&&this.g[r-2][c].v===v));return v}
 mk(r,c,v){const t=this.add.text(this.ox+c*this.S,this.oy+r*this.S,COL[v],{fontSize:'56px'}).setOrigin(.5);t.v=v;t.r=r;t.c=c;return t}
 refresh(){this.info.setText(`Moves: ${this.moves}\nScore: ${this.score}/${this.L.goal}`)}
 pick(p){const c=Math.round((p.x-this.ox)/this.S),r=Math.round((p.y-this.oy)/this.S);if(r<0||c<0||r>=this.N||c>=this.N)return;
  if(!this.sel){this.sel={r,c};this.g[r][c].setScale(1.3);return}
  const a=this.sel;this.g[a.r][a.c].setScale(1);this.sel=null;if(Math.abs(a.r-r)+Math.abs(a.c-c)!==1){this.sel={r,c};this.g[r][c].setScale(1.3);return}
  this.swapTry(a,{r,c})}
 swp(a,b){const A=this.g[a.r][a.c],B=this.g[b.r][b.c];this.g[a.r][a.c]=B;this.g[b.r][b.c]=A;[A.r,A.c,B.r,B.c]=[b.r,b.c,a.r,a.c];
  return new Promise(res=>{this.tweens.add({targets:A,x:this.ox+A.c*this.S,y:this.oy+A.r*this.S,duration:140});this.tweens.add({targets:B,x:this.ox+B.c*this.S,y:this.oy+B.r*this.S,duration:140,onComplete:res})})}
 find(){const m=new Set();for(let r=0;r<this.N;r++)for(let c=0;c<this.N;c++){const v=this.g[r][c]&&this.g[r][c].v;if(v===undefined||v===null)continue;
   if(c<this.N-2&&this.g[r][c+1]&&this.g[r][c+2]&&this.g[r][c+1].v===v&&this.g[r][c+2].v===v)[0,1,2].forEach(k=>m.add(r+','+(c+k)));
   if(r<this.N-2&&this.g[r+1][c]&&this.g[r+2][c]&&this.g[r+1][c].v===v&&this.g[r+2][c].v===v)[0,1,2].forEach(k=>m.add((r+k)+','+c))}return m}
 async swapTry(a,b){this.busy=true;await this.swp(a,b);let m=this.find();if(!m.size){await this.swp(a,b);SFX.lose();this.busy=false;return}
  this.moves--;let combo=0;while(m.size){combo++;SFX.match(Math.min(6,m.size));this.score+=m.size*10*combo;this.refresh();
   m.forEach(k=>{const[r,c]=k.split(',').map(Number);const t=this.g[r][c];this.g[r][c]=null;this.tweens.add({targets:t,scale:0,duration:150,onComplete:()=>t.destroy()})});await new Promise(r=>this.time.delayedCall(180,r));
   for(let c=0;c<this.N;c++){let w=this.N-1;for(let r=this.N-1;r>=0;r--)if(this.g[r][c]){if(w!==r){const t=this.g[r][c];this.g[w][c]=t;this.g[r][c]=null;t.r=w;this.tweens.add({targets:t,y:this.oy+w*this.S,duration:180})}w--}
    for(let r=w;r>=0;r--){const t=this.mk(r,c,Phaser.Math.Between(0,this.L.cols-1));t.y=this.oy-this.S*(w-r+2);this.g[r][c]=t;this.tweens.add({targets:t,y:this.oy+r*this.S,duration:240})}}
   await new Promise(r=>this.time.delayedCall(300,r));m=this.find()}
  this.refresh();if(this.score>=this.L.goal)return this.end(true);if(this.moves<=0)return this.end(false);this.busy=false}
 end(win){this.busy=true;const s=save.d;if(win){SFX.win();s.eggs+=2+Math.floor(this.score/this.L.goal*2);s.coins+=15;if(this.lv===s.level&&s.level<12)s.level++;if(this.lv===12&&!s.golden){s.golden=1}save.flush()}
  else{SFX.lose();s.hearts=Math.max(0,s.hearts-1);save.flush()}
  const o=this.add.rectangle(W/2,H/2,W,H,0x000000,.55).setDepth(200);
  this.add.text(W/2,250,win?'Eggs-cellent! 🥚':'Oh, shell no… 💔',{fontSize:'72px',color:'#fff',fontStyle:'bold'}).setOrigin(.5).setDepth(201);
  this.add.text(W/2,340,win?(this.lv===12?'You found a GOLDEN EGG! ✨ (Chapter 1 complete — more soon!)':'+eggs and +coins!'):`Lost a heart. ${s.hearts} left.`,{fontSize:'34px',color:'#fff',wordWrap:{width:900},align:'center'}).setOrigin(.5).setDepth(201);
  const b1=button(this,W/2-170,480,win?'Next ▶':'Retry',()=>this.scene.start(s.hearts<=0&&!win?'Hub':'Match',{level:win?Math.min(this.lv+1,12):this.lv}),300);b1.setDepth(201);
  const b2=button(this,W/2+170,480,'Farm',()=>this.scene.start('Hub'),260,0x6aa84f);b2.setDepth(201);this.upd()}}


const HIDE=[{x:215,y:285,s:.55,why:'behind a tree'},{x:520,y:250,s:.5,why:'in the branches'},{x:880,y:300,s:.5,why:'by the pines'},{x:340,y:560,s:.6,why:'in a snowdrift'},{x:760,y:520,s:.55,why:'under the sleigh'},{x:1120,y:440,s:.5,why:'behind the fence'}];
class Hunt extends Phaser.Scene{constructor(){super('Hunt')}
 create(){winterBg(this);snow(this);this.found=0;this.upd=hud(this);
  this.add.text(W/2,40,'Find the 6 lost chicks! 🐥',{fontSize:'36px',color:'#b23a2a',fontStyle:'bold'}).setOrigin(.5);
  // scenery clutter to hide among
  const g=this.add.graphics();g.fillStyle(0x7a5230,1).fillRect(760,540,160,16).fillRect(780,556,10,24).fillRect(890,556,10,24);g.fillStyle(0xc0392b,1).fillRoundedRect(740,505,200,40,12);
  for(let i=0;i<9;i++){g.fillStyle(0x7a5230,1).fillRect(1000+i*30,455,8,70)} g.fillRect(990,470,290,8).fillRect(990,500,290,8);
  this.cnt=this.add.text(W-30,40,'0/6',{fontSize:'36px',color:'#4a2a1a',fontStyle:'bold'}).setOrigin(1,.5);
  HIDE.forEach((p,i)=>{const k='hen'+[2,5,8,10,3,11][i];const c=this.add.image(p.x,p.y,k).setScale(p.s*70/this.textures.get(k).getSourceImage().height*1.2).setAlpha(.9).setInteractive({useHandCursor:true});
   c.on('pointerdown',()=>{if(c.done)return;c.done=1;AC&&AC.resume();SFX.bawk();this.found++;this.cnt.setText(this.found+'/6');this.tweens.add({targets:c,y:c.y-40,scale:c.scale*1.6,alpha:0,duration:500});bubble(this,p.x,p.y-60,'peep! 🐥',900);if(this.found===6)this.time.delayedCall(700,()=>this.celebrate())})});
  button(this,120,680,'Back',()=>this.scene.start('Hub'),180,0xaa6666)}
 celebrate(){SFX.win();const first=!save.d.huntDone;save.d.huntDone=1;if(first){save.d.golden=(save.d.golden||0)+1;save.d.eggs+=5}save.flush();
  this.add.rectangle(W/2,H/2,W,H,0x000000,.55).setDepth(200);
  this.add.text(W/2,90,'All the chicks are home! 🐥🐥🐥',{fontSize:'54px',color:'#fff',fontStyle:'bold'}).setOrigin(.5).setDepth(201);
  const l=this.add.image(W/2-110,640,'lana').setOrigin(.5,1).setDepth(201);l.setScale(380/l.height);
  const v=this.add.image(W/2+170,640,'vanessa_chicken').setOrigin(.5,1).setDepth(201);v.setScale(460/v.height);
  this.tweens.add({targets:[l,v],y:'-=18',yoyo:true,repeat:-1,duration:420});
  this.add.text(W/2,150,first?'Reward: a GOLDEN EGG ✨ +5 🥚  — and matching chicken outfits for the Memory Book!':'Lana says: bawk bawk! (thank you)',{fontSize:'28px',color:'#ffe9a8',align:'center',wordWrap:{width:900}}).setOrigin(.5,0).setDepth(201);
  bubble(this,W/2-110,240,'*giggle*',4000).setDepth(202);this.upd();
  button(this,W-170,660,'Farm',()=>this.scene.start('Hub'),240,0x6aa84f).setDepth(202)}}

class Book extends Phaser.Scene{constructor(){super('Book')}
 create(){winterBg(this);this.add.text(W/2,60,'📖 Our Memory Book',{fontSize:'48px',color:'#b23a2a',fontStyle:'bold'}).setOrigin(.5);
  const s=save.d;const items=[['🥚 Eggs collected',s.eggs],['🪙 Coins',s.coins],['🏆 Level reached',s.level],['✨ Golden eggs',s.golden||0],['📜 Recipe cards',s.recipes.length?"Ryan's Chicken Pot Pie (Vanessa-approved)":'none yet — try the daily gift!']];
  items.forEach((it,i)=>this.add.text(220,170+i*70,`${it[0]}:  ${it[1]}`,{fontSize:'34px',color:'#4a2a1a',backgroundColor:'#fffdf5',padding:{x:16,y:8}}));
  const o=this.add.text(220,540,'Outfits: ',{fontSize:'26px',color:'#4a2a1a'});[['lana_farmer',1],['lana_pink',1],['vanessa_chicken',!!s.huntDone],['ryan_cowboy',1]].forEach((it,i)=>{const im=this.add.image(430+i*140,590,it[0]).setOrigin(.5,1);im.setScale(110/im.height);if(!it[1])im.setTint(0x000000).setAlpha(.4)});
  this.add.text(W/2,650,'(Photos, postcards and a very special letter will unlock here later…)',{fontSize:'22px',color:'#4a2a1a'}).setOrigin(.5);
  button(this,W-170,650,'Back',()=>this.scene.start('Hub'),240)}}

// ---------- gate + launch ----------
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function launch(){document.getElementById('gate').remove();AC=new (window.AudioContext||window.webkitAudioContext)();
 new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#cfe6f5',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[Boot,Title,Intro,Hub,Match,Hunt,Book]});
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})}
async function tryPw(){const v=document.getElementById('pw').value;if(await sha(v)===PW_HASH){try{sessionStorage.setItem('ccbb_ok','1');localStorage.setItem('ccbb_ok',PW_HASH)}catch(e){}launch()}else{document.getElementById('err').textContent='Hmm, that is not the coop password. Bawk.'}}
document.getElementById('go').onclick=tryPw;document.getElementById('pw').addEventListener('keydown',e=>{if(e.key==='Enter')tryPw()});
try{if(localStorage.getItem('ccbb_ok')===PW_HASH)launch()}catch(e){}

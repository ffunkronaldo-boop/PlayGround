
const ui={timer:document.querySelector('#timer'),home:document.querySelector('#home-score'),away:document.querySelector('#away-score'),boost:document.querySelector('#boost-value'),boostFill:document.querySelector('#boost-fill'),speed:document.querySelector('#speed-value'),intro:document.querySelector('#intro-shade'),loading:document.querySelector('#loading'),pause:document.querySelector('#pause-shade'),end:document.querySelector('#end-shade'),goal:document.querySelector('#goal-banner'),callout:document.querySelector('#callout'),garage:document.querySelector('#garage-panel')};
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.35:1.7))}addEventListener('resize',resize);
function showCallout(text){ui.callout.innerHTML=`<span>◈</span> ${text}`;ui.callout.classList.add('show');calloutTimer=2.2}
function resetKickoff(){ball.position.set(0,ballRadius,0);ballVel.set(0,0,0);ballSpin.set(0,0,0);carState.x=0;carState.z=39;carState.yaw=0;carState.speed=0;carState.vy=0;carState.air=false;aiState.x=0;aiState.z=-39;aiState.yaw=Math.PI;aiState.speed=0;aiState.vy=0;aiState.air=false;player.position.set(0,.05,39);player.rotation.set(0,0,0);opponent.position.set(0,.05,-39);opponent.rotation.set(0,Math.PI,0)}
function newMatch(){elapsed=0;homeScore=0;awayScore=0;boost=100;ended=false;paused=false;active=true;ui.home.textContent='0';ui.away.textContent='0';ui.end.classList.remove('open');ui.pause.classList.remove('open');ui.intro.classList.add('dismiss');ui.garage.classList.remove('open');resetKickoff();showCallout('KICK OFF!')}
function goal(team){if(goalTimer>0||ended)return;if(team==='home')homeScore++;else awayScore++;ui.home.textContent=homeScore;ui.away.textContent=awayScore;ui.goal.querySelector('span').textContent='GOAL!';ui.goal.querySelector('b').textContent=team==='home'?'WHAT A STRIKE.':'THE ROGUES FIND THE NET.';ui.goal.classList.add('show');goalTimer=2.1;setTimeout(()=>ui.goal.classList.remove('show'),1800);setTimeout(()=>{if(active&&!ended)resetKickoff()},1050)}
function finish(){ended=true;active=false;ui.end.classList.add('open');const result=homeScore>awayScore?'VICTORY.':homeScore<awayScore?'DEFEAT.':'DRAW.';document.querySelector('#end-title').textContent=result;document.querySelector('#final-score').textContent=`${homeScore} — ${awayScore}`}
function fmtTime(s){const t=Math.ceil(s);return`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`}
function keyName(e){if(e.code==='Space')return'Space';if(e.code==='ShiftLeft'||e.code==='ShiftRight')return'Shift';return e.key.length===1?e.key.toLowerCase():e.key}
addEventListener('keydown',e=>{const k=keyName(e);keys.add(k);if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();if(k==='Escape'&&active&&!ended){paused=!paused;ui.pause.classList.toggle('open',paused)}});
addEventListener('keyup',e=>keys.delete(keyName(e)));addEventListener('blur',()=>keys.clear());
for(const button of document.querySelectorAll('[data-key]')){const k=button.dataset.key;button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(k)});const release=e=>{e.preventDefault();keys.delete(k)};button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',()=>keys.delete(k))}
document.querySelector('#play-button').onclick=newMatch;document.querySelector('#garage-play').onclick=newMatch;document.querySelector('#play-again').onclick=newMatch;
document.querySelector('#garage-button').onclick=()=>ui.garage.classList.add('open');document.querySelector('#garage-close').onclick=()=>ui.garage.classList.remove('open');
document.querySelector('#pause-button').onclick=()=>{if(active&&!ended){paused=true;ui.pause.classList.add('open')}};
document.querySelector('#resume').onclick=()=>{paused=false;ui.pause.classList.remove('open')};document.querySelector('#restart').onclick=newMatch;
document.querySelector('#sound-toggle').onclick=e=>{e.currentTarget.textContent=e.currentTarget.textContent==='♫'?'♪':'♫';e.currentTarget.style.color=e.currentTarget.style.color?'':'var(--mint)'};
for(const sw of document.querySelectorAll('.swatch'))sw.onclick=()=>{document.querySelector('.swatch.selected')?.classList.remove('selected');sw.classList.add('selected');homeColor.set(sw.dataset.color);player.userData.bodyMaterial.color.copy(homeColor)};
function approach(v,target,amount){return v+(target-v)*Math.min(1,amount)}
function drive(state,car,dt,ai=false){let throttle=0,steer=0,boosting=false,jump=false;
 if(ai){const dx=ball.position.x-state.x,dz=ball.position.z-state.z;const targetZ=ball.position.z+(ball.position.z<0?11:-11);let desired=Math.atan2(-dx,-(targetZ-state.z));let diff=Math.atan2(Math.sin(desired-state.yaw),Math.cos(desired-state.yaw));steer=THREE.MathUtils.clamp(diff*2.5,-1,1);throttle=.95;boosting=Math.abs(diff)<.48&&state.speed<27;const d=Math.hypot(dx,dz);jump=d<8&&ball.position.y<5&&!state.air&&Math.random()<dt*.8}
 else{throttle=(keys.has('w')||keys.has('ArrowUp')?1:0)-(keys.has('s')||keys.has('ArrowDown')?1:0);steer=(keys.has('d')||keys.has('ArrowRight')?1:0)-(keys.has('a')||keys.has('ArrowLeft')?1:0);boosting=(keys.has('Shift')||keys.has('shift'))&&boost>0&&throttle>=0;jump=keys.has('Space')&&!state.air}
 const max=boosting?37:25;const forward=state.speed>=0?1:-1;
 if(throttle!==0)state.speed+=throttle*(boosting?33:18)*dt;else state.speed*=Math.pow(state.air?.988:.91,dt*60);
 state.speed=THREE.MathUtils.clamp(state.speed,-11,max);
 if(boosting){if(!ai)boost=Math.max(0,boost-31*dt);state.speed=Math.min(max,state.speed+13*dt)}else if(!ai)boost=Math.min(100,boost+10.5*dt);
 const steerPower=THREE.MathUtils.clamp(Math.abs(state.speed)/5,0,1);state.yaw-=steer*forward*(.72+steerPower*.76)*dt;
 if(jump){state.vy=10.7;state.air=true}
 if(state.air){state.vy-=22*dt;car.position.y+=state.vy*dt;if(car.position.y<=.05){car.position.y=.05;state.vy=0;state.air=false}}
 const vx=-Math.sin(state.yaw)*state.speed,vz=-Math.cos(state.yaw)*state.speed;
 state.x+=vx*dt;state.z+=vz*dt;state.x=THREE.MathUtils.clamp(state.x,-44,44);state.z=THREE.MathUtils.clamp(state.z,-78,78);
 car.position.x=approach(car.position.x,state.x,dt*14);car.position.z=approach(car.position.z,state.z,dt*14);car.rotation.y=state.yaw;car.rotation.z=approach(car.rotation.z,steer*.055*Math.min(1,Math.abs(state.speed)/12),dt*5);car.rotation.x=state.air?THREE.MathUtils.clamp(-state.vy*.012,-.12,.12):approach(car.rotation.x,0,dt*5);
 for(const wheel of car.userData.wheels){wheel.rotation.x+=state.speed*dt*.8;wheel.rotation.y=steer*.28}
 return{vx,vz,boosting};
}
function collideBall(state,car,vx,vz,isAI=false){const dx=ball.position.x-state.x,dz=ball.position.z-state.z,dist=Math.hypot(dx,dz);const reach=3.05;if(dist<reach&&ball.position.y<4.25){let nx=dist>.001?dx/dist:Math.sin(state.yaw),nz=dist>.001?dz/dist:Math.cos(state.yaw);const rel=vx*nx+vz*nz;const impulse=Math.max(4,Math.abs(rel)*.75+5.7)*(car.position.y>1?1.2:1);
 ballVel.x+=nx*impulse+vx*.3;ballVel.z+=nz*impulse+vz*.3;ballVel.y+=Math.max(2,Math.abs(rel)*.2+(car.position.y>1?5:0));
 const overlap=reach-dist;ball.position.x+=nx*overlap*.6;ball.position.z+=nz*overlap*.6;
 // Close-contact control gives the player a soft dribble touch instead of a pinball bounce.
 if(!isAI&&dist<3.4&&ball.position.y<3){ballVel.x=approach(ballVel.x,vx*.92,.11);ballVel.z=approach(ballVel.z,vz*.92,.11)}
 }}
function stepBall(dt){ballVel.y-=19.2*dt;ball.position.addScaledVector(ballVel,dt);ballVel.x*=Math.pow(.997,dt*60);ballVel.z*=Math.pow(.997,dt*60);ballVel.y*=Math.pow(.999,dt*60);
 if(ball.position.y<ballRadius){ball.position.y=ballRadius;if(ballVel.y<0)ballVel.y=-ballVel.y*.67;if(Math.abs(ballVel.y)<.9)ballVel.y=0;ballVel.x*=.986;ballVel.z*=.986}
 if(Math.abs(ball.position.x)>46-ballRadius){ball.position.x=Math.sign(ball.position.x)*(46-ballRadius);ballVel.x=-ballVel.x*.74}
 const maxZ=ball.position.y<9?78:84;if(Math.abs(ball.position.z)>maxZ-ballRadius){if(Math.abs(ball.position.x)<10&&ball.position.y<8.1&&ball.position.z<0){goal('home');return}if(Math.abs(ball.position.x)<10&&ball.position.y<8.1&&ball.position.z>0){goal('away');return}ball.position.z=Math.sign(ball.position.z)*(maxZ-ballRadius);ballVel.z=-ballVel.z*.72}
 ball.rotation.x+=ballVel.z*dt/ballRadius;ball.rotation.z-=ballVel.x*dt/ballRadius;ballPattern.rotation.copy(ball.rotation);ball.rotation.set(0,0,0);
}
const cameraLook=new THREE.Vector3(0,1,0),desiredCamera=new THREE.Vector3();
function updateCamera(dt){if(active){const yaw=carState.yaw;desiredCamera.set(carState.x+Math.sin(yaw)*12,player.position.y+6.8,carState.z+Math.cos(yaw)*12);camera.position.lerp(desiredCamera,1-Math.exp(-dt*4.4));cameraLook.set(carState.x-Math.sin(yaw)*7,player.position.y+1.5,carState.z-Math.cos(yaw)*7);camera.lookAt(cameraLook)}else{const t=clock.elapsedTime;camera.position.set(38+Math.sin(t*.13)*3,18,48+Math.cos(t*.13)*3);cameraLook.set(0,1,37);camera.lookAt(cameraLook)}}

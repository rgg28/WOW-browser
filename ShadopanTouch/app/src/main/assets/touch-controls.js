(() => {
  if (window.__shadopanTouchInstalled) return;
  window.__shadopanTouchInstalled = true;

  const style = document.createElement('style');
  style.textContent = `
    #spt-root { position:fixed; inset:0; z-index:2147483000; pointer-events:none;
      font:600 13px system-ui,sans-serif; color:white; user-select:none; -webkit-user-select:none; }
    #spt-root * { box-sizing:border-box; touch-action:none; }
    .spt-pad { pointer-events:auto; position:absolute; border:1px solid #ffffff88;
      background:#142235aa; color:white; border-radius:18px; display:flex;
      align-items:center; justify-content:center; text-shadow:0 1px 3px #000; }
    #spt-stick { left:3.5%; bottom:8%; width:min(25vw,170px); height:min(25vw,170px);
      border-radius:50%; background:#14223566; border:2px solid #ffffff99; }
    #spt-knob { width:42%; height:42%; border-radius:50%; background:#8da9cbbb;
      border:2px solid #fff; position:absolute; left:29%; top:29%; }
    #spt-look { position:absolute; left:30%; top:12%; width:38%; height:76%; pointer-events:auto; }
    #spt-actions { right:3%; bottom:7%; display:grid; grid-template-columns:repeat(4, minmax(38px,6vw));
      gap:7px; pointer-events:auto; }
    .spt-key { min-width:38px; min-height:38px; border-radius:50%; background:#203750cc; }
    #spt-mouse { right:17%; bottom:10%; display:flex; gap:7px; pointer-events:auto; }
    .spt-mousebtn { width:48px; height:48px; border-radius:50%; background:#263b55dd; }
    #spt-tools { right:10px; top:10px; display:flex; gap:6px; pointer-events:auto; }
    .spt-small { padding:8px 11px; border-radius:10px; background:#17283ddd; }
    #spt-root.spt-hidden .spt-game { display:none; }
    @media (orientation:portrait) { #spt-root:after { content:'Gira el dispositivo'; position:absolute;
      inset:0; background:#101820ee; display:grid; place-items:center; font-size:22px; } }
  `;
  document.documentElement.appendChild(style);

  const root = document.createElement('div');
  root.id = 'spt-root';
  root.innerHTML = `
    <div id="spt-stick" class="spt-pad spt-game"><div id="spt-knob"></div></div>
    <div id="spt-look" class="spt-game" aria-label="Área de cámara"></div>
    <div id="spt-actions" class="spt-game">
      ${Array.from({length:12}, (_,i)=>`<button class="spt-pad spt-key" data-key="${i<10?String(i+1):i===10?'0':'-' }">${i<10?i+1:i===10?'0':'-'}</button>`).join('')}
    </div>
    <div id="spt-mouse" class="spt-game">
      <button class="spt-pad spt-mousebtn" data-mouse="0">L</button>
      <button class="spt-pad spt-mousebtn" data-mouse="2">R</button>
    </div>
    <div id="spt-tools">
      <button class="spt-pad spt-small" id="spt-mod">Shift</button>
      <button class="spt-pad spt-small" id="spt-space">Jump</button>
      <button class="spt-pad spt-small" id="spt-hide">Ocultar</button>
    </div>`;
  document.body.appendChild(root);

  const keyMap = new Map();
  function keyEvent(key, down) {
    const codeMap = { ' ':'Space', Shift:'ShiftLeft', Control:'ControlLeft', Alt:'AltLeft',
      Escape:'Escape', Tab:'Tab', Enter:'Enter' };
    const code = codeMap[key] || (/^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` :
      /^[0-9]$/.test(key) ? `Digit${key}` : key);
    const target = document.activeElement || document;
    const ev = new KeyboardEvent(down ? 'keydown' : 'keyup',
      {key, code, bubbles:true, cancelable:true, composed:true, shiftKey:key==='Shift'});
    target.dispatchEvent(ev);
  }
  function hold(key, down) {
    if (down && !keyMap.get(key)) { keyMap.set(key,true); keyEvent(key,true); }
    if (!down && keyMap.get(key)) { keyMap.delete(key); keyEvent(key,false); }
  }

  const stick = root.querySelector('#spt-stick'), knob = root.querySelector('#spt-knob');
  let stickId = null, activeKeys = new Set();
  function updateStick(e) {
    const r=stick.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
    let dx=e.clientX-cx, dy=e.clientY-cy, max=r.width*.31;
    const len=Math.hypot(dx,dy); if(len>max){dx=dx/len*max;dy=dy/len*max;}
    knob.style.transform=`translate(${dx}px,${dy}px)`;
    const next=new Set();
    if(dy < -max*.25) next.add('w'); if(dy > max*.25) next.add('s');
    if(dx < -max*.25) next.add('a'); if(dx > max*.25) next.add('d');
    for(const k of activeKeys) if(!next.has(k)) hold(k,false);
    for(const k of next) if(!activeKeys.has(k)) hold(k,true);
    activeKeys=next;
  }
  function resetStick(){ stickId=null; knob.style.transform=''; for(const k of activeKeys) hold(k,false); activeKeys.clear(); }
  stick.addEventListener('pointerdown',e=>{e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(e.pointerId);updateStick(e);});
  stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)updateStick(e);});
  stick.addEventListener('pointerup',resetStick); stick.addEventListener('pointercancel',resetStick);

  root.querySelectorAll('[data-key]').forEach(btn=>{
    const k=btn.dataset.key;
    btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);hold(k,true);});
    ['pointerup','pointercancel','lostpointercapture'].forEach(t=>btn.addEventListener(t,()=>hold(k,false)));
  });
  root.querySelector('#spt-mod').addEventListener('pointerdown',e=>{e.preventDefault();hold('Shift',true);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>root.querySelector('#spt-mod').addEventListener(t,()=>hold('Shift',false)));
  root.querySelector('#spt-space').addEventListener('pointerdown',e=>{e.preventDefault();hold(' ',true);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>root.querySelector('#spt-space').addEventListener(t,()=>hold(' ',false)));

  function mouseEvent(type,x,y,button=0,buttons=0) {
    const target=document.elementFromPoint(x,y) || document;
    target.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,
      screenX:x,screenY:y,button,buttons,view:window}));
  }
  root.querySelectorAll('[data-mouse]').forEach(btn=>{
    const b=Number(btn.dataset.mouse);
    btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);
      const x=innerWidth*.5,y=innerHeight*.5; mouseEvent('mousedown',x,y,b,b===0?1:2);
      mouseEvent('mouseup',x,y,b,0); mouseEvent('click',x,y,b,0);});
  });

  const look=root.querySelector('#spt-look');
  let lookId=null,lastX=0,lastY=0;
  look.addEventListener('pointerdown',e=>{
    lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;look.setPointerCapture(e.pointerId);
    mouseEvent('mousedown',innerWidth*.5,innerHeight*.5,2,2);
  });
  look.addEventListener('pointermove',e=>{
    if(e.pointerId!==lookId)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
    const x=innerWidth*.5,y=innerHeight*.5;
    mouseEvent('mousemove',x+dx*2,y+dy*2,2,2);
  });
  function stopLook(){if(lookId!==null)mouseEvent('mouseup',innerWidth*.5,innerHeight*.5,2,0);lookId=null;}
  look.addEventListener('pointerup',stopLook);look.addEventListener('pointercancel',stopLook);

  root.querySelector('#spt-hide').addEventListener('click',()=>{
    root.classList.toggle('spt-hidden');
    root.querySelector('#spt-hide').textContent=root.classList.contains('spt-hidden')?'Mostrar':'Ocultar';
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const k of [...keyMap.keys()])hold(k,false);resetStick();}});
  window.addEventListener('blur',()=>{for(const k of [...keyMap.keys()])hold(k,false);resetStick();});
})();

function office({group,room,box,white,mint,metal,navy,ink,oak}){
 // 4.4 × 4.2 m office, 2.7 m clear height.
 box(room,0,-7.53,0,44,.48,42,navy)
 for(let i=0;i<22;i++)box(room,-21+i*2,-7.29,0,1.98,.045,42,oak[i%3])
 box(room,0,6.2,-21,44,27,.24,0x657876)
 box(room,0,6.2,21,44,27,.24,0xaeb4b9)
 for(const s of [-1,1]){
  box(room,s*22,6.2,0,.25,27,42,0xb6aea2)
  box(room,s*21.8,-6.78,0,.15,.96,42,navy)
  box(room,0,-6.78,s*20.8,44,.96,.15,navy)
  box(room,s*9,19.2,0,1,.18,28,white)
  box(room,s*21.7,18.7,0,.12,.14,42,white)
 }
 box(room,0,19.8,0,44,.3,42,0xc9d0d3)
 for(let x=-21;x<=21;x+=.56)if(Math.abs(x)>12)box(room,x,6,-20.75,.26,26,.34,navy)
 // Recessed windows and blinds
 for(const z of [-10,0,10]){
  box(room,-21.73,7,z,.3,15,9.8,navy)
  box(room,-21.54,7,z,.12,14.3,9.2,white)
  for(let i=0;i<12;i++)box(room,-21.35,14-i*.58,z,.6,.17,9.22,metal).rotation.z=.25
  box(room,-21,.02,z,1.35,.24,10,metal)
 }
 box(room,11,3.2,20.65,9.5,21,.4,navy)
 box(room,11,3.1,20.36,8.8,20.55,.22,0x775842)
 box(room,8,2.4,20.09,1.35,.23,.42,metal)
 for(let i=0;i<4;i++){
  box(room,-14+i*4,-2.9,18,3.96,8.7,5,metal)
  for(let j=0;j<3;j++){
   box(room,-14+i*4,-5.68+j*2.75,15.44,3.88,2.65,.14,navy)
   box(room,-14+i*4,-5+j*2.75,15.3,1.1,.12,.2,0x92a4b8)
  }
 }
 for(let i=0;i<10;i++)box(room,-15+i*.45,2,18,.4,3.5,2.8,i%3?navy:0x317771)
}
function walkControl({T,canvas,eye,render,active,canDrag}){
 const held=new Set(),moveKeys=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
 let low=false, last=0,frame=0,drag=null
 eye.rotation.order='YXZ'
 function free(x,z){
   return Math.abs(x)<20&&Math.abs(z)<19&&!(x>-10&&x<12&&z>-9&&z<6.3)&&!(x>3.4&&x<10.8&&z>4&&z<12.25)&&!(x<1&&x>-17&&z>14)
  }
 // Keep the initial position and the reset point in the clear aisle.
 const spawn={x:.6,z:12.4}
 function reset(){
  low=false;eye.position.set(spawn.x,8.1,spawn.z);eye.rotation.set(-.52,0,0,'YXZ');eye.zoom=1;eye.updateProjectionMatrix()
 }
 reset()
 function clear(){held.clear();drag=null}
 function step(now){
  frame=0
  if(!active()||(!held.size&&Math.abs(eye.position.y-(low?3.7:8.1))<.01)||$('browser').open)return clear()
  const dt=Math.min(.045,(now-last)/1000);last=now
  const down=(a,b)=>Number(held.has(a)||held.has(b))
  const f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),s=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
  const v=new T.Vector3(s,0,-f).normalize().multiplyScalar((down('ShiftLeft','ShiftRight')?32:16)*dt).applyAxisAngle(new T.Vector3(0,1,0),eye.rotation.y)
  const p=eye.position
  if(!free(p.x,p.z)){p.x=spawn.x;p.z=spawn.z}
  p.y+=((low?3.7:8.1)-p.y)*(1-Math.exp(-13*dt))
  if(free(p.x+v.x,p.z))p.x+=v.x
  if(free(p.x,p.z+v.z))p.z+=v.z
  render();frame=requestAnimationFrame(step)
 }
 function press(key){
  held.add(key)
  if(!frame){last=performance.now();frame=requestAnimationFrame(step)}
 }
 window.addEventListener('blur',clear)
 window.addEventListener('keydown',e=>{
  if(!active()||$('browser').open||e.ctrlKey||e.metaKey||e.altKey||(!moveKeys.includes(e.code)&&!e.code.startsWith('Shift')))return
  if(e.target.matches('select,input')&&e.code.startsWith('Arrow'))return
  e.preventDefault();press(e.code)
 })
 window.addEventListener('keyup',e=>held.delete(e.code))
 for(const btn of $('pad').children){
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);press(btn.dataset.key)}
  btn.onlostpointercapture=()=>held.delete(btn.dataset.key)
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!canDrag()||!active()||e.button!==0)return
  drag=[e.clientX,e.clientY,eye.rotation.y,eye.rotation.x]
  canvas.setPointerCapture(e.pointerId);$('tip').hidden=true
 })
 canvas.addEventListener('pointermove',e=>{
  if(!drag||!active())return
  eye.rotation.y=drag[2]-(e.clientX-drag[0])*.005
  eye.rotation.x=T.MathUtils.clamp(drag[3]-(e.clientY-drag[1])*.005,-1.52,1.45);render()
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 canvas.addEventListener('wheel',e=>{
  if(!active())return
  e.preventDefault();eye.zoom=T.MathUtils.clamp(eye.zoom*Math.exp(-e.deltaY*.001),.8,3)
  eye.updateProjectionMatrix();render()
 },{passive:false})
 return {reset,clear,crouch(){low=!low;press('stance');held.delete('stance')}}
}

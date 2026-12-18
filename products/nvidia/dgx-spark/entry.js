function entry({canvas,eye,render,focusView,walk,aim,walking,exam,fit}){
 const overlay=$('start-overlay'),tour=$('routeBox'),body=document.body
 let returning=false,mode='menu',stop=0,locked=false,since=0,previous=null
 const keys=(...ks)=>ks.map(k=>'<span class="keycap">'+k+'</span>').join('')
 $('s-grid').innerHTML=[
  keys('W','A','S','D')+t(' Walk around',' 移动'),
  keys('Shift')+t(' Sprint · ',' 加速 · ')+keys('C')+t(' Crouch',' 蹲下'),
  keys('E')+t(' Inspect / use PC',' 查看设备 / 使用电脑'),
  keys('V')+t(' Drag / tools',' 拖拽视角 / 工具'),
  keys('Esc')+t(' Pause / return',' 暂停 / 放回'),
  t('Mouse · Look around','移动鼠标 · 环顾四周')
 ].map(line=>'<div>'+line+'</div>').join('')
 function setMode(next){
  $('aim').hidden=true;mode=next;walk.clear();previous=null;locked=false
  if(next!=='free'&&document.pointerLockElement===canvas)document.exitPointerLock()
  overlay.hidden=next!=='menu';tour.hidden=next!=='tour'
  $('crosshair').hidden=next!=='free';$('tip').hidden=true
  body.classList.toggle('immersive',!['drag','tools'].includes(next))
  document.querySelector('main').inert=next==='menu'||next==='tour'
  fit()
 }
 function pause(){
  setMode('menu')
  $('btn-enter').textContent=t('Resume　·　Enter ↵','继续漫游　·　Enter ↵')
  document.activeElement?.blur()
 }
 function begin(drag=false,full=false){
  document.activeElement?.blur()
  drag=drag||matchMedia('(pointer:coarse)').matches
  setMode(drag?'drag':'free')
  focusView('room')
  if(full)body.requestFullscreen?.().catch(()=>{})
  if(!drag){
   $('hint').textContent=t('WASD Move · Shift Sprint · C Crouch · E Interact · V Drag & tools · Esc Pause','WASD 移动 · Shift 加速 · C 蹲下 · E 交互 · V 拖拽与工具 · Esc 暂停')
   since=performance.now()
   try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
 }
 function center(){aim(true)}
 function resume(){
  if(!returning)return
  returning=false
  queueMicrotask(()=>begin())
 }

 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvas){
   if(mode!=='free'){document.exitPointerLock();return}
   locked=true;since=performance.now()
  }else if(locked&&mode==='free')pause()
 })
 document.addEventListener('mousemove',e=>{
  if(mode!=='free')return
  let dx=e.movementX,dy=e.movementY
  if(!locked){
   const old=previous;previous=[e.clientX,e.clientY]
   if(!old)return
   dx=e.clientX-old[0];dy=e.clientY-old[1]
  }
  if(performance.now()-since<80||Math.max(Math.abs(dx),Math.abs(dy))>250)return
  eye.rotation.y-=dx*.002
  eye.rotation.x=Math.min(1.52,Math.max(-1.52,eye.rotation.x-dy*.002));render()
 })
 function showStop(i){
  stop=i
  const steps=[
   [t('Spark workbench','Spark 工作台'),t('Aim at a Spark and press E to pick it up. Rotate it and inspect the magnetic base.', '对准 Spark 按 E 拿起，旋转设备并查看磁吸底盖。'),0,3.7,7.1,-.64],
   [t('Cluster wiring','集群布线'),t('Follow the power, management and data cables. Press V during the walk to change the topology.', '查看供电、管理网和高速互连。漫游时按 V 可更改拓扑。'),0,9,6.6,-.88],
   [t('Management workstation','管理电脑'),t('Aim at the screen and press E for setup and inference guides.', '对准屏幕按 E，打开初始化和推理教程。'),7,5.3,10.8,-.25]
  ]
  const [title,description,x,y,z,pitch]=steps[i]
  $('routeTitle').textContent='0'+(i+1)+' / 03　'+title
  $('routeText').textContent=description;$('prev').disabled=!i
  $('next').textContent=i===2?t('Enter','进入漫游'):t('Next','下一步')
  eye.position.set(x,y,z);eye.rotation.set(pitch,0,0,'YXZ');render()
 }
 function endTour(){walk.reset();begin()}
 $('guided').onclick=()=>{walk.reset();focusView('room');setMode('tour');showStop(0)}
 $('prev').onclick=()=>showStop(stop-1)
 $('next').onclick=()=>stop===2?endTour():showStop(stop+1)
 $('skip').onclick=endTour
 $('pause').onclick=pause
 $('btn-enter').onclick=()=>begin()
 $('btn-enter-drag').onclick=()=>begin(true)
 $('btn-enter-fs').onclick=()=>begin(false,true)
 window.addEventListener('keydown',e=>{
  if(mode==='task'||e.repeat||exam.active()||$('browser').open||e.ctrlKey||e.metaKey||e.altKey)return
  if(mode==='menu'){
   if(e.key==='Enter'&&!e.target.closest('button,a')){e.preventDefault();begin()}
   return
  }
  if(e.key==='Escape'){if(mode==='tour')walk.reset();pause();return}
  if(mode==='tour')return
  if(e.target.matches('select,input'))return
  if(e.code==='KeyV')begin(mode==='free')
  if(e.code==='KeyE'&&walking())center()
  if(e.code==='KeyC'&&walking())walk.crouch()
 })
 $('loading3d').hidden=true
 for(const id of ['guided','btn-enter','btn-enter-fs','btn-enter-drag'])$(id).disabled=false
 setMode('menu')
 return {free:()=>mode==='free',running:()=>mode==='free'||mode==='drag',center,
  resume(){if(returning)resume();else setMode('drag')},
  release(){returning=mode==='free';setMode('task')}}
}

function guideTopics(){
 const docs='https://docs.nvidia.com/dgx/dgx-spark/'
 const topics=[
 [t('First boot','首次启动'),docs+'first-boot.html',
 t('Check the wiring for '+count+' Spark systems. Each needs its own supplied 240 W USB-C adapter. Keep the air paths clear.','检查当前 '+count+' 台 Spark，每台独立使用随附的 240 W USB-C 适配器，保持进出风口畅通。'),
 t('For local setup connect a display via HDMI, plus a keyboard and mouse. Power on and follow the setup wizard. Choose a unique hostname and create your user.','本地初始化时接入 HDMI 显示器、键鼠。按开机键，跟随向导联网，为每台设备设置不同的主机名并创建用户。'),
 t('Complete the updates. In a terminal check the hostname and GPU on each node.','完成更新。在每台设备的终端中检查主机名和 GPU。'),'$hostname\nnvidia-smi'],
 [t('Management LAN','管理网配置'),docs+'dgx-dashboard.html',
 t('Connect the PC to XS716T port 16. Put the PC and the Spark RJ45 interfaces on the same management VLAN. The sketch assumes an isolated LAN. Provide DHCP or assign unique static addresses.','电脑接 XS716T 的 16 号口。将电脑与 Spark 的 RJ45 接口设在同一管理 VLAN。图中为独立局域网，需提供 DHCP 或分配不重复的静态地址。'),
 '$'+Array.from({length:count},(_,i)=>node(i)+' → XS716T / '+(i+1)+'    192.168.50.'+(11+i)+'/24').join('\n')+'\nPC    → XS716T / 16   192.168.50.10/24',
 t('Example addresses only. Check for conflicts first. On Spark run ip -br addr, then test from the PC. If SSH is enabled, substitute your username and verify the host fingerprint.','以上为示例地址，先检查冲突。Spark 上用 ip -br addr 查看地址，再从电脑测试。已启用 SSH 时，替换用户名并核对主机指纹。'),
 '$ping -c 3 192.168.50.11\nssh USER@192.168.50.11'],
 [t('Cluster links','集群互连'),'https://build.nvidia.com/spark/connect-multiple-sparks/manual',
 names[mode]+' · '+count+' × DGX Spark',
 links.length?'$'+links.map(l=>l.label).join('\n'):t('One node needs no QSFP link. Select more nodes to see the cable map.','单机无需 QSFP 互连，增加节点后可查看接线表。'),
 mode==='star'?t('Set the SN3700 data ports to 200 GbE on the same isolated L2 network. Confirm cable and firmware compatibility.','将 SN3700 数据端口配置为 200 GbE，放入同一独立二层网络，确认线缆与固件兼容。'):t('For direct links follow the port numbers above. Use NVIDIA manual configuration for a four-node ring.','直连时按上表连接端口。四台环形需按 NVIDIA 手动配置流程操作。'),
 t('Check active devices below. Use the official configuration guide for addressing and routing on each link. Verify peer reachability and run the NCCL test in the guide before inference.','用下列命令检查活动接口。按官方指南为各链路配置地址和路由，验证对端可达后，按指南执行 NCCL 测试，再进行推理。'),
 '$ip -br link\nrdma link show'],
 [t('Inference','推理入门'),docs+'dgx-dashboard.html',
 t('On the Spark desktop open DGX Dashboard. Check memory usage and apply updates before starting JupyterLab.','在 Spark 桌面打开 DGX Dashboard，检查内存与更新，然后启动 JupyterLab。'),
 t('In a Python notebook with PyTorch installed, verify CUDA access.','在已安装 PyTorch 的 Python 笔记本中验证 CUDA 是否可用。'),
 '$import torch\nprint(torch.cuda.is_available())\nprint(torch.cuda.get_device_name(0))',
 t('Use the estimator to pick a model. Start with Qwen3-8B and one sequence. For larger models verify that the runtime supports GB10 and your sharding layout.','用计算器选择模型，建议先以 Qwen3-8B、单并发测试。大模型需确认框架支持 GB10 和对应分片策略。')]
 ]
 topics.push([t('Topology','网络拓扑'),null],[t('Cluster status','集群状态'),null])
 topics.push([t('DGX Spark overview','DGX Spark 概览'),'https://www.nvidia.com/en-us/products/workstations/dgx-spark/'],
 [t('Hardware & I/O','硬件与接口'),docs+'hardware.html',
 t('Each Spark uses a GB10 Grace Blackwell Superchip and 128 GB of unified system memory. The CPU and GPU share this memory. Keep space clear above and below the front grille.','每台 Spark 搭载 GB10 Grace Blackwell 超级芯片，CPU 与 GPU 共享 128 GB 统一内存。保持前面板上下进风口畅通。'),
 t('Facing the rear, start at the power button. The adjacent USB-C socket is the power input. The other three USB-C ports are for peripherals. HDMI connects a local display.','面向背板，电源键旁的第一个 USB-C 是供电口，另外三个 USB-C 用于外设。HDMI 可连接本地显示器。'),
 t('Use RJ45 for the 10 GbE management network and ConnectX-7 QSFP ports for cluster traffic. Review the cable map before configuring routes.','RJ45 连接 10 GbE 管理网，ConnectX-7 的 QSFP 接口连接集群数据网。配置路由前先查看接线表。')])
 return topics
}
const paths=['first-boot','management','connect','inference','topology','status','home','hardware']
const library='spark://docs/'
const tabs=[]
let current,topics
const win=$('browser'),viewport=$('viewport')
function labelButton(id,en,cn){
 const el=$(id);el.title=t(en,cn);el.setAttribute('aria-label',el.title)
}
for(const row of [['prevpage','Back','后退'],['nextpage','Forward','前进'],['refresh','Reload','刷新'],['startpage','Home','主页'],['newtab','New tab','新建标签页'],['mini','Minimize','最小化'],['maximize','Maximize / restore','最大化 / 还原'],['close','Close window','关闭窗口'],['address','Search Spark documents','搜索 Spark 资料']])labelButton(...row)
$('sim').textContent=t('LOCAL LAB','本地实验室')
function action(text,fn){
 const b=document.createElement('button')
 b.type='button';b.textContent=text;b.onclick=fn;return b
}
function savePosition(){
 if(current&&win.open)current.stack[current.index].y=viewport.scrollTop
}
function switchTab(tab){
 savePosition();current=tab;showPage()
}
function newTab(page=6){
 const tab={stack:[{page,y:0}],index:0}
 tabs.push(tab);switchTab(tab)
}
function closeTab(tab){
 const i=tabs.indexOf(tab)
 tabs.splice(i,1)
 if(tab===current)current=tabs[Math.min(i,tabs.length-1)]
 if(!tabs.length){current=null;win.close();return}
 showPage()
}
function visit(page,query=''){
 savePosition()
 current.stack.splice(++current.index,Infinity,{page,query,y:0})
 showPage()
}
function go(delta){
 const next=current.index+delta
 if(!current.stack[next])return
 savePosition();current.index=next;showPage()
}
function pageLink(id){
 const b=action(topics[id][0],e=>e.ctrlKey||e.metaKey?newTab(id):visit(id))
 b.onauxclick=e=>{if(e.button===1)newTab(id)}
 return b
}
function showPage(){
 const {page,query,y}=current.stack[current.index]
 const el=$('lesson')
 const text=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;el.append(n)}
 $('pages').replaceChildren(...tabs.map(tab=>{
  const item=document.createElement('div'),here=tab.stack[tab.index]
  const title=topics[here.page]?.[0]||here.query
  const b=action(title,()=>switchTab(tab))
  b.title=title;b.setAttribute('aria-pressed',tab===current)
  const x=action('×',()=>closeTab(tab));x.ariaLabel=t('Close tab ','关闭标签 ')+title
  item.append(b,x);return item
 }))
 $('pages').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
 $('prevpage').disabled=current.index===0
 $('nextpage').disabled=current.index===current.stack.length-1
 $('address').value=page<0?query:library+paths[page]
 const order=[6,7,0,1,2,3,4,5]
 $('tabs').replaceChildren(...order.map(i=>{
  const b=pageLink(i);b.setAttribute('aria-current',i===page?'page':'false');return b
 }))
 const [name,url,...steps]=topics[page]||[]
 $('official').hidden=!url
 $('official').href=url||'#'
 $('official').textContent=t('Read on NVIDIA ↗','打开 NVIDIA 原文 ↗')
 el.replaceChildren()
 if(page===6){
  text('small',t('GRACE BLACKWELL  /  GB10','GRACE BLACKWELL  /  GB10'))
  text('h1','DGX Spark')
  text('p',t('Explore the hardware on your desk, connect your nodes and plan your first inference run.','从桌上的设备开始，认识硬件、连接节点，再规划第一次推理。'))
  const photo=document.createElement('img');photo.src='/spark.jpg';photo.alt='DGX Spark Lab';el.append(photo)
  text('h2',t('Your workspace','当前工作台'))
  text('p',count+' × DGX Spark　·　'+names[mode]+'　·　'+count*128+' GB')
  for(const id of [4,5,7,0,1,2,3])el.append(pageLink(id))
 }else if(page===4||page===5)clusterPage(page)
 else if(page===-1){
  text('h2',t('Search results','搜索结果'))
  const matches=order.filter(i=>[paths[i],...topics[i],'DGX Spark',i===5?'GB10 128 GB GPU memory 内存 监控':''].join(' ').toLowerCase().includes(query.toLowerCase()))
  text('p',matches.length?t('Pages found · ','匹配页面 · ')+matches.length:t('No matches. Try QSFP, SSH or GB10.','没有匹配资料。试试 QSFP、SSH 或 GB10。'))
  for(const id of matches)el.append(pageLink(id))
 }else{
  text('small','DGX SPARK   /   '+paths[page].toUpperCase())
  text('h1',name)
  for(const s of steps)if(s.startsWith('$'))text('pre',s.slice(1));else text('p',s)
 }
 const next=order[(order.indexOf(page)+1)%order.length]
 $('more').replaceChildren(action(t('Next  ·  ','下一页  ·  ')+topics[next][0]+' →',()=>visit(next)))
 viewport.scrollTop=y
}
function openGuide(){
 topics=guideTopics()
 if(!win.open)win.showModal()
 if(!current){newTab(6);return}
 showPage()
}
$('newtab').onclick=()=>newTab()
$('prevpage').onclick=()=>go(-1)
$('nextpage').onclick=()=>go(1)
$('startpage').onclick=$('brand').onclick=()=>visit(6)
$('refresh').onclick=()=>{savePosition();topics=guideTopics();showPage()}
$('toolbar').onsubmit=e=>{
 e.preventDefault()
 const q=$('address').value.trim()
 const id=paths.indexOf(q.toLowerCase().replace(library,''))
 if(!q)visit(6);else if(id>=0)visit(id);else visit(-1,q)
 $('address').blur()
}
$('address').onfocus=e=>e.target.select()
$('maximize').onclick=()=>win.classList.toggle('wide')
$('mini').onclick=()=>{savePosition();win.close()}
$('close').onclick=()=>{tabs.length=0;current=null;win.close()}
win.oncancel=savePosition
win.onkeydown=e=>{
 if(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(e.key==='ArrowLeft'?-1:1)}
}

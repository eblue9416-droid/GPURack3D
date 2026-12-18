const packs=/*{{locales}}*/{};
let language='en'
const text=k=>packs[language].strings[k]??packs.en.strings[k]??k
const tr=k=>String(text(k)).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const labs=/*{{products}}*/[]
function art(n,c,big=false){
let color='#'+c,S='',l=(d,s,w=1)=>'<path d="'+d+'" fill="none" stroke="'+s+'" stroke-width="'+w+'"/>'
for(let i=-720;i<900;i+=42)for(let d of [-1,1])S+=l('M'+i+' 0l'+d*900+' 450','#89caff12')
function rack(x,y,w,h,k){
let a=w*.56,b=w*.25
S+='<g transform="translate('+x+' '+y+')"><path d="M0 0l'+a+' -'+b+' '+w+' '+b+' -'+a+' '+b+'Z" fill="#415160" stroke="#8299ae"/><g transform="skewY(14)"><rect width="'+w+'" height="'+h+'" fill="#060c13" stroke="#657686" stroke-width="3"/>'
for(let j=0;j<k;j++){
let t=h/k,z=j*t
S+='<g transform="translate(4 '+(z+2)+')"><rect width="'+(w-8)+'" height="'+(t-4)+'" fill="'+(j%5?'#263543':'#506070')+'"/>'
for(let u=9;u<w-24;u+=6)S+=l('M'+u+' 2v'+(t-8),'#070f18',3)
S+=l('M'+(w-21)+' 4h8',color,2)+l('M3 3h3',color,2)+'</g>'
}
if(k>2)for(let i=0;i<5;i++)S+=l('M'+(w-11)+' '+(20+i*19)+' Q'+(w+7+i*2)+' '+(29+i*20)+' '+(w-6+i*2)+' '+(h*.65)+' T'+(w-20)+' '+(h-15-i*8),i%2?'#4494ff':color,1.4)
S+='</g><g transform="translate('+w+' '+b+') skewY(-24)"><rect width="'+a+'" height="'+h+'" fill="#111e2a" stroke="#496070"/>'
for(let j=5;j<a-3;j+=4)S+=l('M'+j+' 5v'+(h-10),'#243848',1.5)
S+=l('M2 4v'+(h-8),color,2)+'</g></g>'
}
if(big){for(let i=0;i<4;i++)rack(312-i*64,62+i*30,104,240,14)
S+=l('M347 147h100l35 -34h65 M266 308h155l28 28h96',color)+ '<g fill="'+color+'" font-family="monospace" font-size="12"><text x="467" y="104">NVL8</text><text x="451" y="328">POD–01</text><circle cx="347" cy="147" r="4"/><circle cx="266" cy="308" r="4"/></g>'
}else if(n<0)rack(230,80,120,216,2);else if(n)for(let i=0;i<n;i++)rack(240+(n-1)*33-i*65,65+i*30,104,235,n===1?18:n===2?8:14)
else{rack(300,125,135,73,1);rack(118,175,135,73,1)}
return '<svg viewBox="0 0 600 450" width="100%" height="100%" aria-hidden="true">'+S+'</svg>'
}

const $=id=>document.getElementById(id)
const types=['type.all',...new Set(labs.map(a=>a.type))]
let chosen=0
for(const a of new Set(labs.map(a=>a.architecture)))$('arch').add(new Option(a,a))
function thumb(a){return '<div class="pic '+(a.route==='rubin'?'live':a.route==='spark'?'spark':'')+'" style="--glow:#'+a.color+'40">'+(a.route?'':art(a.illustration,a.color))+'<div class=status>'+(a.route?'<b>'+tr('status.live')+'</b>':''+tr('status.planned')+'')+'</div></div>'}
function show(){
const hits=labs.filter(a=>(!chosen||types[chosen]===a.type)&&(!$('arch').value||$('arch').value===a.architecture)&&(!$('ready').checked||a.route)&&Object.values(packs).flatMap(p=>[a.name,a.type,a.architecture,a.configuration].map(x=>p.strings[x]??x)).join(' ').toLowerCase().includes($('q').value.trim().toLowerCase()))
$('count').textContent=hits.length+' / '+labs.length
$('cards').innerHTML=hits.map(a=>'<button class=card onclick="openLab('+labs.indexOf(a)+')">'+thumb(a)+'<div class=desc><span>↗</span><strong>'+tr(a.name)+'</strong><p>'+tr(a.architecture)+' · '+tr(a.configuration)+'</p></div></button>').join('')||'<p>'+tr('empty')+' <button onclick="resetAll()">'+tr('reset')+'</button></p>'
}
function selectType(i){chosen=i;$('tabs').innerHTML=types.map((s,j)=>'<button aria-pressed="'+(i===j)+'" class="'+(i===j?'on':'')+'" onclick="selectType('+j+')">'+tr(s)+'</button>').join('');show()}
function resetAll(){$('q').value=$('arch').value='';$('ready').checked=false;selectType(0)}
function modal(html){$('detail').innerHTML=html;if(!$('info').open)$('info').showModal();$('info').scrollTop=0}
function openLab(i){const a=labs[i];if(a.route==='rubin')return guide(0)
if(a.route){location.href='/'+a.route;return}
modal('<small>'+tr(a.type)+'　/　'+tr(a.architecture)+'</small><h2>'+tr(a.name)+'</h2>'+thumb(a)+'<h3>'+tr('topic')+' · '+tr(a.configuration)+'</h3><p>'+tr(a.description)+'</p><p>'+tr('planned')+'</p><button class=primary onclick="guide(0)">'+tr('tryRubin')+'</button>')}
const stops=[
['aisle','aisle.title','aisle.body'],
['tray','tray.title','tray.body'],
['wall','wall.title','wall.body']]
function guide(i){let a=stops[i];modal('<small>POD–01　/　'+tr('tour.title')+'　0'+(i+1)+' ／ 03</small><h2>'+tr(a[1])+'</h2><img src="'+a[0]+'.jpg" alt="'+tr(a[1])+'"><div class=route>'+stops.map((b,j)=>'<button class="'+(i===j?'on':'')+'" onclick="guide('+j+')">'+(j+1)+' '+tr(b[1])+'</button>').join('')+'</div><p>'+tr(a[2])+'</p><a class=primary href="/rubin?tour='+tr(a[0])+'">'+tr('tour.start')+'</a> '+(i<2?'<button onclick="guide('+(i+1)+')">'+tr('tour.next')+'</button>':'<button onclick="info.close()">'+tr('tour.done')+'</button>'))}
$('q').oninput=$('arch').onchange=$('ready').onchange=show;

const trigger=$('languageButton'),list=$('languageList')
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),labels=[]
const staticKeys=new Map(Object.entries(packs.en.strings).map(([k,v])=>[v,k]))
while(walker.nextNode()){
 const n=walker.currentNode
 if(staticKeys.has(n.data))labels.push([n,staticKeys.get(n.data)])
}
function toggleLanguage(open,focus=false){
 list.hidden=!open
 trigger.setAttribute('aria-expanded',String(open))
 if(focus)(open?list.querySelector('[aria-pressed=true]'):trigger).focus({preventScroll:true})
}
function changeLang(code,save=true){
 language=Object.hasOwn(packs,code)?code:'en'
 const pack=packs[language]
 document.documentElement.lang=language
 document.documentElement.dir=pack.dir||'ltr'
 document.title=text('title')
 for(const [node,k] of labels)node.data=text(k)
 $('languageName').textContent=pack.name
 trigger.setAttribute('aria-label',text('language')+' · '+pack.name)
 list.setAttribute('aria-label',text('language'))
 for(const button of list.children)button.setAttribute('aria-pressed',String(button.lang===language))
 $('q').placeholder=text('example')
 $('q').setAttribute('aria-label',text('search'))
 $('arch').setAttribute('aria-label',text('architecture'))
 for(const opt of $('arch').options)if(opt.value)opt.textContent=text(opt.value)
 document.querySelector('.close').setAttribute('aria-label',text('close'))
 if(save)try{localStorage.setItem('gpu-lang',language)}catch{}
 selectType(chosen)
}
for(const [code,pack] of Object.entries(packs)){
 const btn=document.createElement('button')
 btn.lang=code;btn.textContent=pack.name;btn.dir='auto'
 btn.onclick=()=>{changeLang(code);toggleLanguage(false,true)}
 list.append(btn)
}
trigger.onclick=()=>toggleLanguage(list.hidden,true)
trigger.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();toggleLanguage(true,true)}}
list.onkeydown=e=>{
 const buttons=Array.from(list.children),i=buttons.indexOf(e.target),n=buttons.length
 const next={ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1}[e.key]
 if(Number.isInteger(next)){e.preventDefault();buttons[next].focus()}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!list.hidden)toggleLanguage(false,true)})
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{if(!trigger.parentElement.contains(e.target))toggleLanguage(false)})
function restoreLang(){let code='en';try{code=localStorage.getItem('gpu-lang')||'en'}catch{}changeLang(code==='zh'?'zh-CN':code,false)}
restoreLang()
window.addEventListener('pageshow',e=>{if(e.persisted)restoreLang()})
if(location.hash==='#guide')guide(0)

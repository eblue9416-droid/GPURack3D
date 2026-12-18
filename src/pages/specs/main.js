
(()=>{
const $=id=>document.getElementById(id),trigger=$('languageButton'),list=$('languageList')
const packs={en:{name:'English'},'zh-CN':{name:'简体中文'}}
function toggleLanguage(open,focus=false){
 list.hidden=!open
 trigger.setAttribute('aria-expanded',String(open))
 if(focus)(open?list.querySelector('[aria-pressed=true]'):trigger).focus({preventScroll:true})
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

function changeLang(code,save=true){
 const zh=code.startsWith('zh')
 code=zh?'zh-CN':'en'
 document.documentElement.lang=code
 $('languageName').textContent=packs[code].name
 trigger.setAttribute('aria-label',(zh?'语言':'Language')+' · '+packs[code].name)
 for(const btn of list.children)btn.setAttribute('aria-pressed',String(btn.lang===code))
 document.querySelectorAll('[data-cn]').forEach(n=>{n.dataset.en??=n.textContent;n.textContent=zh?n.dataset.cn:n.dataset.en})
 if(save)try{localStorage.setItem('gpu-lang',code)}catch{}
 window.dispatchEvent(new CustomEvent('ui-language',{detail:zh?'zh':'en'}))
}
function restore(){let c;try{c=localStorage.getItem('gpu-lang')}catch{}changeLang(c||'en',false)}
window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
window.addEventListener('room-language',e=>changeLang(e.detail))
restore()
})()

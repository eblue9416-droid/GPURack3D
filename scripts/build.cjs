// Add locales/<BCP-47>.json with a native name and translated strings, then run node scripts/build.cjs.
const fs=require('node:fs')
process.chdir(require('node:path').resolve(__dirname,'..'))
const packs={}
for(const file of fs.readdirSync('locales').filter(f=>f.endsWith('.json')).sort()){
 const code=file.slice(0,-5)
 const pack=JSON.parse(fs.readFileSync('locales/'+file,'utf8'))
 if(Intl.getCanonicalLocales(code)[0]!==code||!pack.name||!pack.strings||Object.values(pack.strings).some(v=>typeof v!=='string'))throw Error(file)
 packs[code]=pack
}
for(const [code,p] of Object.entries(packs)){
 const missing=Object.keys(packs.en.strings).filter(k=>!Object.hasOwn(p.strings,k))
 console.log(code,Object.keys(p.strings).length,'strings, English fallback:',missing.length)
}

const path=require('node:path')
const dest=path.resolve((require.main===module&&process.argv[2])||'dist')
const outputs=new Set()
function emit(file,content){
 if(!/^(textures\/)?[a-z0-9_-]+\.(jpg|html|txt|xml)$/.test(file)||outputs.has(file))throw Error('Invalid or duplicate output '+file)
 outputs.add(file)
 fs.mkdirSync(path.dirname(path.join(dest,file)),{recursive:true})
 fs.writeFileSync(path.join(dest,file),content)
}
const products=[]
for(const vendor of fs.readdirSync('products')){
 if(vendor.startsWith('.'))continue
 for(const model of fs.readdirSync('products/'+vendor)){
  if(model.startsWith('.'))continue
  const dir='products/'+vendor+'/'+model
  const data=JSON.parse(fs.readFileSync(dir+'/product.json','utf8'))
  if(!['planned','available'].includes(data.status)||!data.name||!Number.isInteger(data.order))throw Error(dir)
  products.push({...data,dir})
 }
}
products.sort((a,b)=>a.order-b.order)
const catalog=products.map(({dir,images,textures,...product})=>product)
const encode=value=>JSON.stringify(value).replaceAll('<','\\u003c')
function page(name,dir){
 const html=fs.readFileSync(dir+'/index.html','utf8')
 const result=html.replace(/\{\{inline:((?:shared\/models\/)?[a-z]+\.(?:m?js|css))\}\}/g,(_,file)=>
  fs.readFileSync((file.startsWith('shared/')?'src':dir)+'/'+file,'utf8')
    .replace('/*{{locales}}*/{}',()=>encode(packs))
    .replace('/*{{products}}*/[]',()=>encode(catalog)))
 if(result.includes('{{inline:'))throw Error('Missing asset in '+dir)
 emit(name+'.html',result)
}
page('index','src/pages/home')
for(const name of ['about','contact','privacy','changelog','specs'])page(name,'src/pages/'+name)
for(const name of ['calculator','vram'])page(name,'src/tools/'+name)
for(const p of products){
 if(p.status==='planned')continue
 if(!/^[a-z0-9-]+$/.test(p.route||''))throw Error('Missing route in '+p.dir)
 page(p.route,p.dir)
 for(const folder of ['images','textures']){
  for(const file of p[folder]||[]){
   if(!/^[a-z0-9_-]+\.jpg$/.test(file))throw Error(file)
   emit((folder==='textures'?'textures/':'')+file,fs.readFileSync(p.dir+'/'+folder+'/'+file))
  }
 }
}
for(const file of ['sitemap.xml','llms.txt','robots.txt'])emit(file,fs.readFileSync('public/'+file))
emit('og-preview.jpg',fs.readFileSync('assets/images/og-preview.jpg'))
console.log(products.length,'products,',outputs.size,'published files')
module.exports={dest,outputs}

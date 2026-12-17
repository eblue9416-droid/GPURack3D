// Add locales/<BCP-47>.json with a native name and translated strings, then run node build-locales.cjs.
const fs=require('node:fs')
process.chdir(__dirname)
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
const html=fs.readFileSync('index.html','utf8')
const data=JSON.stringify(packs).replaceAll('<','\\u003c')
const updated=html.replace(/\/\* locales:start \*\/[\s\S]*?\/\* locales:end \*\//,()=> '/* locales:start */const packs='+data+';/* locales:end */')
if(!updated.includes('const packs='))throw Error('Missing locale block')
if(updated!==html)fs.writeFileSync('index.html',updated)

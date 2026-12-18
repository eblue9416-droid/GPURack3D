const fs=require('node:fs'),crypto=require('node:crypto')
process.chdir(require('node:path').resolve(__dirname,'..'))
const log=fs.readFileSync('src/pages/changelog/index.html','utf8')
const entry=log.match(/<article class="release" data-version="([0-9]+\.[0-9]+\.[0-9]+)">[\s\S]*?<\/article>/)
if(!entry||!entry[0].includes('<li')||!entry[0].match(/\d{4}-\d\d-\d\d/))throw Error('请先添加更新日志条目')
const draft=log.match(/<article class="release" data-version="Unreleased">[\s\S]*?<\/article>/)
if(draft){
 if(!draft[0].includes('<li')||draft.index>entry.index)throw Error('Keep the Unreleased notes above numbered releases.')
 if(!['check','record'].includes(process.argv[2]))throw Error('Unreleased changes must be finalized before deployment.')
 console.log('Changelog OK: Unreleased. No version recorded.')
 process.exit(0)
}
const sha=s=>crypto.createHash('sha256').update(s).digest('hex')
const files=['README.md','AGENTS.md','.gitignore']
function collect(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(entry.name.startsWith('.'))continue
  const file=dir+'/'+entry.name
  if(entry.isDirectory())collect(file)
  else if(entry.isFile())files.push(file)
 }
}
for(const dir of ['src','public','products','assets','locales','scripts','.githooks'])collect(dir)
const digest=sha(files.sort().map(f=>f+' '+sha(fs.readFileSync(f))).join('\n'))
const name='releases/revisions.json',history=fs.existsSync(name)?JSON.parse(fs.readFileSync(name)):[],last=history.at(-1)
if(last?.digest===digest){console.log('Changelog OK',last.version);process.exit(0)}
if(process.argv[2]!=='record'||history.some(r=>r.version===entry[1])||history.some(r=>!log.includes('data-version="'+r.version+'"')))throw Error('修订内容已变化，请先新增 changelog 条目并执行 node scripts/revision.cjs record')
history.push({version:entry[1],digest})
fs.writeFileSync(name,JSON.stringify(history,null,2)+'\n')

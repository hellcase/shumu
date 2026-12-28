import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import data from './shelf.mjs'
const root=fileURLToPath(new URL('.',import.meta.url))
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const base='https://hellcase.github.io/shumu/'
const files=['index.html','compare.html',...data.map(g=>g.slug+'.html')]
const html=files.map(read)
const records=data.flatMap(g=>g.books)
const tags=(s,regexp)=>Array.from(s.matchAll(regexp),m=>m[1])
test('公开书目的字段齐全，号码、计数和目标不重复',()=>{
  assert.equal(data.length,12)
  assert.equal(records.length,36)
  assert.equal(new Set(records.map(b=>b.name)).size,records.length)
  for(const g of data){
    assert.match(g.slug,/^[a-z]+$/)
    assert.ok(g.books[g.target])
    assert.match(g.directory,/^(tags|categories)\/[\p{Script=Han}]+$/u)
    assert.equal(g.points.length,2)
    for(const s of g.similar) assert.ok(s!==g.slug&&data.find(x=>x.slug===s))
    for(const b of g.books){
      assert.ok(b.name&&b.author)
      assert.ok(Number.isInteger(b.count)&&b.count>b.chap&&Number.isInteger(b.chap)&&b.chap>0)
      assert.equal(typeof b.done,'boolean')
    }
  }
})
test('重建相同且站点没有遗留的 HTML 文件',()=>{
  const outputs=[...files,'landscape.svg','seal.svg','sitemap.xml']
  const baseline=outputs.map(read)
  execFileSync(process.execPath,['build.mjs'],{cwd:root})
  outputs.forEach((name,i)=>assert.equal(read(name),baseline[i],name))
  assert.deepEqual(readdirSync(root).filter(x=>x.endsWith('.html')).sort(),[...files].sort())
})
test('站点地图覆盖全部规范 URL，域名和目录正确',()=>{
  const urls=tags(read('sitemap.xml'),/<loc>(.*?)<\/loc>/g)
  assert.deepEqual(urls.sort(),files.map(f=>base+(f==='index.html'?'':f)).sort())
  for(const re of [/<title>([^<]+)<\/title>/g,/<h1>(.*?)<\/h1>/g,/<meta name="description" content="(.+?)">/g,/<link rel="canonical" href="(.+?)">/g]){
    const vals=html.map(page=>{const t=tags(page,re);assert.equal(t.length,1);return t[0]})
    assert.equal(new Set(vals).size,files.length)
  }
  for(const [i,h] of html.entries()){
    const address=base+(i?files[i]:'')
    const meta=JSON.parse(tags(h,/<script type="application\/ld\+json">(.*?)<\/script>/g)[0])
    assert.equal(meta['@graph'][1].url,address)
    assert.ok(h.includes('rel="canonical" href="'+address+'"'))
    assert.ok(!/noindex|nofollow|http-equiv="refresh"/i.test(h))
  }
})
test('每个内部页面、资源和锚点都可以到达',()=>{
 for(const [i,h] of html.entries()){
   const ids=tags(h,/\sid="([^"]+)"/g)
   assert.equal(new Set(ids).size,ids.length)
   for(const path of tags(h,/\s(?:href|src)="([^"]+)"/g)){
    const u=new URL(path.replaceAll('&amp;','&'),base+files[i])
    if(u.origin!==new URL(base).origin){assert.equal(u.protocol,'https:');continue}
    assert.ok(u.pathname.startsWith('/shumu/'))
    const file=u.pathname.slice(7)||'index.html'
    const body=read(file)
    if(u.hash)assert.ok(body.includes('id="'+u.hash.slice(1)+'"'),path)
   }
 }
})
test('不运行脚本也能阅读书名、署名和章数',()=>{
 for(const g of data){
   const h=read(g.slug+'.html')
   assert.ok(html[0].includes('href="'+g.slug+'.html"'))
   assert.ok(h.includes(g.title))
   assert.equal(tags(h,/<tr id="([^"]+)"/g).length,g.books.length)
   for(const b of g.books){
     for(const word of [b.name,b.author,b.chap.toLocaleString('en-US'),b.count.toLocaleString('en-US')]) assert.ok(h.includes('>'+word+'<'),word)
   }
 }
})
test('主站来源是主动打开的专题页，标明访问限制且定位正确',()=>{
 for(const [i,h] of html.entries()){
   const links=tags(h,/<a [^>]*href="(https:\/\/www\.v2dao\.com\/[^"]+)"/g)
   assert.equal(links.length,i===1?0:1)
   if(i===1)continue
   assert.ok(h.includes('含成人内容，仅限 18 岁以上访问'))
   assert.ok(h.includes('referrerpolicy="origin" rel="noopener" target="_blank"'))
   if(i===0){assert.equal(links[0],'https://www.v2dao.com/novels');continue}
   const g=data[i-2]
   assert.equal(decodeURIComponent(links[0]),'https://www.v2dao.com/novels/'+g.directory+'#:~:text='+g.books[g.target].name)
 }
})
test('对照工具和静态表格使用相同记录，默认引用有效',()=>{
 const values=JSON.parse(tags(html[1],/<script type="application\/json" id="entries">(.*)<\/script>/g)[0])
 assert.equal(values.length,records.length)
 assert.equal(new Set(values.map(v=>v.id)).size,records.length)
 for(const v of values){
   assert.ok(read(v.slug+'.html').includes('id="'+v.id+'"'))
   assert.equal(records.find(x=>x.name===v.name).chap,v.chap)
 }
 for(const h of html.slice(2)){
   const [a,b]=h.match(/compare\.html\?a=([a-z0-9-]+)&amp;b=([a-z0-9-]+)/).slice(1)
   assert.ok(a!==b&&[a,b].every(k=>values.some(x=>x.id===k)))
 }
})
test('关键案例的书目差值与别名符合说明',()=>{
 const get=g=>data.find(x=>x.slug===g)
 assert.equal(get('qiongming').books[1].count-get('qiongming').books[0].count,13290)
 assert.equal(get('nvxia').books[1].count-get('nvxia').books[0].count,1)
 assert.equal(get('xiuxing').books[0].chap-get('xiuxing').books[1].chap,38)
 assert.ok(get('kongbuwu').words.includes('我有一座冒险屋'))
})
test('浏览器脚本语法与隐私约束',()=>{
 execFileSync(process.execPath,['--check','app.js'],{cwd:root})
 assert.doesNotMatch(read('app.js'),/innerHTML|document\.write|fetch\(|sendBeacon|eval\(/)
 for(const page of html)assert.doesNotMatch(page,/<(?:img|script|iframe) [^>]*src="https?:/)
})

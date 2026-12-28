import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import {runInNewContext} from 'node:vm'

const base='https://hellcase.github.io/shumu/'
const dir=resolve(process.env.SHUMU_OUTPUT||'site')
const read=name=>readFileSync(resolve(dir,name),'utf8')
const match=(s,re)=>[...s.matchAll(re)].map(m=>m[1])
const attr=s=>s.replaceAll('&amp;','&')
const {records}=JSON.parse(readFileSync('catalog.json','utf8'))
const files=readdirSync(dir,{recursive:true}).filter(x=>statSync(resolve(dir,x)).isFile()).sort()
const pages=files.filter(p=>p.endsWith('.html'))
const lists=pages.filter(p=>p.startsWith('library')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
const fileOf=id=>'book/'+id+'.html'
const books=records.map(b=>fileOf(b[0]))
const esc=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const isBook=s=>s.startsWith('book/')

test('the deployed tree only contains reader-facing assets and one URL per record',()=>{
  assert.equal(new Set(books).size,records.length)
  assert.deepEqual(pages.filter(isBook),[...books].sort())
  assert.equal(pages.length,14+lists.length+books.length)
  assert.deepEqual(files.filter(p=>!pages.includes(p)),['app.js','books.js','landscape.svg','library.css','library.js','seal.svg','sitemap.xml','style.css'])
  const urls=match(read('sitemap.xml'),/<loc>([^<]+)<\/loc>/g)
  assert.deepEqual(urls.sort(),pages.map(p=>base+(p==='index.html'?'':p)).sort())
  assert.ok(urls.length<50000&&Buffer.byteLength(read('sitemap.xml'))<50000000)
  assert.ok(files.reduce((n,p)=>n+statSync(resolve(dir,p)).size,0)<950000000)
})
test('pages have unique titles and valid metadata, internal links and anchors',()=>{
  const titles=new Set(),available=new Set(files),anchors=new Map()
  const paths=[]
  for(const path of pages){
    const h=read(path)
    const url=base+(path==='index.html'?'':path)
    assert.deepEqual(match(h,/<link rel="canonical" href="([^"]+)"/g),[url],path)
    assert.equal(match(h,/<h1>([^<]*(?:<span>[^<]*<\/span>)?)<\/h1>/g).length,1,path)
    const t=match(h,/<title>([^<]+)<\/title>/g)
    assert.ok(t.length===1&&!titles.has(t[0]),path)
    titles.add(t[0])
    const schema=JSON.parse(match(h,/<script type="application\/ld\+json">(.*?)<\/script>/g)[0])
    assert.equal(schema.url||schema['@graph'][1].url,url)
    assert.doesNotMatch(h,/http-equiv="refresh"|content="noindex|<iframe|<script[^>]*src="https?:/i)
    const ids=match(h,/\sid="([^"]+)"/g)
    assert.equal(new Set(ids).size,ids.length,path)
    anchors.set(path,new Set(ids))
    for(const ref of match(h,/\s(?:href|src)="([^"]+)"/g)){
      if(ref.startsWith('https://www.v2dao.com/'))continue
      const u=new URL(attr(ref),url)
      if(u.origin!==new URL(base).origin){
        assert.equal(u.protocol,'https:')
        assert.ok(!isBook(path)&&!lists.includes(path))
        continue
      }
      assert.ok(u.pathname.startsWith('/shumu/'))
      const p=u.pathname.slice(7)||'index.html'
      assert.ok(available.has(p),path+' => '+p)
      if(u.hash)paths.push([p,u.hash.slice(1)])
    }
  }
  for(const [path,hash] of paths) assert.ok(anchors.get(path)?.has(hash),path+'#'+hash)
})
test('all static library pages lead to the matching book and keep a direct reading option',()=>{
  const found=[]
  for(const file of lists){
    const h=read(file)
    found.push(...match(h,/<a href="(book\/[^"]+)" class="record">/g))
    assert.ok(h.includes('id="audience"')&&h.includes('18 岁')&&h.includes('登录'))
    const ids=match(h,/<a href="book\/([^"]+)\.html" class="record">/g)
    const expected=ids.filter(id=>records.find(b=>b[0]===id)[7])
    assert.deepEqual(match(h,/<a class="quick-read" href="https:\/\/www.v2dao.com\/contents\/([^"]+)\/reader"/g),expected)
  }
  assert.deepEqual(found.sort(),[...books].sort())
  assert.match(read('index.html'),/id="discovery"/)
  assert.ok(read('index.html').includes('href="library.html"'))
  assert.ok(read('index.html').includes('id="audience"'))
})
test('every book maps to the canonical detail, exact reader and verified chapter set, including gaps',()=>{
  let total=0
  for(const [id,title,author,,words,,,count,spans,old] of records){
    const h=read(fileOf(id))
    const target='https://www.v2dao.com/contents/'+id
    assert.ok(h.includes('<h1>'+esc(title)+'</h1>')&&h.includes(esc(author))&&h.includes(words.toLocaleString('en-US')))
    assert.ok(h.includes('id="audience"')&&h.includes('18 岁')&&h.includes('登录'))
    assert.ok(h.includes('class="outline details-link" href="'+target+'"'))
    assert.ok(h.includes('href="'+target+'#chapter-list-heading"'))
    assert.equal(h.includes('class="solid start" href="'+target+'/reader"'),count>0)
    const actual=[]
    for(const [,n,url,label] of h.matchAll(/<a data-n="(\d+)" href="([^"]+)" target="_blank" rel="noopener nofollow" referrerpolicy="origin">第 (\d+) 章<\/a>/g)){
      assert.equal(label,n)
      assert.equal(attr(url),target+'/reader?start='+n+'&index='+n)
      actual.push(Number(n))
    }
    assert.equal(actual.length,count,id)
    assert.equal(new Set(actual).size,count)
    const ranges=[]
    for(const n of actual){
      const prev=ranges.at(-1)
      if(prev&&prev.at(-1)+1===n)prev[1]=n
      else ranges.push([n])
    }
    assert.equal(ranges.map(r=>r.join('-')).join(','),spans)
    if(count) assert.ok(h.includes('class="last" href="'+target+'/reader?start='+actual.at(-1)+'&amp;index='+actual.at(-1)+'"'))
    const urls=match(h,/<a [^>]*href="(https:\/\/[^"]+)"/g)
    assert.ok(urls.every(u=>u===target||u===target+'#chapter-list-heading'||u.startsWith(target+'/reader')))
    assert.equal(urls.length,count?count+4:2)
    if(old){
      const group=read(old.split('-')[0]+'.html')
      const row=group.split('<tr id="'+old+'">')[1].split('</tr>')[0]
      assert.ok(row.includes(esc(title))&&row.includes('href="'+fileOf(id)+'"'))
    }
    total+=actual.length
  }
  assert.ok(read('index.html').includes(total.toLocaleString('en-US')+' 章'))
})
test('search uses the public metadata only and the client does not request remote data',()=>{
  const ctx={window:{}}
  runInNewContext(read('books.js'),ctx,{timeout:3000})
  assert.equal(JSON.stringify(ctx.window.shumuBooks),JSON.stringify(records.map(b=>b.slice(0,8))))
  execFileSync(process.execPath,['--check','library.js'])
  assert.doesNotMatch(read('library.js'),/innerHTML|document\.write|fetch\(|sendBeacon|eval\(/)
  assert.match(read('library.js'),/new Map\(Array\.from/)
})
test('the comparison tool covers every book and preserves old references',()=>{
  const options=JSON.parse(match(read('compare.html'),/<script type="application\/json" id="entries">(.*?)<\/script>/g)[0])
  assert.equal(new Set(options.map(x=>x.id)).size,options.length)
  assert.equal(options.filter(x=>x.book).length,records.length)
  const keyed=new Map(options.map(x=>[x.id,x]))
  for(const [id,title,author,,words,,,count,,old] of records){
    const key=old||'volume-'+id
    const x=keyed.get(key)
    assert.ok(x?.book===id&&x.name===title&&x.count===words&&x.chap===count)
    assert.ok(read(fileOf(id)).includes('href="../compare.html?a='+key+'"'))
  }
})

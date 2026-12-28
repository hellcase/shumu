import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import groups from './shelf.mjs'
import {cover} from './art.mjs'

const base='https://hellcase.github.io/shumu/'
const site=resolve(process.env.SHUMU_OUTPUT||'site')
const read=f=>readFileSync(f,'utf8')
const write=(file,s)=>writeFileSync(resolve(site,file),s.trim()+'\n')
const fmt=n=>n.toLocaleString('en-US')
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const json=o=>JSON.stringify(o).replaceAll('<','\\u003c')
const {asOf,records}=JSON.parse(read('catalog.json'))
const names=new Set(), ids=new Set()
const themes=groups.flatMap(g=>g.books.map((b,i)=>({id:g.slug+'-'+(i+1),title:b.name,words:b.count})))
const sections=new Map()
const valid=n=>Number.isSafeInteger(n)&&n>0
function expand(s,total) {
  if(!s&&total===0) return []
  if(!valid(total)||total>50000||!/^\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*$/.test(s)) throw Error('Bad index')
  const list=[]
  for(const span of s.split(',')){
    const [a,b=a]=span.split('-').map(Number)
    if(!valid(a)||!valid(b)||a<=(list.at(-1)||0)||b<a||b-a+1>total-list.length) throw Error('Invalid chapter range')
    for(let n=a;n<=b;n++) list.push(n)
  }
  if(list.length!==total) throw Error('Index length')
  return list
}
if(!/^\d{4}-\d{2}-\d{2}$/.test(asOf)||!records.length)throw Error('Bad snapshot')
const books=records.map(([id,title,author,kind,words,done,updated,count,range,old])=>{
  if(!/^[A-Za-z0-9_-]{2,100}$/.test(id)||ids.has(id.toLowerCase())||!title.trim()||!author.trim()
    ||!/^\p{Script=Han}{2,4}$/u.test(kind)||!valid(words)||typeof done!=='boolean'
    ||!/^\d{4}-\d{2}-\d{2}$/.test(updated)||updated>asOf) throw Error('Check book metadata')
  ids.add(id.toLowerCase())
  if(old){
    if(!themes.some(t=>t.id===old&&t.title===title&&t.words===words)||sections.has(old)) throw Error('Check existing edition')
    sections.set(old,id)
  }
  const chapters=expand(range,count)
  const url='https://www.v2dao.com/contents/'+id
  const key=title+' · '+author
  const label=names.has(key)?key+' · '+fmt(words)+' 字 · '+id.slice(-6):key
  names.add(key)
  return {id,title,author,kind,words,done,updated,count,chapters,url,old,label}
})
const pages=[],size=40
const lib=n=>n===1?'library.html':'library-'+n+'.html'
const route=b=>'book/'+b.id+'.html'
const state=b=>b.done?'已完结':'未标完结'
const types=[...new Set(books.map(b=>b.kind))]
const chapterTotal=books.reduce((a,b)=>a+b.count,0)
const stats=fmt(books.length)+' 本 · '+fmt(chapterTotal)+' 章'
const privacy='V2DAO 是我们的主站，含成人内容，仅限 18 岁以上访问。阅读需登录，部分章节需要 VIP。'
const external=(url,txt,cls='')=>'<a class="'+cls+'" href="'+esc(url)+'" target="_blank" referrerpolicy="origin" rel="noopener'+(url.includes('/reader')?' nofollow':'')+'" aria-describedby="audience">'+txt+' ↗</a>'
function page(path,title,desc,body,schema,listing=false){
  const url=base+path, p=listing?'':'../'
  const graph={'@context':'https://schema.org','@type':listing?'CollectionPage':'WebPage',url,name:title,description:desc,
    inLanguage:'zh-CN',isPartOf:{'@type':'WebSite',name:'书目笺',url:base},mainEntity:schema,
    breadcrumb:{'@type':'BreadcrumbList',itemListElement:[['书目笺',base],...(listing?[]:[['小说书库',base+lib(1)]]),[title,url]].map(([name,item],i)=>({'@type':'ListItem',name,item,position:i+1}))}}
  pages.push(url)
  write(path,`<!doctype html>
<html lang="zh-Hans" id="top"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}｜书目笺</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#f7f4eb">
<meta name="referrer" content="origin">
<meta property="og:site_name" content="书目笺"><meta property="og:type" content="${listing?'website':'book'}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<link rel="icon" href="${p}seal.svg" type="image/svg+xml">
<link rel="stylesheet" href="${p}style.css"><link rel="stylesheet" href="${p}library.css">
<script type="application/ld+json">${json(graph)}</script>
${listing?'<script src="books.js" defer></script>':''}
<script src="${p}library.js" defer></script>
</head><body class="${listing?'library':'volume'}">
<a class="skip" href="#main">跳到正文</a>
<header><div class="wrap">
<a class="brand" href="${p||'./'}"><img width="38" height="38" src="${p}seal.svg" alt="">书目笺</a>
<nav aria-label="主导航"><a href="${p}library.html" ${listing?'aria-current="page"':''}>小说书库</a><a href="${p||'./'}#shelf">书名辨析</a><a href="${p}compare.html">书目对照</a><a href="${p||'./'}#note">收录说明</a></nav>
<a class="kept requires" href="${p}library.html?saved=1">我的书架 <b id="kept-num">0</b></a></div></header>
<main id="main" class="wrap">${body}</main>
<footer><div class="wrap"><span>书目笺　·　目录核对于 <time datetime="${asOf}">${asOf}</time></span><a href="${p}library.html">小说书库</a><a href="#top">回到顶部 ↑</a></div></footer>
</body></html>`)
}
if(existsSync(site)) throw Error('Build into an empty workspace without site/')
mkdirSync(resolve(site,'book'),{recursive:true})
for(const file of ['seal.svg','landscape.svg','style.css','app.js','library.css','library.js']) copyFileSync(file,resolve(site,file))
const packed=records.map(([id,t,a,k,w,d,u,n])=>[id,t,a,k,w,d,u,n])
write('books.js','"use strict";\nwindow.shumuBooks='+json(packed)+';')

// Keep all historic anchors, comparison URLs and saved topic keys intact.
for(const file of ['index.html','compare.html',...groups.map(g=>g.slug+'.html')]){
  const home=file==='index.html'
  pages.push(base+(home?'':file))
  let html=read(file)
    .replace('</head>','<link rel="stylesheet" href="library.css">\n'+(home?'<script src="books.js" defer></script><script src="library.js" defer></script>\n':'')+'</head>')
    .replace('<nav aria-label="主导航">','<nav aria-label="主导航"><a href="library.html">小说书库</a>')
    .replace('>书名索引</a>','>书名辨析</a>')
    .replace('我的收藏<b','专题收藏<b')
  if(home){
    html=html.replace('小说检索手册','书目笺 · '+fmt(books.length)+' 本小说')
      .replace('小说书名与<span>版本索引</span>','小说检索与<span>章节目录</span>')
      .replace('凭书名、作者或篇名，找回你记得的那一本。','搜书名或作者，挑选章节，也能核对同名版本。')
      .replaceAll('小说书名、作者与版本查询，琼明神女录、斗破苍穹等书目索引','小说书名、作者与章节目录查询，附同名版本辨析')
      .replaceAll('按书名、作者、别名和人物线索检索小说。','按书名、作者查找 '+fmt(books.length)+' 本小说的章节目录与阅读入口。')
      .replace('我们从 V2DAO 的小说书目中选了','小说书库按公开目录核对，列出适合公开展示的书目与章号。部分条目因内容或权限限制未收录。点击详情或章节会前往主站，登录和阅读权限以主站为准。另选了')
      .replace('<div class="sectionbar">',`<div id="discovery" class="discover"><a class="all-books" href="library.html"><span>浏览小说书库</span><small>${stats}</small><strong>→</strong></a><a class="requires shelf-link" href="library.html?saved=1">我的书架</a></div>
<div id="matches" hidden><div class="sectionbar"><h2>书库结果</h2><span id="match-num" role="status"></span><a id="more" href="library.html">显示全部 →</a></div><p class="notice">「阅读」会打开我们的主站 V2DAO。仅限 18 岁以上，需登录，部分章节需要 VIP。</p><div class="book-list" id="hits"></div></div>
<div class="sectionbar">`)
      .replace('>书名索引</h2>','>书名辨析</h2>')
  }else if(file==='compare.html'){
    const block=/<script type="application\/json" id="entries">(.*?)<\/script>/
    const original=JSON.parse(html.match(block)[1])
    for(const x of original){
      if(sections.has(x.id))x.book=sections.get(x.id)
    }
    const entries=original.concat(books.filter(b=>!b.old).map(b=>({
      id:'volume-'+b.id,book:b.id,name:b.title,author:b.author,count:b.words,chap:b.count,done:b.done
    })))
    html=html.replace(block,()=>'<script type="application/json" id="entries">'+json(entries)+'</script>')
      .replace('从 36 条记录中选择','书库与辨析 · '+fmt(entries.length)+' 条记录')
      .replace('可对比琼明神女录','可在书库中按作者或书名选书，也可对比琼明神女录')
  }else{
    html=html.replace(/<tr id="([a-z]+-\d+)"><th scope="row">([^<]+)<\/th>/g,(full,key,title)=>{
      const id=sections.get(key)
      return full.slice(0,-5)+(id?'<a class="edition" href="book/'+id+'.html">选章与阅读 →</a>':'<small class="unlisted">仅供版本辨析</small>')+'</th>'
    })
  }
  write(file,html)
}

const numPages=Math.ceil(books.length/size)
function listingRow(b) {
  return `<div class="entry"><a href="${route(b)}" class="record"><strong>${esc(b.title)}</strong><span>${esc(b.author)} · ${b.kind}</span><small>${fmt(b.count)} 章　${fmt(b.words)} 字　${state(b)}</small></a>
  <div class="pick"><a class="choose" href="${route(b)}#chapters">选章 →</a>${b.count?external(b.url+'/reader','阅读','quick-read'):''}</div></div>`
}
for(let n=1;n<=numPages;n++){
  const offset=(n-1)*size, batch=books.slice(offset,offset+size)
  const title='小说书库 · 第 '+n+' 页'
  const body=`<div class="lib-intro"><div class="overline"><i></i>目录速查 · ${stats}</div>
  <h1>小说书库</h1><p>按书名和署名检索，打开书页即可查看章号、阅读时长及主站入口。</p></div>
  <form id="find" class="requires" role="search" action="library.html">
   <label class="query">搜索书库<input id="term" name="q" type="search" maxlength="80" placeholder="输入书名或作者…" autocomplete="off"></label>
   <label>类型<select name="kind"><option value="">全部类型</option>${types.map(t=>'<option>'+t+'</option>').join('')}</select></label>
   <label>状态<select name="status"><option value="">全部状态</option><option value="done">已完结</option><option value="other">未标完结</option></select></label>
   <label>排序<select name="sort"><option value="">最近更新</option><option value="short">字数从少到多</option><option value="long">字数从多到少</option><option value="count">章节从多到少</option></select></label>
   <button class="solid">查找</button>
  </form>
  <div id="results" data-page="${n}" data-size="${size}">
   <div class="sectionbar"><h2 id="scope">全部书目</h2><span id="number" role="status">${fmt(books.length)} 本</span><button id="clear" class="requires">清空筛选</button></div>
   <p class="notice" id="audience">${privacy}</p>\n   <div class="book-list" id="list">${batch.map(listingRow).join('\n')}</div>
   <div class="pager" aria-label="书库翻页" id="turn">${n>1?'<a href="'+lib(n-1)+'" rel="prev">← 上一页</a>':''}
   <span>第 ${n} / ${numPages} 页</span>${n<numPages?'<a href="'+lib(n+1)+'" rel="next">下一页 →</a>':''}</div>
   <details class="all-pages"><summary>按页浏览全部书目</summary><div>${Array.from({length:numPages},(_,i)=>'<a href="'+lib(i+1)+'">'+(i+1)+'</a>').join('')}</div></details>
   <p class="small">目录核对于 ${asOf}。书架仅在当前浏览器保存。阅读时长按书目字数估算。</p>
  </div>`
  page(lib(n),title,'按作者、书名、字数与完结状态找小说。本页第 '+(offset+1)+' 至 '+(offset+batch.length)+' 本，含《'+batch[0].title+'》等作品的分章目录。',body,
    {'@type':'ItemList',numberOfItems:batch.length,itemListElement:batch.map((b,i)=>({'@type':'ListItem',position:i+1,name:b.title,url:base+route(b)}))},true)
}

function toc(b) {
  let html=''
  for(let i=0;i<b.count;i+=50){
    const batch=b.chapters.slice(i,i+50)
    const links=batch.map(n=>'<a data-n="'+n+'" href="'+b.url+'/reader?start='+n+'&amp;index='+n+'" target="_blank" rel="noopener nofollow" referrerpolicy="origin">第 '+n+' 章</a>').join('')
    html+='<details'+(i===0?' open':'')+'><summary>第 '+batch[0]+(batch.length>1?' – '+batch.at(-1):'')+' 章 <small>'+batch.length+' 章</small></summary><div class="grid-chapters">'+links+'</div></details>\n'
  }
  return html
}
function related(b) {
  const same=books.filter(other=>other!==b&&other.title===b.title)
  const author=books.filter(other=>other!==b&&other.author===b.author&&other.title!==b.title&&!/未知|匿名|不详|佚名|无名氏|不明/.test(b.author))
  const links=(label,list)=>list.length?'<section class="see"><h2>'+label+'</h2>'+list.slice(0,5).map(x=>'<a href="'+x.id+'.html">'+esc(x.title)+' <small>'+esc(x.author)+' · '+fmt(x.count)+' 章 · '+fmt(x.words)+' 字</small></a>').join('')+'</section>':''
  const near=books.filter(other=>other!==b&&other.kind===b.kind&&other.author!==b.author&&other.title!==b.title)
    .sort((a,c)=>Math.abs(a.words-b.words)-Math.abs(c.words-b.words)).slice(0,3)
  return links('同名书目',same)+links('同一署名',author)+(b.kind==='其他'?'':links('篇幅相近的'+b.kind+'小说',near))
}
for(const [i,b] of books.entries()){
  const h=esc(b.title), a=esc(b.author)
  const statsLine=state(b)+' · '+fmt(b.count)+' 章 · '+fmt(b.words)+' 字'
  const intro='《'+b.title+'》'+b.author+'，'+statsLine+'。'+(b.count?'按目录章号选读，查看每章平均字数、阅读时长和主站详情。':'暂未列出公开章节，可查主站详情。')
  const gap=b.count&&b.count!==b.chapters.at(-1)
  const avg=b.count?fmt(Math.round(b.words/b.count)):'—'
  const mins=Math.ceil(b.words/500)
  const outline=b.old?'<a class="cross" href="../'+b.old.split('-')[0]+'.html#'+b.old+'">回到同名版本辨析 →</a>':''
  const end=b.chapters.at(-1)
  const body=`<article id="book" data-key="${b.id}">
    <div class="crumbs"><a href="../library.html">小说书库</a> ／ <a href="../library.html?kind=${encodeURIComponent(b.kind)}">${b.kind}</a> ／ ${h}</div>
    <div class="jacket">${cover({title:esc([...b.title].slice(0,6).join(''))},i%12)}
      <div class="bio"><div class="overline"><i></i>${b.kind} · ${state(b)}</div>
      <h1>${h}</h1><p><a href="../library.html?q=${encodeURIComponent(b.author)}">${a}</a>　·　目录更新 ${b.updated}</p>
      <div class="facts"><span><b>${fmt(b.count)}</b> 章</span><span><b>${fmt(b.words)}</b> 字</span><span>章均 <b>${avg}</b> 字</span></div>
      <div class="open-book">${b.count?external(b.url+'/reader','开始阅读','solid start'):''}${external(b.url,'主站详情','outline details-link')}${b.count?'<a class="outline" href="#chapters">选章节 ↓</a>':''}
      <button id="star" type="button" class="requires" aria-pressed="false">＋ 加入书架</button></div>
      <p id="audience">${privacy}</p>
      <p id="feedback" class="small" role="status"></p></div>
    </div>
    <div class="inside"><div id="chapters">
      <div class="heading"><h2>章节目录</h2>${external(b.url+'#chapter-list-heading','主站章名')}</div>
      ${b.count?`<div class="jump"><form class="requires" id="go"><label for="ch">跳至第</label><input type="text" inputmode="numeric" pattern="[0-9]+" id="ch" maxlength="10" placeholder="${b.chapters[0]}" required>章<button class="solid">阅读 ↗</button></form>
        ${external(b.url+'/reader?start='+end+'&index='+end,'末章 · 第 '+end+' 章','last')}</div>
        <p role="status" id="error"></p>
        <p class="hint">点章号到主站阅读，登录与 VIP 权限以主站为准。${gap?'本书章号不连续，仅列出目录中实际存在的章节。':''}本站不存放正文。</p>
        <div class="requires memo"><label><input type="checkbox" id="remember"> 在此设备记住点开的章号</label><span id="resume"></span></div>
        <div id="toc">${toc(b)}</div>`:'<p>核对时暂无可列出的章节，最新状态请查看主站详情。</p>'}
      </div>
      <div class="companion">
        <section class="estimate" data-words="${b.words}"><h2>读完需要多久</h2>
         <p id="duration">${mins>=60?Math.floor(mins/60)+' 小时 ':''}${mins%60} 分钟</p>
         <label class="requires">阅读速度<select id="speed">${[300,500,800,1000].map(s=>'<option value="'+s+'"'+(s===500?' selected':'')+'>每分钟 '+s+' 字</option>').join('')}</select></label>
         <small>按全书字数估算，不含休息时间。</small></section>
        <a class="cross" href="../compare.html?a=${b.old||'volume-'+b.id}">和另一本书对照 →</a>${outline}${related(b)}
      </div>
    </div>
  </article>`
  page(route(b),b.label+'｜章节目录与阅读入口',intro,body,{'@type':'Book',name:b.title,inLanguage:'zh-CN',
    ...(/未知|佚名|不详|匿名/.test(b.author)?{}:{author:b.author.split('、').map(name=>({'@type':'Person',name}))}),url:base+route(b),
    ...(b.kind==='其他'?{}:{genre:b.kind}),mainEntityOfPage:base+route(b)})
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(url=>'  <url><loc>'+url+'</loc></url>').join('\n')+'\n</urlset>')
console.log(stats+' · '+pages.length+' URLs')

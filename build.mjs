import {writeFileSync} from 'node:fs'
import groups,{date} from './shelf.mjs'
import {scene,cover} from './art.mjs'
const base='https://hellcase.github.io/shumu/'
const brand='书目笺'
const total=groups.reduce((n,g)=>n+g.books.length,0)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const json=o=>JSON.stringify(o).replaceAll('<','\\u003c')
const write=(name,s)=>writeFileSync(new URL(name,import.meta.url),s.trim()+'\n')
const num=n=>n.toLocaleString('en-US')
const url=g=>g.slug+'.html'
const name=g=>g.title
const count=g=>g.books.length+' 条书目'
const lines={
  search:'<circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/>',
  mark:'<path d="M5 4q0-1 1-1h12q1 0 1 1v17l-7-4.8L5 21Z"/>',
  arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
  out:'<path d="M6 18 18 6M6 6h12v12"/>',
  compare:'<path d="M3 7h17m-5-5 5 5-5 5M21 17H4l5 5m-5-5 5-5"/>',
  list:'<path d="M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12"/>',
  grid:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  up:'<path d="M12 21V4m-7 7 7-7 7 7"/>'
}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+lines[k]+'</svg>'
const logo='<img width="38" height="38" src="seal.svg" alt="">'+brand
const nav=(file,label,active)=>'<a href="'+file+'"'+(active?' aria-current="page"':'')+'>'+label+'</a>'
const save=g=>'<button type="button" data-save="'+g.slug+'" class="save requires" aria-label="收藏'+g.title+'" aria-pressed="false" title="收藏书目">'+icon('mark')+'</button>'
function v2(href,label){
 return '<a referrerpolicy="origin" rel="noopener" target="_blank" href="'+esc('https://www.v2dao.com/'+href)+'" aria-describedby="audience">'+esc(label)+icon('out')+'</a>'
}
const credit='<span id="audience">V2DAO 是我们的主站，含成人内容，仅限 18 岁以上访问。</span>'
function footer(){
 return '<footer><div class="wrap"><span>书目笺　·　书目核对日期 <time datetime="'+date+'">'+date.replaceAll('-','.')+'</time></span><a href="./#note">收录说明</a><a href="#top">回到顶部'+icon("up")+'</a></div></footer>'
}
const pages=[]
function page(file,title,desc,body,schema,kind){
 const here=base+file
 const ld={'@context':'https://schema.org','@graph':[{'@type':'WebSite','@id':base+'#site',url:base,name:brand,inLanguage:'zh-CN'},{
  '@type':kind==='index'?'CollectionPage':'WebPage','@id':here+'#page',url:here,name:title,description:desc,inLanguage:'zh-CN',isPartOf:{'@id':base+'#site'},...schema
 }]}
 pages.push(here)
 write(file||'index.html',`<!doctype html>
<html lang="zh-Hans" id="top">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}｜书目笺</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#f7f4eb">
<link rel="canonical" href="${here}">
<link rel="icon" href="seal.svg" type="image/svg+xml">
<link rel="stylesheet" href="style.css">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="书目笺">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${here}">
<script type="application/ld+json">${json(ld)}</script>
<script src="app.js" defer></script>
</head>
<body class="${kind}">
<a class="skip" href="#main">跳到正文</a>
<header><div class="wrap">
<a class="brand" href="./">${logo}</a>
<nav aria-label="主导航">${nav('./','书名索引',kind==='index')}${nav('compare.html','书目对照',kind==='tools')}${nav('./#note','收录说明',false)}</nav>
<a class="kept requires" href="./?saved=1#shelf">${icon('mark')}我的收藏<b id="saved-num">0</b></a>
</div></header>
<main id="main">${body}</main>
${footer()}
</body></html>`)
}
function listSchema(items) {
 return {'@type':'ItemList',numberOfItems:items.length,itemListElement:items.map(([name,link],i)=>({'@type':'ListItem',position:i+1,name,url:base+link}))}
}
function card(g){
 const i=groups.indexOf(g)
 return `<article class="card" data-id="${g.slug}" data-kind="${g.type}" data-words="${esc(g.words)}" data-books="${esc(json(g.books.map(b=>[b.name,b.author])))}">
 <a class="booklink" href="${url(g)}">${cover(g,i)}
 <div><h3>${g.title}</h3><p>${g.subtitle}</p><div class="info"><span>${g.type}辨析</span><em>${count(g)}</em>${icon('arrow')}</div></div></a>${save(g)}
 </article>`
}
let home=`<section class="hero wrap">
<img src="landscape.svg" class="mountains" width="760" height="350" fetchpriority="high" alt="">
<div class="intro">
<div class="overline"><i></i> 小说检索手册</div>
<h1>小说书名与<span>版本索引</span></h1>
<p>凭书名、作者或篇名，找回你记得的那一本。</p>
<form class="lookup requires" role="search" action="./" method="get">
${icon('search')}<input type="search" id="q" name="q" maxlength="80" autocomplete="off" aria-label="搜索书名、作者或篇名" placeholder="输入书名、作者、别名…"><button>查书</button>
</form>
<div class="popular requires">试试 ${['琼明','斗破苍穹','karma085','冒险屋'].map(x=>'<button type="button" data-query="'+x+'">'+x+'</button>').join('')}</div>
<noscript><p>按下方书名打开书目，或使用浏览器的页内查找。</p></noscript>
</div></section>
<section class="wrap shelf" id="shelf">
<div class="sectionbar">
<h2 id="current">书名索引</h2><span role="status" id="result">${groups.length} 组 · ${total} 条书目</span>
<div class="filters requires" aria-label="按线索筛选" role="group">${['全部','版本','篇名','别名'].map((t,i)=>'<button type="button" data-filter="'+(i?t:'')+'" aria-pressed="'+(!i)+'">'+(i?t+'辨析':t)+'</button>').join('')}</div>
<div class="views requires"><button aria-label="书架视图" aria-pressed="true" data-view="grid">${icon('grid')}</button><button aria-label="列表视图" aria-pressed="false" data-view="list">${icon('list')}</button></div>
</div>
<div id="narrowed" hidden><span></span><button type="button" id="reset">清除筛选 ×</button></div>
<div class="shelves">${groups.map(card).join('\n')}</div>
<p class="empty" hidden></p></section>
<section class="wrap note" id="note">
<div><div class="overline"><i></i>关于书目笺</div><h2>收录说明</h2></div>
<div><p>我们从 V2DAO 的小说书目中选了 ${total} 条容易混淆的记录，按书名分组。书签插图由本站绘制。本站提供检索和对照，不收录小说正文。</p>
<p>署名、字数、章数与连载状态按核对时的目录记录展示。书名中的版本字样沿用目录写法，无法证明版本来源、授权或内容完整性。收藏只保存在当前浏览器。</p>
<p class="source">${credit} ${v2('novels','浏览 V2DAO 小说目录')}</p></div></section>`
page('','小说书名、作者与版本查询，琼明神女录、斗破苍穹等书目索引','按书名、作者、别名和人物线索检索小说。对照琼明神女录典藏版、仙子的修行合集、斗罗大陆相关书名及诡秘之主分卷，核对章数、字数和书目署名。',home,{mainEntity:listSchema(groups.map(g=>[name(g),url(g)]))},'index')
const crumbs=t=>'<div class="crumbs"><a href="./#shelf">书名索引</a> <span>／</span> '+t+'</div>'
const bcrumb=(t,file)=>({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,item:base,name:'书名索引'},{'@type':'ListItem',position:2,item:base+file,name:t}]})
const state=b=>b.done?'已完结':'未标完结'
const optId=(g,i)=>g.slug+'-'+(i+1)
function choices(pick){
 return groups.map(g=>'<optgroup label="'+g.title+'">'+g.books.map((b,i)=>'<option value="'+optId(g,i)+'"'+(pick===optId(g,i)?' selected':'')+'>'+esc(b.name)+' · '+esc(b.author)+'</option>').join('')+'</optgroup>').join('')
}
function table(g){
 return `<div class="tabular"><table><caption>《${g.title}》相关记录</caption><thead><tr><th scope="col">目录书名</th><th scope="col">目录署名</th><th scope="col">章数</th><th scope="col">字数</th><th scope="col">目录状态</th></tr></thead>
<tbody>${g.books.map((b,i)=>`<tr id="${optId(g,i)}"><th scope="row">${esc(b.name)}</th><td data-label="署名">${esc(b.author)}</td><td data-label="章数">${num(b.chap)}</td><td data-label="字数">${num(b.count)}</td><td data-label="状态">${state(b)}</td></tr>`).join('')}</tbody></table></div>`
}
for(const g of groups){
 const pair=g.books.length>1?'b='+optId(g,1):'b='+optId(groups.find(x=>x.slug===g.similar[0]),0)
 const body=`<article class="wrap detail">
 ${crumbs(g.title)}
 <div class="opening">${cover(g,groups.indexOf(g))}<div>
 <div class="overline"><i></i>${g.type}辨析 · ${count(g)}</div><h1>${g.heading}</h1><p>${g.lead}</p></div>${save(g)}</div>
 <section><div class="heading"><h2>书目速查</h2><a href="compare.html?a=${optId(g,0)}&amp;${pair}">${icon('compare')}对照两条</a></div>
 ${table(g)}
 <p class="small">按 ${date} 的书目记录整理。目录署名仅用于辨认条目，章数和字数受分章方式影响。</p></section>
 <div class="columns"><div class="notes">${g.points.map(([q,a])=>'<section><h2>'+esc(q)+'</h2><p>'+esc(a)+'</p></section>').join('')}
 <a class="sample" href="./?q=${encodeURIComponent(g.example)}#shelf">${icon('search')}试着查「${esc(g.example)}」${icon('arrow')}</a>
 </div>
 <aside><h2>核对原目录</h2><p>在专题页内查找「${esc(g.books[g.target].name)}」，可对照当时的书目。列表会随收录更新。</p>
 ${v2('novels/'+encodeURI(g.directory)+'#:~:text='+encodeURIComponent(g.books[g.target].name),'查看 V2DAO 相关书目')}
 <p class="source">${credit}</p>
${g.source?'<a target="_blank" rel="noopener noreferrer" href="'+esc(g.source[1])+'">'+esc(g.source[0])+icon('out')+'</a>':''}
 </aside></div>
 <section class="related"><h2>相关书名</h2><div class="shelves">${g.similar.map(slug=>card(groups.find(a=>a.slug===slug))).join('')}</div></section></article>`
 page(url(g),g.heading,g.lead,body,{breadcrumb:bcrumb(g.title,url(g)),mainEntity:listSchema(g.books.map((b,i)=>[b.name,url(g)+'#'+optId(g,i)]))},'topic')
}
const data=groups.flatMap(g=>g.books.map((b,i)=>({...b,group:g.title,slug:g.slug,id:optId(g,i)})))
const tools=`<div class="wrap detail">${crumbs('书目对照')}
<div class="toolintro"><div class="overline"><i></i> 从 ${total} 条记录中选择</div><h1>两条书目，放在一起看</h1>
<p>核对两边的目录署名、章数和字数。可以跨书名比较，也可以从同一组里挑选。</p></div>
<div class="requires"><form id="pair">
${['a','b'].map((x,i)=>'<label for="'+x+'">'+(i?'第二条':'第一条')+'<select name="'+x+'" id="'+x+'">'+choices(optId(groups[0],i))+'</select></label>').join('')}
</form><div id="sides"></div><p id="difference" role="status"></p>
<div class="toolactions"><button id="flip">${icon('compare')}交换两条</button><button id="copy">复制对照链接</button><span role="status" id="message"></span></div></div>
<noscript><p>启用 JavaScript 后可对照任意两条书目。</p></noscript>
<div class="quick"><h2>按书名打开完整对照表</h2>${groups.map(g=>'<a href="'+url(g)+'">'+g.title+'</a>').join('')}</div>
<script type="application/json" id="entries">${json(data)}</script></div>`
page('compare.html','小说字数与章节数对照工具','两条小说记录并排看，计算字数与章节数之差，确认署名、状态与副题。可对比琼明神女录、女侠且慢与仙子的修行各版本。',tools,{breadcrumb:bcrumb('书目对照','compare.html')},'tools')
write('landscape.svg',scene())
write('seal.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" rx="8" fill="#a63927"/><g stroke="#fff6da" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="M7 10q7 0 13 4 6-4 13-4v18q-7 0-13 4-6-4-13-4Z M20 14v18M11 15l5 2m-5 3 5 2m8-5 5-2m-5 7 5-2M20 7v2"/></g></svg>')
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(p=>'  <url><loc>'+p+'</loc></url>').join('\n')+'\n</urlset>')
console.log(pages.length+' 个页面，'+total+' 条书目')

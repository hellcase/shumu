'use strict'
;(() => {
  const one = q => document.querySelector(q)
  const all = q => [...document.querySelectorAll(q)]
  const byId = id => document.getElementById(id)
  const param = () => new URL(location.href)
  const replace = u => history.replaceState(null, '', u)
  const read = k => { try { return localStorage.getItem('shumu.'+k) } catch { return null } }
  const store = (k,s) => {
    try { localStorage.setItem('shumu.'+k, s); return true } catch { return false }
  }
  let saved = new Set((read('saved')||'').split(',').filter(s=>/^[a-z]+$/.test(s)))
  function pressed(el,on) { el.setAttribute('aria-pressed', String(on)) }
  function showSaved() {
    byId('saved-num').textContent = saved.size
    for (const el of all('[data-save]')) {
      const on = saved.has(el.dataset.save)
      pressed(el,on)
      el.title = on ? '取消收藏' : '收藏书目'
      el.setAttribute('aria-label',el.getAttribute('aria-label').replace(/^(取消)?收藏/,on?'取消收藏':'收藏'))
    }
  }
  showSaved()
  let redraw = () => {}
  for (const el of all('[data-save]')) el.addEventListener('click',()=>{
    const slug=el.dataset.save
    if (saved.has(slug)) saved.delete(slug)
    else saved.add(slug)
    if (!store('saved',[...saved].join(','))) {
      el.title='浏览器未允许保存，本次查看期间有效'
      if(!one('.storage-warning')) {
        const p=document.createElement('p')
        p.className='storage-warning wrap'
        p.setAttribute('role','status')
        p.textContent=el.title
        one('header').after(p)
      }
    }
    showSaved()
    redraw()
  })
  function refresh() {
    saved = new Set((read('saved')||'').split(',').filter(s=>/^[a-z]+$/.test(s)))
    showSaved()
    redraw()
  }
  window.addEventListener('pageshow',e=>{ if(e.persisted) refresh() })
  window.addEventListener('storage',e=>{ if(e.key==='shumu.saved'||e.key===null) refresh() })
  const q=byId('q')
  if(q) {
    const aliases = {}
    for(const [a,b] of ['瓊琼','錄录','鬥斗','羅罗','陸陆','極极','詭诡','劍剑','來来','風风','華华','復复','甦苏','蘇苏','傳传','夢梦','險险','隱隐','會会','體体','俠侠','憶忆','氣气','長长','語语','書书','雲云','詠咏','龍龙','門门','終终','寧宁','於于','遊游','戲戏','歡欢','簡简','塵尘','懸悬','愛爱','純纯','潛潜','學学','烏乌','賊贼','醜丑','無无','萬万','靈灵','遠远','葉叶','續续','載载','靜静','變变','謝谢','瀾澜','嵐岚','開开','蕭萧','個个','從从','師师','張张','聖圣','絕绝','連连','曆历','謎谜','機机','驚惊','關关','飛飞','調调','雙双','煉炼','歷历','與与','聲声','顧顾','陳陈','尋寻','隨随','報报','紙纸','鬧闹']) aliases[a]=b
    const normal = s=>Array.from(s.normalize('NFKC').toLowerCase(),x=>aliases[x]||x).join('').replace(/[^\p{L}\p{N}]/gu,'')
    const cards=all('.card')
    const matchers = cards.map(el=>({
      details:JSON.parse(el.dataset.books).map(([title,author])=>({title,author,match:normal(title+' '+author)})),
      hints:normal(el.querySelector('h3').textContent+' '+el.dataset.words),
      summary:el.querySelector('p').textContent
    }))
    const params=param().searchParams
    q.value=(params.get('q')||'').slice(0,80)
    let kept=params.get('saved')==='1'
    let kind=params.get('kind')||''
    if(!all('[data-filter]').some(e=>e.dataset.filter===kind)) kind=''
    const setView = mode => {
      one('.shelves').classList.toggle('rows',mode==='list')
      for(const el of all('[data-view]')) pressed(el,el.dataset.view===mode)
    }
    setView(read('view')==='list'?'list':'grid')
    for(const b of all('[data-view]')) b.addEventListener('click',()=>{
      setView(b.dataset.view)
      store('view',b.dataset.view)
    })
    redraw=()=>{
      const s=q.value.trim()
      const bits=s.split(/\s+/u).map(normal).filter(Boolean)
      let count=0, entries=0
      cards.forEach((el,i)=>{
        const {details,hints,summary}=matchers[i]
        const exact=bits.length ? details.filter(d=>bits.every(k=>d.match.includes(k))) : []
        const matches=bits.every(k=>hints.includes(k)||details.some(d=>d.match.includes(k)))
        const ok=(!kind||el.dataset.kind===kind)&&(!kept||saved.has(el.dataset.id))&&matches
        const row=exact.length===1?exact[0]:null
        el.querySelector('p').textContent=row?row.author+' · '+row.title:summary
        const page=el.dataset.id
        el.querySelector('.booklink').href=page+'.html'+(row?'#'+page+'-'+(details.indexOf(row)+1):'')
        el.hidden=!ok
        if (ok) {
          count++
          entries+=parseInt(el.querySelector('em').textContent,10)
        }
      })
      for(const b of all('[data-filter]')) pressed(b,b.dataset.filter===kind)
      byId('current').textContent=kept?'我的收藏':'书名索引'
      byId('result').textContent=count+' 组 · '+entries+' 条书目'
      byId('narrowed').hidden=!(s||kept||kind)
      one('#narrowed span').textContent=[kept?'已收藏':'',kind?kind+'辨析':'',s?'“'+s+'”':''].filter(Boolean).join(' · ')
      one('.empty').hidden=count>0
      one('.empty').textContent=kept&&!saved.size?'还没有收藏。点书目右上角的书签，把想再看的书留在这里。':'没有找到相符的书名组。可试着去掉版本后缀，或只输作者。'
    }
    function apply(scroll=false) {
      redraw()
      const u=param()
      for(const [k,v] of [['q',q.value.trim()],['kind',kind],['saved',kept?'1':'']]) {
        if (v) u.searchParams.set(k,v)
        else u.searchParams.delete(k)
      }
      u.hash=scroll?'shelf':''
      replace(u)
      if (scroll) byId('shelf').scrollIntoView({block:'start'})
    }
    function search(s,scroll) {
      q.value=s
      kept=false
      kind=''
      apply(scroll)
    }
    one('.lookup').addEventListener('submit',e=>{ e.preventDefault();apply(true) })
    q.addEventListener('input',e=>{ if(!e.isComposing) apply() })
    q.addEventListener('compositionend',()=>apply())
    for(const el of all('[data-query]')) el.addEventListener('click',()=>search(el.dataset.query,true))
    for(const el of all('[data-filter]')) el.addEventListener('click',()=>{ kind=el.dataset.filter; apply() })
    byId('reset').addEventListener('click',()=>search('',false))
    one('.kept').addEventListener('click',e=>{
      if (e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return
      e.preventDefault()
      kept=!kept
      q.value=''
      kind=''
      apply(true)
    })
    redraw()
  }
  if(byId('pair')) {
    const data=JSON.parse(byId('entries').textContent)
    const a=byId('a'), b=byId('b')
    const filters=[]
    const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
    const searchRows=data.map(x=>[x,clean(x.name+' '+x.author)])
    for(const select of [a,b]){
      if(data.some(x=>x.book)){
        const initial=select.value
        const field=element('div','')
        field.className='match-book'
        const label=select.parentElement
        const query=document.createElement('input')
        query.type='search'
        query.placeholder='搜书名或作者'
        query.setAttribute('aria-label','搜索'+label.firstChild.textContent)
        query.maxLength=80
        const note=element('small','')
        note.setAttribute('role','status')
        label.before(field)
        field.append(query,label,note)
        const fill=(keep,sync)=>{
          const terms=query.value.trim().split(/\s+/).map(clean).filter(Boolean)
          const rows=searchRows.filter(([,s])=>terms.every(t=>s.includes(t)))
          note.textContent=terms.length?(rows.length?'匹配 '+rows.length+' 条':'没有匹配项，保留原书目'):''
          const opts=rows.map(([x])=>new Option(x.name+' · '+x.author+' · '+x.chap+' 章',x.id))
          if(!opts.length){
            const current=data.find(x=>x.id===keep)
            opts.push(new Option(current.name+' · '+current.author,current.id))
          }
          select.replaceChildren(...opts)
          if(opts.some(o=>o.value===keep))select.value=keep
          if(sync) update(true)
        }
        fill(initial,false)
        query.addEventListener('input',e=>{if(!e.isComposing)fill(select.value,true)})
        query.addEventListener('compositionend',()=>fill(select.value,true))
        filters.push(()=>{if(query.value){query.value='';fill(select.value,false)}})
      }
      const key=param().searchParams.get(select.id)
      if(data.some(x=>x.id===key)) select.value=key
    }
    function element(tag,text) {
      const el=document.createElement(tag)
      el.textContent=text
      return el
    }
    const fmt=n=>Math.abs(n).toLocaleString('en-US')
    function panel(x){
      const side=document.createElement('section')
      const a=element('a',x.name+' ↗')
      a.href=x.book?'book/'+x.book+'.html':x.slug+'.html#'+x.id
      const title=document.createElement('h2')
      title.append(a)
      const dl=document.createElement('dl')
      for(const [k,v] of [['目录署名',x.author],['章数',fmt(x.chap)],['字数',fmt(x.count)],['目录状态',x.done?'已完结':'未标完结']]) dl.append(element('dt',k),element('dd',v))
      side.append(title,dl)
      return side
    }
    function update(sync){
      const [x,y]=[a,b].map(sel=>data.find(z=>z.id===sel.value))
      byId('sides').replaceChildren(panel(x),panel(y))
      const delta=(m,n,k)=>m===n?k+'相同':k+'相差 '+fmt(m-n)+(k==='字数'?' 字':' 章')
      byId('difference').textContent=x.id===y.id?'两边选中了同一条记录。换一条试试。':[
        (x.name===y.name||x.slug&&x.slug===y.slug)?'同一书名组':'不同书名组',x.author===y.author?'目录署名相同':'目录署名不同',delta(x.chap,y.chap,'章数'),delta(x.count,y.count,'字数')].join('，')+'。'
      byId('message').textContent=''
      if(sync) {
        const u=param()
        u.searchParams.set('a',x.id)
        u.searchParams.set('b',y.id)
        replace(u)
      }
    }
    byId('pair').addEventListener('submit',e=>e.preventDefault())
    byId('pair').addEventListener('change',e=>{if(e.target.tagName==='SELECT')update(true)})
    byId('flip').addEventListener('click',()=>{ filters.forEach(fn=>fn());const temp=a.value; a.value=b.value; b.value=temp; update(true) })
    byId('copy').addEventListener('click',async()=>{
      update(true)
      try{ await navigator.clipboard.writeText(location.href);byId('message').textContent='对照链接已复制' }
      catch{ byId('message').textContent='可从地址栏复制当前对照链接' }
    })
    update(false)
  }
  document.documentElement.classList.add('js')
})()

'use strict'
;(() => {
  const $=id=>document.getElementById(id)
  const create=(tag,txt,cls)=>{
    const el=document.createElement(tag)
    if(txt) el.textContent=txt
    if(cls) el.className=cls
    return el
  }
  const link=(txt,url,cls)=>{
    const el=create('a',txt,cls)
    el.href=url
    return el
  }
  const fmt=n=>n.toLocaleString('en-US')
  const get=k=>{try{return localStorage.getItem('shumu.'+k)}catch{return null}}
  const put=(k,v)=>{
    try{
      if(v===null) localStorage.removeItem('shumu.'+k)
      else localStorage.setItem('shumu.'+k,v)
      return true
    }catch{return false}
  }
  function saved(){return new Set((get('books')||'').split(',').filter(x=>/^[A-Za-z0-9_-]+$/.test(x)))}
  function refresh(){
    const ids=saved()
    if($('kept-num')) $('kept-num').textContent=ids.size
    if($('star')){
      const yes=ids.has($('book').dataset.key)
      $('star').setAttribute('aria-pressed',String(yes))
      $('star').textContent=yes?'✓ 已加入书架':'＋ 加入书架'
    }
  }
  if($('book')){
    const key=$('book').dataset.key
    $('star').addEventListener('click',()=>{
      const ids=saved()
      if(ids.has(key)) ids.delete(key)
      else ids.add(key)
      $('feedback').textContent=put('books',[...ids].join(','))?(ids.has(key)?'已保存在本机，点击「我的书架」可再次打开。':'已从本机书架移除。'):'浏览器没有允许本地保存。'
      refresh()
    })
    $('speed').addEventListener('change',()=>{
      const minutes=Math.ceil(Number(document.querySelector('.estimate').dataset.words)/Number($('speed').value))
      $('duration').textContent=(minutes>=60?Math.floor(minutes/60)+' 小时 ':'')+(minutes%60)+' 分钟'
    })
    if($('go')){
      const indexes=new Map(Array.from($('toc').querySelectorAll('a[data-n]'),a=>[Number(a.dataset.n),a]))
      const storage='read.'+key
      const first=indexes.keys().next().value
      function recall(){
        const last=get(storage)
        $('remember').checked=last!==null
        $('resume').replaceChildren()
        if(indexes.has(Number(last))){
          const target=indexes.get(Number(last))
          const a=target.cloneNode(false)
          a.textContent='上次点开第 '+last+' 章 ↗'
          $('resume').append(a)
        }
      }
      function record(num){
        const allow=put(storage,num)
        $('error').textContent=allow?'':'本机无法保存章号，请检查浏览器权限。'
        recall()
      }
      recall()
      $('remember').addEventListener('change',()=>record($('remember').checked?'on':null))
      $('book').addEventListener('click',e=>{
        const target=e.target.closest('a')
        if(!target||!$('remember').checked) return
        if(target.classList.contains('start')) record(String(first))
        else if(target.classList.contains('last')) record(new URL(target.href).searchParams.get('index'))
        else if(target.dataset.n&&indexes.has(Number(target.dataset.n))&&!$('resume').contains(target)) record(target.dataset.n)
      })
      $('ch').addEventListener('input',()=>{$('error').textContent=''})
      $('go').addEventListener('submit',e=>{
        e.preventDefault()
        const n=Number($('ch').value), target=indexes.get(n)
        if(!target){
          $('error').textContent='目录里没有第 '+n+' 章，请按下方实际章号选择。'
          $('ch').focus()
          return
        }
        $('error').textContent=''
        target.closest('details').open=true
        target.click()
      })
      window.addEventListener('pageshow',recall)
      window.addEventListener('storage',recall)
    }
  }
  let render=()=>{}
  if(window.shumuBooks){
    const aliases = {}
    for(const [a,b] of ['瓊琼','錄录','鬥斗','羅罗','陸陆','極极','詭诡','劍剑','來来','風风','華华','復复','甦苏','蘇苏','傳传','夢梦','險险','隱隐','會会','體体','俠侠','憶忆','氣气','長长','語语','書书','雲云','詠咏','龍龙','門门','終终','寧宁','於于','遊游','戲戏','歡欢','簡简','塵尘','懸悬','愛爱','純纯','潛潜','學学','烏乌','賊贼','醜丑','無无','萬万','靈灵','遠远','葉叶','續续','載载','靜静','變变','謝谢','瀾澜','嵐岚','開开','蕭萧','個个','從从','師师','張张','聖圣','絕绝','連连','曆历','謎谜','機机','驚惊','關关','飛飞','調调','雙双','煉炼','歷历','與与','聲声','顧顾','陳陈','尋寻','隨随','報报','紙纸','鬧闹']) aliases[a]=b
    const normal = s=>Array.from(s.normalize('NFKC').toLowerCase(),x=>aliases[x]||x).join('').replace(/[^\p{L}\p{N}]/gu,'')
    const data=window.shumuBooks.map(([id,title,author,kind,words,done,date,count])=>({
      id,title,author,kind,words,done,date,count,terms:normal(title+' '+author+' '+kind)
    }))
    const match=q=>{
      const words=q.trim().split(/\s+/).map(normal).filter(Boolean)
      return data.filter(b=>words.every(s=>b.terms.includes(s)))
    }
    function row(b){
      const el=create('div','','entry')
      const route='book/'+b.id+'.html'
      const main=link('',route,'record')
      main.append(create('strong',b.title),create('span',b.author+' · '+b.kind),
        create('small',fmt(b.count)+' 章　'+fmt(b.words)+' 字　'+(b.done?'已完结':'未标完结')))
      const pick=create('div','','pick')
      pick.append(link('选章 →',route+'#chapters','choose'))
      if(b.count){
        const a=link('阅读 ↗','https://www.v2dao.com/contents/'+b.id+'/reader','quick-read')
        a.target='_blank'
        a.referrerPolicy='origin'
        a.rel='noopener nofollow'
        a.setAttribute('aria-describedby','audience')
        pick.append(a)
      }
      el.append(main,pick)
      return el
    }
    if($('q')){
      // The legacy search handles version groups. Keep both result sets in sync.
      render=()=>{
        const q=$('q').value.trim()
        const onlySaved=new URLSearchParams(location.search).get('saved')==='1'
        const all=q&&!onlySaved?match(q):[]
        const query=normal(q)
        const rank=b=>normal(b.title)===query?0:normal(b.title).startsWith(query)?1:normal(b.author)===query?2:3
        all.sort((a,b)=>rank(a)-rank(b))
        $('matches').hidden=!q||onlySaved
        $('discovery').hidden=!!q||onlySaved
        $('current').textContent=onlySaved?'专题收藏':'书名辨析'
        $('match-num').textContent=fmt(all.length)+' 本'
        $('more').href='library.html?q='+encodeURIComponent(q)
        $('more').textContent=all.length?'去书库筛选 →':'试试其他书名 →'
        $('hits').replaceChildren(...all.slice(0,6).map(row))
        if(!all.length) $('hits').append(create('p','没有匹配的独立书页。可查看下方书名辨析，或缩短检索词。','hint'))
      }
      new MutationObserver(render).observe($('result'),{childList:true})
    }
    if($('find')){
      const form=$('find'), fields=form.elements, size=Number($('results').dataset.size)
      const url=new URL(location.href)
      let mine=url.searchParams.get('saved')==='1'
      let current=Number($('results').dataset.page)
      for(const k of ['q','kind','sort','status']){
        fields[k].value=(url.searchParams.get(k)||'').slice(0,80)
        if(!fields[k].value) fields[k].value=''
      }
      const path=page=>{
        const q=new URLSearchParams()
        if(mine) q.set('saved','1')
        for(const k of ['q','kind','sort','status']){
          const value=fields[k].value.trim()
          if(value) q.set(k,value)
        }
        return (page===1?'library.html':'library-'+page+'.html')+(q.size?'?'+q:'')
      }
      render=()=>{
        const kept=saved()
        const status=fields.status.value, kind=fields.kind.value, sort=fields.sort.value
        const subset=match(fields.q.value).filter(b=>(!mine||kept.has(b.id))&&(!kind||b.kind===kind)&&(!status||b.done===(status==='done')))
        if(sort==='short') subset.sort((a,b)=>a.words-b.words)
        if(sort==='long') subset.sort((a,b)=>b.words-a.words)
        if(sort==='count') subset.sort((a,b)=>b.count-a.count)
        const pages=Math.max(1,Math.ceil(subset.length/size))
        current=Math.min(current,pages)
        $('list').replaceChildren(...subset.slice((current-1)*size,current*size).map(row))
        if(!subset.length) $('list').append(create('p',mine&&!kept.size?'书架还是空的。在独立书页选择「加入书架」即可保存在本机。':'没有找到相符的书目，试试去掉筛选条件。','hint'))
        $('scope').textContent=mine?'我的书架':'全部书目'
        $('number').textContent=fmt(subset.length)+' 本'
        $('turn').replaceChildren()
        if(current>1) $('turn').append(link('← 上一页',path(current-1)))
        $('turn').append(create('span','第 '+current+' / '+pages+' 页'))
        if(current<pages) $('turn').append(link('下一页 →',path(current+1)))
        $('turn').hidden=pages<=1
        const target=new URL(path(current),location.href)
        target.hash=location.hash
        if(target.href!==location.href) history.replaceState(null,'',target)
      }
      const run=()=>{current=1;render()}
      form.addEventListener('submit',e=>{e.preventDefault();run();$('results').scrollIntoView()})
      form.addEventListener('input',e=>{if(!e.isComposing) run()})
      form.addEventListener('compositionend',run)
      $('clear').addEventListener('click',()=>{
        mine=false
        form.reset()
        run()
        $('term').focus()
      })
    }
  }
  function sync(){refresh();render()}
  window.addEventListener('storage',sync)
  window.addEventListener('pageshow',sync)
  sync()
  document.documentElement.classList.add('js')
})()

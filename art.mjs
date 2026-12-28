// 山水装饰与书签图案均由几何路径绘制，不使用出版物封面。
const vector = (view, body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" aria-hidden="true">'+body+'</svg>'
const times = (n, f) => Array.from({length:n},(_,i)=>f(i)).join('')
const line = (d, attrs='') => '<path d="'+d+'" '+attrs+'/>'
function peaks(points, id) {
  let seed = 127 + id
  function r() { seed = (seed * 16807) % 2147483647; return seed/2147483647 }
  const path = points.map(([x,y],i)=>{
    if (!i) return 'M'+x+' '+y
    const [a,b]=points[i-1], n=Math.max(3,Math.floor(Math.hypot(x-a,y-b)/3))
    return times(n,j=>{
      const l=(j+1)/n
      return 'L'+Math.round(a+(x-a)*l+r()*3)+' '+Math.round(b+(y-b)*l+r()*4)
    })
  }).join('')
  return line(path+' V283H0Z','fill="url(#h'+id+')"')
}
const tree = '<path d="M-1 0L1 0L0-48Z M0-47L-6-36L-2-37L-10-28L-4-30L-12-19L-6-20L-17-9L-6-10L0-13L15-9L12-14L6-19L12-18L6-27L9-26L4-35L6-34Z"/>'
const grove=(x,y,n,s,color)=>'<g fill="'+color+'">'+times(n,i=>'<use href="#pine" transform="translate('+(x+i*9)+' '+(y+Math.round(Math.cos(i*2)*4)-i*1.8)+') scale('+(s*((i*37%15)/15+0.45)).toFixed(2)+')"/>')+'</g>'
const roof=(x,y,s)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M-43 1Q-24 5 -4-10L0-14L4-10Q24 5 43 1L35 6H-34Z"/><path d="M-29 6H29V9H-29ZM-20 8H-17V23H-20ZM17 8H20V23H17ZM-11 9H11V24H-11Z"/><path stroke="#efdbc3" stroke-width="2" d="M-6 12V19M0 12V19M6 12V19"/></g>'
export function scene(){
 const defs='<defs>'+['#9daea4','#77938f','#3c6666','#254b4b'].map((c,i)=>'<linearGradient id="h'+i+'" x2="0" y2="1"><stop stop-color="'+c+'"/><stop offset="1" stop-color="'+c+'" stop-opacity=".08"/></linearGradient>').join('')+
 '<linearGradient id="air"><stop stop-color="#f7f4eb"/><stop offset=".39" stop-color="#f7f4eb" stop-opacity="0"/><stop offset=".93" stop-color="#f7f4eb" stop-opacity="0"/><stop offset="1" stop-color="#f7f4eb"/></linearGradient><linearGradient id="fog" x2="0" y2="1"><stop stop-color="#f7f4eb" stop-opacity="0"/><stop offset="1" stop-color="#f7f4eb"/></linearGradient><g id="pine">'+tree+'</g></defs>'
 return vector('0 0 760 350',defs+
  '<circle cx="471" cy="102" r="61" fill="#c85235"/><path fill="#f7f4eb" opacity=".32" d="M348 86l117 2-40 4h-61zM493 106l61-8 65 6-99 6z"/>'+
  peaks([[0,240],[95,166],[119,176],[177,134],[206,160],[287,74],[324,108],[338,101],[405,171],[465,126],[488,142],[545,75],[561,80],[600,19],[642,87],[670,64],[753,147],[764,154]],0)+
  peaks([[0,227],[80,192],[145,218],[238,133],[258,144],[295,124],[355,176],[376,160],[441,201],[486,177],[526,145],[552,156],[618,89],[682,125],[735,82],[760,86]],1)+
  '<path fill="#f7f4eb" opacity=".46" d="M190 188Q250 182 321 186T471 180L666 193Q575 180 452 196T170 191Z"/>'+
  peaks([[0,268],[113,228],[168,231],[222,198],[241,201],[310,223],[364,254],[402,247],[490,221],[537,188],[577,180],[643,142],[677,157],[733,92],[760,98]],2)+
  '<path fill="#f7f4eb" opacity=".5" d="M70 228Q140 220 266 228T450 221L594 216Q519 233 408 237T70 228Z"/>'+
  grove(497,226,13,.44,'#305755')+grove(580,199,16,.73,'#2d5550')+
  '<g fill="#1b413d" transform="translate(566 131) scale(.86)"><path d="M-2-44L0-65L2-44Z"/>'+roof(0,-42,.56)+roof(0,-22,.71)+roof(0,0,.90)+roof(0,26,1.12)+'<path d="M-33 52V47H33V52ZM-42 57V52H42V57Z"/></g>'+
  peaks([[0,283],[317,280],[398,275],[459,254],[501,219],[526,207],[551,176],[582,175],[611,192],[637,180],[701,125],[763,160]],3)+
  grove(606,230,19,1.25,'#1e4540')+
  '<path fill="#315650" d="M383 279L441 267L472 260L518 236L573 223L623 195L699 178L762 145V281Z"/>'+
  '<g fill="none" stroke="#153d37" stroke-width="2" stroke-linecap="round">'+times(6,i=>'<path transform="translate('+[316,348,378,363,269,216][i]+' '+[71,82,62,102,48,97][i]+') scale('+[.8,.6,1,.48,.56,.66][i]+')" d="M-10-3Q-2-3 0 3Q4-4 11-5"/>')+'</g>'+
  '<rect x="0" y="225" width="760" height="59" fill="url(#fog)"/>'+
  '<g fill="none" stroke="#47695d" opacity=".55">'+times(32,i=>'<path d="M'+(140+(i*213)%560)+' '+(278+(i*17)%56)+'h'+((i*41)%106+9)+'"/>')+'</g>'+
  '<g transform="translate(376 293)" fill="#173b39"><path d="M-50-7Q-27 1 45-4L35 2H-40Z M-25-5Q-13-25 8-5Z M14-5L18-21L24-6Z M13-21L19-26L27-21Z"/><path stroke="#173b39" stroke-width="1.6" d="M18-15L52 6"/></g>'+
  '<rect width="760" height="350" fill="url(#air)"/><rect y="314" width="760" height="36" fill="url(#fog)"/>')
}
const colors=['#964637','#355756','#5b6072','#72512f','#3d4c69','#476658','#845646','#5a6852','#43505a','#37576a','#795268','#4c4949']
const motifs=[
 '<path d="M-4 124Q12 98 19 59M12 102Q32 96 53 60M27 91L48 89M18 63L8 50" fill="none" stroke-width="2"/>'+[[9,49],[19,60],[51,63],[39,77],[41,91],[23,92]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4"/>').join(''),
 '<circle cx="36" cy="66" r="15"/><path d="M0 117L19 75L26 89L35 81L51 102L65 91L89 120V127H0Z" fill-opacity=".6"/>',
 '<g fill="none">'+times(8,i=>'<path d="M-3 '+(69+i*6)+'Q20 '+(47+i*6)+' 35 '+(75+i*6)+'T104 '+(71+i*6)+'"/>')+'</g>',
 '<path d="M9 121L43 44L19 120ZM39 111L21 61L31 113ZM3 102L53 69L10 105ZM34 108L69 85L39 113Z"/>',
 '<circle cx="30" cy="86" r="23" fill="none"/><circle cx="30" cy="86" r="18" fill="none"/><path d="M31 53L35 81L57 87L35 90L30 118L25 91L8 87L26 82Z"/>',
 '<g fill="none">'+times(6,i=>'<ellipse cx="34" cy="85" rx="9" ry="29" transform="rotate('+i*30+' 34 85)"/>')+'</g>'
]
export function cover(g,i) {
 const color=colors[i], type=i%motifs.length
 return '<span aria-hidden="true" class="cover" style="--cloth:'+color+'">'+vector('0 0 92 126',
 '<path d="M9 0V126M12 0V126" stroke="#f8e9bc" stroke-opacity=".3"/><g stroke="#efe4c7" stroke-width="1.3">'+times(5,j=>'<path d="M0 '+(11+j*26)+'h10"/>')+'<path d="M10 10V115"/></g><g stroke="#efddb3" fill="#efddb3" opacity=".48">'+motifs[type]+'</g>')+'<b>'+g.title+'</b><i></i></span>'
}

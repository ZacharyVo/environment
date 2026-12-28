/*!
MIT License

Copyright (c) 2026 simonlin1212

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// CSS variables keep charts, quote values and controls in the same palette.
export const C = {
  blue:'var(--blue)',violet:'var(--violet)',amber:'var(--amber)',gold:'var(--accent)',dim:'var(--muted)',
  pos:'var(--pos)',neg:'var(--neg)',flat:'var(--flat)'
}
export const valid = x => x !== null && x !== undefined && Number.isFinite(x)
export const esc = v => String(v ?? '').replace(/[&<>"']/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))
export function f(v,d=1,u='',sign=false){
  return !valid(v)? '—' : (sign&&v>0?'+':'')+v.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d})+u
}
export const signed=(v,d=1,u='')=>f(v,d,u,true)
export const direction=v=>!valid(v)||v===0?'flat':v>0?'pos':'neg'
export const chg=(v,d=1,u='')=>`<span class="${direction(v)}">${signed(v,d,u)}</span>`
// Sentiment is a level. Its daily change is a separate signed observation.
export const sentiment=level=>['强势','偏强'].includes(level)?'pos':['低迷','偏弱'].includes(level)?'neg':'flat'
const pointColor=(s,v)=>s.tone?C[s.tone(v)]:s.color||C.blue
const el = document.getElementById('tooltip')
const charts = new Map()
let seq=0
export function clearCharts(){ charts.clear(); hide() }
function tip(html,x,y){
  el.innerHTML=html; el.hidden=false
  el.style.left=Math.max(8,Math.min(innerWidth-el.offsetWidth-9, x+14))+'px'
  el.style.top=Math.max(8,Math.min(innerHeight-el.offsetHeight-8,y-el.offsetHeight-12))+'px'
}
function hide(){el.hidden=true}
const stroke=(x1,y1,x2,y2,more='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${more}/>`
const txt=(x,y,t,anchor='start',more='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" ${more}>${esc(t)}</text>`
function chunks(values,x,y){
  const runs=[]
  values.forEach((v,i)=>{if(!valid(v)) return
    if(i===0||!valid(values[i-1]))runs.push({points:[]})
    const run=runs.at(-1)
    run.points.push([x(i),y(v)])
    run.last=i
  })
  return runs
}
export function spark(values,color=C.blue){
  let vals=values.filter(valid)
  if(vals.length<2)return ''
  let lo=Math.min(...vals),hi=Math.max(...vals)
  const x=i=>1+i*92/(values.length-1),y=v=>29-25*(v-lo)/(hi-lo||1)
  const pieces=chunks(values,x,y).map(({points})=>`<polyline points="${points.join(' ')}" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" fill="none"/>`).join('')
  return `<svg aria-hidden="true" viewBox="0 0 94 33" class="spark" preserveAspectRatio="none">${pieces}</svg>`
}
export function legend(series){
  return `<div class="legend">${series.map(s=>`<span><i style="background:${s.tone?'linear-gradient(135deg,var(--pos) 50%,var(--neg) 50%)':s.color||C.blue}"></i>${esc(s.label)}</span>`).join('')}</div>`
}
export function chart(data, series, opts={}){
  let id='plot'+(++seq)
  charts.set(id, {data,series,opts})
  return `<div class="chart" id="${id}" role="group" tabindex="0" aria-label="${esc(series.map(s=>s.label).join('、'))}，左右方向键读数" style="height:${opts.h||225}px"></div>`
}
export function phase(data,xy){
  let id='plot'+(++seq)
  charts.set(id,{data,xy,phase:true})
  return `<div class="chart" id="${id}" role="group" tabindex="0" aria-label="情绪相空间，左右方向键读数" style="height:284px"></div>`
}
function bind(node,n,find,show){
  let last=n-1
  node.onpointermove=e=>{ const r=node.getBoundingClientRect()
    last=find(e.clientX-r.left,e.clientY-r.top)
    show(last,e.clientX,e.clientY)
  }
  const leave=()=>{hide();let focus=node.querySelector('.cursor'); if(focus)focus.innerHTML=''}
  node.onpointerleave=leave;node.onblur=leave
  node.onkeydown=e=>{
    if(e.key==='Escape'){leave();return}
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault();last=e.key==='Home'?0:e.key==='End'?n-1:Math.min(n-1,Math.max(0,last+(e.key==='ArrowRight'?1:-1)))
    const r=node.getBoundingClientRect();show(last,r.left+r.width/2,r.top+r.height/2)
  }
}
function bandStroke(id,series,values,x,y,top,bottom){
  if(series.byDay){
    const stops=values.map((value,i)=>`<stop offset="${i/(values.length-1)}" stop-color="${pointColor(series,value)}"/>`).join('')
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x(0)}" x2="${x(values.length-1)}" y1="0" y2="0">${stops}</linearGradient>`
  }
  const zero=Math.max(0,Math.min(1,(y(0)-top)/(bottom-top)))
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="${bottom}">
    <stop offset="${zero}" stop-color="${C.pos}"/><stop offset="${zero}" stop-color="${C.neg}"/>
  </linearGradient>`
}
function renderPlot(node,{data,series,opts}){
  const w=node.clientWidth,h=node.clientHeight, n=data.length
  if(!w)return
  const arrays=series.map(s=>data.map(s.get)), vals=arrays.flat().filter(valid)
  const ext=[...(vals.length?vals:[0,1]),...(valid(opts.rule)?[opts.rule]:[])]
  let lo=opts.min??Math.min(...ext), hi=opts.max??Math.max(...ext)
  const bars=series.filter(s=>s.bar)
  if(bars.length||opts.zero){lo=Math.min(lo,0);hi=Math.max(hi,0)}
  const pad=(hi-lo||Math.abs(hi)||1)*0.12
  if(!valid(opts.min)&&(!bars.length||lo!==0))lo-=pad
  if(!valid(opts.max)&&(!bars.length||hi!==0))hi+=pad
  if(hi<=lo)hi=lo+1
  let decimals=opts.axis??(hi-lo>10?0:hi-lo>2?1:2)
  const width=Math.max(f(lo,decimals).length,f(hi,decimals).length)
  const l=Math.max(36,width*7+10),r=w-12,b=h-27,t=12
  const step=(r-l)/Math.max(1,n), x=i=>l+step*(i+.5), y=v=>b-(b-t)*(v-lo)/(hi-lo)
  if(!vals.length){node.innerHTML='<div class="emptyplot">该窗口没有可核实的观测</div>';return}
  let svg=''
  for(let i=0;i<=4;i++){
    let v=lo+(hi-lo)*i/4
    svg+=stroke(l,y(v),r,y(v),'class="gridline"')+txt(l-8,y(v)+4,f(v,decimals),'end')
  }
  if(lo<0&&hi>0)svg+=stroke(l,y(0),r,y(0),'class="axis"')
  if(valid(opts.rule))svg+=stroke(l,y(opts.rule),r,y(opts.rule),'class="axis" stroke-dasharray="5 5"')
  const label=i=>data[i].day||data[i].period||data[i].label||''
  const ticks=Math.min(n,Math.max(2,Math.floor((w-l)/76)))
  for(let j=0;j<ticks;j++){
    const i=ticks===1?0:Math.round((n-1)*j/(ticks-1)),s=label(i)
    const labelText=s.length===10?s.slice(5):s, half=labelText.length*3.35
    svg+=txt(Math.min(r+6-half,Math.max(l+half-5,x(i))),h-5,labelText,'middle')
  }
  let barIndex=0
  arrays.forEach((vs,k)=>{
    const s=series[k], color=s.color||C.blue, grad=node.id+'g'+k
    if(s.bar){
      const bw=Math.max(.65,Math.min(38,step*.73/bars.length))
      vs.forEach((v,i)=>{if(valid(v))svg+=`<rect x="${x(i)+(barIndex-bars.length/2)*bw}" y="${Math.min(y(0),y(v))}" width="${Math.max(.5,bw-1)}" height="${Math.max(v===0?0:1,Math.abs(y(v)-y(0)))}" rx="${Math.min(2,bw/5)}" fill="${data[i].complete===false?C.amber:pointColor(s,v)}" opacity=".82"/>`})
      barIndex++
    }else{
      const tones=s.tone?new Set(vs.filter(valid).map(s.tone)):null
      const banded=tones?.size>1
      const ink=banded?`url(#${grad}band)`:pointColor(s,vs.find(valid))
      if(banded)svg+='<defs>'+bandStroke(grad+'band',s,vs,x,y,t,b)+'</defs>'
      if(s.fill)svg+=`<defs><linearGradient id="${grad}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".20"/><stop offset="1" stop-color="${color}" stop-opacity=".008"/></linearGradient></defs>`
      for(const {points,last} of chunks(vs,x,y)){
        const p=points.join(' '),end=points.at(-1)
        if(s.fill&&points.length>1)svg+=`<polygon points="${points[0][0]},${b} ${p} ${end[0]},${b}" fill="url(#${grad})"/>`
        svg+=`<polyline points="${p}" stroke="${ink}" stroke-width="${s.width||2.1}" fill="none" stroke-linejoin="round" stroke-linecap="round" ${s.dash?'stroke-dasharray="4 4"':''}/>`
        if(points.length===1||last===n-1)svg+=`<circle cx="${end[0]}" cy="${end[1]}" r="3.8" stroke="var(--card)" stroke-width="1.5" fill="${pointColor(s,vs[last])}"/>`
      }
    }
  })
  node.innerHTML=`<svg width="${w}" height="${h}" aria-hidden="true">${svg}<g class="cursor"></g></svg>`
  bind(node,n,px=>Math.min(n-1,Math.max(0,Math.floor((px-l)/step))),(i,mx,my)=>{
    node.querySelector('.cursor').innerHTML=stroke(x(i),t,x(i),b,'stroke="var(--muted)" stroke-dasharray="3 3"')+
      arrays.map((a,k)=>valid(a[i])?`<circle cx="${x(i)}" cy="${y(a[i])}" r="3.6" stroke="var(--card)" fill="${pointColor(series[k],a[i])}"/>`:'').join('')
    tip(`<strong>${esc(label(i))}${data[i].complete===false?' · 仅 '+data[i].n+' 个月':''}</strong>`+series.map((s,k)=>`<div><span style="color:${pointColor(s,arrays[k][i])}">${esc(s.label)}</span><b class="${s.tone?.(arrays[k][i])||(s.signed?direction(arrays[k][i]):'')}">${f(arrays[k][i],s.d??2,esc(s.unit||''))}</b></div>`).join(''),mx,my)
  })
}
function renderPhase(node,{data,xy}){
  const w=node.clientWidth,h=node.clientHeight, l=42,r=w-22,t=18,b=h-42
  if(!w)return
  const seal=xy==='seal'
  const xs=data.map(a=>a[seal?'sealDiff':'breadth']),ys=data.map(a=>a[seal?'promotionDiff':'avg'])
  const ax=seal?Math.ceil(Math.max(5,...xs.filter(valid).map(Math.abs))/5)*5:Math.min(50,Math.ceil(Math.max(10,...xs.filter(valid).map(v=>Math.abs(v-50)))/5)*5)
  const ay=Math.ceil(Math.max(1,...ys.filter(valid).map(Math.abs))*1.1)
  const cx=seal?0:50
  const x=v=>l+(v-cx+ax)*(r-l)/2/ax,y=v=>t+(ay-v)*(b-t)/2/ay
  let svg=`<rect x="${l}" y="${y(0)}" width="${(r-l)/2}" height="${(b-t)/2}" fill="${C.neg}" opacity=".07"/><rect x="${x(cx)}" y="${t}" width="${(r-l)/2}" height="${(b-t)/2}" fill="${C.pos}" opacity=".07"/>`
  for(let k=-2;k<=2;k++){
    const a=ax*k/2+cx,v=ay*k/2,c=k?'gridline':'axis'
    svg+=stroke(x(a),t,x(a),b,`class="${c}"`)+stroke(l,y(v),r,y(v),`class="${c}"`)+txt(x(a),b+16,a,'middle')+txt(l-7,y(v)+3,v,'end')
  }
  svg+=txt(l,t-6,seal?'晋级率变化 · 百分点':'昨封板平均收益 · %')+txt(r,h-3,seal?'封板率变化 · 百分点':'上涨占比 · %','end')
  const hits=[]
  data.forEach((d,i)=>{
    if(!valid(xs[i])||!valid(ys[i]))return
    const a=x(xs[i]),v=y(ys[i]),last=i===data.length-1,alpha=.28+.68*(i+1)/data.length
    if(i&&valid(xs[i-1])&&valid(ys[i-1]))svg+=stroke(x(xs[i-1]),y(ys[i-1]),a,v,`stroke="${C.blue}" stroke-width="1.6" opacity="${alpha}"`)
    if(last&&i&&valid(xs[i-1])&&valid(ys[i-1])){
      const dx=a-x(xs[i-1]),dy=v-y(ys[i-1]),length=Math.hypot(dx,dy)
      if(length>13){
        const vx=dx/length,vy=dy/length
        svg+=stroke(a-dx,v-dy,a,v,`stroke="${C.gold}" stroke-width="2"`)
        svg+=`<path d="M${a-vx*13+vy*4} ${v-vy*13-vx*4} L${a-vx*6} ${v-vy*6} L${a-vx*13-vy*4} ${v-vy*13+vx*4}" fill="none" stroke="${C.gold}" stroke-linecap="round" stroke-width="2"/>`
      }
    }
    if(last)svg+=`<circle cx="${a}" cy="${v}" r="10" fill="${C.gold}" opacity=".2"/>`
    svg+=`<circle cx="${a}" cy="${v}" r="${last?5:3.4}" fill="${last?C.gold:C.blue}" opacity="${alpha}"/>`
    hits.push({a,v,i})
  })
  if(!hits.length){node.innerHTML='<div class="emptyplot">尚无两轴都完整的观测</div>';return}
  node.innerHTML=`<svg width="${w}" height="${h}">${svg}<g class="cursor"></g></svg>`
  bind(node,hits.length,(px,py)=>hits.reduce((best,h,i)=>Math.hypot(px-h.a,py-h.v)<Math.hypot(px-hits[best].a,py-hits[best].v)?i:best,0),(k,mx,my)=>{
    const {a,v,i}=hits[k]
    node.querySelector('.cursor').innerHTML=`<circle cx="${a}" cy="${v}" r="7" stroke="#fff" fill="none"/>`
    tip(`<strong>${esc(data[i].day)}</strong><div>${seal?'封板率变化':'上涨占比'} <b class="${direction(xs[i]-cx)}">${f(xs[i],2,seal?' pp':'%')}</b></div><div>${seal?'晋级率变化':'昨封板平均收益'} <b class="${direction(ys[i])}">${f(ys[i],2,seal?' pp':'%')}</b></div>`,mx,my)
  })
}
export function draw(){
  charts.forEach((v,id)=>{const node=document.getElementById(id);if(node)(v.phase?renderPhase:renderPlot)(node,v)})
}
let pending
window.addEventListener('resize',()=>{clearTimeout(pending);pending=setTimeout(draw,80)})
window.addEventListener('scroll',hide,true)
document.addEventListener('pointerover',e=>{
  const target=e.target.closest('[data-tip]')
  if(!target)return
  tip(esc(target.dataset.tip).replaceAll('\n','<br>'),e.clientX,e.clientY)
  target.addEventListener('pointerleave',hide,{once:true})
})

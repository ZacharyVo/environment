import {S,D,$,icons,option,esc,draw,clearCharts,modal,note} from './ui.js'
import * as site from './pages.js'

const main=$('#main'),cache=new Map()
let archive, pending=0
const format=s=>s.slice(0,19).replace('T',' ')
async function loadPart(key){
  if(!/^[a-z]+-[a-f0-9]{32}$/.test(key))throw Error('数据索引失效')
  if(!cache.has(key)){
    if(cache.size>=120)cache.delete(cache.keys().next().value)
    const task=fetch('./data/'+key+'.json',{credentials:'omit'}).then(r=>{
      if(!r.ok)throw Error('数据文件不可用，请刷新页面')
      return r.json()
    }).catch(e=>{cache.delete(key);throw e})
    cache.set(key,task)
  }
  return cache.get(key)
}
function navigation(){
  const title=site.labels[S.page]
  $('#title').textContent=title
  document.title=title+' · ENVIRONMENT'
  $('#nav').innerHTML=Object.entries(site.labels).map(([key,label])=>
    `<a href="#${key}" ${key===S.page?'aria-current="page"':''}>${icons(key,19)}${label}</a>`).join('')
  if(innerWidth<=990){
    const active=$('#nav a[aria-current]')
    $('#nav').scrollLeft=Math.max(0,active.offsetLeft-32)
  }
}
function header(){
  const {days,release}=D,i=days.indexOf(S.date)
  $('#subtitle').textContent=S.date+'　周'+'日一二三四五六'[new Date(S.date+'T12:00:00').getDay()]
  $('#date-tools').innerHTML=`<button aria-label="上一日" data-day="${days[i-1]||''}" ${i<=0?'disabled':''}>${icons('prev',16)}</button>
    <label>${icons('history',16)}<select aria-label="观察日" id="date">${[...days].reverse().map(x=>option(x,x,S.date===x)).join('')}</select></label>
    <button aria-label="下一日" data-day="${days[i+1]||''}" ${i===days.length-1?'disabled':''}>${icons('next',16)}</button>`
  $('#source-state').innerHTML=`<div><i class="dot"></i> ${site.badge}</div><small>${days.length} 个观察日</small><small>更新 ${format(archive.built).slice(0,16)}</small>`
  const riskLink=$('#nav a[href="#risk"]')
  riskLink.querySelector('i')?.remove()
  if(innerWidth>990&&D.day.alerts)riskLink.insertAdjacentHTML('beforeend','<i>'+D.day.alerts+'</i>')
  $('#scope').innerHTML=site.status()+'<span>网站更新 '+format(archive.built)+'</span>'
  $('#release').textContent='归档完成 '+format(release.finished)+'　·　上海时间'
  const age=Math.floor((Date.now()-Date.parse(days.at(-1)+'T23:59:59+08:00'))/86400000)
  const delay=age>=3?'最新快照距今 '+age+' 天，请留意资料更新日期':''
  const reason=S.before?'严格回放至 '+esc(S.before):S.batch?'固定归档版本 '+format(release.finished):i<days.length-1?site.retrospective:delay
  $('#notice').innerHTML=reason?`<div class="notice">${reason} ${reason===delay?'':'<button class="link" data-cmd="latest">返回最新快照</button>'}</div>`:''
}
function render(){
  clearCharts()
  header()
  main.innerHTML=site.views[S.page]()
  const heat=main.querySelector('.heat-scroll')
  if(heat)heat.scrollLeft=heat.scrollWidth
  main.dataset.date=S.date
  main.dataset.ready=S.page
  main.removeAttribute('aria-busy')
  requestAnimationFrame(draw)
}
function message(text,kind){
  clearCharts()
  for(const selector of ['#scope','#date-tools','#subtitle','#notice','#release'])$(selector).textContent=''
  main.innerHTML=`<section class="panel empty"><h2>${esc(text)}</h2><button data-cmd="${kind==='empty'?'latest':'retry'}">${kind==='empty'?'返回最新版本':'刷新重试'}</button></section>`
  main.dataset.ready=kind
  main.removeAttribute('aria-busy')
}
async function load(){
  const id=++pending
  main.setAttribute('aria-busy','true')
  delete main.dataset.ready
  delete main.dataset.date
  navigation()
  try{
    if(!archive){
      const response=await fetch('./data/manifest.json',{cache:'no-cache',credentials:'omit'})
      if(!response.ok)throw Error('未找到数据清单')
      const catalog=await response.json()
      if(catalog.built!==document.body.dataset.version||catalog.mode!==document.body.dataset.mode||catalog.format!==1)throw Error('数据版本已更新，请刷新页面')
      archive=catalog
    }
    const sessions=archive.versions.map((r,i)=>({...r,id:String(i+1)})).reverse()
    const release=S.before?sessions.find(v=>v.finished<=S.before):S.batch?sessions.find(v=>v.id===S.batch):sessions[0]
    if(!release)return message('该时点尚无已完成的归档，无法严格回放','empty')
    const index=await loadPart(release.index)
    if(id!==pending)return
    const days=site.dates(index)
    const dt=S.date?days.findLast(d=>d<=S.date):days.at(-1)
    if(!dt)return message('该日期之前尚无已归档的交易日','empty')
    const data=await site.read(index,days,dt,loadPart)
    if(id!==pending)return
    S.date=dt
    Object.assign(D,{release,sessions,days,...data})
    render()
  }catch(e){
    if(id===pending)message('加载失败 · '+e.message,'error')
  }
}
function goDay(day){
  const selected=day||''
  Object.assign(S,{date:selected,month:selected.slice(0,7),cmp:''})
  $('#drawer').close()
  return load()
}
function route(){
  const page=location.hash.slice(1)
  if(page==='main')return main.focus()
  S.page=Object.hasOwn(site.views,page)?page:'overview'
  $('#drawer').close()
  window.scrollTo(0,0)
  load()
}
document.addEventListener('click',event=>{
  const btn=event.target.closest('button')
  if(!btn||btn.disabled)return
  const p=btn.dataset
  if(p.cmd==='close')return $('#drawer').close()
  if(p.cmd==='methods')return modal('数据来源与研究口径',site.info.map(note).join(''))
  if(p.cmd==='retry')return location.reload()
  if(p.cmd==='latest'){
    Object.assign(S,{batch:'',before:'',industry:'',related:'',sectorKey:''})
    return goDay('')
  }
  if(main.hasAttribute('aria-busy'))return
  if(site.click?.(p,{render,goDay,modal,load}))return
  if(p.day)return goDay(p.day)
  if(p.option&&Object.hasOwn(S,p.option)){
    S[p.option]=p.value
    if(p.option==='fundRange')return load()
    render()
  }
})
document.addEventListener('change',event=>{
  const el=event.target
  if(el.id==='date')return goDay(el.value)
  if(el.id==='industry-track'){S.industryTrack=el.value;return render()}
  site.change?.(el,render,goDay)
})
document.addEventListener('input',event=>site.input?.(event.target))
$('#drawer').addEventListener('click',e=>{if(e.target===$('#drawer')&&e.clientX<$('#drawer').getBoundingClientRect().left)$('#drawer').close()})
window.addEventListener('hashchange',route)
if(location.hash==='#main')location.hash='overview'
else route()

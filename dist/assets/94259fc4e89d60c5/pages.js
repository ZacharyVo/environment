import {S,D,esc,flows,risk,calendarView,futures} from './ui.js'
import {overview,sectors,ladder,marketClick,marketChange,marketInput} from './market.js'
import {macroView,bonds,creditView,showPeriod} from './economy.js'
import {nbsView} from './nbs.js'
export const labels={
  overview:'市场快照',sectors:'行业阶段',ladder:'涨停梯队',flow:'资金迁移',
  macro:'宏观流动性',credit:'信用与产业投资',bonds:'债券与信用',futures:'股指期货',
  risk:'风险传导',history:'历史日历',statistics:'宏观统计月报',investment:'固定资产投资',industry:'工业企业财务'
}
export const views={
  overview,sectors,ladder,flow:flows,macro:macroView,credit:creditView,bonds,futures,risk,history:calendarView,
  statistics:nbsView,investment:nbsView,industry:nbsView
}
export const retrospective='历史重构 · 市场数据按所选归档版本展示'
export const badge='公开研究快照'
export const info=[
  '市场成交与行业指数来自通达信盘后包，涨停名单与两融来自东方财富，ETF 份额来自上交所，期货和期权来自中金所。',
  '宏观与利率来源包括人民银行、国家统计局、财政部、中债与中国货币网。投资和工业企业财务月报引自国家统计局网站 www.stats.gov.cn。',
  '观察日用于回看当时的市场。各项数据的统计期、披露时间、采集时间分别标示。历史日历支持固定归档版本和按上海时间回放。',
  '空值表示缺测。涨停股仅列示当日公开统计。数据仅供研究。'
]
const monthly=()=>views[S.page]===nbsView
export function dates(index){
  const days=Object.keys(index.daily)
  return monthly()?[...new Set([...days,...Object.keys(index.nbs)])].sort():days
}
export function status(){
  if(monthly()){
    const s=D.nbs.series
    return '<strong>国家统计局</strong><span>投资 '+esc(s.fai.at(-1)?.period||'未披露')+'　工业 '+esc(s.industry.at(-1)?.period||'未披露')+'</span>'
  }
  const time=value=>esc(value?.slice(0,19).replace('T',' ')||'缺测')
  return '<span>盘后资料取得 '+time(D.day.fetched)+'</span><span>日报归档 '+time(D.day.published)+'</span>'
}
export async function read(index,days,dt,get){
  if(monthly()){
    const last=Object.keys(index.nbs).findLast(d=>d<=dt)
    const nbs=last?await get(index.nbs[last]):{source:'国家统计局',series:{fai:[],industry:[]}}
    return {day:{day:dt},nbs}
  }
  const row=index.daily[dt],pos=days.indexOf(dt),page=S.page
  const end=pos+1
  const slice=(n)=>days.slice(Math.max(0,end-n),end)
  async function months(kind,n){
    const wanted=slice(n)
    const names=[...new Set(wanted.map(x=>index.months[x.slice(0,7)][kind]))]
    return (await Promise.all(names.map(get))).flat().filter(x=>x.day>=wanted[0]&&x.day<=dt)
  }
  const [detail,trend,rotation,study,calendar,economy]=await Promise.all([
    get(row.detail),months('trend',page==='flow'?+S.fundRange:['overview','futures'].includes(page)?60:20),
    months('rotation',['overview','sectors','ladder'].includes(page)?20:1),
    page==='overview'?get(row.study):null,page==='history'?get(index.calendar):null,
    ['macro','credit','bonds'].includes(page)?get(row.economy):null])
  const day={...trend.at(-1),...rotation.at(-1),...detail,size:{...trend.at(-1).size,baskets:detail.baskets}}
  const eco=economy?.parts?Object.assign({},...await Promise.all(economy.parts.map(get))):economy
  return {...study,day,trend,rotation,calendar,economy:eco}
}
export function click(p,ctx){
  if(marketClick(p,ctx))return true
  if(p.period)showPeriod(p.period)
  else if(p.month){S.month=p.month;ctx.render()}
  else if(p.cmd==='asof'){
    const v=document.querySelector('#asof').value
    if(v){S.before=v+':59.999+08:00';S.batch='';ctx.goDay('')}
  }else return false
  return true
}
export function change(el,render,goDay){
  if(marketChange(el,render))return
  if(el.id==='batch'){S.batch=el.value;S.before='';return goDay('')}
  if(el.id==='credit-time')S.creditCut=el.value
  else if(el.id==='month')S.month=el.value
  else if(el.id==='compare')S.cmp=el.value
  else return
  render()
}
export const input=marketInput

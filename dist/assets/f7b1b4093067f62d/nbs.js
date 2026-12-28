import {S,D,C,esc,f,signed,valid,chg,direction,switcher,pill,panel,metric,plot,line,table,expander,note} from './ui.js'

const ytd = period => period ? period.slice(0,4)+' 年 1—'+Number(period.slice(-2))+' 月' : '暂无数据'
const clock = value => esc(value?.slice(0,19).replace('T',' ') || '—')
const sample = rows => rows.slice(S.creditSpan==='quarter'?-3:S.creditSpan==='year'?-12:0)
const recent = rows => rows.at(-1) || {}
const reverse = rows => [...rows].reverse()
const percent = v => chg(v,1,'%')
const headline = (value,unit) => unit==='%' ? signed(value) : f(value)
const prices = (name,key,color) => ({...line(name,r=>r[key],color,'%'),signed:true,d:1})
const investmentFields = [
 ['all','全国投资（不含农户）'],['nonstate','民间投资'],['infra','基础设施投资'],
 ['equipment','设备工器具购置'],['construction','建筑安装工程'],['electronics','电子设备制造'],
 ['info','信息传输业'],['utilities','电热气水供应']
]
const day = row => `<button class="link" data-day="${esc(row.available.slice(0,10))}">${esc(row.available.slice(0,10))}</button>`
const foot = r => `<div class="chart-foot"><span>${ytd(r.period)} · ${r.revision?'修订于':'发布于'} ${day(r)}</span><span>国家统计局</span></div>`
const empty = name => panel(name,note('截至所选日期，尚无可见的月度数据。'))
const dated = rows => rows.length ? pill(recent(rows).period,'info') : pill('未披露')

function card(rows,key,name,unit='%',tone) {
  const value = recent(rows)[key]
  const prev = rows.at(-2)
  const delta = valid(prev?.[key]) && valid(value) ? value-prev[key] : null
  const compare = valid(delta) ? `较上期 ${chg(delta,1,unit==='%'||unit==='占比'?' 个百分点':' 天')}` : '无可比前值'
  return metric(name,headline(value,unit),unit==='占比'?'%':unit,
    `<div>${ytd(recent(rows).period)}</div><div>${compare}</div>`,
    sample(rows).map(r=>r[key]),tone||direction(value))
}
function cards(items) {
  return `<div class="metrics cr-metrics">${items.join('')}</div>`
}

function capital(rows) {
  if (!rows.length) return empty('固定资产投资')
  const r=recent(rows)
  return panel('固定资产投资',plot(sample(rows),[
    prices('全国投资','all',C.blue),prices('民间投资','nonstate',C.violet),
    prices('设备购置','equipment',C.gold)],{h:216,zero:true})+foot(r),
    dated(rows),'累计同比 · %　全国投资不含农户')
}
function profits(rows) {
  if (!rows.length) return empty('工业企业利润')
  return panel('工业企业利润',plot(sample(rows),[
    prices('全国利润','profitGrowth',C.blue),prices('行业中位数','median',C.gold)],{h:216,zero:true})+foot(recent(rows)),
    dated(rows),'累计同比 · %　规模以上工业企业')
}

function groups(rows) {
  if (!rows.length) return ''
  const r=recent(rows)
  const max=Math.max(1,...investmentFields.map(([key])=>Math.abs(r[key]??0)))
  const bars=investmentFields.map(([key,label])=>{
    const x=r[key], w=valid(x)?47*Math.abs(x)/max:0
    return `<div class="cr-bar"><span>${label}</span>
      <div><i class="${direction(x)}" style="left:${x<0?50-w:50}%;width:${w}%"></i></div>
      <strong>${percent(x)}</strong></div>`
  }).join('')
  return panel('产业投资对比',`<div class="cr-bars nbs-bars">${bars}</div>`+
    note('电子设备制造指计算机、通信和其他电子设备制造业。基建口径为'+esc(r.scope||'见当期主表')+'。各分类有交叉，不能直接相加。'),
    dated(rows),ytd(r.period)+' · 累计同比，按零线区分升降')
}
function spread(rows) {
  if (!rows.length) return ''
  const r=recent(rows)
  const dist=[['positive','增长','pos'],['zero','持平','flat'],['negative','下降','neg']]
  const segments=dist.map(([k,,tone])=>`<i class="${tone}" style="width:${r.valid?100*r[k]/r.valid:0}%"></i>`).join('')
  const body=`<div class="cr-ratio"><b>${f(r.breadth,1,'%')}</b><span>利润同比增长行业占比</span></div>
    <div class="cr-segments">${segments}</div>
    <div class="cr-key">${dist.map(([k,t,c])=>`<span>${t} <b class="${c}">${f(r[k],0)}</b></span>`).join('')}</div>`+
    table(['指标','本期','上期','同比变化'],[['回收期','days'],['存货周转','inventory']].map(([t,k])=>
      [t,f(r[k]),f(rows.at(-2)?.[k]),chg(r[k+'Change'],1,' 天')]))+
    note(`共 ${r.count} 个行业，可比同比 ${r.valid} 个。扭亏 ${r.turn} 个，转亏 ${r.loss} 个。持平计入分母，无可比数据的行业单列。`)
  return panel('利润分布与周转天数',body,dated(rows),ytd(r.period)+' · 规模以上工业企业')
}

function investment(rows) {
  if (!rows.length) return empty('固定资产投资')
  const head=cards([card(rows,'all','全国投资同比'),card(rows,'nonstate','民间投资同比'),
    card(rows,'infra','基建投资同比'),card(rows,'equipment','设备购置同比')])
  const fields=investmentFields.slice(3)
  const last=recent(rows), history=reverse(sample(rows))
  const details=table(['统计月','基建范围',...investmentFields.map(([,label])=>label),'披露日'],history.map(r=>
    [r.period,esc(r.scope||'—'),...investmentFields.map(([key])=>percent(r[key])),day(r)]))
  return head+`<div class="grid">${capital(rows)}${groups(rows)}</div>`+
    panel('投资分类走势',plot(sample(rows),fields.map(([key,label],i)=>
      prices(label,key,[C.blue,C.violet,C.gold,C.amber,'#77cfed'][i])),{h:245,zero:true})+foot(last),
      dated(rows),'按统计期比较 · 累计同比，%')+
    panel('各期投资增速',details+note('基础设施投资的行业范围随统计发布调整。比较历史数据时请留意表内的基建范围。'),
      pill(history.length+' 期'),'点击披露日查看当时公开的资料')
}

function industry(rows) {
  if (!rows.length) return empty('工业企业利润')
  const r=recent(rows)
  const head=cards([card(rows,'profitGrowth','全国利润同比'),card(rows,'breadth','增长行业占比','占比','blue'),
    card(rows,'days','应收账款平均回收期','天','gold'),card(rows,'inventory','产成品存货周转','天','violet')])
  const order=[['profitGrowth','利润同比'],['revenueGrowth','营收同比'],['profit','利润'],['revenue','营收']]
  const items=[...r.industries].sort((a,b)=>(b[S.industryOrder]??-Infinity)-(a[S.industryOrder]??-Infinity))
  const choice=items.find(x=>x.name===S.industryTrack)||items[0]
  const select=`<select id="industry-track" aria-label="选择工业行业">${items.map(v=>
    `<option value="${esc(v.name)}" ${choice===v?'selected':''}>${esc(v.name)}</option>`).join('')}</select>`
  const history=sample(rows).map(x=>({period:x.period,...x.industries.find(v=>v.name===choice.name)}))
  const detail=items.map(x=>[
    `<button class="link" data-option="industryTrack" data-value="${esc(x.name)}" aria-pressed="${x===choice}">${esc(x.name)}</button>`,
    f(x.revenue),percent(x.revenueGrowth),f(x.profit),x.status?pill(x.status,'gold'):percent(x.profitGrowth)])
  const comparison=panel('行业历史对比',plot(history,[prices('营业收入','revenueGrowth',C.blue),prices('利润','profitGrowth',C.gold)],
      {h:214,zero:true})+expander('查看各期金额与增速',table(['统计月','营业收入','同比','利润','同比'],
        reverse(history).map(v=>[v.period,f(v.revenue),percent(v.revenueGrowth),f(v.profit),v.status?pill(v.status,'gold'):percent(v.profitGrowth)]))),
    select,'累计同比 · %　金额单位为亿元')
  const recovery=panel('回收期与库存',plot(sample(rows),[
    line('应收账款回收期',x=>x.days,C.blue,'天'),line('产成品存货周转',x=>x.inventory,C.violet,'天')],{h:214})+
    expander('查看各期变化',table(['统计月','回收期','同比变化','周转天数','同比变化','披露日'],
      reverse(sample(rows)).map(x=>[x.period,f(x.days),chg(x.daysChange),f(x.inventory),chg(x.inventoryChange),day(x)]))),
    dated(rows),'期末观测 · 天')
  return head+`<div class="grid">${profits(rows)}${spread(rows)}</div><div class="grid">${comparison}${recovery}</div>`+
    panel('工业行业排名',`<div class="nbs-rank">${table(['行业','营业收入','同比','利润','同比'],detail)}</div>`,
      switcher('industryOrder',order),ytd(r.period)+' · 亿元，按所选列降序排列。点击行业名称切换上方历史图。')
}

function disclosures(fai,industry) {
  const entries=[...fai.map(r=>[r,'固定资产投资']),...industry.map(r=>[r,'规上工业财务'])]
    .sort((a,b)=>b[0].available.localeCompare(a[0].available))
  return panel('统计期与披露时间',expander('查看各期发布与采集记录',table(
    ['数据组','统计期','披露时间','回放可用时间','采集时间','版本'],
    entries.map(([r,name])=>[name,r.period,clock(r.published),clock(r.available),clock(r.fetched),r.revision?'修订':'初次收录'])))+
    note('数据来源为国家统计局。统计局合并发布的 1—2 月数据归入 2 月，不拆分。每个数据组使用观察日已经披露的最近一期，修订从取得该版本起生效。横杠代表缺测。'),
    pill('北京时间'),'统计期、对外披露与采集时间分别列示')
}

export function nbsView() {
  const {fai,industry:companies}=D.nbs.series
  const controls=`<div class="cr-controls"><div>${pill(esc(D.nbs.source),'info')}<small>截至 ${esc(D.day.day)} 的披露</small></div>
    ${switcher('creditSpan',[['quarter','近 3 期'],['year','近 12 期'],['all','全部']])}</div>`
  if(S.page==='investment')return controls+investment(fai)+disclosures(fai,[])
  if(S.page==='industry')return controls+industry(companies)+disclosures([],companies)
  return controls+cards([card(fai,'all','全国固定资产投资同比'),card(fai,'equipment','设备购置同比'),
    card(companies,'profitGrowth','工业利润同比'),card(companies,'days','应收账款平均回收期','天','gold')])+
    `<div class="grid">${capital(fai)}${profits(companies)}</div><div class="grid">${groups(fai)}${spread(companies)}</div>`+
    disclosures(fai,companies)
}

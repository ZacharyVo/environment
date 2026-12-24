import {S,D,C,esc,f,signed,valid,chg,direction,switcher,pill,panel,metric,plot,line,table,expander,note,modal} from './ui.js'

const choosePeriod = () => switcher('period',[['quarter','季度'],['year','年度']])
const scale = v => valid(v)?v/10000:null
const isSpread = k => ['spread','slope','creditSpread'].includes(k)
const pct = v => f(v,1,'%')
const colored = v => `<span class="${direction(v)}">${pct(v)}</span>`
const published = v => v?esc(clock(v)):'—'

function monthlyTable(items){
  return table(['统计月','社融 / 亿元','政府债券','人民币贷款','企业债券','股票融资','信托贷款','委托贷款','未贴现银行承兑汇票','M0 同比','M1 同比','M2 同比','货币日历标注日','货币采集','社融采集'],items.map(r=>[
    r.period+(r.revised?' '+pill('修订','gold'):''),...[r.total,r.public,r.loans,r.corporate,r.equity,r.trust,r.entrusted,r.bills].map(v=>f(v,0)),
    colored(r.m0),colored(r.m1),colored(r.m2),r.released?.slice(0,10)||'—',published(r.moneyFetched),published(r.creditFetched)
  ]))
}

export function showPeriod(label){
  const [year,q]=label.split(' Q')
  const values=D.economy.months.filter(x=>x.period.startsWith(year+'-')&&(!q||Math.ceil(Number(x.period.slice(-2))/3)===Number(q)))
  modal(esc(label)+' · 同期数据',monthlyTable(values))
}

function horizon(){
  return S.period==='quarter'?'63':'252'
}
function periods(){
  return D.economy.periods[S.period].slice(S.period==='quarter'?-12:-8)
}
function storySection(story){
  if(!story.notes.length)return note('宏观数据待披露。')
  return panel(esc(story.summary),story.notes.map(n=>`<div class="macro-note"><b>${esc(n.title)}</b><span>${esc(n.body)}</span></div>`).join(''),pill('按实际统计期'))
}

export function macroView(){
  const m=D.economy,q=S.period==='quarter',n=horizon(),key=q?3:12
  const a=recent(m.months.filter(r=>valid(r.m2))),c=recent(m.months.filter(r=>valid(r.total)))
  const latest=m.windows[n].fr,diff=c['total'+key+'Diff'],sum=c['total'+key],rows=periods()
  const capital=[{label:'社融增量',get:v=>scale(v.total),bar:true,color:C.blue,unit:' 万亿'},
    line('完整期剔除政府债后',v=>v.complete?scale(v.exPublic):null,C.gold,' 万亿')]
  return `<div class="cr-controls"><div>${pill('宏观供给','info')}<small>货币增速、融资增量和资金价格</small></div>${choosePeriod()}</div>
   <div class="metrics cr-metrics">
     ${metric('M2 同比',f(a.m2),'%',`${a.period||'未披露'} · 月变 ${chg(a.m2Change,1,' pp')}`,m.months.slice(-12).map(x=>x.m2),direction(a.m2))}
     ${metric('M1 − M2 增速差',signed(a.gap),'pp',`${a.period||'—'} · 新口径`,m.months.slice(-12).map(x=>x.gap),direction(a.gap))}
     ${metric(`近 ${key} 月社融`,f(scale(sum),2),'万亿',`${c.period||'—'} · 同比变化 ${chg(scale(diff),2,' 万亿')}`)}
     ${metric('FR007 定盘',f(latest.value,2),'%',`${latest.end||'—'} · 窗口 ${chg(latest.change,1,' bp')}`,m.rates.slice(-Number(n)).map(x=>x.fr),'gold')}
   </div>
   ${storySection(m.stories[n])}
   <div class="grid">
    ${panel(`自然${q?'季度':'年度'}社融 · 万亿元`,plot(rows,capital,{h:220})+note('橙柱表示期间未完整，折线只连接完整期。同比变化只对比相同月份。'),'',`人民银行社融增量表 · ${rows.length} 个期间`)}
    ${panel('货币增速 · %',plot(m.months.slice(q?-18:-48),[{...line('M2 同比',v=>v.m2),signed:true},{...line('M1 同比',v=>v.m1,C.violet),signed:true}],{h:220})+note('按宏观日历实际公布值列示，M1 自 2025 年起展示新口径。'),'','按统计月份排列，不累计同比增速')}
   </div>
   ${panel('融资结构与同期变化',table(['期间','社融覆盖','社融增量','同比变化','人民币贷款','政府债券','企业债券','剔除政府债后同比变化','M2 月份','M2 同比'],reverse(rows).map(r=>[
    `<button class="link" data-period="${r.label}">${r.label}</button>`,pill(r.n+'/'+r.expected+' 月',r.complete?'info':'gold'),f(r.total,0),chg(r.totalDiff,0),f(r.loans,0),f(r.public,0),f(r.corporate,0),chg(r.exPublicDiff,0),r.moneyThrough||'—',colored(r.m2)
   ]))+note('点击期间查看逐月数据。政府债券以外的社融仍包含多种融资渠道。当前表按统计期回溯，部分初值来自事后补录，不能据此认定当日已经获知。'),choosePeriod(),'金额为亿元，货币增速取期内最近有值月份')}
   ${panel('逐月指标',expander('查看月度观察、标注时间和采集时间',monthlyTable(reverse(m.months)))+
      note('货币日历标注时间只约束对应月份，不能替代社融真实公布时刻。需按实际可用时点查看社融时，请使用信用与产业投资页面。'))}
   ${funding(false)}`
}

function funding(detailed){
  const m=D.economy,n=horizon(),rates=m.rates.slice(-Number(n)),last=recent(m.lpr)
  const families={
    fr:[line('FR007',v=>v.fr),line('FDR007',v=>v.fdr,C.violet)],
    gov:[line('10 年国债',v=>v.gov10),line('1 年国债',v=>v.gov1,C.violet)],
    spread:[line('FR007 − FDR007',v=>v.spread,C.blue,' bp'),line('AAA 中短票 − 国债 · 3Y',v=>v.creditSpread,C.amber,' bp')],
    slope:[line('10Y − 1Y 国债',v=>v.slope,C.blue,' bp',true)]
  }
  const labels={fr:'FR007',fdr:'FDR007',spread:'分层价差',gov1:'1 年国债',gov10:'10 年国债',slope:'期限利差',creditSpread:'信用利差'}
  const buttons=switcher('rateMode',[['fr','回购'],['gov','国债'],['spread','分层与信用'],['slope','期限']])
  const detail=table(['日期','FR007','FDR007','定盘差 bp','1 年国债','3 年国债','10 年国债','期限 bp','3 年 AAA 中短票','3 年 AAA 银行','中短票 − 国债 bp','中短票 − 银行 bp'],
    reverse(rates).map(v=>[v.day,f(v.fr,4,'%'),f(v.fdr,4,'%'),f(v.spread,2),f(v.gov1,4,'%'),f(v.gov3,4,'%'),f(v.gov10,4,'%'),f(v.slope,2),
      f(v.corp3,4,'%'),f(v.bank3,4,'%'),f(v.creditSpread,2),f(v.bankSpread,2)]))
  return panel(`资金价格 · 近 ${n} 个交易日`,plot(rates,families[S.rateMode],{h:238})+
    table(['变量','末日','最新值','首尾 Δ bp','窗口均值','最低','最高','百分位','样本日数'],Object.entries(m.windows[n]).map(([k,v])=>{
      const u=isSpread(k)?' bp':'%',digits=isSpread(k)?2:4
      return [labels[k],v.end||'—',f(v.value,digits,u),chg(v.change,1),f(v.avg,digits,u),f(v.low,digits,u),f(v.high,digits,u),pct(v.rank),v.n]
    }))+note('按 A 股交易日对齐，缺口保留。首尾变化取窗口内首末有效值，少于 20 个样本不列百分位。FR007 与 FDR007 都是回购定盘利率，DR007 为另一统计口径，当前没有对应序列。')+
    expander('每日利率与利差明细',detail),buttons,'中国货币网与中债 · 定盘与收益率为 %，利差为基点')+
    panel('分期资金价格',table(['期间','FR007','FDR007','分层 bp','国债 1Y','国债 10Y','期限 bp','信用 bp','FR / 国债日数'],reverse(periods()).map(v=>[
      v.label,f(v.fr,2,'%'),f(v.fdr,2,'%'),f(v.spread),f(v.gov1,2,'%'),f(v.gov10,2,'%'),f(v.slope),f(v.creditSpread),v.rateN.fr+' / '+v.rateN.gov10
    ]))+note('分期均值按各自市场有效日统计。分层为 FR007 减 FDR007，期限为 10 年减 1 年国债，信用为 3 年 AAA 中短票减同期限国债。利差采用同日观测。')+
    (last.date?note(`最新 LPR 报价日 ${last.date}，1 年 ${f(last.one,2,'%')}，5 年以上 ${f(last.five,2,'%')}`):'')+
    (detailed?expander('历史贷款市场报价利率',table(['报价日','1 年','5 年以上'],reverse(m.lpr).map(r=>[r.date,f(r.one,2,'%'),f(r.five,2,'%')]))):''),
    choosePeriod(),'自然期有效观测日均值')
}

export function bonds(){
  const m=D.economy,n=horizon(),rows=m.rates.slice(-Number(n)),last=recent(m.curves),before=m.curves.at(-2)
  const metrics=[['gov10','10 年国债','blue'],['slope','国债期限利差','gold'],['creditSpread','AAA 中短票 − 国债','violet'],['spread','定盘差','amber']]
    .map(([k,title,color])=>{const r=m.windows[n][k]
      return metric(title,f(r.value,isSpread(k)?2:4),isSpread(k)?'bp':'%',`${r.end||'缺测'} · 窗口 ${chg(r.change,1,' bp')}`,rows.map(x=>x[k]),color)}).join('')
  const tenor=['3m','1y','3y','5y','10y','30y']
  const curves=tenor.map((key,i)=>({label:['3 月','1 年','3 年','5 年','10 年','30 年'][i],
    gov:last.gov?.[key],corp:last.corp?.[key],bank:last.bank?.[key],before:before?.gov[key]}))
  return `<div class="cr-controls"><small>${n} 个交易日 · 同日利率与利差</small>${choosePeriod()}</div>
    <div class="metrics cr-metrics">${metrics}</div><div class="grid">`+
   panel('收益率曲线',plot(curves,[line('国债',r=>r.gov),line('AAA 中短票',r=>r.corp,C.violet),
     line('AAA 银行普通债',r=>r.bank,C.gold),...(before?[{...line('前期国债',r=>r.before,C.dim),dash:true}]:[])],{h:220})+
     note('各期限等距排列。缺失的期限不插值。'+(before?'上一有效日为 '+before.day+'。':'')),pill(last.day||'缺测'),'中债 · 到期收益率，%')+
   panel('三年期利差',plot(rows,[line('AAA 中短票 − 国债',r=>r.creditSpread,C.blue,' bp'),line('AAA 中短票 − AAA 银行',r=>r.bankSpread,C.gold,' bp')],{h:220,zero:true})+
     note('两组利差的对照券种不同，均采用同期限、同日收益率。'),pill(n+' 日'),'中债 · 基点')+
   '</div>'+funding(true)
}

const recent = (rows, n=0) => rows.at(-1-n) || {}
const difference = (x,y) => valid(x)&&valid(y) ? Math.round((x-y)*1e7)/1e7 : null
const clock = value => value?.slice(0,19).replace('T',' ') || '时刻未核实'
const change = (a,b,d=1,unit='') => chg(difference(a,b),d,unit)

const amount = n => f(n,0)
const deltaAmount = n => chg(n,0)
const reverse = rows => [...rows].reverse()
const period = ym => ym?.endsWith('-02') ? ym.slice(0,4)+'年 1—2 月' : ym || '—'
const ytd = ym => ym ? ym.slice(0,4)+'年 1—'+Number(ym.slice(5))+' 月' : '—'
const percent = x => chg(x,1,'%')
const trend = (key,color,label,unit,bar=false) => ({get:r=>r[key],color,label,unit,bar,d:unit==='亿元'?0:2})
const previousMonth = ym => {
  if(!ym)return ''
  const [y,m]=ym.split('-').map(Number)
  return m===1?(y-1)+'-12':y+'-'+String(m-1).padStart(2,'0')
}

const names={
 tools:'央行工具投放',loans:'人民币贷款与存款',fai:'固定资产投资',fai_note:'投资司解读',
 industry:'工业利润',local:'地方债',pmi:'采购经理指数',credit:'新增社融',policy:'政策公告'
}
const labels={
 business:'企事业单位中长期贷款',bills:'票据融资',household:'住户中长期贷款',fiscal:'财政性存款',
 all:'全国固定资产投资（不含农户）',nonstate:'民间投资',infra:'基础设施投资',equipment:'设备工器具购置',
 construction:'建筑安装工程',electronics:'计算机、通信和其他电子设备制造业',info:'信息传输业',
 internet:'互联网和相关服务业',power:'电力供应业',utilities:'电力、热力、燃气及水生产和供应业',
 new:'新增债',newGeneral:'新增一般债',newSpecial:'新增专项债',refinance:'再融资债',
 refGeneral:'再融资一般债',refSpecial:'再融资专项债',issued:'发行合计',principal:'到期本金',interest:'付息',
 large:'大型 PMI',medium:'中型 PMI',small:'小型 PMI',manufacturing:'制造业 PMI',
 nonmanufacturing:'非制造业商务活动指数',composite:'综合 PMI 产出指数'
}
export function creditView(){
 const state=S,{days,bulletins,fixings}=D.economy
 const selectedTime=({after:'23:59:59.999',close:'15:00:00.000'})[S.creditCut]||S.creditCut+':00.000'
 const replayTime=S.before?.startsWith(D.day.day+'T')?S.before.slice(11,23):'23:59:59.999'
 const at=selectedTime<replayTime?selectedTime:replayTime
 const cutoff=D.day.day+'T'+at
 const select=choices=>recent(choices.filter(r=>r.at<=at))
 const {series,events}=select(bulletins)
 const changes=[]
 if(days.length){
   Object.entries(series).forEach(([topic,rows])=>rows.forEach(r=>{
     if(r.published&&r.available.slice(0,10)>=days[0]&&(r.revision||r.published.slice(0,10)>=days[0]))
       changes.push({topic,period:r.period,when:r.available,text:r.revision?'修订':r.changed?'分类变化':'发布'})
   }))
   events.forEach(r=>{
     if(r.available.slice(0,10)>=days[0])changes.push({topic:'policy',period:r.period,when:r.available,text:r.instrument+' · '+r.kind})
   })
   changes.sort((a,b)=>b.when.localeCompare(a.when))
 }
 const data={days,changes,rates:select(fixings).rates}
 const short=state.creditSpan==='20', n=state.creditSpan==='quarter'?3:12
 const windowTitle=short?'近 20 个交易日':n===3?'近一季':'近一年'
 const slice=rows=>short?rows.filter(r=>data.days.length&&r.available?.slice(0,10)>=data.days[0]):rows.slice(-n)
 const latest=k=>recent(series[k])
 const matching=(k,ym)=>series[k].find(x=>x.period===ym)||{}
 const previous=(k,ym)=>{
   let prev=previousMonth(ym)
   if(['fai','fai_note','industry'].includes(k)&&ym?.endsWith('-02'))prev=previousMonth(prev)
   return matching(k,prev)
 }

 const badge=k=>series[k]?.length===0?pill('未披露','gold'):''
 const source=r=>r?.available?clock(r.available):'—'
 const stamp=r=>r?.period?`${r.published?'发布 '+clock(r.published):'首取 '+clock(r.fetched)}${r.revision?' · 修订于 '+clock(r.available):''}`:'尚无可用记录'
 const origin=(k,r=latest(k))=>`<div class="cr-origin">${badge(k)}<span>${names[k]} · ${esc(stamp(r))}</span></div>`
 function controls(){
  const current=state.creditCut.includes(':')
  return `<div class="cr-controls">
   <div>${switcher('creditCut',[['close','截至收盘'],['after','盘后复盘']])}
    <label class="cr-clock ${current?'custom':''}">北京时间 <input type="time" id="credit-time" value="${esc(cutoff.slice(11,16))}" aria-label="自选北京时间"></label></div>

   <div>${switcher('creditSpan',[['20','20 日'],['quarter','一季'],['year','一年']])}</div>
  </div>`
 }
 function card(k,key,label,unit,d,tone,isFlow=false){
   const rows=series[k],r=latest(k),prev=previous(k,r.period),u=unit==='%'?' 点':''
   const shown=valid(r[key])?(isFlow?signed(r[key],d):f(r[key],d)):'—'
   const sub=`<div class="cr-period">${esc(k==='fai'?ytd(r.period):r.period||'尚未发布')} ${badge(k)}</div>
    <div>前值 ${f(prev[key],d)} <span>变化 ${change(r[key],prev[key],d,u)}</span></div>

    <div class="cr-asof">${esc(stamp(r))}</div>`
   return metric(label,shown,unit,sub,rows.slice(-12).map(x=>x[key]),tone)
 }
 function summaries(){
  return `<div class="metrics cr-metrics">${card('tools','psl','PSL 净投放','亿元',0,'blue',true)}
    ${card('credit','exPublic3','近三月社融 · 剔除政府债','亿元',0,'gold')}
    ${card('fai','equipment','设备购置累计同比','%',1,'violet',true)}
    ${card('industry','days','工业应收账款回收期','天',1,'amber')}</div>`
 }
 function news(){
  if(!short)return ''
  const seen=data.changes.map(c=>`<article><time>${esc(clock(c.when).slice(5,16))}</time><strong>${esc(names[c.topic])}</strong>

    <small>${esc(c.text)}</small><small>${esc(c.period)}</small></article>`).join('')
  return panel('新公告与变更',`<div class="cr-news">${seen||'<small>此窗口没有可核实的新发布。</small>'}</div>`,
    pill(data.changes.length+' 条','info'),data.days.length?data.days[0]+' 至 '+cutoff.slice(0,10)+' · 按披露或修订时刻记录一次':'交易日历不足')
 }
 function social(){
  const x=latest('credit'),rows=series.credit.slice(-n)
  const plotHtml=plot(rows,[trend('public',C.blue,'政府债净融资','亿元',true),trend('exPublic',C.gold,'剔除政府债','亿元',true),
    trend('total',C.violet,'社融增量','亿元')],{h:205,zero:true})
  const caution=x.share3>100||rows.some(r=>r.share>100)?note('占比超过 100% 时，其他融资合计为负。剔除政府债后仍含国企等融资。'):note('剔除政府债后仍含国企等融资。三个月合计只采用连续月份。')
  const details=table(['统计月','社融','政府债','剔除后','政府债占比','人民币贷款','企业债','可用时间'],reverse(rows).map(r=>[
    r.period,amount(r.total),amount(r.public),deltaAmount(r.exPublic),f(r.share,2,'%'),amount(r.loans),amount(r.corporate),source(r)]))+
    table(['连续三个月','本期','上年同期','同比增减','同比增速'],[['total3','社融'],['public3','政府债'],['exPublic3','剔除后']].map(([key,title])=>
    [title,amount(x[key]),amount(x[key+'Base']),deltaAmount(x[key+'Diff']),chg(x[key+'Yoy'],2,'%')]))+

    note('同比多增或少增以亿元计。基数非正时不报增速。年表只从取得相应版本后可见。')
  return panel('新增社融构成',plotHtml+`<div class="chart-foot"><span>近三月政府债占比 <b>${f(x.share3,2,'%')}</b></span>
    <span>剔除后同比 ${chg(x.exPublic3Yoy,2,'%')}</span></div>${origin('credit')}`+
    expander('社融分项与三个月同比',details+caution),pill(x.period||'历史可用性受限'),windowTitle+' · 月度增量，亿元')
 }
 function investment(){
   const main=latest('fai'),comment=matching('fai_note',main.period)
   const rows=['all','nonstate','infra','equipment','construction','electronics','info','internet','power','utilities'].map(key=>{
    const r=valid(main[key])?main:comment
    const last=previous(r===main?'fai':'fai_note',main.period)
    return {key,x:r[key],prev:last[key],r}
   })
   const picked=rows.filter(r=>['equipment','electronics','info','internet','power','utilities'].includes(r.key))
   const max=Math.max(1,...picked.map(r=>Math.abs(r.x||0)))
   const label={electronics:'电子设备制造',utilities:'电热气水供应',equipment:'设备工器具购置',internet:'互联网相关服务'}
   const bars=picked.map(({key,x})=>{
     const width=valid(x)?47*Math.abs(x)/max:0
     return `<div class="cr-bar"><span title="${esc(labels[key])}">${esc(label[key]||labels[key])}</span>
       <div><i class="${direction(x)}" style="left:${x<0?50-width:50}%;width:${width}%"></i></div>
       <strong>${valid(x)?percent(x):'<small>未披露</small>'}</strong></div>`
   }).join('')
   const full=table(['分类','累计同比','前值','变化（百分点）','出处'],rows.map(({key,x,prev,r})=>[

    esc(labels[key]),valid(x)?percent(x):'本期未披露',f(prev,1,'%'),change(x,prev),r.period&&valid(x)?(r===main?'主表':'解读'):'—']))+
    note('电力供应业与电热气水供应大类分列，分类有交叉，不可相加。基建口径为'+esc(main.scope||'见当期原文')+'。')
   return panel('产业投资对比',`<div class="cr-bars">${bars}</div><div class="chart-foot"><span>全国 ${percent(main.all)}</span>
    <span>民间 ${percent(main.nonstate)}</span><span>基建 ${percent(main.infra)}</span></div>`+origin('fai')+
    (comment.period?origin('fai_note',comment):`<small>本期解读尚无可用记录 ${badge('fai_note')}</small>`)+
    expander('全部分类与前值',full),pill(main.period?period(main.period):'尚未发布'),'年内累计同比 · 以零为中线')
 }
 function industry(){
   const x=latest('industry'),prev=previous('industry',x.period)
   const dist=[['positive','增长','pos'],['zero','持平','flat'],['negative','下降','neg']]
   const segments=dist.map(([k,,tone])=>`<i class="${tone}" style="width:${x.valid?100*x[k]/x.valid:0}%"></i>`).join('')
   const body=`<div class="cr-ratio"><b>${f(x.breadth,1,'%')}</b><span>可比行业利润增长占比</span></div>
    <div class="cr-segments">${segments}</div>
    <div class="cr-key">${dist.map(([k,t,c])=>`<span>${t} <b class="${c}">${f(x[k],0)}</b></span>`).join('')}</div>`+
    table(['指标','本期','前值','同比变化'],[['回收期（天）','days'],['存货周转（天）','inventory']].map(([t,k])=>[t,f(x[k]),f(prev[k]),chg(x[k+'Change'],1,' 天')]))+
    `<div class="chart-foot"><span>全国利润同比 ${percent(x.profitGrowth)}</span><span>中位数 ${percent(x.median)}</span></div>`+
    origin('industry')
   const sorted=[...(x.industries||[])].sort((a,b)=>(b.profitGrowth??-Infinity)-(a.profitGrowth??-Infinity))
   return panel('工业利润与回款',body+expander('分行业营收与利润 · '+f(x.count,0)+' 个行业',
     note(`有效同比 ${f(x.valid,0)} 个，扭亏 ${f(x.turn,0)} 个，转亏 ${f(x.loss,0)} 个。零增长计入分母，无可比基数单列。金额为亿元。`)+
     table(['行业','营收','同比','利润','同比'],sorted.map(r=>[esc(r.name),f(r.revenue),percent(r.revenueGrowth),f(r.profit),
      r.status?pill(r.status,'gold'):percent(r.profitGrowth)]))),pill(x.period||'尚未发布'),ytd(x.period)+' · 规模以上工业企业')
 }
 function policy(){
   const end=events.slice(0,4).map(e=>`<article><div><small>${esc(e.period)} · ${esc(e.kind)}</small>
     <strong>${esc(e.instrument)}${e.kind==='利率'?' · '+esc(e.term):''}</strong></div>
     <div>${valid(e.before)?'<small>'+f(e.before,e.kind==='利率'?2:0,e.unit)+' → </small>':''}<b>${f(e.after,e.kind==='利率'?2:0,e.unit)}</b></div></article>`).join('')
   const full=events.map(e=>`<div class="cr-event"><h3>${esc(e.instrument)} · ${esc(e.kind)} ${pill(e.verified,e.verified==='已核验'?'info':'danger')}</h3>

     <div>${esc(e.term)} ${valid(e.before)?f(e.before,e.unit==='%'?2:0,e.unit)+' → ':''}${f(e.after,e.unit==='%'?2:0,e.unit)}
     ${e.effective?'生效 '+esc(e.effective):e.kind==='投放进度'?'进度披露':'已公告，生效日待核'}</div>
     <div class="cr-origin">${esc(clock(e.published))}</div></div>`).join('')
   return panel('政策时间线',`<div class="cr-policy">${end||'<small>截止时点尚无可见公告</small>'}</div>`+
     note('数值按公告当时口径展示。额度、投放进度与月度净投放分开观察。')+
     expander('公告时刻、生效日期与核验记录',full||'无可用事件'),pill(events.length+' 条','info'),'按公告时间排列 · 未明确生效日的变动仅作记录')
 }
 function prices(){
   const rows=short?data.rates.filter(r=>data.days.includes(r.day)):data.rates.slice(-(n===3?63:252))
   const repo=recent(rows.filter(r=>valid(r.spread))),bond=recent(rows.filter(r=>valid(r.creditSpread)||valid(r.bankSpread)))
   const rates=plot(rows,[trend('spread',C.blue,'FR007 − FDR007','bp'),trend('creditSpread',C.violet,'中短票 AAA − 国债','bp'),
    trend('bankSpread',C.gold,'中短票 AAA − 银行 AAA','bp')],{h:195,zero:true})

   const ratesTable=table(['行情日','FR007','FDR007','定盘差','中短票 AAA','银行 AAA','国债','票据 − 银行','票据 − 国债'],
     reverse(rows).map(r=>[r.day,f(r.fr,4,'%'),f(r.fdr,4,'%'),f(r.spread,2),f(r.corp3,4,'%'),f(r.bank3,4,'%'),f(r.gov3,4,'%'),
      f(r.bankSpread,2),f(r.creditSpread,2)]))
   return panel('定盘与信用利差',rates+`<div class="cr-rates">
    <div><small>回购定盘 · ${repo.day||'缺测'} ${badge('fr')}${badge('fdr')}</small>
     <p>FR007 <b>${f(repo.fr,4,'%')}</b>　FDR007 <b>${f(repo.fdr,4,'%')}</b>　利差 <b>${f(repo.spread,2,' bp')}</b></p>

     <div class="cr-origin">中国货币网</div></div>
    <div><small>3 年期 · ${bond.day||'缺测'} ${badge('bond')}</small>
     <p>中短票 AAA <b>${f(bond.corp3,4,'%')}</b>　银行 AAA <b>${f(bond.bank3,4,'%')}</b>　国债 <b>${f(bond.gov3,4,'%')}</b></p>

     <div class="cr-origin">中债 · 票据减银行 ${f(bond.bankSpread,2,' bp')} · 减国债 ${f(bond.creditSpread,2,' bp')}</div></div></div>`+
    expander('同日利率与利差明细',ratesTable+note('FR 与 FDR 为 7 天回购定盘利率。利差以 bp 计。无确切发布时间的历史行情按首次采集时间回放。')),
    pill(windowTitle),'同日、同期限对齐 · 利差单位 bp')
 }
 function tools(){
   const r=latest('tools'),prev=previous('tools',r.period)
   const dataRows=(r.tools||[]).map(t=>{
     const p=prev.tools?.find(z=>z.name===t.name&&z.group===t.group)
     return [esc(t.name),amount(t.put),amount(t.withdraw),deltaAmount(t.net),amount(p?.net),change(t.net,p?.net,0),esc(t.group)]
   })
   return panel('央行工具操作',table(['工具','投放','回笼','净投放','前值','净额变化','原分类'],dataRows)+origin('tools')+
     note('横杠表示原文未提供相应数值。工具更名或分类调整时，仅比较同名同类记录。')+
     expander('逐月净投放与分类变化',table(['统计月','PSL','MLF','其他结构性工具','国债买卖','发布','可用时间'],reverse(slice(series.tools)).map(x=>[
       x.period+(x.changed?' '+pill('分类变化','gold'):''),...['PSL','MLF','其他结构性货币政策工具','公开市场国债买卖'].map(s=>deltaAmount(x.tools.find(t=>t.name.includes(s))?.net)),
       clock(x.published),source(x)]))),pill(r.period||'尚未发布'),'当月 · 亿元')
 }
 function lending(){
   const r=latest('loans'),prev=previous('loans',r.period),keys=['business','bills','household','fiscal']
   const rows=keys.map(k=>[labels[k],amount(r[k]),deltaAmount(r[k+'Month']),amount(prev[k+'Month']),change(r[k+'Month'],prev[k+'Month'],0),
     !valid(r[k+'Month'])?'缺前期或未披露':r.estimated.includes(k+'Month')?pill('估算','gold'):'原值'])
   const p=latest('pmi'),pp=previous('pmi',p.period)
   const history=reverse(slice(series.loans)).map(x=>[x.period,...keys.map(k=>amount(x[k+'Month'])+(x.estimated.includes(k+'Month')?' *':'')),source(x)])
   return panel('人民币贷款与财政性存款',table(['项目','年内累计','当月','上月','环比增减','口径'],rows)+origin('loans')+
    note('单月原值优先。估算值由同年连续两期累计额相减，可能受原文取整影响。1 月累计等于当月。')+
    expander('逐月明细 · * 为估算',table(['统计月','企业中长期','票据融资','住户中长期','财政性存款','可用时间'],history)),
    pill(r.period||'尚未发布'),'人民币口径 · 亿元')+
    panel('制造业 PMI',table(['企业规模','本期','前值','变化（指数点）'],['manufacturing','large','medium','small','gap','nonmanufacturing','composite'].map(k=>[
      labels[k]||'大型 − 小型',f(p[k]),f(pp[k]),change(p[k],pp[k])]))+origin('pmi')+
     expander('规模分化历史',table(['月份','大型','中型','小型','大型 − 小型','可用时间'],reverse(slice(series.pmi)).map(x=>[x.period,f(x.large),f(x.medium),f(x.small),chg(x.gap),source(x)]))),
     pill(p.period||'尚未发布'),'同月比较 · 指数点')
 }
 function local(){
   const x=latest('local'),prev=previous('local',x.period)
   const keys=['new','newGeneral','newSpecial','refinance','refGeneral','refSpecial','issued','principal','interest']
   return panel('地方债发行与偿付',table(['分类','当月','上月','当月变化','年内累计'],keys.map(k=>
     [labels[k],amount(x[k]),amount(prev[k]),change(x[k],prev[k],0),amount(x[k+'Ytd'])]))+origin('local')+
    expander('逐月发行结构',table(['统计月','新增一般','新增专项','再融资一般','再融资专项','发行合计','到期本金','付息','可用时间'],
      reverse(slice(series.local)).map(r=>[r.period,...['newGeneral','newSpecial','refGeneral','refSpecial','issued','principal','interest'].map(k=>amount(r[k])),source(r)]))),
    pill(x.period||'尚未发布'),'亿元 · 新增与再融资各含一般债和专项债，发行额不代表项目用途')
 }
 function months(){
   if(short)return ''
   const recentMonths=reverse([...new Set(['credit','tools','fai','industry','pmi','local'].flatMap(k=>series[k].map(r=>r.period)))].sort().slice(-n))
   const rows=recentMonths.map(ym=>{
     const r=matching('credit',ym),t=matching('tools',ym),i=matching('industry',ym),m=matching('fai',ym),u=matching('fai_note',ym)
     return [ym,deltaAmount(t.psl),amount(r.total),amount(r.public),deltaAmount(r.exPublic),percent(m.equipment),
       percent(m.electronics),percent(m.info??u.info),percent(m.internet??u.internet),percent(m.power??u.power),
       f(i.breadth,1,'%'),f(i.days),f(i.inventory)]
   })
   const industryRows=reverse(slice(series.industry)).map(i=>[period(i.period),percent(i.profitGrowth),f(i.breadth,1,'%'),percent(i.median),
     f(i.days),chg(i.daysChange),f(i.inventory),chg(i.inventoryChange),source(i)])
   return panel('月度序列',table(['统计月','PSL 净投放','社融','政府债','剔除后','设备','电子','信息传输','互联网','电力供应','利润增长占比','回收期','存货周转'],rows)+
     expander('工业利润与周转天数历史',table(['统计期','利润同比','增长占比','中位数','回收期','同比天数','存货周转','同比天数','可用时间'],industryRows)),
     pill(windowTitle),'金额为亿元，投资为累计同比，回收期和周转以天计。统计局 1—2 月合并值列在 2 月，不拆分。')
 }

 function status(){
   const listing=table(['数据组','可见期数','统计期','最近披露','最近可用','采集时间'],Object.entries(series).map(([k,group])=>{
     const r=recent(group)
     return [names[k],f(group.length,0),group.length?group[0].period+' 至 '+r.period:'—',published(r.published),published(r.available),published(r.fetched)]
   }))
   return panel('数据状态与口径',note('按北京时间截止时刻选取可见版本。只标日期的公告在当日盘后可见。社融年表、无原发时间的资料及后续修订从取得该版本起可见。')+
    expander('各来源统计期与可用时间',listing)+note('来源包括人民银行、国家统计局、财政部、中国货币网、中债与政策公告。'),
    pill(clock(cutoff)),'各数据组按自身公布日期更新，历史时点可能缺测')
 }
 return `${controls()}${summaries()}${news()}
  ${short?prices():''}
  <div class="grid cr-pair">${short?policy():social()}${investment()}</div>
  <div class="grid cr-pair">${industry()}${short?social():policy()}</div>
  ${months()}${short?'':prices()}${tools()}
  <div class="grid cr-lending">${lending()}</div>
  ${local()}${status()}`
}

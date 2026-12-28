import {
  S,D,C,esc,f,valid,direction,sentiment,chg,phase,withChanges,pct,colored,countText,
  pill,switcher,option,note,section,panel,table,metric,line,netLine,link,expander,plot,dated,scissors,draw,clearCharts
} from './ui.js'

const d=()=>D.day
const series=()=>D.trend.slice(-Number(S.range))
const ranges=()=>switcher('range',[['20','20 日'],['60','60 日']])
const stages=['启动期','持续走强','高潮期','退潮期','观察中','资料不足']
const stageColors=['#ffb99f','#ff858a','#ff6369',C.neg,C.dim,C.flat]
const seriesColors=[C.blue,C.violet,C.amber]
const stage=name=>`<span class="stage" style="--stage:${stageColors[stages.indexOf(name)]||C.dim}">${esc(name||'暂无')}</span>`
const brief=(title,body)=>`<div class="brief">${pill(title)} ${body}</div>`

function breadthDetails(r){
  const a=r.direct.bins, b=D.trend.at(-2)?.direct.bins
  if(!a&&!b)return ''
  const labels=Array.from({length:23},(_,i)=>i-11)
  const rows=labels.reverse().map(k=>[colored(k===11?'涨停':k===-11?'跌停':k===0?'平盘':(k>0?'+':'')+k+' 档',direction(k)),
    f(b?.[k+11],0),f(a?.[k+11],0),chg(a&&b?a[k+11]-b[k+11]:null,0)])
  return expander('23 档逐档对照 · '+esc(r.direct.breadthLabel),
    table(['原始档位',D.trend.at(-2)?.day||'上一交易日',r.day,'变化家数'],rows)+
    note('±11 为原始分布两端档位，覆盖范围可能与涨跌停池不同。'))
}

function phasePanel(t){
 const study=D.spaceStudy[S.axis][S.span],seal=S.axis==='seal'
 const names=seal?['封板率变化','晋级率变化']:['上涨占比','昨封板平均收益']
 const unit=seal?' pp':'%', keys=seal?['sealDiff','promotionDiff']:['breadth','avg']
 const curve=t.map(x=>({day:x.day,...x.space[S.span]})), now=curve.at(-1),prev=curve.at(-2)
 const filterName=S.span==='1'?'未平滑':S.span+' 日平滑'
 const coordinate=(v,i,suffix=unit)=>colored(f(v,2,suffix),direction(!seal&&i===0&&valid(v)?v-50:v))
 const pair=values=>values.map((v,i)=>coordinate(v,i,'')).join(' / ')
 const selected=keys.map((k,i)=>[names[i],coordinate(d().space['1'][k],i),coordinate(now[k],i),
   chg(valid(now[k])&&valid(prev?.[k])?now[k]-prev[k]:null,2,' pp')])
 const scores=study.n?table(['沿用的坐标',names[0],names[1]],[
   ['当日未平滑值',...study.last.map(v=>f(v,2))],...(S.span==='1'?[]:[[filterName,...study.smooth.map(v=>f(v,2))]]),
   ['近20日中位数',...study.base.map(v=>f(v,2))]])+note(`以当日及以前的值估计下一个交易日的未平滑坐标。表中为平均绝对误差，单位为百分点，数值越小误差越小。检验覆盖 ${study.firstDate} 至 ${study.lastDate}，共 ${study.n} 次。历史补录值可能经过修订。`):note('至少需要连续 20 天坐标及其下一日观测，暂不能比较。')
 const near=study.analogs
 const peers=near?expander('相似状态之后发生了什么 · 12 个历史样本',table(['次日未平滑坐标','下四分位','中位数','上四分位'],names.map((n,i)=>[n,...near.bands[i].map(v=>coordinate(v,i))]))+
   note(`在 ${near.pool} 个可比较的历史日中，按两轴位置及日变化寻找与今天最接近的 12 天，按各维度的绝对中位差缩放，入选日期至少间隔 3 个交易日。仅看已发生的次日，不使用最近 ${Math.max(3,+S.span)} 日作为结果样本。四分位范围描述这些样本，不能当作预测区间。`)+
   table(['相似日','当日坐标','次日','次日未平滑坐标'],near.examples.map(x=>[dated(x.day),pair(x.coordinates),dated(x.next),pair(x.following)]))):note('相似日研究需至少 60 个历史候选和 12 个间隔足够的样本。')
 let comparison=''
 if(study.n>=20&&S.span!=='1'){
   const better=study.smooth.filter((x,i)=>x<study.base[i]).length
   comparison=note(better===0?'本段历史中，平滑坐标在两条轴上的次日误差均未低于近 20 日中位数。':better===1?'与近 20 日中位数比较，平滑值仅在一个坐标上的次日误差更小。':'本段历史中，平滑值在两个坐标上的次日误差更小。稳定性仍需新样本检验。')
 }
 return panel('情绪相空间',`<div class="rowtools">${switcher('axis',[['wide','广度与收益'],['seal','封板与晋级']])}${switcher('span',[['1','未平滑'],['3','3 日'],['5','5 日'],['10','10 日']])}</div>
 <div class="grid phase-grid"><div>${phase(curve,S.axis)}${note('按时间由浅至深，金色为分析日，箭头表示最近一次移动。两轴均来自盘后估算，相邻日缺值时断开。')}</div>
 <div>${table(['坐标','未平滑',filterName,'日变动'],selected)}
 ${note(S.span==='1'?'选取 3、5 或 10 日可以降低短期噪声。':'平滑只使用当日及过去数据，曲线会有滞后。pp 表示百分点。')}
 ${study.steps>=5&&S.span!=='1'?note(`同样的 ${study.steps} 步里，横轴平均日跳动减少 ${pct(study.jumpReduction[0])}，纵轴减少 ${pct(study.jumpReduction[1])}。`):''}
 ${comparison}
 ${expander('逐日检验次日误差 · '+study.n+' 次',scores)}${peers}</div></div>`,ranges(),'仅显示盘后价量推算的连续序列 · 图示窗口与检验样本分别计算')
}

function ladderPanel(t){
 const counts=S.boardMode==='count',rates=S.boardMode==='rate',cap=S.cap||'100'
 let lines,sub,foot
 if(counts){
   lines=[line('首板',x=>x.ladder?.first,C.pos,' 家'),line('连板',x=>x.ladder?.repeat,C.gold,' 家'),line('炸板',x=>x.direct.broken,C.violet,' 家')]
   sub='涨停池与炸板池 · 首板和连板按当天连板数区分'
   foot=`三板及以上 ${f(t.at(-1).ladder?.third,0)} 家，最高 ${f(t.at(-1).ladder?.height,0)} 板。连板包含三板及以上。`
 }else if(rates){
   lines=[line('封板率',x=>x.direct.seal,C.blue),line('晋级率',x=>x.direct.promotion,C.amber),line('昨板上涨率',x=>x.direct.wins,C.pos)]
   sub='晋级率为昨涨停池中今日再度涨停的比例'
   foot=`今日封板率 ${pct(d().direct.seal)}，晋级率 ${pct(d().direct.promotion)}，昨涨停样本上涨率 ${pct(d().direct.wins)}。`
 }else{
   lines=[line('涨停家数',x=>x.direct.limits,C.pos,' 家'),line('流通市值 ≤ '+cap+' 亿',x=>x.ladder?.caps?.[cap],C.amber,' 家')]
   sub='直接采用涨停池当日流通市值，可在上方梯队切换上限'
   const n=t.at(-1).ladder?.caps?.[cap],total=d().direct.limits
   foot=`流通市值不超过 ${cap} 亿元的涨停股有 ${f(n,0)} 家，占当日涨停池 ${pct(valid(n)&&total?100*n/total:null)}。`
 }
 return panel('涨停梯队演化',plot(t,lines,{h:184,zero:true,axis:counts?0:1})+note(foot)+
    note('近 '+t.length+' 个交易日有 '+t.filter(x=>valid(x.direct.limits)).length+' 日涨停池，空档不补零。'),
    switcher('boardMode',[['count','家数'],['rate','接力'],['cap','流通市值']]),sub)
}

function marginPanel(t){
 const m=d().marginLatest||{}
 const pick=(v,k)=>v.marginDetail?.[k]??(v.marginLatest?.date===v.day?v.marginLatest[k]:null)
 const balance=S.marginView==='balance',lines=balance?[line('两融余额',x=>pick(x,'balance'),C.blue,' 亿元'),line('融资余额',x=>pick(x,'financing'),C.violet,' 亿元')]:[netLine('融资净买入',x=>x.margin,' 亿元')]
 return panel('两融与杠杆',`<div class="focus-metrics margin-summary"><div><small>两融余额 · 亿</small><b>${f(m.balance,1)}</b></div><div><small>融资净买入 · 亿</small><b>${chg(m.net,1)}</b></div><div><small>融资买入 · 亿</small><b>${f(m.buy,1)}</b></div></div>`+
  plot(t,lines,{h:163,zero:!balance})+
  note(m.date?`最后可核实日期 ${m.date}。${m.date!==d().day?'分析日两融尚缺，保留空值。':''}`:'尚无可核实的两融观察。'),
  switcher('marginView',[['balance','余额'],['net','净买入']]),'亿元 · 按实际披露日期区分')
}

function turnoverPanel(t){
 const lines=[line('沪深成交额',x=>x.turnover,C.blue,' 亿元',true)]
 if(t.some(x=>valid(x.ma20)))lines.push({...line('前 20 日均值',x=>x.ma20,C.gold,' 亿元'),dash:true,width:1.6})
 const period=`${t[0].day.slice(5)} 至 ${t.at(-1).day.slice(5)}　·　亿元`
 return panel('沪深成交额',plot(t,lines,{h:204,axis:0}),ranges(),period,'turnover-panel')
}

export function overview(){
  const r=d(), p=r.proxy, s=r.direct, t=series(), recent=t.slice(-20)
  const mood=sentiment(p.level)
  const labels=new Map(t.map(x=>[x.proxy.score,sentiment(x.proxy.level)]))
  const lines=[{...line('盘后情绪',x=>x.proxy.score,C.flat,' 分',true),tone:v=>labels.get(v)||'flat',byDay:true},line('5 日平滑',x=>x.space['5'].score,C.gold,' 分'),{...line('上涨占比',x=>x.proxy.breadth,C.blue),width:1.5}]
  const riskseries=[{...line('涨停池实测',x=>x.direct.risk,C.neg),bar:true},{...line('盘后代理',x=>x.proxy.risk,C.amber),width:1.6}]
  const risk=valid(s.risk)?s:p
  const factors=[['上涨占比','breadth',p.up,valid(p.up)&&valid(p.down)?p.up+p.down:null],['昨封板样本上涨率','wins',p.gainers,p.sample],['估算封板率','seal',p.limits,p.broken!=null&&p.limits!=null?p.broken+p.limits:null]]
  const leader=Object.values(r.sectors).filter(v=>valid(v.shift5)).sort((a,b)=>(b.shift5??-999)-(a.shift5??-999)).slice(0,5)
  const alerts=r.flags.filter(x=>x.hit), m=r.marginLatest||{}
  const spread5=r.size?.gap?.['300']?.intensity5
  const sname=valid(spread5)?`中证 1000 相对沪深 300 近五日 ETF 申赎强度差 ${chg(spread5,2,' 个百分点')}。`:''
  const intro=sname+(valid(s.risk)?`昨涨停股 ${f(s.sample,0)} 家，今日大跌 ${countText(s.losses,'neg')} 家，占 ${colored(pct(s.risk),s.risk>0?'neg':'flat')}。`:'')
  const title=valid(p.score)?'市场情绪'+esc(p.level)+(p.trend&&valid(p.scoreDiff)?'，较上日'+colored(p.trend,direction(p.scoreDiff)):''):'情绪资料不足'
  return `<div class="headline ${mood}"><div><div class="eyebrow"><i class="dot"></i> 收盘观察 <span>/</span> ${r.day}</div>
     <h2>${title}</h2>
     <p>${intro||`盘后样本上涨 ${countText(p.up,'pos')} 家，下跌 ${countText(p.down,'neg')} 家。`}</p></div>
     <div class="hero-side">${pill('已核实 '+r.checked+' / '+r.flags.length+' 项')} ${link('risk',`${r.alerts} 项预警`)}</div></div>
   <div class="metrics overview-metrics">
    ${metric('市场情绪 '+pill('盘后估算','info'),f(p.score),'分',`${pill(p.level,mood)} 日变 ${chg(p.scoreDiff,1,' 分')}`,recent.map(x=>x.proxy.score),mood)}
    ${metric('涨停家数 '+pill('涨停池'),f(s.limits,0),'家',`<span>炸板 ${f(s.broken,0)}</span><span>跌停 ${countText(s.lower,'neg')}</span><span>封板 ${pct(s.seal)}</span>`,recent.map(x=>x.direct.limits),s.limits>0?'pos':'flat')}
    ${metric('沪深成交额',f(r.turnover,0),'亿元',`<span>较上日 ${chg(r.turnoverDiff,1,'%')}</span><span>前20日均值的 ${pct(r.ratio)}</span>`,recent.map(x=>x.turnover))}
    ${metric('昨板大跌占比 '+pill(risk===s?'涨停池':'盘后估算'),f(risk.risk),'%',`${pill(risk.riskLevel,risk.riskLevel==='较高'?'danger':valid(risk.risk)?'gold':'')} ${f(risk.losses,0)} / ${f(risk.sample,0)} 家`,recent.map(x=>x.proxy.risk),risk.risk>0?'neg':'flat')}
    ${metric('两融余额 '+pill(m.date?.slice(5)||'缺测'),f(m.balance,0),'亿元',`<span>融资净买入 ${chg(m.net,1,' 亿')}</span>${r.margin==null?'<span>待更新</span>':''}`,recent.map(x=>x.marginDetail?.balance))}
   </div>
   <div class="grid overview-trading">
     ${turnoverPanel(t)}
     ${panel('行业成交重心',table(['行业','阶段','成交占比','五日变化'],leader.map(x=>[`<button class="link" data-industry="${esc(x.name)}" data-kind="price">${esc(x.name)}</button>`,stage(x.phase),pct(x.share),chg(x.shift5,2,' pp')]))+note('按成交占比五日增量排序。pp 为百分点。'),link('sectors','全部行业'))}
   </div>
   ${phasePanel(t)}
   ${poolPanels(true)}
   <div class="grid">${scissors(recent,true)}${marginPanel(recent)}</div>
   <div class="grid">${ladderPanel(recent)}
     ${panel('昨涨停股压力',plot(t,riskseries,{min:0,h:184})+
       note('昨涨停股中今日跌幅至少 5% 的占比。')+
       (alerts.length?alerts.slice(0,3).map(a=>`<div class="brief">${pill(a.name,'danger')} ${withChanges(a.basis)}</div>`).join(''):note(r.checked?'本日可核实的规则未触发。':'数据不足，无法核实风险规则。')),link('risk','查看传导'),'涨停池直接观测与盘后独立估算分开展示')}
   </div>
   <div class="grid main-grid">
    ${panel('情绪演化',plot(t,lines,{min:0,max:100,rule:50,h:221})+
        `<div class="chart-foot"><span>近五日速度 <b>${chg(p.pace,1,' 分/日')}</b></span><span>单日变化之差 <b>${chg(p.accel,1,' 分')}</b></span></div>`,ranges(),'情绪线与上涨占比使用同一套盘后样本。红色为偏强或强势，绿色为偏弱或低迷，灰色为中性。')}
    ${panel('情绪构成',`<div class="factors">${factors.map(([name,key,n,total],i)=>`<div>
        <div class="split"><strong>${name}</strong><b>${pct(p[key])}</b></div>
        <div class="track"><i style="width:${valid(p[key])?p[key]:0}%;background:${seriesColors[i]}"></i></div>
        <small>${f(n,0)} / ${f(total,0)} 家 <span>${valid(p.contrib?.[i])?`贡献 ${chg(p.contrib[i],2)} 分`:'缺相邻日'}</span></small></div>`).join('')}</div>
        <div class="chart-foot"><span>封板 <b>${countText(p.limits,'pos')}</b></span><span>炸板 <b>${f(p.broken,0)}</b></span><span>跌停 <b>${countText(p.lower,'neg')}</b></span></div>`,pill('盘后估算','info'),'三项等权 · 缺项不评分')}
   </div>
   <div class="grid main-grid overview-observations">
     ${panel('市场结构',
       brief('广度',`盘后样本 ${f(r.n,0)} 家，上涨 ${countText(p.up,'pos')} 家，下跌 ${countText(p.down,'neg')} 家，上涨占比 ${pct(p.breadth)}。`)+
       brief('量能',`此前 5 日均额 ${f(r.ma5,1)} 亿元，此前 20 日均额 ${f(r.ma20,1)} 亿元。`)+
       brief('风格',`中证 1000 相对沪深 300 当日 ${chg(r.style,2,' 个百分点')}。个股涨跌幅中位数 ${chg(r.median,2,'%')}。`)+
       brief('申赎',`九只宽基 ETF 申赎估算 ${chg(r.broad,1,' 亿元')}，五日合计 ${chg(r.broad5,1,' 亿元')}。`),link('flow','资金迁移'))}
     ${panel('涨跌停池观测',table(['数据','家数'],[['涨停',countText(s.limits,'pos')],['炸板',f(s.broken,0)],['跌停',countText(s.lower,'neg')],['昨涨停样本',f(s.sample,0)],['晋级',f(s.promoted,0)]])+
       note('涨停池与盘后推算的样本不同。情绪、大跌占比的卡片小图均使用盘后估算。'),link('ladder','涨停梯队'))}
   </div>
   ${panel('涨跌分布',(s.five?`<div class="distribution">${s.five.map((v,i)=>`<span style="flex:${v};background:${[C.pos,'#b34e55','#737986','#328754',C.neg][i]}"></span>`).join('')}</div><div class="dist-label">${['涨超 5%','涨幅 ≤ 5%','平盘','跌幅 ≤ 5%','跌超 5%'].map((k,i)=>`<div>${k} <b>${countText(s.five[i],direction(2-i))}</b></div>`).join('')}</div>`:note('当日缺少完整 23 档分布。')+note(`盘后独立样本 ${f(r.n,0)} 家，上涨 ${countText(p.up,'pos')} 家，下跌 ${countText(p.down,'neg')} 家。`))+breadthDetails(r),pill(s.breadthLabel||'缺测'))}
   ${panel('主要指数',table(['指数','收盘','涨跌幅','成交额（亿元）'],Object.values(r.indices).map(x=>[esc(x.name),f(x.close,2),chg(x.pct,2,'%'),f(x.amt)])),pill('盘后'),'不同指数成分可能重叠，成交额不可累加')}
   ${panel('样本对照',
     expander('对照涨停池、涨跌分布与盘后估算',table(['指标','配对日数','平均偏差','平均绝对误差','最大绝对误差'],D.calibration.map(v=>[esc(v.label),v.n,f(v.bias,2,esc(v.unit)),f(v.mae,2,esc(v.unit)),f(v.max,2,esc(v.unit))]))+note('本次窗口内至多 65 日，比较值为盘后代理减直接观测。小样本只用于核对量级。')),'', '指标按实际覆盖日期比较')}`
}

// An absent sector is a confirmed zero only on a day with a verified complete pool.
function poolCell(row,key){
  if(row.heat[key])return row.heat[key]
  if(row.poolComplete)return {name:key,n:0,share:0,phase:'未上榜',reason:'当日完整涨停池内未出现该行业'}
}
const descending=(a,b,key)=>(b[key]??-Infinity)-(a[key]??-Infinity)
const byHeight=(a,b)=>descending(a,b,'boards')||(a.first||'99').localeCompare(b.first||'99')||a.code.localeCompare(b.code)
const leaders=()=>Object.values(d().leaders||{}).sort(byHeight)
const timeLabel=value=>esc(value||'—')
const levelLabel=v=>pill(f(v.boards,0,' 板'),v.boards>1?'pos':'')

function stockTable(items,compact=false){
  const rows=items.map(v=>{
    const company=`<button class="stock-name" data-stock="${esc(v.code)}" title="${esc(v.code)} · 查看涨停信息"><span>${esc(v.name)}</span><small>${esc(v.code)}</small></button>`
    const sector=esc(v.sector||'—')
    return compact?[company,sector,stage(d().heat[v.sector]?.phase),levelLabel(v),timeLabel(v.first?.slice(0,5)),f(v.floatValue,1)]:
      [company,sector,levelLabel(v),timeLabel(v.first),timeLabel(v.last),f(v.openings,0),pct(v.turn),f(v.amount,2),f(v.sealed,2),f(v.floatValue,1)]
  })
  return table(compact?['股票','行业','行业阶段','连板','首封','流通亿']:
    ['股票','所属行业','连板','首封','末封','开板','换手率','成交亿','封单亿','流通亿'],rows,'member-table')
}

function limitDetail(v){
  const rows=[
    ['交易日期',d().day],['所属行业',esc(v.sector||'—')],['连板高度',levelLabel(v)],['涨跌幅',chg(v.pct,2,'%')],
    ['首次封板',timeLabel(v.first)],['最后封板',timeLabel(v.last)],['开板次数',f(v.openings,0,' 次')],
    ['流通市值',f(v.floatValue,3,' 亿元')],['封单金额',f(v.sealed,3,' 亿元')],
    ['成交额',f(v.amount,3,' 亿元')],['换手率',f(v.turn,2,'%')],['涨停原因','当日涨停池未提供']
  ]
  return `<dl class="limit-detail">${rows.map(([k,value])=>`<dt>${k}</dt><dd>${value}</dd>`).join('')}</dl>`+
    note('仅列示所选交易日的涨停池信息。横线表示该项缺测。')
}

function industryGrid(){
  const r=d(), trend=D.rotation
  const heat=Object.values(r.heat).filter(x=>x.n>0)
  const price=!heat.length
  const choices=price?Object.values(r.sectors).sort((a,b)=>descending(a,b,'shift5')):
    heat.sort((a,b)=>b.n-a.n||b.repeat-a.repeat||a.name.localeCompare(b.name,'zh'))
  const dates=trend.map((x,i)=>`<span>${i%4===0||i===trend.length-1?x.day.slice(-2):''}</span>`).join('')
  const grid=choices.map(info=>{
    const cells=trend.map(x=>{
      const q=price?Object.values(x.sectors).find(v=>v.name===info.name):poolCell(x,info.name)
      const ind=q?.phase==='未上榜'?4:stages.indexOf(q?.phase), shade=stageColors[ind]||C.dim
      const symbol=q?.phase==='观察中'&&q.n>0?'观':['启','续','高','退','·','?'][ind]||''
      const tip=esc(x.day+'　'+info.name+'　'+(q?.phase||'缺记录')+(q?.n!=null?'　'+q.n+' 家':''))
      return `<i class="mini-stage i${ind}" style="--stage-color:${shade}" data-tip="${tip}">${symbol}</i>`
    }).join('')
    const selected=!price&&info.name===S.industry
    return `<button class="heat-row ${selected?'picked':''}" data-industry="${esc(info.name)}" data-kind="${price?'price':'pool'}" aria-pressed="${selected}">
      <b>${esc(info.name)}</b><span class="tiny-grid">${cells}</span>${stage(info.phase)}<strong>${price?pct(info.share):info.n+' 家'}</strong></button>`
  }).join('')
  const layout=`<div class="heat-scroll"><div class="heat-inner" style="--n:${trend.length}"><div class="heat-title"><span>行业</span><div class="tiny-grid">${dates}</div><span>当日阶段</span><span>${price?'份额':'涨停'}</span></div>${grid||note('暂无行业观测。')}</div></div>`
  const info=price?null:r.heat[S.industry]
  const context=info?`${esc(info.name)}　${stage(info.phase)}　近三日 ${info.path.map(n=>f(n,0)).join(' → ')} 家　·　${withChanges(info.reason)}`:''
  const guide=price?'当日涨停池行业资料不足，改列成交份额。点击行业查看详情。':'点击行业筛选梯队，再点清除。启、续、高、退、观分别标记阶段，浅点表示未上榜，问号表示资料不足，空白表示缺记录。'
  return panel('行业演化 · '+(price?'成交份额':'涨停热度'),layout+note(context||guide),
    `<button class="link" data-full-matrix="${price?'sectors':'heat'}">行业全表 →</button>`,
    `${trend[0].day.slice(5)} 至 ${r.day.slice(5)}　·　${choices.length} 个行业`)
}

function select(id,title,pairs,selected){
  return `<select id="${id}" aria-label="${title}">${pairs.map(([k,label])=>option(k,label,k===selected)).join('')}</select>`
}
const sortOptions=[['boards','连板优先'],['first','首封最早'],['sealed','封单最大'],['amount','成交最大'],['turn','换手最高'],['floatValue','流通市值最大'],['openings','开板最多']]

function poolPanels(compact=false){
  const all=leaders(), order=S.poolSort||'boards', stat=D.trend.at(-1).ladder
  const names=[...new Set(all.map(v=>v.sector).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh'))
  const sectors=[['','全部行业'],...names.map(k=>[k,k])]
  if(S.industry&&!names.includes(S.industry))sectors.push([S.industry,S.industry+' · 当日缺席'])
  if(S.related)sectors.push(['mapped',S.related+' · 关联'])
  const active=all.filter(v=>(!S.industry||v.sector===S.industry)&&(!S.related||v.related===S.related)&&
    (!S.cap||valid(v.floatValue)&&v.floatValue<=Number(S.cap))&&
    (S.ladder==='all'||(S.ladder==='more'?v.boards>=3:v.boards===Number(S.ladder))))
  if(order==='first')active.sort((a,b)=>(a.first||'99').localeCompare(b.first||'99')||byHeight(a,b))
  else if(order!=='boards')active.sort((a,b)=>descending(a,b,order)||byHeight(a,b))
  const filter=switcher('ladder',[['all','全部'],['1','首板'],['2','二板'],['3','三板'],['more','三板+']])
  const caps=select('cap','流通市值上限',[['','全部流通市值'],['50','≤ 50 亿元'],['100','≤ 100 亿元'],['200','≤ 200 亿元']],S.cap)
  const controls=`<div class="rowtools member-sub"><div class="actions">
    ${select('industry','所属行业',sectors,S.related?'mapped':S.industry)}${caps}${select('pool-sort','排序方式',sortOptions,order)}
    </div><small>${active.length} / ${all.length} 家</small></div>`
  const sub=valid(stat?.first)?`首板 ${stat.first} 家 · 连板 ${stat.repeat} 家 · 最高 ${stat.height} 板`:'当日无完整涨停明细'
  const guide=S.related?'按成交行业与涨停池行业的关联关系展示。':'连板优先时，同高度按首封时间排序。'
  const body=all.length?`${controls}<div class="member-scroll">
    ${active.length?stockTable(active,compact):note('该条件下没有记录，请调整行业、板数或流通市值。')}</div>
    ${note(guide+'点击股名查看当日涨停信息。')}`:note('当日缺少可核实的涨停明细，保留缺口。')
  const pool=`<section class="panel" id="daily-members">${section('涨停梯队',sub,all.length?filter:'')}${body}
    ${compact?link('ladder','完整梯队与历史分布'):''}</section>`
  return `<div class="grid pool-grid ${compact?'pool-compact':'pool-full'}">${industryGrid()}${pool}</div>`
}

export function ladder(){
  const t=series(), row=t.at(-1), s=row.direct, stat=row.ladder
  const all=leaders(), second=valid(stat?.first)?all.filter(v=>v.boards===2).length:null
  const counts=`<div class="metrics ladder-metrics">
    ${metric('涨停池',f(s.limits,0),'家',`炸板 ${f(s.broken,0)} 家　封板 ${pct(s.seal)}`,t.map(x=>x.direct.limits),'pos')}
    ${metric('首板',f(stat?.first,0),'家',`二板 ${f(second,0)} 家`,t.map(x=>x.ladder?.first))}
    ${metric('连板',f(stat?.repeat,0),'家',`三板及以上 ${f(stat?.third,0)} 家`,t.map(x=>x.ladder?.repeat),'gold')}
    ${metric('最高高度',f(stat?.height,0),'板',`晋级率 ${pct(s.promotion)}`,t.map(x=>x.ladder?.height),'pos')}
  </div>`
  const rows=t.slice().reverse().map(r=>[dated(r.day),f(r.direct.limits,0),f(r.ladder?.first,0),f(r.ladder?.repeat,0),
    f(r.ladder?.third,0),f(r.ladder?.height,0),pct(r.direct.promotion),pct(r.direct.seal)])
  return counts+poolPanels()+`<div class="grid pool-history">${ladderPanel(t)}
    ${panel('历史梯队',table(['日期','涨停','首板','连板','三板+','最高','晋级率','封板率'],rows),ranges(),'点击交易日切换全页观测。家数和连板高度均为全市场口径。')}</div>`
}

function sectorRows(){
  const price=S.sectorMode==='sectors'
  const list=Object.entries(d()[S.sectorMode])
  const order=S.sectorOrder
  return list.filter(([,v])=>(!S.stage||S.stage===v.phase)&&v.name.includes(S.filter.trim()))
    .sort(([,a],[,b])=>{
      if(order==='name')return a.name.localeCompare(b.name,'zh')
      if(order)return descending(a,b,order)
      return price?descending(a,b,'shift5'):
        (stages.indexOf(a.phase)>3)-(stages.indexOf(b.phase)>3)||descending(a,b,'n')
    })
}

function matrix(list){
  const price=S.sectorMode==='sectors'
  const previous=D.rotation.at(-2)?.[S.sectorMode]||{}
  const key=S.sectorKey||list[0]?.[0]
  const tbody=list.map(([code,info])=>`<tr class="${code===key?'chosen':''}">
   <td><button class="sectorName" aria-pressed="${code===key}" data-sector="${esc(code)}">${esc(info.name)}</button></td>
   ${D.rotation.map(x=>{
     const v=price?x.sectors[code]:poolCell(x,code), phase=v?.phase
     const n=phase==='未上榜'?4:stages.indexOf(phase),col=stageColors[n]||C.dim
     let val=!v?'·':S.sectorMetric==='share'?f(v.share,1):S.sectorMetric==='counts'?f(v.n,0):S.sectorMetric==='amount'?f(v.amt,0):['启','续','高','退','·','?'][n]
     let label=v?`${x.day}  ${info.name}\n${phase} · ${price?'成交占比':'涨停占比'} ${f(v.share,2,'%')}\n${v.reason}`:`${x.day}  无可核实的行业记录`
     return `<td><button class="cell c${n}" style="--cell:${col}" data-cell="${esc(code)}" data-day="${x.day}" data-tip="${esc(label)}" aria-label="${esc(label)}">${val}</button></td>`
   }).join('')}
   <td>${stage(info.phase)}</td><td>${previous[code]?.phase===info.phase?'延续':esc(previous[code]?.phase||'—')}</td>
   <td>${price?chg(info.shift5,2):f(info.n,0)}</td></tr>`).join('')
  return `<div class="scroll matrix-scroll"><table class="matrix ${S.sectorMetric!=='phase'?'numbers':''}"><thead><tr><th>行业</th>${D.rotation.map(x=>`<th><button data-day="${x.day}">${x.day.slice(5).replace('-','/')}</button></th>`).join('')}<th>本日</th><th>上日</th><th>${price?'5日 Δ pp':'家数'}</th></tr></thead><tbody>${tbody}</tbody></table></div>${list.length?'':note('当日没有符合条件的行业记录。')}`
}

function sectorDetail(rows){
  const price=S.sectorMode==='sectors'
  const key=S.sectorKey||rows[0]?.[0]
  if(!key||!rows.length)return ''
  const info=d()[S.sectorMode][key]
  if(!info)return panel('行业明细',note('当日缺少该行业记录，可在矩阵中选择其他行业。'))
  const vals=D.rotation.map(x=>({day:x.day,...(price?x.sectors[key]:poolCell(x,key))}))
  const sub=price?`成交额 ${f(info.amt,2,' 亿元')} · 成交占比 ${pct(info.share)} · 当日超额 ${chg(info.excess,2,' pp')} · 五日变化 ${chg(info.shift5,2,' pp')}`:
    `三日涨停路径 ${info.path.map(x=>f(x,0)).join(' → ')} · 连板 ${f(info.repeat,0)} 家 · 占池 ${pct(info.share)}${valid(info.net)?' · 行业净额 '+chg(info.net,2,' 亿元'):''}`
  const plots=price?[line('成交占比',v=>v.share,C.blue,'%',true),line('前十日中位数',v=>v.base,C.amber)]:
    [{label:'涨停家数',get:v=>v.n,bar:true,color:C.pos,d:0,unit:' 家'}]
  const compared=price?[line('行业成交额',v=>v.amt,C.violet,' 亿元',true)]:[line('占涨停池比例',v=>v.share,C.gold,'%',true)]
  const list=leaders().filter(v=>(price?v.related:v.sector)===info.name)
  const mapping=price?'按行业名称对照表匹配涨停池，关联名单仅作分类参考。':'按当日涨停池行业归属列示。'
  const jump=list.length?`<button class="link" data-show-ladder="${esc(info.name)}">筛选涨停梯队 →</button>`:''
  return panel(`${esc(info.name)}　${stage(info.phase)}`,`<h3>${withChanges(info.reason)}</h3>${note(sub)}
    <div class="grid factor-detail"><div>${plot(vals,plots,{h:187})}</div><div>${plot(vals,compared,{h:187})}</div></div>
    <div id="daily-members" class="member-group">
      <div class="split"><h3>${price?'关联':'行业'}涨停股${list.length?' · '+list.length+' 家':''}</h3>${jump}</div>
      ${list.length?stockTable(list):note('当日未核实到该行业的涨停名单。')}
      ${note(mapping+(list.length?' 点击股名查看当日涨停信息。':''))}
    </div>`,pill(d().day,'info'),'点击矩阵中的行业或日期格可切换明细。')
}

function sectorRanks(rows){
  if(!rows.length)return ''
  const price=S.sectorMode==='sectors'
  const hasNet=!price&&rows.some(([,v])=>valid(v.net))
  const headers=price?['行业','成交额 / 亿','成交占比','一日变化 / pp','五日变化 / pp','涨跌幅','相对沪深 300 / pp']:
    ['行业','近三日家数','当日涨停','当日连板','占涨停池',...(hasNet?['行业净额 / 亿']:[])]
  const values=rows.map(([k,v],i)=>{
    const name=`<button class="link" data-sector="${esc(k)}">${i+1}　${esc(v.name)}</button>`
    return price?[name,f(v.amt,2),pct(v.share),chg(v.change,2),chg(v.shift5,2),chg(v.pct,2,'%'),chg(v.excess,2)]:
      [name,v.path.map(n=>f(n,0)).join(' → '),f(v.n,0),f(v.repeat,0),pct(v.share),...(hasNet?[chg(v.net,2)]:[])]
  })
  return panel('行业对比',table(headers,values),'','与矩阵使用相同筛选和顺序。pp 为百分点。','industry-ranks')
}

export function sectors(){
  const price=S.sectorMode==='sectors',entries=Object.values(d()[S.sectorMode]),rows=sectorRows()
  const buttons=`<div class="filters"><button class="${!S.stage?'active':''}" data-stage="">全部 ${entries.length}</button>${stages.map(v=>`<button data-stage="${v}" class="${S.stage===v?'active':''}">${stage(v)} ${entries.filter(x=>x.phase===v).length}</button>`).join('')}</div>`
  const detail=price?'30 个通达信行业按成交份额和相对沪深 300 表现划分阶段。成交份额变化体现行业成交重心转移。':'以涨停池原行业分类观察热度，只有已核实的完整名单才可确认零家。'
  const orders=price?[['','五日份额增量'],['share','成交占比'],['amt','成交额'],['pct','涨跌幅']]:
    [['','活跃阶段优先'],['n','涨停家数'],['repeat','连板家数'],['share','涨停占比']]
  const sort=select('sector-sort','排序方式',[...orders,['name','行业名称']],S.sectorOrder||'')
  const metrics=[['phase','阶段'],['share','占比 %'],price?['amount','成交亿']:['counts','涨停家数']]
  return `<div class="rowtools">${switcher('sectorMode',[['sectors','行业成交阶段'],['heat','涨停热度']])}${pill('最近 '+D.rotation.length+' 个交易日','info')}</div>
     ${panel('行业演化',buttons+`<div class="rowtools"><div class="actions"><input id="sector-search" placeholder="搜索行业" aria-label="搜索行业" value="${esc(S.filter)}">${sort}</div>${switcher('sectorMetric',metrics)}</div><div id="mat">${matrix(rows)}</div>`+
        note('启 · 启动期　续 · 持续走强　高 · 高潮期　退 · 退潮期　浅色点 · 观察中或未上榜　? · 资料不足。悬停看当日依据，点击日期格回看当日。'),'',detail)}
     <div id="sector-detail">${sectorDetail(rows)}</div>
     <div id="sector-ranks">${sectorRanks(rows)}</div>`
}

function resetSectors(mode,key=''){
  Object.assign(S,{sectorMode:mode,sectorKey:key,filter:'',stage:'',sectorMetric:'phase',sectorOrder:''})
}
function chooseIndustry(name,related=false){
  Object.assign(S,{industry:related?'':name,related:related?name:'',ladder:'all'})
}
const find=selector=>document.querySelector(selector)

export function marketClick(p,{render,goDay,modal}){
  if(p.stock){
    const stock=d()?.leaders?.[p.stock]
    if(stock)modal(stock.name+'　'+stock.code+' · 涨停信息',limitDetail(stock))
  }else if(p.showLadder){
    chooseIndustry(p.showLadder,S.sectorMode==='sectors')
    Object.assign(S,{cap:'',boardMode:'count'})
    location.hash='ladder'
  }else if(p.fullMatrix){
    resetSectors(p.fullMatrix,p.fullMatrix==='heat'?S.industry:'')
    location.hash='sectors'
  }else if(p.kind==='price'){
    const key=Object.keys(d().sectors).find(k=>d().sectors[k].name===p.industry)
    resetSectors('sectors',key)
    location.hash='sectors'
  }else if('industry' in p){
    chooseIndustry(S.industry===p.industry?'':p.industry)
    const previous=find('.heat-scroll')
    const left=previous?.scrollLeft, top=previous?.scrollTop
    render()
    const heat=find('.heat-scroll')
    if(heat&&previous)heat.scrollTo(left,top)
    if(innerWidth<=1100)find('#daily-members')?.scrollIntoView({block:'start'})
  }else if(p.cell){
    Object.assign(S,{sectorKey:p.cell,filter:'',stage:''})
    Promise.resolve(goDay(p.day)).then(()=>{
      if(S.page==='sectors'&&d()?.day===p.day)find('#sector-detail')?.scrollIntoView({block:'start'})
    })
  }else if(p.option==='sectorMode'){
    resetSectors(p.value)
    render()
  }else if(p.sector){
    S.sectorKey=p.sector
    const matrix=find('.matrix-scroll'), x=matrix.scrollLeft, y=matrix.scrollTop
    render()
    find('.matrix-scroll')?.scrollTo(x,y)
    find('#sector-detail')?.scrollIntoView({block:'start'})
  }else if('stage' in p){
    S.stage=S.stage===p.stage?'':p.stage
    S.sectorKey=''
    render()
  }else return false
  return true
}

export function marketChange({id,value},render){
  if(id==='cap')Object.assign(S,{cap:value,boardMode:value?'cap':'count'})
  else if(id==='industry'&&value!=='mapped')chooseIndustry(value)
  else if(id==='pool-sort')S.poolSort=value
  else if(id==='sector-sort')S.sectorOrder=value
  else return false
  render()
  return true
}

export function marketInput(target){
  if(target.id!=='sector-search')return false
  S.filter=target.value
  S.sectorKey=''
  const rows=sectorRows()
  find('#mat').innerHTML=matrix(rows)
  clearCharts()
  find('#sector-detail').innerHTML=sectorDetail(rows)
  find('#sector-ranks').innerHTML=sectorRanks(rows)
  draw()
  return true
}

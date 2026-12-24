import {C,esc,f,signed,valid,direction,sentiment,chg,chart,phase,legend,draw,clearCharts,spark} from './charts.js'
export * from './charts.js'
const $=selector=>document.querySelector(selector)
const paths={prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',right:'M5 12h14m-5-5 5 5-5 5',history:'M4 5h16v16H4zM8 3v5m8-5v5M4 10h16M8 14h1m3 0h1M8 17h1m3 0h1'}
Object.assign(paths,{
  overview:'M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z',
  sectors:'M3 4h18v16H3zM3 10h18M3 15h18M9 4v16M15 4v16',
  ladder:'M3 20h18M4 16h5v4M9 10h6v10m0-16h5v16',
  flow:'M3 6h15l-3-3m3 3-3 3M21 18H6l3 3m-3-3 3-3M3 12h18',
  macro:'M2 21h20M4 18V9h16v9M3 6l9-4 9 4zM9 10v8m6-8v8',
  credit:'M3 20V4m0 16h18M7 16v-4m5 4V9m5 7V6M6 9l5-4 4 1 5-4',
  bonds:'M3 5h18v14H3zM6 9h12M6 13h6m3 0h3',
  futures:'M3 18l6-8 4 4 8-11M3 21h18M3 7l6-3 6 5 6 2',
  risk:'M12 3 2 20h20L12 3Zm0 6v5m0 3v.2',
  statistics:'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
  investment:'M4 20V8h7v12m0-8h8v8M2 20h20M7 8V3h9v6',
  industry:'M3 20V9l6 3V8l6 4V4h4l2 16zM6 16h2m2 0h2m2 0h2'
})
export const S={page:'overview',date:'',period:'quarter',creditCut:'after',creditSpan:'year',industryTrack:'',industryOrder:'profitGrowth'}
export const D={}
const seriesColors=[C.blue,C.violet,C.amber,'#77cfed','#eba1d7','#d6d389','#b0b7e9']
const icons=(key,size=17)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]||key}"/></svg>`
const pct=x=>f(x,1,'%')
const colored=(text,tone)=>`<span class="${tone}">${esc(text)}</span>`
const countText=(n,tone)=>colored(f(n,0),n>0?tone:'flat')
// Only highlight explicitly signed observations in the archived narrative, never date separators.
const withChanges=text=>esc(text).replace(/(^|\s)([+-]\d+(?:\.\d+)?%?)/g,
  (_,space,value)=>space+colored(value,direction(parseFloat(value))))
const pill=(s,c='')=>`<span class="pill ${c}">${esc(s)}</span>`
const switcher=(key,pairs)=>`<div class="switch">${pairs.map(([v,t])=>`<button data-option="${key}" data-value="${esc(v)}" aria-pressed="${S[key]===v}">${esc(t)}</button>`).join('')}</div>`
const option=(v,title,selected)=>`<option value="${esc(v)}" ${selected?'selected':''}>${esc(title)}</option>`
const note=s=>`<p class="note">${s}</p>`
const section=(title,sub='',tools='')=>`<div class="sectionhead"><div><h2>${title}</h2>${sub?`<small>${sub}</small>`:''}</div>${tools}</div>`
const panel=(title,content,tools='',sub='',cl='')=>`<section class="panel ${cl}">${section(title,sub,tools)}${content}</section>`
const table=(headers,items,cls='')=>`<div class="scroll"><table class="${cls}"><thead><tr>${headers.map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${items.length?items.map(row=>`<tr>${row.map(v=>`<td>${v??'—'}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${headers.length}" class="emptycell">没有符合条件的记录</td></tr>`}</tbody></table></div>`
const metric=(label,main,unit,below,values=null,tone='blue')=>`<section class="panel metric"><div>${label}</div><div class="number"><b class="${tone}">${main}</b><small>${unit}</small>${values?spark(values,C[tone]):''}</div><div class="below">${below}</div></section>`
const line=(label,get,color=C.blue,unit='%',fill=false)=>({label,get,color,unit,fill})
const netLine=(label,get,unit)=>({...line(label,get,C.flat,unit),tone:direction})
const link=(key,title)=>`<a class="jump" href="#${key}">${title}${icons('right',15)}</a>`
const expander=(title,html,open=false)=>`<details ${open?'open':''}><summary>${title}</summary><div class="details">${html}</div></details>`
const plot=(data,series,opts={})=>legend(series)+chart(data,series,opts)
const dated=(day,label)=>`<button class="link" data-day="${esc(day)}">${esc(label||day)}</button>`
function modal(title,html){
  $('#drawer-title').textContent=title
  $('#drawer-content').innerHTML=html
  if(!$('#drawer').open)$('#drawer').showModal()
  $('#drawer-content').scrollTop=0
}
export {$,icons,pct,colored,countText,withChanges,pill,switcher,option,note,section,panel,table,metric,line,netLine,link,expander,plot,dated,modal,seriesColors}

Object.assign(S,{batch:'',before:'',axis:'wide',span:'5',flowMode:'total',fundRange:'60',styleWindow:'5',styleMode:'intensity',benchmark:'300',sizeSample:'basket',ladder:'all',cap:'',boardMode:'count',industry:'',marginView:'balance',range:'20',sectorMode:'sectors',sectorMetric:'phase',stage:'',filter:'',sectorKey:'',period:'quarter',group:'大盘宽基',month:'',calMode:'proxy',related:'',poolSort:'',sectorOrder:'',rateMode:'fr',cmp:''})
const d=()=>D.day
function scissors(t,compact=false){
 const base=compact?'300':S.benchmark, n=compact?'5':S.styleWindow, mode=compact?'intensity':S.styleMode
 const unit=mode==='net'?' 亿元':' pp', axisUnit=mode==='net'?' 亿元':'%'
 const key=mode+n, name=base==='300'?'沪深 300':'中证 500', otherCode=base==='300'?'000300':'000905'
 const labels={intensity:'ETF 申赎强度',net:'ETF 申赎估算',return:'指数涨幅'}
 const one=!compact&&S.sizeSample==='one'&&mode!=='return'
 const getGap=x=>x.size?.[one?'oneGap':'gap']?.[base]?.[key], getSide=(x,k)=>x.size?.[one?'one':'sides']?.[k]?.[key]
 const last=t.at(-1), prior=t.at(-2),g=getGap(last),before=prior?getGap(prior):null
 const shift=valid(g)&&valid(before)?g-before:null
 const large=getSide(last,base),sm=getSide(last,'1000'),obs=last.size?.[one?'oneGap':'gap']?.[base]
 const different=obs?.['intensity'+n]*obs?.['return'+n]<0
 const other=last.size?.[one?'gap':'oneGap']?.[base]?.[key], sensitive=other*g<0
 const warning=t.slice(-Number(n)).flatMap(x=>(x.size?.warnings||[]).filter(v=>v.side==='1000'||v.side===base))
 const sensitivity=sensitive?`<div class="notice">样本敏感　${one?'四只组合':'单只代表 ETF'}差值 ${chg(other,2,unit)}，两种样本方向相反。</div>`:''
 const headline=valid(g)?g>0?'中证 1000 相对占优':g<0?name+' 相对占优':'两侧持平':'两侧资料待齐'
 const title=`中证 1000 − ${name} · ${n} 日${labels[mode]}差`
 const curve=[netLine('小盘减对照',getGap,unit)]
 const summary=`<div class="focus-metrics"><div><small>${n} 日剪刀差</small><b>${chg(g,2,unit)}</b></div><div><small>较上日</small><b>${chg(shift,2,unit)}</b></div><div><small>中证 1000</small><b>${chg(sm,2,axisUnit)}</b></div><div><small>${name}</small><b>${chg(large,2,axisUnit)}</b></div></div>`
 if(compact)return panel(title,summary+plot(t,curve,{h:163,zero:true,axis:2})+sensitivity+
   note(`${headline}。${different?'ETF 申赎强度与指数涨幅的相对方向相反。':''}正差也可能来自小盘赎回较少。`),link('flow','查看剪刀差'),'沪市固定 ETF 样本 · 分别按各自期初市值归一化')
 const basket=d().size?.baskets||{}
 const entries=['1000',base].flatMap(k=>Object.entries(basket[k]?.items||{}).map(([code,x])=>[
   k,code,esc(x.name||'缺行情'),f(x.units,2),f(x.close,3),f(x.value,2),x.issue?esc(x.issue):chg(x.flow,2)]))
 const legend=[line('中证 1000',x=>getSide(x,'1000'),C.blue,axisUnit),line(name,x=>getSide(x,base),C.violet,axisUnit)].map(s=>({...s,signed:true}))
 const opts=`<div class="rowtools">${switcher('styleMode',[['intensity','申赎强度差'],['net','申赎金额差'],['return','指数涨幅差']])}${mode==='return'?'':switcher('sizeSample',[['basket','各 4 只'],['one','代表 ETF']])}${switcher('styleWindow',[['1','1 日'],['5','5 日'],['20','20 日']])}</div>`
 const interpretation=`${one?'代表 ETF 为 512100 与 '+(base==='300'?'510300':'510500')+'。':''}${headline}。${different?'同期 ETF 申赎强度差与指数涨幅差异号，资金和价格表现背离。':''}正差表示小盘数值较高。即使两组都在净赎回，也可能出现正差。`
 return panel(title,opts+summary+`<div class="grid">${plotWrap(t,legend,{h:211,zero:true})}${plotWrap(t,curve,{h:211,zero:true})}</div>`+
    sensitivity+note(interpretation)+
    (warning.length&&!one&&mode!=='return'?warning.map(v=>note(`${v.day} · ${v.code} · ${withChanges(v.note)}，折算 ${chg(v.amount,2,' 亿元')}。`)).join(''):'')+
    table(['滚动区间','小盘申赎强度','对照申赎强度','强度差 / pp','净申赎差 / 亿','指数涨幅差 / pp'],[1,5,20].map(w=>[
     w+' 日',chg(last.size?.[one?'one':'sides']?.['1000']?.['intensity'+w],2,'%'),chg(last.size?.[one?'one':'sides']?.[base]?.['intensity'+w],2,'%'),
     chg(obs?.['intensity'+w],2),chg(obs?.['net'+w],2),chg(obs?.['return'+w],2)]))+
    expander('查看估算方法、两侧样本和依据',note(`中证 1000（000852）减 ${name}（${otherCode}）。组合各取 4 只沪市 ETF，代表 ETF 对照各取一只。先逐日按份额变化乘收盘价折算申赎，再累计最近 N 日，除以 N 个交易日前的样本总市值。金额差直接相减。指数涨幅按同期指数收盘价计算。pp 为百分点。`)+
      note('强度剔除了规模差异的直接影响，仍会受到申赎时点、折溢价和样本选择影响。任一侧缺必要资料时不计算该差值。风格样本独立于下方 22 只样本，重叠部分不重复计入总量。')+
      table(['指数','代码','名称','万份','收盘元','估算市值 / 亿','当日申赎 / 亿'],entries)),
    switcher('benchmark',[['300','对沪深 300'],['500','对中证 500']]),'同日同窗 · 左图看两侧，右图看差值')
}
function plotWrap(t,lines,opts){return `<div class="plot-wrap">${plot(t,lines,opts)}</div>`}
function fundWindow(items){
 const accum=new Map()
 function running(k,v){
    if(!valid(v)){accum.delete(k);return null}
    const result=(accum.get(k)||0)+v
    accum.set(k,result)
    return result
 }
 return items.map(x=>{
   const groups={}
   for(const [k,v] of Object.entries(x.groups))groups[k]={...v,cum:running(k,v.flow)}
   const m=x.marginDetail??(x.marginLatest?.date===x.day?x.marginLatest:{})
   const s=x.southDetail||{}
   return {...x,groups,m,s,broadCum:running('broad',x.broad),allCum:running('all',x.allFlow),
           marginCum:running('margin',x.margin),southCum:running('south',x.south)}
 })
}
function flowConfig(mode){
 const opt={
  total:{etf:['样本估算市值','Value'],m:[['两融余额',x=>x.m.balance],['融资余额',x=>x.m.financing],['融券余额',x=>x.m.short]],s:[['开通以来累计净买入',x=>x.s.accumulated]],
       group:'value',msg:'ETF 按当日份额乘收盘价估算市值，随价格和申赎共同变动。港股通累计额直接取自来源，单位为亿港元。'},
  daily:{etf:['当日申赎估算','Flow'],m:[['融资净买入',x=>x.margin]],s:[['南向净买入',x=>x.south]],
       group:'flow',msg:'日净额保留正负号。ETF 净申赎按收盘价折算，其他两项为来源观测。'},
  cum:{etf:['分段累计申赎','Cum'],m:[['区间累计融资净买入',x=>x.marginCum]],s:[['区间累计南向净买入',x=>x.southCum]],
       group:'cum',msg:'从所选窗口首个有效日开始累计。缺测时中断，下一有效日重新起算。港股通开通以来累计值请看总量。'},
  gross:{etf:['二级市场成交','Amount'],m:[['融资买入额',x=>x.m.buy]],s:[['成交额',x=>x.s.turnover],['买入',x=>x.s.buy],['卖出',x=>x.s.sell]],
       group:'amt',msg:'成交额与买入额衡量活动规模。港股通成交额为买入与卖出之和。'}
 }[mode]
 opt.lines=[line('全部 22 只',x=>x['all'+opt.etf[1]],C.blue,' 亿元'),line('其中宽基 9 只',x=>x[mode==='daily'?'broad':'broad'+opt.etf[1]],C.violet,' 亿元')].map(s=>({...s,signed:mode==='daily'||mode==='cum'}))
 return opt
}
function flows(){
  const r=d(), t=fundWindow(D.trend.slice(-Number(S.fundRange))), mode=S.flowMode,cfg=flowConfig(mode), groups=Object.entries(r.etf)
  const g=r.etf[S.group],m=r.marginLatest, prior=t.at(-2)
  const leaders=Object.entries(r.boards).sort((a,b)=>(b[1].shift??-99)-(a[1].shift??-99))
  const md=t.findLast(x=>valid(x.m.balance)),sd=t.findLast(x=>valid(x.s.accumulated))
  const modes=switcher('flowMode',[['total','总量'],['daily','单日净额'],['cum','分段累计'],['gross','成交与买入']])
  const range=switcher('fundRange',[['20','20 日'],['60','60 日'],['120','120 日'],['252','252 日']])
  const active=mode==='cum'||mode==='daily'
  const shots=(pairs,u)=>plot(t,pairs.map(([title,get],i)=>active?netLine(title,get,u):line(title,get,seriesColors[i],u)),{h:230,zero:active})
  return `<div class="rowtools">${pill(t[0].day+' 至 '+r.day+' · '+t.length+' 日')}${range}</div>
  ${scissors(t)}
  <div class="rowtools"><h2>资金总量与流动</h2>${modes}</div>
  <div class="metrics">
    ${metric('ETF 样本估算市值',f(r.allValue,0),'亿元','沪市 22 只 · 其中宽基 '+f(r.broadValue,0,' 亿'),t.map(x=>x.allValue))}
    ${metric('宽基申赎估算',signed(r.broad),'亿元','当日 · 五日累计 '+chg(r.broad5,1,' 亿'),t.map(x=>x.broad),direction(r.broad))}
    ${metric('两融余额',f(md?.m.balance,0),'亿元',md?md.day+' · 融资净额 '+chg(md.margin,1,' 亿'):'窗口内无有效日',t.map(x=>x.m.balance),'gold')}
    ${metric('南向累计净买入',f(sd?.s.accumulated,0),'亿港元',sd?sd.day+' · 日净额 '+chg(sd.south,1,' 亿'):'窗口内无有效日',t.map(x=>x.s.accumulated),'violet')}
  </div>
  ${note(cfg.msg)}
  <div class="grid">
    ${panel('杠杆资金 · 亿元',shots(cfg.m,' 亿元')+note(m.date?`最近有效日 ${m.date}，两融余额 ${f(m.balance,1,' 亿元')}，其中融资 ${f(m.financing,1,' 亿元')}，融券 ${f(m.short,1,' 亿元')}。缺测日不延用上日值。`:'暂无近期观测。'),'','融资净买入和两融余额按各自日期入库')}
    ${panel('港股通南向 · 亿港元',shots(cfg.s,' 亿港元')+note('沪深港股通合计，保留港元。内地交易日与港股通开通日可能不同。断点表示当日无可核实的记录。'),'','累计值为开通至观测日，日净额为买入减卖出')}
  </div>
  <div class="grid">
   ${panel('ETF · '+cfg.etf[0]+'（亿元）',plot(t,cfg.lines,{h:206,zero:active})+note('九只宽基包括沪市大盘、中小盘、科创三组固定样本。'),'')}
   ${panel('板块成交重心',table(['板块','成交 / 亿','占比','5日 Δ pp','上涨占比','冲击代理'],leaders.map(([k,b])=>[esc(k),f(b.amt,0),pct(b.share),chg(b.shift,2),pct(b.breadth),f(b.impact,2)]))+note('分母为沪深京有昨收且有成交的 A 股总额。占比上升可能由其他板块缩量引起。冲击代理单位为 bp / 百万元。'),'')}
  </div>
  ${panel('分组流动 · '+cfg.etf[0],plot(t,groups.map(([name],i)=>({...line(name,x=>x.groups[name]?.[cfg.group],seriesColors[i],' 亿元'),signed:active})),{h:255,zero:active})+
   table(['沪市固定样本','可用 / 全部','估算市值','当日申赎','较昨日','5 日合计','20 日合计','二级成交'],groups.map(([name,v])=>[
    `<button class="link ${name===S.group?'highlight':''}" data-option="group" data-value="${name}">${name}</button>`,v.covered+' / '+v.n,f(v.value),chg(v.flow),chg(v.diff),chg(v.sum5),chg(v.sum20),f(v.amt)]))+
    note('单位为亿元。点击组名查看样本。缺份额或有效价格、无法排除折算时暂停申赎合计。各组间的资金去向无法直接确定。'),modes,'同一组 ETF 的二级成交、估算市值和一级申赎分开统计')}
  ${panel(`${esc(S.group)} · 样本拆解`,plot(t,[{...line(S.group+cfg.etf[0],x=>x.groups[S.group]?.[cfg.group],C.blue,' 亿元',!active),tone:active?direction:null}],{h:172,zero:active})+
    table(['代码','ETF 名称','前日万份','当日万份','变动万份','收盘元','市值亿元','估算申赎亿元','成交亿元'],Object.entries(g.items).map(([code,x])=>[code,esc(x.name||'缺行情'),f(x.prior,2),f(x.units,2),chg(x.diff,2),f(x.close,3),f(x.value,2),x.issue?esc(x.issue):chg(x.flow,2),f(x.amt,2)]))+
    note('净申赎金额按份额变化（万份）× 当日未复权收盘价 ÷ 10,000 估算。实物申赎、折溢价和份额折算会影响解释。')+
    Object.entries(g.items).filter(([,x])=>x.warning).map(([code,x])=>note(code+' · '+esc(x.warning))).join(''),'')}
  <div class="grid">
   ${panel('单位成交波动',plot(t,[line('全样本中位数',x=>x.impact,C.blue,' bp / 百万元',true),line('前20日基准',x=>x.impactBase,C.amber,' bp / 百万元')],{h:180})+
    note('逐股计算绝对涨跌幅（bp）与成交额（百万元）之比，再取每日中位数。波动率、消息和交易制度都会影响该代理。'),pill('价格冲击代理'),'bp / 百万元 · 仅含有昨收与成交的 A 股')}
   ${panel('成交集中度',plot(t,[line('成交前50占比',x=>x.top50,C.blue,'%',true)],{h:180})+
    note(`成交前 50 只股票占全样本成交 ${pct(r.top50)}，五日变化 ${chg(r.top505,2,' 个百分点')}。`),'','沪深京有效样本 · 每日重新排序')}
  </div>
`
}
function derivatives(windowSize=20){
 const r=d(), opts=r.deriv?.options||{}, futures=r.deriv?.futures||{},t=D.trend.slice(-windowSize)
 const names={IO:'沪深300',MO:'中证1000',HO:'上证50',IF:'沪深300',IC:'中证500',IM:'中证1000'}
 const series=['IO','MO','HO'].map((k,i)=>line(names[k],x=>x.deriv?.options?.[k]?.volumePCR,seriesColors[i],''))
 const basis=['IF','IC','IM'].map((k,i)=>line(k+' · '+names[k],x=>x.deriv?.futures?.[k]?.basis,seriesColors[i]))
 return `<div class="grid">
  ${panel('股指期权 · 成交 PCR',plot(t,series,{h:180})+
    table(['标的','看跌 / 手','看涨 / 手','成交比','成交比偏离'],Object.entries(opts).map(([k,v])=>[esc(v.name),f(v.volumeP,0),f(v.volumeC,0),f(v.volumePCR,2),chg(v.relative,1,'%')]))+
    note('按全期限合约汇总看跌与看涨的成交量并相除。偏离比较此前 20 日成交比中位数。无法据此识别做市商净 Gamma 或交易动机。'),'','中金所 · 看跌 / 看涨')}
  ${panel('股指期货 · 期现偏离',plot(t,basis,{h:180})+
   table(['合约','期货收盘','现货收盘','相对现货'],Object.values(futures).map(x=>[esc(x.symbol),f(x.close,2),f(x.spot,2),chg(x.basis,2,'%')]))+
   note('期货收盘价除以同日现货指数收盘价减一。每日沿用归档中的代表合约，换月、股息和到期时间都会影响结果。未年化。'),'','正为升水，负为贴水')}
 </div>`
}

function risk(){
 const r=d(),t=D.trend.slice(-20), keys=['资金价格','杠杆','量能','扩散','情绪','ETF','衍生品']
 const nodes=keys.map(group=>{
   const entries=r.flags.filter(x=>x.group===group),hit=entries.filter(x=>x.hit),ok=entries.filter(x=>x.hit!==null)
   return `<div class="chainpart ${hit.length?'bad':ok.length?'good':''}"><small>${group}</small><b>${hit.length?'触发 '+hit.length+' 项':ok.length?'未触发':'缺观测'}</b><small>有效 ${ok.length} / ${entries.length}</small></div>`
 }).join('')
 const path=r.flags.map((v,i)=>`<tr><td>${esc(v.name)}</td>${t.map(x=>{let flag=x.flags[i];return `<td><button data-day="${x.day}" class="cell ${flag.hit===null?'unknown':flag.hit?'hit':'off'}" data-tip="${esc(x.day+'　'+flag.name+'\n'+flag.basis)}" aria-label="${esc(x.day+flag.name)}">${flag.hit===null?'?':flag.hit?flag.days:'·'}</button></td>`}).join('')}</tr>`).join('')
 const events=t.flatMap((x,i)=>x.flags.filter(a=>a.hit&&a.days===1).map(a=>[dated(x.day),pill(a.group),esc(a.name),withChanges(a.basis)]))
 return `<section class="panel">${section('压力观察链','仅按机制分组，时间先后与同现都无法证明因果。',pill(r.alerts+' 项触发 · '+r.checked+' 项可核实',r.alerts?'gold':'info'))}
 <div class="chain">${nodes}</div></section>
 ${panel('风险累积与消退',`<div class="scroll"><table class="matrix risk"><thead><tr><th>规则</th>${t.map(x=>`<th>${x.day.slice(5).replace('-','/')}</th>`).join('')}</tr></thead><tbody>${path}</tbody></table></div>`+note('橙色数字为连续触发日数，灰蓝点表示未触发，问号表示缺观测。缺测会中断连续计数。点击任一格回到对应日期。'),pill('近 20 日'))}
 ${derivatives()}
 ${panel('逐项判断',`<div class="rules">${r.flags.map(v=>`<div class="rule"><div class="split"><b>${esc(v.name)}</b>${v.hit===null?pill('待核实'):v.hit?pill(`连续 ${v.days} 日`,'danger'):pill('未触发','info')}</div>
 <p>${withChanges(v.basis)}</p></div>`).join('')}</div>
 `, `<button class="trace" data-cmd="methods">研究边界</button>`,'缺测单独标识，预警只用于市场环境研究')}
 ${panel('首次触发时间线',table(['日期','观察层','预警','当日证据'],events.reverse(),'timeline'),'','近 20 日内每轮连续触发的第一天，最近在前')}
`
}
const calendarGuide={
 proxy:'情绪偏强或强势为红色，偏弱或低迷为绿色，中性为灰色。',
 risk:'昨涨停大跌率较高为橙色，较低为蓝色。',
 broad:'宽基净申购为红色，净赎回为绿色。'
}
function calendarTone(mode,obs){
 const value=obs[mode]
 if(!valid(value))return 'flat'
 if(mode==='risk')return obs.riskLevel==='较高'?'bad':obs.riskLevel==='较低'?'good':''
 if(mode==='proxy')return sentiment(obs.level)
 return direction(value)
}
function calendarView(){
 const all=D.calendar, months=[...new Set(all.map(v=>v.day.slice(0,7)))].reverse()
 if(!months.includes(S.month)) S.month=d().day.slice(0,7)
 const [y,m]=S.month.split('-').map(Number), first=(new Date(y,m-1,1).getDay()+6)%7, count=new Date(y,m,0).getDate()
 const index=months.indexOf(S.month)
 let cells='<div></div>'.repeat(first)
 for(let i=1;i<=count;i++){
   const day=S.month+'-'+String(i).padStart(2,'0'), obs=all.find(v=>v.day===day)
   if(!obs){cells+=`<div class="closed">${i}</div>`;continue}
   const value=obs[S.calMode]
   const tone=calendarTone(S.calMode,obs)
   cells+=`<button data-day="${day}" class="cal ${tone} ${day===d().day?'selected':''}"><span>${i}<i>${obs.alerts?obs.alerts+' 项':''}</i></span><b>${f(value,1)}</b><small>沪深300 ${chg(obs.big,2,'%')}</small></button>`
 }
 const older=all.find(v=>v.day===S.cmp)||all.at(Math.max(0,all.findIndex(v=>v.day===d().day)-1))
 const current=all.find(v=>v.day===d().day)
 const actions=`<div class="monthtools"><button aria-label="上一月" data-month="${months[index+1]||''}" ${index+1>=months.length?'disabled':''}>${icons('prev')}</button><select aria-label="回看月份" id="month">${months.map(v=>option(v,v,v===S.month)).join('')}</select><button aria-label="下一月" data-month="${months[index-1]||''}" ${!index?'disabled':''}>${icons('next')}</button></div>`
 return `<div class="rowtools">${actions}${switcher('calMode',[['proxy','盘后情绪'],['risk','昨涨停大跌率 %'],['broad','宽基估算 · 亿']])}</div>
 ${panel('历史环境日历',`<div class="calendar-grid">${['一','二','三','四','五','六','日'].map(n=>`<strong>周${n}</strong>`).join('')}${cells}</div>`+
  note(calendarGuide[S.calMode]+' 右上角为预警项数，横线表示缺测。点击日期可回看当日快照。'),link('overview','分析所选日'),`${all.at(0).day} 至 ${all.at(-1).day} · 共 ${all.length} 个归档日`)}
 <div class="grid">
  ${panel('两日对照',table(['指标',older.day,current.day,'变化'],[['盘后情绪','proxy'],['昨涨停大跌率 %','risk'],['成交亿元','turnover'],['宽基估算亿元','broad'],['沪深300 %','big']].map(([k,v])=>[k,...[older,current].map(x=>colored(f(x[v],2),['proxy','broad','big'].includes(v)?calendarTone(v,x):'')),chg(valid(current[v])&&valid(older[v])?current[v]-older[v]:null,2)])),`<select id="compare" aria-label="比较日">${[...all].reverse().map(x=>option(x.day,x.day,x.day===older.day)).join('')}</select>`)}
  ${panel('版本回放',`<p>分析日 ${current.day}　${pill('R'+D.release.id,'info')}</p><label class="field">归档版本<select id="batch">${option('','最新重构',!S.batch)}${D.sessions.map(v=>option(v.id,`R${v.id} · ${v.finished.slice(0,19)}`,String(v.id)===String(S.batch))).join('')}</select></label>
   <label class="field">上海时间 · 按归档时点回放<input type="datetime-local" id="asof" value="${esc(S.before.slice(0,16)||current.day+'T23:59')}"></label>
   <div class="rowtools"><button data-cmd="asof">严格回放</button><button data-cmd="latest">返回最新版本</button></div>
   ${note('上海时间。若当时没有完成归档，将不显示事后才获得的快照。')}
   `)}
 </div>`
}
export {flows,scissors,risk,calendarView}
export function futures(){
 const r=d()
 const rows=Object.entries(r.contracts).flatMap(([k,items])=>items.map(x=>{
   const ref=r.deriv?.futures?.[k]
   return [esc(k),esc(x.symbol),x.symbol===ref?.symbol?pill('代表合约','info'):'',f(x.close,2),f(ref?.spot,2)]
 }))
 return '<div class="rowtools">'+pill(r.day,'info')+switcher('range',[['20','20 日'],['60','60 日']])+'</div>'+
   derivatives(Number(S.range))+
   panel('各期限合约',table(['品种','合约','标记','期货收盘 / 点','现货收盘 / 点'],rows)+
     note('按中金所日表列示各期限收盘价。期现偏离图按当日代表合约展示，跨月时合约可能变化。'),pill(r.day),'中金所日表')
}

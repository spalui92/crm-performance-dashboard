"use strict";
(() => {
  // The navigation may change height with zoom or font metrics; reserve its measured height.
  if(typeof ResizeObserver!=="undefined"){
    const header=document.querySelector(".topbar");
    const syncHeader=()=>document.documentElement.style.setProperty("--topbar-height",header.getBoundingClientRect().height+"px");
    if(header){syncHeader();new ResizeObserver(syncHeader).observe(header);}
  }
  const D=window.CRM_DATA;
  if(!D){document.getElementById("dashboard").insertAdjacentHTML("afterbegin",'<p class="wrap">Data could not be loaded. Download the aggregate CSV instead.</p>');return;}
  const $=id=>document.getElementById(id);
  const fmt=n=>Number(n).toLocaleString("en-US");
  const num=(n,d=2)=>n===null?"—":n.toFixed(d);
  const pct=(a,b)=>b?num(a/b*100,2)+"%":"—";
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const channelNames=D.dimensions[0];
  const statusNames=D.dimensions[3];
  const COLORS={closed:"#087e75",open:"#d36b43",pending:"#b9af9c",negative:"#d36b43",neutral:"#b9af9c",positive:"#087e75"};
  const totals=rows=>rows.reduce((acc,r)=>{for(let i=0;i<10;i++)acc[i]+=r[i+4];return acc;},Array(10).fill(0));
  const sum=rows=>rows.reduce((a,r)=>a+r[4],0);
  const selected=[-1,-1,-1,-1];
  const matching=(r,filter=selected)=>filter.every((n,i)=>n<0||r[i]===n);
  const byDim=(rows,dim,index)=>rows.filter(r=>r[dim]===index);
  const closedCount=rows=>sum(byDim(rows,3,statusNames.indexOf("Closed")));
  const aggregateRows=(rows,names)=>names.map((name,i)=>({name,v:rows.reduce((a,r)=>a+(r[4]===i?r[5]:0),0)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v||a.name.localeCompare(b.name));
  const full=totals(D.cube);
  const verified=()=>[full[0],closedCount(D.cube)/full[0],full[0]-closedCount(D.cube),full[1]/full[0],full[2],full[9]/3600/full[8],full[5]/full[4],full[6]/full[4]].every((x,i)=>Math.abs(x-D.checks[i].workbook)<1e-7);
  if(!verified()){$("kpis").textContent="Data reconciliation failed. Dashboard unavailable.";return;}
  const dots=$("hero-dots");const hot=Math.round(full[2]/D.stats.urgent*100);
  for(let i=0;i<100;i++)dots.append(el("i",i<hot?"hot":""));
  $("hero-gap").firstChild.nodeValue=fmt(full[2]);
  function bars(container,items,options={}){
    container.replaceChildren();
    if(!items.length){container.append(el("p","no-data","No eligible records in this selection."));return;}
    const max=options.max||Math.max(...items.map(x=>x.v),1);
    for(const item of items){
      const row=el("div","bar-row");
      row.append(el("span","bar-label",item.name));
      const track=el("div","bar-track"), fill=el("span","bar-fill"+(item.color?" "+item.color:""));
      fill.style.width=Math.max(0,Math.min(100,item.v/max*100))+"%";
      track.setAttribute("aria-hidden","true");track.append(fill);row.append(track,el("span","bar-value",item.label??fmt(item.v)));
      if(item.title)row.title=item.title;
      container.append(row);
    }
  }
  function stacks(container,items,legendItems){
    container.replaceChildren();
    const max=Math.max(0,...items.map(x=>x.values.reduce((a,b)=>a+b,0)));
    if(!max){container.append(el("p","no-data","No eligible records in this selection."));return;}
    items.forEach(item=>{
      const row=el("div","stack-row"),track=el("div","stack-track"),n=item.values.reduce((a,b)=>a+b,0);
      row.append(el("span","bar-label",item.name));
      item.values.forEach((v,i)=>{
        const seg=el("span","stack-segment");
        seg.style.width=v/max*100+"%";seg.style.background=legendItems[i].color;seg.title=legendItems[i].name+": "+fmt(v);
        track.append(seg);
      });
      track.setAttribute("role","img");track.setAttribute("aria-label",legendItems.map((l,i)=>l.name+" "+item.values[i]).join(", "));
      row.append(track,el("span","bar-value",fmt(n)));container.append(row);
    });
    const legend=el("div","chart-legend");legendItems.forEach(item=>{const label=el("span");const swatch=el("i");swatch.style.background=item.color;label.append(swatch,document.createTextNode(item.name));legend.append(label);});container.append(legend);
  }
  const lifecycle=["Closed","Open","Pending Customer Response"];
  function donut(container,rows){
    container.replaceChildren();const n=sum(rows);
    if(!n){container.append(el("p","no-data","No eligible records in this selection."));return;}
    const colors=[COLORS.closed,COLORS.open,COLORS.pending];
    const counts=lifecycle.map(s=>sum(byDim(rows,3,statusNames.indexOf(s))));
    const layout=el("div","donut-layout"),ring=el("div","donut"),center=el("div","donut-center"),key=el("div","donut-key");
    let offset=0;ring.style.background="conic-gradient("+counts.map((v,i)=>{let start=offset;offset+=v/n*100;return colors[i]+" "+start+"% "+offset+"%";}).join(",")+")";
    ring.setAttribute("role","img");ring.setAttribute("aria-label",lifecycle.map((x,i)=>x+": "+fmt(counts[i])+" ("+pct(counts[i],n)+")").join("; "));
    center.append(el("strong","",fmt(n)),el("span","","tickets"));ring.append(center);layout.append(ring,key);
    lifecycle.forEach((x,i)=>{const entry=el("div","donut-entry"),swatch=el("i"),label=el("span","",x==="Pending Customer Response"?"Pending customer":x);swatch.style.background=colors[i];label.append(el("small","",fmt(counts[i])+" tickets"));entry.append(swatch,label,el("b","",pct(counts[i],n)));key.append(entry);});container.append(layout);
  }
  function matrix(container,rows){
    container.replaceChildren();const wrapper=el("div","matrix-wrap"),table=el("table","matrix"),head=el("thead"),header=el("tr"),body=el("tbody");
    table.setAttribute("aria-label","Missing response timestamp by channel and priority");header.append(el("th","","Channel"));
    const priorities=["Critical","High","Medium","Low"].map(name=>[name,D.dimensions[1].indexOf(name)]);
    priorities.forEach(([name])=>{const h=el("th","",name);h.setAttribute("scope","col");header.append(h);});head.append(header);table.append(head,body);wrapper.append(table);container.append(wrapper);
    channelNames.forEach((name,c)=>{const row=el("tr"),h=el("th","",name);h.setAttribute("scope","row");row.append(h);priorities.forEach(([priority,p])=>{
      const a=totals(rows.filter(r=>r[0]===c&&r[1]===p)),n=a[0],missing=n-a[1],ratio=n?missing/n:0;
      const td=el("td"),btn=el("button","heat-cell",n?pct(missing,n):"—");btn.type="button";btn.disabled=!n;btn.append(el("span","",n?fmt(missing)+"/"+fmt(n):"No data"));btn.style.background=n?`rgb(${Math.round(247-75*ratio)},${Math.round(235-119*ratio)},${Math.round(220-154*ratio)})`:"#eeece4";
      btn.setAttribute("data-count",String(n));btn.setAttribute("data-missing",String(missing));btn.setAttribute("aria-label",`${name}, ${priority}: ${fmt(missing)} missing of ${fmt(n)} tickets. ${n?"Filter to this cell":"No eligible records"}`);
      btn.addEventListener("click",()=>{selected[0]=c;selected[1]=p;$("filter-0").value=c;$("filter-1").value=p;render();$("filter-0").focus();});td.append(btn);row.append(td);
    });body.append(row);});
  }
  D.dimNames.forEach((name,i)=>{
    const label=el("label","filter",name);const control=el("select");
    control.id="filter-"+i;control.setAttribute("aria-label",name);
    [["All",-1],...D.dimensions[i].map((v,j)=>[v,j])].forEach(([name,value])=>{const opt=el("option","",name);opt.value=value;control.append(opt);});
    control.addEventListener("change",()=>{selected[i]=+control.value;render();});
    label.append(control);$("filter-controls").append(label);
  });
  function render(){
    const rows=D.cube.filter(r=>matching(r));
    const m=totals(rows),[count,resp,gap,urgentUnresolved,rated,ratingsum,pos,neg,valid,seconds]=m;
    const closed=closedCount(rows),urgent=sum(rows.filter(r=>["High","Critical"].includes(D.dimensions[1][r[1]])));
    $("cohort-label").textContent=(selected.every(x=>x<0)?"All ":"")+fmt(count)+" ticket"+(count===1?"":"s");
    const kpis=[
      ["Total tickets",fmt(count),"Selected ticket records"],
      ["Ticket closure rate",pct(closed,count),fmt(closed)+" closed / "+fmt(count)+" tickets"],
      ["Unresolved tickets",fmt(count-closed),"Open + pending customer response",true],
      ["Recorded first response",pct(resp,count),fmt(resp)+" records / "+fmt(count)+" tickets"],
      ["Urgent missing response",fmt(gap),fmt(gap)+" of "+fmt(urgent)+" critical / high",true],
      ["Mean post-response duration",valid?num(seconds/3600/valid)+" h":"—",fmt(valid)+" eligible paired timestamps"],
      ["Average CSAT",rated?num(ratingsum/rated)+"/5":"—",fmt(rated)+" valid ratings"],
      ["Positive CSAT rate",pct(pos,rated),fmt(pos)+" ratings 4–5 / "+fmt(rated)+" rated"]
    ];
    $("kpis").replaceChildren(...kpis.map(([name,v,detail,alert])=>{
      const card=el("div","kpi"+(alert?" alert":""));
      card.append(el("div","kpi-name",name),el("div","kpi-value",v),el("div","kpi-detail",detail));return card;
    }));
    const active=selected.map((n,i)=>n<0?null:D.dimNames[i]+": "+D.dimensions[i][n]).filter(Boolean);
    $("selection-note").textContent=active.length?active.join(" · ")+" | "+pct(count,full[0])+" of the full snapshot":"Full snapshot · All charts use the same selected cohort, except the labelled product explorer.";
    $("download-cohort").disabled=!count;
    donut($("lifecycle-donut"),rows);matrix($("response-matrix"),rows);
    stacks($("status-chart"),channelNames.map((name,i)=>({name,values:lifecycle.map(s=>sum(rows.filter(r=>r[0]===i&&r[3]===statusNames.indexOf(s))))})),[{name:"Closed",color:COLORS.closed},{name:"Open",color:COLORS.open},{name:"Pending",color:COLORS.pending}]);
    vertical($("urgent-chart"),channelNames.map((name,i)=>{const r=byDim(rows,0,i);return {name,v:totals(r)[2],color:"amber",title:"Missing recorded response among Critical/High tickets"};}));
    stacks($("rating-chart"),channelNames.map((name,i)=>{const a=totals(byDim(rows,0,i));return {name,values:[a[7],a[4]-a[6]-a[7],a[6]]};}),[{name:"Negative 1–2",color:COLORS.negative},{name:"Neutral 3",color:COLORS.neutral},{name:"Positive 4–5",color:COLORS.positive}]);
    bars($("product-chart"),aggregateRows(D.products.filter(r=>matching(r)),D.productNames).slice(0,10));
    bars($("issue-chart"),aggregateRows(D.issues.filter(r=>matching(r)),D.issueNames).map(x=>({...x,color:x.name==="Unspecified"?"amber":""})));
    bars($("context-chart"),aggregateRows(D.contexts.filter(r=>matching(r)),D.contextNames));
    vertical($("escalation-chart"),channelNames.map((name,i)=>({name,v:totals(byDim(rows,0,i))[3],color:"amber"})));
    const durationItems=channelNames.map((name,i)=>{const a=totals(byDim(rows,0,i));return {name,v:a[8]?a[9]/3600/a[8]:0,label:a[8]?num(a[9]/3600/a[8])+" h":"—",title:fmt(a[8])+" eligible records"};});
    vertical($("duration-chart"),durationItems);
  }
  $("download-cohort").addEventListener("click",()=>{
    const rows=D.cube.filter(r=>matching(r));if(!rows.length)return;
    const header=[...D.dimNames,"Tickets","Recorded first response","Urgent missing response","Urgent unresolved","Rated","Rating sum","Positive ratings","Negative ratings","Valid duration count","Valid duration sum seconds"];
    const quote=x=>'"'+String(x).replaceAll('"','""')+'"';
    const csv=[header,...rows.map(r=>[...r.slice(0,4).map((v,i)=>D.dimensions[i][v]),...r.slice(4)])].map(r=>r.map(quote).join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}));const link=el("a");link.href=url;link.download="beyond-the-call-selected-cohort.csv";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  $("reset").addEventListener("click",()=>{selected.fill(-1);D.dimNames.forEach((_,i)=>$("filter-"+i).value=-1);render();});render();
  D.productNames.forEach(name=>{const option=el("option","",name);option.value=name;$("product-select").append(option);});
  $("product-select").value="Canon EOS";
  function renderProduct(){
    const name=$("product-select").value, items=D.productIssue.filter(x=>x[0]===name).map(x=>({name:x[1],v:x[2],color:x[1]==="Unspecified"?"amber":""})).sort((a,b)=>b.v-a.v);
    const n=items.reduce((a,x)=>a+x.v,0), urgentRow=D.productUrgent.find(x=>x[0]===name);
    const metrics=[["Total product tickets",fmt(n)],["Urgent tickets",fmt(urgentRow[1])],["Urgent unresolved",fmt(urgentRow[2])],["Urgent unresolved rate",pct(urgentRow[2],urgentRow[1])]];
    $("product-kpis").replaceChildren(...metrics.map(([label,value])=>{const card=el("div","product-kpi");card.append(el("b","",value),el("span","",label));return card;}));
    bars($("product-detail-chart"),items);
  }
  $("product-select").addEventListener("change",renderProduct);renderProduct();
  const byChannel=(metric)=>channelNames.map((name,i)=>({name,v:totals(byDim(D.cube,0,i))[metric]}));
  const story=[
    {title:"Timestamp integrity",sub:"Closed tickets · n = 2,769",items:[{name:"Nonnegative pairs",v:D.stats.valid_duration},{name:"Reversed pairs",v:D.stats.reversed,color:"amber"}],note:"49.30% of closed tickets have chronologically reversed events. Do not swap timestamps or impute a duration."},
    {title:"A closed ticket ≠ a satisfied customer",sub:"Recorded feedback · n = 2,769",items:[{name:"Negative (1–2)",v:full[7],color:"rust"},{name:"Neutral (3)",v:full[4]-full[6]-full[7],color:"amber"},{name:"Positive (4–5)",v:full[6]}],note:"39.80% negative vs. 39.26% positive. The 5,700 unresolved tickets contain no recorded ratings."},
    {title:"Urgent missing response records",sub:"Critical or high-priority tickets · n = 4,214",items:byChannel(2).sort((a,b)=>b.v-a.v).map((x,i)=>({...x,color:i===0?"amber":""})),note:"Email has the largest urgent response-record gap (365). Audit whether the gap reflects routing, recording or real service delays."},
    {title:"The five largest product workloads",sub:"All tickets · top five of 42 products",items:aggregateRows(D.products,D.productNames).slice(0,5).map((x,i)=>({...x,color:i===0?"amber":""})),note:"The top five represent only 13.40% of tickets. Use product-specific workload signals; do not infer defect rates."},
    {title:"The opening text is often generic",sub:"Primary classification · n = 8,469",items:[{name:"Generic opening",v:D.stats.generic,color:"amber"},{name:"Specific opening",v:D.stats.specific}],note:"2,381 of 2,601 specific openings fall outside the analyst-defined expected subject mapping. Validate the taxonomy before relying on it."}
  ];
  const steps=[...document.querySelectorAll(".story-step")];
  function vertical(container,items){
    container.replaceChildren();
    const max=Math.max(1,...items.map(x=>x.v));
    const plot=el("div","column-plot");
    items.forEach(item=>{
      const cell=el("div","column-item"), scale=el("div","column-scale"), fill=el("div","column-fill"+(item.color?" "+item.color:""));
      const val=el("strong","column-value",item.label??fmt(item.v));
      if(item.label==="—") cell.classList.add("not-eligible");
      fill.style.height=(item.v/max*100)+"%"; fill.style.setProperty("--bar-size",(item.v/max*100)+"%"); fill.append(val);scale.append(fill);
      cell.append(scale,el("span","column-name",item.name));
      if(item.title) cell.title=item.title;
      plot.append(cell);
    });
    container.append(plot);
  }
  function split(container,items){
    const total=items.reduce((a,x)=>a+x.v,0),row=el("div","split-meter"),legend=el("div","split-key");
    items.forEach(item=>{
      const seg=el("div","split-segment"+(item.color?" "+item.color:""));
      seg.style.flex=item.v+" 1 0";seg.title=item.name+": "+fmt(item.v);row.append(seg);
      const entry=el("div","split-entry"),dot=el("i","split-dot"+(item.color?" "+item.color:""));
      entry.append(dot,el("span","",item.name),el("strong","",fmt(item.v)),el("small","",pct(item.v,total)));legend.append(entry);
    });
    row.setAttribute("role","img");row.setAttribute("aria-label",items.map(x=>x.name+": "+fmt(x.v)).join(", "));
    container.append(row,legend);
  }
  story.forEach((scene,i)=>{
    const step=steps[i], article=el("div","chapter-copy"),card=el("div","story-panel"),header=el("div","panel-header");
    while(step.firstChild)article.append(step.firstChild);
    header.append(el("span","","THE EVIDENCE"),el("span","",String(i+1).padStart(2,"0")+" / 05"));
    const chart=el("div","story-chart");
    card.append(header,el("h3","",scene.title),el("p","scene-sub",scene.sub),chart,el("p","chart-annotation",scene.note));
    step.append(article,card);
    if([0,1,4].includes(i))split(chart,scene.items);else vertical(chart,scene.items);
  });
  let queued=false;
  function scrollUpdate(){
    const fullHeight=document.documentElement.scrollHeight-innerHeight;
    $("progress").style.width=(fullHeight?Math.min(100,scrollY/fullHeight*100):0)+"%";
    queued=false;
  }
  addEventListener("scroll",()=>{if(!queued){queued=true;requestAnimationFrame(scrollUpdate);}},{passive:true});addEventListener("resize",scrollUpdate);scrollUpdate();
})();

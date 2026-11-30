(function(){
"use strict";
const $=s=>document.querySelector(s);
const STG=[["product_viewed","Product viewed"],["cart_added","Cart added"],["checkout_started","Checkout started"],["payment_attempted","Payment attempted"],["payment_success","Payment success"],["order_completed","Order completed"]];
const FLAGS=STG.map(s=>s[0]).concat(["cancelled","delivered","rto","support_contact","repeat_order_30d"]);
const FL={device:"Device",city:"City",category:"Category",acquisition_channel:"Channel",experiment_group:"Experiment group"};
const REQ=["user_id","event_date","revenue"].concat(Object.keys(FL),STG.map(s=>s[0]),["cancelled","repeat_order_30d"]);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const pc=(a,b)=>b?a/b*100:0,f1=v=>v.toFixed(1)+"%",num=v=>Math.round(v).toLocaleString("en-US");
let DATA=[],F={},DIM="device",TM="conv";

// ---------- Sample data (synthetic, illustrative) ----------
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function sample(){
 const r=rng(7),pick=a=>a[Math.floor(r()*a.length)];
 const cities=["Mumbai","Delhi","Bengaluru","Hyderabad","Pune","Chennai"],
  prod={Electronics:["Earbuds","Smartwatch","Power bank"],Fashion:["Sneakers","Jacket","Backpack"],Home:["Lamp","Cookware","Bedding"],Beauty:["Serum","Perfume","Hair dryer"],Grocery:["Snack box","Coffee","Olive oil"]},
  chs={Organic:1,"Paid search":.95,Social:.78,Email:1.25,Referral:1.1},cats=Object.keys(prod),chn=Object.keys(chs),out=[];
 const base=Date.UTC(2026,0,1);
 for(let i=0;i<20000;i++){
  const device=r()<.66?"Mobile":"Desktop",city=pick(cities),category=pick(cats),ch=pick(chn),g=r()<.5?"Control":"Treatment";
  const cart=r()<.24*chs[ch],chk=cart&&r()<(device=="Mobile"?.52:.74)*(category=="Electronics"?.92:1),
   pay=chk&&r()<(city=="Delhi"?.74:.84),ok=pay&&r()<(device=="Mobile"?.86:.93)*(city=="Chennai"?.94:1),done=ok&&r()<.97;
  const q=cart?1+Math.floor(r()*3):0,price=Math.round(300+r()*2700),disc=pick([0,5,10,15,20]),cv=Math.round(q*price*(1-disc/100));
  const can=done&&r()<.05?1:0,del=done&&!can?1:0;
  out.push({order_id:done?"O"+i:"",user_id:"U"+i,event_date:new Date(base+Math.floor(r()*90)*864e5).toISOString().slice(0,10),city,device,acquisition_channel:ch,category,product:pick(prod[category]),quantity:q,unit_price:price,discount_pct:disc,cart_value:cv,
   product_viewed:1,cart_added:+cart,checkout_started:+chk,payment_attempted:+pay,payment_success:+ok,order_completed:+done,delivery_hours:del?Math.round(24+r()*72):0,cancelled:+can,delivered:+del,rto:del&&r()<(device=="Mobile"?.08:.05)?1:0,rating:del?1+Math.floor(r()*5):0,support_contact:done&&r()<.08?1:0,repeat_order_30d:del&&r()<.2*chs[ch]?1:0,experiment_group:g,revenue:done&&!can?cv:0});
 }
 return out;
}

// ---------- CSV ----------
function parseCSV(t){const rows=[];let r=[],f="",q=false;
 for(let i=0;i<t.length;i++){const c=t[i];
  if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}
  else if(c=='"')q=true;else if(c==","){r.push(f);f=""}
  else if(c=="\n"||c=="\r"){if(c=="\r"&&t[i+1]=="\n")i++;r.push(f);f="";if(r.length>1||r[0]!=="")rows.push(r);r=[]}else f+=c}
 if(f||r.length){r.push(f);rows.push(r)}return rows}
const bool=v=>/^(1|true|yes|y)$/i.test(String(v==null?"":v).trim())?1:0;
function norm(o){const x=Object.assign({},o);FLAGS.forEach(k=>x[k]=bool(o[k]));x.t=Date.parse(o.event_date);x.revenue=+o.revenue||+o.cart_value||0;return x}
function load(text,name){
 const rows=parseCSV(text),h=rows[0].map(s=>s.trim().toLowerCase()),miss=REQ.filter(k=>h.indexOf(k)<0&&!(k=="revenue"&&h.indexOf("cart_value")>=0));
 if(miss.length)return msg("Missing columns: "+miss.join(", "),true);
 DATA=rows.slice(1).map(r=>{const o={};h.forEach((k,i)=>o[k]=r[i]);return norm(o)}).filter(x=>x.user_id);
 if(!DATA.length)return msg("No data rows found.",true);
 setSrc(false,name);start()}
function msg(t,err){const n=$("#srcNote");n.textContent=t;n.className="note"+(err?" err":"")}
function setSrc(isSample,name){
 const p=$("#srcPill");p.textContent=isSample?"Sample data":"Your data";p.className="pill "+(isSample?"sample":"real");
 msg(isSample?"All figures below come from a synthetic, illustrative dataset of 20,000 records. They are not real business results. Load your CSV to compute real values.":"Computed in your browser from "+name+" ("+DATA.length.toLocaleString("en-US")+" records). Nothing is uploaded.")}

// ---------- Aggregation ----------
function agg(rs){
 const S=STG.map(()=>new Set());let o=0,rev=0,can=0,rep=0;
 for(const x of rs){STG.forEach((s,i)=>{if(x[s[0]])S[i].add(x.user_id)});if(x.order_completed){o++;rev+=x.revenue;can+=x.cancelled;rep+=x.repeat_order_30d}}
 const n=S.map(s=>s.size);
 return{n,o,aov:o?rev/o:0,can:pc(can,o),rep:pc(rep,o),conv:pc(n[5],n[0]),c2c:pc(n[2],n[1]),c2p:pc(n[3],n[2]),ps:pc(n[4],n[3]),c2o:pc(n[5],n[2]),step:n.map((v,i)=>i?pc(v,n[i-1]):100)}}
const rows=()=>DATA.filter(d=>Object.keys(F).every(k=>!F[k]||d[k]===F[k]));
const uniq=k=>[...new Set(DATA.map(d=>d[k]))].filter(Boolean).sort();
const active=()=>Object.keys(F).some(k=>F[k]);

// ---------- Filters ----------
function buildFilters(){
 F={};$("#filters").innerHTML=Object.keys(FL).map(k=>`<label>${FL[k]}<select data-k="${k}"><option value="">All</option>${uniq(k).map(v=>`<option>${esc(v)}</option>`).join("")}</select></label>`).join("");
 document.querySelectorAll("#filters select").forEach(s=>s.onchange=()=>{F[s.dataset.k]=s.value;render()})}
$("#clearF").onclick=()=>{F={};document.querySelectorAll("#filters select").forEach(s=>s.value="");render()};

// ---------- Charts ----------
function line(el,labels,vals,avg,fmt){
 const W=560,H=230,p=36,mn=Math.min(...vals,avg),mx=Math.max(...vals,avg),pad=(mx-mn||1)*.2,lo=Math.max(0,mn-pad),hi=mx+pad;
 const x=i=>p+i*(W-p-12)/Math.max(1,vals.length-1),y=v=>H-p-(v-lo)/(hi-lo)*(H-p-14);
 let g="";for(let k=0;k<4;k++){const v=lo+(hi-lo)*k/3;g+=`<line x1="${p}" x2="${W-8}" y1="${y(v)}" y2="${y(v)}" stroke="#e3e8f2"/><text x="2" y="${y(v)+4}" font-size="10" fill="#5b6784">${fmt(v)}</text>`}
 const pts=vals.map((v,i)=>x(i)+","+y(v)).join(" ");
 const lab=labels.map((l,i)=>i%2?"":`<text x="${x(i)}" y="${H-10}" font-size="10" fill="#5b6784" text-anchor="middle">${l}</text>`).join("");
 el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Weekly trend">${g}${lab}<line x1="${p}" x2="${W-8}" y1="${y(avg)}" y2="${y(avg)}" stroke="#0f1a2e" stroke-dasharray="4"/><polygon points="${x(0)},${H-p} ${pts} ${x(vals.length-1)},${H-p}" fill="rgba(37,99,235,.1)"/><polyline points="${pts}" fill="none" stroke="#2563eb" stroke-width="2.5"/>${vals.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="#0ea5a4"/>`).join("")}</svg>`}

// ---------- Render ----------
const K=[["Orders","o",num,0],["Overall conversion","conv",f1,1],["Cart to checkout","c2c",f1,1],["Checkout to payment","c2p",f1,1],["Payment success rate","ps",f1,1],["AOV","aov",v=>v.toLocaleString("en-US",{maximumFractionDigits:0}),1],["Cancellation rate","can",f1,-1],["Repeat order rate (30d)","rep",f1,1]];
const TMS=[["conv","Overall conversion",f1],["c2c","Cart to checkout",f1],["c2p","Checkout to payment",f1],["ps","Payment success",f1],["o","Orders",num]];
function render(){
 const rs=rows(),a=agg(rs),b=agg(DATA);
 $("#kpis").innerHTML=K.map(k=>{let d="";if(active()&&k[3]){const v=k[1]=="aov"?pc(a.aov-b.aov,b.aov):a[k[1]]-b[k[1]],good=v*k[3]>=0;d=`<small class="${good?"up":"dn"}">${v>=0?"+":""}${v.toFixed(1)}${k[1]=="aov"?"%":" pts"} vs all</small>`}
  return`<div class="kpi"><span>${k[0]}</span><strong>${k[2](a[k[1]])}</strong>${d}</div>`}).join("");
 $("#funnel").innerHTML=STG.map((s,i)=>`<div class="fs"><div class="fh"><b>${s[1]}</b><span><b>${num(a.n[i])}</b> users${i?` | ${f1(a.step[i])} of previous | <span class="neg">${f1(100-a.step[i])} drop-off</span>`:""}</span></div><div class="ft"><div class="fb" style="width:${Math.max(3,a.n[i]/(a.n[0]||1)*100)}%"></div></div></div>`).join("")+`<p class="ov">Overall conversion: ${f1(a.conv)} (${num(a.n[5])} of ${num(a.n[0])} users)</p>`;
 trend(rs,a);segs(rs,a);cohort(rs);root(rs,a);
 $("#cBase").textContent=f1(a.c2o);planner(a,rs);
 const st=a.n.slice(0,5).map((v,i)=>({i,lost:v-a.n[i+1],r:a.step[i+1]})).sort((p,q)=>q.lost-p.lost).slice(0,3);
 $("#probs").innerHTML=st.map(s=>`<li><b>${STG[s.i][1]} to ${STG[s.i+1][1].toLowerCase()}</b><span>${num(s.lost)} users lost (${f1(100-s.r)} drop-off)</span></li>`).join("")}

function trend(rs,a){
 const ts=rs.filter(x=>x.t==x.t);if(!ts.length){$("#trend").innerHTML="<p class='sub'>No valid dates.</p>";return}
 const t0=ts.reduce((m,x)=>Math.min(m,x.t),Infinity),W={};ts.forEach(x=>(W[Math.floor((x.t-t0)/6048e5)]=W[Math.floor((x.t-t0)/6048e5)]||[]).push(x));
 const ks=Object.keys(W).map(Number).sort((p,q)=>p-q),m=TMS.find(t=>t[0]==TM);
 line($("#trend"),ks.map(k=>new Date(t0+k*6048e5).toISOString().slice(5,10)),ks.map(k=>agg(W[k])[TM]),TM=="o"?a.o/ks.length:a[TM],m[2])}

const SEGS=["device","city","category","acquisition_channel","experiment_group"];
function groups(rs,k){const m={};rs.forEach(x=>(m[x[k]]=m[x[k]]||[]).push(x));return Object.entries(m).map(([v,r])=>({v,a:agg(r)})).sort((p,q)=>q.a.n[0]-p.a.n[0])}
function segs(rs,a){
 $("#segTabs").innerHTML=SEGS.map(k=>`<button role="tab" aria-selected="${k==DIM}" data-k="${k}">${FL[k]}</button>`).join("");
 document.querySelectorAll("#segTabs button").forEach(b=>b.onclick=()=>{DIM=b.dataset.k;render()});
 const g=groups(rs,DIM),mx=Math.max(...g.map(s=>s.a.conv),a.conv,1);
 $("#segBars").innerHTML=g.map(s=>`<div class="sb"><span>${esc(s.v)}</span><div class="tr"><i class="${s.a.conv<a.conv*.9&&s.a.n[0]>=200?"low":""}" style="width:${s.a.conv/mx*100}%"></i><u style="left:${a.conv/mx*100}%"></u></div><b>${f1(s.a.conv)}</b></div>`).join("")+`<p class="sub">Black marker: average for current filter. Red: 10% or more below average (200+ users).</p>`;
 $("#segTable").innerHTML=`<thead><tr><th>${FL[DIM]}</th><th>Viewed</th><th>Cart to checkout</th><th>Checkout to payment</th><th>Payment success</th><th>Overall conv.</th><th>AOV</th><th>Cancel</th><th>Flag</th></tr></thead><tbody>${g.map(s=>{const z=s.a,low=z.conv<a.conv*.9&&z.n[0]>=200;return`<tr><td>${esc(s.v)}</td><td>${num(z.n[0])}</td><td>${f1(z.c2c)}</td><td>${f1(z.c2p)}</td><td>${f1(z.ps)}</td><td><b>${f1(z.conv)}</b></td><td>${num(z.aov)}</td><td>${f1(z.can)}</td><td>${low?'<span class="chip bad">Below avg</span>':""}</td></tr>`}).join("")}</tbody>`}

function cohort(rs){
 const os=rs.filter(x=>x.order_completed&&x.event_date),ms=[...new Set(os.map(x=>String(x.event_date).slice(0,7)))].sort().slice(-6),cs=[...new Set(os.map(x=>x.acquisition_channel))].sort();
 if(!ms.length){$("#cohort").innerHTML="<p class='sub'>No completed orders.</p>";return}
 const cell=(c,m)=>{const r=os.filter(x=>x.acquisition_channel==c&&String(x.event_date).slice(0,7)==m);return{n:r.length,v:pc(r.reduce((s,x)=>s+x.repeat_order_30d,0),r.length)}};
 const all=cs.map(c=>ms.map(m=>cell(c,m))),mx=Math.max(1,...all.flat().filter(c=>c.n>=30).map(c=>c.v));
 $("#cohort").innerHTML=`<table class="heat" style="min-width:380px"><thead><tr><th>Channel</th>${ms.map(m=>`<th>${m}</th>`).join("")}</tr></thead><tbody>${cs.map((c,i)=>`<tr><td>${esc(c)}</td>${all[i].map(x=>x.n<30?'<td>-</td>':`<td style="background:rgba(14,165,164,${(.12+.7*x.v/mx).toFixed(2)})">${x.v.toFixed(1)}%</td>`).join("")}</tr>`).join("")}</tbody></table>`}

const HYP=[
 ["Product pages may not give enough price, stock or relevance signals for this audience.","Review product page content and traffic quality for this segment."],
 ["Unexpected costs or cart friction may discourage users from starting checkout.","Show total cost earlier and audit the cart experience."],
 ["Checkout length or form effort may cause abandonment before payment.","Simplify checkout and test fewer steps."],
 ["Payment failures, gateway issues or method gaps may be involved.","Break failures down by method and error code; add retry and alternate methods."],
 ["Order creation or confirmation after payment may be failing.","Audit order creation and payment reconciliation."]];
function root(rs,a){
 const out=[];
 ["device","city","category","acquisition_channel"].forEach(k=>groups(rs,k).forEach(s=>{if(s.a.n[0]<200)return;for(let i=1;i<=5;i++)out.push({k,v:s.v,i:i-1,r:s.a.step[i],base:a.step[i],gap:(s.a.step[i]-a.step[i])/(a.step[i]||1)})}));
 const top=out.filter(o=>o.gap<0).sort((p,q)=>p.gap-q.gap).slice(0,3);
 $("#rcards").innerHTML=top.length?top.map(o=>`<article class="rcard"><div><small>1. Data</small>${STG[o.i][1]} to ${STG[o.i+1][1].toLowerCase()}: ${f1(o.base)} overall</div><div><small>2. Segment</small>${FL[o.k]}: ${esc(o.v)}</div><div><small>3. Anomaly</small>${f1(o.r)} converts, ${Math.abs(o.gap*100).toFixed(0)}% below average</div><div><small>4. Hypothesis (unconfirmed)</small>${HYP[o.i][0]}</div><div><small>5. Product action</small>${HYP[o.i][1]}</div></article>`).join(""):'<div class="card"><p>No segment with 200+ users falls below the average for these filters.</p></div>'}

// ---------- RICE ----------
const RICE=[["Checkout simplification",60,2,80,3,"Fewer steps and clearer errors"],["Payment reliability",35,2,70,2.5,"Failure handling, retries, methods"],["Cart experience",50,1,70,2,"Cart clarity and saved items"],["Pricing transparency",45,1,60,1.5,"Show delivery and fees early"],["Product availability",40,.5,50,2.5,"Stock signals and alternatives"],["Mobile UX",68,2,60,4,"Mobile layout and performance"],["Acquisition quality",100,.5,50,3,"Channel mix and targeting"]];
function riceTable(){
 $("#rice").className="rice";
 $("#rice").innerHTML=`<thead><tr><th>Opportunity</th><th>Reach %</th><th>Impact</th><th>Confidence %</th><th>Effort</th><th>Score</th><th>Rank</th></tr></thead><tbody>${RICE.map((r,i)=>`<tr><td><b>${r[0]}</b><br><small>${r[5]}</small></td>${[1,2,3,4].map(j=>`<td><input type="number" aria-label="${r[0]} ${["","reach","impact","confidence","effort"][j]}" data-i="${i}" data-j="${j}" value="${r[j]}" min="0" step="any"></td>`).join("")}<td class="sc"></td><td class="rk"></td></tr>`).join("")}</tbody>`;
 document.querySelectorAll("#rice input").forEach(e=>e.oninput=()=>{RICE[e.dataset.i][e.dataset.j]=Math.max(0,+e.value||0);riceCalc()});riceCalc()}
function riceCalc(){
 const sc=RICE.map(r=>r[4]>0?r[1]*r[2]*(r[3]/100)/r[4]:0),ord=sc.map((s,i)=>i).sort((p,q)=>sc[q]-sc[p]);
 document.querySelectorAll("#rice tbody tr").forEach((tr,i)=>{tr.querySelector(".sc").textContent=sc[i].toFixed(1);tr.querySelector(".rk").textContent="#"+(ord.indexOf(i)+1)});
 $("#top3").innerHTML=ord.slice(0,3).map(i=>`<li><b>${RICE[i][0]}</b><span>RICE ${sc[i].toFixed(1)}. ${RICE[i][5]}</span></li>`).join("");
 const t=RICE[ord[0]][0];$("#expTop").textContent=t=="Checkout simplification"?"Designed for the top-ranked opportunity under the default RICE inputs.":`Top RICE opportunity is now ${t}. Re-scope this test design to match it.`}

// ---------- Planner ----------
function planner(a,rs){
 const p=a.c2o/100,d=(+$("#mde").value||0)/100;
 if(!(p>0&&d>0&&p+d<1)){$("#cN").textContent="Enter valid inputs";$("#cDays").textContent="";return}
 const pb=p+d/2,n=Math.ceil(2*7.84*pb*(1-pb)/(d*d)),ts=rs.map(x=>x.t).filter(t=>t==t),span=ts.length?Math.max(1,(Math.max(...ts.slice(0,5e4))-Math.min(...ts.slice(0,5e4)))/864e5+1):0;
 $("#cN").textContent=num(n)+" users per group";
 $("#cDays").textContent=span&&a.n[2]?`About ${Math.ceil(2*n/(a.n[2]/span))} days at the current checkout volume (${num(a.n[2]/span)} users per day).`:""}
$("#mde").oninput=()=>{const rs=rows();planner(agg(rs),rs)};

// ---------- Init ----------
function start(){buildFilters();render()}
$("#tm").innerHTML=TMS.map(t=>`<option value="${t[0]}">${t[1]}</option>`).join("");
$("#tm").onchange=e=>{TM=e.target.value;render()};
$("#file").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>load(String(r.result),f.name);r.readAsText(f);e.target.value=""};
$("#resetBtn").onclick=()=>{DATA=sample().map(norm);setSrc(true);start()};
riceTable();DATA=sample().map(norm);setSrc(true);start();
})();

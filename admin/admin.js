// Touchline Tales owner page: touchlinetales.club/admin/
// One page for the owner to see how every team site is being used. Each Supabase project is signed in to separately
// (every team now shares one project; Darlington moved in on 4 Nov 2026), then public.tt_overview() returns counts and
// dates for every team in that project (supabase/28_platform_admin.sql in nayfcu9). Only emails in public.tt_admins
// get anything back, and it never includes children's names or anything else about a player.
(function(){
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

// Supabase projects (the anon keys are public, like on every team site)
const PROJECTS={
  nayfc:{label:"Shared project (every team)",url:"https://elqwksyqwezhkekdqivn.supabase.co",
    key:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVscXdrc3lxd2V6aGtla2RxaXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE3NDA4MzAsImV4cCI6MjEwNzMxNjgzMH0.7HFhSDvpQS5WHDgu4x5ABat-8hl5ZIpmeFlp2pV9wts",
    code:true}
};
// Team sites. Add a line here for each new team (project + the schema its data lives in). Sites made at sign-up are
// added from public.tt_sites when the page loads (loadMade below), so they need no line here.
const SITES=[
  {name:"Newton Aycliffe U9s",short:"NA U9s",project:"nayfc",schema:"public",url:"https://touchlinetales.club/newton-aycliffe-u9s/",club:"newton-aycliffe"},
  {name:"Newton Aycliffe U11s Wildcats",short:"NA Wildcats",project:"nayfc",schema:"na_u11_wildcats",url:"https://touchlinetales.club/newton-aycliffe-u11s-wildcats/",club:"newton-aycliffe"},
  {name:"Newton Aycliffe U11s Pumas",short:"NA Pumas",project:"nayfc",schema:"na_u11_pumas",url:"https://touchlinetales.club/newton-aycliffe-u11s-pumas/",club:"newton-aycliffe"},
  {name:"Newton Aycliffe U8s Wildcats",short:"NA U8s",project:"nayfc",schema:"na_u8_wildcats",url:"https://touchlinetales.club/newton-aycliffe-u8s-wildcats/",club:"newton-aycliffe"},
  {name:"Newton Aycliffe U9s Eagles",short:"NA U9s Eagles",project:"nayfc",schema:"na_u9_eagles",url:"https://touchlinetales.club/newton-aycliffe-u9s-eagles/",club:"newton-aycliffe"},
  {name:"Washington Wolves U11s",short:"Wolves U11s",project:"nayfc",schema:"washington_wolves_u11s",url:"https://touchlinetales.club/washington-wolves-u11s/"},
  {name:"Hilda Park U9s Girls",short:"Hilda Park U9s",project:"nayfc",schema:"hilda_park_u9_girls",url:"https://touchlinetales.club/hilda-park-u9s-girls/"},
  {name:"Washington Samba U13s",short:"Samba U13s",project:"nayfc",schema:"washington_samba_u13s",url:"https://touchlinetales.club/washington-samba-u13s/"},
  {name:"Darlington United U14s",short:"Darlington U14s",project:"nayfc",schema:"darlington_u14s",url:"https://touchlinetales.club/darlington-united-u14s/"}
];
const CLUBS=[{name:"Newton Aycliffe club admin",url:"https://touchlinetales.club/newton-aycliffe/admin/"}];

const ST={};   // per project: {sb, user, data, err, sent}
// main website (touchlinetales.club home, demo, guides, blog...) visits, logged by assets/stats.js into the shared
// project's public.tt_web_hits and read with public.tt_web_stats() (owners only; nayfcu9 supabase/47_website_visits.sql)
let WEB=null;
const q=new URLSearchParams(location.search);
function toast(t){const el=$("#toast");el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,4000)}
const n=v=>v==null?"–":Number(v).toLocaleString("en-GB");
function ago(d){if(!d)return "never";const t=new Date(String(d).length===10?d+"T12:00:00":d),days=Math.floor((Date.now()-t)/864e5);
  if(days<=0){const h=Math.floor((Date.now()-t)/36e5);return h<1?"just now":h<24&&String(d).length>10?h+"h ago":"today"}
  return days===1?"yesterday":days<14?days+" days ago":uk(t)}
// dates the UK way, DD/MM/YYYY (Sean, 19 Dec 2026)
const uk=t=>{const p=n=>String(n).padStart(2,"0");return p(t.getDate())+"/"+p(t.getMonth()+1)+"/"+t.getFullYear()};
const day=d=>d?(t=>["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][t.getDay()]+" "+uk(t))(new Date(d+"T12:00:00")):"none";
const latest=(...ds)=>ds.filter(Boolean).map(d=>String(d).length===10?d+"T12:00:00":d).sort().pop()||null;

// ---------- drawing ----------
function bars(days){if(!days||!days.length)return "";const m=Math.max(1,...days.map(d=>d.views));
  return `<div class="bars" aria-label="Visits, last 14 days">${days.map(d=>`<i style="height:${Math.max(2,Math.round(d.views/m*100))}%" title="${esc(day(d.day))}: ${d.views} views, ${d.visitors} devices"></i>`).join("")}</div>`}
function flags(s){const f=[];
  if(s.ready===false)f.push("Setup not finished: visitors see 'being set up'");
  if(!s.coaches_in)f.push("No coach has signed in yet");
  else if(!s.coaches7)f.push("No coach signed in this week");
  if(s.games_past>0&&!s.games_logged)f.push("No games logged yet");
  if(s.next_game==null&&s.games_upcoming===0)f.push("No upcoming games on the calendar");
  if(s.views!=null&&!s.views7)f.push("No visits this week");
  return f}
const appPct=(a,t)=>t?` · ${Math.round(100*(a||0)/t)}% in the app`:"";
function stat(v,label,sub){return `<div class="stat"><b>${v}</b><span>${label}</span>${sub?`<small>${sub}</small>`:""}</div>`}
function siteCard(site,s){
  const last=latest(s.coach_last,s.last_active,s.match_edit,s.avail_last,s.parent_last_link,s.last_view);
  const f=flags(s);
  return `<article class="card site">
    <div class="sitehead"><div><h2>${esc(site.name)}</h2><div class="hint">${esc(s.schema)} · last activity ${esc(ago(last))}</div></div>
      <span class="pill ${s.ready!==false?"ok":"wait"}">${s.ready!==false?"Live":"Being set up"}</span></div>
    <div class="btns"><a class="mini" href="${esc(site.url)}" target="_blank" rel="noopener">Open site</a><a class="mini" href="${esc(site.url)}?coach" target="_blank" rel="noopener">Coach sign-in</a></div>
    ${f.length?`<div class="note">${f.map(esc).join("<br>")}</div>`:""}
    <div class="stats">
      ${stat(`${n(s.coaches_in)}/${n(s.coaches)}`,"coaches signed in",`${n(s.coaches7)} this week · last ${esc(ago(s.coach_last))}`)}
      ${stat(n(s.parent_phones),"parent phones",`${n(s.children_linked)} of ${n(s.players)} children linked · ${n(s.parents7)} this week`)}
      ${stat(n(s.views7),"visits this week",`${n(s.visitors7)} devices${s.app_views7!=null?appPct(s.app_views7,s.views7):""} · ${n(s.views)} since ${esc(s.views_since?day(s.views_since):"start")}`)}
      ${stat(`${n(s.games_logged)}/${n(s.games_past)}`,"games logged",`last ${esc(day(s.last_logged))} · next ${esc(day(s.next_game))}`)}
      ${stat(n(s.avail),"availability answers",`${n(s.avail7)} this week · training ${n(s.train_avail)}`)}
      ${stat(n(s.alert_phones),"alert phones",`${s.alert_app!=null?`${n(s.alert_app)} in the app · `:""}${n(s.alert_ok30)} reached in 30 days`)}
      ${CV&&!CV.error&&CV[s.schema]?stat(n(CV[s.schema].views7),"coach screen views this week",`${n(CV[s.schema].coaches7)} coaches${CV[s.schema].app_views7!=null?appPct(CV[s.schema].app_views7,CV[s.schema].views7):""} · last ${esc(ago(CV[s.schema].last))}`):""}
      ${stat(n(s.reports),"match reports",`${n(s.cheers)} cheers · ${n(s.photos)} photos`)}
    </div>
    ${bars((s.days||[]).slice(-14))}<div class="hint">Visits, last 14 days (coaches' phones aren't counted)</div>
    <details><summary>Coaches (${n(s.coaches)})</summary><div class="rows">${(s.coach_list||[]).map(c=>`<div class="row"><span>${esc(c.email)}</span><span class="hint">${c.last?"signed in "+esc(ago(c.last)):"never signed in"}</span></div>`).join("")||'<div class="hint">None on the list.</div>'}</div></details>
  </article>`}

function loginCard(k){const p=PROJECTS[k],st=ST[k];
  if(st.sent)return `<form class="card stack" data-code="${k}" data-email="${esc(st.sent)}"><h3>${esc(p.label)}</h3>
    <p class="hint">${p.code?`We've emailed a 6-digit code to ${esc(st.sent)}. Type it here, or tap the link in the email.`:`We've emailed a sign-in link to ${esc(st.sent)}. Open it on this device and you'll land back here signed in.`}</p>
    ${p.code?`<input name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" maxlength="10"><div class="btns"><button class="btn">Sign in</button><button type="button" class="mini" data-again="${k}">Start again</button></div>`:`<div class="btns"><button type="button" class="mini" data-again="${k}">Start again</button></div>`}</form>`;
  return `<form class="card stack" data-login="${k}"><h3>${esc(p.label)}</h3>
    <p class="hint">${st.err?esc(st.err):"Sign in with your owner email."}</p>
    <input name="email" type="email" autocomplete="email" placeholder="you@example.com" required>
    <div class="btns"><button class="btn">Email me ${p.code?"a code":"a link"}</button></div></form>`}

function render(){
  const main=$("#main"),rows=[];let any=false;
  const tot={sites:0,coaches7:0,parents:0,views7:0,games:0,alerts:0,appAlerts:0,appViews7:0};
  const extra=[],vis=[];
  for(const k of Object.keys(PROJECTS)){const st=ST[k];
    if(!st.data){rows.push(loginCard(k));continue}
    any=true;const by={};(st.data.sites||[]).forEach(s=>by[s.schema]=s);
    SITES.filter(x=>x.project===k).forEach(site=>{const s=by[site.schema];delete by[site.schema];
      if(!s){rows.push(`<article class="card"><h2>${esc(site.name)}</h2><p class="hint">No data area called ${esc(site.schema)} in the ${esc(PROJECTS[k].label)}.</p></article>`);return}
      tot.sites++;tot.coaches7+=s.coaches7||0;tot.parents+=s.parent_phones||0;tot.views7+=s.views7||0;tot.games+=s.games_logged||0;tot.alerts+=s.alert_phones||0;tot.appAlerts+=s.alert_app||0;tot.appViews7+=s.app_views7||0;
      vis.push({site,s});rows.push(siteCard(site,s))});
    Object.values(by).filter(s=>!HIDE.has(s.schema)).forEach(s=>extra.push({k,s}));
  }
  const who=Object.keys(PROJECTS).filter(k=>ST[k].user).map(k=>`<span>${esc(PROJECTS[k].label.split(" (")[0])}: ${esc(ST[k].user.email)} <button class="mini" data-out="${k}">Sign out</button></span>`).join("");
  $("#who").innerHTML=who;
  main.innerHTML=visitsCard(vis)+(any?appCard(vis):"")+(any?`<section class="card"><div class="stats top">
      ${stat(n(tot.sites),"team sites")}${stat(n(tot.coaches7),"coaches in this week")}${stat(n(tot.parents),"parent phones")}
      ${stat(n(tot.views7),"views this week",appPct(tot.appViews7,tot.views7).replace(/^ · /,""))}${stat(n(tot.games),"games logged")}${stat(n(tot.alerts),"alert phones",tot.appAlerts?`${n(tot.appAlerts)} in the app`:"")}</div>
      <div class="btns">${CLUBS.map(c=>`<a class="mini" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a>`).join("")}<button class="mini" id="refresh">Refresh</button></div>
      <p class="hint">${SPARE!=null?`${n(SPARE)} spare places for sign-up sites${SPARE<3?" (running low: ask Claude to make more)":""}. `:""}Counts only, never children's names. Updated ${esc(new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}))}.</p></section>`:
      `<section class="card"><h2>Owner sign-in</h2><p class="hint">This page shows how every team site is being used. Only the Touchline Tales owner can see anything here. Each database is signed in to once on this device.</p></section>`)
    +(any?webCard():"")+(any?coachCard(vis):"")+rows.join("")
    +(extra.length?`<details class="card"><summary>Other data areas with no site listed (${extra.length})</summary><div class="rows">${extra.map(({k,s})=>`<div class="row"><span>${esc(s.schema)} <span class="hint">(${esc(PROJECTS[k].label)})</span></span><span class="hint">${n(s.coaches)} coaches · ${n(s.games)} games · ${n(s.views)} visits</span></div>`).join("")}</div></details>`:"");
}

// every team site's visits added together, plus a table and a stacked chart of the last 30 days
const COLS=["#13804A","#2235E8","#D2232A","#F2C230","#7A3FB0","#0E8C8C","#E07B00"];
function visitsCard(list){if(!list.length)return "";
  const sum=k=>list.reduce((t,x)=>t+(x.s[k]||0),0);
  const days={};list.forEach((x,i)=>(x.s.days||[]).forEach(d=>{(days[d.day]=days[d.day]||[])[i]=d.views}));
  const keys=Object.keys(days).sort(),mx=Math.max(1,...keys.map(k=>days[k].reduce((t,v)=>t+(v||0),0)));
  const chart=`<div class="sbars" aria-label="Visits to all team sites, last 30 days">${keys.map(k=>{const tot=days[k].reduce((t,v)=>t+(v||0),0);
    return `<span title="${esc(day(k))}: ${tot} views">${list.map((x,i)=>days[k][i]?`<i style="height:${days[k][i]/mx*100}%;background:${COLS[i%COLS.length]}"></i>`:"").join("")}</span>`}).join("")}</div>
    <div class="legend">${list.map((x,i)=>`<span><i style="background:${COLS[i%COLS.length]}"></i>${esc(x.site.short||x.site.name)}</span>`).join("")}</div>`;
  const rows=list.slice().sort((a,b)=>(b.s.views7||0)-(a.s.views7||0)||(b.s.views||0)-(a.s.views||0));
  return `<section class="card"><h2>Website visits, all team sites</h2>
    <div class="stats top">${stat(n(sum("views_today")),"views today",`${n(sum("visitors_today"))} devices`)}${stat(n(sum("views7")),"last 7 days",`${n(sum("visitors7"))} device-days`)}
      ${stat(n(sum("views30")),"last 30 days",`${n(sum("visitors30"))} device-days`)}${stat(n(sum("views")),"all time",`${n(sum("visitors"))} device-days`)}</div>
    ${chart}
    <div class="tbl"><table><thead><tr><th>Site</th><th>Today</th><th>7 days</th><th>30 days</th><th>All time</th><th>App, 7 days</th><th>Last visit</th></tr></thead><tbody>
    ${rows.map(x=>`<tr><td>${esc(x.site.short||x.site.name)}</td><td>${n(x.s.views_today)}</td><td>${n(x.s.views7)}</td><td>${n(x.s.views30)}</td><td>${n(x.s.views)}</td><td>${x.s.app_views7!=null?n(x.s.app_views7):"–"}</td><td>${esc(ago(x.s.last_view))}</td></tr>`).join("")}
    <tr class="sum"><td>All sites</td><td>${n(sum("views_today"))}</td><td>${n(sum("views7"))}</td><td>${n(sum("views30"))}</td><td>${n(sum("views"))}</td><td>${n(sum("app_views7"))}</td><td></td></tr></tbody></table></div>
    <p class="hint">A view is each time someone opens a team site; a device is counted once per day. Coaches' phones aren't counted. Each site started counting on a different day.</p></section>`}

// the iPhone/Android app (counted from 30 Nov 2026): the team-site visits made inside the app (page_views.app_views, nayfcu9
// supabase/49_app_usage.sql), app alert phones per team, and app opens, new phones and teams joined on its start page (tt_web_stats().app)
function appCard(list){const A=WEB&&!WEB.error&&WEB.app||null;
  const sum=k=>list.reduce((t,x)=>t+(x.s[k]||0),0);
  const head=`<h2>📲 The app</h2><p class="hint">How much the iPhone and Android app is used. It opens the same team sites, so these visits are also in the totals above.</p>`;
  if(!list.some(x=>x.s.app_views7!=null)&&!A)return `<section class="card">${head}<div class="note">Counting starts once the database update (app_usage_ALL_TEAMS.sql) has been run.</div></section>`;
  const days=A&&A.days||[],mx=Math.max(1,...days.map(d=>d.opens));
  const chart=days.length?`<div class="bars" style="height:60px" aria-label="App opens, last 14 days">${days.map(d=>`<i style="height:${Math.max(2,Math.round(d.opens/mx*100))}%" title="${esc(day(d.day))}: ${d.opens} opens, ${d.first_opens} downloads, ${d.joins} teams joined"></i>`).join("")}</div><div class="hint">App opens per day, last 14 days</div>`:"";
  const rows=list.slice().sort((a,b)=>(b.s.app_views7||0)-(a.s.app_views7||0)||(b.s.alert_app||0)-(a.s.alert_app||0));
  return `<section class="card">${head}
    <div class="stats top">${A?stat(n(A.first_opens),"app downloads",`opened at least once, with or without a team · ${n(A.first_opens7)} this week · ${n(A.first_opens30)} in 30 days`):""}
      ${A?stat(n(A.opens7),"app opens, 7 days",`${n(A.phones7)} phone-days · ${n(A.opens_today)} today`):""}
      ${A?stat(n(A.joins30),"teams joined, 30 days",`${n(A.joins7)} this week${A.join_fails30?` · ${n(A.join_fails30)} wrong codes`:""}`):""}
      ${stat(n(sum("app_views7")),"team-site visits in the app, 7 days",appPct(sum("app_views7"),sum("views7")).replace(/^ · /,""))}
      ${stat(n(sum("alert_app")),"app alert phones",`of ${n(sum("alert_phones"))} alert phones in all`)}</div>
    ${chart}
    <div class="tbl"><table><thead><tr><th>Site</th><th>App visits, 7 days</th><th>App visits, 30 days</th><th>App alert phones</th></tr></thead><tbody>
    ${rows.map(x=>`<tr><td>${esc(x.site.short||x.site.name)}</td><td>${n(x.s.app_views7||0)}</td><td>${n(x.s.app_views30||0)}</td><td>${n(x.s.alert_app||0)}</td></tr>`).join("")}</tbody></table></div>
    <p class="hint">"App downloads" counts each phone the first time the app is opened, whether or not it has joined a team yet. A download that has never been opened isn't counted, and a phone that deletes and reinstalls the app counts again. Apple's own download figure is in App Store Connect, under App Analytics. Coaches' phones aren't in team-site visits, as above.</p></section>`}

// coaches' own use of each site (nayfcu9 supabase/48_coach_views.sql): screen views per coach per day, read with
// public.tt_coach_views() (owners only). CV = {schema: summary}, or {error} if the database isn't set up yet.
let CV=null;
const AREA={home:"Home",fixtures:"Fixtures",results:"Results",live:"Live match",tl:"Match timeline",md:"Match page",new:"Add a match",edit:"Edit a match",
  review:"Match review",reports:"Reports",tr:"Tournament page",tnew:"Add a tournament",tedit:"Edit a tournament",pick:"Pick squad",
  avail:"Availability",availall:"Availability (every game)",tavail:"Training availability",training:"Training",calendar:"Calendar",
  msg:"Parents message",parents:"Parents",alerts:"Match alerts",app:"App",gallery:"Team photos",cphotos:"Coach photos",
  tactics:"Tactics board",drills:"Drills",design:"Drill designer",formation:"Formations",splan:"Session plans",matchday:"Matchday checklist",
  insights:"Data hub",players:"Players",squad:"Squad",opps:"Opposition",ratings:"Player ratings",pom:"Player of the month",
  cards:"Player cards",certs:"Certificates",poster:"Season posters",book:"Sticker book",medals:"Medals",honours:"Honours",
  gfx:"Graphics",sponsors:"Sponsors",fund:"Fundraiser",notices:"Noticeboard",event:"Events",evnew:"Add an event",
  coaches:"Coaches",setup:"Team setup",kit:"Kit sizes",birthdays:"Birthdays",help:"Help and changes",votes:"Votes",
  ftimport:"Full-Time import",ssimport:"Spreadsheet import",assist:"Coaching assistant",hnew:"Add an honour",hedit:"Edit an honour"};
const areaName=a=>AREA[a]||a;
async function loadCV(){const st=ST.nayfc;if(!st||!st.user||!st.data){CV=null;return}
  const {data,error}=await st.sb.rpc("tt_coach_views");
  if(error||!data){CV={error:error&&error.code==="PGRST202"?"setup":"load"}}else{CV={};(data.sites||[]).forEach(x=>CV[x.schema]=x)}
  render()}
function coachCard(list){if(!list.length)return "";
  const head=`<h2>Coach use, all team sites</h2><p class="hint">What signed-in coaches open on their own team site. A screen view is each time a coach moves to a screen (Fixtures, Live match, Data hub, Tactics board...). Coaches aren't in the visit counts above.</p>`;
  if(!CV)return `<section class="card">${head}<p class="hint">Loading…</p></section>`;
  if(CV.error)return `<section class="card">${head}<div class="note">${CV.error==="setup"?"The database isn't set up for coach views yet (run coach_views_ALL_TEAMS.sql).":"Couldn't load the coach numbers. Try Refresh."}</div></section>`;
  const rows=list.map(x=>({site:x.site,c:CV[x.s.schema]||{}}));
  const sum=k=>rows.reduce((t,r)=>t+(r.c[k]||0),0);
  const all={};rows.forEach(r=>(r.c.areas||[]).forEach(a=>{const o=all[a.area]=all[a.area]||{v:0,v7:0,sites:0};o.v+=a.views;o.v7+=a.views7||0;o.sites++}));
  const top=Object.entries(all).sort((a,b)=>b[1].v-a[1].v),mx=Math.max(1,...top.map(t=>t[1].v));
  const areaBars=(arr,max)=>`<div class="rows">${arr.map(([a,o,sub])=>`<div class="row"><span>${esc(areaName(a))}</span><span class="hint">${sub}</span></div><div style="height:6px;background:#13804A;border-radius:3px;margin:-4px 0 6px;width:${Math.max(2,Math.round(o/max*100))}%"></div>`).join("")}</div>`;
  const per=rows.slice().sort((a,b)=>(b.c.views7||0)-(a.c.views7||0)||(b.c.views30||0)-(a.c.views30||0));
  const detail=r=>{const c=r.c,ar=c.areas||[],m=Math.max(1,...ar.map(a=>a.views));
    if(!c.views)return "";
    return `<details><summary>${esc(r.site.short||r.site.name)}: ${n(c.views30)} screen views in 30 days</summary>
      ${ar.length?`<h3 style="margin-top:10px">Screens used (30 days)</h3>${areaBars(ar.map(a=>[a.area,a.views,`${n(a.views)} views · ${n(a.coaches)} ${a.coaches===1?"coach":"coaches"}`]),m)}`:""}
      <h3 style="margin-top:10px">Coaches</h3><div class="rows">${(c.coach_list||[]).map(p=>`<div class="row"><span>${esc(p.email||"(coach no longer signed up)")}<br><small class="hint">${(p.top||[]).map(areaName).map(esc).join(", ")||"nothing this month"}</small></span><span class="hint">${esc(ago(p.last))} · ${n(p.views7)} this week · ${n(p.views30)} in 30 days on ${n(p.days30)} ${p.days30===1?"day":"days"}</span></div>`).join("")}</div></details>`};
  return `<section class="card">${head}
    <div class="stats top">${stat(n(sum("views_today")),"screen views today")}${stat(n(sum("views7")),"last 7 days",`${n(sum("coaches7"))} coaches`)}
      ${stat(n(sum("views30")),"last 30 days",`${n(sum("coaches30"))} coaches`)}${stat(n(sum("views")),"all time")}</div>
    <div class="tbl"><table><thead><tr><th>Site</th><th>Today</th><th>7 days</th><th>30 days</th><th>Coaches (7 days)</th><th>Last coach use</th></tr></thead><tbody>
    ${per.map(r=>`<tr><td>${esc(r.site.short||r.site.name)}</td><td>${n(r.c.views_today||0)}</td><td>${n(r.c.views7||0)}</td><td>${n(r.c.views30||0)}</td><td>${n(r.c.coaches7||0)}</td><td>${esc(r.c.last?ago(r.c.last):"none yet")}</td></tr>`).join("")}</tbody></table></div>
    ${top.length?`<details open><summary>Most used screens, every site (30 days)</summary>${areaBars(top.slice(0,15).map(([a,o])=>[a,o.v,`${n(o.v)} views · ${o.sites} ${o.sites===1?"site":"sites"}`]),mx)}</details>`:`<p class="hint">No coach screen views yet. Counting starts once the update is live.</p>`}
    ${per.map(detail).join("")}
    <p class="hint">Counted from 27 Nov 2026. Each coach is counted by their sign-in, so the same coach on two phones is one coach.</p></section>`}

// the marketing website: views and visitors from our own database
const refName=r=>/^ref: /.test(r)?`${esc(r.slice(5))} <span class="hint">(our link tag)</span>`:esc(r);
function webCard(){const w=WEB;
  const head=`<h2>Main website visits</h2><p class="hint">touchlinetales.club home page, demo, blog, guides, pricing and the other public pages. Team and club sites are counted in the team sites card at the top.</p>`;
  if(!w)return `<section class="card">${head}<p class="hint">Loading…</p></section>`;
  if(w.error)return `<section class="card">${head}<div class="note">${w.error==="setup"?"The database isn't set up for website visits yet (run 47_website_visits.sql).":"Couldn't load the website numbers. Try Refresh."}</div></section>`;
  const days=w.days||[],mx=Math.max(1,...days.map(d=>d.views));
  const chart=`<div class="bars" style="height:70px" aria-label="Website views, last 30 days">${days.map(d=>`<i style="height:${Math.max(2,Math.round(d.views/mx*100))}%" title="${esc(day(d.day))}: ${d.views} views, ${d.visitors} visitors"></i>`).join("")}</div><div class="hint">Page views per day, last 30 days</div>`;
  const tbl=(title,cols,list,open)=>list&&list.length?`<details${open?" open":""}><summary>${title}</summary><div class="tbl"><table><thead><tr><th></th>${cols.map(c=>`<th>${c}</th>`).join("")}</tr></thead><tbody>${list.join("")}</tbody></table></div></details>`:"";
  return `<section class="card">${head}
    <div class="stats top">${stat(n(w.views_today),"views today",`${n(w.visitors_today)} visitors`)}${stat(n(w.views7),"last 7 days",`${n(w.visitors7)} visitors`)}
      ${stat(n(w.views30),"last 30 days",`${n(w.visitors30)} visitors`)}${stat(n(w.views),"all time",w.since?`since ${esc(day(w.since))}`:"")}</div>
    ${chart}
    ${tbl("Where visitors came from (30 days)",["Visitors","Views"],(w.sources||[]).map(r=>`<tr><td>${refName(r.name)}</td><td>${n(r.visitors)}</td><td>${n(r.views)}</td></tr>`),true)}
    ${tbl("Top pages (30 days)",["Views","Visitors"],(w.pages||[]).map(p=>`<tr><td>${esc(p.path)}</td><td>${n(p.views)}</td><td>${n(p.visitors)}</td></tr>`))}
    ${tbl("Sign-ups and demo clicks (30 days)",["Times"],(w.events||[]).map(e=>`<tr><td>${esc(e.name)}</td><td>${n(e.count)}</td></tr>`))}
    <p class="hint">A view is each page opened. A visitor is one person on one day (worked out without cookies or keeping IP addresses). "Our link tag" sources are the ?ref= tags on our posts. Last view ${esc(ago(w.last_view))}.</p></section>`}
async function loadWeb(){const st=ST.nayfc;if(!st||!st.user||!st.data){WEB=null;return}
  const {data,error}=await st.sb.rpc("tt_web_stats");
  WEB=error?{error:error.code==="PGRST202"?"setup":"load"}:(data||{error:"load"});render()}

// ---------- data ----------
async function load(k){const st=ST[k];st.data=null;
  if(!st.user){render();return}
  const {data,error}=await st.sb.rpc("tt_overview");
  if(error){st.err=error.code==="PGRST202"?"This database isn't set up for the owner page yet (run 28_platform_admin.sql).":"Couldn't load the numbers. Try again.";render();return}
  if(data==null){st.err=`${st.user.email} isn't on the owner list for this database.`;await st.sb.auth.signOut();return}
  if(k==="nayfc")await loadMade(st);
  st.err="";st.data=data;render();if(k==="nayfc"){loadWeb();loadCV()}}
// sites made at sign-up (tt-new-site, 3 Dec 2026): listed from public.tt_sites, not typed into SITES above.
// Spare schemas waiting for a team are left out of the page; how many are left shows in the totals card.
let SPARE=null;
async function loadMade(st){try{const {data,error}=await st.sb.rpc("tt_admin_sites");if(error||!data)return;
  SPARE=data.spare;const have=new Set(SITES.map(x=>x.schema));
  (data.sites||[]).forEach(x=>{if(have.has(x.schema))return;have.add(x.schema);
    SITES.push({name:x.team||x.slug,short:(x.team||x.slug).slice(0,18),project:"nayfc",schema:x.schema,url:`https://touchlinetales.club/${x.slug}/`,made:x.created_at,status:x.status})});
  (data.spare_list||[]).forEach(sc=>HIDE.add(sc))}catch(e){}}
const HIDE=new Set();

document.addEventListener("submit",async e=>{e.preventDefault();const f=e.target;
  if(f.dataset.login){const k=f.dataset.login,st=ST[k],email=f.email.value.trim().toLowerCase();if(!email)return;
    const {error}=await st.sb.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname+"?p="+k}});
    if(error){toast(error.status===429?"Too many sign-in emails just now. Try again in a few minutes.":/database error|coach/i.test(error.message||"")?"That email isn't on the owner list.":"Couldn't send the email. Try again.");return}
    st.sent=email;render();setTimeout(()=>{const i=document.querySelector(`[data-code="${k}"] input`);i&&i.focus()},50);return}
  if(f.dataset.code){const k=f.dataset.code,token=(f.code.value||"").replace(/\D/g,"");if(token.length<6){toast("Type the code from the email.");return}
    const {error}=await ST[k].sb.auth.verifyOtp({email:f.dataset.email,token,type:"email"});if(error)toast("That code didn't work. Use the newest email.")}
});
document.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.out){await ST[d.out].sb.auth.signOut();return}
  if(d.again){ST[d.again].sent=null;render();return}
  if(b.id==="refresh"){await Promise.all(Object.keys(PROJECTS).map(load));toast("Updated.")}
});

(async function(){
  if(!window.supabase){$("#main").innerHTML='<div class="card">Couldn\'t load. Check your connection and refresh.</div>';return}
  const from=q.get("p");
  await Promise.all(Object.entries(PROJECTS).map(async([k,p])=>{
    // only the project a sign-in link was for reads the link's token from the address
    const sb=window.supabase.createClient(p.url,p.key,{auth:{storageKey:"sb-tt-owner-"+k,detectSessionInUrl:from===k}});
    const st=ST[k]={sb,user:null,data:null,err:"",sent:null};
    const {data:{session}}=await sb.auth.getSession();st.user=session?.user||null;
    sb.auth.onAuthStateChange((_e,s)=>{const u=s?.user||null;if((u&&u.id)!==(st.user&&st.user.id)){st.user=u;st.sent=null;load(k)}});
    await load(k);
  }));
  if(from)history.replaceState(null,"",location.pathname);
  render();
})();
})();

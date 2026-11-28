/* Christmas touches for touchlinetales.club (28 Nov 2026). Switches itself on from 25 November and off on 6 January
   every year, so nothing needs changing by hand. ?xmas=1 / ?xmas=0 forces it on or off for testing.
   Santa hat on the logo, a light snowfall with the odd football falling among the flakes, and a festive offer banner.
   Snow never moves for anyone whose phone or computer is set to reduce motion, and "Stop the snow" remembers the choice. */
(function(){
  var q=null;try{q=new URLSearchParams(location.search).get("xmas")}catch(e){}
  var n=new Date(),m=n.getMonth(),d=n.getDate();
  var on=q==="1"?true:q==="0"?false:(m===10&&d>=25)||m===11||(m===0&&d<=5);
  if(!on)return;
  var HAT="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA1NiI+PHBhdGggZD0iTTcgNDNDOSAyNCAyMCA5IDM3IDdjMTEtMSAxOCA2IDIwIDE3bC02IDNjLTItNi02LTktMTEtOC02IDItNSAxMiA0IDI0eiIgZmlsbD0iI2Q0MmEyYSIvPjxwYXRoIGQ9Ik0zNyA3YzExLTEgMTggNiAyMCAxN2wtNiAzYy0yLTYtNi05LTExLTggNC01IDItMTAtMy0xMnoiIGZpbGw9IiNhODFkMWQiIG9wYWNpdHk9Ii41NSIvPjxyZWN0IHg9IjMiIHk9IjM5IiB3aWR0aD0iNTAiIGhlaWdodD0iMTMiIHJ4PSI2LjUiIGZpbGw9IiNmZmYiLz48cmVjdCB4PSIzIiB5PSI0NiIgd2lkdGg9IjUwIiBoZWlnaHQ9IjYiIHJ4PSIzIiBmaWxsPSIjZTRlOGVhIi8+PGNpcmNsZSBjeD0iNTUiIGN5PSIyOSIgcj0iNy41IiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iNTciIGN5PSIzMSIgcj0iNCIgZmlsbD0iI2U0ZThlYSIvPjwvc3ZnPg==";
  var css=".xm-hat{position:relative;display:inline-block;flex:none;line-height:0}.xm-hat::after{content:'';position:absolute;width:72%;aspect-ratio:64/56;left:-24%;top:-36%;background:url(\""+HAT+"\") no-repeat center/contain;transform:rotate(-18deg);pointer-events:none}"+
    ".xm-bar{background:#b3261e;color:#fff;font:500 15px/1.35 Rubik,Arial,sans-serif;text-align:center;padding:9px 44px 9px 16px;position:relative}"+
    ".xm-bar a{color:#fff;font-weight:700;text-decoration:underline;text-underline-offset:3px}.xm-bar button{position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:0;color:#fff;font-size:20px;line-height:1;cursor:pointer;padding:6px 8px}"+
    ".xm-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9}"+
    ".xm-stop{position:fixed;right:12px;bottom:12px;z-index:11;width:36px;height:36px;background:rgba(14,42,29,.8);color:#F6F3EA;border:0;border-radius:50%;font:16px/1 Rubik,Arial,sans-serif;cursor:pointer;opacity:.75}.xm-stop:hover,.xm-stop:focus-visible{opacity:1}"+
    "@media print{.xm-snow,.xm-stop,.xm-bar{display:none}}";
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
  function go(){
    var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
    // Santa hat on the logo mark
    var img=document.querySelector(".brand img");
    if(img){var w=document.createElement("span");w.className="xm-hat";img.parentNode.insertBefore(w,img);w.appendChild(img)}
    // festive banner with the current offer (not on the owner page or the sign-up pages)
    var top=document.querySelector("header.top"),yr=n.getMonth()===0?n.getFullYear():n.getFullYear()+1;
    if(top&&ls("tt-xmas-bar")!==String(yr)&&!/^\/(admin|try|turnstile|welcome)\b/.test(location.pathname)){
      var b=document.createElement("div");b.className="xm-bar";b.setAttribute("role","region");b.setAttribute("aria-label","Christmas offer");
      b.innerHTML="🎄 Get your team's website ready for the new year: <b>first month free</b>, then £5 a month per team. <a href=\"/#try\">Try it free</a><button type=\"button\" aria-label=\"Hide this message\">×</button>";
      b.querySelector("button").onclick=function(){b.remove();ls("tt-xmas-bar",String(yr))};
      top.parentNode.insertBefore(b,top);
    }
    // snow, with the odd football among the flakes
    var still=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(still||ls("tt-xmas-snow")==="off")return;
    var c=document.createElement("canvas");c.className="xm-snow";c.setAttribute("aria-hidden","true");document.body.appendChild(c);
    var stop=document.createElement("button");stop.className="xm-stop";stop.type="button";stop.textContent="❄";stop.title="Stop the snow";stop.setAttribute("aria-label","Stop the snow");
    stop.onclick=function(){ls("tt-xmas-snow","off");c.remove();stop.remove();run=false};document.body.appendChild(stop);
    var x=c.getContext("2d"),W,H,R=Math.min(window.devicePixelRatio||1,2),fl=[],balls=[],run=true,last=0,nextBall=performance.now()+4000;
    function size(){W=innerWidth;H=innerHeight;c.width=W*R;c.height=H*R;x.setTransform(R,0,0,R,0,0)}
    size();addEventListener("resize",size);
    var N=W<700?22:40;
    function flake(y){return{x:Math.random()*W,y:y==null?Math.random()*H:y,r:1.2+Math.random()*2.3,v:18+Math.random()*30,s:Math.random()*6.28,a:.55+Math.random()*.35}}
    for(var i=0;i<N;i++)fl.push(flake());
    function frame(t){if(!run)return;var dt=Math.min((t-(last||t))/1000,.05);last=t;
      if(!document.hidden){x.clearRect(0,0,W,H);
        for(var i=0;i<fl.length;i++){var f=fl[i];f.y+=f.v*dt;f.s+=dt*.8;var fx=f.x+Math.sin(f.s)*12;
          if(f.y>H+6){fl[i]=flake(-6);continue}
          x.beginPath();x.arc(fx,f.y,f.r,0,6.283);x.fillStyle="rgba(255,255,255,"+f.a+")";x.fill();x.lineWidth=.6;x.strokeStyle="rgba(19,128,74,.25)";x.stroke()}
        if(t>nextBall&&balls.length<2){balls.push({x:40+Math.random()*(W-80),y:-30,v:45+Math.random()*25,rot:0,s:Math.random()*6.28});nextBall=t+7000+Math.random()*9000}
        x.font="22px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";x.textAlign="center";x.textBaseline="middle";
        balls=balls.filter(function(b){b.y+=b.v*dt;b.rot+=dt*1.4;b.s+=dt;if(b.y>H+30)return false;
          x.save();x.globalAlpha=.85;x.translate(b.x+Math.sin(b.s)*18,b.y);x.rotate(b.rot);x.fillText("⚽",0,0);x.restore();return true})}
      requestAnimationFrame(frame)}
    requestAnimationFrame(frame);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();
})();

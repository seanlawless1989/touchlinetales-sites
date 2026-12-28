// A real team site straight away (3 Dec 2026). "Try it now" on the home page, /try/ and "Start a new team" in the app
// call ttStartSite after saving the sign-up (assets/signup-send.js, form "trial"). The tt-new-site edge function
// (nayfcu9 supabase/functions/tt-new-site) makes the team's site at touchlinetales.club/<slug>/ with them as its coach,
// then /start/ waits the minute or so it takes to go live and opens it.
// Resolves to true when it's on its way to /start/. Anything else (not set up yet, a limit, no spare places, no signal)
// resolves to false, and the caller opens the on-this-phone trial (/try/) instead, as before.
(function () {
  var FN = "https://elqwksyqwezhkekdqivn.supabase.co/functions/v1/tt-new-site";
  var KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVscXdrc3lxd2V6aGtla2RxaXZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE3NDA4MzAsImV4cCI6MjEwNzMxNjgzMH0.7HFhSDvpQS5WHDgu4x5ABat-8hl5ZIpmeFlp2pV9wts"; // public anon key
  function count(name, title, props) { try { window.ttCount && window.ttCount(name, title, props || {}); } catch (e) {} }

  // o: {team, email, sport, lead, ref, where}
  window.ttStartSite = function (o) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 45000);
    return fetch(FN, {
      method: "POST", signal: ctl.signal,
      headers: { "Content-Type": "application/json", "apikey": KEY, "Authorization": "Bearer " + KEY },
      body: JSON.stringify({ team: o.team, email: o.email, sport: o.sport, lead: o.lead || null, ref: o.ref || "" })
    }).then(function (r) { return r.json(); }).then(function (j) {
      clearTimeout(t);
      if (!j || !j.ok || !/^[a-z0-9-]{3,60}$/.test(j.slug || "")) {
        count("site-fallback", "Sign-up site: fell back to trial", { reason: (j && j.reason) || "none", where: o.where || "" });
        return false;
      }
      count("site-made", "Sign-up site made", { where: o.where || "", sport: o.sport, existing: j.existing ? "yes" : "no" });
      var q = "?s=" + encodeURIComponent(j.slug) + "&t=" + encodeURIComponent(o.team) + (j.invite ? "&i=" + encodeURIComponent(j.invite) : "") + (j.existing ? "&back=1" : "");
      try { localStorage.setItem("tt-site", JSON.stringify({ slug: j.slug, team: o.team, at: new Date().toISOString() })); } catch (e) {}
      location.href = "/start/" + q;
      return true;
    }).catch(function () {
      clearTimeout(t);
      count("site-fallback", "Sign-up site: fell back to trial", { reason: "network", where: o.where || "" });
      return false;
    });
  };
})();

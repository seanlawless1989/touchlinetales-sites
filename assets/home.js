// Touchline Tales home page: sign-up form.
//
// Sign-ups are saved to our database and emailed by FormSubmit at the same time: see assets/signup-send.js.

document.getElementById("year").textContent = new Date().getFullYear();

const form = document.getElementById("signup-form");
const msg = form.querySelector(".form-msg");

const LABELS = {
  name: "Name", email: "Email", phone: "Mobile", club: "Club or team", sport: "Sport",
  role: "Role", age_group: "Age group", format: "Format", heard: "Heard about us",
  ref: "Link used", message: "Message"
};

// Links in posts carry ?ref=<channel> so we can see which ones bring sign-ups.
const ref = new URLSearchParams(location.search).get("ref");
if (ref) form.querySelector("[name=ref]").value = ref.slice(0, 40);

// Visitor stats (assets/stats.js): sign-ups and demo visits are counted as events, nothing about the person.
const count = (name, title, props) => window.ttCount && window.ttCount(name, title, props);

// What a sign-up event carries: only the dropdown choices marked data-track (sport, age group, role, format,
// how they heard) and the ?ref= tag. Never the name, email, club or anything typed, as the privacy page promises.
function trackedChoices() {
  const out = { page: location.pathname };
  form.querySelectorAll("[data-track]").forEach(el => { const v = (el.value || "").trim(); if (v) out[el.dataset.track] = v.slice(0, 40); });
  return out;
}

// The funnel: someone starts filling in the form (once per visit), then sends it.
let started = false;
form.addEventListener("focusin", () => {
  if (started) return;
  started = true;
  count("signup-started", "Sign-up form started", { page: location.pathname });
});

function say(text, kind) {
  msg.textContent = text;
  msg.className = "form-msg" + (kind ? " " + kind : "");
}

form.addEventListener("input", e => e.target.classList.remove("invalid"));

form.addEventListener("submit", async e => {
  e.preventDefault();
  const data = new FormData(form);
  if (data.get("website")) return; // spam trap filled in

  const missing = [...form.querySelectorAll("[required]")].filter(el => !el.checkValidity());
  missing.forEach(el => el.classList.add("invalid"));
  if (missing.length) {
    say("Please fill in the highlighted boxes.", "err");
    missing[0].focus();
    return;
  }

  const fields = Object.keys(LABELS)
    .map(k => [LABELS[k], (data.get(k) || "").toString().trim()])
    .filter(([, v]) => v);

  const payload = Object.fromEntries(fields);
  payload._subject = `Touchline Tales sign up: ${data.get("club")}`;
  payload._replyto = data.get("email");
  payload._template = "table";
  payload._captcha = "false";

  const button = form.querySelector("button");
  button.disabled = true;
  say("Sending…");
  // Saved to our database and emailed at the same time (assets/signup-send.js); either one is enough.
  const sent = await window.ttSendSignup("home", payload);
  if (sent.ok) {
    form.classList.add("sent");
    // The success event: fires only once the sign-up is safely saved or emailed, so a failed send never counts.
    count("signup-completed", "Sign-up completed", trackedChoices());
    if (sent.reason) count("signup-partial", "Sign-up sent by one route only", { page: location.pathname, reason: sent.reason });
    try { localStorage.setItem("tt-lead", "sent"); } catch {} // the demo then won't ask them again
    const first = data.get("name").split(" ")[0];
    const pay = window.ttPay;
    if (pay && pay.isFree(data.get("club"))) {
      say(`Thanks, ${first}! Newton Aycliffe and Washington Athletic teams are free, so there's nothing to pay. We'll be in touch soon to set up your site.`, "ok");
      return;
    }
    if (pay && pay.on) { showPay(first, pay.url(sent.id, data.get("email"))); return; }
    say(`Thanks, ${first}! We'll be in touch soon to book your demo.`, "ok");
    return;
  }
  const reason = sent.reason;
  // Both routes failed: record why (FormSubmit's reply only, nothing the visitor typed) and give them a
  // ready-filled email instead, so the sign-up isn't lost.
  count("signup-failed", "Sign-up failed to send", { page: location.pathname, reason });
  button.disabled = false;
  const body = fields.map(([k, v]) => `${k}: ${v}`).join("\n");
  const mail = `mailto:hello@touchlinetales.club?subject=${encodeURIComponent(payload._subject)}&body=${encodeURIComponent(body)}`;
  msg.className = "form-msg err";
  msg.innerHTML = `Sorry, that didn't send. <a href="${mail}">Tap here to email it to us instead</a> (your details are already filled in), or email <a href="mailto:hello@touchlinetales.club">hello@touchlinetales.club</a>.`;
});

// Last step after a sign-up is saved: pay the £5 a month on Stripe's own page (assets/pay.js).
// Built from DOM nodes, never innerHTML, because the first name is what the visitor typed.
function showPay(first, url) {
  msg.className = "form-msg ok pay-step";
  msg.textContent = "";
  const h = document.createElement("strong");
  h.textContent = `Thanks, ${first}! Last step: start your team plan.`;
  const p = document.createElement("span");
  p.className = "pay-line";
  p.textContent = "First month free, then £5 a month per team, by card or Direct Debit. Setup is free and you can cancel any time. We'll have your site ready within a few days.";
  const a = document.createElement("a");
  a.className = "btn pay-btn";
  a.href = url;
  a.textContent = "Start my free month";
  a.addEventListener("click", () => count("pay-click", "Pay button tapped", { page: location.pathname }));
  const s = document.createElement("span");
  s.className = "pay-small small";
  s.textContent = "Payments are handled by Stripe. Rather chat first? Skip this and we'll be in touch to book a quick demo.";
  msg.append(h, p, a, s);
  if (window.ttPay.test) {
    const t = document.createElement("span");
    t.className = "pay-small small";
    t.textContent = "Test mode: use card 4242 4242 4242 4242, any future date, any CVC.";
    msg.append(t);
  }
  count("pay-shown", "Pay step shown", { page: location.pathname });
}

// Demo links open the demo straight away, keeping any ?ref= tag. The demo itself asks, gently and later on,
// whether they'd like a chat (see demo.js in nayfcu9), so nobody has to fill in a form to see it.
document.querySelectorAll("[data-demo]").forEach(a => a.addEventListener("click", () => {
  count("demo-click", "Demo link clicked");
  if (ref) a.href = (a.getAttribute("href") || "demo/").split("?")[0] + "?ref=" + encodeURIComponent(ref.slice(0, 40));
}));

// Founding places: the count and the five slots come from data-teams in the hero ("Name|INITIALS|#colour;…"),
// so there's one list to change. Taken places show the team's name on a crest in its colours; open ones link to the form.
const founding = document.querySelector(".founding");
if (founding) {
  const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const teams = (founding.dataset.teams || "").split(";").map(t => t.split("|").map(x => x.trim())).filter(t => t[0]);
  const total = +founding.dataset.total || 5, taken = Math.min(teams.length, total), left = total - taken;
  const label = founding.dataset.label || "founding-team places left", full = founding.dataset.full || `All ${total} places are taken. Thank you!`;
  founding.querySelector(".founding-count").innerHTML = left ? `<b class="founding-left">${left} of ${total}</b> ${esc(label)}` : esc(full);
  founding.querySelector(".founding-slots").innerHTML = Array.from({ length: total }, (_, i) => {
    if (i < taken) {
      const [name, initials, colour] = teams[i];
      const kit = /^#[0-9a-f]{3,6}$/i.test(colour || "") ? ` style="--kit:${colour}"` : "";
      return `<li class="taken"${kit}><span class="crest" aria-hidden="true">${esc((initials || name.slice(0, 2)).slice(0, 3))}</span><span class="slot-name">${esc(name)}</span></li>`;
    }
    return `<li class="open"><a href="#try"><span class="crest" aria-hidden="true">?</span><span class="slot-name">${esc(founding.dataset.open || "Your team?")}</span></a></li>`;
  }).join("");
}

// Try it now: team name + email makes the team's real site straight away (assets/new-site.js, the tt-new-site function).
// The lead is saved first (form "trial", assets/signup-send.js), so we hear about everyone who starts. If the site
// can't be made just now, the instant trial (try/) opens instead: try/trial.js reads what's kept here (localStorage
// "tt-trial") and opens a site in their team's name on this phone, with them as the coach.
const tryForm = document.getElementById("try-form");
if (tryForm) {
  const tmsg = tryForm.querySelector(".form-msg");
  tryForm.addEventListener("input", e => e.target.classList.remove("invalid"));
  tryForm.addEventListener("submit", async e => {
    e.preventDefault();
    const d = new FormData(tryForm);
    if (d.get("website")) return; // spam trap
    const missing = [...tryForm.querySelectorAll("[required]")].filter(el => !el.value.trim() || !el.checkValidity());
    missing.forEach(el => el.classList.add("invalid"));
    if (missing.length) { tmsg.textContent = "Please fill in the highlighted boxes."; tmsg.className = "form-msg err"; missing[0].focus(); return; }
    const team = d.get("team").toString().trim().slice(0, 60), email = d.get("email").toString().trim(), sport = d.get("sport").toString();
    const button = tryForm.querySelector("button");
    button.disabled = true;
    tmsg.className = "form-msg";
    tmsg.textContent = "Opening your site…";
    const sportName = { "football": "Football", "rugby-union": "Rugby union", "rugby-league": "Rugby league" }[sport] || "Football";
    const payload = { "Team": team, "Email": email, "Sport": sportName, "Where": "Home page", "Link used": (ref || "").slice(0, 40),
      _subject: `Touchline Tales trial started: ${team}`, _replyto: email, _template: "table", _captcha: "false" };
    if (!payload["Link used"]) delete payload["Link used"];
    let id = null;
    try { const sent = await window.ttSendSignup("trial", payload); id = sent && sent.id; } catch {}
    // their real site, made there and then (assets/new-site.js): /start/ opens it once it's live
    if (window.ttStartSite) {
      tmsg.textContent = "Building your site…";
      const going = await window.ttStartSite({ team, email, sport, lead: id, ref: (ref || "").slice(0, 40), where: "home" });
      if (going) return;
    }
    // couldn't make it just now: the on-this-phone trial, as before
    try {
      localStorage.setItem("tt-trial", JSON.stringify({ team, email, sport, at: new Date().toISOString(), lead: id, ref: (ref || "").slice(0, 40) }));
      localStorage.setItem("tt-lead", "sent");
    } catch {}
    count("trial-started", "Trial site started", { page: location.pathname, where: "home", sport });
    location.href = "try/" + (ref ? "?ref=" + encodeURIComponent(ref.slice(0, 40)) : "");
  });
}

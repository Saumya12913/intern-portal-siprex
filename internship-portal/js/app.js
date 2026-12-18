const STAGES = ["Applied", "Under review", "Interview", "Offer"];
const KEY = "internpath.applications";
let apps = load();
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "₹" + n.toLocaleString("en-IN") + "/mo";
const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
const daysLeft = (d) => Math.ceil((new Date(d + "T00:00:00") - TODAY) / 864e5);

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(apps)); } catch {} }
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove("show"), 2400); }
const applied = (id) => apps.find((a) => a.internshipId === id && a.status !== "Withdrawn");

/* ---------- Explore ---------- */
[...new Set(INTERNSHIPS.map((i) => i.domain))].sort().forEach((d) => $("#domain").insertAdjacentHTML("beforeend", `<option>${esc(d)}</option>`));
["q", "domain", "mode", "sort"].forEach((id) => $("#" + id).addEventListener("input", renderGrid));

function renderGrid() {
  const q = $("#q").value.trim().toLowerCase(), dom = $("#domain").value, mode = $("#mode").value;
  let list = INTERNSHIPS.filter((i) =>
    (!q || (i.role + " " + i.company + " " + i.skills.join(" ")).toLowerCase().includes(q)) &&
    (!dom || i.domain === dom) && (!mode || i.mode === mode));
  list.sort($("#sort").value === "stipend" ? (a, b) => b.stipend - a.stipend : (a, b) => a.deadline.localeCompare(b.deadline));
  $("#results").textContent = `${list.length} internship${list.length === 1 ? "" : "s"} found`;
  $("#grid").innerHTML = list.length ? list.map(card).join("") :
    `<div class="empty" style="grid-column:1/-1">No internships match these filters. Clear the search or choose "All domains".</div>`;
}

function card(i) {
  const d = daysLeft(i.deadline), closed = d < 0, done = applied(i.id);
  const dl = closed ? "Closed" : d <= 14 ? `<span class="closing">Closes in ${d} day${d === 1 ? "" : "s"}</span>` : `Apply by ${fmtDate(i.deadline)}`;
  return `<article class="card">
    <h3>${esc(i.role)}</h3><p class="company">${esc(i.company)} · ${esc(i.location)}</p>
    <div class="meta"><span class="chip">${esc(i.mode)}</span><span class="chip plain">${esc(i.duration)}</span><span class="chip plain">${esc(i.domain)}</span></div>
    <div class="row"><span class="pay">${money(i.stipend)}</span><span>${dl}</span></div>
    <div class="row" style="border:0;padding:0"><button class="btn ghost sm" data-detail="${i.id}">View details</button>
    <button class="btn sm" data-apply="${i.id}" ${closed || done ? "disabled" : ""}>${done ? "Applied" : closed ? "Closed" : "Apply"}</button></div>
  </article>`;
}

$("#grid").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.detail) openDetail(+b.dataset.detail);
  if (b.dataset.apply) openApply(+b.dataset.apply);
});

function openDetail(id) {
  const i = INTERNSHIPS.find((x) => x.id === id), done = applied(id), closed = daysLeft(i.deadline) < 0;
  $("#detail").innerHTML = `<div class="dlg"><h2>${esc(i.role)}</h2><p class="company">${esc(i.company)} · ${esc(i.location)} · ${esc(i.mode)}</p>
    <div class="meta"><span class="chip">${money(i.stipend)}</span><span class="chip plain">${esc(i.duration)}</span><span class="chip plain">Apply by ${fmtDate(i.deadline)}</span></div>
    <h4>About the role</h4><p>${esc(i.about)}</p>
    <h4>What you'll do</h4><ul>${i.duties.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
    <h4>Skills</h4><div class="meta">${i.skills.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
    <h4>Eligibility</h4><p>${esc(i.eligibility)}</p>
    <div class="actions"><button class="btn ghost" data-close>Close</button>
    <button class="btn" data-apply="${i.id}" ${closed || done ? "disabled" : ""}>${done ? "Already applied" : closed ? "Applications closed" : "Apply now"}</button></div></div>`;
  $("#detail").showModal();
}
$("#detail").addEventListener("click", (e) => {
  if (e.target.id === "detail" || e.target.dataset.close !== undefined) $("#detail").close();
  if (e.target.dataset.apply) { $("#detail").close(); openApply(+e.target.dataset.apply); }
});

/* ---------- Apply ---------- */
function openApply(id) {
  const i = INTERNSHIPS.find((x) => x.id === id);
  $("#applyDlg").innerHTML = `<form class="dlg" novalidate data-id="${id}"><h2>Apply to ${esc(i.company)}</h2><p class="company">${esc(i.role)}</p>
    <label for="f-name">Full name</label><input id="f-name" name="name" autocomplete="name"><p class="err" data-for="name"></p>
    <label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email"><p class="err" data-for="email"></p>
    <label for="f-college">College and branch</label><input id="f-college" name="college"><p class="err" data-for="college"></p>
    <label for="f-resume">Resume link (Drive, GitHub or LinkedIn)</label><input id="f-resume" name="resume" type="url" placeholder="https://"><p class="err" data-for="resume"></p>
    <label for="f-note">Why this internship? (50+ characters)</label><textarea id="f-note" name="note" rows="4"></textarea><p class="err" data-for="note"></p>
    <div class="actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Submit application</button></div></form>`;
  $("#applyDlg").showModal();
}
$("#applyDlg").addEventListener("click", (e) => { if (e.target.id === "applyDlg" || e.target.dataset.close !== undefined) $("#applyDlg").close(); });
$("#applyDlg").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f)), errs = {};
  if (v.name.trim().length < 2) errs.name = "Enter your full name.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) errs.email = "Enter a valid email, like name@college.edu.";
  if (!v.college.trim()) errs.college = "Enter your college and branch.";
  if (!/^https?:\/\/\S+\.\S+/.test(v.resume)) errs.resume = "Enter a link starting with http:// or https://.";
  if (v.note.trim().length < 50) errs.note = `Write at least 50 characters (${v.note.trim().length} so far).`;
  f.querySelectorAll(".err").forEach((p) => (p.textContent = errs[p.dataset.for] || ""));
  if (Object.keys(errs).length) { f.querySelector(`[name=${Object.keys(errs)[0]}]`).focus(); return; }
  apps.unshift({ ref: "IP" + Date.now().toString(36).toUpperCase(), internshipId: +f.dataset.id, name: v.name.trim(), email: v.email.trim(), college: v.college.trim(), resume: v.resume.trim(), note: v.note.trim(), status: "Applied", appliedOn: new Date().toISOString().slice(0, 10), history: [{ s: "Applied", on: new Date().toISOString().slice(0, 10) }] });
  save(); $("#applyDlg").close(); refresh(); toast("Application submitted. Track it under My applications.");
});

/* ---------- Tracker ---------- */
function renderApps() {
  const n = (s) => apps.filter((a) => a.status === s).length;
  const active = apps.filter((a) => !["Rejected", "Withdrawn", "Offer"].includes(a.status)).length;
  $("#summary").innerHTML = [["Total", apps.length], ["In progress", active], ["Interviews", n("Interview")], ["Offers", n("Offer")]].map(([l, c]) => `<div class="stat"><b>${c}</b>${l}</div>`).join("");
  $("#appList").innerHTML = apps.length ? apps.map(appCard).join("") :
    `<div class="empty"><p>You haven't applied to anything yet.</p><button class="btn" data-go="explore">Browse internships</button></div>`;
}
function appCard(a) {
  const i = INTERNSHIPS.find((x) => x.id === a.internshipId), idx = STAGES.indexOf(a.status);
  const dead = a.status === "Rejected" || a.status === "Withdrawn";
  const last = a.history[a.history.length - 1];
  const reached = dead ? STAGES.indexOf(a.history.filter((h) => STAGES.includes(h.s)).pop().s) : idx;
  return `<article class="app"><div class="app-head"><div><h3>${esc(i.role)}</h3><p class="company">${esc(i.company)} · Ref ${esc(a.ref)}</p></div>
    <div><span class="status ${esc(a.status)}">${esc(a.status)}</span><br><small class="muted">Applied ${fmtDate(a.appliedOn)}</small></div></div>
    <ol class="steps ${dead ? "rejected" : ""}">${STAGES.map((s, k) => `<li class="${k <= reached ? "done" : ""} ${k === reached ? "cur" : ""}">${s}</li>`).join("")}</ol>
    <div class="app-foot"><small class="muted">Last update: ${esc(last.s)}, ${fmtDate(last.on)}</small><div>
    ${!dead && idx < 3 ? `<button class="btn ghost sm" data-advance="${esc(a.ref)}">Simulate next stage</button> ` : ""}
    ${!dead && idx < 3 ? `<button class="btn danger sm" data-withdraw="${esc(a.ref)}">Withdraw</button>` : ""}
    ${dead ? `<button class="btn ghost sm" data-remove="${esc(a.ref)}">Remove</button>` : ""}</div></div></article>`;
}
$("#appList").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.go) return show(b.dataset.go);
  const ref = b.dataset.advance || b.dataset.withdraw || b.dataset.remove, a = apps.find((x) => x.ref === ref), today = new Date().toISOString().slice(0, 10);
  if (b.dataset.advance) { a.status = STAGES[STAGES.indexOf(a.status) + 1]; a.history.push({ s: a.status, on: today }); toast("Status updated: " + a.status); }
  if (b.dataset.withdraw) { if (!confirm("Withdraw this application?")) return; a.status = "Withdrawn"; a.history.push({ s: "Withdrawn", on: today }); toast("Application withdrawn."); }
  if (b.dataset.remove) apps = apps.filter((x) => x.ref !== ref);
  save(); refresh();
});

/* ---------- Navigation ---------- */
function show(v) {
  document.querySelectorAll(".view").forEach((s) => (s.hidden = s.id !== v));
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === v));
  window.scrollTo(0, 0);
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => show(t.dataset.view)));
function refresh() { $("#count").textContent = apps.filter((a) => a.status !== "Withdrawn").length; renderGrid(); renderApps(); }
refresh();

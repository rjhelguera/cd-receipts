// Video briefs: one page per video that the owner starts and the team finishes, saved as an archive,
// plus the hand-off guide tab. Plain HTML + CSS + a little JS, no build step.
import { layout, esc, tabs } from './admin.js';
import { MARK } from './brand.js';
import { CONFIG } from './config.js';

export const STATUSES = { idea: 'Idea', planning: 'Planning', filming: 'Filming', editing: 'Editing', ready: 'Ready to publish', published: 'Published' };

// Every field of a brief. `opt` fields don't count toward the progress bar.
export const SECTIONS = [
  {
    id: 'video', title: 'The video', who: 'Owner', fields: [
      { k: 'shoot', label: 'Shoot date', type: 'date', opt: true, half: true },
      { k: 'publish', label: 'Publish date', type: 'date', opt: true, half: true },
      { k: 'team', label: 'Who’s making it', ph: 'Editor, designer, creative director', opt: true },
      { k: 'video', label: 'YouTube link, once it’s live', ph: 'https://youtu.be/…', opt: true, help: 'Paste it after publishing and this brief shows the clicks, leads and sales the video brought in.' },
    ],
  },
  {
    id: 'goal', title: 'The business goal', who: 'Owner', hint: 'Why this video exists for your business. Write this first.', fields: [
      { k: 'viewer', label: 'Who it’s for', ph: 'The one person you picture watching. Be specific.' },
      { k: 'problem', label: 'The problem it solves for them', area: true },
      { k: 'offer', label: 'What it sells', ph: 'The offer this video leads to', list: true },
    ],
  },
  {
    id: 'plan', title: 'PLAN', who: 'Owner', hint: 'Decide all four in the same sitting, before anything gets filmed.', fields: [
      { k: 'promise', letter: 'P', label: 'Promise', sub: 'title options', area: true, ph: 'One per line. Put the one you’ll publish with first.' },
      { k: 'look', letter: 'L', label: 'Look', sub: 'thumbnail idea', area: true, ph: 'What’s in the frame, and the 1 to 4 words on it.' },
      { k: 'approach', letter: 'A', label: 'Approach', sub: 'format', area: true, ph: 'Talking head, tutorial, story, list, case study, reaction…' },
      { k: 'next', letter: 'N', label: 'Next step', sub: 'call to action', area: true, ph: 'The one thing a viewer should do after watching. Match it to the problem this video solves.' },
    ],
  },
  {
    id: 'intro', title: 'INTRO', who: 'Owner or team', hint: 'The first 30 seconds.', fields: [
      { k: 'i_confirm', letter: 'I', label: 'Instant confirmation', area: true, ph: 'Show them they clicked the right video. Pay off the title and thumbnail right away.' },
      { k: 'i_pain', letter: 'N', label: 'Name the pain', area: true, ph: 'Say their problem better than they would.' },
      { k: 'i_track', letter: 'T', label: 'Track record', area: true, ph: 'Why should they listen to you on this?' },
      { k: 'i_stakes', letter: 'R', label: 'Raise the stakes', area: true, ph: 'What it costs them to keep doing it the old way.' },
      { k: 'i_outcomes', letter: 'O', label: 'Outcomes', area: true, ph: 'What they’ll walk away with by the end.' },
    ],
  },
  {
    id: 'edit', title: 'Edit notes', who: 'Team', fields: [
      { k: 'footage', label: 'Footage and files', ph: 'Link to the folder', opt: true },
      { k: 'moments', label: 'Key moments to keep', area: true },
      { k: 'broll', label: 'B-roll, graphics and on-screen text', area: true },
      { k: 'cut', label: 'What to cut', area: true },
      { k: 'notes', label: 'Anything else', area: true, opt: true },
    ],
  },
  {
    id: 'nobs', title: 'NO B.S. check', who: 'Team, before delivery', hint: 'Tick all four before the video goes back to the owner.', checks: [
      { k: 'c_typos', label: 'No typos', d: 'Every title, caption and graphic checked for spelling and grammar.' },
      { k: 'c_brand', label: 'On brand', d: 'Fonts, colors and look match the brand guide.' },
      { k: 'c_backup', label: 'Backup ready', d: 'Someone else knows this video well enough to finish it.' },
      { k: 'c_sop', label: 'SOP followed', d: 'Every step of your standard process, start to finish.' },
    ],
  },
];
export const BRIEF_KEYS = SECTIONS.flatMap(s => [...(s.fields || []), ...(s.checks || [])].map(f => f.k));
export const CHECK_KEYS = new Set(SECTIONS.flatMap(s => (s.checks || []).map(c => c.k)));
const PROGRESS_KEYS = SECTIONS.flatMap(s => [...(s.fields || []).filter(f => !f.opt), ...(s.checks || [])].map(f => f.k));
export function briefProgress(data) {
  const done = PROGRESS_KEYS.filter(k => String(data?.[k] ?? '').trim()).length;
  return { done, total: PROGRESS_KEYS.length, pct: Math.round(100 * done / PROGRESS_KEYS.length) };
}

const money = n => { n = Number(n) || 0; return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n); };
const num = n => new Intl.NumberFormat('en-US').format(Number(n) || 0);
const dateOnly = s => { if (!s) return ''; const d = new Date(s.length === 10 ? s + 'T12:00:00Z' : s); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28).replace(/-$/, '');

const CSS = `<style>
.bar{height:6px;border-radius:99px;background:var(--panel2);overflow:hidden;min-width:70px}.bar i{display:block;height:100%;background:var(--red);border-radius:99px;transition:width .3s}
.st{display:inline-block;padding:3px 9px;border-radius:99px;font:700 10.5px/1.4 var(--mono);text-transform:uppercase;letter-spacing:.08em;background:var(--panel2);color:var(--muted);white-space:nowrap}
.st.published{background:rgba(47,191,113,.14);color:var(--good)}.st.ready{background:rgba(224,160,32,.15);color:var(--warn)}.st.editing,.st.filming{background:rgba(210,0,9,.14);color:var(--red-bright)}
.filters{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.filters input{max-width:260px}
.bhead{display:grid;gap:12px;position:sticky;top:0;z-index:5;background:rgba(28,31,38,.97);backdrop-filter:blur(8px)}
.btitle{font:400 clamp(20px,2.6vw,30px)/1.1 var(--disp);text-transform:uppercase;letter-spacing:-.01em;background:transparent;border:0;border-bottom:1px dashed var(--border);border-radius:0;padding:4px 0}.btitle:focus{outline:0;border-bottom-color:var(--red)}
.bmeta{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}.bmeta select{width:auto;padding:6px 10px;font-size:13px}.bmeta .bar{width:140px}
.bgrid{display:grid;grid-template-columns:190px 1fr;gap:16px;margin-top:16px;align-items:start}
.bnav{position:sticky;top:150px;display:grid;gap:2px}.bnav a{display:flex;gap:8px;align-items:center;padding:7px 10px;border-radius:7px;text-decoration:none;color:var(--muted);font:600 13px/1.2 var(--sans)}.bnav a:hover{background:var(--panel);color:var(--text)}
.dot{flex:none;width:10px;height:10px;border-radius:50%;border:2px solid var(--border)}.dot.on{background:var(--red);border-color:var(--red)}
.bsecs{display:grid;gap:14px}.bsec{scroll-margin-top:150px}.bsh{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:4px}.bsh h2{margin:0}
.fld{margin-top:14px}.fld label{display:flex;gap:8px;align-items:baseline;font-size:13px;color:var(--text)}.fld label .sub{color:var(--faint);font-weight:500}
.lt{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:6px;background:var(--red);color:#fff;font:400 14px/1 var(--disp);flex:none;transform:translateY(5px)}
.fld textarea{min-height:64px;resize:vertical;line-height:1.5}.fld .help{margin-top:5px}.halves{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.chk{display:flex;gap:12px;align-items:flex-start;padding:12px;border:1px solid var(--border);border-radius:8px;margin-top:10px;cursor:pointer;color:var(--text);font:inherit}.chk input{width:22px;height:22px;flex:none;accent-color:var(--red);margin:0}.chk b{display:block}.chk:has(input:checked){border-color:rgba(210,0,9,.5);background:rgba(210,0,9,.07)}
.side{display:grid;gap:14px;margin-top:16px;align-items:start}.chk .small{display:block;line-height:1.45;margin-top:2px}.mini{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin:10px 0}.mini .v{font:400 24px/1 var(--disp)}.mini .l{font:700 10px/1.4 var(--mono);text-transform:uppercase;letter-spacing:.1em;color:var(--faint);margin-top:6px}
#saved{font:700 11px/1 var(--mono);text-transform:uppercase;letter-spacing:.08em}
.empty{display:grid;gap:10px;max-width:640px}
.steps3{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.steps3 .card .n{font:400 30px/1 var(--disp);color:var(--red-bright)}
@media(max-width:800px){.bgrid{grid-template-columns:1fr}.bnav{display:none}.bhead{position:static}.halves{grid-template-columns:1fr}}
</style>`;

/* ---------- list / archive ---------- */
export function briefsListPage({ briefs, results, notice, business }) {
  const rows = briefs.map(b => {
    const pr = briefProgress(b.data); const r = b.video_id ? results[b.video_id] : null;
    const title = b.title || '<span class="muted">Untitled brief</span>';
    return `<tr data-status="${esc(b.status)}" data-q="${esc((b.title + ' ' + (b.data.offer || '')).toLowerCase())}">
      <td><a href="/admin/briefs/${esc(b.id)}" style="text-decoration:none"><b>${b.title ? esc(b.title) : title}</b></a><div class="small muted">${b.data.publish ? 'Publishes ' + dateOnly(b.data.publish) : b.data.shoot ? 'Shoots ' + dateOnly(b.data.shoot) : 'Started ' + dateOnly(b.created)}${b.data.offer ? ' · sells ' + esc(b.data.offer) : ''}</div></td>
      <td><span class="st ${esc(b.status)}">${esc(STATUSES[b.status] || b.status)}</span></td>
      <td data-v="${pr.pct}"><div class="bar" title="${pr.done} of ${pr.total} filled in"><i style="width:${pr.pct}%"></i></div><div class="small faint" style="margin-top:4px">${pr.pct}%</div></td>
      <td class="n" data-v="${r ? r.people : -1}">${r ? num(r.people) : '<span class="faint">—</span>'}</td>
      <td class="n" data-v="${r ? r.leads : -1}">${r ? num(r.leads) : '<span class="faint">—</span>'}</td>
      <td class="n" data-v="${r ? r.rev : -1}">${r ? `<b>${money(r.rev)}</b><div class="small muted">${num(r.sales)} sale${r.sales === 1 ? '' : 's'}</div>` : '<span class="faint">—</span>'}</td>
      <td class="small muted" data-v="${esc(b.updated)}">${dateOnly(b.updated)}</td></tr>`;
  }).join('');

  const empty = `<div class="card empty r"><h3>How briefs work</h3>
    <div class="steps3">
      <div class="card"><div class="n">1</div><b>You fill in the top half</b><div class="small muted">The business goal and PLAN: who it’s for, what it sells, the title, thumbnail, format and call to action.</div></div>
      <div class="card"><div class="n">2</div><b>Your team runs the rest</b><div class="small muted">Send them the editor link. They write the intro and edit notes, and tick the NO B.S. check before delivery.</div></div>
      <div class="card"><div class="n">3</div><b>It becomes your archive</b><div class="small muted">Paste the YouTube link once it’s live, and every brief shows what that video earned.</div></div>
    </div>
    <form method="post" action="/admin/briefs/new"><button class="btn">Start your first brief →</button></form></div>`;

  const body = `<main class="wrap">${tabs('briefs', business)}
  <div class="top"><div><div class="kicker">Video briefs</div><h1>One page for every <em>video</em></h1><div class="muted small" style="max-width:640px">Start a brief before you film. You fill in the top half, your team runs the rest, and every brief stays here, so you can see what you planned next to what it earned.</div></div>
    <form method="post" action="/admin/briefs/new"><button class="btn">+ New brief</button></form></div>
  ${notice ? `<div class="notice">${esc(notice)}</div>` : ''}
  ${briefs.length ? `<div class="filters"><span class="pills" id="fl"><a href="#" data-f="open" class="on">In progress</a><a href="#" data-f="published">Published</a><a href="#" data-f="all">All</a></span><input id="q" type="search" placeholder="Search titles and offers"></div>
  <div class="card tbl"><table id="bt"><thead><tr><th>Video</th><th>Status</th><th class="n">Filled in</th><th class="n">People clicked</th><th class="n">Leads</th><th class="n">Revenue</th><th>Updated</th></tr></thead><tbody>${rows}</tbody></table>
  <p class="small muted" id="none" style="display:none;margin:10px 0 0">Nothing here yet.</p></div>` : empty}
  </main>`;

  const js = `<script>
  const rows=[...document.querySelectorAll('#bt tbody tr')];let f='open';const q=document.getElementById('q');
  function apply(){const s=(q?.value||'').toLowerCase();let n=0;rows.forEach(r=>{const st=r.dataset.status;const ok=(f==='all'||(f==='published'?st==='published':st!=='published'))&&(!s||r.dataset.q.includes(s));r.style.display=ok?'':'none';if(ok)n++});const e=document.getElementById('none');if(e)e.style.display=n?'none':'block'}
  document.querySelectorAll('#fl a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();document.querySelectorAll('#fl a').forEach(x=>x.classList.remove('on'));a.classList.add('on');f=a.dataset.f;apply()}));q&&q.addEventListener('input',apply);apply();
  document.querySelectorAll('table').forEach(tb=>{const ths=[...tb.querySelectorAll('thead th')];ths.forEach((th,i)=>th.addEventListener('click',()=>{const tbody=tb.tBodies[0];const rs=[...tbody.rows];const dir=th.dataset.dir==='asc'?'desc':'asc';ths.forEach(h=>h.removeAttribute('data-dir'));th.dataset.dir=dir;rs.sort((a,b)=>{const A=a.cells[i],B=b.cells[i];let x=A.dataset.v??A.textContent.trim().toLowerCase(),y=B.dataset.v??B.textContent.trim().toLowerCase();if(A.dataset.v!==undefined&&!isNaN(x)&&!isNaN(y)){x=+x;y=+y}return(x<y?-1:x>y?1:0)*(dir==='asc'?1:-1)});rs.forEach(r=>tbody.appendChild(r))}))});
  </script>`;
  return layout('Video briefs · ' + CONFIG.name, body, CSS + js);
}

/* ---------- one brief (owner view, or the editor link when shared) ---------- */
export function briefPage({ b, shared, saveUrl, origin, offers, links, result, notice, business }) {
  const d = b.data || {};
  const field = f => {
    const v = d[f.k] ?? '';
    const id = 'f-' + f.k;
    const label = `<label for="${id}">${f.letter ? `<b class="lt">${f.letter}</b>` : ''}<span>${esc(f.label)}${f.sub ? ` <span class="sub">· ${esc(f.sub)}</span>` : ''}</span></label>`;
    const attrs = `id="${id}" name="${f.k}" ${f.opt ? '' : 'data-p'} placeholder="${esc(f.ph || '')}"`;
    const input = f.area ? `<textarea ${attrs} rows="2">${esc(v)}</textarea>`
      : `<input ${attrs} type="${f.type || 'text'}" value="${esc(v)}"${f.list ? ' list="offers"' : ''}>`;
    return `<div class="fld">${label}${input}${f.help ? `<div class="small faint help">${esc(f.help)}</div>` : ''}</div>`;
  };
  const sec = s => {
    const fields = s.fields || [];
    const halves = fields.filter(f => f.half), rest = fields.filter(f => !f.half);
    return `<section class="card bsec" id="s-${s.id}" data-sec="${s.id}"><div class="bsh"><h2>${esc(s.title)}</h2><span class="tag">${esc(s.who)}</span></div>
    ${s.hint ? `<div class="small muted">${esc(s.hint)}</div>` : ''}
    ${halves.length ? `<div class="halves">${halves.map(field).join('')}</div>` : ''}${rest.map(field).join('')}
    ${(s.checks || []).map(c => `<label class="chk"><input type="checkbox" name="${c.k}" value="1" data-p ${d[c.k] ? 'checked' : ''}><span><b>${esc(c.label)}</b><span class="small muted">${esc(c.d)}</span></span></label>`).join('')}
    </section>`;
  };

  const head = shared
    ? `<div class="top"><div class="brand">${MARK}<div><div class="kicker">Video brief${business ? ' · ' + esc(business) : ''}</div><div class="small muted">Shared with you to fill in. Changes save automatically.</div></div></div></div>`
    : `${tabs('briefs', business)}<p style="margin:0 0 10px"><a href="/admin/briefs" class="small muted">← All briefs</a></p>`;

  const form = `<form id="brief" method="post" action="${esc(saveUrl)}">
    <div class="card bhead">
      <input class="btitle" name="title" value="${esc(b.title)}" placeholder="Working title" aria-label="Working title">
      <div class="bmeta">
        <select name="status" aria-label="Status">${Object.entries(STATUSES).map(([k, v]) => `<option value="${k}" ${b.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <div class="bar"><i id="pbar" style="width:${briefProgress(d).pct}%"></i></div><span class="small muted" id="ptxt">${briefProgress(d).pct}% filled in</span>
        <span id="saved" class="faint">Saved</span>
        <span style="margin-left:auto;display:flex;gap:8px"><button type="button" class="btn ghost sm" id="copytext">Copy as text</button><button class="btn sm">Save</button></span>
      </div>
    </div>
    <div class="bgrid">
      <nav class="bnav">${SECTIONS.map(s => `<a href="#s-${s.id}"><span class="dot" data-dot="${s.id}"></span>${esc(s.title)}</a>`).join('')}</nav>
      <div class="bsecs">${SECTIONS.map(sec).join('')}</div>
    </div>
    <datalist id="offers">${(offers || []).map(o => `<option value="${esc(o.name)}">`).join('')}</datalist>
  </form>`;

  let side = '';
  if (!shared) {
    const shareUrl = b.share ? `${origin}/b/${b.share}` : '';
    const resultCard = `<div class="card"><h3>How it did <span class="faint" style="text-transform:none;letter-spacing:0;font-weight:500">· from Receipts, all time</span></h3>
      ${!b.video_id ? '<div class="small muted">Paste the YouTube link under “The video” once it’s live. This fills in from the tracked links on that video.</div>'
        : result ? `<div class="mini"><div><div class="v">${result.views ? num(result.views) : '—'}</div><div class="l">Views</div></div><div><div class="v">${num(result.people)}</div><div class="l">People clicked</div></div><div><div class="v">${num(result.leads)}</div><div class="l">Leads</div></div><div><div class="v">${num(result.sales)}</div><div class="l">Sales</div></div><div><div class="v" style="color:var(--red-bright)">${money(result.rev)}</div><div class="l">Revenue</div></div></div>
          <div class="small muted">${links.length ? 'Tracked links on this video: ' + links.map(l => `<code>${esc(l.code)}</code>`).join(' ') : 'No tracked links on this video yet, so nothing can be credited to it.'}</div>` : ''}
      ${b.video_id && offers.length ? `<form method="post" action="/admin/link" class="f small" style="margin-top:12px"><input type="hidden" name="video" value="${esc(b.video_id)}"><input type="hidden" name="return" value="/admin/briefs/${esc(b.id)}"><input type="hidden" name="label" value="${esc((b.title || 'Brief').slice(0, 80))}">
        <div class="row"><div><label>New tracked link code</label><input name="code" required pattern="[a-z0-9][a-z0-9\\-]*" value="${esc(slug(b.title) || 'video')}"></div><div><label>Offer</label><select name="offer">${offers.map(o => `<option value="${esc(o.id)}" ${d.offer && d.offer === o.name ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></div></div>
        <button class="btn ghost sm">Make a tracked link for this video</button></form>` : ''}
    </div>`;
    const shareCard = `<div class="card"><h3>Editor link</h3><div class="small muted">Send this to your editor or creative director. They can open and fill in this one brief. They can’t see your dashboard, your other briefs or any numbers.</div>
      ${b.share ? `<div style="display:flex;gap:8px;margin-top:10px"><input readonly value="${esc(shareUrl)}" onclick="this.select()"><button type="button" class="btn sm" data-copy="${esc(shareUrl)}">Copy</button></div>
        <form method="post" action="/admin/briefs/${esc(b.id)}/share" style="margin-top:8px"><input type="hidden" name="on" value="0"><button class="copy">Turn this link off</button></form>`
        : `<form method="post" action="/admin/briefs/${esc(b.id)}/share" style="margin-top:10px"><input type="hidden" name="on" value="1"><button class="btn ghost sm">Make an editor link</button></form>`}
    </div>`;
    const moreCard = `<div class="card"><h3>More</h3><div style="display:flex;gap:8px;flex-wrap:wrap">
      <form method="post" action="/admin/briefs/${esc(b.id)}/duplicate"><button class="btn ghost sm" title="Copies the goal, PLAN and intro. Good for the next video in a series.">Duplicate for the next video</button></form>
      <form method="post" action="/admin/briefs/${esc(b.id)}/delete" onsubmit="return confirm('Delete this brief for good?')"><button class="btn ghost sm">Delete</button></form></div></div>`;
    side = `<div class="side grid2">${resultCard}${shareCard}${moreCard}</div>`;
  }

  const body = `<main class="wrap">${head}${notice ? `<div class="notice">${esc(notice)}</div>` : ''}${form}${side}
    ${shared ? `<div class="foot">${MARK}<span>Made with ${esc(CONFIG.name)}, a free tool from <a href="${esc(CONFIG.cd.site)}">Creative Direct</a>.</span></div>` : ''}</main>`;

  const SPEC = SECTIONS.map(s => ({ id: s.id, t: s.title, f: [...(s.fields || []).map(f => [f.k, (f.letter ? f.letter + ' · ' : '') + f.label + (f.sub ? ' (' + f.sub + ')' : ''), f.opt ? 0 : 1]), ...(s.checks || []).map(c => [c.k, c.label, 1, 1])] }));
  const js = `<script>
  const SPEC=${JSON.stringify(SPEC).replace(/</g, '\\u003c')};const STAT=${JSON.stringify(STATUSES)};
  const f=document.getElementById('brief'),st=document.getElementById('saved');let t,pending=false;
  const val=n=>{const el=f.elements[n];return !el?'':el.type==='checkbox'?(el.checked?'1':''):el.value};
  function payload(){const o={title:val('title'),status:val('status')};SPEC.forEach(s=>s.f.forEach(([k])=>o[k]=val(k)));return o}
  function grow(el){if(el.tagName==='TEXTAREA'){el.style.height='auto';el.style.height=(el.scrollHeight+2)+'px'}}
  function progress(){let d=0,n=0;SPEC.forEach(s=>{let sd=0,sn=0;s.f.forEach(([k,,p])=>{if(!p)return;sn++;if(String(val(k)).trim())sd++});n+=sn;d+=sd;const dot=document.querySelector('[data-dot="'+s.id+'"]');if(dot)dot.classList.toggle('on',sn>0&&sd===sn)});const pc=Math.round(100*d/n);document.getElementById('pbar').style.width=pc+'%';document.getElementById('ptxt').textContent=pc+'% filled in'}
  async function save(){clearTimeout(t);pending=false;st.textContent='Saving…';try{const r=await fetch(f.action,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload())});const j=await r.json();st.textContent=j.ok?'Saved':'Not saved: '+(j.error||'try again');if(!j.ok)pending=true}catch(e){st.textContent='Not saved: check your connection';pending=true}}
  const dirty=e=>{pending=true;st.textContent='Unsaved';if(e&&e.target)grow(e.target);progress();clearTimeout(t);t=setTimeout(save,900)};
  f.addEventListener('input',dirty);f.addEventListener('change',dirty);f.addEventListener('submit',e=>{e.preventDefault();save()});
  addEventListener('pagehide',()=>{if(pending)navigator.sendBeacon(f.action,JSON.stringify(payload()))});
  f.querySelectorAll('textarea').forEach(grow);progress();
  document.getElementById('copytext').addEventListener('click',e=>{const L=[(val('title')||'Untitled brief').toUpperCase(),'Status: '+(STAT[val('status')]||'')];SPEC.forEach(s=>{L.push('','## '+s.t);s.f.forEach(([k,l,,c])=>{const v=String(val(k)).trim();if(c)L.push((v?'[x] ':'[ ] ')+l);else if(v)L.push(l+': '+(v.includes('\\n')?'\\n'+v:v))})});navigator.clipboard.writeText(L.join('\\n')).then(()=>{e.target.textContent='Copied';setTimeout(()=>e.target.textContent='Copy as text',1400)})});
  document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',()=>navigator.clipboard.writeText(b.dataset.copy).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1200)})));
  </script>`;
  return layout((b.title || 'Untitled brief') + ' · ' + CONFIG.name, body, CSS + js);
}

/* ---------- hand-off guide tab ---------- */
export function guidePage({ business }) {
  const cd = CONFIG.cd;
  const body = `<main class="wrap">${tabs('guide', business)}
  <div class="kicker">Hand-off guide</div><h1>Get YouTube off <em>your plate</em></h1>
  <p class="muted" style="max-width:660px">Receipts shows you which videos make money. Briefs give your team one page to run with on every video. The last piece is someone who owns it, so the channel doesn’t wait on you.</p>
  <div class="grid2" style="margin-top:16px">
    <div class="card" style="border-color:rgba(210,0,9,.35);box-shadow:0 0 0 1px rgba(210,0,9,.25),0 14px 40px rgba(210,0,9,.12)">
      <h3 style="color:var(--text)">Free guide</h3><h2 style="margin:4px 0 10px">Turn your editor into a creative director</h2>
      <div class="small muted">How Creative Direct grows an editor into a “Dir-editor” who also plans videos, and then into a full creative director who owns the channel’s strategy. Real examples from channels we run.</div>
      <p style="margin-bottom:0"><a class="btn" href="${esc(cd.guide)}" target="_blank" rel="noopener">Get the guide →</a></p>
    </div>
    <div class="card"><h3>How the three fit together</h3>
      <div class="steps">
        <div class="step"><div class="n">1</div><div><b><a href="/admin">Receipts</a></b><div class="small muted">See which videos bring in leads and sales, not just views.</div></div></div>
        <div class="step"><div class="n">2</div><div><b><a href="/admin/briefs">Video briefs</a></b><div class="small muted">Every video starts from one page. You decide the goal and the PLAN, and your team runs the rest.</div></div></div>
        <div class="step"><div class="n">3</div><div><b>The guide</b><div class="small muted">Hand the briefs to someone who can fill in more of them over time, until they own the channel.</div></div></div>
      </div></div>
  </div>
  <h2>Rather have it done for you?</h2>
  <div class="promo"><div class="card"><h3>Creative Direct</h3><div class="small muted">We run YouTube for business owners: strategy, scripting, thumbnails, editing, publishing and reporting.</div><a class="btn ghost" href="${esc(cd.apply)}" target="_blank" rel="noopener">Work with Creative Direct →</a></div>
    <div class="card"><h3>Get your channel reviewed live</h3><div class="small muted">Creative Direct Live reviews business channels on the show, for free.</div><a class="btn ghost" href="${esc(cd.review)}" target="_blank" rel="noopener">Apply for a review →</a></div></div>
  </main>`;
  return layout('Hand-off guide · ' + CONFIG.name, body, CSS);
}

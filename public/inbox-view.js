/* ---------- Inbox: each app in its own look ----------
 Inbox overview (15 Dec 2026, first called All messages) is a dashboard against the owner's service
 * standard (sla.js on the server): waiting, late, on time and the typical
 * reply, by app, and the chats that need a reply first. Each app (?app=)
 * opens in that app's own look: its chat list on the left and the open chat
 * on the right (WhatsApp Web, Instagram and Messenger direct messages,
 * LinkedIn messaging, which is pasted in), and Gmail with its own icons
 * (archive, read or unread, star, label), which change the real Gmail.
 *
 * Send: a message read from Gmail or from the linked WhatsApp number is
 * answered from here. The owner checks the exact text, ticks the brand check
 * (and sign-off for a company) and clicks "Yes, send now". That click is the
 * approval: the server records it (actions.js, logs/actions.log), honours
 * the pause switch, and runs the app's executor. For any other message Send
 * copies the reply, opens that app and marks the message as sent (with an
 * Undo); the owner presses send there.
 */
(function () {
  const APPS = {
    gmail: { name: 'Gmail', brand: 'gmail' },
    whatsapp: { name: 'WhatsApp', brand: 'whatsapp' },
    instagram: { name: 'Instagram', brand: 'instagram' },
    facebook: { name: 'Messenger', brand: 'messenger' },
    linkedin: { name: 'LinkedIn', brand: 'linkedin' },
    other: { name: 'Other messages', brand: 'pasted' },
  };
  const ORDER = ['whatsapp', 'gmail', 'instagram', 'facebook', 'linkedin', 'other'];
  const OPEN_APP = {
    whatsapp: 'https://web.whatsapp.com/', instagram: 'https://www.instagram.com/direct/inbox/',
    facebook: 'https://www.messenger.com/', linkedin: 'https://www.linkedin.com/messaging/', gmail: 'https://mail.google.com/',
    other: '',
  };
  const DAY_MS = 24 * 3600 * 1000;
  // The page that opens with the reply already in it where the app allows
  // it (WhatsApp, Gmail); elsewhere the owner pastes it.
  function openUrl(m, app, text) {
    if (app === 'whatsapp') return `https://wa.me/${/^\d{8,15}$/.test(m.replyTo || '') ? m.replyTo : ''}?text=${encodeURIComponent(text)}`;
    if (app === 'gmail') {
      const su = m.subject ? (/^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`) : '';
      return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.replyTo || '')}&su=${encodeURIComponent(su)}&body=${encodeURIComponent(text)}`;
    }
    // A comment is answered under the post itself.
    if (m.source === 'comment' && m.post && m.post.link) return m.post.link;
    if (/shopee/i.test(m.channel || '')) return 'https://seller.shopee.com.my/';
    if (/lazada/i.test(m.channel || '')) return 'https://sellercenter.lazada.com.my/';
    if (/tiktok/i.test(m.channel || '')) return 'https://www.tiktok.com/messages';
    return OPEN_APP[app] || '';
  }

  function appOf(m) {
    const ch = `${m.channel || ''} ${m.source || ''}`.toLowerCase();
    if (/whatsapp/.test(ch)) return 'whatsapp';
    if (/gmail|email/.test(ch)) return 'gmail';
    if (/insta/.test(ch)) return 'instagram';
    if (/facebook|messenger/.test(ch)) return 'facebook';
    if (/linkedin/.test(ch)) return 'linkedin';
    return 'other';
  }
  const canSend = (m) => ['gmail', 'whatsapp', 'instagram', 'messenger'].includes(m.source) && Boolean(m.replyTo);
  // WhatsApp, Instagram and Messenger take a reply from here only within 24
  // hours of their message.
  const sendsHere = (m) => canSend(m) && (m.source === 'gmail' || Date.now() - Date.parse(m.receivedAt) < DAY_MS);

  /* ---- What AI read, and what it did (auto-reply.js, 19 Dec 2026) ---- */
  const LANG_NAME = { en: 'English', ms: 'Bahasa Malaysia', zh: 'Chinese' };
  const NEED_LABEL = { product: 'Wants', problem: 'Problem', budget: 'Budget', question: 'Still asking', when: 'When' };
  // "Says they paid" (19 Dec 2026): the message already counts as one
  // purchase from chat on their customer line; the amount can be added here.
  function paidHtml(m) {
    if (!m.paid) return '';
    return `<div class="paid-line">${licon('wallet', 15)}<span><b>Says they paid</b>${m.customerKey ? ' · counted as a purchase' : ''}</span>
      ${m.customerKey ? `<button type="button" class="link-btn paid-add">Add the amount</button>
      <span class="paid-form" hidden><input type="text" inputmode="decimal" class="brief-input paid-amt" placeholder="RM, e.g. 96" aria-label="Amount in RM"><button type="button" class="secondary-btn paid-save">Save</button></span>` : ''}</div>`;
  }
  function aiHtml(m) {
    const a = m.auto || {};
    const lang = m.language ? (LANG_NAME[m.language] || m.language) : '';
    const needs = Object.entries(m.needs || {}).filter(([, v]) => v).map(([k, v]) => `<span class="ai-need"><small>${esc(NEED_LABEL[k] || k)}</small> <span data-no-i18n>${esc(v)}</span></span>`).join('');
    const FIT_WORD = { yes: 'Fits what you sell', partly: 'Partly fits what you sell', no: 'Not something you sell' };
    const fit = FIT_WORD[m.fit] ? `<p class="fit-line is-${esc(m.fit)}">${licon(m.fit === 'yes' ? 'circle-check' : 'circle-alert', 13)}<span><b>${FIT_WORD[m.fit]}</b>${m.fitWhy ? `: <span data-no-i18n>${esc(m.fitWhy)}</span>` : ''}</span></p>` : '';
    const read = m.understood || needs ? `<div class="ai-read">${licon('sparkles', 14)}<div>${m.understood ? `<p><b>They asked:</b> <span data-no-i18n>${esc(m.understood)}</span>${lang ? ` <span class="ai-lang">${esc(lang)}</span>` : ''}</p>` : ''}${needs ? `<p class="ai-needs">${needs}</p>` : ''}${fit}</div></div>` : '';
    const reason = a.reason ? `<small class="ai-why">${esc(a.reason)}</small>` : '';
    let state = '';
    if (a.state === 'sent') {
      state = `<div class="ai-state is-sent"><p>${licon('bot', 15)} <b>Sent by AI</b> ${a.at ? `<span class="ai-at">${esc(shortWhen(a.at))}</span>` : ''}</p><pre class="ai-text" data-no-i18n>${esc(a.text || '')}</pre>${reason}
        ${a.verdict ? `<p class="ai-verdict">${a.verdict === 'right' ? 'Marked right' : 'Marked wrong: the right answer is saved for next time'}${a.verdictBy ? ` by ${esc(String(a.verdictBy).replace(/\s*\([^)]*\)$/, ''))}` : ''}.</p>` : `<div class="ai-check"><span>Was this right?</span><button type="button" class="chip-btn ai-right">${licon('check', 14)} Right</button><button type="button" class="chip-btn ai-wrong">${licon('x', 14)} Wrong</button></div>
        <div class="ai-fix" hidden><label class="field-label">The right answer (saved to your Library for next time)</label><textarea class="ai-fix-text" rows="2" maxlength="600"></textarea><button type="button" class="secondary-btn ai-fix-save">Save</button></div>`}</div>`;
    } else if (a.state === 'held' || a.state === 'waiting') {
      state = `<div class="ai-state is-held"><p>${licon('user-round', 15)} <b>Waiting for a person.</b> ${a.state === 'held' && a.text ? 'AI sent a holding note.' : ''}</p>${reason}</div>`;
    } else if (a.state === 'handoff' || a.state === 'quiet') {
      state = `<div class="ai-state is-person"><p>${licon('user-round', 15)} <b>A person handles this chat.</b> AI stays quiet here.</p><button type="button" class="chip-btn ai-giveback">${licon('bot', 14)} Give back to AI</button></div>`;
    } else if (a.state === 'tip') {
      state = `<div class="ai-state"><p>${licon('languages', 15)} <b>Written in ${esc(lang || 'another language')}.</b> AI sent the tip that you reply in English, BM or Chinese.</p></div>`;
    } else if (a.state === 'failed') {
      state = `<div class="ai-state is-held"><p>${licon('circle-alert', 15)} <b>AI could not send it.</b> ${esc(a.result || '')}</p></div>`;
    }
    const take = a.state && !['handoff', 'quiet'].includes(a.state) && m.source !== 'comment' ? `<button type="button" class="chip-btn ai-take">${licon('user-round', 14)} I'll answer this chat</button>` : '';
    return read || state || take ? `<div class="ai-box">${read}${state}${take ? `<div class="ai-take-row">${take}</div>` : ''}</div>` : '';
  }
  // Draft · Waiting · Sent, in the words owners use.
  function statusOf(m) {
    if (m.status === 'replied' || (m.status === 'done' && m.draft)) return { key: 'sent', label: 'Sent' };
    if (m.status === 'done') return { key: 'done', label: 'Done' };
    if (m.status === 'waiting') return { key: 'waiting', label: 'Sending' };
    if (m.status === 'drafted') return { key: 'draft', label: 'Draft' };
    return { key: 'new', label: 'New' };
  }
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const ini = (name) => (typeof initials === 'function' ? initials(name) : String(name || '?').slice(0, 1).toUpperCase());
  function shortWhen(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' });
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
  }
  const oneLine = (t, n = 140) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
  const hue = (s) => [...String(s || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

  /* ---- One line per message ---- */
  function bodyHtml(t) {
    const clean = String(t || "").replace(/\r/g, "")
      .replace(/[​-‏­͏⁠﻿]/g, "")
      .replace(/[ \t   ]+\n/g, "\n").replace(/[ \t   ]{3,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    return esc(clean).replace(/\n/g, "<br>");
  }

  function rowHtml(m, app) {
    const st = statusOf(m);
    const unread = st.key === 'new';
    // How far the customer got (lead-view.js), once it is past New.
    const lead = m.stage && m.stage !== 'new' ? `<span class="lead-chip tp-${esc(m.stage)}">${esc(LEAD_STAGES[m.stage] || '')}</span>` : '';
    const sortTag = m.source === 'comment' && m.useful ? `<span class="ib-st ${['question', 'buying', 'complaint'].includes(m.useful) ? 'ib-st-useful' : 'ib-st-noise'}">${esc({ question: 'Question', buying: 'Wants to buy', complaint: 'Complaint', praise: 'Praise', noise: 'Not useful' }[m.useful] || '')}</span>` : '';
    const ai = sortTag + (m.auto && m.auto.state === 'sent' ? `<span class="ib-st ib-st-ai">${licon('bot', 12)} AI</span>` : m.auto && ['held', 'waiting', 'handoff'].includes(m.auto.state) ? '<span class="ib-st ib-st-person">Needs a person</span>' : '');
    const chip = `${lead}${ai}<span class="ib-st ib-st-${st.key}">${esc(st.label)}</span>`;
    const av = `<span class="ib-av" style="--h:${hue(m.from)}">${esc(ini(m.from || '?'))}</span>`;
    if (app === 'gmail') {
      return `<span class="gm-star">${licon('star', 16)}</span>
        <b class="gm-from">${esc(oneLine(m.from || 'Someone', 28))}</b>
        <span class="gm-mid">${chip}<b class="gm-subj">${esc(oneLine(m.subject || '(no subject)', 80))}</b><span class="gm-snip"> - ${esc(oneLine(m.text, 160))}</span></span>
        <span class="gm-time">${esc(shortWhen(m.receivedAt))}</span>`;
    }
    const tick = st.key === 'sent' ? `<span class="wa-ticks">${licon('check-check', 15)}</span>` : '';
    return `${av}
      <span class="ib-body">
        <span class="ib-top"><b class="ib-name">${esc(oneLine(m.from || 'Someone', 40))}</b><span class="ib-time">${esc(shortWhen(m.receivedAt))}</span></span>
        <span class="ib-bot"><span class="ib-prev">${tick}${esc(oneLine(m.text, 120))}</span>${chip}${unread ? '<i class="ib-dot"></i>' : ''}</span>
      </span>`;
  }

  /* ---- The opened message, in the app's look ---- */
  function openHtml(m, app) {
    const ask = m.type ? `<div class="ib-route">${licon('sparkles', 14)}<span class="inbox-chip">${esc(m.type)}</span>${m.urgency ? `<span class="inbox-chip u-${esc(m.urgency)}">${esc(m.urgency === 'high' ? 'Urgent' : m.urgency === 'low' ? 'Low priority' : 'Normal')}</span>` : ''}${m.handler ? `<span class="inbox-handler">${esc(m.handler)}</span>` : ''}</div>` : '';
    const st = statusOf(m);
    const sendable = !['sent', 'done'].includes(st.key) && !(st.key === 'waiting' && sendsHere(m));
    const composer = `
      <div class="ib-compose">
        <div class="ib-field">
          <textarea class="inbox-reply-text ib-reply" rows="3" placeholder="${m.draft ? 'Loading the drafted reply…' : 'Write a reply, or click Draft a reply'}" aria-label="Reply to ${esc(m.from || 'them')}"></textarea>
          <button type="button" class="ib-copy" aria-label="Copy the reply" title="Copy">${licon('copy', 16)}</button>
        </div>
        ${sendable ? `<button type="button" class="ib-send inbox-send">${licon('send-horizontal', 18)}<span>Send</span></button>` : ''}
      </div>`;
    const confirm = `
      <div class="ib-confirm" hidden>
        <p class="ib-confirm-h">${licon('send', 16)} Send this to ${esc(m.from || 'them')} now?</p>
        <ul class="ib-warn" hidden></ul>
        <label class="approval-ack ib-ack" hidden><input type="checkbox" class="ack-box"> I've read the brand check and still want to send this.</label>
        <label class="approval-ack ib-sign" hidden><input type="checkbox" class="signoff-box"> <span></span></label>
        <div class="ib-confirm-row"><button type="button" class="run-btn ib-yes">${licon('check', 16)} Yes, send now</button><button type="button" class="secondary-btn ib-no">Cancel</button></div>
      </div>`;
    const tools = `
      <div class="ib-lead">
        ${leadPickHtml('stage', m.stage || '', m.from)}
        ${leadPickHtml('found', m.found || '', m.from)}
      </div>
      <div class="ib-tools">
        <button type="button" class="chip-btn inbox-draft">${licon('wand-sparkles', 14)} ${m.draft ? 'Draft again' : 'Draft a reply'}</button>
        ${st.key === 'done' || st.key === 'sent' ? `<button type="button" class="chip-btn inbox-reopen">${licon('undo-2', 14)} Open again</button>` : canSend(m) ? `<button type="button" class="chip-btn inbox-done">${licon('check', 14)} Done</button>` : ''}
        <button type="button" class="chip-btn ib-del inbox-delete">${licon('trash-2', 14)} Delete</button>
      </div>
      <div class="ib-tags" hidden></div>
      <div class="inbox-learn" hidden>
        <p class="inbox-learn-q"></p>
        <div class="inbox-learn-row">
          <input type="text" class="brief-input inbox-learn-a" maxlength="600" placeholder="Type the answer once. Future replies will use it.">
          <button type="button" class="secondary-btn inbox-learn-save">Save</button>
        </div>
      </div>`;

    if (app === 'gmail') {
      return `
        <div class="gm-open">
          <h3 class="gm-h">${esc(m.subject || '(no subject)')} <span class="gm-label">Inbox</span></h3>
          <div class="gm-who"><span class="ib-av" style="--h:${hue(m.from)}">${esc(ini(m.from || '?'))}</span><div><b>${esc(m.from || 'Someone')}</b><small>to me · ${esc(formatTimestamp(Date.parse(m.receivedAt)))}</small></div></div>
          <div class="gm-text">${bodyHtml(m.text)}</div>
          ${ask}${paidHtml(m)}${aiHtml(m)}
          <div class="gm-reply"><div class="gm-reply-to">${licon('reply', 16)} ${esc(m.replyTo || m.from || '')}</div>${composer}</div>
          ${confirm}${tools}
        </div>`;
    }
    return `
      <div class="ib-chat ib-chat-${app}">
        <div class="ib-chat-head"><span class="ib-av" style="--h:${hue(m.from)}">${esc(ini(m.from || '?'))}</span><div><b>${esc(m.from || 'Someone')}</b><small>${esc(m.channel || APPS[app].name)}</small></div></div>
        <div class="ib-chat-body">
          <div class="ib-bubble ib-in">${bodyHtml(m.text)}<span class="ib-btime">${esc(shortWhen(m.receivedAt))}</span></div>
          ${m.auto && m.auto.text ? `<div class="ib-bubble ib-out ib-ai"><span data-no-i18n>${bodyHtml(m.auto.text)}</span><span class="ib-btime">${licon('bot', 12)} AI ${esc(shortWhen(m.auto.at))}</span></div>` : ''}
          <div class="ib-bubble ib-out" hidden><span class="ib-out-text"></span><span class="ib-btime">${st.key === 'sent' ? `sent ${licon('check-check', 13)}` : 'draft'}</span></div>
        </div>
        ${ask}${paidHtml(m)}${aiHtml(m)}
        ${composer}
        ${confirm}${tools}
      </div>`;
  }

  // One chat per person on one app: their messages, oldest first.
  const convKey = (m) => `${appOf(m)}|${String(m.replyTo || m.from || m.id).toLowerCase()}`;
  function conversations(list) {
    const by = new Map();
    list.forEach((m) => { const k = convKey(m); if (!by.has(k)) by.set(k, []); by.get(k).push(m); });
    return [...by.entries()].map(([key, msgs]) => {
      msgs.sort((a, b) => String(a.receivedAt).localeCompare(String(b.receivedAt)));
      const open = msgs.filter((m) => !['done', 'replied'].includes(m.status));
      // The message the reply box answers: the newest still open, else the newest.
      const focus = open[open.length - 1] || msgs[msgs.length - 1];
      return { key, msgs, focus, last: msgs[msgs.length - 1], unread: open.length };
    }).sort((a, b) => String(b.last.receivedAt).localeCompare(String(a.last.receivedAt)));
  }
  const fmtMins = (n) => {
    if (n === null || n === undefined) return '–';
    if (n < 1) return 'under 1 min';
    if (n < 60) return `${n} min`;
    if (n >= 1440) { const d = Math.floor(n / 1440); const hh = Math.floor((n % 1440) / 60); return hh ? `${d} d ${hh} h` : `${d} d`; }
    const h = Math.floor(n / 60); const m = n % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  };
  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const slaLine = (s) => {
    const d = s.days.length === 7 ? 'every day' : s.days.length === 6 && !s.days.includes(0) ? 'Mon–Sat' : s.days.length === 5 && !s.days.includes(0) && !s.days.includes(6) ? 'Mon–Fri' : s.days.map((x) => DAY_NAMES[x]).join(', ');
    return `Reply within ${fmtMins(s.minutes)} · ${d} ${s.start}–${s.end}`;
  };

  async function renderInbox(view, opts = {}) {
    const hashQ = new URLSearchParams(location.hash.split('?')[1] || '');
    const only = APPS[hashQ.get('app')] ? hashQ.get('app') : '';
    if (!only) return renderDashboard(view, opts);
    return renderApp(view, only, opts);
  }

  /* ---- Inbox overview: a dashboard against the owner's service standard ---- */
  async function renderDashboard(view, opts = {}) {
    view.innerHTML = `<div class="empty-state">Loading your messages${DOTS}</div>`;
    const client = state.activeClient;
    const q = state.msgQuery || (state.msgQuery = { period: 'last_7', since: '', until: '' });
    const [s, inbox] = await Promise.all([
      fetchJson(`/inbox/sla?client=${encodeURIComponent(client)}&${new URLSearchParams({ period: q.period, since: q.since, until: q.until })}`),
      fetchJson(`/inbox?client=${encodeURIComponent(client)}`),
    ]);
    refreshMenuCounts();
    const owner = typeof isOwner !== 'function' || isOwner();
    const COL = { ok: 'var(--success, #2a7e3b)', late: 'var(--tomato, #d9482b)', wait: 'var(--sand-ink, #b08a3e)' };
    const apps = s.byApp.map((a) => ({ ...a, name: APPS[a.app].name }));
    const maxApp = Math.max(1, ...apps.map((a) => a.onTime + (a.replied - a.onTime) + a.waiting));
    const stack = apps.length ? `<ul class="ms-stack">${apps.map((a, i) => {
      const parts = [['ok', a.onTime, 'On time'], ['late', a.replied - a.onTime, 'Replied late'], ['wait', a.waiting, 'Waiting']];
      return `<li style="--i:${i}"><a class="ms-stack-row" href="#/inbox?app=${a.app}" title="Open ${esc(a.name)}">
        <span class="ms-stack-name">${brandIcon(APPS[a.app].brand, 18)}${esc(a.name)}</span>
        <span class="ms-stack-bar">${parts.map(([k, n, l]) => (n ? `<i class="ms-seg is-${k}" style="flex:${n / maxApp}" title="${l}: ${n}"><b>${n}</b></i>` : '')).join('')}<i style="flex:${1 - (a.onTime + (a.replied - a.onTime) + a.waiting) / maxApp}"></i></span>
        <span class="ms-stack-t">${a.typical === null ? '–' : fmtMins(a.typical)}</span>
      </a></li>`;
    }).join('')}</ul>` : '<p class="ic-note">No messages in this period.</p>';
    const lateBadge = (r) => (r.late ? `<span class="ms-badge is-late">Late by ${fmtMins(r.mins - s.sla.minutes)}</span>` : `<span class="ms-badge${r.left <= 15 ? ' is-soon' : ''}">${fmtMins(r.left)} left</span>`);
    // The name, with the phone number under it, as on Customers (23 Dec 2026).
    const whoCell = (from) => {
      const raw = String(from || '').replace(/\s*<[^>]*>\s*$/, '').trim();
      const m = raw.match(/^(.*?)\s*(\+?\d[\d\s-]{6,}\d)$/);
      const name = (m ? m[1] : raw).trim();
      const phone = m ? m[2].trim() : '';
      return `<b class="cu-who">${esc(oneLine(name || phone || 'Someone', 40))}</b>${name && phone ? `<small class="cu-sub">${esc(phone)}</small>` : ''}`;
    };
    const queue = s.queue.length ? `
      <div class="dt-scroll ms-queue"><table class="dt-table">
        <thead><tr><th>Customer</th><th>App</th><th>Message</th><th>Waited</th><th>Standard</th><th></th></tr></thead>
        <tbody>${s.queue.map((r) => `<tr class="${r.late ? 'is-late' : ''}">
          <td>${whoCell(r.from)}</td>
          <td>${brandIcon(APPS[r.app].brand, 18, { label: APPS[r.app].name })}</td>
          <td class="ms-q-text">${r.paid ? `<span class="paid-tag">${licon('wallet', 12)} Says they paid</span> ` : ''}${esc(oneLine(r.text, 90))}</td>
          <td>${fmtMins(r.mins)}</td>
          <td>${lateBadge(r)}</td>
          <td><a class="secondary-btn ms-open" href="#/inbox?app=${r.app}&open=${encodeURIComponent(r.id)}">Reply</a></td>
        </tr>`).join('')}</tbody></table></div>`
      : `<div class="ms-clear">${licon('circle-check', 22)}<b>Nothing waiting for a reply.</b></div>`;
    view.innerHTML = `
      <div class="page-head">
        <div><h1 class="page-title">Messages</h1></div>
        <div class="ib-head-tools">
          <button type="button" class="run-btn" id="ib-add-btn">${licon('plus', 16)} Add a message</button>
        </div>
      </div>
      ${chatAppsBar('')}
      <p class="ms-standard">${licon('clock', 15)} ${esc(slaLine(s.sla))}</p>
      ${DATE_RANGE.html(q, { periods: ['last_7', 'last_30', 'last_90', 'this_month', 'last_month'] })}
      <div class="kpi-row ms-kpis">
        <div class="kpi${s.lateWaiting ? ' is-bad' : ''}"><div class="l">Waiting now</div><div class="n">${s.waiting}</div><div class="t">${s.lateWaiting ? `${s.lateWaiting} past the standard` : 'None past the standard'}</div></div>
        <div class="kpi"><div class="l">Replied on time</div><div class="n">${s.onTimePct === null ? '–' : `${s.onTimePct}%`}</div><div class="t">${s.replied ? `${s.onTime} of ${s.replied} replies` : 'No replies yet'}</div></div>
        <div class="kpi"><div class="l">Typical reply time</div><div class="n">${fmtMins(s.typical)}</div><div class="t">In opening hours</div></div>
        <div class="kpi${s.late ? ' is-bad' : ''}"><div class="l">Late</div><div class="n">${s.late}</div><div class="t">Waiting or replied past ${fmtMins(s.sla.minutes)}</div></div>
      </div>
      <div class="ms-grid">
        <section class="ic-card ms-apps">
          <div class="bl-head"><h3 class="ic-title">By app</h3><span class="bl-vh">Typical reply</span></div>
          ${stack}
          <div class="ms-legend"><span><i class="is-ok"></i>On time</span><span><i class="is-late"></i>Replied late</span><span><i class="is-wait"></i>Waiting</span></div>
        </section>
        <section class="ic-card ms-donut">
          <h3 class="ic-title">Against your standard</h3>
          ${CHARTS.donut([
            { label: 'On time', value: s.onTime, color: COL.ok },
            { label: 'Replied late', value: s.replied - s.onTime, color: COL.late },
            { label: 'Waiting', value: s.waiting, color: COL.wait },
          ], (() => {
            // The share of every message here answered on time: waiting ones
            // count against it, so 10 late of 13 never reads 100% (22 Dec 2026).
            const all = s.replied + s.waiting;
            return { center: all ? `${Math.round((s.onTime / all) * 100)}%` : '–', sub: 'answered on time' };
          })())}
        </section>
      </div>
      <section class="ic-card ms-needs">
        <div class="bl-head"><h3 class="ic-title">Needs a reply</h3><span class="bl-vh">${s.queue.length}</span></div>
        ${queue}
      </section>`;
    DATE_RANGE.bind(view, q, () => renderDashboard(view));
    document.getElementById('ib-add-btn').addEventListener('click', () => openAddMessage(view, client, () => renderDashboard(view)));
    void inbox;
  }

  /* ---- One app: its chat list on the left, the open chat on the right ---- */
  async function renderApp(view, only, opts = {}) {
    view.innerHTML = `<div class="empty-state">Loading your inbox${DOTS}</div>`;
    const client = state.activeClient;
    const hashQ = new URLSearchParams(location.hash.split('?')[1] || '');
    const { messages, gmail, gmailReady } = await fetchJson(`/inbox?client=${encodeURIComponent(client)}`);
    refreshMenuCounts();
    const mail = only === 'gmail';
    const box = mail ? (state.gmailBox || 'inbox') : '';
    const mine = messages.filter((m) => appOf(m) === only && (!mail || (box === 'starred' ? m.starred : box === 'archived' ? m.archived : !m.archived)));
    const convs = conversations(mine);
    state.inboxOpen = state.inboxOpen || {};
    const want = opts.open || hashQ.get('open') || state.inboxOpen[only];
    const cur = convs.find((c) => c.msgs.some((m) => m.id === want)) || (opts.open === null ? null : convs[0]) || null;
    if (cur) state.inboxOpen[only] = cur.focus.id;
    const name = APPS[only].name;
    const item = (c) => {
      const m = c.last;
      const st = statusOf(c.focus);
      if (mail) {
        return `<button type="button" class="cv-item gm-row${c === cur ? ' on' : ''}${c.focus.read === false || (st.key === 'new' && c.focus.read !== true) ? ' is-unread' : ''}" data-conv="${esc(c.focus.id)}">
          <span class="gm-star${c.focus.starred ? ' on' : ''}">${licon('star', 15)}</span>
          <span class="gm-row-main"><span class="gm-row-top"><b class="gm-from">${esc(oneLine(m.from || 'Someone', 28))}</b><span class="gm-time">${esc(shortWhen(m.receivedAt))}</span></span>
          <span class="gm-subj">${esc(oneLine(m.subject || '(no subject)', 70))}</span><span class="gm-snip">${esc(oneLine(m.text, 90))}</span>
          ${(c.focus.labels || []).length ? `<span class="gm-labels">${c.focus.labels.map((l) => `<i>${esc(l)}</i>`).join('')}</span>` : ''}</span>
        </button>`;
      }
      return `<button type="button" class="cv-item${c === cur ? ' on' : ''}" data-conv="${esc(c.focus.id)}">
        <span class="ib-av" style="--h:${hue(m.from)}">${esc(ini(m.from || '?'))}</span>
        <span class="cv-body"><span class="cv-top"><b>${esc(oneLine(m.from || 'Someone', 36))}</b><span class="cv-time${c.unread ? ' is-new' : ''}">${esc(shortWhen(m.receivedAt))}</span></span>
        <span class="cv-bot"><span class="cv-prev">${st.key === 'sent' ? `<span class="wa-ticks">${licon('check-check', 14)}</span>` : ''}${esc(oneLine(m.text, 80))}</span>${c.unread ? `<i class="cv-n">${c.unread}</i>` : ''}</span></span>
      </button>`;
    };
    // Earlier messages in the chat sit above the one the reply box answers.
    const earlier = cur ? cur.msgs.filter((m) => m !== cur.focus) : [];
    const before = earlier.map((m) => `<div class="ib-bubble ib-in"><span class="ib-old">${bodyHtml(m.text)}</span><span class="ib-btime">${esc(shortWhen(m.receivedAt))}</span></div>`).join('');
    const tabs = mail ? `<div class="gm-boxes" role="tablist">${[['inbox', 'Inbox', 'inbox'], ['starred', 'Starred', 'star'], ['archived', 'Archived', 'archive']].map(([k, l, ic]) => `<button type="button" role="tab" class="gm-box${box === k ? ' on' : ''}" data-box="${k}" aria-selected="${box === k}">${licon(ic, 15)} ${l}</button>`).join('')}</div>` : '';
    view.innerHTML = `
      <div class="page-head">
        <div><h1 class="page-title">${esc(name)}</h1></div>
        <div class="ib-head-tools">
          ${mail && gmail ? `<button type="button" class="secondary-btn" id="ib-gmail">${licon('refresh-cw', 16)} Check Gmail</button><span class="inbox-meta" id="ib-gmail-note"></span>` : ''}
          <button type="button" class="run-btn" id="ib-add-btn">${licon('plus', 16)} ${only === 'linkedin' ? 'Paste a LinkedIn message' : 'Add a message'}</button>
        </div>
      </div>
      ${chatAppsBar(only)}
      ${mail && !gmail ? `<p class="ib-hint">${licon('info', 14)} ${gmailReady ? 'Switch Gmail on in <button type="button" class="link-btn" data-open-apps>Connected apps</button> to see emails here.' : 'Connect Gmail in <button type="button" class="link-btn" data-open-apps>Connected apps</button> to see emails here.'}</p>` : ''}
      <div class="ibx ibx-${only}${cur ? ' has-open' : ''}">
        <aside class="ibx-list" aria-label="${esc(name)} chats">
          <div class="ibx-list-head">${brandIcon(APPS[only].brand, 22)}<b>${mail ? 'Mail' : 'Chats'}</b><span>${convs.length}</span></div>
          ${tabs}
          <div class="ibx-search"><span>${licon('search', 15)}</span><input type="search" placeholder="Search" aria-label="Search ${esc(name)}" id="ibx-q"></div>
          <div class="ibx-items">${convs.length ? convs.map(item).join('') : `<p class="ibx-empty">${mail && box !== 'inbox' ? `Nothing ${box} yet.` : 'No messages here yet.'}</p>`}</div>
        </aside>
        <section class="ibx-pane" aria-label="Open chat">
          ${cur ? `<button type="button" class="ibx-back link-btn">${licon('chevron-left', 16)} ${mail ? 'Mail' : 'Chats'}</button>
            ${mail ? gmailBarHtml(cur.focus, gmail) : ''}
            ${before ? `<div class="ib-chat-body ibx-earlier">${before}</div>` : ''}
            <div class="ib-row is-open" data-id="${esc(cur.focus.id)}"><div class="ib-open inbox-card" data-id="${esc(cur.focus.id)}">${openHtml(cur.focus, only)}</div></div>`
          : `<div class="ibx-none">${brandIcon(APPS[only].brand, 44)}<p>${convs.length ? 'Pick a chat.' : 'No messages here yet.'}</p></div>`}
        </section>
      </div>`;
    view.querySelectorAll('[data-conv]').forEach((b) => b.addEventListener('click', () => { state.inboxOpen[only] = b.dataset.conv; renderApp(view, only, { skipGmail: true, open: b.dataset.conv }); }));
    view.querySelectorAll('[data-box]').forEach((b) => b.addEventListener('click', () => { state.gmailBox = b.dataset.box; renderApp(view, only, { skipGmail: true }); }));
    const back = view.querySelector('.ibx-back');
    if (back) back.addEventListener('click', () => view.querySelector('.ibx').classList.remove('has-open'));
    const q = view.querySelector('#ibx-q');
    q.addEventListener('input', () => {
      const f = q.value.trim().toLowerCase();
      view.querySelectorAll('.cv-item').forEach((b) => { b.hidden = Boolean(f) && !b.textContent.toLowerCase().includes(f); });
    });
    // Earlier messages go at the top of the chat itself, under its header.
    const earlierBox = view.querySelector('.ibx-earlier');
    const chatBody = view.querySelector('.ibx-pane .ib-chat-body:not(.ibx-earlier)');
    if (earlierBox && chatBody) { chatBody.prepend(...earlierBox.childNodes); earlierBox.remove(); }
    if (mail && cur) wireGmailBar(view, client, cur.focus, only);
    wire(view, client, messages, opts);
  }

  // Gmail's own row of icons over an open email: archive (or back to the
  // inbox), read or unread, star, a label, and Delete, which only takes it
  // off Marketing OS. The first four change the real Gmail.
  function gmailBarHtml(m, on) {
    const btn = (act, ic, label, pressed) => `<button type="button" class="gm-act" data-gm="${act}" aria-label="${label}" title="${label}"${pressed !== undefined ? ` aria-pressed="${pressed}"` : ''}${on ? '' : ' disabled'}>${licon(ic, 18)}</button>`;
    return `<div class="gm-bar" role="toolbar" aria-label="Email actions">
      ${m.archived ? btn('inbox', 'inbox', 'Move to inbox') : btn('archive', 'archive', 'Archive')}
      ${m.read ? btn('unread', 'mail', 'Mark as unread') : btn('read', 'mail-open', 'Mark as read')}
      ${btn(m.starred ? 'unstar' : 'star', 'star', m.starred ? 'Remove star' : 'Star', Boolean(m.starred))}
      <span class="gm-label-wrap">${btn('label', 'tag', 'Label')}<span class="gm-label-pop" hidden><input type="text" maxlength="60" placeholder="Label name" aria-label="Label name"><button type="button" class="run-btn gm-label-go">Add</button></span></span>
      <span class="gm-bar-sep"></span>
      <button type="button" class="gm-act gm-del" data-gm-del aria-label="Delete from Marketing OS (stays in Gmail)" title="Delete from Marketing OS (stays in Gmail)">${licon('trash-2', 18)}</button>
      ${(m.labels || []).length ? `<span class="gm-labels">${m.labels.map((l) => `<button type="button" class="gm-chip" data-unlabel="${esc(l)}" title="Take off this label">${esc(l)} ${licon('x', 12)}</button>`).join('')}</span>` : ''}
    </div>`;
  }
  function wireGmailBar(view, client, m, only) {
    const bar = view.querySelector('.gm-bar');
    if (!bar) return;
    const run = async (action, label = '') => {
      bar.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      try {
        await postDashboard(`/inbox/${encodeURIComponent(m.id)}/gmail`, { clientName: client, action, label });
        const said = { star: 'Starred in Gmail.', unstar: 'Star taken off in Gmail.', read: 'Marked as read in Gmail.', unread: 'Marked as unread in Gmail.', archive: 'Archived in Gmail.', inbox: 'Moved to the inbox in Gmail.', label: `Labelled "${label}" in Gmail.`, unlabel: `Label taken off in Gmail.` }[action];
        showToast(said, 'success');
      } catch (err) { showToast(err.message, 'error'); }
      renderApp(view, only, { skipGmail: true, open: action === 'archive' || action === 'inbox' ? null : m.id });
    };
    bar.querySelectorAll('[data-gm]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.gm !== 'label') { run(b.dataset.gm); return; }
      const pop = bar.querySelector('.gm-label-pop');
      pop.hidden = !pop.hidden;
      if (!pop.hidden) pop.querySelector('input').focus();
    }));
    const go = () => { const v = bar.querySelector('.gm-label-pop input').value.trim(); if (v) run('label', v); };
    bar.querySelector('.gm-label-go').addEventListener('click', go);
    bar.querySelector('.gm-label-pop input').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); if (e.key === 'Escape') bar.querySelector('.gm-label-pop').hidden = true; });
    bar.querySelectorAll('[data-unlabel]').forEach((b) => b.addEventListener('click', () => run('unlabel', b.dataset.unlabel)));
    bar.querySelector('[data-gm-del]').addEventListener('click', () => { const d = view.querySelector('.inbox-delete'); if (d) d.click(); });
  }

  function wire(view, client, messages, opts) {
    const rerender = (o) => renderInbox(view, o);
    // While a reply is being written the box itself says so. What was in it
    // comes back if the draft fails.
    const drafting = (el, on) => {
      const ta = el.querySelector('.ib-reply');
      if (on === ta.classList.contains('is-drafting')) return;
      ta.classList.toggle('is-drafting', on);
      ta.readOnly = on;
      ta.setAttribute('aria-busy', String(on));
      if (on) {
        ta.dataset.kept = ta.value;
        ta.dataset.hint = ta.placeholder;
        ta.value = '';
        ta.placeholder = 'Drafting…';
        el.querySelector('.ib-tags').hidden = true;
      } else {
        ta.value = ta.dataset.kept || '';
        ta.placeholder = ta.dataset.hint || '';
      }
      paintOut(el);
    };
    const show = (el, draftBody, replyText) => {
      const reply = replyText || replyFromDraft(draftBody);
      const ta = el.querySelector('.ib-reply');
      if (ta.classList.contains('is-drafting')) { ta.dataset.kept = reply || ''; return; }
      if (!reply) { ta.placeholder = 'Write a reply, or click Draft again'; return; }
      ta.value = reply;
      paintOut(el);
      const missing = noteFromDraft(draftBody, 'Save to library');
      paintTags(el);
      const learn = el.querySelector('.inbox-learn');
      if (missing && !/^none/i.test(missing)) {
        learn.hidden = false;
        learn.querySelector('.inbox-learn-q').textContent = `Your brand profile has no answer for: ${missing}`;
        learn.dataset.question = missing;
      }
    };
    // A short tag under the reply: how many gaps are left (click goes to the
    // next one).
    const paintTags = (el) => {
      const tags = el.querySelector('.ib-tags');
      const ta = el.querySelector('.ib-reply');
      const gaps = needsInText(ta.value).length;
      tags.innerHTML = `${gaps ? `<button type="button" class="ib-tag" data-gap>${licon('pencil', 13)}<span>${gaps === 1 ? '1 gap to fill' : `${gaps} gaps to fill`}</span></button>` : ''}`;
      tags.hidden = !tags.innerHTML;
    };
    const tagClick = (el, e) => {
      const ta = el.querySelector('.ib-reply');
      if (e.target.closest('[data-gap]')) {
        const at = ta.value.search(/\[[^\]]+\]/);
        if (at < 0) return;
        ta.focus();
        ta.setSelectionRange(at, ta.value.indexOf(']', at) + 1);
      }
    };
    // The reply as an outgoing bubble in chat apps, following the box.
    const paintOut = (el) => {
      const out = el.querySelector('.ib-out');
      if (!out) return;
      const v = el.querySelector('.ib-reply').value.trim();
      out.hidden = !v;
      out.querySelector('.ib-out-text').innerHTML = escapeHtml(v).replace(/\n/g, '<br>');
    };
    // Right / Wrong on an AI reply, and taking a chat from AI or giving it back.
    const wireAi = (el, m) => {
      if (!m) return;
      const q = (sel) => el.querySelector(sel);
      const verdict = async (right, answer = '') => {
        try {
          const out = await postDashboard(`/inbox/${encodeURIComponent(m.id)}/auto-verdict`, { clientName: client, right, answer });
          showToast(right ? 'Thanks. Marked right.' : 'Saved to your Library. The same question gets this answer next time.', 'success');
          if (out) rerender({ skipGmail: true, open: m.id });
        } catch (err) { showToast(err.message, 'error'); }
      };
      if (q('.ai-right')) q('.ai-right').addEventListener('click', () => verdict(true));
      if (q('.ai-wrong')) q('.ai-wrong').addEventListener('click', () => { q('.ai-fix').hidden = false; q('.ai-fix-text').focus(); });
      if (q('.ai-fix-save')) q('.ai-fix-save').addEventListener('click', () => verdict(false, q('.ai-fix-text').value));
      const hand = async (person) => {
        try {
          await postDashboard(`/inbox/${encodeURIComponent(m.id)}/handoff`, { clientName: client, person });
          showToast(person ? 'This chat is yours. AI stays quiet in it.' : 'AI answers this chat again.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      };
      if (q('.paid-add')) q('.paid-add').addEventListener('click', () => { q('.paid-form').hidden = false; q('.paid-add').hidden = true; q('.paid-amt').focus(); });
      if (q('.paid-save')) q('.paid-save').addEventListener('click', async () => {
        try {
          await postDashboard('/customers/purchase', { clientName: client, key: m.customerKey, day: String(m.receivedAt || '').slice(0, 10), amount: q('.paid-amt').value.trim(), note: 'From their message' });
          showToast('Added to their purchases.', 'success');
          q('.paid-form').hidden = true;
        } catch (err) { showToast(err.message, 'error'); }
      });
      if (q('.ai-take')) q('.ai-take').addEventListener('click', () => hand(true));
      if (q('.ai-giveback')) q('.ai-giveback').addEventListener('click', () => hand(false));
    };
    const loaded = new Set();
    const loadDraft = async (row) => {
      const m = messages.find((x) => x.id === row.dataset.id);
      if (!m || !m.draft || loaded.has(m.id)) return;
      loaded.add(m.id);
      try { const d = await fetchJson(`/history/${encodeURIComponent(m.draft)}`); show(row.querySelector('.inbox-card'), d.content); } catch (err) { /* draft deleted */ }
    };

    view.querySelectorAll('.ib-row').forEach((row) => {
      const el = row.querySelector('.inbox-card');
      const id = row.dataset.id;
      const m = messages.find((x) => x.id === id);
      if (row.tagName === 'DETAILS') row.addEventListener('toggle', () => { if (row.open) loadDraft(row); });
      else loadDraft(row);
      // AI's own draft (auto-reply) when it did not send: ready for a person.
      if (m && !m.draft && m.auto && m.auto.draft && !['sent', 'tip'].includes(m.auto.state)) show(el, '', m.auto.draft);
      wireAi(el, m);
      el.querySelector('.ib-reply').addEventListener('input', () => { paintOut(el); paintTags(el); });
      el.querySelector('.ib-tags').addEventListener('click', (e) => tagClick(el, e));

      const replyKey = `${client}|reply|${id}`;
      el.querySelector('.inbox-draft').addEventListener('click', () => RUNS.start({
        key: replyKey, label: 'Drafting a reply', detail: m.from || '', href: '#/inbox', client,
        url: `/inbox/${encodeURIComponent(id)}/reply`, body: { clientName: client },
      }));
      RUNS.bind(replyKey, el, {
        busy: () => { row.open = true; el.querySelector('.inbox-draft').disabled = true; drafting(el, true); },
        idle: () => { el.querySelector('.inbox-draft').disabled = false; drafting(el, false); },
        done: async (out, { late }) => {
          if (!late) await rerender({ skipGmail: true, open: id });
          const fresh = view.querySelector(`.ib-row[data-id="${CSS.escape(id)}"]`);
          if (fresh) { loaded.add(id); fresh.open = true; show(fresh.querySelector('.inbox-card'), out.output, out.reply); }
        },
        fail: (err) => { row.open = true; showToast(err.message || 'Could not draft a reply.', 'error'); },
      });

      // The copy icon turns into a tick for a moment.
      const copyBtn = el.querySelector('.ib-copy');
      copyBtn.addEventListener('click', () => {
        const v = el.querySelector('.ib-reply').value.trim();
        if (!v) { showToast('Write or draft a reply first.', 'error'); return; }
        copyText(v);
        copyBtn.innerHTML = licon('check', 16);
        copyBtn.classList.add('is-copied');
        setTimeout(() => { copyBtn.innerHTML = licon('copy', 16); copyBtn.classList.remove('is-copied'); }, 1600);
      });

      // Send in the app itself: the reply is copied, the app opens, and the
      // message counts as sent. Undo if it did not go.
      const sendInApp = async (text) => {
        const app = appOf(m);
        const url = openUrl(m, app, text);
        copyText(text);
        if (url) window.open(url, '_blank', 'noopener');
        const was = m.status;
        try {
          await postDashboard(`/inbox/${encodeURIComponent(id)}/status`, { clientName: client, status: 'replied' });
          const name = app === 'other' ? (m.channel || 'the app') : APPS[app].name;
          showToast(app === 'whatsapp' || app === 'gmail' ? `${name} is open with your reply. Press send there.` : `Reply copied. Paste it in ${name} and press send.`, 'success', {
            label: 'Not sent',
            ms: 12000,
            onClick: async () => {
              try { await postDashboard(`/inbox/${encodeURIComponent(id)}/status`, { clientName: client, status: was }); } catch (err) { showToast(err.message, 'error'); }
              if (currentRoute() === '/inbox') rerender({ skipGmail: true, open: id });
            },
          });
          rerender({ skipGmail: true });
        } catch (err) { showToast(err.message, 'error'); }
      };

      // Send from here: prepared on the server, then sent on the owner's "Yes".
      const sendBtn = el.querySelector('.inbox-send');
      const box = el.querySelector('.ib-confirm');
      let pending = null;
      if (sendBtn) sendBtn.addEventListener('click', async () => {
        const text = el.querySelector('.ib-reply').value.trim();
        if (!text) { showToast('Write or draft a reply first.', 'error'); return; }
        if (needsInText(text).length) { showToast('Fill in every gap in [brackets] first.', 'error'); return; }
        if (!sendsHere(m)) { sendInApp(text); return; }
        sendBtn.disabled = true;
        try {
          const out = await postDashboard(`/inbox/${encodeURIComponent(id)}/send`, { clientName: client, text });
          pending = out.action;
          const warn = box.querySelector('.ib-warn');
          warn.innerHTML = (pending.warnings || []).map((w) => `<li>${escapeHtml(w)}</li>`).join('');
          warn.hidden = !(pending.warnings || []).length;
          box.querySelector('.ib-ack').hidden = warn.hidden;
          box.querySelector('.ib-sign').hidden = !pending.signOff;
          box.querySelector('.ib-sign span').textContent = pending.signOff || '';
          box.hidden = false;
          box.querySelector('.ib-yes').focus();
        } catch (err) { showToast(err.message, 'error'); sendBtn.disabled = false; }
      });
      if (box) {
        box.querySelector('.ib-yes').addEventListener('click', async (e) => {
          if (!pending) return;
          const yes = e.currentTarget;
          const ack = box.querySelector('.ack-box');
          const sign = box.querySelector('.signoff-box');
          if (!box.querySelector('.ib-ack').hidden && !ack.checked) { showToast('Tick that you read the brand check.', 'error'); return; }
          if (!box.querySelector('.ib-sign').hidden && !sign.checked) { showToast('Tick the sign-off box first.', 'error'); return; }
          yes.disabled = true;
          try {
            const out = await postDashboard(`/actions/${encodeURIComponent(pending.id)}/decide`, { decision: 'approve', confirm: true, acknowledgeWarnings: ack.checked, signedOff: sign.checked });
            const ok = out.action && out.action.status === 'done';
            showToast(ok ? `Sent to ${m.from || 'them'}.` : (out.action.result || 'It could not be sent.'), ok ? 'success' : 'error');
            refreshMenuCounts();
            rerender({ skipGmail: true });
          } catch (err) { showToast(err.message, 'error'); yes.disabled = false; }
        });
        box.querySelector('.ib-no').addEventListener('click', async () => {
          box.hidden = true;
          if (sendBtn) sendBtn.disabled = false;
          // Nothing left waiting: the prepared send is withdrawn.
          if (pending) {
            const p = pending; pending = null;
            try { await postDashboard(`/actions/${encodeURIComponent(p.id)}/decide`, { decision: 'reject', confirm: true }); } catch (err) { /* already gone */ }
            try { await postDashboard(`/inbox/${encodeURIComponent(id)}/status`, { clientName: client, status: 'drafted' }); } catch (err) { /* keep */ }
          }
        });
      }

      const setStatus = async (status, msg) => {
        try { await postDashboard(`/inbox/${encodeURIComponent(id)}/status`, { clientName: client, status }); showToast(msg, 'success'); rerender({ skipGmail: true }); } catch (err) { showToast(err.message, 'error'); }
      };
      const learnBtn = el.querySelector('.inbox-learn-save');
      learnBtn.addEventListener('click', async () => {
        const lb = el.querySelector('.inbox-learn');
        const answer = el.querySelector('.inbox-learn-a').value.trim();
        if (!answer) { showToast('Type the answer first.', 'error'); return; }
        learnBtn.disabled = true;
        try {
          await postDashboard('/library/add', { clientName: client, section: 'answers', item: { question: lb.dataset.question, answer } });
          lb.innerHTML = '<p class="inbox-learn-q">Saved to your brand profile. Click <b>Draft again</b> to use it.</p>';
        } catch (err) { showToast(err.message, 'error'); learnBtn.disabled = false; }
      });
      const doneBtn = el.querySelector('.inbox-done');
      if (doneBtn) doneBtn.addEventListener('click', () => setStatus('done', 'Moved to Done.'));
      const reopen = el.querySelector('.inbox-reopen');
      if (reopen) reopen.addEventListener('click', () => setStatus('new', 'Opened again.'));
      // Stage and where they found you: saved at once, and on their customer line too.
      el.querySelectorAll('[data-lead]').forEach((sel) => sel.addEventListener('change', async () => {
        leadPickPaint(sel);
        try {
          const out = await postDashboard(`/inbox/${encodeURIComponent(id)}/lead`, { clientName: client, [sel.dataset.lead]: sel.value });
          showToast(out.customer ? 'Saved, on their customer line too.' : 'Saved.', 'success');
          const row = el.closest('.ib-row');
          const m = out.message;
          if (row && sel.dataset.lead === 'stage') {
            const old = row.querySelector('.lead-chip');
            if (old) old.remove();
            if (m.stage && m.stage !== 'new' && row.querySelector('.ib-st')) row.querySelector('.ib-st').insertAdjacentHTML('beforebegin', `<span class="lead-chip tp-${esc(m.stage)}">${esc(LEAD_STAGES[m.stage])}</span>`);
          }
        } catch (err) { showToast(err.message, 'error'); }
      }));
      el.querySelector('.inbox-delete').addEventListener('click', async () => {
        if (!(await confirmDelete({ title: 'Delete this message?' }))) return;
        try { await postDashboard(`/inbox/${encodeURIComponent(id)}/delete`, { clientName: client }); showToast('Deleted.', 'success'); rerender({ skipGmail: true }); } catch (err) { showToast(err.message, 'error'); }
      });
    });


    // Gmail: checked when the page opens (at most once a minute) and with the button.
    const gbtn = document.getElementById('ib-gmail');
    const checkGmail = async (fromButton) => {
      const note = document.getElementById('ib-gmail-note');
      gbtn.disabled = true;
      note.textContent = 'Checking…';
      try {
        const out = await postDashboard('/inbox/check-gmail', { clientName: client });
        if (out.added) { showToast(`${out.added} new email${out.added === 1 ? '' : 's'}.`, 'success'); if (currentRoute() === '/inbox') rerender({ skipGmail: true }); return; }
        note.textContent = out.skipped ? 'Checked just now' : 'No new emails';
        if (fromButton) showToast('No new emails.', 'success');
      } catch (err) { note.textContent = ''; if (fromButton) showToast(err.message, 'error'); } finally { gbtn.disabled = false; }
    };
    if (gbtn) { gbtn.addEventListener('click', () => checkGmail(true)); if (!opts.skipGmail) checkGmail(false); }

    document.getElementById('ib-add-btn').addEventListener('click', () => openAddMessage(view, client, rerender));
  }

  // Paste a message from anywhere: pick the app by its icon.
  function openAddMessage(view, client, rerender) {
    const only = new URLSearchParams(location.hash.split('?')[1] || '').get('app') || '';
    const CH = [['WhatsApp', 'whatsapp'], ['Email', 'gmail'], ['Instagram DM', 'instagram'], ['Facebook Messenger', 'messenger'], ['LinkedIn message', 'linkedin'], ['Phone call', 'pasted'], ['Website form', 'website'], ['Other', 'pasted']];
    let channel = ({ whatsapp: 'WhatsApp', gmail: 'Email', instagram: 'Instagram DM', facebook: 'Facebook Messenger', linkedin: 'LinkedIn message' })[only] || 'WhatsApp';
    const mdl = openModal({
      title: 'Add a message', size: 'md',
      html: `
        <div class="app-pick">${CH.map(([c, b]) => `<button type="button" class="app-pick-btn${c === channel ? ' on' : ''}" data-ch="${esc(c)}">${brandIcon(b, 24)}<span>${esc(c)}</span></button>`).join('')}</div>
        <label class="brief-label"><span>From</span><input type="text" id="ib-from" autocomplete="off" placeholder="e.g. Sarah, or Bright Hair Salon"></label>
        <label class="brief-label"><span>The message <span class="onboard-required">*</span></span><textarea id="ib-text" rows="5" placeholder="Paste the message here"></textarea></label>
        <div class="modal-actions"><span></span><div class="ma-right"><button type="button" class="run-btn" id="ib-add">${licon('wand-sparkles', 16)} Add and draft a reply</button></div></div>`,
    });
    mdl.body.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => {
      channel = b.dataset.ch;
      mdl.body.querySelectorAll('[data-ch]').forEach((x) => x.classList.toggle('on', x === b));
    }));
    mdl.body.querySelector('#ib-add').addEventListener('click', async (e) => {
      const text = mdl.body.querySelector('#ib-text').value.trim();
      if (!text) { fieldError(mdl.body.querySelector('#ib-text'), 'Paste the message first.'); return; }
      e.currentTarget.disabled = true;
      try {
        const { message } = await postDashboard('/inbox', { clientName: client, text, from: mdl.body.querySelector('#ib-from').value, channel });
        mdl.close();
        // From Inbox overview, the new message opens in its own app's chat.
        if (!only) {
          const app = CH.find(([c]) => c === channel)[1];
          const id = { messenger: 'facebook', pasted: 'other', website: 'other' }[app] || app;
          state.inboxOpen = state.inboxOpen || {};
          state.inboxOpen[id] = message.id;
          location.hash = `#/inbox?app=${id}&open=${encodeURIComponent(message.id)}`;
          return;
        }
        await rerender({ skipGmail: true, open: message.id });
        const row = view.querySelector(`.ib-row[data-id="${CSS.escape(message.id)}"]`);
        if (row) { row.scrollIntoView({ block: 'center' }); row.querySelector('.inbox-draft').click(); }
      } catch (err) { showToast(err.message, 'error'); e.currentTarget.disabled = false; }
    });
  }

  window.renderInbox = renderInbox;
})();

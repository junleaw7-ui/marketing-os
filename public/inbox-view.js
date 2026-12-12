/* ---------- Inbox: each app in its own look ----------
 * One line per message (who, what, when, status), opened with a click. The
 * list and the opened message are drawn the way that app draws them: Gmail's
 * rows and compose box, WhatsApp's chat list and green bubbles, Instagram
 * and Messenger direct messages, LinkedIn. ?app= shows one app only; All
 * groups them by app.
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
  const canSend = (m) => ['gmail', 'whatsapp'].includes(m.source) && Boolean(m.replyTo);
  // WhatsApp takes a reply from here only within 24 hours of their message.
  const sendsHere = (m) => canSend(m) && (m.source !== 'whatsapp' || Date.now() - Date.parse(m.receivedAt) < DAY_MS);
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
    const chip = `${lead}<span class="ib-st ib-st-${st.key}">${esc(st.label)}</span>`;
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
          ${ask}
          <div class="gm-reply"><div class="gm-reply-to">${licon('reply', 16)} ${esc(m.replyTo || m.from || '')}</div>${composer}</div>
          ${confirm}${tools}
        </div>`;
    }
    return `
      <div class="ib-chat ib-chat-${app}">
        <div class="ib-chat-head"><span class="ib-av" style="--h:${hue(m.from)}">${esc(ini(m.from || '?'))}</span><div><b>${esc(m.from || 'Someone')}</b><small>${esc(m.channel || APPS[app].name)}</small></div></div>
        <div class="ib-chat-body">
          <div class="ib-bubble ib-in">${bodyHtml(m.text)}<span class="ib-btime">${esc(shortWhen(m.receivedAt))}</span></div>
          <div class="ib-bubble ib-out" hidden><span class="ib-out-text"></span><span class="ib-btime">${st.key === 'sent' ? `sent ${licon('check-check', 13)}` : 'draft'}</span></div>
        </div>
        ${ask}
        ${composer}
        ${confirm}${tools}
      </div>`;
  }

  async function renderInbox(view, opts = {}) {
    view.innerHTML = `<div class="empty-state">Loading your inbox${DOTS}</div>`;
    const client = state.activeClient;
    const hashQ = new URLSearchParams(location.hash.split('?')[1] || '');
    const only = hashQ.get('app') || '';
    const stage = LEAD_STAGES[hashQ.get('stage')] ? hashQ.get('stage') : '';
    const { messages, gmail, gmailReady } = await fetchJson(`/inbox?client=${encodeURIComponent(client)}`);
    refreshMenuCounts(); // the menu's counts follow the list
    const shown = messages.filter((m) => (!only || appOf(m) === only) && (!stage || m.stage === stage));
    const talking = messages.filter((m) => m.stage === 'talking').length;
    const byApp = ORDER.map((a) => ({ app: a, list: shown.filter((m) => appOf(m) === a) })).filter((g) => g.list.length || g.app === only);
    const openCount = shown.filter((m) => !['done', 'replied'].includes(m.status)).length;

    view.innerHTML = `
      ${messageTabs('/inbox')}
      <div class="page-head">
        <div>
          <h1 class="page-title">${only ? esc(APPS[only] ? APPS[only].name : only) : 'Messages'}</h1>
        </div>
        <div class="ib-head-tools">
          ${gmail ? `<button type="button" class="secondary-btn" id="ib-gmail">${licon('refresh-cw', 16)} Check Gmail</button><span class="inbox-meta" id="ib-gmail-note"></span>` : ''}
          <button type="button" class="run-btn" id="ib-add-btn">${licon('plus', 16)} Add a message</button>
        </div>
      </div>
      ${!gmail ? `<p class="ib-hint">${licon('info', 14)} ${gmailReady ? 'Switch Gmail on in <button type="button" class="link-btn" data-open-apps>Connected apps</button> to see emails here.' : 'Connect Gmail in <button type="button" class="link-btn" data-open-apps>Connected apps</button> to see emails here.'}</p>` : ''}
      <div class="ib-filter">
        <a href="#/inbox" class="chip-btn${only || stage ? '' : ' on'}">All <b>${messages.length}</b></a>
        ${ORDER.filter((a) => messages.some((m) => appOf(m) === a) || a === only).map((a) => `<a href="#/inbox?app=${a}" class="chip-btn${only === a ? ' on' : ''}">${brandIcon(APPS[a].brand, 16)} ${esc(APPS[a].name)} <b>${messages.filter((m) => appOf(m) === a).length}</b></a>`).join('')}
        ${talking || stage ? `<a href="#/inbox?stage=talking" class="chip-btn${stage === 'talking' ? ' on' : ''}"><span class="lead-dot tp-talking" aria-hidden="true"></span> Talking <b>${talking}</b></a>` : ''}
        <span class="ib-open-count">${openCount} open</span>
      </div>
      ${byApp.length ? byApp.map((g) => `
        <section class="ib-app ib-app-${g.app}">
          <header class="ib-app-head">${brandIcon(APPS[g.app].brand, 22)}<b>${esc(APPS[g.app].name)}</b><span>${g.list.length}</span></header>
          ${g.list.length ? `<div class="ib-list">${g.list.map((m) => {
            const st = statusOf(m);
            return `<details class="ib-row ib-row-${g.app}${st.key === 'new' ? ' is-unread' : ''}${m.urgency === 'high' ? ' is-urgent' : ''}" data-id="${esc(m.id)}">
              <summary class="ib-line">${rowHtml(m, g.app)}</summary>
              <div class="ib-open inbox-card" data-id="${esc(m.id)}">${openHtml(m, g.app)}</div>
            </details>`;
          }).join('')}</div>` : '<div class="ib-empty">No messages here yet.</div>'}
        </section>`).join('') : `<div class="empty-big">${licon('inbox', 40)}<h3>No messages yet</h3><p>Add one you got anywhere, or connect Gmail.</p></div>`}`;

    wire(view, client, messages, opts);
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
      row.addEventListener('toggle', () => { if (row.open) loadDraft(row); });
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
            if (m.stage && m.stage !== 'new') row.querySelector('.ib-st').insertAdjacentHTML('beforebegin', `<span class="lead-chip tp-${esc(m.stage)}">${esc(LEAD_STAGES[m.stage])}</span>`);
          }
        } catch (err) { showToast(err.message, 'error'); }
      }));
      el.querySelector('.inbox-delete').addEventListener('click', async () => {
        if (!(await confirmDelete({ title: 'Delete this message?' }))) return;
        try { await postDashboard(`/inbox/${encodeURIComponent(id)}/delete`, { clientName: client }); showToast('Deleted.', 'success'); rerender({ skipGmail: true }); } catch (err) { showToast(err.message, 'error'); }
      });
    });
    if (opts.open) { const r = view.querySelector(`.ib-row[data-id="${CSS.escape(opts.open)}"]`); if (r) r.open = true; }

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
        await rerender({ skipGmail: true, open: message.id });
        const row = view.querySelector(`.ib-row[data-id="${CSS.escape(message.id)}"]`);
        if (row) { row.scrollIntoView({ block: 'center' }); row.querySelector('.inbox-draft').click(); }
      } catch (err) { showToast(err.message, 'error'); e.currentTarget.disabled = false; }
    });
  }

  window.renderInbox = renderInbox;
})();

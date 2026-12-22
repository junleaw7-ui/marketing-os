// Custom DateTimePicker — replaces <input type="datetime-local"> across the dashboard.
// Design follows the Component Library's Calendar (ZenBen5173/component-library,
// src/components/ui/calendar.tsx), adapted to vanilla JS and the project's CSS tokens.
(function () {
  'use strict';

  const MONTHS = ['January','February','March','April','May','June','July',
                  'August','September','October','November','December'];
  const WDAYS  = ['Mo','Tu','We','Th','Fr','Sa','Su'];

  function pad(n) { return String(n).padStart(2, '0'); }

  // Value string for a hidden <input type="datetime-local">: YYYY-MM-DDTHH:mm
  function toInputVal(d) {
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // Label shown on the trigger button
  function formatLabel(d) {
    const date = d.toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' });
    const h = d.getHours(), m = d.getMinutes();
    const h12 = h % 12 || 12, ampm = h < 12 ? 'AM' : 'PM';
    return `${date} · ${h12}:${pad(m)} ${ampm}`;
  }

  class DateTimePicker {
    constructor(input) {
      this.input    = input;
      this.selected = input.value ? new Date(input.value) : null;
      // The month shown in the calendar grid
      this.viewMonth = this.selected
        ? new Date(this.selected.getFullYear(), this.selected.getMonth(), 1)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1);

      this._build();
      this._bind();
    }

    // ── Build DOM ──────────────────────────────────────────────────────────────

    _build() {
      const inp = this.input;

      // Wrapper
      this.wrap = document.createElement('div');
      this.wrap.className  = 'dtp';
      this.wrap.setAttribute('data-dtp', '');

      // Insert before input, then move input inside
      inp.before(this.wrap);
      inp.classList.add('dtp-src');   // hide via CSS without touching .hidden
      this.wrap.append(inp);

      // Trigger button
      this.trigger = document.createElement('button');
      this.trigger.type      = 'button';
      this.trigger.className = 'dtp-trigger';
      this.trigger.setAttribute('aria-haspopup', 'true');
      this.trigger.setAttribute('aria-expanded', 'false');
      const ariaLabel = inp.getAttribute('aria-label') || 'Pick a date and time';
      this.trigger.setAttribute('aria-label', ariaLabel);
      this.wrap.prepend(this.trigger);
      this._renderTrigger();

      // Popover
      this.pop = document.createElement('div');
      this.pop.className = 'dtp-pop';
      this.pop.setAttribute('role', 'dialog');
      this.pop.setAttribute('aria-label', 'Date and time');
      this.pop.hidden = true;
      this.wrap.append(this.pop);
      this._renderPop();

      // Mirror .hidden on the input to the wrapper so callers that do
      // `input.hidden = true` (e.g. the "Post now" radio) hide the whole picker.
      const wrap = this.wrap;
      Object.defineProperty(inp, 'hidden', {
        get() { return wrap.hidden; },
        set(v) { wrap.hidden = !!v; },
        configurable: true,
      });
    }

    _renderTrigger() {
      const label = this.selected ? formatLabel(this.selected) : 'Pick a date and time';
      this.trigger.innerHTML =
        `${licon('calendar', 14, 'dtp-icon')}<span class="dtp-trigger-label">${label}</span>${licon('chevron-down', 12, 'dtp-icon')}`;
    }

    _renderPop() {
      const m     = this.viewMonth;
      const yr    = m.getFullYear();
      const mo    = m.getMonth();
      const today = new Date();
      const todayKey = `${today.getFullYear()}-${pad(today.getMonth()+1)}-${pad(today.getDate())}`;
      const selKey   = this.selected
        ? `${this.selected.getFullYear()}-${pad(this.selected.getMonth()+1)}-${pad(this.selected.getDate())}`
        : '';

      // 42-cell grid (6 × 7), starting on Monday
      const firstDow = (new Date(yr, mo, 1).getDay() + 6) % 7; // 0 = Mon
      const gridStart = new Date(yr, mo, 1 - firstDow);
      let cells = '';
      for (let i = 0; i < 42; i++) {
        const d   = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
        const key = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
        const cls = [
          'dtp-day',
          d.getMonth() !== mo  && 'is-out',
          key === todayKey     && 'is-today',
          key === selKey       && 'is-sel',
        ].filter(Boolean).join(' ');
        cells += `<button type="button" class="${cls}" data-date="${key}" aria-pressed="${key === selKey}" aria-label="${d.toLocaleDateString('en-MY', { day:'numeric', month:'long', year:'numeric' })}">${d.getDate()}</button>`;
      }

      // Time values
      const src  = this.selected || new Date();
      const h24  = src.getHours();
      const isAm = h24 < 12;
      const h12  = h24 % 12 || 12;
      const mins = src.getMinutes();

      this.pop.innerHTML = `
        <div class="dtp-cal">
          <div class="dtp-cal-nav">
            <button type="button" class="dtp-nav-btn" data-nav="-1" aria-label="Previous month">${licon('chevron-left', 14)}</button>
            <span class="dtp-cal-title">${MONTHS[mo]} ${yr}</span>
            <button type="button" class="dtp-nav-btn" data-nav="1" aria-label="Next month">${licon('chevron-right', 14)}</button>
          </div>
          <div class="dtp-wdays" aria-hidden="true">${WDAYS.map((d) => `<span>${d}</span>`).join('')}</div>
          <div class="dtp-days" role="grid">${cells}</div>
        </div>
        <div class="dtp-divider" aria-hidden="true"></div>
        <div class="dtp-time" aria-label="Time">
          <div class="dtp-spin-group">
            <button type="button" class="dtp-step" data-spin="h" data-dir="1" aria-label="Hour up">${licon('chevron-up', 12)}</button>
            <input type="number" class="dtp-spin-val" data-spin="h" value="${h12}" min="1" max="12" aria-label="Hour">
            <button type="button" class="dtp-step" data-spin="h" data-dir="-1" aria-label="Hour down">${licon('chevron-down', 12)}</button>
          </div>
          <span class="dtp-colon" aria-hidden="true">:</span>
          <div class="dtp-spin-group">
            <button type="button" class="dtp-step" data-spin="m" data-dir="1" aria-label="Minute up">${licon('chevron-up', 12)}</button>
            <input type="number" class="dtp-spin-val" data-spin="m" value="${pad(mins)}" min="0" max="59" aria-label="Minute">
            <button type="button" class="dtp-step" data-spin="m" data-dir="-1" aria-label="Minute down">${licon('chevron-down', 12)}</button>
          </div>
          <div class="dtp-ampm" role="group" aria-label="AM or PM">
            <button type="button" class="dtp-ampm-btn${isAm ? ' is-on' : ''}" data-ampm="am" aria-pressed="${isAm}">AM</button>
            <button type="button" class="dtp-ampm-btn${!isAm ? ' is-on' : ''}" data-ampm="pm" aria-pressed="${!isAm}">PM</button>
          </div>
        </div>`;
    }

    // ── Events ─────────────────────────────────────────────────────────────────

    _bind() {
      this.trigger.addEventListener('click', (e) => { e.stopPropagation(); this._toggle(); });

      this._handleOutside = (e) => { if (!this.wrap.contains(e.target)) this._close(); };
      // Floating popover: fixed to the screen at the trigger, kept on screen.
      this._place = () => {
        if (this.pop.hidden) return;
        const t = this.trigger.getBoundingClientRect();
        this.pop.classList.add('dtp-pop--float');
        const h = this.pop.offsetHeight;
        const w = this.pop.offsetWidth;
        const below = window.innerHeight - t.bottom - 8;
        const up = below < h + 6 && t.top > below;
        this.pop.classList.toggle('dtp-pop--up', up);
        this.pop.style.left = `${Math.max(8, Math.min(t.left, window.innerWidth - w - 8))}px`;
        if (up) { this.pop.style.top = ''; this.pop.style.bottom = `${window.innerHeight - t.top + 6}px`; }
        else { this.pop.style.bottom = ''; this.pop.style.top = `${t.bottom + 6}px`; }
      };
      this._handleEsc     = (e) => { if (e.key === 'Escape') this._close(); };

      // Single delegated listener on the popover
      this.pop.addEventListener('click', (e) => {
        const t = e.target;
        const btn = t.closest('button[data-nav],button[data-date],button[data-spin],button[data-ampm]');
        if (!btn) return;
        e.stopPropagation();

        if (btn.dataset.date !== undefined) {
          this._selectDate(btn.dataset.date);
        } else if (btn.dataset.nav !== undefined) {
          const dir = parseInt(btn.dataset.nav, 10);
          this.viewMonth = new Date(this.viewMonth.getFullYear(), this.viewMonth.getMonth() + dir, 1);
          this._renderPop();
        } else if (btn.dataset.spin !== undefined) {
          this._step(btn.dataset.spin, parseInt(btn.dataset.dir, 10));
        } else if (btn.dataset.ampm !== undefined) {
          this._setAmPm(btn.dataset.ampm === 'am');
        }
      });

      // Allow typing into hour/minute inputs
      this.pop.addEventListener('change', (e) => {
        if (e.target.classList.contains('dtp-spin-val')) this._readTimeInputs();
      });
      this.pop.addEventListener('blur', (e) => {
        if (e.target.classList.contains('dtp-spin-val')) this._readTimeInputs();
      }, true);
    }

    _selectDate(key) {
      const [y, mo, d] = key.split('-').map(Number);
      if (!this.selected) {
        // No date yet — use a sensible default time
        this.selected = new Date(y, mo - 1, d, 9, 0, 0);
      } else {
        this.selected = new Date(y, mo - 1, d,
          this.selected.getHours(), this.selected.getMinutes());
      }
      this._commit();
      this._renderPop();
    }

    _step(spin, dir) {
      if (!this.selected) this.selected = new Date();
      const hInp = this.pop.querySelector('.dtp-spin-val[data-spin="h"]');
      const mInp = this.pop.querySelector('.dtp-spin-val[data-spin="m"]');
      if (spin === 'h') {
        const cur = parseInt(hInp.value, 10) || 12;
        const nxt = ((cur - 1 + dir + 12) % 12) + 1;
        hInp.value = nxt;
      } else {
        const cur = parseInt(mInp.value, 10) || 0;
        const nxt = (Math.round(cur / 5) * 5 + dir * 5 + 60) % 60;
        mInp.value = pad(nxt);
      }
      this._readTimeInputs();
    }

    _setAmPm(wantAm) {
      if (!this.selected) this.selected = new Date();
      const h = this.selected.getHours();
      const isAm = h < 12;
      if (isAm !== wantAm) {
        this.selected.setHours(h + (wantAm ? -12 : 12));
        this._commit();
        this._renderPop();
      }
    }

    _readTimeInputs() {
      const hInp = this.pop.querySelector('.dtp-spin-val[data-spin="h"]');
      const mInp = this.pop.querySelector('.dtp-spin-val[data-spin="m"]');
      const isAm = !!this.pop.querySelector('[data-ampm="am"].is-on');
      if (!hInp || !mInp) return;
      const h12 = Math.max(1, Math.min(12, parseInt(hInp.value, 10) || 12));
      const mins = Math.max(0, Math.min(59, parseInt(mInp.value, 10) || 0));
      const h24  = isAm ? h12 % 12 : (h12 % 12) + 12;
      if (!this.selected) this.selected = new Date();
      this.selected.setHours(h24, mins);
      this._commit();
    }

    // Write to the hidden input and fire change so existing listeners work
    _commit() {
      if (!this.selected) return;
      this.input.value = toInputVal(this.selected);
      this._renderTrigger();
      this.input.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // ── Open / close ───────────────────────────────────────────────────────────

    _toggle() { this.pop.hidden ? this._open() : this._close(); }

    _open() {
      this.pop.hidden = false;
      this.trigger.setAttribute('aria-expanded', 'true');
      // Inside a window (a modal clips what sticks out): the popover floats
      // over everything at the trigger's place, below it or above it,
      // whichever has room (22 Dec 2026: it was cut off in Change the time).
      this._floating = Boolean(this.wrap.closest('.mos-modal, .sched-modal, .ref-modal'));
      if (this._floating) {
        this._place();
        window.addEventListener('scroll', this._place, true);
        window.addEventListener('resize', this._place);
      } else {
        // Flip upward if the popover would overflow the viewport
        requestAnimationFrame(() => {
          const r = this.pop.getBoundingClientRect();
          this.pop.classList.toggle('dtp-pop--up', r.bottom > window.innerHeight - 16);
        });
      }
      document.addEventListener('click',   this._handleOutside, true);
      document.addEventListener('keydown', this._handleEsc);
    }

    _close() {
      if (this.pop.hidden) return;
      window.removeEventListener('scroll', this._place, true);
      window.removeEventListener('resize', this._place);
      document.removeEventListener('click',   this._handleOutside, true);
      document.removeEventListener('keydown', this._handleEsc);
      this.pop.classList.add('dtp-pop--out');
      const done = () => {
        this.pop.hidden = true;
        this.pop.classList.remove('dtp-pop--out', 'dtp-pop--up', 'dtp-pop--float');
        this.pop.style.left = this.pop.style.top = this.pop.style.bottom = '';
        this.trigger.setAttribute('aria-expanded', 'false');
      };
      this.pop.addEventListener('animationend', done, { once: true });
      setTimeout(done, 160); // fallback for prefers-reduced-motion
    }
  }

  // ── Init helper ─────────────────────────────────────────────────────────────

  function initDateTimePicker(el) {
    if (!(el instanceof HTMLInputElement) || el.type !== 'datetime-local') return;
    if (el.closest('[data-dtp]')) return;    // already wrapped
    if (el.classList.contains('dtp-src')) return; // the hidden source copy
    new DateTimePicker(el);
  }

  // Auto-initialise inputs added after page load
  new MutationObserver((mutations) => {
    for (const mu of mutations) {
      for (const node of mu.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches && node.matches('input[type="datetime-local"]')) {
          initDateTimePicker(node);
        }
        node.querySelectorAll('input[type="datetime-local"]').forEach(initDateTimePicker);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });

  // Any inputs already in the DOM
  document.querySelectorAll('input[type="datetime-local"]').forEach(initDateTimePicker);

  window.initDateTimePicker = initDateTimePicker;
})();

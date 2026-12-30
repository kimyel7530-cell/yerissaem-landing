/* ==========================================================================
   교육의 美 × 예리쌤 랜딩 — app.js
   - 탭 전환 (#courses / #about / #process / #consult 해시 호환)
   - 유입 채널(source) 자동 판별 + 숨은 필드 자동 주입
   - Netlify Forms 전송은 그대로 두고, 설정이 있으면 텔레그램 중계로 한 번 더 push
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.LANDING_CONFIG || {};
  var PAGE = window.__LANDING_PAGE__ || { source: '', variant: '', path: '' };

  /* ---------- 1-0. UTM 꼬리표 — 페이지 진입 시 읽어 sessionStorage 에 보관 ---------- */
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var UTM_STORE_KEY = 'yr_landing_utm_v1';

  /* 네이버 파워컨텐츠 광고그룹 → 유입 이름 (원고의 짧은 캠페인명도 같이 매핑) */
  var CAMPAIGN_LABELS = {
    group1_planner: '파워컨텐츠-상담·플래너', planner: '파워컨텐츠-상담·플래너', group1: '파워컨텐츠-상담·플래너',
    group2_transfer: '파워컨텐츠-편입·학사', transfer: '파워컨텐츠-편입·학사', group2: '파워컨텐츠-편입·학사',
    group3_sw2: '파워컨텐츠-사복2급', sw2: '파워컨텐츠-사복2급', group3: '파워컨텐츠-사복2급',
    group4_cyber: '파워컨텐츠-사이버대비교', cyber: '파워컨텐츠-사이버대비교', group4: '파워컨텐츠-사이버대비교'
  };

  function readStoredUtm() {
    try {
      var raw = window.sessionStorage.getItem(UTM_STORE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : null;
    } catch (e) { return null; }
  }

  function captureUtm() {
    var q = query();
    var fromUrl = null;
    if (q) {
      UTM_KEYS.forEach(function (k) {
        var v = q.get(k);
        if (v) { fromUrl = fromUrl || {}; fromUrl[k] = String(v).trim().slice(0, 120); }
      });
    }
    if (fromUrl) {
      /* 페이지 진입 시 URL에 UTM 이 있으면 새로 저장 (같은 탭에서 다른 광고 링크로 다시 들어오면 갱신) */
      var rec = { ts: Date.now(), path: window.location.pathname, referrer: document.referrer || '' };
      UTM_KEYS.forEach(function (k) { rec[k] = fromUrl[k] || ''; });
      try { window.sessionStorage.setItem(UTM_STORE_KEY, JSON.stringify(rec)); } catch (e) { }
      return rec;
    }
    return readStoredUtm();
  }

  var UTM = captureUtm();

  function hasUtm(u) {
    return !!(u && UTM_KEYS.some(function (k) { return !!u[k]; }));
  }

  /* ---------- 1. 유입 채널 ---------- */
  var CHANNELS = {
    blog: { label: '블로그', short: '블로그' },
    yerissaem_insta: { label: '인스타그램 @yerissaem', short: '인스타' },
    yerissaem_threads: { label: '쓰레드 @yerissaem', short: '쓰레드' }
  };
  var SOURCE_ALIASES = {
    blog: 'blog', naver: 'blog', naverblog: 'blog',
    insta: 'yerissaem_insta', instagram: 'yerissaem_insta', ig: 'yerissaem_insta',
    yerissaem_insta: 'yerissaem_insta', yerisseam_insta: 'yerissaem_insta',
    threads: 'yerissaem_threads', thread: 'yerissaem_threads', th: 'yerissaem_threads',
    yerissaem_threads: 'yerissaem_threads'
  };

  function normalizeSource(raw) {
    if (!raw) return '';
    var key = String(raw).trim().toLowerCase().replace(/^@/, '');
    return SOURCE_ALIASES[key] || '';
  }

  function cleanUtmSource(raw) {
    return String(raw || '').trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_\-]/g, '').slice(0, 40);
  }

  function query() {
    try { return new URLSearchParams(window.location.search); } catch (e) { return null; }
  }

  function currentSource() {
    var q = query();
    if (q) {
      var fromQuery = normalizeSource(q.get('src'));
      if (fromQuery) return fromQuery;
    }
    /* UTM 이 있으면 utm_source 를 우선 기록 (예: naver_powercontent). 인스타·쓰레드·블로그면 기존 채널로 통일 */
    if (hasUtm(UTM) && UTM.utm_source) {
      var knownSrc = normalizeSource(UTM.utm_source);
      if (knownSrc) return knownSrc;
      var rawSrc = cleanUtmSource(UTM.utm_source);
      if (rawSrc) return rawSrc;
    }
    if (PAGE.source && CHANNELS[PAGE.source]) return PAGE.source;
    var ref = document.referrer || '';
    if (/instagram\.com/i.test(ref)) return 'yerissaem_insta';
    if (/threads\.(net|com)/i.test(ref)) return 'yerissaem_threads';
    return 'blog';
  }

  function resolveInflowLabel() {
    if (hasUtm(UTM)) {
      var camp = String(UTM.utm_campaign || '').trim().toLowerCase();
      if (camp && CAMPAIGN_LABELS[camp]) return CAMPAIGN_LABELS[camp];
      var known = normalizeSource(UTM.utm_source);
      if (known && CHANNELS[known]) return CHANNELS[known].label;
      var raw = cleanUtmSource(UTM.utm_source);
      if (camp) return (raw ? raw + '-' : '') + camp;
      if (raw) return raw;
    }
    var ch = CHANNELS[SOURCE] || CHANNELS.blog;
    return ch.label;
  }

  var SOURCE = currentSource();
  var INFLOW_LABEL = resolveInflowLabel();
  document.body.setAttribute('data-source', SOURCE);

  function applyChannelLabels() {
    var ch = CHANNELS[SOURCE];
    var label = INFLOW_LABEL || (ch ? ch.label : SOURCE);
    var short = ch ? ch.short : label;
    document.querySelectorAll('[data-channel-label]').forEach(function (el) { el.textContent = label; });
    document.querySelectorAll('[data-channel-short]').forEach(function (el) { el.textContent = short; });
    document.querySelectorAll('[data-source-badge]').forEach(function (el) { el.setAttribute('data-src', SOURCE); });
  }

  /* ---------- 2. 탭 ---------- */
  var TAB_IDS = ['courses', 'about', 'process', 'consult'];
  var HASH_TABS = {
    courses: 'courses', programs: 'courses', top: 'courses', home: 'courses',
    about: 'about', profile: 'about', teacher: 'about',
    process: 'process', how: 'process', reviews: 'process', steps: 'process',
    consult: 'consult', contact: 'consult', apply: 'consult', form: 'consult'
  };
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[role="tabpanel"]'));
  var tabbar = document.getElementById('tabbar');

  function activate(id, opts) {
    opts = opts || {};
    if (TAB_IDS.indexOf(id) < 0) id = 'courses';
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-tab') === id;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) {
      var on = p.getAttribute('data-panel') === id;
      if (on) { p.removeAttribute('hidden'); } else { p.setAttribute('hidden', ''); }
    });
    document.body.setAttribute('data-tab', id);
    document.body.setAttribute('data-source', SOURCE);
    if (opts.updateHash !== false) {
      try { history.replaceState(null, '', '#' + id); } catch (e) { }
    }
    if (opts.scroll) {
      var top = 0;
      window.scrollTo(0, top);
    }
  }

  function tabFromHash() {
    var h = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    return HASH_TABS[h] || '';
  }

  function tabFromQuery() {
    var q = query();
    if (!q) return '';
    var t = (q.get('tab') || '').toLowerCase();
    return TAB_IDS.indexOf(t) >= 0 ? t : '';
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () {
      activate(t.getAttribute('data-tab'), { scroll: true, updateHash: true });
    });
    t.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k !== 'ArrowRight' && k !== 'ArrowLeft' && k !== 'Home' && k !== 'End') return;
      e.preventDefault();
      var next = i;
      if (k === 'ArrowRight') next = (i + 1) % tabs.length;
      if (k === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      if (k === 'Home') next = 0;
      if (k === 'End') next = tabs.length - 1;
      tabs[next].focus();
      activate(tabs[next].getAttribute('data-tab'), { scroll: true, updateHash: true });
    });
  });

  window.addEventListener('hashchange', function () {
    var id = tabFromHash();
    if (id) activate(id, { scroll: true, updateHash: false });
  });

  /* ---------- 3. 목표 칩 ---------- */
  var goalValue = document.getElementById('goal-value');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip[data-goal]'));

  function pickGoal(raw) {
    if (!raw) return false;
    var val = String(raw).trim();
    var hit = chips.filter(function (c) { return c.getAttribute('data-goal') === val; })[0];
    if (!hit) {
      // "?goal=편입" 처럼 짧게 들어와도 비슷한 칩을 찾아 선택
      var keys = [
        ['편입', '편입·대졸자전형'], ['대졸', '편입·대졸자전형'], ['대학원', '편입·대졸자전형'],
        ['학사', '학사·전문학사'], ['전문', '학사·전문학사'], ['학위', '학사·전문학사'],
        ['사회', '사회복지사 2급'], ['보육', '보육교사 2급'], ['기사', '기사·산업기사 응시자격']
      ];
      for (var i = 0; i < keys.length; i++) {
        if (val.indexOf(keys[i][0]) >= 0) {
          hit = chips.filter(function (c) { return c.getAttribute('data-goal') === keys[i][1]; })[0];
          break;
        }
      }
    }
    if (!hit) return false;
    var g = hit.getAttribute('data-goal');
    chips.forEach(function (c) { c.classList.toggle('is-on', c === hit); c.setAttribute('aria-pressed', c === hit ? 'true' : 'false'); });
    if (goalValue) goalValue.value = g;
    return true;
  }

  chips.forEach(function (c) {
    c.setAttribute('aria-pressed', c.classList.contains('is-on') ? 'true' : 'false');
    c.addEventListener('click', function () { pickGoal(c.getAttribute('data-goal')); });
  });

  /* 목표를 고르고 상담 탭으로 이동하는 버튼 / 과정 카드 */
  document.querySelectorAll('[data-goto]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      var goal = el.getAttribute('data-goal');
      if (goal) pickGoal(goal);
      var target = el.getAttribute('data-goto');
      if (target === 'consult') {
        activate('consult', { scroll: true, updateHash: true });
        var nameInput = document.querySelector('#consult-form input[name="name"]');
        if (nameInput && goal) { try { nameInput.focus({ preventScroll: true }); } catch (err) { } }
      } else if (TAB_IDS.indexOf(target) >= 0) {
        activate(target, { scroll: true, updateHash: true });
      } else if (el.tagName === 'A' && el.getAttribute('href')) {
        return; // 일반 링크는 그대로 이동
      }
      e.preventDefault();
    });
  });

  /* ---------- 4. 숨은 필드 자동 주입 ---------- */
  function setField(form, name, value) {
    var el = form.querySelector('[name="' + name + '"]');
    if (el) el.value = value == null ? '' : String(value);
  }

  function fillHidden(form) {
    var has = hasUtm(UTM);
    setField(form, 'source', SOURCE);
    setField(form, 'landing_variant', PAGE.variant || SOURCE);
    setField(form, 'referrer', document.referrer || 'direct');
    setField(form, 'utm_source', UTM ? (UTM.utm_source || '') : '');
    setField(form, 'utm_medium', UTM ? (UTM.utm_medium || '') : '');
    setField(form, 'utm_campaign', UTM ? (UTM.utm_campaign || '') : '');
    setField(form, 'utm_content', UTM ? (UTM.utm_content || '') : '');
    setField(form, 'utm_term', UTM ? (UTM.utm_term || '') : '');
    /* 유입 경로 이름 — UTM 이 있을 때만 채움 (없으면 기존 채널 이름 그대로) */
    setField(form, 'source_label', has ? INFLOW_LABEL : '');
    if (has) {
      var subj = form.querySelector('[name="subject"]');
      if (subj) subj.value = '[유입: ' + INFLOW_LABEL + '] [교육의 美] 새 상담 신청';
    }
    setField(form, 'page_url', window.location.href);
    setField(form, 'submitted_at', new Date().toISOString());
  }

  /* ---------- 5. 텔레그램 중계로 동시 push ---------- */
  function cfgNow() { return window.LANDING_CONFIG || CFG || {}; }

  function webhookUrl() {
    return String(cfgNow().notifyWebhookUrl || '').trim();
  }

  function collectPayload(form) {
    var data = {};
    new FormData(form).forEach(function (value, key) {
      if (key === 'bot-field' || key === 'form-name') return;
      data[key] = typeof value === 'string' ? value : String(value);
    });
    var ch = CHANNELS[SOURCE];
    data.source_label = INFLOW_LABEL || (ch ? ch.label : '블로그');
    data.site = cfgNow().siteName || '교육의 美 랜딩';
    if (cfgNow().notifySecret) data.secret = cfgNow().notifySecret;
    return data;
  }

  /* Netlify 등: 기존 폼 전송과 "동시에" 중계로 한 번 더 push (실패해도 폼 전송엔 영향 없음) */
  function pushTelegram(form) {
    var url = webhookUrl();
    if (!url) return false; // 설정 전에는 아무 것도 보내지 않음
    var body = JSON.stringify(collectPayload(form));
    try {
      if (typeof fetch === 'function') {
        // keepalive: 폼이 /thanks 로 넘어간 뒤에도 요청이 살아남음 / no-cors + text/plain: 사전요청(preflight) 없이 GAS·Worker 모두에서 읽힘
        fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: body
        }).catch(function () { });
      } else if (navigator.sendBeacon) {
        navigator.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=utf-8' }));
      }
      return true;
    } catch (e) {
      try {
        if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=utf-8' }));
      } catch (e2) { }
      return false;
    }
  }

  /* GitHub Pages 에서 중계(GAS)로 접수할 때: 전송이 끝나거나 최대 1.2초 뒤 done() → thanks/ 로 이동.
     keepalive:true 라서 이동한 뒤에도 요청은 살아남는다. */
  function sendViaWebhook(form, done) {
    var url = webhookUrl();
    var body = JSON.stringify(collectPayload(form));
    var finished = false;
    var timer = null;
    function finish() {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      try { done(); } catch (e) { }
    }
    if (!url) { finish(); return; }
    try {
      if (typeof fetch === 'function') {
        timer = setTimeout(finish, 1200);
        fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: body
        }).then(finish, finish);
        return;
      }
      if (navigator.sendBeacon) {
        navigator.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=utf-8' }));
      }
    } catch (e) { }
    finish();
  }

  function track(eventName, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', eventName, params || {}); } catch (e) { }
  }

  /* GitHub Pages(미리보기)처럼 폼 POST 를 저장할 백엔드가 없는 곳에서는 기본 전송을 막고 안내를 띄운다.
     (GitHub Pages 는 POST 에 405 를 돌려줘서 보낸 내용이 사라지기 때문 — Netlify 등에서는 아래가 켜지지 않는다) */
  var IS_STATIC_PREVIEW = /\.github\.io$/i.test(window.location.hostname);

  function showPreviewNotice(form) {
    var note = form.querySelector('.gh-preview-note');
    if (!note) {
      note = document.createElement('p');
      note.className = 'gh-preview-note';
      note.setAttribute('role', 'alert');
      note.innerHTML = '지금 보시는 주소는 <b>미리보기용(GitHub Pages)</b>이라 상담 신청이 자동 접수되지 않아요.<br>위의 <b>카카오톡 상담</b>이나 전화 010-2327-1094로 남겨 주시면 바로 확인할게요.';
      var btn = form.querySelector('button[type="submit"]');
      if (btn && btn.parentNode === form) form.insertBefore(note, btn.nextSibling);
      else form.appendChild(note);
    }
    note.classList.add('is-on');
  }

  document.querySelectorAll('form[data-netlify]').forEach(function (form) {
    fillHidden(form); // 처음부터 채워 두고
    form.addEventListener('submit', function (e) {
      // 전송 중 중복 클릭 방지 — 이미 보내는 중이면 두 번째 제출은 무시
      if (form.getAttribute('data-submitting') === '1') { e.preventDefault(); return; }
      fillHidden(form);            // 제출 직전 시각으로 다시 갱신
      track('generate_lead', { source: SOURCE, form_name: form.getAttribute('name') || '', utm_campaign: UTM ? (UTM.utm_campaign || '') : '' });
      var btn = form.querySelector('button[type="submit"]');

      if (IS_STATIC_PREVIEW) {     // GitHub Pages — Netlify Forms 백엔드가 없음
        e.preventDefault();
        if (webhookUrl()) {
          // 중계(GAS) 주소가 설정돼 있으면 GitHub Pages 에서도 막지 않고 중계로 접수한 뒤 thanks/ 로 이동
          form.setAttribute('data-submitting', '1');
          if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = '접수 중…'; }
          var action = form.getAttribute('action') || '../thanks/';
          sendViaWebhook(form, function () { window.location.href = action; });
          return;
        }
        // 설정 전에는 저장될 곳이 없으니 405 대신 안내
        showPreviewNotice(form);
        try { form.querySelector('.gh-preview-note').scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { }
        return;
      }

      // Netlify 등: 기존 Netlify Forms 전송은 그대로 두고, 설정이 있으면 텔레그램 중계로 한 번 더 push
      pushTelegram(form);
      form.setAttribute('data-submitting', '1');
      if (btn) {
        setTimeout(function () { btn.disabled = true; btn.textContent = '접수 중…'; }, 30);
      }
    });
  });

  /* 연락 클릭 기록 (gtag가 있을 때만) */
  document.querySelectorAll('a[href^="tel:"], a[href*="pf.kakao.com"]').forEach(function (a) {
    a.addEventListener('click', function () {
      var method = a.getAttribute('href').indexOf('tel:') === 0 ? 'tel' : 'kakao';
      track('contact_click', { method: method, source: SOURCE });
    });
  });

  /* ---------- 6. 시작 ---------- */
  applyChannelLabels();
  fillHiddenAll();
  var q0 = query();
  if (q0 && q0.get('goal')) pickGoal(q0.get('goal'));
  var initial = tabFromHash() || tabFromQuery() || 'courses';
  activate(initial, { scroll: false, updateHash: false });

  function fillHiddenAll() {
    document.querySelectorAll('form[data-netlify]').forEach(fillHidden);
  }
})();

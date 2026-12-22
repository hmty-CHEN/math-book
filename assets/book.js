(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var root = document.documentElement, body = document.body;
  var here = location.pathname.split('/').pop() || 'index.html';
  try { here = decodeURIComponent(here); } catch (e) {}

  /* ---------- 引用跳转与返回 ----------
     点引用时把出发点压栈；返回按钮弹栈并回到原引用处。
     栈存 sessionStorage；个别浏览器对本地文件逐页隔离存储，所以 file:// 下另把栈放进网址参数 b。 */
  // 旧链接 chNN.html#标签：内容现在按节分页，转到所在的节
  (function () {
    var h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) {}
    if (!h || document.getElementById(h)) return;
    var m = /^ch\d\d\.html$/.test(here) && /^s(\d+)$/.exec(h), to = window.MT_MOVED && MT_MOVED[h];
    if (m) location.replace(here.replace('.html', '-' + m[1] + '.html')); else if (to) location.replace(to + location.search + location.hash);
  })();
  var KEY = 'mt-back';
  function load() { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(s) { try { sessionStorage.setItem(KEY, JSON.stringify(s.slice(-40))); } catch (e) {} }
  var stack = load();
  var qs = new URLSearchParams(location.search);
  if (qs.has('b')) {
    if (!stack.length) try { stack = JSON.parse(qs.get('b')) || []; save(stack); } catch (e) {}
    try { history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) {}
  }
  function setDepth(n) { try { history.replaceState(Object.assign({}, history.state, { d: n }), ''); } catch (e) {} }
  function syncDepth() { // 用浏览器自带后退键回来时，按历史记录里的深度截断
    stack = load(); var s = history.state;
    if (s && typeof s.d === 'number') { if (stack.length > s.d) { stack.length = s.d; save(stack); } } else setDepth(stack.length);
    show();
  }
  function where(a) {
    var h = a.closest('.proof,.env'), s = a.closest('section');
    var n = h && h.dataset.n;
    if (n === '注记' || !n) n = (s ? s.dataset.n : document.title.split('｜')[0]) + (n ? ' 注记' : '');
    return n;
  }
  function el(hash) { var id = hash.replace(/^#/, ''); try { id = decodeURIComponent(id); } catch (e) {} return id ? document.getElementById(id) : null; }
  function reveal(t) { for (var p = t; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; }
  function flash(t) { t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); setTimeout(function () { t.classList.remove('flash'); }, 2500); }
  function go(t, center) {
    reveal(t); hidePop();
    t.scrollIntoView({ block: center ? 'center' : 'start', behavior: 'auto' }); flash(t);
  }
  function show() {
    var b = $('#back'), old = $('.here-back'); if (old) old.remove();
    root.classList.toggle('jumped', !!stack.length && !body.classList.contains('index'));
    if (!stack.length || body.classList.contains('index')) { b.hidden = true; return; }
    var e = stack[stack.length - 1];
    $('#back-go').textContent = '↩ 返回 ' + e.t + (stack.length > 1 ? '（还有 ' + (stack.length - 1) + ' 层）' : '');
    b.hidden = false;
    var t = el(location.hash), h = t && t.classList.contains('env') && $('.env-h', t);
    if (h) { var k = document.createElement('button'); k.className = 'here-back'; k.textContent = '↩ 返回引用处'; k.onclick = back; h.appendChild(k); }
  }
  function push(a) {
    if (!a.id) a.id = 'x' + Math.random().toString(36).slice(2, 8);
    setDepth(stack.length);
    stack.push({ u: here, r: a.id, y: Math.round(scrollY), t: where(a) }); save(stack);
  }
  function back() {
    var e = stack.pop(); if (!e) return; save(stack);
    if (e.u === here) {
      history.pushState({ d: stack.length }, '', location.pathname + '#' + e.r);
      var t = document.getElementById(e.r); if (t) go(t, true); else scrollTo(0, e.y);
      show();
    } else {
      var base = (here === 'index.html' ? body.dataset.base : '') || '';
      if (e.u === 'index.html') base = body.dataset.assets + '../';
      location.href = base + e.u + arg() + '#' + e.r;
    }
  }
  function arg() { return location.protocol === 'file:' && stack.length ? '?b=' + encodeURIComponent(JSON.stringify(stack.slice(-8))) : ''; }
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a.ref'); if (!a) return;
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return;
    var origin = a;
    if (a.closest('#pop')) origin = popFrom || a;
    ev.preventDefault();
    var href = a.getAttribute('href'), i = href.indexOf('#'), page = i < 0 ? href : href.slice(0, i), hash = i < 0 ? '' : href.slice(i);
    push(origin);
    if (!page || page === here) {
      history.pushState({ d: stack.length }, '', location.pathname + hash);
      var t = el(hash); if (t) go(t, t.classList.contains('ref')); show();
    } else location.href = page + arg() + hash;
  });
  $('#back-go').onclick = back;
  $('#back-x').onclick = function () { stack = []; save(stack); setDepth(0); show(); };
  addEventListener('popstate', function () { syncDepth(); var t = el(location.hash); if (t) go(t, t.classList.contains('ref')); });
  addEventListener('pageshow', function (e) { if (e.persisted) syncDepth(); });
  addEventListener('load', function () { var t = el(location.hash); if (t && t.id !== 'top') go(t, t.classList.contains('ref')); });
  addEventListener('keydown', function (e) {
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'b' || e.key === 'B') back();
    else if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
    else if (e.key === 'Escape') { hidePop(); body.classList.remove('nav'); setOpen(false); }
  });

  /* ---------- 悬停预览 ---------- */
  var pop = $('#pop'), popFrom = null, tIn, tOut;
  function hidePop() { pop.hidden = true; popFrom = null; clearTimeout(tIn); }
  function content(a) {
    var href = a.getAttribute('href'), i = href.indexOf('#'); if (i < 0) return null; var id = decodeURIComponent(href.slice(i + 1));
    var tp = document.querySelector('template[data-l="' + id + '"]'); if (tp) return tp.content.cloneNode(true);
    if (i > 0) return null;
    var t = document.getElementById(id); if (!t || !(t.classList.contains('env') || t.classList.contains('eq') || t.tagName === 'FIGURE')) return null;
    t = t.cloneNode(true); t.removeAttribute('id'); t.classList.remove('flash');
    t.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); });
    t.querySelectorAll('.used,.here-back').forEach(function (x) { x.remove(); });
    return t;
  }
  if (matchMedia('(hover:hover)').matches) {
    document.addEventListener('mouseover', function (ev) {
      if (ev.target.closest('#pop')) { clearTimeout(tOut); return; }
      var a = ev.target.closest('a.ref'); if (!a || a.closest('#pop')) return;
      clearTimeout(tOut); clearTimeout(tIn);
      tIn = setTimeout(function () {
        var c = content(a); if (!c) return;
        pop.textContent = ''; pop.appendChild(c); pop.hidden = false; popFrom = a;
        var r = a.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
        var x = Math.max(10, Math.min(r.left, innerWidth - w - 14));
        var y = r.bottom + 8 + h < innerHeight ? r.bottom + 8 : Math.max(58, r.top - h - 8);
        pop.style.left = x + scrollX + 'px'; pop.style.top = y + scrollY + 'px';
      }, 280);
    });
    document.addEventListener('mouseout', function (ev) {
      if (!ev.target.closest('a.ref,#pop')) return;
      clearTimeout(tIn); clearTimeout(tOut); tOut = setTimeout(hidePop, 260);
    });
  }

  /* ---------- 双击公式复制 LaTeX ---------- */
  document.addEventListener('dblclick', function (ev) {
    var k = ev.target.closest && ev.target.closest('.katex[data-t]'); if (!k || !navigator.clipboard) return;
    navigator.clipboard.writeText(k.dataset.t).then(function () { k.classList.add('copied'); setTimeout(function () { k.classList.remove('copied'); }, 700); });
  });

  /* ---------- 检索 ---------- */
  var q = $('#q'), hits = $('#hits'), sel = -1, loading = false;
  function need(cb) {
    if (window.MT_IDX) return cb(); if (loading) return; loading = true;
    var s = document.createElement('script'); s.src = body.dataset.assets + 'search.js'; s.onload = cb; document.head.appendChild(s);
  }
  function search() {
    var v = q.value.trim().toLowerCase(); if (!v) { hits.hidden = true; return; }
    need(function () {
      v = q.value.trim().toLowerCase(); var ws = v.split(/\s+/), r = [];
      for (var i = 0; i < MT_IDX.length; i++) {
        var x = MT_IDX[i], s = (x[0] + ' ' + x[1]).toLowerCase();
        if (ws.every(function (w) { return s.indexOf(w) >= 0; })) r.push([x[1].toLowerCase().indexOf(v) === 0 ? 0 : (x[1] ? 1 : 2), x]);
        if (r.length > 400) break;
      }
      r.sort(function (a, b) { return a[0] - b[0]; });
      hits.innerHTML = ''; sel = -1;
      r.slice(0, 40).forEach(function (e) {
        var a = document.createElement('a'), n = document.createElement('small'); a.href = body.dataset.base + e[1][2]; n.textContent = e[1][0];
        a.appendChild(n); a.appendChild(document.createTextNode(e[1][1])); hits.appendChild(a);
      });
      if (!r.length) hits.textContent = '没有匹配的条目';
      hits.hidden = false;
    });
  }
  q.addEventListener('input', search);
  q.addEventListener('focus', function () {
    // 索引加载期间可能已输入关键词，加载完成后按当前输入搜索。
    need(function () { if (document.activeElement === q) search(); });
  });
  q.addEventListener('keydown', function (e) {
    var a = hits.querySelectorAll('a');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!a.length) return; if (a[sel]) a[sel].classList.remove('on'); sel = (sel + (e.key === 'ArrowDown' ? 1 : a.length - 1) + (sel < 0 && e.key === 'ArrowUp' ? 1 : 0)) % a.length; a[sel].classList.add('on'); a[sel].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter' && a.length) { location.href = a[Math.max(sel, 0)].href; hits.hidden = true; q.blur(); }
    else if (e.key === 'Escape') { hits.hidden = true; q.blur(); }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.find')) hits.hidden = true; if (e.target.closest('#side a')) body.classList.remove('nav'); else if (!e.target.closest('#side,#menu')) body.classList.remove('nav'); });

  /* ---------- 阅读设置 ---------- */
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function put(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} }
  var wide = matchMedia('(min-width:1181px)');
  $('#menu').onclick = function () {
    if (wide.matches) put('mt-side', root.classList.toggle('noside') ? '0' : ''); else body.classList.toggle('nav');
  };
  var set = $('#set'), aa = $('#aa');
  function setOpen(v) { set.hidden = !v; aa.setAttribute('aria-expanded', v); }
  aa.onclick = function () { setOpen(set.hidden); };
  document.addEventListener('click', function (e) { if (!set.hidden && !e.target.closest('#set,#aa')) setOpen(false); });
  function size() { return Math.round(parseFloat(getComputedStyle(root).getPropertyValue('--fs'))); }
  function fs(d) { var r = scrollY / Math.max(1, root.scrollHeight), v = Math.min(28, Math.max(15, size() + d)); root.style.setProperty('--fs', v + 'px'); put('mt-fs', String(v)); $('#fsv').textContent = v; fit(); scrollTo(0, r * root.scrollHeight); }
  $('#fsv').textContent = size();
  document.getElementById('fs-').onclick = function () { fs(-1); }; document.getElementById('fs+').onclick = function () { fs(1); };
  function choice(id, key, cb) {
    var bs = document.querySelectorAll('#' + id + ' button');
    function paint() { bs.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === get(key)); }); }
    bs.forEach(function (b) { b.onclick = function () { put(key, b.dataset.v); paint(); if (cb) cb(b.dataset.v); }; }); paint();
  }
  choice('theme', 'mt-theme', function (v) { if (v) root.dataset.theme = v; else delete root.dataset.theme; });
  choice('pull', 'mt-pull');

  /* ---------- 目录高亮、进度与阅读位置 ---------- */
  var heads = [].slice.call(document.querySelectorAll('main h3[id]')), links = {}, on = null, tick = false, H = 1;
  document.querySelectorAll('.nh a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  var name = document.title.split('｜')[0], isPage = /^ch\d\d/.test(here);
  function mark() {
    tick = false; H = Math.max(1, root.scrollHeight - innerHeight);
    root.style.setProperty('--read', H > 40 ? Math.min(1, scrollY / H).toFixed(4) : 0);
    var c = null; for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top < innerHeight * 0.35) c = heads[i]; else break; }
    if (c !== on) { if (on && links[on.id]) links[on.id].classList.remove('on'); on = c; if (c && links[c.id]) links[c.id].classList.add('on'); }
    if (isPage) put('mt-last', JSON.stringify({ u: here, r: Math.round(scrollY / H * 1000), t: name }));
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(mark); } }, { passive: true });
  addEventListener('resize', mark);
  // 窄屏上，不能断行的长行内公式改为自身横向滚动
  function fit() {
    // 解答、列表和带边框的定理都可能比视口窄。只处理无法在运算符处断行的部分。
    var ks = document.querySelectorAll('main .katex:not(.katex-display *,svg *,.tw *)');
    var changes = [];
    ks.forEach(function (k) {
      var block = k.closest('p,li,figcaption,h1,h2,h3,.env-h,.box-h,.proof,.sol');
      // 证明起首的段落与“证明”同行，实际栏宽由外层容器决定。
      if (block && block.matches('.pf-h + p')) block = block.parentElement;
      if (!block || !block.clientWidth) return;
      var width = block.clientWidth;
      var wide = Array.prototype.some.call(k.querySelectorAll(':scope > .katex-html > .base'), function (b) {
        return b.offsetWidth > width;
      });
      if (wide !== k.classList.contains('long')) changes.push(k);
    });
    changes.forEach(function (k) { k.classList.toggle('long'); });
  }
  addEventListener('load', fit);
  addEventListener('resize', fit);
  if (document.fonts) document.fonts.addEventListener('loadingdone', fit);
  document.addEventListener('toggle', function (e) {
    if (e.target.open && e.target.closest('main')) fit();
  }, true);
  var cur = $('.ns .on') || $('.nc.on'); if (cur) { var sd = $('#side'); sd.scrollTop = cur.getBoundingClientRect().top - sd.getBoundingClientRect().top - sd.clientHeight * 0.3; }
  var rs = $('#resume'); if (rs) try { var L = JSON.parse(get('mt-last')); if (L && L.u) { var ra = document.createElement('a'); ra.href = 'book/' + L.u + (L.r ? '#@' + L.r : L.h ? '#' + L.h : ''); ra.textContent = '继续阅读：' + L.t; rs.appendChild(ra); rs.hidden = false; } } catch (e) {}
  // #@n 表示停在全页千分之 n 处，由“继续阅读”和向前翻页使用
  var at = /^#@(\d+)$/.exec(location.hash);
  if (at) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    var place = function () { scrollTo(0, +at[1] / 1000 * (root.scrollHeight - innerHeight)); };
    place(); addEventListener('load', function () { place(); history.scrollRestoration = 'auto'; try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} });
  }
  mark();

  /* ---------- 翻页 ----------
     页内照常滚动。到页尾后停一下再继续下滑，累计够一段距离才翻页；惯性滚动不计入。页首向上同理。 */
  var next = $('.pager a.next'), prev = $('.pager a.prev'), NEED = 360, acc = 0, dir = 0, armed = false, last = 0, timer, gone = false;
  function turn(d) {
    var a = d > 0 ? next : prev; if (!a || gone) return; gone = true;
    try { sessionStorage.setItem('mt-turn', Date.now()); } catch (e) {}
    location.href = a.getAttribute('href') + (d < 0 ? '#@1000' : '');
    setTimeout(function () { gone = false; reset(); }, 1500);
  }
  function paint() { var p = Math.min(1, acc / NEED); root.style.setProperty(dir > 0 ? '--p' : '--u', p); if (next) $('small', next).textContent = dir > 0 && p > 0 ? '继续下滑翻页' : '下一页'; }
  function reset() { if (acc) { root.classList.add('snap'); setTimeout(function () { root.classList.remove('snap'); }, 260); } acc = 0; armed = false; if (dir) paint(); dir = 0; }
  function edge(d) { return d > 0 ? next && scrollY + innerHeight >= root.scrollHeight - 2 : prev && scrollY <= 0; }
  function feed(d, amount, wait) {
    if (d !== dir) { acc = 0; if (dir) paint(); dir = d; }
    acc += amount; paint(); clearTimeout(timer);
    if (acc >= NEED) turn(d); else timer = setTimeout(reset, wait || 700);
  }
  function off() { return get('mt-pull') === '0' || gone || root.classList.contains('hold'); }
  addEventListener('wheel', function (e) {
    var now = e.timeStamp, gap = now - last; last = now;
    if (off() || e.ctrlKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.target.closest('#side,#hits,#set,#pop')) return;
    var d = e.deltaY > 0 ? 1 : -1;
    if (!edge(d)) { reset(); return; }
    if (!armed) { if (gap < 160) return; armed = true; }
    feed(d, Math.min(120, Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : 1)));
  }, { passive: true });
  // 刚翻过来时，页首脚本已加上 hold 锁住滚动；余下的惯性停了再放开，免得新页自己滑走
  (function () {
    try { sessionStorage.removeItem('mt-turn'); } catch (e) {}
    if (!root.classList.contains('hold')) return;
    var t = setTimeout(free, 250), cap = setTimeout(free, 1200);
    function free() { clearTimeout(t); clearTimeout(cap); removeEventListener('wheel', more); root.classList.remove('hold'); reset(); }
    function more() { clearTimeout(t); t = setTimeout(free, 160); }
    addEventListener('wheel', more, { passive: true });
  })();
  var y0 = null;
  addEventListener('touchstart', function (e) { y0 = !off() && e.touches.length === 1 && edge(1) ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', function (e) { if (y0 === null) return; var dy = y0 - e.touches[0].clientY; if (dy <= 0) { reset(); return; } dir = 1; acc = Math.min(NEED, dy * 3); paint(); }, { passive: true });
  addEventListener('touchend', function () { if (y0 === null) return; y0 = null; if (dir > 0 && acc >= NEED) turn(1); else reset(); });
  addEventListener('keydown', function (e) {
    if (e.target.closest('input,textarea,summary,button,a') || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1);
    else if ((e.key === ' ' || e.key === 'PageDown' || e.key === 'ArrowDown') && !off() && !e.repeat && edge(1)) feed(1, NEED / 2 + 1, 1200);
  });

  syncDepth();
})();

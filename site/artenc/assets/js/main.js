(function () {
  var body = document.body;
  var header = document.querySelector('.site-header');

  // 맨 위에서는 사진 위 투명 헤더, 내리면 흰 헤더
  function onScroll() {
    if (header) header.classList.toggle('is-solid', window.scrollY > 40);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // 휴대폰 메뉴
  var burger = document.querySelector('.burger');
  var gnb = document.getElementById('gnb');
  function closeNav() {
    body.classList.remove('nav-open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
  }
  if (burger && gnb) {
    burger.addEventListener('click', function () {
      var open = body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    gnb.addEventListener('click', function (e) { if (e.target.closest('a')) closeNav(); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1024) closeNav(); });
  }

  // 실적 거르기(연도·분야)
  var bar = document.querySelector('.filters');
  if (bar) {
    var key = bar.getAttribute('data-key') || 'year';
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]');
      if (!b) return;
      var v = b.getAttribute('data-filter');
      bar.querySelectorAll('button').forEach(function (x) { x.classList.toggle('is-active', x === b); });
      document.querySelectorAll('.prow').forEach(function (r) {
        r.hidden = !(v === 'all' || r.getAttribute('data-' + key) === v);
      });
    });
  }

  // SUIT 에는 긴 줄표(–)가 없어 다른 글꼴이 섞인다 → PC 에서만 SUIT 의 짧은 줄(-)로 바꿔 보인다
  (function () {
    var pc = window.matchMedia('(min-width: 1025px)'), nodes = [], w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.nodeValue.indexOf('\u2013') > -1) nodes.push([w.currentNode, w.currentNode.nodeValue]);
    function swap() {
      nodes.forEach(function (n) { n[0].nodeValue = pc.matches ? n[1].replace(/\u2013/g, '-') : n[1]; });
    }
    swap();
    if (pc.addEventListener) pc.addEventListener('change', swap);
  })();

  // 숫자 카운트업 — PC(1025px 이상)에서만, 화면에 들어올 때 한 번
  // 대상은 .hero-facts / .figures 의 큰 숫자. 연도 범위·글자(RC)와 1처럼 셀 것이 없는 값은 그대로 둔다
  (function () {
    var DURATION = 1800;
    // 윈도우 «애니메이션 효과»를 꺼 둔 PC 에서도 보이게 한다(자리는 그대로, 글자만 바뀌는 효과라 어지럽지 않다)
    if (!window.matchMedia('(min-width: 1025px)').matches || !('IntersectionObserver' in window)) return;

    var items = [];
    document.querySelectorAll('.hero-facts strong, .figures strong').forEach(function (el) {
      var node = el.firstChild;
      var m = node && node.nodeType === 3 && node.nodeValue.trim().match(/^([^\d]*)(\d[\d,]*(?:\.\d+)?)([%+]?)$/);
      if (!m) return;
      var end = parseFloat(m[2].replace(/,/g, ''));
      if (!(end > 1)) return;
      var box = document.createElement('data');
      box.value = String(end);
      el.replaceChild(box, node);
      items.push({
        el: el, box: box, end: end, text: m[1] + m[2] + m[3], pre: m[1], post: m[3],
        dec: (m[2].split('.')[1] || '').length, comma: m[2].indexOf(',') > -1, done: false
      });
      reserve(items[items.length - 1]);
    });
    if (!items.length) return;

    function format(it, v) {
      var k = Math.pow(10, it.dec);
      var s = (Math.floor(v * k + 1e-6) / k).toFixed(it.dec);
      if (it.comma) {
        var n = s.split('.');
        n[0] = n[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        s = n.join('.');
      }
      return it.pre + s + it.post;
    }
    // 같은 속도로 올라가다가 마지막 4분의 1에서만 천천히 멈춘다
    function ease(t) {
      var a = 0.75, v = 1 / (a + (1 - a) / 2);
      if (t <= a) return v * t;
      var u = t - a;
      return v * a + v * (u - u * u / (2 * (1 - a)));
    }
    // 최종 숫자 폭을 미리 잡아 단위(곳·개동+)가 밀리지 않게 한다
    function reserve(it) {
      it.box.style.minWidth = '';
      it.box.textContent = it.text;
      it.box.style.minWidth = it.box.getBoundingClientRect().width + 'px';
      it.box.textContent = format(it, 0);
    }
    function finish(it) {
      it.done = true;
      it.box.textContent = it.text;
      it.box.style.minWidth = '';
    }
    function run(group) {
      group.forEach(reserve);
      var start = null;
      requestAnimationFrame(function step(now) {
        if (start === null) start = now;
        var t = Math.min((now - start) / DURATION, 1), p = ease(t);
        group.forEach(function (it) {
          if (it.done) return;
          if (t >= 1) return finish(it);
          var s = format(it, it.end * p);
          if (it.box.textContent !== s) it.box.textContent = s;
        });
        if (t < 1) requestAnimationFrame(step);
      });
    }
    function fontReady() {
      var wait = new Promise(function (r) { setTimeout(r, 1500); });
      var load = document.fonts && document.fonts.load ? document.fonts.load('700 56px "SUIT Variable"', '0123456789') : wait;
      return Promise.race([load, wait]).catch(function () {});
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var group = items.filter(function (it) { return e.target.contains(it.el); });
        fontReady().then(function () { run(group); });
      });
    }, { threshold: 0.5 });
    items.map(function (it) { return it.el.closest('ul'); })
      .filter(function (u, i, a) { return a.indexOf(u) === i; })
      .forEach(function (u) { io.observe(u); });
    window.addEventListener('beforeprint', function () { items.forEach(finish); });
  })();

  // 문의 양식 → 메일 앱으로 내용을 채워 연다(서버 없이 동작)
  var form = document.getElementById('inquiry');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var fd = new FormData(form);
      var lines = [
        '회사명: ' + (fd.get('company') || ''),
        '담당자: ' + (fd.get('name') || ''),
        '연락처: ' + (fd.get('phone') || ''),
        '이메일: ' + (fd.get('email') || ''),
        '현장명·위치: ' + (fd.get('site') || ''),
        '문의 품목: ' + fd.getAll('items').join(', '),
        '규모: ' + (fd.get('scale') || ''),
        '',
        (fd.get('message') || ''),
        '',
        '※ 도면 파일은 이 메일에 첨부해 주세요.'
      ];
      var subject = '[홈페이지 문의] ' + (fd.get('company') || '') + ' ' + (fd.get('site') || '');
      window.location.href = 'mailto:' + form.getAttribute('data-to') +
        '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
    });
  }
})();

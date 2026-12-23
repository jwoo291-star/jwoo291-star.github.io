/* ==========================================================================
   무료 사주 만세력 · 2027 정미년 신년운세 — 화면 스크립트
   engine.js(SajuEngine) + content.js(SajuContent) 사용
   ========================================================================== */
(function () {
  'use strict';

  var SE = window.SajuEngine, SC = window.SajuContent;
  var $ = function (id) { return document.getElementById(id); };

  var EL_CLASS = ['el-mok', 'el-hwa', 'el-to', 'el-geum', 'el-su'];
  var EL_COLOR = ['#63b36f', '#e0665a', '#c9a24b', '#dcd4bf', '#5b8bd9'];
  var FOCUS_KEY = { all: null, money: '재물운', work: '직장·사업운', love: '연애·결혼운' };
  var FOCUS_LABEL = { all: '전체', money: '재물·사업', work: '직장·이직', love: '연애·결혼' };

  var state = { cal: 'solar', gender: 'm', focus: 'all' };
  var lastResult = null;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function elName(i) { return SE.ELEMENTS[i]; }
  function elHanja(i) { return SE.ELEMENTS_H[i]; }
  function ganji(stem, branch) { return SE.STEMS[stem] + SE.BRANCHES[branch]; }
  function ganjiH(stem, branch) { return SE.STEMS_H[stem] + SE.BRANCHES_H[branch]; }

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------- 폼 초기화 ---------- */
  function initSelects() {
    var yearSel = $('year'), monthSel = $('month'), hourSel = $('hour'), minSel = $('minute');
    var h, i;
    for (h = 1930; h <= 2026; h++) {
      var o = document.createElement('option');
      o.value = h; o.textContent = h + '년';
      yearSel.appendChild(o);
    }
    yearSel.value = '1990';
    for (i = 1; i <= 12; i++) {
      var om = document.createElement('option');
      om.value = i; om.textContent = i + '월';
      monthSel.appendChild(om);
    }
    monthSel.value = '6';
    for (i = 0; i < 24; i++) {
      var hb = Math.floor(((i + 1) % 24) / 2);
      var oh = document.createElement('option');
      oh.value = i;
      oh.textContent = i + '시 (' + SE.BRANCHES[hb] + '시)';
      hourSel.appendChild(oh);
    }
    hourSel.value = '12';
    for (i = 0; i < 60; i++) {
      var omin = document.createElement('option');
      omin.value = i; omin.textContent = pad2(i) + '분';
      minSel.appendChild(omin);
    }
    minSel.value = '0';
  }

  function daysInSolarMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

  function lunarSeqIndex(y, m, leap) {
    var seq = SE.lunarMonthSeq(y);
    if (!seq) return -1;
    for (var i = 0; i < seq.length; i++) if (seq[i].m === m && seq[i].leap === leap) return i;
    return -1;
  }

  function rebuildDays(preserve) {
    var y = +$('year').value, m = +$('month').value;
    var daySel = $('day');
    var leap = $('leap').checked;
    var maxD = 30;
    if (state.cal === 'lunar') {
      if (!SE.lunarMonthSeq(y)) maxD = 30;
      else {
        var idx = lunarSeqIndex(y, m, leap);
        maxD = idx >= 0 ? SE.lunarMonthLen(y, idx) : 30;
      }
    } else {
      maxD = daysInSolarMonth(y, m);
    }
    var prev = preserve && +daySel.value ? +daySel.value : 1;
    daySel.innerHTML = '';
    for (var d = 1; d <= maxD; d++) {
      var o = document.createElement('option');
      o.value = d; o.textContent = d + '일';
      daySel.appendChild(o);
    }
    daySel.value = Math.min(prev, maxD);
  }

  function updateLeapRow() {
    var y = +$('year').value, m = +$('month').value;
    var row = $('leap-row'), cb = $('leap'), hint = $('leap-hint');
    if (state.cal !== 'lunar' || !SE.lunarYearHasLeap(y)) {
      row.hidden = true; cb.checked = false; hint.textContent = '';
      return;
    }
    var leapMonth = SE.lunarLeapMonth(y);
    if (leapMonth === m) {
      row.hidden = false;
      hint.textContent = '— ' + y + '년은 윤' + leapMonth + '월이 있어요';
    } else {
      row.hidden = true; cb.checked = false; hint.textContent = '';
    }
  }

  function setSeg(attr, value) {
    var btns = document.querySelectorAll('[data-' + attr + ']');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-' + attr) === value;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    state[attr] = value;
  }

  function toggleTimeRow() {
    var unknown = $('hour-unknown').checked;
    $('hour').disabled = unknown;
    $('minute').disabled = unknown;
    $('time-row').style.opacity = unknown ? '0.45' : '1';
    $('sijin-hint').hidden = unknown;
  }

  /* ---------- 결과 렌더링 ---------- */
  function render(r) {
    lastResult = r;
    var dm = SC.DAY_MASTER[r.dayStem];
    var y27 = SC.Y2027[r.dayStem];
    var dw = r.daewoon;
    var se = r.sewoon;
    var lucky = SC.ELEMENT_INFO[r.yong.name];
    var curDw = dw.current || dw.upcoming;
    var genderKo = r.input.gender === 'm' ? '남성' : '여성';
    var hourText = r.hourKnown ? pad2(r.hour) + ':' + pad2(r.minute) : '시간 모름';

    /* 1) 사주팔자 */
    var pillarsHtml = '';
    r.pillars.forEach(function (p) {
      pillarsHtml +=
        '<div class="pillar' + (p.key === 'day' ? ' is-day' : '') + '">' +
          (p.key === 'day' ? '<span class="me-mark">일간</span>' : '') +
          '<div class="p-head">' + p.label + '</div>' +
          '<div class="p-cell ' + EL_CLASS[p.stemEl] + '">' +
            '<span class="ss">' + p.stemSipsin + '</span>' +
            '<span class="char">' + SE.STEMS[p.stem] + '<small>' + SE.STEMS_H[p.stem] + '</small></span>' +
            '<span class="el-badge">' + elName(p.stemEl) + '</span>' +
          '</div>' +
          '<div class="p-cell ' + EL_CLASS[p.branchEl] + '">' +
            '<span class="ss">' + p.branchSipsin + '</span>' +
            '<span class="char">' + SE.BRANCHES[p.branch] + '<small>' + SE.BRANCHES_H[p.branch] + '</small></span>' +
            '<span class="el-badge">' + elName(p.branchEl) + '</span>' +
          '</div>' +
        '</div>';
    });

    var lunarText = '';
    if (r.lunar) {
      lunarText = '<span class="pill">음력 ' + r.lunar.y + '년 ' + (r.lunar.leap ? '윤' : '') + r.lunar.m + '월 ' + r.lunar.d + '일</span>';
    }
    var birthLine =
      '<div class="birth-line">' +
        '<span class="pill">양력 ' + r.solar.y + '년 ' + r.solar.m + '월 ' + r.solar.d + '일 (' + r.solar.wd + ') ' + hourText + '</span>' +
        lunarText +
        '<span class="pill">' + genderKo + '</span>' +
        '<span class="pill">' + r.zodiac + '띠</span>' +
      '</div>';

    var pillarNote = r.hourKnown
      ? '왼쪽부터 년주·월주·일주·시주예요. 글자 위 작은 표시는 일간(나)을 기준으로 본 십신이에요.'
      : '태어난 시간을 몰라 삼주(년·월·일)로 풀이했어요. 시간을 알면 시주와 더 정밀한 풀이가 가능해요.';

    /* 2) 오행 분포 */
    var maxC = Math.max.apply(null, r.counts);
    var ohHtml = '';
    for (var e = 0; e < 5; e++) {
      var c = r.counts[e];
      var pct = r.countTotal ? Math.round(c / r.countTotal * 100) : 0;
      ohHtml +=
        '<div class="ohang-row">' +
          '<span class="oh-name ' + EL_CLASS[e] + '">' + elName(e) + '</span>' +
          '<div class="ohang-bar">' + (c > 0 ? '<i style="width:' + pct + '%;background:' + EL_COLOR[e] + '"></i>' : '') + '</div>' +
          '<span class="oh-val">' + c + '개 · ' + pct + '%</span>' +
        '</div>';
    }
    var lack = [], strong = [];
    for (var e2 = 0; e2 < 5; e2++) {
      if (r.counts[e2] === 0) lack.push(e2);
      if (r.counts[e2] === maxC && maxC >= 3) strong.push(e2);
    }
    var diagParts = [];
    if (lack.length) {
      diagParts.push(lack.map(function (i) {
        return elName(i) + '(' + elHanja(i) + ') 기운이 한 글자도 없어요 — ' + SC.ELEMENT_INFO[elName(i)].traits + ' 기운을 일상에서 보완하면 좋아요.';
      }).join(' '));
    }
    if (strong.length && maxC >= 4) {
      diagParts.push(strong.map(function (i) {
        return elName(i) + '(' + elHanja(i) + ') 기운이 ' + maxC + '개로 가장 강해요 — ' + SC.ELEMENT_INFO[elName(i)].traits + ' 기운이 넘치니 힘을 빼주는 쪽이 균형에 좋아요.';
      }).join(' '));
    }
    if (!diagParts.length) {
      diagParts.push('목·화·토·금·수가 비교적 고루 퍼져 있어요. 특정 기운에 치우치지 않은 균형 잡힌 사주예요.');
    }

    /* 3) 대운 */
    var dwHtml = '';
    if (dw.current) {
      dwHtml +=
        '<div class="dw-now">' +
          '<span class="lbl">2027년 현재 대운</span>' +
          '<span class="big">' + ganji(dw.current.stem, dw.current.branch) + '(' + ganjiH(dw.current.stem, dw.current.branch) + ')</span>' +
          '<span class="meta">' + dw.current.startYear + '~' + dw.current.endYear + '년 · ' + dw.current.ageFrom + '~' + dw.current.ageTo + '세 · ' +
            '천간 ' + dw.current.stemSipsin + ' / 지지 ' + dw.current.branchSipsin + '</span>' +
        '</div>' +
        '<p class="dw-flow">' + SC.DAEWOON_FLOW[dw.current.stemSipsin] + '</p>';
    } else if (dw.upcoming) {
      dwHtml +=
        '<div class="dw-now">' +
          '<span class="lbl">2027년은 첫 대운 진입 전이에요</span>' +
          '<span class="big">' + ganji(dw.upcoming.stem, dw.upcoming.branch) + '(' + ganjiH(dw.upcoming.stem, dw.upcoming.branch) + ')</span>' +
          '<span class="meta">' + dw.upcoming.startYear + '년(' + dw.upcoming.ageFrom + '세)부터 대운 시작</span>' +
        '</div>';
    }
    dwHtml += '<div class="dw-grid">';
    dw.list.forEach(function (d) {
      var cur = dw.current && d.index === dw.current.index;
      dwHtml +=
        '<div class="dw-item' + (cur ? ' cur' : '') + '">' +
          '<span>' + d.startYear + '~' + d.endYear + '</span>' +
          '<b>' + ganji(d.stem, d.branch) + '</b>' +
          '<span class="ss">' + d.ageFrom + '세 · ' + d.stemSipsin + '</span>' +
        '</div>';
    });
    dwHtml += '</div>';

    var dirText = dw.forward ? '순행' : '역행';
    var dirWhy = (r.input.gender === 'm' ? '남성' : '여성') + ' · ' + (dw.forward ? '양' : '음') + '년생';
    var dwCalc;
    if (dw.forward) {
      dwCalc = '대운수 ' + dw.number + ' · ' + dirText + '(' + dirWhy + ') — 출생 시각에서 다음 절입 ' + dw.nextJeol.name +
        '(' + dw.nextJeolText + ')까지 ' + dw.diffDays.toFixed(1) + '일 ÷ 3 ≒ ' + dw.rawNum.toFixed(1) +
        ' → 반올림 ' + dw.number + '대운. ' + dw.startYear + '년(' + dw.number + '세)부터 10년씩 바뀌어요.';
    } else {
      dwCalc = '대운수 ' + dw.number + ' · ' + dirText + '(' + dirWhy + ') — 이전 절입 ' + dw.prevJeol.name +
        '(' + dw.prevJeolText + ')부터 출생 시각까지 ' + dw.diffDays.toFixed(1) + '일 ÷ 3 ≒ ' + dw.rawNum.toFixed(1) +
        ' → 반올림 ' + dw.number + '대운. ' + dw.startYear + '년(' + dw.number + '세)부터 10년씩 바뀌어요.';
    }

    /* 4) 2027 운세 */
    var focusKey = FOCUS_KEY[r.input.focus];
    var fortunes = [
      { key: '총운', icon: '🌌', text: y27.total },
      { key: '재물운', icon: '💰', text: y27.money },
      { key: '직장·사업운', icon: '💼', text: y27.work },
      { key: '인간관계운', icon: '🤝', text: y27.people },
      { key: '연애·결혼운', icon: '💞', text: y27.love }
    ];
    var fortHtml = '';
    fortunes.forEach(function (f) {
      var isFocus = focusKey === f.key;
      fortHtml +=
        '<div class="fortune' + (isFocus ? ' focus' : '') + '">' +
          '<h4>' + f.icon + ' ' + f.key + (isFocus ? ' <span class="my-focus">내 관심 분야</span>' : '') + '</h4>' +
          '<p>' + f.text + '</p>' +
        '</div>';
    });
    fortHtml +=
      '<div class="fortune">' +
        '<h4>✨ 2027년 한 줄 조언</h4>' +
        '<p>' + y27.tip + '</p>' +
      '</div>';

    var mixLine = (dw.current
      ? SC.daewoonMix(dw.current.stemSipsin, se.stemSipsin)
      : '아직 첫 대운 전이지만 2027년 세운 ' + se.stemSipsin + ' 기운이 들어와요.');

    /* 6) 편재 · 로또 구입 추천일 (무료 — 광고 잠금 없이 바로 공개) */
    var pj = SE.diagnosePyeonjae(r);
    var lotto = SE.buildLottoDates(r, pj);
    var pjChips = pj.positions.map(function (p) {
      return '<span class="pj-chip">' + p.pillar + ' ' + p.where + ' ' + p.char + '</span>';
    }).join('');
    var pjStemText = '<b>' + pj.dayStemKey + '(' + pj.dayStemH + ')</b>';
    var pjDiagText, pjSaengText;
    if (pj.has) {
      pjDiagText = '일간 ' + pjStemText + ' 기준으로 내 원국에 편재가 <b>' + pj.count + '개</b> 있습니다. ' +
        (pj.count === 1
          ? '한 자리에 모여 있어 기회가 왔을 때 집중해서 잡는 결이에요.'
          : '여러 자리에 퍼져 있어 사람과 돈이 오가는 폭이 크고, 기회를 알아보는 눈이 빠른 편이에요. 다만 나가는 폭도 함께 커질 수 있어요.');
      pjSaengText = pj.sikSang > 0
        ? '식신·상관이 ' + pj.sikSang + '개 있어 편재를 받쳐 주는 식상생재 구조예요. 재가 굳지 않고 돌아가는 사주라 기회가 왔을 때 움직임이 빠릅니다.'
        : '식신·상관은 원국에 드러나 있지 않아 편재를 받쳐 줄 생재 기운은 약한 편이에요. 그래서 구입일도 편재가 직접 드는 날을 먼저 골랐어요.';
    } else {
      pjDiagText = '일간 ' + pjStemText + ' 기준으로 내 원국엔 편재가 드러나 있지 않아요. ' +
        '정재·식상으로 꾸준히 쌓는 결이지만, 무편재 사주는 <b>일진으로 편재 기운이 들어오는 날</b>이 뜻밖의 재물을 부르는 구입 적기예요.';
      pjSaengText = pj.sikSang > 0
        ? '식신·상관이 ' + pj.sikSang + '개 있어 재성을 만들 준비는 되어 있어요. 일진으로 편재가 들어오는 날이 그 결실을 보기 좋은 날이에요.'
        : '식신·상관도 원국에 드러나 있지 않아, 일진이 식상·편재를 함께 데려오는 날을 우선으로 골랐어요.';
    }
    var pjSat = lotto.saturday;
    var pjIntro = lotto.span === 1
      ? '오늘(' + lotto.base.m + '월 ' + lotto.base.d + '일)이 이번 주 토요일이에요. 이번 주 남은 날이 오늘 하루뿐이라 오늘 일진으로 골랐어요.'
      : '오늘(' + lotto.base.m + '월 ' + lotto.base.d + '일)부터 이번 주 토요일(' + pjSat.m + '월 ' + pjSat.d + '일)까지 ' + lotto.span + '일을 일진으로 훑어 편재일 ' + lotto.pyeonjaeDays + '일을 찾고, 점수 순으로 상위 ' + lotto.top.length + '곳을 골랐어요. 원국 일지와 충하는 날은 감점했어요.';
    /* 이번 주 사주 예상 로또번호 6개 (결정적 시드: 편재 오행·부족 오행 끝수 + 생년월일·성별 + 토요일 회차 기준일) */
    var lottoNums = SE.buildLottoNumbers(r, pj, lotto.saturday);
    var EL_END_TXT = { 목: '3·8', 화: '2·7', 토: '5·0', 금: '4·9', 수: '1·6' };
    var elHanjaKo = function (el) { return el + '(' + SE.ELEMENTS_H[SE.ELEMENTS.indexOf(el)] + ')'; };
    var ballCls = function (n) { return n <= 10 ? 'n1' : n <= 20 ? 'n2' : n <= 30 ? 'n3' : n <= 40 ? 'n4' : 'n5'; };
    var pnBalls = lottoNums.numbers.map(function (n) {
      return '<span class="pn-ball ' + ballCls(n) + '" aria-label="번호 ' + n + '">' + n + '</span>';
    }).join('');
    var pnLackText = lottoNums.lackEls.map(function (el) {
      return elHanjaKo(el) + '의 끝수 ' + EL_END_TXT[el];
    }).join(', ');
    var pnDesc = '편재 오행 ' + elHanjaKo(lottoNums.jaeEl) + '의 끝수 ' + EL_END_TXT[lottoNums.jaeEl] + ', ' +
      (lottoNums.lackMode === '부족' ? '원국에 부족한 ' : '원국에서 가장 적은 ') + pnLackText + '. ' +
      '여기에 생년월일 ' + r.solar.y + '.' + pad2(r.solar.m) + '.' + pad2(r.solar.d) + ' ' + hourText + ' · ' + genderKo + ', ' +
      '이번 주 토요일(' + lotto.saturday.m + '월 ' + lotto.saturday.d + '일) 회차 기준일을 시드로 섞어 뽑았어요. 같은 사주·같은 회차면 언제 열어도 같은 번호예요.';
    var pnHtml =
      '<div class="pn-box" id="lotto-numbers">' +
        '<div class="pj-subhead">🎱 이번 주 사주 예상 로또번호 <span>(6개)</span></div>' +
        '<div class="pn-balls" role="group" aria-label="이번 주 사주 예상 로또번호 6개">' + pnBalls + '</div>' +
        '<p class="pn-warn" role="note">⚠️ 이 번호와 날짜는 사주 오행·일진을 바탕으로 뽑은 재미·참고용 예상 번호일 뿐이며, 실제 당첨을 보장하지 않습니다.</p>' +
        '<p class="pn-desc">' + pnDesc + '</p>' +
      '</div>';

    /* 이번 주 로또 당첨일(추첨일) 운세 — 추첨일(토) 일진·십성·편재일 판정 */
    var dd = SE.buildDrawDay(r, pj, lotto.base);
    var ddHtml =
      '<div class="dd-box" id="lotto-drawday" data-kind="' + dd.kind + '" data-pyeonjae="' + (dd.isPyeonjae ? '1' : '0') + '" data-chung="' + (dd.chungDay ? '1' : '0') + '">' +
        '<div class="pj-subhead">🎱 이번 주 당첨일(추첨일) 운세 <span>' + dd.m + '/' + dd.d + ' (' + dd.weekday + ') 추첨</span></div>' +
        '<div class="dd-main">' +
          '<div class="dd-iljin"><b>' + dd.ganjiFull + '</b><span>천간 ' + dd.stemSipsung + ' / 지지 ' + dd.branchSipsung + '</span></div>' +
          '<span class="dd-badge dd-' + dd.kind + '">' + dd.label + '</span>' +
        '</div>' +
        '<p class="dd-verdict">편재일 판정: <b>' + dd.tag + '</b></p>' +
        '<p class="dd-line">' + dd.line + '</p>' +
        (dd.chungLine ? '<p class="dd-chung" role="note">' + dd.chungLine + '</p>' : '') +
        (dd.relations.length ? '<p class="dd-rel">' + dd.relations.join(' · ') + '</p>' : '') +
      '</div>';

    var pjList = lotto.top.map(function (x, i) {
      return '<li class="pj-day' + (i === 0 ? ' is-top' : '') + '">' +
        '<div class="pj-day-top">' +
          '<span class="pj-rank">' + (i + 1) + '</span>' +
          '<div class="pj-date"><b>' + x.m + '월 ' + x.d + '일 (' + x.weekday + ')</b>' +
            '<span>' + x.ganji + ' · 천간 ' + x.stemSipsung + ' · 지지 ' + x.branchSipsung + '</span></div>' +
          '<span class="pj-grade ' + x.grade.cls + '">' + x.grade.label + '</span>' +
        '</div>' +
        '<p class="pj-reason">' + (x.reasons.length ? x.reasons.join(' · ') : '일진이 무난한 보조일') + '</p>' +
        '<div class="pj-meta">' +
          '<span><em>추천 시간</em>' + x.hours + '</span>' +
          '<span><em>방위</em>' + x.dir + '</span>' +
          '<span><em>행운 숫자</em>' + x.nums + '</span>' +
        '</div>' +
      '</li>';
    }).join('');
    var pjHtml =
      '<div class="pj-subhead">내 사주 편재 진단 <span>편재 ' + pj.count + '개 · 식상 ' + pj.sikSang + '개</span></div>' +
      (pjChips ? '<div class="pj-positions">' + pjChips + '</div>' : '') +
      '<p class="pj-text">' + pjDiagText + '</p>' +
      '<p class="pj-text"><b>식상생재</b> — ' + pjSaengText + '</p>' +
      '<div class="pj-subhead">이번 주 로또 구입 추천일 <span>(이번 토요일까지)</span></div>' +
      '<p class="pj-text">' + pjIntro + '</p>' +
      '<ol class="pj-list">' + pjList + '</ol>' +
      pnHtml +
      ddHtml +
      '<p class="pj-note">재미로 참고하는 사주 기반 추천일이며 당첨을 보장하지 않아요.</p>';

    /* 7) 행운 */
    var luckyHtml =
      '<div class="lucky">' +
        '<div class="lucky-item"><span class="k">행운의 색</span><span class="swatch" style="background:' + lucky.colorHex + '"></span><span class="v">' + lucky.color + '</span></div>' +
        '<div class="lucky-item"><span class="k">행운의 방위</span><span class="v">' + lucky.dir + '</span></div>' +
        '<div class="lucky-item"><span class="k">행운의 숫자</span><span class="v">' + lucky.numbers + '</span></div>' +
      '</div>' +
      '<p class="lucky-note">보완하면 좋은 기운은 <strong>' + r.yong.name + '(' + elHanja(r.yong.el) + ')</strong> — ' + lucky.traits +
        '. 가까이 두면 좋은 것: ' + lucky.item + '.</p>';

    /* 결과 HTML */
    var html =
      '<div class="result-head">' +
        '<h2>사주 풀이 결과</h2>' +
        '<span class="sub">' + r.solar.y + '.' + pad2(r.solar.m) + '.' + pad2(r.solar.d) + ' ' + hourText + ' · ' + genderKo + ' · 관심 분야: ' + FOCUS_LABEL[r.input.focus] + '</span>' +
        '<a class="edit-link" href="#form-title">↺ 조건 바꾸기</a>' +
      '</div>' +

      '<section class="card">' +
        '<h3 class="card-title"><span class="no">2</span>사주팔자 ' + (r.hourKnown ? '4기둥' : '3기둥') + '</h3>' +
        birthLine +
        '<div class="pillars' + (r.hourKnown ? '' : ' three') + '" style="margin-top:12px" role="group" aria-label="사주팔자 ' + r.pillars.length + '기둥">' + pillarsHtml + '</div>' +
        '<p class="pillar-note">' + pillarNote + '</p>' +
      '</section>' +

      '<section class="card">' +
        '<h3 class="card-title"><span class="no">3</span>오행 분포</h3>' +
        '<div class="ohang">' + ohHtml + '</div>' +
        '<p class="ohang-diagnosis">' + diagParts.join(' ') + '</p>' +
      '</section>' +

      '<section class="card">' +
        '<h3 class="card-title"><span class="no">4</span>일간 성격 &amp; 강점</h3>' +
        '<div class="dm-title"><span class="dm-name">' + dm.name + '(' + dm.hanja + ')</span><span class="dm-image">· ' + dm.image + ' 같은 사람</span></div>' +
        '<div class="dm-block"><b>성격</b>' + dm.trait + '</div>' +
        '<div class="dm-block"><b>강점</b>' + dm.strength + '</div>' +
        '<div class="dm-block"><b>보완할 점</b>' + dm.caution + '</div>' +
        '<div class="tag-row">' +
          '<span class="tag">일간 기운 <b>' + r.strength.level + '</b></span>' +
          '<span class="tag">보완 기운 <b>' + r.yong.name + '(' + elHanja(r.yong.el) + ')</b></span>' +
        '</div>' +
        '<p class="hint">' + SC.STRENGTH_TEXT[r.strength.level] + '</p>' +
      '</section>' +

      '<section class="card">' +
        '<h3 class="card-title"><span class="no">5</span>대운 흐름</h3>' +
        dwHtml +
        '<p class="dw-calc">' + dwCalc + '</p>' +
      '</section>' +

      '<section class="card">' +
        '<h3 class="card-title"><span class="no">6</span>2027 정미년(丁未年) 신년운세</h3>' +
        '<div class="sw-head">' +
          '<span class="sw-pillar">세운 <b>' + se.name + '(' + se.nameHanja + ')</b></span>' +
          '<span class="sw-pillar">천간 ' + SE.STEMS[se.stem] + '(' + SE.STEMS_H[se.stem] + ') <b>' + se.stemSipsin + '</b></span>' +
          '<span class="sw-pillar">지지 ' + SE.BRANCHES[se.branch] + '(' + SE.BRANCHES_H[se.branch] + ') <b>' + se.branchSipsin + '</b></span>' +
        '</div>' +
        '<p class="sw-title">“' + y27.title + '”</p>' +
        '<p class="sw-mix">' + mixLine + '</p>' +
        fortHtml +
      '</section>' +

      '<section class="card">' +
        '<h3 class="card-title"><span class="no">7</span>행운의 색 · 방위 · 숫자</h3>' +
        luckyHtml +
      '</section>' +

      '<section class="card pj-card" id="pyeonjae-card" aria-labelledby="pj-title">' +
        '<h3 class="card-title" id="pj-title"><span class="no">8</span>🎯 내 사주 편재 · 로또 구입 추천일</h3>' +
        pjHtml +
      '</section>' +

      '<section class="card">' +
        '<h3 class="card-title"><span class="no">9</span>결과 공유</h3>' +
        '<div class="share-row">' +
          '<button type="button" class="ghost-btn" id="copy-link">🔗 결과 링크 복사</button>' +
          '<button type="button" class="ghost-btn" id="copy-text">📋 결과 요약 복사</button>' +
        '</div>' +
        '<p class="hint">링크를 받은 사람도 같은 사주 결과를 바로 볼 수 있어요.</p>' +
      '</section>' +

      '<section class="cta-card" aria-labelledby="cta-title">' +
        '<span class="cta-badge">1:1 정밀 사주 상담</span>' +
        '<h3 id="cta-title">무료 풀이가 아쉬우셨나요?</h3>' +
        '<p class="cta-price">5,000원 <small>당근페이 우선 · 계좌이체 가능</small></p>' +
        '<p class="cta-desc">생년월일·태어난 시간·궁금한 점을 바탕으로 <strong>2027년 월별 흐름과 재물·직장·연애</strong>를 1:1 채팅으로 더 깊게 풀어드려요.</p>' +
        '<ol class="cta-steps">' +
          '<li>아래 <b>‘내 사주 요약 복사하기’</b>를 누르세요.</li>' +
          '<li>당근 앱에서 <b>‘사주보는 고양이’</b>(울산 남구 삼호동)를 검색해 <b>채팅</b>을 여세요.</li>' +
          '<li>복사한 요약을 붙여넣고 <b>“5,000원 정밀 상담 요청”</b>이라고 보내면 돼요.</li>' +
        '</ol>' +
        '<button type="button" class="cta-btn" id="copy-cta">📋 내 사주 요약 복사하기</button>' +
        '<p class="cta-note">당근 앱 채팅 전용이에요(PC 웹에서는 채팅 연결이 안 돼요). 당근페이를 쓰지 않으시면 계좌이체로 안내드려요.</p>' +
      '</section>';

    var box = $('result');
    box.innerHTML = html;
    box.hidden = false;

    $('copy-link').addEventListener('click', function () {
      copyText(location.href, '결과 링크를 복사했어요 🔗');
    });
    $('copy-text').addEventListener('click', function () {
      copyText(buildSummary(r, false), '결과 요약을 복사했어요 📋');
    });
    $('copy-cta').addEventListener('click', function () {
      copyText(buildSummary(r, true), '내 사주 요약을 복사했어요. 당근 채팅에 붙여넣어 주세요 🐾');
    });
  }

  /* ---------- 요약 텍스트 ---------- */
  function buildSummary(r, forCta) {
    var dm = SC.DAY_MASTER[r.dayStem];
    var y27 = SC.Y2027[r.dayStem];
    var dw = r.daewoon;
    var lucky = SC.ELEMENT_INFO[r.yong.name];
    var curDw = dw.current || dw.upcoming;
    var names = r.pillars.map(function (p) {
      return ganji(p.stem, p.branch) + (p.key === 'hour' ? '시' : p.key === 'day' ? '일' : p.key === 'month' ? '월' : '년');
    }).join(' ');
    var lunar = r.lunar ? ' (음력 ' + r.lunar.y + '.' + (r.lunar.leap ? '윤' : '') + r.lunar.m + '.' + r.lunar.d + ')' : '';
    var lines = [];
    lines.push('🔮 내 사주 요약');
    lines.push('· 생년월일: 양력 ' + r.solar.y + '.' + pad2(r.solar.m) + '.' + pad2(r.solar.d) + lunar + ' ' +
      (r.hourKnown ? pad2(r.hour) + ':' + pad2(r.minute) : '시간 모름') + ' · ' + (r.input.gender === 'm' ? '남성' : '여성'));
    lines.push('· 사주: ' + names + (r.hourKnown ? '' : ' (삼주)'));
    lines.push('· 일간: ' + dm.name + '(' + dm.hanja + ') · ' + r.strength.level + ' · 보완 기운 ' + r.yong.name + '(' + elHanja(r.yong.el) + ')');
    lines.push('· 오행: ' + r.counts.map(function (c, i) { return elName(i) + c; }).join(' '));
    lines.push('· 대운: ' + dw.number + '대운 ' + (dw.forward ? '순행' : '역행') +
      (curDw ? ' · 2027년 ' + ganji(curDw.stem, curDw.branch) + ' 대운(' + curDw.startYear + '~' + curDw.endYear + ')' : ' · 첫 대운 전'));
    lines.push('· 2027 정미년: “' + y27.title + '” — ' + y27.total.split('.').slice(0, 2).join('.') + '.');
    lines.push('· 행운: ' + lucky.color + ' / ' + lucky.dir + ' / 숫자 ' + lucky.numbers);
    if (forCta) {
      lines.push('');
      lines.push('위 사주로 5,000원 1:1 정밀 사주 상담 요청드려요. 2027년 흐름을 자세히 보고 싶어요.');
    }
    return lines.join('\n');
  }

  /* ---------- 클립보드 ---------- */
  function fallbackCopy(text, msg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    toast(ok ? msg : '복사에 실패했어요. 길게 눌러 복사해 주세요.');
  }
  function copyText(text, msg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(msg); }, function () { fallbackCopy(text, msg); });
    } else {
      fallbackCopy(text, msg);
    }
  }

  /* ---------- URL 동기화 ---------- */
  function syncURL(r) {
    var p = new URLSearchParams();
    p.set('y', r.input.y);
    p.set('m', r.input.m);
    p.set('d', r.input.d);
    if (r.input.cal === 'lunar') {
      p.set('cal', 'lunar');
      if (r.input.leap) p.set('leap', '1');
    }
    if (r.hourKnown) { p.set('h', r.hour); p.set('i', r.minute); }
    p.set('g', r.input.gender);
    if (r.input.focus && r.input.focus !== 'all') p.set('f', r.input.focus);
    try {
      history.replaceState(null, '', location.pathname + '?' + p.toString());
    } catch (err) { /* file:// 등에서는 무시 */ }
  }

  function readForm() {
    var hourUnknown = $('hour-unknown').checked;
    return {
      cal: state.cal,
      y: +$('year').value,
      m: +$('month').value,
      d: +$('day').value,
      leap: $('leap').checked,
      hour: hourUnknown ? null : +$('hour').value,
      minute: hourUnknown ? null : +$('minute').value,
      gender: state.gender,
      focus: state.focus
    };
  }

  function runCompute(scroll) {
    var errBox = $('form-error');
    errBox.hidden = true;
    var r = SE.compute(readForm());
    if (!r.ok) {
      errBox.textContent = r.error;
      errBox.hidden = false;
      $('result').hidden = true;
      return;
    }
    render(r);
    syncURL(r);
    if (scroll) {
      var y = $('result').getBoundingClientRect().top + window.pageYOffset - 8;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  /* ---------- 초기화 ---------- */
  function init() {
    initSelects();
    rebuildDays(false);

    var form = $('saju-form');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      runCompute(true);
    });

    document.querySelectorAll('[data-cal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSeg('cal', btn.getAttribute('data-cal'));
        updateLeapRow();
        rebuildDays(true);
      });
    });
    document.querySelectorAll('[data-gender]').forEach(function (btn) {
      btn.addEventListener('click', function () { setSeg('gender', btn.getAttribute('data-gender')); });
    });
    document.querySelectorAll('[data-focus]').forEach(function (btn) {
      btn.addEventListener('click', function () { setSeg('focus', btn.getAttribute('data-focus')); });
    });

    ['year', 'month'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        updateLeapRow();
        rebuildDays(true);
      });
    });
    $('leap').addEventListener('change', function () { rebuildDays(true); });
    $('hour-unknown').addEventListener('change', toggleTimeRow);
    toggleTimeRow();

    /* URL 파라미터로 결과 바로 열기 */
    var q = new URLSearchParams(location.search);
    if (q.has('y') && q.has('m') && q.has('d')) {
      var qy = +q.get('y'), qm = +q.get('m'), qd = +q.get('d');
      var minY = state.cal === 'lunar' ? 1930 : 1930, maxY = 2026;
      if (q.get('cal') === 'lunar') {
        setSeg('cal', 'lunar');
      }
      if (qy >= minY && qy <= maxY) $('year').value = qy;
      if (qm >= 1 && qm <= 12) $('month').value = qm;
      updateLeapRow();
      if (q.get('leap') === '1' && !$('leap-row').hidden) $('leap').checked = true;
      rebuildDays(false);
      if (qd >= 1 && qd <= +$('day').options.length) $('day').value = qd;
      if (q.has('h')) {
        var qh = +q.get('h'), qi = +q.get('i') || 0;
        $('hour-unknown').checked = false;
        if (qh >= 0 && qh <= 23) $('hour').value = qh;
        if (qi >= 0 && qi <= 59) $('minute').value = qi;
      } else {
        $('hour-unknown').checked = true;
      }
      toggleTimeRow();
      if (q.get('g') === 'f' || q.get('g') === 'm') setSeg('gender', q.get('g'));
      if (['all', 'money', 'work', 'love'].indexOf(q.get('f')) >= 0) setSeg('focus', q.get('f'));
      runCompute(false);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

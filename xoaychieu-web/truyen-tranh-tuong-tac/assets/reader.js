(function () {
  'use strict';

  var STORAGE_KEY = 'xc_comics_progress_v1';

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { done: {}, notes: {} };
      var parsed = JSON.parse(raw);
      return {
        done: (parsed && parsed.done) ? parsed.done : {},
        notes: (parsed && parsed.notes) ? parsed.notes : {}
      };
    } catch (e) {
      return { done: {}, notes: {} };
    }
  }

  function saveState(st) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (e) {
      /* ignore storage errors in restricted iframes or file:// */
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stepClass(step) {
    var s = String(step || '').toLowerCase();
    if (s.indexOf('thử') !== -1) return 'tag-thu';
    if (s.indexOf('nghĩ') !== -1) return 'tag-nghi';
    if (s.indexOf('nối') !== -1) return 'tag-noi';
    if (s.indexOf('chia') !== -1) return 'tag-chiase';
    if (s.indexOf('giữ') !== -1) return 'tag-giutruc';
    return 'tag-khac';
  }

  function detectEmbed() {
    try {
      if (window.location.search.indexOf('embed=1') !== -1 || window.self !== window.top) {
        document.body.classList.add('is-embed');
      }
    } catch (e) {
      document.body.classList.add('is-embed');
    }
  }

  /* ================= HUB RENDERER ================= */
  function initHub() {
    var catalog = window.COMIC_CATALOG;
    var root = document.getElementById('hub-root');
    if (!catalog || !root) return;

    var state = loadState();
    var totalEps = 0;
    var doneEps = 0;

    catalog.sets.forEach(function (s) {
      totalEps += s.episodeIds.length;
      s.episodeIds.forEach(function (eid) {
        if (state.done[s.id + ':' + eid]) doneEps++;
      });
    });

    var pct = totalEps ? Math.round((doneEps / totalEps) * 100) : 0;

    var html = '';
    html += '<section class="hero"><div class="wrap">';
    html += '<div class="hero-kicker">✦ XOAY CHIỀU · AGILITY LAB · AGILITY COMICS</div>';
    html += '<h1>Truyện tranh tương tác về học tập linh hoạt</h1>';
    html += '<p class="lead">Đọc từng khung tranh, dừng lại ở các Điểm Xoay Chiều để tự chọn cách xử lý, xem điều gì xảy ra và thắp sáng đèn lồng cuối mỗi mẩu chuyện. Toàn bộ chạy mượt ngay cả khi không có mạng.</p>';
    html += '<div class="steps-strip">'
      + '<span class="tag tag-thu">🔥 Thử</span>'
      + '<span class="tag tag-nghi">💭 Nghĩ</span>'
      + '<span class="tag tag-noi">🔗 Nối</span>'
      + '<span class="tag tag-chiase">💬 Chia sẻ</span>'
      + '<span class="tag tag-giutruc">🧭 Giữ trục</span>'
      + '</div>';

    html += '<div class="hub-progress">';
    html += '<div class="hub-progress-icon" aria-hidden="true">🏮</div>';
    html += '<div class="hub-progress-body">';
    html += '<div class="hub-progress-title">Tiến độ thắp đèn của em: ' + doneEps + ' / ' + totalEps + ' mẩu chuyện (' + pct + '%)</div>';
    html += '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div>';
    html += '</div>';
    if (doneEps > 0) {
      html += '<button class="btn btn-ghost btn-sm" id="btn-reset-all" type="button">Làm mới tiến độ</button>';
    }
    html += '</div>';
    html += '</div></section>';

    html += '<section class="hub-section"><div class="wrap"><div class="hub-grid">';
    catalog.sets.forEach(function (s) {
      var sDone = 0;
      s.episodeIds.forEach(function (eid) {
        if (state.done[s.id + ':' + eid]) sDone++;
      });
      var sTotal = s.episodeIds.length;
      var sPct = sTotal ? Math.round((sDone / sTotal) * 100) : 0;

      html += '<article class="set-card">';
      html += '<div class="set-cover">';
      html += '<img src="' + esc(s.cover) + '" alt="' + esc(s.title) + '" loading="lazy">';
      html += '<span class="set-badge">' + esc(s.badge) + '</span>';
      if (sDone === sTotal && sTotal > 0) {
        html += '<span class="set-done-badge">🏮 Đã hoàn thành</span>';
      } else if (sDone > 0) {
        html += '<span class="set-done-badge">🏮 ' + sDone + '/' + sTotal + '</span>';
      }
      html += '</div>';

      html += '<div class="set-body">';
      html += '<h2>' + esc(s.title) + '</h2>';
      html += '<p class="desc">' + esc(s.description) + '</p>';
      html += '<div class="set-meta">'
        + '<span>📖 ' + sTotal + ' ' + esc(s.unitLabel || 'mẩu chuyện') + '</span>'
        + '<span>✦ ' + s.choiceCount + ' Điểm Xoay Chiều</span>'
        + '</div>';
      html += '<div class="set-tags">' + s.steps.map(function (st) {
        return '<span class="tag ' + stepClass(st) + '">' + esc(st) + '</span>';
      }).join('') + '</div>';

      html += '<div class="bar-track" style="margin-bottom:12px"><div class="bar-fill" style="width:' + sPct + '%"></div></div>';
      html += '<div class="set-foot">';
      html += '<span class="set-prog-text">' + (sDone ? ('Đã thắp ' + sDone + '/' + sTotal + ' đèn') : 'Chưa bắt đầu') + '</span>';
      html += '<a class="btn btn-primary btn-sm" href="' + esc(s.href) + '">' + (sDone > 0 && sDone < sTotal ? 'Đọc tiếp →' : 'Đọc & tương tác →') + '</a>';
      html += '</div>';
      html += '</div></article>';
    });
    html += '</div>';

    html += '<div class="teacher-box">';
    html += '<div class="teacher-icon" aria-hidden="true">📚</div>';
    html += '<div>';
    html += '<h3>Gợi ý cho thầy cô khi lồng vào tiết học</h3>';
    html += '<p>Mỗi mẩu chuyện đọc và tương tác gọn trong khoảng 10 đến 15 phút. Đây là học liệu gợi mở để học sinh tự soi lại cách học của mình, không dùng để chấm điểm hay xếp loại. Thầy cô có thể chiếu trực tiếp trên lớp, cho cả lớp bình chọn ở các Điểm Xoay Chiều, rồi mở thẻ phản tư cuối mẩu để trao đổi nhanh.</p>';
    html += '</div></div>';

    html += '</div></section>';

    root.innerHTML = html;

    var resetBtn = document.getElementById('btn-reset-all');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (window.confirm('Xóa tiến độ đèn lồng và ghi chú đã lưu trên máy này?')) {
          saveState({ done: {}, notes: {} });
          initHub();
        }
      });
    }
  }

  /* ================= COMIC READER ENGINE ================= */
  function initReader() {
    var data = window.COMIC_DATA;
    var root = document.getElementById('reader-root');
    if (!data || !root) return;

    var state = loadState();
    var epIdx = 0;
    var sceneIdx = 0;
    var selectedChoices = {}; // key: epId + ':' + sceneIdx -> choiceIndex

    // Check URL hash for direct episode jump
    if (window.location.hash) {
      var target = window.location.hash.replace(/^#/, '').replace(/^ep=/, '');
      for (var i = 0; i < data.episodes.length; i++) {
        if (data.episodes[i].id === target) {
          epIdx = i;
          break;
        }
      }
    }

    function epDoneKey(ep) {
      return data.id + ':' + ep.id;
    }

    function markEpisodeDone(ep) {
      var k = epDoneKey(ep);
      if (!state.done[k]) {
        state.done[k] = true;
        saveState(state);
      }
    }

    function render() {
      var ep = data.episodes[epIdx];
      var scenes = ep.scenes;
      if (sceneIdx < 0) sceneIdx = 0;
      if (sceneIdx >= scenes.length) sceneIdx = scenes.length - 1;
      var sc = scenes[sceneIdx];

      if (sc.type === 'reflect') {
        markEpisodeDone(ep);
      }

      var totalScenes = scenes.length;
      var pct = Math.round(((sceneIdx + 1) / totalScenes) * 100);

      var html = '<div class="reader-shell"><div class="wrap">';

      // Comic title header
      html += '<div class="comic-header">';
      html += '<div><h1>' + esc(data.title) + '</h1><p>' + esc(data.subtitle) + '</p></div>';
      html += '</div>';

      // Episode pills
      if (data.episodes.length > 1) {
        html += '<div class="ep-strip" role="tablist" aria-label="Chọn mẩu chuyện">';
        data.episodes.forEach(function (e, idx) {
          var isDone = !!state.done[epDoneKey(e)];
          var cls = 'ep-pill' + (idx === epIdx ? ' active' : '');
          html += '<button type="button" class="' + cls + '" data-ep="' + idx + '" role="tab" aria-selected="' + (idx === epIdx) + '">';
          html += '<span class="lamp" aria-hidden="true">' + (isDone ? '🏮' : '○') + '</span>';
          html += '<span>' + esc(e.shortTitle || e.title) + '</span>';
          html += '</button>';
        });
        html += '</div>';
      }

      // Progress row
      html += '<div class="prog-row">';
      html += '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div>';
      html += '<div class="prog-label">Khung ' + (sceneIdx + 1) + ' / ' + totalScenes + '</div>';
      html += '</div>';

      // Stage card
      html += '<div class="stage-card">';
      html += '<div class="stage-head">';
      html += '<div class="stage-ep-title">' + esc(ep.title) + '</div>';
      if (ep.step) {
        html += '<span class="tag ' + stepClass(ep.step) + '">' + esc(ep.step) + '</span>';
      }
      html += '</div>';

      if (sc.type === 'choice') {
        html += renderChoice(ep, sc);
      } else if (sc.type === 'reflect') {
        html += renderReflect(ep, sc);
      } else {
        html += renderPanel(sc);
      }

      // Bottom navigation bar
      html += '<div class="nav-bar">';
      html += '<button type="button" class="btn btn-ghost btn-sm" id="btn-prev"' + (sceneIdx === 0 && epIdx === 0 ? ' disabled' : '') + '>← Trước</button>';
      html += '<div class="nav-hint">Mẹo: dùng phím mũi tên ← / → để lật khung nhanh</div>';
      if (sceneIdx < totalScenes - 1) {
        html += '<button type="button" class="btn btn-primary btn-sm" id="btn-next">Tiếp theo →</button>';
      } else if (epIdx < data.episodes.length - 1) {
        html += '<button type="button" class="btn btn-warm btn-sm" id="btn-next-ep">Sang mẩu kế tiếp →</button>';
      } else {
        html += '<a class="btn btn-warm btn-sm" href="index.html">Về danh mục truyện →</a>';
      }
      html += '</div>';

      html += '</div>'; // stage-card
      html += '</div></div>'; // wrap, reader-shell

      root.innerHTML = html;
      bindEvents(ep, sc);
    }

    function renderPanel(sc) {
      var out = '';
      if (sc.img) {
        out += '<div class="art-wrap"><img src="' + esc(sc.img) + '" alt="' + esc(sc.alt || 'Khung truyện minh họa') + '"></div>';
      }
      out += '<div class="dialogue-box">';
      if (sc.caps && sc.caps.length) {
        sc.caps.forEach(function (c) {
          out += '<div class="narration">' + esc(c) + '</div>';
        });
      }
      if (sc.note) {
        out += '<div class="note-slip">';
        if (sc.noteTitle) out += '<div class="note-slip-title">' + esc(sc.noteTitle) + '</div>';
        out += '<div class="note-slip-body">' + esc(sc.note) + '</div>';
        out += '</div>';
      }
      if (sc.lines && sc.lines.length) {
        out += '<div class="bubbles">';
        sc.lines.forEach(function (ln, idx) {
          var cls = 'bubble' + (ln.think ? ' think' : (idx % 2 === 1 ? ' alt' : ''));
          out += '<div class="' + cls + '">';
          if (ln.who) {
            out += '<span class="bubble-who">' + esc(ln.who) + (ln.think ? ' (nghĩ)' : '') + ':</span>';
          } else if (ln.think) {
            out += '<span class="bubble-who">Nghĩ thầm:</span>';
          }
          out += '<span>' + esc(ln.text) + '</span>';
          out += '</div>';
        });
        out += '</div>';
      }
      out += '</div>';
      return out;
    }

    function renderChoice(ep, sc) {
      var out = '';
      if (sc.img) {
        out += '<div class="art-wrap"><img src="' + esc(sc.img) + '" alt="' + esc(sc.alt || 'Tình huống Điểm Xoay Chiều') + '"></div>';
      }
      var choiceKey = ep.id + ':' + sceneIdx;
      var picked = selectedChoices[choiceKey];
      var letters = ['A', 'B', 'C', 'D'];

      out += '<div class="choice-panel">';
      out += '<div class="choice-kicker">✦ ĐIỂM XOAY CHIỀU · ĐẾN LƯỢT EM CHỌN</div>';
      out += '<h2 class="choice-q">' + esc(sc.question) + '</h2>';
      if (sc.context) {
        out += '<p class="choice-ctx">' + esc(sc.context) + '</p>';
      }
      out += '<div class="choice-list">';
      sc.options.forEach(function (opt, idx) {
        var sel = (picked === idx) ? ' selected' : '';
        out += '<button type="button" class="choice-btn' + sel + '" data-choice="' + idx + '">';
        out += '<span class="choice-letter">' + letters[idx] + '</span>';
        out += '<span class="choice-text">' + esc(opt.label) + '</span>';
        out += '</button>';
      });
      out += '</div>';

      if (picked != null && sc.options[picked]) {
        var chosen = sc.options[picked];
        out += '<div class="feedback-box">';
        out += '<div class="feedback-top">';
        if (chosen.step) {
          out += '<span class="tag ' + stepClass(chosen.step) + '">' + esc(chosen.step) + '</span>';
        }
        out += '<span class="feedback-title">' + esc(chosen.title || 'Góc nhìn Xoay Chiều') + '</span>';
        out += '</div>';
        if (chosen.img) {
          out += '<div class="feedback-art"><img src="' + esc(chosen.img) + '" alt="' + esc(chosen.alt || 'Minh họa lựa chọn') + '"></div>';
        }
        out += '<p class="feedback-body">' + esc(chosen.feedback) + '</p>';
        out += '<div class="feedback-actions">';
        out += '<button type="button" class="btn btn-primary btn-sm" id="btn-choice-continue">Tiếp tục câu chuyện →</button>';
        out += '<span class="feedback-hint">Em có thể bấm thử phương án khác để so sánh nhé.</span>';
        out += '</div>';
        out += '</div>';
      }

      out += '</div>';
      return out;
    }

    function renderReflect(ep, sc) {
      var out = '';
      if (sc.img) {
        out += '<div class="art-wrap"><img src="' + esc(sc.img) + '" alt="' + esc(sc.alt || 'Kết thúc mẩu chuyện') + '"></div>';
      }
      var noteKey = epDoneKey(ep);
      var savedText = state.notes[noteKey] || '';

      out += '<div class="reflect-panel">';
      out += '<div class="lantern-badge">';
      out += '<span class="lantern-icon" aria-hidden="true">🏮</span>';
      out += '<div><b>' + esc(sc.badgeTitle || ('Đã thắp sáng đèn ' + (ep.step || 'Xoay Chiều'))) + '</b>';
      out += '<small>' + esc(sc.badgeSub || 'Hoàn thành mẩu chuyện') + '</small></div>';
      out += '</div>';

      out += '<h2>' + esc(sc.heading || 'Một phút nhìn lại cùng nhân vật') + '</h2>';
      if (sc.quote) {
        out += '<div class="reflect-quote">' + esc(sc.quote) + '</div>';
      }
      out += '<p class="reflect-prompt">' + esc(sc.prompt || 'Nếu gặp tình huống tương tự tuần này, em sẽ thử đổi một điểm nhỏ nào trước tiên?') + '</p>';
      out += '<textarea class="reflect-input" id="reflect-note" placeholder="Ghi nhanh một dòng cho riêng em (không chấm điểm, chỉ lưu trên trình duyệt của máy này)...">' + esc(savedText) + '</textarea>';
      out += '<div class="reflect-saved" id="reflect-saved">' + (savedText ? '✓ Đã lưu ghi chú trên máy của em.' : '') + '</div>';

      out += '<div class="reflect-actions">';
      if (epIdx < data.episodes.length - 1) {
        out += '<button type="button" class="btn btn-warm" id="btn-reflect-next">Đọc mẩu kế tiếp →</button>';
      }
      out += '<a class="btn btn-ghost" href="index.html">Về danh mục 4 bộ truyện</a>';
      out += '</div>';
      out += '</div>';
      return out;
    }

    function bindEvents(ep, sc) {
      var pills = root.querySelectorAll('.ep-pill');
      pills.forEach(function (btn) {
        btn.addEventListener('click', function () {
          epIdx = parseInt(btn.getAttribute('data-ep'), 10) || 0;
          sceneIdx = 0;
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      var prev = document.getElementById('btn-prev');
      if (prev) {
        prev.addEventListener('click', goPrev);
      }

      var next = document.getElementById('btn-next');
      if (next) {
        next.addEventListener('click', goNext);
      }

      var nextEp = document.getElementById('btn-next-ep');
      if (nextEp) {
        nextEp.addEventListener('click', goNextEpisode);
      }

      var reflectNext = document.getElementById('btn-reflect-next');
      if (reflectNext) {
        reflectNext.addEventListener('click', goNextEpisode);
      }

      var choiceBtns = root.querySelectorAll('.choice-btn');
      choiceBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-choice'), 10);
          selectedChoices[ep.id + ':' + sceneIdx] = idx;
          render();
        });
      });

      var choiceCont = document.getElementById('btn-choice-continue');
      if (choiceCont) {
        choiceCont.addEventListener('click', goNext);
      }

      var noteEl = document.getElementById('reflect-note');
      if (noteEl) {
        noteEl.addEventListener('input', function () {
          state.notes[epDoneKey(ep)] = noteEl.value;
          saveState(state);
          var savedEl = document.getElementById('reflect-saved');
          if (savedEl) savedEl.textContent = noteEl.value.trim() ? '✓ Đã tự động lưu trên máy của em.' : '';
        });
      }
    }

    function goPrev() {
      if (sceneIdx > 0) {
        sceneIdx--;
        render();
      } else if (epIdx > 0) {
        epIdx--;
        sceneIdx = data.episodes[epIdx].scenes.length - 1;
        render();
      }
    }

    function goNext() {
      var ep = data.episodes[epIdx];
      if (sceneIdx < ep.scenes.length - 1) {
        sceneIdx++;
        render();
        var card = root.querySelector('.stage-card');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else if (epIdx < data.episodes.length - 1) {
        goNextEpisode();
      }
    }

    function goNextEpisode() {
      if (epIdx < data.episodes.length - 1) {
        epIdx++;
        sceneIdx = 0;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }

    document.addEventListener('keydown', function (ev) {
      var tag = (ev.target && ev.target.tagName || '').toLowerCase();
      if (tag === 'textarea' || tag === 'input') return;
      if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        goNext();
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        goPrev();
      }
    });

    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    detectEmbed();
    if (window.COMIC_CATALOG) initHub();
    if (window.COMIC_DATA) initReader();
  });
})();

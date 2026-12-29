/* Xoay Chiều – Agility Lab · js/ngon-ngu.js
   Song ngữ Việt / Anh cho phần khung giao diện và trang chủ.
   Nạp SAU data/noi-dung.js và TRƯỚC js/common.js.
   Lựa chọn ngôn ngữ lưu trên máy (localStorage, khóa "xc-ngon-ngu"). */
(function () {
  'use strict';
  var KHOA = 'xc-ngon-ngu';
  var ngonNgu = 'vi';
  try { if (localStorage.getItem(KHOA) === 'en') ngonNgu = 'en'; } catch (e) {}
  try { document.documentElement.lang = ngonNgu === 'en' ? 'en' : 'vi'; } catch (e) {}

  /* Chuỗi giao diện: [tiếng Việt, English] */
  var CHU = {
    'home.sub': ['Trang chủ', 'Home page'],
    'nav.hoclieu': ['Học liệu mở', 'Open resources'],
    'nav.phanhe': ['9 phân hệ', '9 modules'],
    'nav.tour': ['Trải nghiệm ngay', 'Start tour'],
    'nav.tourSub': ['Tham quan nhanh 9 phân hệ', 'Quick tour of the 9 modules'],
    'nut.tour': ['▶ Trải nghiệm ngay', '▶ Start tour'],
    'nut.menu': ['☰ Phân hệ', '☰ Explore'],
    'nut.close': ['✕ Đóng', '✕ Close'],
    'nn.doi': ['🌐 English', '🌐 Tiếng Việt'],
    'nn.doiDay': ['🌐 Chuyển sang English', '🌐 Switch to Vietnamese'],
    'nn.aria': ['Chuyển sang tiếng Anh', 'Switch to Vietnamese'],

    'chan.phanhe': ['Phân hệ', 'Modules'],
    'chan.hoclieu': ['Học liệu mở', 'Open resources'],
    'chan.duan': ['Dự án', 'Project'],
    'chan.lantoa': ['Lan toả, cuộc thi', 'Outreach & contests'],
    'chan.fanpage': ['Fanpage Xoay Chiều ↗', 'Xoay Chiều Fanpage ↗'],
    'chan.riengTu': ['Website không thu thập thông tin cá nhân. Câu trả lời phản tư trên website chỉ lưu trong trình duyệt của máy đang dùng.', 'This website does not collect personal information. Reflections written on the website are stored only in the browser on this device.'],

    'nhap.dangXem': ['Đang xem BẢN NHÁP từ trang Quản trị (chỉ trên máy này).', 'Viewing a DRAFT from the Admin page (this device only).'],
    'nhap.bo': ['Bỏ bản nháp', 'Discard draft'],
    'ngoaituyen': ['Đang ngoại tuyến: truyện, phim MP4, thẻ trạm, lịch vẫn dùng được. Nhật ký và video YouTube cần Internet.', 'You are offline: comics, MP4 films, debate cards and the planner still work. The journal and YouTube videos need the internet.'],

    'cc.ten.0': ['THỬ', 'TRY'],
    'cc.ten.1': ['NGHĨ', 'THINK'],
    'cc.ten.2': ['NỐI', 'CONNECT'],
    'cc.ten.3': ['CHIA SẺ', 'SHARE'],
    'cc.truc.1': ['GIỮ', 'HOLD'],
    'cc.truc.2': ['TRỤC', 'AXIS'],
    'cc.aria': ['Chong chóng bốn cánh Thử, Nghĩ, Nối, Chia sẻ, tâm Giữ trục', 'Four-blade pinwheel: Try, Think, Connect, Share; centre: Hold the axis'],

    'tour.chao': ['Chào mừng đến Agility Lab! Chong chóng ở trung tâm: bốn cánh THỬ, NGHĨ, NỐI, CHIA SẺ quay quanh trục GIỮ TRỤC. Bấm vào từng cánh để xem.', 'Welcome to Agility Lab! At the centre is a pinwheel: four blades — TRY, THINK, CONNECT, SHARE — turn around the axis HOLD THE AXIS. Click each blade to learn more.'],
    'tour.het': ['Hết chuyến tham quan. Các phân hệ đều mở tự do, không khoá theo tuần. Chúc bạn khám phá vui!', 'That is the end of the tour. All modules are open freely, with no weekly locks. Enjoy exploring!'],
    'tour.truoc': ['‹', '‹'],
    'tour.tiep': ['Tiếp ›', 'Next ›'],
    'tour.ket': ['Kết thúc', 'Finish'],
    'tour.thoat': ['Thoát', 'Exit'],
    'tour.bat': ['Trải nghiệm ngay', 'Start tour'],

    'nk.mo': ['Mở nhật ký phản tư', 'Open reflection journal'],
    'nk.moApp': ['Mở Agility Journal', 'Open Agility Journal'],
    'nk.ghi': ['Ghi vào nhật ký phản tư', 'Save to reflection journal'],
    'nk.tieuDe': ['📔 Nhật ký phản tư Xoay Chiều', '📔 Xoay Chiều Reflection Journal'],
    'nk.tabMoi': ['Mở tab mới ↗', 'Open in new tab ↗'],
    'nk.dong': ['✕ Đóng', '✕ Close'],
    'nk.aria': ['Nhật ký phản tư', 'Reflection journal'],

    'xem.vua': ['Vừa màn hình', 'Fit screen'],
    'xem.dong': ['✕ Đóng', '✕ Close'],
    'xem.truoc': ['Trang trước', 'Previous page'],
    'xem.sau': ['Trang sau', 'Next page'],
    'xem.trang': ['Trang ', 'Page '],
    'xem.hoi': ['Câu hỏi phản tư', 'Reflection questions'],

    'tc.kicker': ['🌿 Dự án KHKT · Học sinh THPT Lạng Sơn', '🌿 Science & engineering project · High-school students in Lạng Sơn'],
    'tc.moHinh': ['Mô hình chong chóng', 'The pinwheel model'],
    'tc.ghiChu': ['Dành cho khách tham quan và Ban giám khảo: “Trải nghiệm ngay” dẫn đi nhanh qua 9 phân hệ.', 'For visitors and judges: “Start tour” takes you quickly through the nine modules.'],
    'tc.ccTitle': ['Bấm vào cánh để xem, bấm tâm để quay', 'Click a blade to read more; click the centre to spin'],

    'tc.s1.mu': ['Phòng thí nghiệm học tập linh hoạt', 'A flexible learning laboratory'],
    'tc.s1.h2': ['Một hệ sinh thái giáo dục mở', 'An open educational ecosystem'],
    'tc.s1.kn': ['Năng lực linh hoạt trong học tập', 'Learning agility'],
    'tc.s1.mucTieu': ['🎯 Mục tiêu', '🎯 Goals'],

    'tc.s2.mu': ['Nền tảng khoa học', 'Scientific foundations'],
    'tc.s2.h2': ['Bốn cánh để đổi cách, một trục để giữ mục tiêu', 'Four blades for changing course, one axis for holding your goal'],
    'tc.s2.nam': ['Năm thành tố của năng lực linh hoạt', 'Five facets of learning agility'],
    'tc.s2.thanhTo': ['Thành tố ', 'Facet '],

    'tc.s3.mu': ['Hai lớp của Agility Lab', 'Two layers of Agility Lab'],
    'tc.s3.h2': ['Khám phá tự do, và một chương trình can thiệp 4 tuần riêng', 'Open exploration, and a separate four-week intervention'],
    'tc.s3.a.h3': ['🧭 Không gian khám phá mở', '🧭 Open exploration space'],
    'tc.s3.a.p': ['Agility Test, Challenge, Comics, Cinema, Debate, Everyday và Teacher mở tự do: không bắt buộc làm theo tuần, không khoá học liệu theo tiến độ. Học sinh, thầy cô và khách tham quan chọn bất kì phân hệ nào để bắt đầu.', 'Agility Test, Challenge, Comics, Cinema, Debate, Everyday and Teacher are open to all: no weekly schedule, no materials locked behind progress. Students, teachers and visitors can start with any module.'],
    'tc.s3.b.h3': ['📔 Chương trình can thiệp 4 tuần', '📔 The four-week intervention programme'],
    'tc.s3.b.p1': ['Chỉ nằm trong ', 'Lives only in the '],
    'tc.s3.b.p2': [': bốn tuần, mỗi tuần một thành tố, lồng vào tiết học, ghi nhật ký bằng mã ẩn danh. Số liệu nghiên cứu ở ', ': four weeks, one facet per week, embedded in lessons, logged under an anonymous code. The research data in '],
    'tc.s3.b.p3': [' là của chương trình này, không phải đánh giá hiệu quả của toàn bộ hệ sinh thái.', ' come from this programme, not from an evaluation of the whole ecosystem.'],

    'tc.hl.mu': ['Học liệu mở', 'Open resources'],
    'tc.hl.h2': ['Học liệu tương tác cho lớp học Ngữ văn', 'Interactive resources for the Literature classroom'],
    'tc.hl.p': ['Mười bộ học liệu tương tác: đọc ngữ liệu, đọc đề Cao khảo Trung Quốc, tranh biện, đối thoại với nhà tư tưởng, đối thoại với tác phẩm kinh điển, chuyển thể văn học, luyện viết thư theo chủ đề UPU, ngắm tranh danh hoạ và tham quan phòng tranh 3D. Học sinh làm trực tiếp trên trình duyệt, bài viết lưu trên máy; một số học liệu mở bằng đường dẫn riêng trong thời gian thực nghiệm.', 'Ten interactive resource sets: read texts, explore China’s Gaokao essay prompts, debate, talk with thinkers and with characters from literary classics, adapt a work into another art form, practise UPU letter writing, look closely at great paintings and walk through a 3D gallery. Students work directly in the browser and their writing is saved on the device; some resources open through a private link during the trial period. (The linked resource pages are currently in Vietnamese.)'],

    'tc.lt.mu': ['Lan toả', 'Outreach'],
    'tc.lt.h2': ['Fanpage, cuộc thi và hoạt động', 'Fanpage, contests and activities'],
    'tc.lt.fanpage': ['Fanpage Xoay Chiều', 'Xoay Chiều Fanpage'],
    'tc.lt.fanpageP': ['Phim, truyện, cuộc thi tranh biện đổi phe và các hoạt động mới.', 'Films, comics, the switch-side debate contest and new activities.'],
    'tc.lt.open': ['Mở Fanpage ↗', 'Open Fanpage ↗'],
    'tc.lt.wait': ['Chờ cập nhật đường dẫn Fanpage', 'Fanpage link coming soon'],
    'tc.lt.xem': ['Lan toả: hoạt động và cuộc thi', 'Outreach: activities and contests'],

    'tc.cta.h2': ['Sẵn sàng xoay chiều?', 'Ready to turn things around?']
  };

  var EN = {
    caiDat: {
      dinhDanh: 'A flexible learning laboratory',
      slogan: 'Try new ways – Think differently – Learn without limits',
      moTaNgan: 'An open, online flexible-learning laboratory: an open educational ecosystem that supports the long-term development of learning agility for high-school students, beyond the four-week intervention',
      thongDiep: 'Change your approach when there is reason to, but keep hold of your learning goal.',
      khauHieu: 'Switch sides to understand – Hold your axis to stay steady',
      dongChanTrang: 'A science and engineering project by high-school students in Lạng Sơn, Vietnam. Materials are for educational use.'
    },
    gioiThieu: {
      vanDe: 'New curricula, AI tools and ways of learning are changing fast. Students need to learn from experience and adapt, yet many are still used to a single way of studying, hesitant with unfamiliar tasks, reluctant to hear other views, and quick to look for someone to blame when results fall short.',
      khaiNiem: 'Learning agility is the willingness and ability to learn from experience, connect and transfer what has been learned to new situations, adapt to change and still achieve results when things get hard.',
      mucTieu: [
        'Organise systematic experiences of the five facets of learning agility for students over four weeks, embedded in regular lessons.',
        'Build a habit of reflection: try, rethink, connect to life, make a product, share, and self-assess.',
        'Keep evidence of each student’s learning process (under an anonymous code) instead of relying on a single test.',
        'Build an ecosystem of materials (comics, films, debate cards, planners, a journal app) that teachers can easily reuse.'
      ],
      namMat: [
        { ten: 'Self-awareness', moTa: 'Understand your own strengths, weaknesses and ways of learning.' },
        { ten: 'Cognitive flexibility', moTa: 'Look at a problem from several sides and connect events to one another.' },
        { ten: 'Interpersonal flexibility', moTa: 'Learn from classmates, teachers and perspectives different from your own.' },
        { ten: 'Change flexibility', moTa: 'Dare to try a new approach and treat new experiences as chances to learn.' },
        { ten: 'Outcome flexibility', moTa: 'Turn results, including disappointing ones, into lessons for next time.' }
      ],
      canh: [
        { ten: 'TRY', moTa: 'Attempt the task before seeing any hints; hints open gradually when you get stuck.' },
        { ten: 'THINK', moTa: 'Three reflection questions: Where did I get stuck? Why did I think I understood? What will I do next time?' },
        { ten: 'CONNECT', moTa: 'Link what you have just learned to other subjects or to life around you.' },
        { ten: 'SHARE', moTa: 'Talk with a classmate, place different perspectives side by side, then assess yourself.' }
      ],
      truc: { ten: 'HOLD THE AXIS', moTa: 'By all means change your approach, but never forget what you are learning for.' }
    },
    phanHe: {
      test: { vi: 'Explore the five facets of learning agility', moTa: 'Learn about the five facets of learning agility and how the project’s scale is structured.' },
      journal: { vi: 'The Xoay Chiều reflection journal', moTa: 'The reflection journal app and the four-week intervention programme.' },
      challenge: { vi: 'Games and situation challenges', moTa: 'Choose a response, receive new information, adjust your plan.' },
      comics: { vi: 'Comics library', moTa: 'Four interactive branching comics, “Overthrowing King Rut”, and project photo albums.' },
      cinema: { vi: 'Animated films for learning', moTa: 'A three-chapter animated film with reflection questions.' },
      debate: { vi: 'Debate cards and switch-side debate', moTa: 'Draw a card, flip it, pick sides, start the timer, switch sides and reflect.' },
      everyday: { vi: 'Planner, notebooks and publications', moTa: 'Everyday learning materials: the 2027 desk planner, notebooks, pinwheels, posters.' },
      research: { vi: 'Research findings and evidence', moTa: 'Data from the four-week intervention programme, kept separate from evidence about the wider ecosystem.' },
      teacher: { vi: 'Teacher resources and guides', moTa: 'Implementation plan, contest rules, scoring rubrics, debate cards and downloadable documents.' }
    },
    hocLieu: {
      'ngu-lieu-tia-sang.html': { ten: 'Readings from Tia Sáng', moTa: '20 social-argument texts from Tia Sáng, filterable by theme, with essay prompts.' },
      'ngu-lieu-goc-nhin.html': { ten: 'Readings from Góc nhìn', moTa: '20 social-argument texts from VnExpress’s Góc nhìn section.' },
      'tram-tranh-bien-ngu-van.html': { ten: 'Vietnamese Literature Debate Stations', moTa: '13 interactive stations: read a text, pick a side, write reasons, switch sides.' },
      'hoc-lieu-cao-khao.html': { ten: 'Reading China’s Gaokao essay prompts', moTa: 'Six short self-study sessions on the Gaokao Chinese exam, 44 essay prompts from 2000–2026, 8 practice prompts.' },
      'doi-thoai-triet-gia.html': { ten: 'Dialogues with Thinkers', moTa: 'Seven round tables with three thinkers from East, West and Vietnam, linked to Gaokao essay prompts.' },
      'doi-thoai-tac-pham-kinh-dien.html': { ten: 'Dialogues with Literary Classics', moTa: '15 dialogue rooms: each pairs a literary work or film with three characters to question, hear and argue with.' },
      'xuong-chuyen-the-van-hoc.html': { ten: 'Literary Adaptation Workshop', moTa: 'Ten tasks for adapting a work into another art form or writing an alternative ending; drafts and journal are saved on the device.' },
      'hoc-lieu-viet-thu-upu/index.html': { ten: 'Letter Writing, a Twist', moTa: '41 UPU international letter-writing topics: write a first draft, read award-winning letters from the same year, do a twist task and write a second draft.' },
      'phong-tranh-3d/index.html': { ten: '3D Gallery: What do you see in a masterpiece?', moTa: 'Walk through a 3D gallery of 18 world masterpieces: move around the room, open a painting, write your response and save your work.' },
      'tranh-danh-hoa-tuong-tac/index.html': { ten: 'What do you see in a masterpiece?', moTa: 'An interactive sheet on 18 world masterpieces: observe, write your response, save your work.' }
    },
    hoatDong: [
      { tieuDe: 'Switch-Side Debate Contest', moTa: 'Poster launching the project’s debate contest.' },
      { tieuDe: 'Most-loved video (online qualifier)', moTa: 'Fanpage vote results, figures closed at 12:29 on 6 December 2026.' },
      { tieuDe: 'Semi-final pairing draw results', moTa: 'Pair 1: 10E1 vs 10D3. Pair 2: 11E1 vs 11E3.' },
      { tieuDe: 'Semi-finals', moTa: 'See you with the teams and readers at the semi-finals.' },
      { tieuDe: 'Switch-side debate: understanding both positions', moTa: 'A summary of the switch-side debate method.' },
      { tieuDe: 'Xoay Chiều Festival on the Fanpage', moTa: 'A visual for the Fanpage and the Xoay Chiều Festival.' },
      { tieuDe: 'Many views at Station 10', moTa: 'An example of a chain of responses at one debate station.' }
    ]
  };

  window.XC_NN = {
    get: function () { return ngonNgu; },
    en: function () { return ngonNgu === 'en'; },
    dat: function (l) { ngonNgu = (l === 'en') ? 'en' : 'vi'; try { localStorage.setItem(KHOA, ngonNgu); } catch (e) {} },
    t: function (k) { var v = CHU[k]; return v ? (ngonNgu === 'en' ? v[1] : v[0]) : k; },
    enData: EN
  };
})();

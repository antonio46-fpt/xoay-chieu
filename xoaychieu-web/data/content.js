/* =====================================================================
   NỘI DUNG WEBSITE XOAY CHIỀU
   - Có thể sửa trực tiếp tệp này, HOẶC dùng trang quản trị (admin.html)
     để sửa bằng biểu mẫu rồi bấm "Tải về content.js" và thay tệp này.
   - Mục nào có  demo: true  là NỘI DUNG MẪU, sẽ hiện nhãn "Bản mẫu".
     Khi thay bằng sản phẩm thật, đổi thành  demo: false.
   - Ảnh / PDF / video thật: chép vào thư mục media/... rồi ghi đường dẫn,
     ví dụ "media/truyen/tap1/trang-01.jpg".
   ===================================================================== */
window.XC_CONTENT = {

  /* ---------------- AGILITY LAB: ĐỊNH VỊ & 9 PHÂN HỆ ----------------
     route: địa chỉ trang (không đổi). blade: cánh chong chóng gắn nhiều nhất. */
  lab: {
    name: "XOAY CHIỀU – AGILITY LAB",
    identity: "Phòng thí nghiệm học tập linh hoạt",
    slogan: "Thử cách mới – Nghĩ khác đi – Học không giới hạn",
    intro: "Agility Lab là phòng thí nghiệm học tập linh hoạt trực tuyến – một hệ sinh thái giáo dục mở giúp học sinh phát triển năng lực học tập linh hoạt lâu dài. Mọi không gian đều mở: em tự do khám phá theo nhu cầu, không cần đi theo tuần, không bị khóa học liệu.",
    programNote: "Chương trình can thiệp 4 tuần là một nghiên cứu có kiểm soát đặt bên trong Agility Journal. Kết quả nghiên cứu của chương trình 4 tuần được trình bày riêng, không đồng nhất với hiệu quả của toàn bộ hệ sinh thái Agility Lab."
  },
  modules: [
    { key: "test", short: "Khảo sát",      route: "khao-sat",  en: "Agility Test",      vi: "Khảo sát & khám phá năng lực",       icon: "🧪", color: "#2F6FD0", blade: "NGHĨ",     desc: "Khám phá 5 thành tố năng lực linh hoạt và tham gia khảo sát theo thang đo khoa học." },
    { key: "journal", short: "Nhật ký",   route: "nhat-ky",   en: "Agility Journal",   vi: "Nhật ký phản tư & hành trình 4 tuần", icon: "📔", color: "#0F8B8D", blade: "GIỮ TRỤC", desc: "Ứng dụng nhật ký phản tư Xoay Chiều và chương trình can thiệp 4 tuần." },
    { key: "challenge", short: "Thử thách", route: "challenge", en: "Agility Challenge", vi: "Thử thách tình huống",               icon: "🎯", color: "#7A4FB5", blade: "THỬ",      desc: "Trò chơi tình huống tương tác: chọn, nhận phản hồi, đón dữ kiện mới và điều chỉnh." },
    { key: "comics", short: "Truyện tranh",    route: "truyen",    en: "Agility Comics",    vi: "Truyện tranh Lật đổ ông vua Lối Mòn", icon: "📚", color: "#E8702A", blade: "NGHĨ",     desc: "Thư viện truyện tranh: đọc từng trang, phóng to, phản tư sau mỗi tập." },
    { key: "cinema", short: "Rạp phim",    route: "phim",      en: "Agility Cinema",    vi: "Rạp phim hoạt hình",                 icon: "🎬", color: "#2F6FD0", blade: "NGHĨ",     desc: "Phim hoạt hình giáo dục kèm câu hỏi suy ngẫm và năng lực tương ứng." },
    { key: "debate", short: "Tranh biện",    route: "the-tram",  en: "Agility Debate",    vi: "Thẻ trạm & tranh biện đổi phe",      icon: "🃏", color: "#D79F00", blade: "NỐI",      desc: "Bốc thẻ, nhận vai, đếm giờ, đổi phe và xây dựng lập luận đối lập." },
    { key: "everyday", short: "Ấn phẩm",  route: "an-pham",   en: "Agility Everyday",  vi: "Lịch, vở & ấn phẩm hằng ngày",       icon: "📅", color: "#E8702A", blade: "GIỮ TRỤC", desc: "Lịch để bàn 2027, vở, sổ tay, móc khóa – nhắc nhở linh hoạt mỗi ngày." },
    { key: "research", short: "Nghiên cứu",  route: "ket-qua",   en: "Agility Research",  vi: "Nghiên cứu & minh chứng khoa học",   icon: "📊", color: "#1E2A2F", blade: "CHIA SẺ",  desc: "Kết quả nghiên cứu can thiệp 4 tuần, thống kê mô tả và minh chứng." },
    { key: "teacher", short: "Giáo viên",   route: "giao-vien", en: "Agility Teacher",   vi: "Không gian giáo viên",               icon: "👩‍🏫", color: "#0F8B8D", blade: "CHIA SẺ",  desc: "Học liệu, sổ tay, rubric và hướng dẫn triển khai dành cho giáo viên." }
  ],

  /* Lộ trình "Trải nghiệm ngay" cho khách tham quan & Ban giám khảo (khoảng 8–10 phút) */
  tour: [
    { route: "",          tip: "Mô hình chong chóng: chạm từng cánh THỬ – NGHĨ – NỐI – CHIA SẺ và tâm GIỮ TRỤC." },
    { route: "khao-sat",  tip: "Agility Test: 5 thành tố năng lực và phiếu khảo sát 3 lần đo (đang ở chế độ demo, chờ nguyên văn phiếu)." },
    { route: "nhat-ky",   tip: "Agility Journal: mở ứng dụng nhật ký thật của dự án và xem chương trình can thiệp 4 tuần." },
    { route: "challenge", tip: "Agility Challenge: chọn một tình huống, xem dữ kiện mới xuất hiện và điều chỉnh phương án." },
    { route: "truyen",    tip: "Agility Comics: bấm \"Đọc truyện\", vuốt hoặc bấm › để lật trang, cuối tập có câu hỏi phản tư." },
    { route: "phim",      tip: "Agility Cinema: danh sách phim và câu hỏi suy ngẫm theo năng lực." },
    { route: "the-tram",  tip: "Agility Debate: bấm \"Bốc thăm\", chạm để lật thẻ, chạy đồng hồ rồi bấm ĐỔI PHE." },
    { route: "an-pham",   tip: "Agility Everyday: xem trước lịch để bàn 2027 đủ 12 tháng." },
    { route: "ket-qua",   tip: "Agility Research: dashboard nghiên cứu can thiệp 4 tuần (hiện là dữ liệu minh họa) và phần hệ sinh thái tách riêng." },
    { route: "giao-vien", tip: "Agility Teacher: kế hoạch, rubric, tài liệu tải về và in bộ thẻ trạm." }
  ],

  /* Mô tả 5 thành tố (dùng ở Agility Test) – tên thành tố theo cấu trúc thang đo */
  competencies: [
    { key: "TNT", name: "Tự nhận thức",       color: "#0F8B8D", desc: "Hiểu điểm mạnh, giới hạn và thói quen học tập của bản thân; nhận ra khi nào mình đang đi theo lối mòn.", challenge: "tu-nhan-thuc" },
    { key: "LTD", name: "Linh hoạt tư duy",    color: "#D79F00", desc: "Nhìn một vấn đề từ nhiều góc độ, thử nhiều cách tiếp cận, chuyển ý tưởng từ tình huống này sang tình huống khác.", challenge: "tu-duy" },
    { key: "LCN", name: "Linh hoạt con người", color: "#E8702A", desc: "Lắng nghe, học hỏi từ người khác, hợp tác với người có quan điểm khác mình.", challenge: "con-nguoi" },
    { key: "LTT", name: "Linh hoạt thay đổi",  color: "#2F6FD0", desc: "Thích ứng khi hoàn cảnh thay đổi, điều chỉnh kế hoạch dựa trên căn cứ mà vẫn giữ mục tiêu.", challenge: "thay-doi" },
    { key: "LKQ", name: "Linh hoạt kết quả",   color: "#7A4FB5", desc: "Dùng phản hồi và kết quả chưa như ý để cải tiến sản phẩm, đạt kết quả tốt hơn ở lần sau.", challenge: "ket-qua" }
  ],

  /* ---------------- TRANG CHỦ ---------------- */
  home: {
    problem: "Nhiều học sinh THPT khi gặp khó khăn trong học tập thường lặp lại một cách học quen thuộc dù cách đó không còn hiệu quả (\"lối mòn\"), hoặc ngược lại, thay đổi liên tục mà không có căn cứ và đánh mất mục tiêu. Dự án tìm cách giúp học sinh biết khi nào nên đổi cách, đổi dựa trên căn cứ nào và giữ vững mục tiêu học tập ra sao.",
    question: "Một chuỗi hoạt động trải nghiệm 4 tuần theo mô hình chong chóng THỬ – NGHĨ – NỐI – CHIA SẺ, xoay quanh trục GIỮ MỤC TIÊU, có giúp phát triển năng lực linh hoạt trong học tập (learning agility) của học sinh THPT tại Lạng Sơn hay không?",
    goals: [
      "Xây dựng mô hình chong chóng Xoay Chiều phát triển năng lực linh hoạt trong học tập cho học sinh THPT.",
      "Xây dựng Agility Lab – hệ sinh thái học liệu mở gồm 9 không gian khám phá, sử dụng lâu dài, không giới hạn trong một chương trình.",
      "Tổ chức chương trình can thiệp 4 tuần (trong Agility Journal), đo lường bằng thang Learning Agility Scale qua 3 lần đo.",
      "Chia sẻ mô hình và tài liệu để giáo viên, nhà trường khác có thể nhân rộng."
    ]
  },

  /* Mô hình chong chóng: 4 cánh + trục */
  pinwheel: [
    { key: "thu",  name: "THỬ",      color: "#0F8B8D", desc: "Dám thử một cách học mới, chấp nhận chưa đúng ngay từ lần đầu.", question: "Lần này mình sẽ thử điều gì khác?" },
    { key: "nghi", name: "NGHĨ",     color: "#F2B705", desc: "Dừng lại quan sát kết quả, tìm căn cứ: cách nào hiệu quả, vì sao.", question: "Căn cứ nào cho thấy cách cũ chưa ổn?" },
    { key: "noi",  name: "NỐI",      color: "#E8702A", desc: "Kết nối với bạn bè, thầy cô, góc nhìn khác để mở rộng phương án.", question: "Ai có thể cho mình một góc nhìn khác?" },
    { key: "chia", name: "CHIA SẺ",  color: "#2F6FD0", desc: "Chia sẻ điều học được, nhận phản hồi để hoàn thiện bản tiếp theo.", question: "Mình sẽ chia sẻ bài học này với ai?" }
  ],
  axis: { name: "GIỮ TRỤC", desc: "Trục chong chóng là mục tiêu học tập. Cánh có thể xoay theo gió, nhưng trục thì đứng vững: đổi cách khi có căn cứ, không đổi mục tiêu." },

  /* ---------------- HÀNH TRÌNH 4 TUẦN ---------------- */
  journey: [
    {
      week: 1, competency: "Tự nhận thức", title: "Hộp thư triết học", color: "#0F8B8D",
      goal: "Học sinh nhận diện thói quen học tập, điểm mạnh và \"lối mòn\" của bản thân.",
      tasks: [
        "Viết một lá thư gửi \"Hộp thư triết học\": Điều gì khiến mình khó thay đổi cách học?",
        "Đọc tập truyện 1 và trả lời câu hỏi phản tư.",
        "Ghi nhật ký phản tư cuối tuần: Mình đang học theo lối mòn nào?"
      ],
      materials: ["truyen:tap-1", "phim:phim-1", "challenge:tu-nhan-thuc"]
    },
    {
      week: 2, competency: "Linh hoạt thay đổi", title: "Sản phẩm sáng tạo", color: "#F2B705",
      goal: "Học sinh thử một cách học mới và tạo sản phẩm sáng tạo bản 1.",
      tasks: [
        "Chọn một nội dung khó, thử ít nhất 2 cách học khác nhau.",
        "Tạo sản phẩm sáng tạo bản 1 (sơ đồ, video ngắn, mô hình, truyện tranh...).",
        "Ghi nhật ký: Cách mới khác cách cũ ở đâu? Căn cứ nào để giữ hay bỏ?"
      ],
      materials: ["truyen:tap-2", "phim:phim-2", "challenge:thay-doi"]
    },
    {
      week: 3, competency: "Linh hoạt con người và tư duy", title: "Tranh biện đổi phe", color: "#E8702A",
      goal: "Học sinh lập luận từ nhiều phía, biết lắng nghe và đổi lập trường khi có lý lẽ thuyết phục.",
      tasks: [
        "Tham gia trạm nghị luận: bốc thẻ, nhận vai, tranh biện.",
        "Đổi phe giữa giờ và xây dựng lập luận cho phía đối lập.",
        "Ghi nhật ký: Lý lẽ nào của bạn khác làm mình nghĩ lại?"
      ],
      materials: ["the-tram", "truyen:tap-3", "challenge:tu-duy", "challenge:con-nguoi"]
    },
    {
      week: 4, competency: "Linh hoạt kết quả", title: "Sửa sản phẩm bản 2 và triển lãm", color: "#2F6FD0",
      goal: "Học sinh dùng phản hồi để cải tiến sản phẩm bản 2 và chia sẻ hành trình tại triển lãm.",
      tasks: [
        "Nhận phản hồi từ bạn bè và thầy cô về sản phẩm bản 1.",
        "Sửa thành sản phẩm bản 2, ghi rõ đã thay đổi gì và vì sao.",
        "Trưng bày tại triển lãm, kể lại hành trình xoay chiều của mình."
      ],
      materials: ["truyen:tap-4", "phim:phim-3", "challenge:ket-qua"]
    }
  ],

  /* ---------------- TRUYỆN TRANH ----------------
     pages: danh sách ảnh từng trang (jpg/png/webp). Để trống [] thì web dùng trang minh họa tạm.
     pdf:   đường dẫn PDF nếu có (ví dụ "media/truyen/tap-1.pdf").
     cover: ảnh bìa (để trống thì web tự vẽ bìa tạm). */
  comicSeries: {
    title: "Lật đổ ông vua Lối Mòn",
    intro: "Bộ truyện kể về những học sinh xứ Lạng cùng nhau thoát khỏi vương quốc của ông vua Lối Mòn – nơi mọi người chỉ được học theo một cách duy nhất, dù cách đó không còn hiệu quả."
  },
  comics: [
    {
      id: "tap-1", demo: true, title: "Tập 1: Vương quốc Lối Mòn", competency: "Tự nhận thức",
      summary: "Minh mở mắt và thấy mình lạc vào vương quốc nơi ai cũng học thuộc lòng y hệt nhau. Lần đầu tiên, cậu tự hỏi: mình đang học vì điều gì?",
      cover: "", pdf: "", pages: [],
      demoPanels: ["Minh lại thức khuya chép bài, chép mãi mà không nhớ.", "Một cánh cổng hiện ra: VƯƠNG QUỐC LỐI MÒN.", "Ông vua ra lệnh: \"Chỉ học một cách! Không ai được hỏi vì sao!\"", "Minh tự hỏi: \"Cách này có thật sự giúp mình không?\""],
      questions: ["Em có đang lặp lại một cách học nào dù thấy nó không hiệu quả?", "Điều gì khiến em khó thay đổi cách học?", "Mục tiêu học tập thật sự của em trong học kỳ này là gì?"]
    },
    {
      id: "tap-2", demo: true, title: "Tập 2: Chiếc chong chóng của bà", competency: "Linh hoạt thay đổi",
      summary: "Bà của Lan ở Mẫu Sơn tặng cô một chiếc chong chóng bốn cánh: \"Gió đổi thì cánh xoay, nhưng trục phải vững.\" Lan bắt đầu thử những cách học mới.",
      cover: "", pdf: "", pages: [],
      demoPanels: ["Trên đỉnh Mẫu Sơn, gió thổi mạnh.", "Bà trao chiếc chong chóng: \"Trục là điều con muốn đạt được.\"", "Lan thử học Hóa bằng sơ đồ thay vì chép lại.", "Lần đầu chưa được, Lan ghi lại và thử tiếp."],
      questions: ["\"Trục\" trong việc học của em là gì?", "Em đã từng thử cách học mới nào? Kết quả ra sao?", "Khi cách mới chưa hiệu quả ngay, em làm gì?"]
    },
    {
      id: "tap-3", demo: true, title: "Tập 3: Cuộc tranh biện ở chợ Kỳ Lừa", competency: "Linh hoạt con người & tư duy",
      summary: "Giữa phiên chợ, hai nhóm bạn tranh luận nảy lửa. Bất ngờ, họ phải đổi phe và bảo vệ chính quan điểm mình vừa phản bác.",
      cover: "", pdf: "", pages: [],
      demoPanels: ["Phiên chợ Kỳ Lừa đông vui, các nhóm bạn tụ lại.", "\"Học nhóm chỉ tốn thời gian!\" – \"Không đúng!\"", "Trọng tài hô: \"ĐỔI PHE!\"", "Minh bất ngờ: \"Hóa ra phía bên kia cũng có lý...\""],
      questions: ["Lập luận nào của phía đối lập khiến em suy nghĩ lại?", "Đổi phe có giúp em hiểu vấn đề sâu hơn không? Vì sao?", "Khi nào em nên thay đổi quan điểm của mình?"]
    },
    {
      id: "tap-4", demo: true, title: "Tập 4: Bản 2 tốt hơn bản 1", competency: "Linh hoạt kết quả",
      summary: "Sản phẩm đầu tiên của nhóm bị góp ý nhiều. Thay vì nản, cả nhóm dùng phản hồi để làm bản 2 – và ông vua Lối Mòn bắt đầu lung lay.",
      cover: "", pdf: "", pages: [],
      demoPanels: ["Sản phẩm bản 1 nhận về nhiều góp ý.", "\"Mình bỏ cuộc thôi...\" – \"Không, mình sửa!\"", "Cả nhóm cùng làm bản 2 dựa trên phản hồi.", "Tại triển lãm, ngai vàng Lối Mòn sụp đổ!"],
      questions: ["Em đã cải tiến sản phẩm của mình như thế nào sau khi nhận góp ý?", "Điều gì khác biệt giữa bản 1 và bản 2?", "Em học được gì từ những lần chưa thành công?"]
    }
  ],

  /* ---------------- RẠP PHIM ----------------
     video: đường dẫn MP4 (ví dụ "media/phim/tap1.mp4") HOẶC liên kết YouTube (https://youtu.be/...)
     thumb: ảnh đại diện (để trống web tự vẽ). */
  films: [
    { id: "phim-1", demo: true, title: "Tập 1: Ngày lối mòn lên ngôi", competency: "Tự nhận thức", duration: "", video: "", thumb: "",
      summary: "Phim hoạt hình ngắn giới thiệu nhân vật và vấn đề \"học theo lối mòn\".",
      questions: ["Nhân vật nào giống em nhất? Vì sao?", "Em nhận ra thói quen học tập nào của bản thân qua phim?"] },
    { id: "phim-2", demo: true, title: "Tập 2: Gió đổi, trục vững", competency: "Linh hoạt thay đổi", duration: "", video: "", thumb: "",
      summary: "Nhân vật thử những cách học mới và học cách giữ mục tiêu khi mọi thứ thay đổi.",
      questions: ["Thay đổi nào trong phim dựa trên căn cứ rõ ràng?", "Em sẽ thử thay đổi điều gì trong tuần này?"] },
    { id: "phim-3", demo: true, title: "Tập 3: Triển lãm bản 2", competency: "Linh hoạt kết quả", duration: "", video: "", thumb: "",
      summary: "Hành trình từ sản phẩm bản 1 đến bản 2 và ngày triển lãm.",
      questions: ["Phản hồi nào giúp nhân vật tiến bộ nhiều nhất?", "Em muốn cải tiến sản phẩm nào của mình?"] }
  ],

  /* ---------------- THẺ TRẠM NGHỊ LUẬN ----------------
     Bộ thẻ mẫu – thay bằng bộ thẻ chính thức của dự án. */
  debateCardsDemo: true,
  debateCards: [
    { id: "t01", group: "Học tập", topic: "Học sinh nên được dùng trí tuệ nhân tạo (AI) khi làm bài tập về nhà.", pro: ["AI giúp giải thích nhanh chỗ chưa hiểu", "Rèn kỹ năng sử dụng công nghệ"], con: ["Dễ phụ thuộc, ngại suy nghĩ", "Khó đánh giá đúng năng lực thật"] },
    { id: "t02", group: "Học tập", topic: "Học nhóm hiệu quả hơn học một mình.", pro: ["Học được cách nghĩ khác", "Có động lực, giải thích cho nhau"], con: ["Dễ mất tập trung", "Có bạn ỷ lại"] },
    { id: "t03", group: "Học tập", topic: "Điểm số phản ánh đúng năng lực học tập của học sinh.", pro: ["Là thước đo khách quan, dễ so sánh", "Tạo động lực phấn đấu"], con: ["Không đo được sáng tạo, hợp tác", "Phụ thuộc phong độ một ngày"] },
    { id: "t04", group: "Học tập", topic: "Học thêm là cần thiết với học sinh THPT.", pro: ["Củng cố kiến thức, luyện thi", "Có người hướng dẫn sát"], con: ["Quá tải, thiếu thời gian tự học", "Hình thành thói quen thụ động"] },
    { id: "t05", group: "Linh hoạt", topic: "Kiên trì với một cách học tốt hơn là thường xuyên đổi cách học.", pro: ["Cần thời gian để thấy hiệu quả", "Đổi liên tục dễ mất phương hướng"], con: ["Cách không hiệu quả thì kiên trì là lãng phí", "Mỗi môn hợp với cách khác nhau"] },
    { id: "t06", group: "Linh hoạt", topic: "Thay đổi quan điểm khi tranh luận là biểu hiện của sự yếu kém.", pro: ["Cho thấy chuẩn bị chưa kỹ", "Dễ bị cho là thiếu lập trường"], con: ["Là dấu hiệu tư duy cởi mở", "Đổi theo căn cứ là trưởng thành"] },
    { id: "t07", group: "Linh hoạt", topic: "Thất bại là người thầy tốt nhất.", pro: ["Để lại bài học sâu sắc", "Rèn sức bền tâm lý"], con: ["Không phải thất bại nào cũng dạy điều tốt", "Có thể học từ người khác mà không cần thất bại"] },
    { id: "t08", group: "Đời sống", topic: "Học sinh nên được tự chọn môn học theo sở thích.", pro: ["Phát huy thế mạnh, đam mê", "Tăng hứng thú học tập"], con: ["Thiếu nền tảng toàn diện", "Sở thích tuổi học trò còn thay đổi"] },
    { id: "t09", group: "Đời sống", topic: "Mạng xã hội giúp học sinh học tập tốt hơn.", pro: ["Nhiều nhóm học, tài liệu hay", "Kết nối, hỏi đáp nhanh"], con: ["Gây xao nhãng, nghiện", "Thông tin thiếu kiểm chứng"] },
    { id: "t10", group: "Quê hương", topic: "Học sinh Lạng Sơn nên học về văn hóa địa phương nhiều hơn trong nhà trường.", pro: ["Gìn giữ bản sắc Tày, Nùng, Kinh...", "Gắn học tập với thực tiễn quê hương"], con: ["Chương trình đã nặng", "Có thể học qua hoạt động ngoại khóa"] },
    { id: "t11", group: "Đời sống", topic: "Nên đặt mục tiêu thật cao để nỗ lực hết mình.", pro: ["Tạo động lực lớn", "Dù chưa đạt vẫn tiến xa"], con: ["Dễ nản khi không đạt", "Mục tiêu vừa sức giúp tiến bộ đều"] },
    { id: "t12", group: "Học tập", topic: "Sửa sai một sản phẩm quan trọng hơn làm đúng ngay từ đầu.", pro: ["Quá trình sửa giúp hiểu sâu", "Thực tế ít ai đúng ngay lần đầu"], con: ["Làm đúng từ đầu tiết kiệm thời gian", "Có việc không có cơ hội sửa"] }
  ],
  debateReflection: [
    "Trước khi tranh biện, em đứng về phía nào? Sau khi đổi phe, quan điểm của em thay đổi ra sao?",
    "Lập luận mạnh nhất của phía đối lập là gì?",
    "Căn cứ nào đủ thuyết phục để em thay đổi (hoặc giữ) quan điểm?",
    "Mục tiêu chung mà cả hai phe đều hướng tới là gì?"
  ],

  /* ---------------- LỊCH & ẤN PHẨM ----------------
     type "calendar" sẽ tự hiển thị đủ 12 tháng năm 2027.
     previews: danh sách ảnh xem trước; pdf: tệp tải về; qr: ảnh QR (nếu để trống, web tự tạo QR dẫn tới PDF). */
  calendarMonths: [
    "Tháng 1 – THỬ: Năm mới, thử một cách học mới.",
    "Tháng 2 – GIỮ TRỤC: Tết đến, nhớ mục tiêu đã đặt.",
    "Tháng 3 – NGHĨ: Cách nào hiệu quả? Căn cứ ở đâu?",
    "Tháng 4 – NỐI: Hỏi một người bạn cách học của họ.",
    "Tháng 5 – CHIA SẺ: Kể lại một lần mình đã đổi cách.",
    "Tháng 6 – GIỮ TRỤC: Kỳ thi qua, mục tiêu vẫn còn.",
    "Tháng 7 – THỬ: Mùa hè – thử học điều chưa từng học.",
    "Tháng 8 – NGHĨ: Nhìn lại một năm học, viết ra 3 bài học.",
    "Tháng 9 – NỐI: Năm học mới, kết nối bạn mới.",
    "Tháng 10 – CHIA SẺ: Mùa hoa hồi – lan tỏa điều hay.",
    "Tháng 11 – THỬ: Bản 1 chưa tốt? Làm bản 2!",
    "Tháng 12 – GIỮ TRỤC: Đổi cách khi có căn cứ, giữ mục tiêu học tập."
  ],
  publications: [
    { id: "lich-2027", demo: true, type: "calendar", title: "Lịch để bàn Xoay Chiều 2027", desc: "Lịch để bàn 12 tháng, mỗi tháng một thông điệp linh hoạt gắn với cánh chong chóng.", cover: "", previews: [], pdf: "", qr: "" },
    { id: "vo", demo: true, type: "book", title: "Vở Xoay Chiều", desc: "Vở ghi kết hợp trang phản tư cuối tuần, góc \"Giữ trục\" ghi mục tiêu.", cover: "", previews: [], pdf: "", qr: "" },
    { id: "moc-khoa", demo: true, type: "item", title: "Móc khóa chong chóng", desc: "Móc khóa chong chóng bốn cánh – lời nhắc nhỏ mang theo mỗi ngày.", cover: "", previews: [], pdf: "", qr: "" },
    { id: "bo-the", demo: true, type: "cards", title: "Bộ thẻ học tập Xoay Chiều", desc: "Bộ thẻ câu hỏi phản tư và thẻ trạm nghị luận để in.", cover: "", previews: [], pdf: "", qr: "" },
    { id: "so-tay-gv", demo: true, type: "book", title: "Sổ tay giáo viên", desc: "Hướng dẫn triển khai mô hình chong chóng trong 4 tuần.", cover: "", previews: [], pdf: "", qr: "" }
  ],

  /* ---------------- GÓC GIÁO VIÊN ---------------- */
  teacherDocs: [
    { title: "Hướng dẫn triển khai mô hình Xoay Chiều", kind: "Hướng dẫn", file: "", desc: "Mục tiêu, nguyên tắc và cách tổ chức các hoạt động theo mô hình chong chóng." },
    { title: "Kế hoạch tổ chức 4 tuần", kind: "Kế hoạch", file: "", desc: "Lịch trình chi tiết từng tuần, phân công, thời lượng." },
    { title: "Phiếu học tập tuần 1 – 4", kind: "Phiếu học tập", file: "", desc: "Phiếu cho từng hoạt động: Hộp thư triết học, sản phẩm sáng tạo, tranh biện, sản phẩm bản 2." },
    { title: "Rubric đánh giá sản phẩm bản 1 – bản 2", kind: "Rubric", file: "", desc: "Tiêu chí đánh giá mức độ cải tiến sản phẩm dựa trên phản hồi." },
    { title: "Bộ thẻ trạm nghị luận (bản in)", kind: "Thẻ trạm", file: "#print-cards", desc: "In trực tiếp bộ thẻ đang có trên website." },
    { title: "Phiếu khảo sát (bản chính thức)", kind: "Khảo sát", file: "", desc: "Bản chuyển ngữ thang Learning Agility Scale đã được nhóm thông qua." }
  ],
  rubricDemo: true,
  rubric: [
    { criterion: "Tiếp nhận phản hồi", levels: ["Chưa ghi nhận góp ý", "Ghi nhận một vài góp ý", "Ghi nhận đầy đủ, phân loại góp ý", "Chọn lọc góp ý có căn cứ, giải thích lý do chọn"] },
    { criterion: "Mức độ cải tiến bản 2", levels: ["Gần như không đổi", "Sửa chi tiết nhỏ", "Cải tiến rõ ở nội dung chính", "Cải tiến sâu, có ý tưởng mới"] },
    { criterion: "Giữ mục tiêu", levels: ["Lệch mục tiêu ban đầu", "Mục tiêu chưa rõ", "Bám sát mục tiêu", "Mục tiêu rõ và được làm sâu hơn"] },
    { criterion: "Phản tư quá trình", levels: ["Không mô tả", "Mô tả việc đã làm", "Giải thích vì sao thay đổi", "Rút ra bài học áp dụng cho lần sau"] }
  ],

  /* ---------------- LAN TỎA ---------------- */
  outreach: {
    activities: [
      { demo: true, title: "Ra mắt dự án Xoay Chiều", date: "", desc: "Buổi giới thiệu mô hình chong chóng tới học sinh toàn trường.", image: "" },
      { demo: true, title: "Cuộc thi Tranh biện đổi phe", date: "", desc: "Các đội bốc thẻ, tranh biện và đổi phe giữa trận.", image: "" },
      { demo: true, title: "Triển lãm Sản phẩm bản 2", date: "", desc: "Trưng bày sản phẩm học sinh trước và sau khi cải tiến.", image: "" }
    ],
    contest: {
      title: "Cuộc thi Tranh biện đổi phe",
      desc: "Mỗi đội bảo vệ một lập trường, sau hiệp 1 trọng tài hô \"Đổi phe!\" – đội phải bảo vệ lập trường vừa phản bác. Điểm thưởng cho lập luận đối lập thuyết phục và phần phản tư cuối trận.",
      rules: ["Bốc thăm chủ đề từ bộ thẻ trạm", "Hiệp 1: 3 phút mỗi phe", "Đổi phe: 3 phút mỗi phe", "Phản tư: mỗi đội 1 phút nói điều đã thay đổi trong suy nghĩ"]
    },
    studentWorks: [
      { demo: true, title: "Sơ đồ tư duy bản 1 → bản 2", author: "", desc: "Sản phẩm mẫu – sẽ thay bằng sản phẩm thật của học sinh (đã được đồng ý công khai).", image: "" }
    ]
  }
};

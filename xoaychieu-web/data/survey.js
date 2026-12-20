/* =====================================================================
   PHIẾU KHẢO SÁT NĂNG LỰC LINH HOẠT TRONG HỌC TẬP
   Thang đo: Learning Agility Scale – Alkan & Maviş Sevim (2022).

   ⚠ QUAN TRỌNG: Website KHÔNG tự sáng tác câu hỏi.
   Nhóm nghiên cứu dán NGUYÊN VĂN bản chuyển ngữ đã được thông qua vào
   trường "text" của từng câu, rồi đổi  official: true.
   Khi official = false, trang khảo sát chỉ chạy CHẾ ĐỘ DEMO với nội dung giữ chỗ,
   dữ liệu demo được lưu riêng và không trộn với dữ liệu thật.
   ===================================================================== */
window.XC_SURVEY = {
  official: true,
  version: "Phiếu khảo sát dành cho học sinh – Bản 5.1, bản chính thức (10/2026), Phần II. Cách bạn học hỏi",
  title: "Phần II. Cách bạn học hỏi",
  source: "Alkan, A., & Maviş Sevim, F. Ö. (2022). Learning Agility Scale – bản chuyển ngữ tiếng Việt của nhóm nghiên cứu Xoay Chiều.",
  instruction: "Hãy nghĩ về việc học tập và các hoạt động của bạn ở trường trong thời gian gần đây. Bạn thường như vậy ở mức nào? Đánh dấu (✓) vào một ô cho mỗi câu.", // Nguyên văn Phần II, bản 5.1

  // Thang Likert 5 mức – sửa nhãn theo đúng phiếu chính thức nếu khác
  likert: ["Hầu như không bao giờ", "Hiếm khi", "Thỉnh thoảng", "Thường xuyên", "Hầu như luôn luôn"],

  // 16 câu theo đúng thứ tự trên phiếu. Dán nguyên văn vào "text".
  items: [
    { no: 1, text: "Tôi thích được tham gia những trải nghiệm giúp tôi phát triển bản thân." },
    { no: 2, text: "Tôi xem những trải nghiệm mới là cơ hội để học hỏi." },
    { no: 3, text: "Tôi hào hứng với việc học những điều mới." },
    { no: 4, text: "Tôi nhận ra điểm chung giữa những tình huống khác nhau." },
    { no: 5, text: "Tôi liên hệ được các sự việc với nhau." },
    { no: 6, text: "Tôi khám phá ra điều mới bằng cách liên kết những điều khác nhau." },
    { no: 7, text: "Tôi cân nhắc những quan điểm và suy nghĩ khác nhau." },
    { no: 8, text: "Tôi hòa hợp được với những người có suy nghĩ và góc nhìn khác mình." },
    { no: 9, text: "Ở câu này, bạn hãy chọn mức 2 (Hiếm khi)." },
    { no: 10, text: "Tôi tận dụng những góc nhìn khác nhau để giải quyết vấn đề." },
    { no: 11, text: "Tôi cố gắng nâng cao kiến thức và kỹ năng của mình." },
    { no: 12, text: "Tôi cố gắng làm cho những việc mình làm ngày càng tốt hơn." },
    { no: 13, text: "Ngay cả khi thấy mọi việc đã ổn, tôi vẫn cố gắng làm cho tốt hơn nữa." },
    { no: 14, text: "Ngay cả khi điều kiện còn hạn chế, tôi vẫn tìm ra cách để hoàn thành công việc." },
    { no: 15, text: "Những trở ngại nảy sinh không thể ngăn tôi đạt được kết quả mình mong muốn." },
    { no: 16, text: "Ngay cả trong tình huống mới hoặc khó khăn, tôi vẫn đạt được kết quả mình mong muốn." }
  ],

  // Cấu trúc tính điểm (theo yêu cầu của nhóm)
  dimensions: [
    { key: "TNT", name: "Tự nhận thức",        items: [1, 2, 3] },
    { key: "LTD", name: "Linh hoạt tư duy",     items: [4, 5, 6] },
    { key: "LCN", name: "Linh hoạt con người",  items: [7, 8, 10] },
    { key: "LTT", name: "Linh hoạt thay đổi",   items: [11, 12, 13] },
    { key: "LKQ", name: "Linh hoạt kết quả",    items: [14, 15, 16] }
  ],

  // Câu 9: kiểm tra chú ý – KHÔNG tính điểm.
  // expected: đáp án đúng theo phiếu (1–5). Để null nếu chưa xác định → hệ thống chưa loại phiếu theo câu này.
  attentionCheck: { item: 9, expected: 2 },

  // Câu tính điểm đảo (nếu bản gốc có). Mặc định không có – nhóm kiểm tra lại với bản gốc.
  reverseItems: [],

  rounds: [
    { key: "L1", name: "Lần 1 (trước can thiệp)" },
    { key: "L2", name: "Lần 2 (sau can thiệp)" },
    { key: "L3", name: "Lần 3 (đo duy trì – nếu có)" }
  ],
  groups: [
    { key: "TN", name: "Nhóm thực nghiệm" },
    { key: "DC", name: "Nhóm đối chứng" }
  ]
};

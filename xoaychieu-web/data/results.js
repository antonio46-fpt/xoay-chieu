/* =====================================================================
   KẾT QUẢ NGHIÊN CỨU – CHỈ NHẬP SỐ LIỆU THẬT VÀO TỆP NÀY
   Cách nhập dễ nhất: vào trang "Kết quả nghiên cứu" → "Nhập tệp CSV" để xem;
   khi đã chốt, dùng admin.html → mục Kết quả để xuất tệp này.

   Mỗi phiếu là một dòng:
   { code: "MÃ_HS", round: "L1"|"L2"|"L3", group: "TN"|"DC", cls: "10A1",
     a: [16 số từ 1–5 theo đúng thứ tự câu 1 → 16] }
   KHÔNG ghi họ tên học sinh. Chỉ dùng mã học sinh.
   ===================================================================== */
window.XC_RESULTS = {
  // Khi đã có số liệu thật: dán vào "responses" và đổi hasRealData: true
  hasRealData: false,
  source: "",            // ví dụ: "Khảo sát tại 3 trường THPT, tháng 3/2027"
  responses: [],

  // Tỷ lệ hoàn thành nhiệm vụ theo tuần (số liệu thật)
  tasks: [
    // { week: 1, name: "Hộp thư triết học", assigned: 0, completed: 0 }
  ],

  // Minh chứng định tính (trích nhật ký / phỏng vấn ĐÃ ẨN DANH, đã được đồng ý)
  evidence: [
    // { code: "HS-xx", round: "L3", text: "..." }
  ],

  /* HỆ SINH THÁI AGILITY LAB – chỉ số sử dụng / đánh giá riêng, KHÔNG lấy từ nghiên cứu 4 tuần.
     Ví dụ: { name: "Lượt đọc truyện tranh", value: "1.200", note: "Thống kê từ ... tháng ..." } */
  ecosystem: []
};

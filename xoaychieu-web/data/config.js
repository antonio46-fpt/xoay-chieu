/* =====================================================================
   CẤU HÌNH CHUNG – XOAY CHIỀU
   Thầy/cô chỉ cần sửa phần nằm giữa hai dấu nháy "..." rồi lưu lại.
   Không cần sửa tệp nào khác để thay đường dẫn.
   ===================================================================== */
window.XC_CONFIG = {
  siteName: "XOAY CHIỀU – AGILITY LAB",
  slogan: "Thử cách mới – Nghĩ khác đi – Học không giới hạn",
  identity: "Phòng thí nghiệm học tập linh hoạt",
  message: "Đổi cách khi có căn cứ, nhưng giữ mục tiêu học tập.",
  place: "Lạng Sơn",
  year: "2026 – 2027",

  /* 1. Ứng dụng Nhật ký phản tư đã có (Google Apps Script) – GIỮ NGUYÊN */
  diary: {
    url: "https://script.google.com/macros/s/AKfycby9hE2vsmsq2NRdcyG_-wRnWj0V6VZmBRPZV2FP0vemoYEvRFrQaXF73GuExKk8yvo/exec",
    // true = hiện thêm nút "Mở ngay trong trang". Nếu Google chặn nhúng, học sinh vẫn dùng nút "Mở ứng dụng".
    allowEmbed: true
  },

  /* 2. Fanpage Facebook – dán đường dẫn trang, ví dụ "https://www.facebook.com/xoaychieu" */
  fanpageUrl: "",

  /* 3a. Google Form khảo sát chính thức của nhóm (LINK GỬI HỌC SINH – chỉ link làm phiếu, KHÔNG dán link chỉnh sửa Form/Sheet) */
  surveyFormUrl: "https://docs.google.com/forms/d/e/1FAIpQLSede79aDpypIpKSeGRbSYzSfQxVsAWjFDlhAGKlI2Niktdw0A/viewform",

  /* 3b. (Dự phòng, khi KHÔNG dùng Google Form) Địa chỉ nhận phiếu khảo sát (Google Apps Script riêng – xem thư mục apps-script).
        Để trống "" = phiếu được lưu tạm trên máy đang dùng (chế độ demo / không có mạng). */
  surveyEndpoint: "",

  /* 4. Email / thông tin liên hệ công khai của nhóm (không ghi số điện thoại cá nhân học sinh) */
  contact: "",

  /* 5. Tên trường, nhóm thực hiện (hiện ở chân trang) */
  team: "Nhóm dự án Xoay Chiều",
  school: ""
};

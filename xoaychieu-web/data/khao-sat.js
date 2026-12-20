/* Cấu trúc khảo sát năng lực linh hoạt (Learning Agility Scale, Alkan & Maviş Sevim, 2022).
   NGUYÊN VĂN CÂU HỎI: chờ nhóm cung cấp bản chuyển ngữ chính thức đã được thông qua.
   Không tự viết câu hỏi rồi gắn tên tác giả. Khi có bản chính thức, điền vào "noiDung" của từng câu
   và đổi "daCoNguyenVan" thành true. */
window.XC_KHAO_SAT = {
 "tenThang":"Learning Agility Scale (Alkan & Maviş Sevim, 2022), bản chuyển ngữ của nhóm nghiên cứu",
 "daCoNguyenVan":false,
 "thangLikert":["1","2","3","4","5"],
 "nhanLikert":["Mức 1","Mức 2","Mức 3","Mức 4","Mức 5"],
 "ghiChuNhan":"Nhãn các mức lấy theo phiếu chính thức của nhóm.",
 "soLanDo":3,
 "nhom":["Thực nghiệm (TN)","Đối chứng (ĐC)"],
 "maHocSinh":{"moTa":"Mã ẩn danh tự tạo theo quy ước của nhóm (không ghi họ tên).","mauKiemTra":""},
 "cauKiemTraChuY":{"so":9,"dapAnHopLe":[]},
 "thanhTo":[
  {"ten":"Tự nhận thức","cau":[1,2,3]},
  {"ten":"Linh hoạt tư duy","cau":[4,5,6]},
  {"ten":"Linh hoạt con người","cau":[7,8,10]},
  {"ten":"Linh hoạt thay đổi","cau":[11,12,13]},
  {"ten":"Linh hoạt kết quả","cau":[14,15,16]}
 ],
 "cauHoi":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].map(function(n){return {"so":n,"noiDung":""};})
};

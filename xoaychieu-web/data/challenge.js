/* =====================================================================
   XOAY CHIỀU CHALLENGE – Trò chơi tình huống
   Mỗi tình huống: chọn cách xử lý → nhận phản hồi → nhận DỮ KIỆN MỚI → điều chỉnh.
   "points" là ĐIỂM TRẢI NGHIỆM của trò chơi (0–3), KHÔNG phải điểm thang đo nghiên cứu.
   Có thể thêm tình huống mới bằng cách sao chép một khối { ... }.
   ===================================================================== */
window.XC_CHALLENGE = {
  demo: true,
  intro: "Mỗi tình huống là một ngã rẽ trong học tập. Hãy chọn cách xử lý, đọc phản hồi, rồi điều chỉnh khi có dữ kiện mới. Không có lựa chọn \"sai hoàn toàn\" – điều quan trọng là em đổi cách dựa trên căn cứ và vẫn giữ mục tiêu.",
  scenarios: [
    {
      id: "tu-nhan-thuc", competency: "Tự nhận thức", color: "#0F8B8D",
      title: "Điểm kiểm tra bất ngờ",
      situation: "Em ôn Lịch sử bằng cách đọc lại sách 3 lần trước kiểm tra. Em thấy rất chắc chắn, nhưng bài kiểm tra 15 phút chỉ được 5 điểm.",
      choices: [
        { text: "Nghĩ do đề khó, lần sau cứ đọc nhiều lần hơn.", points: 0, feedback: "Đổ lỗi cho đề khiến em bỏ qua câu hỏi quan trọng: cách học của mình có thật sự hiệu quả? Cảm giác \"chắc chắn\" khi đọc lại sách chưa chắc là đã nhớ." },
        { text: "Xem lại bài làm, đánh dấu những câu sai để tìm nguyên nhân.", points: 3, feedback: "Rất tốt! Em đang thu thập căn cứ về chính mình – bước đầu tiên của tự nhận thức." },
        { text: "Hỏi bạn được điểm cao xem bạn học thế nào.", points: 2, feedback: "Học hỏi người khác là hữu ích. Nhưng trước hết hãy hiểu mình sai ở đâu để biết nên học điều gì từ bạn." }
      ],
      newInfo: "DỮ KIỆN MỚI: Khi xem lại, em thấy mình sai hầu hết các câu hỏi \"Vì sao…\" và \"So sánh…\", còn câu hỏi mốc thời gian thì đúng.",
      choices2: [
        { text: "Tiếp tục đọc lại sách, nhưng đọc chậm hơn.", points: 1, feedback: "Đọc chậm có thể giúp một chút, nhưng chưa nhắm vào điểm yếu thật: em cần luyện giải thích và so sánh, không chỉ ghi nhớ." },
        { text: "Thử tự đặt câu hỏi \"vì sao\" và trả lời không nhìn sách, rồi kiểm tra lại.", points: 3, feedback: "Chính xác! Em đổi cách dựa trên căn cứ cụ thể, mà mục tiêu (hiểu và làm tốt bài Lịch sử) vẫn giữ nguyên." },
        { text: "Lập bảng so sánh các sự kiện và nhờ bạn đố mình.", points: 3, feedback: "Tuyệt vời – em vừa nhắm đúng điểm yếu, vừa kết nối với bạn (cánh NỐI)." }
      ],
      reflect: "Em thường nhận ra cách học của mình chưa hiệu quả qua dấu hiệu nào?"
    },
    {
      id: "tu-duy", competency: "Linh hoạt tư duy", color: "#F2B705",
      title: "Bài toán bế tắc",
      situation: "Em mắc kẹt 40 phút với một bài toán hình học, thử đi thử lại cùng một hướng kẻ đường phụ.",
      choices: [
        { text: "Cố thêm 1 tiếng nữa theo đúng hướng đó.", points: 0, feedback: "Kiên trì là đức tính tốt, nhưng lặp lại cùng một hướng đã thất bại nhiều lần là dấu hiệu của lối mòn." },
        { text: "Dừng lại, vẽ lại hình và liệt kê các cách tiếp cận khác (tọa độ, véc-tơ, lượng giác…).", points: 3, feedback: "Rất tốt! Nhìn vấn đề từ nhiều góc độ là cốt lõi của linh hoạt tư duy." },
        { text: "Bỏ qua bài đó, làm bài khác.", points: 1, feedback: "Tạm nghỉ đôi khi giúp đầu óc thông thoáng, nhưng nếu bỏ hẳn, em mất cơ hội học được cách nghĩ mới." }
      ],
      newInfo: "DỮ KIỆN MỚI: Thầy gợi ý: \"Bài này có thể giải bằng một bài toán tương tự trong sách giáo khoa chương trước.\"",
      choices2: [
        { text: "Tìm lại bài tương tự, phân tích điểm giống – khác rồi áp dụng.", points: 3, feedback: "Xuất sắc! Em biết chuyển ý tưởng từ tình huống này sang tình huống khác." },
        { text: "Chép lời giải bài tương tự rồi thay số.", points: 1, feedback: "Có thể ra đáp án, nhưng em chưa hiểu vì sao cách đó phù hợp. Lần sau gặp bài khác em lại bế tắc." },
        { text: "Vẫn giữ hướng của mình vì không muốn phụ thuộc gợi ý.", points: 0, feedback: "Độc lập là tốt, nhưng từ chối một căn cứ mới có giá trị thì không phải linh hoạt." }
      ],
      reflect: "Khi bế tắc, em có thói quen tìm thêm cách tiếp cận khác không? Kể một ví dụ."
    },
    {
      id: "con-nguoi", competency: "Linh hoạt con người", color: "#E8702A",
      title: "Nhóm có thành viên trái ý",
      situation: "Nhóm em làm dự án về du lịch Lạng Sơn. Hùng muốn làm video, còn em và các bạn muốn làm poster. Hùng im lặng và ít đóng góp.",
      choices: [
        { text: "Biểu quyết theo số đông, Hùng phải làm theo.", points: 1, feedback: "Biểu quyết nhanh, nhưng Hùng có thể tiếp tục thờ ơ. Em đã bỏ lỡ việc lắng nghe lý do của bạn." },
        { text: "Hỏi Hùng vì sao bạn muốn làm video và lắng nghe kỹ.", points: 3, feedback: "Rất tốt! Hiểu góc nhìn của người khác là nền tảng của linh hoạt con người." },
        { text: "Tự làm phần của Hùng cho nhanh.", points: 0, feedback: "Em gánh thêm việc và nhóm không thật sự hợp tác. Mục tiêu học cách làm việc nhóm bị bỏ quên." }
      ],
      newInfo: "DỮ KIỆN MỚI: Hùng chia sẻ bạn có máy quay của anh trai và từng dựng video cho đội bóng trường. Cô giáo cũng cho biết sản phẩm sẽ được chiếu tại triển lãm.",
      choices2: [
        { text: "Kết hợp: poster làm nền, video ngắn do Hùng phụ trách.", points: 3, feedback: "Tuyệt vời! Em điều chỉnh phương án dựa trên thế mạnh của bạn và yêu cầu mới, vẫn giữ mục tiêu giới thiệu du lịch Lạng Sơn." },
        { text: "Chuyển hẳn sang video theo ý Hùng.", points: 2, feedback: "Em đã cởi mở, nhưng hãy cân nhắc phần chuẩn bị của các bạn khác. Có cách nào tận dụng được cả hai?" },
        { text: "Giữ nguyên poster vì đã quyết rồi.", points: 0, feedback: "Có căn cứ mới mà không xem xét lại là bỏ lỡ cơ hội làm sản phẩm tốt hơn." }
      ],
      reflect: "Em đã từng thay đổi suy nghĩ về một người bạn sau khi lắng nghe họ chưa?"
    },
    {
      id: "thay-doi", competency: "Linh hoạt thay đổi", color: "#2F6FD0",
      title: "Lịch học đảo lộn",
      situation: "Em có kế hoạch ôn thi 2 tuần rất chi tiết. Đến ngày thứ 4, trường thông báo đổi lịch: kỳ thi được dời sớm lên 5 ngày.",
      choices: [
        { text: "Hoảng loạn, thức khuya học dồn tất cả.", points: 0, feedback: "Thay đổi đột ngột dễ gây lo lắng, nhưng học dồn và thiếu ngủ thường làm giảm hiệu quả." },
        { text: "Xem lại kế hoạch, ưu tiên phần quan trọng và phần mình còn yếu.", points: 3, feedback: "Rất tốt! Em thích ứng với thay đổi mà vẫn giữ mục tiêu: làm bài thi tốt nhất có thể." },
        { text: "Giữ nguyên kế hoạch cũ, phần nào chưa kịp thì thôi.", points: 1, feedback: "Bình tĩnh là tốt, nhưng kế hoạch cũ không còn phù hợp với hoàn cảnh mới." }
      ],
      newInfo: "DỮ KIỆN MỚI: Cô giáo công bố cấu trúc đề: 70% trắc nghiệm nội dung chương 1–3, 30% tự luận chương 4.",
      choices2: [
        { text: "Phân bổ thời gian theo tỉ lệ đề, luyện đề trắc nghiệm chương 1–3.", points: 3, feedback: "Chính xác! Em dùng dữ kiện mới để điều chỉnh kế hoạch có căn cứ." },
        { text: "Chỉ học chương 4 vì là tự luận, khó hơn.", points: 1, feedback: "Chương 4 cần chú ý, nhưng bỏ qua 70% số điểm là chưa hợp lý." },
        { text: "Không thay đổi gì vì đã ôn theo thứ tự rồi.", points: 0, feedback: "Thông tin mới quan trọng không được dùng đến – đây chính là \"lối mòn\"." }
      ],
      reflect: "Khi kế hoạch bị đảo lộn, điều gì giúp em giữ bình tĩnh và điều chỉnh?"
    },
    {
      id: "ket-qua", competency: "Linh hoạt kết quả", color: "#7A4FB5",
      title: "Sản phẩm bị góp ý nhiều",
      situation: "Em nộp bài thuyết trình bản 1 về hoa hồi xứ Lạng. Cô và các bạn góp ý: nội dung dài, thiếu số liệu, hình ảnh chưa rõ.",
      choices: [
        { text: "Thấy buồn, cho rằng mọi người khắt khe.", points: 0, feedback: "Cảm thấy buồn là bình thường. Nhưng nếu dừng ở đó, em bỏ lỡ cơ hội làm bản 2 tốt hơn." },
        { text: "Ghi lại tất cả góp ý, phân loại theo mức độ quan trọng.", points: 3, feedback: "Rất tốt! Biến phản hồi thành danh sách hành động là bước đầu của linh hoạt kết quả." },
        { text: "Sửa ngay phần hình ảnh vì dễ làm nhất.", points: 1, feedback: "Bắt tay vào sửa là tốt, nhưng hãy ưu tiên điều ảnh hưởng nhiều nhất đến mục tiêu." }
      ],
      newInfo: "DỮ KIỆN MỚI: Em chỉ còn 2 ngày trước triển lãm, và một bạn góp ý ngược lại: \"Mình thấy nội dung dài cũng được, vì rất chi tiết.\"",
      choices2: [
        { text: "Cân nhắc cả hai ý kiến, rút gọn phần chính và chuyển chi tiết sang tờ rơi phụ.", points: 3, feedback: "Xuất sắc! Em chọn lọc góp ý có căn cứ và tìm phương án dung hòa trong thời gian có hạn." },
        { text: "Không sửa gì nữa vì góp ý mâu thuẫn nhau.", points: 0, feedback: "Góp ý trái chiều là dịp để em suy nghĩ sâu hơn, không phải lý do để dừng lại." },
        { text: "Bổ sung số liệu, giữ độ dài như cũ.", points: 2, feedback: "Bổ sung số liệu là cải tiến đúng hướng. Hãy cân nhắc thêm độ dài phù hợp với thời gian thuyết trình." }
      ],
      reflect: "Bản 2 của một sản phẩm em từng làm khác bản 1 như thế nào?"
    }
  ]
};

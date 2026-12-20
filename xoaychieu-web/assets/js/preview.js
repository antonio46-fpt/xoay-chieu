/* Xem trước bản nháp từ trang quản trị (chỉ trên máy đang dùng) */
(function () {
  window.XC = window.XC || {};
  try {
    if (localStorage.getItem("xc_preview") !== "1") return;
    var map = { config: "XC_CONFIG", content: "XC_CONTENT", challenge: "XC_CHALLENGE", survey: "XC_SURVEY", results: "XC_RESULTS" };
    Object.keys(map).forEach(function (k) {
      var d = localStorage.getItem("xc_draft_" + k);
      if (d) { window[map[k]] = JSON.parse(d); XC.previewOn = true; }
    });
  } catch (e) {}
})();

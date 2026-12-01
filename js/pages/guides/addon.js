/*! © 2026 周柏駪 版權所有 All rights reserved. 未經書面同意，不得重製、改作或散布。 */
/**
 * 看圖說：2026-11-30 新增的 50～56 號（50 施工圍籬、51 鋼結構安裝、52 彩色鋼板、53 砌磚、54 環氧樹脂地坪、55 配電盤安裝、56 弱電系統）
 * 畫圖工具來自 self-check-guides.js 的 window.SK_GD；這幾張表的標準是參考一般做法擬的，數值以表上「規定標準」為準
 */
(function () {
  const { svg, t, line, rect, dot, dimH, dimV, ok, ng } = window.SK_GD;
  const g = (s, zh, vi) => ({ svg: s, zh: [].concat(zh), vi: [].concat(vi) });

  const matPic = (label, note) => svg(rect(40, 40, 120, 150, 'gd-paper') + t(100, 32, '送審資料／圖說', 'gd-b') + [70, 95, 120, 145].map(y => line(55, y, 145, y, 'gd-axis')).join('') +
    t(200, 115, '⇄', 'gd-big') + rect(240, 70, 120, 90, 'gd-plank2') + t(300, 62, '現場材料', 'gd-b') + t(300, 120, label, 'gd-s') + t(200, 220, note, 'gd-r'));
  const lookPic = (good, bad, marks = '') => svg(rect(30, 50, 150, 130, 'gd-tile') + rect(220, 50, 150, 130, 'gd-tile') + marks + t(105, 40, '✔ ' + good, 'gd-ok') + t(295, 40, '✘ ' + bad, 'gd-ngt'));
  const stain = [[250, 90], [300, 140], [330, 80]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="8" class="gd-stain"/>`).join('');
  const rust = [[245, 75], [262, 92], [310, 130], [340, 100], [290, 160]].map(([x, y]) => dot(x, y, 6, 'gd-rust')).join('');
  const crack = `<path d="M240 70 L270 110 L260 140 L300 170" class="gd-crack"/>`;
  const checklist = (title, rows) => svg(rect(60, 20, 280, 200, 'gd-paper') + t(200, 44, title, 'gd-b') + rows.map((r, i) => ok(80, 78 + i * 30, r)).join(''));
  const person = (x, y, label = '') => `<circle cx="${x}" cy="${y}" r="12" class="gd-person"/>` + line(x, y + 12, x, y + 60, 'gd-person-l') +
    line(x, y + 60, x - 10, y + 85, 'gd-person-l') + line(x, y + 60, x + 10, y + 85, 'gd-person-l') + (label ? t(x, y - 18, label, 'gd-s') : '');
  const ground = (y = 210) => line(20, y, 380, y, 'gd-floor');

  /* ---------- 50 施工圍籬 ---------- */
  const fenceElev = (extra = '') => svg(ground() + rect(60, 70, 280, 140, 'gd-sheet') +
    [60, 130, 200, 270, 340].map(x => rect(x - 4, 66, 8, 148, 'gd-steel')).join('') + extra);
  const G50 = {
    0: g(svg(rect(20, 170, 360, 60, 'gd-paper') + t(200, 205, '道　路', 'gd-s') + rect(20, 140, 360, 30, 'gd-tile') + t(200, 160, '人行道', 'gd-s') +
        line(20, 140, 380, 140, 'gd-mark') + line(40, 134, 360, 134, 'gd-sheet-l') + t(200, 80, '工　地', 'gd-b') + t(200, 122, '圍籬沿地界線設置', 'gd-r') +
        t(200, 30, '不可占用道路、人行道（依核准的配置圖）', 'gd-s')),
      ['圍籬位置依核准的圍籬配置圖，沿地界線設置。', '不可占用道路、人行道；需要占用時要先申請核准。'],
      ['Vị trí hàng rào theo bản vẽ bố trí được duyệt, dựng theo ranh giới khu đất.', 'Không lấn chiếm đường, vỉa hè; khi cần chiếm dụng phải xin phép trước.']),
    1: g(fenceElev(dimV(350, 70, 210, '高度 H', 'left') + person(30, 120) + t(200, 40, '臨 8m 以上道路常見 ≧2.4m，其餘 ≧1.8m', 'gd-r') + t(200, 232, '依當地建管規定（填在表上）', 'gd-s')),
      ['圍籬高度依當地建築管理規定，各縣市不同，請把工地適用的高度填在表上。', '常見規定：臨寬 8m 以上道路 ≧2.4m，其餘 ≧1.8m。'],
      ['Chiều cao hàng rào theo quy định quản lý xây dựng địa phương, mỗi nơi khác nhau, ghi chiều cao áp dụng vào phiếu.', 'Thường gặp: giáp đường rộng từ 8m ≧ 2,4m, còn lại ≧ 1,8m.']),
    2: g(svg(ground(190) + [70, 170, 270].map(x => rect(x - 5, 50, 10, 175, 'gd-steel')).join('') + rect(60, 60, 220, 130, 'gd-light') +
        dimH(70, 170, 40, '間距依圖') + dimV(300, 190, 225, '埋入深度') + t(200, 236, '立柱規格、間距、埋入深度依施工圖', 'gd-r')),
      ['立柱的規格（管徑、厚度）、間距、埋入深度依施工圖，各工地把數字填在表上。'],
      ['Quy cách cột (đường kính, độ dày), khoảng cách, độ sâu chôn theo bản vẽ thi công, mỗi công trường ghi số vào phiếu.']),
    3: g(svg(ground() + line(150, 50, 150, 210, 'gd-sheet-l') + line(150, 90, 270, 200, 'gd-pipe') + rect(250, 192, 50, 18, 'gd-con') +
        t(320, 186, '配重／基座', 'gd-s', 'start') + t(60, 100, '強風 →', 'gd-r') + t(60, 125, '→', 'gd-r') + t(200, 236, '斜撐、基座固定牢靠，颱風前加強檢查', 'gd-r') + t(110, 40, '圍籬', 'gd-s')),
      ['圍籬要有足夠的斜撐、配重或基座，強風時不會傾倒。', '颱風來之前要加強檢查，鬆動的立即補強。'],
      ['Hàng rào phải có đủ thanh chống xiên, đối trọng hoặc đế, không bị đổ khi gió mạnh.', 'Trước bão phải kiểm tra tăng cường, chỗ lỏng phải gia cố ngay.']),
    4: g(lookPic('平整、接縫密合', '破洞、鏽蝕', rust + crack), ['圍籬鋼板平整，沒有破洞、鏽蝕，板與板接縫密合。'],
      ['Tôn hàng rào phẳng, không thủng, không gỉ, mối nối giữa các tấm khít.']),
    5: g(svg(ground() + line(200, 50, 200, 180, 'gd-sheet-l') + rect(185, 180, 30, 30, 'gd-con') + t(245, 200, '防溢座', 'gd-b', 'start') +
        `<path d="M30 200 Q80 192 130 200 Q160 206 182 198" class="gd-water-l"/>` + t(100, 150, '工地內', 'gd-s') + t(300, 150, '道路', 'gd-s') +
        t(200, 30, '泥水擋在工地內，不流到道路', 'gd-r')),
      ['圍籬底部連續設置防溢座（擋水牆），下雨時泥水不會流到道路、水溝。'],
      ['Chân hàng rào làm gờ chắn tràn liên tục, khi mưa nước bùn không chảy ra đường, cống.']),
    6: g(svg(ground(200) + rect(40, 60, 100, 140, 'gd-sheet') + rect(260, 60, 100, 140, 'gd-sheet') + rect(140, 60, 120, 140, 'gd-board') + line(200, 60, 200, 200, 'gd-floor') +
        t(200, 50, '大門', 'gd-b') + rect(120, 205, 160, 20, 'gd-plate') + t(200, 238, '洗車台：車輛出場前洗輪胎', 'gd-s') + t(200, 130, '開關順暢', 'gd-g')),
      ['大門開關順暢，打開時有門擋固定，不會被風吹動。', '出入口設洗車台，車輛出場前把輪胎洗乾淨。'],
      ['Cổng đóng mở trơn tru, khi mở có chặn cố định, không bị gió thổi.', 'Lối ra vào có bệ rửa xe, xe ra khỏi công trường phải rửa sạch bánh.']),
    7: g(fenceElev(dot(60, 56, 9, 'gd-lamp') + dot(340, 56, 9, 'gd-lamp') + `<circle cx="60" cy="56" r="22" class="gd-light"/><circle cx="340" cy="56" r="22" class="gd-light"/>` +
        [0, 1, 2, 3, 4, 5, 6].map(i => rect(70 + i * 38, 180, 20, 12, 'gd-protect-tape')).join('') + t(200, 30, '轉角、出入口：警示燈＋反光標誌', 'gd-r') + t(200, 235, '晚上要看得清楚', 'gd-s')),
      ['圍籬轉角、出入口設置警示燈和反光標誌（反光條），晚上車輛要看得清楚。', '警示燈要每天確認有亮。'],
      ['Góc hàng rào, lối ra vào có đèn cảnh báo và biển (dải) phản quang, ban đêm xe phải nhìn rõ.', 'Hằng ngày kiểm tra đèn cảnh báo có sáng.']),
    8: g(fenceElev(rect(130, 85, 140, 100, 'gd-sign') + t(200, 108, '工程告示牌', 'gd-b') + [128, 146, 164].map(y => line(145, y, 255, y, 'gd-axis')).join('') +
        t(200, 30, '內容齊全、放在明顯位置', 'gd-r')),
      ['工程告示牌內容齊全（工程名稱、建照字號、起造人、設計人、監造人、承造人、工期等），放在路人看得到的位置。'],
      ['Biển thông báo công trình đầy đủ nội dung (tên công trình, số giấy phép xây dựng, chủ đầu tư, thiết kế, giám sát, nhà thầu, tiến độ...), đặt ở vị trí người đi đường thấy được.']),
    9: g(fenceElev([90, 160, 230, 300].map(x => `<circle cx="${x}" cy="120" r="22" class="gd-leaf"/>`).join('') + t(200, 30, '依核定的綠美化計畫（沒有就免填）', 'gd-r')),
      ['有綠美化或帆布圍籬計畫的工地，依核定計畫施作與維護；沒有則免填。'],
      ['Công trường có kế hoạch phủ xanh hoặc bạt che thì thi công và bảo trì theo kế hoạch được duyệt; không có thì bỏ trống.']),
    10: g(checklist('每日巡查', ['圍籬沒有傾斜、破洞', '防溢座沒有破損', '警示燈晚上會亮', '沒有違規張貼廣告']),
      ['每天巡查圍籬：傾斜、破損立即修理，違規張貼的廣告清除。'],
      ['Tuần tra hàng rào mỗi ngày: nghiêng, hư hỏng sửa ngay, quảng cáo dán trái phép phải gỡ bỏ.']),
  };

  /* ---------- 51 鋼結構安裝 ---------- */
  const G51 = {
    0: g(matPic('H 型鋼', '材質證明、型號、板厚和設計圖一致'),
      ['鋼材進場時核對材質證明（爐號要對得上）、型號、板厚和設計圖一致。'],
      ['Khi thép nhập công trường đối chiếu chứng chỉ vật liệu (số mẻ phải khớp), quy cách, độ dày bản với bản vẽ thiết kế.']),
    1: g(svg(rect(110, 50, 180, 150, 'gd-con') + line(200, 30, 200, 220, 'gd-axis') + line(90, 125, 310, 125, 'gd-axis') +
        [[150, 85], [250, 85], [150, 165], [250, 165]].map(([x, y]) => dot(x, y, 8, 'gd-bolt')).join('') + dimH(150, 250, 76, '依圖') +
        t(340, 100, '誤差', 'gd-r') + t(340, 120, '≦ ±3mm', 'gd-r') + t(200, 236, '用定位板固定錨栓後再澆置混凝土', 'gd-s')),
      ['錨栓位置依軸線量測，誤差在 ±3mm 以內；突出長度依圖說（要夠鎖螺帽）。', '澆置混凝土前用定位板（樣板）固定，避免澆置時跑掉。'],
      ['Vị trí bu lông neo đo theo trục, sai số trong ±3mm; chiều dài nhô theo bản vẽ (đủ để siết đai ốc).', 'Trước khi đổ bê tông cố định bằng bản định vị (dưỡng) để không bị xê dịch khi đổ.']),
    2: g(svg(rect(40, 165, 320, 55, 'gd-con') + rect(120, 152, 160, 13, 'gd-mortar') + rect(110, 144, 180, 8, 'gd-steel') + rect(175, 40, 50, 104, 'gd-steel') +
        line(135, 120, 135, 205, 'gd-bolt-l') + line(265, 120, 265, 205, 'gd-bolt-l') + t(330, 160, '無收縮水泥', 'gd-s', 'start') + line(285, 158, 325, 158, 'gd-dim') +
        t(330, 140, '柱底板', 'gd-s', 'start') + t(200, 25, '底板高程 ±3mm，下方灌滿無空隙', 'gd-r')),
      ['柱底板高程用墊片或螺帽調整，誤差在 ±3mm 以內。', '底板下方用無收縮水泥（砂漿）灌滿，不可有空隙。'],
      ['Cao độ bản đế chỉnh bằng miếng đệm hoặc đai ốc, sai số trong ±3mm.', 'Dưới bản đế chèn đầy vữa không co ngót, không được có lỗ rỗng.']),
    3: g(svg(ground(220) + rect(180, 30, 40, 190, 'gd-steel') + line(250, 25, 250, 214, 'gd-laser') + dot(250, 216, 5, 'gd-tie') +
        dimH(220, 250, 45, 'a') + dimH(220, 250, 205, 'b', 14) + dimV(160, 30, 220, '柱高 H', 'left') + t(300, 120, '|a − b|', 'gd-r', 'start') + t(300, 142, '≦ H／500', 'gd-r', 'start')),
      ['柱子用經緯儀或吊線檢查垂直度，上下偏差不超過柱高的 1/500（以設計圖說為準）。', '兩個方向都要量；確認後才鎖緊螺栓。'],
      ['Kiểm tra độ thẳng đứng cột bằng máy kinh vĩ hoặc dây dọi, độ lệch trên dưới không quá 1/500 chiều cao cột (theo bản vẽ thiết kế).', 'Đo cả hai phương; xác nhận xong mới siết chặt bu lông.']),
    4: g(svg(rect(40, 50, 170, 150, 'gd-plate') + [80, 125, 170].map(x => [85, 125, 165].map(y => dot(x, y, 8, 'gd-bolt')).join('')).join('') +
        t(125, 40, '由中央往外鎖', 'gd-r') +
        rect(270, 90, 20, 60, 'gd-steel') + rect(273, 160, 14, 18, 'gd-steel') + t(320, 175, '梅花頭', 'gd-s', 'start') + t(300, 215, '斷掉＝鎖到位', 'gd-g')),
      ['高強度螺栓規格依圖說，先初鎖再終鎖，由接頭中央往外依序鎖。', '扭斷型螺栓的梅花頭要斷掉，才表示鎖到規定的力量。'],
      ['Bu lông cường độ cao theo bản vẽ, siết sơ bộ rồi siết hoàn chỉnh, siết từ giữa mối nối ra ngoài.', 'Bu lông loại vặn đứt phải đứt đầu hoa mai mới là đủ lực quy định.']),
    5: g(svg(rect(80, 110, 200, 18, 'gd-wrench') + `<circle cx="300" cy="119" r="32" class="gd-gauge"/>` + line(300, 119, 318, 98, 'gd-red') +
        t(200, 70, '扭力扳手抽驗', 'gd-b') + t(200, 180, '抽驗數值寫在實際檢查結果欄', 'gd-r')),
      ['用扭力扳手依規定比例抽驗螺栓鎖固力量，把數值寫在「實際檢查結果」欄並留紀錄。'],
      ['Dùng cờ lê lực kiểm tra xác suất lực siết bu lông theo tỷ lệ quy định, ghi trị số vào cột "kết quả kiểm tra thực tế" và lưu biên bản.']),
    6: g(svg(rect(40, 100, 130, 40, 'gd-steel') + rect(176, 100, 130, 40, 'gd-steel') + line(173, 96, 173, 144, 'gd-weld') +
        ok(40, 180, '銲工有合格證') + ok(220, 180, '無裂縫') + ok(40, 210, '無氣孔') + ok(220, 210, '無咬邊') + t(200, 60, '銲道外觀檢查', 'gd-b')),
      ['現場銲接由有合格證的銲工施作。', '銲道外觀不可有裂縫、氣孔、咬邊（母材被燒凹），尺寸依圖。'],
      ['Hàn tại công trường do thợ hàn có chứng chỉ thực hiện.', 'Đường hàn không được nứt, rỗ khí, cháy cạnh (thép cơ bản bị khoét lõm), kích thước theo bản vẽ.']),
    7: g(svg(rect(40, 120, 150, 40, 'gd-steel') + rect(196, 120, 150, 40, 'gd-steel') + line(193, 116, 193, 164, 'gd-weld') + rect(205, 98, 40, 22, 'gd-tie-box') +
        `<path d="M225 120 L215 140 L235 150 L215 160" class="gd-crack"/>` + t(225, 88, '探頭', 'gd-s') + t(200, 40, '超音波（UT）／磁粒（MT）檢測', 'gd-b') + t(200, 200, '依規定比例檢驗合格才能進行下一步', 'gd-r')),
      ['重要的銲道依規定比例做非破壞檢測（超音波 UT、磁粒 MT），合格才能進行後續工作。', '不合格的銲道要刨除重銲再檢測。'],
      ['Đường hàn quan trọng kiểm tra không phá hủy theo tỷ lệ quy định (siêu âm UT, từ tính MT), đạt mới làm tiếp.', 'Đường hàn không đạt phải khoét bỏ hàn lại rồi kiểm tra lại.']),
    8: g(svg(rect(40, 150, 320, 20, 'gd-steel') + [90, 150, 210].map(x => line(x, 150, x, 100, 'gd-stud-pin') + rect(x - 8, 94, 16, 6, 'gd-steel')).join('') +
        line(290, 150, 310, 103, 'gd-stud-pin') + rect(304, 97, 16, 6, 'gd-steel') + t(300, 85, '敲彎約 15°', 'gd-r') + dimH(90, 150, 80, '間距依圖') +
        t(200, 210, '敲彎後不斷裂、銲根不裂＝合格', 'gd-s')),
      ['剪力釘間距、數量依圖。', '抽樣用鐵鎚敲彎約 15°，銲接處不斷裂、不裂開才算合格。'],
      ['Khoảng cách, số lượng đinh chống cắt theo bản vẽ.', 'Lấy mẫu dùng búa đánh cong khoảng 15°, chỗ hàn không gãy, không nứt mới đạt.']),
    9: g(svg(rect(40, 110, 220, 40, 'gd-steel') + rect(40, 104, 220, 6, 'gd-coat') + `<circle cx="320" cy="100" r="30" class="gd-gauge"/>` + t(320, 105, 'μm', 'gd-s') +
        t(320, 150, '膜厚計', 'gd-s') + rect(140, 104, 30, 6, 'gd-rust') + t(155, 180, '銲接、碰傷處補漆', 'gd-r') + t(200, 40, '塗膜厚度符合規定', 'gd-b')),
      ['用膜厚計檢測塗膜厚度符合規定。', '現場銲接處、吊裝碰傷處要清除鏽後補漆。'],
      ['Đo độ dày màng sơn bằng máy đo, đạt quy định.', 'Chỗ hàn tại công trường, chỗ trầy khi cẩu lắp phải làm sạch gỉ rồi sơn dặm.']),
    10: g(svg(rect(20, 160, 360, 14, 'gd-steel') + line(30, 40, 370, 40, 'gd-rope') + person(200, 75) + line(200, 110, 240, 40, 'gd-lanyard') +
        `<path d="M40 200 Q200 225 360 200" class="gd-net"/>` + t(200, 236, '下方安全網', 'gd-g') + t(320, 30, '安全母索', 'gd-s')),
      ['高處作業設置安全母索，人員安全帶確實掛在母索上；下方設安全網。'],
      ['Làm việc trên cao phải có dây cứu sinh, dây đai an toàn của công nhân móc vào dây cứu sinh; bên dưới căng lưới an toàn.']),
    11: g(svg(line(200, 15, 200, 100, 'gd-hanger') + line(200, 100, 150, 125, 'gd-hanger') + line(200, 100, 250, 125, 'gd-hanger') + rect(130, 125, 140, 18, 'gd-steel') +
        rect(70, 90, 260, 140, 'gd-zone') + t(200, 200, '吊掛範圍內禁止人員進入', 'gd-r') + person(360, 120, '指揮') + t(60, 40, '吊具先檢查', 'gd-s')),
      ['吊裝前檢查鋼索、吊鉤、卸扣有沒有損傷。', '吊掛範圍拉警示帶管制，禁止人員進入；由專人指揮。'],
      ['Trước khi cẩu kiểm tra cáp, móc, ma ní có hư hỏng không.', 'Khu vực cẩu căng dây cảnh báo, cấm người vào; có người chuyên chỉ huy.']),
  };

  /* ---------- 52 彩色鋼板 ---------- */
  const wave = (y, x1 = 30, x2 = 370, cls = 'gd-sheet-l') => {
    let d = `M${x1} ${y}`;
    for (let x = x1; x < x2; x += 40) d += ` L${x + 8} ${y - 14} L${x + 20} ${y - 14} L${x + 28} ${y} L${x + 40} ${y}`;
    return `<path d="${d}" class="${cls}" fill="none"/>`;
  };
  const G52 = {
    0: g(matPic('彩色鋼板', '厚度、顏色和核定樣品一致，無刮傷'),
      ['彩色鋼板進場核對厚度、顏色與核定樣品一致，表面沒有刮傷、變形。'],
      ['Tôn màu nhập công trường đối chiếu độ dày, màu với mẫu được duyệt, bề mặt không trầy xước, biến dạng.']),
    1: g(svg(rect(30, 160, 340, 14, 'gd-steel') + [60, 140, 220, 300].map(x => rect(x, 138, 16, 22, 'gd-steel-l')).join('') +
        dimH(68, 148, 125, '@ 間距依圖') + t(200, 210, '檁條（C 型鋼）固定牢固、高度一致', 'gd-r') + t(200, 40, '檁條間距太大，鋼板會凹陷', 'gd-s')),
      ['檁條（C 型鋼）間距依施工圖，固定牢固、頂面高度一致。', '間距太大鋼板容易被踩凹、被風掀起。'],
      ['Khoảng cách xà gồ (thép C) theo bản vẽ thi công, cố định chắc chắn, mặt trên cùng cao độ.', 'Khoảng cách quá lớn tôn dễ bị giẫm móp, bị gió lật.']),
    2: g(lookPic('鍍鋅或防鏽漆完整', '生鏽、塗裝剝落', rust), ['檁條要鍍鋅或塗防鏽漆，切斷、銲接處要補漆。'],
      ['Xà gồ phải mạ kẽm hoặc sơn chống gỉ, chỗ cắt, chỗ hàn phải sơn dặm.']),
    3: g(svg(`<path d="M30 170 L210 110 L210 126 L30 186 Z" class="gd-alu"/>` + `<path d="M170 115 L370 50 L370 66 L170 131 Z" class="gd-deck"/>` +
        t(110, 205, '下片', 'gd-s') + t(300, 40, '上片', 'gd-s') + t(250, 150, '水流方向 ↙', 'gd-w') + t(200, 230, '上片壓在下片上面（順水搭接）', 'gd-r')),
      ['鋼板搭接要順著水流方向，上方的板壓在下方的板上面，雨水才不會倒灌。', '側向至少搭一個波峰，搭接長度依圖。'],
      ['Chồng mí tôn theo chiều nước chảy, tấm phía trên đè lên tấm phía dưới, nước mưa mới không chảy ngược vào.', 'Chồng ngang ít nhất một sóng, chiều dài chồng mí theo bản vẽ.']),
    4: g(svg(wave(130) + [44, 124, 204, 284].map(x => line(x + 10, 96, x + 10, 150, 'gd-bolt-l') + rect(x + 2, 112, 16, 4, 'gd-cap')).join('') +
        t(200, 60, '鎖在波峰＋防水墊片', 'gd-r') + t(200, 190, '鎖到墊片微微壓扁就好，不可壓壞', 'gd-s')),
      ['屋頂螺絲鎖在波峰上，每支都要有防水墊片。', '鎖到墊片微微壓扁即可，鎖太緊會壓壞墊片反而漏水。'],
      ['Vít mái bắn trên đỉnh sóng, mỗi vít phải có long đền chống thấm.', 'Siết đến khi long đền hơi bẹp là đủ, siết quá chặt làm hỏng long đền gây dột.']),
    5: g(svg(line(40, 190, 360, 110, 'gd-sheet-l') + line(40, 190, 360, 190, 'gd-axis') + line(360, 110, 360, 190, 'gd-axis') + t(375, 155, '坡度依圖', 'gd-dimt', 'end') +
        t(130, 150, '雨水 ↙', 'gd-w') + t(200, 60, '排水順暢、不積水', 'gd-r')),
      ['屋頂坡度依圖說施作，雨水能順利排到天溝，不會積水。'],
      ['Độ dốc mái theo bản vẽ, nước mưa thoát xuống máng xối thuận lợi, không đọng nước.']),
    6: g(svg(line(40, 190, 200, 100, 'gd-sheet-l') + line(200, 100, 360, 190, 'gd-sheet-l') + `<path d="M165 112 L200 90 L235 112" class="gd-sus-l" fill="none"/>` +
        dot(175, 112, 4, 'gd-sealant') + dot(225, 112, 4, 'gd-sealant') + t(200, 75, '屋脊收邊', 'gd-b') + t(200, 225, '屋脊、簷口、牆角收邊完整，防水膠填實', 'gd-r')),
      ['屋脊、簷口、牆角都要有收邊（泛水板），收邊和鋼板之間用防水膠填實。'],
      ['Nóc, mép mái, góc tường đều phải có diềm (tấm chắn nước), giữa diềm và tôn bơm keo chống thấm kín.']),
    7: g(svg(line(30, 70, 220, 120, 'gd-sheet-l') + `<path d="M210 110 L210 160 L300 160 L300 110" class="gd-sus-l" fill="none"/>` + rect(245, 160, 20, 70, 'gd-sus') +
        t(255, 100, '天溝', 'gd-b') + t(290, 210, '落水頭暢通', 'gd-s', 'start') + t(200, 40, '接縫不漏水，落水頭不可堵塞', 'gd-r')),
      ['天溝尺寸依圖，接縫處不可漏水。', '落水頭暢通，加裝濾網防止樹葉、垃圾堵塞。'],
      ['Kích thước máng xối theo bản vẽ, mối nối không được rò.', 'Phễu thu thông suốt, lắp lưới lọc chống lá cây, rác làm tắc.']),
    8: g(svg(wave(80) + [80, 160, 240, 320].map(x => line(x, 20, x - 10, 55, 'gd-water')).join('') + rect(30, 90, 340, 120, 'gd-paper') +
        t(200, 150, '室內檢查有無滲漏', 'gd-r') + t(200, 180, '特別看螺絲、搭接、收邊處', 'gd-s')),
      ['完成後在屋頂灑水，到室內檢查有沒有滲漏。', '螺絲、搭接、收邊、天溝這幾個地方最容易漏，要特別看。'],
      ['Hoàn thành thì tưới nước trên mái, vào trong kiểm tra có dột không.', 'Vít, chồng mí, diềm, máng xối là những chỗ dễ dột nhất, phải xem kỹ.']),
    9: g(lookPic('平整、乾淨', '凹陷、鐵屑生鏽', rust), ['鋼板平整沒有凹陷。', '鑽孔、切割的鐵屑要清乾淨，留著會生鏽，把鋼板表面染出鏽斑。'],
      ['Tôn phẳng, không móp.', 'Mạt sắt khi khoan, cắt phải dọn sạch, để lại sẽ gỉ làm tôn bị loang gỉ.']),
    10: g(svg(line(30, 200, 370, 100, 'gd-sheet-l') + line(30, 150, 370, 50, 'gd-rope') + person(200, 60) + line(200, 75, 215, 95, 'gd-lanyard') +
        rect(150, 150, 120, 10, 'gd-plank') + t(210, 185, '踏板（不直接踩採光板）', 'gd-s') + t(320, 40, '安全母索', 'gd-s')),
      ['屋頂作業設安全母索，人員確實使用安全帶。', '採光罩、易踏穿的地方鋪踏板或安全網，不可直接踩。'],
      ['Làm việc trên mái có dây cứu sinh, công nhân dùng dây đai an toàn đúng cách.', 'Chỗ tấm lấy sáng, chỗ dễ sụt phải lót ván đi hoặc lưới an toàn, không được giẫm trực tiếp.']),
  };

  /* ---------- 53 砌磚 ---------- */
  const bricks = (x0, y0, cols, rows, stagger = true, w = 40, h = 16) => {
    let s = '';
    for (let r = 0; r < rows; r++) {
      const off = stagger && r % 2 ? w / 2 : 0;
      for (let c = 0; c <= cols; c++) {
        const x = x0 + c * w - off;
        const x1 = Math.max(x, x0), x2 = Math.min(x + w, x0 + cols * w);
        if (x2 - x1 > 4) s += rect(x1, y0 - (r + 1) * h, x2 - x1 - 2, h - 2, 'gd-plank');
      }
    }
    return s;
  };
  const G53 = {
    0: g(matPic('紅磚', '尺寸正確、無破損裂紋'), ['紅磚尺寸符合規定，有破損、裂紋的挑出來不用。'],
      ['Gạch đúng kích thước quy định, viên vỡ, nứt phải loại ra không dùng.']),
    1: g(svg(bricks(80, 200, 6, 5, false) + [100, 160, 220, 280].map(x => line(x + 20, 40, x, 100, 'gd-water')).join('') +
        t(200, 30, '砌前充分澆水：表面乾、裡面濕', 'gd-r') + ng(60, 228, '乾磚會吸走砂漿水分，黏不牢')),
      ['紅磚砌之前要充分澆水，讓磚「裡面濕、表面乾」。', '乾磚會吸走砂漿的水分，砂漿黏不牢、容易裂。'],
      ['Gạch phải tưới đủ nước trước khi xây, để gạch "trong ẩm, ngoài khô".', 'Gạch khô hút nước của vữa, vữa bám không chắc, dễ nứt.']),
    2: g(svg(line(200, 30, 200, 220, 'gd-axis') + rect(170, 40, 60, 170, 'gd-plank2') + line(170, 40, 170, 210, 'gd-mark') + line(230, 40, 230, 210, 'gd-mark') +
        dimH(170, 230, 230, '1/2B 或 1B', -8) + t(300, 100, '墨線', 'gd-r', 'start') + t(90, 100, '牆位置依圖', 'gd-s')),
      ['依圖放樣，在地坪彈出牆的兩側墨線，確認位置和牆厚（半 B 磚約 12cm、1B 磚約 24cm）。'],
      ['Định vị theo bản vẽ, bật mực hai mép tường trên sàn, xác nhận vị trí và độ dày tường (tường 1/2B khoảng 12cm, 1B khoảng 24cm).']),
    3: g(svg(bricks(60, 210, 7, 10) + `<path d="M120 210 L120 120 L250 120" class="gd-pipe-route"/>` + rect(240, 110, 20, 20, 'gd-tie-box') +
        t(200, 30, '配管、開關盒位置確認後再砌', 'gd-r')),
      ['牆內的水電配管、開關盒位置先和水電確認好再砌，避免砌好再打牆。'],
      ['Ống điện nước, hộp công tắc trong tường xác nhận với bên điện nước trước rồi mới xây, tránh xây xong phải đục.']),
    4: g(svg(rect(70, 80, 80, 80, 'gd-paper') + t(110, 125, '水泥 1', 'gd-b') + rect(170, 80, 160, 80, 'gd-sand') + t(250, 125, '砂 3', 'gd-b') +
        t(200, 50, '1：3 水泥砂漿', 'gd-r') + ng(60, 200, '已硬化的砂漿不可加水再用')),
      ['砌磚用 1：3 水泥砂漿，隨拌隨用。', '已經開始硬化的砂漿不可加水攪拌再用。'],
      ['Xây gạch dùng vữa xi măng 1:3, trộn đến đâu dùng đến đó.', 'Vữa đã bắt đầu đông cứng không được thêm nước trộn lại dùng.']),
    5: g(svg(bricks(30, 200, 4, 8) + bricks(230, 200, 4, 8, false) + t(110, 50, '✔ 上下錯縫', 'gd-ok') + t(310, 50, '✘ 通縫', 'gd-ngt') +
        t(200, 228, '灰縫約 1cm、飽滿', 'gd-r')),
      ['灰縫厚度約 1cm，砂漿要飽滿。', '上下皮磚要錯開（錯縫），不可以縫對縫（通縫），否則牆容易從縫裂開。'],
      ['Mạch vữa dày khoảng 1cm, vữa phải đầy.', 'Các hàng gạch phải so le, không được mạch chồng mạch (trùng mạch), nếu không tường dễ nứt theo mạch.']),
    6: g(svg(line(20, 210, 380, 210, 'gd-floor') + bricks(100, 210, 5, 9) + dimV(320, 66, 210, '≦ 1.2m') + t(200, 40, '每天砌高不超過 1.2m', 'gd-r')),
      ['每天砌的高度不超過 1.2m，等下面的砂漿凝固再往上砌，以免被壓歪、倒塌。'],
      ['Mỗi ngày xây không quá 1,2m, chờ vữa phía dưới đông kết rồi mới xây tiếp, tránh bị đè lệch, sập.']),
    7: g(svg(bricks(100, 210, 5, 10) + line(320, 30, 320, 205, 'gd-laser') + dot(320, 208, 5, 'gd-tie') + rect(80, 40, 8, 170, 'gd-plank-l') +
        t(84, 30, '靠尺', 'gd-s') + t(330, 120, '吊線', 'gd-s', 'start') + t(200, 232, '垂直、平整誤差 ≦ 5mm', 'gd-r')),
      ['邊砌邊用吊線檢查垂直、用靠尺檢查平整，誤差在 5mm 以內。'],
      ['Vừa xây vừa kiểm tra độ thẳng đứng bằng dây dọi, độ phẳng bằng thước, sai số trong 5mm.']),
    8: g(svg(rect(30, 30, 60, 190, 'gd-con') + bricks(90, 220, 7, 11) + [188, 124, 60].map(y => line(50, y, 200, y, 'gd-bar')).join('') +
        t(60, 22, 'RC 柱', 'gd-s') + t(250, 22, '拉結筋：每 ___ 皮一支（依圖）', 'gd-r')),
      ['磚牆和 RC 柱、牆接合的地方，每隔幾皮（依圖）放一支拉結筋（植筋或預埋），讓磚牆和柱子拉在一起。'],
      ['Chỗ tường gạch tiếp giáp cột, tường BTCT, cứ vài hàng gạch (theo bản vẽ) đặt một thanh thép liên kết (cấy thép hoặc chờ sẵn), để tường gạch liên kết với cột.']),
    9: g(svg(bricks(40, 210, 8, 10) + rect(140, 90, 120, 120, 'gd-hole') + rect(110, 72, 180, 18, 'gd-con') + dimH(110, 140, 62, '擱置') + dimH(260, 290, 62, '擱置') +
        t(200, 150, '門窗開口', 'gd-s') + t(200, 30, '開口上方一定要做過梁', 'gd-r')),
      ['門窗開口上方要做過梁（RC 或鋼筋過梁），兩端擱在磚牆上的長度依圖。', '沒有過梁，上方的磚會往下壓裂。'],
      ['Phía trên ô cửa phải làm lanh tô (BTCT hoặc thép), chiều dài gối lên tường gạch hai đầu theo bản vẽ.', 'Không có lanh tô, gạch phía trên sẽ đè xuống gây nứt.']),
    10: g(svg(rect(30, 30, 340, 40, 'gd-con') + t(200, 55, '梁', 'gd-s') + bricks(30, 210, 9, 8) + rect(30, 72, 340, 10, 'gd-mortar') +
        t(200, 22, '先留縫，隔天再用砂漿塞滿', 'gd-r') + t(200, 230, '等下面的砂漿乾縮後再塞，梁底才不會裂縫', 'gd-s')),
      ['砌到梁底或板底時先留一點縫，隔天等下方乾縮後再用砂漿塞滿壓實，避免梁底出現裂縫。'],
      ['Xây đến đáy dầm hoặc đáy sàn thì chừa một khe nhỏ, hôm sau chờ phía dưới co ngót xong mới chèn vữa đầy chặt, tránh nứt ở đáy dầm.']),
    11: g(lookPic('牆面乾淨', '殘留砂漿', stain), ['牆面、地面殘留的砂漿趁還沒硬化前清除乾淨。'],
      ['Vữa thừa trên tường, sàn phải làm sạch trước khi đông cứng.']),
  };

  /* ---------- 54 環氧樹脂地坪 ---------- */
  const slab = (extra = '') => svg(rect(20, 150, 360, 70, 'gd-con') + extra);
  const G54 = {
    0: g(matPic('環氧樹脂', '品牌、色號一致，在有效期限內'), ['材料品牌、型號、色號和核定一致，並檢查包裝上的有效期限。'],
      ['Nhãn hiệu, mã sản phẩm, mã màu đúng phê duyệt, kiểm tra hạn sử dụng trên bao bì.']),
    1: g(slab(rect(170, 105, 60, 45, 'gd-gauge') + t(200, 133, '%', 'gd-b') + t(200, 60, '含水率依材料規定（常見 ≦ 8%）', 'gd-r') + t(200, 85, '混凝土養護 ≧ 28 天', 'gd-s')),
      ['混凝土要養護 28 天以上，用水分計量含水率，符合材料規定（常見 8% 以下）才能施工。', '太濕會造成塗層起泡、剝落。'],
      ['Bê tông phải bảo dưỡng từ 28 ngày, đo độ ẩm bằng máy, đạt quy định vật liệu (thường ≦ 8%) mới thi công.', 'Quá ẩm làm lớp phủ bị phồng rộp, bong tróc.']),
    2: g(slab(`<path d="M60 150 L80 170 L70 190" class="gd-crack"/>` + rect(240, 140, 80, 10, 'gd-putty') + t(70, 120, '✘ 裂縫', 'gd-ngt') + t(280, 120, '✔ 先修補', 'gd-ok') +
        t(200, 50, '研磨去浮漿、油污', 'gd-r')),
      ['用研磨機把表面浮漿、油污磨掉。', '裂縫、凹洞先用修補材補平，再進行下一步。'],
      ['Dùng máy mài bỏ lớp vữa nổi, dầu mỡ trên bề mặt.', 'Vết nứt, lỗ lõm vá phẳng bằng vật liệu sửa chữa trước rồi mới làm bước tiếp.']),
    3: g(lookPic('吸塵乾淨', '粉塵殘留', stain), ['研磨後用吸塵器把粉塵完全清除，粉塵會讓底漆黏不牢。'],
      ['Sau khi mài dùng máy hút bụi làm sạch hoàn toàn, bụi làm sơn lót bám không chắc.']),
    4: g(slab(rect(20, 144, 360, 6, 'gd-paint2') + rect(150, 120, 80, 20, 'gd-plank2') + line(190, 120, 240, 60, 'gd-hanger') + t(300, 60, '滾輪', 'gd-s') +
        t(200, 30, '底漆均勻滲透，不漏塗', 'gd-r')),
      ['底漆均勻滾塗，讓它滲進混凝土，不可漏塗。'],
      ['Lăn sơn lót đều, cho thấm vào bê tông, không được sót.']),
    5: g(slab(rect(20, 144, 360, 6, 'gd-paint2') + rect(20, 130, 360, 14, 'gd-putty') + t(200, 141, '中塗', 'gd-bt') + t(200, 110, '中塗（批土）填平，厚度依規定', 'gd-r')),
      ['中塗（批土）把表面填平，厚度依材料規定。'],
      ['Lớp giữa (bả) làm phẳng bề mặt, độ dày theo quy định vật liệu.']),
    6: g(slab(rect(20, 144, 360, 6, 'gd-paint2') + rect(20, 130, 360, 14, 'gd-putty') + rect(20, 116, 360, 14, 'gd-paint') + dimV(370, 116, 130, '___ mm', 'left') +
        `<circle cx="300" cy="123" r="4" class="gd-bubble"/>` + t(300, 100, '✘ 氣泡、針孔', 'gd-ngt') + t(110, 100, '✔ 顏色均勻', 'gd-ok')),
      ['面漆厚度依規定，顏色均勻。', '不可有氣泡、針孔、流痕。'],
      ['Sơn phủ dày theo quy định, màu đều.', 'Không được có bọt khí, lỗ kim, vết chảy.']),
    7: g(slab(rect(20, 130, 360, 20, 'gd-paint') + `<circle cx="200" cy="90" r="30" class="gd-gauge"/>` + t(200, 95, 'mm', 'gd-s') + t(200, 40, '抽測膜厚並記錄', 'gd-r')),
      ['依規定位置抽測塗膜厚度，數值寫在「實際檢查結果」欄。'],
      ['Đo xác suất độ dày màng sơn tại vị trí quy định, ghi trị số vào cột "kết quả kiểm tra thực tế".']),
    8: g(checklist('施工環境', ['溫度在材料規定範圍內', '相對濕度 ≦ 85%', '通風良好', '嚴禁煙火（溶劑型）']),
      ['溫度、濕度要在材料規定範圍內（濕度 85% 以下），下雨天、太冷不施工。', '溶劑型材料會揮發可燃氣體：保持通風、嚴禁煙火，作業人員戴防毒口罩。'],
      ['Nhiệt độ, độ ẩm phải trong phạm vi quy định vật liệu (độ ẩm ≦ 85%), trời mưa, quá lạnh không thi công.', 'Vật liệu gốc dung môi bay hơi khí dễ cháy: giữ thông gió, nghiêm cấm lửa, công nhân đeo mặt nạ phòng độc.']),
    9: g(slab(rect(20, 130, 360, 20, 'gd-paint') + line(40, 100, 360, 100, 'gd-alert') + rect(140, 50, 120, 40, 'gd-sign') + t(200, 76, '養護中 禁止進入', 'gd-b')),
      ['養護期間（天數依材料）拉警示帶、放告示，禁止人員、車輛進入。'],
      ['Trong thời gian bảo dưỡng (số ngày theo vật liệu) căng dây cảnh báo, đặt biển, cấm người và xe đi vào.']),
    10: g(svg(rect(20, 30, 40, 190, 'gd-wall') + rect(60, 150, 320, 70, 'gd-con') + rect(60, 136, 320, 14, 'gd-paint') + `<path d="M60 136 Q60 110 60 100 L68 100 Q68 128 90 136" class="gd-paint"/>` +
        rect(220, 136, 8, 84, 'gd-sealant') + t(224, 120, '伸縮縫', 'gd-s') + t(110, 90, '牆邊收邊', 'gd-s') + t(250, 40, '平整、收邊完整', 'gd-r')),
      ['地坪表面平整；牆邊、伸縮縫收邊完整（伸縮縫要留，不可直接塗過去，否則會裂）。'],
      ['Mặt sàn phẳng; mép tường, khe co giãn hoàn thiện đầy đủ (khe co giãn phải chừa lại, không sơn phủ qua, nếu không sẽ nứt).']),
  };

  /* ---------- 55 配電盤安裝 ---------- */
  const panel = (extra = '', x = 140) => svg(line(20, 220, 380, 220, 'gd-floor') + rect(x, 30, 120, 190, 'gd-board') +
    [60, 90, 120, 150].map(y => rect(x + 20, y, 80, 16, 'gd-steel-l')).join('') + extra);
  const G55 = {
    0: g(matPic('配電盤', '型式、規格、廠牌與送審一致，附試驗報告'),
      ['配電盤進場核對型式、規格、廠牌與核定送審資料一致，並附出廠試驗報告。'],
      ['Tủ điện nhập công trường đối chiếu kiểu, quy cách, nhãn hiệu với hồ sơ duyệt, kèm báo cáo thử nghiệm xuất xưởng.']),
    1: g(svg(rect(20, 30, 360, 16, 'gd-wall') + rect(150, 46, 100, 30, 'gd-board') + t(200, 66, '配電盤', 'gd-s') + rect(120, 76, 160, 120, 'gd-zone') +
        dimV(300, 76, 196, '工作空間') + person(200, 100) + t(200, 225, '盤前留足工作空間，不可堆放物品', 'gd-r')),
      ['配電盤前方留足夠的工作空間（依用戶用電設備裝置規則，低壓一般約 0.9m 以上），方便操作和維修。', '盤前不可堆放物品。'],
      ['Phía trước tủ chừa đủ không gian thao tác (theo quy tắc lắp đặt thiết bị điện, hạ thế thường từ khoảng 0,9m), thuận tiện thao tác và sửa chữa.', 'Không được để đồ trước tủ.']),
    2: g(panel(rect(130, 210, 140, 10, 'gd-steel') + dot(145, 215, 4, 'gd-bolt') + dot(255, 215, 4, 'gd-bolt') + line(120, 25, 280, 25, 'gd-laser') +
        t(330, 120, '水平', 'gd-s') + t(330, 140, '垂直', 'gd-s') + t(70, 120, '固定牢固', 'gd-r')),
      ['配電盤用基座、膨脹螺栓固定牢固，水平、垂直都要調好。'],
      ['Tủ điện cố định chắc chắn bằng đế, bu lông nở, chỉnh thẳng ngang, thẳng đứng.']),
    3: g(lookPic('塗裝完整', '碰撞凹陷、刮傷', crack), ['盤體沒有碰撞凹陷、刮傷，塗裝完整；盤門開關順暢。'],
      ['Vỏ tủ không móp méo, trầy xước, sơn nguyên vẹn; cửa tủ đóng mở trơn tru.']),
    4: g(panel([['1F 照明', 72], ['1F 插座', 102], ['冷氣', 132], ['備用', 162]].map(([s, y]) => t(200, y, s, 'gd-bt')).join('') +
        t(70, 100, '名稱清楚', 'gd-r') + t(330, 100, '⇄ 單線圖', 'gd-s')),
      ['每個迴路都要標示名稱，和單線圖一致，之後維修才找得到。'],
      ['Mỗi mạch phải ghi tên, khớp với sơ đồ một sợi, sau này sửa chữa mới tìm được.']),
    5: g(svg(rect(150, 50, 100, 140, 'gd-board') + rect(180, 100, 40, 30, 'gd-steel-l') + t(200, 80, '___ A', 'gd-b') + t(200, 160, '___ kA', 'gd-b') +
        t(320, 80, '額定電流', 'gd-s') + t(320, 160, '啟斷容量', 'gd-s') + t(200, 225, '依單線圖', 'gd-r')),
      ['斷路器的額定電流（A）、啟斷容量（kA）依單線圖，不可隨意替換成較小規格。'],
      ['Dòng định mức (A), khả năng cắt (kA) của aptomat theo sơ đồ một sợi, không tự ý thay quy cách nhỏ hơn.']),
    6: g(svg(rect(60, 60, 280, 40, 'gd-steel-l') + ['R', 'S', 'T', 'N', 'E'].map((s, i) => dot(100 + i * 50, 80, 7, 'gd-bolt') + line(100 + i * 50, 80, 100 + i * 50, 180, 'gd-copper-w') + t(100 + i * 50, 200, s, 'gd-b')).join('') +
        t(200, 40, '端子鎖緊、壓接端子規格正確', 'gd-r') + t(200, 228, '線色、相序正確', 'gd-s')),
      ['端子鎖緊（可做記號確認），壓接端子規格和電線相符。', '線色、相序（R、S、T、N、接地 E）正確。'],
      ['Siết chặt cầu đấu (có thể đánh dấu để xác nhận), đầu cốt đúng quy cách với dây điện.', 'Màu dây, thứ tự pha (R, S, T, N, tiếp địa E) chính xác.']),
    7: g(panel(`<path d="M260 60 Q300 80 260 100" class="gd-copper-w" fill="none"/>` + t(310, 82, '盤門接地線', 'gd-s', 'start') + line(200, 200, 200, 238, 'gd-copper') + t(240, 236, '接地', 'gd-s')),
      ['盤體、盤門都要接地，盤門用軟銅線跨接，避免漏電時觸電。'],
      ['Vỏ tủ, cửa tủ đều phải tiếp địa, cửa tủ nối bằng dây đồng mềm, tránh bị giật khi rò điện.']),
    8: g(svg(rect(150, 50, 100, 140, 'gd-board') + dot(200, 100, 12, 'gd-tie') + t(200, 105, 'T', 'gd-b') + t(200, 150, '漏電斷路器', 'gd-s') +
        t(320, 100, '按測試鈕', 'gd-s') + t(320, 120, '會跳脫＝正常', 'gd-g') + t(200, 225, '浴室、廚房、戶外等依規定設置', 'gd-r')),
      ['浴室、廚房、戶外、潮濕場所等依規定設漏電斷路器。', '按測試鈕（T）會跳脫才是正常。'],
      ['Phòng tắm, bếp, ngoài trời, nơi ẩm ướt... lắp aptomat chống dòng rò theo quy định.', 'Nhấn nút thử (T) mà nhảy mới là bình thường.']),
    9: g(svg(rect(50, 80, 100, 80, 'gd-gauge') + t(100, 125, 'MΩ', 'gd-b') + line(150, 110, 260, 110, 'gd-copper-w') + rect(260, 60, 90, 120, 'gd-board') +
        t(200, 40, '絕緣電阻測試', 'gd-b') + t(200, 210, '紀錄見 45 號表', 'gd-r')),
      ['送電前用高阻計測絕緣電阻，數值符合規定；詳細紀錄填在 45 號「配線及絕緣電阻測試」表。'],
      ['Trước khi cấp điện đo điện trở cách điện bằng mêgôm mét, trị số đạt quy định; biên bản chi tiết ghi vào phiếu số 45 "Đi dây và đo điện trở cách điện".']),
    10: g(checklist('送電前檢查', ['盤內清潔，沒有遺留工具、鐵屑', '螺絲全部鎖緊', '蓋板、隔板裝回', '通知相關人員']),
      ['送電前確認盤內清潔、沒有遺留工具或鐵屑，蓋板裝好，並通知相關人員。'],
      ['Trước khi cấp điện xác nhận trong tủ sạch sẽ, không để quên dụng cụ hoặc mạt sắt, lắp tấm che, thông báo người liên quan.']),
    11: g(svg(rect(150, 40, 100, 120, 'gd-board') + rect(185, 80, 30, 40, 'gd-steel-l') + `<path d="M190 130 Q200 115 210 130" class="gd-hanger" fill="none"/>` + rect(186, 130, 28, 22, 'gd-tie-box') +
        rect(220, 150, 90, 50, 'gd-sign') + t(265, 172, '禁止送電', 'gd-ngt') + t(265, 190, '作業中', 'gd-s') + t(200, 225, '上鎖、掛牌、驗電，專人操作', 'gd-r')),
      ['停電作業時，開關要上鎖並掛「禁止送電」牌，作業前先驗電確認沒電。', '停送電由專人操作，不可隨意開關。'],
      ['Khi làm việc cắt điện, cầu dao phải khóa và treo biển "cấm đóng điện", trước khi làm thử điện xác nhận không có điện.', 'Cắt / cấp điện do người chuyên trách thao tác, không tự ý đóng cắt.']),
  };

  /* ---------- 56 弱電系統 ---------- */
  const G56 = {
    0: g(matPic('網路線 Cat.6', '線材規格、廠牌和核定一致'), ['線材規格（例如 Cat.6 網路線）、廠牌和核定送審一致。'],
      ['Quy cách dây (ví dụ cáp mạng Cat.6), nhãn hiệu đúng hồ sơ duyệt.']),
    1: g(svg(`<path d="M40 60 L200 60 Q260 60 260 120 L260 210" class="gd-pipe-b" fill="none"/>` + t(290, 100, '彎曲半徑夠大', 'gd-g', 'start') +
        t(120, 40, '弱電管', 'gd-s') + t(200, 230, '弱電、強電不可共管', 'gd-r')),
      ['配管管徑、彎曲半徑依規定，彎太急會拉不過線、傷到線。', '弱電不可和強電（電力線）穿在同一支管。'],
      ['Đường kính ống, bán kính uốn theo quy định, uốn gấp quá sẽ không kéo dây được, làm hỏng dây.', 'Dây điện nhẹ không được đi chung ống với dây điện động lực.']),
    2: g(svg(rect(40, 60, 320, 24, 'gd-steel-l') + t(200, 50, '強電線架', 'gd-s') + rect(40, 150, 320, 24, 'gd-steel-l') + t(200, 200, '弱電線架', 'gd-s') +
        dimV(380, 84, 150, '≧ 30cm', 'left') + t(120, 120, '分開配設或加隔板', 'gd-r')),
      ['弱電和強電線路分開配設，平行時間距 30cm 以上或加隔板，避免干擾（網路、廣播出現雜訊）。'],
      ['Dây điện nhẹ và điện động lực đi riêng, khi song song cách từ 30cm hoặc có vách ngăn, tránh nhiễu (mạng, phát thanh bị nhiễu).']),
    3: g(svg(line(40, 120, 360, 120, 'gd-pipe-b') + line(30, 120, 370, 120, 'gd-copper-w') + `<path d="M120 190 Q140 160 160 190 Q140 210 120 190" class="gd-copper-w" fill="none"/>` +
        t(140, 225, '✘ 扭折、打結', 'gd-ngt') + t(300, 200, '兩端預留長度', 'gd-s') + t(200, 60, '不可硬拉、不可扭折', 'gd-r')),
      ['拉線不可超過線材容許拉力，不可扭折、打結（網路線折到會影響速度）。', '兩端預留足夠長度給後續接線。'],
      ['Kéo dây không vượt lực kéo cho phép, không xoắn gập, thắt nút (cáp mạng bị gập ảnh hưởng tốc độ).', 'Hai đầu chừa đủ chiều dài để đấu nối sau.']),
    4: g(svg(line(80, 120, 320, 120, 'gd-copper-w') + rect(50, 105, 50, 30, 'gd-sign') + t(75, 125, 'A-01', 'gd-bt') + rect(300, 105, 50, 30, 'gd-sign') + t(325, 125, 'A-01', 'gd-bt') +
        t(200, 70, '兩端標籤編號相同', 'gd-r') + t(200, 180, '和系統圖一致', 'gd-s')),
      ['每條線兩端貼上相同的標籤編號，並和系統圖一致，之後維修才找得到。'],
      ['Hai đầu mỗi dây dán nhãn số giống nhau, khớp với sơ đồ hệ thống, sau này sửa chữa mới tìm được.']),
    5: g(svg(rect(40, 30, 320, 190, 'gd-wall') + line(20, 220, 380, 220, 'gd-floor') + rect(180, 150, 30, 30, 'gd-board') + dimV(230, 180, 220, '高度依圖') +
        t(200, 60, '出線盒高度、位置依圖', 'gd-r')),
      ['資訊插座、電話、對講等出線盒的高度、位置依圖。'],
      ['Chiều cao, vị trí hộp ổ cắm mạng, điện thoại, liên lạc nội bộ theo bản vẽ.']),
    6: g(svg(rect(130, 20, 140, 200, 'gd-board') + [40, 60, 80, 100, 120, 140, 160, 180].map(y => rect(140, y, 120, 14, 'gd-steel-l')).join('') +
        `<path d="M265 50 L290 50 L290 190" class="gd-copper-w" fill="none"/>` + t(320, 120, '理線整齊', 'gd-s', 'start') + t(70, 120, '固定牢固', 'gd-s') + t(200, 236, '散熱、通風良好', 'gd-r')),
      ['機櫃固定牢固，線材用理線架整理整齊，機櫃散熱通風良好。'],
      ['Tủ rack cố định chắc chắn, dây được sắp xếp gọn bằng thanh quản lý cáp, tủ tản nhiệt thông gió tốt.']),
    7: g(svg(rect(130, 30, 140, 170, 'gd-board') + line(200, 200, 200, 230, 'gd-copper') + rect(150, 226, 100, 8, 'gd-copper') + t(300, 225, '接地排', 'gd-s', 'start') +
        t(200, 120, '機櫃', 'gd-s') + t(200, 20, '機櫃、設備接地確實', 'gd-r')),
      ['機櫃與設備確實接地，避免雷擊、靜電損壞設備。'],
      ['Tủ rack và thiết bị tiếp địa chắc chắn, tránh sét, tĩnh điện làm hỏng thiết bị.']),
    8: g(svg(rect(30, 90, 70, 60, 'gd-gauge') + t(65, 125, '測試儀', 'gd-bt') + line(100, 120, 300, 120, 'gd-copper-w') + rect(300, 90, 70, 60, 'gd-gauge') + t(335, 125, '遠端', 'gd-bt') +
        dimH(100, 300, 80, '≦ 90m') + ok(110, 190, '接線圖正確、測試通過') + t(200, 225, '測試報告留存', 'gd-s')),
      ['每條網路線用測試儀檢測：接線圖正確、長度 90m 以內、測試通過，報告留存。'],
      ['Mỗi cáp mạng đo bằng máy kiểm tra: sơ đồ đấu đúng, chiều dài trong 90m, kiểm tra đạt, lưu báo cáo.']),
    9: g(checklist('電話系統', ['每支分機撥打測試', '外線撥入、撥出正常', '號碼和標示一致']), ['每支分機都要撥打測試，外線撥入撥出正常，號碼和標示一致。'],
      ['Gọi thử từng máy nhánh, gọi vào gọi ra đường ngoài bình thường, số khớp với nhãn.']),
    10: g(svg(rect(40, 40, 60, 30, 'gd-steel') + `<path d="M100 50 L360 20 L360 200 L100 65 Z" class="gd-light"/>` + person(300, 110) +
        t(70, 100, '攝影機', 'gd-s') + t(200, 225, '畫面清晰、角度符合需求、錄影正常', 'gd-r')),
      ['監視器畫面清晰，拍攝角度涵蓋需要的範圍。', '確認錄影功能正常、可以調閱。'],
      ['Hình ảnh camera rõ nét, góc quay bao phủ khu vực cần thiết.', 'Xác nhận chức năng ghi hình bình thường, xem lại được.']),
    11: g(svg(rect(60, 90, 40, 60, 'gd-board') + `<path d="M100 95 L140 70 L140 170 L100 145 Z" class="gd-steel"/>` +
        [30, 55, 80].map(r => `<path d="M${150 + r} ${120 - r} Q${170 + r} 120 ${150 + r} ${120 + r}" class="gd-water-l"/>`).join('') +
        rect(290, 90, 60, 70, 'gd-board') + t(320, 180, '對講機', 'gd-s') + t(200, 225, '各區音量正常，對講通話清楚', 'gd-r')),
      ['廣播分區逐區測試，音量正常、聽得清楚。', '對講機逐台測試，通話清楚。'],
      ['Thử phát thanh từng khu, âm lượng bình thường, nghe rõ.', 'Thử từng máy liên lạc nội bộ, đàm thoại rõ ràng.']),
  };

  Object.assign(window.SK_GUIDES, { '50': G50, '51': G51, '52': G52, '53': G53, '54': G54, '55': G55, '56': G56 });
})();

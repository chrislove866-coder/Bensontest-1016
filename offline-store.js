/*! © 2026 周柏駪 版權所有 All rights reserved. 未經書面同意，不得重製、改作或散布。 */
/**
 * 自主檢查表離線版：資料存在裝置本身（瀏覽器 IndexedDB），不需伺服器、不需網路
 * 提供與主網站相同介面的 SK_STORE（見 web-prototype/js/selfcheck-store-server.js），
 * 另加 OFFLINE 物件管理「工地」（工程名稱）與備份匯出／匯入。
 *
 * 資料：
 *   forms 表：每份檢查表 { id, project, template, location, date, contractor, sub, timing, marks,
 *             notes, review, signs, extras, fix, std, version, createdAt, updatedAt }
 *             fix：不合格項目的改善追蹤 {項目序號: {due 改善期限, done 改善完成日期, ph 改善照片}}（其他檢查項目的放在 extras 每列的 due、done、ph）
 *             ph：{b 改善前, m 改善中, a 改善後: [{f 照片 id, d 日期}]}，照片檔放在 files 表（F 開頭，與主網站 selfcheck.py clean_photos 相同）
 *             std：儲存時當下的管理標準修改 {項目序號: 文字}（之後工地再改，已填的表不會跟著變）
 *   kv 表   ：projects（工地清單 [{id, name, stds?}]；stds＝這個工地修改過的管理標準 {範本: {項目序號: 文字}}）、
 *             current（目前工地 id）、
 *             company（公司名稱，印在表頭，可空白）、customTemplates（使用者自己新增的範本 {C01: {...}}）、
 *             lastBackup（上次匯出備份的時間，用來提醒「超過 7 天沒備份」）
 *   平面圖巡查筆記（js/pages/plan-notes.js；與主網站 server/plans.py 格式相同）：
 *     sheets 表：裁掉圖框的平面圖 { id, project, floor, kind, name, w, h, cal（疊圖對位點，可無）, createdAt }
 *     pins 表  ：圖上的標記 { id, project, sheet, no, x, y, cat, status, text, unit, due, found, by, photos, fixPhotos, log, version… }
 *     files 表 ：圖檔與照片 { id, blob }
 *   施工日誌（js/pages/daily-log*.js；邀請碼解鎖後才有畫面，資料格式與主網站 server/dailylog.py 相同）：
 *     dlBoq 表 ：每個工地的標單與工程資料 { project, info, source, items, plan, importedAt, updatedAt, version }
 *     dlLogs 表：每日日誌 { id, project, date, …, sign 簽名, updatedAt, version }
 * 新增工地時，自動為每份範本建立一份空白檢查表（與主網站相同）。
 * 自訂範本與內建範本一起使用；沒有越南文，切到越南文時顯示中文。
 */
(function () {
  const STORE_REV = 'c57a6c38ab77cf19071edfcea24ca4ed74265828fc3ff4c57200daa319188335'; // 資料格式識別碼
  const DB_NAME = 'selfcheck-offline';
  const BACKUP_APP = 'selfcheck-offline';
  const REMIND_DAYS = 7;
  let dbp = null;
  let tplCache = null; // 內建範本（data/templates.json）
  let custom = {};     // 自訂範本
  let company = '';

  /* ---------- IndexedDB 小工具 ---------- */
  function db() {
    dbp = dbp || new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 3);
      req.onupgradeneeded = e => {
        const d = req.result;
        if (e.oldVersion < 1) {
          d.createObjectStore('forms', { keyPath: 'id' }).createIndex('project', 'project');
          d.createObjectStore('kv', { keyPath: 'key' });
        }
        if (e.oldVersion < 2) { // 2026-11-09 平面圖巡查筆記
          d.createObjectStore('sheets', { keyPath: 'id' }).createIndex('project', 'project');
          d.createObjectStore('pins', { keyPath: 'id' }).createIndex('project', 'project');
          d.createObjectStore('files', { keyPath: 'id' });
        }
        if (e.oldVersion < 3) { // 2026-12-02 施工日誌
          d.createObjectStore('dlBoq', { keyPath: 'project' });
          d.createObjectStore('dlLogs', { keyPath: 'id' }).createIndex('project', 'project');
        }
      };
      req.onsuccess = () => {
        // 別的分頁要升級資料庫時先關掉這邊，避免卡住
        req.result.onversionchange = () => { req.result.close(); dbp = null; };
        resolve(req.result);
      };
      req.onerror = () => reject(new Error('無法開啟裝置上的資料庫（可能是瀏覽器的無痕模式或儲存空間不足）'));
    });
    return dbp;
  }
  async function tx(stores, mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const t = d.transaction(stores, mode);
      let result;
      Promise.resolve(fn(t)).then(r => { result = r; }, reject);
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error || new Error('資料庫寫入失敗'));
      t.onabort = () => reject(t.error || new Error('資料庫寫入失敗（可能是儲存空間不足）'));
    });
  }
  const req = r => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  const kvGet = async key => (await tx(['kv'], 'readonly', t => req(t.objectStore('kv').get(key))))?.value;
  const kvSet = (key, value) => tx(['kv'], 'readwrite', t => { t.objectStore('kv').put({ key, value }); });
  const newId = p => p + Math.random().toString(16).slice(2, 10) + Date.now().toString(16).slice(-4);
  const now = () => Math.floor(Date.now() / 1000);

  /* ---------- 範本（內建＋自訂） ---------- */
  async function templates() {
    if (!tplCache) {
      const res = await fetch('data/templates.json');
      if (!res.ok) throw new Error('無法讀取檢查表範本');
      tplCache = await res.json();
    }
    // 自訂範本用到新的工作類別時，接在內建類別後面
    const categories = [...tplCache.categories];
    Object.keys(custom).sort().forEach(id => { if (!categories.includes(custom[id].category)) categories.push(custom[id].category); });
    return { ...tplCache, categories, templates: { ...tplCache.templates, ...custom } };
  }

  const allForms = () => tx(['forms'], 'readonly', t => req(t.objectStore('forms').getAll()));
  const str = (v, max) => String(v ?? '').trim().slice(0, max);
  function cleanTemplate(t) {
    const title = str(t.title, 60);
    const category = str(t.category, 20);
    if (!title) throw new Error('請填寫檢查表名稱');
    if (!category) throw new Error('請填寫工作類別');
    const items = (Array.isArray(t.items) ? t.items : [])
      .map(it => [str(it && it[0], 200), str(it && it[1], 300)])
      .filter(([name]) => name);
    if (!items.length) throw new Error('至少要有一個檢查項目（空白的項目不會儲存）');
    if (items.length > 80) throw new Error('檢查項目最多 80 項');
    return { category, title, sub: str(t.sub, 60), items, custom: true };
  }
  // 新增（id 空白）或修改自訂範本；修改時舊表單的標記照項目順序保留
  async function saveTemplate(id, t) {
    const tpl = cleanTemplate(t);
    const all = (await templates()).templates;
    if (Object.entries(all).some(([k, x]) => k !== id && x.title === tpl.title)) {
      throw new Error(`已經有「${tpl.title}」這份檢查表，請換一個名稱`);
    }
    if (id && !custom[id]) throw new Error('內建範本不能修改，請用「複製」另存一份自訂範本');
    if (!id) {
      const n = Math.max(0, ...Object.keys(custom).map(k => parseInt(k.slice(1), 10) || 0)) + 1;
      id = 'C' + String(n).padStart(2, '0');
    }
    const n = tpl.items.length;
    const stale = (await allForms()).filter(f => f.template === id && f.marks.length !== n);
    custom = { ...custom, [id]: tpl };
    await tx(['forms', 'kv'], 'readwrite', t => {
      t.objectStore('kv').put({ key: 'customTemplates', value: custom });
      stale.forEach(f => {
        const marks = Array.from({ length: n }, (_, i) => f.marks[i] ?? null);
        const notes = Object.fromEntries(Object.entries(f.notes || {}).filter(([k]) => +k < n));
        t.objectStore('forms').put({ ...f, marks, notes });
      });
    });
    await fillMissing();
    return id;
  }
  async function deleteTemplate(id) {
    if (!custom[id]) throw new Error('內建範本不能刪除');
    const gone = (await allForms()).filter(f => f.template === id);
    const { [id]: _, ...rest } = custom;
    custom = rest;
    await tx(['forms', 'kv', 'files'], 'readwrite', t => {
      gone.forEach(f => { t.objectStore('forms').delete(f.id); formPhotos(f).forEach(x => t.objectStore('files').delete(x)); });
      t.objectStore('kv').put({ key: 'customTemplates', value: custom });
    });
  }
  // 這份範本在所有工地已填寫過幾份（修改、刪除前提醒用）
  const templateUsage = async id => (await allForms()).filter(f => f.template === id && f.version > 0).length;

  function blankForm(project, tid, n, location = '') {
    const t = now();
    return {
      id: newId('L'), project, template: tid, location, date: '', contractor: '', sub: '', timing: [],
      marks: Array(n).fill(null), notes: {}, review: { status: null, date: '', title: '' }, signs: {},
      version: 0, createdAt: t, updatedAt: t,
    };
  }
  async function projectSet(project) {
    const tpl = (await templates()).templates;
    return Object.keys(tpl).sort().map(tid => blankForm(project, tid, tpl[tid].items.length));
  }

  /* ---------- 工地（工程名稱） ---------- */
  const DEFAULT_PROJECT = '我的工地'; // 第一次開啟時的暫用名稱，進入檢查表時會請使用者改成實際工地名稱
  let projects = [];
  let current = null;

  async function init() {
    custom = (await kvGet('customTemplates')) || {};
    company = (await kvGet('company')) || '';
    projects = (await kvGet('projects')) || [];
    current = await kvGet('current');
    if (!projects.length) await addProject(DEFAULT_PROJECT);
    if (!projects.some(p => p.id === current)) await setCurrent(projects[0].id);
    const all = await templates();
    const tpl = all.templates;
    // 範本調整（例如 2026-10-17 把 49 號併入 23 號）：依 migrations 把舊表單的標記搬到新位置
    for (const m of all.migrations || []) {
      const stale = (await allForms())
        .filter(f => f.template === m.template && f.marks.length === m.fromItems);
      if (!stale.length || !tpl[m.template]) continue;
      const n = tpl[m.template].items.length;
      await tx(['forms'], 'readwrite', t => stale.forEach(f => {
        const marks = Array(n).fill(null), notes = {};
        m.map.forEach((to, from) => {
          marks[to] = f.marks[from];
          if (f.notes && f.notes[from] != null) notes[to] = f.notes[from];
        });
        t.objectStore('forms').put({ ...f, marks, notes });
      }));
    }
    await fillMissing();
    await numberAll();
  }
  // 範本新增後（例如 46 號、自訂範本），每個工地補上該範本的空白表
  async function fillMissing() {
    const tpl = (await templates()).templates;
    for (const p of projects) {
      const have = new Set((await formsOf(p.id)).map(f => f.template));
      const missing = Object.keys(tpl).sort().filter(t => !have.has(t));
      if (missing.length) {
        await tx(['forms'], 'readwrite', t => missing.forEach(tid =>
          t.objectStore('forms').put(blankForm(p.id, tid, tpl[tid].items.length))));
      }
    }
  }
  const formsOf = project => tx(['forms'], 'readonly', t =>
    req(t.objectStore('forms').index('project').getAll(project)));

  function cleanName(name, exceptId) {
    name = String(name || '').trim();
    if (!name || name.length > 50) throw new Error('工地名稱需為 1～50 個字');
    if (projects.some(p => p.name === name && p.id !== exceptId)) throw new Error(`工地「${name}」已存在`);
    return name;
  }
  async function addProject(name) {
    const p = { id: newId('P'), name: cleanName(name) };
    const set = await projectSet(p.id);
    projects = [...projects, p];
    await tx(['forms', 'kv'], 'readwrite', t => {
      set.forEach(f => t.objectStore('forms').put(f));
      t.objectStore('kv').put({ key: 'projects', value: projects });
    });
    return p;
  }
  async function renameProject(id, name) {
    const n = cleanName(name, id);
    projects = projects.map(p => (p.id === id ? { ...p, name: n } : p));
    await kvSet('projects', projects);
  }
  async function deleteProject(id) {
    if (projects.length === 1) throw new Error('至少要保留一個工地');
    const gone = await formsOf(id);
    const { sheets, pins, overlays } = await plansOf(id);
    const ovLeft = (await allOverlays()).filter(o => o.project !== id);
    const dlGone = await dlLogsOf(id);
    projects = projects.filter(p => p.id !== id);
    await tx(['forms', 'kv', 'sheets', 'pins', 'files', 'dlBoq', 'dlLogs'], 'readwrite', t => {
      t.objectStore('dlBoq').delete(id);
      dlGone.forEach(x => t.objectStore('dlLogs').delete(x.id));
      gone.forEach(f => { t.objectStore('forms').delete(f.id); formPhotos(f).forEach(x => t.objectStore('files').delete(x)); });
      t.objectStore('kv').put({ key: 'projects', value: projects });
      sheets.forEach(x => { t.objectStore('sheets').delete(x.id); t.objectStore('files').delete(x.id); });
      pins.forEach(x => { t.objectStore('pins').delete(x.id); pinFiles(x).forEach(f => t.objectStore('files').delete(f)); });
      t.objectStore('kv').put({ key: 'overlays', value: ovLeft });
      overlays.forEach(o => overlayFiles(o).forEach(f => t.objectStore('files').delete(f)));
    });
    if (current === id) await setCurrent(projects[0].id);
  }
  async function setCurrent(id) { current = id; await kvSet('current', id); }
  // 修改目前工地的一項管理標準；空白或與範本相同＝恢復原本。回傳這份範本修改過的標準
  const MAX_STD = 300;
  const siteStds = () => (projects.find(p => p.id === current) || {}).stds || {};
  async function setSiteStd(template, index, text) {
    const tpl = (await templates()).templates[template];
    if (!tpl || !tpl.items[index]) throw new Error('找不到這個檢查項目');
    text = String(text ?? '').trim();
    if (text.length > MAX_STD) throw new Error(`管理標準最多 ${MAX_STD} 個字`);
    projects = projects.map(p => {
      if (p.id !== current) return p;
      const stds = { ...(p.stds || {}) };
      const t = { ...(stds[template] || {}) };
      if (!text || text === tpl.items[index][1]) delete t[index]; else t[index] = text;
      if (Object.keys(t).length) stds[template] = t; else delete stds[template];
      const { stds: _, ...rest } = p;
      return Object.keys(stds).length ? { ...rest, stds } : rest;
    });
    await kvSet('projects', projects);
    return siteStds()[template] || {};
  }
  // 匯入備份用：只留文字欄位、限長
  function cleanStds(stds) {
    if (!stds || typeof stds !== 'object') return null;
    const out = {};
    Object.entries(stds).forEach(([tid, m]) => {
      if (!m || typeof m !== 'object') return;
      const t = {};
      Object.entries(m).forEach(([k, v]) => { if (/^\d+$/.test(k) && typeof v === 'string' && v.trim()) t[k] = v.trim().slice(0, MAX_STD); });
      if (Object.keys(t).length) out[tid] = t;
    });
    return Object.keys(out).length ? out : null;
  }
  const savedCount = async id => (await formsOf(id)).filter(f => f.version > 0).length;

  /* ---------- 備份 ---------- */
  async function exportBackup() {
    const forms = await allForms();
    return {
      app: BACKUP_APP, format: 1, exportedAt: new Date().toISOString(),
      projects, current, company, customTemplates: custom, forms, plans: await exportPlans(),
      ...(await exportDailyLog()),
    };
  }
  // 匯出檔案成功後呼叫，重新計算「幾天沒備份」
  const markBackedUp = () => kvSet('lastBackup', now());
  // 有填寫內容還沒備份、而且已經超過 7 天 → 回傳天數（never：從來沒備份過）；不用提醒時回傳 null
  async function backupDue() {
    const last = (await kvGet('lastBackup')) || 0;
    const pending = (await allForms()).filter(f => f.version > 0 && f.updatedAt > last);
    if (!pending.length) return null;
    const since = last || Math.min(...pending.map(f => f.updatedAt));
    const days = Math.floor((now() - since) / 86400);
    return days >= REMIND_DAYS ? { days, never: !last } : null;
  }
  // 合併匯入：同 id 的工地／表單／自訂範本以備份檔為準，其餘保留
  async function importBackup(data) {
    if (!data || data.app !== BACKUP_APP || !Array.isArray(data.projects) || !Array.isArray(data.forms)) {
      throw new Error('這不是自主檢查表離線版的備份檔');
    }
    const okForm = f => f && typeof f.id === 'string' && typeof f.project === 'string' && Array.isArray(f.marks);
    const forms = data.forms.filter(okForm);
    const byId = new Map(projects.map(p => [p.id, p]));
    data.projects.forEach(p => {
      if (!p || !p.id || !p.name) return;
      const stds = cleanStds(p.stds);
      const vendors = cleanVendors([...((byId.get(p.id) || {}).vendors || []), ...(Array.isArray(p.vendors) ? p.vendors : [])]);
      byId.set(p.id, { id: p.id, name: String(p.name).slice(0, 50), ...(stds ? { stds } : {}), ...(vendors.length ? { vendors } : {}) });
    });
    projects = [...byId.values()];
    const tpls = data.customTemplates && typeof data.customTemplates === 'object' ? data.customTemplates : {};
    Object.entries(tpls).forEach(([id, t]) => {
      if (!/^C\d+$/.test(id)) return;
      try { custom = { ...custom, [id]: cleanTemplate(t) }; } catch (e) {} // 格式不對的略過
    });
    if (!company && data.company) company = str(data.company, 40); // 這台還沒填公司名稱才帶入
    await tx(['forms', 'kv'], 'readwrite', t => {
      forms.forEach(f => t.objectStore('forms').put(f));
      t.objectStore('kv').put({ key: 'projects', value: projects });
      t.objectStore('kv').put({ key: 'customTemplates', value: custom });
      t.objectStore('kv').put({ key: 'company', value: company });
    });
    const pins = await importPlans(data.plans);
    const dailylog = await importDailyLog(data.dailylog);
    await init(); // 補齊缺少的範本
    return { projects: data.projects.length, forms: forms.length, templates: Object.keys(tpls).length, pins, dailylog };
  }
  async function setCompany(name) {
    company = str(name, 40);
    await kvSet('company', company);
  }

  /* ---------- 平面圖巡查筆記（與主網站 js/server-store.js 的 PLAN_STORE 相同介面） ---------- */
  const CATS = ['土建', '機電', '消防', '職安', '其他']; // 2026-11-23 水電併入機電、加消防
  const STATUSES = ['open', 'doing', 'done', 'info'];
  const pinFiles = p => [...(p.photos || []), ...(p.fixPhotos || [])];
  const getOne = (store, id) => tx([store], 'readonly', t => req(t.objectStore(store).get(id)));
  // 兩個查詢先一起送出再等結果（Safari 舊版在 await 之後交易可能已結束）
  const plansOf = project => tx(['sheets', 'pins', 'kv'], 'readonly', t => Promise.all([
    req(t.objectStore('sheets').index('project').getAll(project)),
    req(t.objectStore('pins').index('project').getAll(project)),
    req(t.objectStore('kv').get('overlays')),
  ]).then(([sheets, pins, ov]) => ({ sheets, pins, overlays: ((ov && ov.value) || []).filter(o => o.project === project) })));
  /* 疊圖比對（2026-11-27）：kv「overlays」存所有工地的疊圖組（與主網站 plans.py clean_overlay 相同格式），圖檔在 files 表 */
  const OV_COLORS = ['red', 'blue', 'green', 'purple', 'orange'];
  const overlayFiles = o => [o.base.file, ...o.layers.map(l => l.file)];
  const allOverlays = async () => (await kvGet('overlays')) || [];
  function cleanLayerView(x, old) {
    const num = (v, lo, hi, d) => (Number.isFinite(+v) && v !== '' && v != null ? Math.min(hi, Math.max(lo, +v)) : d);
    return {
      color: OV_COLORS.includes(x.color) ? x.color : (old.color || 'red'),
      alpha: num(x.alpha, 0.1, 1, old.alpha ?? 0.85),
      dx: num(x.dx, -5000, 5000, old.dx ?? 0), dy: num(x.dy, -5000, 5000, old.dy ?? 0),
      bold: 'bold' in x ? !!x.bold : !!old.bold, // 2026-12-04 彩色線加粗
    };
  }
  function cleanOverlay(o, old) {
    const floor = str(o.floor, 20);
    if (!floor) throw new Error('請填寫樓層，例如 B2F');
    const out = { name: str(o.name, 80), floor };
    if (old) { // 2026-11-28 起可加圖層、移除圖層（依圖檔對照；沒帶 file 時照順序對）
      const ls = (Array.isArray(o.layers) ? o.layers : []).filter(x => x && typeof x === 'object');
      if (!ls.length || !ls.every(x => x.file)) {
        out.layers = old.layers.map((l, i) => ({ ...l, ...cleanLayerView(ls[i] || {}, l) }));
        return out;
      }
      const seen = new Set();
      out.layers = [];
      for (const x of ls.slice(0, 4)) {
        if (seen.has(x.file)) continue;
        seen.add(x.file);
        const l = old.layers.find(y => y.file === x.file);
        if (l) out.layers.push({ ...l, ...cleanLayerView(x, l) });
        else if (okFile(x.file) && x.file !== old.base.file) out.layers.push({ file: x.file, label: str(x.label, 80), ...cleanLayerView(x, {}) });
        else throw new Error('圖檔不完整，請重新加入這張圖');
      }
      if (!out.layers.length) throw new Error('至少要留一張疊上來的圖');
      return out;
    }
    const w = Math.round(+o.w || 0), h = Math.round(+o.h || 0);
    if (!(w > 0 && w <= 20000 && h > 0 && h <= 20000)) throw new Error('圖片尺寸不正確');
    const layers = (Array.isArray(o.layers) ? o.layers : []).filter(x => x && okFile(x.file)).slice(0, 4);
    if (!o.base || !okFile(o.base.file) || !layers.length) throw new Error('圖檔不完整，請重新裁切');
    const ref = cleanRef(o.ref);
    return { ...out, w, h, base: { file: o.base.file, label: str(o.base.label, 80) },
      layers: layers.map(x => ({ file: x.file, label: str(x.label, 80), ...cleanLayerView(x, {}) })), ...(ref ? { ref } : {}) };
  }
  // 裁切位置（之後加圖層自動粗對位用，同主網站 plans.py clean_ref）
  function cleanRef(r) {
    if (!r || typeof r !== 'object') return null;
    const out = {};
    for (const k of ['bw', 'bh', 'x0', 'y0', 'f']) { if (!Number.isFinite(+r[k]) || r[k] === null || r[k] === '') return null; out[k] = +r[k]; }
    for (const k of ['fx', 'fy']) { if (r[k] == null) out[k] = null; else if (Number.isFinite(+r[k])) out[k] = +r[k]; else return null; }
    if (!(out.bw > 0 && out.bw <= 20000 && out.bh > 0 && out.bh <= 20000 && out.f > 0 && out.f <= 20)) return null;
    return out;
  }
  async function saveOverlay(o) {
    const list = await allOverlays();
    let saved;
    if (o.id) {
      const i = list.findIndex(x => x.id === o.id);
      if (i < 0) throw new Error('找不到這組疊圖，可能已被刪除');
      const before = overlayFiles(list[i]);
      saved = list[i] = { ...list[i], ...cleanOverlay(o, list[i]), updatedAt: now() };
      const gone = before.filter(f => !overlayFiles(saved).includes(f)); // 移除的圖層
      if (gone.length) {
        await tx(['kv', 'files'], 'readwrite', t => {
          t.objectStore('kv').put({ key: 'overlays', value: list });
          gone.forEach(f => t.objectStore('files').delete(f));
        });
        return saved;
      }
    } else {
      saved = { id: newId('O'), project: current, ...cleanOverlay(o), createdAt: now(), updatedAt: now() };
      list.push(saved);
    }
    await kvSet('overlays', list);
    return saved;
  }
  async function deleteOverlay(id) {
    const list = await allOverlays();
    const o = list.find(x => x.id === id);
    if (!o) return;
    await tx(['kv', 'files'], 'readwrite', t => {
      t.objectStore('kv').put({ key: 'overlays', value: list.filter(x => x.id !== id) });
      overlayFiles(o).forEach(f => t.objectStore('files').delete(f));
    });
  }
  const urls = new Map(); // 圖檔 id → 物件網址（同一張圖只建立一次）
  async function fileURL(id) {
    if (!urls.has(id)) {
      const rec = await getOne('files', id);
      if (!rec) throw new Error('找不到圖檔');
      urls.set(id, URL.createObjectURL(rec.blob));
    }
    return urls.get(id);
  }
  async function putFile(prefix, blob) {
    const id = prefix + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
    await tx(['files'], 'readwrite', t => { t.objectStore('files').put({ id, blob }); });
    return id;
  }
  function cleanSheet(s) {
    const floor = str(s.floor, 20);
    if (!floor) throw new Error('請填寫樓層，例如 B2F');
    return { floor, kind: str(s.kind, 20) || '其他', name: str(s.name, 80) };
  }
  // 疊圖對位點 {p1: {x, y, label}, p2: {...}}（與主網站 plans.clean_cal 相同）；null＝清除
  function cleanCal(cal) {
    if (cal == null) return null;
    const pt = p => {
      const x = +(p && p.x), y = +(p && p.y);
      if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) throw new Error('對位點要在圖面範圍內');
      return { x, y, label: str(p.label, 12) };
    };
    const out = { p1: pt(cal.p1), p2: pt(cal.p2) };
    if (Math.abs(out.p1.x - out.p2.x) + Math.abs(out.p1.y - out.p2.y) < 0.02) throw new Error('兩個對位點太近，請選相距遠一點的軸線交點');
    return out;
  }
  const okFile = f => typeof f === 'string' && /^[SF][0-9a-f]{16}$/.test(f);
  function cleanPin(p) {
    const text = str(p.text, 1000);
    if (!text) throw new Error('請寫下狀況說明');
    const clamp = v => Math.min(1, Math.max(0, +v || 0));
    const due = str(p.due, 10), found = str(p.found, 16);
    return {
      x: clamp(p.x), y: clamp(p.y), cat: p.cat === '水電' ? '機電' : CATS.includes(p.cat) ? p.cat : '其他',
      status: STATUSES.includes(p.status) ? p.status : 'open', text, unit: str(p.unit, 40),
      due: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : '', found: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(found) ? found : '',
      by: str(p.by, 40), photos: (p.photos || []).filter(okFile).slice(0, 6), fixPhotos: (p.fixPhotos || []).filter(okFile).slice(0, 6),
    };
  }
  async function savePin(input) {
    const pin = cleanPin(input);
    const t = now();
    let saved, gone = [];
    if (!input.id) {
      const sheet = await getOne('sheets', input.sheet);
      if (!sheet) throw new Error('找不到這張平面圖，可能已被刪除');
      const { pins } = await plansOf(sheet.project);
      saved = {
        id: newId('N'), project: sheet.project, sheet: sheet.id, no: Math.max(0, ...pins.map(p => p.no)) + 1, ...pin,
        log: [{ at: t, status: pin.status, by: pin.by }], createdAt: t, updatedAt: t, version: 1,
      };
    } else {
      const old = await getOne('pins', input.id);
      if (!old) throw new Error('找不到這個標記，可能已被刪除');
      const log = pin.status !== old.status ? [...(old.log || []), { at: t, status: pin.status, by: pin.by }] : old.log;
      saved = { ...old, ...pin, log, updatedAt: t, version: old.version + 1 };
      const keep = new Set(pinFiles(saved));
      gone = pinFiles(old).filter(f => !keep.has(f));
    }
    if (pin.by) { try { localStorage.setItem('plan-by', pin.by); } catch (e) {} } // 下次預設同一位紀錄人
    await tx(['pins', 'files'], 'readwrite', x => {
      x.objectStore('pins').put(saved);
      gone.forEach(f => x.objectStore('files').delete(f));
    });
    return saved;
  }
  async function deleteSheet(id) {
    const s = await getOne('sheets', id);
    if (!s) return;
    const pins = (await plansOf(s.project)).pins.filter(p => p.sheet === id);
    await tx(['sheets', 'pins', 'files'], 'readwrite', x => {
      x.objectStore('sheets').delete(id);
      x.objectStore('files').delete(id);
      pins.forEach(p => { x.objectStore('pins').delete(p.id); pinFiles(p).forEach(f => x.objectStore('files').delete(f)); });
    });
  }
  // 備份：圖檔轉成 data URL 放進 JSON（與主網站相同格式）
  const toDataURL = blob => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('無法讀取圖檔'));
    r.readAsDataURL(blob);
  });
  async function exportPlans() {
    const [sheets, pins, files, ov] = await tx(['sheets', 'pins', 'files', 'kv'], 'readonly', t => Promise.all([
      req(t.objectStore('sheets').getAll()), req(t.objectStore('pins').getAll()), req(t.objectStore('files').getAll()),
      req(t.objectStore('kv').get('overlays'))]));
    const out = {};
    for (const f of files) out[f.id] = await toDataURL(f.blob);
    return { sheets, pins, overlays: (ov && ov.value) || [], files: out };
  }
  async function importPlans(plans) {
    if (!plans || typeof plans !== 'object') return 0;
    const known = new Set(projects.map(p => p.id));
    const sheets = [];
    (plans.sheets || []).forEach(s => {
      if (!s || !okFile(s.id) || !known.has(s.project)) return;
      try {
        const { cal, ...rest } = s;
        const c = cal ? cleanCal(cal) : null;
        sheets.push({ ...rest, ...cleanSheet(s), ...(c ? { cal: c } : {}) });
      } catch (e) {}
    });
    const byId = new Map(sheets.map(s => [s.id, s]));
    const pins = [];
    (plans.pins || []).forEach(p => {
      if (!p || typeof p.id !== 'string' || !byId.has(p.sheet)) return;
      try { pins.push({ ...p, ...cleanPin(p), project: byId.get(p.sheet).project }); } catch (e) {}
    });
    const files = [];
    for (const [id, url] of Object.entries(plans.files || {})) {
      if (okFile(id) && /^data:image\/(jpeg|png);base64,/.test(url)) files.push({ id, blob: await (await fetch(url)).blob() });
    }
    const ovList = await allOverlays();
    (plans.overlays || []).forEach(o => {
      if (!o || typeof o.id !== 'string' || !known.has(o.project)) return;
      try {
        const c = { ...o, ...cleanOverlay(o) };
        const i = ovList.findIndex(x => x.id === o.id);
        if (i >= 0) ovList[i] = c; else ovList.push(c);
      } catch (e) {}
    });
    await tx(['sheets', 'pins', 'files', 'kv'], 'readwrite', t => {
      files.forEach(f => t.objectStore('files').put(f));
      sheets.forEach(s => t.objectStore('sheets').put(s));
      pins.forEach(p => t.objectStore('pins').put(p));
      t.objectStore('kv').put({ key: 'overlays', value: ovList });
    });
    return pins.length;
  }
  window.PLAN_STORE = {
    load: () => plansOf(current),
    fileURL,
    async addSheet({ blob, w, h, ...s }) {
      const sheet = { ...cleanSheet(s), project: current, w, h, createdAt: now() };
      sheet.id = await putFile('S', blob);
      await tx(['sheets'], 'readwrite', t => { t.objectStore('sheets').put(sheet); });
      return sheet;
    },
    async updateSheet(id, s) {
      const old = await getOne('sheets', id);
      if (!old) throw new Error('找不到這張平面圖，可能已被刪除');
      const sheet = { ...old, ...cleanSheet(s) };
      if ('cal' in s) { // 有傳才改，沒傳保留原本的對位
        const cal = cleanCal(s.cal);
        if (cal) sheet.cal = cal; else delete sheet.cal;
      }
      await tx(['sheets'], 'readwrite', t => { t.objectStore('sheets').put(sheet); });
      return sheet;
    },
    deleteSheet,
    addPhoto: blob => putFile('F', blob),
    savePin,
    async deletePin(id) {
      const p = await getOne('pins', id);
      if (!p) return;
      await tx(['pins', 'files'], 'readwrite', t => {
        t.objectStore('pins').delete(id);
        pinFiles(p).forEach(f => t.objectStore('files').delete(f));
      });
    },
    canDeleteSheet: () => true,
    canDeletePin: () => true,
    saveOverlay, deleteOverlay,
    canDeleteOverlay: () => true,
    userName: () => { try { return localStorage.getItem('plan-by') || ''; } catch (e) { return ''; } },
  };

  /* ---------- 施工日誌（與主網站 js/server-store.js 的 DL_STORE 相同介面；檢查規則同 server/dailylog.py） ---------- */
  const DL_DATE = /^\d{4}-\d{2}-\d{2}$/;
  const TECH_ITEMS = ['鋼構工程', '基礎工程', '施工塔架吊裝及模板工程', '庭園、景觀工程', '防水工程', '預拌混凝土工程'];
  const YES_NO = ['', '有', '無'];
  const NEW_WORKER = ['', '有', '無', '無新進勞工'];
  const dlNow = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19); };
  const dlLogsOf = project => tx(['dlLogs'], 'readonly', t => req(t.objectStore('dlLogs').index('project').getAll(project)));
  const dlBoqOf = project => getOne('dlBoq', project);
  function dlDate(v, name, required) {
    const s = str(v, 10);
    if (!s) { if (required) throw new Error(`請填寫${name}`); return ''; }
    if (!DL_DATE.test(s)) throw new Error(`${name}格式不正確`);
    return s;
  }
  function dlNum(v) {
    if (v == null || v === '') return null;
    const x = +v;
    if (!Number.isFinite(x) || Math.abs(x) > 1e13) throw new Error('數字格式不正確');
    return x;
  }
  function dlInt(v, name) {
    if (v == null || v === '') return 0;
    const x = Math.trunc(+v);
    if (!Number.isFinite(x)) throw new Error(`${name}要填數字`);
    if (x < 0 || x > 99999) throw new Error(`${name}超出範圍`);
    return x;
  }
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  function dlInfo(d) {
    d = obj(d);
    const off = [...new Set((Array.isArray(d.offDays) ? d.offDays : []).slice(0, 2000).map(x => dlDate(x, '不計工期日期', true)))].sort();
    const notes = {};
    Object.entries(obj(d.offNotes)).forEach(([k, v]) => { if (off.includes(k) && str(v, 40)) notes[k] = str(v, 40); });
    return {
      title: str(d.title, 120), no: str(d.no, 60), location: str(d.location, 120),
      owner: str(d.owner, 80), contractor: str(d.contractor, 80), supervisor: str(d.supervisor, 80),
      permit: str(d.permit, 60), permit2: str(d.permit2, 60),
      start: dlDate(d.start, '開工日期'), days: dlInt(d.days, '核定工期'),
      dayType: d.dayType === 'work' ? 'work' : 'calendar', ext: dlInt(d.ext, '展延天數'),
      offDays: off, offNotes: notes,
    };
  }
  function dlItems(items) {
    if (!Array.isArray(items) || !items.length) throw new Error('標單沒有任何項目');
    if (items.length > 8000) throw new Error('標單項目太多（超過 8000 項）');
    const keys = new Set();
    return items.map(it => {
      it = obj(it);
      const key = str(it.key, 120);
      if (!key || keys.has(key)) throw new Error('標單項次重複或空白');
      keys.add(key);
      const x = {
        key, no: str(it.no, 40), path: str(it.path, 120), parent: str(it.parent, 120), desc: str(it.desc, 600), unit: str(it.unit, 20),
        qty: dlNum(it.qty), price: dlNum(it.price), amount: dlNum(it.amount), code: str(it.code, 200), count: !!it.count,
      };
      if (it.xmlKey) x.xmlKey = str(it.xmlKey, 20);
      return x;
    });
  }
  function dlPlan(plan, items) {
    const keys = new Set(items.map(i => i.key));
    const out = {};
    Object.entries(obj(plan)).slice(0, 8000).forEach(([k, v]) => {
      if (!keys.has(k) || !Array.isArray(v) || v.length !== 2) return;
      const s = dlDate(v[0], '預定開始日期', true), e = dlDate(v[1], '預定完成日期', true);
      if (e < s) throw new Error('預定完成日期不能早於開始日期');
      out[k] = [s, e];
    });
    return out;
  }
  const dlRows = (v, fields) => (Array.isArray(v) ? v : []).slice(0, 100).filter(r => r && typeof r === 'object').map(r => {
    const x = {};
    Object.entries(fields).forEach(([f, n]) => { x[f] = n === 'num' ? dlNum(r[f]) : str(r[f], n); });
    return x;
  }).filter(x => x.name);
  function dlLog(d) {
    const qty = {};
    Object.entries(obj(d.items)).forEach(([k, v]) => { const n = dlNum(v); if (n != null && n !== 0) qty[str(k, 120)] = n; });
    const notes = {};
    Object.entries(obj(d.itemNotes)).forEach(([k, v]) => { if (str(v, 100) && qty[str(k, 120)] != null) notes[str(k, 120)] = str(v, 100); });
    const w = obj(d.weather), s = obj(d.safety);
    const pick = (v, ok) => (ok.includes(v) ? v : '');
    const sign = d.sign || '';
    if (sign && (sign.length > 400000 || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(sign))) throw new Error('簽名圖檔格式不正確');
    const plan = str(d.planPct, 10);
    if (plan && !(+plan >= 0 && +plan <= 100)) throw new Error('預定進度要填 0～100 的數字');
    return {
      weather: { am: str(w.am, 10), pm: str(w.pm, 10) }, planPct: plan, items: qty, itemNotes: notes,
      materials: dlRows(d.materials, { name: 60, unit: 10, contract: 'num', today: 'num', note: 60 }),
      labor: dlRows(d.labor, { name: 40, today: 'num' }), equip: dlRows(d.equip, { name: 40, today: 'num' }),
      tech: pick(d.tech, YES_NO),
      techItems: d.tech === '有' ? (Array.isArray(d.techItems) ? d.techItems : []).filter(x => TECH_ITEMS.includes(x)).slice(0, 2) : [],
      safety: { brief: pick(s.brief, YES_NO), newWorker: pick(s.newWorker, NEW_WORKER), ppe: pick(s.ppe, YES_NO) },
      safetyOther: str(d.safetyOther, 3000), tests: str(d.tests, 3000), notify: str(d.notify, 3000), notes: str(d.notes, 5000), sign,
    };
  }
  const dlSummary = ({ sign, ...x }) => ({ ...x, hasSign: !!sign });
  const dlUser = () => { try { return localStorage.getItem('plan-by') || ''; } catch (e) { return ''; } };
  async function dlPutBoq(boq) {
    const { project, ...rest } = boq;
    await tx(['dlBoq'], 'readwrite', t => { t.objectStore('dlBoq').put({ project, ...rest }); });
    return rest;
  }
  window.DL_STORE = {
    async load() {
      const b = await dlBoqOf(current);
      const logs = (await dlLogsOf(current)).map(dlSummary).sort((a, b2) => (a.date < b2.date ? -1 : 1));
      if (!b) return { boq: null, logs };
      const { project, ...boq } = b;
      return { boq, logs };
    },
    async saveBoq(data) {
      const old = await dlBoqOf(current);
      const src = obj(data.source);
      const items = dlItems(data.items);
      return dlPutBoq({
        project: current, info: dlInfo(data.info),
        source: { name: str(src.name, 200), type: str(src.type, 10), sheet: str(src.sheet, 60), docType: str(src.docType, 20) },
        items, plan: dlPlan(old && old.plan, items), // 重新匯入時保留還在的項次的進度計畫
        importedAt: dlNow(), importedBy: '', updatedAt: dlNow(), version: ((old && old.version) || 0) + 1,
      });
    },
    async updateBoq(data) {
      const b = await dlBoqOf(current);
      if (!b) throw new Error('這個工地還沒有匯入標單');
      if ('info' in data) b.info = dlInfo(data.info);
      if (data.count && typeof data.count === 'object') b.items.forEach(it => { if (it.key in data.count) it.count = !!data.count[it.key]; });
      if ('plan' in data) b.plan = dlPlan(data.plan, b.items);
      b.updatedAt = dlNow();
      b.version += 1;
      return dlPutBoq(b);
    },
    async getLog(id) {
      const x = await getOne('dlLogs', id);
      if (!x) throw new Error('找不到這天的日誌，可能已被刪除');
      return x;
    },
    async saveLog(data) {
      const date = dlDate(data.date, '日期', true);
      const body = dlLog(data);
      const by = dlUser();
      let log;
      if (data.id) {
        const old = await getOne('dlLogs', data.id);
        if (!old) throw new Error('找不到這天的日誌，可能已被刪除');
        if (date !== old.date && (await dlLogsOf(old.project)).some(x => x.date === date)) throw new Error(`${date} 已經有日誌了`);
        log = { ...old, ...body, date, updatedBy: by, updatedAt: dlNow(), version: old.version + 1 };
      } else {
        if (!(await dlBoqOf(current))) throw new Error('這個工地還沒有匯入標單');
        if ((await dlLogsOf(current)).some(x => x.date === date)) throw new Error(`${date} 已經有日誌了，請直接打開那一天修改`);
        log = { id: newId('L'), project: current, date, ...body, createdBy: by, createdAt: dlNow(), updatedBy: by, updatedAt: dlNow(), version: 1 };
      }
      await tx(['dlLogs'], 'readwrite', t => { t.objectStore('dlLogs').put(log); });
      return log;
    },
    deleteLog: id => tx(['dlLogs'], 'readwrite', t => { t.objectStore('dlLogs').delete(id); }),
    canManage: () => true,
    canDelete: () => true,
    userName: dlUser,
    projectName: () => (projects.find(p => p.id === current) || {}).name || '',
    companyName: () => company,
  };
  // 備份：與主網站備份檔的 dailylog 欄位相同 {boqs: {工地 id: 標單}, logs: [...]}；沒有資料就不放
  async function exportDailyLog() {
    const [boqs, logs] = await tx(['dlBoq', 'dlLogs'], 'readonly', t => Promise.all([
      req(t.objectStore('dlBoq').getAll()), req(t.objectStore('dlLogs').getAll())]));
    if (!boqs.length && !logs.length) return {};
    return { dailylog: { boqs: Object.fromEntries(boqs.map(({ project, ...b }) => [project, b])), logs } };
  }
  // 匯入：標單這台沒有、或備份檔的比較新才換；日誌同工地同一天以修改時間較新的為準。回傳匯入的天數
  async function importDailyLog(data) {
    if (!data || typeof data !== 'object') return 0;
    const known = new Set(projects.map(p => p.id));
    const boqs = [];
    for (const [pid, b] of Object.entries(obj(data.boqs))) {
      if (!known.has(pid) || !b || typeof b !== 'object') continue;
      try {
        const items = dlItems(b.items);
        const nb = { project: pid, info: dlInfo(b.info), source: obj(b.source), items, plan: dlPlan(b.plan, items),
          importedAt: str(b.importedAt, 20), importedBy: str(b.importedBy, 40), updatedAt: str(b.updatedAt, 20) || dlNow() };
        const old = await dlBoqOf(pid);
        if (old && (old.updatedAt || '') >= nb.updatedAt) continue;
        nb.version = ((old && old.version) || 0) + 1;
        boqs.push(nb);
      } catch (e) {} // 格式不對的略過
    }
    const has = new Set([...boqs.map(b => b.project), ...(await tx(['dlBoq'], 'readonly', t => req(t.objectStore('dlBoq').getAllKeys())))]);
    const logs = [];
    const cache = {};
    for (const x of Array.isArray(data.logs) ? data.logs : []) {
      if (!x || typeof x !== 'object' || !has.has(x.project)) continue;
      try {
        const date = dlDate(x.date, '日期', true);
        const body = dlLog(x);
        const upd = str(x.updatedAt, 20) || dlNow();
        cache[x.project] = cache[x.project] || await dlLogsOf(x.project);
        const old = cache[x.project].find(y => y.date === date);
        if (old && (old.updatedAt || '') >= upd) continue;
        const log = { id: old ? old.id : newId('L'), project: x.project, date, ...body,
          createdBy: str(x.createdBy, 40), createdAt: str(x.createdAt, 20), updatedBy: str(x.updatedBy, 40), updatedAt: upd,
          version: ((old && old.version) || 0) + 1 };
        if (old) cache[x.project][cache[x.project].indexOf(old)] = log; else cache[x.project].push(log);
        logs.push(log);
      } catch (e) {}
    }
    await tx(['dlBoq', 'dlLogs'], 'readwrite', t => {
      boqs.forEach(b => t.objectStore('dlBoq').put(b));
      logs.forEach(l => t.objectStore('dlLogs').put(l));
    });
    return logs.length;
  }

  /* ---------- 缺失改善照片（改善前、中、後） ---------- */
  const PHOTO_STAGES = ['b', 'm', 'a'];
  const formPhotos = f => [...Object.values(f.fix || {}), ...(f.extras || [])]
    .flatMap(r => PHOTO_STAGES.flatMap(k => ((r && r.ph) || {})[k] || []).map(x => x.f));
  function cleanPhotos(ph) {
    if (!ph || typeof ph !== 'object') return null;
    const out = {};
    PHOTO_STAGES.forEach(k => {
      const rows = (Array.isArray(ph[k]) ? ph[k] : []).filter(x => x && /^F[0-9a-f]{16}$/.test(x.f)).slice(0, 2)
        .map(x => ({ f: x.f, d: /^\d{4}-\d{2}-\d{2}$/.test(x.d) ? x.d : '' }));
      if (rows.length) out[k] = rows;
    });
    return Object.keys(out).length ? out : null;
  }
  // 缺失編號、負責廠商（與主網站 selfcheck.py clean_defect_meta 相同）
  const DEFECT_NO = /^(\d{4})-缺-(\d{3,5})$/;
  const defectMeta = x => ({
    ...(DEFECT_NO.test(x.no || '') ? { no: x.no } : {}),
    ...(str(x.vendor, 40) ? { vendor: str(x.vendor, 40) } : {}),
  });
  // 儲存前整理：照片、編號、廠商只留在不合格的項目上
  function cleanFixPhotos(body) {
    const fix = {};
    Object.entries(body.fix || {}).forEach(([i, x]) => {
      if (body.marks[i] !== 'x') return;
      const ph = cleanPhotos(x.ph);
      const row = { ...(x.due ? { due: x.due } : {}), ...(x.done ? { done: x.done } : {}), ...(ph ? { ph } : {}), ...defectMeta(x) };
      if (Object.keys(row).length) fix[i] = row;
    });
    const extras = (body.extras || []).map(x => {
      const { ph, no, vendor, ...rest } = x;
      if (x.mark !== 'x') return rest;
      const c = cleanPhotos(ph);
      return { ...rest, ...(c ? { ph: c } : {}), ...defectMeta(x) };
    });
    return { fix, extras };
  }
  /* ---------- 缺失改善追蹤（與主網站 selfcheck.py number_defects 相同）----------
     每個不合格項目有缺失編號「2026-缺-012」（依檢查日期的年份、每個工地分開編），已有的編號不會變 */
  function defectRows(f) {
    f.fix = f.fix || {};
    const rows = [];
    (f.marks || []).forEach((m, i) => { if (m === 'x') rows.push([String(i), (f.fix[i] = f.fix[i] || {})]); });
    (f.extras || []).forEach((x, j) => { if (x.mark === 'x') rows.push(['x' + j, x]); });
    return rows;
  }
  // 替沒有編號（或編號重複）的缺失排號；回傳有變更的表單
  function numberDefects(forms) {
    const changed = new Set();
    const groups = {};
    forms.forEach(f => { (groups[f.project] = groups[f.project] || []).push(f); });
    Object.values(groups).forEach(group => {
      group.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.createdAt || 0) - (b.createdAt || 0) || a.id.localeCompare(b.id));
      const used = new Set(), last = {}, todo = [];
      group.forEach(f => defectRows(f).forEach(([, row]) => {
        const m = DEFECT_NO.exec(row.no || '');
        if (m && !used.has(row.no)) { used.add(row.no); last[m[1]] = Math.max(last[m[1]] || 0, +m[2]); }
        else todo.push([f, row]);
      }));
      todo.forEach(([f, row]) => {
        const y = /^\d{4}/.test(f.date || '') ? f.date.slice(0, 4) : String(new Date().getFullYear());
        last[y] = (last[y] || 0) + 1;
        row.no = `${y}-缺-${String(last[y]).padStart(3, '0')}`;
        changed.add(f);
      });
    });
    return [...changed];
  }
  async function numberAll() {
    const forms = await allForms();
    const changed = numberDefects(forms);
    if (changed.length) await tx(['forms'], 'readwrite', t => changed.forEach(f => t.objectStore('forms').put(f)));
  }
  // 缺失改善追蹤頁直接修改一筆的負責廠商、改善期限、改善完成日期
  async function updateFix(id, key, patch) {
    const f = await getOne('forms', id);
    if (!f) throw new Error('找不到此檢查表，可能已被刪除');
    const row = (defectRows(f).find(([k]) => k === String(key)) || [])[1];
    if (!row) throw new Error('找不到這筆缺失，可能已改成合格');
    if ('vendor' in patch) row.vendor = str(patch.vendor, 40);
    ['due', 'done'].forEach(k => {
      if (!(k in patch)) return;
      const v = String(patch[k] || '');
      if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error('日期格式不正確');
      row[k] = v;
    });
    ['vendor', 'due', 'done'].forEach(k => { if (k in row && !row[k]) delete row[k]; });
    f.version += 1;
    f.updatedAt = now();
    await tx(['forms'], 'readwrite', t => { t.objectStore('forms').put(f); });
    const { signs, ...rest } = f;
    return { ...rest, signed: Object.keys(signs || {}) };
  }
  // 工地的協力廠商名單（選「負責廠商」用）
  const cleanVendors = list => [...new Set((Array.isArray(list) ? list : []).map(v => str(v, 40)).filter(Boolean))].slice(0, 60);
  const siteVendors = () => (projects.find(p => p.id === current) || {}).vendors || [];
  async function setVendors(list) {
    const v = cleanVendors(list);
    projects = projects.map(p => {
      if (p.id !== current) return p;
      const { vendors: _, ...rest } = p;
      return v.length ? { ...rest, vendors: v } : rest;
    });
    await kvSet('projects', projects);
    return v;
  }

  /* ---------- 與主網站相同介面的 SK_STORE ---------- */
  window.SK_STORE = {
    templates,
    async listForms() {
      const tpl = (await templates()).templates;
      return (await formsOf(current))
        .filter(f => tpl[f.template]) // 已移除的範本（例如併入其他表）不顯示
        .map(({ signs, ...f }) => ({ ...f, signed: Object.keys(signs || {}) }));
    },
    async getForm(id) {
      const f = await tx(['forms'], 'readonly', t => req(t.objectStore('forms').get(id)));
      if (!f) throw new Error('找不到此檢查表，可能已被刪除');
      return f;
    },
    async saveForm(id, body) {
      const f = await this.getForm(id);
      if (!body.date) throw new Error('請填寫檢查日期');
      const before = formPhotos(f);
      const fields = ['location', 'date', 'contractor', 'sub', 'timing', 'marks', 'notes', 'review', 'signs'];
      fields.forEach(k => { f[k] = body[k]; });
      Object.assign(f, cleanFixPhotos(body));
      if (body.std) f.std = body.std;
      f.version += 1;
      f.updatedAt = now();
      const keep = new Set(formPhotos(f));
      const others = (await formsOf(f.project)).filter(x => x.id !== f.id);
      const renumbered = numberDefects([f, ...others]); // 新的缺失排編號
      await tx(['forms', 'files'], 'readwrite', t => {
        renumbered.forEach(x => t.objectStore('forms').put(x));
        t.objectStore('forms').put(f);
        before.filter(x => !keep.has(x)).forEach(x => t.objectStore('files').delete(x)); // 刪掉的改善照片
      });
      return f;
    },
    async createForm({ template, location }) {
      const tpl = (await templates()).templates[template];
      if (!tpl) throw new Error('請選擇檢查表種類');
      const f = blankForm(current, template, tpl.items.length, String(location || '').trim().slice(0, 100));
      await tx(['forms'], 'readwrite', t => { t.objectStore('forms').put(f); });
      return f;
    },
    async deleteForm(id) {
      const f = await getOne('forms', id);
      await tx(['forms', 'files'], 'readwrite', t => {
        t.objectStore('forms').delete(id);
        if (f) formPhotos(f).forEach(x => t.objectStore('files').delete(x));
      });
    },
    addPhoto: blob => putFile('F', blob), // 缺失改善照片
    fileURL,
    updateFix, siteVendors, setVendors,
    canEditVendors: () => true,
    canDelete: () => true,
    projectName: () => (projects.find(p => p.id === current) || {}).name || '',
    companyName: () => company,
    siteStds, setSiteStd,
    canEditStd: () => true,
  };

  // 外框（js/app-shell.js）用的資料介面；主網站的同一介面在 web-prototype/js/server-store.js
  window.APP_STORE = window.OFFLINE = {
    offline: true,
    can: () => true, // 離線版沒有登入，所有功能都可用
    init,
    projects: () => projects,
    DEFAULT_PROJECT,
    current: () => current,
    setCurrent, addProject, renameProject, deleteProject, savedCount,
    exportBackup, importBackup, markBackedUp, backupDue,
    company: () => company, setCompany,
    templates, customTemplates: () => custom, saveTemplate, deleteTemplate, templateUsage,
  };
})();

/*! © 2026 周柏駪 版權所有 All rights reserved. 未經書面同意，不得重製、改作或散布。 */
/**
 * 缺失改善追蹤（主網站與離線版共用，原始檔在 web-prototype/js/pages/defects.js）
 * 把本工地所有自主檢查表打 ✕ 的項目集中列出：缺失編號（2026-缺-012）、負責廠商、改善期限、改善完成。
 * 資料仍存在各張檢查表裡（fix[序號]、extras 每列），這裡只是集中看、集中改：
 *   SK_STORE.listForms()            讀本工地所有檢查表
 *   SK_STORE.updateFix(id, key, {vendor|due|done})   只改一筆（key＝範本項目序號，或 'x'+其他檢查項目列號）
 *   SK_STORE.siteVendors()／setVendors(list)／canEditVendors()   工地的協力廠商名單
 * 照片（改善前中後）在檢查表裡拍：按「開啟檢查表」會切到自主檢查表並打開那一項（window.SK_OPEN）。
 * 可印「缺失改善追蹤一覽表」（依目前的篩選），列印／PDF 用 SelfCheckPrint。
 */
(function () {
  const S = () => window.SK_STORE;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const ymd = s => (s ? s.replace(/-/g, '/') : '');
  const pref = {
    get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const STATUS = [['open', '未改善'], ['late', '已逾期'], ['done', '已改善'], ['all', '全部']];
  const st = { tpl: null, forms: [], error: null, status: pref.get('df-status', 'open'), vendor: '', year: '', q: '', vendorEdit: false };

  const shortName = t => t.replace(/(工程)?(施工)?(工程)?自主檢查表/, '') || t;
  const isLate = r => !r.done && !!r.due && r.due < today();
  const stateOf = r => (r.done ? 'done' : isLate(r) ? 'late' : 'open');
  const phCount = (ph, k) => ((ph || {})[k] || []).length;

  // 本工地所有缺失
  function rows() {
    const out = [];
    st.forms.forEach(f => {
      const t = st.tpl.templates[f.template];
      if (!t) return;
      const base = { f, form: shortName(t.title), location: f.location || '', date: f.date || '' };
      f.marks.forEach((m, i) => {
        if (m !== 'x') return;
        const x = (f.fix || {})[i] || {};
        out.push({ ...base, key: String(i), itemNo: i + 1, name: t.items[i][0], note: (f.notes || {})[i] || '', ...x });
      });
      (f.extras || []).forEach((x, j) => {
        if (x.mark !== 'x') return;
        out.push({ ...base, key: 'x' + j, itemNo: t.items.length + j + 1, name: x.name || x.std || '', note: x.note || '',
          no: x.no, vendor: x.vendor, due: x.due, done: x.done, ph: x.ph });
      });
    });
    // 編號順序（沒有編號的放最後：舊資料下次儲存才會排號）
    return out.sort((a, b) => (a.no || '~').localeCompare(b.no || '~') || a.date.localeCompare(b.date));
  }
  function filtered(all) {
    const q = st.q.trim().toLowerCase();
    return all.filter(r => {
      const s = stateOf(r);
      if (st.status === 'open' && s === 'done') return false;
      if (st.status === 'late' && s !== 'late') return false;
      if (st.status === 'done' && s !== 'done') return false;
      if (st.vendor === '-' ? r.vendor : st.vendor && r.vendor !== st.vendor) return false;
      if (st.year && !(r.no || r.date).startsWith(st.year)) return false;
      if (q && ![r.no, r.form, r.name, r.note, r.location, r.vendor].some(v => String(v || '').toLowerCase().includes(q))) return false;
      return true;
    });
  }
  const vendors = () => (S().siteVendors && S().siteVendors()) || [];

  /* ---------- 畫面 ---------- */
  function headHTML(all) {
    const open = all.filter(r => !r.done).length, late = all.filter(isLate).length, done = all.length - open;
    const years = [...new Set(all.map(r => (r.no || r.date).slice(0, 4)).filter(Boolean))].sort().reverse();
    const vs = [...new Set([...vendors(), ...all.map(r => r.vendor).filter(Boolean)])];
    return `
      <div class="df-head">
        <h2>⚠ 缺失改善追蹤</h2>
        <span class="sk-project">${esc(S().projectName())}</span>
      </div>
      <div class="df-sum">
        <span class="df-sum-open">未改善 <b>${open}</b> 項</span>
        <span class="df-sum-late ${late ? 'on' : ''}">已逾期 <b>${late}</b> 項</span>
        <span class="df-sum-done">已改善 <b>${done}</b> 項</span>
      </div>
      <div class="df-bar">
        <div class="df-status" role="group" aria-label="狀態">${STATUS.map(([k, label]) =>
          `<button type="button" class="${st.status === k ? 'on' : ''}" data-status="${k}" aria-pressed="${st.status === k}">${label}</button>`).join('')}</div>
        <select data-filter="vendor" aria-label="負責廠商">
          <option value="">全部廠商</option>
          <option value="-" ${st.vendor === '-' ? 'selected' : ''}>未指定廠商</option>
          ${vs.map(v => `<option ${st.vendor === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}
        </select>
        <select data-filter="year" aria-label="年份">
          <option value="">全部年份</option>
          ${years.map(y => `<option ${st.year === y ? 'selected' : ''}>${y}</option>`).join('')}
        </select>
        <input type="search" data-filter="q" value="${esc(st.q)}" placeholder="搜尋編號、位置、項目…" />
        <span class="df-bar-btns">
          <button type="button" class="sk-btn" data-act="vendors">🏢 廠商名單</button>
          <button type="button" class="sk-btn sk-btn-primary" data-act="print">🖨 列印一覽表</button>
        </span>
      </div>`;
  }
  function cardHTML(r) {
    const s = stateOf(r);
    const vs = vendors();
    const opts = r.vendor && !vs.includes(r.vendor) ? [...vs, r.vendor] : vs;
    const tag = { open: '待改善', late: '已逾期', done: `已改善 ${ymd(r.done)}` }[s];
    const at = `data-id="${esc(r.f.id)}" data-key="${esc(r.key)}"`;
    return `
      <li class="df-card is-${s}">
        <div class="df-top">
          <b class="df-no">${esc(r.no || '（儲存後編號）')}</b>
          <span class="df-tag">${tag}</span>
        </div>
        <div class="df-name">${esc(r.form)}・第 ${r.itemNo} 項　${esc(r.name)}</div>
        <div class="df-meta">
          <span>📍 ${esc(r.location || '未填位置')}</span>
          <span>📅 檢查 ${ymd(r.date) || '—'}</span>
          <span>📷 前 ${phCount(r.ph, 'b')}・中 ${phCount(r.ph, 'm')}・後 ${phCount(r.ph, 'a')}</span>
        </div>
        ${r.note ? `<div class="df-note">缺失情形：${esc(r.note)}</div>` : ''}
        <div class="df-edit">
          <label>負責廠商<select data-df="vendor" ${at}>
            <option value="">未指定</option>
            ${opts.map(o => `<option ${o === r.vendor ? 'selected' : ''}>${esc(o)}</option>`).join('')}
          </select></label>
          <label>改善期限<input type="date" data-df="due" ${at} value="${esc(r.due || '')}" /></label>
          <label class="sk-check"><input type="checkbox" data-df="toggle" ${at} ${r.done ? 'checked' : ''} />已改善</label>
          ${r.done ? `<label>改善完成<input type="date" data-df="done" ${at} value="${esc(r.done)}" /></label>` : ''}
        </div>
        <button type="button" class="df-open" data-act="open" ${at}>📷 開啟檢查表（拍改善照片）→</button>
      </li>`;
  }
  function listHTML() {
    if (st.error) return `<div class="sk-empty">${esc(st.error)}</div>`;
    if (!st.tpl) return '<div class="sk-empty">載入中…</div>';
    const all = rows();
    const list = filtered(all);
    const noVendor = !vendors().length;
    return headHTML(all) +
      (noVendor && all.length ? `<div class="df-hint">還沒有廠商名單：按「🏢 廠商名單」先輸入這個工地的協力廠商，就能替每筆缺失選負責廠商。</div>` : '') +
      `<div class="df-msg" hidden></div>` +
      (list.length ? `<ul class="df-list">${list.map(cardHTML).join('')}</ul>`
        : `<div class="sk-empty">${all.length ? '沒有符合條件的缺失' : '目前沒有缺失。自主檢查表打 ✕ 的項目會自動出現在這裡。'}</div>`);
  }
  function vendorsDlgHTML(msg = '') {
    const editable = S().canEditVendors && S().canEditVendors();
    return `
      <div class="sk-dlg-head">
        <div class="sk-dlg-title"><h3>🏢 廠商名單（${esc(S().projectName())}）</h3></div>
        <button class="sk-dlg-x" data-act="vendors-close" aria-label="關閉">✕</button>
      </div>
      <div class="sk-dlg-body df-vendors">
        ${editable ? `
          <p>一行輸入一家協力廠商，選「負責廠商」時就從這份名單挑，避免打錯字、方便統計。</p>
          <textarea rows="10" data-vendors placeholder="例如：\n○○鋼筋行\n○○模板工程行\n○○水電行">${esc(vendors().join('\n'))}</textarea>
          <div class="df-vmsg" ${msg ? '' : 'hidden'}>${esc(msg)}</div>
          <div class="df-vbtns">
            <button type="button" class="sk-btn" data-act="vendors-close">取消</button>
            <button type="button" class="sk-btn sk-btn-primary" data-act="vendors-save">儲存名單</button>
          </div>` : `
          <p>廠商名單由管理者設定。</p>
          <ul>${vendors().map(v => `<li>${esc(v)}</li>`).join('') || '<li>（還沒有名單）</li>'}</ul>`}
      </div>`;
  }

  /* ---------- 列印：缺失改善追蹤一覽表 ---------- */
  function paperHTML() {
    const all = rows();
    const list = filtered(all);
    const company = ((S().companyName && S().companyName()) || (st.tpl && st.tpl.company) || '').split('').join(' ');
    const cond = [
      `狀態：${STATUS.find(([k]) => k === st.status)[1]}`,
      `廠商：${st.vendor === '-' ? '未指定' : st.vendor || '全部'}`,
      st.year ? `年份：${st.year}` : '',
      st.q.trim() ? `搜尋：${st.q.trim()}` : '',
    ].filter(Boolean).join('　');
    const open = list.filter(r => !r.done).length, late = list.filter(isLate).length;
    return `<div class="pp-doc"><div class="pp-content pp-lang-zh df-pp">
      <div class="pp-company">${esc(company)}</div>
      <div class="pp-title">缺失改善追蹤一覽表</div>
      <table class="pp-table pp-info">
        <colgroup><col style="width:16%"><col style="width:44%"><col style="width:14%"><col style="width:26%"></colgroup>
        <tr><th>工程名稱</th><td>${esc(S().projectName())}</td><th>列印日期</th><td>${ymd(today())}</td></tr>
        <tr><th>篩選條件</th><td colspan="3">${esc(cond)}</td></tr>
        <tr><th>統計</th><td colspan="3">共 ${list.length} 項：未改善 ${open} 項（已逾期 ${late} 項）、已改善 ${list.length - open} 項</td></tr>
      </table>
      <table class="pp-table pp-items df-pp-table">
        <colgroup><col style="width:12%"><col style="width:21%"><col style="width:9%"><col style="width:11%"><col style="width:15%"><col style="width:10%"><col style="width:11%"><col style="width:11%"></colgroup>
        <tr class="pp-head"><th>缺失編號</th><th>檢查表／缺失項目</th><th>位置</th><th>檢查日期</th><th>缺失情形</th><th>負責廠商</th><th>改善期限</th><th>改善完成</th></tr>
        ${list.map(r => `
        <tr class="pp-item">
          <td class="pp-name df-pp-date">${esc(r.no || '')}</td>
          <td>${esc(r.form)}・${r.itemNo}<br>${esc(r.name)}</td>
          <td>${esc(r.location)}</td>
          <td class="pp-name df-pp-date">${ymd(r.date)}</td>
          <td>${esc(r.note)}</td>
          <td>${esc(r.vendor || '')}</td>
          <td class="pp-name df-pp-date">${ymd(r.due)}${isLate(r) ? '<br><b>逾期</b>' : ''}</td>
          <td class="pp-name df-pp-date">${ymd(r.done)}</td>
        </tr>`).join('') || '<tr><td colspan="8" class="pp-name">沒有符合條件的缺失</td></tr>'}
      </table>
      <div class="pp-signs">
        <div>工地負責人(或工地主任)簽名：<span class="pp-sign-blank"></span></div>
        <div>品管人員簽名：<span class="pp-sign-blank"></span></div>
      </div>
    </div></div>`;
  }
  function pdfName() {
    return ['缺失改善追蹤一覽表', S().projectName(), today()].filter(Boolean).join('_').replace(/[\\/:*?"<>|]/g, '-') + '.pdf';
  }

  registerPage('defects', {
    render: () => `
      <div class="self-check df-page">
        <section class="sk-panel"><div id="dfBody">${listHTML()}</div></section>
        <dialog class="sk-dialog df-vdlg" id="dfVendors"></dialog>
        <dialog class="sk-preview" id="dfPreview"></dialog>
      </div>`,
    mount(el) {
      const body = el.querySelector('#dfBody');
      const vDlg = el.querySelector('#dfVendors');
      const pv = el.querySelector('#dfPreview');
      Object.assign(st, { tpl: null, forms: [], error: null });
      const refresh = () => {
        const y = window.scrollY;
        body.innerHTML = listHTML();
        window.scrollTo(0, y);
      };
      const msg = text => {
        const m = body.querySelector('.df-msg');
        if (m) { m.textContent = text; m.hidden = !text; }
      };
      (async () => {
        try {
          const [tpl, list] = await Promise.all([S().templates(), S().listForms()]);
          st.tpl = tpl;
          st.forms = list;
        } catch (e) {
          st.error = `無法載入：${e.message}`;
        }
        refresh();
      })();

      body.addEventListener('click', e => {
        const sb = e.target.closest('[data-status]');
        if (sb) { st.status = sb.dataset.status; pref.set('df-status', st.status); refresh(); return; }
        const a = e.target.closest('[data-act]');
        if (!a) return;
        if (a.dataset.act === 'open') {
          window.SK_OPEN = { id: a.dataset.id, key: a.dataset.key };
          location.hash = '#/self-check';
        }
        if (a.dataset.act === 'vendors') {
          vDlg.innerHTML = vendorsDlgHTML();
          vDlg.showModal();
        }
        if (a.dataset.act === 'print') openPreview();
      });
      body.addEventListener('input', e => {
        const t = e.target;
        if (t.dataset.filter === 'q') {
          st.q = t.value;
          const pos = t.selectionStart;
          refresh();
          const q = body.querySelector('[data-filter="q"]');
          q.focus();
          try { q.setSelectionRange(pos, pos); } catch (err) {}
        }
      });
      body.addEventListener('change', async e => {
        const t = e.target;
        if (t.dataset.filter === 'vendor' || t.dataset.filter === 'year') { st[t.dataset.filter] = t.value; refresh(); return; }
        if (!t.dataset.df) return;
        const patch = t.dataset.df === 'toggle' ? { done: t.checked ? today() : '' } : { [t.dataset.df]: t.value };
        t.disabled = true;
        try {
          const saved = await S().updateFix(t.dataset.id, t.dataset.key, patch);
          st.forms = st.forms.map(f => (f.id === saved.id ? saved : f));
          refresh();
        } catch (err) {
          t.disabled = false;
          msg(`沒有存到：${err.message}`);
        }
      });

      vDlg.addEventListener('click', async e => {
        const a = e.target.closest('[data-act]');
        if (!a) return;
        if (a.dataset.act === 'vendors-close') vDlg.close();
        if (a.dataset.act === 'vendors-save') {
          const list = vDlg.querySelector('[data-vendors]').value.split('\n').map(s => s.trim()).filter(Boolean);
          a.disabled = true;
          try {
            await S().setVendors(list);
            vDlg.close();
            refresh();
          } catch (err) {
            vDlg.innerHTML = vendorsDlgHTML(err.message);
          }
        }
      });

      // 預覽：A4 紙寬，螢幕較窄時用 transform 等比例縮小（與自主檢查表相同，不用 CSS zoom）
      function fitPaper() {
        const wrap = pv.querySelector('.sk-pv-wrap');
        const paper = pv.querySelector('.sk-paper');
        if (!wrap || !paper) return;
        paper.style.transform = paper.style.transformOrigin = paper.style.marginLeft = paper.style.marginBottom = '';
        const scale = Math.min(1, (wrap.clientWidth - 24) / paper.offsetWidth);
        if (scale >= 1) return;
        paper.style.transformOrigin = 'top left';
        paper.style.transform = `scale(${scale.toFixed(4)})`;
        paper.style.marginLeft = `${(wrap.clientWidth - paper.offsetWidth * scale) / 2 - 12}px`;
        paper.style.marginBottom = `${-paper.offsetHeight * (1 - scale)}px`;
      }
      function openPreview() {
        pv.innerHTML = `
          <div class="sk-pv-bar">
            <button class="sk-btn" data-pv="back">← 返回</button>
            <div class="sk-pv-title"><b>預覽：缺失改善追蹤一覽表</b><span>依目前的篩選條件列出</span></div>
            <button class="sk-btn" data-pv="print">🖨 列印</button>
            <button class="sk-btn sk-btn-primary" data-pv="pdf">⬇ 下載 PDF</button>
          </div>
          <div class="sk-pv-msg" hidden></div>
          <div class="sk-pv-wrap"><div class="sk-paper">${paperHTML()}</div></div>`;
        pv.showModal();
        fitPaper();
      }
      window.addEventListener('resize', () => { if (pv.open) fitPaper(); });
      pv.addEventListener('click', async e => {
        const b = e.target.closest('[data-pv]');
        if (!b) return;
        const m = pv.querySelector('.sk-pv-msg');
        m.hidden = true;
        if (b.dataset.pv === 'back') pv.close();
        if (b.dataset.pv === 'print') window.SelfCheckPrint.print(pv.querySelector('.sk-paper'));
        if (b.dataset.pv === 'pdf') {
          b.disabled = true;
          b.textContent = '產生中…';
          try {
            await window.SelfCheckPrint.downloadPdf(pv.querySelector('.pp-doc'), pdfName());
          } catch (err) {
            m.textContent = err.message;
            m.hidden = false;
          }
          b.disabled = false;
          b.textContent = '⬇ 下載 PDF';
        }
      });
    },
  });
})();

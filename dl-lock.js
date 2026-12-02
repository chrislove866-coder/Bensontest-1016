/*! © 2026 周柏駪 版權所有 All rights reserved. 未經書面同意，不得重製、改作或散布。 */
/**
 * 離線版「施工日誌」邀請制（測試中）
 * 施工日誌的程式加密放在 data/dl.enc.json（tools/build_offline.py 組裝時產生），輸入邀請碼才解得開。
 * 解開後把邀請碼記在這台裝置，之後開啟（含新版本）自動解鎖；邀請碼被停用後，更新到新版就打不開了。
 * 加密參數要與 tools/dl_encrypt.js 一致：PBKDF2-SHA256 包鑰匙 → AES-256-GCM。
 * 沒解鎖前，「施工日誌」「施工進度表」頁面先顯示輸入邀請碼的畫面（這個檔案註冊的暫時頁面）；同一組邀請碼解開兩個工具。
 */
(function () {
  const KEY = 'dl-invite';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const bad = msg => Object.assign(new Error(msg), { bad: true });
  let pending = null;  // 解鎖中（Promise）
  let notice = '';     // 自動解鎖失敗的原因（例如邀請碼已停用）

  async function decrypt(code) {
    const n = norm(code);
    if (n.length !== 12) throw bad('邀請碼是 12 個英文字母或數字，例如 ABCD-EFGH-JKLM');
    if (!window.crypto || !crypto.subtle) throw new Error('這個瀏覽器不支援解鎖，請用 Safari 或 Chrome 開啟正式網址');
    const res = await fetch('data/dl.enc.json');
    if (!res.ok) throw new Error('讀不到施工日誌程式，請連上網路後重新開啟');
    const enc = await res.json();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dl-invite:' + n)));
    const id = Array.from(digest.slice(0, 4), b => b.toString(16).padStart(2, '0')).join('');
    const k = enc.keys.find(x => x.id === id);
    if (!k) throw bad('邀請碼不正確，或已經停用');
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(n), 'PBKDF2', false, ['deriveKey']);
    const kek = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(k.s), iterations: enc.iter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    let raw;
    try { raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(k.i) }, kek, unb64(k.w)); } catch (e) { throw bad('邀請碼不正確，或已經停用'); }
    const K = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(enc.i) }, K, unb64(enc.d));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  // 解開的樣式與程式放進頁面（程式裡用 registerPage 換掉這裡的暫時頁面）
  function install(pkg) {
    const st = document.createElement('style');
    st.textContent = pkg.css;
    document.head.appendChild(st);
    pkg.js.forEach(f => {
      const s = document.createElement('script');
      s.textContent = `${f.code}\n//# sourceURL=${f.name}`;
      document.head.appendChild(s);
    });
  }
  function unlock(code, remember) {
    pending = decrypt(code).then(pkg => {
      install(pkg);
      if (remember) { try { localStorage.setItem(KEY, norm(code)); } catch (e) {} }
    });
    pending.catch(() => { pending = null; });
    return pending;
  }

  // 之前解鎖過：開啟時自動解鎖
  let saved = '';
  try { saved = localStorage.getItem(KEY) || ''; } catch (e) {}
  if (saved) {
    unlock(saved, false).catch(e => {
      if (!e.bad) return; // 讀檔失敗等原因：下次開啟再試
      try { localStorage.removeItem(KEY); } catch (x) {}
      notice = '這台裝置原本的邀請碼已經停用了；如果需要，請向管理者索取新的邀請碼。';
    });
  }

  // 需要邀請碼的工具（id → 解鎖畫面的圖示與名稱）
  const TOOLS = { 'daily-log': ['📒', '施工日誌'], schedule: ['📊', '施工進度表'] };
  const lockPage = id => {
    const page = {
    render() {
      return `
        <div class="dl-lock" style="max-width:460px;margin:32px auto;padding:0 16px">
          <section class="sk-panel" style="padding:22px 20px;text-align:center">
            <div style="font-size:40px" aria-hidden="true">${TOOLS[id][0]}🔒</div>
            <h1 style="font-size:20px;margin:8px 0 6px">${TOOLS[id][1]}（邀請測試中）</h1>
            <p style="margin:0 0 16px;color:#555;line-height:1.6">這個功能目前只開放受邀的測試者使用。<br />請輸入你拿到的邀請碼（只要輸入一次；施工日誌、施工進度表共用同一組）。</p>
            <form data-dl-unlock autocomplete="off" style="display:flex;flex-direction:column;gap:10px">
              <input name="code" placeholder="例如 ABCD-EFGH-JKLM" maxlength="20" autocapitalize="characters" autocorrect="off" spellcheck="false"
                aria-label="邀請碼" style="font-size:20px;letter-spacing:2px;text-align:center;padding:10px;border:1px solid #c9ced6;border-radius:8px" />
              <button type="submit" style="padding:11px;font-size:16px;font-weight:600;color:#fff;background:#2f5a1c;border:0;border-radius:8px;cursor:pointer">解鎖</button>
              <div data-dl-msg role="status" style="min-height:1.4em;color:#b3261e;font-size:14px">${esc(notice)}</div>
            </form>
          </section>
          <p style="text-align:center;margin-top:14px"><a href="#/">← 回到封面</a></p>
        </div>`;
    },
    mount(el) {
      // 解開後換成目前路由對應的真正頁面（施工日誌或施工進度表）
      const swap = () => {
        const cur = location.hash.replace(/^#\/?/, '');
        const real = window.PAGES[cur];
        if (!TOOLS[cur] || !real || real === LOCKS[cur] || !el.querySelector('.dl-lock')) return;
        el.innerHTML = real.render();
        real.mount(el);
      };
      const form = el.querySelector('[data-dl-unlock]');
      const msg = el.querySelector('[data-dl-msg]');
      const btn = form.querySelector('button');
      if (pending) { // 自動解鎖中：等它完成直接換成真正的頁面
        form.hidden = true;
        msg.style.color = '#555';
        msg.textContent = '解鎖中…';
        form.parentNode.appendChild(msg);
        pending.then(swap, () => { form.hidden = false; msg.style.color = ''; msg.textContent = notice; });
      }
      form.addEventListener('submit', async e => {
        e.preventDefault();
        btn.disabled = true;
        msg.style.color = '#555';
        msg.textContent = '解鎖中…';
        try {
          await unlock(form.code.value, true);
          swap();
        } catch (err) {
          msg.style.color = '';
          msg.textContent = err.message;
          btn.disabled = false;
        }
      });
    },
    };
    return page;
  };
  const LOCKS = {};
  Object.keys(TOOLS).forEach(id => { LOCKS[id] = lockPage(id); registerPage(id, LOCKS[id]); });
})();

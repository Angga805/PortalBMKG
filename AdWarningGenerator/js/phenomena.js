/* Phenomena kustom: tersimpan di localStorage browser.
   Format simpan: [{code:'VA', label:'abu vulkanik'}, ...]
   Dimuat SEBELUM app.js agar window.getCustomPhenomena tersedia. */
(function () {
  const KEY = 'adwrng_custom_phenomena_v1';
  const sel = document.getElementById('phenomena');
  const box = document.getElementById('customPhenomenaBox');
  const inCode = document.getElementById('customPhenomena');
  const inLabel = document.getElementById('customPhenomenaLabel');
  const btnSave = document.getElementById('savePhenomena');
  const btnCancel = document.getElementById('cancelPhenomena');
  const btnEdit = document.getElementById('editPhenomena');
  const btnDel = document.getElementById('deletePhenomena');
  if (!sel || !box) return;

  let editingCode = null; // null = mode tambah
  let prevValue = sel.value || 'FU';

  const builtIn = () => [...sel.options]
    .filter(o => !o.dataset.custom && o.value && o.value !== '__custom__')
    .map(o => o.value);

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY)) || [];
      return raw.map(x => typeof x === 'string' ? { code: x, label: '' } : x)
                .filter(x => x && x.code);
    } catch (e) { return []; }
  }
  const save = (list) => localStorage.setItem(KEY, JSON.stringify(list));
  const isCustom = () => !!sel.selectedOptions[0]?.dataset.custom;

  window.getCustomPhenomena = (code) => {
    const f = load().find(x => x.code === code);
    return f ? { label: f.label || f.code.toLowerCase() } : null;
  };

  function updateButtons() {
    btnEdit.disabled = !isCustom();
    btnDel.disabled = !isCustom();
  }

  function render(value) {
    sel.querySelectorAll('option[data-custom]').forEach(o => o.remove());
    const addOpt = sel.querySelector('option[value="__custom__"]');
    load().forEach(x => {
      const o = document.createElement('option');
      o.value = x.code;
      o.textContent = x.label ? `${x.code} — ${x.label}` : x.code;
      o.dataset.custom = '1';
      sel.insertBefore(o, addOpt);
    });
    if (value !== undefined) sel.value = value;
    if (sel.value === '__custom__' || !sel.value) sel.value = 'FU';
    prevValue = sel.value;
    updateButtons();
  }

  // dipakai app.js saat memuat riwayat: pastikan kode ada di dropdown
  window.ensurePhenomena = (code) => {
    if (!code || [...sel.options].some(o => o.value === code)) return;
    const list = load();
    list.push({ code, label: '' });
    save(list);
    render(sel.value);
  };

  function fire() {
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function openBox(code, label) {
    inCode.value = code || '';
    inLabel.value = label || '';
    box.classList.remove('d-none');
    inCode.focus();
  }

  function closeBox(restore) {
    box.classList.add('d-none');
    inCode.value = ''; inLabel.value = '';
    editingCode = null;
    if (restore) { sel.value = prevValue; updateButtons(); fire(); }
  }

  function commit() {
    const code = inCode.value.trim().toUpperCase();
    const label = inLabel.value.trim().toLowerCase();
    if (!code) { inCode.focus(); return; }
    if (builtIn().includes(code)) {
      alert('Kode "' + code + '" sudah ada di daftar bawaan.');
      return;
    }
    let list = load();
    if (editingCode !== null) list = list.filter(x => x.code !== editingCode);
    list = list.filter(x => x.code !== code);
    list.push({ code, label });
    save(list);
    closeBox(false);
    render(code);
    fire();
  }

  // Capture: cegah app.js membaca nilai "__custom__"
  ['input', 'change'].forEach(type => {
    sel.addEventListener(type, (e) => {
      if (sel.value === '__custom__') {
        e.stopImmediatePropagation();
        if (type === 'change') { editingCode = null; openBox(); }
        updateButtons();
        return;
      }
      if (type === 'change') {
        if (!box.classList.contains('d-none')) closeBox(false);
        prevValue = sel.value;
        updateButtons();
      }
    }, true);
  });

  [inCode, inLabel].forEach(el => el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    if (e.key === 'Escape') closeBox(true);
  }));
  btnSave.addEventListener('click', commit);
  btnCancel.addEventListener('click', () => closeBox(true));

  btnEdit.addEventListener('click', () => {
    if (!isCustom()) return;
    const x = load().find(i => i.code === sel.value);
    editingCode = sel.value;
    openBox(x ? x.code : sel.value, x ? x.label : '');
  });

  btnDel.addEventListener('click', () => {
    if (!isCustom()) return;
    if (!confirm('Hapus phenomena "' + sel.value + '"?')) return;
    save(load().filter(x => x.code !== sel.value));
    render('FU');
    fire();
  });

  // tombol Reset form → tutup kotak input
  sel.form?.addEventListener('reset', () => {
    closeBox(false);
    setTimeout(() => { prevValue = sel.value; updateButtons(); }, 0);
  });

  render();
})();
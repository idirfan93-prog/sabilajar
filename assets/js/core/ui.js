(function () {
  const THEME_STORAGE_KEY = 'sabilajar_theme';
  const THEMES = [
    { id: 'klasik', label: 'Tema: Klasik' },
    { id: 'frosted-light', label: 'Tema: Frosted Light' }
  ];

  function getSavedTheme() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) || 'klasik';
    return THEMES.some((t) => t.id === saved) ? saved : 'klasik';
  }

  function applyTheme(themeId) {
    const valid = THEMES.some((t) => t.id === themeId) ? themeId : 'klasik';
    if (valid === 'klasik') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', valid);
    }
    localStorage.setItem(THEME_STORAGE_KEY, valid);
    document.querySelectorAll('.theme-select').forEach((sel) => {
      sel.value = valid;
    });
  }

  applyTheme(getSavedTheme());

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

    function parseVersionParts(versionStr) {
    const nums = String(versionStr || '').match(/\d+/g);
    return nums ? nums.map((n) => parseInt(n, 10)) : [0, 0, 0];
  }

  function compareChangelog(a, b) {
    const va = parseVersionParts(a.Versi);
    const vb = parseVersionParts(b.Versi);
    const maxLen = Math.max(va.length, vb.length);
    for (let i = 0; i < maxLen; i++) {
      const diff = (vb[i] || 0) - (va[i] || 0);
      if (diff !== 0) return diff;
    }
    const dateDiff = String(b.Tanggal || '').localeCompare(String(a.Tanggal || ''));
    if (dateDiff !== 0) return dateDiff;
    return String(b.ID_Log || '').localeCompare(String(a.ID_Log || ''));
  }

  function getVersionLabel() {
    const saved = localStorage.getItem('sabilajar_latest_version');
    if (saved) return saved;
    const v = window.SABILAJAR_CONFIG && window.SABILAJAR_CONFIG.APP_VERSION
      ? window.SABILAJAR_CONFIG.APP_VERSION
      : '1.0.1';
    return 'V.' + v;
  }

  function getNextPatchVersion(versionStr) {
    const parts = parseVersionParts(versionStr);
    const major = parts[0] || 0;
    const minor = parts[1] || 0;
    const patch = (parts[2] || 0) + 1;
    return 'V.' + major + '.' + minor + '.' + patch;
  }

  function applyVersionLabel(versi) {
    const clean = String(versi || '').trim();
    if (!clean) return;
    localStorage.setItem('sabilajar_latest_version', clean);
    document.querySelectorAll('.version-row span').forEach((el) => {
      el.textContent = clean;
    });
    const clInput = document.getElementById('cl-versi');
    if (clInput && !clInput.dataset.edited) {
      clInput.value = getNextPatchVersion(clean);
    }
  }

  async function syncLatestVersion() {
    if (!window.SabilajarAuth || !window.SabilajarAuth.getToken()) return;
    if (!window.SabilajarApi) return;
    const res = await window.SabilajarApi.call('changelog.list', {});
    if (!res.success || !Array.isArray(res.data) || res.data.length === 0) return;
    const sorted = res.data.slice().sort(compareChangelog);
    if (sorted[0] && sorted[0].Versi) {
      applyVersionLabel(sorted[0].Versi);
    }
  }


  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectSidebarVersion(user) {
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;

    const oldFooter = document.querySelector('.app-footer');
    if (oldFooter) {
      oldFooter.style.display = 'none';
    }

    if (sidebar.querySelector('.sidebar-footer')) return;

    const nav = sidebar.querySelector('.sidebar-nav');
    if (user && user.role === 'admin' && nav && !nav.querySelector('a[href="/admin/masukan"]')) {
      const link = document.createElement('a');
      link.href = '/admin/masukan';
      link.className = 'nav-link' + (window.location.pathname.startsWith('/admin/masukan') ? ' active' : '');
      link.innerHTML = '<i data-lucide="inbox"></i><span>Kotak Masuk</span>';
      nav.appendChild(link);
    }

    const logoutBtn = sidebar.querySelector('button.btn-danger');
    const footer = document.createElement('div');
    footer.className = 'sidebar-footer';

    if (user && (user.role === 'tentor' || user.role === 'siswa')) {
      const fbBtn = document.createElement('button');
      fbBtn.type = 'button';
      fbBtn.className = 'btn btn-outline btn-block';
      fbBtn.innerHTML = '<i data-lucide="message-square-plus"></i><span>Masukan &amp; Kendala</span>';
      fbBtn.addEventListener('click', openFeedbackModal);
      footer.appendChild(fbBtn);
    }

    if (logoutBtn) {
      footer.appendChild(logoutBtn);
    }

    const themeRow = document.createElement('label');
    themeRow.className = 'theme-row';
    themeRow.title = 'Pilih Tema Tampilan';
    themeRow.innerHTML = '<i data-lucide="palette"></i>';
    const themeSelect = document.createElement('select');
    themeSelect.className = 'theme-select';
    themeSelect.setAttribute('aria-label', 'Pilih Tema Tampilan');
    THEMES.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.label;
      themeSelect.appendChild(opt);
    });
    themeSelect.value = getSavedTheme();
    themeSelect.addEventListener('change', (e) => {
      applyTheme(e.target.value);
    });
    themeRow.appendChild(themeSelect);
    footer.appendChild(themeRow);

    const versionRow = document.createElement('div');
    versionRow.className = 'version-row';
    const verText = document.createElement('span');
    verText.textContent = getVersionLabel();
    versionRow.appendChild(verText);

    if (user && user.role === 'admin') {
      const infoBtn = document.createElement('button');
      infoBtn.type = 'button';
      infoBtn.className = 'icon-info-btn';
      infoBtn.title = 'Lihat Changelog Aplikasi';
      infoBtn.setAttribute('aria-label', 'Changelog Aplikasi');
      infoBtn.innerHTML = '<i data-lucide="info"></i>';
      infoBtn.addEventListener('click', openChangelogModal);
      versionRow.appendChild(infoBtn);
    }

    footer.appendChild(versionRow);
    sidebar.appendChild(footer);
  }

  function getInitials(name) {
    const parts = String(name || 'U').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getRoleLabel(user) {
    if (!user) return 'Pengguna';
    if (user.role === 'admin') return 'Administrator';
    if (user.role === 'tentor') return 'Tentor';
    if (user.role === 'siswa') {
      const kelas = user.kelas || user.nama_kelas || user.Nama_Kelas || '';
      return kelas ? 'Siswa · ' + kelas : 'Siswa';
    }
    return String(user.role || 'Pengguna');
  }

  function injectSidebarProfile(user) {
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar || !user) return;
    if (sidebar.querySelector('.sidebar-profile')) return;

    const brand = sidebar.querySelector('.sidebar-brand');
    const name = user.nama || user.nama_lengkap || user.Nama || user.username || 'Akun Saya';
    const roleLabel = getRoleLabel(user);
    const initials = getInitials(name);

    const profileEl = document.createElement(user.role === 'siswa' ? 'a' : 'div');
    profileEl.className = 'sidebar-profile';
    if (user.role === 'siswa') {
      profileEl.href = '/siswa/profil';
    }
    profileEl.innerHTML =
      '<div class="sidebar-avatar">' + escapeHtml(initials) + '</div>' +
      '<div class="sidebar-profile-info">' +
      '<div class="sidebar-profile-name">' + escapeHtml(name) + '</div>' +
      '<div class="sidebar-profile-role">' + escapeHtml(roleLabel) + '</div>' +
      '</div>';

    if (brand && brand.nextSibling) {
      sidebar.insertBefore(profileEl, brand.nextSibling);
    } else {
      sidebar.insertBefore(profileEl, sidebar.firstChild);
    }
  }

  function groupSidebarNav(user) {
    const nav = document.querySelector('.sidebar-nav');
    if (!nav || nav.dataset.grouped === '1') return;

    const links = Array.from(nav.querySelectorAll('a.nav-link'));
    if (links.length === 0) return;

    const role = user && user.role ? user.role : '';
    const groupsByRole = {
      admin: [
        { title: 'Utama', hrefs: ['/admin'] },
        { title: 'Akademik & LMS', hrefs: ['/admin/siswa', '/admin/tentor', '/admin/kelas', '/admin/lms', '/admin/rapor-tka'] },
        { title: 'Operasional', hrefs: ['/admin/keuangan', '/admin/masukan', '/admin/akun'] }
      ],
      tentor: [
        { title: 'Utama', hrefs: ['/tentor'] },
        { title: 'Pembelajaran', hrefs: ['/tentor/absensi', '/tentor/lms', '/tentor/rapor'] },
        { title: 'Honor', hrefs: ['/tentor/honor'] }
      ],
      siswa: [
        { title: 'Menu Belajar', hrefs: ['/siswa', '/siswa/belajar', '/siswa/rapor'] },
        { title: 'Akun Saya', hrefs: ['/siswa/profil'] }
      ]
    };

    const defs = groupsByRole[role];
    if (!defs) return;

    const used = new Set();
    const frag = document.createDocumentFragment();

    defs.forEach((group) => {
      const matched = [];
      group.hrefs.forEach((href) => {
        const found = links.find((a) => (a.getAttribute('href') || '') === href);
        if (found && !used.has(found)) {
          used.add(found);
          matched.push(found);
        }
      });

      if (matched.length === 0) return;

      const section = document.createElement('div');
      section.className = 'nav-section';

      const title = document.createElement('div');
      title.className = 'nav-section-title';
      title.textContent = group.title;

      const list = document.createElement('div');
      list.className = 'nav-section-list';

      matched.forEach((a) => list.appendChild(a));

      section.appendChild(title);
      section.appendChild(list);
      frag.appendChild(section);
    });

    const leftovers = links.filter((a) => !used.has(a));
    if (leftovers.length > 0) {
      const section = document.createElement('div');
      section.className = 'nav-section';
      const title = document.createElement('div');
      title.className = 'nav-section-title';
      title.textContent = 'Lainnya';
      const list = document.createElement('div');
      list.className = 'nav-section-list';
      leftovers.forEach((a) => list.appendChild(a));
      section.appendChild(title);
      section.appendChild(list);
      frag.appendChild(section);
    }

    nav.innerHTML = '';
    nav.appendChild(frag);
    nav.dataset.grouped = '1';
  }

  function enhanceNavIcons() {
    const iconMap = {
      '/admin': 'layout-dashboard',
      '/admin/siswa': 'users',
      '/admin/tentor': 'user-check',
      '/admin/kelas': 'book-open',
      '/admin/keuangan': 'wallet',
      '/admin/lms': 'library',
      '/admin/rapor-tka': 'file-bar-chart',
      '/admin/akun': 'shield',
      '/admin/masukan': 'inbox',
      '/tentor': 'layout-dashboard',
      '/tentor/absensi': 'clipboard-check',
      '/tentor/lms': 'library',
      '/tentor/rapor': 'file-bar-chart',
      '/tentor/honor': 'banknote',
      '/siswa': 'home',
      '/siswa/belajar': 'book-open',
      '/siswa/rapor': 'award',
      '/siswa/profil': 'user'
    };

    document.querySelectorAll('.sidebar-nav a.nav-link, .bottom-nav a.bottom-nav-item').forEach((a) => {
      if (a.querySelector('[data-lucide], svg')) return;
      const href = a.getAttribute('href') || '';
      const iconName = iconMap[href];
      if (!iconName) return;
      const label = a.textContent.trim();
      const chevron = a.classList.contains('nav-link') ? '<i data-lucide="chevron-right" class="nav-chevron"></i>' : '';
      a.innerHTML = '<i data-lucide="' + iconName + '"></i><span>' + escapeHtml(label) + '</span>' + chevron;
    });
  }

  function injectMobileDrawer() {
    const sidebar = document.querySelector('.sidebar');
    const topbar = document.querySelector('.topbar');
    if (!sidebar || !topbar) return;
    if (topbar.querySelector('.mobile-menu-btn')) return;

    const backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    document.body.appendChild(backdrop);

    const leftWrap = document.createElement('div');
    leftWrap.className = 'topbar-left';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mobile-menu-btn';
    btn.setAttribute('aria-label', 'Buka menu');
    btn.innerHTML = '<i data-lucide="menu"></i>';

    const title = topbar.querySelector('.topbar-title');
    leftWrap.appendChild(btn);
    if (title) {
      leftWrap.appendChild(title);
    }
    topbar.insertBefore(leftWrap, topbar.firstChild);

    function closeDrawer() {
      sidebar.classList.remove('open');
      backdrop.classList.remove('open');
    }

    function toggleDrawer() {
      const isOpen = sidebar.classList.toggle('open');
      backdrop.classList.toggle('open', isOpen);
    }

    btn.addEventListener('click', toggleDrawer);
    backdrop.addEventListener('click', closeDrawer);
    sidebar.querySelectorAll('a.nav-link').forEach((a) => {
      a.addEventListener('click', closeDrawer);
    });
  }


    function openChangelogModal() {
    const existing = document.getElementById('sabilajar-changelog-modal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'sabilajar-changelog-modal';
    backdrop.className = 'sabilajar-modal-backdrop';

    const today = window.SabilajarUtils && window.SabilajarUtils.todayLocal
      ? window.SabilajarUtils.todayLocal()
      : new Date().toISOString().slice(0, 10);

    backdrop.innerHTML =
      '<div class="sabilajar-modal-card" role="dialog" aria-modal="true">' +
      '<div class="sabilajar-modal-header">' +
      '<h2 class="sabilajar-modal-title"><i data-lucide="history"></i><span>Changelog Aplikasi</span></h2>' +
      '<button type="button" class="icon-info-btn" data-close-modal aria-label="Tutup"><i data-lucide="x"></i></button>' +
      '</div>' +
      '<div class="alert alert-error" id="cl-error" style="display:none;"></div>' +
      '<div class="alert alert-success" id="cl-success" style="display:none;"></div>' +
      '<form id="cl-form" style="margin-bottom:14px;">' +
      '<div class="grid-2">' +
      '<div class="form-group">' +
      '<label class="form-label" for="cl-versi">Versi</label>' +
      '<input id="cl-versi" type="text" class="form-input" value="' + escapeHtml(getNextPatchVersion(getVersionLabel())) + '" placeholder="V.1.2.6" required>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="cl-tanggal">Tanggal</label>' +
      '<input id="cl-tanggal" type="date" class="form-input" value="' + escapeHtml(today) + '" required>' +
      '</div>' +
      '</div>' +
            '<div class="form-group">' +
      '<label class="form-label" for="cl-items">Isi Changelog (Tempel JSON atau 1 baris = 1 poin)</label>' +
      '<textarea id="cl-items" rows="5" class="form-textarea" placeholder=\'{"Ditambahkan":["Fitur baru"],"Diperbaiki":["Perbaikan bug"]}\' required></textarea>' +
      '</div>' +

      '<button type="submit" class="btn btn-primary btn-block" id="cl-submit">Simpan Changelog</button>' +
      '</form>' +
      '<div id="cl-list"><div class="skeleton"></div></div>' +
      '</div>';

        const listEl = backdrop.querySelector('#cl-list');
    const errEl = backdrop.querySelector('#cl-error');
    const okEl = backdrop.querySelector('#cl-success');
    const form = backdrop.querySelector('#cl-form');
    const submitBtn = backdrop.querySelector('#cl-submit');

        let allLogs = [];
    let currentPage = 1;
    const perPage = 5;

    const clVersiInput = backdrop.querySelector('#cl-versi');
    if (clVersiInput) {
      clVersiInput.addEventListener('input', () => {
        clVersiInput.dataset.edited = '1';
      });
    }



        function getCategoryMeta(label) {
      const lower = String(label || '').toLowerCase();
      if (lower.includes('tambah')) return { title: 'Ditambahkan', cls: 'cl-badge-add' };
      if (lower.includes('ubah')) return { title: 'Diubah', cls: 'cl-badge-change' };
      if (lower.includes('perbaik')) return { title: 'Diperbaiki', cls: 'cl-badge-fix' };
      if (lower.includes('hapus')) return { title: 'Dihapus', cls: 'cl-badge-remove' };
      return null;
    }

    function buildGroupsHtml(rawItems) {
      const arr = Array.isArray(rawItems) ? rawItems : [];
      if (arr.length === 0) return '<p>Tidak ada rincian perubahan.</p>';

      const joined = arr.join('\n').trim();
      if (joined.startsWith('{') && joined.endsWith('}')) {
        try {
          const obj = JSON.parse(joined);
          const keys = Object.keys(obj);
          if (keys.length > 0) {
            return keys.map((k) => {
              const vals = Array.isArray(obj[k]) ? obj[k] : [String(obj[k])];
              const cleanVals = vals.filter((v) => String(v || '').trim() !== '');
              if (cleanVals.length === 0) return '';
              const meta = getCategoryMeta(k) || { title: k, cls: 'cl-badge-change' };
              const lis = cleanVals.map((v) => '<li>' + escapeHtml(v) + '</li>').join('');
              return '<div class="cl-group"><span class="cl-badge ' + meta.cls + '">' + escapeHtml(meta.title) + '</span><ul>' + lis + '</ul></div>';
            }).join('');
          }
        } catch (err) {}
      }

      const groups = [];
      let current = { meta: { title: 'Perubahan', cls: 'cl-badge-change' }, items: [] };

      arr.forEach((line) => {
        const cleaned = String(line || '').replace(/^[•\-*]\s*/, '').trim();
        if (!cleaned) return;

        const isHeader = /^(ditambahkan|diubah|diperbaiki|dihapus)\s*:?$/i.test(cleaned);
        if (isHeader) {
          if (current.items.length > 0) groups.push(current);
          current = { meta: getCategoryMeta(cleaned), items: [] };
          return;
        }
        current.items.push(cleaned);
      });

      if (current.items.length > 0) groups.push(current);

      return groups.map((g) => {
        const lis = g.items.map((v) => '<li>' + escapeHtml(v) + '</li>').join('');
        return '<div class="cl-group"><span class="cl-badge ' + g.meta.cls + '">' + escapeHtml(g.meta.title) + '</span><ul>' + lis + '</ul></div>';
      }).join('');
    }

        function renderLogs() {
      if (!allLogs || allLogs.length === 0) {
        listEl.innerHTML = '<div class="empty-state"><p>Belum ada catatan changelog tersimpan.</p></div>';
        return;
      }

      const totalPages = Math.max(1, Math.ceil(allLogs.length / perPage));
      if (currentPage > totalPages) currentPage = totalPages;
      if (currentPage < 1) currentPage = 1;

      const start = (currentPage - 1) * perPage;
      const pageItems = allLogs.slice(start, start + perPage);

      const entriesHtml = pageItems.map((entry) => {
        const bodyHtml = buildGroupsHtml(entry.Items);
        const tgl = window.SabilajarUtils && window.SabilajarUtils.formatTanggal
          ? window.SabilajarUtils.formatTanggal(entry.Tanggal)
          : entry.Tanggal;
        return (
          '<div class="changelog-entry">' +
          '<div class="topbar-actions" style="justify-content:space-between;width:100%;">' +
          '<div><strong>' + escapeHtml(entry.Versi) + '</strong> · <small>' + escapeHtml(tgl) + '</small></div>' +
          '<button type="button" class="btn btn-danger" data-delete-log="' + escapeHtml(entry.ID_Log) + '" style="padding:4px 8px;font-size:12px;">Hapus</button>' +
          '</div>' +
          bodyHtml +
          '</div>'
        );
      }).join('');

      let paginationHtml = '';
      if (totalPages > 1) {
        paginationHtml =
          '<div class="cl-pagination">' +
          '<button type="button" class="btn btn-outline" data-cl-page="' + (currentPage - 1) + '"' + (currentPage <= 1 ? ' disabled' : '') + '>Sebelumnya</button>' +
          '<span>Halaman ' + currentPage + ' / ' + totalPages + ' (' + allLogs.length + ' versi)</span>' +
          '<button type="button" class="btn btn-outline" data-cl-page="' + (currentPage + 1) + '"' + (currentPage >= totalPages ? ' disabled' : '') + '>Berikutnya</button>' +
          '</div>';
      }

      listEl.innerHTML = entriesHtml + paginationHtml;
      refreshIcons();
    }

    async function loadLogs(resetPage) {
      const res = await window.SabilajarApi.call('changelog.list', {});
      if (!res.success) {
        listEl.innerHTML = '<p>Gagal memuat changelog.</p>';
        return;
      }
            allLogs = (Array.isArray(res.data) ? res.data : []).slice().sort(compareChangelog);
      if (allLogs.length > 0 && allLogs[0].Versi) {
        applyVersionLabel(allLogs[0].Versi);
      }
      if (resetPage) currentPage = 1;
      renderLogs();

    }


    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.style.display = 'none';
      okEl.style.display = 'none';

      const versi = backdrop.querySelector('#cl-versi').value.trim();
      const tanggal = backdrop.querySelector('#cl-tanggal').value;
            const rawItems = backdrop.querySelector('#cl-items').value.trim();
      let items = [];
      if (rawItems.startsWith('{') && rawItems.endsWith('}')) {
        items = [rawItems];
      } else {
        items = rawItems.split('\n').map((s) => s.trim()).filter(Boolean);
      }


      if (!versi || items.length === 0) {
        errEl.textContent = 'Versi dan minimal 1 poin perubahan wajib diisi.';
        errEl.style.display = 'block';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';
      const res = await window.SabilajarApi.call('changelog.save', {
        Versi: versi,
        Tanggal: tanggal,
        Items: items
      });
      submitBtn.disabled = false;
      submitBtn.textContent = 'Simpan Changelog';

      if (!res.success) {
        errEl.textContent = res.message || 'Gagal menyimpan changelog.';
        errEl.style.display = 'block';
        return;
      }

            backdrop.querySelector('#cl-items').value = '';
      if (clVersiInput) {
        delete clVersiInput.dataset.edited;
      }
      okEl.textContent = res.message || 'Changelog berhasil disimpan.';
      okEl.style.display = 'block';
      loadLogs(true);

    });

        backdrop.addEventListener('click', async (e) => {
      if (e.target === backdrop || e.target.closest('[data-close-modal]')) {
        backdrop.remove();
        return;
      }
      const pageBtn = e.target.closest('[data-cl-page]');
      if (pageBtn && !pageBtn.disabled) {
        currentPage = parseInt(pageBtn.getAttribute('data-cl-page'), 10) || 1;
        renderLogs();
        const modalCard = backdrop.querySelector('.sabilajar-modal-card');
        if (modalCard) modalCard.scrollTop = 0;
        return;
      }
      const delBtn = e.target.closest('[data-delete-log]');

      if (delBtn) {
        const idLog = delBtn.getAttribute('data-delete-log');
        const agreed = await confirmModal({
          title: 'Hapus Changelog?',
          message: 'Catatan perubahan ini akan dihapus permanen dari daftar riwayat aplikasi.',
          confirmText: 'Ya, Hapus',
          danger: true
        });
        if (!agreed) return;

        delBtn.disabled = true;
        const res = await window.SabilajarApi.call('changelog.delete', { ID_Log: idLog });
        if (res.success) {
          toast('Changelog berhasil dihapus.', 'success');
          loadLogs();
        } else {
          delBtn.disabled = false;
          toast(res.message || 'Gagal menghapus changelog.', 'error');
          errEl.textContent = res.message || 'Gagal menghapus changelog.';
          errEl.style.display = 'block';
        }
      }
    });

    document.body.appendChild(backdrop);
    refreshIcons();
    loadLogs();
  }


  function openFeedbackModal() {
    const existing = document.getElementById('sabilajar-feedback-modal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'sabilajar-feedback-modal';
    backdrop.className = 'sabilajar-modal-backdrop';

    backdrop.innerHTML =
      '<div class="sabilajar-modal-card" role="dialog" aria-modal="true">' +
      '<div class="sabilajar-modal-header">' +
      '<h2 class="sabilajar-modal-title"><i data-lucide="message-square-plus"></i><span>Masukan &amp; Kendala</span></h2>' +
      '<button type="button" class="icon-info-btn" data-close-modal aria-label="Tutup"><i data-lucide="x"></i></button>' +
      '</div>' +
      '<div class="alert alert-error" id="fb-error" style="display:none;"></div>' +
      '<div class="alert alert-success" id="fb-success" style="display:none;"></div>' +
      '<form id="fb-form">' +
      '<div class="form-group">' +
      '<label class="form-label" for="fb-kategori">Jenis Laporan</label>' +
      '<select id="fb-kategori" class="form-select">' +
      '<option value="Kendala / Bug">Kendala / Bug</option>' +
      '<option value="Saran Fitur Baru">Saran Fitur Baru</option>' +
      '<option value="Perbaikan Tampilan">Perbaikan Tampilan</option>' +
      '<option value="Lainnya">Lainnya</option>' +
      '</select>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="fb-pesan">Pesan</label>' +
      '<textarea id="fb-pesan" rows="4" class="form-textarea" placeholder="Ceritakan kendala yang dialami atau fitur yang diinginkan..." required></textarea>' +
      '</div>' +
      '<div class="topbar-actions">' +
      '<button type="submit" class="btn btn-primary" id="fb-submit">Kirim ke Admin</button>' +
      '<button type="button" class="btn btn-outline" data-close-modal>Batal</button>' +
      '</div>' +
      '</form>' +
      '</div>';

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-close-modal]')) {
        backdrop.remove();
      }
    });

    const form = backdrop.querySelector('#fb-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = backdrop.querySelector('#fb-error');
      const okEl = backdrop.querySelector('#fb-success');
      const btn = backdrop.querySelector('#fb-submit');
      const kategori = backdrop.querySelector('#fb-kategori').value;
      const pesan = backdrop.querySelector('#fb-pesan').value.trim();

      errEl.style.display = 'none';
      okEl.style.display = 'none';

      if (pesan.length < 5) {
        errEl.textContent = 'Tuliskan pesan minimal 5 karakter.';
        errEl.style.display = 'block';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Mengirim...';
      const res = await window.SabilajarApi.call('feedback.submit', {
        Kategori: kategori,
        Pesan: pesan,
        Halaman: window.location.pathname,
        Versi_App: getVersionLabel()
      });
      btn.disabled = false;
      btn.textContent = 'Kirim ke Admin';

      if (!res.success) {
        errEl.textContent = res.message || 'Gagal mengirim masukan.';
        errEl.style.display = 'block';
        return;
      }

      form.reset();
      okEl.textContent = res.message || 'Masukan terkirim ke Admin.';
      okEl.style.display = 'block';
    });

    document.body.appendChild(backdrop);
    refreshIcons();
  }

  function toast(message, type, duration) {
    let wrap = document.getElementById('sabilajar-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'sabilajar-toast-wrap';
      wrap.className = 'sabilajar-toast-wrap';
      document.body.appendChild(wrap);
    }

    const kind = type || 'info';
    const iconMap = {
      success: 'check-circle-2',
      error: 'alert-circle',
      warning: 'alert-triangle',
      info: 'info'
    };

    const el = document.createElement('div');
    el.className = 'sabilajar-toast sabilajar-toast-' + kind;
    el.setAttribute('role', 'status');
    el.innerHTML = '<i data-lucide="' + (iconMap[kind] || 'info') + '"></i><span>' + escapeHtml(message) + '</span>';
    wrap.appendChild(el);
    refreshIcons();

    setTimeout(() => {
      el.remove();
    }, duration || 3200);
  }

  function confirmModal(options) {
    const opts = options || {};
    const title = opts.title || 'Konfirmasi Aksi';
    const message = opts.message || 'Apakah Anda yakin ingin melanjutkan?';
    const confirmText = opts.confirmText || 'Lanjutkan';
    const cancelText = opts.cancelText || 'Batal';
    const btnClass = opts.danger ? 'btn-danger' : 'btn-primary';

    return new Promise((resolve) => {
      const existing = document.getElementById('sabilajar-confirm-modal');
      if (existing) existing.remove();

      const backdrop = document.createElement('div');
      backdrop.id = 'sabilajar-confirm-modal';
      backdrop.className = 'sabilajar-modal-backdrop';
      backdrop.innerHTML =
        '<div class="sabilajar-modal-card" role="dialog" aria-modal="true" style="max-width:400px;">' +
        '<div class="sabilajar-modal-header">' +
        '<h2 class="sabilajar-modal-title"><i data-lucide="' + (opts.danger ? 'alert-triangle' : 'help-circle') + '"></i><span>' + escapeHtml(title) + '</span></h2>' +
        '<button type="button" class="icon-info-btn" data-confirm-cancel aria-label="Tutup"><i data-lucide="x"></i></button>' +
        '</div>' +
        '<p style="margin:0;font-size:14px;color:var(--text-main);line-height:1.5;">' + escapeHtml(message) + '</p>' +
        '<div class="sabilajar-confirm-actions">' +
        '<button type="button" class="btn btn-outline" data-confirm-cancel>' + escapeHtml(cancelText) + '</button>' +
        '<button type="button" class="btn ' + btnClass + '" data-confirm-ok>' + escapeHtml(confirmText) + '</button>' +
        '</div>' +
        '</div>';

      function close(result) {
        backdrop.remove();
        resolve(result);
      }

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop || e.target.closest('[data-confirm-cancel]')) {
          close(false);
        } else if (e.target.closest('[data-confirm-ok]')) {
          close(true);
        }
      });

      document.body.appendChild(backdrop);
      refreshIcons();
    });
  }

  function initOfflineBanner() {
    let banner = document.getElementById('sabilajar-offline-banner');
    let onlineTimer = null;

    function showBanner(text, isOnline) {
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'sabilajar-offline-banner';
        document.body.appendChild(banner);
      }
      banner.className = 'offline-banner' + (isOnline ? ' is-online' : '');
      banner.innerHTML = '<i data-lucide="' + (isOnline ? 'wifi' : 'wifi-off') + '"></i><span>' + escapeHtml(text) + '</span>';
      refreshIcons();
    }

    function hideBanner() {
      if (banner) {
        banner.remove();
        banner = null;
      }
    }

    window.addEventListener('offline', () => {
      if (onlineTimer) clearTimeout(onlineTimer);
      showBanner('Koneksi terputus. Perubahan belum dapat disimpan ke server.', false);
    });

    window.addEventListener('online', () => {
      showBanner('Koneksi kembali terhubung.', true);
      onlineTimer = setTimeout(hideBanner, 2500);
    });

    if (!navigator.onLine) {
      showBanner('Koneksi terputus. Perubahan belum dapat disimpan ke server.', false);
    }
  }

  function setNavBadge(href, count) {
    const num = parseInt(count, 10) || 0;
    document.querySelectorAll('.sidebar-nav a.nav-link[href="' + href + '"]').forEach((link) => {
      let badge = link.querySelector('.nav-badge');
      if (num <= 0) {
        if (badge) badge.remove();
        return;
      }
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'nav-badge';
        link.appendChild(badge);
      }
      badge.textContent = num > 99 ? '99+' : String(num);
    });
  }

  async function syncAdminBadges(user) {
    if (!user || user.role !== 'admin') return;
    if (!window.SabilajarApi || !window.SabilajarAuth || !window.SabilajarAuth.getToken()) return;

    try {
      const fbRes = await window.SabilajarApi.call('feedback.list', { Status: 'Baru' });
      if (fbRes && fbRes.success && Array.isArray(fbRes.data)) {
        const baruCount = fbRes.data.filter((item) => String(item.Status || '').toLowerCase() === 'baru').length;
        setNavBadge('/admin/masukan', baruCount);
      }
    } catch (err) {}

    try {
      const akunRes = await window.SabilajarApi.call('akun.list', {});
      if (akunRes && akunRes.success && Array.isArray(akunRes.data)) {
        const resetCount = akunRes.data.filter((a) => String(a.Req_Reset || '').trim() !== '').length;
        setNavBadge('/admin/akun', resetCount);
      }
    } catch (err) {}
  }

  window.SabilajarUI = {
    refreshIcons,
    openChangelogModal,
    openFeedbackModal,
    toast,
    confirmModal,
    setNavBadge,
    syncAdminBadges,
    applyTheme
  };

  function checkAppVersionRefresh() {
    const currentVersion = getVersionLabel();
    const key = 'sabilajar_last_version';
    const lastVersion = localStorage.getItem(key);
    if (lastVersion && lastVersion !== currentVersion) {
      localStorage.setItem(key, currentVersion);
      window.location.reload();
      return true;
    }
    if (!lastVersion) {
      localStorage.setItem(key, currentVersion);
    }
    return false;
  }

  function injectFavicon() {
    if (document.querySelector('link[rel*="icon"]')) return;
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/png';
    link.href = '/assets/img/logo-sabilajar.png';
    document.head.appendChild(link);
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (checkAppVersionRefresh()) return;
    const user = window.SabilajarAuth ? window.SabilajarAuth.getUser() : null;
    injectFavicon();
    injectSidebarProfile(user);
    injectSidebarVersion(user);
    enhanceNavIcons();
    groupSidebarNav(user);
    injectMobileDrawer();
    initOfflineBanner();
    refreshIcons();
    syncLatestVersion();
    syncAdminBadges(user);
  });


})();
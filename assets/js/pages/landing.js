const UI_ASSETS = {
  whatsappAdmin: '6285704441915',
  heroLeft: '',
  heroRight: ''
};

document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }

  // Selaraskan tombol Masuk dengan sesi login aktif (seperti index.js lama)
  if (window.SabilajarAuth) {
    const token = window.SabilajarAuth.getToken();
    const user = window.SabilajarAuth.getUser();
    if (token && user && user.role) {
      const targetUrl = window.SabilajarAuth.getHomeByRole(user.role);
      document.querySelectorAll('[data-auth-link]').forEach((el) => {
        el.href = targetUrl;
        el.textContent = el.closest('header nav, header .shrink-0') ? 'Dashboard' : 'Buka Dashboard';
      });
    }
  }

  document.querySelectorAll('img[data-asset]').forEach((img) => {
    const key = img.getAttribute('data-asset');
    const url = UI_ASSETS[key];
    img.addEventListener('error', () => {
      img.style.display = 'none';
    });
    if (url) {
      img.src = url;
    } else {
      img.style.display = 'none';
    }
  });

  const btnMenuMobile = document.getElementById('btnMenuMobile');
  const mobileNav = document.getElementById('mobileNav');
  if (btnMenuMobile && mobileNav) {
    btnMenuMobile.addEventListener('click', () => {
      mobileNav.classList.toggle('hidden');
    });
    document.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        mobileNav.classList.add('hidden');
      });
    });
  }

  document.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const content = item ? item.querySelector('.faq-content') : null;
      if (!item || !content) return;
      const willOpen = content.classList.contains('hidden');
      document.querySelectorAll('.faq-item').forEach((other) => {
        other.classList.remove('is-open');
        const otherContent = other.querySelector('.faq-content');
        if (otherContent) otherContent.classList.add('hidden');
      });
      if (willOpen) {
        item.classList.add('is-open');
        content.classList.remove('hidden');
      }
    });
  });

  const modal = document.getElementById('modalDaftar');
  const btnClose = document.getElementById('btnCloseDaftar');
  const formDaftar = document.getElementById('formDaftar');

  function openModal() {
    if (!modal) return;
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-daftar]').forEach((btn) => {
    btn.addEventListener('click', openModal);
  });
  if (btnClose) btnClose.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  if (formDaftar) {
    formDaftar.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btnSubmit = document.getElementById('btnSubmitDaftar');
      const statusEl = document.getElementById('daftarStatus');
      const namaSiswa = document.getElementById('inputNamaSiswa').value.trim();
      const asalSekolah = document.getElementById('inputAsalSekolah').value.trim();
      const kelas = document.getElementById('inputKelas').value;
      const program = document.getElementById('inputProgram').value;
      const namaOrtu = document.getElementById('inputOrtu').value.trim();
      const noWa = document.getElementById('inputWa').value.trim();

      if (btnSubmit) btnSubmit.disabled = true;
      if (statusEl) {
        statusEl.className = 'text-xs font-semibold rounded-lg px-3 py-2 bg-brand-skySoft text-brand-navy';
        statusEl.textContent = 'Menyimpan data pendaftaran...';
      }

      let idDaftar = '';
      if (window.SabilajarApi && typeof window.SabilajarApi.call === 'function') {
        const res = await window.SabilajarApi.call(
          'siswa.register',
          {
            Nama_Lengkap: namaSiswa,
            Asal_Sekolah: asalSekolah,
            Jenjang_Kelas: kelas,
            Paket_Belajar: program,
            Nama_Ortu: namaOrtu,
            No_WA_Ortu: noWa
          },
          { skipAuthRedirect: true }
        );
        if (res && res.success && res.data && res.data.ID_Siswa) {
          idDaftar = res.data.ID_Siswa;
        } else if (statusEl) {
          statusEl.className = 'text-xs font-semibold rounded-lg px-3 py-2 bg-brand-warningSoft text-amber-800';
          statusEl.textContent = (res && res.message) || 'Pendaftaran belum tersimpan otomatis, namun tetap diteruskan ke WhatsApp.';
        }
      }

      const barisId = idDaftar ? `• ID Pendaftaran: *${idDaftar}*\n` : '';
      const pesan = [
        `Assalamu'alaikum / Halo Admin *SABILAJAR*,`,
        `Saya ingin mendaftarkan ananda untuk mengikuti kelas/tryout:`,
        ``,
        `${barisId}• Nama Siswa: *${namaSiswa}*`,
        `• Asal Sekolah: ${asalSekolah}`,
        `• Kelas: ${kelas}`,
        `• Program: ${program}`,
        `• Orang Tua/Wali: ${namaOrtu}`,
        `• No. WA Aktif: ${noWa}`,
        ``,
        `Mohon informasi jadwal dan langkah selanjutnya. Terima kasih.`
      ].join('\n');

      const url = `https://wa.me/${UI_ASSETS.whatsappAdmin}?text=${encodeURIComponent(pesan)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      formDaftar.reset();
      if (btnSubmit) btnSubmit.disabled = false;
      if (statusEl) {
        statusEl.classList.add('hidden');
        statusEl.textContent = '';
      }
      closeModal();
    });
  }
});
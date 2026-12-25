(function () {
  function extractYoutubeId(url) {
    const raw = String(url || '').trim();
    const match = raw.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return match ? match[1] : '';
  }

  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&')
      .replace(/"/g, '"')
      .replace(/</g, '<')
      .replace(/>/g, '>');
  }

  function compressImage(file, maxWidth, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
        img.onload = () => {
          const scale = img.width > maxWidth ? (maxWidth / img.width) : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve({
            base64: canvas.toDataURL('image/jpeg', quality),
            mimeType: 'image/jpeg',
            fileName: 'materi-' + Date.now() + '.jpg'
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function jsonToHtml(raw) {
    const text = String(raw || '').trim();
    if (!(text.startsWith('{') || text.startsWith('['))) {
      return text;
    }
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data)) {
        return '<ul>' + data.map((item) => '<li>' + escapeAttr(item) + '</li>').join('') + '</ul>';
      }
      return Object.keys(data).map((key) => {
        const val = data[key];
        const title = '<h3>' + escapeAttr(key) + '</h3>';
        if (Array.isArray(val)) {
          return title + '<ul>' + val.map((v) => '<li>' + escapeAttr(v) + '</li>').join('') + '</ul>';
        }
        return title + '<p>' + escapeAttr(val) + '</p>';
      }).join('');
    } catch (err) {
      return text;
    }
  }

  function sanitizeHtml(raw) {
    const input = jsonToHtml(raw);
    if (!input) return '';
    if (!/<[a-z][\s\S]*>/i.test(input)) {
      return escapeAttr(input).replace(/\n/g, '<br>');
    }
    const template = document.createElement('template');
    template.innerHTML = input;
    template.content.querySelectorAll('script, style, object, embed').forEach((el) => el.remove());
    template.content.querySelectorAll('*').forEach((el) => {
      Array.from(el.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        }
      });
    });
    return template.innerHTML;
  }

  function buildUrlEmbedHtml(url, label) {
    const cleanUrl = String(url || '').trim();
    if (!cleanUrl) return '';
    const ytId = extractYoutubeId(cleanUrl);
    if (ytId) {
      return '<div class="yt-embed-wrap"><iframe src="https://www.youtube.com/embed/' + ytId + '" allowfullscreen></iframe></div><p></p>';
    }
    const safeLabel = escapeAttr(label || 'Buka Tautan Materi');
    return '<p><a class="rich-link-card" href="' + escapeAttr(cleanUrl) + '" target="_blank" rel="noopener noreferrer">' + safeLabel + '</a></p>';
  }

  function insertHtmlAtCursor(editorEl, html) {
    if (!editorEl) return;
    editorEl.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorEl.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const frag = range.createContextualFragment(html);
      const lastNode = frag.lastChild;
      range.insertNode(frag);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      return;
    }
    editorEl.insertAdjacentHTML('beforeend', html);
  }

  function exec(editorEl, cmd, value) {
    if (!editorEl) return;
    editorEl.focus();
    document.execCommand(cmd, false, value || null);
  }

  function stripToExcerpt(raw, maxLen) {
    const tmp = document.createElement('div');
    tmp.innerHTML = sanitizeHtml(raw);
    const text = (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    return text.length > (maxLen || 140) ? text.slice(0, maxLen || 140) + '...' : text;
  }

  window.SabilajarEditor = {
    extractYoutubeId,
    compressImage,
    sanitizeHtml,
    buildUrlEmbedHtml,
    insertHtmlAtCursor,
    exec,
    stripToExcerpt
  };
})();
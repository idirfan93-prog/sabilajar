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

  const UNICODE_FRACTIONS = {
    '½': ['1', '2'], '⅓': ['1', '3'], '⅔': ['2', '3'],
    '¼': ['1', '4'], '¾': ['3', '4'], '⅕': ['1', '5'],
    '⅖': ['2', '5'], '⅗': ['3', '5'], '⅘': ['4', '5'],
    '⅙': ['1', '6'], '⅚': ['5', '6'], '⅛': ['1', '8'],
    '⅜': ['3', '8'], '⅝': ['5', '8'], '⅞': ['7', '8']
  };

  const SUPER_DIGITS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  const SUB_DIGITS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

  function makeFracHtml(num, den) {
    return '<span class="math-frac"><span class="num">' + num + '</span><span class="den">' + den + '</span></span>';
  }

  function formatFractionsInText(escapedText) {
    let out = String(escapedText || '');
    out = out.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)⁄([₀₁₂₃₄₅₆₇₈₉]+)/g, (_, n, d) => {
      const num = Array.from(n).map((c) => SUPER_DIGITS[c] || c).join('');
      const den = Array.from(d).map((c) => SUB_DIGITS[c] || c).join('');
      return makeFracHtml(num, den);
    });
    out = out.replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, (ch) => {
      const pair = UNICODE_FRACTIONS[ch];
      return pair ? makeFracHtml(pair[0], pair[1]) : ch;
    });
    out = out.replace(/(^|[^\w/])(\d{1,3}|□|\?)\/(\d{1,3}|□|\?)(?=$|[^\w/])/g, (_, prefix, num, den) => {
      return prefix + makeFracHtml(num, den);
    });
    return out;
  }

  function formatMath(raw) {
    if (raw === null || raw === undefined || raw === '') return '';
    return formatFractionsInText(escapeAttr(String(raw))).replace(/\n/g, '<br>');
  }

  function applyFractionsToContainer(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let current;
    while ((current = walker.nextNode())) {
      const parent = current.parentElement;
      if (!parent) continue;
      if (parent.closest('a, code, pre, script, style, .math-frac')) continue;
      if (/[\/⁄½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/.test(current.nodeValue)) {
        nodes.push(current);
      }
    }
    nodes.forEach((node) => {
      const formatted = formatFractionsInText(escapeAttr(node.nodeValue));
      if (formatted.indexOf('math-frac') === -1) return;
      const span = document.createElement('span');
      span.innerHTML = formatted;
      node.replaceWith(...span.childNodes);
    });
  }

  function sanitizeHtml(raw) {
    const input = jsonToHtml(raw);
    if (!input) return '';
    if (!/<[a-z][\s\S]*>/i.test(input)) {
      return formatMath(input);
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
    applyFractionsToContainer(template.content);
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

  const savedRanges = new WeakMap();
  let selectedImg = null;
  let selectedEditor = null;
  let imgToolbar = null;

  function saveEditorRange(editorEl) {
    if (!editorEl) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (editorEl.contains(range.commonAncestorContainer)) {
      savedRanges.set(editorEl, range.cloneRange());
    }
  }

  function notifyEditorInput(editorEl) {
    if (!editorEl) return;
    editorEl.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function insertHtmlAtCursor(editorEl, html) {
    if (!editorEl) return;
    editorEl.focus();
    const sel = window.getSelection();
    let range = null;
    if (savedRanges.has(editorEl)) {
      range = savedRanges.get(editorEl).cloneRange();
    } else if (sel && sel.rangeCount > 0 && editorEl.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      range = sel.getRangeAt(0);
    }
    if (range && editorEl.contains(range.commonAncestorContainer)) {
      range.deleteContents();
      const frag = range.createContextualFragment(html);
      const lastNode = frag.lastChild;
      range.insertNode(frag);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
        savedRanges.set(editorEl, range.cloneRange());
      }
      notifyEditorInput(editorEl);
      return;
    }
    editorEl.insertAdjacentHTML('beforeend', html);
    notifyEditorInput(editorEl);
  }

  function hideImageToolbar() {
    if (selectedImg) {
      selectedImg.classList.remove('is-editor-selected');
      selectedImg = null;
    }
    selectedEditor = null;
    if (imgToolbar) {
      imgToolbar.remove();
      imgToolbar = null;
    }
  }

  function getImageBlock(imgEl, editorEl) {
    let node = imgEl;
    while (node && node.parentElement && node.parentElement !== editorEl) {
      node = node.parentElement;
    }
    return node;
  }

  function positionImageToolbar() {
    if (!imgToolbar || !selectedImg) return;
    const rect = selectedImg.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      hideImageToolbar();
      return;
    }
    const barRect = imgToolbar.getBoundingClientRect();
    let top = rect.top - barRect.height - 8;
    if (top < 8) {
      top = Math.min(window.innerHeight - barRect.height - 8, rect.top + 8);
    }
    let left = rect.left + (rect.width - barRect.width) / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - barRect.width - 8));
    imgToolbar.style.top = top + 'px';
    imgToolbar.style.left = left + 'px';
  }

  function moveSelectedImage(direction) {
    if (!selectedImg || !selectedEditor) return;
    const block = getImageBlock(selectedImg, selectedEditor);
    if (!block || block.parentElement !== selectedEditor) return;
    if (direction === 'up' && block.previousElementSibling) {
      selectedEditor.insertBefore(block, block.previousElementSibling);
      notifyEditorInput(selectedEditor);
    } else if (direction === 'down' && block.nextElementSibling) {
      selectedEditor.insertBefore(block.nextElementSibling, block);
      notifyEditorInput(selectedEditor);
    }
    selectedImg.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    setTimeout(positionImageToolbar, 120);
  }

  function removeSelectedImage() {
    if (!selectedImg || !selectedEditor) return;
    const editorEl = selectedEditor;
    const block = getImageBlock(selectedImg, editorEl);
    if (block && block.tagName !== 'IMG' && block.textContent.trim() === '' && block.querySelectorAll('img').length === 1) {
      block.remove();
    } else {
      selectedImg.remove();
    }
    hideImageToolbar();
    notifyEditorInput(editorEl);
  }

  function replaceSelectedImage(btnEl) {
    if (!selectedImg || !selectedEditor) return;
    const targetImg = selectedImg;
    const targetEditor = selectedEditor;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';

    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      if (!window.SabilajarApi || typeof window.SabilajarApi.call !== 'function') {
        alert('Koneksi API unggah gambar belum tersedia.');
        return;
      }

      const originalLabel = btnEl ? btnEl.textContent : '⇄ Ganti Gambar';
      if (btnEl) {
        btnEl.disabled = true;
        btnEl.textContent = 'Mengunggah...';
      }

      try {
        const compressed = await compressImage(file, 1000, 0.8);
        const res = await window.SabilajarApi.call('kuis.uploadImage', {
          base64: compressed.base64,
          mimeType: compressed.mimeType,
          fileName: compressed.fileName
        });

        if (!res || !res.success || !res.data || !res.data.url) {
          throw new Error((res && res.message) || 'Gagal mengunggah gambar baru.');
        }

        targetImg.setAttribute('src', res.data.url);
        notifyEditorInput(targetEditor);
        targetImg.addEventListener('load', () => {
          positionImageToolbar();
        }, { once: true });
        setTimeout(positionImageToolbar, 150);
      } catch (err) {
        alert(err.message || 'Gagal mengganti gambar.');
      } finally {
        if (btnEl && document.body.contains(btnEl)) {
          btnEl.disabled = false;
          btnEl.textContent = originalLabel;
        }
      }
    });

    input.click();
  }

  function showImageToolbar(imgEl, editorEl) {
    hideImageToolbar();
    selectedImg = imgEl;
    selectedEditor = editorEl;
    imgEl.classList.add('is-editor-selected');

    imgToolbar = document.createElement('div');
    imgToolbar.className = 'editor-img-toolbar';
    imgToolbar.innerHTML =
      '<button type="button" class="editor-img-toolbar-btn" data-img-act="up" title="Geser gambar ke atas">↑ Naik</button>' +
      '<button type="button" class="editor-img-toolbar-btn" data-img-act="down" title="Geser gambar ke bawah">↓ Turun</button>' +
      '<button type="button" class="editor-img-toolbar-btn" data-img-act="replace" title="Ganti gambar di posisi ini">⇄ Ganti Gambar</button>' +
      '<button type="button" class="editor-img-toolbar-btn is-danger" data-img-act="delete" title="Hapus gambar">Hapus</button>';

    imgToolbar.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const btn = e.target.closest('[data-img-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-img-act');
      if (act === 'up') moveSelectedImage('up');
      if (act === 'down') moveSelectedImage('down');
      if (act === 'replace') replaceSelectedImage(btn);
      if (act === 'delete') removeSelectedImage();
    });

    document.body.appendChild(imgToolbar);
    positionImageToolbar();
  }

  document.addEventListener('selectionchange', () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const container = sel.getRangeAt(0).commonAncestorContainer;
    const el = container.nodeType === 1 ? container : container.parentElement;
    const editorEl = el ? el.closest('.rich-compose-area') : null;
    if (editorEl) {
      saveEditorRange(editorEl);
    }
  });

  document.addEventListener('click', (e) => {
    if (imgToolbar && imgToolbar.contains(e.target)) return;
    const imgEl = e.target.closest ? e.target.closest('.rich-compose-area img') : null;
    if (imgEl) {
      const editorEl = imgEl.closest('.rich-compose-area');
      showImageToolbar(imgEl, editorEl);
      return;
    }
    if (imgToolbar) {
      hideImageToolbar();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!selectedImg || !selectedEditor) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeSelectedImage();
    } else if (e.key === 'Escape') {
      hideImageToolbar();
    }
  });

  window.addEventListener('scroll', positionImageToolbar, true);
  window.addEventListener('resize', positionImageToolbar);

  function exec(editorEl, cmd, value) {
    if (!editorEl) return;
    editorEl.focus();
    document.execCommand(cmd, false, value || null);
  }

  function stripToExcerpt(raw, maxLen) {
    const tmp = document.createElement('div');
    tmp.innerHTML = sanitizeHtml(raw).replace(/<\/(h[1-6]|p|li|blockquote|div|tr)>/gi, '</$1> ');
    const text = (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    return text.length > (maxLen || 140) ? text.slice(0, maxLen || 140) + '...' : text;
  }

  window.SabilajarEditor = {
    extractYoutubeId,
    compressImage,
    sanitizeHtml,
    formatMath,
    buildUrlEmbedHtml,
    insertHtmlAtCursor,
    exec,
    stripToExcerpt
  };
})();
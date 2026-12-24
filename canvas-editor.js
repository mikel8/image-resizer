(() => {
  const $ = (id) => document.getElementById(id);
  const editor = $('canvasEditor'), canvas = $('canvasPreview'), ctx = canvas.getContext('2d');
  const state = { w: 1200, h: 630, bg: '#f6f1e8', position: 'center', image: null, layers: [] };
  let selected = -1, dragging = false;
  const baseLayer = () => ({ text: '20 Years of Knowledge. One Reading Index.', x: 50, y: 12, size: 54, color: '#17212b', bold: true, align: 'center' });

  function wrap(text, maxWidth, font) {
    ctx.font = font; const rows = [];
    for (const paragraph of String(text).split('\n')) {
      // Latin words stay intact; CJK characters are naturally breakable.
      const tokens = /[\u3400-\u9fff]/.test(paragraph) ? [...paragraph] : paragraph.split(/(\s+)/);
      let line = '';
      for (const token of tokens) {
        const next = line + token;
        if (line && ctx.measureText(next).width > maxWidth) { rows.push(line.trim()); line = token.trimStart(); }
        else line = next;
      }
      rows.push(line.trim());
    }
    return rows.filter((r) => r.length);
  }
  function draw(showSelection = true) {
    if (!state.image) return;
    canvas.width = state.w; canvas.height = state.h; ctx.fillStyle = state.bg; ctx.fillRect(0, 0, state.w, state.h);
    // Top/bottom placement reserves a real headline band instead of letting the
    // screenshot crop into the text area. This keeps the promotional composition
    // readable while preserving the source aspect ratio.
    const reservedBand = (state.position === 'top' || state.position === 'bottom') ? state.h * .28 : 0;
    const availableHeight = Math.max(1, state.h - reservedBand);
    const scale = Math.min(state.w / state.image.width, availableHeight / state.image.height);
    const iw = state.image.width * scale, ih = state.image.height * scale;
    let x = (state.w - iw) / 2, y = (state.h - ih) / 2;
    if (state.position === 'top') y = 0; if (state.position === 'bottom') y = state.h - ih;
    if (state.position === 'left') x = 0; if (state.position === 'right') x = state.w - iw;
    ctx.drawImage(state.image, x, y, iw, ih);
    state.layers.forEach((layer, index) => {
      const px = state.w * layer.x / 100, py = state.h * layer.y / 100;
      const font = `${layer.bold ? 700 : 400} ${layer.size}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif`;
      const rows = wrap(layer.text, state.w * .86, font), line = layer.size * 1.18;
      ctx.font = font; ctx.fillStyle = layer.color; ctx.textAlign = layer.align; ctx.textBaseline = 'middle';
      rows.forEach((row, i) => ctx.fillText(row, px, py + (i - (rows.length - 1) / 2) * line));
      if (showSelection && index === selected) { ctx.strokeStyle = '#2d74da'; ctx.lineWidth = 3; ctx.strokeRect(Math.max(8, px - state.w * .43), py - rows.length * line / 2 - 12, state.w * .86, rows.length * line + 24); }
    });
  }
  function renderLayers() {
    const host = $('textLayers'); host.replaceChildren();
    state.layers.forEach((layer, i) => { const row = document.createElement('div'); row.className = `canvas-layer${i === selected ? ' active' : ''}`; row.innerHTML = `<button class="layer-select">${i + 1}. ${layer.text || 'Untitled'}</button><button class="layer-delete" aria-label="Remove text">×</button>`; row.querySelector('.layer-select').onclick = () => { selected = i; renderLayers(); draw(); }; row.querySelector('.layer-delete').onclick = () => { state.layers.splice(i, 1); selected = Math.min(selected, state.layers.length - 1); renderLayers(); draw(); }; host.append(row); });
    if (selected >= 0) { const l = state.layers[selected]; const controls = document.createElement('div'); controls.className = 'layer-controls'; controls.innerHTML = `<textarea rows="2" placeholder="Text">${l.text}</textarea><label>Size <input type="number" min="10" max="300" value="${l.size}"></label><label>Color <input type="color" value="${l.color}"></label><label><input type="checkbox" ${l.bold ? 'checked' : ''}> Bold</label><label>Align <select><option ${l.align==='left'?'selected':''}>left</option><option ${l.align==='center'?'selected':''}>center</option><option ${l.align==='right'?'selected':''}>right</option></select></label>`; const [ta,size,color,bold,align] = [controls.querySelector('textarea'), controls.querySelector('input[type=number]'), controls.querySelector('input[type=color]'), controls.querySelector('input[type=checkbox]'), controls.querySelector('select')]; const sync = () => { Object.assign(l, { text: ta.value, size: Number(size.value) || 10, color: color.value, bold: bold.checked, align: align.value }); renderLayers(); draw(); }; [ta,size,color,bold,align].forEach((el) => el.addEventListener('input', sync)); host.append(controls); }
  }
  async function open() { const file = window.__imageResizerGetOriginalFile?.(); if (!file) return alert('Please select an image first.'); const url = URL.createObjectURL(file); state.image = await new Promise((resolve, reject) => { const img = new Image(); img.onload = () => { URL.revokeObjectURL(url); resolve(img); }; img.onerror = reject; img.src = url; }); state.layers = [baseLayer()]; selected = 0; $('canvasWidth').value = state.w; $('canvasHeight').value = state.h; editor.classList.remove('hidden'); renderLayers(); draw(); }
  function exportImage(type) { draw(false); canvas.toBlob((blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `blogatlas-promo-${state.w}x${state.h}.${type === 'image/png' ? 'png' : 'jpg'}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }, type, .92); }
  $('canvasEditorButton').onclick = open; $('canvasClose').onclick = () => editor.classList.add('hidden'); $('addTextLayer').onclick = () => { state.layers.push({ text: 'New text', x: 50, y: 50, size: 40, color: '#17212b', bold: false, align: 'center' }); selected = state.layers.length - 1; renderLayers(); draw(); }; $('canvasExportPng').onclick = () => exportImage('image/png'); $('canvasExportJpeg').onclick = () => exportImage('image/jpeg');
  $('canvasPreset').onchange = () => { if ($('canvasPreset').value !== 'custom') { [state.w, state.h] = $('canvasPreset').value.split('x').map(Number); $('canvasWidth').value = state.w; $('canvasHeight').value = state.h; draw(); } };
  ['canvasWidth','canvasHeight'].forEach((id) => $(id).oninput = () => { state[id === 'canvasWidth' ? 'w' : 'h'] = Math.max(1, Number($(id).value) || 1); $('canvasPreset').value = 'custom'; draw(); }); $('canvasBackground').oninput = (e) => { state.bg = e.target.value; draw(); }; $('imagePosition').onchange = (e) => { state.position = e.target.value; draw(); }; document.querySelectorAll('[data-dir]').forEach((b) => b.onclick = () => { state.position = b.dataset.dir; $('imagePosition').value = b.dataset.dir; draw(); });
  canvas.onpointerdown = (e) => { if (selected < 0) return; dragging = true; canvas.setPointerCapture(e.pointerId); move(e); }; canvas.onpointermove = (e) => dragging && move(e); canvas.onpointerup = () => { dragging = false; }; function move(e) { const r = canvas.getBoundingClientRect(), l = state.layers[selected]; l.x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)); l.y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)); draw(); }
})();

/* Cotizador Gamers Colony
 * App 100 % estática: todo ocurre en el navegador, nada se envía a ningún servidor.
 */
(function () {
  'use strict';

  // ===== Configuración editable =====
  const CONFIG = {
    empresa: 'Gamers Colony',
    eslogan: 'Tecnología · Gaming · Soporte',
    sitioWeb: 'gamerscolonyco.com',
    // Datos de contacto opcionales que aparecen en el pie del PDF (deja '' para ocultarlos)
    telefono: '',
    correo: '',
    prefijoCotizacion: 'GC'
  };

  const LOCALES = { COP: 'es-CO', USD: 'en-US', MXN: 'es-MX', PEN: 'es-PE', EUR: 'es-ES' };
  const COLORS = {
    dark: [10, 13, 26],
    text: [28, 32, 52],
    muted: [110, 116, 140],
    line: [225, 228, 240],
    soft: [245, 246, 252],
    purple: [165, 13, 255],
    blue: [90, 92, 255],
    cyan: [15, 224, 245]
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const form = $('#quoteForm');
  const productsEl = $('#products');
  const tpl = $('#productTpl');
  const generateBtn = $('#generateBtn');
  const missingEl = $('#missing');

  /** @type {{el: HTMLElement, image: null | {dataUrl: string, w: number, h: number}}[]} */
  let products = [];

  // ===== Utilidades =====
  const pad = (n) => String(n).padStart(2, '0');
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const newQuoteNumber = () => {
    const d = new Date();
    return `${CONFIG.prefijoCotizacion}-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  };
  const currency = () => $('#moneda').value;
  const decimals = () => (currency() === 'COP' ? 0 : 2);

  function money(value) {
    const cur = currency();
    return new Intl.NumberFormat(LOCALES[cur], {
      style: 'currency', currency: cur,
      minimumFractionDigits: decimals(), maximumFractionDigits: decimals()
    }).format(value || 0).replace(/[  ]/g, ' ');
  }

  // Acepta "4.599.900", "4,599,900.50", "4599900", "$ 1.250,99"...
  function parsePrice(raw) {
    if (raw == null) return NaN;
    let s = String(raw).replace(/[^\d.,]/g, '');
    if (!s) return NaN;
    const lastSep = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
    if (lastSep !== -1 && /^\d{1,2}$/.test(s.slice(lastSep + 1))) {
      s = s.slice(0, lastSep).replace(/[.,]/g, '') + '.' + s.slice(lastSep + 1);
    } else {
      s = s.replace(/[.,]/g, '');
    }
    const n = parseFloat(s);
    return Number.isFinite(n) ? n : NaN;
  }

  function formatPriceInput(input) {
    const n = parsePrice(input.value);
    if (Number.isFinite(n) && n > 0) {
      input.value = new Intl.NumberFormat(LOCALES[currency()], {
        minimumFractionDigits: decimals(), maximumFractionDigits: decimals()
      }).format(n);
    }
  }

  function parseISODate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const longDate = (date) => new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);

  // Redimensiona y convierte la imagen a JPEG con fondo blanco (PDF más liviano)
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('El archivo no es una imagen.'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Formato de imagen no soportado.'));
        img.onload = () => {
          const MAX = 900;
          const scale = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.88), w, h });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ===== Productos =====
  function addProduct() {
    const node = tpl.content.firstElementChild.cloneNode(true);
    const item = { el: node, image: null };
    products.push(item);
    productsEl.appendChild(node);

    const dz = $('.dropzone', node);
    const fileInput = $('.img-input', node);
    const preview = $('.preview', node);

    async function setFile(file) {
      try {
        item.image = await loadImage(file);
        preview.src = item.image.dataUrl;
        preview.hidden = false;
        dz.classList.add('has-img');
        dz.classList.remove('invalid');
      } catch (err) {
        alert(err.message);
      }
      refresh();
    }

    fileInput.addEventListener('change', () => fileInput.files[0] && setFile(fileInput.files[0]));
    dz.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });
    ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('drag'); }));
    ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('drag'); }));
    dz.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f) setFile(f); });

    $('.remove', node).addEventListener('click', () => {
      products = products.filter((p) => p !== item);
      node.remove();
      refresh();
    });

    const priceInput = $('.p-precio', node);
    priceInput.addEventListener('blur', () => formatPriceInput(priceInput));

    refresh();
    return item;
  }

  function readProduct(p) {
    const el = p.el;
    const cantidad = parseInt($('.p-cant', el).value, 10);
    const precio = parsePrice($('.p-precio', el).value);
    return {
      codigo: $('.p-codigo', el).value.trim(),
      nombre: $('.p-nombre', el).value.trim(),
      descripcion: $('.p-desc', el).value.trim(),
      cantidad,
      precio,
      total: Number.isFinite(precio) && cantidad > 0 ? precio * cantidad : 0,
      image: p.image
    };
  }

  // Venta de equipo/servicio completo: un solo valor total en vez de precio por producto
  const isBundle = () => $('#ventaCompleta').checked;
  const bundleValue = () => parsePrice($('#valorTotal').value);

  function syncBundleUI() {
    const on = isBundle();
    productsEl.classList.toggle('bundle', on);
    $('.bundle-field').hidden = !on;
  }

  function computeTotals(items) {
    const pct = Math.max(0, parseFloat($('#ivaPct').value) || 0) / 100;
    const incluido = $('#ivaIncluido').checked;
    const bv = bundleValue();
    const suma = isBundle()
      ? (Number.isFinite(bv) ? bv : 0)
      : items.reduce((acc, it) => acc + it.total, 0);
    let subtotal, iva, total;
    if (incluido) {
      total = suma; subtotal = pct ? suma / (1 + pct) : suma; iva = total - subtotal;
    } else {
      subtotal = suma; iva = suma * pct; total = subtotal + iva;
    }
    return { pct, incluido, subtotal, iva, total };
  }

  // ===== Validación y totales en vivo =====
  function validate() {
    const missing = [];
    if (!$('#fecha').value) missing.push('fecha');
    if (!$('#cliente').value.trim()) missing.push('nombre del cliente');
    if (!$('#asesor').value.trim()) missing.push('nombre del asesor');
    if (!products.length) missing.push('al menos un producto');
    const bundle = isBundle();
    if (bundle && !(bundleValue() > 0)) missing.push('valor total del equipo/servicio');

    products.forEach((p, i) => {
      const d = readProduct(p);
      const faltan = [];
      if (!p.image) faltan.push('imagen');
      if (!d.codigo) faltan.push('código');
      if (!d.nombre) faltan.push('nombre');
      if (!bundle && !(d.precio > 0)) faltan.push('precio');
      if (!(d.cantidad >= 1)) faltan.push('cantidad');
      if (faltan.length) missing.push(`producto ${i + 1} (${faltan.join(', ')})`);
    });
    return missing;
  }

  function refresh() {
    syncBundleUI();
    products.forEach((p, i) => {
      $('.product-num', p.el).textContent = `Producto ${i + 1}`;
      $('.remove', p.el).disabled = products.length === 1;
      $('.p-total', p.el).textContent = money(readProduct(p).total);
    });

    const t = computeTotals(products.map(readProduct));
    $('#tSubtotal').textContent = money(t.subtotal);
    $('#tIvaLabel').textContent = `IVA (${+(t.pct * 100).toFixed(2)}%)${t.incluido ? ' incluido' : ''}`;
    $('#tIva').textContent = money(t.iva);
    $('#tTotal').textContent = money(t.total);

    const missing = validate();
    generateBtn.disabled = missing.length > 0;
    if (missing.length) {
      missingEl.textContent = 'Falta completar: ' + missing.join(' · ');
      missingEl.classList.remove('ready');
    } else {
      missingEl.textContent = '✓ Todo listo para generar la cotización.';
      missingEl.classList.add('ready');
    }
  }

  // ===== PDF =====
  function drawGradientBar(doc, x, y, w, h) {
    const steps = 60;
    const stops = [COLORS.purple, COLORS.blue, COLORS.cyan];
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const seg = t < 0.55 ? 0 : 1;
      const lt = seg === 0 ? t / 0.55 : (t - 0.55) / 0.45;
      const a = stops[seg], b = stops[seg + 1];
      doc.setFillColor(...a.map((c, k) => Math.round(c + (b[k] - c) * lt)));
      doc.rect(x + (w / steps) * i, y, w / steps + 0.2, h, 'F');
    }
  }

  function fitInBox(imgW, imgH, boxW, boxH) {
    const r = Math.min(boxW / imgW, boxH / imgH);
    return { w: imgW * r, h: imgH * r };
  }

  function generatePDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const M = 14;

    const items = products.map(readProduct);
    const totals = computeTotals(items);
    const fecha = parseISODate($('#fecha').value);
    const validez = parseInt($('#validez').value, 10);
    const numero = $('#numero').value.trim();
    const cliente = $('#cliente').value.trim();
    const clienteDoc = $('#clienteDoc').value.trim();
    const clienteContacto = $('#clienteContacto').value.trim();
    const asesor = $('#asesor').value.trim();
    const notas = $('#notas').value.trim();

    // --- Encabezado ---
    const headerH = 34;
    doc.setFillColor(...COLORS.dark);
    doc.rect(0, 0, W, headerH, 'F');
    drawGradientBar(doc, 0, headerH, W, 1.6);

    const logo = window.GC_LOGOS;
    const logoW = 78;
    const logoH = logoW * logo.horizontalSize[1] / logo.horizontalSize[0];
    doc.addImage(logo.horizontal, 'PNG', M, (headerH - logoH) / 2, logoW, logoH);

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('COTIZACIÓN', W - M, 15, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(190, 196, 230);
    if (numero) doc.text(`N.º ${numero}`, W - M, 21.5, { align: 'right' });
    doc.text(longDate(fecha), W - M, numero ? 26.5 : 21.5, { align: 'right' });

    // --- Bloque de datos ---
    let y = headerH + 9;
    const colW = (W - M * 2 - 6) / 2;
    const boxTop = y;

    function infoBox(x, title, rows) {
      let yy = boxTop + 7;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.purple);
      doc.text(title.toUpperCase(), x + 5, yy);
      yy += 6;
      rows.forEach(([label, value]) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.muted);
        doc.text(label, x + 5, yy);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...COLORS.text);
        const lines = doc.splitTextToSize(value, colW - 38);
        doc.text(lines, x + 33, yy);
        yy += 5.2 * Math.max(1, lines.length);
      });
      return yy;
    }

    const clienteRows = [['Cliente', cliente]];
    if (clienteDoc) clienteRows.push(['Documento / NIT', clienteDoc]);
    if (clienteContacto) clienteRows.push(['Contacto', clienteContacto]);

    const asesorRows = [['Asesor', asesor], ['Fecha', longDate(fecha)]];
    if (validez > 0) {
      const vence = new Date(fecha); vence.setDate(vence.getDate() + validez);
      asesorRows.push(['Válida hasta', `${longDate(vence)} (${validez} días)`]);
    }

    // Altura de los recuadros según la cantidad de líneas
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const est = (rows) => 13 + rows.reduce((acc, [, v]) => acc + 5.2 * Math.max(1, doc.splitTextToSize(v, colW - 38).length), 0);
    const boxH = Math.max(est(clienteRows), est(asesorRows)) + 1;

    doc.setFillColor(...COLORS.soft);
    doc.setDrawColor(...COLORS.line);
    doc.roundedRect(M, boxTop, colW, boxH, 2, 2, 'FD');
    doc.roundedRect(M + colW + 6, boxTop, colW, boxH, 2, 2, 'FD');
    infoBox(M, 'Datos del cliente', clienteRows);
    infoBox(M + colW + 6, 'Datos de la cotización', asesorRows);
    y = boxTop + boxH + 8;

    // --- Tabla de productos ---
    const IMG_COL = 28;
    const ROW_MIN_H = 26;
    // En venta completa no se muestran precios por producto, solo el valor total
    const bundle = isBundle();
    const nCols = bundle ? 5 : 7;
    const body = items.map((it, i) => [
      String(i + 1),
      '',
      it.codigo,
      it.descripcion ? `${it.nombre}\n${it.descripcion}` : it.nombre,
      String(it.cantidad),
      money(it.precio),
      money(it.total)
    ].slice(0, nCols));

    doc.autoTable({
      startY: y,
      margin: { left: M, right: M, top: 16, bottom: 22 },
      head: [['#', 'Imagen', 'Código', 'Producto', 'Cant.', 'Precio unit.', 'Total'].slice(0, nCols)],
      body,
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 8.8, textColor: COLORS.text, cellPadding: { top: 3, bottom: 3, left: 2.5, right: 2.5 }, valign: 'middle', overflow: 'linebreak' },
      headStyles: { fillColor: COLORS.dark, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5, valign: 'middle', minCellHeight: 9 },
      bodyStyles: { minCellHeight: ROW_MIN_H },
      alternateRowStyles: { fillColor: COLORS.soft },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center', textColor: COLORS.muted },
        1: { cellWidth: IMG_COL },
        2: { cellWidth: 28, fontStyle: 'bold' },
        3: { cellWidth: 'auto' },
        4: { cellWidth: 13, halign: 'center' },
        5: { cellWidth: 27, halign: 'right' },
        6: { cellWidth: 29, halign: 'right', fontStyle: 'bold' }
      },
      didParseCell(data) {
        if (data.section === 'head' && data.column.index >= 4) {
          data.cell.styles.halign = data.column.index === 4 ? 'center' : 'right';
        }
      },
      willDrawCell(data) {
        // El nombre y la descripción se dibujan a mano (nombre en negrita, descripción gris)
        if (data.section === 'body' && data.column.index === 3) data.cell.text = [];
      },
      didDrawCell(data) {
        if (data.section !== 'body') return;
        const it = items[data.row.index];
        const c = data.cell;
        if (data.column.index === 1 && it.image) {
          const pad = 2;
          const box = fitInBox(it.image.w, it.image.h, c.width - pad * 2, c.height - pad * 2);
          doc.addImage(it.image.dataUrl, 'JPEG',
            c.x + (c.width - box.w) / 2, c.y + (c.height - box.h) / 2, box.w, box.h,
            undefined, 'FAST');
        }
        if (data.column.index === 3) {
          const innerW = c.width - 5;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.2);
          const nameLines = doc.splitTextToSize(it.nombre, innerW);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          const descLines = it.descripcion ? doc.splitTextToSize(it.descripcion, innerW) : [];
          const lh1 = 4, lh2 = 3.5;
          const blockH = nameLines.length * lh1 + (descLines.length ? 1 + descLines.length * lh2 : 0);
          let ty = c.y + (c.height - blockH) / 2 + 3;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.2);
          doc.setTextColor(...COLORS.text);
          doc.text(nameLines, c.x + 2.5, ty, { lineHeightFactor: 1.15 });
          ty += nameLines.length * lh1 + 1;
          if (descLines.length) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(...COLORS.muted);
            doc.text(descLines, c.x + 2.5, ty, { lineHeightFactor: 1.15 });
          }
        }
      }
    });

    y = doc.lastAutoTable.finalY + 6;

    // --- Totales ---
    const totW = 82;
    const totX = W - M - totW;
    const totRows = [['Subtotal', money(totals.subtotal)]];
    if (totals.pct > 0) totRows.push([`IVA (${+(totals.pct * 100).toFixed(2)}%)`, money(totals.iva)]);
    const totH = totRows.length * 6.5 + 13;
    if (y + totH > H - 26) { doc.addPage(); y = 20; }

    let ty = y + 5;
    doc.setFontSize(9.5);
    totRows.forEach(([l, v]) => {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLORS.muted);
      doc.text(l, totX + 4, ty);
      doc.setTextColor(...COLORS.text);
      doc.text(v, W - M - 4, ty, { align: 'right' });
      ty += 6.5;
    });
    ty -= 2;
    doc.setFillColor(...COLORS.dark);
    doc.roundedRect(totX, ty, totW, 11, 2, 2, 'F');
    drawGradientBar(doc, totX, ty + 10.2, totW, 0.8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text('TOTAL', totX + 4, ty + 7.3);
    doc.setFontSize(12.5);
    doc.text(money(totals.total), W - M - 4, ty + 7.4, { align: 'right' });
    let yAfterTotals = ty + 14;

    // Leyenda de precios a la izquierda de los totales
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    const sujeto = bundle ? 'El valor total del equipo/servicio' : 'Los precios unitarios';
    const leyenda = [
      `Valores expresados en ${currency()}.`,
      ...(bundle ? ['Venta de equipo/servicio completo.'] : []),
      totals.pct > 0 ? `${sujeto} ${totals.incluido ? 'incluye' : 'no incluye'}${bundle ? '' : 'n'} IVA.` : 'No se aplica IVA.'
    ];
    doc.text(leyenda, M, y + 5, { lineHeightFactor: 1.5 });

    // --- Observaciones ---
    y = yAfterTotals + 4;
    if (notas) {
      const notasLines = doc.splitTextToSize(notas, W - M * 2 - 10);
      const nh = notasLines.length * 4.2 + 12;
      if (y + nh > H - 26) { doc.addPage(); y = 20; }
      doc.setFillColor(...COLORS.soft);
      doc.setDrawColor(...COLORS.line);
      doc.roundedRect(M, y, W - M * 2, nh, 2, 2, 'FD');
      doc.setFillColor(...COLORS.purple);
      doc.rect(M, y, 1.2, nh, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.purple);
      doc.text('OBSERVACIONES', M + 5, y + 6.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(...COLORS.text);
      doc.text(notasLines, M + 5, y + 11.5, { lineHeightFactor: 1.4 });
      y += nh + 6;
    }

    // --- Pie de página en todas las páginas ---
    const pages = doc.getNumberOfPages();
    const contacto = [CONFIG.sitioWeb, CONFIG.telefono, CONFIG.correo].filter(Boolean).join('   ·   ');
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      drawGradientBar(doc, M, H - 16, W - M * 2, 0.6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLORS.text);
      doc.text(CONFIG.empresa, M, H - 10.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.muted);
      doc.text(contacto ? `${CONFIG.eslogan}   ·   ${contacto}` : CONFIG.eslogan, M, H - 6.5);
      doc.text(`Página ${i} de ${pages}`, W - M, H - 10.5, { align: 'right' });
      doc.text(`Asesor: ${asesor}`, W - M, H - 6.5, { align: 'right' });
    }

    const safe = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
    const fileName = ['Cotizacion', numero && safe(numero), safe(cliente)].filter(Boolean).join('_') + '.pdf';
    doc.save(fileName);
    return doc;
  }

  // ===== Eventos =====
  form.addEventListener('input', refresh);
  form.addEventListener('change', (e) => {
    if (e.target.id === 'moneda') $$('.p-precio, #valorTotal').forEach(formatPriceInput);
    refresh();
  });
  form.addEventListener('focusout', (e) => {
    if (e.target.matches('input, textarea, select')) e.target.classList.add('touched');
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (validate().length) { refresh(); return; }
    generateBtn.disabled = true;
    const label = generateBtn.textContent;
    generateBtn.textContent = 'Generando…';
    setTimeout(() => {
      try { generatePDF(); }
      catch (err) { console.error(err); alert('No se pudo generar el PDF: ' + err.message); }
      finally { generateBtn.textContent = label; refresh(); }
    }, 30);
  });

  $('#valorTotal').addEventListener('blur', (e) => formatPriceInput(e.target));
  $('#ventaCompleta').addEventListener('change', (e) => {
    if (e.target.checked) setTimeout(() => $('#valorTotal').focus(), 0);
  });

  $('#addProduct').addEventListener('click', () => {
    const item = addProduct();
    $('.p-codigo', item.el).focus();
  });

  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('¿Empezar una nueva cotización? Se borrarán los datos actuales.')) return;
    init();
  });

  function init() {
    form.reset();
    $$('.touched', form).forEach((el) => el.classList.remove('touched'));
    productsEl.innerHTML = '';
    products = [];
    $('#fecha').value = todayISO();
    $('#numero').value = newQuoteNumber();
    addProduct();
  }

  // Exponer para pruebas
  window.GC_APP = { generatePDF, validate, parsePrice, addProduct, get products() { return products; } };

  init();
})();

import { withCertificatePages } from './certificateA4Pages';
import type { PaymentCertificateRecord } from './certificateUtils';

export async function exportHtmlElementToPdf(params: {
  paperElement: HTMLElement | null;
  fileName: string;
  title: string;
}): Promise<boolean> {
  const { paperElement, fileName, title } = params;
  if (typeof document === 'undefined' || !paperElement) {
    return false;
  }

  try {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas-pro'),
      import('jspdf'),
    ]);

    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    const scale = 2;
    const canvas = await html2canvas(paperElement, {
      backgroundColor: '#ffffff',
      logging: false,
      scale,
      ignoreElements: (el) => el.matches('button, .no-print'),
      onclone: (_clonedDoc, clonedPaper) => {
        clonedPaper.querySelectorAll<HTMLElement>('[data-pdf-scroll="true"]').forEach((viewport) => {
          viewport.style.overflow = 'visible';
          viewport.style.maxWidth = 'none';
          const table = viewport.querySelector('table');
          if (table) {
            table.style.minWidth = '0';
            table.style.width = '100%';
            table.querySelectorAll<HTMLElement>('th, td').forEach((cell) => {
              cell.style.minWidth = '0';
              cell.style.whiteSpace = 'normal';
              cell.style.overflowWrap = 'anywhere';
            });
          }
        });
      },
    });

    if (!canvas.width || !canvas.height) {
      return false;
    }

    const pdf = new jsPDF({ format: 'a4', unit: 'mm', compress: true });
    const margin = 12;
    const contentWidth = pdf.internal.pageSize.getWidth() - margin * 2;
    const pixelsPerMm = canvas.width / contentWidth;
    const pageHeightPx = Math.floor((pdf.internal.pageSize.getHeight() - margin * 2) * pixelsPerMm);
    const paperTop = paperElement.getBoundingClientRect().top;

    const breaks = Array.from(paperElement.querySelectorAll('tr, article, header, section'))
      .map((el) => Math.floor((el.getBoundingClientRect().bottom - paperTop) * scale))
      .filter((pos) => pos > 0 && pos < canvas.height)
      .sort((a, b) => b - a);

    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = canvas.width;
    const ctx = pageCanvas.getContext('2d');
    if (!ctx) {
      return false;
    }

    for (let start = 0; start < canvas.height; ) {
      const limit = Math.min(start + pageHeightPx, canvas.height);
      const end =
        limit === canvas.height
          ? limit
          : breaks.find((pos) => pos <= limit && pos >= start + pageHeightPx / 2) ?? limit;
      const sliceHeight = Math.max(1, end - start);
      pageCanvas.height = sliceHeight;
      ctx.clearRect(0, 0, canvas.width, sliceHeight);
      ctx.drawImage(canvas, 0, start, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
      if (start > 0) pdf.addPage();
      pdf.addImage(pageCanvas, 'PNG', margin, margin, contentWidth, sliceHeight / pixelsPerMm);
      start = end;
    }

    pdf.setProperties({ title });
    pdf.save(fileName);
    return true;
  } catch {
    return false;
  }
}

async function renderCertificatePageCanvases(paperElement: HTMLElement): Promise<HTMLCanvasElement[]> {
  const { default: html2canvas } = await import('html2canvas-pro');
  return withCertificatePages(paperElement, async (pages) => {
    const canvases: HTMLCanvasElement[] = [];
    for (const page of pages) {
      const canvas = await html2canvas(page, {
        backgroundColor: '#ffffff',
        logging: false,
        scale: 2,
        useCORS: true,
      });
      if (!canvas.width || !canvas.height) {
        throw new Error('Payment certificate could not be rendered');
      }
      canvases.push(canvas);
    }
    return canvases;
  });
}

export async function exportCertificateElementToPdf(
  cert: PaymentCertificateRecord,
  paperElement: HTMLElement | null,
  variant: 'certificate' | 'receipt' = 'certificate'
): Promise<boolean> {
  if (typeof document === 'undefined' || !paperElement) {
    return false;
  }
  const prefix = variant === 'certificate' ? 'Payment-certificate-' : 'Payment-receipt-';
  const safeId = (variant === 'certificate' ? cert.certificateId : cert.challanNumber || cert.transactionRef)
    .replace(/[^a-zA-Z0-9-]/g, '')
    .slice(0, 80);
  const title = `Sohojkor ${variant === 'certificate' ? 'Payment Certificate' : 'Sample Challan Receipt'} ${safeId}`;
  const fileName = `${prefix}${safeId}.pdf`;

  try {
    const [{ jsPDF }, canvases] = await Promise.all([
      import('jspdf'),
      renderCertificatePageCanvases(paperElement),
    ]);
    const pdf = new jsPDF({ format: 'a4', unit: 'mm', compress: true });
    for (const [index, canvas] of canvases.entries()) {
      if (index > 0) pdf.addPage();
      pdf.addImage(canvas, 'PNG', 12, 12, 186, (186 * canvas.height) / canvas.width);
    }
    pdf.setProperties({ title });
    pdf.save(fileName);
    return true;
  } catch {
    return exportHtmlElementToPdf({ paperElement, fileName, title });
  }
}

/** Print the exact same rendered A4 pages as Download PDF without modal/app chrome. */
export async function printCertificateElement(
  cert: PaymentCertificateRecord,
  paperElement: HTMLElement | null
): Promise<boolean> {
  if (typeof document === 'undefined' || !paperElement) {
    return false;
  }
  const frame = document.createElement('iframe');
  frame.title = `Payment certificate print ${cert.certificateId}`;
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;left:0;top:0';
  try {
    const canvases = await renderCertificatePageCanvases(paperElement);
    const images = canvases.map((canvas) => `<img alt="" src="${canvas.toDataURL('image/png')}">`).join('');
    frame.srcdoc =
      '<!doctype html><html><head><meta charset="utf-8"><title>Sohojkor Payment Certificate</title>' +
      '<style>@page{size:A4 portrait;margin:12mm}body{margin:0}img{display:block;width:186mm;height:auto;break-after:page;break-inside:avoid}img:last-child{break-after:auto}</style>' +
      `</head><body>${images}</body></html>`;
    await new Promise<void>((resolve, reject) => {
      frame.onload = () => resolve();
      frame.onerror = () => reject(new Error('Print preview unavailable'));
      document.body.append(frame);
    });
    const target = frame.contentWindow;
    if (!target || !frame.contentDocument) {
      throw new Error('Print preview unavailable');
    }
    await Promise.all(
      Array.from(frame.contentDocument.images).map((img) =>
        typeof img.decode === 'function' ? img.decode().catch(() => undefined) : Promise.resolve()
      )
    );
    target.addEventListener('afterprint', () => frame.remove(), { once: true });
    target.focus();
    target.print();
    return true;
  } catch {
    frame.remove();
    return false;
  }
}

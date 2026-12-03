/**
 * Prints an HTML document container in an isolated A4 portrait iframe without modal or page chrome.
 */
export function printHtmlElementDocument(params: {
  paperElement: HTMLElement | null;
  title: string;
  lang?: string;
  frameId?: string;
}): boolean {
  const { paperElement, title, lang = 'en', frameId = 'sohojkor-isolated-print-frame' } = params;
  if (typeof document === 'undefined' || !paperElement) {
    return false;
  }
  try {
    document.getElementById(frameId)?.remove();
    const frame = document.createElement('iframe');
    frame.id = frameId;
    frame.title = title;
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;left:0;top:0';
    frame.onload = async () => {
      try {
        const target = frame.contentWindow;
        if (!target || !frame.contentDocument) throw new Error('Print document unavailable');
        await Promise.all(
          Array.from(frame.contentDocument.images).map((img) =>
            typeof img.decode === 'function' ? img.decode().catch(() => undefined) : Promise.resolve()
          )
        );
        target.addEventListener('afterprint', () => frame.remove(), { once: true });
        target.focus();
        target.print();
      } catch {
        frame.remove();
      }
    };
    const safeTitle = title.replace(/[<>&"]/g, '');
    frame.srcdoc =
      `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${safeTitle}</title>` +
      '<style>@page{size:A4 portrait;margin:12mm}body{font:14px/1.45 "Poppins","Noto Sans Bengali",sans-serif;color:#172033;margin:0}table{width:100%;border-collapse:collapse}th,td{padding:7px;border-bottom:1px solid #d4dce2;text-align:left}td:last-child,th:last-child{text-align:right}dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0}dt{color:#526880;font-size:14px}dd{margin:2px 0 0;font-weight:600}</style>' +
      `</head><body>${paperElement.outerHTML}</body></html>`;
    document.body.appendChild(frame);
    return true;
  } catch {
    return false;
  }
}

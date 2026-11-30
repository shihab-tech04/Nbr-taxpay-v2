// 186 x 273 mm printable area within portrait A4 (210 x 297 mm) with 12 mm margins.
const A4_CONTENT_WIDTH_PX = 703;
const A4_CONTENT_HEIGHT_PX = 1031;

function decodeImages(root: ParentNode): Promise<void[]> {
  const images = Array.from(root.querySelectorAll('img')).filter((img) => img.complete || img.src);
  return Promise.all(
    images.map((img) =>
      typeof img.decode === 'function' ? img.decode().catch(() => undefined) : Promise.resolve()
    )
  );
}

function measureCloneHeight(clone: HTMLElement): number {
  return Math.max(Math.ceil(clone.getBoundingClientRect().height), clone.scrollHeight);
}

function compactA4Clone(clone: HTMLElement): void {
  Object.assign(clone.style, {
    width: `${A4_CONTENT_WIDTH_PX}px`,
    maxWidth: `${A4_CONTENT_WIDTH_PX}px`,
    minWidth: `${A4_CONTENT_WIDTH_PX}px`,
    boxSizing: 'border-box',
    margin: '0',
    padding: '14px 16px',
    height: 'auto',
    overflow: 'visible',
    fontSize: '12px',
    lineHeight: '1.35',
  });

  clone.querySelectorAll<HTMLElement>(':scope > *').forEach((child, idx) => {
    child.style.marginTop = idx === 0 ? '0' : '8px';
    child.style.marginBottom = '0';
  });

  const header = clone.querySelector<HTMLElement>('[data-testid="universal-certificate-header"]');
  if (header) {
    header.style.paddingBottom = '8px';
    header.querySelectorAll<HTMLElement>('img').forEach((img) => {
      img.style.maxHeight = '40px';
    });
    const heading = header.querySelector<HTMLElement>('h3');
    if (heading) heading.style.fontSize = '18px';
  }

  clone.querySelectorAll<HTMLElement>('section, footer').forEach((block) => {
    if (block.tagName === 'SECTION') {
      block.style.padding = block.querySelector('table') ? '0' : '8px 10px';
      block.style.gap = '6px 10px';
    } else {
      block.style.paddingTop = '8px';
      block.style.fontSize = '11.5px';
      block.style.lineHeight = '1.35';
    }
  });
}

/**
 * Paginate CertificatePaper DOM into portrait A4 pages with repeated headers,
 * repeated table headings, final-page tfoot, and atomic row movement.
 */
export async function withCertificatePages<T>(
  paper: HTMLElement,
  consume: (pages: HTMLElement[]) => Promise<T>
): Promise<T> {
  if (document.fonts?.ready) await document.fonts.ready;
  const sourceTable = paper.querySelector<HTMLTableElement>('[data-testid="payment-certificate-allocation-table"]');
  const sourceRows = sourceTable?.tBodies[0] ? Array.from(sourceTable.tBodies[0].rows) : [];
  if (!sourceRows.length) throw new Error('Payment certificate has no allocations');

  const lang = paper.lang === 'bn' ? 'bn' : 'en';
  const host = document.createElement('div');
  host.className = 'universal-certificate-capture';
  host.lang = lang;
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  Object.assign(host.style, {
    position: 'absolute', left: '0', top: '0', width: `${A4_CONTENT_WIDTH_PX}px`,
    zIndex: '-2147483647', pointerEvents: 'none', backgroundColor: '#ffffff',
  });
  document.body.append(host);
  const pages: HTMLElement[] = [];

  try {
    const createPage = async (first: boolean) => {
      const clone = paper.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('.no-print, [data-testid="payment-certificate-mobile-lines"]').forEach((n) => n.remove());
      const tableWrap = clone.querySelector<HTMLElement>('[data-testid="payment-certificate-allocation-table-wrap"]');
      if (tableWrap) {
        tableWrap.classList.remove('hidden');
        Object.assign(tableWrap.style, { display: 'block', overflow: 'visible', maxWidth: 'none' });
      }
      if (!first) clone.querySelectorAll('[data-certificate-continuation-hide="true"]').forEach((n) => n.remove());
      compactA4Clone(clone);

      const table = clone.querySelector<HTMLTableElement>('[data-testid="payment-certificate-allocation-table"]');
      if (table) {
        Object.assign(table.style, { minWidth: '0', width: '100%', fontSize: '12px' });
        table.querySelectorAll<HTMLElement>('th, td').forEach((cell) => {
          Object.assign(cell.style, { minWidth: '0', padding: '5px 8px', lineHeight: '1.35', whiteSpace: 'normal', overflowWrap: 'anywhere' });
        });
      }
      const body = table?.querySelector<HTMLTableSectionElement>('tbody');
      if (!body) throw new Error('Payment certificate allocation table is not ready');
      body.replaceChildren();

      const pageCounter = document.createElement('p');
      pageCounter.className = 'payment-certificate-document__page-number text-right text-sm font-mono text-slate-600 pt-1.5 m-0';
      pageCounter.style.fontSize = '12px';
      pageCounter.textContent = lang === 'bn' ? 'পৃষ্ঠা ০০ / ০০' : 'Page 00 / 00';
      clone.append(pageCounter);
      host.append(clone);
      await decodeImages(clone);
      pages.push(clone);
      return { clone, body, first };
    };

    let current = await createPage(true);
    for (const row of sourceRows) {
      const copy = row.cloneNode(true) as HTMLTableRowElement;
      current.body.append(copy);
      if (measureCloneHeight(current.clone) > A4_CONTENT_HEIGHT_PX) {
        if (current.body.rows.length > 1) {
          copy.remove();
          current.clone.querySelector('table tfoot')?.remove();
          current = await createPage(false);
          current.body.append(copy);
          if (measureCloneHeight(current.clone) > A4_CONTENT_HEIGHT_PX) {
            throw new Error('Payment certificate allocation row exceeds printable A4 height');
          }
        } else if (current.first) {
          copy.remove();
          current.clone.querySelector('table')?.closest('section')?.remove();
          if (measureCloneHeight(current.clone) > A4_CONTENT_HEIGHT_PX) {
            throw new Error('Payment certificate header and metadata exceed printable A4 height');
          }
          current = await createPage(false);
          current.body.append(copy);
          if (measureCloneHeight(current.clone) > A4_CONTENT_HEIGHT_PX) {
            throw new Error('Payment certificate allocation row exceeds printable A4 height');
          }
        } else {
          throw new Error('Payment certificate allocation row exceeds printable A4 height');
        }
      }
    }

    const fmt = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { useGrouping: false });
    pages.forEach((element, index) => {
      const counter = element.querySelector<HTMLElement>('.payment-certificate-document__page-number');
      if (counter) {
        counter.textContent =
          (lang === 'bn' ? 'পৃষ্ঠা ' : 'Page ') + fmt.format(index + 1) + ' / ' + fmt.format(pages.length);
      }
    });

    return await consume(pages);
  } finally {
    host.remove();
  }
}

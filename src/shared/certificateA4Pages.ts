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

/**
 * Paginate the reconciled CertificatePaper DOM into portrait A4 pages.
 * Every page repeats the formal header, certificate reference, table headings,
 * and footer. Only the final page keeps the table total row (`tfoot`).
 * Allocation rows move atomically without mid-row slicing.
 */
export async function withCertificatePages<T>(
  paper: HTMLElement,
  consume: (pages: HTMLElement[]) => Promise<T>
): Promise<T> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const sourceTable = paper.querySelector<HTMLTableElement>(
    '[data-testid="payment-certificate-allocation-table"]'
  );
  const sourceBody = sourceTable?.querySelector<HTMLTableSectionElement>('tbody');
  const sourceRows = sourceBody ? Array.from(sourceBody.rows) : [];
  if (!sourceRows.length) {
    throw new Error('Payment certificate has no allocations');
  }

  const lang = paper.lang === 'bn' ? 'bn' : 'en';
  const host = document.createElement('div');
  host.className = 'universal-certificate-capture';
  host.lang = lang;
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  Object.assign(host.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    width: `${A4_CONTENT_WIDTH_PX}px`,
    zIndex: '-2147483647',
    pointerEvents: 'none',
    backgroundColor: '#ffffff',
  });
  document.body.append(host);

  const pages: HTMLElement[] = [];

  try {
    const createPage = async (first: boolean) => {
      const clone = paper.cloneNode(true) as HTMLElement;
      Object.assign(clone.style, {
        width: `${A4_CONTENT_WIDTH_PX}px`,
        maxWidth: `${A4_CONTENT_WIDTH_PX}px`,
        minWidth: `${A4_CONTENT_WIDTH_PX}px`,
        boxSizing: 'border-box',
        margin: '0',
        height: 'auto',
        overflow: 'visible',
      });

      clone
        .querySelectorAll('.no-print, [data-testid="payment-certificate-mobile-lines"]')
        .forEach((node) => node.remove());

      const tableWrap = clone.querySelector<HTMLElement>(
        '[data-testid="payment-certificate-allocation-table-wrap"]'
      );
      if (tableWrap) {
        tableWrap.classList.remove('hidden');
        tableWrap.style.display = 'block';
        tableWrap.style.overflow = 'visible';
        tableWrap.style.maxWidth = 'none';
      }

      const table = clone.querySelector<HTMLTableElement>(
        '[data-testid="payment-certificate-allocation-table"]'
      );
      if (table) {
        table.style.minWidth = '0';
        table.style.width = '100%';
        table.querySelectorAll<HTMLElement>('th, td').forEach((cell) => {
          cell.style.minWidth = '0';
          cell.style.whiteSpace = 'normal';
          cell.style.overflowWrap = 'anywhere';
        });
      }

      if (!first) {
        clone
          .querySelectorAll('[data-certificate-continuation-hide="true"]')
          .forEach((node) => node.remove());
      }

      const body = table?.querySelector<HTMLTableSectionElement>('tbody');
      if (!body) {
        throw new Error('Payment certificate allocation table is not ready');
      }
      body.replaceChildren();

      const pageCounter = document.createElement('p');
      pageCounter.className = 'payment-certificate-document__page-number text-right text-sm font-mono text-slate-600 pt-2';
      pageCounter.textContent = lang === 'bn' ? 'পৃষ্ঠা ০০ / ০০' : 'Page 00 / 00';
      clone.append(pageCounter);

      host.append(clone);
      await decodeImages(clone);
      pages.push(clone);
      return { clone, body };
    };

    let current = await createPage(true);
    for (const row of sourceRows) {
      const copy = row.cloneNode(true) as HTMLTableRowElement;
      current.body.append(copy);
      const height = current.clone.getBoundingClientRect().height;
      if (height > A4_CONTENT_HEIGHT_PX && current.body.rows.length > 1) {
        copy.remove();
        current.clone.querySelector('table tfoot')?.remove();
        current = await createPage(false);
        current.body.append(copy);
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

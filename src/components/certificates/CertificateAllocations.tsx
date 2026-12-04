import type { PaymentCertificateRecord } from '../../shared/certificateUtils';
import { classifySourceHeadReference } from '../../shared/v11SourceHeads';
import { formatTakaAmount } from '../payments/transactionDisplayUtils';

function formatCertHeadCodeLine(code: string | undefined, isBn: boolean): string {
  const cls = classifySourceHeadReference(code, 'source-section');
  if (cls.kind === 'accounting-code') {
    return `${isBn ? 'অর্থনৈতিক কোড: ' : 'Economic code: '}${cls.formatted}`;
  }
  if (cls.kind === 'source-section' || cls.kind === 'explicit-section-label' || cls.kind === 'sro' || cls.kind === 'empty') {
    return cls.formatted;
  }
  return `${isBn ? 'কোড: ' : 'Code: '}${cls.formatted}`;
}

export function CertificateAllocations({ cert, isBn, focusedTin }: { cert: PaymentCertificateRecord; isBn: boolean; focusedTin?: string }) {
  const amount = (value: number) => `৳ ${formatTakaAmount(value)}`;
  const recipient = (item: PaymentCertificateRecord['items'][number]) => {
    const passenger = cert.travelDetails?.passengers?.find(p => p.id === item.passengerId);
    if (passenger) {
      const country = passenger.nationality?.trim();
      const natLabel = passenger.passportType === 'Foreign'
        ? (country ? (isBn ? `বিদেশি (${country})` : `Foreign (${country})`) : (isBn ? 'বিদেশি' : 'Foreign'))
        : (country ? (isBn ? `বাংলাদেশি (${country})` : `Bangladeshi (${country})`) : (isBn ? 'বাংলাদেশি' : 'Bangladeshi'));
      const ageLabel = Number.isFinite(passenger.ageOnTravelDate)
        ? (isBn ? `বয়স: ${passenger.ageOnTravelDate}` : `Age: ${passenger.ageOnTravelDate}`)
        : '';
      const meta = [natLabel, ageLabel].filter(Boolean).join(' · ');
      return { name: passenger.passengerName, tin: passenger.taxpayerTin, passport: passenger.passportMasked, meta };
    }
    if (cert.travelDetails) return { name: item.taxpayerName || cert.travelDetails.passengerName || '—', tin: item.taxpayerTin, passport: cert.travelDetails.passengers?.length ? undefined : cert.travelDetails.passportMasked, meta: undefined };
    const tin = item.taxpayerTin || cert.beneficiaryTin || cert.taxpayerTin;
    const name = item.taxpayerName || (tin === cert.beneficiaryTin ? cert.beneficiaryName : tin === cert.taxpayerTin ? cert.taxpayerName : undefined);
    return { name: name || '—', tin, passport: undefined, meta: undefined };
  };
  const isTravel = Boolean(cert.travelDetails || cert.category === 'travel_tax');
  const partyColLabel = isTravel ? (isBn ? 'যাত্রী' : 'Passenger') : (isBn ? 'করদাতা / ই-টিআইএন' : 'Taxpayer / e-TIN');
  const periodColLabel = isTravel ? (isBn ? 'যাত্রার তারিখ' : 'Travel date') : (isBn ? 'করবর্ষ' : 'Assessment year');
  const passportPrefix = isBn ? 'পাসপোর্ট: ' : 'Passport: ';
  return (
    <section>
        <h3 className="mb-2 font-semibold">{isBn ? 'প্রাপক ও পেমেন্ট বরাদ্দ' : 'Recipients and payment allocations'}</h3>
        <div data-pdf-scroll="true" data-testid="payment-certificate-allocation-table-wrap" className="hidden min-[651px]:block print:block border border-slate-200 rounded-lg overflow-x-auto">
          <table data-testid="payment-certificate-allocation-table" className="w-full table-fixed border-collapse text-left break-words">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th scope="col" className="p-2 font-semibold">{partyColLabel}</th>
                <th scope="col" className="p-2 font-semibold">{isBn ? 'খাত / বিবরণ' : 'Tax head / description'}</th>
                <th scope="col" className="p-2 font-semibold">{periodColLabel}</th>
                <th scope="col" className="p-2 font-semibold text-right">{isBn ? 'বরাদ্দের পরিমাণ' : 'Allocated amount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {cert.items.map((item, idx) => {
                const r = recipient(item);
                return <tr key={idx} data-testid="payment-certificate-line-row" className={r.tin && r.tin === focusedTin ? "break-inside-avoid bg-[#eaf2ff]" : "break-inside-avoid"}>
                  <td className="p-2 align-top"><strong>{r.name}</strong>{r.tin && <span className="block font-mono break-all text-sm">{r.tin}</span>}{r.passport && <span className="block text-sm">{passportPrefix}{r.passport}</span>}{r.meta && <span data-testid="certificate-passenger-meta" className="block text-sm text-slate-700">{r.meta}</span>}</td>
                  <td className="p-2 align-top">{isBn ? item.headNameBn : item.headNameEn}<span className="block text-sm font-mono">{formatCertHeadCodeLine(item.headCode, isBn)}</span>{item.remarks && <p className="whitespace-pre-wrap break-words text-sm">{item.remarks}</p>}</td>
                  <td className="p-2 align-top">{cert.travelDetails?.travelDate || item.assessmentYear || '—'}</td>
                  <td className="p-2 align-top text-right font-mono font-semibold break-all">{amount(item.amount)}</td>
                </tr>;
              })}
            </tbody>
            <tfoot className="bg-[#eaf2ff] border-t border-slate-200 font-bold">
              <tr><th scope="row" colSpan={3} className="p-2 text-right">{isBn ? 'মোট অর্থ' : 'Total amount'}</th><td data-testid="payment-certificate-total-row" className="p-2 text-right font-mono break-all">{amount(cert.totalAmount)}</td></tr>
            </tfoot>
          </table>
        </div>
        <div data-testid="payment-certificate-mobile-lines" className="min-[651px]:hidden print:hidden rounded-lg border border-slate-200 overflow-hidden">
          {cert.items.map((item, idx) => {
            const r = recipient(item);
            return <article key={idx} data-testid="payment-certificate-line-card" className={`border-b border-slate-200 px-3 py-3 break-inside-avoid ${r.tin && r.tin === focusedTin ? "bg-[#eaf2ff]" : ""}`}>
              <strong className="block break-words">{r.name}</strong>{r.tin && <span className="block font-mono break-all text-sm">{r.tin}</span>}{r.passport && <span className="block text-sm">{passportPrefix}{r.passport}</span>}{r.meta && <span className="block text-sm text-slate-700">{r.meta}</span>}
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <div className="col-span-2"><dt className="text-slate-700">{isBn ? 'খাত / বিবরণ' : 'Tax head / description'}</dt><dd className="mt-1 break-words font-medium">{isBn ? item.headNameBn : item.headNameEn}<span className="block font-mono">{formatCertHeadCodeLine(item.headCode, isBn)}</span>{item.remarks && <p className="whitespace-pre-wrap break-words">{item.remarks}</p>}</dd></div>
                <div><dt className="text-slate-700">{periodColLabel}</dt><dd className="mt-1 font-medium">{cert.travelDetails?.travelDate || item.assessmentYear || '—'}</dd></div>
                <div className="text-right"><dt className="text-slate-700">{isBn ? 'বরাদ্দের পরিমাণ' : 'Allocated amount'}</dt><dd className="mt-1 font-bold font-mono break-all">{amount(item.amount)}</dd></div>
              </dl>
            </article>;
          })}
          <div className="flex items-center justify-between gap-3 bg-[#eaf2ff] px-3 py-3 font-bold"><span>{isBn ? 'মোট অর্থ' : 'Total amount'}</span><span className="font-mono break-all">{amount(cert.totalAmount)}</span></div>
        </div>
      </section>
  );
}

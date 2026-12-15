import { formatCertificateLineReferences } from '../../shared/certificateProvenance';
import { groupCertificateItemsByTaxpayer } from '../../shared/certificateTaxpayerGrouping';
import type { PaymentCertificateRecord } from '../../shared/certificateUtils';
import { formatTakaAmount } from '../payments/transactionDisplayUtils';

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
  const taxpayerGroups = groupCertificateItemsByTaxpayer(cert.items, { name: cert.beneficiaryName || cert.taxpayerName, tin: cert.beneficiaryTin || cert.taxpayerTin });
  const partyColLabel = isTravel ? (isBn ? 'যাত্রী' : 'Passenger') : (isBn ? 'করদাতা / ই-টিআইএন' : 'Taxpayer / e-TIN');
  const periodColLabel = isTravel ? (isBn ? 'যাত্রার তারিখ' : 'Travel date') : (isBn ? 'করবর্ষ' : 'Assessment year');
  const passportPrefix = isBn ? 'পাসপোর্ট: ' : 'Passport: ';
  const sectionHeading = isTravel
    ? (isBn ? 'যাত্রী ও পেমেন্ট বরাদ্দ' : 'Passengers and payment allocations')
    : (isBn ? 'করদাতা ও পেমেন্ট বরাদ্দ' : 'Taxpayers and payment allocations');
  const groupCount = isTravel ? (cert.travelDetails?.passengers?.length || taxpayerGroups.length) : taxpayerGroups.length;
  const metaSummary = isTravel
    ? (isBn ? `${groupCount} জন যাত্রী` : `${groupCount} ${groupCount === 1 ? 'passenger' : 'passengers'}`)
    : (isBn ? `${groupCount} জন করদাতা` : `${groupCount} ${groupCount === 1 ? 'taxpayer' : 'taxpayers'}`);
  return (
    <section>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="m-0 font-semibold">{sectionHeading}</h3>
          <span className="text-sm text-slate-600" data-testid="payment-certificate-group-summary">{metaSummary}</span>
        </div>
        <div data-pdf-scroll="true" data-testid="payment-certificate-allocation-table-wrap" className="hidden min-[651px]:block print:block border border-slate-200 rounded-lg overflow-x-auto bg-white">
          <table data-testid="payment-certificate-allocation-table" className="w-full table-fixed border-separate border-spacing-[2px] text-left break-words">
            <thead className="bg-[#f3f4f6] text-slate-600 text-sm">
              <tr>
                <th scope="col" className="p-1 rounded font-normal bg-[#f3f4f6]">{partyColLabel}</th>
                <th scope="col" className="p-1 rounded font-normal bg-[#f3f4f6]">{isBn ? 'খাত / বিবরণ' : 'Tax head / description'}</th>
                <th scope="col" className="p-1 rounded font-normal bg-[#f3f4f6]">{periodColLabel}</th>
                <th scope="col" className="p-1 rounded font-normal bg-[#f3f4f6] text-right">{isBn ? 'বরাদ্দের পরিমাণ' : 'Allocated amount'}</th>
              </tr>
            </thead>
            <tbody>
              {cert.items.map((item, idx) => {
                const r = recipient(item);
                const cellBg = r.tin && r.tin === focusedTin ? 'bg-[#eaf2ff]' : 'bg-white';
                // Prefer stable allocationId; certificate items are immutable snapshot rows so index tiebreaks legacy records without allocationId.
                const rowKey = item.allocationId || `${item.headId}-${item.taxpayerTin ?? ''}-${item.passengerId ?? ''}-${item.assessmentYear ?? ''}-${idx}`;
                return <tr key={rowKey} data-testid="payment-certificate-line-row" className="break-inside-avoid">
                  <td className={`p-1 rounded align-top font-normal ${cellBg}`}><span className="font-normal">{r.name}</span>{r.tin && <span className="block font-mono break-all text-sm text-slate-600">{r.tin}</span>}{r.passport && <span className="block text-sm text-slate-600">{passportPrefix}{r.passport}</span>}{r.meta && <span data-testid="certificate-passenger-meta" className="block text-sm text-slate-700">{r.meta}</span>}</td>
                  <td className={`p-1 rounded align-top font-normal ${cellBg}`}>
                    {isBn ? item.headNameBn : item.headNameEn}
                    {formatCertificateLineReferences(item, isBn).map((ref) => (
                      <span key={ref} className="block text-sm font-mono text-slate-600">{ref}</span>
                    ))}
                    {item.remarks && <p className="whitespace-pre-wrap break-words text-sm">{item.remarks}</p>}
                  </td>
                  <td className={`p-1 rounded align-top font-normal ${cellBg}`}>{cert.travelDetails?.travelDate || item.assessmentYear || '—'}</td>
                  <td className={`p-1 rounded align-top text-right font-mono font-normal tabular-nums break-all ${cellBg}`}>{amount(item.amount)}</td>
                </tr>;
              })}
            </tbody>
            <tfoot className="bg-[#eaf2ff] font-normal">
              <tr><th scope="row" colSpan={3} className="p-1 rounded bg-[#eaf2ff] text-right font-normal">{isBn ? 'মোট অর্থ' : 'Total amount'}</th><td data-testid="payment-certificate-total-row" className="p-1 rounded bg-[#eaf2ff] text-right font-mono font-normal tabular-nums break-all">{amount(cert.totalAmount)}</td></tr>
            </tfoot>
          </table>
        </div>
        <div data-testid="payment-certificate-mobile-lines" className="min-[651px]:hidden print:hidden rounded-lg border border-slate-200 overflow-hidden">
          {cert.items.map((item, idx) => {
            const r = recipient(item);
            const cardKey = item.allocationId || `${item.headId}-${item.taxpayerTin ?? ''}-${item.passengerId ?? ''}-${item.assessmentYear ?? ''}-${idx}`;
            return <article key={cardKey} data-testid="payment-certificate-line-card" className={`border-b border-slate-200 px-3 py-3 break-inside-avoid ${r.tin && r.tin === focusedTin ? "bg-[#eaf2ff]" : ""}`}>
              <strong className="block break-words font-normal">{r.name}</strong>{r.tin && <span className="block font-mono break-all text-sm">{r.tin}</span>}{r.passport && <span className="block text-sm">{passportPrefix}{r.passport}</span>}{r.meta && <span className="block text-sm text-slate-700">{r.meta}</span>}
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <div className="col-span-2"><dt className="text-slate-700">{isBn ? 'খাত / বিবরণ' : 'Tax head / description'}</dt><dd className="mt-1 break-words font-normal">{isBn ? item.headNameBn : item.headNameEn}{formatCertificateLineReferences(item, isBn).map((ref) => (<span key={ref} className="block font-mono">{ref}</span>))}{item.remarks && <p className="whitespace-pre-wrap break-words">{item.remarks}</p>}</dd></div>
                <div><dt className="text-slate-700">{periodColLabel}</dt><dd className="mt-1 font-normal">{cert.travelDetails?.travelDate || item.assessmentYear || '—'}</dd></div>
                <div className="text-right"><dt className="text-slate-700">{isBn ? 'বরাদ্দের পরিমাণ' : 'Allocated amount'}</dt><dd className="mt-1 font-normal font-mono break-all">{amount(item.amount)}</dd></div>
              </dl>
            </article>;
          })}
          <div className="flex items-center justify-between gap-3 bg-[#eaf2ff] px-3 py-3 font-normal"><span>{isBn ? 'মোট অর্থ' : 'Total amount'}</span><span className="font-mono break-all">{amount(cert.totalAmount)}</span></div>
        </div>
      </section>
  );
}

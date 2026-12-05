import { maskTinForDisplay } from '../../design-system/forms';
import { formatSourceHeadSection } from '../../shared/v11SourceHeads';
import type { AllTaxStep } from './allTaxFlowUtils';
import type { AllTaxHeadRow, SelectedTaxpayerEntry } from './allTaxRowLogic';
import type { PaymentLineItem } from '../../types/tax';
import type { DesktopRailMode, MobileSummaryMode, ProgressiveSummaryLine } from '../../components/payments/SharedPayTaxProgressiveModal';
import { formatTakaAmount } from '../../components/payments/transactionDisplayUtils';

export function buildAllTaxSummaryLines(
  validItems: readonly PaymentLineItem[],
  isBn: boolean
): ProgressiveSummaryLine[] {
  return validItems.map((item, idx) => ({
    id: `${item.headId}-${item.taxpayerTin ?? idx}-${item.assessmentYear}`,
    label: `${formatSourceHeadSection(item.headCode)} — ${isBn ? item.headNameBn : item.headNameEn}`,
    meta: `AY ${item.assessmentYear}${item.taxpayerTin ? ` · ${item.taxpayerName ?? ''} (${maskTinForDisplay(item.taxpayerTin)})` : ''}`,
    amountText: `৳ ${item.amount.toLocaleString()}`,
  }));
}

export function resolveAllTaxStagePresentation(params: {
  gateActive: boolean;
  step: AllTaxStep;
  isBn: boolean;
  totalAmount: number;
  completedTotalAmount?: number;
  hasValidatedTotal: boolean;
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  headRows: readonly AllTaxHeadRow[];
}): {
  desktopRailMode: DesktopRailMode;
  mobileSummaryMode: MobileSummaryMode;
  disclosureKey?: string;
  disclosureTitle: string;
  disclosureTotalText: string;
  summaryTitle: string;
  showSummaryTotal: boolean;
  stageNumber?: number;
} {
  const { gateActive, step, isBn, totalAmount, completedTotalAmount, hasValidatedTotal } = params;
  const stageNumber = !gateActive ? (step === 'taxpayer' ? 1 : step === 'heads' ? 2 : step === 'preview' ? 3 : undefined) : undefined;
  const desktopRailMode: DesktopRailMode = gateActive
    ? 'none'
    : step === 'taxpayer'
      ? 'identity'
      : step === 'heads'
        ? 'calculation'
        : 'none';
  const mobileSummaryMode: MobileSummaryMode = !gateActive && step === 'heads' ? 'disclosure' : 'none';
  const summaryTitle =
    step === 'taxpayer'
      ? (isBn ? 'নির্বাচিত করদাতা' : 'Selected Taxpayers')
      : (isBn ? 'পেমেন্টের হিসাব' : 'Payment calculation');
  const displayAmount = completedTotalAmount ?? totalAmount;
  const disclosureTotalText = hasValidatedTotal ? `৳ ${formatTakaAmount(displayAmount)}` : '—';

  return {
    desktopRailMode,
    mobileSummaryMode,
    disclosureKey: !gateActive && step === 'heads' ? 'alltax-heads' : undefined,
    disclosureTitle: isBn ? 'পেমেন্টের হিসাব' : 'Payment calculation',
    disclosureTotalText,
    summaryTitle,
    showSummaryTotal: !gateActive && step === 'heads',
    stageNumber,
  };
}

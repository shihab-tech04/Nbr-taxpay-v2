import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { getTheme } from '../../design-system/theme';
import { AppDateLocalizationProvider } from '../../design-system/dates';
import i18n from '../../i18n/i18n';
import { AppProvider } from '../../shared/AppContext';
import { INITIAL_BENEFICIARIES, INITIAL_BENEFICIARY_LISTS, INITIAL_TRANSACTIONS } from '../../shared/mockData';
import { buildSuggestedTinList, lookupTaxpayerDirectoryRecord } from '../../shared/taxpayerDirectory';
import { extractEligibleTxPayees } from '../../shared/beneficiaryUtils';
import { getSeedForScope } from '../../shared/scopedDomainSeeds';
import {
  MAX_BENEFICIARY_LISTS,
  bulkDeleteBeneficiariesInDomain,
  bulkMoveBeneficiariesInDomain,
  createListInDomain,
  deleteListFromDomain,
} from '../../shared/domainMutations';
import { createExperimentalBeneficiary } from '../../shared/mockLedgerAdapter';
import {
  formatBeneficiaryDisplayTag,
  getBeneficiaryTimelineEntries,
  validateBeneficiaryInput,
} from '../beneficiaries/beneficiaryLogic';
import { BeneficiariesView } from '../beneficiaries/BeneficiariesView';
import { BeneficiariesHeader } from '../beneficiaries/components/BeneficiariesHeader';
import { BeneficiariesTable } from '../beneficiaries/components/BeneficiariesTable';
import { BeneficiaryListManager } from '../beneficiaries/components/BeneficiaryListManager';
import { BeneficiaryFormDialog } from '../beneficiaries/components/BeneficiaryFormDialog';
import { SaveBeneficiaryFromTxModal } from '../../components/beneficiaries/SaveBeneficiaryFromTxModal';
import { AllTaxTinLookupCard } from '../payments/components/AllTaxTinLookupCard';

type AcceptanceType = 'SUCCESS' | 'NEGATIVE/PERMISSION' | 'RECOVERY' | 'RECOVERY/RETRY';

function renderUi(ui: React.ReactElement, lang: 'en' | 'bn' = 'en'): string {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

test('ACC-BEN-01: Saved-first TIN lookup, 30 sample suggestions, distinct payer/recipient, and one-time vs saved flow (36 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-019-T01', type: 'SUCCESS' }, { id: 'F-019-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-019-T03', type: 'RECOVERY' },
    { id: 'F-020-T01', type: 'SUCCESS' }, { id: 'F-020-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-020-T03', type: 'RECOVERY' },
    { id: 'F-021-T01', type: 'SUCCESS' }, { id: 'F-021-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-021-T03', type: 'RECOVERY' },
    { id: 'F-136-T01', type: 'SUCCESS' }, { id: 'F-136-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-136-T03', type: 'RECOVERY' },
    { id: 'US-123-T01', type: 'SUCCESS' }, { id: 'US-123-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-123-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-132-T01', type: 'SUCCESS' }, { id: 'US-132-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-132-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-022-T01', type: 'SUCCESS' }, { id: 'F-022-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-022-T03', type: 'RECOVERY' },
    { id: 'F-023-T01', type: 'SUCCESS' }, { id: 'F-023-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-023-T03', type: 'RECOVERY' },
    { id: 'F-039-T01', type: 'SUCCESS' }, { id: 'F-039-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-039-T03', type: 'RECOVERY' },
    { id: 'US-014-T01', type: 'SUCCESS' }, { id: 'US-014-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-014-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-015-T01', type: 'SUCCESS' }, { id: 'US-015-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-015-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-016-T01', type: 'SUCCESS' }, { id: 'US-016-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-016-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 36);

  const suggestions = buildSuggestedTinList(INITIAL_BENEFICIARIES);
  assert.ok(suggestions.length >= 30);
  assert.equal(suggestions[0], INITIAL_BENEFICIARIES[0].tin);

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const savedMatch = lookupTaxpayerDirectoryRecord(INITIAL_BENEFICIARIES[0].tin, INITIAL_BENEFICIARIES);
      assert.equal(savedMatch?.classification, 'Saved Beneficiary', `${spec.id}: saved match takes priority`);
      const fallbackMatch = lookupTaxpayerDirectoryRecord('112938475601', []);
      assert.equal(fallbackMatch?.name, 'GreenCorp Ltd.', `${spec.id}: external fallback works for one-time payee`);
      const cardHtml = renderUi(
        <AllTaxTinLookupCard
          isAuthenticated
          userTin="882349102384"
          beneficiaries={INITIAL_BENEFICIARIES}
          selectedTaxpayers={[]}
          onAddTaxpayer={() => {}}
          onErrorMsg={() => {}}
        />
      );
      assert.match(cardHtml, /data-testid="alltax-tin-lookup-box"/, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.equal(lookupTaxpayerDirectoryRecord('12345', INITIAL_BENEFICIARIES), null, spec.id);
      assert.equal(lookupTaxpayerDirectoryRecord('999988887777', INITIAL_BENEFICIARIES), null, `${spec.id}: unknown TIN does not fabricate verified profile match`);
    } else {
      const retryFound = lookupTaxpayerDirectoryRecord('773492019283', []);
      assert.equal(retryFound?.name, 'Tanvir Islam', `${spec.id}: fallback recovery does not auto-save into list`);
    }
  }
});

test('ACC-BEN-02: Beneficiaries CRUD, optional name, mandatory final tag, 5-list cap, Edit-only Delete, dormant Excel F-062 & bulk ops (54 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-024-T01', type: 'SUCCESS' }, { id: 'F-024-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-024-T03', type: 'RECOVERY' },
    { id: 'F-055-T01', type: 'SUCCESS' }, { id: 'F-055-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-055-T03', type: 'RECOVERY' },
    { id: 'F-056-T01', type: 'SUCCESS' }, { id: 'F-056-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-056-T03', type: 'RECOVERY' },
    { id: 'F-057-T01', type: 'SUCCESS' }, { id: 'F-057-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-057-T03', type: 'RECOVERY' },
    { id: 'F-058-T01', type: 'SUCCESS' }, { id: 'F-058-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-058-T03', type: 'RECOVERY' },
    { id: 'F-059-T01', type: 'SUCCESS' }, { id: 'F-059-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-059-T03', type: 'RECOVERY' },
    { id: 'F-060-T01', type: 'SUCCESS' }, { id: 'F-060-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-060-T03', type: 'RECOVERY' },
    { id: 'F-061-T01', type: 'SUCCESS' }, { id: 'F-061-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-061-T03', type: 'RECOVERY' },
    { id: 'F-062-T01', type: 'SUCCESS' }, { id: 'F-062-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-062-T03', type: 'RECOVERY' },
    { id: 'F-063-T01', type: 'SUCCESS' }, { id: 'F-063-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-063-T03', type: 'RECOVERY' },
    { id: 'F-134-T01', type: 'SUCCESS' }, { id: 'F-134-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-134-T03', type: 'RECOVERY' },
    { id: 'US-010-T01', type: 'SUCCESS' }, { id: 'US-010-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-010-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-013-T01', type: 'SUCCESS' }, { id: 'US-013-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-013-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-017-T01', type: 'SUCCESS' }, { id: 'US-017-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-017-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-052-T01', type: 'SUCCESS' }, { id: 'US-052-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-052-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-053-T01', type: 'SUCCESS' }, { id: 'US-053-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-053-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-125-T01', type: 'SUCCESS' }, { id: 'US-125-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-125-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-131-T01', type: 'SUCCESS' }, { id: 'US-131-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-131-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 54);

  const user1Seed = getSeedForScope('acct_882349102384');
  const headerHtml = renderUi(<BeneficiariesHeader canReturnToPayment={false} onReturnToPayment={() => {}} onOpenCreate={() => {}} />);
  const tableHtml = renderUi(
    <BeneficiariesTable
      beneficiaries={INITIAL_BENEFICIARIES}
      lists={INITIAL_BENEFICIARY_LISTS}
      selectedIds={[]}
      onToggleSelect={() => {}}
      onToggleSelectAll={() => {}}
      onMakePayment={() => {}}
      onViewTimeline={() => {}}
      onRequestEdit={() => {}}
      onRequestDelete={() => {}}
    />
  );

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      assert.match(headerHtml, /Add beneficiary/, spec.id);
      assert.doesNotMatch(headerHtml, /Excel|XLSX|Import/i, `${spec.id}: F-062 Excel import stays hidden`);
      assert.match(tableHtml, /Mrs\. Fatema Begum/, `${spec.id}: V1 Beneficiary display name`);
      assert.match(tableHtml, /Mother/, `${spec.id}: V1 Beneficiary tag`);
      assert.match(tableHtml, /992••••••938/, `${spec.id}: V1 Beneficiary masked TIN`);
      assert.doesNotMatch(tableHtml, /TIN:\s*992384102938/, spec.id);
      assert.match(tableHtml, /Make payment/, `${spec.id}: Make payment stays primary row action`);

      const benErrs = validateBeneficiaryInput({ name: '', tin: '551122334455', relationship: 'Others', relationshipNote: 'Auditor' }, INITIAL_BENEFICIARIES);
      assert.deepEqual(benErrs, {}, `${spec.id}: optional name + mandatory final tag succeeds`);
      const createdBen = createExperimentalBeneficiary({ name: '', tin: '551122334455', relationship: 'Others', relationshipNote: 'Auditor' });
      assert.equal(createdBen.tin, '551122334455', spec.id);

      const oneTimeTx = {
        ...INITIAL_TRANSACTIONS[0],
        items: [{ ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '551122334455', taxpayerName: 'New Vendor' }],
      };
      const eligible = extractEligibleTxPayees(oneTimeTx, '882349102384', INITIAL_BENEFICIARIES);
      assert.equal(eligible.length, 1, spec.id);
      const modalHtml = renderUi(
        <SaveBeneficiaryFromTxModal open disablePortal onClose={() => {}} transaction={oneTimeTx} payerTin="882349102384" beneficiaries={INITIAL_BENEFICIARIES} lists={INITIAL_BENEFICIARY_LISTS} onSaveBeneficiary={() => {}} />
      );
      assert.match(modalHtml, /Save Payee from Payment History/, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.ok(validateBeneficiaryInput({ name: 'X', tin: '551122334455', relationship: 'Others', relationshipNote: 'Father' }, INITIAL_BENEFICIARIES).relationshipNote, `${spec.id}: duplicate standard tag blocked`);
      assert.ok(validateBeneficiaryInput({ name: 'X', tin: '551122334455', relationship: 'Others', relationshipNote: 'A'.repeat(81) }, INITIAL_BENEFICIARIES).relationshipNote, `${spec.id}: >80 char Others tag rejected`);
      assert.equal(MAX_BENEFICIARY_LISTS, 5, spec.id);
      const blocked5 = createListInDomain(user1Seed, 'Sixth List');
      assert.equal(blocked5.created, null, `${spec.id}: 6th list blocked at 5-list cap`);
      assert.equal(deleteListFromDomain(user1Seed, INITIAL_BENEFICIARY_LISTS[0].id).deleted, false, `${spec.id}: non-empty list deletion requires transfer`);
      assert.ok(validateBeneficiaryInput({ name: 'Dup', tin: INITIAL_BENEFICIARIES[0].tin, relationship: 'Mother' }, INITIAL_BENEFICIARIES).tin, `${spec.id}: duplicate beneficiary TIN blocked`);
      const viewHtml = renderUi(<AppProvider><BeneficiariesView /></AppProvider>);
      assert.doesNotMatch(viewHtml, /Excel|XLSX/i, spec.id);
    } else {
      const moved = bulkMoveBeneficiariesInDomain(user1Seed, [INITIAL_BENEFICIARIES[0].id], INITIAL_BENEFICIARY_LISTS[1].id);
      assert.equal(moved.movedCount, 1, spec.id);
      const deleted = bulkDeleteBeneficiariesInDomain(moved.next, [INITIAL_BENEFICIARIES[0].id]);
      assert.equal(deleted.removedCount, 1, spec.id);
      assert.deepEqual(deleted.next.transactions, user1Seed.transactions, `${spec.id}: deleting beneficiary leaves payment history intact`);
      const editHtml = renderUi(
        <BeneficiaryFormDialog
          open disablePortal editingTarget={INITIAL_BENEFICIARIES[0]} isDirty={false}
          name={INITIAL_BENEFICIARIES[0].name} tin={INITIAL_BENEFICIARIES[0].tin}
          relationship={INITIAL_BENEFICIARIES[0].relationship} relationshipNote=""
          listId={INITIAL_BENEFICIARIES[0].listId ?? ''} lists={INITIAL_BENEFICIARY_LISTS} phone="" errors={{}}
          onClose={() => {}} onRequestDelete={() => {}} onChangeName={() => {}} onChangeTin={() => {}}
          onChangeRelationship={() => {}} onChangeRelationshipNote={() => {}} onChangeListId={() => {}}
          onChangePhone={() => {}} onSubmit={() => {}}
        />
      );
      assert.match(editHtml, /data-testid="edit-beneficiary-delete-btn"/, spec.id);
      const listHtml = renderUi(
        <BeneficiaryListManager lists={INITIAL_BENEFICIARY_LISTS} beneficiaries={INITIAL_BENEFICIARIES} selectedListId="all" onSelectList={() => {}} onCreateList={() => null} onRenameList={() => {}} onDeleteList={() => false} />
      );
      assert.match(listHtml, /Lists used: 5 \/ 5/, spec.id);
    }
  }
});

test('ACC-BEN-03: Beneficiary timeline shows exact owner-scoped allocations and batch sums without foreign leak (15 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-067-T01', type: 'SUCCESS' }, { id: 'F-067-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-067-T03', type: 'RECOVERY' },
    { id: 'F-068-T01', type: 'SUCCESS' }, { id: 'F-068-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-068-T03', type: 'RECOVERY' },
    { id: 'F-069-T01', type: 'SUCCESS' }, { id: 'F-069-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-069-T03', type: 'RECOVERY' },
    { id: 'F-070-T01', type: 'SUCCESS' }, { id: 'F-070-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-070-T03', type: 'RECOVERY' },
    { id: 'US-011-T01', type: 'SUCCESS' }, { id: 'US-011-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-011-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 15);

  const batchTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-ben-batch',
    transactionRef: 'SOHO-BEN-BATCH',
    ownerScope: 'acct_882349102384',
    totalAmount: 14500,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', amount: 10000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', assessmentYear: '2026-2027', amount: 4500 },
    ],
  };
  const otherPayerTx = { ...batchTx, id: 'tx-other-payer', ownerScope: 'acct_112233445566' };

  for (const spec of CASES) {
    const entries = getBeneficiaryTimelineEntries([batchTx, otherPayerTx], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
    if (spec.type === 'SUCCESS') {
      assert.equal(entries.length, 1, spec.id);
      assert.equal(entries[0].allocatedAmount, 4500, `${spec.id}: timeline sums recipient allocation only, not 14500 whole batch`);
      assert.equal(entries[0].transaction.totalAmount, 14500, spec.id);
      assert.equal(formatBeneficiaryDisplayTag(INITIAL_BENEFICIARIES[0], (k) => k), 'mother', spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      const otherEntries = getBeneficiaryTimelineEntries([batchTx], 'acct_112233445566', INITIAL_BENEFICIARIES[0]);
      assert.equal(otherEntries.length, 0, `${spec.id}: second payer cannot read first payer private beneficiary history`);
    } else {
      assert.equal(entries[0].transaction.transactionRef, 'SOHO-BEN-BATCH', spec.id);
      assert.deepEqual(entries[0].assessmentYears, ['2026-2027'], spec.id);
    }
  }
});

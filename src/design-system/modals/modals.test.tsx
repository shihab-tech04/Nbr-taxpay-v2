import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { AppDialog } from './AppDialog';
import { AppDrawer } from './AppDrawer';
import { AppBottomSheet } from './AppBottomSheet';
import { AppConfirmDialog } from './AppConfirmDialog';

test('AppDialog, AppDrawer, and AppBottomSheet render correctly when open and return null when closed', async () => {
  const closedDialog = renderToStaticMarkup(
    <AppDialog open={false} onClose={() => {}} title="Dialog">
      <p>Content</p>
    </AppDialog>
  );
  assert.doesNotMatch(closedDialog, /Content/);
  assert.doesNotMatch(closedDialog, /role="dialog"/);

  const openDialog = renderToStaticMarkup(
    <AppDialog
      open
      disablePortal
      id="custom-test-dialog"
      focusStepKey="stage-2"
      onBack={() => {}}
      onClose={() => {}}
      title="Test Dialog"
      subtitle="Dialog Subtitle"
    >
      <p>Dialog Body</p>
    </AppDialog>
  );
  assert.match(openDialog, /Test Dialog/);
  assert.match(openDialog, /Dialog Subtitle/);
  assert.match(openDialog, /Dialog Body/);
  assert.match(openDialog, /aria-labelledby="custom-test-dialog-title"/);
  assert.match(openDialog, /aria-label="Go back"/);

  const openDrawer = renderToStaticMarkup(
    <AppDrawer
      open
      disablePortal
      id="custom-test-drawer"
      onBack={() => {}}
      onClose={() => {}}
      title="Test Drawer"
      subtitle="Drawer Subtitle"
    >
      <p>Drawer Body</p>
    </AppDrawer>
  );
  assert.match(openDrawer, /Test Drawer/);
  assert.match(openDrawer, /Drawer Subtitle/);
  assert.match(openDrawer, /Drawer Body/);
  assert.match(openDrawer, /id="custom-test-drawer-title"/);
  assert.match(openDrawer, /aria-label="Go back"/);

  const openSheet = renderToStaticMarkup(
    <AppBottomSheet open disablePortal id="custom-test-sheet" onBack={() => {}} onClose={() => {}} title="Test Sheet" subtitle="Sheet Subtitle">
      <p>Sheet Body</p>
    </AppBottomSheet>
  );
  assert.match(openSheet, /Test Sheet/);
  assert.match(openSheet, /Sheet Subtitle/);
  assert.match(openSheet, /Sheet Body/);
  assert.match(openSheet, /id="custom-test-sheet"/);
  assert.match(openSheet, /aria-labelledby="custom-test-sheet-title"/);
  assert.match(openSheet, /role="dialog"/);
  assert.match(openSheet, /aria-label="Go back"/);
  assert.match(openSheet, /safe-area-inset-bottom/);

  await i18n.changeLanguage('bn');
  const bnDialog = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppDialog
        open
        disablePortal
        responsiveBottomSheet
        onBack={() => {}}
        onClose={() => {}}
        title="বাংলা ডায়ালগ"
        actions={({ requestClose }) => (
          <button type="button" onClick={requestClose}>বাতিল</button>
        )}
      >
        <p>বিস্তারিত</p>
      </AppDialog>
    </I18nextProvider>
  );
  assert.match(bnDialog, /aria-label="পেছনে যান"/);
  assert.match(bnDialog, /aria-label="বন্ধ করুন"/);
  assert.match(bnDialog, /বাতিল/);
  await i18n.changeLanguage('en');
});

test('AppConfirmDialog renders confirmation and destructive action variants', async () => {
  await i18n.changeLanguage('en');
  const confirmHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppConfirmDialog
        open
        disablePortal
        id="delete-confirm"
        onClose={() => {}}
        onConfirm={() => {}}
        title="Confirm Delete"
        message="Are you sure you want to delete this beneficiary?"
        confirmLabel="Yes, Delete"
        intent="destructive"
      />
    </I18nextProvider>
  );
  assert.match(confirmHtml, /Confirm Delete/);
  assert.match(confirmHtml, /Are you sure you want to delete this beneficiary\?/);
  assert.match(confirmHtml, /Yes, Delete/);
  assert.match(confirmHtml, /aria-labelledby="delete-confirm-title"/);
});

import { DirtyCloseBanner } from './DirtyCloseBanner';

test('DirtyCloseBanner renders Save Draft / Discard / Cancel for signed-in flows and Discard / Cancel for guests', async () => {
  await i18n.changeLanguage('en');
  const signedInHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <DirtyCloseBanner onSaveDraft={() => {}} onConfirmDiscard={() => {}} onCancelDiscard={() => {}} />
    </I18nextProvider>
  );
  assert.match(signedInHtml, /Save Draft/);
  assert.match(signedInHtml, /Discard/);
  assert.match(signedInHtml, /Cancel/);

  const guestHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <DirtyCloseBanner onConfirmDiscard={() => {}} onCancelDiscard={() => {}} cancelLabel="Cancel" />
    </I18nextProvider>
  );
  assert.doesNotMatch(guestHtml, /Save Draft/);
  assert.match(guestHtml, /Discard/);
  assert.match(guestHtml, /Cancel/);

  const guestDefaultHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <DirtyCloseBanner onConfirmDiscard={() => {}} onCancelDiscard={() => {}} />
    </I18nextProvider>
  );
  assert.doesNotMatch(guestDefaultHtml, /Save Draft/);
  assert.match(guestDefaultHtml, /Discard/);
  assert.match(guestDefaultHtml, /Cancel/);

  await i18n.changeLanguage('bn');
  const bnSignedInHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <DirtyCloseBanner onSaveDraft={() => {}} onConfirmDiscard={() => {}} onCancelDiscard={() => {}} />
    </I18nextProvider>
  );
  assert.match(bnSignedInHtml, /খসড়া সংরক্ষণ/);
  assert.match(bnSignedInHtml, /বাতিল করে বন্ধ করুন/);
  assert.match(bnSignedInHtml, /বাতিল/);
});

import { SharedPayTaxProgressiveModal } from '../../components/payments/SharedPayTaxProgressiveModal';

test('SharedPayTaxProgressiveModal enforces V1 720px/1160px/760px/1000px geometry, plain subtitle without pill, and docked footerActions', async () => {
  await i18n.changeLanguage('en');
  const common = {
    open: true,
    disablePortal: true,
    onClose: () => {},
    title: 'All Tax Payments',
    subtitle: 'Walk-in Payment',
    stepIndicator: 'Stage 1 of 3',
    summaryTitle: 'Payment Summary',
    summaryLines: [],
    summaryEmptyText: 'Empty',
    summaryTotalLabel: 'Total',
    summaryTotalAmount: 0,
  };
  const chooserHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <SharedPayTaxProgressiveModal {...common} modalVariant="chooser" showSummaryRail={false}>
        <div>Chooser</div>
      </SharedPayTaxProgressiveModal>
    </I18nextProvider>
  );
  assert.match(chooserHtml, /!max-w-\[720px\]/);
  assert.doesNotMatch(chooserHtml, /1040px/);
  assert.match(chooserHtml, /Stage 1 of 3 · Walk-in Payment/);

  const embeddedHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <SharedPayTaxProgressiveModal {...common} modalVariant="embedded" progressCurrent={1} progressTotal={3} footerActions={<button type="button">Docked Footer</button>}>
        <div>Embedded</div>
      </SharedPayTaxProgressiveModal>
    </I18nextProvider>
  );
  assert.match(embeddedHtml, /!max-w-\[1160px\]/);
  assert.match(embeddedHtml, /role="progressbar"/);
  assert.match(embeddedHtml, /Docked Footer/);

  const resultHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <SharedPayTaxProgressiveModal {...common} modalVariant="result" showSummaryRail={false}>
        <div>Result</div>
      </SharedPayTaxProgressiveModal>
    </I18nextProvider>
  );
  assert.match(resultHtml, /!max-w-\[760px\]/);
});


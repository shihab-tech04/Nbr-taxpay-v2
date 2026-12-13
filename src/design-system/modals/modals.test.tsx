import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { AppProvider } from '../../shared/AppContext';
import { LoginView } from '../../features/account/LoginView';
import { getTheme, MODAL_TOKENS } from '../theme';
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

test('Phase 2 Execution 01: AppDialog modalSize presets, LoginView 700px desktop width, and MUI 24px/18px theme overrides', async () => {
  await i18n.changeLanguage('en');
  const lightTheme = getTheme('light');
  assert.match(String(lightTheme.components?.MuiDialog?.styleOverrides?.paper && (lightTheme.components.MuiDialog.styleOverrides.paper as Record<string, unknown>).borderRadius), /24px/);
  assert.match(String(lightTheme.components?.MuiDialog?.styleOverrides?.paper && (lightTheme.components.MuiDialog.styleOverrides.paper as Record<string, unknown>).boxShadow), /0 6px 20px rgb\(0 0 0 \/ 12%\)/);
  const drawerPaper = lightTheme.components?.MuiDrawer?.styleOverrides?.paper as Record<string, unknown> | undefined;
  const bottomSheetRule = drawerPaper?.['&.MuiDrawer-paperAnchorBottom'] as Record<string, unknown> | undefined;
  assert.match(String(bottomSheetRule?.borderTopLeftRadius), /18px/);

  const loginHtml = renderToStaticMarkup(
    <MemoryRouter>
      <AppProvider>
        <ThemeProvider theme={lightTheme}>
          <LoginView />
        </ThemeProvider>
      </AppProvider>
    </MemoryRouter>
  );
  assert.match(loginHtml, /id="citizen-login-modal"/);
  assert.match(loginHtml, new RegExp(`max-width:\\s*${MODAL_TOKENS.widths.login}px`));
  assert.doesNotMatch(loginHtml, /MuiDialog-paperWidthSm/);

  const customSizedHtml = renderToStaticMarkup(
    <ThemeProvider theme={lightTheme}>
      <AppDialog open disablePortal modalSize="chooser" onClose={() => {}} title="Chooser Modal">
        <p>Body</p>
      </AppDialog>
    </ThemeProvider>
  );
  assert.match(customSizedHtml, new RegExp(`max-width:\\s*${MODAL_TOKENS.widths.chooser}px`));
});

import {
  acquireModalScrollLock,
  computeModalZIndex,
  createModalStackController,
  hasBlockingSubOverlay,
  isFocusInExternalModalPopup,
} from './useModalHooks';
import { isVisibleSubOverlay, SUB_OVERLAY_SELECTOR } from './modalSubOverlay';
import { MODAL_SURFACE_CLASSES } from './modalSurfaceClasses';
import { hasActivePaymentModal, registerPaymentModalActivity } from '../../shared/paymentModalActivity';

test('Phase 2 Execution 02 Slice 01: V1 73414f00 equivalent modal stack (LIFO z-order, single backdrop, ref-counted scroll lock, sub-overlay guard, deferred notices, and consolidated header/footer classes)', () => {
  const controller = createModalStackController();
  let notifications = 0;
  const unsub = controller.subscribe(() => {
    notifications += 1;
  });

  controller.register('modal-base');
  assert.equal(controller.isTopmost('modal-base'), true);
  assert.equal(controller.getIndex('modal-base'), 0);
  assert.equal(computeModalZIndex(controller.getIndex('modal-base')), MODAL_TOKENS.zIndex.modalBase);

  controller.register('modal-nested');
  assert.equal(controller.isTopmost('modal-base'), false);
  assert.equal(controller.isTopmost('modal-nested'), true);
  assert.equal(
    computeModalZIndex(controller.getIndex('modal-nested')),
    MODAL_TOKENS.zIndex.modalBase + MODAL_TOKENS.zIndex.modalStep
  );
  assert.equal(computeModalZIndex(99), MODAL_TOKENS.zIndex.modalMax);
  assert.ok(
    MODAL_TOKENS.zIndex.modalPopup > MODAL_TOKENS.zIndex.modalMax,
    'Semantic modalPopup z-index must sit above modalMax so dialog-owned select/menu/date/autocomplete portals render over nested dialogs'
  );
  const lightTheme = getTheme('light');
  assert.equal(
    (lightTheme.components?.MuiPopover?.styleOverrides?.root as Record<string, unknown> | undefined)?.zIndex,
    MODAL_TOKENS.zIndex.modalPopup
  );
  assert.equal(
    (lightTheme.components?.MuiMenu?.styleOverrides?.root as Record<string, unknown> | undefined)?.zIndex,
    MODAL_TOKENS.zIndex.modalPopup
  );
  assert.equal(
    (lightTheme.components?.MuiAutocomplete?.styleOverrides?.popper as Record<string, unknown> | undefined)?.zIndex,
    MODAL_TOKENS.zIndex.modalPopup
  );
  assert.equal(
    (lightTheme.components?.MuiPickerPopper?.styleOverrides?.root as Record<string, unknown> | undefined)?.zIndex,
    MODAL_TOKENS.zIndex.modalPopup
  );

  // Duplicate register is a no-op
  controller.register('modal-nested');
  assert.deepEqual(controller.getOrder(), ['modal-base', 'modal-nested']);

  controller.unregister('modal-nested');
  assert.equal(controller.isTopmost('modal-base'), true);
  controller.unregister('modal-base');
  assert.deepEqual(controller.getOrder(), []);
  assert.equal(notifications, 4);
  unsub();

  // Ref-counted scroll lock & exact restoration
  const mockDoc = {
    documentElement: { style: { overflow: '', overscrollBehavior: '' } },
    body: { style: { overflow: 'auto', overscrollBehavior: 'auto' } },
  };
  const releaseA = acquireModalScrollLock(mockDoc);
  assert.equal(mockDoc.documentElement.style.overflow, 'hidden');
  assert.equal(mockDoc.body.style.overflow, 'hidden');
  assert.equal(mockDoc.body.style.overscrollBehavior, 'contain');

  const releaseB = acquireModalScrollLock(mockDoc);
  releaseA();
  assert.equal(mockDoc.body.style.overflow, 'hidden', 'Nested modal B keeps scroll lock active');
  releaseA(); // idempotent double release
  assert.equal(mockDoc.body.style.overflow, 'hidden');
  releaseB();
  assert.equal(mockDoc.documentElement.style.overflow, '');
  assert.equal(mockDoc.body.style.overflow, 'auto');
  assert.equal(mockDoc.body.style.overscrollBehavior, 'auto');

  // Blocking sub-overlay & external popup focus detection (V1 697aa618: Autocomplete/Select/TIN suggestions)
  let capturedSelector = '';
  assert.equal(hasBlockingSubOverlay({ querySelector: (sel) => { capturedSelector = sel; return {}; } }), true);
  assert.equal(capturedSelector, SUB_OVERLAY_SELECTOR);
  assert.match(capturedSelector, /\.taxpayer-tin-lookup__suggestions/);
  assert.match(capturedSelector, /\[data-searchable-popup-id\]/);
  assert.equal(hasBlockingSubOverlay({ querySelector: () => null }), false);
  assert.equal(isVisibleSubOverlay(null), false);
  assert.equal(
    hasBlockingSubOverlay({
      querySelector: () => ({}),
      querySelectorAll: () => [{ closest: (sel: string) => (sel.includes('aria-hidden') ? {} : null) }],
    }),
    false
  );
  assert.equal(
    hasBlockingSubOverlay({
      querySelector: () => ({}),
      querySelectorAll: () => [
        { closest: (sel: string) => (sel.includes('aria-hidden') ? {} : null) },
        { closest: () => null },
      ],
    }),
    true
  );
  assert.equal(isFocusInExternalModalPopup({ closest: () => ({}) }), true);
  assert.equal(isFocusInExternalModalPopup({ closest: () => null }), false);
  assert.equal(isFocusInExternalModalPopup(null), false);

  // Nested AppBottomSheet inherits parent stack index & topmost metadata cleanly
  const nestedSheetHtml = renderToStaticMarkup(
    <AppBottomSheet
      open
      disablePortal
      manageFocusRestore={false}
      inheritedStack={{ stackIndex: 1, isTopmost: true, modalZIndex: 1310 }}
      onClose={() => {}}
      title="Nested Sheet"
    >
      <p>Nested Body</p>
    </AppBottomSheet>
  );
  assert.match(nestedSheetHtml, /data-modal-stack-index="1"/);
  assert.match(nestedSheetHtml, /data-modal-topmost="true"/);

  // Deferred first-login notices while payment modal is active
  assert.equal(hasActivePaymentModal(), false);
  const releasePaymentModal = registerPaymentModalActivity();
  assert.equal(hasActivePaymentModal(), true);
  releasePaymentModal();
  assert.equal(hasActivePaymentModal(), false);

  // Consolidated semantic surface classes
  assert.match(MODAL_SURFACE_CLASSES.paper, /border-citizen-border/);
  assert.match(MODAL_SURFACE_CLASSES.headerDefault, /border-citizen-border/);
  assert.match(MODAL_SURFACE_CLASSES.headerV1, /border-citizen-border/);
  assert.match(MODAL_SURFACE_CLASSES.footerDefault, /bg-citizen-surface-subtle/);
  assert.match(MODAL_SURFACE_CLASSES.footerV1, /bg-citizen-surface-subtle/);
});

test('Slice 03 B06: Dialog-owned dropdowns, date pickers, autocomplete, and suggestion poppers use MODAL_TOKENS.zIndex.modalPopup above nested modals', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const popperFiles = [
    'src/design-system/dates/AppDatePicker.tsx',
    'src/design-system/forms/AppAutocomplete.tsx',
    'src/design-system/forms/AppTinSuggestionsPopper.tsx',
    'src/features/travel-tax/components/TravelPassportSuggestionsPopper.tsx',
  ];
  for (const rel of popperFiles) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.match(src, /MODAL_TOKENS\.zIndex\.modalPopup/, `${rel} must use MODAL_TOKENS.zIndex.modalPopup`);
    assert.doesNotMatch(src, /zIndex\.modal\s*\+\s*10/, `${rel} must not use zIndex.modal + 10 (sits behind nested modals)`);
  }
});

test('Unified Modal System: 0-action omits footer, 1+ action single-row footer, headerVariant=v1, ModalProgressBar aria-valuemax, and blocking DirtyCloseAlertDialog', async () => {
  const { hasModalActions } = await import('./modalSurfaceClasses');
  const { DirtyCloseAlertDialog } = await import('./DirtyCloseAlertDialog');
  await i18n.changeLanguage('en');

  assert.equal(hasModalActions(null), false);
  assert.equal(hasModalActions(undefined), false);
  assert.equal(hasModalActions(false), false);
  assert.equal(hasModalActions(<></>), false);
  assert.equal(hasModalActions([null, false, undefined]), false);
  assert.equal(hasModalActions(<button type="button">OK</button>), true);

  const zeroFooterDialog = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppDialog open disablePortal headerVariant="v1" onClose={() => {}} title="Zero Footer" actions={<></>}>
        <p>Body</p>
      </AppDialog>
    </I18nextProvider>
  );
  assert.match(zeroFooterDialog, /taxpay-modal-header-v1/);
  assert.doesNotMatch(zeroFooterDialog, /MuiDialogActions-root|taxpay-modal-footer-row/);

  const singleActionDialog = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppDialog
        open
        disablePortal
        headerVariant="v1"
        onClose={() => {}}
        title="Single Action"
        progressBar={{ current: 3, total: 4, percent: 75, label: 'Stage 3 of 4' }}
        actions={<button type="button">Only Action</button>}
      >
        <p>Body</p>
      </AppDialog>
    </I18nextProvider>
  );
  assert.match(singleActionDialog, /MuiDialogActions-root/);
  assert.match(singleActionDialog, /taxpay-modal-footer-row/);
  assert.match(singleActionDialog, /aria-valuemax="4"/);
  assert.match(singleActionDialog, /aria-valuenow="3"/);

  const zeroSheet = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppBottomSheet open disablePortal headerVariant="v1" onClose={() => {}} title="Sheet No Actions">
        <p>Body</p>
      </AppBottomSheet>
    </I18nextProvider>
  );
  assert.match(zeroSheet, /taxpay-modal-header-v1/);
  assert.doesNotMatch(zeroSheet, /taxpay-modal-footer-row/);

  const dirtyAlertHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <DirtyCloseAlertDialog
          open
          zIndex={1400}
          disablePortal
          onSaveDraft={() => {}}
          onConfirmDiscard={() => {}}
          onCancelDiscard={() => {}}
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(dirtyAlertHtml, /role="alertdialog"/);
  assert.match(dirtyAlertHtml, /aria-modal="true"/);
  assert.match(dirtyAlertHtml, /data-testid="modal-dirty-guard"/);
  assert.match(dirtyAlertHtml, /taxpay-modal-footer-row/);
  assert.match(dirtyAlertHtml, /Save Draft/);
  assert.match(dirtyAlertHtml, /Discard tax payment/);
  assert.match(dirtyAlertHtml, /Keep editing/);

  const { ModalBackdropContext } = await import('./modalBackdropContext');
  const suppressedBackdropHtml = renderToStaticMarkup(
    <ModalBackdropContext.Provider value>
      <AppDialog open disablePortal onClose={() => {}} title="Backdrop Dialog"><p>Should Not Render</p></AppDialog>
      <AppBottomSheet open disablePortal onClose={() => {}} title="Backdrop Sheet"><p>Should Not Render</p></AppBottomSheet>
      <AppDrawer open disablePortal onClose={() => {}} title="Backdrop Drawer"><p>Should Not Render</p></AppDrawer>
    </ModalBackdropContext.Provider>
  );
  assert.doesNotMatch(suppressedBackdropHtml, /Should Not Render|role="dialog"/);

  const { ProgressiveMobileDisclosure } = await import('../../components/payments/ProgressiveMobileDisclosure');
  const disclosureHtml = renderToStaticMarkup(
    <ProgressiveMobileDisclosure disclosureKey="stage-2" title="Payment calculation" totalText="৳ 1,500" totalValidated>
      <div>Breakdown body</div>
    </ProgressiveMobileDisclosure>
  );
  assert.match(disclosureHtml, /data-testid="mobile-summary-disclosure"/);
  assert.match(disclosureHtml, /data-testid="mobile-summary-toggle"/);
  assert.match(disclosureHtml, /min-h-\[48px\]/);
  assert.match(disclosureHtml, /max-h-\[42dvh\]/);
  assert.doesNotMatch(disclosureHtml, /<details[^>]*\bopen(?:=|\s|>)/);
  assert.match(singleActionDialog, /taxpay-modal-footer-row/);

  const {
    getMobileSheetTransitionDuration,
    MOBILE_SHEET_MEDIA_QUERY,
    MOBILE_SHEET_PAPER_SX,
    MOBILE_SHEET_TRANSITION_EASING,
  } = await import('./modalSurfaceClasses');
  assert.equal(MOBILE_SHEET_MEDIA_QUERY, '(max-width:650px)');
  assert.deepEqual(getMobileSheetTransitionDuration(false), { enter: 320, exit: 240 });
  assert.equal(getMobileSheetTransitionDuration(true), 0);
  assert.match(MOBILE_SHEET_TRANSITION_EASING.enter, /cubic-bezier/);
  assert.equal(MOBILE_SHEET_PAPER_SX.maxWidth, '100% !important');
  assert.equal(MOBILE_SHEET_PAPER_SX.height, 'auto !important');
  assert.equal(MOBILE_SHEET_PAPER_SX.borderBottomLeftRadius, 0);
  assert.equal(MOBILE_SHEET_PAPER_SX.borderBottomRightRadius, 0);
  assert.match(zeroSheet, /data-modal-sheet="true"/);
});

test('Rev40 Batch 01 & 03: HelpChatDialog stack/sub-overlay/focus safety, shell rAF cleanup, confirm unmount guard, law tooltip cleanup, and banner mounted guard', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const helpBehavior = read('src/features/home/hooks/useHelpChatBehavior.ts');
  assert.match(helpBehavior, /useModalFocusRestore\(open,\s*\{\s*enabled:\s*mobile,\s*modalId:\s*'public-help-panel'/);
  assert.match(helpBehavior, /hasBlockingSubOverlay\(document\)/);
  assert.match(helpBehavior, /suppressFocusRestore/);
  assert.doesNotMatch(helpBehavior, /document\.body\.style\.overflow\s*=\s*'hidden'/);

  const helpDialog = read('src/features/home/components/dialogs/HelpChatDialog.tsx');
  assert.match(helpDialog, /data-modal-topmost=\{isTopmost \? 'true' : 'false'\}/);
  assert.match(helpDialog, /suppressFocusRestore\(\)/);

  const shellMedia = read('src/components/shell/useShellMediaQuery.ts');
  assert.match(shellMedia, /window\.cancelAnimationFrame\(rafId\)/);
  assert.match(shellMedia, /!dialog\.contains\(document\.activeElement\)/);

  const confirmDlg = read('src/design-system/modals/AppConfirmDialog.tsx');
  assert.match(confirmDlg, /mountedRef\.current/);

  const lawInfo = read('src/components/payments/TaxHeadLawInfo.tsx');
  assert.match(lawInfo, /removeEventListener\('pointermove',\s*resumeHover,\s*true\)/);

  const bannersHook = read('src/features/home/hooks/usePublishedBanners.ts');
  assert.match(bannersHook, /if \(mountedRef\.current\) setSnapshot\(next\)/);

  const idCard = read('src/design-system/forms/AppIdentityCard.tsx');
  assert.doesNotMatch(idCard, /key=\{index\}/);
});

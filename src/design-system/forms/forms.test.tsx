import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import {
  isFieldLockedByPreviewPolicy,
  isPublicCapabilityAllowed,
} from '../../shared/previewPolicy';
import { getTheme } from '../theme';
import {
  AppAutocomplete,
  AppCurrencyField,
  AppIdentityCard,
  AppNumberField,
  AppPasswordField,
  AppSearchField,
  AppSelectField,
  AppTextArea,
  AppTextField,
  AppTinInput,
  AppTinLookupField,
  AppTinResultCard,
  filterMatchingTinSuggestions,
  findSelectedAutocompleteOption,
  groupAutocompleteOptionsPreserveOrder,
  insertDigitsAtRange,
  isValidNumericSuggestion,
  maskTinForDisplay,
  matchAutocompleteOptions,
  parseCurrencyAmount,
  parsePastedIdentifierDigits,
  replaceDigitAtFullLength,
  resolveTinPasteUpdate,
  resolveTinSearchActionState,
  sanitizeCurrencyInput,
  sanitizeDigits,
  sanitizeIdentifierDigits,
  sanitizePassport,
  sanitizeTinResultForDisplay,
  validateBangladeshPhone,
  validateCurrencyAmount,
  validateIdentifierLength,
  validateOtp,
  validatePassport,
  validateTin,
  type AppAutocompleteOption,
} from './index';

function renderWithProviders(
  node: React.ReactElement,
  mode: 'light' | 'dark' = 'light',
  lang: 'en' | 'bn' = 'en'
): string {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme(mode)}>{node}</ThemeProvider>
    </I18nextProvider>
  );
}

test('TIN validation preserves leading zeros and enforces 12 numeric digits', () => {
  assert.equal(sanitizeDigits('0123-4567-8901-99', 12), '012345678901');
  assert.deepEqual(validateTin('012345678901'), { valid: true });
  assert.deepEqual(validateTin('882349102384'), { valid: true });
  assert.deepEqual(validateTin('12345'), { valid: false, reason: 'format' });
  assert.deepEqual(validateTin('88234910238a'), { valid: false, reason: 'format' });
  assert.deepEqual(validateTin(''), { valid: false, reason: 'required' });
});

test('OTP validation restricts to 6 numeric digits', () => {
  assert.equal(sanitizeDigits('12a34b5678', 6), '123456');
  assert.deepEqual(validateOtp('123456'), { valid: true });
  assert.deepEqual(validateOtp('000123'), { valid: true });
  assert.deepEqual(validateOtp('12345'), { valid: false, reason: 'format' });
  assert.deepEqual(validateOtp('12345a'), { valid: false, reason: 'format' });
  assert.deepEqual(validateOtp(''), { valid: false, reason: 'required' });
});

test('Currency sanitization and validation enforce decimal precision and minimum amounts', () => {
  assert.equal(sanitizeCurrencyInput('12,345.678', 2), '12345.67');
  assert.equal(sanitizeCurrencyInput('abc100.5.9', 2), '100.59');
  assert.equal(sanitizeCurrencyInput('.50', 2), '0.50');
  assert.equal(parseCurrencyAmount('1500.25'), 1500.25);
  assert.equal(parseCurrencyAmount('abc'), null);

  assert.deepEqual(validateCurrencyAmount('99.99', { minAmount: 100, decimalScale: 2 }), { valid: false, numericValue: 99.99, reason: 'min' });
  assert.deepEqual(validateCurrencyAmount('100.50', { minAmount: 100, decimalScale: 2 }), { valid: true, numericValue: 100.5 });
  assert.deepEqual(validateCurrencyAmount('999.99', { minAmount: 1000, decimalScale: 2 }), { valid: false, numericValue: 999.99, reason: 'min' });
  assert.deepEqual(validateCurrencyAmount('1000.25', { minAmount: 1000, decimalScale: 2 }), { valid: true, numericValue: 1000.25 });
  assert.deepEqual(validateCurrencyAmount('1000.123', { minAmount: 1000, decimalScale: 2 }), { valid: false, numericValue: null, reason: 'precision' });
});

test('Phone and passport utilities validate expected formats', () => {
  assert.equal(validateBangladeshPhone('+8801712345678'), true);
  assert.equal(validateBangladeshPhone('01811122233'), true);
  assert.equal(validateBangladeshPhone('12345'), false);
  assert.equal(sanitizePassport('a06-829102xyz', 12), 'A06829102XYZ');
  assert.equal(validatePassport('A06829102'), true);
  assert.equal(validatePassport('A06'), false);
});

test('Scoped publicCapability policy replaces broad preview bypasses', () => {
  assert.equal(isPublicCapabilityAllowed('none', true), false);
  assert.equal(isPublicCapabilityAllowed('public_help_question', true), true);
  assert.equal(isPublicCapabilityAllowed('experimental_record_search', true), true);
  assert.equal(isFieldLockedByPreviewPolicy({ publicCapability: 'none' }, true), true);
  assert.equal(isFieldLockedByPreviewPolicy({ publicCapability: 'public_help_question' }, true), false);
  assert.equal(isFieldLockedByPreviewPolicy({ publicCapability: 'public_help_question', previewRestricted: true }, true), true);
  assert.equal(isFieldLockedByPreviewPolicy({ publicCapability: 'none' }, false), false);
});

test('All seven base MUI form components render cleanly in light and dark themes', () => {
  for (const mode of ['light', 'dark'] as const) {
    const textHtml = renderWithProviders(<AppTextField label="Taxpayer Name" value="Md. Rafiqul Islam" readOnly />, mode);
    assert.match(textHtml, /Taxpayer Name/);
    assert.match(textHtml, /Mui-readOnly/);

    const numberHtml = renderWithProviders(<AppNumberField label="Taxpayer TIN" maxLength={12} value="012345678901" />, mode);
    assert.match(numberHtml, /inputmode="numeric"/i);
    assert.match(numberHtml, /value="012345678901"/);

    const currencyHtml = renderWithProviders(<AppCurrencyField label="Amount (BDT)" value="1500.50" minAmount={100} />, mode);
    assert.match(currencyHtml, /৳/);

    const selectHtml = renderWithProviders(
      <AppSelectField label="Relationship" value="Mother" options={[{ value: 'Father', label: 'Father' }, { value: 'Mother', label: 'Mother' }]} />,
      mode
    );
    assert.match(selectHtml, /Mother/);

    const passwordHtml = renderWithProviders(<AppPasswordField label="Password" value="secret" />, mode, 'bn');
    assert.match(passwordHtml, /পাসওয়ার্ড দেখুন/);

    const searchHtml = renderWithProviders(<AppSearchField label="Search" value="SOHO-2026" onClear={() => {}} />, mode, 'bn');
    assert.match(searchHtml, /অনুসন্ধান মুছুন/);

    const textAreaHtml = renderWithProviders(<AppTextArea label="Description" rows={3} value="Details" />, mode);
    assert.match(textAreaHtml, /rows="3"/);
  }
});

test('AppAutocomplete helpers search labels, codes, groups, and EN/BN secondary text while preserving stable values', () => {
  const options: AppAutocompleteOption[] = [
    { value: '', label: 'Select zone' },
    { value: '12345', code: 'ZONE-01', label: 'Tax Zone 01, Dhaka', group: 'Dhaka Division', secondary: 'কর অঞ্চল ০১, ঢাকা · Circle 04' },
    { value: '22901', code: 'ZONE-02', label: 'Tax Zone 02, Chattogram', group: 'Chattogram Division', secondary: 'কর অঞ্চল ০২, চট্টগ্রাম' },
    { value: '12399', code: 'LTU-DHK', label: 'LTU Dhaka', group: 'Dhaka Division', secondary: 'বৃহৎ করদাতা ইউনিট', disabled: true },
  ];

  const grouped = groupAutocompleteOptionsPreserveOrder(options);
  assert.deepEqual(grouped.map((o) => o.value), ['12345', '12399', '22901']);

  assert.deepEqual(matchAutocompleteOptions(grouped, '').map((o) => o.value), ['12345', '12399', '22901']);
  assert.deepEqual(matchAutocompleteOptions(grouped, '22901').map((o) => o.value), ['22901']);
  assert.deepEqual(matchAutocompleteOptions(grouped, 'zone-02').map((o) => o.value), ['22901']);
  assert.deepEqual(matchAutocompleteOptions(grouped, 'চট্টগ্রাম').map((o) => o.value), ['22901']);
  assert.deepEqual(matchAutocompleteOptions(grouped, 'Dhaka Division').map((o) => o.value), ['12345', '12399']);
  assert.deepEqual(matchAutocompleteOptions(grouped, '   circle 04  ').map((o) => o.value), ['12345']);

  assert.equal(findSelectedAutocompleteOption(grouped, '12345')?.label, 'Tax Zone 01, Dhaka');
  assert.equal(findSelectedAutocompleteOption(grouped, ''), null);
  assert.equal(findSelectedAutocompleteOption(grouped, 'unknown'), null);
});

test('AppAutocomplete renders combobox, validation, loading, readOnly, disabled, EN/BN, and light/dark themes', () => {
  const options: AppAutocompleteOption[] = [
    { value: '12345', label: 'Tax Zone 01, Dhaka', group: 'Dhaka', secondary: 'কর অঞ্চল ০১' },
    { value: '22901', label: 'Tax Zone 02, Chattogram', group: 'Chattogram', secondary: 'কর অঞ্চল ০২', disabled: true },
  ];

  for (const mode of ['light', 'dark'] as const) {
    for (const lang of ['en', 'bn'] as const) {
      const html = renderWithProviders(
        <AppAutocomplete
          label="Tax Zone"
          ariaLabel="Tax Zone selector"
          value="12345"
          onChange={() => {}}
          options={options}
          required
          loading
          helperText="Select your circle"
          publicCapability="public_help_question"
        />,
        mode,
        lang
      );
      assert.match(html, /role="combobox"/);
      assert.match(html, /value="Tax Zone 01, Dhaka"/);
      assert.match(html, /role="progressbar"/);
      assert.match(html, /Select your circle/);

      const readOnlyHtml = renderWithProviders(
        <AppAutocomplete label="Tax Zone" value="12345" onChange={() => {}} options={options} readOnly error />,
        mode,
        lang
      );
      assert.match(readOnlyHtml, /Mui-readOnly/);
      assert.match(readOnlyHtml, /aria-readonly="true"/);
      assert.match(readOnlyHtml, /aria-invalid="true"/);

      const disabledHtml = renderWithProviders(
        <AppAutocomplete label="Tax Zone" value={null} onChange={() => {}} options={options} disabled />,
        mode,
        lang
      );
      assert.match(disabledHtml, /disabled=""/);
    }
  }
});

test('Segmented TIN helpers preserve leading zeros, configurable length, masking, paste caret, and numeric-only suggestions', () => {
  assert.equal(sanitizeIdentifierDigits('0123-4567-8901-99', 12), '012345678901');
  assert.equal(sanitizeIdentifierDigits('001234567890199', 13), '0012345678901');
  assert.equal(parsePastedIdentifierDigits(' 0123 4567 8901 ', 12), '012345678901');

  assert.deepEqual(insertDigitsAtRange('01299567', 3, 5, '34', 12), {
    nextValue: '01234567',
    nextCaretIndex: 5,
  });
  assert.deepEqual(resolveTinPasteUpdate('01299567', '34', 3, 5, 12), {
    nextValue: '01234567',
    nextCaretIndex: 5,
    activeDigit: 5,
  });
  assert.deepEqual(resolveTinPasteUpdate('012', '0123-4567-8901', 1, 1, 12), {
    nextValue: '012345678901',
    nextCaretIndex: 12,
    activeDigit: 11,
  });
  assert.deepEqual(replaceDigitAtFullLength('012345678901', 0, '9', 12), {
    nextValue: '912345678901',
    nextCaretIndex: 1,
  });
  assert.deepEqual(replaceDigitAtFullLength('012345678901', 11, '7', 12), {
    nextValue: '012345678907',
    nextCaretIndex: 12,
  });
  assert.equal(replaceDigitAtFullLength('012345678901', 12, '7', 12), null);
  assert.equal(replaceDigitAtFullLength('012345678901', 3, 'a', 12), null);

  assert.equal(isValidNumericSuggestion('012345678901', 12), true);
  assert.equal(isValidNumericSuggestion('01234567890a', 12), false);
  assert.equal(isValidNumericSuggestion('012345', 12), false);

  const mixedSuggestions = ['012345678901', '01234567890a', '882349102384', '0123456789012'];
  assert.deepEqual(filterMatchingTinSuggestions(mixedSuggestions, '01-23', 12), ['012345678901']);
  assert.deepEqual(filterMatchingTinSuggestions(mixedSuggestions, '0123', 13), ['0123456789012']);
  assert.deepEqual(filterMatchingTinSuggestions(mixedSuggestions, '', 12), []);

  assert.equal(maskTinForDisplay('012345678901'), '012*********');
  assert.equal(maskTinForDisplay('12'), '**');
  assert.equal(maskTinForDisplay(''), '');

  const unauthorizedPayload = sanitizeTinResultForDisplay({
    tin: '012345678901',
    name: 'Sample Record',
    classification: 'Individual',
  });
  assert.equal('tin' in unauthorizedPayload, false);
  assert.equal(unauthorizedPayload.maskedTin, '012*********');
  assert.equal(unauthorizedPayload.allowRevealTin, false);

  const authorizedPayload = sanitizeTinResultForDisplay({
    tin: '012345678901',
    name: 'Sample Record',
    allowRevealTin: true,
  });
  assert.equal(authorizedPayload.tin, '012345678901');
  assert.equal(authorizedPayload.allowRevealTin, true);

  assert.deepEqual(validateIdentifierLength('0123456789012', 13), { valid: true });
  assert.deepEqual(validateIdentifierLength('012345678901', 13), { valid: false, reason: 'format' });
  assert.deepEqual(validateIdentifierLength('', 12), { valid: false, reason: 'required' });
});

test('AppTinInput, AppTinLookupField, and AppTinResultCard enforce Cycle 07 masking, reveal defaults, and helper associations', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const lang of ['en', 'bn'] as const) {
      const segmented12Html = renderWithProviders(
        <AppTinInput
          value="012345"
          onChange={() => {}}
          required
          helperText="Enter 12 digits"
          publicCapability="public_help_question"
        />,
        mode,
        lang
      );
      assert.match(segmented12Html, /data-testid="taxpayer-tin-digits"/);
      assert.match(segmented12Html, /inputmode="numeric"/i);
      assert.match(segmented12Html, /value="012345"/);
      assert.match(segmented12Html, /Enter 12 digits/);

      const segmentedMaskedHtml = renderWithProviders(
        <AppTinInput
          masked
          value="012345678901"
          onChange={() => {}}
          publicCapability="public_help_question"
        />,
        mode,
        lang
      );
      assert.match(segmentedMaskedHtml, /type="password"/);
      assert.match(segmentedMaskedHtml, /•/);

      const plainMaskedReadOnlyHtml = renderWithProviders(
        <AppTinInput
          segmented={false}
          masked
          readOnly
          value="012345678901"
          onChange={() => {}}
          publicCapability="public_help_question"
        />,
        mode,
        lang
      );
      assert.match(plainMaskedReadOnlyHtml, /type="password"/);
      assert.match(plainMaskedReadOnlyHtml, /Mui-readOnly/);
      assert.match(plainMaskedReadOnlyHtml, /readonly=""/i);

      const segmented13Html = renderWithProviders(
        <AppTinInput value="00123" onChange={() => {}} maxLength={13} readOnly error />,
        mode,
        lang
      );
      assert.match(segmented13Html, /maxlength="13"/i);
      assert.match(segmented13Html, /aria-readonly="true"/);
      assert.match(segmented13Html, /aria-invalid="true"/);

      const lookupHtml = renderWithProviders(
        <AppTinLookupField
          id="tin-lookup-test"
          heading="Verify TIN"
          value="012345678901"
          onChange={() => {}}
          onSearch={() => {}}
          canSearch
          error
          helperText="TIN lookup error"
          suggestedTins={['012345678901']}
          card
          publicCapability="public_help_question"
        />,
        mode,
        lang
      );
      assert.match(lookupHtml, /data-testid="shared-taxpayer-tin-lookup"/);
      assert.match(lookupHtml, /aria-describedby="tin-lookup-test-helper"/);
      assert.match(lookupHtml, /id="tin-lookup-test-helper"/);
      assert.match(lookupHtml, /role="alert"/);
      assert.match(lookupHtml, new RegExp(lang === 'bn' ? 'খুঁজুন' : 'Search'));
      assert.match(lookupHtml, /role="combobox"/);

      const lockedPayload = sanitizeTinResultForDisplay({
        tin: '012345678901',
        name: 'Sample Record',
        classification: 'Individual',
      });
      const defaultLockedResultHtml = renderWithProviders(
        <AppTinResultCard
          {...lockedPayload}
          testId="taxpayer-tin-result"
          canAdd
          onAdd={() => {}}
          publicCapability="public_help_question"
        />,
        mode,
        lang
      );
      assert.match(defaultLockedResultHtml, /data-testid="taxpayer-tin-result"/);
      assert.match(defaultLockedResultHtml, /012\*{9}/);
      assert.doesNotMatch(defaultLockedResultHtml, /012345678901/);
      assert.doesNotMatch(defaultLockedResultHtml, /টিআইএন দেখুন|Reveal TIN/);
      assert.match(defaultLockedResultHtml, new RegExp(lang === 'bn' ? 'করদাতা যোগ করুন' : 'Add taxpayer'));

      const authorizedResultHtml = renderWithProviders(
        <AppTinResultCard
          {...sanitizeTinResultForDisplay({
            tin: '012345678901',
            name: 'Sample Record',
            allowRevealTin: true,
          })}
          testId="taxpayer-tin-result-auth"
          publicCapability="public_help_question"
        />,
        mode,
        lang
      );
      assert.match(authorizedResultHtml, new RegExp(lang === 'bn' ? 'টিআইএন দেখুন' : 'Reveal TIN'));
    }
  }
});

test('IF01-IF13 & W001-W132: Unified MUI Outlined Medium (56px / 8px radius, 12px login exception) and exact V1 UX/UI writing parity', async () => {
  const { FORM_TOKENS, MODAL_TOKENS } = await import('../theme/spacingAndShape');
  const { AppDateField, AppDateLocalizationProvider, AppDatePicker } = await import('../dates');
  const { en: homeEn } = await import('../../features/home/i18n/en');
  const { bn: homeBn } = await import('../../features/home/i18n/bn');
  const { enTranslation } = await import('../../i18n/en');
  const { bnTranslation } = await import('../../i18n/bn');
  const { paymentRemarksLimitMessage } = await import('../../shared/challanRemarks');
  const { UNSOLICITED_REPORT_REASONS } = await import('../../shared/unsolicitedReportsLogic');
  const { PROFILE_24_FIELD_MANIFEST } = await import('../../features/profile/profileTypes');
  const { HOME_HELP_GUIDE_BASICS } = await import('../../shared/publicContent/publicHomeHelpBasics');
  const { PUBLIC_GLOSSARY_TERMS } = await import('../../shared/publicContent/publicGlossaryData');
  const { FINANCIAL_LEDGER_FILTERS, LEDGER_CATEGORIES } = await import('../../features/history/historyLedgerTypes');

  // IF01-IF03: Unified MUI Outlined Medium tokens + global shape isolation
  assert.equal(FORM_TOKENS.heightMedium, 56);
  assert.equal(FORM_TOKENS.borderRadius, 8);
  assert.equal(FORM_TOKENS.loginBorderRadius, 12);
  assert.equal(MODAL_TOKENS.controlRadius, 12);
  for (const mode of ['light', 'dark'] as const) {
    const theme = getTheme(mode);
    assert.equal(theme.shape.borderRadius, 12);
  }

  // IF04-IF07 & W132: Standard single-line wrappers default to Medium (no MuiInputBase-sizeSmall)
  const mediumControlsHtml = renderWithProviders(
    <AppDateLocalizationProvider>
      <div>
        <AppTextField label="Standard Text" value="abc" />
        <AppAutocomplete label="Standard Autocomplete" value={null} onChange={() => {}} options={[{ value: '1', label: 'One' }]} />
        <AppSelectField label="Standard Select" value="1" options={[{ value: '1', label: 'One' }]} />
        <AppDateField label="Standard Date" value="2026-12-06" onChange={() => {}} />
        <AppDatePicker label="Standard DatePicker" value="2026-12-06" onChange={() => {}} />
        <AppSearchField label="Standard Search" value="" />
        <AppNumberField label="Standard Number" value="123" />
        <AppCurrencyField label="Standard Currency" value="500" />
        <AppPasswordField label="Standard Password" value="secret" />
      </div>
    </AppDateLocalizationProvider>
  );
  assert.doesNotMatch(mediumControlsHtml, /class="[^"]*MuiInputBase-sizeSmall/);
  assert.match(mediumControlsHtml, /class="[^"]*MuiOutlinedInput-root/);

  // W001, W002, W005, W025, W026, W030, W032, W066, W067, W077, W078, W112: Exact V1 EN/BN dictionary parity
  assert.equal(homeEn.payTax, 'Pay income tax');
  assert.equal(homeBn.payTax, 'আয়কর পরিশোধ করুন');
  assert.match(homeEn.find.noRecordHint, /or log in to see all your payments\./);
  assert.equal(enTranslation.history, 'Payments & activity');
  assert.equal(enTranslation.payAgain, 'Pay again');
  assert.equal(enTranslation.addBeneficiary, 'Add beneficiary');
  assert.equal(enTranslation.searchHistoryLabel, 'Search payments');
  assert.equal(enTranslation.noNotificationsTitle, 'No notifications yet.');
  assert.equal(enTranslation.applyForCorrection, 'Apply for correction');
  assert.equal(bnTranslation.beneficiaries, 'উপকারভোগী');
  assert.equal(bnTranslation.addBeneficiary, 'উপকারভোগী যোগ করুন');
  assert.equal(bnTranslation.noNotificationsTitle, 'এখনো কোনো বিজ্ঞপ্তি নেই।');
  assert.equal(bnTranslation.father, 'বাবা');
  assert.equal(bnTranslation.mother, 'মা');
  assert.equal(bnTranslation.siblings, 'ভাইবোন');
  assert.equal(bnTranslation.son, 'ছেলে');
  assert.equal(bnTranslation.daughter, 'মেয়ে');

  // W047, W060, W062, W064, W090, W091, W096-W100, W118
  assert.equal(
    paymentRemarksLimitMessage('en'),
    'Maximum 450 characters allowed. Shorten the remarks to 450 characters or fewer.'
  );
  assert.equal(UNSOLICITED_REPORT_REASONS[0].labelBn, 'আমি এই পেমেন্টটি শনাক্ত করতে পারছি না।');
  assert.equal(UNSOLICITED_REPORT_REASONS[1].labelBn, 'আমি এই পেমেন্টের অনুমোদন দিইনি।');
  assert.equal(UNSOLICITED_REPORT_REASONS[2].labelBn, 'পেমেন্টের তথ্য সঠিক নয়।');
  assert.equal(PROFILE_24_FIELD_MANIFEST.find((f) => f.key === 'localTaxpayer')?.labelBn, 'স্থানীয় করদাতা');
  assert.equal(HOME_HELP_GUIDE_BASICS[0].description[1], 'কর পরিশোধের আগে যা যাচাই করবেন।');
  assert.equal(PUBLIC_GLOSSARY_TERMS.find((t) => t.id === 'term-tin')?.definition.bn, 'আয়কর পরিশোধ, প্রাপক, উপকারভোগী ও রসিদ নির্ধারণে ব্যবহৃত ১২ সংখ্যার করদাতা নিবন্ধন নম্বর।');
  assert.equal(PUBLIC_GLOSSARY_TERMS.find((t) => t.id === 'term-ay')?.term.bn, 'করবর্ষ');
  assert.equal(PUBLIC_GLOSSARY_TERMS.find((t) => t.id === 'term-ay')?.definition.en, 'The tax year (such as 2026-2027) to which a payment applies. Selecting a year other than the current year requires confirmation.');
  assert.equal(PUBLIC_GLOSSARY_TERMS.find((t) => t.id === 'term-ay')?.definition.bn, 'যে নির্ধারিত করবর্ষের বিপরীতে কর পরিশোধ করা হয় (যেমন ২০২৬-২০২৭)। বর্তমান বছর ভিন্ন হলে পৃথক সম্মতি লাগে।');
  assert.equal(FINANCIAL_LEDGER_FILTERS.find((f) => f.key === 'payments')?.bn, 'পেমেন্টের ধাপসমূহ');
  assert.equal(LEDGER_CATEGORIES.find((f) => f.key === 'payments')?.bn, 'পেমেন্টের ধাপসমূহ');
});

test('FI01-FI16: Outlined fields keep empty unfocused labels inside (even with startAdornment), float when filled, and apply centralized auth/adornment classes across light/dark and EN/BN', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const lang of ['en', 'bn'] as const) {
      const emptySearchHtml = renderWithProviders(
        <AppSearchField label={lang === 'bn' ? 'অনুসন্ধান করুন' : 'Search payments'} value="" />,
        mode,
        lang
      );
      assert.match(emptySearchHtml, /taxpay-field-adorned-start/);
      assert.match(emptySearchHtml, /<label[^>]*data-shrink="false"/);
      assert.doesNotMatch(emptySearchHtml, /<label[^>]*data-shrink="true"/);

      const filledSearchHtml = renderWithProviders(
        <AppSearchField label={lang === 'bn' ? 'অনুসন্ধান করুন' : 'Search payments'} value="SOHO-2026" onClear={() => {}} />,
        mode,
        lang
      );
      assert.match(filledSearchHtml, /<label[^>]*data-shrink="true"/);

      const emptyCurrencyHtml = renderWithProviders(
        <AppCurrencyField label={lang === 'bn' ? 'দানের পরিমাণ' : 'Gift amount'} value="" />,
        mode,
        lang
      );
      assert.match(emptyCurrencyHtml, /taxpay-field-currency-adorned/);
      assert.match(emptyCurrencyHtml, /<label[^>]*data-shrink="false"/);

      const filledCurrencyHtml = renderWithProviders(
        <AppCurrencyField label={lang === 'bn' ? 'দানের পরিমাণ' : 'Gift amount'} value="5000" />,
        mode,
        lang
      );
      assert.match(filledCurrencyHtml, /<label[^>]*data-shrink="true"/);

      const emptyAuthPasswordHtml = renderWithProviders(
        <AppPasswordField label={lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'} value="" surfaceVariant="auth" />,
        mode,
        lang
      );
      assert.match(emptyAuthPasswordHtml, /taxpay-field-auth/);
      assert.match(emptyAuthPasswordHtml, /<label[^>]*data-shrink="false"/);
    }
  }
});

test('P1 UserIdComboboxField renders native MUI outlined auth combobox with accessible listbox wiring', async () => {
  const { UserIdComboboxField } = await import('../../features/account/UserIdComboboxField');
  const html = renderWithProviders(
    <UserIdComboboxField
      identifier=""
      fieldError=""
      onChangeIdentifier={() => {}}
      onFillDemo={() => {}}
    />
  );
  assert.match(html, /role="combobox"/);
  assert.match(html, /aria-autocomplete="list"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /taxpay-field-auth/);
  assert.match(html, /taxpay-field-adorned-start/);
  assert.doesNotMatch(html, /MuiInputBase-sizeSmall/);
});

test('P1 formComponents and AppTextField handle actual autofill shrink/notch and return label inside after clearing and blurring', async () => {
  for (const mode of ['light', 'dark'] as const) {
    const theme = getTheme(mode);
    const textFieldRoot = theme.components?.MuiTextField?.styleOverrides?.root as Record<string, unknown>;
    const outlinedRoot = theme.components?.MuiOutlinedInput?.styleOverrides?.root as Record<string, unknown>;
    assert.ok(textFieldRoot, `${mode} theme must define MuiTextField root overrides`);
    assert.ok(outlinedRoot, `${mode} theme must define MuiOutlinedInput root overrides`);
    assert.ok(outlinedRoot['& .MuiOutlinedInput-input:-webkit-autofill'], `${mode} theme must define webkit-autofill contrast rule`);
    assert.ok(textFieldRoot['&:has(input:-webkit-autofill) .MuiInputLabel-outlined:not(.MuiInputLabel-shrink)'], `${mode} theme must float unshrunk labels on autofill`);
    assert.ok(textFieldRoot['&:has(input:-webkit-autofill) .MuiOutlinedInput-notchedOutline legend'], `${mode} theme must open border notch legend on autofill`);
  }

  const { UserIdComboboxField } = await import('../../features/account/UserIdComboboxField');
  const emptyLoginHtml = renderWithProviders(
    <UserIdComboboxField identifier="" fieldError="" onChangeIdentifier={() => {}} onFillDemo={() => {}} />
  );
  assert.match(emptyLoginHtml, /<label[^>]*data-shrink="false"/);
  const filledLoginHtml = renderWithProviders(
    <UserIdComboboxField identifier="user1" fieldError="" onChangeIdentifier={() => {}} onFillDemo={() => {}} />
  );
  assert.match(filledLoginHtml, /<label[^>]*data-shrink="true"/);

  // Uncontrolled defaultValue starts shrunk; empty uncontrolled starts inside; caller onAnimationStart is preserved cleanly
  const uncontrolledFilledHtml = renderWithProviders(
    <AppTextField
      label="Reference note"
      defaultValue="SOHO-2026-98124"
      onAnimationStart={() => {}}
      slotProps={{ input: { startAdornment: <span>#</span> } }}
    />
  );
  assert.match(uncontrolledFilledHtml, /taxpay-field-adorned-start/);
  assert.match(uncontrolledFilledHtml, /<label[^>]*data-shrink="true"/);

  const uncontrolledEmptyHtml = renderWithProviders(
    <AppTextField
      label="Reference note"
      defaultValue=""
      onAnimationStart={() => {}}
      slotProps={{ input: { startAdornment: <span>#</span> } }}
    />
  );
  assert.match(uncontrolledEmptyHtml, /taxpay-field-adorned-start/);
  assert.match(uncontrolledEmptyHtml, /<label[^>]*data-shrink="false"/);

  // Programmatically cleared controlled field renders unshrunk
  const controlledClearedHtml = renderWithProviders(
    <AppTextField
      label="Payer note"
      value=""
      onChange={() => {}}
      onAnimationStart={() => {}}
      slotProps={{ input: { startAdornment: <span>@</span> } }}
    />
  );
  assert.match(controlledClearedHtml, /<label[^>]*data-shrink="false"/);
});

test('P1/P2 resolveTinDirectoryLookup and TIN lookup cards render single semantic retry alert (>=44px) and succeed on retry', async () => {
  const { resolveTinDirectoryLookup, SIM_TIN_LOOKUP_FAIL_ONCE_KEY } = await import('../../shared/taxpayerDirectory');
  const { AllTaxTinLookupCard } = await import('../../features/payments/components/AllTaxTinLookupCard');
  const { AllTaxGuestPayerTinBox } = await import('../../features/payments/components/AllTaxGuestPayerTinBox');
  const store = new Map<string, string>([[SIM_TIN_LOOKUP_FAIL_ONCE_KEY, '1']]);
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      removeItem: (k: string) => { store.delete(k); },
    },
  };
  try {
    const first = resolveTinDirectoryLookup({
      rawTin: '992384102938',
      isAuthenticated: true,
      beneficiaries: [],
      lang: 'en',
    });
    assert.equal(first.status, 'unavailable');
    const retry = resolveTinDirectoryLookup({
      rawTin: '992384102938',
      isAuthenticated: true,
      beneficiaries: [],
      lang: 'en',
    });
    assert.equal(retry.status, 'found');
    if (retry.status === 'found') {
      assert.equal(retry.record.tin, '992384102938');
    }

    const cardHtml = renderWithProviders(
      <AllTaxTinLookupCard
        isAuthenticated
        userTin="882349102384"
        beneficiaries={[]}
        selectedTaxpayers={[]}
        onAddTaxpayer={() => {}}
        onErrorMsg={() => {}}
      />
    );
    assert.match(cardHtml, /data-testid="alltax-tin-lookup-box"/);
    assert.doesNotMatch(cardHtml, /border-amber|bg-amber/);

    const guestHtml = renderWithProviders(
      <AllTaxGuestPayerTinBox
        guestPayerTin="882349102384"
        confirmedGuestPayer={null}
        onChangeGuestPayerTin={() => {}}
        onConfirmGuestPayer={() => {}}
      />
    );
    assert.match(guestHtml, /data-testid="alltax-guest-payer-tin-box"/);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Rev35-UI / Rev36-UI Step 2A: AppIdentityCard unifies selected/confirmed identity presentation across All Tax, Own Profile, Guest Payer, Gift Tax, and Travel Tax (EN & BN)', async () => {
  const { AllTaxSummaryRail } = await import('../../features/payments/components/AllTaxSummaryRail');
  const { AllTaxOwnAndSavedTaxpayers } = await import('../../features/payments/components/AllTaxOwnAndSavedTaxpayers');
  const { AllTaxGuestPayerTinBox } = await import('../../features/payments/components/AllTaxGuestPayerTinBox');
  const { GiftTaxPartiesStep } = await import('../../features/gift-tax/components/GiftTaxPartiesStep');
  const { GiftTaxRightRailExtras } = await import('../../features/gift-tax/components/GiftTaxRightRailExtras');
  const { TravelPassengerRail } = await import('../../features/travel-tax/components/TravelPassengerRail');
  const { TravelPassengerStep } = await import('../../features/travel-tax/components/TravelPassengerStep');

  for (const lang of ['en', 'bn'] as const) {
    await i18n.changeLanguage(lang);

    const primitiveHtml = renderWithProviders(
      <AppIdentityCard
        testId="canonical-identity-demo"
        identityDomain="all-tax"
        tone="primary"
        titleIcon={<span data-testid="demo-title-icon">*</span>}
        title="Md. Rafiqul Islam"
        identifierTag="882*********"
        metaLines={['Own Account']}
        footer={<span>Extra footer</span>}
      />,
      'light',
      lang
    );
    assert.match(primitiveHtml, /data-testid="canonical-identity-demo"/);
    assert.match(primitiveHtml, /data-identity-card="canonical"/);
    assert.match(primitiveHtml, /data-identity-domain="all-tax"/);
    assert.match(primitiveHtml, /flex items-center gap-1\.5/);
    assert.match(primitiveHtml, /data-testid="demo-title-icon"/);
    assert.match(primitiveHtml, /882\*\*\*\*\*\*\*\*\*/);
    assert.match(primitiveHtml, /Extra footer/);

    const ownProfileHtml = renderWithProviders(
      <AllTaxOwnAndSavedTaxpayers
        userTin="882349102384"
        userName="Md. Rafiqul Islam"
        userCircle="Circle 04"
        userTaxpayerType="Individual"
        beneficiaries={[]}
        selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }]}
        onAddSelf={() => {}}
        onToggleBeneficiary={() => {}}
        onToggleAllBeneficiaries={() => {}}
        onRequestRemoveTaxpayer={() => {}}
        onManageBeneficiaries={() => {}}
      />,
      'light',
      lang
    );
    assert.match(ownProfileHtml, /data-testid="alltax-own-taxpayer-card"/);
    assert.match(ownProfileHtml, /data-identity-card="canonical"/);
    assert.match(ownProfileHtml, /data-identity-domain="all-tax"/);
    assert.match(ownProfileHtml, /882\*\*\*\*\*\*\*\*\*/);
    assert.doesNotMatch(ownProfileHtml, /882349102384/);
    assert.match(ownProfileHtml, /flex items-center gap-1\.5/);

    const allTaxRailHtml = renderWithProviders(
      <AllTaxSummaryRail
        selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }]}
        headRows={[]}
        automaticScope="own"
        canRemoveTaxpayer
        onRequestRemoveTaxpayer={() => {}}
      />,
      'light',
      lang
    );
    assert.match(allTaxRailHtml, /data-identity-card="canonical"/);
    assert.match(allTaxRailHtml, /data-identity-domain="all-tax"/);
    assert.match(allTaxRailHtml, /882\*\*\*\*\*\*\*\*\*/);
    assert.doesNotMatch(allTaxRailHtml.replace(/<[^>]+>/g, ' '), /882349102384/);

    const guestPayerHtml = renderWithProviders(
      <AllTaxGuestPayerTinBox
        guestPayerTin=""
        confirmedGuestPayer={{ tin: '991234567890', name: 'Tasnim Chowdhury' }}
        onChangeGuestPayerTin={() => {}}
        onConfirmGuestPayer={() => {}}
      />,
      'light',
      lang
    );
    assert.match(guestPayerHtml, /data-testid="alltax-guest-payer-confirmed"/);
    assert.match(guestPayerHtml, /data-identity-card="canonical"/);
    assert.match(guestPayerHtml, /data-identity-domain="guest-payer"/);
    assert.match(guestPayerHtml, /991\*\*\*\*\*\*\*\*\*/);
    assert.doesNotMatch(guestPayerHtml, /991234567890/);

    const giftPartiesHtml = renderWithProviders(
      <GiftTaxPartiesStep
        donor={{ tin: '882349102384', name: 'Md. Rafiqul Islam' }}
        donee={{ tin: '992384102938', name: 'Mrs. Fatema Begum' }}
        donorTinInput=""
        doneeTinInput=""
        donorLookupResult={null}
        doneeLookupResult={null}
        donorLookupError=""
        doneeLookupError=""
        relationship="Mother"
        relationshipTag=""
        undoParty={null}
        errors={{}}
        onChangeDonorTin={() => {}}
        onChangeDoneeTin={() => {}}
        onSearchDonor={() => {}}
        onSearchDonee={() => {}}
        onAddDonor={() => {}}
        onAddDonee={() => {}}
        onEditParty={() => {}}
        onRemoveParty={() => {}}
        onUndoRemove={() => {}}
        onSelectRelationship={() => {}}
        onChangeRelationshipTag={() => {}}
        onNext={() => {}}
      />,
      'light',
      lang
    );
    assert.equal((giftPartiesHtml.match(/data-identity-card="canonical"/g) ?? []).length, 2);
    assert.match(giftPartiesHtml, /data-identity-domain="gift-tax"/);
    assert.match(giftPartiesHtml, /M\*\* R\*\*\*\*\*\* I\*\*\*\*/);
    assert.doesNotMatch(giftPartiesHtml, /882349102384|992384102938/);

    const giftRailHtml = renderWithProviders(
      <GiftTaxRightRailExtras
        donor={{ tin: '882349102384', name: 'Md. Rafiqul Islam' }}
        donee={{ tin: '992384102938', name: 'Mrs. Fatema Begum' }}
        relationship="Mother"
        relationshipTag=""
        giftDate="2026-04-12"
        assessmentYear="2026-2027"
        undoParty={null}
        onEditParty={() => {}}
        onRemoveParty={() => {}}
        onUndoRemove={() => {}}
      />,
      'light',
      lang
    );
    assert.equal((giftRailHtml.match(/data-identity-card="canonical"/g) ?? []).length, 2);
    assert.match(giftRailHtml, /data-identity-domain="gift-tax"/);

    const travelContextHtml = renderWithProviders(
      <TravelPassengerStep
        confirmedPassengers={[]}
        draft={{ id: 'd1', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
        entryOpen={false}
        editingId={null}
        errors={{}}
        isAuthenticated
        taxpayerName="Md. Rafiqul Islam"
        taxpayerTin="882349102384"
        onChangeDraft={() => {}}
        onCheckBdPassport={() => {}}
        onConfirmPassenger={() => {}}
        onOpenAddAnother={() => {}}
        onCancelEntry={() => {}}
        onSaveDraft={() => {}}
        onProceed={() => {}}
      />,
      'light',
      lang
    );
    assert.match(travelContextHtml, /data-testid="travel-taxpayer-context"/);
    assert.match(travelContextHtml, /data-identity-card="canonical"/);
    assert.match(travelContextHtml, /data-identity-domain="travel-tax"/);
    assert.match(travelContextHtml, /882\*\*\*\*\*\*\*\*\*/);
    assert.doesNotMatch(travelContextHtml, /882349102384/);

    const travelRailHtml = renderWithProviders(
      <TravelPassengerRail
        confirmedPassengers={[
          {
            id: 'p-1',
            passengerName: 'Farhana Karim',
            passportType: 'BD',
            passportNumber: 'A12345678',
            passportMasked: 'A****5678',
            nationality: 'Bangladesh',
            dob: '1992-05-10',
            needsRevalidation: true,
          },
        ]}
        onEditConfirmed={() => {}}
        onRemoveConfirmed={() => {}}
      />,
      'light',
      lang
    );
    assert.match(travelRailHtml, /data-testid="travel-rail-passenger-0"/);
    assert.match(travelRailHtml, /data-identity-card="canonical"/);
    assert.match(travelRailHtml, /data-identity-domain="travel-tax"/);
    assert.match(travelRailHtml, /Farhana Karim/);
    assert.match(travelRailHtml, /BD · A\*\*\*\*5678/);
    assert.match(travelRailHtml, lang === 'bn' ? /পাসপোর্ট পুনঃযাচাই প্রয়োজন/ : /Revalidate Passport/);
  }
  await i18n.changeLanguage('en');
});

test('AppTinLookupField enforces V1 3-state action button (disabled | search | clear)', () => {
  assert.equal(resolveTinSearchActionState({ canSearch: false, locked: false, resultShown: false }), 'disabled');
  assert.equal(resolveTinSearchActionState({ canSearch: true, locked: true, resultShown: true }), 'disabled');
  assert.equal(resolveTinSearchActionState({ canSearch: true, locked: false, resultShown: false }), 'search');
  assert.equal(resolveTinSearchActionState({ canSearch: true, locked: false, resultShown: true }), 'clear');

  for (const lang of ['en', 'bn'] as const) {
    const clearHtml = renderWithProviders(
      <AppTinLookupField
        id="tin-clear-state"
        value="012345678901"
        onChange={() => {}}
        onClear={() => {}}
        onSearch={() => {}}
        canSearch
        resultShown
        publicCapability="public_help_question"
      />,
      'light',
      lang
    );
    assert.match(clearHtml, /data-testid="tin-lookup-clear-btn"/);
    assert.match(clearHtml, new RegExp(lang === 'bn' ? 'মুছুন' : 'Clear'));
    assert.doesNotMatch(clearHtml, new RegExp(lang === 'bn' ? '>খুঁজুন<' : '>Search<'));
  }
});



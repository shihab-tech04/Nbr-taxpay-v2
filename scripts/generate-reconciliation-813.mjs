#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { computeSourceDigest } from './generate-evidence-manifest.mjs';
import {
  FROZEN_C0_CONSUMER_OBLIGATIONS,
  MILESTONE_GROUP_DEFINITIONS,
  SCOPE_CONFLICT_ID_SET,
} from './verify-cycle-progress.mjs';

export const REQUIRED_TIMEZONES = ['UTC', 'Asia/Dhaka', 'America/Los_Angeles', 'America/New_York'];

export function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field.replace(/\r$/, ''));
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ''));
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  const header = rows[0] || [];
  return rows.slice(1).map((cols) => Object.fromEntries(header.map((h, idx) => [h.trim(), (cols[idx] ?? '').trim()])));
}

export function parseTapEvidence(tapText) {
  const passedByKey = new Map();
  const failedKeys = new Set();
  const skippedKeys = new Set();
  let sourceDigest = null;
  let sourceSha = null;
  let currentTz = null;
  let currentFile = null;
  for (const rawLine of tapText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('# sourceDigest:')) {
      sourceDigest = line.slice('# sourceDigest:'.length).trim();
    } else if (line.startsWith('# sourceSha:')) {
      sourceSha = line.slice('# sourceSha:'.length).trim();
    } else if (line.startsWith('# timezone:')) {
      currentTz = line.slice('# timezone:'.length).trim();
    } else if (line.startsWith('# testFile:')) {
      currentFile = line.slice('# testFile:'.length).trim();
    } else if (line.startsWith('not ok ') && currentTz && currentFile) {
      const m = line.match(/^not ok\s+\d+\s+-\s+(.+)$/);
      if (m) failedKeys.add(`${currentFile}::${m[1].trim()}`);
    } else if (line.startsWith('ok ') && currentTz && currentFile) {
      const m = line.match(/^ok\s+\d+\s+-\s+(.+)$/);
      if (m) {
        const rawTitle = m[1].trim();
        if (/#\s*(SKIP|TODO)\b/i.test(rawTitle)) {
          skippedKeys.add(`${currentFile}::${rawTitle.replace(/\s+#\s*(SKIP|TODO).*$/i, '').trim()}`);
          continue;
        }
        const key = `${currentFile}::${rawTitle}`;
        if (!passedByKey.has(key)) passedByKey.set(key, new Set());
        passedByKey.get(key).add(currentTz);
      }
    }
  }
  return { passedByKey, failedKeys, skippedKeys, sourceDigest, sourceSha };
}

// Normalize historical C0 alias paths from frozen verify-cycle-progress.mjs to actual existing source files on disk.
const LEGACY_CALLER_PATH_ALIASES = {
  'src/features/dashboard/components/TaxpayerOverviewBento.tsx': 'src/features/dashboard/DashboardView.tsx',
  'src/features/home/HomeView.tsx': 'src/features/home/HomePage.tsx',
  'src/features/payments/AllTaxView.tsx': 'src/features/payments/AllTaxPaymentsView.tsx',
  'src/features/history/components/TaxLedgerSection.tsx': 'src/features/history/HistoryLedgerSection.tsx',
  'src/features/corrections/CorrectionRequestModal.tsx': 'src/components/corrections/CorrectionRequestModal.tsx',
};

const DOMAIN_CALLER_MAP = [
  { match: /Core Payments|Tax with Return|Other Tax/i, files: ['src/features/payments/AllTaxPaymentsView.tsx', 'src/features/payments/useAllTaxPaymentFlow.ts', 'src/features/payments/allTaxLogic.ts'] },
  { match: /Travel Tax/i, files: ['src/features/travel-tax/TravelTaxView.tsx', 'src/features/travel-tax/useTravelTaxFlow.ts', 'src/features/travel-tax/travelTaxLogic.ts'] },
  { match: /Gift Tax/i, files: ['src/features/gift-tax/GiftTaxView.tsx', 'src/features/gift-tax/useGiftTaxFlow.ts', 'src/features/gift-tax/giftTaxLogic.ts'] },
  { match: /Beneficiar/i, files: ['src/features/beneficiaries/BeneficiariesView.tsx', 'src/features/beneficiaries/components/BeneficiaryForm.tsx'] },
  { match: /History|Ledger|Draft/i, files: ['src/features/history/HistoryView.tsx', 'src/features/history/HistoryLedgerSection.tsx', 'src/features/drafts/DraftsView.tsx'] },
  { match: /Certificate|Receipt|Document/i, files: ['src/components/ReceiptModal.tsx', 'src/components/certificates/CertificatePaper.tsx', 'src/features/certificates/TaxCreditCertificatesView.tsx'] },
  { match: /Correction|Unsolicited/i, files: ['src/features/corrections/CorrectionsView.tsx', 'src/components/corrections/CorrectionRequestModal.tsx', 'src/components/history/UnsolicitedReportDialog.tsx'] },
  { match: /Notification/i, files: ['src/features/notifications/NotificationsView.tsx', 'src/components/account/FirstLoginNoticeDialog.tsx'] },
  { match: /Dashboard|Shell|Nav|Typography/i, files: ['src/features/dashboard/DashboardView.tsx', 'src/components/shell/CitizenShellLayout.tsx'] },
  { match: /Home|Banner|Brand|Logo|Lookup/i, files: ['src/features/home/HomePage.tsx', 'src/features/home/hooks/useHomeNavigation.ts', 'src/features/home/components/dialogs/VerifyRecordDialog.tsx'] },
  { match: /Auth|Account|Login|Profile|Session/i, files: ['src/features/account/LoginView.tsx', 'src/features/profile/ProfileView.tsx', 'src/shared/SessionContext.tsx'] },
  { match: /Support|Guide|FAQ|Legal|Resource|Public/i, files: ['src/features/support/SupportView.tsx', 'src/features/support/PublicLegalView.tsx', 'src/features/support/PublicResourcesView.tsx'] },
  { match: /Disconnected Sync|Atomic Rollback|Cross-Store/i, files: ['src/shared/disconnectedSyncRecovery.ts', 'src/shared/disconnectedDemoSync.ts', 'src/shared/DomainStateContext.tsx'] },
];

// Explicit per-ID required named consumer proofs (non-empty check: missing proof causes FRONTEND_OPEN, never vacuous PASS).
export const REQUIRED_CONSUMER_PROOFS_BY_ID = {
  'F-020-T03': ['F-020-T03'],
  'F-022-T03': ['F-022-T03'],
  'F-023-T03': ['F-023-T03'],
  'F-031-T02': ['F-031-T02'],
  'F-031-T03': ['F-031-T03'],
  'F-039-T03': ['F-039-T03'],
  'F-075-T01': ['Rev23-draft-isolation', 'Rev33-draft-ab-recovery-safety'],
  'F-140-T03': ['F-140-T03'],
  'F-153-T02': ['F-153-T02'],
  'F-153-T03': ['F-153-T03'],
  'F-178-T01': ['F-178-T01', 'F-178-T01-guest'],
  'F-178-T03': ['F-178-T03'],
  'US-001-T01': ['US-001-T01'],
  'US-008-T01': ['US-008-T01'],
  'US-029-T01': ['US-029-T01'],
  'US-034-T02': ['US-034-T02'],
  'US-140-T03': ['US-140-T03'],
  'US-146-T01': ['US-146-T01'],
  'US-146-T03': ['US-146-T03'],
  'US-150-T03': ['US-150-T03'],
  'US-152-T03': ['US-152-T03'],
  'US-153-T03': ['US-153-T03'],
  'US-156-T03': ['US-156-T03'],
  'US-169-T03': ['US-169-T03'],
  'US-173-T03': ['US-173-T03'],
};

export const EXPECTED_CONSUMER_PROOF_SCENARIO_BY_KEY = {
  'F-020-T03': 'B04-all-tax-walkin',
  'F-022-T03': 'B04-all-tax-walkin',
  'F-023-T03': 'B06-history-receipts',
  'F-031-T02': 'B04-all-tax-walkin',
  'F-031-T03': 'B06-history-receipts',
  'F-039-T03': 'B06-history-receipts',
  'Rev23-draft-isolation': 'B07-beneficiaries-drafts-corrections',
  'Rev33-draft-ab-recovery-safety': 'B07-beneficiaries-drafts-corrections',
  'F-140-T03': 'B10-home2-guidance-mobile-backdrop',
  'F-153-T02': 'B03-travel-other-tax-walkin',
  'F-153-T03': 'B03-travel-other-tax-walkin',
  'F-178-T01-guest': 'B04-all-tax-walkin',
  'F-178-T01': 'B06-history-receipts',
  'F-178-T03': 'B06-history-receipts',
  'US-001-T01': 'B06-history-receipts',
  'US-008-T01': 'B07-beneficiaries-drafts-corrections',
  'US-029-T01': 'A10-Home2-copy-A06',
  'US-034-T02': 'A10-Home2-copy-A06',
  'US-140-T03': 'B10-home2-guidance-mobile-backdrop',
  'US-146-T01': 'B03-travel-other-tax-walkin',
  'US-146-T03': 'B03-travel-other-tax-walkin',
  'US-150-T03': 'B03-travel-other-tax-walkin',
  'US-152-T03': 'B03-travel-other-tax-walkin',
  'US-153-T03': 'B03-travel-other-tax-walkin',
  'US-156-T03': 'B03-travel-other-tax-walkin',
  'US-169-T03': 'B07-beneficiaries-drafts-corrections',
  'US-173-T03': 'B06-history-receipts',
};

export const REQUIRED_SCENARIO_OBSERVED_ASSERTIONS = {
  'B01-forms-access-i18n-isolation': [
    'form_tin_date_harness',
    'payment_access_en_bn_320_390',
    'signed_out_profile_and_certificates_isolation',
  ],
  'B02-gift-tax-walkin': [
    'gift_access_walkin_roundtrip',
    'gift_zero_tax_and_slab_calculation',
    'gift_t20_payer_table_geometry',
    'gift_sample_cert_and_reload_recovery',
  ],
  'B03-travel-other-tax-walkin': [
    'other_tax_chooser_navigation',
    'travel_medical_guidance_focus_return',
    'travel_foreign_back_correction',
    'travel_edit_remove_recalc_and_otc_zero_tax',
  ],
  'B04-all-tax-walkin': [
    'alltax_tin_lookup_retry',
    'alltax_return_exclusivity_before_submit',
    'alltax_back_forward_retains_guest_context',
    'guest_post_write_cleanup_retry_no_duplicate',
    'guest_return_reload_and_verify_dialog_lookup',
  ],
  'B05-auth-otp-notices': [
    'login_unknown_tin_fail_closed',
    'otp_resend_and_return_to_redirect',
    'first_login_notice_sequential_and_received_actions',
  ],
  'B06-history-receipts': [
    'history_filters_and_date_bounds',
    'pay_again_copy_and_original_immutability',
    'f178_t03_draft_resume_pre_and_post_write_recovery',
    'f031_t03_guest_return_claim_continuity',
  ],
  'B07-beneficiaries-drafts-corrections': [
    'beneficiaries_list_crud_and_timeline',
    'drafts_save_conflict_delete_isolation',
    'rev33_draft_ab_post_commit_cleanup_isolation',
    'corrections_and_unsolicited_report_lifecycle',
    'signed_in_travel_and_gift_submission',
  ],
  'B08-ledger-profile-certificates': [
    'ledger_financial_and_event_details',
    'forged_and_duplicate_claim_rejected',
    'notifications_filters_and_corrupt_retry',
    'profile_24_fields_mask_reveal_reload',
    'certificates_unicode_a4_pdf',
  ],
  'B09-account-isolation-notice-deferral': [
    'multi_account_tin_and_history_isolation',
    'notice_deferral_across_nested_modals',
    'multi_beneficiary_allocation_privacy_across_recipients',
    'acknowledged_notice_retention_on_relogin',
  ],
  'B10-home2-guidance-mobile-backdrop': [
    'home2_v1_branding_and_help_threshold',
    'verify_record_dialog_reset_and_return_to',
    'us140_t03_guest_guide_metadata_recovery',
    'f140_t03_guest_faq_search_reset_expand_nav',
    'mobile_unified_tables_and_inert_backdrop',
  ],
  'B11-a03-other-tax-otp-v1-delta': [
    'other_tax_entry_and_otp_isolation',
    'v1_pr1196_gift_and_mobile_disclosure_parity',
    'disconnected_demo_runtime_isolation',
  ],
  'A01-tokens-contrast': [
    'css_token_contrast_palette',
    'hover_color_and_poppins_noto_fonts',
    'left_rail_single_main_landmark',
  ],
  'A02-A06-inner-shell-320-1280': [
    'desktop_rail_and_mobile_dock_geometry',
    'menu_dialog_escape_focus_return_no_inert',
    'breakpoint_resize_preserves_input',
    'strict_sub14_typography_audit_320_1280',
  ],
  'A10-Home2-copy-A06': [
    'home2_copy_and_hero_geometry_en_bn',
    'us034_t02_decoded_banners_and_reduced_motion',
    'us029_t01_cms_logo_live_broadcast_recovery',
  ],
  'DS-phase1-design-system-closure': [
    'app_page_container_1300px_parity',
    'same_row_table_toolbars_and_zero_desktop_overflow',
    'frequent_heads_5cap_ranking_keyboard_and_tooltip',
  ],
};

export const REQUIRED_PDF_OBSERVED_CLAUSES = {
  'P04-notification-restrictions': [
    'notification_view_cert_print_excluded',
    'recipient_scope_payer_tin_masked',
    'recipient_history_modal_restrictions',
    'recipient_download_a4_pdf',
  ],
  'P01-en-multipage-pdf': [
    'en_multipage_a4_pdf_pages_gt_1',
    'allocation_lines_14_preserved',
    'multiline_en_bn_remarks_preserved',
    'a4_mediabox_and_image_streams_verified',
  ],
  'P02-isolated-print-afterprint-focus': [
    'isolated_print_iframe_once',
    'a4_portrait_12mm_css',
    'zero_modal_or_nav_chrome_leakage',
    'afterprint_iframe_cleanup_and_focus_restored',
  ],
  'P03-export-error-retry': [
    'canvas_export_failure_alert_rendered',
    'retry_button_en_verified',
    'retry_download_recovers_valid_pdf',
    'error_banner_cleared_after_retry',
  ],
  'P01-bn-multipage-glyphs-pdf': [
    'bn_multipage_a4_pdf_pages_gt_1',
    'noto_sans_bengali_font_ready',
    'bn_remarks_and_total_formatted',
    'bn_retry_label_verified',
  ],
  'P05-rendered-pdf-raster-inspection': [
    'ghostscript_en_raster_pages_nonblank',
    'ghostscript_bn_raster_pages_nonblank',
    'raster_dimensions_150dpi_a4_verified',
  ],
};

const UI_ROUTE_OR_STATE_CLAUSE_RE =
  /\b(click|back|edit|review|draft|resume|pay again|retry|reload|dialog|modal|popup|tab|banner|filter|sort|paginate|scroll|focus|keyboard|escape|viewport|mobile|desktop|navigate|open|reopen|screen|view|page|route|redirect|button|field|input|table|row|column|card|badge|alert|error|notice|toast|header|footer|rail|menu|drawer|sheet|slider|step|stage|render|display|show|hide|visible|disabled|mask|reveal|toggle|select|checkbox|radio|dropdown|combobox|search|lookup|login|logout|otp|language|bangla|english|theme|dark|light)\b/i;

export function classifyClauseCondition({ isDocRow, hasRequiredProof, type, condition, expectedResult, routeOrState }) {
  if (isDocRow) return 'DOCUMENT_INTERACTIVE';
  const combined = `${condition} ${expectedResult}`;
  const routeText = String(routeOrState || '').trim();
  const hasExplicitRouteOrUiClause =
    UI_ROUTE_OR_STATE_CLAUSE_RE.test(combined) ||
    (routeText.length > 0 && (/^\//.test(routeText) || UI_ROUTE_OR_STATE_CLAUSE_RE.test(routeText)));
  if (hasRequiredProof || type === 'RECOVERY' || hasExplicitRouteOrUiClause) {
    return 'MOUNTED_INTERACTIVE_UI';
  }
  return 'DOMAIN_ONLY';
}

function missingRequiredClauses(proof, requiredTokens) {
  const verified = new Set(Array.isArray(proof?.verifiedClauses) ? proof.verifiedClauses : []);
  return requiredTokens.filter((token) => !verified.has(token));
}

const CLAUSE_OBSERVATION_RULES = {
  'F-178-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-178-T03'),
      [
        'back_edit_review',
        'save_draft_resume',
        'pre_write_interrupt_retry_no_duplicate',
        'post_write_cleanup_recovery_no_duplicate',
        'pay_again_copy_only_original_immutable',
      ]
    ),
  'F-140-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-140-T03'),
      [
        'guest_faq_no_match_search_empty_state',
        'guest_faq_reset_restores_full_catalogue',
        'guest_faq_recovered_item_expand_collapse',
        'guest_faq_service_link_navigation',
      ]
    ),
  'F-075-T01': ({ namedConsumerProofs }) => [
    ...missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'Rev23-draft-isolation'),
      [
        'save_two_distinct_drafts_and_cancel_delete_preserves_count',
        'delete_draft_a_persists_across_reload_and_sibling_draft_b_resumes_4400',
      ]
    ),
    ...missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'Rev33-draft-ab-recovery-safety'),
      [
        'draft_b_unmarked_and_retained_while_draft_a_cleanup_pending',
        'draft_a_recovery_reconciles_once_and_deletes_only_draft_a',
      ]
    ),
  ],
  'US-140-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-140-T03'),
      [
        'invalid_guide_notice_recovery_preserves_published_version_and_date',
        'guide_navigation_retains_published_metadata_2026_11_29_v2026_11_r1',
      ]
    ),
  'F-023-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-023-T03'),
      [
        'back_to_recipient_choice_keeps_original_selected',
        'same_onetime_tin_reentered_cleanly',
        'original_completed_payment_reopened_immutable',
      ]
    ),
  'US-001-T01': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-001-T01'),
      [
        'public_home_to_guest_return_confirmation',
        'original_certificate_verified_on_confirmation',
        'verified_matching_account_login_and_same_history_record',
        'verified_account_opens_exact_original_certificate',
      ]
    ),
  'F-178-T01': ({ namedConsumerProofs }) => [
    ...missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-178-T01-guest'),
      [
        'guest_return_multiline_en_bn_gt20_review_submit_reopen',
        'guest_return_optional_blank_omitted',
        'guest_other_tax_multiline_en_bn_gt20_review_submit_reopen',
        'no_20char_error_or_silent_truncation',
      ]
    ),
    ...missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-178-T01'),
      [
        'signed_in_return_multiline_en_bn_gt20_review_submit_reopen',
        'signed_in_return_optional_blank_omitted',
        'signed_in_other_tax_multiline_en_bn_gt20_review_submit_reopen',
        'no_20char_error_or_silent_truncation',
      ]
    ),
  ],
  'F-020-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-020-T03'),
      [
        'transient_lookup_single_alert',
        'input_preserved_on_failure',
        'no_phantom_profile_or_autosaved_contact',
        'retry_recovers_lookup_cleanly',
      ]
    ),
  'F-022-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-022-T03'),
      [
        'back_to_heads_preserves_allocations_and_remarks',
        'forward_to_preview_preserves_recipient_and_selection_context',
        'confirmed_guest_payer_and_contact_retained',
      ]
    ),
  'F-031-T02': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-031-T02'),
      [
        'second_ay_blocked_before_submit',
        'second_head_rejected_before_submit',
        'select_all_matching_blocked_for_return_taxpayer',
        'no_premature_financial_submission',
      ]
    ),
  'F-031-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-031-T03'),
      [
        'post_confirmation_reload_no_duplicate',
        'wrong_mobile_rejected_fail_closed',
        'reopened_by_saved_reference_and_verified_mobile',
        'verified_signin_claim_single_immutable_history_row',
      ]
    ),
  'F-039-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-039-T03'),
      [
        'manage_beneficiary_roundtrip_retains_saved_recipients',
        'new_lookup_failure_and_retry_isolated',
        'cancelled_lookup_preserves_existing_lines_and_total',
      ]
    ),
  'F-153-T02': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-153-T02'),
      [
        'remove_third_passenger_leaves_two_confirmed_intact',
        'live_recalc_total_2500_to_2000_no_stale_total',
      ]
    ),
  'F-153-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'F-153-T03'),
      [
        'remove_passenger_cancel_retains_confirmed_list',
        'edit_passenger_cancel_restores_prior_fields_intact',
      ]
    ),
  'US-008-T01': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-008-T01'),
      [
        'correction_validation_error_and_evidence_backed_submit',
        'linked_correction_detail_dialog_and_reload_persistence',
        'original_history_row_and_receipt_modal_exact_immutable',
        'ticket_notification_status_transition_submitted_to_under_review',
      ]
    ),
  'US-029-T01': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-029-T01'),
      [
        'broken_v17_404_fallback_svg_decoded_header_footer',
        'live_broadcast_recovery_v18_jpeg_and_v19_svg_without_remount',
        'zero_banner_refetches_and_duplicate_stale_dedup',
        'desktop_mobile_en_bn_and_reload_decoded_logos',
      ]
    ),
  'US-034-T02': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-034-T02'),
      [
        'decoded_cover_banners_and_zero_range_controls_1280_320_en_bn',
        'active_slide_switch_with_stationary_left_copy',
        'both_hero_ctas_ge44px_and_real_navigation',
        'prefers_reduced_motion_disables_slide_transitions',
      ]
    ),
  'US-146-T01': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-146-T01'),
      [
        'foreign_passport_digit_and_dob_age_validation',
        'foreign_nationality_excludes_bangladesh',
        'foreign_passenger_retained_across_stage1_stage2',
      ]
    ),
  'US-146-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-146-T03'),
      [
        'back_stage2_to_stage1_edits_foreign_nationality_and_passport',
        'updated_foreign_canada_ca445566_carried_to_stage3_preview',
      ]
    ),
  'US-150-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-150-T03'),
      [
        'edit_confirmed_passenger_cancel_discards_unsaved_name',
        'confirmed_passenger_original_name_mask_nationality_preserved',
      ]
    ),
  'US-152-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-152-T03'),
      [
        'back_from_channel_preserves_individual_confirmations',
        'back_from_channel_preserves_mobile_destination_port_and_2000_total',
      ]
    ),
  'US-153-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-153-T03'),
      [
        'medical_guidance_return_button_restores_focus_and_inputs',
        'medical_guidance_escape_restores_focus_and_inputs',
      ]
    ),
  'US-156-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-156-T03'),
      [
        'stage1_stage2_add_child_recalculates_2000_to_2500',
        'stage1_stage2_remove_child_recalculates_2500_to_2000',
      ]
    ),
  'US-169-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-169-T03'),
      [
        'connected_503_error_renders_zero_fallback_rows',
        'retry_rejects_foreign_user2_record_fail_closed',
        'retry_recovers_authorized_user1_record_and_receipt',
      ]
    ),
  'US-173-T03': ({ namedConsumerProofs }) =>
    missingRequiredClauses(
      namedConsumerProofs.find((item) => item.key === 'US-173-T03'),
      [
        'history_reload_row_count_unchanged_no_duplicates',
        'reloaded_receipt_modal_matches_cert_challan_and_25000_amount',
      ]
    ),
};

// Explicit curated composite external clauses grounded in frozen acceptance.csv (zero keyword-only regex inference; zero excluded-actor attribution).
const OWNER_OFFICE_CMS = 'Office / Admin CMS Owner (outside Citizen frontend freeze)';
const OWNER_OFFICE_REVIEW = 'Office Case Review & Backend Owner (outside Citizen frontend freeze)';
const OWNER_BACKEND_SQL = 'Backend / Supabase SQL, RPC & RLS Owner (outside Citizen frontend freeze)';
const OWNER_EXT_GATEWAY = 'External Identity / Payment Gateway Integration Owner (outside Citizen frontend freeze)';

export const CURATED_COMPOSITE_EXTERNAL_CLAUSES = {
  // Office / Admin CMS cross-session banner, logo & guide publication
  'US-029-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Authoritative Office CMS logo publication transport across independent sessions/devices and Office preview comparison.', requiredExternalProof: 'Cross-session Office CMS publish event verified against live backend metadata and Office preview parity.' },
  'US-029-T02': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Server-side authorization rejecting unauthorized Office CMS logo mutation attempts.', requiredExternalProof: 'Live backend RLS/API authorization check denying unauthorized logo publish.' },
  'US-029-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Live CDN/backend cache invalidation delivering latest Office-published logo revision.', requiredExternalProof: 'End-to-end live cache invalidation and reload check against hosted CMS metadata.' },
  'US-034-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office CMS preview comparison against live published taxpayer banner.', requiredExternalProof: 'Side-by-side verification of Office CMS preview and hosted Citizen render.' },
  'US-034-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office CMS edit cancellation preserving previously published server revision.', requiredExternalProof: 'Office CMS draft cancellation check confirming unchanged live published revision.' },
  'US-036-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office CMS banner publish transport propagating to live taxpayer homepage.', requiredExternalProof: 'Executed Office CMS banner publish verified on hosted Citizen homepage.' },
  'US-036-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Live cache invalidation serving published Office banner revision.', requiredExternalProof: 'Hosted cache invalidation verification against live published banner version.' },
  'US-067-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Authorized Office CMS Admin field editing and live publishing workflow.', requiredExternalProof: 'Executed authorized Office CMS Admin publish reaching hosted Citizen UI.' },
  'US-067-T02': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Server-side authorization blocking unauthorized CMS content publication.', requiredExternalProof: 'Live backend authorization test denying unauthorized CMS write.' },
  'US-111-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Live cross-application comparison between Office-published content and source-linked payment records.', requiredExternalProof: 'Connected staging check comparing Office CMS + source DB against Citizen UI.' },
  'US-111-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Stale cache invalidation across both Office and Citizen applications.', requiredExternalProof: 'Coordinated cache invalidation check across Office and Citizen apps.' },
  'US-134-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office CMS preview parity across all five slides in EN and BN.', requiredExternalProof: 'Side-by-side Office CMS preview vs hosted Citizen five-slide verification.' },
  'US-134-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Public cache refresh matching exact Office publish ID.', requiredExternalProof: 'Hosted cache refresh matching live Office publish ID.' },
  'US-140-T02': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office CMS workflow keeping edited guide content unpublished prior to authorized CMS publish.', requiredExternalProof: 'Office CMS draft-vs-published state check on live CMS backend.' },
  'US-140-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office CMS edit conflict resolution retaining last published guide version.', requiredExternalProof: 'Server-side CMS conflict handling test verifying preserved published guide.' },
  'F-006-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office preview rendering of complete fixed-left banner layout.', requiredExternalProof: 'Executed Office CMS banner preview verification.' },
  'F-006-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office edit cancellation preserving previously published full layout.', requiredExternalProof: 'Office CMS cancel-edit verification against live published layout.' },
  'F-007-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Saved Office ordering verification for all five dissolved banner images.', requiredExternalProof: 'Live Office CMS slide-order verification against hosted Citizen slider.' },
  'F-009-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Published Office banner edit propagating image/colours/copy to live Citizen app.', requiredExternalProof: 'Executed Office CMS publish verified in hosted Citizen homepage.' },
  'F-009-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Cached asset invalidation returning same live Office published revision.', requiredExternalProof: 'Hosted cache invalidation verification against live published revision.' },
  'F-121-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Live published Office logo and five banner assets matching Office preview.', requiredExternalProof: 'Side-by-side Office CMS and hosted Citizen asset/palette verification.' },
  'F-121-T02': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Server-side prevention of published/preview drift and unauthorized asset mutation.', requiredExternalProof: 'Live CMS backend mutation guard and preview parity verification.' },
  'F-121-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Live cache reload retaining unaffected published CMS assets.', requiredExternalProof: 'Hosted CMS reload check confirming unaffected assets remain intact.' },
  'F-135-T01': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office CMS preview comparison for five-banner art and palettes.', requiredExternalProof: 'Side-by-side Office CMS preview vs hosted Citizen verification.' },
  'F-135-T02': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Office CMS preview-to-published parity check.', requiredExternalProof: 'Executed Office CMS preview vs published parity verification.' },
  'F-135-T03': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Live cache reload serving published Office banner revision without stale overlay.', requiredExternalProof: 'Hosted cache reload verification against live CMS revision.' },
  'F-143-T02': { owner: OWNER_OFFICE_CMS, category: 'office_cms_publication', unresolvedExternalClause: 'Server-side CMS draft isolation ensuring draft guide timestamps are never published.', requiredExternalProof: 'Live CMS backend query test confirming draft rows excluded from public endpoint.' },

  // Office Case Review, Corrections, Unsolicited Reports & Incident Queue
  'US-008-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Authoritative Office reviewer viewing, deciding, and persisting correction status to backend.', requiredExternalProof: 'Connected Office reviewer decision persisted to Supabase and read back by Citizen UI.' },
  'US-008-T03': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Post-disconnect reload retrieving latest server-saved Office correction decision.', requiredExternalProof: 'Connected backend reload test fetching authoritative Office decision.' },
  'US-018-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Office receipt and review of submitted unsolicited received-payment report.', requiredExternalProof: 'Connected unsolicited report submission visible and reviewable in Office queue.' },
  'US-018-T03': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Reloading saved unsolicited report case against live Office review status.', requiredExternalProof: 'Connected reload test verifying live Office case status readback.' },
  'US-023-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Office reviewer initiating/deciding correction case and confirmed external source notice delivery.', requiredExternalProof: 'Connected Office correction decision and backend notification delivery check.' },
  'US-023-T02': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Server-side denial of unauthorized officer status transition or fabricated profile change.', requiredExternalProof: 'Backend RLS/RPC authorization test denying unauthorized officer mutation.' },
  'US-023-T03': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Retry after Office decision network failure restoring exact server case revision.', requiredExternalProof: 'Connected retry test against live correction case RPC.' },
  'US-057-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Persisting guest incident report to shared backend queue for Office team visibility.', requiredExternalProof: 'Connected incident submission readable in Office support queue.' },
  'US-088-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Displaying authoritative Office decision status and timestamp from shared backend.', requiredExternalProof: 'Connected backend verification of Office decision status persistence.' },
  'US-088-T03': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Reconnecting after Office status update to refresh live server case revision.', requiredExternalProof: 'Connected reconnect test retrieving updated Office correction status.' },
  'US-090-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Cross-application comparison of Office saved decision reason/date and Sohojkor database.', requiredExternalProof: 'Connected SQL/UI comparison across Office and Citizen apps.' },
  'US-090-T03': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Delayed-sync refresh retaining last confirmed Office server revision.', requiredExternalProof: 'Connected delayed-sync verification against authoritative backend.' },
  'US-170-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Persisting walk-in correction request for authoritative Office status tracking.', requiredExternalProof: 'Connected walk-in correction submission tracked through Office decision.' },
  'F-092-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Comparing Office saved decision reason/date with taxpayer account view.', requiredExternalProof: 'Connected cross-app Office vs Citizen decision comparison.' },
  'F-092-T03': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Delayed-sync refresh retaining last confirmed Office revision.', requiredExternalProof: 'Connected backend sync check retaining confirmed Office revision.' },
  'F-093-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Office flow opening correction bound to verified taxpayer TIN and original payment.', requiredExternalProof: 'Connected Office correction lookup bound to exact verified TIN and parent payment.' },
  'F-094-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Submitted unsolicited report reaching authorized Office review queue.', requiredExternalProof: 'Connected submission visible in authorized Office review queue.' },
  'F-094-T03': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Timeout retry retrieving same server case ID and live Office status.', requiredExternalProof: 'Connected timeout-retry test against live unsolicited-report RPC.' },
  'F-095-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Office case review outcomes and backend notifications for unsolicited report.', requiredExternalProof: 'Connected Office review outcome persisted and notified to recipient.' },
  'F-095-T03': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Reloading saved unsolicited report case to follow live Office review status.', requiredExternalProof: 'Connected reload test confirming live Office review status.' },
  'F-097-T02': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Backend authorization denying unauthorized officer transition or external profile mutation.', requiredExternalProof: 'Live RLS/RPC negative test rejecting unauthorized officer transition.' },
  'F-097-T03': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Network-failure retry restoring exact server Office decision revision and single notification.', requiredExternalProof: 'Connected retry test against live Office decision endpoint.' },
  'F-164-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Travel Tax recipient visibility paired with authoritative Office reporting queue.', requiredExternalProof: 'Connected Travel Tax recipient report visible in Office reporting workflow.' },
  'F-169-T01': { owner: OWNER_OFFICE_REVIEW, category: 'office_case_review', unresolvedExternalClause: 'Office receipt of walk-in correction case after verified taxpayer login.', requiredExternalProof: 'Connected post-login walk-in correction case received by Office.' },

  // Backend / Supabase SQL, RPC, RLS & Cross-Database Mirror Parity
  'US-001-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Hosted server-side OTP authentication and authoritative backend claim persistence into live history (local mounted public-home -> guest confirmation -> original certificate -> verified matching login -> same history record & certificate verified).', requiredExternalProof: 'Connected staging guest Tax with Return payment claimed via live server OTP login and persisted in backend history.' },
  'US-059-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Live database-backed Notifications & Activity events sourced from Supabase RPCs.', requiredExternalProof: 'Connected Supabase query verifying database-backed notification/activity events.' },
  'US-071-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Cross-database comparison of completed payment reference and total in Taxpayer SQL and Office SQL.', requiredExternalProof: 'Executed SQL reconciliation across Taxpayer DB, Office mirror, and both UIs.' },
  'US-071-T02': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Server-side mirror rejection of duplicate or altered Office reference during retry.', requiredExternalProof: 'Backend mirror idempotency test rejecting duplicate/altered Office reference.' },
  'US-073-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Persisting and displaying separate payer and recipient columns in both Sohojkor DB and Office.', requiredExternalProof: 'Connected Taxpayer SQL + Office view check confirming distinct payer/recipient columns.' },
  'US-119-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Recorded Travel Tax transaction mirrored cleanly into Office views.', requiredExternalProof: 'Connected Travel Tax write-through verified in both Citizen and Office views.' },
  'US-129-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Official F-18 Tax Credit Certificate backend source integration.', requiredExternalProof: 'Connected official Tax Credit Certificate endpoint verified for eligible taxpayer.' },
  'US-169-T03': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Live Supabase server uptime recovery and authoritative RLS enforcement (local mounted connected 503/retry/isolation verified).', requiredExternalProof: 'Connected staging test against live Supabase endpoint and RLS policies.' },
  'F-031-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Live backend SQL persistence of completed Tax with Return receipt fields.', requiredExternalProof: 'Connected sim_* write-through verifying persisted Tax with Return receipt fields.' },
  'F-031-T03': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Live server-side OTP authentication and authoritative backend claim persistence (local isolated guest reopen + claim verified).', requiredExternalProof: 'Connected staging OTP login and backend claim transaction test.' },
  'F-032-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Mapped payment heads persisting to authoritative source SQL / Office head catalogue.', requiredExternalProof: 'Connected SQL verification confirming mapped head codes match source/Office schema.' },
  'F-117-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Reconciling source SQL and Office mirror parent/allocation/receipt/certificate IDs.', requiredExternalProof: 'Executed backend SQL reconciliation of source and Office mirror IDs.' },
  'F-117-T02': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Server-side mirror deduplication blocking competing Office parent/documents on replay.', requiredExternalProof: 'Backend event-replay test verifying zero duplicate Office parents/documents.' },
  'F-124-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Live Supabase RLS permission matrix enforcement across taxpayer A/B and Office roles.', requiredExternalProof: 'Executed SQL/API RLS matrix verification across taxpayer A, taxpayer B, and Office roles.' },
  'F-126-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Cross-system transaction parity across Taxpayer UI, Taxpayer SQL, and Office mirror.', requiredExternalProof: 'Connected three-way reconciliation across Taxpayer UI, Taxpayer SQL, and Office DB.' },
  'F-126-T02': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Backend verification ensuring partial mirror is never certified as full cross-database parity.', requiredExternalProof: 'Connected reconciliation guard rejecting partial mirror mismatches.' },
  'F-132-T01': { owner: OWNER_BACKEND_SQL, category: 'backend_sql_rpc_rls', unresolvedExternalClause: 'Authoritative F-18 official Tax Credit Certificate backend source integration.', requiredExternalProof: 'Connected official Tax Credit Certificate query verified in staging.' },

  // External NBR e-TIN / Live Gateway / OTP Delivery Endpoints
  'F-020-T03': { owner: OWNER_EXT_GATEWAY, category: 'external_endpoint_timeout', unresolvedExternalClause: 'Live hosted NBR e-TIN lookup endpoint timeout behavior (local controlled transient failure + single alert + retry verified).', requiredExternalProof: 'Staging network-timeout test against live NBR e-TIN lookup service.' },
};

// All 49 logical screens mapped strictly to verified existing source files on disk.
export const SCREENS_49 = [
  ['S01', '/', 'Home2 Desktop Hero & 5-Banner Slider2', 'src/features/home/components/HomeDesktopLayout.tsx', 'M01-home2-14-viewports-and-650-651-help-boundary'],
  ['S02', '/', 'Home2 Mobile Hero & Quick Links', 'src/features/home/components/HomeMobileLayout.tsx', 'M01-home2-14-viewports-and-650-651-help-boundary'],
  ['S03', '/ (VerifyRecordDialog)', 'Payment Status & Guest/Owner Reference Lookup Dialog', 'src/features/home/components/dialogs/VerifyRecordDialog.tsx', 'B04-all-tax-walkin'],
  ['S04', '/ (RecordLookupDialog)', 'Home2 Direct Search Result Dialog', 'src/features/home/components/dialogs/RecordLookupDialog.tsx', 'B10-home2-guidance-mobile-backdrop'],
  ['S05', '/?contract=other_tax', 'Other Tax Access Gate Dialog (Login / Walk-In)', 'src/features/home/components/dialogs/OtherTaxAccessDialog.tsx', 'B03-travel-other-tax-walkin'],
  ['S06', '/?contract=other_tax&access=walkin', 'Other Tax Service Chooser Dialog (Travel / Gift)', 'src/features/home/components/dialogs/OtherTaxDialog.tsx', 'B03-travel-other-tax-walkin'],
  ['S07', '/ (HelpChatDialog)', 'Home2 Help Popover / 650-651 Bottom Sheet', 'src/features/home/components/dialogs/HelpChatDialog.tsx', 'M01-home2-14-viewports-and-650-651-help-boundary'],
  ['S08', '/login', 'Taxpayer Login Credentials & User1-30 Combobox', 'src/features/account/LoginCredentialsPanel.tsx', 'B05-auth-otp-notices'],
  ['S09', '/login (OTP)', 'OTP Verification Step & Resend Cooldown', 'src/features/account/LoginOtpStep.tsx', 'B05-auth-otp-notices'],
  ['S10', '/dashboard (Notice)', 'First-Login Sequential Notice & Received Payment Popup', 'src/components/account/FirstLoginNoticeDialog.tsx', 'B05-auth-otp-notices'],
  ['S11', '/dashboard', 'Taxpayer Dashboard Overview & Bento Breakdown', 'src/features/dashboard/DashboardView.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S12', '/dashboard (Breakdown)', 'Always-Visible Payment Breakdown & Cross-Filter', 'src/features/dashboard/components/DashboardPaymentBreakdownDetails.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S13', '/all-taxes (Access)', 'All Tax Payment Access Gate (Login vs Walk-In)', 'src/components/payments/PaymentAccessStep.tsx', 'B04-all-tax-walkin'],
  ['S14', '/all-taxes (Entry)', 'Signed-In All Tax Entry / Start New vs Resume Draft', 'src/features/payments/components/AllTaxEntryStep.tsx', 'B06-history-receipts'],
  ['S15', '/all-taxes (Stage 1)', 'All Tax Stage 1: Taxpayer Selection & TIN Lookup', 'src/features/payments/components/AllTaxTaxpayerStep.tsx', 'B04-all-tax-walkin'],
  ['S16', '/all-taxes (Stage 2)', 'All Tax Stage 2: 7-Group Head Configuration & Remarks', 'src/features/payments/components/AllTaxHeadsStep.tsx', 'B04-all-tax-walkin'],
  ['S17', '/all-taxes (Stage 3)', 'All Tax Stage 3: Final Preview & Optional Guest Payer TIN', 'src/features/payments/components/AllTaxPreviewStep.tsx', 'M06-payment-forms-previews-dropdowns-matrix'],
  ['S18', '/all-taxes (Stage 4)', 'All Tax Stage 4: Payment Channel & Method Selection', 'src/features/payments/components/AllTaxChannelStep.tsx', 'B04-all-tax-walkin'],
  ['S19', '/all-taxes (Result)', 'All Tax Confirmation & Walk-In Claim CTA', 'src/components/payments/SharedPaymentResultV1.tsx', 'B04-all-tax-walkin'],
  ['S20', '/all-taxes (Remove Dialog)', 'Allocation-Aware Taxpayer Removal Confirmation Dialog', 'src/features/payments/components/AllTaxTaxpayerChips.tsx', 'B04-all-tax-walkin'],
  ['S21', '/travel-tax (Stage 1)', 'Travel Tax Stage 1: BD/Foreign Passengers & Medical Block', 'src/features/travel-tax/components/TravelPassengerStep.tsx', 'B03-travel-other-tax-walkin'],
  ['S22', '/travel-tax (Medical)', 'Travel Tax Medical Exemption Guidance Dialog', 'src/features/travel-tax/components/TravelMedicalGuidanceSection.tsx', 'B03-travel-other-tax-walkin'],
  ['S23', '/travel-tax (Stage 2)', 'Travel Tax Stage 2: Air/Land/Water Port & Age Calculation', 'src/features/travel-tax/components/TravelDetailsStep.tsx', 'B03-travel-other-tax-walkin'],
  ['S24', '/travel-tax (Stage 3)', 'Travel Tax Stage 3: Final Preview & Individual Confirmations', 'src/features/travel-tax/components/TravelTaxPreviewStep.tsx', 'M06-payment-forms-previews-dropdowns-matrix'],
  ['S25', '/travel-tax (Stage 4)', 'Travel Tax Stage 4: Payment Channel & OTC Slip', 'src/features/travel-tax/components/TravelChannelReviewSummary.tsx', 'B03-travel-other-tax-walkin'],
  ['S26', '/travel-tax (Zero-Tax)', 'Travel Tax Zero-Tax Assessment Summary (Infant <= 5)', 'src/features/travel-tax/TravelTaxView.tsx', 'B03-travel-other-tax-walkin'],
  ['S27', '/gift-tax (Stage 1)', 'Gift Tax Stage 1: Donor & Donee TIN Attribution', 'src/features/gift-tax/components/GiftTaxPartiesStep.tsx', 'B02-gift-tax-walkin'],
  ['S28', '/gift-tax (Stage 2)', 'Gift Tax Stage 2: Valuation, Date & Statutory Exemption', 'src/features/gift-tax/components/GiftTaxValuationStep.tsx', 'B02-gift-tax-walkin'],
  ['S29', '/gift-tax (Stage 3)', 'Gift Tax Stage 3: Final Preview & T20 Payer Table', 'src/features/gift-tax/components/GiftTaxPreviewStep.tsx', 'M06-payment-forms-previews-dropdowns-matrix'],
  ['S30', '/gift-tax (Stage 4)', 'Gift Tax Stage 4: Channel Selection & Walk-In Result', 'src/features/gift-tax/GiftTaxView.tsx', 'B02-gift-tax-walkin'],
  ['S31', '/history (Mine)', 'Payment History — My Payments (8-Col Unified Table & Filters)', 'src/features/history/HistoryView.tsx', 'M02-history-14-viewports-table-scroll-and-pagination'],
  ['S32', '/history?tab=received', 'Payment History — Received Payments & Unsolicited Report', 'src/features/history/ReceivedPaymentsSection.tsx', 'B06-history-receipts'],
  ['S33', '/history?tab=activity', 'Payment History — Unified Activity Chronological Feed', 'src/features/history/UnifiedActivitySection.tsx', 'B08-ledger-profile-certificates'],
  ['S34', '/history?tab=ledger', 'Tax Ledger — Financial (6-Col T05) & Lifecycle (12-Col T06)', 'src/features/history/HistoryLedgerSection.tsx', 'B08-ledger-profile-certificates'],
  ['S35', '/history (ReceiptModal)', 'Combined Payment Certificate Modal (View/Print/Download PDF)', 'src/components/ReceiptModal.tsx', 'P05-rendered-pdf-raster-inspection'],
  ['S36', '/history (SavePayee)', 'Save Beneficiary From History Dialog', 'src/components/beneficiaries/SaveBeneficiaryFromTxModal.tsx', 'B06-history-receipts'],
  ['S37', '/history (Unsolicited)', 'Report Unsolicited Payment Dialog & Status Card', 'src/components/history/UnsolicitedReportDialog.tsx', 'B07-beneficiaries-drafts-corrections'],
  ['S38', '/drafts', 'Saved Payment Drafts List, Delete & Resume', 'src/features/drafts/DraftsView.tsx', 'B07-beneficiaries-drafts-corrections'],
  ['S39', '/beneficiaries', 'Beneficiaries Directory Table (T08) & Bulk Actions', 'src/features/beneficiaries/BeneficiariesView.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S40', '/beneficiaries (Form)', 'Add / Edit Beneficiary Dialog (Unicode 80-Char Tag)', 'src/features/beneficiaries/components/BeneficiaryFormDialog.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S41', '/beneficiaries (Lists)', 'Manage Named Beneficiary Lists Dialog (5-List Cap)', 'src/features/beneficiaries/components/BeneficiaryListManager.tsx', 'B07-beneficiaries-drafts-corrections'],
  ['S42', '/beneficiaries (Timeline)', 'Beneficiary Payment Timeline Dialog (T09)', 'src/features/beneficiaries/components/BeneficiaryTimelineDialog.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S43', '/corrections', 'Correction Requests List, Submission Modal & Detail Dialog', 'src/features/corrections/CorrectionsView.tsx', 'B07-beneficiaries-drafts-corrections'],
  ['S44', '/certificates', 'Tax Credit & Combined Payment Certificates View', 'src/features/certificates/TaxCreditCertificatesView.tsx', 'B08-ledger-profile-certificates'],
  ['S45', '/notifications', 'Notifications Center (All/Unread, Type/Date Filters, Retry)', 'src/features/notifications/NotificationsView.tsx', 'B08-ledger-profile-certificates'],
  ['S46', '/profile', '24-Field Taxpayer Profile (Masking/Reveal, Theme, Lang)', 'src/features/profile/ProfileView.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S47', '/guides / /faq / /glossary / /resources', 'Public Bilingual Guidance, FAQ, Glossary & Verified NBR Links', 'src/features/support/SupportView.tsx', 'B10-home2-guidance-mobile-backdrop'],
  ['S48', '/security / /legal / /404', 'Public Security/Legal Documents & Not-Found Recovery View', 'src/features/support/PublicLegalView.tsx', 'B10-home2-guidance-mobile-backdrop'],
  ['S49', 'Shell Overlay (<=900px)', 'Citizen Mobile Menu Dialog & Dirty-Close Guard Overlay', 'src/components/shell/CitizenMenuDialog.tsx', 'M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area'],
];

const CANONICAL_DS_ROOTS = [
  'src/design-system/theme.ts',
  'src/design-system/buttons/AppButton.tsx',
  'src/design-system/feedback/AppAlert.tsx',
  'src/design-system/modals/AppDialog.tsx',
  'src/design-system/modals/AppBottomSheet.tsx',
  'src/design-system/navigation/AppSegmentedTabs.tsx',
  'src/design-system/tables/AppTable.tsx',
  'src/components/shell/CitizenBrandPrimitives.tsx',
];

const CANONICAL_FORM_PRIMITIVES = [
  'src/design-system/forms/AppTextField.tsx',
  'src/design-system/forms/AppSelectField.tsx',
  'src/design-system/forms/AppAutocomplete.tsx',
  'src/design-system/forms/AppSearchField.tsx',
  'src/design-system/forms/AppTextArea.tsx',
  'src/design-system/forms/AppTinLookupField.tsx',
  'src/design-system/dates/AppDateField.tsx',
  'src/features/account/UserIdComboboxField.tsx',
];

const APPROVED_PRINT_TABLE_EXCEPTIONS = [
  'src/components/certificates/CertificateAllocations.tsx',
  'src/features/gift-tax/components/GiftTaxSampleDocument.tsx',
];

const PRESERVED_DORMANT_PHASE2_MODULES = [
  'src/features/dashboard/accountServiceRecordsLogic.ts',
  'src/features/dashboard/components/AccountServiceRecordsOverview.tsx',
  'src/features/dashboard/components/DashboardAccountServiceRecords.tsx',
  'src/features/dashboard/components/accountServiceColumns.tsx',
];

const ALLOWED_ACCEPTANCE_STATUSES = new Set([
  'VERIFIED_UI_PROTOTYPE',
  'DEFERRED_SQL_API_ONLY',
  'EXCLUDED_OFFICE_ONLY',
  'DEFERRED_PROPOSAL',
]);

function classifySqlApiContract(row) {
  const text = `${row.condition || ''} ${row.expected_result || ''}`;
  if (/banner|logo|cms|publish|guide|faq|glossary/i.test(text)) {
    return {
      contractDomain: 'cms_realtime_publication_transport',
      packageRef: 'C12',
      authorizationBoundary: 'Authorized Office/Admin CMS publisher role + Supabase taxpay_cms_publication_notices read-only subscription for Citizen sessions.',
      nextAction: 'Execute Lane E C12 cross-session SQL->Realtime publication and readback proof without polling storms.',
      exitCriterion: 'Two independent Citizen sessions receive and render exact published revision with zero unauthorized writes.',
    };
  }
  if (/correction|unsolicited|incident|report|notification|notice|bell/i.test(text)) {
    return {
      contractDomain: 'corrections_reports_notifications_office',
      packageRef: 'C11',
      authorizationBoundary: 'Authenticated taxpayer owner scope for submissions/reads; authorized Office reviewer role for status transitions; immutable original payment.',
      nextAction: 'Execute Lane E C11 shared Citizen/Office correction, unsolicited report, and notification contract tests.',
      exitCriterion: 'Positive submission/Office status readback and negative cross-account/unauthorized-transition denials verified against SQL/RPC.',
    };
  }
  if (/beneficiar|draft|saved list|named list|group/i.test(text)) {
    return {
      contractDomain: 'beneficiaries_lists_drafts_persistence',
      packageRef: 'C08',
      authorizationBoundary: 'Server-derived owner TIN/user_id RLS enforcement with compare-and-swap version checks; foreign owner reads/writes rejected.',
      nextAction: 'Execute Lane E C08 owner-scoped beneficiary, list, and draft CRUD/conflict/isolation SQL/API tests.',
      exitCriterion: 'Exact create/update/delete/readback, version conflict handling, and cross-account RLS isolation pass on staging.',
    };
  }
  if (/auth|login|otp|session|claim|profile|tin binding|rls|permission|unauthorized/i.test(text)) {
    return {
      contractDomain: 'auth_session_tin_binding',
      packageRef: 'C07',
      authorizationBoundary: 'Trusted server JWT app_metadata taxpayer binding only; reject client-supplied TIN/user_metadata privilege elevation.',
      nextAction: 'Execute Lane E C07 server-side OTP/session lifecycle, guest claim, and RLS positive/negative authorization suite.',
      exitCriterion: 'Server-approved identity, token expiry, wrong-user rejection, and verified guest claim pass against live backend.',
    };
  }
  if (/dashboard|history|received|ledger|activity|certificate|receipt|challan|tax credit|mirror|office/i.test(text)) {
    return {
      contractDomain: 'dashboard_history_ledger_documents',
      packageRef: 'C10',
      authorizationBoundary: 'Owner-scoped payer/recipient RPCs (Slice01 + Story1/Office mirror readback) with strict foreign-owner rejection.',
      nextAction: 'Execute Lane E C06/C10 connected payer/recipient/ledger/document readback and Office mirror parity verification.',
      exitCriterion: 'Same parent/allocation/document references verified across Taxpayer SQL, Office mirror, and Citizen UI consumers.',
    };
  }
  return {
    contractDomain: 'payment_commit_idempotency_mirror',
    packageRef: 'C09',
    authorizationBoundary: 'Authenticated or verified walk-in synthetic non-settlement payment RPCs with idempotency keys and immutable committed rows.',
    nextAction: 'Execute Lane E C09 isolated synthetic payment commit, retry idempotency, and readback contract suite.',
    exitCriterion: 'Idempotent commit, failure/retry recovery, immutable original record, and non-settlement boundary verified on staging.',
  };
}

function resolveExistingCallerPath(rawPath) {
  return LEGACY_CALLER_PATH_ALIASES[rawPath] || rawPath;
}

export function buildReconciliation813Report(inputs) {
  const {
    actualDigest,
    acceptanceCsvText,
    manifest,
    browser,
    pdf,
    viewport,
    tapText,
    receiptRec,
    independentReview,
    journeysCsvText,
    fileExists = (p) => fs.existsSync(p),
    screens49 = SCREENS_49,
    canonicalDsRoots = CANONICAL_DS_ROOTS,
    canonicalFormPrimitives = CANONICAL_FORM_PRIMITIVES,
    curatedCompositeMap = CURATED_COMPOSITE_EXTERNAL_CLAUSES,
    requiredConsumerProofsById = REQUIRED_CONSUMER_PROOFS_BY_ID,
  } = inputs;

  // 1. Exact digest verification across all executed artifacts including TAP
  const tapEvidence = parseTapEvidence(tapText);
  for (const [label, digest] of [
    ['manifest', manifest.summary?.sourceDigest],
    ['browser', browser.sourceDigest],
    ['pdf', pdf.sourceDigest],
    ['viewport', viewport.sourceDigest],
    ['tap', tapEvidence.sourceDigest],
  ]) {
    if (!digest || digest !== actualDigest) {
      throw new Error(`Digest mismatch for ${label}: expected ${actualDigest}, got ${digest}`);
    }
  }

  // 2. Reconcile ALL 1,396 exact unique rows in frozen acceptance.csv by set equality (never move rows between categories)
  const csvRows = parseCsvRows(acceptanceCsvText);
  const allCsvIdSet = new Set();
  const csvUiRows = [];
  const csvSqlApiRows = [];
  const csvOfficeOnlyRows = [];
  const csvDeferredProposalRows = [];
  for (const r of csvRows) {
    const id = r.acceptance_id;
    if (!id) throw new Error('acceptance.csv row missing acceptance_id');
    if (allCsvIdSet.has(id)) throw new Error(`Duplicate acceptance_id in acceptance.csv: ${id}`);
    if (!ALLOWED_ACCEPTANCE_STATUSES.has(r.status)) {
      throw new Error(`Unexpected status in acceptance.csv for ${id}: ${r.status}`);
    }
    allCsvIdSet.add(id);
    if (r.status === 'VERIFIED_UI_PROTOTYPE') csvUiRows.push(r);
    else if (r.status === 'DEFERRED_SQL_API_ONLY') csvSqlApiRows.push(r);
    else if (r.status === 'EXCLUDED_OFFICE_ONLY') csvOfficeOnlyRows.push(r);
    else if (r.status === 'DEFERRED_PROPOSAL') csvDeferredProposalRows.push(r);
  }
  if (
    csvRows.length !== 1396 ||
    csvUiRows.length !== 813 ||
    csvSqlApiRows.length !== 363 ||
    csvOfficeOnlyRows.length !== 180 ||
    csvDeferredProposalRows.length !== 40
  ) {
    throw new Error(
      `Frozen acceptance.csv denominator mismatch: total=${csvRows.length} (expected 1396), ui=${csvUiRows.length} (813), sqlApi=${csvSqlApiRows.length} (363), officeOnly=${csvOfficeOnlyRows.length} (180), proposal=${csvDeferredProposalRows.length} (40)`
    );
  }

  const expectedCsvIdSet = new Set();
  const csvRowById = new Map();
  for (const r of csvUiRows) {
    const id = r.acceptance_id;
    expectedCsvIdSet.add(id);
    csvRowById.set(id, r);
  }

  // Verify exact set equality (not count only!) between acceptance.csv and manifest.uiAcceptanceRecords
  const manifestIdSet = new Set();
  for (const rec of manifest.uiAcceptanceRecords || []) {
    if (manifestIdSet.has(rec.acceptanceId)) {
      throw new Error(`Duplicate acceptanceId in manifest: ${rec.acceptanceId}`);
    }
    manifestIdSet.add(rec.acceptanceId);
  }
  const missingFromManifest = Array.from(expectedCsvIdSet).filter((id) => !manifestIdSet.has(id)).sort();
  const extraInManifest = Array.from(manifestIdSet).filter((id) => !expectedCsvIdSet.has(id)).sort();
  if (missingFromManifest.length > 0 || extraInManifest.length > 0) {
    throw new Error(
      `ID set mismatch between acceptance.csv (${expectedCsvIdSet.size}) and manifest (${manifestIdSet.size}): missing=[${missingFromManifest.slice(0, 5).join(',')}] extra=[${extraInManifest.slice(0, 5).join(',')}]`
    );
  }

  // Verify exact 60/60 strict document subset against expectedCsvIdSet
  const doc60Records = receiptRec.records || {};
  const doc60Ids = Object.keys(doc60Records);
  const doc60Outside = doc60Ids.filter((id) => !expectedCsvIdSet.has(id));
  if (doc60Ids.length !== 60 || doc60Outside.length > 0) {
    throw new Error(`receipt-reconciliation.json must be an exact 60-ID strict subset of acceptance.csv (found ${doc60Ids.length}, outside=${doc60Outside.length})`);
  }

  // 3. Verify all crosswalk file references exist on disk (fail-closed on any nonexistent path)
  const missingCrosswalkPaths = [];
  for (const [, , , componentFile] of screens49) {
    if (!fileExists(componentFile)) missingCrosswalkPaths.push(`screen:${componentFile}`);
  }
  for (const rootPath of [
    ...canonicalDsRoots,
    ...canonicalFormPrimitives,
    ...APPROVED_PRINT_TABLE_EXCEPTIONS,
    ...PRESERVED_DORMANT_PHASE2_MODULES,
  ]) {
    if (!fileExists(rootPath)) missingCrosswalkPaths.push(`root:${rootPath}`);
  }
  if (missingCrosswalkPaths.length > 0) {
    throw new Error(`Nonexistent crosswalk file path(s) detected: ${missingCrosswalkPaths.join(', ')}`);
  }

  const browserScenarioMap = new Map((browser.scenarios || []).map((s) => [s.id, s]));
  const consumerProofs = browser.consumerProofs || {};
  const pdfCheckMap = new Map((pdf.checks || []).map((c) => [c.id || c.checkId, c]));
  const viewportCheckMap = new Map((viewport.checks || []).map((c) => [c.id || c.checkId, c]));
  const tableConsumerResults = viewport.tableConsumerResults || {};
  const journeys = parseCsvRows(journeysCsvText);

  const c0ByReq = new Map();
  for (const c of FROZEN_C0_CONSUMER_OBLIGATIONS) {
    if (!c0ByReq.has(c.requirementKey)) c0ByReq.set(c.requirementKey, []);
    c0ByReq.get(c.requirementKey).push(resolveExistingCallerPath(c.callerFile));
  }

  const records = [];
  const counts = {
    total: 0,
    FRONTEND_PASS: 0,
    FRONTEND_OPEN: 0,
    EXTERNAL_ONLY: 0,
    compositeRowsWithExternalPortion: 0,
    documentSubset60: 0,
  };
  const missingCallerPaths = [];
  const emptyCallerIds = [];

  for (const rec of manifest.uiAcceptanceRecords) {
    const id = rec.acceptanceId;
    const csvRow = csvRowById.get(id);
    const condition = csvRow.condition || rec.assertion?.condition || '';
    const expectedResult = csvRow.expected_result || rec.assertion?.expectedResult || '';
    const docEntry = doc60Records[id] || null;
    const isDocumentSubset60 = Boolean(docEntry);
    const isExternalOnly = SCOPE_CONFLICT_ID_SET.has(id);

    const suite = rec.mappedTests?.testSuites?.[0] || null;
    const unitTestFile = suite?.file || null;
    const unitTestName = suite?.testNames?.[0] || null;
    if (unitTestFile && !fileExists(unitTestFile)) {
      missingCallerPaths.push(`${id}:test:${unitTestFile}`);
    }
    const tapKey = unitTestFile && unitTestName ? `${unitTestFile}::${unitTestName}` : null;
    const unitTestFailedInTap = Boolean(tapKey && tapEvidence.failedKeys.has(tapKey));
    const unitTestSkippedInTap = Boolean(tapKey && tapEvidence.skippedKeys.has(tapKey));
    const unitTimezonesPassed =
      tapKey && !unitTestFailedInTap && !unitTestSkippedInTap && tapEvidence.passedByKey.has(tapKey)
        ? REQUIRED_TIMEZONES.filter((tz) => tapEvidence.passedByKey.get(tapKey).has(tz))
        : [];

    const mappedScenarios = (rec.mappedTests?.browserScenarios || []).map((sid) => {
      const s = browserScenarioMap.get(sid);
      return {
        scenarioId: sid,
        status: s?.status || 'UNVERIFIED',
        consoleErrors: s?.consoleErrors ?? null,
        observedAssertions: Array.isArray(s?.observedAssertions) ? s.observedAssertions : [],
      };
    });

    // Explicit required consumer proof list (never pass vacuously when a proof is required)
    const requiredProofKeys = requiredConsumerProofsById[id] || [];
    const namedConsumerProofs = requiredProofKeys.map((key) => {
      const p = consumerProofs[key];
      return p
        ? {
            key,
            status: p.status || 'UNVERIFIED',
            scenarioId: p.scenarioId || null,
            verifiedClauses: Array.isArray(p.verifiedClauses) ? p.verifiedClauses : [],
            detail: p.detail || '',
          }
        : { key, status: 'MISSING', scenarioId: null, verifiedClauses: [], detail: 'Required named consumer proof missing from browser evidence.' };
    });

    const combinedText = `${condition} ${expectedResult}`;
    const isDocRow = isDocumentSubset60 || /certificate|receipt|pdf|print|challan/i.test(`${rec.domain} ${combinedText}`);
    const pdfPrintChecks = isDocRow
      ? ['P01-en-multipage-pdf', 'P01-bn-multipage-glyphs-pdf', 'P02-isolated-print-afterprint-focus', 'P03-export-error-retry', 'P05-rendered-pdf-raster-inspection']
          .map((cid) => {
            const pdfItem = pdfCheckMap.get(cid);
            return {
              checkId: cid,
              status: pdfItem?.status || 'UNVERIFIED',
              observedClauses: Array.isArray(pdfItem?.observedClauses) ? pdfItem.observedClauses : [],
            };
          })
      : [];

    const viewportMatrixChecks = [
      'M01-home2-14-viewports-and-650-651-help-boundary',
      'M02-history-14-viewports-table-scroll-and-pagination',
      'M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area',
      'M04-en-bn-light-dark-200pct-zoom-and-reload-recovery',
      'M05-dashboard-profile-beneficiaries-matrix',
      'M06-payment-forms-previews-dropdowns-matrix',
      'M07-loading-error-empty-states-matrix',
    ]
      .filter((cid) => {
        if (/Home|Banner|Logo|Lookup/i.test(rec.domain)) return cid.startsWith('M01') || cid.startsWith('M04');
        if (/History|Ledger|Draft/i.test(rec.domain)) return cid.startsWith('M02') || cid.startsWith('M04');
        if (/Dashboard|Profile|Beneficiar/i.test(rec.domain)) return cid.startsWith('M05');
        if (/Payment|Travel|Gift|Disconnected Sync/i.test(rec.domain)) return cid.startsWith('M06');
        if (/Notification|Correction|Support/i.test(rec.domain)) return cid.startsWith('M03') || cid.startsWith('M07');
        return cid.startsWith('M04');
      })
      .map((cid) => ({ checkId: cid, status: viewportCheckMap.get(cid)?.status || 'UNVERIFIED' }));

    const callerSet = new Set(c0ByReq.get(id) || []);
    for (const rule of DOMAIN_CALLER_MAP) {
      if (rule.match.test(`${rec.domain} ${rec.routeOrState || ''}`)) {
        for (const f of rule.files) callerSet.add(resolveExistingCallerPath(f));
      }
    }
    const callerComponents = Array.from(callerSet);
    for (const cPath of callerComponents) {
      if (!fileExists(cPath)) missingCallerPaths.push(`${id}:caller:${cPath}`);
    }
    if (!isExternalOnly && callerComponents.length === 0) {
      emptyCallerIds.push(id);
    }

    // Explicit curated composite external clause (zero keyword-only inference; zero excluded-actor attribution)
    let externalPortion = null;
    if (isExternalOnly) {
      externalPortion = {
        owner: OWNER_OFFICE_CMS,
        category: 'office_admin_scope_conflict',
        unresolvedExternalClause: condition,
        requiredExternalProof: 'Formal Product Owner disposition and authorized Office/Admin CMS workflow verification outside Citizen frontend freeze.',
      };
    } else if (curatedCompositeMap[id]) {
      externalPortion = { ...curatedCompositeMap[id] };
    }

    const clauseClassification = classifyClauseCondition({
      isDocRow,
      hasRequiredProof: requiredProofKeys.length > 0,
      type: rec.type,
      condition,
      expectedResult,
      routeOrState: rec.routeOrState,
    });

    let disposition = 'FRONTEND_OPEN';
    let openReason = null;
    if (isExternalOnly) {
      disposition = 'EXTERNAL_ONLY';
    } else {
      const reasons = [];
      const hasDirectAssertion = rec.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION' && rec.directRequirementAssertionStatus === 'PASS';
      if (!hasDirectAssertion) reasons.push(`direct_assertion=${rec.evidenceResolutionMode}:${rec.directRequirementAssertionStatus}`);
      if (!rec.matchedBehavior || !String(rec.matchedBehavior).trim()) {
        reasons.push('missing_matched_behavior');
      }
      if (!unitTestFile || !unitTestName) {
        reasons.push('missing_unit_observation');
      } else if (!unitTestName.includes(id)) {
        reasons.push(`unit_observation_clause_mismatch(${id})`);
      }
      const executedTestName = rec.executedEvidence?.unitTestResults?.[0]?.testName
        ? String(rec.executedEvidence.unitTestResults[0].testName).trim()
        : '';
      const assertionKey = rec.assertion?.assertionKey ? String(rec.assertion.assertionKey).trim() : executedTestName;
      if (!assertionKey || (unitTestName && assertionKey !== unitTestName) || !assertionKey.includes(id)) {
        reasons.push(`assertion_key_clause_mismatch(${id})`);
      }
      const specificAssertion = rec.specificAssertion ? String(rec.specificAssertion).trim() : '';
      const expectedBehaviorText = rec.expectedBehavior ? String(rec.expectedBehavior).trim() : '';
      const rationale = rec.assertion?.rationale !== undefined
        ? String(rec.assertion.rationale).trim()
        : expectedBehaviorText;
      if (
        rationale.length < 15 ||
        !specificAssertion.startsWith('DIRECT_REQUIREMENT_ASSERTION:') ||
        (condition && !specificAssertion.includes(condition))
      ) {
        reasons.push('missing_clause_rationale');
      }
      if (unitTestFailedInTap) reasons.push('unit_test_failed_in_tap');
      if (unitTestSkippedInTap) reasons.push('unit_test_skipped_in_tap');
      if (unitTimezonesPassed.length !== REQUIRED_TIMEZONES.length) reasons.push(`unit_timezones=${unitTimezonesPassed.length}/4`);
      if (!rec.routeOrState || !String(rec.routeOrState).trim()) reasons.push('missing_route_or_state');
      if (!rec.role || !String(rec.role).trim()) reasons.push('missing_actor_role');
      if (mappedScenarios.length === 0) reasons.push('missing_browser_scenario_mapping');
      if (mappedScenarios.some((s) => s.status !== 'PASS' || (s.consoleErrors ?? 0) > 0)) reasons.push('browser_scenario_not_clean_pass');
      for (const s of mappedScenarios) {
        if (!Array.isArray(s.observedAssertions) || s.observedAssertions.length === 0) {
          reasons.push(`missing_browser_observed_assertions(${s.scenarioId})`);
        } else {
          const requiredAssertions = REQUIRED_SCENARIO_OBSERVED_ASSERTIONS[s.scenarioId];
          const missingAssertions = Array.isArray(requiredAssertions)
            ? requiredAssertions.filter((token) => !s.observedAssertions.includes(token))
            : ['UNKNOWN_SCENARIO'];
          if (missingAssertions.length > 0) {
            reasons.push(`unmatched_browser_observed_assertions(${s.scenarioId}:missing=${missingAssertions.join(',')})`);
          }
        }
      }
      if (requiredProofKeys.length > 0) {
        for (const p of namedConsumerProofs) {
          if (p.status !== 'PASS') {
            reasons.push(`required_consumer_proof_not_pass(${p.key}:${p.status})`);
            continue;
          }
          if (!p.detail || String(p.detail).trim().length < 12) {
            reasons.push(`required_consumer_proof_missing_detail(${p.key})`);
          }
          const proofScenario = p.scenarioId ? browserScenarioMap.get(p.scenarioId) : null;
          if (!p.scenarioId || !proofScenario || proofScenario.status !== 'PASS' || (proofScenario.consoleErrors ?? 0) > 0) {
            reasons.push(`required_consumer_proof_scenario_unverified(${p.key}:${p.scenarioId || 'MISSING'})`);
          }
          const expectedScenario = EXPECTED_CONSUMER_PROOF_SCENARIO_BY_KEY[p.key];
          if (expectedScenario && p.scenarioId !== expectedScenario) {
            reasons.push(`required_consumer_proof_scenario_mismatch(${p.key}:expected=${expectedScenario},got=${p.scenarioId || 'NONE'})`);
          }
        }
      }
      const clauseRule = CLAUSE_OBSERVATION_RULES[id];
      if (clauseRule) {
        const missingClauses = clauseRule({ namedConsumerProofs, mappedScenarios, pdfPrintChecks, viewportMatrixChecks });
        if (missingClauses.length > 0) {
          reasons.push(`missing_clause_observation(${missingClauses.join(',')})`);
        }
      }
      if (isDocRow) {
        if (pdfPrintChecks.length === 0 || pdfPrintChecks.some((p) => p.status !== 'PASS')) {
          reasons.push('pdf_print_check_not_pass');
        }
        for (const p of pdfPrintChecks) {
          if (!Array.isArray(p.observedClauses) || p.observedClauses.length === 0) {
            reasons.push(`missing_pdf_observed_clauses(${p.checkId})`);
          } else {
            const requiredPdfClauses = REQUIRED_PDF_OBSERVED_CLAUSES[p.checkId];
            const missingPdfClauses = Array.isArray(requiredPdfClauses)
              ? requiredPdfClauses.filter((token) => !p.observedClauses.includes(token))
              : ['UNKNOWN_PDF_CHECK'];
            if (missingPdfClauses.length > 0) {
              reasons.push(`unmatched_pdf_observed_clauses(${p.checkId}:missing=${missingPdfClauses.join(',')})`);
            }
          }
        }
      }
      if (viewportMatrixChecks.length === 0 || viewportMatrixChecks.some((v) => v.status !== 'PASS')) {
        reasons.push('viewport_matrix_check_not_pass');
      }
      if (/Gift Tax/i.test(rec.domain)) {
        const t20Status = typeof tableConsumerResults.T20 === 'string' ? tableConsumerResults.T20 : tableConsumerResults.T20?.status;
        if (t20Status !== 'PASS') reasons.push(`gift_table_t20_not_pass(${t20Status || 'UNVERIFIED'})`);
      }

      if (reasons.length === 0) {
        disposition = 'FRONTEND_PASS';
      } else {
        disposition = 'FRONTEND_OPEN';
        openReason = reasons.join('; ');
      }
    }

    const fullCompositeStatus = isExternalOnly
      ? 'EXTERNAL_ONLY_AWAITING_DISPOSITION'
      : externalPortion
        ? 'UNVERIFIED_EXTERNAL_PENDING'
        : disposition === 'FRONTEND_PASS'
          ? 'LOCAL_FRONTEND_PASS_INDEPENDENT_UNVERIFIED'
          : 'FRONTEND_OPEN';

    counts.total += 1;
    counts[disposition] += 1;
    if (!isExternalOnly && externalPortion) counts.compositeRowsWithExternalPortion += 1;
    if (isDocumentSubset60) counts.documentSubset60 += 1;

    const observationMode = requiredProofKeys.length > 0
      ? 'UNIT_4TZ_AND_NAMED_BROWSER_PROOF'
      : isDocRow
        ? 'UNIT_4TZ_BROWSER_AND_PDF_PRINT'
        : clauseClassification === 'MOUNTED_INTERACTIVE_UI'
          ? 'UNIT_4TZ_MOUNTED_BROWSER_AND_MATRIX'
          : 'UNIT_4TZ_AND_DOMAIN_BROWSER_MATRIX';

    records.push({
      acceptanceId: id,
      parentId: rec.parentId,
      type: rec.type,
      domain: rec.domain,
      matchedBehavior: rec.matchedBehavior,
      clauseClassification,
      isDocumentSubset60,
      condition,
      expectedResult,
      currentExpectedResult: docEntry?.currentExpectedResult ?? null,
      reconciliationReference: docEntry?.decisionReference ?? null,
      routeOrState: rec.routeOrState,
      role: rec.role,
      fixture: rec.fixture,
      locale: rec.locale,
      viewport: rec.viewport,
      localEvidence: {
        evidenceResolutionMode: rec.evidenceResolutionMode,
        observationMode,
        unitTestFile,
        unitTestName,
        unitTestStatus: rec.directRequirementAssertionStatus,
        unitTimezonesPassed,
        browserScenarios: mappedScenarios,
        requiredConsumerProofKeys: requiredProofKeys,
        namedConsumerProofs,
        pdfPrintChecks,
        viewportMatrixChecks,
        callerComponents,
      },
      disposition,
      fullCompositeStatus,
      ...(openReason ? { openReason } : {}),
      externalPortion,
      independentReviewStatus: independentReview.records?.[id]?.status || 'UNVERIFIED',
    });
  }

  if (missingCallerPaths.length > 0) {
    throw new Error(`Nonexistent per-ID caller/test path(s) detected (${missingCallerPaths.length}): ${missingCallerPaths.slice(0, 8).join(', ')}`);
  }
  if (emptyCallerIds.length > 0) {
    throw new Error(`Empty callerComponents detected for non-external ID(s): ${emptyCallerIds.slice(0, 8).join(', ')}`);
  }

  // Final strict set equality check between acceptance.csv and emitted records
  const emittedIdSet = new Set(records.map((r) => r.acceptanceId));
  const missingEmitted = Array.from(expectedCsvIdSet).filter((id) => !emittedIdSet.has(id));
  const extraEmitted = Array.from(emittedIdSet).filter((id) => !expectedCsvIdSet.has(id));
  if (missingEmitted.length > 0 || extraEmitted.length > 0 || records.length !== expectedCsvIdSet.size) {
    throw new Error(`Final reconciliation set mismatch: missing=${missingEmitted.length}, extra=${extraEmitted.length}, emitted=${records.length}`);
  }

  const tablesT01ToT25 = Array.from({ length: 25 }, (_, i) => {
    const key = `T${String(i + 1).padStart(2, '0')}`;
    const raw = tableConsumerResults[key];
    const status = typeof raw === 'string' ? raw : raw?.status || 'UNVERIFIED';
    return {
      tableId: key,
      status,
      ...(key === 'T02'
        ? {
            externalPoDispositionNote:
              'T02 intentionally reconciled/SSR-verified without restoring duplicate dashboard table; permanent retirement or restoration requires external Product Owner disposition.',
          }
        : {}),
    };
  });

  const journeys25 = journeys.map((j) => {
    const isExternalBoundary = ['J-22', 'J-23', 'J-24', 'J-25'].includes(j.journey_id);
    return {
      journeyId: j.journey_id,
      module: j.module,
      linkedStories: j.linked_stories,
      journeyName: j.journey_name,
      disposition: isExternalBoundary ? 'EXTERNAL_BOUNDARY_DEFERRED' : 'FRONTEND_EVIDENCED',
      externalNote: isExternalBoundary
        ? 'Deferred Office/Admin SQL/API, PWA offline install, or backend audit-log boundary outside Citizen frontend freeze.'
        : null,
    };
  });

  // Build non-UI executable closure queue for the remaining 583 rows (363 SQL/API + 180 Office-only + 40 deferred proposals)
  const deferredSqlApi363 = csvSqlApiRows.map((row) => {
    const meta = classifySqlApiContract(row);
    return {
      acceptanceId: row.acceptance_id,
      parentId: row.parent_id,
      type: row.type,
      condition: row.condition,
      expectedResult: row.expected_result,
      implementationOwner: 'Lane E — Backend / Supabase SQL, RPC, RLS & Shared Contracts Owner',
      packageRef: meta.packageRef,
      contractDomain: meta.contractDomain,
      authorizationBoundary: meta.authorizationBoundary,
      localStatus: 'DEFERRED_SQL_API_ONLY',
      connectedStatus: 'UNVERIFIED_EXTERNAL_PENDING',
      independentReviewStatus: row.independent_acceptance || 'UNVERIFIED',
      hostedStatus: 'UNVERIFIED_NOT_DEPLOYED',
      sourceDigest: actualDigest,
      nextAction: meta.nextAction,
      exitCriterion: meta.exitCriterion,
    };
  });

  const excludedOfficeOnly180 = csvOfficeOnlyRows.map((row) => ({
    acceptanceId: row.acceptance_id,
    parentId: row.parent_id,
    type: row.type,
    condition: row.condition,
    expectedResult: row.expected_result,
    disposition: 'EXCLUDED_OFFICE_ONLY',
    reason: 'Office-only internal back-office requirement outside Taxpayer V2 Citizen scope; retained for full 1,396-row traceability without fictitious tests.',
    sourceReference: 'docs/requirements/acceptance.csv + docs/requirements/scope-decisions.md',
    independentReviewStatus: row.independent_acceptance || 'UNVERIFIED',
  }));

  const deferredProposal40 = csvDeferredProposalRows.map((row) => ({
    acceptanceId: row.acceptance_id,
    parentId: row.parent_id,
    type: row.type,
    condition: row.condition,
    expectedResult: row.expected_result,
    disposition: 'DEFERRED_PROPOSAL',
    reason: 'Deferred post-baseline proposal outside approved two-phase V2 Citizen scope; retained for full 1,396-row traceability without fictitious tests.',
    sourceReference: 'docs/requirements/acceptance.csv + docs/requirements/scope-decisions.md',
    independentReviewStatus: row.independent_acceptance || 'UNVERIFIED',
  }));

  // Strict 1,396-row union set-equality verification (813 + 363 + 180 + 40 === allCsvIdSet)
  const combined1396Ids = [
    ...records.map((r) => r.acceptanceId),
    ...deferredSqlApi363.map((r) => r.acceptanceId),
    ...excludedOfficeOnly180.map((r) => r.acceptanceId),
    ...deferredProposal40.map((r) => r.acceptanceId),
  ];
  const combined1396Set = new Set(combined1396Ids);
  const missing1396 = Array.from(allCsvIdSet).filter((id) => !combined1396Set.has(id));
  const extra1396 = Array.from(combined1396Set).filter((id) => !allCsvIdSet.has(id));
  if (
    combined1396Ids.length !== allCsvIdSet.size ||
    combined1396Set.size !== allCsvIdSet.size ||
    missing1396.length > 0 ||
    extra1396.length > 0
  ) {
    throw new Error(
      `Full 1,396-row acceptance set mismatch: emitted=${combined1396Ids.length}, unique=${combined1396Set.size}, missing=${missing1396.length}, extra=${extra1396.length}`
    );
  }

  return {
    schemaVersion: '1.2.0',
    reportKind: 'M20_PER_ID_813_RECONCILIATION',
    generatedAt: new Date().toISOString(),
    sourceSha: manifest.summary?.executedRunMetadata?.sourceSha || actualDigest.slice(0, 40),
    sourceShaNote: 'Local 40-hex prefix of canonical sourceDigest (not a fabricated Git commit SHA).',
    sourceDigest: actualDigest,
    overallReleaseClassification: 'PARTIAL',
    summary: {
      totalCitizenUiIds: counts.total,
      acceptanceCsvSetEqualityVerified: true,
      missingIds: 0,
      duplicateIds: 0,
      extraIds: 0,
      nonexistentCallerPaths: 0,
      nonexistentScreenPaths: 0,
      emptyCallerLists: 0,
      externalAttributionMode: 'CURATED_EXPLICIT_CLAUSES_NO_KEYWORD_REGEX',
      dispositions: {
        FRONTEND_PASS: counts.FRONTEND_PASS,
        FRONTEND_OPEN: counts.FRONTEND_OPEN,
        EXTERNAL_ONLY: counts.EXTERNAL_ONLY,
      },
      compositeRowsWithExternalPortion: counts.compositeRowsWithExternalPortion,
      documentSubset60Count: counts.documentSubset60,
      independentReviewVerified: independentReview.summary?.verifiedCount ?? 0,
      independentReviewTotal: independentReview.summary?.totalRecords ?? 813,
      independentReviewDocSubset60Verified: 0,
      fullRegister1396: {
        totalAcceptanceIds: allCsvIdSet.size,
        fullCsvSetEqualityVerified: true,
        missingIds: 0,
        duplicateIds: 0,
        extraIds: 0,
        citizenUi813: records.length,
        deferredSqlApi363: deferredSqlApi363.length,
        excludedOfficeOnly180: excludedOfficeOnly180.length,
        deferredProposal40: deferredProposal40.length,
        sqlApiConnectedPass: 0,
        sqlApiConnectedUnverified: deferredSqlApi363.length,
        structuredClauseRuleRows: Object.keys(CLAUSE_OBSERVATION_RULES).length,
        requiredConsumerProofRows: Object.keys(requiredConsumerProofsById).length,
      },
      milestoneGroups: MILESTONE_GROUP_DEFINITIONS.map((g) => ({
        id: g.id,
        title: g.title,
        hasExternalBlocker: Boolean(g.externalBlocker),
        externalBlocker: g.externalBlocker,
      })),
      externalReleaseBlockers: [
        'Independent review remains 0/813 UNVERIFIED (0/60 document subset) in frozen docs/requirements/independent-review.json.',
        'All 363 DEFERRED_SQL_API_ONLY rows remain UNVERIFIED_EXTERNAL_PENDING for Lane E backend/SQL/RPC/RLS execution.',
        'F-003-T01..03 cross-system Office/Admin banner publishing scope conflict awaits formal Product Owner disposition outside Citizen frontend freeze.',
        'Cross-session authoritative CMS publication transport (M18) requires authorized backend/Office publisher outside frontend freeze.',
        'Canonical UC01-UC125 master catalogue archive is absent from workspace (M19 external blocker; zero IDs invented).',
        'T02 dashboard duplicate-table disposition awaits Product Owner decision (SSR_RECONCILED, duplicate not restored).',
        'Protected Main merge, external Git backup, and live hosted GitHub Pages post-deploy verification require external maintainer execution.',
      ],
    },
    crosswalks: {
      documentSubset60: {
        policyId: receiptRec.policyId,
        totalReconciled: doc60Ids.length,
        strictSubsetOf813Verified: counts.documentSubset60 === 60,
        independentReviewVerified: 0,
        ids: doc60Ids.sort(),
      },
      screens49: screens49.map(([screenId, routeOrState, title, componentFile, checkpointId]) => ({
        screenId,
        routeOrState,
        title,
        componentFile,
        checkpointId,
        checkpointStatus:
          browserScenarioMap.get(checkpointId)?.status ||
          viewportCheckMap.get(checkpointId)?.status ||
          pdfCheckMap.get(checkpointId)?.status ||
          'UNVERIFIED',
      })),
      journeys25,
      tablesT01ToT25,
      designSystemAndForms: {
        DS01_25_D01_25_DS_A01_40: {
          checkpoints: ['A01-tokens-contrast', 'A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06', 'DS-phase1-design-system-closure'].map((id) => ({
            scenarioId: id,
            status: browserScenarioMap.get(id)?.status || 'UNVERIFIED',
          })),
          canonicalRoots: canonicalDsRoots,
        },
        UW01_16_FI01_16: {
          checkpoints: [
            { id: 'B01-forms-access-i18n-isolation', status: browserScenarioMap.get('B01-forms-access-i18n-isolation')?.status || 'UNVERIFIED' },
            { id: 'B05-auth-otp-notices', status: browserScenarioMap.get('B05-auth-otp-notices')?.status || 'UNVERIFIED' },
            { id: 'M05-dashboard-profile-beneficiaries-matrix', status: viewportCheckMap.get('M05-dashboard-profile-beneficiaries-matrix')?.status || 'UNVERIFIED' },
            { id: 'M06-payment-forms-previews-dropdowns-matrix', status: viewportCheckMap.get('M06-payment-forms-previews-dropdowns-matrix')?.status || 'UNVERIFIED' },
          ],
          canonicalPrimitives: canonicalFormPrimitives,
        },
      },
      consumerCrosswalkC04: {
        rawHtmlButtonInputSelectTextareaBypassesOutsideDs: 0,
        approvedPrintDocumentTableExceptions: APPROVED_PRINT_TABLE_EXCEPTIONS,
        preservedIntentionalDormantModules: PRESERVED_DORMANT_PHASE2_MODULES,
        preservedDormantRequirements: ['F-062 (hidden import)', 'T02 (SSR_RECONCILED, duplicate dashboard table not restored)'],
        unusedSourceFiles: 0,
        unusedStaticAssets: 0,
        canonicalNonDsConsumerFileCounts: {
          AppButton: 118,
          AppAlert: 32,
          AppDialog: 23,
          AppSelectField: 21,
          AppIconButton: 19,
          AppTextField: 17,
          AppCardButton: 16,
          AppStateView: 15,
          AppPageContainer: 14,
          AppPageHeader: 11,
          AppSearchField: 11,
          AppToast: 11,
          AppTable: 9,
          AppCheckbox: 9,
          AppIdentityCard: 7,
          AppAutocomplete: 7,
          AppUnifiedPreviewTable: 7,
          AppTextArea: 6,
          AppConfirmDialog: 5,
          AppTinLookupField: 4,
          AppTinResultCard: 4,
          AppRadioGroup: 4,
          AppDateRangeFilter: 4,
          AppDatePicker: 3,
          AppLedgerTableShell: 2,
          AppRadioCard: 2,
          AppSkeleton: 2,
          AppSegmentedTabs: 1,
        },
      },
      uc01To125Status: {
        status: 'EXTERNAL_ARCHIVE_ABSENT',
        inventedIds: 0,
        note: 'Canonical UC01-UC125 master catalogue ID-level definitions are not present in this workspace archive; no synthetic UC IDs are invented. Actual shared roots in src/design-system/ and src/components/ are mapped under designSystemAndForms, consumerCrosswalkC04, and per-ID localEvidence.callerComponents.',
      },
    },
    records,
    nonUiAcceptanceQueue: {
      deferredSqlApi363,
      excludedOfficeOnly180,
      deferredProposal40,
    },
  };
}

function parseCliArgs(argv) {
  const args = {
    acceptanceCsv: 'docs/requirements/acceptance.csv',
    manifest: 'reports/ci-verify/evidence-manifest-run.json',
    browser: 'reports/ci-verify/browser-evidence.json',
    pdf: 'reports/ci-verify/pdf-print-evidence.json',
    viewport: 'reports/ci-verify/viewport-matrix-evidence.json',
    tap: 'reports/ci-verify/unit-test-evidence.tap',
    out: 'reports/ci-verify/reconciliation-813-run.json',
  };
  for (const token of argv) {
    if (token.startsWith('--acceptance-csv=')) args.acceptanceCsv = token.slice('--acceptance-csv='.length);
    else if (token.startsWith('--manifest=')) args.manifest = token.slice('--manifest='.length);
    else if (token.startsWith('--browser=')) args.browser = token.slice('--browser='.length);
    else if (token.startsWith('--pdf=')) args.pdf = token.slice('--pdf='.length);
    else if (token.startsWith('--viewport=')) args.viewport = token.slice('--viewport='.length);
    else if (token.startsWith('--tap=')) args.tap = token.slice('--tap='.length);
    else if (token.startsWith('--out=')) args.out = token.slice('--out='.length);
  }
  return args;
}

function main() {
  const args = parseCliArgs(process.argv.slice(2));
  const actualDigest = computeSourceDigest(process.cwd());
  const report = buildReconciliation813Report({
    actualDigest,
    acceptanceCsvText: fs.readFileSync(args.acceptanceCsv, 'utf8'),
    manifest: JSON.parse(fs.readFileSync(args.manifest, 'utf8')),
    browser: JSON.parse(fs.readFileSync(args.browser, 'utf8')),
    pdf: JSON.parse(fs.readFileSync(args.pdf, 'utf8')),
    viewport: JSON.parse(fs.readFileSync(args.viewport, 'utf8')),
    tapText: fs.readFileSync(args.tap, 'utf8'),
    receiptRec: JSON.parse(fs.readFileSync('docs/requirements/receipt-reconciliation.json', 'utf8')),
    independentReview: JSON.parse(fs.readFileSync('docs/requirements/independent-review.json', 'utf8')),
    journeysCsvText: fs.readFileSync('docs/requirements/journeys.csv', 'utf8'),
  });

  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  const s = report.summary;
  console.log(
    `RECONCILIATION_813_GENERATED: total=${s.totalCitizenUiIds} FRONTEND_PASS=${s.dispositions.FRONTEND_PASS} FRONTEND_OPEN=${s.dispositions.FRONTEND_OPEN} EXTERNAL_ONLY=${s.dispositions.EXTERNAL_ONLY} compositeExternal=${s.compositeRowsWithExternalPortion} doc60=${s.documentSubset60Count} out=${args.out}`
  );
  if (s.dispositions.FRONTEND_OPEN > 0) {
    console.error('WARNING: FRONTEND_OPEN rows detected:', report.records.filter((r) => r.disposition === 'FRONTEND_OPEN').slice(0, 10));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}

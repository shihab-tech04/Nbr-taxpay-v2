import fs from 'node:fs';
import path from 'node:path';

export const FROZEN_BASELINE_SHA = 'ef11268096b522700f6b161fd0fb106f15db07c3';
export const FROZEN_BASELINE_SOURCE_DIGEST = '73c44849333479a21456140c0582931cf571e9476499cdba3967d8d4a24faa70';
export const UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS = [
  { acceptanceId: 'F-003-T01', reason: 'Office-only cross-system scope conflict' },
  { acceptanceId: 'F-003-T02', reason: 'Office-only cross-system scope conflict' },
  { acceptanceId: 'F-003-T03', reason: 'Office-only cross-system scope conflict' },
];
export const INTENTIONALLY_BROAD_REGRESSION_IDS = ['US-001-T02', 'US-005-T01', 'US-005-T02'];
export const REPAIRED_EXISTING_R_IDS = ['F-020-T03', 'F-022-T03', 'F-023-T03', 'F-039-T03', 'F-031-T02', 'F-031-T03', 'F-178-T01'];

export const FROZEN_R_281_IDS = [
  "F-001-T01",
  "F-001-T02",
  "F-001-T03",
  "F-003-T02",
  "F-004-T03",
  "F-007-T03",
  "F-009-T03",
  "F-011-T01",
  "F-011-T02",
  "F-011-T03",
  "F-015-T01",
  "F-015-T02",
  "F-016-T01",
  "F-016-T02",
  "F-016-T03",
  "F-019-T01",
  "F-019-T02",
  "F-019-T03",
  "F-020-T01",
  "F-020-T02",
  "F-020-T03",
  "F-021-T01",
  "F-021-T02",
  "F-021-T03",
  "F-022-T01",
  "F-022-T02",
  "F-022-T03",
  "F-023-T01",
  "F-023-T02",
  "F-023-T03",
  "F-024-T01",
  "F-024-T02",
  "F-024-T03",
  "F-026-T01",
  "F-026-T02",
  "F-026-T03",
  "F-027-T01",
  "F-027-T02",
  "F-027-T03",
  "F-028-T01",
  "F-028-T02",
  "F-028-T03",
  "F-029-T01",
  "F-029-T02",
  "F-029-T03",
  "F-030-T01",
  "F-030-T02",
  "F-030-T03",
  "F-031-T01",
  "F-031-T02",
  "F-031-T03",
  "F-039-T01",
  "F-039-T02",
  "F-039-T03",
  "F-047-T01",
  "F-048-T01",
  "F-050-T01",
  "F-052-T01",
  "F-055-T01",
  "F-055-T02",
  "F-055-T03",
  "F-056-T01",
  "F-056-T02",
  "F-056-T03",
  "F-057-T01",
  "F-057-T02",
  "F-057-T03",
  "F-058-T01",
  "F-058-T02",
  "F-058-T03",
  "F-059-T01",
  "F-059-T02",
  "F-059-T03",
  "F-060-T01",
  "F-060-T02",
  "F-060-T03",
  "F-061-T01",
  "F-061-T02",
  "F-061-T03",
  "F-062-T01",
  "F-062-T02",
  "F-062-T03",
  "F-063-T01",
  "F-063-T02",
  "F-063-T03",
  "F-065-T01",
  "F-065-T02",
  "F-065-T03",
  "F-066-T01",
  "F-066-T02",
  "F-066-T03",
  "F-067-T01",
  "F-067-T02",
  "F-067-T03",
  "F-068-T01",
  "F-068-T02",
  "F-068-T03",
  "F-069-T01",
  "F-069-T02",
  "F-069-T03",
  "F-070-T01",
  "F-070-T02",
  "F-070-T03",
  "F-074-T01",
  "F-074-T02",
  "F-074-T03",
  "F-081-T02",
  "F-081-T03",
  "F-083-T01",
  "F-083-T03",
  "F-085-T01",
  "F-086-T01",
  "F-086-T03",
  "F-087-T01",
  "F-087-T02",
  "F-098-T01",
  "F-098-T02",
  "F-098-T03",
  "F-099-T01",
  "F-099-T02",
  "F-099-T03",
  "F-100-T01",
  "F-100-T02",
  "F-100-T03",
  "F-101-T01",
  "F-101-T02",
  "F-101-T03",
  "F-102-T01",
  "F-102-T02",
  "F-102-T03",
  "F-103-T01",
  "F-103-T02",
  "F-103-T03",
  "F-121-T02",
  "F-125-T01",
  "F-125-T02",
  "F-125-T03",
  "F-131-T01",
  "F-131-T02",
  "F-131-T03",
  "F-132-T01",
  "F-134-T01",
  "F-134-T02",
  "F-134-T03",
  "F-136-T01",
  "F-136-T02",
  "F-136-T03",
  "F-140-T01",
  "F-140-T03",
  "F-166-T01",
  "F-166-T02",
  "F-166-T03",
  "F-167-T01",
  "F-167-T02",
  "F-167-T03",
  "F-168-T01",
  "F-168-T02",
  "F-171-T01",
  "F-172-T01",
  "F-178-T01",
  "F-178-T02",
  "F-178-T03",
  "US-001-T01",
  "US-001-T03",
  "US-002-T01",
  "US-002-T02",
  "US-002-T03",
  "US-005-T03",
  "US-009-T01",
  "US-010-T01",
  "US-010-T02",
  "US-010-T03",
  "US-011-T01",
  "US-011-T02",
  "US-011-T03",
  "US-012-T01",
  "US-012-T02",
  "US-012-T03",
  "US-013-T01",
  "US-013-T02",
  "US-013-T03",
  "US-014-T01",
  "US-014-T02",
  "US-014-T03",
  "US-015-T01",
  "US-015-T02",
  "US-015-T03",
  "US-016-T01",
  "US-016-T02",
  "US-016-T03",
  "US-017-T01",
  "US-017-T02",
  "US-017-T03",
  "US-019-T01",
  "US-019-T02",
  "US-019-T03",
  "US-020-T01",
  "US-020-T03",
  "US-029-T02",
  "US-029-T03",
  "US-036-T03",
  "US-039-T01",
  "US-040-T03",
  "US-047-T01",
  "US-047-T02",
  "US-047-T03",
  "US-048-T01",
  "US-048-T02",
  "US-048-T03",
  "US-049-T01",
  "US-049-T02",
  "US-049-T03",
  "US-051-T01",
  "US-051-T02",
  "US-051-T03",
  "US-052-T01",
  "US-052-T02",
  "US-052-T03",
  "US-053-T01",
  "US-053-T02",
  "US-053-T03",
  "US-054-T01",
  "US-054-T02",
  "US-054-T03",
  "US-055-T01",
  "US-055-T02",
  "US-055-T03",
  "US-059-T01",
  "US-059-T02",
  "US-059-T03",
  "US-074-T01",
  "US-074-T02",
  "US-074-T03",
  "US-075-T01",
  "US-075-T02",
  "US-075-T03",
  "US-087-T01",
  "US-094-T01",
  "US-094-T02",
  "US-094-T03",
  "US-095-T01",
  "US-095-T02",
  "US-095-T03",
  "US-109-T01",
  "US-109-T02",
  "US-109-T03",
  "US-111-T03",
  "US-123-T01",
  "US-123-T02",
  "US-123-T03",
  "US-125-T01",
  "US-125-T02",
  "US-125-T03",
  "US-127-T01",
  "US-127-T02",
  "US-127-T03",
  "US-128-T01",
  "US-128-T02",
  "US-128-T03",
  "US-129-T01",
  "US-131-T01",
  "US-131-T02",
  "US-131-T03",
  "US-132-T01",
  "US-132-T02",
  "US-132-T03",
  "US-137-T01",
  "US-137-T02",
  "US-137-T03",
  "US-167-T02",
  "US-168-T01",
  "US-168-T02",
  "US-168-T03",
  "US-169-T01",
  "US-169-T02",
  "US-172-T01",
  "US-172-T03",
  "US-173-T01",
  "US-181-T01",
  "US-181-T02",
  "US-181-T03"
];

export const FROZEN_EARLIEST_54_IDS = [
  "F-001-T01",
  "F-001-T02",
  "F-001-T03",
  "F-098-T01",
  "F-098-T02",
  "F-098-T03",
  "F-099-T01",
  "F-099-T02",
  "F-099-T03",
  "F-100-T01",
  "F-100-T02",
  "F-100-T03",
  "F-101-T01",
  "F-101-T02",
  "F-101-T03",
  "F-102-T01",
  "F-102-T02",
  "F-102-T03",
  "F-103-T01",
  "F-103-T02",
  "F-103-T03",
  "F-131-T01",
  "F-131-T02",
  "F-131-T03",
  "F-167-T01",
  "F-167-T02",
  "F-167-T03",
  "US-001-T01",
  "US-001-T03",
  "US-002-T01",
  "US-002-T02",
  "US-002-T03",
  "US-005-T03",
  "US-019-T01",
  "US-019-T02",
  "US-019-T03",
  "US-054-T01",
  "US-054-T02",
  "US-054-T03",
  "US-094-T01",
  "US-094-T02",
  "US-094-T03",
  "US-095-T01",
  "US-095-T02",
  "US-095-T03",
  "US-127-T01",
  "US-127-T02",
  "US-127-T03",
  "US-128-T01",
  "US-128-T02",
  "US-128-T03",
  "US-168-T01",
  "US-168-T02",
  "US-168-T03"
];

export const FROZEN_B_280_IDS = [
  "F-001-T01",
  "F-001-T02",
  "F-001-T03",
  "F-004-T03",
  "F-007-T03",
  "F-009-T03",
  "F-011-T01",
  "F-011-T02",
  "F-011-T03",
  "F-015-T01",
  "F-015-T02",
  "F-016-T01",
  "F-016-T02",
  "F-016-T03",
  "F-019-T01",
  "F-019-T02",
  "F-019-T03",
  "F-020-T01",
  "F-020-T02",
  "F-020-T03",
  "F-021-T01",
  "F-021-T02",
  "F-021-T03",
  "F-022-T01",
  "F-022-T02",
  "F-022-T03",
  "F-023-T01",
  "F-023-T02",
  "F-023-T03",
  "F-024-T01",
  "F-024-T02",
  "F-024-T03",
  "F-026-T01",
  "F-026-T02",
  "F-026-T03",
  "F-027-T01",
  "F-027-T02",
  "F-027-T03",
  "F-028-T01",
  "F-028-T02",
  "F-028-T03",
  "F-029-T01",
  "F-029-T02",
  "F-029-T03",
  "F-030-T01",
  "F-030-T02",
  "F-030-T03",
  "F-031-T01",
  "F-031-T02",
  "F-031-T03",
  "F-039-T01",
  "F-039-T02",
  "F-039-T03",
  "F-047-T01",
  "F-048-T01",
  "F-050-T01",
  "F-052-T01",
  "F-055-T01",
  "F-055-T02",
  "F-055-T03",
  "F-056-T01",
  "F-056-T02",
  "F-056-T03",
  "F-057-T01",
  "F-057-T02",
  "F-057-T03",
  "F-058-T01",
  "F-058-T02",
  "F-058-T03",
  "F-059-T01",
  "F-059-T02",
  "F-059-T03",
  "F-060-T01",
  "F-060-T02",
  "F-060-T03",
  "F-061-T01",
  "F-061-T02",
  "F-061-T03",
  "F-062-T01",
  "F-062-T02",
  "F-062-T03",
  "F-063-T01",
  "F-063-T02",
  "F-063-T03",
  "F-065-T01",
  "F-065-T02",
  "F-065-T03",
  "F-066-T01",
  "F-066-T02",
  "F-066-T03",
  "F-067-T01",
  "F-067-T02",
  "F-067-T03",
  "F-068-T01",
  "F-068-T02",
  "F-068-T03",
  "F-069-T01",
  "F-069-T02",
  "F-069-T03",
  "F-070-T01",
  "F-070-T02",
  "F-070-T03",
  "F-074-T01",
  "F-074-T02",
  "F-074-T03",
  "F-081-T02",
  "F-081-T03",
  "F-083-T01",
  "F-083-T03",
  "F-085-T01",
  "F-086-T01",
  "F-086-T03",
  "F-087-T01",
  "F-087-T02",
  "F-098-T01",
  "F-098-T02",
  "F-098-T03",
  "F-099-T01",
  "F-099-T02",
  "F-099-T03",
  "F-100-T01",
  "F-100-T02",
  "F-100-T03",
  "F-101-T01",
  "F-101-T02",
  "F-101-T03",
  "F-102-T01",
  "F-102-T02",
  "F-102-T03",
  "F-103-T01",
  "F-103-T02",
  "F-103-T03",
  "F-121-T02",
  "F-125-T01",
  "F-125-T02",
  "F-125-T03",
  "F-131-T01",
  "F-131-T02",
  "F-131-T03",
  "F-132-T01",
  "F-134-T01",
  "F-134-T02",
  "F-134-T03",
  "F-136-T01",
  "F-136-T02",
  "F-136-T03",
  "F-140-T01",
  "F-140-T03",
  "F-166-T01",
  "F-166-T02",
  "F-166-T03",
  "F-167-T01",
  "F-167-T02",
  "F-167-T03",
  "F-168-T01",
  "F-168-T02",
  "F-171-T01",
  "F-172-T01",
  "F-178-T01",
  "F-178-T02",
  "F-178-T03",
  "US-001-T01",
  "US-001-T03",
  "US-002-T01",
  "US-002-T02",
  "US-002-T03",
  "US-005-T03",
  "US-009-T01",
  "US-010-T01",
  "US-010-T02",
  "US-010-T03",
  "US-011-T01",
  "US-011-T02",
  "US-011-T03",
  "US-012-T01",
  "US-012-T02",
  "US-012-T03",
  "US-013-T01",
  "US-013-T02",
  "US-013-T03",
  "US-014-T01",
  "US-014-T02",
  "US-014-T03",
  "US-015-T01",
  "US-015-T02",
  "US-015-T03",
  "US-016-T01",
  "US-016-T02",
  "US-016-T03",
  "US-017-T01",
  "US-017-T02",
  "US-017-T03",
  "US-019-T01",
  "US-019-T02",
  "US-019-T03",
  "US-020-T01",
  "US-020-T03",
  "US-029-T02",
  "US-029-T03",
  "US-036-T03",
  "US-039-T01",
  "US-040-T03",
  "US-047-T01",
  "US-047-T02",
  "US-047-T03",
  "US-048-T01",
  "US-048-T02",
  "US-048-T03",
  "US-049-T01",
  "US-049-T02",
  "US-049-T03",
  "US-051-T01",
  "US-051-T02",
  "US-051-T03",
  "US-052-T01",
  "US-052-T02",
  "US-052-T03",
  "US-053-T01",
  "US-053-T02",
  "US-053-T03",
  "US-054-T01",
  "US-054-T02",
  "US-054-T03",
  "US-055-T01",
  "US-055-T02",
  "US-055-T03",
  "US-059-T01",
  "US-059-T02",
  "US-059-T03",
  "US-074-T01",
  "US-074-T02",
  "US-074-T03",
  "US-075-T01",
  "US-075-T02",
  "US-075-T03",
  "US-087-T01",
  "US-094-T01",
  "US-094-T02",
  "US-094-T03",
  "US-095-T01",
  "US-095-T02",
  "US-095-T03",
  "US-109-T01",
  "US-109-T02",
  "US-109-T03",
  "US-111-T03",
  "US-123-T01",
  "US-123-T02",
  "US-123-T03",
  "US-125-T01",
  "US-125-T02",
  "US-125-T03",
  "US-127-T01",
  "US-127-T02",
  "US-127-T03",
  "US-128-T01",
  "US-128-T02",
  "US-128-T03",
  "US-129-T01",
  "US-131-T01",
  "US-131-T02",
  "US-131-T03",
  "US-132-T01",
  "US-132-T02",
  "US-132-T03",
  "US-137-T01",
  "US-137-T02",
  "US-137-T03",
  "US-167-T02",
  "US-168-T01",
  "US-168-T02",
  "US-168-T03",
  "US-169-T01",
  "US-169-T02",
  "US-172-T01",
  "US-172-T03",
  "US-173-T01",
  "US-181-T01",
  "US-181-T02",
  "US-181-T03"
];

export const BASELINE_R_DISPOSITIONS = [
  {
    "acceptanceId": "F-001-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-001-T01: Public Home 2 desktop and mobile EN/BN renders guest Pay Tax, record lookup, all six approved benefits, and hides legacy Home 1/3 sections"
  },
  {
    "acceptanceId": "F-001-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-001-T02: Public Home 2 invalid or restricted record lookup never leaks private status/history and keeps profile benefits hidden from guests"
  },
  {
    "acceptanceId": "F-001-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-001-T03: Public Home 2 reload and search/banner failure preserves approved layout and allows retry"
  },
  {
    "acceptanceId": "F-003-T02",
    "inActualR233": true,
    "inValidB": false,
    "disposition": "EXCLUDED_CROSS_SYSTEM_SCOPE_CONFLICT",
    "reason": "Office-only cross-system scope conflict (F-003-T02); retained as MAPPED_REGRESSION_SUITE and never counted in E_final."
  },
  {
    "acceptanceId": "F-004-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-004-T03: Reload during hero slide dissolve preserves image visibility and primary CTA access"
  },
  {
    "acceptanceId": "F-007-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-007-T03: Reload during multi-slide rotation keeps slide order, visibility, and action access intact"
  },
  {
    "acceptanceId": "F-009-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-009-T03: Cached brand asset invalidation preserves deterministic revisioned fallback on reload"
  },
  {
    "acceptanceId": "F-011-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-011-T01: Guest facilitated payment completes without forced login and reveals recipient share only after recipient sign-in"
  },
  {
    "acceptanceId": "F-011-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-011-T02: Typed TIN alone never exposes guest or recipient records to unrelated account"
  },
  {
    "acceptanceId": "F-011-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-011-T03: Reclaiming or reloading after first sign-in never duplicates received notification or transaction row"
  },
  {
    "acceptanceId": "F-015-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-015-T01: Signed-in User1 existing profile renders one page with top summary and all code-defined certificate fields"
  },
  {
    "acceptanceId": "F-015-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-015-T02: Single taxpayer profile never adds duplicate tabs, detached Account card, or unverified secondary values"
  },
  {
    "acceptanceId": "F-016-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-016-T01: Eligible guest payments matching verified account identity appear for explicit claim after sign-in"
  },
  {
    "acceptanceId": "F-016-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-016-T02: Unverified account or mismatched reference is rejected by walk-in claim guard"
  },
  {
    "acceptanceId": "F-016-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-016-T03: Recovered account transaction retains original reference, challan number, and owner isolation across sign-out/sign-in"
  },
  {
    "acceptanceId": "F-019-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-019-T01: Saved beneficiary search prioritizes saved list matches ahead of generic suggestions"
  },
  {
    "acceptanceId": "F-019-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-019-T02: Unauthenticated lookup never reads saved beneficiaries classification tags"
  },
  {
    "acceptanceId": "F-019-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-019-T03: Retrying fallback lookup preserves exact trimmed TIN and leaves beneficiaries array untouched"
  },
  {
    "acceptanceId": "F-020-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-020-T01: 12-digit TIN lookup returns saved beneficiary metadata or verified directory name cleanly"
  },
  {
    "acceptanceId": "F-020-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-020-T02: Short, overlong, non-numeric, or unregistered TINs return structured invalid or not_found result"
  },
  {
    "acceptanceId": "F-020-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "REPAIRED_AND_VERIFIED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-020-T03: Failed lookup retry avoids phantom beneficiary creation while accepting later fallback resolution"
  },
  {
    "acceptanceId": "F-021-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-021-T01: Selecting resolved taxpayer confirms exact name and 12-digit TIN pair"
  },
  {
    "acceptanceId": "F-021-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-021-T02: Malformed TIN error localizes properly in both English and Bangla without fallback leakage"
  },
  {
    "acceptanceId": "F-021-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-021-T03: Re-confirming TIN after initial not_found resolves clean found state"
  },
  {
    "acceptanceId": "F-022-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-022-T01: Self vs third-party payer resolution separates payer TIN from recipient TIN cleanly"
  },
  {
    "acceptanceId": "F-022-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-022-T02: Paying on behalf of recipient never overwrites payer identity or promotes guest ownership"
  },
  {
    "acceptanceId": "F-022-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "REPAIRED_AND_VERIFIED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-022-T03: Stepping back from payer review keeps previously selected recipients unchanged"
  },
  {
    "acceptanceId": "F-023-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-023-T01: One-time lookup payee builds valid payment line item without requiring contact save"
  },
  {
    "acceptanceId": "F-023-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-023-T02: Rejects invalid one-time TIN before item build without demanding saved contact creation"
  },
  {
    "acceptanceId": "F-023-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "REPAIRED_AND_VERIFIED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-023-T03: Re-entering one-time lookup TIN retains already configured line item amount"
  },
  {
    "acceptanceId": "F-024-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-024-T01: Eligible payment history payee candidate opens Save Beneficiary workflow preserving TIN and name"
  },
  {
    "acceptanceId": "F-024-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-024-T02: Rejects saving transaction payee without mandatory relationship or into unowned account scope"
  },
  {
    "acceptanceId": "F-024-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-024-T03: Saved one-time transaction payee persists independently while transaction snapshot remains invariant"
  },
  {
    "acceptanceId": "F-026-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-026-T01: Tax with Return category stands separate and supports valid one-taxpayer one-AY selection"
  },
  {
    "acceptanceId": "F-026-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-026-T02: Frontend validation rejects mixing second AY or non-Return head into same taxpayer Tax with Return selection"
  },
  {
    "acceptanceId": "F-026-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-026-T03: Reverting prohibited combination and clearing selections permits valid exclusive Tax with Return submission"
  },
  {
    "acceptanceId": "F-027-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-027-T01: Single beneficiary Tax with Return form accepts single taxpayer without duplicating beneficiary rows"
  },
  {
    "acceptanceId": "F-027-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-027-T02: Frontend rejects duplicate Return head allocation for the same taxpayer and AY"
  },
  {
    "acceptanceId": "F-027-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-027-T03: Going back to remove extra Return allocation yields clean single-taxpayer submission state"
  },
  {
    "acceptanceId": "F-028-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-028-T01: Single assessment-year rule allows choosing one eligible AY for Tax with Return"
  },
  {
    "acceptanceId": "F-028-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-028-T02: Frontend rejects second assessment year for Tax with Return on same taxpayer"
  },
  {
    "acceptanceId": "F-028-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-028-T03: Removing conflicting AY line restores valid single-AY exclusive Tax with Return transaction"
  },
  {
    "acceptanceId": "F-029-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-029-T01: Return head and Advance Tax head remain structurally isolated in category catalogue"
  },
  {
    "acceptanceId": "F-029-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-029-T02: Frontend prevents adding non-Return head onto same taxpayer alongside Tax with Return and vice versa"
  },
  {
    "acceptanceId": "F-029-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-029-T03: Clearing non-Return selections recovers clean exclusive Tax with Return head state"
  },
  {
    "acceptanceId": "F-030-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-030-T01: Exclusive Tax with Return works for guest self context and confirmed third-party payer context"
  },
  {
    "acceptanceId": "F-030-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-030-T02: Rejects second AY or mixed head on same taxpayer before preview/submission in both contexts"
  },
  {
    "acceptanceId": "F-030-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-030-T03: Interrupted guest Tax with Return recovers cleanly without duplicating payment"
  },
  {
    "acceptanceId": "F-031-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-031-T01: Authorized Tax with Return validation and resulting receipt preserve exact TIN, AY, head, and amount"
  },
  {
    "acceptanceId": "F-031-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "REPAIRED_AND_VERIFIED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-031-T02: Rejects invalid multi-AY or mixed head attempt prior to Tax with Return challan issuance"
  },
  {
    "acceptanceId": "F-031-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "REPAIRED_AND_VERIFIED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-031-T03: Reopening interrupted guest Tax with Return by saved reference yields exact persisted receipt"
  },
  {
    "acceptanceId": "F-039-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-039-T01: Batch reconciles combined saved beneficiary and one-time lookup recipient amounts accurately"
  },
  {
    "acceptanceId": "F-039-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-039-T02: Duplicate line on same beneficiary within combined batch is blocked without saving one-time contact"
  },
  {
    "acceptanceId": "F-039-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "REPAIRED_AND_VERIFIED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-039-T03: Cancelling failed one-time lookup leaves already allocated saved-recipient lines intact"
  },
  {
    "acceptanceId": "F-047-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-047-T01: Completed payment renders normal citizen wording in certificate view without leaking internal technical state codes"
  },
  {
    "acceptanceId": "F-048-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-048-T01: Repeated reads of completed payment return exact same single certificate identity and total without duplicates"
  },
  {
    "acceptanceId": "F-050-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-050-T01: ReceiptModal exposes certificate Download and Print actions beside transaction breakdown while keeping Tax Credit separate"
  },
  {
    "acceptanceId": "F-052-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-052-T01: Certificate paper and PDF copy avoid claiming statutory NBR validation or bank settlement while matching official presentation"
  },
  {
    "acceptanceId": "F-055-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-055-T01: Creating, renaming, selecting, and transferring list members preserves owner boundaries and member counts"
  },
  {
    "acceptanceId": "F-055-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-055-T02: Deleting list without valid transfer target is blocked and existing payment history stays unchanged"
  },
  {
    "acceptanceId": "F-055-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-055-T03: Recovering from cancelled list deletion restores exact original list and member assignments"
  },
  {
    "acceptanceId": "F-056-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-056-T01: Beneficiaries unified toolbar filters owned entries across all lists without mini split subtables"
  },
  {
    "acceptanceId": "F-056-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-056-T02: Selecting All Lists never drops beneficiaries assigned to secondary lists or leaks preview seeds"
  },
  {
    "acceptanceId": "F-056-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-056-T03: Moving beneficiaries across lists and returning to All Lists restores complete aggregate"
  },
  {
    "acceptanceId": "F-057-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-057-T01: Beneficiary form supports create, review, edit validation, and deletion transfer flow"
  },
  {
    "acceptanceId": "F-057-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-057-T02: Unauthorized edit, duplicate tag text, missing tag, and TIN collisions are rejected by validator"
  },
  {
    "acceptanceId": "F-057-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-057-T03: Closing edit dialog without confirmation preserves prior saved beneficiary list and tag"
  },
  {
    "acceptanceId": "F-058-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-058-T01: Mandatory relationship tag is required for create/edit and custom Others avoids redundant prefix"
  },
  {
    "acceptanceId": "F-058-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-058-T02: Missing mandatory tag or >80-char Others label fails with inline error without saving contact"
  },
  {
    "acceptanceId": "F-058-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-058-T03: Correcting tag errors yields clean empty validation error map across session reload"
  },
  {
    "acceptanceId": "F-059-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-059-T01: Boundary 1-char and exact 80-char Others labels pass validation cleanly without duplication"
  },
  {
    "acceptanceId": "F-059-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-059-T02: Empty and 81-char Others relationship labels are rejected without silent HTML truncation"
  },
  {
    "acceptanceId": "F-059-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-059-T03: Fixing invalid >80-char Others label preserves selected TIN, name, and target list"
  },
  {
    "acceptanceId": "F-060-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-060-T01: All 9 approved relationship categories map cleanly to one concise final display tag without duplicates"
  },
  {
    "acceptanceId": "F-060-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-060-T02: Unsupported relationship value or duplicate standard tag label inside Others is blocked"
  },
  {
    "acceptanceId": "F-060-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-060-T03: Reverting canceled relationship edit preserves previously stored category"
  },
  {
    "acceptanceId": "F-061-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-061-T01: Beneficiaries toolbar, search, list/tag filters, and table actions render with approved design system hierarchy"
  },
  {
    "acceptanceId": "F-061-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-061-T02: Unified beneficiary table renders single <table> with all columns and zero separate mobile list blocks"
  },
  {
    "acceptanceId": "F-061-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-061-T03: Search and list filter criteria remain deterministic after closing detail dialog"
  },
  {
    "acceptanceId": "F-062-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-062-T01: Beneficiaries header and table keep Add Beneficiary primary CTA while hiding dormant Excel import buttons"
  },
  {
    "acceptanceId": "F-062-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-062-T02: Dormant import suppression leaves existing manual Add and Edit beneficiary forms fully functional"
  },
  {
    "acceptanceId": "F-062-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-062-T03: Bilingual switch keeps Add Beneficiary enabled and dormant import hidden"
  },
  {
    "acceptanceId": "F-063-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-063-T01: Account A beneficiary list and saved entries never appear inside Account B seed"
  },
  {
    "acceptanceId": "F-063-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-063-T02: Scoped beneficiary seeds block account B from reading or filtering account A beneficiary records"
  },
  {
    "acceptanceId": "F-063-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-063-T03: Reloading scoped beneficiary data restores exact owner lists and zero cross-account contamination"
  },
  {
    "acceptanceId": "F-065-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/design-system/dates/dates.test.tsx",
    "assertionKey": "F-065-T01: In payer Payment History filter date/head/AY/tag/beneficiary and open original receipt/Payment Certificate via permitted row"
  },
  {
    "acceptanceId": "F-065-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-065-T02: Restricted reference and unregistered payer scope fail closed in filter and preview storage"
  },
  {
    "acceptanceId": "F-065-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-065-T03: Reapplying saved filter state after reload selects the exact same history detail record"
  },
  {
    "acceptanceId": "F-066-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-066-T01: Permitted recipient receipt view hides protected co-recipient metadata while showing own allocation"
  },
  {
    "acceptanceId": "F-066-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-066-T02: Unscoped recipient receipt invocation fails closed when activeRecipientTin is missing"
  },
  {
    "acceptanceId": "F-066-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-066-T03: Reloading received payment rows after acknowledgement retains read state without duplication"
  },
  {
    "acceptanceId": "F-067-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-067-T01: Beneficiary timeline header summarizes name, final tag, TIN, payment total, and receipt link"
  },
  {
    "acceptanceId": "F-067-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-067-T02: Beneficiary timeline enforces strict ownerScope match blocking foreign payer records for same recipient TIN"
  },
  {
    "acceptanceId": "F-067-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-067-T03: Reopening beneficiary timeline recovers identical entries and total sums"
  },
  {
    "acceptanceId": "F-068-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-068-T01: Beneficiary timeline sorts dated payments descending with head code, AY, allocated amount, and reference"
  },
  {
    "acceptanceId": "F-068-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-068-T02: Beneficiary timeline excludes unrelated recipient allocations from same parent batch"
  },
  {
    "acceptanceId": "F-068-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-068-T03: Reapplying timeline filter selection recovers exact original payment entry"
  },
  {
    "acceptanceId": "F-069-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-069-T01: Filtering beneficiary timeline by head, AY, tag, and date isolates matching payments cleanly"
  },
  {
    "acceptanceId": "F-069-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-069-T02: Searching other account reference or TIN in timeline/history exposes zero foreign rows"
  },
  {
    "acceptanceId": "F-069-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-069-T03: Returning from timeline detail dialog preserves filter reset and filtered total consistency"
  },
  {
    "acceptanceId": "F-070-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-070-T01: Combined parent batch timeline entry preserves allocated amount alongside parent batch context"
  },
  {
    "acceptanceId": "F-070-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-070-T02: Combined batch timeline never counts full batch total as beneficiary share or exposes unrelated lists"
  },
  {
    "acceptanceId": "F-070-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-070-T03: Reopening combined parent timeline entry restores exact same allocation and batch totals"
  },
  {
    "acceptanceId": "F-074-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-074-T01: Received history CSV export includes only permitted filtered recipient entries"
  },
  {
    "acceptanceId": "F-074-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-074-T02: History CSV generator never expands beyond passed permitted subset or leaks sibling payers"
  },
  {
    "acceptanceId": "F-074-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-074-T03: Re-exporting received history CSV after retry returns exact same normalized rows"
  },
  {
    "acceptanceId": "F-081-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-081-T02: Received activity deduplication blocks duplicate references and unauthorized account leakage"
  },
  {
    "acceptanceId": "F-081-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-081-T03: Reconnecting activity feed preserves acknowledged event order and filters"
  },
  {
    "acceptanceId": "F-083-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-083-T01: First login retrieves unseen recipient-payment notices, shows welcome first before queued notices, and keeps items in Notifications"
  },
  {
    "acceptanceId": "F-083-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-083-T03: Interrupting between notice acknowledgement and reopening account resumes only unread queued items"
  },
  {
    "acceptanceId": "F-085-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-085-T01: Taxpayer Notifications list filters acknowledged and unread payment/correction entries with dates, event IDs, and owner isolation"
  },
  {
    "acceptanceId": "F-086-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-086-T01: Unified chronological activity view filters cleanly across self, other, and received categories"
  },
  {
    "acceptanceId": "F-086-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-086-T03: Reloading unified activity after delayed sync preserves deterministic order and selected filter"
  },
  {
    "acceptanceId": "F-087-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-087-T01: Verified correction, unsolicited report, and external registry events appear once with status and route"
  },
  {
    "acceptanceId": "F-087-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-087-T02: Account activity never synthesizes unowned external events or leaks sibling scopes"
  },
  {
    "acceptanceId": "F-098-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-098-T01: Taxpayer dashboard compares self-paid, paid-for-others and received totals against source allocations"
  },
  {
    "acceptanceId": "F-098-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-098-T02: Combined parent transaction is never counted once per recipient or merged with received totals"
  },
  {
    "acceptanceId": "F-098-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-098-T03: Switching assessment year recalculates payer and received metrics cleanly without double counting"
  },
  {
    "acceptanceId": "F-099-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad"
  },
  {
    "acceptanceId": "F-099-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros"
  },
  {
    "acceptanceId": "F-099-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records"
  },
  {
    "acceptanceId": "F-100-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-100-T01: Dashboard projections recalculate accurately by assessment year and service category"
  },
  {
    "acceptanceId": "F-100-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros"
  },
  {
    "acceptanceId": "F-100-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros"
  },
  {
    "acceptanceId": "F-101-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage"
  },
  {
    "acceptanceId": "F-101-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage"
  },
  {
    "acceptanceId": "F-101-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage"
  },
  {
    "acceptanceId": "F-102-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions"
  },
  {
    "acceptanceId": "F-102-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions"
  },
  {
    "acceptanceId": "F-102-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions"
  },
  {
    "acceptanceId": "F-103-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances"
  },
  {
    "acceptanceId": "F-103-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances"
  },
  {
    "acceptanceId": "F-103-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances"
  },
  {
    "acceptanceId": "F-121-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-121-T02: CMS banner parser rejects invalid service_code/type mutations and preserves image-derived styling bounds"
  },
  {
    "acceptanceId": "F-125-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/design-system/tables/tables.test.tsx",
    "assertionKey": "F-125-T01: Run repeatable representative record-volume performance tests on existing history, beneficiaries and search at agreed mobile/desktop baselines"
  },
  {
    "acceptanceId": "F-125-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-125-T02: Empty or failed fetch fallback renders empty state cleanly without cross-account leakage"
  },
  {
    "acceptanceId": "F-125-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/design-system/tables/tables.test.tsx",
    "assertionKey": "F-125-T03: Retry/reload after network delay; correct state and pagination/filter restored"
  },
  {
    "acceptanceId": "F-131-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros"
  },
  {
    "acceptanceId": "F-131-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros"
  },
  {
    "acceptanceId": "F-131-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros"
  },
  {
    "acceptanceId": "F-132-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-132-T01: Tax Credit Certificates route isolates credit section from ordinary Payment Certificates without mixing pending records"
  },
  {
    "acceptanceId": "F-134-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-134-T01: Beneficiary timeline header renders Name · Final Tag on line 1 and raw TIN digits cleanly"
  },
  {
    "acceptanceId": "F-134-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-134-T02: Beneficiary timeline header omits TIN: prefix and duplicate custom tag text"
  },
  {
    "acceptanceId": "F-134-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-134-T03: Updating custom relationship tag immediately updates rendered Name · Final Tag across table rows"
  },
  {
    "acceptanceId": "F-136-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-136-T01: Suggested TIN list surfaces saved beneficiaries ahead of 30 sample suggestions"
  },
  {
    "acceptanceId": "F-136-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-136-T02: 30 suggested example TINs never masquerade as private list entries or verified lookup hits"
  },
  {
    "acceptanceId": "F-136-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-136-T03: Retrying failed fallback TIN lookup confirms taxpayer identity without modifying beneficiaries"
  },
  {
    "acceptanceId": "F-140-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-140-T01: Public FAQ and glossary EN/BN cross-check real payment, receipt, AY, and correction terms with discoverable help links"
  },
  {
    "acceptanceId": "F-140-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-140-T03: Recover broken FAQ category/search combination back to full guest catalogue access"
  },
  {
    "acceptanceId": "F-166-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-166-T01: Single signed-in profile covers exact 24 fields with masked last digits, eye reveal, and copy buttons"
  },
  {
    "acceptanceId": "F-166-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-166-T02: No fake certificate values, no cross-account exposure when signed out, and no paste icon replacing copy"
  },
  {
    "acceptanceId": "F-166-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-166-T03: Reloading or switching owner scope restores masked default state cleanly"
  },
  {
    "acceptanceId": "F-167-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on verified sign-in"
  },
  {
    "acceptanceId": "F-167-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone"
  },
  {
    "acceptanceId": "F-167-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in"
  },
  {
    "acceptanceId": "F-168-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-168-T01: Signed-in taxpayer ledger displays recorded history and permits receipt print/download actions"
  },
  {
    "acceptanceId": "F-168-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-168-T02: Event ledger excludes external fake certificates and isolates accounts strictly by active scope"
  },
  {
    "acceptanceId": "F-171-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-171-T01: Find payment record under banner supports challan, token, transactionRef, no-match, and single receipt retrieval"
  },
  {
    "acceptanceId": "F-172-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-172-T01: Travel, combined Return/Other, and Pay Again certificates maintain 1-per-parent parity, valid PDF header, and accurate itemized sums"
  },
  {
    "acceptanceId": "F-178-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "REPAIRED_AND_VERIFIED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-178-T01: Optional blank remarks and multiline EN/BN remarks validate without 20-char restriction"
  },
  {
    "acceptanceId": "F-178-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-178-T02: Preview and receipt escape literal markup remarks cleanly and preserve exact numeric total"
  },
  {
    "acceptanceId": "F-178-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-178-T03: Retry idempotency with updated remarks never mutates original paid challan or creates duplicates"
  },
  {
    "acceptanceId": "US-001-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-001-T01: Guest Tax with Return completes payment, emits confirmation & Payment Certificate, and opens same payment in verified account history"
  },
  {
    "acceptanceId": "US-001-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-001-T03: Interrupted guest Tax with Return reopens by saved reference and verified sign-in without duplicating payment"
  },
  {
    "acceptanceId": "US-002-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-002-T01: Guest Other Tax submits multiple eligible heads and AYs as one parent with combined certificate and payer history lines"
  },
  {
    "acceptanceId": "US-002-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-002-T02: Mixed Other Tax batch rejects duplicate beneficiary/head/AY line and Return head without losing valid lines"
  },
  {
    "acceptanceId": "US-002-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-002-T03: Network-interrupted Other Tax submission retries safely with same idempotencyKey maintaining one parent and all valid lines"
  },
  {
    "acceptanceId": "US-005-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-005-T03: Go back from invalid combination, remove prohibited selections, and resubmit one valid exclusive Tax with Return transaction"
  },
  {
    "acceptanceId": "US-009-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-009-T01: Completed authorized payment produces confirmation reference, receipt, and Payment Certificate with View, Print and Download without duplicates on replay"
  },
  {
    "acceptanceId": "US-010-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-010-T01: Creating named list and adding beneficiary with TIN, mandatory relationship, and search match succeeds"
  },
  {
    "acceptanceId": "US-010-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-010-T02: Omitting mandatory tag or entering 81-char Others note fails validation cleanly"
  },
  {
    "acceptanceId": "US-010-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-010-T03: Resuming valid beneficiary fields persists record while keeping historical transactions untouched"
  },
  {
    "acceptanceId": "US-011-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-011-T01: Beneficiary profile displays this payer own dated payments for that TIN with reference and amounts"
  },
  {
    "acceptanceId": "US-011-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-011-T02: Another payer inspecting same beneficiary TIN never sees first payer private timeline rows"
  },
  {
    "acceptanceId": "US-011-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-011-T03: Refreshing beneficiary timeline after filter selection retains exact sorted payment sequence"
  },
  {
    "acceptanceId": "US-012-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-012-T01: Signed-in Received Payments filters own incoming allocation by date and head with receipt access"
  },
  {
    "acceptanceId": "US-012-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-012-T02: Received Payments denies private sibling allocations and unpermitted payer lists"
  },
  {
    "acceptanceId": "US-012-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-012-T03: Repeating Received Payments collection across reloads yields identical deduplicated entries"
  },
  {
    "acceptanceId": "US-013-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-013-T01: AllTaxOwnAndSavedTaxpayers shows owned list filter, saved beneficiaries, and single-Return vs multi-Other selection"
  },
  {
    "acceptanceId": "US-013-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-013-T02: Attempting multiple Tax with Return recipients for same taxpayer is rejected cleanly"
  },
  {
    "acceptanceId": "US-013-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-013-T03: Returning to beneficiary selector preserves chosen eligible taxpayers and roles"
  },
  {
    "acceptanceId": "US-014-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-014-T01: Combined batch supports mixing saved beneficiary and confirmed one-time TIN lookup without auto-saving contact"
  },
  {
    "acceptanceId": "US-014-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-014-T02: Combined batch rejects duplicated recipient head+AY line and malformed lookup TIN without mutating saved list"
  },
  {
    "acceptanceId": "US-014-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-014-T03: Cancelling one-time lookup retains existing saved-beneficiary lines intact"
  },
  {
    "acceptanceId": "US-015-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-015-T01: Saved TIN returns saved beneficiary first while absent valid TIN invokes fallback lookup"
  },
  {
    "acceptanceId": "US-015-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-015-T02: Malformed or unmatched TIN fails closed and never treats sample suggestion as verified identity"
  },
  {
    "acceptanceId": "US-015-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-015-T03: Recovering failed fallback lookup confirms same TIN cleanly"
  },
  {
    "acceptanceId": "US-016-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-016-T01: One-time payee completes payment allocation cleanly without persisting into saved beneficiaries list"
  },
  {
    "acceptanceId": "US-016-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-016-T02: One-time payment does not require saving contact and rejects invalid TIN format"
  },
  {
    "acceptanceId": "US-016-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-016-T03: Going back to recipient step retains confirmed one-time payee TIN cleanly"
  },
  {
    "acceptanceId": "US-017-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-017-T01: Extracting eligible one-time transaction payee assigns saved status correctly and validates tag assignment"
  },
  {
    "acceptanceId": "US-017-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-017-T02: Rejects saving transaction payee without tag or into invalid duplicate entry"
  },
  {
    "acceptanceId": "US-017-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-017-T03: Saving newly added payee keeps original payment transaction immutable"
  },
  {
    "acceptanceId": "US-019-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros"
  },
  {
    "acceptanceId": "US-019-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros"
  },
  {
    "acceptanceId": "US-019-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros"
  },
  {
    "acceptanceId": "US-020-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-020-T01: Unified activity combines self, other, received, correction, and account events in dated order"
  },
  {
    "acceptanceId": "US-020-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-020-T03: Reloading unified activity timeline preserves descending chronological sort and active filter results"
  },
  {
    "acceptanceId": "US-029-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-029-T02: Reject stale path traversal and malformed CMS payload from altering published brand logo"
  },
  {
    "acceptanceId": "US-029-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-029-T03: Reload after cache invalidation resolves latest published brand logo revision cleanly"
  },
  {
    "acceptanceId": "US-036-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-036-T03: Reload after cached banner asset invalidation retains published revision consistently"
  },
  {
    "acceptanceId": "US-039-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-039-T01: Banner two approved buttons open Pay Tax and Travel Tax / Other Tax chooser with valid Back navigation"
  },
  {
    "acceptanceId": "US-040-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-040-T03: Reload during banner carousel transition preserves valid slide index and action buttons"
  },
  {
    "acceptanceId": "US-047-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/design-system/dates/dates.test.tsx",
    "assertionKey": "US-047-T01: Search owned history by reference, date, head, AY, tag and beneficiary; open chosen payment and beneficiary profile"
  },
  {
    "acceptanceId": "US-047-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-047-T02: Searching other account reference or TIN in scoped history returns no cross-account rows"
  },
  {
    "acceptanceId": "US-047-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-047-T03: Filtered history preserves state across detail inspection and restores all rows cleanly"
  },
  {
    "acceptanceId": "US-048-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-048-T01: Filtered history CSV export matches filtered row count, column headers, and amounts"
  },
  {
    "acceptanceId": "US-048-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-048-T02: Filtered CSV export omits excluded rows and sanitizes formula-injection prefixes"
  },
  {
    "acceptanceId": "US-048-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-048-T03: Repeating CSV export for identical filtered snapshot produces byte-identical output"
  },
  {
    "acceptanceId": "US-049-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-049-T01: Saved completed payment receipt and Payment Certificate show matching breakdown and Printable/Downloadable actions"
  },
  {
    "acceptanceId": "US-049-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-049-T02: Missing line reconciliation or blocked print/download shows truthful unavailability notice without fake document"
  },
  {
    "acceptanceId": "US-049-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-049-T03: Retrying PDF export after interruption reuses exact existing certificate bytes without creating any duplicate payment"
  },
  {
    "acceptanceId": "US-051-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-051-T01: Account recorded Payment Certificate builds valid downloadable PDF linked strictly to its saved transaction"
  },
  {
    "acceptanceId": "US-051-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-051-T02: Reject HTML masquerading as PDF and deny cross-account unpermitted certificate viewers"
  },
  {
    "acceptanceId": "US-051-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-051-T03: Reloading historical certificate retains identical certificate ID and valid PDF output"
  },
  {
    "acceptanceId": "US-052-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-052-T01: Manual Add Beneficiary CTA remains active while Excel import button stays hidden"
  },
  {
    "acceptanceId": "US-052-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-052-T02: Hiding Excel import affordances leaves dormant parser/seed data and manual forms intact"
  },
  {
    "acceptanceId": "US-052-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-052-T03: Switching EN/BN keeps manual Add Beneficiary visible and Excel import suppressed"
  },
  {
    "acceptanceId": "US-053-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-053-T01: Edit Beneficiary modal preserves Make Payment separation, exposes Delete inside Edit, and saves owner updates"
  },
  {
    "acceptanceId": "US-053-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-053-T02: Rejects unauthorized edit duplicate TIN, missing tag, or duplicate built-in tag label in Others"
  },
  {
    "acceptanceId": "US-053-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-053-T03: Canceling Edit modal without saving keeps original beneficiary values intact"
  },
  {
    "acceptanceId": "US-054-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports immutable service cross-filtering"
  },
  {
    "acceptanceId": "US-054-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports immutable service cross-filtering"
  },
  {
    "acceptanceId": "US-054-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports immutable service cross-filtering"
  },
  {
    "acceptanceId": "US-055-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-055-T01: Filtering combined payment history to one AY matches only relevant parent without inflating allocation share"
  },
  {
    "acceptanceId": "US-055-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-055-T02: Received allocation projection under one AY never exposes sibling AY shares or full batch total"
  },
  {
    "acceptanceId": "US-055-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-055-T03: Clearing and reapplying AY filter recovers complete parent transaction totals without mutation"
  },
  {
    "acceptanceId": "US-059-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-059-T01: Notifications and activity entries display searchable records without duplicate keys"
  },
  {
    "acceptanceId": "US-059-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-059-T02: Activity aggregation rejects cross-account transactions and foreign corrections"
  },
  {
    "acceptanceId": "US-059-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-059-T03: Reopening unified activity after acknowledgement retains order and notification status"
  },
  {
    "acceptanceId": "US-074-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-074-T01: Verified payer sign-in discovers and claims only matching prior walk-in payments"
  },
  {
    "acceptanceId": "US-074-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-074-T02: Typed TIN alone or unrelated account cannot claim walk-in payment history"
  },
  {
    "acceptanceId": "US-074-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-074-T03: Re-reading claimed account history preserves claimed walk-in payment and blocks duplicate reclaim"
  },
  {
    "acceptanceId": "US-075-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-075-T01: Recipient first sign-in reveals prior verified incoming allocations made to own TIN only"
  },
  {
    "acceptanceId": "US-075-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-075-T02: Typed or unauthenticated recipient TIN cannot claim another account received allocations"
  },
  {
    "acceptanceId": "US-075-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-075-T03: After first login backlog refresh, received notifications and rows remain consistent without duplicates"
  },
  {
    "acceptanceId": "US-087-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-087-T01: Account activity sorts dated payments, corrections, and external events with deep-link routes"
  },
  {
    "acceptanceId": "US-094-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Activity"
  },
  {
    "acceptanceId": "US-094-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Activity"
  },
  {
    "acceptanceId": "US-094-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Activity"
  },
  {
    "acceptanceId": "US-095-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances"
  },
  {
    "acceptanceId": "US-095-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances"
  },
  {
    "acceptanceId": "US-095-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances"
  },
  {
    "acceptanceId": "US-109-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/design-system/tables/tables.test.tsx",
    "assertionKey": "US-109-T01: With representative allowed larger list inspect search/filter/pagination responsiveness for payment history and beneficiaries"
  },
  {
    "acceptanceId": "US-109-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-109-T02: Scoped history filters reflect newest array mutations immediately without stale cross-account rows"
  },
  {
    "acceptanceId": "US-109-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-109-T03: Switching history tabs and re-filtering preserves persisted latest records and counts"
  },
  {
    "acceptanceId": "US-111-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-111-T03: Stale cache invalidation across banner and logo readers yields consistent source revision"
  },
  {
    "acceptanceId": "US-123-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-123-T01: TIN lookup distinguishes saved verified beneficiary matches from sample directory records"
  },
  {
    "acceptanceId": "US-123-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-123-T02: Sample TIN suggestions never leak saved beneficiary list names when unauthenticated"
  },
  {
    "acceptanceId": "US-123-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-123-T03: Clearing input and retrying fallback preserves chosen verified identity without cross-contamination"
  },
  {
    "acceptanceId": "US-125-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-125-T01: All Beneficiaries view aggregates every owned list entry under one unified search and tag filter"
  },
  {
    "acceptanceId": "US-125-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-125-T02: Re-filtering All Lists retains hidden list entries without mixing foreign accounts"
  },
  {
    "acceptanceId": "US-125-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-125-T03: Moving beneficiaries across lists preserves complete aggregate count after refresh"
  },
  {
    "acceptanceId": "US-127-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros"
  },
  {
    "acceptanceId": "US-127-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros"
  },
  {
    "acceptanceId": "US-127-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros"
  },
  {
    "acceptanceId": "US-128-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad"
  },
  {
    "acceptanceId": "US-128-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros"
  },
  {
    "acceptanceId": "US-128-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records"
  },
  {
    "acceptanceId": "US-129-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-129-T01: Dedicated Tax Credit Certificates menu keeps tax-credit eligibility distinct from Payment Certificates"
  },
  {
    "acceptanceId": "US-131-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-131-T01: Beneficiary table renders first line as Name · Final Tag and second line as raw TIN digits"
  },
  {
    "acceptanceId": "US-131-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-131-T02: Beneficiary row never duplicates relationship text or adds TIN: prefix"
  },
  {
    "acceptanceId": "US-131-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-131-T03: Updating relationship tag updates final display tag immediately across row and header"
  },
  {
    "acceptanceId": "US-132-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-132-T01: Signed-in TIN selector resolves saved beneficiaries first and otherwise resolves explicit TIN directory entry"
  },
  {
    "acceptanceId": "US-132-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-132-T02: Suggested 30 TINs are excluded from verified identity lookup unless found in directory or fallback"
  },
  {
    "acceptanceId": "US-132-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-132-T03: Fallback retry recovers valid taxpayer without auto-saving into user beneficiaries list"
  },
  {
    "acceptanceId": "US-137-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-137-T01: Browse FAQ and glossary by topic, switch EN/BN language, and locate existing payment services"
  },
  {
    "acceptanceId": "US-137-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-137-T02: Excluded homepage area omits FAQ section and guidance does not invent official rules"
  },
  {
    "acceptanceId": "US-137-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-137-T03: Missing or empty FAQ/glossary search returns clean no-match and recovers on reset to catalogue"
  },
  {
    "acceptanceId": "US-167-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "US-167-T02: No duplicate Overview/TIN tabs, detached Account card or invented source values"
  },
  {
    "acceptanceId": "US-168-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on verified sign-in"
  },
  {
    "acceptanceId": "US-168-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone"
  },
  {
    "acceptanceId": "US-168-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in"
  },
  {
    "acceptanceId": "US-169-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-169-T01: Logged-in ledger and history surface recorded payments, receipts, and available auto certificates"
  },
  {
    "acceptanceId": "US-169-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-169-T02: Event ledger keeps unavailable official postings unverified and never leaks foreign scope events"
  },
  {
    "acceptanceId": "US-172-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-172-T01: Homepage Find a payment record lookup searches by challan, token, and transactionRef while isolating private records"
  },
  {
    "acceptanceId": "US-172-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-172-T03: Retry record lookup after timeout preserves entered reference and original Home2 layout"
  },
  {
    "acceptanceId": "US-173-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-173-T01: Return, combined, Travel, and Pay Again parents each emit one clean Sohojkor Payment Certificate without internal status labels"
  },
  {
    "acceptanceId": "US-181-T01",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-181-T01: Multiline 20+ char English and Bangla payment remarks persist intact without silent truncation"
  },
  {
    "acceptanceId": "US-181-T02",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-181-T02: Unicode, literal HTML/script markup, and >450-char limits render safely as plain text without altering structured amount"
  },
  {
    "acceptanceId": "US-181-T03",
    "inActualR233": true,
    "inValidB": true,
    "disposition": "VALID_RETAINED",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-181-T03: Remarks survive roundtrip draft/edit/retry cleanly while keeping original completed challan immutable"
  }
];

export const EXPLICIT_DIRECT_REQUIREMENT_ENTRIES = [
  {
    "acceptanceId": "F-001-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open the existing public homepage at approved desktop/mobile EN/BN; use guest Pay Tax and record lookup, inspect all six approved benefit slots, confirm two excluded sections absent.",
    "expectedResult": "All original six approved benefit links/destinations function, guest payment is accessible, lookup works with permitted record, hidden sections stay hidden and no visual redesign.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-001-T01: Public Home 2 desktop and mobile EN/BN renders guest Pay Tax, record lookup, all six approved benefits, and hides legacy Home 1/3 sections",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-benefits-lookup-contract",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-001-T01 (undefined): F-001-T01: Public Home 2 desktop and mobile EN/BN renders guest Pay Tax, record lookup, all six approved benefits, and hides legacy Home 1/3 sections"
  },
  {
    "acceptanceId": "F-001-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Invalid/restricted reference never leaks private status/history; forbidden beneficiary/profile benefits remain absent.",
    "expectedResult": "Invalid/restricted reference never leaks private status/history; forbidden beneficiary/profile benefits remain absent.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-001-T02: Public Home 2 invalid or restricted record lookup never leaks private status/history and keeps profile benefits hidden from guests",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-benefits-lookup-contract",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-001-T02 (undefined): F-001-T02: Public Home 2 invalid or restricted record lookup never leaks private status/history and keeps profile benefits hidden from guests"
  },
  {
    "acceptanceId": "F-001-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload/search failure preserves exact approved layout and allows retry.",
    "expectedResult": "Reload/search failure preserves exact approved layout and allows retry.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-001-T03: Public Home 2 reload and search/banner failure preserves approved layout and allows retry",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-benefits-lookup-contract",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-001-T03 (undefined): F-001-T03: Public Home 2 reload and search/banner failure preserves approved layout and allows retry"
  },
  {
    "acceptanceId": "F-004-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload during transition and verify image visibility and button access remain safe.",
    "expectedResult": "Reload during transition and verify image visibility and button access remain safe",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-004-T03: Reload during hero slide dissolve preserves image visibility and primary CTA access",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-004-T03 (undefined): F-004-T03: Reload during hero slide dissolve preserves image visibility and primary CTA access"
  },
  {
    "acceptanceId": "F-007-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload during transition and verify image visibility and button access remain safe.",
    "expectedResult": "Reload during transition and verify image visibility and button access remain safe",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-007-T03: Reload during multi-slide rotation keeps slide order, visibility, and action access intact",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-007-T03 (undefined): F-007-T03: Reload during multi-slide rotation keeps slide order, visibility, and action access intact"
  },
  {
    "acceptanceId": "F-009-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload after cached asset invalidation and verify same published revision.",
    "expectedResult": "Reload after cached asset invalidation and verify same published revision",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-009-T03: Cached brand asset invalidation preserves deterministic revisioned fallback on reload",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-009-T03 (undefined): F-009-T03: Cached brand asset invalidation preserves deterministic revisioned fallback on reload"
  },
  {
    "acceptanceId": "F-011-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "As guest begin a permitted TIN payment; separately verify received allocation for TIN holder before first sign-in, then sign in as verified recipient.",
    "expectedResult": "No forced sign-in for guest; prior received allocation appears after verified first login; ownership proven by existing identity method.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-011-T01: Guest facilitated payment completes without forced login and reveals recipient share only after recipient sign-in",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-011-T01 (undefined): F-011-T01: Guest facilitated payment completes without forced login and reveals recipient share only after recipient sign-in"
  },
  {
    "acceptanceId": "F-011-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Typed TIN alone never grants record ownership, unrelated account sees nothing.",
    "expectedResult": "Typed TIN alone never grants record ownership, unrelated account sees nothing.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-011-T02: Typed TIN alone never exposes guest or recipient records to unrelated account",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-011-T02 (undefined): F-011-T02: Typed TIN alone never exposes guest or recipient records to unrelated account"
  },
  {
    "acceptanceId": "F-011-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reconnect/reload after first sign-in and load same received payment and notification once.",
    "expectedResult": "Reconnect/reload after first sign-in and load same received payment and notification once.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-011-T03: Reclaiming or reloading after first sign-in never duplicates received notification or transaction row",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-011-T03 (undefined): F-011-T03: Reclaiming or reloading after first sign-in never duplicates received notification or transaction row"
  },
  {
    "acceptanceId": "F-013-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "On isolated demonstration first login enter demo-only OTP; show welcome first and all queued unseen notifications sequentially, retaining acknowledgement and denying this OTP to production.",
    "expectedResult": "On the first demonstration login, show the demo-only OTP step (111111), complete demo sign-in automatically after the correct entry, show success, then show saved unseen payment notices one by one. This demo code must not authenticate production accounts.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-013-T01: Demonstration first login accepts OTP 111111 in non-production mode, shows welcome first, and suppresses queue in preview mode",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "otp-returnto-guard",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises F-013-T01 (undefined): F-013-T01: Demonstration first login accepts OTP 111111 in non-production mode, shows welcome first, and suppresses queue in preview mode"
  },
  {
    "acceptanceId": "F-013-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject incorrect OTP; never let demonstration OTP authenticate a production account or reveal another account's notices.",
    "expectedResult": "Reject incorrect OTP; never let demonstration OTP authenticate a production account or reveal another account's notices",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-013-T02: Invalid OTP codes are rejected without revealing any account notices",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "otp-returnto-guard",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises F-013-T02 (undefined): F-013-T02: Invalid OTP codes are rejected without revealing any account notices"
  },
  {
    "acceptanceId": "F-013-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt between acknowledgement and next queued popup; reopen demonstration account and resume only unread items.",
    "expectedResult": "Interrupt between acknowledgement and next queued popup; reopen demonstration account and resume only unread items",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-013-T03: Reopening demonstration account after partial notice acknowledgement resumes only unacknowledged notices",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises F-013-T03 (undefined): F-013-T03: Reopening demonstration account after partial notice acknowledgement resumes only unacknowledged notices"
  },
  {
    "acceptanceId": "F-015-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign into User1 existing profile, inspect one page and top summary plus all code-defined certificate fields and actions.",
    "expectedResult": "Show the signed-in taxpayer’s correct TIN details and account records.",
    "route": "/profile (24-field Taxpayer Profile & Masking)",
    "role": "signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1 & User3 unlinked)",
    "locale": "EN & BN",
    "state": "profile fields, masking & linked registration",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-015-T01: Signed-in User1 existing profile renders one page with top summary and all code-defined certificate fields",
    "domain": "Taxpayer Profile (24 Fields & Masking)",
    "matchedBehavior": "profile-24-fields-masking",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/profile/profile.test.tsx directly exercises F-015-T01 (undefined): F-015-T01: Signed-in User1 existing profile renders one page with top summary and all code-defined certificate fields"
  },
  {
    "acceptanceId": "F-015-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No duplicate Overview/TIN tabs, detached Account card or invented source values.",
    "expectedResult": "No duplicate Overview/TIN tabs, detached Account card or invented source values",
    "route": "/profile (24-field Taxpayer Profile & Masking)",
    "role": "signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1 & User3 unlinked)",
    "locale": "EN & BN",
    "state": "profile fields, masking & linked registration",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-015-T02: Single taxpayer profile never adds duplicate tabs, detached Account card, or unverified secondary values",
    "domain": "Taxpayer Profile (24 Fields & Masking)",
    "matchedBehavior": "profile-24-fields-masking",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/profile/profile.test.tsx directly exercises F-015-T02 (undefined): F-015-T02: Single taxpayer profile never adds duplicate tabs, detached Account card, or unverified secondary values"
  },
  {
    "acceptanceId": "F-016-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign in as verified payer after previously completed eligible guest payment and find exact source payment in own history.",
    "expectedResult": "After verified sign-in, show the eligible earlier guest payments linked to the taxpayer account using the existing ownership method; entering a TIN alone is not proof.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-016-T01: Eligible guest payments matching verified account identity appear for explicit claim after sign-in",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-016-T01 (undefined): F-016-T01: Eligible guest payments matching verified account identity appear for explicit claim after sign-in"
  },
  {
    "acceptanceId": "F-016-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Typed TIN alone or unrelated sign-in must not claim guest financial history.",
    "expectedResult": "Typed TIN alone or unrelated sign-in must not claim guest financial history",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-016-T02: Unverified account or mismatched reference is rejected by walk-in claim guard",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-016-T02 (undefined): F-016-T02: Unverified account or mismatched reference is rejected by walk-in claim guard"
  },
  {
    "acceptanceId": "F-016-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign out/in again and recover history using established account binding.",
    "expectedResult": "Sign out/in again and recover history using established account binding",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-016-T03: Recovered account transaction retains original reference, challan number, and owner isolation across sign-out/sign-in",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-016-T03 (undefined): F-016-T03: Recovered account transaction retains original reference, challan number, and owner isolation across sign-out/sign-in"
  },
  {
    "acceptanceId": "F-019-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "In payment TIN selector type saved beneficiary; see saved match first; for absent match use explicit TIN fallback and confirm.",
    "expectedResult": "Saved beneficiary search and suggestion",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-019-T01: Saved beneficiary search prioritizes saved list matches ahead of generic suggestions",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-019-T01 (undefined): F-019-T01: Saved beneficiary search prioritizes saved list matches ahead of generic suggestions"
  },
  {
    "acceptanceId": "F-019-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not confuse 30 example suggestions with verified TIN match or private list membership.",
    "expectedResult": "Do not confuse 30 example suggestions with verified TIN match or private list membership",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-019-T02: Unauthenticated lookup never reads saved beneficiaries classification tags",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-019-T02 (undefined): F-019-T02: Unauthenticated lookup never reads saved beneficiaries classification tags"
  },
  {
    "acceptanceId": "F-019-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recover failed fallback request and confirm correct taxpayer without auto-saving.",
    "expectedResult": "Recover failed fallback request and confirm correct taxpayer without auto-saving",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-019-T03: Retrying fallback lookup preserves exact trimmed TIN and leaves beneficiaries array untouched",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-019-T03 (undefined): F-019-T03: Retrying fallback lookup preserves exact trimmed TIN and leaves beneficiaries array untouched"
  },
  {
    "acceptanceId": "F-020-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter valid existing 12-digit TIN in saved lookup then explicit external fallback and confirm matching name/TIN.",
    "expectedResult": "TIN format validation, lookup response, selected name and TIN match; saved-first behavior preserved.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-020-T01: 12-digit TIN lookup returns saved beneficiary metadata or verified directory name cleanly",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-020-T01 (undefined): F-020-T01: 12-digit TIN lookup returns saved beneficiary metadata or verified directory name cleanly"
  },
  {
    "acceptanceId": "F-020-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Too-short/long/non-digit/mismatched/unmatched TIN rejected without treating sample suggestions as identity proof.",
    "expectedResult": "Too-short/long/non-digit/mismatched/unmatched TIN rejected without treating sample suggestions as identity proof.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-020-T02: Short, overlong, non-numeric, or unregistered TINs return structured invalid or not_found result",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-020-T02 (undefined): F-020-T02: Short, overlong, non-numeric, or unregistered TINs return structured invalid or not_found result"
  },
  {
    "acceptanceId": "F-020-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Timeout and retry retain exact input; no phantom profile or auto-saved contact.",
    "expectedResult": "Timeout and retry retain exact input; no phantom profile or auto-saved contact.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-020-T03: Failed lookup retry avoids phantom beneficiary creation while accepting later fallback resolution",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-020-T03 (undefined): F-020-T03: Failed lookup retry avoids phantom beneficiary creation while accepting later fallback resolution"
  },
  {
    "acceptanceId": "F-021-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Type known saved TIN in payment lookup and observe saved match first; type absent valid TIN, use explicit fallback, confirm name/TIN and continue.",
    "expectedResult": "Confirmation of selected taxpayer name/TIN",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-021-T01: Selecting resolved taxpayer confirms exact name and 12-digit TIN pair",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-021-T01 (undefined): F-021-T01: Selecting resolved taxpayer confirms exact name and 12-digit TIN pair"
  },
  {
    "acceptanceId": "F-021-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject malformed or unmatched TIN without implying a sample suggestion is verified identity.",
    "expectedResult": "Reject malformed or unmatched TIN without implying a sample suggestion is verified identity",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-021-T02: Malformed TIN error localizes properly in both English and Bangla without fallback leakage",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-021-T02 (undefined): F-021-T02: Malformed TIN error localizes properly in both English and Bangla without fallback leakage"
  },
  {
    "acceptanceId": "F-021-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recover failed fallback lookup and confirm correct same TIN before continuing.",
    "expectedResult": "Recover failed fallback lookup and confirm correct same TIN before continuing",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-021-T03: Re-confirming TIN after initial not_found resolves clean found state",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-021-T03 (undefined): F-021-T03: Re-confirming TIN after initial not_found resolves clean found state"
  },
  {
    "acceptanceId": "F-022-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Run one self-payment path and another third-party payer/recipient path, keeping payer identity separate from beneficiary TIN.",
    "expectedResult": "Both self and others contexts use correct existing journeys and saved transaction payer/recipient distinctions.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-022-T01: Self vs third-party payer resolution separates payer TIN from recipient TIN cleanly",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-022-T01 (undefined): F-022-T01: Self vs third-party payer resolution separates payer TIN from recipient TIN cleanly"
  },
  {
    "acceptanceId": "F-022-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Never substitute recipient TIN for payer identity or auto-assign account ownership from typed TIN.",
    "expectedResult": "Never substitute recipient TIN for payer identity or auto-assign account ownership from typed TIN.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-022-T02: Paying on behalf of recipient never overwrites payer identity or promotes guest ownership",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-022-T02 (undefined): F-022-T02: Paying on behalf of recipient never overwrites payer identity or promotes guest ownership"
  },
  {
    "acceptanceId": "F-022-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back and resume payer-selection without losing confirmed recipient or switching context.",
    "expectedResult": "Back and resume payer-selection without losing confirmed recipient or switching context.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-022-T03: Stepping back from payer review keeps previously selected recipients unchanged",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-022-T03 (undefined): F-022-T03: Stepping back from payer review keeps previously selected recipients unchanged"
  },
  {
    "acceptanceId": "F-023-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Pay another taxpayer once through fresh TIN lookup without saving, then separately exercise the saved-beneficiary selection flow and verify both reach same payment review.",
    "expectedResult": "One-time payee without saving contact",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-023-T01: One-time lookup payee builds valid payment line item without requiring contact save",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-023-T01 (undefined): F-023-T01: One-time lookup payee builds valid payment line item without requiring contact save"
  },
  {
    "acceptanceId": "F-023-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not require saving a new contact to complete a permitted one-time payment; reject invalid lookup.",
    "expectedResult": "Do not require saving a new contact to complete a permitted one-time payment; reject invalid lookup",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-023-T02: Rejects invalid one-time TIN before item build without demanding saved contact creation",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-023-T02 (undefined): F-023-T02: Rejects invalid one-time TIN before item build without demanding saved contact creation"
  },
  {
    "acceptanceId": "F-023-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back from payment form to recipient choice and re-enter one-time TIN without losing completed original payment.",
    "expectedResult": "Back from payment form to recipient choice and re-enter one-time TIN without losing completed original payment",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-023-T03: Re-entering one-time lookup TIN retains already configured line item amount",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-023-T03 (undefined): F-023-T03: Re-entering one-time lookup TIN retains already configured line item amount"
  },
  {
    "acceptanceId": "F-024-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From an existing authorized one-time payment row choose Save Beneficiary, assign list and mandatory final tag, save and open new profile.",
    "expectedResult": "Later save a payee from payment history",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-024-T01: Eligible payment history payee candidate opens Save Beneficiary workflow preserving TIN and name",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-024-T01 (undefined): F-024-T01: Eligible payment history payee candidate opens Save Beneficiary workflow preserving TIN and name"
  },
  {
    "acceptanceId": "F-024-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject save without tag or attempted save to someone else's list.",
    "expectedResult": "Reject save without tag or attempted save to someone else's list",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-024-T02: Rejects saving transaction payee without mandatory relationship or into unowned account scope",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-024-T02 (undefined): F-024-T02: Rejects saving transaction payee without mandatory relationship or into unowned account scope"
  },
  {
    "acceptanceId": "F-024-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After save, refresh or change browser; saved beneficiary remains while historical payment unchanged.",
    "expectedResult": "After save, refresh or change browser; saved beneficiary remains while historical payment unchanged",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-024-T03: Saved one-time transaction payee persists independently while transaction snapshot remains invariant",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-024-T03 (undefined): F-024-T03: Saved one-time transaction payee persists independently while transaction snapshot remains invariant"
  },
  {
    "acceptanceId": "F-026-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open Return payment as guest and signed-in payer, select exactly one beneficiary and one AY, review and submit valid exclusive transaction.",
    "expectedResult": "Offer the existing Tax with Return payment form for one taxpayer and one assessment year.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-026-T01: Tax with Return category stands separate and supports valid one-taxpayer one-AY selection",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-026-T01 (undefined): F-026-T01: Tax with Return category stands separate and supports valid one-taxpayer one-AY selection"
  },
  {
    "acceptanceId": "F-026-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt to add another person, another AY or any non-Return head, and reject at frontend and SQL validation.",
    "expectedResult": "Attempt to add another person, another AY or any non-Return head, and reject at frontend and SQL validation",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-026-T02: Frontend validation rejects mixing second AY or non-Return head into same taxpayer Tax with Return selection",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-026-T02 (undefined): F-026-T02: Frontend validation rejects mixing second AY or non-Return head into same taxpayer Tax with Return selection"
  },
  {
    "acceptanceId": "F-026-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction.",
    "expectedResult": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-026-T03: Reverting prohibited combination and clearing selections permits valid exclusive Tax with Return submission",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-026-T03 (undefined): F-026-T03: Reverting prohibited combination and clearing selections permits valid exclusive Tax with Return submission"
  },
  {
    "acceptanceId": "F-027-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open Return payment as guest and signed-in payer, select exactly one beneficiary and one AY, review and submit valid exclusive transaction.",
    "expectedResult": "Single taxpayer/beneficiary rule",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-027-T01: Single beneficiary Tax with Return form accepts single taxpayer without duplicating beneficiary rows",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-027-T01 (undefined): F-027-T01: Single beneficiary Tax with Return form accepts single taxpayer without duplicating beneficiary rows"
  },
  {
    "acceptanceId": "F-027-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt to add another person, another AY or any non-Return head, and reject at frontend and SQL validation.",
    "expectedResult": "Attempt to add another person, another AY or any non-Return head, and reject at frontend and SQL validation",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-027-T02: Frontend rejects duplicate Return head allocation for the same taxpayer and AY",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-027-T02 (undefined): F-027-T02: Frontend rejects duplicate Return head allocation for the same taxpayer and AY"
  },
  {
    "acceptanceId": "F-027-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction.",
    "expectedResult": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-027-T03: Going back to remove extra Return allocation yields clean single-taxpayer submission state",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-027-T03 (undefined): F-027-T03: Going back to remove extra Return allocation yields clean single-taxpayer submission state"
  },
  {
    "acceptanceId": "F-028-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open Return payment as guest and signed-in payer, select exactly one beneficiary and one AY, review and submit valid exclusive transaction.",
    "expectedResult": "Single assessment-year rule",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-028-T01: Single assessment-year rule allows choosing one eligible AY for Tax with Return",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-028-T01 (undefined): F-028-T01: Single assessment-year rule allows choosing one eligible AY for Tax with Return"
  },
  {
    "acceptanceId": "F-028-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt to add another person, another AY or any non-Return head, and reject at frontend and SQL validation.",
    "expectedResult": "Attempt to add another person, another AY or any non-Return head, and reject at frontend and SQL validation",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-028-T02: Frontend rejects second assessment year for Tax with Return on same taxpayer",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-028-T02 (undefined): F-028-T02: Frontend rejects second assessment year for Tax with Return on same taxpayer"
  },
  {
    "acceptanceId": "F-028-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction.",
    "expectedResult": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-028-T03: Removing conflicting AY line restores valid single-AY exclusive Tax with Return transaction",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-028-T03 (undefined): F-028-T03: Removing conflicting AY line restores valid single-AY exclusive Tax with Return transaction"
  },
  {
    "acceptanceId": "F-029-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open Return payment as guest and signed-in payer, select exactly one beneficiary and one AY, review and submit valid exclusive transaction.",
    "expectedResult": "Return-vs-other-head exclusivity",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-029-T01: Return head and Advance Tax head remain structurally isolated in category catalogue",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-029-T01 (undefined): F-029-T01: Return head and Advance Tax head remain structurally isolated in category catalogue"
  },
  {
    "acceptanceId": "F-029-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt to add another person, another AY or any non-Return head, and reject at frontend and SQL validation.",
    "expectedResult": "Attempt to add another person, another AY or any non-Return head, and reject at frontend and SQL validation",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-029-T02: Frontend prevents adding non-Return head onto same taxpayer alongside Tax with Return and vice versa",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-029-T02 (undefined): F-029-T02: Frontend prevents adding non-Return head onto same taxpayer alongside Tax with Return and vice versa"
  },
  {
    "acceptanceId": "F-029-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction.",
    "expectedResult": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-029-T03: Clearing non-Return selections recovers clean exclusive Tax with Return head state",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-029-T03 (undefined): F-029-T03: Clearing non-Return selections recovers clean exclusive Tax with Return head state"
  },
  {
    "acceptanceId": "F-030-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Run exclusive one-AY Tax with Return for self as guest and for a separately confirmed other taxpayer; keep payer distinct and reject extra heads or beneficiaries.",
    "expectedResult": "Self and third-party payer contexts",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-030-T01: Exclusive Tax with Return works for guest self context and confirmed third-party payer context",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-030-T01 (undefined): F-030-T01: Exclusive Tax with Return works for guest self context and confirmed third-party payer context"
  },
  {
    "acceptanceId": "F-030-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Try adding a second beneficiary, a second AY or another head to Tax with Return; reject before financial submission.",
    "expectedResult": "Try adding a second beneficiary, a second AY or another head to Tax with Return; reject before financial submission",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-030-T02: Rejects second AY or mixed head on same taxpayer before preview/submission in both contexts",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-030-T02 (undefined): F-030-T02: Rejects second AY or mixed head on same taxpayer before preview/submission in both contexts"
  },
  {
    "acceptanceId": "F-030-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt after guest confirmation; reopen by saved reference and later verified sign-in without duplicating the payment.",
    "expectedResult": "Interrupt after guest confirmation; reopen by saved reference and later verified sign-in without duplicating the payment",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-030-T03: Interrupted guest Tax with Return recovers cleanly without duplicating payment",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-030-T03 (undefined): F-030-T03: Interrupted guest Tax with Return recovers cleanly without duplicating payment"
  },
  {
    "acceptanceId": "F-031-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete authorized Tax with Return after invalid-form checks, then compare receipt TIN, AY, amount, stable transaction reference and actual stored parent with source and Office.",
    "expectedResult": "Validation and receipt consistency",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-031-T01: Authorized Tax with Return validation and resulting receipt preserve exact TIN, AY, head, and amount",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-031-T01 (undefined): F-031-T01: Authorized Tax with Return validation and resulting receipt preserve exact TIN, AY, head, and amount"
  },
  {
    "acceptanceId": "F-031-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Try adding a second beneficiary, a second AY or another head to Tax with Return; reject before financial submission.",
    "expectedResult": "Try adding a second beneficiary, a second AY or another head to Tax with Return; reject before financial submission",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-031-T02: Rejects invalid multi-AY or mixed head attempt prior to Tax with Return challan issuance",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-031-T02 (undefined): F-031-T02: Rejects invalid multi-AY or mixed head attempt prior to Tax with Return challan issuance"
  },
  {
    "acceptanceId": "F-031-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt after guest confirmation; reopen by saved reference and later verified sign-in without duplicating the payment.",
    "expectedResult": "Interrupt after guest confirmation; reopen by saved reference and later verified sign-in without duplicating the payment",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-031-T03: Reopening interrupted guest Tax with Return by saved reference yields exact persisted receipt",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-rules",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-031-T03 (undefined): F-031-T03: Reopening interrupted guest Tax with Return by saved reference yields exact persisted receipt"
  },
  {
    "acceptanceId": "F-034-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete guest Other Tax with at least two eligible heads and different AYs, review line totals, submit once and retrieve one combined receipt/certificate and full history.",
    "expectedResult": "Multiple heads for one payee",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-034-T01: Guest Other Tax with multiple eligible heads and different AYs for one payee produces one Combined Payment Certificate",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-034-T01 (undefined): F-034-T01: Guest Other Tax with multiple eligible heads and different AYs for one payee produces one Combined Payment Certificate"
  },
  {
    "acceptanceId": "F-037-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete guest Other Tax with at least two eligible heads and different AYs, review line totals, submit once and retrieve one combined receipt/certificate and full history.",
    "expectedResult": "Sum-of-payment lines and duplicate-line validation",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-037-T01: Reconciled sum of payment lines validates exact line totals before emitting Combined Payment Certificate",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-037-T01 (undefined): F-037-T01: Reconciled sum of payment lines validates exact line totals before emitting Combined Payment Certificate"
  },
  {
    "acceptanceId": "F-038-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete guest Other Tax with at least two eligible heads and different AYs, review line totals, submit once and retrieve one combined receipt/certificate and full history.",
    "expectedResult": "One combined receipt with individual line details",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-038-T01: Multi-head multi-AY payment emits one Combined Payment Certificate detailing every individual allocation line",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-038-T01 (undefined): F-038-T01: Multi-head multi-AY payment emits one Combined Payment Certificate detailing every individual allocation line"
  },
  {
    "acceptanceId": "F-039-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Begin Other Tax, select saved beneficiary, add confirmed new TIN through lookup, allocate different heads/AYs to each and complete one batch.",
    "expectedResult": "Existing beneficiary + one-time payee in one batch",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-039-T01: Batch reconciles combined saved beneficiary and one-time lookup recipient amounts accurately",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-039-T01 (undefined): F-039-T01: Batch reconciles combined saved beneficiary and one-time lookup recipient amounts accurately"
  },
  {
    "acceptanceId": "F-039-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject duplicated recipient/line and mismatched new TIN; do not auto-save one-time contact.",
    "expectedResult": "Reject duplicated recipient/line and mismatched new TIN; do not auto-save one-time contact",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-039-T02: Duplicate line on same beneficiary within combined batch is blocked without saving one-time contact",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-039-T02 (undefined): F-039-T02: Duplicate line on same beneficiary within combined batch is blocked without saving one-time contact"
  },
  {
    "acceptanceId": "F-039-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Cancel/new TIN lookup and retry without losing existing saved-recipient lines.",
    "expectedResult": "Cancel/new TIN lookup and retry without losing existing saved-recipient lines",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-039-T03: Cancelling failed one-time lookup leaves already allocated saved-recipient lines intact",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-039-T03 (undefined): F-039-T03: Cancelling failed one-time lookup leaves already allocated saved-recipient lines intact"
  },
  {
    "acceptanceId": "F-047-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete authorized ordinary payment and inspect confirmation, original receipt, certificate View, Print and true PDF Download.",
    "expectedResult": "After each completed payment, show confirmation, its stable payment reference, receipt and Payment Certificate. Display normal payment wording in the interface; keep technical status values internal.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-047-T01: Completed payment renders normal citizen wording in certificate view without leaking internal technical state codes",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-047-T01 (undefined): F-047-T01: Completed payment renders normal citizen wording in certificate view without leaking internal technical state codes"
  },
  {
    "acceptanceId": "F-047-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt duplicate confirmation/replay; ensure no second payment, receipt or certificate is created.",
    "expectedResult": "Attempt duplicate confirmation/replay; ensure no second payment, receipt or certificate is created",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-047-T02: Idempotent confirmation replay never generates a second payment or duplicate Combined Payment Certificate",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-047-T02 (undefined): F-047-T02: Idempotent confirmation replay never generates a second payment or duplicate Combined Payment Certificate"
  },
  {
    "acceptanceId": "F-048-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete authorized ordinary payment and inspect confirmation, original receipt, certificate View, Print and true PDF Download.",
    "expectedResult": "Store one original payment ID, one receipt and one Payment Certificate for each completed parent transaction. Retries, refreshes and repeated actions never create duplicates.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-048-T01: Repeated reads of completed payment return exact same single certificate identity and total without duplicates",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-048-T01 (undefined): F-048-T01: Repeated reads of completed payment return exact same single certificate identity and total without duplicates"
  },
  {
    "acceptanceId": "F-050-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After completed Return/Other/combined/Travel/Pay Again transactions inspect exactly one automatic payment certificate; View, Print and actual PDF Download.",
    "expectedResult": "Generate a Payment Certificate automatically for every successfully completed payment. Provide View, Print and Download PDF beside the receipt. Tax Credit Certificates are a separate existing feature.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-050-T01: ReceiptModal exposes certificate Download and Print actions beside transaction breakdown while keeping Tax Credit separate",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-050-T01 (undefined): F-050-T01: ReceiptModal exposes certificate Download and Print actions beside transaction breakdown while keeping Tax Credit separate"
  },
  {
    "acceptanceId": "F-051-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "On homepage Find a payment record search by challan, token and transaction reference; open permitted result/receipt/certificate.",
    "expectedResult": "The existing homepage reference search and permitted payment history must retrieve the original receipt and Payment Certificate without generating another transaction or document.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-051-T01: Homepage payment record search by challan or transaction reference opens original Combined Payment Certificate without duplicating records",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-051-T01 (undefined): F-051-T01: Homepage payment record search by challan or transaction reference opens original Combined Payment Certificate without duplicating records"
  },
  {
    "acceptanceId": "F-051-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Unmatched or restricted reference must show safe no-match or authorization state, not private history.",
    "expectedResult": "Unmatched or restricted reference must show safe no-match or authorization state, not private history",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-051-T02: Public reference search for unmatched or restricted reference returns safe not_found or unauthorized outcome without private history",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-051-T02 (undefined): F-051-T02: Public reference search for unmatched or restricted reference returns safe not_found or unauthorized outcome without private history"
  },
  {
    "acceptanceId": "F-052-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After completed Return/Other/combined/Travel/Pay Again transactions inspect exactly one automatic payment certificate; View, Print and actual PDF Download.",
    "expectedResult": "Show the Payment Certificate as a professional Sohojkor payment record. Do not display test-mode labels or internal success codes on the website, printable certificate or downloaded PDF. Do not claim unsupported NBR issuance or bank settlement.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-052-T01: Certificate paper and PDF copy avoid claiming statutory NBR validation or bank settlement while matching official presentation",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-052-T01 (undefined): F-052-T01: Certificate paper and PDF copy avoid claiming statutory NBR validation or bank settlement while matching official presentation"
  },
  {
    "acceptanceId": "F-055-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Create owned list, rename it, select it for adding/choosing a beneficiary, remove one selected list using existing confirmation, then sign out and back in on another browser.",
    "expectedResult": "Create, rename, select and remove all work with owner-only persisted members; history remains untouched and unaffected lists persist.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-055-T01: Creating, renaming, selecting, and transferring list members preserves owner boundaries and member counts",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-055-T01 (undefined): F-055-T01: Creating, renaming, selecting, and transferring list members preserves owner boundaries and member counts"
  },
  {
    "acceptanceId": "F-055-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Another user cannot rename/remove/view lists; removing one list cannot delete historical payments or other owner lists.",
    "expectedResult": "Another user cannot rename/remove/view lists; removing one list cannot delete historical payments or other owner lists.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-055-T02: Deleting list without valid transfer target is blocked and existing payment history stays unchanged",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-055-T02 (undefined): F-055-T02: Deleting list without valid transfer target is blocked and existing payment history stays unchanged"
  },
  {
    "acceptanceId": "F-055-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Cancel rename/delete, retry failed save and reopen across browsers with correctly scoped state.",
    "expectedResult": "Cancel rename/delete, retry failed save and reopen across browsers with correctly scoped state.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-055-T03: Recovering from cancelled list deletion restores exact original list and member assignments",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-055-T03 (undefined): F-055-T03: Recovering from cancelled list deletion restores exact original list and member assignments"
  },
  {
    "acceptanceId": "F-056-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open All Beneficiaries and inspect all owner-owned entries from all lists with one search/filter toolbar.",
    "expectedResult": "All Beneficiaries shows every owned entry, with one shared search/filter toolbar and no missing lists",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-056-T01: Beneficiaries unified toolbar filters owned entries across all lists without mini split subtables",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-056-T01 (undefined): F-056-T01: Beneficiaries unified toolbar filters owned entries across all lists without mini split subtables"
  },
  {
    "acceptanceId": "F-056-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not lose people in hidden list or mix another account's saved people.",
    "expectedResult": "Do not lose people in hidden list or mix another account's saved people",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-056-T02: Selecting All Lists never drops beneficiaries assigned to secondary lists or leaks preview seeds",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-056-T02 (undefined): F-056-T02: Selecting All Lists never drops beneficiaries assigned to secondary lists or leaks preview seeds"
  },
  {
    "acceptanceId": "F-056-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh after list move/edit and restore complete owned aggregate.",
    "expectedResult": "Refresh after list move/edit and restore complete owned aggregate",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-056-T03: Moving beneficiaries across lists and returning to All Lists restores complete aggregate",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-056-T03 (undefined): F-056-T03: Moving beneficiaries across lists and returning to All Lists restores complete aggregate"
  },
  {
    "acceptanceId": "F-057-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open owned beneficiary Edit modal, change relation/tag/list, save; delete from modal and confirm payment history stays.",
    "expectedResult": "Create, review, edit and delete one beneficiary from the existing form/Edit modal without deleting historical payments",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-057-T01: Beneficiary form supports create, review, edit validation, and deletion transfer flow",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-057-T01 (undefined): F-057-T01: Beneficiary form supports create, review, edit validation, and deletion transfer flow"
  },
  {
    "acceptanceId": "F-057-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject unauthorized edit, duplicate tag, missing final tag and unexpected historical payment deletion.",
    "expectedResult": "Reject unauthorized edit, duplicate tag, missing final tag and unexpected historical payment deletion",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-057-T02: Unauthorized edit, duplicate tag text, missing tag, and TIN collisions are rejected by validator",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-057-T02 (undefined): F-057-T02: Unauthorized edit, duplicate tag text, missing tag, and TIN collisions are rejected by validator"
  },
  {
    "acceptanceId": "F-057-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Cancel Edit/Delete modal, reopen and confirm original saved values.",
    "expectedResult": "Cancel Edit/Delete modal, reopen and confirm original saved values",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-057-T03: Closing edit dialog without confirmation preserves prior saved beneficiary list and tag",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-057-T03 (undefined): F-057-T03: Closing edit dialog without confirmation preserves prior saved beneficiary list and tag"
  },
  {
    "acceptanceId": "F-058-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Create named owned beneficiary list, use Add Beneficiary, confirm TIN, choose mandatory category/tag, save and find record after new browser sign-in.",
    "expectedResult": "Require a tag when adding or editing; choose correct existing relation/tag without duplicates",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-058-T01: Mandatory relationship tag is required for create/edit and custom Others avoids redundant prefix",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-058-T01 (undefined): F-058-T01: Mandatory relationship tag is required for create/edit and custom Others avoids redundant prefix"
  },
  {
    "acceptanceId": "F-058-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Omit mandatory tag or enter Others free text over 80 chars; show error and no new contact.",
    "expectedResult": "Omit mandatory tag or enter Others free text over 80 chars; show error and no new contact",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-058-T02: Missing mandatory tag or >80-char Others label fails with inline error without saving contact",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-058-T02 (undefined): F-058-T02: Missing mandatory tag or >80-char Others label fails with inline error without saving contact"
  },
  {
    "acceptanceId": "F-058-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt before save, resume valid fields; after save reload another session without changing owner.",
    "expectedResult": "Interrupt before save, resume valid fields; after save reload another session without changing owner",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-058-T03: Correcting tag errors yields clean empty validation error map across session reload",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-058-T03 (undefined): F-058-T03: Correcting tag errors yields clean empty validation error map across session reload"
  },
  {
    "acceptanceId": "F-059-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Create and edit Others relationship text with 1 and exactly 80 supported characters; save and reopen.",
    "expectedResult": "Allowed nonblank text up to 80 characters persisted exactly, with no duplicate final tag rendering.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-059-T01: Boundary 1-char and exact 80-char Others labels pass validation cleanly without duplication",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-059-T01 (undefined): F-059-T01: Boundary 1-char and exact 80-char Others labels pass validation cleanly without duplication"
  },
  {
    "acceptanceId": "F-059-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Empty mandatory tag or 81-character value rejected consistently in frontend and SQL without changing saved contact.",
    "expectedResult": "Empty mandatory tag or 81-character value rejected consistently in frontend and SQL without changing saved contact.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-059-T02: Empty and 81-char Others relationship labels are rejected without silent HTML truncation",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-059-T02 (undefined): F-059-T02: Empty and 81-char Others relationship labels are rejected without silent HTML truncation"
  },
  {
    "acceptanceId": "F-059-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Correct invalid text and save without losing selected beneficiary/list.",
    "expectedResult": "Correct invalid text and save without losing selected beneficiary/list.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-059-T03: Fixing invalid >80-char Others label preserves selected TIN, name, and target list",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-059-T03 (undefined): F-059-T03: Fixing invalid >80-char Others label preserves selected TIN, name, and target list"
  },
  {
    "acceptanceId": "F-060-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Use existing Clients, Friends & Family and Others categories; choose each supported family/friend relation and save beneficiary.",
    "expectedResult": "All approved relation choices map to one final tag without duplicated labels.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-060-T01: All 9 approved relationship categories map cleanly to one concise final display tag without duplicates",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-060-T01 (undefined): F-060-T01: All 9 approved relationship categories map cleanly to one concise final display tag without duplicates"
  },
  {
    "acceptanceId": "F-060-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Unsupported relation or duplicate final tag not saved.",
    "expectedResult": "Unsupported relation or duplicate final tag not saved.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-060-T02: Unsupported relationship value or duplicate standard tag label inside Others is blocked",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-060-T02 (undefined): F-060-T02: Unsupported relationship value or duplicate standard tag label inside Others is blocked"
  },
  {
    "acceptanceId": "F-060-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Edit relation, cancel/retry and preserve prior saved category.",
    "expectedResult": "Edit relation, cancel/retry and preserve prior saved category.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-060-T03: Reverting canceled relationship edit preserves previously stored category",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-060-T03 (undefined): F-060-T03: Reverting canceled relationship edit preserves previously stored category"
  },
  {
    "acceptanceId": "F-061-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open beneficiary table on desktop and mobile; search name/TIN/tag/list, filter and use Edit secondary to Make Payment.",
    "expectedResult": "One approved toolbar, correct filters/cards/table and primary/secondary action hierarchy.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-061-T01: Beneficiaries toolbar, search, list/tag filters, and table actions render with approved design system hierarchy",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-061-T01 (undefined): F-061-T01: Beneficiaries toolbar, search, list/tag filters, and table actions render with approved design system hierarchy"
  },
  {
    "acceptanceId": "F-061-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No missing owned person, unexpected modal pattern or column/scroll regression.",
    "expectedResult": "No missing owned person, unexpected modal pattern or column/scroll regression.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-061-T02: Unified beneficiary table renders single <table> with all columns and zero separate mobile list blocks",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-061-T02 (undefined): F-061-T02: Unified beneficiary table renders single <table> with all columns and zero separate mobile list blocks"
  },
  {
    "acceptanceId": "F-061-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return from profile/modal and retain current filter state.",
    "expectedResult": "Return from profile/modal and retain current filter state.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-061-T03: Search and list filter criteria remain deterministic after closing detail dialog",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-061-T03 (undefined): F-061-T03: Search and list filter criteria remain deterministic after closing detail dialog"
  },
  {
    "acceptanceId": "F-062-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "On approved mobile and desktop beneficiary views confirm Add Beneficiary remains available, Excel import entry is hidden.",
    "expectedResult": "No Excel import affordance visible while existing dormant import code/templates/files/data remain untouched.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-062-T01: Beneficiaries header and table keep Add Beneficiary primary CTA while hiding dormant Excel import buttons",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-062-T01 (undefined): F-062-T01: Beneficiaries header and table keep Add Beneficiary primary CTA while hiding dormant Excel import buttons"
  },
  {
    "acceptanceId": "F-062-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Neither hidden import action nor removal of parser/template or existing Add/Edit is introduced.",
    "expectedResult": "Neither hidden import action nor removal of parser/template or existing Add/Edit is introduced.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-062-T02: Dormant import suppression leaves existing manual Add and Edit beneficiary forms fully functional",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-062-T02 (undefined): F-062-T02: Dormant import suppression leaves existing manual Add and Edit beneficiary forms fully functional"
  },
  {
    "acceptanceId": "F-062-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload/EN–BN switch leaves manual Add visible and import option hidden.",
    "expectedResult": "Reload/EN–BN switch leaves manual Add visible and import option hidden.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-062-T03: Bilingual switch keeps Add Beneficiary enabled and dormant import hidden",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-062-T03 (undefined): F-062-T03: Bilingual switch keeps Add Beneficiary enabled and dormant import hidden"
  },
  {
    "acceptanceId": "F-063-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign in as account A, save beneficiary under list/tag, sign out and sign into account B on another browser, then back to A.",
    "expectedResult": "Only A sees A-owned beneficiaries across browsers; B never receives A-owned list entries.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-063-T01: Account A beneficiary list and saved entries never appear inside Account B seed",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-063-T01 (undefined): F-063-T01: Account A beneficiary list and saved entries never appear inside Account B seed"
  },
  {
    "acceptanceId": "F-063-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Block B search/read/edit/delete of A beneficiary even with known TIN or stale cache.",
    "expectedResult": "Block B search/read/edit/delete of A beneficiary even with known TIN or stale cache.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-063-T02: Scoped beneficiary seeds block account B from reading or filtering account A beneficiary records",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-063-T02 (undefined): F-063-T02: Scoped beneficiary seeds block account B from reading or filtering account A beneficiary records"
  },
  {
    "acceptanceId": "F-063-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload/logout/login across browsers; owner isolation holds and A list persists.",
    "expectedResult": "Reload/logout/login across browsers; owner isolation holds and A list persists.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-063-T03: Reloading scoped beneficiary data restores exact owner lists and zero cross-account contamination",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-063-T03 (undefined): F-063-T03: Reloading scoped beneficiary data restores exact owner lists and zero cross-account contamination"
  },
  {
    "acceptanceId": "F-065-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "In payer Payment History filter date/head/AY/tag/beneficiary and open original receipt/Payment Certificate via permitted row.",
    "expectedResult": "Only payer-owned records and exact original documents, no double counts.",
    "route": "/history & /travel-tax (AppDatePicker & Range)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ISO date range & travel date fixtures",
    "locale": "EN & BN",
    "state": "date validation, inclusive bounds & localization",
    "testFile": "src/design-system/dates/dates.test.tsx",
    "assertionKey": "F-065-T01: In payer Payment History filter date/head/AY/tag/beneficiary and open original receipt/Payment Certificate via permitted row",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-date-filter",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/design-system/dates/dates.test.tsx directly exercises F-065-T01 (undefined): F-065-T01: In payer Payment History filter date/head/AY/tag/beneficiary and open original receipt/Payment Certificate via permitted row"
  },
  {
    "acceptanceId": "F-065-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Restricted reference or another payer cannot expose data.",
    "expectedResult": "Restricted reference or another payer cannot expose data.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-065-T02: Restricted reference and unregistered payer scope fail closed in filter and preview storage",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-065-T02 (undefined): F-065-T02: Restricted reference and unregistered payer scope fail closed in filter and preview storage"
  },
  {
    "acceptanceId": "F-065-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload filtered history and reopen same detail.",
    "expectedResult": "Reload filtered history and reopen same detail.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-065-T03: Reapplying saved filter state after reload selects the exact same history detail record",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-065-T03 (undefined): F-065-T03: Reapplying saved filter state after reload selects the exact same history detail record"
  },
  {
    "acceptanceId": "F-066-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign into recipient account and open Received Payments, filter by date/head and inspect each permitted incoming allocation and receipt share.",
    "expectedResult": "Recipient payment history shows only that taxpayer’s confirmed allocations; permitted certificate access cannot reveal protected information about other recipients.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-066-T01: Permitted recipient receipt view hides protected co-recipient metadata while showing own allocation",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "received-payments-tab",
    "browserScenarios": [
      "B06-history-receipts",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-066-T01 (undefined): F-066-T01: Permitted recipient receipt view hides protected co-recipient metadata while showing own allocation"
  },
  {
    "acceptanceId": "F-066-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt to expose other recipients' allocations or private payer lists from shared parent; deny.",
    "expectedResult": "Attempt to expose other recipients' allocations or private payer lists from shared parent; deny",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-066-T02: Unscoped recipient receipt invocation fails closed when activeRecipientTin is missing",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "received-payments-tab",
    "browserScenarios": [
      "B06-history-receipts",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-066-T02 (undefined): F-066-T02: Unscoped recipient receipt invocation fails closed when activeRecipientTin is missing"
  },
  {
    "acceptanceId": "F-066-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign out and back in or reload after notice delay; same received entries remain, no duplicate.",
    "expectedResult": "Sign out and back in or reload after notice delay; same received entries remain, no duplicate",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-066-T03: Reloading received payment rows after acknowledgement retains read state without duplication",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "received-payments-tab",
    "browserScenarios": [
      "B06-history-receipts",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-066-T03 (undefined): F-066-T03: Reloading received payment rows after acknowledgement retains read state without duplication"
  },
  {
    "acceptanceId": "F-067-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open saved beneficiary profile from history and inspect dated payments made by this payer for exact recipient, filtered lines and linked original receipts.",
    "expectedResult": "An owned beneficiary profile shows name, final tag, TIN, payment totals and links to the payer’s actual receipt and Payment Certificate.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-067-T01: Beneficiary timeline header summarizes name, final tag, TIN, payment total, and receipt link",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-067-T01 (undefined): F-067-T01: Beneficiary timeline header summarizes name, final tag, TIN, payment total, and receipt link"
  },
  {
    "acceptanceId": "F-067-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign in as another payer for same TIN; never expose first payer's private beneficiary history.",
    "expectedResult": "Sign in as another payer for same TIN; never expose first payer's private beneficiary history",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-067-T02: Beneficiary timeline enforces strict ownerScope match blocking foreign payer records for same recipient TIN",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-067-T02 (undefined): F-067-T02: Beneficiary timeline enforces strict ownerScope match blocking foreign payer records for same recipient TIN"
  },
  {
    "acceptanceId": "F-067-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh beneficiary timeline after changing filters, reopen selected payment and return to same context.",
    "expectedResult": "Refresh beneficiary timeline after changing filters, reopen selected payment and return to same context",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-067-T03: Reopening beneficiary timeline recovers identical entries and total sums",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-067-T03 (undefined): F-067-T03: Reopening beneficiary timeline recovers identical entries and total sums"
  },
  {
    "acceptanceId": "F-068-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open owned beneficiary profile and sort its dated history of this payer’s payments for exact recipient TIN.",
    "expectedResult": "Timeline shows each actual head/AY/amount, original reference, receipt and certificate.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-068-T01: Beneficiary timeline sorts dated payments descending with head code, AY, allocated amount, and reference",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-068-T01 (undefined): F-068-T01: Beneficiary timeline sorts dated payments descending with head code, AY, allocated amount, and reference"
  },
  {
    "acceptanceId": "F-068-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No other payer history or unrelated recipient allocations.",
    "expectedResult": "No other payer history or unrelated recipient allocations.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-068-T02: Beneficiary timeline excludes unrelated recipient allocations from same parent batch",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-068-T02 (undefined): F-068-T02: Beneficiary timeline excludes unrelated recipient allocations from same parent batch"
  },
  {
    "acceptanceId": "F-068-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh after changing filters and restore selected payment.",
    "expectedResult": "Refresh after changing filters and restore selected payment.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-068-T03: Reapplying timeline filter selection recovers exact original payment entry",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-068-T03 (undefined): F-068-T03: Reapplying timeline filter selection recovers exact original payment entry"
  },
  {
    "acceptanceId": "F-069-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Search owned history by reference, date, head, AY, tag and beneficiary; open chosen payment and beneficiary profile.",
    "expectedResult": "Filter the selected beneficiary’s history by tag, tax head, assessment year and date; never mix other accounts",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-069-T01: Filtering beneficiary timeline by head, AY, tag, and date isolates matching payments cleanly",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-069-T01 (undefined): F-069-T01: Filtering beneficiary timeline by head, AY, tag, and date isolates matching payments cleanly"
  },
  {
    "acceptanceId": "F-069-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Search other account's reference/TIN; must not reveal private rows or contact list.",
    "expectedResult": "Search other account's reference/TIN; must not reveal private rows or contact list",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-069-T02: Searching other account reference or TIN in timeline/history exposes zero foreign rows",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-069-T02 (undefined): F-069-T02: Searching other account reference or TIN in timeline/history exposes zero foreign rows"
  },
  {
    "acceptanceId": "F-069-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh filtered history and return from detail without losing filters.",
    "expectedResult": "Refresh filtered history and return from detail without losing filters",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-069-T03: Returning from timeline detail dialog preserves filter reset and filtered total consistency",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-069-T03 (undefined): F-069-T03: Returning from timeline detail dialog preserves filter reset and filtered total consistency"
  },
  {
    "acceptanceId": "F-070-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From beneficiary-specific timeline open one line belonging to a combined parent and view original payment detail/receipt.",
    "expectedResult": "Beneficiary allocation shown correctly while permitted full-batch context, one combined receipt and stable original ID retained.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-070-T01: Combined parent batch timeline entry preserves allocated amount alongside parent batch context",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-070-T01 (undefined): F-070-T01: Combined parent batch timeline entry preserves allocated amount alongside parent batch context"
  },
  {
    "acceptanceId": "F-070-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not show unrelated payer private list or count full batch total as beneficiary share.",
    "expectedResult": "Do not show unrelated payer private list or count full batch total as beneficiary share.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-070-T02: Combined batch timeline never counts full batch total as beneficiary share or exposes unrelated lists",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-070-T02 (undefined): F-070-T02: Combined batch timeline never counts full batch total as beneficiary share or exposes unrelated lists"
  },
  {
    "acceptanceId": "F-070-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back to beneficiary timeline, restore filter and return to original detail.",
    "expectedResult": "Back to beneficiary timeline, restore filter and return to original detail.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-070-T03: Reopening combined parent timeline entry restores exact same allocation and batch totals",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-070-T03 (undefined): F-070-T03: Reopening combined parent timeline entry restores exact same allocation and batch totals"
  },
  {
    "acceptanceId": "F-071-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From a specific successfully completed payment table row click Pay Again and open its editable original batch reconstruction.",
    "expectedResult": "Pay Again is an action attached to the exact completed transaction, not only table filter; original intact.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-071-T01: Clicking Pay Again on a completed payment row reconstructs the editable original batch while keeping original transaction intact",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-071-T01 (undefined): F-071-T01: Clicking Pay Again on a completed payment row reconstructs the editable original batch while keeping original transaction intact"
  },
  {
    "acceptanceId": "F-071-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return to history/reopen Pay Again and retain the correct original row context.",
    "expectedResult": "Return to history/reopen Pay Again and retain the correct original row context.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-071-T03: Returning to history and reopening Pay Again retains the exact original completed row context",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-071-T03 (undefined): F-071-T03: Returning to history and reopening Pay Again retains the exact original completed row context"
  },
  {
    "acceptanceId": "F-074-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Filter owned payment history and export; compare exported row count, amounts and columns to current result.",
    "expectedResult": "Export only this payer’s permitted payment history and matching filtered records.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-074-T01: Received history CSV export includes only permitted filtered recipient entries",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-csv-export",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-074-T01 (undefined): F-074-T01: Received history CSV export includes only permitted filtered recipient entries"
  },
  {
    "acceptanceId": "F-074-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt export of unfiltered or other-account rows; refuse data leakage.",
    "expectedResult": "Attempt export of unfiltered or other-account rows; refuse data leakage",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-074-T02: History CSV generator never expands beyond passed permitted subset or leaks sibling payers",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-csv-export",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-074-T02 (undefined): F-074-T02: History CSV generator never expands beyond passed permitted subset or leaks sibling payers"
  },
  {
    "acceptanceId": "F-074-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Repeat export after interrupted download and obtain same filtered snapshot.",
    "expectedResult": "Repeat export after interrupted download and obtain same filtered snapshot",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-074-T03: Re-exporting received history CSV after retry returns exact same normalized rows",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-csv-export",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-074-T03 (undefined): F-074-T03: Re-exporting received history CSV after retry returns exact same normalized rows"
  },
  {
    "acceptanceId": "F-081-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From an isolated successfully completed payer transaction, verify exactly one payer-facing in-app success notice referencing original transaction.",
    "expectedResult": "Show the payer in-app success notice for each completed recorded payment.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-081-T01: Completed payer transaction generates exactly one payer-facing in-app success notification referencing the original transaction",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises F-081-T01 (undefined): F-081-T01: Completed payer transaction generates exactly one payer-facing in-app success notification referencing the original transaction"
  },
  {
    "acceptanceId": "F-081-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not duplicate same notice or reveal another account's activity.",
    "expectedResult": "Do not duplicate same notice or reveal another account's activity",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-081-T02: Received activity deduplication blocks duplicate references and unauthorized account leakage",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-081-T02 (undefined): F-081-T02: Received activity deduplication blocks duplicate references and unauthorized account leakage"
  },
  {
    "acceptanceId": "F-081-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reconnect and reopen list; retain acknowledgement and chronological event.",
    "expectedResult": "Reconnect and reopen list; retain acknowledgement and chronological event",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-081-T03: Reconnecting activity feed preserves acknowledged event order and filters",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-081-T03 (undefined): F-081-T03: Reconnecting activity feed preserves acknowledged event order and filters"
  },
  {
    "acceptanceId": "F-082-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete isolated third-party payment for recipient B, sign B into permitted account and open original received-payment in-app notice.",
    "expectedResult": "B sees only its allocated amount/head/AY/original reference in one correct notice and notification list entry.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-082-T01: Third-party payment for recipient B builds a recipient-scoped notice containing only B allocated amount, head, AY, and original reference",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises F-082-T01 (undefined): F-082-T01: Third-party payment for recipient B builds a recipient-scoped notice containing only B allocated amount, head, AY, and original reference"
  },
  {
    "acceptanceId": "F-082-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Unrelated recipient C must not see B notice or all parent allocation details.",
    "expectedResult": "Unrelated recipient C must not see B notice or all parent allocation details.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-082-T02: Unrelated recipient C never receives recipient B notice or parent batch allocations",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises F-082-T02 (undefined): F-082-T02: Unrelated recipient C never receives recipient B notice or parent batch allocations"
  },
  {
    "acceptanceId": "F-083-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "For non-production first login only, submit the documented demonstration OTP, show welcome before queued unseen notices, acknowledge each in sequence and inspect Notifications list.",
    "expectedResult": "At first successful demonstration login, retrieve saved unseen recipient-payment notices and display popup notifications one by one after the welcome message; retain every item in Notifications.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-083-T01: First login retrieves unseen recipient-payment notices, shows welcome first before queued notices, and keeps items in Notifications",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-read-state-ui",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises F-083-T01 (undefined): F-083-T01: First login retrieves unseen recipient-payment notices, shows welcome first before queued notices, and keeps items in Notifications"
  },
  {
    "acceptanceId": "F-083-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt between acknowledgement and next queued popup; reopen demonstration account and resume only unread items.",
    "expectedResult": "Interrupt between acknowledgement and next queued popup; reopen demonstration account and resume only unread items",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-083-T03: Interrupting between notice acknowledgement and reopening account resumes only unread queued items",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-read-state-ui",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises F-083-T03 (undefined): F-083-T03: Interrupting between notice acknowledgement and reopening account resumes only unread queued items"
  },
  {
    "acceptanceId": "F-085-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open taxpayer Notifications list, filter acknowledged and unread payment/correction entries, verify dates, source event IDs and permitted ownership.",
    "expectedResult": "Provide the existing in-app notification list, filters and dated payment/correction entries, including acknowledged and unread notices.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "F-085-T01: Taxpayer Notifications list filters acknowledged and unread payment/correction entries with dates, event IDs, and owner isolation",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-read-state-ui",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises F-085-T01 (undefined): F-085-T01: Taxpayer Notifications list filters acknowledged and unread payment/correction entries with dates, event IDs, and owner isolation"
  },
  {
    "acceptanceId": "F-086-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open Payments & Activity, filter chronological self/other/received payments, corrections, reports and verified events, then open an item.",
    "expectedResult": "Self/other/received unified chronological process",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-086-T01: Unified chronological activity view filters cleanly across self, other, and received categories",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-086-T01 (undefined): F-086-T01: Unified chronological activity view filters cleanly across self, other, and received categories"
  },
  {
    "acceptanceId": "F-086-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload timeline after delayed sync, keeping stable event order and filters.",
    "expectedResult": "Reload timeline after delayed sync, keeping stable event order and filters",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-086-T03: Reloading unified activity after delayed sync preserves deterministic order and selected filter",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-086-T03 (undefined): F-086-T03: Reloading unified activity after delayed sync preserves deterministic order and selected filter"
  },
  {
    "acceptanceId": "F-087-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open Payments & Activity and inspect authenticated correction, unwanted report and sourced external change events in dated order.",
    "expectedResult": "Each existing verified case/external event appears exactly once with date, status, original link and correct actor.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-087-T01: Verified correction, unsolicited report, and external registry events appear once with status and route",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-087-T01 (undefined): F-087-T01: Verified correction, unsolicited report, and external registry events appear once with status and route"
  },
  {
    "acceptanceId": "F-087-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not synthesize missing external TIN/circle events or leak another account activity.",
    "expectedResult": "Do not synthesize missing external TIN/circle events or leak another account activity.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-087-T02: Account activity never synthesizes unowned external events or leaks sibling scopes",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-087-T02 (undefined): F-087-T02: Account activity never synthesizes unowned external events or leaks sibling scopes"
  },
  {
    "acceptanceId": "F-090-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Unsigned request cannot write correction, typed TIN not sufficient to claim payment.",
    "expectedResult": "Unsigned request cannot write correction, typed TIN not sufficient to claim payment",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-090-T02: Unsigned request cannot write a verified correction and typing a TIN does not claim an unauthenticated payment",
    "domain": "Corrections & Unsolicited Payment Reports",
    "matchedBehavior": "verified-challan-correction",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-090-T02 (undefined): F-090-T02: Unsigned request cannot write a verified correction and typing a TIN does not claim an unauthenticated payment"
  },
  {
    "acceptanceId": "F-098-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From taxpayer dashboard compare self-paid, paid-for-others and received totals with original parent and own allocations.",
    "expectedResult": "Recorded payment totals and breakdowns",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-098-T01: Taxpayer dashboard compares self-paid, paid-for-others and received totals against source allocations",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-098-T01 (undefined): F-098-T01: Taxpayer dashboard compares self-paid, paid-for-others and received totals against source allocations"
  },
  {
    "acceptanceId": "F-098-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Combined parent total must not be counted once per recipient or both paid and received in one category.",
    "expectedResult": "Combined parent total must not be counted once per recipient or both paid and received in one category",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-098-T02: Combined parent transaction is never counted once per recipient or merged with received totals",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-098-T02 (undefined): F-098-T02: Combined parent transaction is never counted once per recipient or merged with received totals"
  },
  {
    "acceptanceId": "F-098-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Switch date/head filters and recalc without double count.",
    "expectedResult": "Switch date/head filters and recalc without double count",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-098-T03: Switching assessment year recalculates payer and received metrics cleanly without double counting",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-098-T03 (undefined): F-098-T03: Switching assessment year recalculates payer and received metrics cleanly without double counting"
  },
  {
    "acceptanceId": "F-099-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open signed-in dashboard and inspect exactly Completed Payments, Saved Drafts and Correction Requests with correct drill-down.",
    "expectedResult": "Approved three cards, sourced amounts and existing drafts visible; no unauthorized replacement.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-099-T01 (undefined): US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad"
  },
  {
    "acceptanceId": "F-099-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No fabricated status counts or missing owned saved drafts.",
    "expectedResult": "No fabricated status counts or missing owned saved drafts.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-099-T02 (undefined): US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros"
  },
  {
    "acceptanceId": "F-099-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload partial source error and maintain already valid cards.",
    "expectedResult": "Reload partial source error and maintain already valid cards.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-099-T03 (undefined): US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records"
  },
  {
    "acceptanceId": "F-100-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "On signed-in dashboard switch assessment year and service filters; compare each filtered count and amount with owned source allocations and unchanged dashboard components.",
    "expectedResult": "Year and service filter",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-100-T01: Dashboard projections recalculate accurately by assessment year and service category",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-100-T01 (undefined): F-100-T01: Dashboard projections recalculate accurately by assessment year and service category"
  },
  {
    "acceptanceId": "F-100-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "With unavailable external integration, hide its entire conditional row; do not invent zero payment/liable balance.",
    "expectedResult": "With unavailable external integration, hide its entire conditional row; do not invent zero payment/liable balance",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-100-T02 (undefined): F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros"
  },
  {
    "acceptanceId": "F-100-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload after partial/failed external fetch and recover correct layout and existing account cards.",
    "expectedResult": "Reload after partial/failed external fetch and recover correct layout and existing account cards",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-100-T03 (undefined): F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros"
  },
  {
    "acceptanceId": "F-101-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Filter dashboard spending for client/family/friends/other tags by date/AY and inspect matching payer-owned payments.",
    "expectedResult": "Amounts sum only actual payer-owned allocation lines under correct tags, without parent duplication.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-101-T01 (undefined): F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage"
  },
  {
    "acceptanceId": "F-101-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No other account payments or double counted full combined parent in tag group.",
    "expectedResult": "No other account payments or double counted full combined parent in tag group.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-101-T02 (undefined): F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage"
  },
  {
    "acceptanceId": "F-101-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Change date/year/tag and refresh; stable correct group sums.",
    "expectedResult": "Change date/year/tag and refresh; stable correct group sums.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-101-T03 (undefined): F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage"
  },
  {
    "acceptanceId": "F-102-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open account Activity and sort dated payments, corrections, reports and account events, then inspect linked originals.",
    "expectedResult": "Recent payments and direct activity links",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-102-T01 (undefined): F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions"
  },
  {
    "acceptanceId": "F-102-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not invent TIN history or reorder items using local rendered time instead of stored event timestamp.",
    "expectedResult": "Do not invent TIN history or reorder items using local rendered time instead of stored event timestamp",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-102-T02 (undefined): F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions"
  },
  {
    "acceptanceId": "F-102-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reconnect after late event and maintain deterministic chronology.",
    "expectedResult": "Reconnect after late event and maintain deterministic chronology",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-102-T03 (undefined): F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions"
  },
  {
    "acceptanceId": "F-103-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open empty newly created permitted account; inspect dashboard and payment history explanatory no-data states.",
    "expectedResult": "Empty-state accuracy: no invented balances",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-103-T01 (undefined): US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and ..."
  },
  {
    "acceptanceId": "F-103-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No invented liabilities, fictional payment totals or fabricated government data.",
    "expectedResult": "No invented liabilities, fictional payment totals or fabricated government data",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-103-T02 (undefined): US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and ..."
  },
  {
    "acceptanceId": "F-103-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload after failed integration and retain truthful empty/loading/error distinction.",
    "expectedResult": "Reload after failed integration and retain truthful empty/loading/error distinction",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-103-T03 (undefined): US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and ..."
  },
  {
    "acceptanceId": "F-121-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No published/preview drift, unauthorized asset mutation or Taxpayer-side zoom/crop.",
    "expectedResult": "No published/preview drift, unauthorized asset mutation or Taxpayer-side zoom/crop.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-121-T02: CMS banner parser rejects invalid service_code/type mutations and preserves image-derived styling bounds",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-121-T02 (undefined): F-121-T02: CMS banner parser rejects invalid service_code/type mutations and preserves image-derived styling bounds"
  },
  {
    "acceptanceId": "F-125-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Run repeatable representative record-volume performance tests on existing history, beneficiaries and search at agreed mobile/desktop baselines.",
    "expectedResult": "Latency and responsiveness compared to explicitly recorded current baseline and acceptable thresholds, no data loss.",
    "route": "/history & /ledger (AppTable & Pagination)",
    "role": "signed-in taxpayer",
    "fixture": "AppTable multi-row & mobile card fixtures",
    "locale": "EN & BN",
    "state": "table geometry, pagination & mobile record cards",
    "testFile": "src/design-system/tables/tables.test.tsx",
    "assertionKey": "F-125-T01: Run repeatable representative record-volume performance tests on existing history, beneficiaries and search at agreed mobile/desktop baselines",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "table-pagination",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/design-system/tables/tables.test.tsx directly exercises F-125-T01 (undefined): F-125-T01: Run repeatable representative record-volume performance tests on existing history, beneficiaries and search at agreed mobile/desktop baselines"
  },
  {
    "acceptanceId": "F-125-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Slow/failed fetch must not expose stale wrong-account records or break approved UI.",
    "expectedResult": "Slow/failed fetch must not expose stale wrong-account records or break approved UI.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-125-T02: Empty or failed fetch fallback renders empty state cleanly without cross-account leakage",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-125-T02 (undefined): F-125-T02: Empty or failed fetch fallback renders empty state cleanly without cross-account leakage"
  },
  {
    "acceptanceId": "F-125-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Retry/reload after network delay; correct state and pagination/filter restored.",
    "expectedResult": "Retry/reload after network delay; correct state and pagination/filter restored.",
    "route": "/history & /ledger (AppTable & Pagination)",
    "role": "signed-in taxpayer",
    "fixture": "AppTable multi-row & mobile card fixtures",
    "locale": "EN & BN",
    "state": "table geometry, pagination & mobile record cards",
    "testFile": "src/design-system/tables/tables.test.tsx",
    "assertionKey": "F-125-T03: Retry/reload after network delay; correct state and pagination/filter restored",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "table-pagination",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/design-system/tables/tables.test.tsx directly exercises F-125-T03 (undefined): F-125-T03: Retry/reload after network delay; correct state and pagination/filter restored"
  },
  {
    "acceptanceId": "F-131-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Simulate unavailable and empty eligible external dashboard source in isolation and inspect first-row conditional rendering.",
    "expectedResult": "Entire external-data row hidden for failed/empty fetch and next row shifts up without fixed blank space.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-131-T01 (undefined): US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates fa..."
  },
  {
    "acceptanceId": "F-131-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Never show false zero or stale external figure.",
    "expectedResult": "Never show false zero or stale external figure.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-131-T02 (undefined): US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates fa..."
  },
  {
    "acceptanceId": "F-131-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After source recovery row appears with genuine data and spacing stays correct.",
    "expectedResult": "After source recovery row appears with genuine data and spacing stays correct.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises F-131-T03 (undefined): US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates fa..."
  },
  {
    "acceptanceId": "F-132-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open dedicated Tax Credit Certificates menu and view/download only source-proven available tax-credit records.",
    "expectedResult": "Dedicated Tax Credit Certificates menu for eligible existing tax-credit documents. Keep these source-specific records separate from the automatically generated Sohojkor Payment Certificate for each completed payment.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-132-T01: Tax Credit Certificates route isolates credit section from ordinary Payment Certificates without mixing pending records",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-132-T01 (undefined): F-132-T01: Tax Credit Certificates route isolates credit section from ordinary Payment Certificates without mixing pending records"
  },
  {
    "acceptanceId": "F-134-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open beneficiary row/profile and confirm first line 'name · final tag', second line TIN digits only.",
    "expectedResult": "Beneficiary list/profile display: first line taxpayer name · final tag; second line TIN digits only, no repeated label",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-134-T01: Beneficiary timeline header renders Name · Final Tag on line 1 and raw TIN digits cleanly",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-134-T01 (undefined): F-134-T01: Beneficiary timeline header renders Name · Final Tag on line 1 and raw TIN digits cleanly"
  },
  {
    "acceptanceId": "F-134-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not duplicate relationship text or add 'TIN:' prefix contrary to approved display.",
    "expectedResult": "Do not duplicate relationship text or add 'TIN:' prefix contrary to approved display",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-134-T02: Beneficiary timeline header omits TIN: prefix and duplicate custom tag text",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-134-T02 (undefined): F-134-T02: Beneficiary timeline header omits TIN: prefix and duplicate custom tag text"
  },
  {
    "acceptanceId": "F-134-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Rename tag and refresh; rendered one final tag updates without losing record.",
    "expectedResult": "Rename tag and refresh; rendered one final tag updates without losing record",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-134-T03: Updating custom relationship tag immediately updates rendered Name · Final Tag across table rows",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-134-T03 (undefined): F-134-T03: Updating custom relationship tag immediately updates rendered Name · Final Tag across table rows"
  },
  {
    "acceptanceId": "F-136-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "In payment TIN selector type saved beneficiary; see saved match first; for absent match use explicit TIN fallback and confirm.",
    "expectedResult": "Saved-first TIN discovery; explicit fallback lookup, 30 sample suggestion profiles and confirmation",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-136-T01: Suggested TIN list surfaces saved beneficiaries ahead of 30 sample suggestions",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-136-T01 (undefined): F-136-T01: Suggested TIN list surfaces saved beneficiaries ahead of 30 sample suggestions"
  },
  {
    "acceptanceId": "F-136-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not confuse 30 example suggestions with verified TIN match or private list membership.",
    "expectedResult": "Do not confuse 30 example suggestions with verified TIN match or private list membership",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-136-T02: 30 suggested example TINs never masquerade as private list entries or verified lookup hits",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-136-T02 (undefined): F-136-T02: 30 suggested example TINs never masquerade as private list entries or verified lookup hits"
  },
  {
    "acceptanceId": "F-136-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recover failed fallback request and confirm correct taxpayer without auto-saving.",
    "expectedResult": "Recover failed fallback request and confirm correct taxpayer without auto-saving",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "F-136-T03: Retrying failed fallback TIN lookup confirms taxpayer identity without modifying beneficiaries",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises F-136-T03 (undefined): F-136-T03: Retrying failed fallback TIN lookup confirms taxpayer identity without modifying beneficiaries"
  },
  {
    "acceptanceId": "F-138-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "A table filter or row unrelated to paid status must not trigger Pay Again.",
    "expectedResult": "A table filter or row unrelated to paid status must not trigger Pay Again",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-138-T02: Non-completed transaction row or filter selection is rejected for Pay Again batch reconstruction",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-138-T02 (undefined): F-138-T02: Non-completed transaction row or filter selection is rejected for Pay Again batch reconstruction"
  },
  {
    "acceptanceId": "F-138-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return from editing to history and reopen same row; original untouched.",
    "expectedResult": "Return from editing to history and reopen same row; original untouched",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-138-T03: Returning from Pay Again editor to history leaves the original completed transaction record unchanged",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-138-T03 (undefined): F-138-T03: Returning from Pay Again editor to history leaves the original completed transaction record unchanged"
  },
  {
    "acceptanceId": "F-139-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Read each existing payment service step-by-step guide in EN and BN and follow approved links to existing journeys.",
    "expectedResult": "Every service guide has coherent matching EN/BN steps and existing path; no new payment UI created.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-139-T01: Every payment service step-by-step guide has coherent matching EN/BN steps and links to an existing supported journey",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-139-T01 (undefined): F-139-T01: Every payment service step-by-step guide has coherent matching EN/BN steps and links to an existing supported journey"
  },
  {
    "acceptanceId": "F-139-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload guide or switch language after navigation and return to same section.",
    "expectedResult": "Reload guide or switch language after navigation and return to same section.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-139-T03: Reloading a guide or switching language after navigation returns to the same selected guide section",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-139-T03 (undefined): F-139-T03: Reloading a guide or switching language after navigation returns to the same selected guide section"
  },
  {
    "acceptanceId": "F-140-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open existing public FAQ and glossary in EN and BN and cross-check terms for real payment, receipt, AY and correction flows.",
    "expectedResult": "FAQ/glossary are correct and discoverable, language parity and help link preserve original UI.",
    "route": "/guides, /faq, /legal & HelpChatDialog",
    "role": "guest | signed-in taxpayer",
    "fixture": "11 bilingual guides, FAQ, glossary & legal datasets",
    "locale": "EN & BN",
    "state": "public guidance, FAQ search & disclosures",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-140-T01: Public FAQ and glossary EN/BN cross-check real payment, receipt, AY, and correction terms with discoverable help links",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "faq-glossary-search",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/support/supportGuidance.test.tsx directly exercises F-140-T01 (undefined): F-140-T01: Public FAQ and glossary EN/BN cross-check real payment, receipt, AY, and correction terms with discoverable help links"
  },
  {
    "acceptanceId": "F-140-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recover broken search/expand/navigation while preserving guest access.",
    "expectedResult": "Recover broken search/expand/navigation while preserving guest access.",
    "route": "/guides, /faq, /legal & HelpChatDialog",
    "role": "guest | signed-in taxpayer",
    "fixture": "11 bilingual guides, FAQ, glossary & legal datasets",
    "locale": "EN & BN",
    "state": "public guidance, FAQ search & disclosures",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-140-T03: Recover broken FAQ category/search combination back to full guest catalogue access",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "faq-glossary-search",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/support/supportGuidance.test.tsx directly exercises F-140-T03 (undefined): F-140-T03: Recover broken FAQ category/search combination back to full guest catalogue access"
  },
  {
    "acceptanceId": "F-141-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From public Help locate approved contacts and official resource links, open safe destination.",
    "expectedResult": "Static contact/help information and checked official resource links",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-141-T01: Public Help exposes verified support contacts and official NBR resource links with safe destinations",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-141-T01 (undefined): F-141-T01: Public Help exposes verified support contacts and official NBR resource links with safe destinations"
  },
  {
    "acceptanceId": "F-142-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open current public terms/privacy pages and inspect scope and accessible navigation.",
    "expectedResult": "Privacy, terms, current demonstration system boundaries and legal information pages",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-142-T01: Public privacy, terms, security, and legal boundary pages render complete disclosures and boundary comparison rows",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-142-T01 (undefined): F-142-T01: Public privacy, terms, security, and legal boundary pages render complete disclosures and boundary comparison rows"
  },
  {
    "acceptanceId": "F-142-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload legal page and switch language; maintain readable current content.",
    "expectedResult": "Reload legal page and switch language; maintain readable current content",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-142-T03: Reloading any public legal page and switching language preserves bilingual clauses and boundary disclosures",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-142-T03 (undefined): F-142-T03: Reloading any public legal page and switching language preserves bilingual clauses and boundary disclosures"
  },
  {
    "acceptanceId": "F-158-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Choose available Travel Tax payment channel and method, inspect selected choice on review and receipt.",
    "expectedResult": "Choose available payment channel and method",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-158-T01: Travel Tax selected payment channel and method are preserved on Combined Payment Certificate and PDF lines",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-158-T01 (undefined): F-158-T01: Travel Tax selected payment channel and method are preserved on Combined Payment Certificate and PDF lines"
  },
  {
    "acceptanceId": "F-165-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete Travel Tax journey on mobile and desktop with EN/BN, keyboard, Back and receipt.",
    "expectedResult": "Travel Tax mobile, Bangla and English usability",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-165-T01: Travel Tax Combined Payment Certificate supports Bangla and English usability across viewports",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-165-T01 (undefined): F-165-T01: Travel Tax Combined Payment Certificate supports Bangla and English usability across viewports"
  },
  {
    "acceptanceId": "F-166-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open single signed-in taxpayer profile; compare all 24 existing field keys and sourced values to supplied original certificate; check eye reveal and adjacent copy buttons for TIN/phone/email.",
    "expectedResult": "No extra/omitted/duplicate fields, correct masked last 2–3 digits, legitimate show/copy, top summary and existing approved spacing.",
    "route": "/profile (24-field Taxpayer Profile & Masking)",
    "role": "signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1 & User3 unlinked)",
    "locale": "EN & BN",
    "state": "profile fields, masking & linked registration",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-166-T01: Single signed-in profile covers exact 24 fields with masked last digits, eye reveal, and copy buttons",
    "domain": "Taxpayer Profile (24 Fields & Masking)",
    "matchedBehavior": "profile-24-fields-masking",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/profile/profile.test.tsx directly exercises F-166-T01 (undefined): F-166-T01: Single signed-in profile covers exact 24 fields with masked last digits, eye reveal, and copy buttons"
  },
  {
    "acceptanceId": "F-166-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No fake certificate values or cross-account exposure; no paste icon replacing copy.",
    "expectedResult": "No fake certificate values or cross-account exposure; no paste icon replacing copy.",
    "route": "/profile (24-field Taxpayer Profile & Masking)",
    "role": "signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1 & User3 unlinked)",
    "locale": "EN & BN",
    "state": "profile fields, masking & linked registration",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-166-T02: No fake certificate values, no cross-account exposure when signed out, and no paste icon replacing copy",
    "domain": "Taxpayer Profile (24 Fields & Masking)",
    "matchedBehavior": "profile-24-fields-masking",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/profile/profile.test.tsx directly exercises F-166-T02 (undefined): F-166-T02: No fake certificate values, no cross-account exposure when signed out, and no paste icon replacing copy"
  },
  {
    "acceptanceId": "F-166-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Toggle masks, refresh/relogin and restore owner-specific correctly masked profile.",
    "expectedResult": "Toggle masks, refresh/relogin and restore owner-specific correctly masked profile.",
    "route": "/profile (24-field Taxpayer Profile & Masking)",
    "role": "signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1 & User3 unlinked)",
    "locale": "EN & BN",
    "state": "profile fields, masking & linked registration",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-166-T03: Reloading or switching owner scope restores masked default state cleanly",
    "domain": "Taxpayer Profile (24 Fields & Masking)",
    "matchedBehavior": "profile-24-fields-masking",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/profile/profile.test.tsx directly exercises F-166-T03 (undefined): F-166-T03: Reloading or switching owner scope restores masked default state cleanly"
  },
  {
    "acceptanceId": "F-167-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "In walk-in Other Tax leave payer TIN empty then optionally enter validated 12-digit payer TIN, complete payment and later find it after verified sign-in.",
    "expectedResult": "Optional walk-in payer TIN: search and confirm a match, then link the recorded payment to the payer’s verified account history",
    "route": "/all-taxes (Walk-in Other Tax — optional payer TIN)",
    "role": "guest -> signed-in taxpayer",
    "fixture": "walkin session + optional payer TIN 882349102384",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on verified sign-in",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-optional-payer-tin-claim",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-167-T01 (undefined): US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on ver..."
  },
  {
    "acceptanceId": "F-167-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject invalid payer TIN but never force it, and do not grant account history by typed TIN alone.",
    "expectedResult": "Reject invalid payer TIN but never force it, and do not grant account history by typed TIN alone",
    "route": "/all-taxes (Walk-in Other Tax — invalid optional payer TIN)",
    "role": "guest",
    "fixture": "walkin session + invalid payer TIN rejection",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-optional-payer-tin-negative",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-167-T02 (undefined): US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone"
  },
  {
    "acceptanceId": "F-167-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recover payer TIN lookup failure and continue permitted walk-in; later authenticated claim only.",
    "expectedResult": "Recover payer TIN lookup failure and continue permitted walk-in; later authenticated claim only",
    "route": "/all-taxes (Walk-in Other Tax — payer TIN recovery & claim deferral)",
    "role": "guest -> signed-in taxpayer",
    "fixture": "walkin session + deferred verified claim",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-optional-payer-tin-recovery",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-167-T03 (undefined): US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in"
  },
  {
    "acceptanceId": "F-168-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open logged-in ledger and list recorded payments, receipts, auto certificates and available genuine credit documents; view/print/download permitted items.",
    "expectedResult": "Signed-in taxpayer can view available certificates, ledger, payment history and receipts, including automatically generated Payment Certificates, and view, print or download each permitted document.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-168-T01: Signed-in taxpayer ledger displays recorded history and permits receipt print/download actions",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "event-financial-ledger",
    "browserScenarios": [
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-168-T01 (undefined): F-168-T01: Signed-in taxpayer ledger displays recorded history and permits receipt print/download actions"
  },
  {
    "acceptanceId": "F-168-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Never show unavailable government certificate as existing or leak another account's ledger.",
    "expectedResult": "Never show unavailable government certificate as existing or leak another account's ledger",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-168-T02: Event ledger excludes external fake certificates and isolates accounts strictly by active scope",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "event-financial-ledger",
    "browserScenarios": [
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises F-168-T02 (undefined): F-168-T02: Event ledger excludes external fake certificates and isolates accounts strictly by active scope"
  },
  {
    "acceptanceId": "F-171-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Find payment record under banner by approved challan/token/transaction reference, including result and no-match states.",
    "expectedResult": "Existing approved search placement and one original receipt/certificate retrieval; no duplicate payment.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-171-T01: Find payment record under banner supports challan, token, transactionRef, no-match, and single receipt retrieval",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-171-T01 (undefined): F-171-T01: Find payment record under banner supports challan, token, transactionRef, no-match, and single receipt retrieval"
  },
  {
    "acceptanceId": "F-171-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Restricted or unmatched reference reveals no protected data or invented receipt.",
    "expectedResult": "Restricted or unmatched reference reveals no protected data or invented receipt.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-171-T02: Restricted or unmatched reference lookup reveals no protected taxpayer data and creates no invented certificate",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-171-T02 (undefined): F-171-T02: Restricted or unmatched reference lookup reveals no protected taxpayer data and creates no invented certificate"
  },
  {
    "acceptanceId": "F-171-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Retry after network failure with entered reference retained; home layout unchanged.",
    "expectedResult": "Retry after network failure with entered reference retained; home layout unchanged.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "F-171-T03: Retrying reference lookup after service unavailability preserves the entered reference and keeps Home 2 layout unchanged",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises F-171-T03 (undefined): F-171-T03: Retrying reference lookup after service unavailability preserves the entered reference and keeps Home 2 layout unchanged"
  },
  {
    "acceptanceId": "F-172-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Using permitted existing/isolated completed Return, Other, combined, Travel and Pay Again records, inspect one automatic certificate per parent and PDF View/Print/Download.",
    "expectedResult": "Document is separate from receipt, matches original itemization, one per parent, valid PDF bytes and no fake official validation.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "F-172-T01: Travel, combined Return/Other, and Pay Again certificates maintain 1-per-parent parity, valid PDF header, and accurate itemized sums",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises F-172-T01 (undefined): F-172-T01: Travel, combined Return/Other, and Pay Again certificates maintain 1-per-parent parity, valid PDF header, and accurate itemized sums"
  },
  {
    "acceptanceId": "F-178-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "In guest and signed-in Tax with Return and Other Tax challan flows, enter multiline EN/BN comments longer than 20 characters; review, submit permitted isolated payment and reopen the original challan/document.",
    "expectedResult": "Exact complete text visible, optional blank accepted, no 20-character error or silent truncation.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-178-T01: Optional blank remarks and multiline EN/BN remarks validate without 20-char restriction",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "stage3-preview-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-178-T01 (undefined): F-178-T01: Optional blank remarks and multiline EN/BN remarks validate without 20-char restriction"
  },
  {
    "acceptanceId": "F-178-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter punctuation, Unicode, literal markup and long multiline text; attempt to use comments to override tax head, Dhara, payer, amounts or source status.",
    "expectedResult": "Safe plain-text rendering, no execution/injection, no indirect changes to structured fields; consistent documented technical size validation if any.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-178-T02: Preview and receipt escape literal markup remarks cleanly and preserve exact numeric total",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "stage3-preview-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-178-T02 (undefined): F-178-T02: Preview and receipt escape literal markup remarks cleanly and preserve exact numeric total"
  },
  {
    "acceptanceId": "F-178-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back/Edit/Review, Save Draft/Resume and interrupted retry; create Pay Again from an original payment with remarks and edit only the new copy.",
    "expectedResult": "Remarks recover exactly with owner scope; original paid challan stays immutable and retry does not duplicate payment.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "F-178-T03: Retry idempotency with updated remarks never mutates original paid challan or creates duplicates",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "stage3-preview-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises F-178-T03 (undefined): F-178-T03: Retry idempotency with updated remarks never mutates original paid challan or creates duplicates"
  },
  {
    "acceptanceId": "US-001-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From public home complete one guest Tax with Return for confirmed TIN and AY, view original receipt and certificate, then sign into the verified matching account and find that same payment in history",
    "expectedResult": "After a completed guest Tax with Return payment, show one confirmation, receipt and Payment Certificate. The verified account later opens the exact original transaction and both documents.",
    "route": "/all-taxes (Tax with Return — walk-in & claim flow)",
    "role": "guest -> signed-in taxpayer",
    "fixture": "walkin session + acct_882349102384 (User1)",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-001-T01: Guest Tax with Return completes payment, emits confirmation & Payment Certificate, and opens same payment in verified account history",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-001-T01 (undefined): US-001-T01: Guest Tax with Return completes payment, emits confirmation & Payment Certificate, and opens same payment in verified account history"
  },
  {
    "acceptanceId": "US-001-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt after guest confirmation; reopen by saved reference and later verified sign-in without duplicating the payment",
    "expectedResult": "Interrupt after guest confirmation; reopen by saved reference and later verified sign-in without duplicating the payment",
    "route": "/all-taxes (Tax with Return — interrupted recovery & claim)",
    "role": "guest -> signed-in taxpayer",
    "fixture": "walkin session + acct_882349102384 (User1)",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-001-T03: Interrupted guest Tax with Return reopens by saved reference and verified sign-in without duplicating payment",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-recovery",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-001-T03 (undefined): US-001-T03: Interrupted guest Tax with Return reopens by saved reference and verified sign-in without duplicating payment"
  },
  {
    "acceptanceId": "US-002-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete guest Other Tax with at least two eligible heads and different AYs, review line totals, submit once and retrieve one combined receipt/certificate and full history",
    "expectedResult": "All eligible heads, years and beneficiaries are saved under one parent payment and shown on one combined receipt and Payment Certificate. Linked payer history reproduces every line.",
    "route": "/all-taxes (Other Tax — combined allocations)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE + acct_882349102384",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-002-T01: Guest Other Tax submits multiple eligible heads and AYs as one parent with combined certificate and payer history lines",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-002-T01 (undefined): US-002-T01: Guest Other Tax submits multiple eligible heads and AYs as one parent with combined certificate and payer history lines"
  },
  {
    "acceptanceId": "US-002-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Try duplicate beneficiary/head/AY line and Return head inside mixed batch; reject without losing valid lines",
    "expectedResult": "Try duplicate beneficiary/head/AY line and Return head inside mixed batch; reject without losing valid lines",
    "route": "/all-taxes (Other Tax — duplicate & return rejection)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE + acct_882349102384",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-002-T02: Mixed Other Tax batch rejects duplicate beneficiary/head/AY line and Return head without losing valid lines",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-duplicate-and-return-rejection",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-002-T02 (undefined): US-002-T02: Mixed Other Tax batch rejects duplicate beneficiary/head/AY line and Return head without losing valid lines"
  },
  {
    "acceptanceId": "US-002-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Retry the same submitted request after network loss; maintain one parent and all valid lines",
    "expectedResult": "Retry the same submitted request after network loss; maintain one parent and all valid lines",
    "route": "/all-taxes (Other Tax — idempotent retry & back-edit)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE + acct_882349102384",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-002-T03: Network-interrupted Other Tax submission retries safely with same idempotencyKey maintaining one parent and all valid lines",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-idempotent-retry",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-002-T03 (undefined): US-002-T03: Network-interrupted Other Tax submission retries safely with same idempotencyKey maintaining one parent and all valid lines"
  },
  {
    "acceptanceId": "US-003-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Pay for recipient B using B's verified TIN, optionally supply payer A TIN, then separately inspect A's payer history and B's own received share and notification",
    "expectedResult": "Payer A gets the receipt and Payment Certificate and later sees the verified payment history; recipient B sees only their eligible allocation and receives its in-app notification.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-003-T01: Third-party payment emits one Combined Payment Certificate for payer A while isolating recipient B share and notification",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-003-T01 (undefined): US-003-T01: Third-party payment emits one Combined Payment Certificate for payer A while isolating recipient B share and notification"
  },
  {
    "acceptanceId": "US-003-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign in as unrelated C and try to open B's recipient allocation or A's private saved list; deny access",
    "expectedResult": "Sign in as unrelated C and try to open B's recipient allocation or A's private saved list; deny access",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-003-T02: Unrelated account C is denied access to recipient B received allocation and payer A private saved beneficiary lists",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-003-T02 (undefined): US-003-T02: Unrelated account C is denied access to recipient B received allocation and payer A private saved beneficiary lists"
  },
  {
    "acceptanceId": "US-003-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reconnect B after notification delay; deliver once and retain read status",
    "expectedResult": "Reconnect B after notification delay; deliver once and retain read status",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-003-T03: Reconnecting recipient B after notification delay delivers the recipient notice once and retains read status across reloads",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-003-T03 (undefined): US-003-T03: Reconnecting recipient B after notification delay delivers the recipient notice once and retains read status across reloads"
  },
  {
    "acceptanceId": "US-004-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "For non-production first login only, submit the documented demonstration OTP, show welcome before queued unseen notices, acknowledge each in sequence and inspect Notifications list",
    "expectedResult": "A person may already have a TIN and receive payments without any Sohojkor account visit. On their first demo sign-in, the existing login flow presents the demo OTP step; entering 111111 completes demo sign-in and opens the account. Show the successful-login message first, then present each previously unseen received-payment notice sequentially, saving all notices in the in-app list. eReturn credentials/API linking are later scope and are not built now.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-004-T01: Non-production first login with demo OTP 111111 shows welcome before queued unseen notices and saves all notices in Notifications list",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "otp-returnto-guard",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-004-T01 (undefined): US-004-T01: Non-production first login with demo OTP 111111 shows welcome before queued unseen notices and saves all notices in Notifications list"
  },
  {
    "acceptanceId": "US-004-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject incorrect OTP; never let demonstration OTP authenticate a production account or reveal another account's notices",
    "expectedResult": "Reject incorrect OTP; never let demonstration OTP authenticate a production account or reveal another account's notices",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-004-T02: Incorrect OTP or preview-mode demo OTP is rejected and never reveals another account notices",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "otp-returnto-guard",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-004-T02 (undefined): US-004-T02: Incorrect OTP or preview-mode demo OTP is rejected and never reveals another account notices"
  },
  {
    "acceptanceId": "US-004-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt between acknowledgement and next queued popup; reopen demonstration account and resume only unread items",
    "expectedResult": "Interrupt between acknowledgement and next queued popup; reopen demonstration account and resume only unread items",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-004-T03: Interrupting between acknowledgement and next queued popup resumes only remaining unread notices on reopen",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-004-T03 (undefined): US-004-T03: Interrupting between acknowledgement and next queued popup resumes only remaining unread notices on reopen"
  },
  {
    "acceptanceId": "US-005-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction",
    "expectedResult": "Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction",
    "route": "/all-taxes (Tax with Return — exclusive rules recovery)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE (head 125) + acct_882349102384",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-005-T03: Go back from invalid combination, remove prohibited selections, and resubmit one valid exclusive Tax with Return transaction",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "exclusive-tax-with-return-recovery",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-005-T03 (undefined): US-005-T03: Go back from invalid combination, remove prohibited selections, and resubmit one valid exclusive Tax with Return transaction"
  },
  {
    "acceptanceId": "US-006-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Use existing Other Tax composer with multiple beneficiaries, multiple eligible heads per beneficiary and several AYs, verify grand sum and submit one combined parent",
    "expectedResult": "One beneficiary can have many permitted heads and years, and a payment can contain several beneficiaries. Each head/year/recipient line remains separately identifiable while all allowed lines share one parent payment and combined receipt.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-006-T01: Multi-beneficiary multi-head multi-AY Other Tax batch produces one Combined Payment Certificate with itemized lines",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-006-T01 (undefined): US-006-T01: Multi-beneficiary multi-head multi-AY Other Tax batch produces one Combined Payment Certificate with itemized lines"
  },
  {
    "acceptanceId": "US-006-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject invalid or repeated recipient/head/AY rows; do not forbid otherwise eligible combinations",
    "expectedResult": "Reject invalid or repeated recipient/head/AY rows; do not forbid otherwise eligible combinations",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-006-T02: Combined payment validation rejects duplicate recipient+head+AY rows while permitting distinct eligible combinations",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-006-T02 (undefined): US-006-T02: Combined payment validation rejects duplicate recipient+head+AY rows while permitting distinct eligible combinations"
  },
  {
    "acceptanceId": "US-006-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Edit an allocation after Back, then retry network-interrupted submit with same idempotency key",
    "expectedResult": "Edit an allocation after Back, then retry network-interrupted submit with same idempotency key",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-006-T03: Editing an allocation after Back and retrying interrupted submit with same idempotency key commits exactly once",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-006-T03 (undefined): US-006-T03: Editing an allocation after Back and retrying interrupted submit with same idempotency key commits exactly once"
  },
  {
    "acceptanceId": "US-007-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From one completed payment row select Pay Again, clone entire prior batch into existing editable form, change/add/remove rows, supply required noncurrent AY and create a new transaction",
    "expectedResult": "Pay Again starts from the full editable original payment. A new completed transaction has a new receipt and Payment Certificate and does not change the original payment.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-007-T01: Pay Again clones original batch into a new parent payment with a distinct Combined Payment Certificate while keeping original immutable",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-007-T01 (undefined): US-007-T01: Pay Again clones original batch into a new parent payment with a distinct Combined Payment Certificate while keeping original immutable"
  },
  {
    "acceptanceId": "US-007-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Require explicit noncurrent AY and reject stale owner/original reference; never overwrite past paid record",
    "expectedResult": "Require explicit noncurrent AY and reject stale owner/original reference; never overwrite past paid record",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-007-T02: Pay Again requires explicit confirmation of noncurrent AY, rejects foreign owner scope, and never overwrites past paid record",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-007-T02 (undefined): US-007-T02: Pay Again requires explicit confirmation of noncurrent AY, rejects foreign owner scope, and never overwrites past paid record"
  },
  {
    "acceptanceId": "US-007-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Close and reopen editable repeat before submitting; preserve changed values and immutable original",
    "expectedResult": "Close and reopen editable repeat before submitting; preserve changed values and immutable original",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-007-T03: Closing and reopening editable Pay Again repeat via draft preserves changed values and keeps original transaction immutable",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-007-T03 (undefined): US-007-T03: Closing and reopening editable Pay Again repeat via draft preserves changed values and keeps original transaction immutable"
  },
  {
    "acceptanceId": "US-009-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete authorized ordinary payment and inspect confirmation, original receipt, certificate View, Print and true PDF Download",
    "expectedResult": "Every completed payment shows confirmation, original reference, receipt and Payment Certificate with View, Print and Download actions; replays must not duplicate the transaction.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-009-T01: Completed authorized payment produces confirmation reference, receipt, and Payment Certificate with View, Print and Download without duplicates on replay",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-009-T01 (undefined): US-009-T01: Completed authorized payment produces confirmation reference, receipt, and Payment Certificate with View, Print and Download without duplicates o..."
  },
  {
    "acceptanceId": "US-009-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt duplicate confirmation/replay; ensure no second payment, receipt or certificate is created",
    "expectedResult": "Attempt duplicate confirmation/replay; ensure no second payment, receipt or certificate is created",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-009-T02: Duplicate confirmation or replay returns the exact single payment and Combined Payment Certificate without creating a second certificate",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-009-T02 (undefined): US-009-T02: Duplicate confirmation or replay returns the exact single payment and Combined Payment Certificate without creating a second certificate"
  },
  {
    "acceptanceId": "US-009-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload confirmation or search original reference after interruption and retrieve same documents",
    "expectedResult": "Reload confirmation or search original reference after interruption and retrieve same documents",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-009-T03: Reloading confirmation or searching original reference after interruption retrieves the same Travel Tax transaction and certificate",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-009-T03 (undefined): US-009-T03: Reloading confirmation or searching original reference after interruption retrieves the same Travel Tax transaction and certificate"
  },
  {
    "acceptanceId": "US-010-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Create named owned beneficiary list, use Add Beneficiary, confirm TIN, choose mandatory category/tag, save and find record after new browser sign-in",
    "expectedResult": "Create or rename lists; add a person through the existing single-entry form, search/check TIN, select Clients, Friends & Family or Other and supply a mandatory allowed final tag. Saved entries belong only to this account and persist across browsers.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-010-T01: Creating named list and adding beneficiary with TIN, mandatory relationship, and search match succeeds",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-010-T01 (undefined): US-010-T01: Creating named list and adding beneficiary with TIN, mandatory relationship, and search match succeeds"
  },
  {
    "acceptanceId": "US-010-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Omit mandatory tag or enter Others free text over 80 chars; show error and no new contact",
    "expectedResult": "Omit mandatory tag or enter Others free text over 80 chars; show error and no new contact",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-010-T02: Omitting mandatory tag or entering 81-char Others note fails validation cleanly",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-010-T02 (undefined): US-010-T02: Omitting mandatory tag or entering 81-char Others note fails validation cleanly"
  },
  {
    "acceptanceId": "US-010-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt before save, resume valid fields; after save reload another session without changing owner",
    "expectedResult": "Interrupt before save, resume valid fields; after save reload another session without changing owner",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-010-T03: Resuming valid beneficiary fields persists record while keeping historical transactions untouched",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-010-T03 (undefined): US-010-T03: Resuming valid beneficiary fields persists record while keeping historical transactions untouched"
  },
  {
    "acceptanceId": "US-011-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open saved beneficiary profile from history and inspect dated payments made by this payer for exact recipient, filtered lines and linked original receipts",
    "expectedResult": "Each beneficiary profile displays THIS payer’s own dated payments for that TIN, their beneficiary-specific allocations, receipts and permitted certificates; no other payer’s private beneficiary list leaks.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-011-T01: Beneficiary profile displays this payer own dated payments for that TIN with reference and amounts",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-011-T01 (undefined): US-011-T01: Beneficiary profile displays this payer own dated payments for that TIN with reference and amounts"
  },
  {
    "acceptanceId": "US-011-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign in as another payer for same TIN; never expose first payer's private beneficiary history",
    "expectedResult": "Sign in as another payer for same TIN; never expose first payer's private beneficiary history",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-011-T02: Another payer inspecting same beneficiary TIN never sees first payer private timeline rows",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-011-T02 (undefined): US-011-T02: Another payer inspecting same beneficiary TIN never sees first payer private timeline rows"
  },
  {
    "acceptanceId": "US-011-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh beneficiary timeline after changing filters, reopen selected payment and return to same context",
    "expectedResult": "Refresh beneficiary timeline after changing filters, reopen selected payment and return to same context",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-011-T03: Refreshing beneficiary timeline after filter selection retains exact sorted payment sequence",
    "domain": "Beneficiary Timeline & Scoped Certificates",
    "matchedBehavior": "beneficiary-timeline-allocations",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-011-T03 (undefined): US-011-T03: Refreshing beneficiary timeline after filter selection retains exact sorted payment sequence"
  },
  {
    "acceptanceId": "US-012-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign into recipient account and open Received Payments, filter by date/head and inspect each permitted incoming allocation and receipt share",
    "expectedResult": "After verified sign-in, the taxpayer sees received-payment entries, including date, payer information where permitted, head, year, amount, reference and receipt access for their own share.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-012-T01: Signed-in Received Payments filters own incoming allocation by date and head with receipt access",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "received-payments-tab",
    "browserScenarios": [
      "B06-history-receipts",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-012-T01 (undefined): US-012-T01: Signed-in Received Payments filters own incoming allocation by date and head with receipt access"
  },
  {
    "acceptanceId": "US-012-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt to expose other recipients' allocations or private payer lists from shared parent; deny",
    "expectedResult": "Attempt to expose other recipients' allocations or private payer lists from shared parent; deny",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-012-T02: Received Payments denies private sibling allocations and unpermitted payer lists",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "received-payments-tab",
    "browserScenarios": [
      "B06-history-receipts",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-012-T02 (undefined): US-012-T02: Received Payments denies private sibling allocations and unpermitted payer lists"
  },
  {
    "acceptanceId": "US-012-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign out and back in or reload after notice delay; same received entries remain, no duplicate",
    "expectedResult": "Sign out and back in or reload after notice delay; same received entries remain, no duplicate",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-012-T03: Repeating Received Payments collection across reloads yields identical deduplicated entries",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "received-payments-tab",
    "browserScenarios": [
      "B06-history-receipts",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-012-T03 (undefined): US-012-T03: Repeating Received Payments collection across reloads yields identical deduplicated entries"
  },
  {
    "acceptanceId": "US-013-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Start Pay Tax for another person, choose saved entry from own list; Return allows one choice and non-Return permits multiple, then reach current payment form",
    "expectedResult": "The payment journey shows the saved people/lists and a single-select option for Tax with Return. Other Tax may allow multi-select. Search, choose and confirm the target before opening the relevant payment form.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-013-T01: AllTaxOwnAndSavedTaxpayers shows owned list filter, saved beneficiaries, and single-Return vs multi-Other selection",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-013-T01 (undefined): US-013-T01: AllTaxOwnAndSavedTaxpayers shows owned list filter, saved beneficiaries, and single-Return vs multi-Other selection"
  },
  {
    "acceptanceId": "US-013-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt cross-account beneficiary selection and multiple Return recipients; reject safely",
    "expectedResult": "Attempt cross-account beneficiary selection and multiple Return recipients; reject safely",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-013-T02: Attempting multiple Tax with Return recipients for same taxpayer is rejected cleanly",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-013-T02 (undefined): US-013-T02: Attempting multiple Tax with Return recipients for same taxpayer is rejected cleanly"
  },
  {
    "acceptanceId": "US-013-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return to beneficiary selection from form, preserving eligible selected recipients and role",
    "expectedResult": "Return to beneficiary selection from form, preserving eligible selected recipients and role",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-013-T03: Returning to beneficiary selector preserves chosen eligible taxpayers and roles",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-013-T03 (undefined): US-013-T03: Returning to beneficiary selector preserves chosen eligible taxpayers and roles"
  },
  {
    "acceptanceId": "US-014-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Begin Other Tax, select saved beneficiary, add confirmed new TIN through lookup, allocate different heads/AYs to each and complete one batch",
    "expectedResult": "Select one or more saved beneficiaries, search a new TIN not in the saved list, confirm the matching taxpayer, and allocate allowed heads/years to each person.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-014-T01: Combined batch supports mixing saved beneficiary and confirmed one-time TIN lookup without auto-saving contact",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-014-T01 (undefined): US-014-T01: Combined batch supports mixing saved beneficiary and confirmed one-time TIN lookup without auto-saving contact"
  },
  {
    "acceptanceId": "US-014-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject duplicated recipient/line and mismatched new TIN; do not auto-save one-time contact",
    "expectedResult": "Reject duplicated recipient/line and mismatched new TIN; do not auto-save one-time contact",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-014-T02: Combined batch rejects duplicated recipient head+AY line and malformed lookup TIN without mutating saved list",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-014-T02 (undefined): US-014-T02: Combined batch rejects duplicated recipient head+AY line and malformed lookup TIN without mutating saved list"
  },
  {
    "acceptanceId": "US-014-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Cancel/new TIN lookup and retry without losing existing saved-recipient lines",
    "expectedResult": "Cancel/new TIN lookup and retry without losing existing saved-recipient lines",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-014-T03: Cancelling one-time lookup retains existing saved-beneficiary lines intact",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-014-T03 (undefined): US-014-T03: Cancelling one-time lookup retains existing saved-beneficiary lines intact"
  },
  {
    "acceptanceId": "US-015-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Type known saved TIN in payment lookup and observe saved match first; type absent valid TIN, use explicit fallback, confirm name/TIN and continue",
    "expectedResult": "When entering a TIN, show a matching saved beneficiary and name if present. If absent, offer existing TIN lookup, show a successful matched taxpayer for confirmation, and allow continuing. Demonstration suggestions are reference data, not automatic identity verification.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-015-T01: Saved TIN returns saved beneficiary first while absent valid TIN invokes fallback lookup",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-015-T01 (undefined): US-015-T01: Saved TIN returns saved beneficiary first while absent valid TIN invokes fallback lookup"
  },
  {
    "acceptanceId": "US-015-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject malformed or unmatched TIN without implying a sample suggestion is verified identity",
    "expectedResult": "Reject malformed or unmatched TIN without implying a sample suggestion is verified identity",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-015-T02: Malformed or unmatched TIN fails closed and never treats sample suggestion as verified identity",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-015-T02 (undefined): US-015-T02: Malformed or unmatched TIN fails closed and never treats sample suggestion as verified identity"
  },
  {
    "acceptanceId": "US-015-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recover failed fallback lookup and confirm correct same TIN before continuing",
    "expectedResult": "Recover failed fallback lookup and confirm correct same TIN before continuing",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-015-T03: Recovering failed fallback lookup confirms same TIN cleanly",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-015-T03 (undefined): US-015-T03: Recovering failed fallback lookup confirms same TIN cleanly"
  },
  {
    "acceptanceId": "US-016-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Pay another taxpayer once through fresh TIN lookup without saving, then separately exercise the saved-beneficiary selection flow and verify both reach same payment review",
    "expectedResult": "Choose saved-beneficiary flow or one-time lookup. Both complete the same payment/receipt journey; saving a contact is not mandatory.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-016-T01: One-time payee completes payment allocation cleanly without persisting into saved beneficiaries list",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-016-T01 (undefined): US-016-T01: One-time payee completes payment allocation cleanly without persisting into saved beneficiaries list"
  },
  {
    "acceptanceId": "US-016-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not require saving a new contact to complete a permitted one-time payment; reject invalid lookup",
    "expectedResult": "Do not require saving a new contact to complete a permitted one-time payment; reject invalid lookup",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-016-T02: One-time payment does not require saving contact and rejects invalid TIN format",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-016-T02 (undefined): US-016-T02: One-time payment does not require saving contact and rejects invalid TIN format"
  },
  {
    "acceptanceId": "US-016-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back from payment form to recipient choice and re-enter one-time TIN without losing completed original payment",
    "expectedResult": "Back from payment form to recipient choice and re-enter one-time TIN without losing completed original payment",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-016-T03: Going back to recipient step retains confirmed one-time payee TIN cleanly",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-016-T03 (undefined): US-016-T03: Going back to recipient step retains confirmed one-time payee TIN cleanly"
  },
  {
    "acceptanceId": "US-017-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From an existing authorized one-time payment row choose Save Beneficiary, assign list and mandatory final tag, save and open new profile",
    "expectedResult": "From a permitted payment detail or received list, choose Save Beneficiary, select the mandatory tag and list, and save. Existing payment history remains untouched.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-017-T01: Extracting eligible one-time transaction payee assigns saved status correctly and validates tag assignment",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-017-T01 (undefined): US-017-T01: Extracting eligible one-time transaction payee assigns saved status correctly and validates tag assignment"
  },
  {
    "acceptanceId": "US-017-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject save without tag or attempted save to someone else's list",
    "expectedResult": "Reject save without tag or attempted save to someone else's list",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-017-T02: Rejects saving transaction payee without tag or into invalid duplicate entry",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-017-T02 (undefined): US-017-T02: Rejects saving transaction payee without tag or into invalid duplicate entry"
  },
  {
    "acceptanceId": "US-017-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After save, refresh or change browser; saved beneficiary remains while historical payment unchanged",
    "expectedResult": "After save, refresh or change browser; saved beneficiary remains while historical payment unchanged",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-017-T03: Saving newly added payee keeps original payment transaction immutable",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-017-T03 (undefined): US-017-T03: Saving newly added payee keeps original payment transaction immutable"
  },
  {
    "acceptanceId": "US-019-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign in and compare dashboard Completed Payments, Saved Drafts, Correction Requests and recent linked activity to existing owned records",
    "expectedResult": "Use existing recorded completed payments, saved drafts, correction cases and available confirmed external information. Hide the external-data row when the source is missing or has no verified data.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-019-T01 (undefined): US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates fa..."
  },
  {
    "acceptanceId": "US-019-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "With unavailable external integration, hide its entire conditional row; do not invent zero payment/liable balance",
    "expectedResult": "With unavailable external integration, hide its entire conditional row; do not invent zero payment/liable balance",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-019-T02 (undefined): US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates fa..."
  },
  {
    "acceptanceId": "US-019-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload after partial/failed external fetch and recover correct layout and existing account cards",
    "expectedResult": "Reload after partial/failed external fetch and recover correct layout and existing account cards",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-019-T03 (undefined): US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates fa..."
  },
  {
    "acceptanceId": "US-020-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open Payments & Activity, filter chronological self/other/received payments, corrections, reports and verified events, then open an item",
    "expectedResult": "The activity view combines self payments, other-recipient payments made by me, incoming payments by others, correction requests, unwanted-payment reports, notifications and available linked account/external changes.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-020-T01: Unified activity combines self, other, received, correction, and account events in dated order",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-020-T01 (undefined): US-020-T01: Unified activity combines self, other, received, correction, and account events in dated order"
  },
  {
    "acceptanceId": "US-020-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Try an event belonging to a different account; exclude it and avoid duplicate event entries",
    "expectedResult": "Try an event belonging to a different account; exclude it and avoid duplicate event entries",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-020-T02: Account events belonging to a different account scope are excluded and never duplicated in the active account timeline",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-020-T02 (undefined): US-020-T02: Account events belonging to a different account scope are excluded and never duplicated in the active account timeline"
  },
  {
    "acceptanceId": "US-020-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload timeline after delayed sync, keeping stable event order and filters",
    "expectedResult": "Reload timeline after delayed sync, keeping stable event order and filters",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-020-T03: Reloading unified activity timeline preserves descending chronological sort and active filter results",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-020-T03 (undefined): US-020-T03: Reloading unified activity timeline preserves descending chronological sort and active filter results"
  },
  {
    "acceptanceId": "US-029-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Stale asset URL or unauthorized session cannot change published logo",
    "expectedResult": "Stale asset URL or unauthorized session cannot change published logo",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-029-T02: Reject stale path traversal and malformed CMS payload from altering published brand logo",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-029-T02 (undefined): US-029-T02: Reject stale path traversal and malformed CMS payload from altering published brand logo"
  },
  {
    "acceptanceId": "US-029-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Invalidate allowed cache/reload public site and see latest published revision once",
    "expectedResult": "Invalidate allowed cache/reload public site and see latest published revision once",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-029-T03: Reload after cache invalidation resolves latest published brand logo revision cleanly",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-029-T03 (undefined): US-029-T03: Reload after cache invalidation resolves latest published brand logo revision cleanly"
  },
  {
    "acceptanceId": "US-036-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload after cached asset invalidation and verify same published revision",
    "expectedResult": "Reload after cached asset invalidation and verify same published revision",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-036-T03: Reload after cached banner asset invalidation retains published revision consistently",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-036-T03 (undefined): US-036-T03: Reload after cached banner asset invalidation retains published revision consistently"
  },
  {
    "acceptanceId": "US-039-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From each of the two banner buttons open existing Pay Tax and separate Travel Tax for guest and signed-in contexts, then Back",
    "expectedResult": "Exactly two approved service journeys are offered; both open the current existing flow for guests and signed-in users, with correct back navigation. No third payment wizard.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-039-T01: Banner two approved buttons open Pay Tax and Travel Tax / Other Tax chooser with valid Back navigation",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-039-T01 (undefined): US-039-T01: Banner two approved buttons open Pay Tax and Travel Tax / Other Tax chooser with valid Back navigation"
  },
  {
    "acceptanceId": "US-039-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No third wizard or wrong destination; neither button may open the other's form",
    "expectedResult": "No third wizard or wrong destination; neither button may open the other's form",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-039-T02: Pay Income Tax and Other Taxes buttons route strictly to their distinct destinations without opening a third wizard",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-039-T02 (undefined): US-039-T02: Pay Income Tax and Other Taxes buttons route strictly to their distinct destinations without opening a third wizard"
  },
  {
    "acceptanceId": "US-039-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back from either journey returns to landing without resetting unrelated state",
    "expectedResult": "Back from either journey returns to landing without resetting unrelated state",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-039-T03: Returning Back from Travel Tax or Pay Tax journey preserves landing state without resetting unrelated session data",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-039-T03 (undefined): US-039-T03: Returning Back from Travel Tax or Pay Tax journey preserves landing state without resetting unrelated session data"
  },
  {
    "acceptanceId": "US-040-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Observe full banner cycle: images dissolve; left heading/description/two buttons remain stationary",
    "expectedResult": "Only the slide image/background and approved slide-specific colours change during the dissolve; the left text and button do not slide or change position.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-040-T01: Banner rotation changes only slide image and slide-specific theme tokens while left heading, description, and two buttons remain stationary",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-040-T01 (undefined): US-040-T01: Banner rotation changes only slide image and slide-specific theme tokens while left heading, description, and two buttons remain stationary"
  },
  {
    "acceptanceId": "US-040-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Disable/reduce motion and ensure no horizontal slide or moving left copy",
    "expectedResult": "Disable/reduce motion and ensure no horizontal slide or moving left copy",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-040-T02: Reduced-motion banner mode keeps left hero copy and dual CTA buttons stationary without horizontal slide transform",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-040-T02 (undefined): US-040-T02: Reduced-motion banner mode keeps left hero copy and dual CTA buttons stationary without horizontal slide transform"
  },
  {
    "acceptanceId": "US-040-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload during transition and verify image visibility and button access remain safe",
    "expectedResult": "Reload during transition and verify image visibility and button access remain safe",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-040-T03: Reload during banner carousel transition preserves valid slide index and action buttons",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-040-T03 (undefined): US-040-T03: Reload during banner carousel transition preserves valid slide index and action buttons"
  },
  {
    "acceptanceId": "US-042-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Change site language EN→BN→EN while navigating forms, errors, receipts and notifications",
    "expectedResult": "Navigation, forms, validation, receipts and key notifications display consistent selected language.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-042-T01: Switching site language EN->BN->EN updates notification cards and filters consistently",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-042-T01 (undefined): US-042-T01: Switching site language EN->BN->EN updates notification cards and filters consistently"
  },
  {
    "acceptanceId": "US-042-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No mixed locale error, lost form value, clipped BN text or missing action",
    "expectedResult": "No mixed locale error, lost form value, clipped BN text or missing action",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-042-T02: Switching language between EN and BN in All Tax form preserves entered row amounts and renders clean localized copy",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-042-T02 (undefined): US-042-T02: Switching language between EN and BN in All Tax form preserves entered row amounts and renders clean localized copy"
  },
  {
    "acceptanceId": "US-042-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload while BN selected and resume same authorized form/navigation",
    "expectedResult": "Reload while BN selected and resume same authorized form/navigation",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-042-T03: Reloading while BN is selected resumes the same authorized All Tax draft state and taxpayer rows",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-042-T03 (undefined): US-042-T03: Reloading while BN is selected resumes the same authorized All Tax draft state and taxpayer rows"
  },
  {
    "acceptanceId": "US-043-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Save signed-in language selection, sign out and back into same account, then inspect selected language",
    "expectedResult": "Preference persists per account and does not leak across other users.",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-043-T01: Signed-in language preference persists per account scope across sign-out and sign-in",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-043-T01 (undefined): US-043-T01: Signed-in language preference persists per account scope across sign-out and sign-in"
  },
  {
    "acceptanceId": "US-043-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Second account must not inherit first account's private preference",
    "expectedResult": "Second account must not inherit first account's private preference",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-043-T02: Second account never inherits first account language preference key or scope",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-043-T02 (undefined): US-043-T02: Second account never inherits first account language preference key or scope"
  },
  {
    "acceptanceId": "US-043-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh and sign in again; restore same selected language",
    "expectedResult": "Refresh and sign in again; restore same selected language",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-043-T03: Refreshing and signing back into the same account restores its saved language selection",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-043-T03 (undefined): US-043-T03: Refreshing and signing back into the same account restores its saved language selection"
  },
  {
    "acceptanceId": "US-044-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Fill partial existing payment form, Save Draft, inspect draft list and resume exact values without submission",
    "expectedResult": "Every eligible draft saves accurately with user/session scope; draft is never posted as a payment.",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-044-T01: Saving a partial payment form stores a scoped draft without posting a payment transaction",
    "domain": "Saved Drafts & Dirty-Close Recovery",
    "matchedBehavior": "draft-lifecycle-conflict",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-044-T01 (undefined): US-044-T01: Saving a partial payment form stores a scoped draft without posting a payment transaction"
  },
  {
    "acceptanceId": "US-044-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt to count unfinished draft as paid transaction or expose another account's draft; deny",
    "expectedResult": "Attempt to count unfinished draft as paid transaction or expose another account's draft; deny",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-044-T02: Unfinished drafts are never counted as paid transactions and are isolated from other account scopes",
    "domain": "Saved Drafts & Dirty-Close Recovery",
    "matchedBehavior": "draft-lifecycle-conflict",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-044-T02 (undefined): US-044-T02: Unfinished drafts are never counted as paid transactions and are isolated from other account scopes"
  },
  {
    "acceptanceId": "US-044-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Close and reopen current session or sign in again as applicable, then resume saved draft",
    "expectedResult": "Close and reopen current session or sign in again as applicable, then resume saved draft",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-044-T03: Reopening session or signing back into owning account resumes saved draft with exact stage and items",
    "domain": "Saved Drafts & Dirty-Close Recovery",
    "matchedBehavior": "draft-lifecycle-conflict",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-044-T03 (undefined): US-044-T03: Reopening session or signing back into owning account resumes saved draft with exact stage and items"
  },
  {
    "acceptanceId": "US-045-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Select saved draft, Resume all original fields; separately Discard selected draft with confirmation",
    "expectedResult": "Resume restores all valid information; discard clears only selected draft after confirmation.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-045-T01: Selecting a saved draft resumes all original fields while discarding a selected draft removes only that draft",
    "domain": "Saved Drafts & Dirty-Close Recovery",
    "matchedBehavior": "dirty-close-guard",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-045-T01 (undefined): US-045-T01: Selecting a saved draft resumes all original fields while discarding a selected draft removes only that draft"
  },
  {
    "acceptanceId": "US-045-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Cancel discard, preserve draft; ensure discarded draft cannot silently erase another saved draft",
    "expectedResult": "Cancel discard, preserve draft; ensure discarded draft cannot silently erase another saved draft",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-045-T02: Cancelling draft discard preserves the draft and discarding one draft never erases another saved draft",
    "domain": "Saved Drafts & Dirty-Close Recovery",
    "matchedBehavior": "dirty-close-guard",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-045-T02 (undefined): US-045-T02: Cancelling draft discard preserves the draft and discarding one draft never erases another saved draft"
  },
  {
    "acceptanceId": "US-045-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt resume, reload and reopen same version or show version conflict safely",
    "expectedResult": "Interrupt resume, reload and reopen same version or show version conflict safely",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-045-T03: Interrupting draft resume and saving with stale revision surfaces version conflict safely without data corruption",
    "domain": "Saved Drafts & Dirty-Close Recovery",
    "matchedBehavior": "draft-lifecycle-conflict",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-045-T03 (undefined): US-045-T03: Interrupting draft resume and saving with stale revision surfaces version conflict safely without data corruption"
  },
  {
    "acceptanceId": "US-046-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "With unsaved changes in draft-eligible form use close icon, overlay and browser Back; choose Save/Discard/Cancel",
    "expectedResult": "Close icon, overlay and browser back respect non-discard policy; avoid silent information loss.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-046-T01: Unsaved changes in draft-eligible payment modal trigger non-discard confirmation offering Save, Discard, or Cancel",
    "domain": "Saved Drafts & Dirty-Close Recovery",
    "matchedBehavior": "dirty-close-guard",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-046-T01 (undefined): US-046-T01: Unsaved changes in draft-eligible payment modal trigger non-discard confirmation offering Save, Discard, or Cancel"
  },
  {
    "acceptanceId": "US-046-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Closing modal without choice must not silently discard entered valid fields",
    "expectedResult": "Closing modal without choice must not silently discard entered valid fields",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-046-T02: Closing progressive payment modal with unsaved changes never silently discards entered valid fields",
    "domain": "Saved Drafts & Dirty-Close Recovery",
    "matchedBehavior": "dirty-close-guard",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-046-T02 (undefined): US-046-T02: Closing progressive payment modal with unsaved changes never silently discards entered valid fields"
  },
  {
    "acceptanceId": "US-046-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Choose Cancel and return to form with all fields, or Save and resume from draft",
    "expectedResult": "Choose Cancel and return to form with all fields, or Save and resume from draft",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-046-T03: Choosing Cancel returns to form with all fields intact and choosing Save stores resumable draft",
    "domain": "Saved Drafts & Dirty-Close Recovery",
    "matchedBehavior": "dirty-close-guard",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-046-T03 (undefined): US-046-T03: Choosing Cancel returns to form with all fields intact and choosing Save stores resumable draft"
  },
  {
    "acceptanceId": "US-047-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Search owned history by reference, date, head, AY, tag and beneficiary; open chosen payment and beneficiary profile",
    "expectedResult": "Search/filter by permitted reference, date, head, year, tag and TIN. The payment row opens details or the correct beneficiary profile; only this account’s records appear.",
    "route": "/history & /travel-tax (AppDatePicker & Range)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ISO date range & travel date fixtures",
    "locale": "EN & BN",
    "state": "date validation, inclusive bounds & localization",
    "testFile": "src/design-system/dates/dates.test.tsx",
    "assertionKey": "US-047-T01: Search owned history by reference, date, head, AY, tag and beneficiary; open chosen payment and beneficiary profile",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-date-filter",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/design-system/dates/dates.test.tsx directly exercises US-047-T01 (undefined): US-047-T01: Search owned history by reference, date, head, AY, tag and beneficiary; open chosen payment and beneficiary profile"
  },
  {
    "acceptanceId": "US-047-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Search other account's reference/TIN; must not reveal private rows or contact list",
    "expectedResult": "Search other account's reference/TIN; must not reveal private rows or contact list",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-047-T02: Searching other account reference or TIN in scoped history returns no cross-account rows",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-047-T02 (undefined): US-047-T02: Searching other account reference or TIN in scoped history returns no cross-account rows"
  },
  {
    "acceptanceId": "US-047-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh filtered history and return from detail without losing filters",
    "expectedResult": "Refresh filtered history and return from detail without losing filters",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-047-T03: Filtered history preserves state across detail inspection and restores all rows cleanly",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-047-T03 (undefined): US-047-T03: Filtered history preserves state across detail inspection and restores all rows cleanly"
  },
  {
    "acceptanceId": "US-048-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Filter owned payment history and export; compare exported row count, amounts and columns to current result",
    "expectedResult": "CSV/file output reflects permitted filtered rows and does not leak sensitive data.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-048-T01: Filtered history CSV export matches filtered row count, column headers, and amounts",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-csv-export",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-048-T01 (undefined): US-048-T01: Filtered history CSV export matches filtered row count, column headers, and amounts"
  },
  {
    "acceptanceId": "US-048-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt export of unfiltered or other-account rows; refuse data leakage",
    "expectedResult": "Attempt export of unfiltered or other-account rows; refuse data leakage",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-048-T02: Filtered CSV export omits excluded rows and sanitizes formula-injection prefixes",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-csv-export",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-048-T02 (undefined): US-048-T02: Filtered CSV export omits excluded rows and sanitizes formula-injection prefixes"
  },
  {
    "acceptanceId": "US-048-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Repeat export after interrupted download and obtain same filtered snapshot",
    "expectedResult": "Repeat export after interrupted download and obtain same filtered snapshot",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-048-T03: Repeating CSV export for identical filtered snapshot produces byte-identical output",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-csv-export",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-048-T03 (undefined): US-048-T03: Repeating CSV export for identical filtered snapshot produces byte-identical output"
  },
  {
    "acceptanceId": "US-049-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open saved completed payment, view receipt and certificate, Print and Download, verify same breakdown",
    "expectedResult": "The original receipt and generated Payment Certificate are both viewable, printable and downloadable and show matching transaction details and breakdown.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-049-T01: Saved completed payment receipt and Payment Certificate show matching breakdown and Printable/Downloadable actions",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-049-T01 (undefined): US-049-T01: Saved completed payment receipt and Payment Certificate show matching breakdown and Printable/Downloadable actions"
  },
  {
    "acceptanceId": "US-049-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "If print/download unavailable or lacks line detail, show truthful error and no unrelated document",
    "expectedResult": "If print/download unavailable or lacks line detail, show truthful error and no unrelated document",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-049-T02: Missing line reconciliation or blocked print/download shows truthful unavailability notice without fake document",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-049-T02 (undefined): US-049-T02: Missing line reconciliation or blocked print/download shows truthful unavailability notice without fake document"
  },
  {
    "acceptanceId": "US-049-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Retry export after browser download interruption; do not create new payment",
    "expectedResult": "Retry export after browser download interruption; do not create new payment",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-049-T03: Retrying PDF export after interruption reuses exact existing certificate bytes without creating any duplicate payment",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-049-T03 (undefined): US-049-T03: Retrying PDF export after interruption reuses exact existing certificate bytes without creating any duplicate payment"
  },
  {
    "acceptanceId": "US-050-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From homepage reference lookup enter permitted challan/token/transaction ID and retrieve original receipt/certificate",
    "expectedResult": "Payment-record search retrieves the original permitted receipt and Payment Certificate using the existing reference-lookup behavior, without exposing private information.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-050-T01: Permitted reference lookup retrieves the original transaction and Combined Payment Certificate without leaking private history",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-050-T01 (undefined): US-050-T01: Permitted reference lookup retrieves the original transaction and Combined Payment Certificate without leaking private history"
  },
  {
    "acceptanceId": "US-050-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No-match or restricted reference reveals no personal history and no fabricated receipt",
    "expectedResult": "No-match or restricted reference reveals no personal history and no fabricated receipt",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-050-T02: Unmatched or restricted reference lookup returns no personal history and no fabricated certificate",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-050-T02 (undefined): US-050-T02: Unmatched or restricted reference lookup returns no personal history and no fabricated certificate"
  },
  {
    "acceptanceId": "US-050-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Retry lookup after network error with reference preserved",
    "expectedResult": "Retry lookup after network error with reference preserved",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-050-T03: Retrying record lookup after a transient error preserves the reference query and resolves the transaction",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-050-T03 (undefined): US-050-T03: Retrying record lookup after a transient error preserves the reference query and resolves the transaction"
  },
  {
    "acceptanceId": "US-051-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open account's recorded Payment Certificate, view/print and download actual PDF matching saved transaction",
    "expectedResult": "Every completed payment automatically creates a Payment Certificate that can be viewed, printed and downloaded as PDF; the original stays linked to its transaction.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-051-T01: Account recorded Payment Certificate builds valid downloadable PDF linked strictly to its saved transaction",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-051-T01 (undefined): US-051-T01: Account recorded Payment Certificate builds valid downloadable PDF linked strictly to its saved transaction"
  },
  {
    "acceptanceId": "US-051-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject HTML renamed to PDF, invalid document reference or unpermitted viewer",
    "expectedResult": "Reject HTML renamed to PDF, invalid document reference or unpermitted viewer",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-051-T02: Reject HTML masquerading as PDF and deny cross-account unpermitted certificate viewers",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-051-T02 (undefined): US-051-T02: Reject HTML masquerading as PDF and deny cross-account unpermitted certificate viewers"
  },
  {
    "acceptanceId": "US-051-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload historical certificate view and retry PDF download using same ID",
    "expectedResult": "Reload historical certificate view and retry PDF download using same ID",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-051-T03: Reloading historical certificate retains identical certificate ID and valid PDF output",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-051-T03 (undefined): US-051-T03: Reloading historical certificate retains identical certificate ID and valid PDF output"
  },
  {
    "acceptanceId": "US-052-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open beneficiary page on mobile/desktop and confirm Add Beneficiary remains, while Excel import entry points are absent",
    "expectedResult": "Manual Add Beneficiary opens directly. Hide Excel entry points on mobile/desktop without deleting existing import code, templates or data.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-052-T01: Manual Add Beneficiary CTA remains active while Excel import button stays hidden",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-052-T01 (undefined): US-052-T01: Manual Add Beneficiary CTA remains active while Excel import button stays hidden"
  },
  {
    "acceptanceId": "US-052-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Hidden import must not delete template/parser/source data or unrelated Add/Edit functions",
    "expectedResult": "Hidden import must not delete template/parser/source data or unrelated Add/Edit functions",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-052-T02: Hiding Excel import affordances leaves dormant parser/seed data and manual forms intact",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-052-T02 (undefined): US-052-T02: Hiding Excel import affordances leaves dormant parser/seed data and manual forms intact"
  },
  {
    "acceptanceId": "US-052-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return after page refresh and still see manual add only",
    "expectedResult": "Return after page refresh and still see manual add only",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-052-T03: Switching EN/BN keeps manual Add Beneficiary visible and Excel import suppressed",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-052-T03 (undefined): US-052-T03: Switching EN/BN keeps manual Add Beneficiary visible and Excel import suppressed"
  },
  {
    "acceptanceId": "US-053-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open owned beneficiary Edit modal, change relation/tag/list, save; delete from modal and confirm payment history stays",
    "expectedResult": "Use existing Edit modal with Delete inside it; save owner-only changes, keep Make Payment as the primary row action and retain immutable historical payment records.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-053-T01: Edit Beneficiary modal preserves Make Payment separation, exposes Delete inside Edit, and saves owner updates",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-053-T01 (undefined): US-053-T01: Edit Beneficiary modal preserves Make Payment separation, exposes Delete inside Edit, and saves owner updates"
  },
  {
    "acceptanceId": "US-053-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject unauthorized edit, duplicate tag, missing final tag and unexpected historical payment deletion",
    "expectedResult": "Reject unauthorized edit, duplicate tag, missing final tag and unexpected historical payment deletion",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-053-T02: Rejects unauthorized edit duplicate TIN, missing tag, or duplicate built-in tag label in Others",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-053-T02 (undefined): US-053-T02: Rejects unauthorized edit duplicate TIN, missing tag, or duplicate built-in tag label in Others"
  },
  {
    "acceptanceId": "US-053-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Cancel Edit/Delete modal, reopen and confirm original saved values",
    "expectedResult": "Cancel Edit/Delete modal, reopen and confirm original saved values",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-053-T03: Canceling Edit modal without saving keeps original beneficiary values intact",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-053-T03 (undefined): US-053-T03: Canceling Edit modal without saving keeps original beneficiary values intact"
  },
  {
    "acceptanceId": "US-054-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From dashboard inspect relationship/tag spending and drill down to matching owned payments",
    "expectedResult": "Counts and amounts use only my paid shares; tag history and untagged payments are displayed fairly.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports immutable service cross-filtering",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-054-T01 (undefined): US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports..."
  },
  {
    "acceptanceId": "US-054-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Duplicate parent allocation across tags must not inflate totals",
    "expectedResult": "Duplicate parent allocation across tags must not inflate totals",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports immutable service cross-filtering",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-054-T02 (undefined): US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports..."
  },
  {
    "acceptanceId": "US-054-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Switch filters/refresh and retain accurate tag breakdown",
    "expectedResult": "Switch filters/refresh and retain accurate tag breakdown",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports immutable service cross-filtering",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-054-T03 (undefined): US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports..."
  },
  {
    "acceptanceId": "US-055-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Filter combined payment history to one AY, inspect per-allocation amounts and original one-parent receipt",
    "expectedResult": "Show only the matching allocation shares for that year. Keep the parent transaction’s one combined receipt and do not count its full total again for each payee or year.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-055-T01: Filtering combined payment history to one AY matches only relevant parent without inflating allocation share",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-055-T01 (undefined): US-055-T01: Filtering combined payment history to one AY matches only relevant parent without inflating allocation share"
  },
  {
    "acceptanceId": "US-055-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not show full batch total in every matching row or leak other AY allocations",
    "expectedResult": "Do not show full batch total in every matching row or leak other AY allocations",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-055-T02: Received allocation projection under one AY never exposes sibling AY shares or full batch total",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-055-T02 (undefined): US-055-T02: Received allocation projection under one AY never exposes sibling AY shares or full batch total"
  },
  {
    "acceptanceId": "US-055-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Clear/reapply AY filter and recover correct totals without altering parent",
    "expectedResult": "Clear/reapply AY filter and recover correct totals without altering parent",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-055-T03: Clearing and reapplying AY filter recovers complete parent transaction totals without mutation",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-055-T03 (undefined): US-055-T03: Clearing and reapplying AY filter recovers complete parent transaction totals without mutation"
  },
  {
    "acceptanceId": "US-056-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "As guest open existing public guide/help/catalogue from homepage without authentication",
    "expectedResult": "Public services and explanatory material are reachable before login and do not demand private profile.",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-056-T01: Guest visitor can open public guides, FAQ, and catalogue routes without authentication",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-056-T01 (undefined): US-056-T01: Guest visitor can open public guides, FAQ, and catalogue routes without authentication"
  },
  {
    "acceptanceId": "US-056-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not ask for sign-in or reveal private profile in a public guide",
    "expectedResult": "Do not ask for sign-in or reveal private profile in a public guide",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-056-T02: Public guide view never demands sign-in or leaks private taxpayer profile fields",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-056-T02 (undefined): US-056-T02: Public guide view never demands sign-in or leaks private taxpayer profile fields"
  },
  {
    "acceptanceId": "US-056-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After navigation error go back to homepage and reopen same public guide",
    "expectedResult": "After navigation error go back to homepage and reopen same public guide",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-056-T03: Returning to homepage after an invalid guide param and reopening the same public guide resolves cleanly",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-056-T03 (undefined): US-056-T03: Returning to homepage after an invalid guide param and reopening the same public guide resolves cleanly"
  },
  {
    "acceptanceId": "US-058-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Run existing core payment/search/receipt journeys on phone and desktop in EN/BN, preserving bottom nav/Pay/Help",
    "expectedResult": "Preserve the existing desktop and mobile navigation. On public mobile, retain the bottom navigation, floating Pay action and top-right Help icon; do not rebuild the footer. EN/BN forms and controls remain usable.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-058-T01: Core payment, lookup, and Combined Payment Certificate modal render in EN and BN across mobile and desktop layouts",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "responsive-shell-typography",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-058-T01 (undefined): US-058-T01: Core payment, lookup, and Combined Payment Certificate modal render in EN and BN across mobile and desktop layouts"
  },
  {
    "acceptanceId": "US-058-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Ensure no missing mobile footer, removed control, clipped input or unexpected desktop redesign",
    "expectedResult": "Ensure no missing mobile footer, removed control, clipped input or unexpected desktop redesign",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-058-T02: Footer and mobile navigation controls remain present and unclipped in EN and BN",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "responsive-shell-typography",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-058-T02 (undefined): US-058-T02: Footer and mobile navigation controls remain present and unclipped in EN and BN"
  },
  {
    "acceptanceId": "US-058-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Rotate/resize during form and recover input/focus and safe areas",
    "expectedResult": "Rotate/resize during form and recover input/focus and safe areas",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-058-T03: Resizing or rotating during payment form entry preserves entered row values and summary rail structure",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "keyboard-a11y",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-058-T03 (undefined): US-058-T03: Resizing or rotating during payment form entry preserves entered row values and summary rail structure"
  },
  {
    "acceptanceId": "US-059-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign in, open Notifications & Activity and inspect sourced payments/corrections/read state, filter and open event",
    "expectedResult": "Authorized saved in the database events display correctly with search, read state and no duplicate notification.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-059-T01: Notifications and activity entries display searchable records without duplicate keys",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-059-T01 (undefined): US-059-T01: Notifications and activity entries display searchable records without duplicate keys"
  },
  {
    "acceptanceId": "US-059-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not duplicate same notice or reveal another account's activity",
    "expectedResult": "Do not duplicate same notice or reveal another account's activity",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-059-T02: Activity aggregation rejects cross-account transactions and foreign corrections",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-059-T02 (undefined): US-059-T02: Activity aggregation rejects cross-account transactions and foreign corrections"
  },
  {
    "acceptanceId": "US-059-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reconnect and reopen list; retain acknowledgement and chronological event",
    "expectedResult": "Reconnect and reopen list; retain acknowledgement and chronological event",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-059-T03: Reopening unified activity after acknowledgement retains order and notification status",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-059-T03 (undefined): US-059-T03: Reopening unified activity after acknowledgement retains order and notification status"
  },
  {
    "acceptanceId": "US-074-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign in as verified payer after previously completed eligible guest payment and find exact source payment in own history",
    "expectedResult": "Link only payments that belong to my account using the existing matching method.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-074-T01: Verified payer sign-in discovers and claims only matching prior walk-in payments",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-074-T01 (undefined): US-074-T01: Verified payer sign-in discovers and claims only matching prior walk-in payments"
  },
  {
    "acceptanceId": "US-074-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Typed TIN alone or unrelated sign-in must not claim guest financial history",
    "expectedResult": "Typed TIN alone or unrelated sign-in must not claim guest financial history",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-074-T02: Typed TIN alone or unrelated account cannot claim walk-in payment history",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-074-T02 (undefined): US-074-T02: Typed TIN alone or unrelated account cannot claim walk-in payment history"
  },
  {
    "acceptanceId": "US-074-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign out/in again and recover history using established account binding",
    "expectedResult": "Sign out/in again and recover history using established account binding",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-074-T03: Re-reading claimed account history preserves claimed walk-in payment and blocks duplicate reclaim",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-return-claim-combined-certificate",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-074-T03 (undefined): US-074-T03: Re-reading claimed account history preserves claimed walk-in payment and blocks duplicate reclaim"
  },
  {
    "acceptanceId": "US-075-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign into verified recipient account for first time after others paid its TIN and inspect previous received shares",
    "expectedResult": "After verified sign-in, show the recipient’s own allocations made by others even if they arrived before first login; not other people’s shares.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-075-T01: Recipient first sign-in reveals prior verified incoming allocations made to own TIN only",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "received-payments-tab",
    "browserScenarios": [
      "B06-history-receipts",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-075-T01 (undefined): US-075-T01: Recipient first sign-in reveals prior verified incoming allocations made to own TIN only"
  },
  {
    "acceptanceId": "US-075-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not show another recipient's lines or claim ownership from typed TIN",
    "expectedResult": "Do not show another recipient's lines or claim ownership from typed TIN",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-075-T02: Typed or unauthenticated recipient TIN cannot claim another account received allocations",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "received-payments-tab",
    "browserScenarios": [
      "B06-history-receipts",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-075-T02 (undefined): US-075-T02: Typed or unauthenticated recipient TIN cannot claim another account received allocations"
  },
  {
    "acceptanceId": "US-075-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After first login and backlog notice, refresh and retain received history",
    "expectedResult": "After first login and backlog notice, refresh and retain received history",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-075-T03: After first login backlog refresh, received notifications and rows remain consistent without duplicates",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "received-payments-tab",
    "browserScenarios": [
      "B06-history-receipts",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-075-T03 (undefined): US-075-T03: After first login backlog refresh, received notifications and rows remain consistent without duplicates"
  },
  {
    "acceptanceId": "US-076-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Switch accounts A and B after loading private payer history and verify only active owner's records display",
    "expectedResult": "Entering another TIN must not show another person’s private records; reuse existing account access.",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-076-T01: Switching accounts A and B displays only the active owner payer history records",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-076-T01 (undefined): US-076-T01: Switching accounts A and B displays only the active owner payer history records"
  },
  {
    "acceptanceId": "US-076-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Entering another TIN or reusing cached A rows must not reveal A after B login",
    "expectedResult": "Entering another TIN or reusing cached A rows must not reveal A after B login",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-076-T02: Entering another TIN or switching to B never reveals cached account A rows",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-076-T02 (undefined): US-076-T02: Entering another TIN or switching to B never reveals cached account A rows"
  },
  {
    "acceptanceId": "US-076-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign out, clear active session, sign into B and refresh protected views",
    "expectedResult": "Sign out, clear active session, sign into B and refresh protected views",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-076-T03: Signing out clears active account scope back to walk-in and signing into B loads B scoped domain",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-076-T03 (undefined): US-076-T03: Signing out clears active account scope back to walk-in and signing into B loads B scoped domain"
  },
  {
    "acceptanceId": "US-083-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign in as one recipient from multi-beneficiary batch and open only own received allocation/notice",
    "expectedResult": "Multi-beneficiary receipt never exposes other taxpayers’ protected details through recipient view/notification.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-083-T01: Multi-beneficiary recipient view exposes only recipient own allocation and redacts co-recipient lines on receipt modal",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-083-T01 (undefined): US-083-T01: Multi-beneficiary recipient view exposes only recipient own allocation and redacts co-recipient lines on receipt modal"
  },
  {
    "acceptanceId": "US-083-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Attempt direct link to another recipient's share; deny without revealing protected lines",
    "expectedResult": "Attempt direct link to another recipient's share; deny without revealing protected lines",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-083-T02: Direct link or lookup for another recipient share in a third-party batch denies access without revealing protected lines",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-083-T02 (undefined): US-083-T02: Direct link or lookup for another recipient share in a third-party batch denies access without revealing protected lines"
  },
  {
    "acceptanceId": "US-083-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After refresh restore only permitted own share and notice",
    "expectedResult": "After refresh restore only permitted own share and notice",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-083-T03: Refreshing recipient account restores only permitted own share and recipient notice without leaking co-recipients",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-083-T03 (undefined): US-083-T03: Refreshing recipient account restores only permitted own share and recipient notice without leaking co-recipients"
  },
  {
    "acceptanceId": "US-084-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open received-payment popup, acknowledge once, refresh/relogin and inspect item in Notifications history",
    "expectedResult": "Acknowledged popup does not reappear on reload; notification-list item preserves source event and read timestamp.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-084-T01: Acknowledging a received-payment popup records readAt timestamp and prevents popup replay on reload",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-084-T01 (undefined): US-084-T01: Acknowledging a received-payment popup records readAt timestamp and prevents popup replay on reload"
  },
  {
    "acceptanceId": "US-084-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Previously acknowledged popup must not replay or disappear from historical list",
    "expectedResult": "Previously acknowledged popup must not replay or disappear from historical list",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-084-T02: Previously acknowledged notification popup never replays on subsequent login while remaining visible in historical list",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-084-T02 (undefined): US-084-T02: Previously acknowledged notification popup never replays on subsequent login while remaining visible in historical list"
  },
  {
    "acceptanceId": "US-084-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Simulate interrupted acknowledgement and reconcile single saved read state",
    "expectedResult": "Simulate interrupted acknowledgement and reconcile single saved read state",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-084-T03: Interrupted notification acknowledgement reconciles to a single saved readAt state on retry",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-084-T03 (undefined): US-084-T03: Interrupted notification acknowledgement reconciles to a single saved readAt state on retry"
  },
  {
    "acceptanceId": "US-085-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Accumulate eligible received-payment events while signed out; on login show welcome then each unseen popup and saved list",
    "expectedResult": "First-login backlog appears sequentially after welcome; missed events are recovered on return, read state is saved, and no acknowledged popup reappears or duplicates.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-085-T01: First-login backlog presents welcome notice first followed sequentially by each unseen received-payment notice",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-085-T01 (undefined): US-085-T01: First-login backlog presents welcome notice first followed sequentially by each unseen received-payment notice"
  },
  {
    "acceptanceId": "US-085-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Never duplicate already-read events or show multiple overlapping popups",
    "expectedResult": "Never duplicate already-read events or show multiple overlapping popups",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-085-T02: Already-read notification events are never duplicated in the list or queued as overlapping popups",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-085-T02 (undefined): US-085-T02: Already-read notification events are never duplicated in the list or queued as overlapping popups"
  },
  {
    "acceptanceId": "US-085-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Interrupt backlog mid-sequence and resume remaining unread items only",
    "expectedResult": "Interrupt backlog mid-sequence and resume remaining unread items only",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-085-T03: Interrupting notification backlog mid-sequence resumes only the remaining unacknowledged items",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-085-T03 (undefined): US-085-T03: Interrupting notification backlog mid-sequence resumes only the remaining unacknowledged items"
  },
  {
    "acceptanceId": "US-086-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Click payment/correction/report notification and navigate to corresponding authorized original detail or case",
    "expectedResult": "Deep link opens authorized payment/correction/report details and shows safe inaccessible state if rights changed.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-086-T01: Clicking notification deep link navigates to authorized payment or case detail and denies unauthorized scope",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-086-T01 (undefined): US-086-T01: Clicking notification deep link navigates to authorized payment or case detail and denies unauthorized scope"
  },
  {
    "acceptanceId": "US-086-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After permission revoked/unrelated account, deep link must show inaccessible state and not leak detail",
    "expectedResult": "After permission revoked/unrelated account, deep link must show inaccessible state and not leak detail",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-086-T02: Unrelated account opening a deep-linked transaction reference receives unauthorized status without detail leakage",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-086-T02 (undefined): US-086-T02: Unrelated account opening a deep-linked transaction reference receives unauthorized status without detail leakage"
  },
  {
    "acceptanceId": "US-086-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return from deep-linked view, keep read state and list position",
    "expectedResult": "Return from deep-linked view, keep read state and list position",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-086-T03: Returning from a deep-linked notification target preserves the notification read state and list order",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-086-T03 (undefined): US-086-T03: Returning from a deep-linked notification target preserves the notification read state and list order"
  },
  {
    "acceptanceId": "US-087-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open account Activity and sort dated payments, corrections, reports and account events, then inspect linked originals",
    "expectedResult": "Show recorded payments, corrections, reports and account events in the right time order.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-087-T01: Account activity sorts dated payments, corrections, and external events with deep-link routes",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "unified-activity-feed",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-087-T01 (undefined): US-087-T01: Account activity sorts dated payments, corrections, and external events with deep-link routes"
  },
  {
    "acceptanceId": "US-087-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not invent TIN history or reorder items using local rendered time instead of stored event timestamp",
    "expectedResult": "Do not invent TIN history or reorder items using local rendered time instead of stored event timestamp",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-087-T02: Unified activity never invents TIN history or reorders items using local rendered time instead of stored event timestamp",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-087-T02 (undefined): US-087-T02: Unified activity never invents TIN history or reorders items using local rendered time instead of stored event timestamp"
  },
  {
    "acceptanceId": "US-087-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reconnect after late event and maintain deterministic chronology",
    "expectedResult": "Reconnect after late event and maintain deterministic chronology",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-087-T03: Reconnecting after a late event maintains deterministic descending chronology across unified activity",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-087-T03 (undefined): US-087-T03: Reconnecting after a late event maintains deterministic descending chronology across unified activity"
  },
  {
    "acceptanceId": "US-093-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "When a truly source-confirmed external change exists, show its dated notice in taxpayer account",
    "expectedResult": "Show only verified linked events; do not invent past external events.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-093-T01: Verified source-confirmed account events appear with dated notices in the taxpayer account without inventing unverified events",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-093-T01 (undefined): US-093-T01: Verified source-confirmed account events appear with dated notices in the taxpayer account without inventing unverified events"
  },
  {
    "acceptanceId": "US-093-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No connected/verified event means no fabricated TIN/circle/name change popup",
    "expectedResult": "No connected/verified event means no fabricated TIN/circle/name change popup",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-093-T02: Accounts with no connected or verified external event show zero fabricated TIN/circle/name change popups",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-093-T02 (undefined): US-093-T02: Accounts with no connected or verified external event show zero fabricated TIN/circle/name change popups"
  },
  {
    "acceptanceId": "US-093-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reopen account after event delivery delay and show only verified pending alert",
    "expectedResult": "Reopen account after event delivery delay and show only verified pending alert",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-093-T03: Reopening account after event delivery delay reconciles verified pending alerts without duplicating existing notices",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-093-T03 (undefined): US-093-T03: Reopening account after event delivery delay reconciles verified pending alerts without duplicating existing notices"
  },
  {
    "acceptanceId": "US-094-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From taxpayer dashboard compare self-paid, paid-for-others and received totals with original parent and own allocations",
    "expectedResult": "Payer total counts whole payment once; received total counts only applicable payment lines; filters match detail.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Activity",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-094-T01 (undefined): US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Ac..."
  },
  {
    "acceptanceId": "US-094-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Combined parent total must not be counted once per recipient or both paid and received in one category",
    "expectedResult": "Combined parent total must not be counted once per recipient or both paid and received in one category",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Activity",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-094-T02 (undefined): US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Ac..."
  },
  {
    "acceptanceId": "US-094-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Switch date/head filters and recalc without double count",
    "expectedResult": "Switch date/head filters and recalc without double count",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Activity",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-094-T03 (undefined): US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Ac..."
  },
  {
    "acceptanceId": "US-095-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open empty newly created permitted account; inspect dashboard and payment history explanatory no-data states",
    "expectedResult": "New/empty accounts show no-data state and guidance, not synthesized account liabilities or fake payment success.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-095-T01 (undefined): US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and ..."
  },
  {
    "acceptanceId": "US-095-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No invented liabilities, fictional payment totals or fabricated government data",
    "expectedResult": "No invented liabilities, fictional payment totals or fabricated government data",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-095-T02 (undefined): US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and ..."
  },
  {
    "acceptanceId": "US-095-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload after failed integration and retain truthful empty/loading/error distinction",
    "expectedResult": "Reload after failed integration and retain truthful empty/loading/error distinction",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-095-T03 (undefined): US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and ..."
  },
  {
    "acceptanceId": "US-101-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Switch taxpayer account A→B and inspect payment, beneficiary, correction and notification lists",
    "expectedResult": "Keep the existing account boundaries; no additional login or security feature is requested.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-101-T01: Switching taxpayer account A to B isolates payment, beneficiary, correction, and notification lists strictly by account scope",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-101-T01 (undefined): US-101-T01: Switching taxpayer account A to B isolates payment, beneficiary, correction, and notification lists strictly by account scope"
  },
  {
    "acceptanceId": "US-101-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Never show A's private rows in B or via direct URL",
    "expectedResult": "Never show A's private rows in B or via direct URL",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-101-T02: Taxpayer A private payment rows and drafts are never shown in taxpayer B scope or via direct URL seed",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-101-T02 (undefined): US-101-T02: Taxpayer A private payment rows and drafts are never shown in taxpayer B scope or via direct URL seed"
  },
  {
    "acceptanceId": "US-101-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh every account-bound view after sign out; cached data purged correctly",
    "expectedResult": "Refresh every account-bound view after sign out; cached data purged correctly",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-101-T03: Signing out purges active account scope so protected views do not retain cached user data",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-101-T03 (undefined): US-101-T03: Signing out purges active account scope so protected views do not retain cached user data"
  },
  {
    "acceptanceId": "US-102-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Access only current account's TIN profile, phone, email and masked fields via authorized login",
    "expectedResult": "Continue using existing access rules; do not introduce new sign-in or verification steps.",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-102-T01: Authorized login resolves only the signed-in account TIN profile, phone, email, and masked fields",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "account-isolation-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B09-account-isolation-notice-deferral",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-102-T01 (undefined): US-102-T01: Authorized login resolves only the signed-in account TIN profile, phone, email, and masked fields"
  },
  {
    "acceptanceId": "US-102-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Typing an unrelated TIN must not grant another account's registration profile",
    "expectedResult": "Typing an unrelated TIN must not grant another account's registration profile",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-102-T02: Typing an unrelated TIN in lookup returns only masked directory hint and never grants another account registration profile",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-102-T02 (undefined): US-102-T02: Typing an unrelated TIN in lookup returns only masked directory hint and never grants another account registration profile"
  },
  {
    "acceptanceId": "US-102-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Logout then login another authorized account, no stale profile values",
    "expectedResult": "Logout then login another authorized account, no stale profile values",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-102-T03: Logging out of account A and logging into account B resolves B profile with zero stale A values",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-102-T03 (undefined): US-102-T03: Logging out of account A and logging into account B resolves B profile with zero stale A values"
  },
  {
    "acceptanceId": "US-108-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete changed core guest/signed-in payment journeys in EN and BN on mobile and desktop",
    "expectedResult": "Existing navigation, forms, receipt tables, modals and back buttons stay usable and match the approved design.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-108-T01: Combined Payment Certificate and ReceiptModal tables and controls render cleanly in EN and BN across themes",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "keyboard-a11y",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-108-T01 (undefined): US-108-T01: Combined Payment Certificate and ReceiptModal tables and controls render cleanly in EN and BN across themes"
  },
  {
    "acceptanceId": "US-108-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No missing button, untranslated error, lost form value or mobile navigation regression",
    "expectedResult": "No missing button, untranslated error, lost form value or mobile navigation regression",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-108-T02: Login view renders all required buttons and localized labels in both EN and BN without missing controls",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "responsive-shell-typography",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-108-T02 (undefined): US-108-T02: Login view renders all required buttons and localized labels in both EN and BN without missing controls"
  },
  {
    "acceptanceId": "US-108-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Switch language mid-form and refresh while retaining approved content and draft",
    "expectedResult": "Switch language mid-form and refresh while retaining approved content and draft",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-108-T03: Switching language EN/BN mid-flow retains approved Home 2 copy and route contract destinations",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "responsive-shell-typography",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-108-T03 (undefined): US-108-T03: Switching language EN/BN mid-flow retains approved Home 2 copy and route contract destinations"
  },
  {
    "acceptanceId": "US-109-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "With representative allowed larger list inspect search/filter/pagination responsiveness for payment history and beneficiaries",
    "expectedResult": "Filtering and opening the correct records works as the data grows.",
    "route": "/history & /ledger (AppTable & Pagination)",
    "role": "signed-in taxpayer",
    "fixture": "AppTable multi-row & mobile card fixtures",
    "locale": "EN & BN",
    "state": "table geometry, pagination & mobile record cards",
    "testFile": "src/design-system/tables/tables.test.tsx",
    "assertionKey": "US-109-T01: With representative allowed larger list inspect search/filter/pagination responsiveness for payment history and beneficiaries",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "table-pagination",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/design-system/tables/tables.test.tsx directly exercises US-109-T01 (undefined): US-109-T01: With representative allowed larger list inspect search/filter/pagination responsiveness for payment history and beneficiaries"
  },
  {
    "acceptanceId": "US-109-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No stale cache after add/edit/delete or wrong account rows shown",
    "expectedResult": "No stale cache after add/edit/delete or wrong account rows shown",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-109-T02: Scoped history filters reflect newest array mutations immediately without stale cross-account rows",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-109-T02 (undefined): US-109-T02: Scoped history filters reflect newest array mutations immediately without stale cross-account rows"
  },
  {
    "acceptanceId": "US-109-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return after tab/sort/refresh and observe newest persisted values",
    "expectedResult": "Return after tab/sort/refresh and observe newest persisted values",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-109-T03: Switching history tabs and re-filtering preserves persisted latest records and counts",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-table-filters",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-109-T03 (undefined): US-109-T03: Switching history tabs and re-filtering preserves persisted latest records and counts"
  },
  {
    "acceptanceId": "US-111-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Invalidate stale cache and reload both applications, retaining published and source versions",
    "expectedResult": "Invalidate stale cache and reload both applications, retaining published and source versions",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-111-T03: Stale cache invalidation across banner and logo readers yields consistent source revision",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-111-T03 (undefined): US-111-T03: Stale cache invalidation across banner and logo readers yields consistent source revision"
  },
  {
    "acceptanceId": "US-113-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Navigate representative forms/modal/errors entirely by keyboard and assistive roles in EN and BN",
    "expectedResult": "Form labels, focus order, accessible names, error summary, modal focus and reduced motion are checked.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-113-T01: Representative payment forms and modals expose accessible labels, roles, and error attributes in EN and BN",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "keyboard-a11y",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-113-T01 (undefined): US-113-T01: Representative payment forms and modals expose accessible labels, roles, and error attributes in EN and BN"
  },
  {
    "acceptanceId": "US-113-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Focus must not trap outside approved modal, hide error or skip required control",
    "expectedResult": "Focus must not trap outside approved modal, hide error or skip required control",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-113-T02: Progressive payment modal keeps required controls accessible and surfaces validation errors without hidden traps",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "keyboard-a11y",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-113-T02 (undefined): US-113-T02: Progressive payment modal keeps required controls accessible and surfaces validation errors without hidden traps"
  },
  {
    "acceptanceId": "US-113-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open/close modal with Escape/back and verify return focus and retained form data",
    "expectedResult": "Open/close modal with Escape/back and verify return focus and retained form data",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-113-T03: Closing and reopening payment modal via Back/Escape retains entered form data in guest recovery snapshot",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "keyboard-a11y",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-113-T03 (undefined): US-113-T03: Closing and reopening payment modal via Back/Escape retains entered form data in guest recovery snapshot"
  },
  {
    "acceptanceId": "US-115-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Replay focused previously PASS payment, receipt, Pay Again and draft regressions after new fix",
    "expectedResult": "Changes to other areas do not erase my records or change approved payment behavior.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-115-T01: Focused regression check confirms completed payments, Combined Payment Certificate IDs, and totals remain deterministic",
    "domain": "Disconnected Sync, Atomic Rollback & Cross-Store Parity",
    "matchedBehavior": "sync-recovery-idempotency",
    "browserScenarios": [
      "B08-ledger-profile-certificates",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-115-T01 (undefined): US-115-T01: Focused regression check confirms completed payments, Combined Payment Certificate IDs, and totals remain deterministic"
  },
  {
    "acceptanceId": "US-115-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No fixed journey or approved UI must disappear/duplicate after unrelated patch",
    "expectedResult": "No fixed journey or approved UI must disappear/duplicate after unrelated patch",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-115-T02: All active tax heads, 3 payment journeys, and progressive modal structure remain intact without disappearance or duplication",
    "domain": "Disconnected Sync, Atomic Rollback & Cross-Store Parity",
    "matchedBehavior": "sync-recovery-idempotency",
    "browserScenarios": [
      "B08-ledger-profile-certificates",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-115-T02 (undefined): US-115-T02: All active tax heads, 3 payment journeys, and progressive modal structure remain intact without disappearance or duplication"
  },
  {
    "acceptanceId": "US-115-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload in guest and signed-in contexts and compare baseline acceptance evidence",
    "expectedResult": "Reload in guest and signed-in contexts and compare baseline acceptance evidence",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-115-T03: Reloading in both guest and signed-in contexts preserves deterministic seed and scope isolation",
    "domain": "Disconnected Sync, Atomic Rollback & Cross-Store Parity",
    "matchedBehavior": "sync-recovery-idempotency",
    "browserScenarios": [
      "B08-ledger-profile-certificates",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-115-T03 (undefined): US-115-T03: Reloading in both guest and signed-in contexts preserves deterministic seed and scope isolation"
  },
  {
    "acceptanceId": "US-116-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter existing Travel Tax via public service or Pay Tax menu and follow its dedicated four steps",
    "expectedResult": "Correct form loads without forcing login for guest; desktop and mobile navigation stays in current approved process.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-116-T01: Public Travel Tax route loads four-step journey for guest without forcing login",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-116-T01 (undefined): US-116-T01: Public Travel Tax route loads four-step journey for guest without forcing login"
  },
  {
    "acceptanceId": "US-116-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not navigate to ordinary Tax/duplicate wizard or demand login for guest",
    "expectedResult": "Do not navigate to ordinary Tax/duplicate wizard or demand login for guest",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-116-T02: Walk-in target resolution routes guest Travel Tax directly without demanding login or redirecting to ordinary tax",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-116-T02 (undefined): US-116-T02: Walk-in target resolution routes guest Travel Tax directly without demanding login or redirecting to ordinary tax"
  },
  {
    "acceptanceId": "US-116-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back to home then reopen Travel Tax without losing unrelated browser state",
    "expectedResult": "Back to home then reopen Travel Tax without losing unrelated browser state",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-116-T03: Navigating Back to home and reopening Travel Tax preserves unrelated walk-in session state",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-116-T03 (undefined): US-116-T03: Navigating Back to home and reopening Travel Tax preserves unrelated walk-in session state"
  },
  {
    "acceptanceId": "US-117-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter travel route, date and each passenger's required passport/identity details in existing form",
    "expectedResult": "Validation covers passport, nationality, departure and applicable passenger fields with useful focus and error messages.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-117-T01: Travel route, future travel date, and passenger passport/identity fields validate cleanly when complete",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-117-T01 (undefined): US-117-T01: Travel route, future travel date, and passenger passport/identity fields validate cleanly when complete"
  },
  {
    "acceptanceId": "US-117-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject invalid passport, nationality, route or incomplete passenger without dropping valid companions",
    "expectedResult": "Reject invalid passport, nationality, route or incomplete passenger without dropping valid companions",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-117-T02: Invalid passport, missing nationality, or incomplete passenger draft is rejected without dropping existing valid companions",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-117-T02 (undefined): US-117-T02: Invalid passport, missing nationality, or incomplete passenger draft is rejected without dropping existing valid companions"
  },
  {
    "acceptanceId": "US-117-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back to passenger step and correct invalid field while retaining others",
    "expectedResult": "Back to passenger step and correct invalid field while retaining others",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-117-T03: Returning to passenger step and correcting invalid passport field retains all other passenger fields",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-117-T03 (undefined): US-117-T03: Returning to passenger step and correcting invalid passport field retains all other passenger fields"
  },
  {
    "acceptanceId": "US-118-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Add two or more passengers, review each and confirm grouped Travel Tax payment",
    "expectedResult": "All selected passenger details and individual amounts match one recorded receipt, and no duplicate traveller is added by back/forward.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-118-T01: Grouped multi-passenger Travel Tax payment records all passengers and amounts on one Combined Payment Certificate",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-118-T01 (undefined): US-118-T01: Grouped multi-passenger Travel Tax payment records all passengers and amounts on one Combined Payment Certificate"
  },
  {
    "acceptanceId": "US-118-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject duplicate passport or invalid one-person total across passengers",
    "expectedResult": "Reject duplicate passport or invalid one-person total across passengers",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-118-T02: Duplicate passport across passengers is rejected before passenger addition",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-118-T02 (undefined): US-118-T02: Duplicate passport across passengers is rejected before passenger addition"
  },
  {
    "acceptanceId": "US-118-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Edit passenger list then return to review without losing confirmations",
    "expectedResult": "Edit passenger list then return to review without losing confirmations",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-118-T03: Editing passenger list and returning to review preserves confirmed passenger flags and recalculates breakdown",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-118-T03 (undefined): US-118-T03: Editing passenger list and returning to review preserves confirmed passenger flags and recalculates breakdown"
  },
  {
    "acceptanceId": "US-120-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open Travel Tax form and complete contact details with required mobile but no email",
    "expectedResult": "Travel Tax does not require or introduce an email field unless specifically approved; existing receipt fields remain intact.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-120-T01: Travel Tax certificate and result view display required contact mobile without requiring an email field",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-120-T01 (undefined): US-120-T01: Travel Tax certificate and result view display required contact mobile without requiring an email field"
  },
  {
    "acceptanceId": "US-120-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Email must never be mandatory or fabricated from unrelated profile",
    "expectedResult": "Email must never be mandatory or fabricated from unrelated profile",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-120-T02: Travel Tax submission validation does not require an email address or fabricate one from unrelated profile",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-120-T02 (undefined): US-120-T02: Travel Tax submission validation does not require an email address or fabricate one from unrelated profile"
  },
  {
    "acceptanceId": "US-120-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back from review to contact and retain mobile with empty email",
    "expectedResult": "Back from review to contact and retain mobile with empty email",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-120-T03: Navigating Back from Travel Tax review to contact step retains entered mobile number with no email requirement",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-120-T03 (undefined): US-120-T03: Navigating Back from Travel Tax review to contact step retains entered mobile number with no email requirement"
  },
  {
    "acceptanceId": "US-121-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Show currently configured illustrative Travel Tax amount with clear source limitations in reference context",
    "expectedResult": "screen/receipt never claims a sample rate or reference establishes official tax liability; external rate integrations remain future scope.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-121-T01: Travel Tax certificate paper states illustrative sample scope and never claims official statutory tax liability",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-121-T01 (undefined): US-121-T01: Travel Tax certificate paper states illustrative sample scope and never claims official statutory tax liability"
  },
  {
    "acceptanceId": "US-121-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not claim official passport/port/rate confirmation without connected verified source",
    "expectedResult": "Do not claim official passport/port/rate confirmation without connected verified source",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-121-T02: Unknown BD passport lookup never claims official government verification",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-121-T02 (undefined): US-121-T02: Unknown BD passport lookup never claims official government verification"
  },
  {
    "acceptanceId": "US-121-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recompute after passenger edits while keeping clearly scoped example",
    "expectedResult": "Recompute after passenger edits while keeping clearly scoped example",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-121-T03: Recomputing Travel Tax after passenger edits preserves illustrative sample rate breakdown",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-121-T03 (undefined): US-121-T03: Recomputing Travel Tax after passenger edits preserves illustrative sample rate breakdown"
  },
  {
    "acceptanceId": "US-122-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign into taxpayer A, open private account; sign out and sign into B, inspect no A data remains",
    "expectedResult": "My private history, beneficiary lists and notices are not shown to the next signed-in account.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "signed-in taxpayer",
    "fixture": "scoped notifications & received payment notices",
    "locale": "EN & BN",
    "state": "notification center, read/unread & first-login queue",
    "testFile": "src/shared/notifications.test.tsx",
    "assertionKey": "US-122-T01: Signing out of taxpayer A and signing into taxpayer B exposes zero private history, beneficiaries, or notices from A",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/shared/notifications.test.tsx directly exercises US-122-T01 (undefined): US-122-T01: Signing out of taxpayer A and signing into taxpayer B exposes zero private history, beneficiaries, or notices from A"
  },
  {
    "acceptanceId": "US-122-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject reuse of stale A token or cached private data after logout",
    "expectedResult": "Reject reuse of stale A token or cached private data after logout",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-122-T02: After logout, attempting to resume a signed-in draft or reuse a private transaction in walkin scope is rejected",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-122-T02 (undefined): US-122-T02: After logout, attempting to resume a signed-in draft or reuse a private transaction in walkin scope is rejected"
  },
  {
    "acceptanceId": "US-122-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh protected page after sign-out, route to existing safe sign-in state",
    "expectedResult": "Refresh protected page after sign-out, route to existing safe sign-in state",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-122-T03: Refreshing a protected route after sign-out renders the safe sign-in prompt state without leaking prior data",
    "domain": "Account Session, OTP Login & Owner Isolation",
    "matchedBehavior": "unified-login-access",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B05-auth-otp-notices",
      "B11-a03-other-tax-otp-v1-delta"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-122-T03 (undefined): US-122-T03: Refreshing a protected route after sign-out renders the safe sign-in prompt state without leaking prior data"
  },
  {
    "acceptanceId": "US-123-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "In TIN lookup distinguish saved verified beneficiary matches from example suggestion and explicit fallback search",
    "expectedResult": "Saved entries show existing saved names; example suggestions are not shown as official verified records.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-123-T01: TIN lookup distinguishes saved verified beneficiary matches from sample directory records",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-123-T01 (undefined): US-123-T01: TIN lookup distinguishes saved verified beneficiary matches from sample directory records"
  },
  {
    "acceptanceId": "US-123-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sample profile selection must not grant private account access or claim true TIN certificate",
    "expectedResult": "Sample profile selection must not grant private account access or claim true TIN certificate",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-123-T02: Sample TIN suggestions never leak saved beneficiary list names when unauthenticated",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-123-T02 (undefined): US-123-T02: Sample TIN suggestions never leak saved beneficiary list names when unauthenticated"
  },
  {
    "acceptanceId": "US-123-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Clear input, retry fallback lookup and preserve chosen verified identity only",
    "expectedResult": "Clear input, retry fallback lookup and preserve chosen verified identity only",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-123-T03: Clearing input and retrying fallback preserves chosen verified identity without cross-contamination",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-123-T03 (undefined): US-123-T03: Clearing input and retrying fallback preserves chosen verified identity without cross-contamination"
  },
  {
    "acceptanceId": "US-125-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open All Beneficiaries and inspect all owner-owned entries from all lists with one search/filter toolbar",
    "expectedResult": "All Beneficiaries includes every owned list/member; name, TIN, tag, relationship and list filtering share one clear toolbar on desktop/mobile. Open the correct beneficiary profile and actions.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-125-T01: All Beneficiaries view aggregates every owned list entry under one unified search and tag filter",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-125-T01 (undefined): US-125-T01: All Beneficiaries view aggregates every owned list entry under one unified search and tag filter"
  },
  {
    "acceptanceId": "US-125-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not lose people in hidden list or mix another account's saved people",
    "expectedResult": "Do not lose people in hidden list or mix another account's saved people",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-125-T02: Re-filtering All Lists retains hidden list entries without mixing foreign accounts",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-125-T02 (undefined): US-125-T02: Re-filtering All Lists retains hidden list entries without mixing foreign accounts"
  },
  {
    "acceptanceId": "US-125-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh after list move/edit and restore complete owned aggregate",
    "expectedResult": "Refresh after list move/edit and restore complete owned aggregate",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-125-T03: Moving beneficiaries across lists preserves complete aggregate count after refresh",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-125-T03 (undefined): US-125-T03: Moving beneficiaries across lists preserves complete aggregate count after refresh"
  },
  {
    "acceptanceId": "US-126-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From multi-step ordinary payment press Back, change prior beneficiary/head/year, then continue and review",
    "expectedResult": "Back navigation and modal changes preserve all confirmed selections; totals and final receipt are identical after resuming.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-126-T01: Editing beneficiary, head, or assessment year after Back navigation updates reconciled total and final Combined Payment Certificate",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-126-T01 (undefined): US-126-T01: Editing beneficiary, head, or assessment year after Back navigation updates reconciled total and final Combined Payment Certificate"
  },
  {
    "acceptanceId": "US-126-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No entered valid rows or draft must be lost on Back or arbitrary card remount",
    "expectedResult": "No entered valid rows or draft must be lost on Back or arbitrary card remount",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-126-T02: Navigating Back or remounting head cards never loses entered valid rows or taxpayer selections",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-126-T02 (undefined): US-126-T02: Navigating Back or remounting head cards never loses entered valid rows or taxpayer selections"
  },
  {
    "acceptanceId": "US-126-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reopen form after navigating backward and forward; inputs retain exact values",
    "expectedResult": "Reopen form after navigating backward and forward; inputs retain exact values",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-126-T03: Reopening All Tax form after backward and forward navigation retains exact taxpayer and head row values via roundtrip snapshot",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "other-tax-combined-allocations-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-126-T03 (undefined): US-126-T03: Reopening All Tax form after backward and forward navigation retains exact taxpayer and head row values via roundtrip snapshot"
  },
  {
    "acceptanceId": "US-127-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Load dashboard with successful empty or failed external source response and verify first row disappears and content shifts up",
    "expectedResult": "If the external read fails, has no data or cannot be verified, hide the whole first row and move the following dashboard row up with no blank placeholder.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-127-T01 (undefined): US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates fa..."
  },
  {
    "acceptanceId": "US-127-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Never show placeholder external balances/zeroed values as actual fetched results",
    "expectedResult": "Never show placeholder external balances/zeroed values as actual fetched results",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-127-T02 (undefined): US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates fa..."
  },
  {
    "acceptanceId": "US-127-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Restore external source and reload; row reappears only with verified nonempty data",
    "expectedResult": "Restore external source and reload; row reappears only with verified nonempty data",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-127-T03 (undefined): US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates fa..."
  },
  {
    "acceptanceId": "US-128-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Inspect dashboard metric cards showing Completed Payments, Saved Drafts and Correction Requests, then open each list",
    "expectedResult": "Replace Failed, Pending, Unmatched and Requests in that dashboard area; show a separate Correction Requests section with the correct account-specific data.",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-128-T01 (undefined): US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad"
  },
  {
    "acceptanceId": "US-128-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No Failed/Pending/Unmatched substitution or count from nonexistent records",
    "expectedResult": "No Failed/Pending/Unmatched substitution or count from nonexistent records",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-128-T02 (undefined): US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros"
  },
  {
    "acceptanceId": "US-128-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return from each detailed view, refetch and preserve correct three cards",
    "expectedResult": "Return from each detailed view, refetch and preserve correct three cards",
    "route": "/dashboard (Taxpayer Overview Bento & Shell)",
    "role": "signed-in taxpayer",
    "fixture": "User1 & empty/partial/error connected fixtures",
    "locale": "EN & BN",
    "state": "bento overview, KPI triad, breakdown & journey",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records",
    "domain": "Taxpayer Dashboard & Metrics",
    "matchedBehavior": "dashboard-metrics-isolation",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Dedicated flat assertion in src/features/dashboard/dashboardShellParity.test.tsx directly exercises US-128-T03 (undefined): US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records"
  },
  {
    "acceptanceId": "US-129-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open dedicated Tax Credit Certificates menu and view/download only source-proven available tax-credit records",
    "expectedResult": "The Tax Credit Certificates menu shows genuine available eligible credit certificates; ordinary successful payments always have separate downloadable payment certificates in their payment detail/history.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-129-T01: Dedicated Tax Credit Certificates menu keeps tax-credit eligibility distinct from Payment Certificates",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-129-T01 (undefined): US-129-T01: Dedicated Tax Credit Certificates menu keeps tax-credit eligibility distinct from Payment Certificates"
  },
  {
    "acceptanceId": "US-129-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Never label auto-generated Sohojkor Payment Certificate an official tax-credit certificate",
    "expectedResult": "Never label auto-generated Sohojkor Payment Certificate an official tax-credit certificate",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-129-T02: Auto-generated Sohojkor Payment Certificate is never labelled as an official Tax Credit Certificate",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-129-T02 (undefined): US-129-T02: Auto-generated Sohojkor Payment Certificate is never labelled as an official Tax Credit Certificate"
  },
  {
    "acceptanceId": "US-129-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh from offline/unavailable official source; show truthful unavailable/empty state",
    "expectedResult": "Refresh from offline/unavailable official source; show truthful unavailable/empty state",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-129-T03: Refreshing Tax Credit Certificates view when official assessment source is unavailable renders truthful unavailable state",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "universal-payment-certificate",
    "browserScenarios": [
      "B06-history-receipts",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-129-T03 (undefined): US-129-T03: Refreshing Tax Credit Certificates view when official assessment source is unavailable renders truthful unavailable state"
  },
  {
    "acceptanceId": "US-130-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open Pay Tax dropdown overlay and choose separate Travel Tax existing destination without expanding sidebar layout",
    "expectedResult": "Desktop and mobile show Travel Tax within Pay Tax, not in duplicate top-level navigation; it opens the existing separate Travel Tax process.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-130-T01: OtherTaxDialog Pay Tax service selector includes separate Travel Tax entry without duplicate top-level nav",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-130-T01 (undefined): US-130-T01: OtherTaxDialog Pay Tax service selector includes separate Travel Tax entry without duplicate top-level nav"
  },
  {
    "acceptanceId": "US-130-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not create extra top-level Travel Tax nav or redirect into ordinary Tax form",
    "expectedResult": "Do not create extra top-level Travel Tax nav or redirect into ordinary Tax form",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-130-T02: Selecting Travel Tax from Pay Tax service selector routes to dedicated /travel-tax journey rather than All Tax form",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-130-T02 (undefined): US-130-T02: Selecting Travel Tax from Pay Tax service selector routes to dedicated /travel-tax journey rather than All Tax form"
  },
  {
    "acceptanceId": "US-130-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Close overlay and reopen, preserving nav position and selected route",
    "expectedResult": "Close overlay and reopen, preserving nav position and selected route",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-130-T03: Closing and reopening the Other Tax overlay preserves navigation state and route selection",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-130-T03 (undefined): US-130-T03: Closing and reopening the Other Tax overlay preserves navigation state and route selection"
  },
  {
    "acceptanceId": "US-131-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open beneficiary row/profile and confirm first line 'name · final tag', second line TIN digits only",
    "expectedResult": "First line is “Taxpayer name · Final tag”; second line is TIN digits only. Do not repeat the relationship, label or TIN prefix.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-131-T01: Beneficiary table renders first line as Name · Final Tag and second line as raw TIN digits",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-131-T01 (undefined): US-131-T01: Beneficiary table renders first line as Name · Final Tag and second line as raw TIN digits"
  },
  {
    "acceptanceId": "US-131-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not duplicate relationship text or add 'TIN:' prefix contrary to approved display",
    "expectedResult": "Do not duplicate relationship text or add 'TIN:' prefix contrary to approved display",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-131-T02: Beneficiary row never duplicates relationship text or adds TIN: prefix",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-masking",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-131-T02 (undefined): US-131-T02: Beneficiary row never duplicates relationship text or adds TIN: prefix"
  },
  {
    "acceptanceId": "US-131-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Rename tag and refresh; rendered one final tag updates without losing record",
    "expectedResult": "Rename tag and refresh; rendered one final tag updates without losing record",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-131-T03: Updating relationship tag updates final display tag immediately across row and header",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "beneficiaries-crud-lists",
    "browserScenarios": [
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-131-T03 (undefined): US-131-T03: Updating relationship tag updates final display tag immediately across row and header"
  },
  {
    "acceptanceId": "US-132-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "In payment TIN selector type saved beneficiary; see saved match first; for absent match use explicit TIN fallback and confirm",
    "expectedResult": "Exact saved match shows saved name; otherwise offer explicit TIN lookup and confirmation; preserve the approved 30 sample suggestions without treating them as checked government profiles.",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-132-T01: Signed-in TIN selector resolves saved beneficiaries first and otherwise resolves explicit TIN directory entry",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-132-T01 (undefined): US-132-T01: Signed-in TIN selector resolves saved beneficiaries first and otherwise resolves explicit TIN directory entry"
  },
  {
    "acceptanceId": "US-132-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not confuse 30 example suggestions with verified TIN match or private list membership",
    "expectedResult": "Do not confuse 30 example suggestions with verified TIN match or private list membership",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-132-T02: Suggested 30 TINs are excluded from verified identity lookup unless found in directory or fallback",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-132-T02 (undefined): US-132-T02: Suggested 30 TINs are excluded from verified identity lookup unless found in directory or fallback"
  },
  {
    "acceptanceId": "US-132-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recover failed fallback request and confirm correct taxpayer without auto-saving",
    "expectedResult": "Recover failed fallback request and confirm correct taxpayer without auto-saving",
    "route": "/beneficiaries (Saved Contacts, Lists & TIN Lookup)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_BENEFICIARIES & INITIAL_BENEFICIARY_LISTS",
    "locale": "EN & BN",
    "state": "beneficiary CRUD, lists, filters & TIN lookup",
    "testFile": "src/features/beneficiaries/beneficiaries.test.tsx",
    "assertionKey": "US-132-T03: Fallback retry recovers valid taxpayer without auto-saving into user beneficiaries list",
    "domain": "Beneficiaries, Lists & TIN Lookup",
    "matchedBehavior": "tin-lookup-saved-first-one-time-payee",
    "browserScenarios": [
      "B01-forms-access-i18n-isolation",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/beneficiaries/beneficiaries.test.tsx directly exercises US-132-T03 (undefined): US-132-T03: Fallback retry recovers valid taxpayer without auto-saving into user beneficiaries list"
  },
  {
    "acceptanceId": "US-133-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Click Pay Again on an individual completed payment row, inspect full editable original batch and submit a new one",
    "expectedResult": "Row action reconstructs full owned multi-person/head/year batch, allows edits/add/removes, keeps current assessment year 2026–27 and requires explicit noncurrent years.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-133-T01: Clicking Pay Again on a completed payment row reconstructs full owned multi-person/head batch with current AY and explicit noncurrent AY review",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-133-T01 (undefined): US-133-T01: Clicking Pay Again on a completed payment row reconstructs full owned multi-person/head batch with current AY and explicit noncurrent AY review"
  },
  {
    "acceptanceId": "US-133-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "A table filter or row unrelated to paid status must not trigger Pay Again",
    "expectedResult": "A table filter or row unrelated to paid status must not trigger Pay Again",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-133-T02: Table filter or row with non-Completed status never triggers Pay Again reconstruction",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-133-T02 (undefined): US-133-T02: Table filter or row with non-Completed status never triggers Pay Again reconstruction"
  },
  {
    "acceptanceId": "US-133-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return from editing to history and reopen same row; original untouched",
    "expectedResult": "Return from editing to history and reopen same row; original untouched",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-133-T03: Returning from Pay Again editing to history and reopening same row leaves original completed transaction untouched",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-133-T03 (undefined): US-133-T03: Returning from Pay Again editing to history and reopening same row leaves original completed transaction untouched"
  },
  {
    "acceptanceId": "US-136-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From public User Guide choose each existing payment service and follow bilingual step-by-step instructions",
    "expectedResult": "The English and Bangla guide explains Tax with Return, Other Tax, Travel Tax and receipts, with links to working pages.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-136-T01: Public User Guides cover Tax with Return, Other Tax, Travel Tax, and certificates in both EN and BN",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-136-T01 (undefined): US-136-T01: Public User Guides cover Tax with Return, Other Tax, Travel Tax, and certificates in both EN and BN"
  },
  {
    "acceptanceId": "US-136-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No guide may direct to missing wizard or introduce unsupported payment condition",
    "expectedResult": "No guide may direct to missing wizard or introduce unsupported payment condition",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-136-T02: All public User Guides link only to valid supported Citizen routes without broken wizards",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-136-T02 (undefined): US-136-T02: All public User Guides link only to valid supported Citizen routes without broken wizards"
  },
  {
    "acceptanceId": "US-136-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Switch EN/BN mid-guide and return to same selected service page",
    "expectedResult": "Switch EN/BN mid-guide and return to same selected service page",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-136-T03: Switching EN/BN mid-guide preserves the selected guide ID and its target service route",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-136-T03 (undefined): US-136-T03: Switching EN/BN mid-guide preserves the selected guide ID and its target service route"
  },
  {
    "acceptanceId": "US-137-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Browse FAQ and glossary by topic, switch language and use answers to locate existing payment information",
    "expectedResult": "Show simple English and Bangla explanations and a glossary, with links to existing working services.",
    "route": "/guides, /faq, /legal & HelpChatDialog",
    "role": "guest | signed-in taxpayer",
    "fixture": "11 bilingual guides, FAQ, glossary & legal datasets",
    "locale": "EN & BN",
    "state": "public guidance, FAQ search & disclosures",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-137-T01: Browse FAQ and glossary by topic, switch EN/BN language, and locate existing payment services",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "faq-glossary-search",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/support/supportGuidance.test.tsx directly exercises US-137-T01 (undefined): US-137-T01: Browse FAQ and glossary by topic, switch EN/BN language, and locate existing payment services"
  },
  {
    "acceptanceId": "US-137-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not show FAQ section in excluded homepage area or invent official rules",
    "expectedResult": "Do not show FAQ section in excluded homepage area or invent official rules",
    "route": "/guides, /faq, /legal & HelpChatDialog",
    "role": "guest | signed-in taxpayer",
    "fixture": "11 bilingual guides, FAQ, glossary & legal datasets",
    "locale": "EN & BN",
    "state": "public guidance, FAQ search & disclosures",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-137-T02: Excluded homepage area omits FAQ section and guidance does not invent official rules",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "faq-glossary-search",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/support/supportGuidance.test.tsx directly exercises US-137-T02 (undefined): US-137-T02: Excluded homepage area omits FAQ section and guidance does not invent official rules"
  },
  {
    "acceptanceId": "US-137-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Retry missing/empty search with clear no-match and return to catalogue",
    "expectedResult": "Retry missing/empty search with clear no-match and return to catalogue",
    "route": "/guides, /faq, /legal & HelpChatDialog",
    "role": "guest | signed-in taxpayer",
    "fixture": "11 bilingual guides, FAQ, glossary & legal datasets",
    "locale": "EN & BN",
    "state": "public guidance, FAQ search & disclosures",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-137-T03: Missing or empty FAQ/glossary search returns clean no-match and recovers on reset to catalogue",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "faq-glossary-search",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/support/supportGuidance.test.tsx directly exercises US-137-T03 (undefined): US-137-T03: Missing or empty FAQ/glossary search returns clean no-match and recovers on reset to catalogue"
  },
  {
    "acceptanceId": "US-138-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From public Help locate approved contacts and official resource links, open safe destination",
    "expectedResult": "Show the current support information and any supported official resource links.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-138-T01: Public Help and official resources expose verified support information and official NBR links",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-138-T01 (undefined): US-138-T01: Public Help and official resources expose verified support information and official NBR links"
  },
  {
    "acceptanceId": "US-138-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not include broken/unsupported official-looking links or private contact values",
    "expectedResult": "Do not include broken/unsupported official-looking links or private contact values",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-138-T02: Official resources list excludes broken links and unmasked private taxpayer contact values",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-138-T02 (undefined): US-138-T02: Official resources list excludes broken links and unmasked private taxpayer contact values"
  },
  {
    "acceptanceId": "US-138-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return from external link and continue public Help without forced sign-in",
    "expectedResult": "Return from external link and continue public Help without forced sign-in",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-138-T03: Returning from external official resource link keeps public Resources page accessible without forced sign-in",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-138-T03 (undefined): US-138-T03: Returning from external official resource link keeps public Resources page accessible without forced sign-in"
  },
  {
    "acceptanceId": "US-139-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open current public terms/privacy pages and inspect scope and accessible navigation",
    "expectedResult": "Show the available terms and explain the difference between recorded example payments and real government settlement.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-139-T01: Public terms and privacy pages explain prototype scope versus real government settlement with accessible navigation",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-139-T01 (undefined): US-139-T01: Public terms and privacy pages explain prototype scope versus real government settlement with accessible navigation"
  },
  {
    "acceptanceId": "US-139-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not promise unsupported government issuance or expose personal data in public text",
    "expectedResult": "Do not promise unsupported government issuance or expose personal data in public text",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-139-T02: Public legal and disclosure text states non-settlement prototype scope and exposes zero personal taxpayer data",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-139-T02 (undefined): US-139-T02: Public legal and disclosure text states non-settlement prototype scope and exposes zero personal taxpayer data"
  },
  {
    "acceptanceId": "US-139-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload legal page and switch language; maintain readable current content",
    "expectedResult": "Reload legal page and switch language; maintain readable current content",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-139-T03: Reloading legal page and switching language between EN and BN maintains readable current legal content",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-139-T03 (undefined): US-139-T03: Reloading legal page and switching language between EN and BN maintains readable current legal content"
  },
  {
    "acceptanceId": "US-141-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From guest Pay Tax overlay choose Travel Tax and progress into existing four-step passenger journey",
    "expectedResult": "The public Pay Tax menu opens the same four-step Travel Tax process without mandatory sign-in.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-141-T01: Guest Pay Tax overlay opens the four-step Travel Tax journey without requiring account sign-in",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-141-T01 (undefined): US-141-T01: Guest Pay Tax overlay opens the four-step Travel Tax journey without requiring account sign-in"
  },
  {
    "acceptanceId": "US-141-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No login requirement, wrong ordinary tax route or duplicated menu",
    "expectedResult": "No login requirement, wrong ordinary tax route or duplicated menu",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-141-T02: Walk-in Travel Tax target resolution preserves dedicated /travel-tax route without login requirement or duplicate menu",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-141-T02 (undefined): US-141-T02: Walk-in Travel Tax target resolution preserves dedicated /travel-tax route without login requirement or duplicate menu"
  },
  {
    "acceptanceId": "US-141-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back to public home and reopen dedicated Travel Tax route",
    "expectedResult": "Back to public home and reopen dedicated Travel Tax route",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-141-T03: Returning to public home and reopening dedicated Travel Tax route initializes clean Stage 1 state",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-141-T03 (undefined): US-141-T03: Returning to public home and reopening dedicated Travel Tax route initializes clean Stage 1 state"
  },
  {
    "acceptanceId": "US-142-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From signed-in Pay Tax overlay choose Travel Tax and open same existing passenger flow",
    "expectedResult": "Account login stays active; I can return to dashboard and my payment history without a second login.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-142-T01: Signed-in Travel Tax flow keeps account scope active and preserves return to dashboard and payment history",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-142-T01 (undefined): US-142-T01: Signed-in Travel Tax flow keeps account scope active and preserves return to dashboard and payment history"
  },
  {
    "acceptanceId": "US-142-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not show two inconsistent Travel Tax UIs or drop active account state",
    "expectedResult": "Do not show two inconsistent Travel Tax UIs or drop active account state",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-142-T02: Signed-in and walk-in Travel Tax share the same 4-stage component flow without dropping active account state",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-142-T02 (undefined): US-142-T02: Signed-in and walk-in Travel Tax share the same 4-stage component flow without dropping active account state"
  },
  {
    "acceptanceId": "US-142-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return to signed-in dashboard and reopen Travel Tax without cross-account leakage",
    "expectedResult": "Return to signed-in dashboard and reopen Travel Tax without cross-account leakage",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-142-T03: Reopening Travel Tax from signed-in dashboard isolates drafts and recovery strictly by active account scope",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-142-T03 (undefined): US-142-T03: Reopening Travel Tax from signed-in dashboard isolates drafts and recovery strictly by active account scope"
  },
  {
    "acceptanceId": "US-143-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "In Travel Tax choose land or water, then inspect compatible port/service options",
    "expectedResult": "I see the correct port options for the selected travel mode, and changing the mode clears only invalid choices.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-143-T01: Selecting Land or Water travel mode exposes mode-compatible port options and clears incompatible port on switch",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-143-T01 (undefined): US-143-T01: Selecting Land or Water travel mode exposes mode-compatible port options and clears incompatible port on switch"
  },
  {
    "acceptanceId": "US-143-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Incompatible route/port combination must not be accepted or mislabeled official zone",
    "expectedResult": "Incompatible route/port combination must not be accepted or mislabeled official zone",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-143-T02: Incompatible Land port or overlong Water port is rejected by Travel Tax validation",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-143-T02 (undefined): US-143-T02: Incompatible Land port or overlong Water port is rejected by Travel Tax validation"
  },
  {
    "acceptanceId": "US-143-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Switch mode and return; dependent port resets only when invalid",
    "expectedResult": "Switch mode and return; dependent port resets only when invalid",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-143-T03: Switching travel mode resets dependent departure port only when invalid for target mode",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-143-T03 (undefined): US-143-T03: Switching travel mode resets dependent departure port only when invalid for target mode"
  },
  {
    "acceptanceId": "US-144-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter departure port, destination and planned travel date then proceed to passenger details",
    "expectedResult": "I must enter a usable route and travel date and can review these before payment.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-144-T01: Valid departure port, destination, and future travel date pass Stage 1 validation and render in TravelDetailsStep",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-144-T01 (undefined): US-144-T01: Valid departure port, destination, and future travel date pass Stage 1 validation and render in TravelDetailsStep"
  },
  {
    "acceptanceId": "US-144-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject missing/invalid past travel date or port mismatch where form requires it",
    "expectedResult": "Reject missing/invalid past travel date or port mismatch where form requires it",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-144-T02: Missing or past travel date and invalid port are rejected with field-level errors on Stage 1",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-144-T02 (undefined): US-144-T02: Missing or past travel date and invalid port are rejected with field-level errors on Stage 1"
  },
  {
    "acceptanceId": "US-144-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back from passenger step and correct route/date without losing valid passengers",
    "expectedResult": "Back from passenger step and correct route/date without losing valid passengers",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-144-T03: Navigating Back from passenger step to update route or travel date recalculates passenger ages without losing passengers",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-144-T03 (undefined): US-144-T03: Navigating Back from passenger step to update route or travel date recalculates passenger ages without losing passengers"
  },
  {
    "acceptanceId": "US-145-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "For Bangladeshi passenger provide approved passport, identity and birth date fields then continue",
    "expectedResult": "Only labelled sample passport lookups work in this current demonstration system; unknown passports are not falsely checked.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-145-T01: Sample Bangladeshi passport lookup auto-fills labelled sample record while unknown passports require manual entry without false verification",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-145-T01 (undefined): US-145-T01: Sample Bangladeshi passport lookup auto-fills labelled sample record while unknown passports require manual entry without false verification"
  },
  {
    "acceptanceId": "US-145-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject incomplete/invalid passport or missing mandatory identity details",
    "expectedResult": "Reject incomplete/invalid passport or missing mandatory identity details",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-145-T02: Incomplete or invalid Bangladeshi passport and missing identity details are rejected before adding passenger",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-145-T02 (undefined): US-145-T02: Incomplete or invalid Bangladeshi passport and missing identity details are rejected before adding passenger"
  },
  {
    "acceptanceId": "US-145-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Edit passport error, preserve other passenger information and continue",
    "expectedResult": "Edit passport error, preserve other passenger information and continue",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-145-T03: Correcting a Bangladeshi passport format error preserves entered passenger name and birth date",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-145-T03 (undefined): US-145-T03: Correcting a Bangladeshi passport format error preserves entered passenger name and birth date"
  },
  {
    "acceptanceId": "US-146-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "For foreign passenger choose nationality country, passport, name and birth date and continue",
    "expectedResult": "The foreign-passenger form checks every required field and retains it when I go back.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-146-T01: Foreign passenger form validates required nationality country, passport, name, and DOB and retains values across navigation",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-146-T01 (undefined): US-146-T01: Foreign passenger form validates required nationality country, passport, name, and DOB and retains values across navigation"
  },
  {
    "acceptanceId": "US-147-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter passenger DOB and actual travel date, verify age derived for that date including boundary birthdays",
    "expectedResult": "A birthday before/after the travel date gives the correct under-five, child or adult bracket.",
    "route": "/travel-tax (Travel Tax modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "BD/Foreign passport & LAND_PORTS fixtures",
    "locale": "EN & BN",
    "state": "travel passenger, details, preview & receipt",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-147-T01: Boundary birthday before or after travel date yields exact under-five, child (6–12), or adult (13+) Travel Tax bracket",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/travel-tax/travelTax.test.tsx directly exercises US-147-T01 (undefined): US-147-T01: Boundary birthday before or after travel date yields exact under-five, child (6–12), or adult (13+) Travel Tax bracket"
  },
  {
    "acceptanceId": "US-148-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not claim illustrative amount is an official verified government tax rate",
    "expectedResult": "Do not claim illustrative amount is an official verified government tax rate",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-148-T02: Travel Tax rate breakdown and history never claim illustrative prototype amounts are official verified government assessments",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-148-T02 (undefined): US-148-T02: Travel Tax rate breakdown and history never claim illustrative prototype amounts are official verified government assessments"
  },
  {
    "acceptanceId": "US-149-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Add multiple distinct Travel Tax passengers, confirm each and review combined total in one payment",
    "expectedResult": "I can add multiple different passengers and get one summary and one linked receipt.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-149-T01: Multiple distinct Travel Tax passengers produce one combined summary total and one linked Combined Payment Certificate",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-149-T01 (undefined): US-149-T01: Multiple distinct Travel Tax passengers produce one combined summary total and one linked Combined Payment Certificate"
  },
  {
    "acceptanceId": "US-150-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Removing one must not erase another or leave stale total",
    "expectedResult": "Removing one must not erase another or leave stale total",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-150-T02: Removing one taxpayer or head row from a multi-person batch never erases remaining taxpayers or leaves a stale total",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-150-T02 (undefined): US-150-T02: Removing one taxpayer or head row from a multi-person batch never erases remaining taxpayers or leaves a stale total"
  },
  {
    "acceptanceId": "US-154-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not require email or accept invalid mandatory mobile",
    "expectedResult": "Do not require email or accept invalid mandatory mobile",
    "route": "/login, /dashboard & Account Session Flows",
    "role": "guest | signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1-User30) & session store",
    "locale": "EN & BN",
    "state": "login, OTP, session isolation, returnTo & notices",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "US-154-T02: Travel Tax mobile contact validation rejects invalid mobile numbers and never requires an email",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/account/account.test.tsx directly exercises US-154-T02 (undefined): US-154-T02: Travel Tax mobile contact validation rejects invalid mobile numbers and never requires an email"
  },
  {
    "acceptanceId": "US-155-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Choose available Travel Tax payment channel and method, inspect selected choice on review and receipt",
    "expectedResult": "Pay Now or OTC choices and available methods reflect the existing flow and are confirmed on review.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-155-T01: Selected Travel Tax payment channel and mode are reflected on confirmation and Combined Payment Certificate",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-155-T01 (undefined): US-155-T01: Selected Travel Tax payment channel and mode are reflected on confirmation and Combined Payment Certificate"
  },
  {
    "acceptanceId": "US-157-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Finish permitted Travel Tax and inspect success message, stable original receipt, certificate and itemized passengers",
    "expectedResult": "Travel Tax success shows the original reference, one complete receipt and one automatically generated Travel Tax certificate; both are printable/downloadable without creating duplicate transactions.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-157-T01: Completed Travel Tax emits stable original reference and one printable/downloadable Combined Payment Certificate without duplicate transactions",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-157-T01 (undefined): US-157-T01: Completed Travel Tax emits stable original reference and one printable/downloadable Combined Payment Certificate without duplicate transactions"
  },
  {
    "acceptanceId": "US-158-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open permitted Payments & Activity after Travel Tax and find original transaction/document by date/reference",
    "expectedResult": "Travel Tax payer history opens the same stored receipt and automatically generated certificate after verified sign-in.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-158-T01: Signed-in payer history opens the stored Travel Tax transaction and its automatic Combined Payment Certificate",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-158-T01 (undefined): US-158-T01: Signed-in payer history opens the stored Travel Tax transaction and its automatic Combined Payment Certificate"
  },
  {
    "acceptanceId": "US-165-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Complete Travel Tax journey on mobile and desktop with EN/BN, keyboard, Back and receipt",
    "expectedResult": "Passenger controls, confirmation, Back, payment and receipt fit mobile and retain the chosen language.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-165-T01: Travel Tax Combined Payment Certificate renders cleanly in EN and BN while retaining selected language",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-165-T01 (undefined): US-165-T01: Travel Tax Combined Payment Certificate renders cleanly in EN and BN while retaining selected language"
  },
  {
    "acceptanceId": "US-167-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No duplicate Overview/TIN tabs, detached Account card or invented source values",
    "expectedResult": "No duplicate Overview/TIN tabs, detached Account card or invented source values",
    "route": "/profile (24-field Taxpayer Profile & Masking)",
    "role": "signed-in taxpayer",
    "fixture": "DEMO_USER_RECORDS (User1 & User3 unlinked)",
    "locale": "EN & BN",
    "state": "profile fields, masking & linked registration",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "US-167-T02: No duplicate Overview/TIN tabs, detached Account card or invented source values",
    "domain": "Taxpayer Profile (24 Fields & Masking)",
    "matchedBehavior": "profile-24-fields-masking",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/profile/profile.test.tsx directly exercises US-167-T02 (undefined): US-167-T02: No duplicate Overview/TIN tabs, detached Account card or invented source values"
  },
  {
    "acceptanceId": "US-168-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "In walk-in Other Tax leave payer TIN empty then optionally enter validated 12-digit payer TIN, complete payment and later find it after verified sign-in",
    "expectedResult": "Optional payer TIN: empty is allowed; if supplied, check 12-digit format and TIN match. Store separately from recipient. After account ownership is established at sign-in, show original transaction in payer history; never grant access based on a typed TIN alone.",
    "route": "/all-taxes (Walk-in Other Tax — optional payer TIN)",
    "role": "guest -> signed-in taxpayer",
    "fixture": "walkin session + optional payer TIN 882349102384",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on verified sign-in",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-optional-payer-tin-claim",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-168-T01 (undefined): US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on ver..."
  },
  {
    "acceptanceId": "US-168-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject invalid payer TIN but never force it, and do not grant account history by typed TIN alone",
    "expectedResult": "Reject invalid payer TIN but never force it, and do not grant account history by typed TIN alone",
    "route": "/all-taxes (Walk-in Other Tax — invalid optional payer TIN)",
    "role": "guest",
    "fixture": "walkin session + invalid payer TIN rejection",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-optional-payer-tin-negative",
    "browserScenarios": [
      "B04-all-tax-walkin"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-168-T02 (undefined): US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone"
  },
  {
    "acceptanceId": "US-168-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recover payer TIN lookup failure and continue permitted walk-in; later authenticated claim only",
    "expectedResult": "Recover payer TIN lookup failure and continue permitted walk-in; later authenticated claim only",
    "route": "/all-taxes (Walk-in Other Tax — payer TIN recovery & claim deferral)",
    "role": "guest -> signed-in taxpayer",
    "fixture": "walkin session + deferred verified claim",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "walkin-optional-payer-tin-recovery",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-168-T03 (undefined): US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in"
  },
  {
    "acceptanceId": "US-169-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open logged-in ledger and list recorded payments, receipts, auto certificates and available genuine credit documents; view/print/download permitted items",
    "expectedResult": "The account displays its recorded ledger, tax/payment history, receipts, automatic certificates for every completed payment, and genuine official certificates when available. Allow viewing, printing and downloading the permitted documents.",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-169-T01: Logged-in ledger and history surface recorded payments, receipts, and available auto certificates",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "event-financial-ledger",
    "browserScenarios": [
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-169-T01 (undefined): US-169-T01: Logged-in ledger and history surface recorded payments, receipts, and available auto certificates"
  },
  {
    "acceptanceId": "US-169-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Never show unavailable government certificate as existing or leak another account's ledger",
    "expectedResult": "Never show unavailable government certificate as existing or leak another account's ledger",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-169-T02: Event ledger keeps unavailable official postings unverified and never leaks foreign scope events",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "event-financial-ledger",
    "browserScenarios": [
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-169-T02 (undefined): US-169-T02: Event ledger keeps unavailable official postings unverified and never leaks foreign scope events"
  },
  {
    "acceptanceId": "US-172-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "On homepage Find a payment record search by challan, token and transaction reference; open permitted result/receipt/certificate",
    "expectedResult": "Homepage search by challan, token or transaction reference opens only public/permitted payment status, receipt and corresponding automatically generated certificate. Private records require existing authorization.",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-172-T01: Homepage Find a payment record lookup searches by challan, token, and transactionRef while isolating private records",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-172-T01 (undefined): US-172-T01: Homepage Find a payment record lookup searches by challan, token, and transactionRef while isolating private records"
  },
  {
    "acceptanceId": "US-172-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Unmatched or restricted reference must show safe no-match or authorization state, not private history",
    "expectedResult": "Unmatched or restricted reference must show safe no-match or authorization state, not private history",
    "route": "/history & /ledger (Payments, Received & Activity)",
    "role": "signed-in taxpayer",
    "fixture": "INITIAL_TRANSACTIONS & scoped ledger fixtures",
    "locale": "EN & BN",
    "state": "history tabs, filters, received redaction & export",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "US-172-T02: Unmatched or restricted payment reference shows safe no-match or authorization state without exposing private history",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "home-banner-shell-copy",
    "browserScenarios": [
      "A10-Home2-copy-A06"
    ],
    "rationale": "Dedicated flat assertion in src/features/history/history.test.tsx directly exercises US-172-T02 (undefined): US-172-T02: Unmatched or restricted payment reference shows safe no-match or authorization state without exposing private history"
  },
  {
    "acceptanceId": "US-172-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Retry lookup after timeout preserving entered reference and original layout",
    "expectedResult": "Retry lookup after timeout preserving entered reference and original layout",
    "route": "/ (Home2 Desktop & Mobile)",
    "role": "guest | public visitor",
    "fixture": "INITIAL_TRANSACTIONS & CMS banners/logos",
    "locale": "EN & BN",
    "state": "public Home2 & reference lookup",
    "testFile": "src/features/home/home.test.tsx",
    "assertionKey": "US-172-T03: Retry record lookup after timeout preserves entered reference and original Home2 layout",
    "domain": "Home2 Carousel, Brand Assets & Reference Lookup",
    "matchedBehavior": "record-lookup",
    "browserScenarios": [
      "A10-Home2-copy-A06",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Dedicated flat assertion in src/features/home/home.test.tsx directly exercises US-172-T03 (undefined): US-172-T03: Retry record lookup after timeout preserves entered reference and original Home2 layout"
  },
  {
    "acceptanceId": "US-173-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After completed Return/Other/combined/Travel/Pay Again transactions inspect exactly one automatic payment certificate; View, Print and actual PDF Download",
    "expectedResult": "Every completed transaction has one automatically generated Sohojkor Payment Certificate based on its recorded payment data. It shows the same reference, date, payer and beneficiaries, itemized heads/years or travel/passenger data, amounts and total as the saved record and receipt. View, Print and Download PDF are available on the confirmation screen and permitted history/search views. Combined payments produce one certificate; replays reuse it, while a new Pay Again transaction receives its own certificate. No internal test or technical status labels appear in the UI or generated document.",
    "route": "/certificates & ReceiptModal (Documents & PDF/Print)",
    "role": "signed-in taxpayer | guest",
    "fixture": "reconciled Completed & OTC Pending fixtures",
    "locale": "EN & BN",
    "state": "receipt, Payment Certificate, print & PDF export",
    "testFile": "src/features/certificates/certificates.test.tsx",
    "assertionKey": "US-173-T01: Return, combined, Travel, and Pay Again parents each emit one clean Sohojkor Payment Certificate without internal status labels",
    "domain": "Combined Payment Certificates & Challan Lookup",
    "matchedBehavior": "certificate-a4-export",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Dedicated flat assertion in src/features/certificates/certificates.test.tsx directly exercises US-173-T01 (undefined): US-173-T01: Return, combined, Travel, and Pay Again parents each emit one clean Sohojkor Payment Certificate without internal status labels"
  },
  {
    "acceptanceId": "US-181-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Write 20+ character multiline Bangla/English remarks in a permitted guest and signed-in payment, including blank optional case, then complete and view original document.",
    "expectedResult": "Correct full text persists and displays without truncation.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-181-T01: Multiline 20+ char English and Bangla payment remarks persist intact without silent truncation",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "stage3-preview-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-181-T01 (undefined): US-181-T01: Multiline 20+ char English and Bangla payment remarks persist intact without silent truncation"
  },
  {
    "acceptanceId": "US-181-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Paste Unicode, markup and long text; attempt financial field alteration through comments.",
    "expectedResult": "Inert escaped text, preserved existing payment validation and usable consistent size/error handling; no arbitrary 20-character restriction.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-181-T02: Unicode, literal HTML/script markup, and >450-char limits render safely as plain text without altering structured amount",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "stage3-preview-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-181-T02 (undefined): US-181-T02: Unicode, literal HTML/script markup, and >450-char limits render safely as plain text without altering structured amount"
  },
  {
    "acceptanceId": "US-181-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter remarks, Back/Edit, Save Draft, refresh/reopen, resume and Pay Again; retry after network loss.",
    "expectedResult": "Original and new transaction remark versions remain separately correct, owner boundaries intact and no duplicate payment.",
    "route": "/all-taxes (All Tax & Return modal flow)",
    "role": "signed-in taxpayer | guest",
    "fixture": "ALL_TAX_CATALOGUE & scoped domain store",
    "locale": "EN & BN",
    "state": "payment entry, preview, channel & receipt",
    "testFile": "src/features/payments/payments.test.tsx",
    "assertionKey": "US-181-T03: Remarks survive roundtrip draft/edit/retry cleanly while keeping original completed challan immutable",
    "domain": "Core Payments (Tax with Return & Other Tax)",
    "matchedBehavior": "stage3-preview-validation",
    "browserScenarios": [
      "B04-all-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Dedicated flat assertion in src/features/payments/payments.test.tsx directly exercises US-181-T03 (undefined): US-181-T03: Remarks survive roundtrip draft/edit/retry cleanly while keeping original completed challan immutable"
  },
  {
    "acceptanceId": "US-167-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Sign into User1 existing profile, inspect one page and top summary plus all code-defined certificate fields and actions",
    "expectedResult": "Keep a single profile view, without Overview or TIN & Certificate tabs or a detached Account card. Reuse the already supplied User1 TIN certificate/registration fields exactly and reflect them in Office. Keep the existing actions. The top summary keeps TIN type, Tax Circle, Registered since and Last login in the same row. Do not invent taxpayer information; do not confuse a deployed screen with verified between Sohojkor and Office readback.",
    "route": "/profile (24-field Citizen Profile & masking)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Taxpayer Profile (24 Fields & Masking)",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "US-167-T01: Single User1 profile view renders top summary row and all 24 certificate fields without Overview or TIN tabs",
    "domain": "Taxpayer Profile (24 Fields & Masking)",
    "matchedBehavior": "profile-24-fields-masking",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/profile/profile.test.tsx verifies US-167-T01: US-167-T01: Single User1 profile view renders top summary row and all 24 certificate fields without Overview or TIN tabs"
  },
  {
    "acceptanceId": "US-167-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload profile from authorized SQL after error, retaining masked eye/copy controls",
    "expectedResult": "Reload profile from authorized SQL after error, retaining masked eye/copy controls",
    "route": "/profile (24-field Citizen Profile & masking)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Taxpayer Profile (24 Fields & Masking)",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "US-167-T03: Reloading profile after recovery restores masked values and retains eye reveal and copy controls",
    "domain": "Taxpayer Profile (24 Fields & Masking)",
    "matchedBehavior": "profile-24-fields-masking",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/profile/profile.test.tsx verifies US-167-T03: US-167-T03: Reloading profile after recovery restores masked values and retains eye reveal and copy controls"
  },
  {
    "acceptanceId": "F-015-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reload profile from authorized SQL after error, retaining masked eye/copy controls.",
    "expectedResult": "Reload profile from authorized SQL after error, retaining masked eye/copy controls",
    "route": "/profile (24-field Citizen Profile & masking)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Taxpayer Profile (24 Fields & Masking)",
    "testFile": "src/features/profile/profile.test.tsx",
    "assertionKey": "F-015-T03: Profile reload after transient failure restores masked sensitive fields and preserves eye and copy buttons",
    "domain": "Taxpayer Profile (24 Fields & Masking)",
    "matchedBehavior": "profile-24-fields-masking",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B08-ledger-profile-certificates"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/profile/profile.test.tsx verifies F-015-T03: F-015-T03: Profile reload after transient failure restores masked sensitive fields and preserves eye and copy buttons"
  },
  {
    "acceptanceId": "F-071-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Failed/pending/other-user payment cannot be cloned as authorized completed original.",
    "expectedResult": "Failed/pending/other-user payment cannot be cloned as authorized completed original.",
    "route": "/history (UnifiedPaymentTable, filters & CSV export)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Payment History, Financial Ledger & Pay Again",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-071-T02: Failed, pending, or other-user payments cannot be cloned as authorized completed Pay Again originals",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/history/history.test.tsx verifies F-071-T02: F-071-T02: Failed, pending, or other-user payments cannot be cloned as authorized completed Pay Again originals"
  },
  {
    "acceptanceId": "F-072-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From one completed payment row select Pay Again, clone entire prior batch into existing editable form, change/add/remove rows, supply required noncurrent AY and create a new transaction.",
    "expectedResult": "Clone + add/remove/edit Pay Again payment lines",
    "route": "/history (UnifiedPaymentTable, filters & CSV export)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Payment History, Financial Ledger & Pay Again",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-072-T01: Pay Again clones entire completed batch into editable lines supporting edit, add, remove, and noncurrent AY entry",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/history/history.test.tsx verifies F-072-T01: F-072-T01: Pay Again clones entire completed batch into editable lines supporting edit, add, remove, and noncurrent AY entry"
  },
  {
    "acceptanceId": "F-072-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Require explicit noncurrent AY and reject stale owner/original reference; never overwrite past paid record.",
    "expectedResult": "Require explicit noncurrent AY and reject stale owner/original reference; never overwrite past paid record",
    "route": "/history (UnifiedPaymentTable, filters & CSV export)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Payment History, Financial Ledger & Pay Again",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-072-T02: Pay Again requires explicit noncurrent AY, rejects stale owner reference, and keeps original paid record immutable",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/history/history.test.tsx verifies F-072-T02: F-072-T02: Pay Again requires explicit noncurrent AY, rejects stale owner reference, and keeps original paid record immutable"
  },
  {
    "acceptanceId": "F-072-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Close and reopen editable repeat before submitting; preserve changed values and immutable original.",
    "expectedResult": "Close and reopen editable repeat before submitting; preserve changed values and immutable original",
    "route": "/history (UnifiedPaymentTable, filters & CSV export)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Payment History, Financial Ledger & Pay Again",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-072-T03: Closing and reopening editable Pay Again repeat draft preserves changed values and immutable original",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/history/history.test.tsx verifies F-072-T03: F-072-T03: Closing and reopening editable Pay Again repeat draft preserves changed values and immutable original"
  },
  {
    "acceptanceId": "F-073-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Pay Again a complete batch covering current AY and one prior/upcoming AY; inspect prefill and required reentry per line.",
    "expectedResult": "Only current approved AY defaults; every noncurrent AY must be explicitly chosen before submission.",
    "route": "/history (UnifiedPaymentTable, filters & CSV export)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Payment History, Financial Ledger & Pay Again",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-073-T01: Pay Again batch with current AY and noncurrent AY defaults only current AY and flags noncurrent lines for explicit choice",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/history/history.test.tsx verifies F-073-T01: F-073-T01: Pay Again batch with current AY and noncurrent AY defaults only current AY and flags noncurrent lines for explicit choice"
  },
  {
    "acceptanceId": "F-073-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Stale prior/upcoming AY cannot silently autofill or submit; valid current AY stays editable.",
    "expectedResult": "Stale prior/upcoming AY cannot silently autofill or submit; valid current AY stays editable.",
    "route": "/history (UnifiedPaymentTable, filters & CSV export)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Payment History, Financial Ledger & Pay Again",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-073-T02: Stale prior or upcoming AY never silently autofills while valid current AY stays editable",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/history/history.test.tsx verifies F-073-T02: F-073-T02: Stale prior or upcoming AY never silently autofills while valid current AY stays editable"
  },
  {
    "acceptanceId": "F-073-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return to edit to supply each missing AY without resetting other cloned lines.",
    "expectedResult": "Return to edit to supply each missing AY without resetting other cloned lines.",
    "route": "/history (UnifiedPaymentTable, filters & CSV export)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Payment History, Financial Ledger & Pay Again",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-073-T03: Returning to edit missing AY supplies each required AY without resetting other cloned lines",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/history/history.test.tsx verifies F-073-T03: F-073-T03: Returning to edit missing AY supplies each required AY without resetting other cloned lines"
  },
  {
    "acceptanceId": "F-138-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Click Pay Again on an individual completed payment row, inspect full editable original batch and submit a new one.",
    "expectedResult": "Individual payment-row Pay Again action with full original batch reconstruction",
    "route": "/history (UnifiedPaymentTable, filters & CSV export)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Payment History, Financial Ledger & Pay Again",
    "testFile": "src/features/history/history.test.tsx",
    "assertionKey": "F-138-T01: Individual completed payment row Pay Again reconstructs full original batch for new submission",
    "domain": "Payment History, Financial Ledger & Pay Again",
    "matchedBehavior": "history-pay-again-batch-clone",
    "browserScenarios": [
      "B06-history-receipts"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/history/history.test.tsx verifies F-138-T01: F-138-T01: Individual completed payment row Pay Again reconstructs full original batch for new submission"
  },
  {
    "acceptanceId": "F-122-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Run existing core payment/search/receipt journeys on phone and desktop in EN/BN, preserving bottom nav/Pay/Help.",
    "expectedResult": "Preserve responsive desktop/mobile and EN/BN screen, including mobile bottom navigation, floating Pay action and top-right Help icon",
    "route": "/, /dashboard, /history (320..1920px responsive shell & dialogs)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Responsive Shell, Keyboard Accessibility & Typography",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-122-T01: Desktop left rail and mobile bottom nav with floating Pay and top-right Help render cleanly in EN and BN",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "responsive-shell-typography",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "A10-Home2-copy-A06"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/dashboard/dashboardShellParity.test.tsx verifies F-122-T01: F-122-T01: Desktop left rail and mobile bottom nav with floating Pay and top-right Help render cleanly in EN and BN"
  },
  {
    "acceptanceId": "F-122-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Ensure no missing mobile footer, removed control, clipped input or unexpected desktop redesign.",
    "expectedResult": "Ensure no missing mobile footer, removed control, clipped input or unexpected desktop redesign",
    "route": "/, /dashboard, /history (320..1920px responsive shell & dialogs)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Responsive Shell, Keyboard Accessibility & Typography",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-122-T02: Responsive desktop and mobile shell preserve mobile footer dock, header controls, and V1 rail without clipped controls",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "responsive-shell-typography",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "A10-Home2-copy-A06"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/dashboard/dashboardShellParity.test.tsx verifies F-122-T02: F-122-T02: Responsive desktop and mobile shell preserve mobile footer dock, header controls, and V1 rail without clipped controls"
  },
  {
    "acceptanceId": "F-122-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Rotate/resize during form and recover input/focus and safe areas.",
    "expectedResult": "Rotate/resize during form and recover input/focus and safe areas",
    "route": "/, /dashboard, /history (320..1920px responsive shell & dialogs)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Responsive Shell, Keyboard Accessibility & Typography",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-122-T03: Switching between mobile and desktop viewport shells preserves active route, skip link, and main landmark focus target",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "keyboard-a11y",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/dashboard/dashboardShellParity.test.tsx verifies F-122-T03: F-122-T03: Switching between mobile and desktop viewport shells preserves active route, skip link, and main landmark focus target"
  },
  {
    "acceptanceId": "F-123-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Navigate representative forms/modal/errors entirely by keyboard and assistive roles in EN and BN.",
    "expectedResult": "Keep existing keyboard, focus and modal behavior usable on desktop and mobile.",
    "route": "/, /dashboard, /history (320..1920px responsive shell & dialogs)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Responsive Shell, Keyboard Accessibility & Typography",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-123-T01: Representative dialogs, navigation landmarks, and tabs expose keyboard-accessible ARIA roles in EN and BN",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "keyboard-a11y",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/dashboard/dashboardShellParity.test.tsx verifies F-123-T01: F-123-T01: Representative dialogs, navigation landmarks, and tabs expose keyboard-accessible ARIA roles in EN and BN"
  },
  {
    "acceptanceId": "F-123-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Focus must not trap outside approved modal, hide error or skip required control.",
    "expectedResult": "Focus must not trap outside approved modal, hide error or skip required control",
    "route": "/, /dashboard, /history (320..1920px responsive shell & dialogs)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Responsive Shell, Keyboard Accessibility & Typography",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-123-T02: Modal dialogs declare aria-modal and labelled title while keeping error states and required actions accessible",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "keyboard-a11y",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/dashboard/dashboardShellParity.test.tsx verifies F-123-T02: F-123-T02: Modal dialogs declare aria-modal and labelled title while keeping error states and required actions accessible"
  },
  {
    "acceptanceId": "F-123-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open/close modal with Escape/back and verify return focus and retained form data.",
    "expectedResult": "Open/close modal with Escape/back and verify return focus and retained form data",
    "route": "/, /dashboard, /history (320..1920px responsive shell & dialogs)",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Responsive Shell, Keyboard Accessibility & Typography",
    "testFile": "src/features/dashboard/dashboardShellParity.test.tsx",
    "assertionKey": "F-123-T03: Closing modal overlay keeps underlying workspace landmark and form inputs intact for focus return",
    "domain": "Responsive Shell, Keyboard Accessibility & Typography",
    "matchedBehavior": "keyboard-a11y",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/dashboard/dashboardShellParity.test.tsx verifies F-123-T03: F-123-T03: Closing modal overlay keeps underlying workspace landmark and form inputs intact for focus return"
  },
  {
    "acceptanceId": "F-082-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Delay/replay notification delivery and show B notice once, preserving acknowledgement state.",
    "expectedResult": "Delay/replay notification delivery and show B notice once, preserving acknowledgement state.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "In-App Notifications & Unified Activity",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "F-082-T03: Delayed or replayed notification delivery deduplicates notice B and preserves acknowledgement state",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/account/account.test.tsx verifies F-082-T03: F-082-T03: Delayed or replayed notification delivery deduplicates notice B and preserves acknowledgement state"
  },
  {
    "acceptanceId": "F-083-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject incorrect OTP; never let demonstration OTP authenticate a production account or reveal another account's notices.",
    "expectedResult": "Reject incorrect OTP; never let demonstration OTP authenticate a production account or reveal another account's notices",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "In-App Notifications & Unified Activity",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "F-083-T02: Incorrect OTP is rejected and never authenticates or reveals another account notices",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/account/account.test.tsx verifies F-083-T02: F-083-T02: Incorrect OTP is rejected and never authenticates or reveals another account notices"
  },
  {
    "acceptanceId": "F-084-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open received-payment popup, acknowledge once, refresh/relogin and inspect item in Notifications history.",
    "expectedResult": "Keep one popup visible at a time; acknowledge/next advances to the following unseen notice and persists read state. Reopening the account does not replay acknowledged notices.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "recipient taxpayer",
    "fixture": "User1 recipient (882349102384) · SOHO-2026-66201 from masked 445*********",
    "locale": "EN & BN",
    "state": "In-App Notifications & Unified Activity",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "F-084-T01: Received-payment popup advances sequentially on acknowledge and does not replay once read state is persisted",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/account/account.test.tsx verifies F-084-T01: F-084-T01: Received-payment popup advances sequentially on acknowledge and does not replay once read state is persisted"
  },
  {
    "acceptanceId": "F-084-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Previously acknowledged popup must not replay or disappear from historical list.",
    "expectedResult": "Previously acknowledged popup must not replay or disappear from historical list",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "In-App Notifications & Unified Activity",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "F-084-T02: Previously acknowledged popup does not replay while remaining present in historical notifications list",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/account/account.test.tsx verifies F-084-T02: F-084-T02: Previously acknowledged popup does not replay while remaining present in historical notifications list"
  },
  {
    "acceptanceId": "F-084-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Simulate interrupted acknowledgement and reconcile single saved read state.",
    "expectedResult": "Simulate interrupted acknowledgement and reconcile single saved read state",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "In-App Notifications & Unified Activity",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "F-084-T03: Interrupted acknowledgement reconciles idempotently to a single persisted read state",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/account/account.test.tsx verifies F-084-T03: F-084-T03: Interrupted acknowledgement reconciles idempotently to a single persisted read state"
  },
  {
    "acceptanceId": "F-085-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After permission revoked/unrelated account, deep link must show inaccessible state and not leak detail.",
    "expectedResult": "After permission revoked/unrelated account, deep link must show inaccessible state and not leak detail",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "In-App Notifications & Unified Activity",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "F-085-T02: Cross-account or revoked notification deep link fails closed without leaking another taxpayer details",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/account/account.test.tsx verifies F-085-T02: F-085-T02: Cross-account or revoked notification deep link fails closed without leaking another taxpayer details"
  },
  {
    "acceptanceId": "F-085-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return from deep-linked view, keep read state and list position.",
    "expectedResult": "Return from deep-linked view, keep read state and list position",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "In-App Notifications & Unified Activity",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "F-085-T03: Returning from deep-linked notification view preserves read state and notification list ordering",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/account/account.test.tsx verifies F-085-T03: F-085-T03: Returning from deep-linked notification view preserves read state and notification list ordering"
  },
  {
    "acceptanceId": "F-086-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Try an event belonging to a different account; exclude it and avoid duplicate event entries.",
    "expectedResult": "Try an event belonging to a different account; exclude it and avoid duplicate event entries",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "In-App Notifications & Unified Activity",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "F-086-T02: Unified notification reconciliation excludes cross-account events and deduplicates repeated entries",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/account/account.test.tsx verifies F-086-T02: F-086-T02: Unified notification reconciliation excludes cross-account events and deduplicates repeated entries"
  },
  {
    "acceptanceId": "F-087-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh after late synchronized correction/report decision and recover unchanged history and new event once.",
    "expectedResult": "Refresh after late synchronized correction/report decision and recover unchanged history and new event once.",
    "route": "/notifications & FirstLoginNoticeDialog",
    "role": "authenticated taxpayer",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "In-App Notifications & Unified Activity",
    "testFile": "src/features/account/account.test.tsx",
    "assertionKey": "F-087-T03: Refreshing after late synchronized correction or report decision retains prior history and records new event once",
    "domain": "In-App Notifications & Unified Activity",
    "matchedBehavior": "notification-reconcile-isolation",
    "browserScenarios": [
      "B05-auth-otp-notices",
      "B09-account-isolation-notice-deferral"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/account/account.test.tsx verifies F-087-T03: F-087-T03: Refreshing after late synchronized correction or report decision retains prior history and records new event once"
  },
  {
    "acceptanceId": "US-057-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "As guest open Report a problem, select issue type, enter details, review and submit through an existing approved intake; receive tracking reference",
    "expectedResult": "Save the report with a reference so the existing Office team can view it.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "guest | walk-in payer",
    "fixture": "Guest Walk-In (unauthenticated) + User1 (882349102384) / User2 (112233445566)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-057-T01: Guest Report a problem intake validates issue details and returns a tracking reference",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies US-057-T01: US-057-T01: Guest Report a problem intake validates issue details and returns a tracking reference"
  },
  {
    "acceptanceId": "US-057-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject empty/too-short description and duplicate submission; do not substitute unsolicited-payment correction flow",
    "expectedResult": "Reject empty/too-short description and duplicate submission; do not substitute unsolicited-payment correction flow",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "recipient taxpayer",
    "fixture": "User1 recipient (882349102384) · SOHO-2026-66201 from masked 445*********",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-057-T02: Report a problem rejects empty or short description and keeps public intake distinct from unsolicited-payment flow",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies US-057-T02: US-057-T02: Report a problem rejects empty or short description and keeps public intake distinct from unsolicited-payment flow"
  },
  {
    "acceptanceId": "US-057-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "After post timeout retry safely, retrieve same case rather than create duplicate",
    "expectedResult": "After post timeout retry safely, retrieve same case rather than create duplicate",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-057-T03: Retrying public incident report after timeout recovers idempotently with one single tracking reference",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies US-057-T03: US-057-T03: Retrying public incident report after timeout recovers idempotently with one single tracking reference"
  },
  {
    "acceptanceId": "US-140-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Update existing service guide through approved content owner and show its last-updated date to public",
    "expectedResult": "Existing content editors can update the guide text and its last-updated date.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-140-T01: Published public user guide displays approved content and source-backed last-updated date",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies US-140-T01: US-140-T01: Published public user guide displays approved content and source-backed last-updated date"
  },
  {
    "acceptanceId": "US-140-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not mark edited content published before authorized CMS action",
    "expectedResult": "Do not mark edited content published before authorized CMS action",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-140-T02: Public content integrity enforces published approved version metadata without draft publication markers",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies US-140-T02: US-140-T02: Public content integrity enforces published approved version metadata without draft publication markers"
  },
  {
    "acceptanceId": "US-140-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Recover CMS edit conflict and retain last published guide date/version",
    "expectedResult": "Recover CMS edit conflict and retain last published guide date/version",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "US-140-T03: Recovering from guide edit conflict retains last published guide version and last-updated date",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies US-140-T03: US-140-T03: Recovering from guide edit conflict retains last published guide version and last-updated date"
  },
  {
    "acceptanceId": "F-002-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "As guest open public catalogue and guidance, browse payment services and approved help links without sign-in.",
    "expectedResult": "Public discovery available; general public support reporting US-057 is separately UNVERIFIED until existing intake contract verified.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "guest | walk-in payer",
    "fixture": "Guest Walk-In (unauthenticated) + User1 (882349102384) / User2 (112233445566)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-002-T01: Guest opens public guides and catalogue without sign-in to browse payment services and approved NBR help links",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-002-T01: F-002-T01: Guest opens public guides and catalogue without sign-in to browse payment services and approved NBR help links"
  },
  {
    "acceptanceId": "F-002-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not substitute F-094 unwanted-payment case for general help report or add new service.",
    "expectedResult": "Do not substitute F-094 unwanted-payment case for general help report or add new service.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-002-T02: Public help discovery keeps general support separate from F-094 unsolicited-payment correction route",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-002-T02: F-002-T02: Public help discovery keeps general support separate from F-094 unsolicited-payment correction route"
  },
  {
    "acceptanceId": "F-002-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Retry failed guidance route; maintain guest navigation.",
    "expectedResult": "Retry failed guidance route; maintain guest navigation.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "guest | walk-in payer",
    "fixture": "Guest Walk-In (unauthenticated) + User1 (882349102384) / User2 (112233445566)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-002-T03: Invalid guidance route parameter recovers safely to default All Tax Payments guide for guest navigation",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-002-T03: F-002-T03: Invalid guidance route parameter recovers safely to default All Tax Payments guide for guest navigation"
  },
  {
    "acceptanceId": "F-139-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Missing translation, dead link or outdated step fails without altering code path.",
    "expectedResult": "Missing translation, dead link or outdated step fails without altering code path.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-139-T02: Public content integrity validator verifies EN/BN completeness and valid internal routes across all guides",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-139-T02: F-139-T02: Public content integrity validator verifies EN/BN completeness and valid internal routes across all guides"
  },
  {
    "acceptanceId": "F-140-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No fabricated tax guidance or contradictory payment terminology.",
    "expectedResult": "No fabricated tax guidance or contradictory payment terminology.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-140-T02: Public FAQ and glossary avoid fabricated tax guarantees and keep payment terminology consistent in EN and BN",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-140-T02: F-140-T02: Public FAQ and glossary avoid fabricated tax guarantees and keep payment terminology consistent in EN and BN"
  },
  {
    "acceptanceId": "F-141-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not include broken/unsupported official-looking links or private contact values.",
    "expectedResult": "Do not include broken/unsupported official-looking links or private contact values",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-141-T02: Official resources expose only verified NBR helpline and portal URL without private taxpayer contact values",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "legal-disclosure-incident",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-141-T02: F-141-T02: Official resources expose only verified NBR helpline and portal URL without private taxpayer contact values"
  },
  {
    "acceptanceId": "F-141-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return from external link and continue public Help without forced sign-in.",
    "expectedResult": "Return from external link and continue public Help without forced sign-in",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-141-T03: Returning from external NBR resource link keeps public Help and Resources open without forced sign-in",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-141-T03: F-141-T03: Returning from external NBR resource link keeps public Help and Resources open without forced sign-in"
  },
  {
    "acceptanceId": "F-142-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not promise unsupported government issuance or expose personal data in public text.",
    "expectedResult": "Do not promise unsupported government issuance or expose personal data in public text",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-142-T02: Public legal disclosures state prototype non-settlement scope and expose zero personal taxpayer data",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-142-T02: F-142-T02: Public legal disclosures state prototype non-settlement scope and expose zero personal taxpayer data"
  },
  {
    "acceptanceId": "F-143-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Open guide content from public site and check displayed last-updated date against current approved guide revision.",
    "expectedResult": "Source-backed update date displayed for maintained guide without fake/current-date substitution.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-143-T01: Public user guide renders fixed source-backed CONTENT_LAST_UPDATED date rather than runtime clock substitution",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-143-T01: F-143-T01: Public user guide renders fixed source-backed CONTENT_LAST_UPDATED date rather than runtime clock substitution"
  },
  {
    "acceptanceId": "F-143-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not show timestamp unrelated to version or expose draft CMS changes.",
    "expectedResult": "Do not show timestamp unrelated to version or expose draft CMS changes.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-143-T02: Public guide and legal metadata exclude unrelated timestamps and draft CMS markers",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-143-T02: F-143-T02: Public guide and legal metadata exclude unrelated timestamps and draft CMS markers"
  },
  {
    "acceptanceId": "F-143-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Refresh after real permitted guide update and retain correct version/date.",
    "expectedResult": "Refresh after real permitted guide update and retain correct version/date.",
    "route": "/guides, /faq, /legal & HelpChatDialog (#public-help-panel)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)",
    "locale": "EN & BN",
    "state": "Public Guidance, FAQ, Legal & Support",
    "testFile": "src/features/support/supportGuidance.test.tsx",
    "assertionKey": "F-143-T03: Reloading public guides retains consistent published version and update date across EN and BN",
    "domain": "Public Guidance, FAQ, Legal & Support",
    "matchedBehavior": "bilingual-guides-help",
    "browserScenarios": [
      "A02-A06-inner-shell-320-1280",
      "B10-home2-guidance-mobile-backdrop"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/support/supportGuidance.test.tsx verifies F-143-T03: F-143-T03: Reloading public guides retains consistent published version and update date across EN and BN"
  },
  {
    "acceptanceId": "US-146-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject missing nationality or invalid passport without silently changing country",
    "expectedResult": "Reject missing nationality or invalid passport without silently changing country",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-146-T02: Foreign passenger rejects missing nationality or invalid passport without silently altering chosen country",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-146-T02: Foreign passenger rejects missing nationality or invalid passport without silently altering chosen country"
  },
  {
    "acceptanceId": "US-146-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back to identity step and correct foreign nationality/passport",
    "expectedResult": "Back to identity step and correct foreign nationality/passport",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-146-T03: Returning to identity step lets user correct foreign nationality and passport while preserving name and DOB",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-146-T03: Returning to identity step lets user correct foreign nationality and passport while preserving name and DOB"
  },
  {
    "acceptanceId": "F-149-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "For foreign passenger choose nationality country, passport, name and birth date and continue.",
    "expectedResult": "Enter a foreign passenger passport and nationality country",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-149-T01: Foreign passenger form accepts valid foreign passport number, country from approved nationality list, full name, and DOB",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-149-T01: Foreign passenger form accepts valid foreign passport number, country from approved nationality list, full name, and DOB"
  },
  {
    "acceptanceId": "F-149-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject missing nationality or invalid passport without silently changing country.",
    "expectedResult": "Reject missing nationality or invalid passport without silently changing country",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-149-T02: Foreign passenger validation blocks unsupported nationality or masked passport without mutating nationality input",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-149-T02: Foreign passenger validation blocks unsupported nationality or masked passport without mutating nationality input"
  },
  {
    "acceptanceId": "F-149-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back to identity step and correct foreign nationality/passport.",
    "expectedResult": "Back to identity step and correct foreign nationality/passport",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-149-T03: Foreign passenger correction after validation error clears errors and retains valid passenger record",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-149-T03: Foreign passenger correction after validation error clears errors and retains valid passenger record"
  },
  {
    "acceptanceId": "US-147-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject impossible DOB or age based on current date instead of travel date",
    "expectedResult": "Reject impossible DOB or age based on current date instead of travel date",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-147-T02: Travel age validation rejects impossible future DOB, DOB after travel date, and age over 129 using travel date",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-147-T02: Travel age validation rejects impossible future DOB, DOB after travel date, and age over 129 using travel date"
  },
  {
    "acceptanceId": "US-147-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Change travel date and recalculate all dependent ages without losing passengers",
    "expectedResult": "Change travel date and recalculate all dependent ages without losing passengers",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-147-T03: Changing travel date across birthday boundaries recalculates every passenger age and tax without losing passengers",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-147-T03: Changing travel date across birthday boundaries recalculates every passenger age and tax without losing passengers"
  },
  {
    "acceptanceId": "US-148-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "View per-passenger Travel Tax amount and total in the current calculation explanation",
    "expectedResult": "I see the rate, any age-based reduction, each passenger amount and the final total, clearly labelled as example rates.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-148-T01: Travel preview renders illustrative age-based rate labels, per-passenger amounts, and combined total",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-148-T01: Travel preview renders illustrative age-based rate labels, per-passenger amounts, and combined total"
  },
  {
    "acceptanceId": "US-148-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Edit passenger age/route and recalculate shown amount transparently",
    "expectedResult": "Edit passenger age/route and recalculate shown amount transparently",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-148-T03: Editing passenger age band or route date recalculates breakdown transparently with accurate sum",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-148-T03: Editing passenger age band or route date recalculates breakdown transparently with accurate sum"
  },
  {
    "acceptanceId": "F-150-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter passenger DOB and actual travel date, verify age derived for that date including boundary birthdays.",
    "expectedResult": "Calculate a passenger’s age on the travel date",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-150-T01: Age on travel date maps 0-5 to exempt 0, 6-12 to half rate 500, and 13+ to adult rate 1000",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-150-T01: Age on travel date maps 0-5 to exempt 0, 6-12 to half rate 500, and 13+ to adult rate 1000"
  },
  {
    "acceptanceId": "F-150-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject impossible DOB or age based on current date instead of travel date.",
    "expectedResult": "Reject impossible DOB or age based on current date instead of travel date",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-150-T02: Travel details reject a travel date earlier than any confirmed passenger DOB",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-150-T02: Travel details reject a travel date earlier than any confirmed passenger DOB"
  },
  {
    "acceptanceId": "F-150-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Change travel date and recalculate all dependent ages without losing passengers.",
    "expectedResult": "Change travel date and recalculate all dependent ages without losing passengers",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-150-T03: Changing travel date updates every companion age simultaneously while retaining all passenger records",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-150-T03: Changing travel date updates every companion age simultaneously while retaining all passenger records"
  },
  {
    "acceptanceId": "F-151-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Inspect each Travel Tax passenger amount, source rate classification, age reduction and combined total for approved sample rate mapping.",
    "expectedResult": "Illustrative rate source and amount type are not misrepresented as verified government settlement; sums accurate.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-151-T01: Travel details and preview disclose illustrative rate provenance and never claim live official tax zone lookup",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-151-T01: Travel details and preview disclose illustrative rate provenance and never claim live official tax zone lookup"
  },
  {
    "acceptanceId": "F-151-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No unsupported official tax rate or automatic medical exemption is claimed.",
    "expectedResult": "No unsupported official tax rate or automatic medical exemption is claimed.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-151-T02: Medical exemption checkbox blocks automatic online rate relief and displays non-exemption warning",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-151-T02: Medical exemption checkbox blocks automatic online rate relief and displays non-exemption warning"
  },
  {
    "acceptanceId": "F-151-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Change age/date/route and recalculate accurately without stale passenger totals.",
    "expectedResult": "Change age/date/route and recalculate accurately without stale passenger totals.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-151-T03: Updating route mode or travel date recalculates multi-passenger totals without stale line amounts",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-151-T03: Updating route mode or travel date recalculates multi-passenger totals without stale line amounts"
  },
  {
    "acceptanceId": "US-149-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Duplicate passports or unconfirmed passenger must not proceed",
    "expectedResult": "Duplicate passports or unconfirmed passenger must not proceed",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-149-T02: Duplicate passport across confirmed passengers or unconfirmed checkboxes blocks Travel Tax submission",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-149-T02: Duplicate passport across confirmed passengers or unconfirmed checkboxes blocks Travel Tax submission"
  },
  {
    "acceptanceId": "US-149-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Remove/edit a passenger after review, update total and keep others",
    "expectedResult": "Remove/edit a passenger after review, update total and keep others",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-149-T03: Removing one passenger after review updates combined total and leaves remaining passengers intact",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-149-T03: Removing one passenger after review updates combined total and leaves remaining passengers intact"
  },
  {
    "acceptanceId": "US-150-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Edit or remove one passenger from an existing multi-person Travel Tax draft, then review updated list",
    "expectedResult": "I can edit/remove a passenger without duplicate entries; totals recalculate immediately.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-150-T01: Editing an existing passenger allows same passport on self without triggering duplicate passport error",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-150-T01: Editing an existing passenger allows same passport on self without triggering duplicate passport error"
  },
  {
    "acceptanceId": "US-150-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Cancel a removal/edit and restore prior valid passenger fields",
    "expectedResult": "Cancel a removal/edit and restore prior valid passenger fields",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-150-T03: Cancelling an in-progress passenger edit renders cancel-edit-passenger-btn and preserves prior confirmed list",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-150-T03: Cancelling an in-progress passenger edit renders cancel-edit-passenger-btn and preserves prior confirmed list"
  },
  {
    "acceptanceId": "US-151-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter same passport twice or omit mandatory passenger data; observe field errors before submitting",
    "expectedResult": "The form blocks duplicate passports, invalid dates and incomplete identity with a clear field-level explanation.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-151-T01: Passenger draft validator emits clear field-level errors for duplicate passport, bad DOB, and missing name",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-151-T01: Passenger draft validator emits clear field-level errors for duplicate passport, bad DOB, and missing name"
  },
  {
    "acceptanceId": "US-151-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No duplicate passport or incomplete passenger may be accepted",
    "expectedResult": "No duplicate passport or incomplete passenger may be accepted",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-151-T02: Incomplete passenger or duplicate passport cannot be accepted in validatePassengerDraft",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-151-T02: Incomplete passenger or duplicate passport cannot be accepted in validatePassengerDraft"
  },
  {
    "acceptanceId": "US-151-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Correct affected passport/field and proceed without reentering other passengers",
    "expectedResult": "Correct affected passport/field and proceed without reentering other passengers",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-151-T03: Correcting a duplicate passport to a distinct valid passport succeeds without re-entering existing companions",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-151-T03: Correcting a duplicate passport to a distinct valid passport succeeds without re-entering existing companions"
  },
  {
    "acceptanceId": "F-041-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Add two or more passengers, review each and confirm grouped Travel Tax payment.",
    "expectedResult": "Travel Tax taxpayer/passenger selection",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-041-T01: Travel passenger step renders Bangladeshi and Foreign segmented tabs and confirmed passenger context",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-041-T01: Travel passenger step renders Bangladeshi and Foreign segmented tabs and confirmed passenger context"
  },
  {
    "acceptanceId": "F-041-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject duplicate passport or invalid one-person total across passengers.",
    "expectedResult": "Reject duplicate passport or invalid one-person total across passengers",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-041-T02: Travel submission rejects duplicate passport and validates combined multi-passenger total equals sum of lines",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-041-T02: Travel submission rejects duplicate passport and validates combined multi-passenger total equals sum of lines"
  },
  {
    "acceptanceId": "F-041-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Edit passenger list then return to review without losing confirmations.",
    "expectedResult": "Edit passenger list then return to review without losing confirmations",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-041-T03: Editing one passenger invalidates only that edited passenger confirmation while preserving companion confirmations",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-041-T03: Editing one passenger invalidates only that edited passenger confirmation while preserving companion confirmations"
  },
  {
    "acceptanceId": "F-152-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Add multiple distinct Travel Tax passengers, confirm each and review combined total in one payment.",
    "expectedResult": "Add several passengers to one Travel Tax payment",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-152-T01: Multiple distinct passengers combine into one Travel Tax transaction payload with per-passenger line items",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-152-T01: Multiple distinct passengers combine into one Travel Tax transaction payload with per-passenger line items"
  },
  {
    "acceptanceId": "F-152-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Duplicate passports or unconfirmed passenger must not proceed.",
    "expectedResult": "Duplicate passports or unconfirmed passenger must not proceed",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-152-T02: Unconfirmed passenger checkbox prevents Travel submission even when all passport fields are valid",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-152-T02: Unconfirmed passenger checkbox prevents Travel submission even when all passport fields are valid"
  },
  {
    "acceptanceId": "F-152-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Remove/edit a passenger after review, update total and keep others.",
    "expectedResult": "Remove/edit a passenger after review, update total and keep others",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-152-T03: Removing a passenger after review recalculates total and keeps other passengers confirmed",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-152-T03: Removing a passenger after review recalculates total and keeps other passengers confirmed"
  },
  {
    "acceptanceId": "F-153-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Edit or remove one passenger from an existing multi-person Travel Tax draft, then review updated list.",
    "expectedResult": "Edit or remove a passenger before confirming",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-153-T01: Travel passenger rail allows editing and removing confirmed passengers before continuing to Stage 2",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-153-T01: Travel passenger rail allows editing and removing confirmed passengers before continuing to Stage 2"
  },
  {
    "acceptanceId": "F-153-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Removing one must not erase another or leave stale total.",
    "expectedResult": "Removing one must not erase another or leave stale total",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-153-T02: Removing one companion from a 3-passenger group keeps the remaining 2 passengers and exact subtotal",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-153-T02: Removing one companion from a 3-passenger group keeps the remaining 2 passengers and exact subtotal"
  },
  {
    "acceptanceId": "F-153-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Cancel a removal/edit and restore prior valid passenger fields.",
    "expectedResult": "Cancel a removal/edit and restore prior valid passenger fields",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-153-T03: Cancelling an add-another entry renders cancel-adding-passenger-btn without disturbing confirmed passengers",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-153-T03: Cancelling an add-another entry renders cancel-adding-passenger-btn without disturbing confirmed passengers"
  },
  {
    "acceptanceId": "F-154-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter same passport twice or omit mandatory passenger data; observe field errors before submitting.",
    "expectedResult": "Prevent duplicate passports and incomplete passengers",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-154-T01: Duplicate passport detection strips punctuation and case differences to prevent duplicates",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-154-T01: Duplicate passport detection strips punctuation and case differences to prevent duplicates"
  },
  {
    "acceptanceId": "F-154-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No duplicate passport or incomplete passenger may be accepted.",
    "expectedResult": "No duplicate passport or incomplete passenger may be accepted",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-154-T02: Incomplete BD passenger that has not run passport check is blocked before confirmation",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-154-T02: Incomplete BD passenger that has not run passport check is blocked before confirmation"
  },
  {
    "acceptanceId": "F-154-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Correct affected passport/field and proceed without reentering other passengers.",
    "expectedResult": "Correct affected passport/field and proceed without reentering other passengers",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "F-154-T03: After fixing an incomplete field on a second passenger, both passengers calculate cleanly together",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies F-154-T03: After fixing an incomplete field on a second passenger, both passengers calculate cleanly together"
  },
  {
    "acceptanceId": "US-152-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Inspect each passenger review row and explicitly confirm all before payment step enables",
    "expectedResult": "All passengers must be explicitly confirmed; the Back button does not lose entered information.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-152-T01: areAllPassengersConfirmed requires every listed passenger to be explicitly checked",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-152-T01: areAllPassengersConfirmed requires every listed passenger to be explicitly checked"
  },
  {
    "acceptanceId": "US-152-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "One unchecked passenger prevents advance, without losing current data",
    "expectedResult": "One unchecked passenger prevents advance, without losing current data",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-152-T02: One unchecked passenger blocks validateTravelSubmission without clearing entered mobile or passenger list",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-152-T02: One unchecked passenger blocks validateTravelSubmission without clearing entered mobile or passenger list"
  },
  {
    "acceptanceId": "US-152-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Navigate Back from payment to confirmation and keep valid confirmations",
    "expectedResult": "Navigate Back from payment to confirmation and keep valid confirmations",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-152-T03: Returning from Payment Channel to Stage 3 preserves passenger confirmations and itinerary without reset",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-152-T03: Returning from Payment Channel to Stage 3 preserves passenger confirmations and itinerary without reset"
  },
  {
    "acceptanceId": "US-153-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Select medical exemption/referral case and follow existing information or review path without automatic relief",
    "expectedResult": "The system explains that documents must be handled at the port and does not automatically grant exemption.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-153-T01: Medical referral section explains departure port desk assessment and does not grant online exemption",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-153-T01: Medical referral section explains departure port desk assessment and does not grant online exemption"
  },
  {
    "acceptanceId": "US-153-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not grant unverified official exemption or change financial amount without source",
    "expectedResult": "Do not grant unverified official exemption or change financial amount without source",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-153-T02: Checking medical exemption blocks passenger confirmation in validatePassengerDraft without reducing tax rate",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-153-T02: Checking medical exemption blocks passenger confirmation in validatePassengerDraft without reducing tax rate"
  },
  {
    "acceptanceId": "US-153-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return to passenger detail from referral guidance without losing entered fields",
    "expectedResult": "Return to passenger detail from referral guidance without losing entered fields",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-153-T03: Opening and closing medical referral guidance retains passenger input fields intact",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-153-T03: Opening and closing medical referral guidance retains passenger input fields intact"
  },
  {
    "acceptanceId": "US-154-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Enter required contact mobile on Travel Tax and proceed with optional email empty",
    "expectedResult": "Travel Tax does not ask for or require email; only fields approved for the current process appear.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-154-T01: Guest Travel Tax Stage 3 requests only Receipt mobile number and introduces zero email input fields",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-154-T01: Guest Travel Tax Stage 3 requests only Receipt mobile number and introduces zero email input fields"
  },
  {
    "acceptanceId": "US-154-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back/reload a saved form, preserve verified mobile and optional empty email",
    "expectedResult": "Back/reload a saved form, preserve verified mobile and optional empty email",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-154-T03: Travel recovery preserves verified receipt mobile number across reload with no email field required",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-154-T03: Travel recovery preserves verified receipt mobile number across reload with no email field required"
  },
  {
    "acceptanceId": "US-155-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reject unsupported channel/method combination and stale price without duplicate submit",
    "expectedResult": "Reject unsupported channel/method combination and stale price without duplicate submit",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-155-T02: Payment channel compatibility rejects mismatched Pay Now vs OTC combinations before submission",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-155-T02: Payment channel compatibility rejects mismatched Pay Now vs OTC combinations before submission"
  },
  {
    "acceptanceId": "US-155-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Return from review to method step, change valid choice and preserve passengers",
    "expectedResult": "Return from review to method step, change valid choice and preserve passengers",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-155-T03: TravelChannelReviewSummary preserves all passengers, route, and mobile while switching payment method",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-155-T03: TravelChannelReviewSummary preserves all passengers, route, and mobile while switching payment method"
  },
  {
    "acceptanceId": "US-156-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Review all passengers, route, contact, methods, per-person amounts and grand total before confirming payment",
    "expectedResult": "The review shows mode, port, destination, date, every passenger, individual amounts and total.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-156-T01: Travel Stage 3 review displays mode, port, destination, travel date, every passenger, individual amounts, and combined total",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-156-T01: Travel Stage 3 review displays mode, port, destination, travel date, every passenger, individual amounts, and combined total"
  },
  {
    "acceptanceId": "US-156-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not allow submission with unconfirmed passenger, mismatched sum or missing mandatory detail",
    "expectedResult": "Do not allow submission with unconfirmed passenger, mismatched sum or missing mandatory detail",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-156-T02: Travel submission blocks missing destination, invalid port, unconfirmed passenger, or bad mobile",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-156-T02: Travel submission blocks missing destination, invalid port, unconfirmed passenger, or bad mobile"
  },
  {
    "acceptanceId": "US-156-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back from review to edit and return with updated correct summary",
    "expectedResult": "Back from review to edit and return with updated correct summary",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-156-T03: Travel Stage 3 exposes Edit passengers and Edit details actions and recalculates updated summary cleanly",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-156-T03: Travel Stage 3 exposes Edit passengers and Edit details actions and recalculates updated summary cleanly"
  },
  {
    "acceptanceId": "US-160-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Save incomplete Travel Tax with multiple passenger fields, resume from draft and finish or discard",
    "expectedResult": "Owner-only draft reloads safely; identity, passport and travel date are checked again before submission.",
    "route": "/travel-tax, /drafts & /history (Travel Tax signed-in draft/reuse flow)",
    "role": "signed-in taxpayer (owner-scoped)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-160-T01: Owner-only Travel draft reloads with needsRevalidation true and empty raw passportNumber before submission",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-160-T01: Owner-only Travel draft reloads with needsRevalidation true and empty raw passportNumber before submission"
  },
  {
    "acceptanceId": "US-160-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "No draft counted as paid or exposed to another account",
    "expectedResult": "No draft counted as paid or exposed to another account",
    "route": "/travel-tax, /drafts & /history (Travel Tax signed-in draft/reuse flow)",
    "role": "signed-in taxpayer (owner-scoped)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-160-T02: Unauthenticated or cross-account Travel draft cannot be loaded and is rejected fail-closed",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-receipt-otc-recovery",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-160-T02: Unauthenticated or cross-account Travel draft cannot be loaded and is rejected fail-closed"
  },
  {
    "acceptanceId": "US-160-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Close/relogin or refresh and restore safe field/step without duplicate",
    "expectedResult": "Close/relogin or refresh and restore safe field/step without duplicate",
    "route": "/travel-tax, /drafts & /history (Travel Tax signed-in draft/reuse flow)",
    "role": "signed-in taxpayer (owner-scoped)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-160-T03: Travel draft persistence rejects forged inline routeState resumeDraft objects and restores only stored owner drafts",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-160-T03: Travel draft persistence rejects forged inline routeState resumeDraft objects and restores only stored owner drafts"
  },
  {
    "acceptanceId": "US-161-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "From prior completed Travel Tax row click Pay Again, inspect editable safe itinerary/passenger values and submit new trip",
    "expectedResult": "Pay Again copies safe passenger and itinerary information, but never restores a masked passport as a checked value.",
    "route": "/travel-tax, /drafts & /history (Travel Tax signed-in draft/reuse flow)",
    "role": "signed-in taxpayer (owner-scoped)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-161-T01: Travel Pay Again copies safe passenger and route info with travelDate cleared and masked passport requiring revalidation",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-161-T01: Travel Pay Again copies safe passenger and route info with travelDate cleared and masked passport requiring revalidation"
  },
  {
    "acceptanceId": "US-161-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Masked passport must not be restored as verified complete credential; old record immutable",
    "expectedResult": "Masked passport must not be restored as verified complete credential; old record immutable",
    "route": "/travel-tax, /drafts & /history (Travel Tax signed-in draft/reuse flow)",
    "role": "signed-in taxpayer (owner-scoped)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-161-T02: Masked passport from Pay Again is rejected by validateTravelSubmission and original transaction stays immutable",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-161-T02: Masked passport from Pay Again is rejected by validateTravelSubmission and original transaction stays immutable"
  },
  {
    "acceptanceId": "US-161-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Back out and reopen repeat; new validation requested for sensitive values",
    "expectedResult": "Back out and reopen repeat; new validation requested for sensitive values",
    "route": "/travel-tax, /drafts & /history (Travel Tax signed-in draft/reuse flow)",
    "role": "signed-in taxpayer (owner-scoped)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-161-T03: Reopening Travel Pay Again renders travel-revalidation-notice requiring fresh passport entry",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-161-T03: Reopening Travel Pay Again renders travel-revalidation-notice requiring fresh passport entry"
  },
  {
    "acceptanceId": "US-162-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "As verified travel recipient open only own permitted travel allocation and linked document access",
    "expectedResult": "Recipient access needs a checked identity relationship; one payer’s other passengers remain private.",
    "route": "/travel-tax, /drafts & /history (Travel Tax signed-in draft/reuse flow)",
    "role": "signed-in taxpayer (owner-scoped)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-162-T01: Cross-scope Travel transaction reuse is blocked when activeScope does not match transaction ownerScope",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-162-T01: Cross-scope Travel transaction reuse is blocked when activeScope does not match transaction ownerScope"
  },
  {
    "acceptanceId": "US-162-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not reveal other passengers' passport/name data from same parent",
    "expectedResult": "Do not reveal other passengers' passport/name data from same parent",
    "route": "/travel-tax, /drafts & /history (Travel Tax signed-in draft/reuse flow)",
    "role": "signed-in taxpayer (owner-scoped)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-162-T02: Travel receipt and certificate mask raw passport numbers and never leak unmasked passport strings",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-162-T02: Travel receipt and certificate mask raw passport numbers and never leak unmasked passport strings"
  },
  {
    "acceptanceId": "US-162-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Reopen after account refresh or entitlement change and enforce current scope",
    "expectedResult": "Reopen after account refresh or entitlement change and enforce current scope",
    "route": "/travel-tax, /drafts & /history (Travel Tax signed-in draft/reuse flow)",
    "role": "signed-in taxpayer (owner-scoped)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-162-T03: Travel recovery ignores session snapshots written by a different account scope",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin",
      "B07-beneficiaries-drafts-corrections"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-162-T03: Travel recovery ignores session snapshots written by a different account scope"
  },
  {
    "acceptanceId": "US-166-T01",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Inspect passport/port/rate verification status when official source not connected; show truthful limitations",
    "expectedResult": "The current demonstration system clearly says what is example and never claims government verification without a connected official service.",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-166-T01: Travel Stage 2 and Stage 3 clearly frame rates as illustrative examples without claiming government verification",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-ports-mode-details",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-166-T01: Travel Stage 2 and Stage 3 clearly frame rates as illustrative examples without claiming government verification"
  },
  {
    "acceptanceId": "US-166-T02",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Do not use 'officially verified' without verified connected service or invent tax rate",
    "expectedResult": "Do not use 'officially verified' without verified connected service or invent tax rate",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-166-T02: Travel lookup never returns fabricated passport identity for unknown Bangladeshi passport numbers",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-166-T02: Travel lookup never returns fabricated passport identity for unknown Bangladeshi passport numbers"
  },
  {
    "acceptanceId": "US-166-T03",
    "applicableScope": "VERIFIED_UI_PROTOTYPE",
    "condition": "Retry unavailable source check and keep prior honest state/valid input",
    "expectedResult": "Retry unavailable source check and keep prior honest state/valid input",
    "route": "/travel-tax (Travel Tax 4-stage flow)",
    "role": "citizen user (guest | signed-in)",
    "fixture": "BD/Foreign passport, LAND_PORTS & User1 (882349102384) / User2 (112233445566) fixtures",
    "locale": "EN & BN",
    "state": "Travel Tax",
    "testFile": "src/features/travel-tax/travelTax.test.tsx",
    "assertionKey": "US-166-T03: Retrying after an unavailable Bangladeshi passport lookup succeeds cleanly with a known sample passport",
    "domain": "Travel Tax",
    "matchedBehavior": "travel-passengers-age-medical",
    "browserScenarios": [
      "B03-travel-other-tax-walkin"
    ],
    "rationale": "Direct clause-specific flat assertion in src/features/travel-tax/travelTax.test.tsx verifies US-166-T03: Retrying after an unavailable Bangladeshi passport lookup succeeds cleanly with a known sample passport"
  }
];

export const EXPLICIT_DIRECT_REQUIREMENT_REGISTRY = new Map(
  EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.map((entry) => [entry.acceptanceId, entry])
);

const ALLOWED_DIRECT_LOCALE_PATTERN = /^(?:EN|BN|EN & BN|BN & EN)$/;
const COARSE_LOOP_PREFIX = /^ACC-/;
const SCOPE_CONFLICT_ID_SET = new Set(UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS.map((c) => c.acceptanceId));
const MAX_IDS_PER_SHARED_ASSERTION_KEY = 9;

export function validateDirectRequirementRegistry(
  registry = EXPLICIT_DIRECT_REQUIREMENT_REGISTRY,
  acceptanceRowsById = new Map(),
  rootDir = process.cwd()
) {
  if (!(registry instanceof Map) || registry.size === 0) {
    throw new Error('Explicit direct requirement registry must be a non-empty Map.');
  }
  const seenIds = new Set();
  const titleCache = new Map();
  const keyUsageCount = new Map();

  for (const [keyId, entry] of registry.entries()) {
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Invalid registry entry object for '${String(keyId)}'.`);
    }
    if (entry.acceptanceId !== keyId) {
      throw new Error(`Registry key '${keyId}' does not match entry.acceptanceId '${entry.acceptanceId}'.`);
    }
    if (seenIds.has(entry.acceptanceId)) {
      throw new Error(`Duplicate direct requirement registry entry: ${entry.acceptanceId}`);
    }
    seenIds.add(entry.acceptanceId);

    if (SCOPE_CONFLICT_ID_SET.has(entry.acceptanceId)) {
      throw new Error(`Cross-system scope conflict '${entry.acceptanceId}' cannot be registered as DIRECT_REQUIREMENT_ASSERTION.`);
    }

    const csvRow = acceptanceRowsById.get(entry.acceptanceId);
    if (!csvRow) {
      throw new Error(`Registry references unknown acceptance_id '${entry.acceptanceId}'.`);
    }
    if (entry.applicableScope !== 'VERIFIED_UI_PROTOTYPE' || csvRow.status !== 'VERIFIED_UI_PROTOTYPE') {
      throw new Error(`Direct registry entry '${entry.acceptanceId}' must have scope VERIFIED_UI_PROTOTYPE.`);
    }
    if (entry.condition !== csvRow.condition) {
      throw new Error(`Registry condition mismatch for '${entry.acceptanceId}' vs acceptance.csv.`);
    }
    if (entry.expectedResult !== csvRow.expectedResult) {
      throw new Error(`Registry expectedResult mismatch for '${entry.acceptanceId}' vs acceptance.csv.`);
    }
    for (const field of ['route', 'role', 'fixture', 'state', 'domain', 'matchedBehavior', 'testFile', 'assertionKey', 'rationale']) {
      if (typeof entry[field] !== 'string' || entry[field].trim().length === 0) {
        throw new Error(`Registry entry '${entry.acceptanceId}' missing required field '${field}'.`);
      }
    }
    if (entry.rationale.trim().length < 24) {
      throw new Error(`Registry entry '${entry.acceptanceId}' requires substantive rationale (>= 24 chars).`);
    }
    if (!ALLOWED_DIRECT_LOCALE_PATTERN.test(entry.locale)) {
      throw new Error(`Registry entry '${entry.acceptanceId}' has invalid locale '${entry.locale}'.`);
    }
    if (entry.testFile.startsWith('src/features/acceptance/') || COARSE_LOOP_PREFIX.test(entry.assertionKey)) {
      throw new Error(`Direct registry entry '${entry.acceptanceId}' cannot point to a coarse multi-row ACC-* loop suite.`);
    }
    if (!entry.assertionKey.includes(entry.acceptanceId)) {
      throw new Error(`Direct registry entry '${entry.acceptanceId}' assertionKey must explicitly reference ${entry.acceptanceId} (mass-copied/unrelated test attribution rejected).`);
    }
    if (!Array.isArray(entry.browserScenarios) || entry.browserScenarios.length === 0) {
      throw new Error(`Registry entry '${entry.acceptanceId}' must specify at least one browserScenario.`);
    }

    const qualifiedKey = `${entry.testFile}::${entry.assertionKey}`;
    const nextCount = (keyUsageCount.get(qualifiedKey) || 0) + 1;
    keyUsageCount.set(qualifiedKey, nextCount);
    if (nextCount > MAX_IDS_PER_SHARED_ASSERTION_KEY) {
      throw new Error(`Mass-copied assertionKey detected (${nextCount} IDs mapped to ${qualifiedKey}).`);
    }

    const absFile = path.join(rootDir, entry.testFile);
    if (!fs.existsSync(absFile)) {
      throw new Error(`Registry testFile does not exist on disk for '${entry.acceptanceId}': ${entry.testFile}`);
    }
    let titles = titleCache.get(entry.testFile);
    if (!titles) {
      const src = fs.readFileSync(absFile, 'utf8');
      titles = new Set([...src.matchAll(/test\(\s*([`'"])([\s\S]*?)\1\s*,/g)].map((m) => m[2].replace(/\s+/g, ' ').trim()));
      titleCache.set(entry.testFile, titles);
    }
    if (!titles.has(entry.assertionKey)) {
      throw new Error(`Registry assertionKey '${entry.assertionKey}' not found in ${entry.testFile} for '${entry.acceptanceId}'.`);
    }
  }
  return registry;
}

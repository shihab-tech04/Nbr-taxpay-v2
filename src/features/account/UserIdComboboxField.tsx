import React, { useId, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import InputAdornment from '@mui/material/InputAdornment';
import Popper from '@mui/material/Popper';
import type { SxProps, Theme } from '@mui/material/styles';
import { UserRound } from 'lucide-react';
import { AppTextField, matchAutocompleteOptions } from '../../design-system/forms';
import { MODAL_TOKENS } from '../../design-system/theme';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { getAllApprovedAccounts } from '../../shared/taxpayerAccountsDirectory';
import { useUserIdCombobox } from './useUserIdCombobox';

interface UserIdComboboxFieldProps {
  identifier: string;
  selectedUserId?: string;
  fieldError: string;
  inputSx: SxProps<Theme>;
  onChangeIdentifier: (val: string) => void;
  onFillDemo: (userId: string) => void;
}

export const UserIdComboboxField: React.FC<UserIdComboboxFieldProps> = ({
  identifier, selectedUserId, fieldError, inputSx, onChangeIdentifier, onFillDemo,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const listboxId = useId();
  const accountOptions = useMemo(() => getAllApprovedAccounts(isBn), [isBn]);
  const filteredAccounts = useMemo(() => matchAutocompleteOptions(accountOptions, identifier), [accountOptions, identifier]);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const combobox = useUserIdCombobox({
    options: filteredAccounts,
    allowed: isRestrictedOperationAllowed('sign_in'),
    onSelect: onFillDemo,
  });

  return (
    <div ref={anchorRef} className="relative">
      <AppTextField
        id="demo-account-autocomplete"
        label={isBn ? 'ইউজার আইডি' : 'User ID'}
        value={identifier}
        onChange={(e) => { onChangeIdentifier(e.target.value); combobox.openList(0); }}
        onFocus={() => combobox.openList(-1)}
        onBlur={combobox.handleBlur}
        onKeyDown={combobox.handleKeyDown}
        placeholder={isBn ? 'আপনার ইউজার আইডি লিখুন' : 'Enter your User ID'}
        required
        error={Boolean(fieldError)}
        helperText={
          isBn
            ? 'অনুমোদিত ১২-অঙ্কের টিআইএন অথবা যেকোনো অনুমোদিত ডেমো ইউজার আইডি (user1 - user30) লিখুন।'
            : 'Enter an approved 12-digit TIN or any authorized demo User ID (user1 - user30).'
        }
        sx={inputSx}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <UserRound size={18} className="text-[#4a6282]" aria-hidden="true" />
              </InputAdornment>
            ),
          },
          htmlInput: {
            autoComplete: 'username',
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-expanded': combobox.canOpen,
            'aria-controls': combobox.canOpen ? listboxId : undefined,
            'aria-activedescendant':
              combobox.canOpen && combobox.activeIndex >= 0
                ? `${listboxId}-opt-${combobox.activeIndex}`
                : undefined,
          },
        }}
      />
      <Popper
        open={combobox.canOpen}
        anchorEl={anchorRef.current}
        placement="bottom-start"
        style={{
          zIndex: MODAL_TOKENS.zIndex.modalPopup,
          width: anchorRef.current?.clientWidth || 320,
          maxWidth: 'calc(100vw - 16px)',
        }}
      >
        <ul
          id={listboxId}
          role="listbox"
          aria-label={isBn ? 'অনুমোদিত অ্যাকাউন্ট তালিকা' : 'Authorized accounts'}
          className="mt-1 max-h-64 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 shadow-lg"
        >
          {filteredAccounts.map((opt, idx) => {
            const isSelected = selectedUserId === opt.value;
            const isActive = idx === combobox.activeIndex;
            return (
              <li
                key={opt.value}
                ref={(el) => { combobox.optionRefs.current[idx] = el; }}
                id={`${listboxId}-opt-${idx}`}
                role="option"
                aria-selected={isSelected}
                data-active={isActive ? 'true' : undefined}
                data-option-value={opt.value}
                onMouseDown={(e) => { e.preventDefault(); combobox.handleSelect(opt.value); }}
                onClick={() => combobox.handleSelect(opt.value)}
                className={`min-h-11 cursor-pointer px-3.5 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-citizen-primary-light dark:bg-slate-800'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="block font-medium text-slate-900 dark:text-slate-100">{opt.label}</span>
                {opt.secondary && <span className="block text-sm text-slate-600 dark:text-slate-400">{opt.secondary}</span>}
              </li>
            );
          })}
        </ul>
      </Popper>
    </div>
  );
};

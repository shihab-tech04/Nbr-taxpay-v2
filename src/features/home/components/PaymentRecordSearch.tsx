import React, { useId, useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { AppIconButton } from '../../../design-system/buttons';
import { AppSearchField } from '../../../design-system/forms';
import { sanitizeReferenceQuery } from '../hooks/useHomeNavigation';
import type { HomeCopy } from '../model/home.types';
import { LineArt } from './LineArt';

type SearchState = { status: 'idle' } | { status: 'error' };

export function PaymentRecordSearch({
  c,
  variant = 'desktop',
  onSearch,
}: {
  c: HomeCopy;
  variant?: 'desktop' | 'mobile';
  onSearch: (reference: string) => void;
}) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const isMobile = variant === 'mobile';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const ref = sanitizeReferenceQuery(query);
    if (!ref) {
      setState({ status: 'error' });
      return;
    }
    onSearch(ref);
  };

  return (
    <div
      className={`home2-v2-type flex flex-1 flex-col rounded-[22px] bg-white ring-1 ring-[#dfe5ee] ${
        isMobile ? 'justify-between p-4 sm:p-5' : 'justify-center gap-4 px-5 py-5'
      }`}
    >
      <div
        className={`flex justify-between gap-3 ${isMobile ? 'items-start' : 'items-center'}`}
        data-testid="home2-record-heading"
      >
        <h2 className={`text-[18px] leading-snug font-bold tracking-[-0.015em] text-[#0f1d34] ${isMobile ? 'pt-0.5' : ''}`}>
          {c.find.title}
        </h2>
        <LineArt name="search" accent="#cad8ef" className="size-11 shrink-0 text-[#162d53]" />
      </div>
      <div className={isMobile ? 'mt-3' : undefined}>
        <form onSubmit={submit} noValidate role="search">
          <label htmlFor={id} className="sr-only">
            {c.find.title}
          </label>
          <AppSearchField
            id={id}
            publicCapability="experimental_record_search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (state.status !== 'idle') setState({ status: 'idle' });
            }}
            onClear={() => {
              setQuery('');
              setState({ status: 'idle' });
            }}
            clearAriaLabel={c.find.clear}
            placeholder={c.find.placeholder}
            error={state.status === 'error'}
            trailingAction={
              <AppIconButton
                type="submit"
                palette="home"
                surface="submit"
                publicCapability="experimental_record_search"
                disabled={!query.trim()}
                aria-label={c.find.search}
              >
                <ArrowRight className="size-[18px]" aria-hidden="true" />
              </AppIconButton>
            }
            slotProps={{
              input: { className: 'h-[52px]' },
              htmlInput: {
                maxLength: 120,
                autoComplete: 'off',
                spellCheck: false,
                'data-testid': 'home2-reference',
                'aria-invalid': state.status === 'error',
                'aria-describedby': state.status === 'error' ? `${id}-error` : undefined,
              },
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                height: 52,
                minHeight: 52,
                borderRadius: '16px',
                backgroundColor: '#FFFFFF',
                paddingLeft: '14px',
                paddingRight: '6px',
                boxShadow: '0 1px 2px rgba(21,32,51,0.04)',
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: state.status === 'error' ? 'rgba(229, 72, 77, 0.6)' : '#DFE5EE',
                  borderWidth: '1px',
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: state.status === 'error' ? '#E5484D' : '#CAD8EF',
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: state.status === 'error' ? '#E5484D' : '#7497CD',
                  borderWidth: '2px',
                },
                '&.Mui-focused': {
                  boxShadow:
                    state.status === 'error'
                      ? '0 0 0 3px rgba(229, 72, 77, 0.14)'
                      : '0 0 0 3px rgba(116, 151, 205, 0.25)',
                },
              },
              '& .MuiOutlinedInput-input': {
                padding: '10px 0',
                fontSize: '14px',
                color: '#0F1D34',
                '&::placeholder': {
                  color: '#7C879B',
                  opacity: 1,
                },
              },
            }}
          />
          <div aria-live="polite">
            {state.status === 'error' && (
              <p id={`${id}-error`} className="mt-2 pl-1 text-[14px] font-medium text-[#d0353b]">
                {c.find.emptyError}
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

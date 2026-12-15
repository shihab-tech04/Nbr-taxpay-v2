import React from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@mui/material';
import { ArrowRight, Bell, Globe, Moon, Sun } from 'lucide-react';
import { AppButton, AppIconButton } from '../../design-system/buttons';

export function CitizenLanguageToggle({
  variant,
  label,
  ariaLabel,
  testId,
  onToggle,
}: {
  variant: 'home-desktop' | 'home-mobile' | 'inner-navbar';
  label: string;
  ariaLabel: string;
  testId: string;
  onToggle: () => void;
}) {
  const langTitle = label === 'EN' ? 'ভাষা পরিবর্তন করুন (EN/BN)' : 'Switch Language (EN/BN)';
  if (variant === 'inner-navbar') {
    return (
      <AppButton
        actionType="secondary"
        geometry="compact"
        size="small"
        onClick={onToggle}
        title={langTitle}
        aria-label={ariaLabel}
        data-testid={testId}
        sx={{ minHeight: 36, minWidth: 0, px: { xs: 1.25, sm: 1.5 }, py: 0.5, borderRadius: '8px', fontSize: '0.875rem' }}
      >
        {label}
      </AppButton>
    );
  }

  if (variant === 'home-mobile') {
    return (
      <AppButton
        actionType="secondary"
        palette="home"
        surface="ghost"
        size="small"
        onClick={onToggle}
        title={langTitle}
        aria-label={ariaLabel}
        data-testid={testId}
        startIcon={<Globe className="size-[15px] text-[#5d697e]" aria-hidden="true" />}
        sx={{
          minHeight: 36,
          height: 36,
          px: { xs: 0.75, sm: 1.25 },
          gap: '4px',
          borderRadius: '8px',
          fontSize: '14px',
          fontWeight: 400,
          color: '#0f1d34',
          minWidth: 'auto',
          whiteSpace: 'nowrap',
          '& .MuiButton-startIcon': { m: 0 },
        }}
      >
        {label}
      </AppButton>
    );
  }

  return (
    <AppButton
      actionType="secondary"
      palette="home"
      surface="ghost"
      size="medium"
      onClick={onToggle}
      title={langTitle}
      aria-label={ariaLabel}
      data-testid={testId}
      startIcon={<Globe className="size-4 text-[#5d697e]" aria-hidden="true" />}
      sx={{
        minHeight: 40,
        height: 40,
        px: 1.5,
        gap: '8px',
        borderRadius: '8px',
        fontSize: '13.5px',
        fontWeight: 400,
        color: '#0f1d34',
        '& .MuiButton-startIcon': { m: 0 },
        '&:hover': { bgcolor: '#f4f6fa' },
      }}
    >
      {label}
    </AppButton>
  );
}

export function CitizenHomeAuthButton({
  variant,
  label,
  onClick,
}: {
  variant: 'desktop' | 'mobile';
  label: string;
  onClick: () => void;
}) {
  if (variant === 'mobile') {
    return (
      <AppButton
        actionType="secondary"
        palette="home"
        surface="outlined"
        size="small"
        onClick={onClick}
        endIcon={<ArrowRight className="size-[15px]" aria-hidden="true" />}
        className="home2-press"
        sx={{
          minHeight: 36,
          height: 36,
          pl: { xs: 1, sm: 1.5 },
          pr: { xs: 0.75, sm: 1.25 },
          gap: '4px',
          fontSize: '14px',
          fontWeight: 400,
          minWidth: 'auto',
          whiteSpace: 'nowrap',
          '& .MuiButton-endIcon': { m: 0 },
        }}
      >
        {label}
      </AppButton>
    );
  }

  return (
    <AppButton
      actionType="secondary"
      palette="home"
      surface="outlined"
      size="medium"
      onClick={onClick}
      endIcon={<ArrowRight className="size-4" aria-hidden="true" />}
      className="home2-press"
      sx={{
        minHeight: 40,
        height: 40,
        pl: 2,
        pr: 1.75,
        fontSize: '13.5px',
        fontWeight: 400,
        '& .MuiButton-endIcon': { ml: '6px', mr: 0 },
      }}
    >
      {label}
    </AppButton>
  );
}

export function CitizenNotificationsButton({
  unreadCount,
  isBn,
  onClick,
}: {
  unreadCount: number;
  isBn: boolean;
  onClick: () => void;
}) {
  return (
    <AppIconButton
      aria-label={isBn ? 'বিজ্ঞপ্তি দেখুন' : 'View Notifications'}
      onClick={onClick}
      size="small"
      data-testid="navbar-notifications-btn"
      title={isBn ? 'বিজ্ঞপ্তি' : 'Notifications'}
    >
      <Badge badgeContent={unreadCount} color="error" max={9}>
        <Bell size={18} />
      </Badge>
    </AppIconButton>
  );
}

export function CitizenThemeToggle({
  themeMode,
  onToggle,
}: {
  themeMode: 'light' | 'dark';
  onToggle: () => void;
}) {
  const { i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const label = isBn ? 'থিম পরিবর্তন করুন' : 'Toggle Theme';
  return (
    <AppIconButton aria-label={label} onClick={onToggle} size="small" title={label}>
      {themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
    </AppIconButton>
  );
}

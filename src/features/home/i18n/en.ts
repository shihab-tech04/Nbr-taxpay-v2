import type { HomeCopy } from '../model/home.types';

export const en: HomeCopy = {
  meta: { title: 'Sohojkor · Income tax payments' },
  nav: { home: 'Home', guide: 'User guide', guideShort: 'Guide', report: 'Report', help: 'Help' },
  login: 'Log in',
  dashboard: 'Dashboard',
  dashboardCta: 'Open dashboard',
  eyebrow: 'Income tax, simplified',
  heroTitle: 'Pay and Manage Your Taxes Digitally',
  heroBody:
    'Choose the payment you need, see what happens next, and keep the payment reference handy when you need it.',
  payTax: 'Pay income tax',
  otherTax: 'Other Tax',
  langSwitch: 'বাংলা',
  langSwitchLabel: 'বাংলা · Switch to Bangla',
  carousel: {
    regionLabel: 'Tax payment service banners',
    regionDescription:
      'Swipe or use the arrow keys to change banner images and colors. Pay income tax remains available on every slide.',
    controlsLabel: 'Banner navigation',
    prev: 'Previous slide',
    next: 'Next slide',
    goTo: (n: number) => `Go to slide ${n}`,
    slideAnnouncement: (index: number, total: number, heading: string) =>
      `Banner ${index + 1} of ${total}: ${heading}`,
    unavailableTitle: 'Pay and Manage Your Taxes Digitally',
    loadingMessage: 'Loading banner information…',
    unavailableMessage:
      'Banner information is temporarily unavailable. Payment services are still accessible.',
    retryLabel: 'Retry banner loading',
  },
  find: {
    title: 'Find a payment record',
    body: 'Search by challan, token or transaction reference.',
    placeholder: 'Challan, token or reference',
    emptyError: 'Enter a payment reference.',
    tooShort: 'Enter at least 6 characters of your reference.',
    invalidFormat:
      'Enter a valid payment reference containing only letters, numbers, hyphens, or slashes.',
    serviceUnavailableTitle: 'Verification service unavailable',
    previewLookupNotice:
      'Live payment record verification is not connected in this read-only preview, so no missing-record result has been confirmed. Log in through an official session to check verified records.',
    unauthorizedTitle: 'Log in or receipt verification required',
    unauthorizedHint:
      'Private or third-party payment records cannot be inspected without an authenticated taxpayer session.',
    noRecord: (ref: string) => `No record for “${ref}”.`,
    noRecordHint: 'Check your challan, token or transaction reference, or log in to see all your payments.',
    sampleMatchBadge: 'Sample prototype record (not an official verified challan)',
    search: 'Search',
    clear: 'Clear search',
  },
  help: {
    title: 'New to paying online?',
    body: 'Our step-by-step guide walks you through your first payment.',
    guide: 'Read the guide',
    chat: 'Chat with us',
  },
  section: {
    eyebrow: 'Services',
    title: 'Everything in one place',
    body: 'Pay, organise and track your taxes.',
    cta: 'Log in to your dashboard',
  },
  features: {
    all: {
      title: 'All tax payments',
      badge: 'Start here',
      body: 'Pay taxes for yourself, family or clients.',
      chips: ['Yourself', 'Family', 'Clients'],
      steps: ['Choose tax type', 'Pay securely', 'Review payment details'],
    },
    history: {
      title: 'Payment history',
      body: 'Past payments, assessment years and payment certificates.',
      listHeader: 'Each record includes',
      items: [
        { title: 'Payment activity', body: 'Every payment by date, amount and status' },
        { title: 'Tax ledger', body: 'Assessment year debit, credit and balance entries' },
        { title: 'Payment certificates', body: 'View available payment certificates' },
      ],
    },
    certs: {
      title: 'Tax certificates',
      body: 'Find and download available tax certificates.',
      short: 'Find & download',
    },
    corrections: {
      title: 'Corrections & requests',
      body: 'Request corrections and follow their progress.',
      short: 'Request & track',
    },
    again: {
      title: 'Pay again',
      body: 'Reuse and edit a previous payment.',
      short: 'Reuse & edit',
    },
    drafts: {
      title: 'Saved drafts',
      body: 'Save a payment and continue it later.',
      short: 'Continue later',
    },
    secure: {
      title: 'Secure & NBR-aligned',
      body: 'Encrypted payments and payment record lookup.',
    },
  },
  links: {
    status: 'Payment status & details',
    receipts: 'Payment records & corrections',
    security: 'Security & support',
    nbr: 'NBR publications',
  },
  footer: {
    tagline: 'Income tax payment information',
    copyright: '© 2026 Sohojkor',
  },
  dialogs: {
    close: 'Close',
    otherTaxTitle: 'Other tax payments',
    otherTaxSubtitle: 'Select a tax type to continue.',
    otherTaxChoices: {
      travelTitle: 'Travel Tax',
      travelBody: 'Continue through the Travel Tax assessment and payment journey.',
      giftTitle: 'Gift Tax',
      giftBody: 'Enter Donor and Donee Gift Tax declaration details.',
    },
    helpTitle: 'Sohojkor help',
    helpSubtitle: 'Guide-based answers',
    lookupTitle: 'Payment Record Lookup',
    lookupClose: 'Close lookup',
    viewHistory: 'Open Payment History',
    goToLogin: 'Go to Login',
  },
};

import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from './publicContentMeta';
import type { UserGuideRecord } from './publicContentTypes';

export const ACCOUNT_USER_GUIDES: readonly UserGuideRecord[] = [
  {
    id: 'guest-signed-in',
    category: 'accounts',
    title: { en: 'Guest (Walk-In) & Signed-In Access', bn: 'অতিথি (ওয়াক-ইন) ও সাইন-ইন ব্যবহার বিধি' },
    summary: {
      en: 'Compare guest payment sessions with OTP-authenticated taxpayer accounts and explicit Walk-In claim linkage.',
      bn: 'অতিথি সেশন এবং ওটিপি-ভিত্তিক করদাতা অ্যাকাউন্ট ব্যবহার ও ওয়াক-ইন লেনদেন যুক্ত করার নিয়ম।',
    },
    routePath: '/login',
    routeLabel: { en: 'Open Taxpayer Sign In', bn: 'করদাতা সাইন ইন পাতায় যান' },
    prerequisites: [
      { en: 'Guests can complete All Tax, Travel Tax, and Gift Tax immediately without login.', bn: 'সাইন ইন ছাড়াই অতিথিরা সকল কর, ভ্রমণ কর ও দানকর পরিশোধ করতে পারেন।' },
      { en: 'Signed-in demo mode uses User ID (e.g., user1 / user2) or 12-digit TIN, password, and demo OTP (111111 or 123456).', bn: 'সাইন ইন প্রদর্শনীতে ইউজার আইডি/১২ ডিজিট টিআইএন, পাসওয়ার্ড এবং ডেমো ওটিপি (111111 / 123456) ব্যবহৃত হয়।' },
    ],
    fields: [
      { en: 'User ID or 12-digit TIN, Password, OTP delivery channel (SMS/Email), and 6-digit OTP code.', bn: 'ইউজার আইডি বা ১২ ডিজিট টিআইএন, পাসওয়ার্ড, ওটিপি মাধ্যম এবং ৬ ডিজিটের ওটিপি কোড।' },
    ],
    validations: [
      { en: 'Each account keeps an isolated local storage partition (acct_<tin> vs walkin) so records never leak across sessions.', bn: 'প্রতিটি অ্যাকাউন্টের তথ্য সম্পূর্ণ পৃথকভাবে সংরক্ষিত থাকে; এক অ্যাকাউন্টের তথ্য অন্য অ্যাকাউন্টে দেখা যায় না।' },
      { en: 'Public static preview mode locks sign-in and private data mutation while keeping public guides and FAQ accessible.', bn: 'পাবলিক প্রিভিউ মোডে সাইন ইন ও তথ্য সম্পাদনা বন্ধ থাকে তবে নির্দেশিকা ও প্রশ্নোত্তর পড়া যায়।' },
    ],
    steps: [
      { en: 'To pay without an account, open any payment service directly or select Continue as Walk-In Taxpayer.', bn: 'সাইন ইন না করে পরিশোধ করতে সরাসরি কর সেবা পাতা অথবা ওয়াক-ইন বিকল্প ব্যবহার করুন।' },
      { en: 'To manage drafts, beneficiaries, notifications, and corrections, complete TIN + OTP sign-in.', bn: 'খসড়া, বেনিফিশিয়ারি ও সংশোধন ব্যবহারের জন্য টিআইএন ও ওটিপি দিয়ে সাইন ইন করুন।' },
      { en: 'On a walk-in confirmation screen, choose Sign In to Claim or inspect eligible walk-in banners inside History.', bn: 'ওয়াক-ইন পেমেন্টের পর সাইন ইন করে ইতিহাসে থাকা যাচাইযোগ্য ওয়াক-ইন ক্লেম ব্যানার থেকে রেকর্ড যুক্ত করুন।' },
    ],
    expectedResults: [
      { en: 'Signed-in taxpayers reach Dashboard (/dashboard), Profile (/profile), and ownership-verified walk-in claims.', bn: 'সাইন ইন করলে ড্যাশবোর্ড, ২৪-ফিল্ডের প্রোফাইল এবং মালিকানা-যাচাইকৃত ওয়াক-ইন দাবি করা যায়।' },
    ],
    recovery: [
      { en: 'Use Resend OTP (5s cooldown) or Change TIN during OTP entry; wrong OTPs never grant access or fallback profile data.', bn: 'ওটিপি না পেলে ৫ সেকেন্ড পর পুনরায় পাঠান অথবা ভুল হলে টিআইএন পরিবর্তন করুন।' },
    ],
    keywords: ['login', 'guest', 'walk-in', 'otp', 'claim', 'security', 'privacy', 'সাইন ইন', 'অতিথি', 'ওটিপি', 'নিরাপত্তা'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'beneficiaries',
    category: 'accounts',
    title: { en: 'Beneficiaries & Payee Lists', bn: 'বেনিফিশিয়ারি ও প্রাপক তালিকা' },
    summary: {
      en: 'Store verified 12-digit payee TINs, organize custom groups, pay on behalf of recipients, and review per-payee timelines.',
      bn: 'অন্যের পক্ষে কর পরিশোধের জন্য ১২ ডিজিটের প্রাপক টিআইএন, গ্রুপ ও পৃথক পেমেন্ট টাইমলাইন পরিচালনা করুন।',
    },
    routePath: '/beneficiaries',
    routeLabel: { en: 'Open Beneficiaries', bn: 'বেনিফিশিয়ারি পাতায় যান' },
    prerequisites: [
      { en: 'Signed-in taxpayer session required; sample directory profiles are clearly marked as fixtures.', bn: 'সাইন-ইন করা অ্যাকাউন্ট প্রয়োজন; প্রদর্শিত ৩০টি নমুনা প্রোফাইল কেবল উদাহরণমূলক।' },
    ],
    fields: [
      { en: 'Payee Name, 12-digit TIN, Relationship (Father, Mother, Spouse, Sibling, Employee, Client, Others), custom note (Others), List, and optional phone.', bn: 'প্রাপকের নাম, ১২ ডিজিটের টিআইএন, সম্পর্ক, কাস্টম নোট (অন্যান্য হলে), তালিকা এবং ঐচ্ছিক ফোন।' },
    ],
    validations: [
      { en: 'Rejects duplicate TINs for the same account and requires 1–80 characters when Relationship is Others.', bn: 'একই অ্যাকাউন্টে ডুপ্লিকেট টিআইএন গ্রহণ করে না; সম্পর্ক অন্যান্য হলে ১–৮০ অক্ষরের বিবরণ আবশ্যক।' },
    ],
    steps: [
      { en: 'Create custom beneficiary lists or click Add Beneficiary and save a valid 12-digit TIN profile.', bn: 'তালিকা তৈরি করুন অথবা নতুন বেনিফিশিয়ারি যোগ করুন বোতামে ক্লিক করে তথ্য সংরক্ষণ করুন।' },
      { en: 'Use Bulk Move/Delete checkboxes, Pay Now shortcut, or Timeline icon to view payee-specific allocation history.', bn: 'একাধিক প্রাপক স্থানান্তর/মুছুন, সরাসরি পেমেন্ট শুরু বা টাইমলাইন আইকন থেকে বরাদ্দ ইতিহাস দেখুন।' },
    ],
    expectedResults: [
      { en: 'Saved beneficiaries appear first in TIN lookup suggestions across All Tax Payments.', bn: 'সকল কর প্রদানের টিআইএন অনুসন্ধানে সংরক্ষিত বেনিফিশিয়ারিরা প্রথমে প্রদর্শিত হয়।' },
    ],
    recovery: [
      { en: 'Deleting a beneficiary never deletes historic receipts or payment transactions.', bn: 'কোনো বেনিফিশিয়ারি তালিকা থেকে মুছলেও পূর্বের পেমেন্ট রেকর্ড ও রসিদ সংরক্ষিত থাকে।' },
    ],
    keywords: ['beneficiary', 'payee', 'list', 'tin', 'timeline', 'bulk', 'বেনিফিশিয়ারি', 'প্রাপক', 'তালিকা'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'drafts',
    category: 'accounts',
    title: { en: 'Saved Payment Drafts', bn: 'সংরক্ষিত পেমেন্ট খসড়া (Drafts)' },
    summary: {
      en: 'Save unfinished All Tax, Travel Tax, or Gift Tax forms to your signed-in account and resume or delete them anytime.',
      bn: 'অসমাপ্ত সকল কর, ভ্রমণ কর বা দানকর ফর্ম সংরক্ষণ করে পরবর্তীতে পুনরায় শুরু বা বাতিল করুন।',
    },
    routePath: '/drafts',
    routeLabel: { en: 'Open Saved Drafts', bn: 'সংরক্ষিত খসড়া দেখুন' },
    prerequisites: [
      { en: 'Available strictly for signed-in taxpayers (guests see Discard / Cancel on dirty form exit).', bn: 'শুধুমাত্র সাইন-ইন করা করদাতাদের জন্য; অতিথি মোডে খসড়া সংরক্ষণের পরিবর্তে বাতিল সতর্কতা দেখায়।' },
    ],
    fields: [
      { en: 'Draft Title, Category tag, Configured items/passengers/Gift parties, and Last Updated timestamp.', bn: 'খসড়ার শিরোনাম, বিভাগ, সংরক্ষিত খাত/যাত্রী/দাতা-গ্রহীতা এবং হালনাগাদের সময়।' },
    ],
    validations: [
      { en: 'Linked draft IDs belonging to another account or deleted drafts display a safe unavailable notice.', bn: 'অন্য অ্যাকাউন্টের বা মুছে ফেলা খসড়া লিংকের ক্ষেত্রে নিরাপদ অনুপলব্ধ বার্তা প্রদর্শিত হয়।' },
    ],
    steps: [
      { en: 'Click Save Draft while filling All Tax, Travel Tax, or Gift Tax, or choose Save Draft in the dirty-close banner.', bn: 'ফর্ম পূরণের সময় Save Draft ব্যবহার করুন অথবা বন্ধ করার সময় সংরক্ষণ নিশ্চিত করুন।' },
      { en: 'Open Saved Drafts (/drafts) and click Resume to preload saved selections.', bn: 'খসড়া পাতায় গিয়ে Resume বোতামে ক্লিক করে সংরক্ষিত তথ্য লোড করুন।' },
    ],
    expectedResults: [
      { en: 'Restores remarks, AY, category, and form lines cleanly without creating a financial transaction.', bn: 'কোনো আর্থিক লেনদেন তৈরি না করেই মন্তব্য, কর বর্ষ ও নির্বাচিত তথ্য পুনরুদ্ধার করে।' },
    ],
    recovery: [
      { en: 'Resumed Travel Tax drafts mask stored passport numbers so the payer must re-enter passport digits before paying.', bn: 'ভ্রমণ কর খসড়া পুনরায় চালু করলে সুরক্ষার কারণে পাসপোর্ট নম্বর পুনরায় লিখে যাচাই করতে হবে।' },
    ],
    keywords: ['draft', 'resume', 'save', 'dirty', 'unfinished', 'খসড়া', 'পুনরায় শুরু'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
];

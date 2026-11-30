const RESIDENT_CHAPTER = 'https://bdlaws.minlaw.gov.bd/act-1429/act-chapter-print-2349.html';

export const HISTORICAL_ONLY_HEADS: Readonly<Record<number, {
  readonly sourceCode: string;
  readonly itoSection: string;
  readonly repealedContextEn: string;
  readonly repealedContextBn: string;
  readonly sourceUrl: string;
}>> = Object.freeze({
  1: {
    sourceCode: '16A',
    itoSection: 'ITO 1984 s.16A',
    repealedContextEn: 'Historical Income Tax Ordinance, 1984 section 16A surcharge code; Ordinance 1984 is repealed by Income Tax Act, 2023 (confirm Finance Act surcharge rules before using).',
    repealedContextBn: 'আয়কর অধ্যাদেশ, ১৯৮৪-এর ধারা ১৬এ-ভিত্তিক ঐতিহাসিক সারচার্জ কোড; ১৯৮৪ সালের অধ্যাদেশ আয়কর আইন, ২০২৩ দ্বারা রহিত (ব্যবহারের আগে প্রযোজ্য অর্থ আইন যাচাই করুন)।',
    sourceUrl: 'https://bdlaws.minlaw.gov.bd/act-print-1429.html',
  },
  2: {
    sourceCode: '16F',
    itoSection: 'ITO 1984 s.16F',
    repealedContextEn: 'Historical Income Tax Ordinance, 1984 section 16F (excess stock dividend); omitted/repealed under Income Tax Act, 2023.',
    repealedContextBn: 'আয়কর অধ্যাদেশ, ১৯৮৪-এর ধারা ১৬এফ-ভিত্তিক ঐতিহাসিক খাত (অতিরিক্ত স্টক লভ্যাংশ); আয়কর আইন, ২০২৩-এ এই বিশেষ ধারাটি অন্তর্ভুক্ত নয়।',
    sourceUrl: 'https://bdlaws.minlaw.gov.bd/act-print-1429.html',
  },
  3: {
    sourceCode: '16G',
    itoSection: 'ITO 1984 s.16G',
    repealedContextEn: 'Historical Income Tax Ordinance, 1984 section 16G (excess retained earnings); omitted/repealed under Income Tax Act, 2023.',
    repealedContextBn: 'আয়কর অধ্যাদেশ, ১৯৮৪-এর ধারা ১৬জি-ভিত্তিক ঐতিহাসিক খাত (অতিরিক্ত রিটেইন্ড আর্নিংস); আয়কর আইন, ২০২৩-এ এটি রহিত/অনুপস্থিত।',
    sourceUrl: 'https://bdlaws.minlaw.gov.bd/act-print-1429.html',
  },
  61: {
    sourceCode: '53AA',
    itoSection: 'ITO 1984 s.53AA / Act 2023 s.98',
    repealedContextEn: 'Historical resident shipping business provision (ITO 1984 s.53AA; corresponding Act 2023 section 98 omitted/repealed). Historical reference only.',
    repealedContextBn: 'নিবাসী শিপিং ব্যবসার ঐতিহাসিক বিধান (অধ্যাদেশ ১৯৮৪ ধারা ৫৩এএ; আয়কর আইন, ২০২৩-এর ধারা ৯৮ রহিত/বিলুপ্ত)। কেবল ঐতিহাসিক তথ্যের জন্য।',
    sourceUrl: RESIDENT_CHAPTER,
  },
});

export const OWNER_REVIEW_HEADS: Readonly<Record<number, {
  readonly sourceCode: string;
  readonly reasonEn: string;
  readonly reasonBn: string;
}>> = Object.freeze({
  5: {
    sourceCode: '19AAAAA',
    reasonEn: 'Under NBR owner review: Bangla label is missing in source and English description duplicates ID 6 (19BBBBB). Disabled pending official clarification.',
    reasonBn: 'এনবিআর পর্যালোচনাধীন: মূল উৎসে বাংলা নাম অনুপস্থিত এবং ইংরেজি বিবরণ ৬ নম্বর খাতের (19BBBBB) অনুরূপ। চূড়ান্ত স্পষ্টীকরণের আগে স্থগিত।',
  },
  150: {
    sourceCode: '56(1)(28)',
    reasonEn: 'Under NBR owner review: duplicate generic catch-all wording matching withholding head 117. Disabled pending official clarification.',
    reasonBn: 'এনবিআর পর্যালোচনাধীন: উৎস করের ১১৭ নম্বর খাতের সাথে অভিন্ন সাধারণ বিবরণ। চূড়ান্ত স্পষ্টীকরণের আগে স্থগিত।',
  },
});

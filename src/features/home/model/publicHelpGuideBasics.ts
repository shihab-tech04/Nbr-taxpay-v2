export type HelpGuideCategory =
  | 'payments'
  | 'status'
  | 'travel'
  | 'withholding'
  | 'records'
  | 'security';

export type GuidePair = readonly [string, string];

export interface GuideStepEntry {
  readonly title: GuidePair;
  readonly web: GuidePair;
  readonly mobile: GuidePair;
}

export interface GuideEntry {
  readonly id: HelpGuideCategory;
  readonly en: string;
  readonly bn: string;
  readonly description: GuidePair;
  readonly steps: readonly GuideStepEntry[];
  readonly faqs: readonly { readonly q: GuidePair; readonly a: GuidePair }[];
}

export const GUIDE_CONTENT_BASICS: readonly GuideEntry[] = [
  {
    id: 'payments',
    en: 'Payment basics',
    bn: 'পেমেন্টের মূল বিষয়',
    description: ['Know what to check before paying.', 'কর পরিশোধের আগে যা যা যাচাই করবেন।'],
    steps: [
      {
        title: ['Choose a payment service', 'কর পরিশোধের সেবা বাছুন'],
        web: [
          'On Home, choose Pay Tax. Select My Tax Liability or Facilitate another taxpayer’s payment, then Tax with Return or Other Tax. The separate Pay Travel Tax action opens the passenger journey.',
          'হোমে কর পরিশোধ চাপুন। নিজের করদায় বা অন্য করদাতার কর পরিশোধে সহায়তা বেছে রিটার্নসহ কর বা অন্যান্য কর নির্বাচন করুন। আলাদা ভ্রমণ কর পরিশোধ বোতাম যাত্রীভিত্তিক ধাপ খুলবে।',
        ],
        mobile: [
          'Tap Pay Tax on Home, choose who you are paying for, then select Tax with Return or Other Tax. Use the separate Pay Travel Tax action for travel.',
          'মূল পাতায় কর পরিশোধ চাপুন, কার জন্য পরিশোধ করছেন বেছে রিটার্নসহ কর বা অন্যান্য কর নির্বাচন করুন। ভ্রমণ করের জন্য আলাদা ভ্রমণ কর পরিশোধ বোতাম ব্যবহার করুন।',
        ],
      },
      {
        title: ['Enter payer and amount details', 'করদাতা ও পরিমাণের তথ্য দিন'],
        web: [
          'Enter the taxpayer TIN and receipt mobile; if paying for another person, enter your name too. For Other Tax Payment, choose the matching head—Advance Tax, Tax against Demand (Assessed Demand), Penalty, Appellate Tribunal, Source Tax Deposit, or another eligible tax head—then enter the assessment year and amount. Keep Tax with Return separate; it cannot be combined with another head.',
          'করদাতার টিআইএন ও রসিদের মোবাইল নম্বর দিন; অন্যের পক্ষে দিলে নিজের নামও লিখুন। অন্যান্য কর পরিশোধে মিলে এমন খাত বেছে করবর্ষ ও পরিমাণ লিখুন—অগ্রিম কর, নোটিশের ভিত্তিতে কর (নির্ধারিত দাবি), জরিমানা, আপিল ট্রাইব্যুনাল, উৎসে কর বা অন্য প্রযোজ্য খাত। রিটার্নসহ কর অন্য খাতের সঙ্গে একত্রে দেওয়া যাবে না।',
        ],
        mobile: [
          'Enter taxpayer details, then for Other Tax Payment choose the matching head, assessment year and amount. Keep Tax with Return separate from every other head.',
          'করদাতার তথ্য দিন; এরপর অন্যান্য কর পরিশোধে খাত, করবর্ষ ও পরিমাণ বেছে নিন। রিটার্নসহ কর অন্য খাতের সঙ্গে একত্রে দেবেন না।',
        ],
      },
      {
        title: ['Review the payment summary', 'পেমেন্টের সারসংক্ষেপ যাচাই করুন'],
        web: [
          'Review the head and total, choose an online or bank-branch method, acknowledge the details, then see the payment status and available record.',
          'খাত ও মোট অর্থ যাচাই করে অনলাইন বা ব্যাংক শাখা বেছে নিন, তথ্য নিশ্চিত করুন এবং পেমেন্টের অবস্থা ও উপলব্ধ রেকর্ড দেখুন।',
        ],
        mobile: [
          'Check the total in Step 3, choose a method and confirm. Step 4 shows the outcome; a bank slip is not a completed payment.',
          'তৃতীয় ধাপে মোট অর্থ ও পদ্ধতি যাচাই করে নিশ্চিত করুন। চতুর্থ ধাপে অবস্থা দেখুন; ব্যাংক স্লিপ মানেই পেমেন্ট সম্পন্ন নয়।',
        ],
      },
    ],
    faqs: [
      {
        q: ['What should I check before payment?', 'পেমেন্টের আগে কী যাচাই করব?'],
        a: [
          'Taxpayer identity, purpose, year and amount against official guidance.',
          'সরকারি নির্দেশনা অনুযায়ী পরিচয়, উদ্দেশ্য, করবর্ষ ও পরিমাণ।',
        ],
      },
    ],
  },
  {
    id: 'status',
    en: 'Payment status',
    bn: 'পেমেন্টের অবস্থা',
    description: ['Understand references, receipts and settlement.', 'রেফারেন্স, রসিদ ও জমার অবস্থা জানুন।'],
    steps: [
      {
        title: ['Open the receipt lookup', 'রসিদ অনুসন্ধান খুলুন'],
        web: [
          'On Home, use Find a payment record below the banner to open payment status and receipt lookup.',
          'মূল পাতায় ব্যানারের নিচে পেমেন্ট রেকর্ড খুঁজুন ব্যবহার করে পেমেন্টের অবস্থা ও রসিদ অনুসন্ধান খুলুন।',
        ],
        mobile: [
          'On Home, use Find a payment record below the banner to open the mobile receipt lookup.',
          'মূল পাতায় ব্যানারের নিচে পেমেন্ট রেকর্ড খুঁজুন ব্যবহার করে মোবাইল রসিদ অনুসন্ধান খুলুন।',
        ],
      },
      {
        title: ['Search by payment reference', 'পেমেন্ট রেফারেন্স দিয়ে খুঁজুন'],
        web: [
          'Enter a challan, token or transaction reference and select Search records.',
          'চালান, টোকেন বা লেনদেনের রেফারেন্স লিখে রেকর্ড খুঁজুন চাপুন।',
        ],
        mobile: [
          'Type the reference into the lookup field, then tap Search records.',
          'অনুসন্ধান ঘরে রেফারেন্স লিখে রেকর্ড খুঁজুন চাপুন।',
        ],
      },
      {
        title: ['Check the lookup result', 'অনুসন্ধানের ফল যাচাই করুন'],
        web: [
          'Review matching receipt details. If none is found, use Report a payment issue or contact your provider.',
          'মিলে যাওয়া রসিদের তথ্য দেখুন। না পাওয়া গেলে পেমেন্টের সমস্যা জানান অথবা সেবাদাতার সঙ্গে যোগাযোগ করুন।',
        ],
        mobile: [
          'Open a matching receipt to inspect it. If the record is missing, follow the payment-issue option.',
          'মিলে যাওয়া রসিদ খুলে দেখুন। রেকর্ড না পেলে পেমেন্টের সমস্যা জানান বিকল্প ব্যবহার করুন।',
        ],
      },
    ],
    faqs: [
      {
        q: ['Does a receipt confirm tax credit?', 'রসিদ কি কর ক্রেডিট নিশ্চিত করে?'],
        a: [
          'No. Tax credit requires legal entitlement and verified reconciliation.',
          'না। কর ক্রেডিটের জন্য আইনগত অধিকার ও যাচাইকৃত সমন্বয় প্রয়োজন।',
        ],
      },
      {
        q: ['Why is my reference not found?', 'রেফারেন্স পাওয়া যাচ্ছে না কেন?'],
        a: [
          'Check the reference for typing errors, then contact your payment provider if needed.',
          'রেফারেন্সটি সঠিকভাবে লেখা হয়েছে কি না দেখুন, প্রয়োজনে পেমেন্ট সেবাদাতার সঙ্গে যোগাযোগ করুন।',
        ],
      },
    ],
  },
  {
    id: 'travel',
    en: 'Travel tax',
    bn: 'ভ্রমণ কর',
    description: ['Review the guest travel-tax workflow.', 'সাইন ইন ছাড়া ভ্রমণ করের ধাপ দেখুন।'],
    steps: [
      {
        title: ['Open Pay Travel Tax', 'ভ্রমণ কর পরিশোধ খুলুন'],
        web: [
          'On Home, select Pay Travel Tax. This action stays available as the hero artwork changes, and the form opens at passenger and receipt details.',
          'মূল পাতায় ভ্রমণ কর পরিশোধ করুন বেছে নিন। হিরোর ছবি বদলালেও বোতামটি একই থাকে, আর ফর্মটি প্রথমে যাত্রী ও রসিদের তথ্য দেখায়।',
        ],
        mobile: [
          'Tap Pay Travel Tax on Home. The form opens at passenger and receipt details.',
          'মূল পাতায় ভ্রমণ কর পরিশোধ করুন চাপুন। ফর্মটি প্রথমে যাত্রী ও রসিদের তথ্য দেখায়।',
        ],
      },
      {
        title: ['Find and add passengers', 'যাত্রী খুঁজে যোগ করুন'],
        web: [
          'For a Bangladeshi passenger, enter or select a sample passport and choose Check Passport; review the displayed details before Add passenger. This lookup uses sample records and is not government passport verification. Choose Foreign passenger to enter foreign-passenger details manually. After confirming the first passenger, you can add another. Enter the 11-digit mobile number for the receipt.',
          'বাংলাদেশি যাত্রীর জন্য নমুনা পাসপোর্ট লিখুন বা বেছে পাসপোর্ট যাচাই করুন চাপুন; যাত্রী যোগ করুন দেওয়ার আগে প্রদর্শিত তথ্য দেখুন। এই অনুসন্ধান নমুনা রেকর্ড ব্যবহার করে, সরকারি পাসপোর্ট যাচাই নয়। বিদেশি যাত্রার ক্ষেত্রে বিদেশি যাত্রী বেছে তথ্য হাতে লিখুন। প্রথম যাত্রী নিশ্চিত করার পর আরেকজন যোগ করা যাবে। রসিদের জন্য ১১ অঙ্কের মোবাইল নম্বর দিন।',
        ],
        mobile: [
          'Search or select a sample Bangladeshi passport and choose Check Passport, then review the displayed details before Add passenger. The lookup is not government verification. Choose Foreign passenger to enter details manually. After confirming the first passenger, add another if needed, then enter the 11-digit receipt mobile.',
          'নমুনা বাংলাদেশি পাসপোর্ট খুঁজুন বা বেছে পাসপোর্ট যাচাই করুন চাপুন, তারপর যাত্রী যোগ করুন দেওয়ার আগে প্রদর্শিত তথ্য দেখুন। এটি সরকারি যাচাই নয়। বিদেশি যাত্রা বেছে তথ্য হাতে লিখুন। প্রথম যাত্রী নিশ্চিত হলে প্রয়োজনমতো আরেকজন যোগ করে রসিদের ১১ অঙ্কের মোবাইল নম্বর দিন।',
        ],
      },
      {
        title: ['Choose travel details and review', 'ভ্রমণের তথ্য বেছে পর্যালোচনা করুন'],
        web: [
          'Continue to Travel details, choose land or water, and enter the departure port, destination and travel date. Then review the passenger amounts and combined total before proceeding to payment.',
          'ভ্রমণের তথ্যে গিয়ে স্থলপথ বা নৌপথ বেছে প্রস্থান বন্দর, গন্তব্য ও ভ্রমণের তারিখ দিন। এরপর পেমেন্টে যাওয়ার আগে যাত্রীভিত্তিক কর ও মোট অর্থ যাচাই করুন।',
        ],
        mobile: [
          'Choose land or water and complete the departure port, destination and date. Review the passenger amounts and combined total before payment.',
          'স্থলপথ বা নৌপথ বেছে প্রস্থান বন্দর, গন্তব্য ও তারিখ দিন। পেমেন্টের আগে যাত্রীভিত্তিক কর ও মোট অর্থ যাচাই করুন।',
        ],
      },
    ],
    faqs: [
      {
        q: ['Can I open the travel-tax form without an account?', 'অ্যাকাউন্ট ছাড়া ভ্রমণ করের ফর্ম খোলা যায়?'],
        a: [
          'Yes, open Pay travel tax from Home and follow the guest steps.',
          'হ্যাঁ, মূল পাতা থেকে ভ্রমণ কর পরিশোধ খুলে অতিথি হিসেবে ধাপগুলো অনুসরণ করুন।',
        ],
      },
      {
        q: ['Are the rates final?', 'দেখানো হার কি চূড়ান্ত?'],
        a: [
          'No. Rates and exemptions must be checked against the currently applicable official law.',
          'না। বর্তমান প্রযোজ্য সরকারি আইন অনুযায়ী হার ও অব্যাহতি যাচাই করতে হবে।',
        ],
      },
    ],
  },
];

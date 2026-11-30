export interface ExtraLawGroup {
  readonly heads: ReadonlyArray<readonly [number, string]>;
  readonly section: string;
  readonly titleEn: string;
  readonly titleBn: string;
  readonly descriptionEn: string;
  readonly descriptionBn: string;
  readonly sourceUrl: string;
}

const RESIDENT_CHAPTER = 'https://bdlaws.minlaw.gov.bd/act-1429/act-chapter-print-2349.html';
const DEDUCTION_CHAPTER = 'https://bdlaws.minlaw.gov.bd/act-1429/act-chapter-print-2351.html';
const ADVANCE_CHAPTER = 'https://bdlaws.minlaw.gov.bd/act-1429/act-chapter-print-2353.html';
const PENALTY_PART = 'https://bdlaws.minlaw.gov.bd/act-1429/act-part-print-555.html';
const FIRST_SCHEDULE = 'https://bdlaws.minlaw.gov.bd/act-1429/act-part-print-556.html';

export const EXTRA_RELATED_GROUPS: readonly ExtraLawGroup[] = [
  {
    heads: [[4, '19AAAA'], [6, '19BBBBB'], [7, '19DD'], [152, '19F']],
    section: '1st Schedule (Part 3)',
    titleEn: 'Special tax treatment for disclosed investments & assets',
    titleBn: 'প্রদর্শিত বিনিয়োগ ও সম্পদের বিশেষ কর বিধান',
    descriptionEn: 'Historical Finance Act and First Schedule special tax treatment regimes require verifying current Finance Act / Act 2023 eligibility directly before payment.',
    descriptionBn: 'প্রদর্শিত বিনিয়োগ বা সম্পদের বিশেষ কর বিধান প্রযোজ্য কি না তা পরিশোধের আগে বর্তমান অর্থ আইন ও আয়কর আইন, ২০২৩ অনুযায়ী আলাদাভাবে যাচাই করতে হবে।',
    sourceUrl: FIRST_SCHEDULE,
  },
  {
    heads: [[153, '19G']],
    section: '272',
    titleEn: 'Penalty for undisclosed assets or income',
    titleBn: 'অপ্রদর্শিত সম্পদ বা আয় সংক্রান্ত জরিমানা',
    descriptionEn: 'Income concealment and undisclosed asset penalty regimes depend on the applicable assessment provision under the Income Tax Act, 2023.',
    descriptionBn: 'অপ্রদর্শিত সম্পদ বা আয় গোপন সংক্রান্ত জরিমানা আয়কর আইন, ২০২৩-এর প্রযোজ্য কর নির্ধারণ বিধান সাপেক্ষ।',
    sourceUrl: PENALTY_PART,
  },
  {
    heads: [[51, '52M']],
    section: '95',
    titleEn: 'Freight forwarding & ticket agency commission',
    titleBn: 'ফ্রেইট ফরোয়ার্ডিং ও এজেন্সি কমিশন',
    descriptionEn: 'Qualifying agency and forwarding commission payments are subject to withholding under the resident deduction rules.',
    descriptionBn: 'প্রযোজ্য ফ্রেইট ফরোয়ার্ডিং ও এজেন্সি কমিশন পরিশোধে উৎসে কর কর্তনের বিধান রয়েছে।',
    sourceUrl: RESIDENT_CHAPTER,
  },
  {
    heads: [[56, '52T']],
    section: '113',
    titleEn: 'Payment in excess of life insurance premium',
    titleBn: 'জীবন বিমা প্রিমিয়ামের অতিরিক্ত অর্থ পরিশোধ',
    descriptionEn: 'Qualifying life insurance proceeds exceeding paid premiums may attract tax deduction subject to statutory exemptions.',
    descriptionBn: 'আইনি অব্যাহতি সাপেক্ষে জীবন বিমা পলিসিতে প্রদত্ত প্রিমিয়ামের অতিরিক্ত অর্থে কর কর্তন প্রযোজ্য হতে পারে।',
    sourceUrl: RESIDENT_CHAPTER,
  },
  {
    heads: [[58, '52V']],
    section: '115',
    titleEn: 'Deduction by cellular mobile phone operators',
    titleBn: 'সেলুলার মোবাইল অপারেটর কর্তৃক কর কর্তন',
    descriptionEn: 'Qualifying revenue-sharing, commission, or technical payments by mobile network operators attract deduction under this section.',
    descriptionBn: 'মোবাইল ফোন অপারেটর কর্তৃক প্রদত্ত নির্দিষ্ট রাজস্ব ভাগ বা কমিশনের ওপর কর কর্তনের বিধান রয়েছে।',
    sourceUrl: RESIDENT_CHAPTER,
  },
  {
    heads: [[80, '53HH']],
    section: '128',
    titleEn: 'Collection of tax from property lease',
    titleBn: 'সম্পত্তির ইজারা থেকে কর সংগ্রহ',
    descriptionEn: 'Qualifying property lease registration and agreements attract tax collection under the specified rules.',
    descriptionBn: 'প্রযোজ্য সম্পত্তির ইজারা দলিল বা চুক্তিতে নির্ধারিত নিয়মে কর সংগ্রহ প্রযোজ্য হয়।',
    sourceUrl: DEDUCTION_CHAPTER,
  },
  {
    heads: [[82, '53J'], [168, '53J(1)']],
    section: '109',
    titleEn: 'Withholding on rent of land, plant or machinery',
    titleBn: 'খালি জমি, প্লান্ট বা যন্ত্রপাতির ভাড়ায় উৎসে কর',
    descriptionEn: 'Qualifying rental payments for land, machinery, or equipment are subject to withholding at source.',
    descriptionBn: 'প্রযোজ্য খালি জমি, প্লান্ট বা যন্ত্রপাতির ভাড়ায় উৎসে কর কর্তনের বিধান প্রযোজ্য।',
    sourceUrl: RESIDENT_CHAPTER,
  },
  {
    heads: [[86, '53P']],
    section: '127',
    titleEn: 'Real estate developer payments to landowner',
    titleBn: 'ডেভেলপার কর্তৃক ভূমির মালিককে অর্থ পরিশোধ',
    descriptionEn: 'Sums paid by real estate developers to landowners under joint agreements are subject to deduction or collection rules.',
    descriptionBn: 'যৌথ আবাসন চুক্তির আওতায় ডেভেলপার কর্তৃক ভূমির মালিককে প্রদত্ত অর্থের ওপর কর কর্তন প্রযোজ্য।',
    sourceUrl: DEDUCTION_CHAPTER,
  },
  {
    heads: [[124, '73A']],
    section: '162',
    titleEn: 'Delay interest for late payment or filing',
    titleBn: 'বিলম্ব পরিশোধ বা দাখিলে বিলম্ব সুদ',
    descriptionEn: 'Statutory delay interest may apply when tax due is not paid within the prescribed assessment or return timeline.',
    descriptionBn: 'নির্ধারিত সময়ের মধ্যে প্রদেয় কর পরিশোধ না হলে বিধি অনুযায়ী বিলম্ব সুদ প্রযোজ্য হতে পারে।',
    sourceUrl: ADVANCE_CHAPTER,
  },
  {
    heads: [[128, '107G']],
    section: '276',
    titleEn: 'Penalty: statement of international transactions',
    titleBn: 'আন্তর্জাতিক লেনদেনের বিবরণী ব্যর্থতার জরিমানা',
    descriptionEn: 'Penalty provisions cover failure to submit a required statement of international transactions.',
    descriptionBn: 'আবশ্যক আন্তর্জাতিক লেনদেনের বিবরণী দাখিলে ব্যর্থতার জন্য জরিমানার বিধান রয়েছে।',
    sourceUrl: PENALTY_PART,
  },
  {
    heads: [[129, '107H']],
    section: '277',
    titleEn: 'Penalty: Transfer Pricing Officer notice non-compliance',
    titleBn: 'ট্রান্সফার প্রাইসিং নোটিশ অমান্যের জরিমানা',
    descriptionEn: 'Failure to comply with notices or document requests issued by the Transfer Pricing Officer attracts penalty.',
    descriptionBn: 'ট্রান্সফার প্রাইসিং কর্মকর্তার নোটিশ পরিপালনে ব্যর্থ হলে জরিমানা প্রযোজ্য হতে পারে।',
    sourceUrl: PENALTY_PART,
  },
  {
    heads: [[130, '107HH']],
    section: '278',
    titleEn: 'Penalty: transfer pricing return failure',
    titleBn: 'ট্রান্সফার প্রাইসিং রিটার্ন দাখিলে ব্যর্থতার জরিমানা',
    descriptionEn: 'Failure to file an international transaction or transfer pricing return within prescribed time attracts penalty.',
    descriptionBn: 'নির্ধারিত সময়ে ট্রান্সফার প্রাইসিং রিটার্ন দাখিল না করলে জরিমানা আরোপের বিধান রয়েছে।',
    sourceUrl: PENALTY_PART,
  },
  {
    heads: [[132, '123(2)']],
    section: '267',
    titleEn: 'Penalty: house rent payment not through banking channel',
    titleBn: 'ব্যাংকের মাধ্যমে বাড়ি ভাড়া জমা না দেওয়ার জরিমানা',
    descriptionEn: 'Specified landlords failing to receive qualifying house rent via banking channels face statutory penalty.',
    descriptionBn: 'নির্ধারিত বাড়ি ভাড়া ব্যাংক হিসাবের মাধ্যমে গ্রহণ না করলে বিধি অনুযায়ী জরিমানা প্রযোজ্য হতে পারে।',
    sourceUrl: PENALTY_PART,
  },
  {
    heads: [[134, '124(2)']],
    section: '266',
    titleEn: 'Penalty: failure to file withholding return or certificate',
    titleBn: 'উৎসে করের রিটার্ন বা সনদ দাখিল না করার জরিমানা',
    descriptionEn: 'Withholding agents failing to file withholding tax returns or issue certificates may be penalized.',
    descriptionBn: 'উৎসে করের রিটার্ন বা সনদ নির্ধারিত সময়ে দাখিল না করলে জরিমানা আরোপের বিধান।',
    sourceUrl: PENALTY_PART,
  },
  {
    heads: [[136, '124(4)']],
    section: '270',
    titleEn: 'Penalty: failure to furnish statutory information',
    titleBn: 'তথ্যাদি সরবরাহে ব্যর্থতার জরিমানা',
    descriptionEn: 'Failure to supply requested statutory tax information without reasonable cause attracts penalty.',
    descriptionBn: 'যুক্তিসঙ্গত কারণ ছাড়া তলবকৃত তথ্যাদি সরবরাহে ব্যর্থ হলে জরিমানা আরোপিত হতে পারে।',
    sourceUrl: PENALTY_PART,
  },
  {
    heads: [[138, '124AA']],
    section: '268',
    titleEn: 'Penalty: failure to verify Taxpayer Identification Number',
    titleBn: 'টিআইএন যাচাই করতে ব্যর্থতার জরিমানা',
    descriptionEn: 'Persons obligated to verify proof of return submission or TIN face penalty if omitted.',
    descriptionBn: 'আইনানুগ দায়িত্ব সত্ত্বেও টিআইএন বা রিটার্ন প্রমাণ যাচাই না করলে জরিমানা প্রযোজ্য হতে পারে।',
    sourceUrl: PENALTY_PART,
  },
  {
    heads: [[148, 'SRO214']],
    section: '139',
    titleEn: 'Presumptive tax on inland water carriers',
    titleBn: 'অভ্যন্তরীণ নৌযান বা কার্গোর অনুমিত আয়কর',
    descriptionEn: 'Inland ship, cargo, and coaster presumptive tax collection rules align with Act 2023 survey collection.',
    descriptionBn: 'অভ্যন্তরীণ নৌযান ও কার্গোর অনুমিত আয়কর সংগ্রহ আয়কর আইন, ২০২৩-এর সার্ভে সনদ বিধানের সাথে সম্পর্কিত।',
    sourceUrl: 'https://bdlaws.minlaw.gov.bd/act-print-1429/section-print-51969.html',
  },
  {
    heads: [[149, 'SRO215']],
    section: '138',
    titleEn: 'Presumptive tax on commercial motor vehicles',
    titleBn: 'বাণিজ্যিক বাস, ট্রাক বা মিনিবাসের অনুমিত আয়কর',
    descriptionEn: 'Commercial bus, truck, and minibus presumptive tax rules align with commercial vehicle registration/fitness collection.',
    descriptionBn: 'বাণিজ্যিক মোটরযানের অনুমিত আয়কর সংগ্রহ নিবন্ধন ও ফিটনেস নবায়নের বিধানের সাথে সম্পর্কিত।',
    sourceUrl: 'https://bdlaws.minlaw.gov.bd/act-1725/act-chapter-print-2816.html',
  },
] as const;

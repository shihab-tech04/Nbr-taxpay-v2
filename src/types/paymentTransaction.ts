import type { GiftDetails, YmdDateString } from './giftTax';

export type TaxHeadCategory =
  | 'tax_with_return' | 'advance_tax' | 'assessed_demand' | 'penalty'
  | 'source_tax' | 'appellate_tribunal' | 'other_tax' | 'travel_tax' | 'gift_tax';

export interface PaymentLineItem {
  allocationId?: string;
  headId: string;
  headCode: string;
  headNameEn: string;
  headNameBn: string;
  assessmentYear: string;
  amount: number;
  taxpayerTin?: string;
  taxpayerName?: string;
  recipientUserId?: string | null;
  passengerId?: string;
  zone?: string | null;
  circle?: string | null;
  range?: string | null;
  category?: TaxHeadCategory;
  remarks?: string;
  economicCode?: string;
  sectionReference?: string;
  codeProvenance?: 'economic-code' | 'source-section';
}

export interface TravelPassengerRecord {
  id: string;
  passengerName: string;
  passportType: 'BD' | 'Foreign';
  passportMasked: string;
  dob: string;
  nationality?: string;
  taxpayerTin?: string;
  ageOnTravelDate: number;
  amount: number;
  confirmed: boolean;
}

export interface TravelDetails {
  passengerName?: string;
  passportNumber?: string;
  passportMasked?: string;
  travelMode?: 'Land' | 'Water';
  departurePort?: string;
  destination: string;
  travelDate?: string;
  travelClass?: string;
  contactMobile?: string;
  passengers?: TravelPassengerRecord[];
}

export interface PaymentTransaction {
  id: string;
  transactionRef: string;
  taxpayerTin: string;
  taxpayerName: string;
  zone?: string;
  circle?: string;
  range?: string;
  beneficiaryTin?: string;
  beneficiaryName?: string;
  ownerScope?: string;
  originMode?: 'signed_in' | 'walk_in';
  walkInSessionId?: string;
  claimedByTin?: string;
  claimedAt?: string;
  category: TaxHeadCategory;
  giftDate?: YmdDateString;
  giftDetails?: GiftDetails;
  travelDetails?: TravelDetails;
  items: PaymentLineItem[];
  totalAmount: number;
  paymentChannelMode?: 'NOW' | 'OTC';
  paymentChannel: 'bKash' | 'Nagad' | 'Rocket' | 'Visa/Mastercard' | 'CityBank' | 'SonaliBank' | 'Zero-Tax' | 'Unavailable';
  status: 'Completed' | 'Pending' | 'Failed';
  createdAt: string;
  challanNumber: string;
  bankRef: string;
  receiptMobile?: string;
  receiptEmail?: string;
  nbrNoticeReference?: string;
  remarks?: string;
  idempotencyKey?: string;
}

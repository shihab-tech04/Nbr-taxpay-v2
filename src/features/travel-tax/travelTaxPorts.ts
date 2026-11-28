export type TravelMode = 'Land' | 'Water';

export interface TravelPortOption {
  nameEn: string;
  nameBn: string;
  mode: TravelMode;
  districtEn: string;
  districtBn: string;
}

export const LAND_PORT_OPTIONS: readonly TravelPortOption[] = [
  { nameEn: 'Benapole', nameBn: 'বেনাপোল', mode: 'Land', districtEn: 'Jashore', districtBn: 'যশোর' },
  { nameEn: 'Burimari', nameBn: 'বুড়িমারী', mode: 'Land', districtEn: 'Lalmonirhat', districtBn: 'লালমনিরহাট' },
  { nameEn: 'Nakugaon', nameBn: 'নাকুগাঁও', mode: 'Land', districtEn: 'Sherpur', districtBn: 'শেরপুর' },
  { nameEn: 'Banglabandha', nameBn: 'বাংলাবান্ধা', mode: 'Land', districtEn: 'Panchagarh', districtBn: 'পঞ্চগড়' },
  { nameEn: 'Sheola', nameBn: 'শেওলা', mode: 'Land', districtEn: 'Sylhet', districtBn: 'সিলেট' },
  { nameEn: 'Bhomra', nameBn: 'ভোমরা', mode: 'Land', districtEn: 'Satkhira', districtBn: 'সাতক্ষীরা' },
  { nameEn: 'Sonamasjid', nameBn: 'সোনামসজিদ', mode: 'Land', districtEn: 'Chapainawabganj', districtBn: 'চাঁপাইনবাবগঞ্জ' },
  { nameEn: 'Hili', nameBn: 'হিলি', mode: 'Land', districtEn: 'Dinajpur', districtBn: 'দিনাজপুর' },
  { nameEn: 'Akhaura', nameBn: 'আখাউড়া', mode: 'Land', districtEn: 'Brahmanbaria', districtBn: 'ব্রাহ্মণবাড়িয়া' },
  { nameEn: 'Tamabil', nameBn: 'তামাবিল', mode: 'Land', districtEn: 'Sylhet', districtBn: 'সিলেট' },
  { nameEn: 'Bibirbazar', nameBn: 'বিবিরবাজার', mode: 'Land', districtEn: 'Cumilla', districtBn: 'কুমিল্লা' },
  { nameEn: 'Bholaganj', nameBn: 'ভোলাগঞ্জ', mode: 'Land', districtEn: 'Sylhet', districtBn: 'সিলেট' },
  { nameEn: 'Sonahat', nameBn: 'সোনাহাট', mode: 'Land', districtEn: 'Kurigram', districtBn: 'কুড়িগ্রাম' },
  { nameEn: 'Dhanua Kamalpur', nameBn: 'ধানুয়া কামালপুর', mode: 'Land', districtEn: 'Jamalpur', districtBn: 'জামালপুর' },
  { nameEn: 'Gobrakura-Koroitoli', nameBn: 'গোবরাকুড়া-কড়ইতলী', mode: 'Land', districtEn: 'Mymensingh', districtBn: 'ময়মনসিংহ' },
  { nameEn: 'Teknaf', nameBn: 'টেকনাফ স্থলবন্দর', mode: 'Land', districtEn: "Cox's Bazar", districtBn: 'কক্সবাজার' },
] as const;

export const WATER_PORT_OPTIONS: readonly TravelPortOption[] = [
  { nameEn: 'Chattogram Port', nameBn: 'চট্টগ্রাম বন্দর', mode: 'Water', districtEn: 'Chattogram', districtBn: 'চট্টগ্রাম' },
  { nameEn: 'Mongla Port', nameBn: 'মোংলা বন্দর', mode: 'Water', districtEn: 'Bagerhat', districtBn: 'বাগেরহাট' },
  { nameEn: 'Payra Port', nameBn: 'পায়রা বন্দর', mode: 'Water', districtEn: 'Patuakhali', districtBn: 'পটুয়াখালী' },
  { nameEn: 'Teknaf Jetty', nameBn: 'টেকনাফ জেটি', mode: 'Water', districtEn: "Cox's Bazar", districtBn: 'কক্সবাজার' },
  { nameEn: 'Narayanganj River Port', nameBn: 'নারায়ণগঞ্জ নদীবন্দর', mode: 'Water', districtEn: 'Narayanganj', districtBn: 'নারায়ণগঞ্জ' },
] as const;

export const LAND_PORTS: readonly string[] = LAND_PORT_OPTIONS.map((p) => p.nameEn);
export const WATER_PORTS: readonly string[] = WATER_PORT_OPTIONS.map((p) => p.nameEn);
export const TRAVEL_PORTS: readonly TravelPortOption[] = [...LAND_PORT_OPTIONS, ...WATER_PORT_OPTIONS];

export function getPortsForMode(mode: TravelMode): readonly TravelPortOption[] {
  return mode === 'Land' ? LAND_PORT_OPTIONS : WATER_PORT_OPTIONS;
}

export function isPortValidForMode(port: string, mode: TravelMode): boolean {
  const clean = port.trim();
  if (!clean) return false;
  return getPortsForMode(mode).some((entry) => entry.nameEn === clean);
}

export function resolvePortForModeSwitch(currentPort: string, nextMode: TravelMode): string {
  return isPortValidForMode(currentPort, nextMode) ? currentPort.trim() : '';
}

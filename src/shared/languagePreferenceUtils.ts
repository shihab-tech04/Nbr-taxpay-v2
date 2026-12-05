import type { Language } from '../types/tax';
import { PUBLIC_PREVIEW } from './previewMode';
import { readAppStorage } from './storageAdapter';

export function resolveLanguageStorageKey(isAuthenticated: boolean, userTin: string): string {
  const cleanTin = userTin.trim();
  if (!PUBLIC_PREVIEW && isAuthenticated && cleanTin) {
    return `sohojkor_lang_acct_${cleanTin}`;
  }
  return 'sohojkor_lang';
}

export function readStoredLanguageForKey(storageKey: string): Language {
  const saved = readAppStorage(storageKey);
  return saved === 'bn' ? 'bn' : 'en';
}

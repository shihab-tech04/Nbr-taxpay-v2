import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { enTranslation } from './en';
import { bnTranslation } from './bn';

const resources = {
  en: { translation: enTranslation },
  bn: { translation: bnTranslation },
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = i18n.language === 'bn' ? 'bn' : 'en';
  i18n.on('languageChanged', (lng) => {
    document.documentElement.lang = lng === 'bn' ? 'bn' : 'en';
  });
}

export default i18n;

import { createContext, useContext, useState } from 'react';

const LanguageContext = createContext(null);

const DICTIONARY = {
  en: {
    heroTitle: 'Trusted home, health, and tutoring services across Pakistan.',
    heroSub:
      'Book verified electricians, home physicians, and tutors in seconds. Track every arrival live and pay once from your Sahulat Wallet.',
    browseCta: 'Browse Services',
    trackCta: 'Track a Booking',
    servicesHeading: '01. Core Household & Health Capabilities',
    howTitle: '02. From Request to Verified Completion',
    faqTitle: '03. Platform Policies & Trust Standards',
  },
  ur: {
    heroTitle: 'گھر، صحت اور ٹیوشن کی تصدیق شدہ خدمات ایک جگہ۔',
    heroSub:
      'مستند ٹیکنیشنز، ڈاکٹرز اور اساتذہ چند لمحوں میں بک کریں۔ لائیو اسٹیٹس دیکھیں اور سہولت والٹ سے محفوظ ادائیگی کریں۔',
    browseCta: 'خدمات دیکھیں',
    trackCta: 'بکنگ ٹریک کریں',
    servicesHeading: '01. بنیادی گھریلو اور صحت کی سہولیات',
    howTitle: '02. بکنگ سے تکمیل تک کا مکمل سفر',
    faqTitle: '03. پالیسیاں اور حفاظتی معیار',
  },
};

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('en');

  const toggleLanguage = () => setLang((prev) => (prev === 'en' ? 'ur' : 'en'));
  const t = DICTIONARY[lang];

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}

import type { LegalRule } from './types.ts';

export const POLICE_RULES: LegalRule[] = [
  {
    id: 'const-art-22-1',
    moduleId: 'police-stop',
    act: 'Constitution of India',
    section: 'Article 22(1) & BNSS Section 47',
    legacySection: 'Formerly CrPC Section 50',
    title: {
      en: 'Right to Know Grounds of Arrest & Consult an Advocate',
      hi: 'गिरफ्तारी का कारण जानने और वकील से सलाह लेने का अधिकार',
    },
    summary: {
      en: 'No arrested person may be detained without being informed as soon as may be of the grounds of arrest, nor denied the right to consult and be defended by a legal practitioner.',
      hi: 'किसी भी गिरफ्तार व्यक्ति को यथाशीघ्र गिरफ्तारी के कारण बताए बिना हिरासत में नहीं रखा जा सकता, और न ही उसे अपने पसंद के वकील से सलाह लेने के अधिकार से वंचित किया जा सकता है।',
    },
    verified: true,
    sourceUrl: 'https://legislative.gov.in/constitution-of-india/',
    lastChecked: '2026-10-15',
  },
  {
    id: 'const-art-22-2',
    moduleId: 'police-stop',
    act: 'Constitution of India',
    section: 'Article 22(2) & BNSS Section 58',
    legacySection: 'Formerly CrPC Section 57',
    title: {
      en: 'Production Before Magistrate Within 24 Hours',
      hi: '24 घंटे के भीतर मजिस्ट्रेट के सामने पेश किए जाने का अधिकार',
    },
    summary: {
      en: 'Every person arrested and detained in custody must be produced before the nearest Magistrate within 24 hours (excluding journey time from place of arrest to court).',
      hi: 'गिरफ्तार किए गए प्रत्येक व्यक्ति को 24 घंटे के भीतर (यात्रा समय को छोड़कर) निकटतम मजिस्ट्रेट के सामने पेश करना अनिवार्य है।',
    },
    deadlineDays: 1,
    verified: true,
    sourceUrl: 'https://legislative.gov.in/constitution-of-india/',
    lastChecked: '2026-10-15',
  },
  {
    id: 'bnss-36-memo',
    moduleId: 'police-stop',
    act: 'Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)',
    section: 'Section 36 & Section 48',
    legacySection: 'Formerly CrPC Sections 41B & 50A',
    title: {
      en: 'Arrest Memo & Right to Inform Family or Friend',
      hi: 'अरेस्ट मेमो और परिवार या मित्र को सूचित करने का अधिकार',
    },
    summary: {
      en: 'Police must prepare a written arrest memorandum attested by at least one witness (preferably a family member or respected local person) and inform a nominated relative or friend.',
      hi: 'पुलिस को कम से कम एक गवाह द्वारा सत्यापित लिखित अरेस्ट मेमो बनाना होगा और गिरफ्तार व्यक्ति द्वारा नामित परिवारजन या मित्र को सूचित करना होगा।',
    },
    verified: true,
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastChecked: '2026-10-15',
  },
  {
    id: 'bnss-35-notice',
    moduleId: 'police-stop',
    act: 'Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)',
    section: 'Section 35(3)',
    legacySection: 'Formerly CrPC Section 41A',
    title: {
      en: 'Notice of Appearance (Offences Punishable Up to 7 Years)',
      hi: 'उपस्थिति नोटिस (7 वर्ष तक की सज़ा वाले मामलों में)',
    },
    summary: {
      en: 'Where arrest is not immediately required for offences punishable up to 7 years, police may issue a written notice to appear for questioning. Verify exact applicability with an advocate.',
      hi: '7 वर्ष तक की सज़ा वाले मामलों में जहाँ तुरंत गिरफ्तारी आवश्यक न हो, पुलिस पूछताछ के लिए लिखित नोटिस जारी कर सकती है। सटीक लागू होने की पुष्टि वकील से करें।',
    },
    verified: false,
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastChecked: '2026-10-15',
  },
  {
    id: 'lsa-free-aid',
    moduleId: 'police-stop',
    act: 'Constitution Article 39A & Legal Services Authorities Act, 1987',
    section: 'Section 12 (Free Legal Aid)',
    title: {
      en: 'Right to Free Legal Aid When Unable to Afford a Lawyer',
      hi: 'वकील का खर्च न उठा पाने पर निःशुल्क कानूनी सहायता का अधिकार',
    },
    summary: {
      en: 'Eligible citizens (including persons in custody, women, children, SC/ST, and low-income brackets per state threshold) are entitled to free legal aid via DLSA/NALSA.',
      hi: 'पात्र नागरिकों (हिरासत में व्यक्ति, महिलाएं, बच्चे, अनुसूचित जाति/जनजाति और निर्धारित आय वर्ग) को जिला/राष्ट्रीय विधिक सेवा प्राधिकरण से निःशुल्क वकील मिलता है।',
    },
    verified: false,
    sourceUrl: 'https://nalsa.gov.in/',
    lastChecked: '2026-10-15',
  },
];

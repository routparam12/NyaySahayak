import type { LegalModule } from '../rules/types.ts';

export const noticeExplainerModule: LegalModule = {
  id: 'notice-explainer',
  title: {
    en: 'I Received a Notice or Summons',
    hi: 'मुझे कोई कानूनी नोटिस या समन मिला है',
  },
  shortDescription: {
    en: 'Upload a photo/PDF or paste notice text for an instant plain-language breakdown.',
    hi: 'नोटिस की फोटो/पीडीएफ अपलोड करें या टेक्स्ट पेस्ट करें और सरल भाषा में समझें।',
  },
  icon: 'notice',
  defaultSeverity: 'AMBER',
  reviewedBy: 'Adv. [Pending Panel Advocate Review]',
  lastReviewedDate: '2026-10-15',
  version: '1.0.0',
  ruleIds: ['bnss-63-summons', 'bnss-179-witness', 'lok-adalat-notice'],
  questions: [],
  severityRules: [],
  resultTemplates: {
    GREEN: {
      headline: { en: 'Notice Explained', hi: 'नोटिस का सरल विवरण' },
      summary: { en: 'Review key dates and next steps.', hi: 'मुख्य तिथियां और अगले कदम देखें।' },
      rights: [],
      doInNext30Mins: [],
      doNotDo: [],
      askInWriting: [],
    },
    AMBER: {
      headline: { en: 'Notice / Summons Explanation', hi: 'नोटिस / समन का विवरण' },
      summary: { en: 'This is an explanation, not legal advice. Verify with an advocate.', hi: 'यह केवल जानकारी है, कानूनी सलाह नहीं। कृपया वकील से पुष्टि करें।' },
      rights: [
        { en: 'Right to verify the court case number or e-Courts record before acting.', hi: 'कार्रवाई से पहले ई-कोर्ट (eCourts) पोर्टल पर केस नंबर की सत्यता जांचने का अधिकार।' },
      ],
      doInNext30Mins: [
        { en: 'Check the appearance date and issuing court/authority carefully.', hi: 'पेशी की तारीख और जारी करने वाले न्यायालय/अधिकारी का नाम ध्यान से जांचें।' },
      ],
      doNotDo: [
        { en: 'Do NOT ignore a valid court summons.', hi: 'किसी वैध अदालती समन को नज़रअंदाज़ न करें।' },
      ],
      askInWriting: [
        { en: 'Certified copy of the complaint or notice annexures if missing.', hi: 'यदि संलग्नक न हों तो शिकायत या नोटिस की प्रमाणित प्रति।' },
      ],
    },
    RED: {
      headline: { en: 'Urgent Summons / Warrant Warning', hi: 'तत्काल समन / वारंट चेतावनी' },
      summary: { en: 'Consult an advocate immediately.', hi: 'तुरंत वकील से संपर्क करें।' },
      rights: [],
      doInNext30Mins: [],
      doNotDo: [],
      askInWriting: [],
    },
  },
  officialLinks: [
    {
      label: { en: 'eCourts Services (services.ecourts.gov.in)', hi: 'ई-कोर्ट सेवाएं' },
      url: 'https://services.ecourts.gov.in/',
      description: { en: 'Verify CNR number, case status, and next hearing date online.', hi: 'CNR नंबर और अगली सुनवाई की तारीख ऑनलाइन जांचें।' },
    },
  ],
  deadlines: [],
  documents: [
    {
      templateId: 'case-brief-advocate',
      name: { en: 'Case Brief for Advocate (Structured Summary)', hi: 'वकील के लिए केस ब्रीफ' },
      tier: 'SELF-SERVE',
      minSeverityAllowed: ['GREEN', 'AMBER', 'RED'],
      requiredFields: ['applicantName'],
    },
  ],
  papersChecklist: [
    { en: 'Original notice/summons and envelope showing date received', hi: 'मूल नोटिस/समन और लिफाफा (प्राप्ति की तारीख सहित)' },
    { en: 'Any prior correspondence or receipts related to the dispute', hi: 'विवाद से जुड़े पुराने पत्र या रसीदें' },
  ],
};

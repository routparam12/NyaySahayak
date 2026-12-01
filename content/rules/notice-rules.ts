import type { LegalRule } from './types.ts';

export const NOTICE_RULES: LegalRule[] = [
  {
    id: 'bnss-63-summons',
    moduleId: 'notice-explainer',
    act: 'Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)',
    section: 'Sections 63 – 66',
    legacySection: 'Formerly CrPC Sections 61 – 64',
    title: {
      en: 'Form & Service of Court Summons',
      hi: 'अदालती समन का प्रारूप और तामील',
    },
    summary: {
      en: 'A valid court summons must be in writing (or authorised electronic form with court seal), specify the court, case number, and date/time to appear.',
      hi: 'वैध अदालती समन लिखित (या न्यायालय की मुहर सहित अधिकृत इलेक्ट्रॉनिक रूप में) होना चाहिए, जिसमें न्यायालय, केस नंबर और पेशी की तारीख दर्ज हो।',
    },
    verified: true,
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastChecked: '2026-10-15',
  },
  {
    id: 'bnss-179-witness',
    moduleId: 'notice-explainer',
    act: 'Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)',
    section: 'Section 179',
    legacySection: 'Formerly CrPC Section 160',
    title: {
      en: 'Police Power to Require Attendance of Witnesses',
      hi: 'गवाहों की उपस्थिति के लिए पुलिस नोटिस',
    },
    summary: {
      en: 'An investigating officer may require attendance in writing; statutory protections apply regarding place of examination for women, seniors, and persons under 15 (verify exact age/gender thresholds with advocate).',
      hi: 'जांच अधिकारी लिखित रूप में उपस्थिति मांग सकता है; महिलाओं, वरिष्ठ नागरिकों और बच्चों के लिए पूछताछ के स्थान संबंधी विशेष सुरक्षा नियम लागू होते हैं (वकील से पुष्टि करें)।',
    },
    verified: false,
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastChecked: '2026-10-15',
  },
  {
    id: 'lok-adalat-notice',
    moduleId: 'notice-explainer',
    act: 'Legal Services Authorities Act, 1987',
    section: 'Section 20 (Lok Adalat Notice)',
    title: {
      en: 'Lok Adalat / Pre-Litigation Conciliation Notice',
      hi: 'लोक अदालत / पूर्व-मुकदमा समझौता नोटिस',
    },
    summary: {
      en: 'An invitation to settle compoundable traffic challans or civil disputes amicably; appearing is voluntary for pre-litigation conciliation, though ignoring a regular court summons can trigger adverse orders.',
      hi: 'समझौता योग्य ट्रैफिक चालान या सिविल विवादों को आपसी सहमति से निपटाने का निमंत्रण। नियमित कोर्ट समन को नज़रअंदाज़ करने पर प्रतिकूल आदेश हो सकता है।',
    },
    verified: false,
    sourceUrl: 'https://nalsa.gov.in/',
    lastChecked: '2026-10-15',
  },
];

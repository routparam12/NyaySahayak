import type { LegalRule } from './types.ts';

export const TRAFFIC_RULES: LegalRule[] = [
  {
    id: 'mv-177-general',
    moduleId: 'traffic-challan',
    act: 'Motor Vehicles Act, 1988 (Amended 2019)',
    section: 'Section 177',
    title: {
      en: 'General Traffic Rule Offence',
      hi: 'सामान्य यातायात नियम उल्लंघन',
    },
    summary: {
      en: 'Applies where no specific penalty is provided elsewhere in the Act. Compounding fine limits vary by state notification (PENDING ADVOCATE REVIEW for your state).',
      hi: 'जहाँ अधिनियम में अन्यत्र कोई विशिष्ट जुर्माना नहीं दिया गया है। राज्य की अधिसूचना के अनुसार जुर्माना अलग हो सकता है (वकील द्वारा सत्यापन लंबित)।',
    },
    fineRangeInr: '₹500 (first) / ₹1,500 (subsequent) — state compounding notification may differ',
    verified: false,
    sourceUrl: 'https://morth.nic.in/motor-vehicles-amendment-act-2019',
    lastChecked: '2026-10-15',
  },
  {
    id: 'mv-183-speeding',
    moduleId: 'traffic-challan',
    act: 'Motor Vehicles Act, 1988 (Amended 2019)',
    section: 'Section 183',
    title: {
      en: 'Driving at Excessive Speed',
      hi: 'निर्धारित गति से तेज़ वाहन चलाना',
    },
    summary: {
      en: 'Covers overspeeding detected by speed cameras or officers. State compounding fees vary by vehicle class and state gazette notification.',
      hi: 'स्पीड कैमरा या पुलिस द्वारा पकड़े गए तेज़ गति के मामलों पर लागू। राज्य और वाहन श्रेणी के अनुसार जुर्माना भिन्न हो सकता है।',
    },
    fineRangeInr: '₹1,000 – ₹2,000 (LMV) / ₹2,000 – ₹4,000 (medium/heavy) — verify state slab',
    verified: false,
    sourceUrl: 'https://morth.nic.in/motor-vehicles-amendment-act-2019',
    lastChecked: '2026-10-15',
  },
  {
    id: 'mv-185-drink-driving',
    moduleId: 'traffic-challan',
    act: 'Motor Vehicles Act, 1988 (Amended 2019)',
    section: 'Section 185',
    title: {
      en: 'Driving by a Drunken Person or Under Influence',
      hi: 'शराब या नशे के प्रभाव में वाहन चलाना',
    },
    summary: {
      en: 'Triggered when breathalyser or blood test exceeds 30 mg alcohol per 100 ml blood. Typically requires court appearance rather than online e-challan payment.',
      hi: 'ब्रेथ एनालाइज़र या रक्त जांच में 100 मिलीलीटर रक्त में 30 मिलीग्राम से अधिक अल्कोहल पाए जाने पर लागू। आमतौर पर कोर्ट में पेशी आवश्यक होती है।',
    },
    fineRangeInr: 'Up to ₹10,000 and/or imprisonment up to 6 months (first offence) — verify with advocate',
    verified: false,
    sourceUrl: 'https://morth.nic.in/motor-vehicles-amendment-act-2019',
    lastChecked: '2026-10-15',
  },
  {
    id: 'mv-207-seizure',
    moduleId: 'traffic-challan',
    act: 'Motor Vehicles Act, 1988',
    section: 'Section 207 & Section 206',
    title: {
      en: 'Power to Detain Vehicle or Impound Driving Licence',
      hi: 'वाहन या ड्राइविंग लाइसेंस ज़ब्त करने का अधिकार',
    },
    summary: {
      en: 'Officers may detain a vehicle or impound documents if valid registration, permit, or licence is missing; a formal receipt/seizure slip must be issued.',
      hi: 'वैध पंजीकरण, परमिट या लाइसेंस न होने पर अधिकारी वाहन या दस्तावेज़ ज़ब्त कर सकते हैं; इसके लिए लिखित रसीद/मेमो देना आवश्यक है।',
    },
    verified: true,
    sourceUrl: 'https://parivahan.gov.in/',
    lastChecked: '2026-10-15',
  },
  {
    id: 'cmvr-167-challan-window',
    moduleId: 'traffic-challan',
    act: 'Central Motor Vehicles Rules (Rule 167)',
    section: 'Rule 167 (e-Challan Disposal Window)',
    title: {
      en: '60-Day e-Challan Payment / Virtual Court Transfer Window',
      hi: 'ई-चालान भुगतान या वर्चुअल कोर्ट स्थानांतरण की 60-दिन की अवधि',
    },
    summary: {
      en: 'Unpaid e-challans are generally scheduled to move to Virtual Court or regular court after the statutory notice window (commonly 60 days; check your state portal).',
      hi: 'अवैतनिक ई-चालान निर्धारित नोटिस अवधि (आमतौर पर 60 दिन; अपने राज्य के पोर्टल पर जांचें) के बाद वर्चुअल या नियमित कोर्ट में भेजे जाते हैं।',
    },
    deadlineDays: 60,
    stateSpecific: {
      DL: { deadlineDays: 60, portalUrl: 'https://traffic.delhipolice.gov.in/' },
      MH: { deadlineDays: 60, portalUrl: 'https://mahatrafficechallan.gov.in/' },
      KA: { deadlineDays: 60, portalUrl: 'https://karnatakaone.gov.in/' },
    },
    verified: false,
    sourceUrl: 'https://echallan.parivahan.gov.in/',
    lastChecked: '2026-10-15',
  },
  {
    id: 'bns-281-rash-driving',
    moduleId: 'traffic-challan',
    act: 'Bharatiya Nyaya Sanhita, 2023 (BNS)',
    section: 'Section 281',
    legacySection: 'Formerly IPC Section 279',
    title: {
      en: 'Rash Driving or Riding on a Public Way',
      hi: 'सार्वजनिक मार्ग पर लापरवाही से वाहन चलाना',
    },
    summary: {
      en: 'Criminal provision invoked alongside traffic sections when driving endangers human life or is likely to cause hurt/injury.',
      hi: 'जब वाहन चलाने से मानव जीवन खतरे में पड़े या चोट लगने की संभावना हो, तो यह आपराधिक धारा लागू की जा सकती है।',
    },
    verified: true,
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastChecked: '2026-10-15',
  },
  {
    id: 'bns-125-endangering-life',
    moduleId: 'traffic-challan',
    act: 'Bharatiya Nyaya Sanhita, 2023 (BNS)',
    section: 'Section 125',
    legacySection: 'Formerly IPC Sections 336 / 337 / 338',
    title: {
      en: 'Act Endangering Life or Personal Safety (Injury Cases)',
      hi: 'जीवन या व्यक्तिगत सुरक्षा को खतरे में डालना (चोट के मामले)',
    },
    summary: {
      en: 'Applies when rash or negligent conduct causes hurt or grievous hurt to another person. Requires immediate legal representation.',
      hi: 'जब लापरवाही से किसी व्यक्ति को साधारण या गंभीर चोट पहुंचे। इसमें तुरंत वकील की सहायता आवश्यक है।',
    },
    verified: true,
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastChecked: '2026-10-15',
  },
];

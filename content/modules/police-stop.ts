import type { LegalModule } from '../rules/types.ts';

export const policeStopModule: LegalModule = {
  id: 'police-stop',
  title: {
    en: 'Police Stopped or Arrested Me (or Someone I Know)',
    hi: 'पुलिस ने मुझे (या किसी परिचित को) रोका या गिरफ्तार किया है',
  },
  shortDescription: {
    en: 'Know your constitutional & BNSS rights during police questioning, detention, or arrest.',
    hi: 'पुलिस पूछताछ, हिरासत या गिरफ्तारी के दौरान अपने संवैधानिक और BNSS अधिकार जानें।',
  },
  icon: 'police',
  defaultSeverity: 'AMBER',
  supportsUrgentSkip: true,
  urgentSkipAnswerPreset: {
    happening_now: 'yes',
  },
  reviewedBy: 'Adv. [Pending Panel Advocate Review]',
  lastReviewedDate: '2026-10-15',
  version: '1.0.0',
  ruleIds: [
    'const-art-22-1',
    'const-art-22-2',
    'bnss-36-memo',
    'bnss-35-notice',
    'lsa-free-aid',
  ],
  questions: [
    {
      id: 'happening_now',
      text: {
        en: 'Is this police stop or detention happening right now?',
        hi: 'क्या पुलिस द्वारा रोका जाना या हिरासत अभी इस समय हो रही है?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'yes', label: { en: 'Yes, happening right now', hi: 'हाँ, अभी हो रहा है' } },
        { value: 'earlier', label: { en: 'No, it happened earlier / preparing in advance', hi: 'नहीं, पहले हुआ था / पहले से जानकारी चाहिए' } },
      ],
    },
    {
      id: 'situation_type',
      text: {
        en: 'Are they detained/arrested, or only being questioned?',
        hi: 'क्या हिरासत या गिरफ्तारी हुई है, या केवल पूछताछ हो रही है?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'questioned', label: { en: 'Only questioned or called to police station (not arrested)', hi: 'केवल पूछताछ या थाने बुलाया गया है (गिरफ्तारी नहीं)' } },
        { value: 'detained_or_arrested', label: { en: 'Detained or arrested (not free to leave)', hi: 'हिरासत में लिया गया है या गिरफ्तार किया गया है' }, isRedFlag: true },
      ],
    },
    {
      id: 'anyone_injured',
      text: {
        en: 'Is anyone injured or needing urgent medical help?',
        hi: 'क्या किसी को चोट लगी है या तुरंत चिकित्सा सहायता चाहिए?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'no', label: { en: 'No injury', hi: 'कोई चोट नहीं है' } },
        { value: 'yes', label: { en: 'Yes, someone is injured', hi: 'हाँ, किसी को चोट लगी है' }, isRedFlag: true },
      ],
    },
    {
      id: 'family_informed',
      text: {
        en: 'Has a family member or trusted friend been informed?',
        hi: 'क्या परिवार के किसी सदस्य या भरोसेमंद मित्र को सूचित किया गया है?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'yes', label: { en: 'Yes, family knows', hi: 'हाँ, परिवार को पता है' } },
        { value: 'no', label: { en: 'No, nobody knows yet', hi: 'नहीं, अभी किसी को नहीं बताया गया है' } },
      ],
    },
    {
      id: 'has_lawyer',
      text: {
        en: 'Does the person have a lawyer right now?',
        hi: 'क्या इस समय आपके/उनके पास कोई वकील है?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'yes', label: { en: 'Yes, has a lawyer', hi: 'हाँ, वकील है' } },
        { value: 'no', label: { en: 'No lawyer yet', hi: 'अभी कोई वकील नहीं है' } },
      ],
    },
    {
      id: 'alleged_offence',
      text: {
        en: 'What is the alleged offence (if known)?',
        hi: 'कथित आरोप किस श्रेणी का है (यदि पता हो)?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'minor', label: { en: 'Minor / bailable matter (e.g., petty dispute or notice)', hi: 'सामान्य / जमानती मामला' } },
        { value: 'not_sure', label: { en: 'Not sure / police have not told clearly', hi: 'पता नहीं / पुलिस ने स्पष्ट नहीं बताया' } },
        { value: 'serious', label: { en: 'Serious or non-bailable offence', hi: 'गंभीर या गैर-जमानती अपराध' }, isRedFlag: true },
      ],
    },
    {
      id: 'repeat_offence',
      text: {
        en: 'Is there any prior case or repeat allegation?',
        hi: 'क्या पहले से कोई मामला दर्ज है या यह दोबारा आरोप है?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'first', label: { en: 'No prior case / first time', hi: 'पहली बार / कोई पुराना मामला नहीं' } },
        { value: 'repeat', label: { en: 'Yes, prior or repeat case', hi: 'हाँ, पहले भी मामला रहा है' }, isRedFlag: true },
      ],
    },
    {
      id: 'state',
      text: {
        en: 'Which State or Union Territory is this in?',
        hi: 'यह किस राज्य या केंद्र शासित प्रदेश का मामला है?',
      },
      type: 'state',
      required: true,
    },
  ],
  severityRules: [
    {
      severity: 'RED',
      reason: {
        en: 'Custody/arrest, injury, serious/non-bailable allegations, or repeat allegations require immediate representation by an advocate or free legal aid.',
        hi: 'हिरासत/गिरफ्तारी, चोट, गंभीर/गैर-जमानती आरोप या पुराने मामले में तुरंत वकील या निःशुल्क कानूनी सहायता आवश्यक है।',
      },
      whenAny: [
        { questionId: 'situation_type', equals: 'detained_or_arrested' },
        { questionId: 'anyone_injured', equals: 'yes' },
        { questionId: 'alleged_offence', equals: 'serious' },
        { questionId: 'repeat_offence', equals: 'repeat' },
      ],
    },
    {
      severity: 'AMBER',
      reason: {
        en: 'Police questioning or station visits carry legal risks. Know your rights before speaking or signing anything, and consult an advocate.',
        hi: 'पुलिस पूछताछ या थाने जाने में कानूनी जोखिम होता है। कुछ भी बोलने या हस्ताक्षर करने से पहले अपने अधिकार जानें और वकील से सलाह लें।',
      },
      whenAny: [
        { questionId: 'situation_type', equals: 'questioned' },
      ],
    },
  ],
  resultTemplates: {
    GREEN: {
      headline: { en: 'Know Your Rights During Police Inquiry', hi: 'पुलिस पूछताछ के दौरान अपने अधिकार जानें' },
      summary: {
        en: 'Even for routine inquiries, verify the written notice and consult a lawyer if unsure.',
        hi: 'सामान्य पूछताछ में भी लिखित नोटिस की जांच करें और संदेह होने पर वकील से बात करें।',
      },
      rights: [
        { en: 'Right to ask for the officer’s name, rank, and police station.', hi: 'अधिकारी का नाम, पद और थाना पूछने का अधिकार।' },
      ],
      doInNext30Mins: [
        { en: 'Inform a trusted family member where you are going.', hi: 'परिवार के किसी विश्वसनीय सदस्य को अपनी लोकेशन बताएं।' },
      ],
      doNotDo: [
        { en: 'Do NOT sign blank papers.', hi: 'कोरे कागज़ पर हस्ताक्षर न करें।' },
      ],
      askInWriting: [
        { en: 'Written notice under BNSS § 35(3) if summoned for questioning.', hi: 'पूछताछ के लिए बुलाए जाने पर BNSS धारा 35(3) के तहत लिखित नोटिस।' },
      ],
    },
    AMBER: {
      headline: {
        en: 'Police Questioning — Protect Your Rights & Speak to a Lawyer',
        hi: 'पुलिस पूछताछ — अपने अधिकार सुरक्षित रखें और वकील से बात करें',
      },
      summary: {
        en: 'You are not required to guess or confess under pressure. Ask for written reasons, keep family informed, and consult an advocate or Tele-Law (14454) before giving a formal statement.',
        hi: 'दबाव में आकर कोई बयान देने के लिए आप बाध्य नहीं हैं। लिखित कारण मांगें, परिवार को सूचित रखें और औपचारिक बयान देने से पहले वकील या टेली-लॉ (14454) से सलाह लें।',
      },
      rights: [
        { en: 'Right to know why you are being questioned or detained (Article 22(1) & BNSS § 47 — verify with advocate).', hi: 'पूछताछ या रोके जाने का कारण जानने का अधिकार (अनुच्छेद 22(1) और BNSS धारा 47 — वकील से पुष्टि करें)।' },
        { en: 'Right to inform a family member or friend of your location and police station (BNSS § 48).', hi: 'परिवार या मित्र को अपने स्थान और थाने की सूचना देने का अधिकार (BNSS धारा 48)।' },
        { en: 'Right to consult a lawyer of your choice, or get free legal aid if you cannot afford one (Article 39A / LSA § 12 — verify eligibility with advocate).', hi: 'अपनी पसंद के वकील से सलाह लेने, या खर्च न उठा पाने पर निःशुल्क कानूनी सहायता पाने का अधिकार (अनुच्छेद 39A / LSA धारा 12)।' },
        { en: 'Right to receive a written notice (BNSS § 35(3)) if called for inquiry where arrest is not required (verify with advocate).', hi: 'जहाँ गिरफ्तारी ज़रूरी न हो वहाँ पूछताछ के लिए लिखित नोटिस प्राप्त करने का अधिकार (BNSS धारा 35(3))।' },
      ],
      doInNext30Mins: [
        { en: 'Tap "Alert my family" below to send your exact police station and situation to a relative.', hi: 'नीचे दिए "परिवार को सूचित करें" बटन से अपने परिजन को थाने और स्थिति की जानकारी भेजें।' },
        { en: 'Ask politely for the officer’s name, designation, and the written notice / complaint number.', hi: 'विनम्रता से अधिकारी का नाम, पद और लिखित नोटिस या शिकायत नंबर पूछें।' },
        { en: 'Call an advocate or free legal aid (Tele-Law 14454 / NALSA 15100) before signing anything.', hi: 'किसी भी कागज़ पर हस्ताक्षर करने से पहले वकील या टेली-लॉ (14454) / नालसा (15100) पर कॉल करें।' },
      ],
      doNotDo: [
        { en: 'Do NOT sign any blank paper, undated document, or unread statement.', hi: 'किसी भी कोरे कागज़, बिना तारीख वाले दस्तावेज़ या बिना पढ़े बयान पर हस्ताक्षर न करें।' },
        { en: 'Do NOT pay any informal "settlement" money to touts, agents, or intermediaries.', hi: 'किसी दलाल या मध्यस्थ को अनौपचारिक रूप से पैसे न दें।' },
        { en: 'Do NOT argue physically or delete messages/evidence on your phone.', hi: 'हाथापाई न करें और न ही फोन से कोई सबूत या संदेश डिलीट करें।' },
      ],
      askInWriting: [
        { en: 'Written notice to appear (BNSS § 35(3)) or written grounds if detained.', hi: 'उपस्थिति का लिखित नोटिस (BNSS धारा 35(3)) या रोके जाने का लिखित कारण।' },
        { en: 'Copy of any receipt/seizure list (panchnama) if phone, keys, or documents are taken.', hi: 'फोन, चाबी या दस्तावेज़ लिए जाने पर लिखित ज़ब्ती सूची (पंचनामा / रसीद)।' },
      ],
    },
    RED: {
      headline: {
        en: 'URGENT: Arrest / Custody / Serious Matter — Call a Lawyer Immediately',
        hi: 'तत्काल: गिरफ्तारी / हिरासत / गंभीर मामला — तुरंत वकील से बात करें',
      },
      summary: {
        en: 'Self-serve document generation is stopped. Use the buttons below to alert family immediately, contact NALSA/Tele-Law free legal aid, and demand written arrest protections.',
        hi: 'स्वयं-सहायता दस्तावेज़ निर्माण रोक दिया गया है। तुरंत परिवार को सूचित करने, नालसा/टेली-लॉ से मुफ्त कानूनी सहायता लेने और लिखित अरेस्ट मेमो मांगने के लिए नीचे दिए विकल्पों का उपयोग करें।',
      },
      rights: [
        { en: 'Right to be informed of the grounds of arrest immediately (Article 22(1), BNSS § 47).', hi: 'गिरफ्तारी का कारण तुरंत जानने का अधिकार (अनुच्छेद 22(1), BNSS धारा 47)।' },
        { en: 'Right to inform a nominated family member or friend without delay (BNSS § 48).', hi: 'नामित परिजन या मित्र को बिना देरी सूचित करने का अधिकार (BNSS धारा 48)।' },
        { en: 'Right to consult a lawyer (Article 22(1)) or obtain free legal aid from DLSA/NALSA (15100).', hi: 'वकील से सलाह लेने (अनुच्छेद 22(1)) या DLSA/NALSA (15100) से निःशुल्क कानूनी सहायता का अधिकार।' },
        { en: 'Right to be produced before the nearest Magistrate within 24 hours of arrest (Article 22(2), BNSS § 58).', hi: 'गिरफ्तारी के 24 घंटे के भीतर निकटतम मजिस्ट्रेट के सामने पेश किए जाने का अधिकार (अनुच्छेद 22(2), BNSS धारा 58)।' },
      ],
      doInNext30Mins: [
        { en: 'Tap "Alert my family" immediately with the police station name and officer details.', hi: 'तुरंत "परिवार को सूचित करें" दबाकर थाने का नाम और अधिकारी का विवरण भेजें।' },
        { en: 'Call NALSA Free Legal Aid (15100) or Tele-Law (14454) or a criminal law advocate right now.', hi: 'अभी नालसा (15100), टेली-लॉ (14454) या किसी क्रिमिनल वकील को कॉल करें।' },
        { en: 'Request a medical examination if any injury occurred or if health conditions require medication.', hi: 'यदि कोई चोट लगी हो या दवा की ज़रूरत हो, तो तुरंत मेडिकल जांच की मांग करें।' },
      ],
      doNotDo: [
        { en: 'Do NOT sign blank papers or make recorded confessions without a lawyer present.', hi: 'वकील के बिना किसी कोरे कागज़ या इकबालिया बयान पर हस्ताक्षर न करें।' },
        { en: 'Do NOT pay any "settlement" cash to agents or police intermediaries.', hi: 'किसी एजेंट या मध्यस्थ को नकद "सेटलमेंट" राशि न दें।' },
      ],
      askInWriting: [
        { en: 'Written Arrest Memo signed by arresting officer and witnessed by family/local witness (BNSS § 36).', hi: 'लिखित अरेस्ट मेमो जिस पर अधिकारी और गवाह के हस्ताक्षर हों (BNSS धारा 36)।' },
        { en: 'Copy of the FIR / GD entry number and medical inspection memo.', hi: 'एफआईआर / जीडी एंट्री नंबर और मेडिकल जांच मेमो की प्रति।' },
      ],
    },
  },
  officialLinks: [
    {
      label: { en: 'NALSA Free Legal Aid (nalsa.gov.in)', hi: 'नालसा निःशुल्क कानूनी सहायता' },
      url: 'https://nalsa.gov.in/',
      description: { en: 'Find District Legal Services Authority (DLSA) duty counsel for police station/remand assistance.', hi: 'थाने और रिमांड सहायता के लिए जिला विधिक सेवा प्राधिकरण (DLSA) से जुड़ें।' },
    },
    {
      label: { en: 'Tele-Law Portal (tele-law.in)', hi: 'टेली-लॉ पोर्टल' },
      url: 'https://www.tele-law.in/',
      description: { en: 'Government of India pre-litigation legal advice helpline 14454.', hi: 'भारत सरकार की प्रारंभिक कानूनी सलाह सेवा (हेल्पलाइन 14454)।' },
    },
  ],
  deadlines: [
    {
      id: 'magistrate-24h',
      label: { en: 'Production Before Magistrate (Constitutional Limit)', hi: 'मजिस्ट्रेट के सामने पेशी (संवैधानिक सीमा)' },
      baseDays: 1,
      verified: true,
      reminderText: {
        en: 'An arrested person must be produced before the nearest Magistrate within 24 hours (excluding travel time) under Article 22(2).',
        hi: 'गिरफ्तार व्यक्ति को अनुच्छेद 22(2) के तहत 24 घंटे के भीतर (यात्रा समय छोड़कर) मजिस्ट्रेट के सामने पेश किया जाना अनिवार्य है।',
      },
    },
  ],
  documents: [
    {
      templateId: 'family-contact-message',
      name: { en: 'Family Alert & Police Station Record Note', hi: 'परिवार सूचना एवं थाना विवरण नोट' },
      tier: 'SELF-SERVE',
      minSeverityAllowed: ['GREEN', 'AMBER', 'RED'],
      requiredFields: ['personName', 'policeStation'],
    },
    {
      templateId: 'authority-letter-police',
      name: { en: 'Authority Letter for Representative / Family Inquiry', hi: 'परिजन / प्रतिनिधि द्वारा जानकारी लेने हेतु अधिकार पत्र' },
      tier: 'ADVOCATE REVIEW RECOMMENDED',
      minSeverityAllowed: ['AMBER'],
      requiredFields: ['personName', 'authorisedPersonName', 'policeStation'],
    },
    {
      templateId: 'bail-bond-checklist',
      name: { en: 'Bail Bond Format & Surety Checklist (Reference Only)', hi: 'जमानत बॉन्ड प्रारूप एवं जमानतदार सूची (केवल संदर्भ)' },
      tier: 'ADVOCATE REQUIRED',
      minSeverityAllowed: ['AMBER'],
      requiredFields: ['accusedName', 'policeStation'],
      stampPaperNote: {
        en: 'Executed at the police station or Magistrate court; requires an advocate and eligible sureties with property/salary proof.',
        hi: 'यह थाने या मजिस्ट्रेट कोर्ट में निष्पादित होता है; इसके लिए वकील और वैध जमानतदार आवश्यक हैं।',
      },
    },
    {
      templateId: 'case-brief-advocate',
      name: { en: 'Case Brief for Advocate (Structured Summary)', hi: 'वकील के लिए केस ब्रीफ (संक्षिप्त सारांश)' },
      tier: 'SELF-SERVE',
      minSeverityAllowed: ['GREEN', 'AMBER', 'RED'],
      requiredFields: ['applicantName'],
    },
  ],
  papersChecklist: [
    { en: 'Government Photo ID of the person and family member / surety', hi: 'व्यक्ति और परिजन / जमानतदार का सरकारी फोटो पहचान पत्र' },
    { en: 'Address proof (Aadhaar / Electricity bill / Rent agreement)', hi: 'पते का प्रमाण (आधार / बिजली बिल / किराया अनुबंध)' },
    { en: 'Written Arrest Memo or BNSS § 35(3) Notice (if issued)', hi: 'लिखित अरेस्ट मेमो या BNSS धारा 35(3) नोटिस (यदि मिला हो)' },
    { en: 'Medical prescriptions if the person needs regular medication', hi: 'नियमित दवाओं के लिए डॉक्टर का पर्चा (यदि आवश्यक हो)' },
  ],
};

import type { LegalModule } from '../rules/types.ts';

export const trafficChallanModule: LegalModule = {
  id: 'traffic-challan',
  title: {
    en: 'Traffic Challan, Drink-Driving or Vehicle Seized',
    hi: 'ट्रैफिक चालान, ड्रिंक-ड्राइविंग या वाहन ज़ब्ती',
  },
  shortDescription: {
    en: 'E-challan disputes, police traffic stops, seized RC/licence/vehicle, or Virtual Court notices.',
    hi: 'ई-चालान विवाद, पुलिस चेकिंग, ज़ब्त वाहन/लाइसेंस, या वर्चुअल कोर्ट नोटिस।',
  },
  icon: 'traffic',
  defaultSeverity: 'GREEN',
  supportsUrgentSkip: true,
  urgentSkipAnswerPreset: {
    what_happened: 'stopped_police',
  },
  reviewedBy: 'Adv. [Pending Panel Advocate Review]',
  lastReviewedDate: '2026-10-15',
  version: '1.0.0',
  ruleIds: [
    'mv-177-general',
    'mv-183-speeding',
    'mv-185-drink-driving',
    'mv-207-seizure',
    'cmvr-167-challan-window',
    'bns-281-rash-driving',
    'bns-125-endangering-life',
  ],
  questions: [
    {
      id: 'what_happened',
      text: {
        en: 'What happened in your traffic situation?',
        hi: 'आपके साथ यातायात से जुड़ा क्या मामला हुआ है?',
      },
      helpText: {
        en: 'Pick the option that matches your situation right now.',
        hi: 'जो स्थिति अभी लागू होती है, उसे चुनें।',
      },
      type: 'single',
      required: true,
      options: [
        {
          value: 'e_challan',
          label: { en: 'Received an e-challan SMS or online notice', hi: 'ई-चालान का एसएमएस या ऑनलाइन नोटिस मिला है' },
        },
        {
          value: 'stopped_police',
          label: { en: 'Stopped by traffic police on the road', hi: 'सड़क पर ट्रैफिक पुलिस ने रोका है' },
        },
        {
          value: 'drink_driving',
          label: { en: 'Breathalyser / drink-driving check or challan', hi: 'ब्रेथ एनालाइज़र / शराब पीकर गाड़ी चलाने का चालान' },
        },
        {
          value: 'vehicle_seized',
          label: { en: 'Vehicle, RC, or driving licence seized', hi: 'वाहन, आरसी या ड्राइविंग लाइसेंस ज़ब्त किया गया है' },
        },
        {
          value: 'court_notice',
          label: { en: 'Received a Virtual Court or regular court challan notice', hi: 'वर्चुअल कोर्ट या नियमित कोर्ट का चालान नोटिस मिला है' },
        },
      ],
    },
    {
      id: 'anyone_injured',
      text: {
        en: 'Was anyone injured or hurt in any accident?',
        hi: 'क्या इस घटना या दुर्घटना में किसी को चोट लगी है?',
      },
      helpText: {
        en: 'Even a minor injury matters for choosing the right legal step.',
        hi: 'सही कानूनी कदम चुनने के लिए हल्की चोट की जानकारी भी ज़रूरी है।',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'no', label: { en: 'No, nobody was injured', hi: 'नहीं, किसी को चोट नहीं लगी' } },
        { value: 'yes', label: { en: 'Yes, someone was injured or taken to hospital', hi: 'हाँ, किसी को चोट लगी या अस्पताल ले जाया गया' }, isRedFlag: true },
      ],
    },
    {
      id: 'in_custody',
      text: {
        en: 'Is the driver or anyone else detained or in police custody?',
        hi: 'क्या चालक या कोई व्यक्ति पुलिस हिरासत में है?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'no', label: { en: 'No, nobody is in custody', hi: 'नहीं, कोई हिरासत में नहीं है' } },
        { value: 'yes', label: { en: 'Yes, detained or taken to police station', hi: 'हाँ, थाने में या हिरासत में रखा गया है' }, isRedFlag: true },
      ],
    },
    {
      id: 'state',
      text: {
        en: 'Which State or Union Territory did this happen in?',
        hi: 'यह मामला किस राज्य या केंद्र शासित प्रदेश का है?',
      },
      helpText: {
        en: 'Traffic compounding rules and Lok Adalat portals vary by state.',
        hi: 'ट्रैफिक जुर्माने और लोक अदालत के नियम राज्य के अनुसार बदलते हैं।',
      },
      type: 'state',
      required: true,
    },
    {
      id: 'city',
      text: {
        en: 'Which city or district? (Optional)',
        hi: 'कौन-सा शहर या ज़िला? (वैकल्पिक)',
      },
      type: 'text',
      required: false,
      placeholder: { en: 'e.g., Pune, Bengaluru, South Delhi', hi: 'जैसे: पुणे, लखनऊ, जयपुर' },
    },
    {
      id: 'vehicle_type',
      text: {
        en: 'What type of vehicle was involved?',
        hi: 'कौन-सा वाहन शामिल था?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'two_wheeler', label: { en: 'Two-wheeler (Scooter / Motorcycle)', hi: 'दोपहिया वाहन (स्कूटर / मोटरसाइकिल)' } },
        { value: 'car_lmv', label: { en: 'Private Car / Light Motor Vehicle', hi: 'निजी कार / हल्का वाहन' } },
        { value: 'commercial', label: { en: 'Auto / Taxi / Commercial Vehicle', hi: 'ऑटो / टैक्सी / व्यावसायिक वाहन' } },
      ],
    },
    {
      id: 'first_or_repeat',
      text: {
        en: 'Is this a first-time challan for this issue or a repeat offence?',
        hi: 'क्या इस नियम का यह पहला चालान है या पहले भी चालान हो चुका है?',
      },
      type: 'single',
      required: true,
      options: [
        { value: 'first', label: { en: 'First time', hi: 'पहली बार' } },
        { value: 'repeat', label: { en: 'Repeat offence (same violation before)', hi: 'दोबारा उल्लंघन (पहले भी यही चालान हुआ है)' } },
      ],
    },
    {
      id: 'challan_date',
      text: {
        en: 'When was the challan issued or incident happened? (Optional)',
        hi: 'चालान किस तारीख को कटा या घटना कब हुई? (वैकल्पिक)',
      },
      helpText: {
        en: 'Helps us estimate your e-challan contest / payment window.',
        hi: 'इससे चालान भुगतान या आपत्ति दर्ज करने की समय-सीमा का अंदाज़ा मिलेगा।',
      },
      type: 'date',
      required: false,
    },
  ],
  severityRules: [
    {
      severity: 'RED',
      reason: {
        en: 'Injury or police custody requires immediate advice from a qualified advocate. Self-serve tools cannot be used here.',
        hi: 'चोट लगने या पुलिस हिरासत के मामलों में तुरंत वकील की सलाह ज़रूरी है। यहाँ स्वयं-सहायता दस्तावेज़ पर्याप्त नहीं हैं।',
      },
      whenAny: [
        { questionId: 'anyone_injured', equals: 'yes' },
        { questionId: 'in_custody', equals: 'yes' },
      ],
    },
    {
      severity: 'RED',
      reason: {
        en: 'A repeat drink-driving or repeat court-notice matter carries serious statutory penalties. Speak to an advocate immediately.',
        hi: 'दोबारा ड्रिंक-ड्राइविंग या बार-बार कोर्ट नोटिस के मामले में गंभीर कानूनी सज़ा हो सकती है। तुरंत वकील से संपर्क करें।',
      },
      whenAll: [
        { questionId: 'first_or_repeat', equals: 'repeat' },
        { questionId: 'what_happened', equals: ['drink_driving', 'court_notice'] },
      ],
    },
    {
      severity: 'AMBER',
      reason: {
        en: 'Drink-driving, seized vehicles/licences, repeat offences, or court notices usually require appearance or advocate review before filing.',
        hi: 'ड्रिंक-ड्राइविंग, वाहन/लाइसेंस ज़ब्ती, दोबारा उल्लंघन या कोर्ट नोटिस में पेशी या वकील की समीक्षा की सलाह दी जाती है।',
      },
      whenAny: [
        { questionId: 'what_happened', equals: ['drink_driving', 'vehicle_seized', 'court_notice'] },
        { questionId: 'first_or_repeat', equals: 'repeat' },
      ],
    },
  ],
  resultTemplates: {
    GREEN: {
      headline: {
        en: 'Minor Traffic Matter — Clear Self-Serve Steps Available',
        hi: 'सामान्य यातायात मामला — आप स्वयं कार्रवाई कर सकते हैं',
      },
      summary: {
        en: 'Based on your answers (no injury, no custody, first-time challan), you can verify the challan on the official Parivahan portal, contest an error online, or pay/settle via Virtual Court or Lok Adalat.',
        hi: 'आपके उत्तरों के अनुसार (कोई चोट नहीं, कोई हिरासत नहीं, पहला मामला), आप आधिकारिक परिवहन पोर्टल पर चालान जांच सकते हैं, गलती होने पर ऑनलाइन शिकायत कर सकते हैं या लोक अदालत में निपटारा कर सकते हैं।',
      },
      rights: [
        { en: 'Right to check photo/camera proof of the alleged violation on Parivahan e-Challan.', hi: 'परिवहन ई-चालान पोर्टल पर उल्लंघन का फोटो/कैमरा सबूत देखने का अधिकार।' },
        { en: 'Right to a proper digital or printed receipt for any compounding fine paid.', hi: 'जुर्माना भरने पर वैध डिजिटल या प्रिंटेड रसीद प्राप्त करने का अधिकार।' },
        { en: 'Right to contest an incorrect challan online or in Virtual Court / Lok Adalat without paying an agent.', hi: 'गलत चालान के खिलाफ ऑनलाइन या वर्चुअल कोर्ट / लोक अदालत में बिना किसी एजेंट के आपत्ति दर्ज करने का अधिकार।' },
      ],
      doInNext30Mins: [
        { en: 'Take clear screenshots of the SMS or challan number and vehicle number plate.', hi: 'चालान नंबर के एसएमएस और वाहन की नंबर प्लेट का स्क्रीनशॉट सुरक्षित रखें।' },
        { en: 'Check the official Parivahan e-Challan portal (echallan.parivahan.gov.in) to confirm it is genuine.', hi: 'आधिकारिक परिवहन ई-चालान पोर्टल पर जाकर चालान की सत्यता जांचें।' },
        { en: 'Download your RC, Driving Licence, Insurance, and PUC from DigiLocker or mParivahan.', hi: 'डिजिलॉकर या एमपरिवहन ऐप में अपनी आरसी, लाइसेंस, बीमा और पीयूसी तैयार रखें।' },
      ],
      doNotDo: [
        { en: 'Do NOT pay via unknown WhatsApp links or unverified third-party apps claiming discounts.', hi: 'अनजान व्हाट्सएप लिंक या किसी संदिग्ध थर्ड-पार्टी ऐप के ज़रिए भुगतान न करें।' },
        { en: 'Do NOT argue aggressively on the roadside; record details calmly if needed.', hi: 'सड़क पर बहस या झगड़ा न करें; शांत रहकर आवश्यक जानकारी नोट करें।' },
        { en: 'Do NOT hand over cash without receiving an official challan receipt.', hi: 'बिना आधिकारिक रसीद के नकद राशि न दें।' },
      ],
      askInWriting: [
        { en: 'Printed challan copy or e-challan number showing exact Motor Vehicles Act section and timestamp.', hi: 'प्रिंटेड चालान या ई-चालान नंबर जिसमें मोटर वाहन अधिनियम की सटीक धारा और समय दर्ज हो।' },
        { en: 'Photographic or speed-camera evidence attached to the grievance portal record.', hi: 'गड़बड़ी होने पर कैमरे द्वारा ली गई फोटो या वीडियो का प्रमाण।' },
      ],
    },
    AMBER: {
      headline: {
        en: 'Guided Action Needed — Advocate Review Recommended',
        hi: 'सावधानीपूर्वक कार्रवाई आवश्यक — वकील की समीक्षा अनुशंसित',
      },
      summary: {
        en: 'Cases involving seized vehicles/licences, breathalyser challans, repeat violations, or court notices typically require a formal release application or court appearance. Review our prepared drafts with a lawyer before submitting.',
        hi: 'वाहन या लाइसेंस ज़ब्त होने, ड्रिंक-ड्राइविंग चालान, दोबारा उल्लंघन या कोर्ट नोटिस में अक्सर औपचारिक अर्जी या कोर्ट में पेशी की ज़रूरत होती है। दस्तावेज़ जमा करने से पहले वकील से जांच करवाएं।',
      },
      rights: [
        { en: 'Under MV Act Section 207/206, officers seizing a vehicle or licence must give you a formal seizure memo / acknowledgement slip.', hi: 'मोटर वाहन अधिनियम की धारा 207/206 के तहत वाहन या लाइसेंस ज़ब्त करने पर अधिकारी को लिखित ज़ब्ती रसीद देनी होती है।' },
        { en: 'You have the right to apply to the concerned Magistrate / Traffic Court for release of a detained vehicle (Superdari / release order).', hi: 'ज़ब्त वाहन को छुड़वाने के लिए संबंधित मजिस्ट्रेट / ट्रैफिक कोर्ट में अर्जी देने का अधिकार है।' },
        { en: 'You have the right to consult an advocate or seek free legal aid via Tele-Law (14454) before pleading guilty.', hi: 'अपराध स्वीकार करने से पहले वकील से सलाह लेने या टेली-लॉ (14454) से मुफ्त सहायता लेने का अधिकार है।' },
      ],
      doInNext30Mins: [
        { en: 'Keep the physical seizure slip / challan copy safe; note the police station name and officer belt/name number.', hi: 'ज़ब्ती पर्ची / चालान की कॉपी संभालकर रखें और संबंधित थाने व अधिकारी का विवरण नोट करें।' },
        { en: 'Gather original RC, valid Insurance, valid PUC, Driving Licence, and ID proof.', hi: 'मूल आरसी, वैध बीमा, पीयूसी, ड्राइविंग लाइसेंस और पहचान पत्र की कॉपी इकट्ठा करें।' },
        { en: 'Use the Virtual Courts link or prepare a Case Brief below to consult an advocate before the court date.', hi: 'नीचे दिए गए केस ब्रीफ से वकील से सलाह लें और कोर्ट की तारीख से पहले तैयारी करें।' },
      ],
      doNotDo: [
        { en: 'Do NOT sign any blank paper or confession statement.', hi: 'किसी भी कोरे कागज़ या बिना पढ़े बयान पर हस्ताक्षर न करें।' },
        { en: 'Do NOT pay informal "settlement" money to touts or agents outside the traffic court.', hi: 'कोर्ट या थाने के बाहर किसी दलाल को अनौपचारिक पैसे न दें।' },
        { en: 'Do NOT miss the court appearance date printed on a summons or seizure slip.', hi: 'समन या ज़ब्ती पर्ची पर लिखी कोर्ट की तारीख न चूकें।' },
      ],
      askInWriting: [
        { en: 'Written seizure memo listing the vehicle chassis/registration number and items impounded.', hi: 'लिखित ज़ब्ती मेमो जिसमें वाहन नंबर और ज़ब्त किए गए दस्तावेज़ों की सूची हो।' },
        { en: 'Exact court name, room number, and date on which the challan will be placed before the Magistrate.', hi: 'संबंधित कोर्ट का नाम, कक्ष संख्या और मजिस्ट्रेट के सामने पेशी की तारीख।' },
      ],
    },
    RED: {
      headline: {
        en: 'Urgent Legal Help Needed — Self-Serve Flow Stopped',
        hi: 'तत्काल कानूनी सहायता आवश्यक — स्वयं-सहायता प्रक्रिया रोकी गई',
      },
      summary: {
        en: 'Because an injury, police custody, or serious repeat charge is involved, do NOT rely on self-serve templates. Contact a qualified advocate or free legal aid immediately.',
        hi: 'चोट, पुलिस हिरासत या गंभीर दोबारा मामले के कारण कृपया स्वयं-सहायता दस्तावेज़ों पर निर्भर न रहें। तुरंत किसी योग्य वकील या निःशुल्क कानूनी सहायता से संपर्क करें।',
      },
      rights: [
        { en: 'Right to know the exact grounds of arrest/detention and inform a family member immediately (Article 22(1), BNSS § 47/48).', hi: 'गिरफ्तारी का कारण जानने और परिवार को तुरंत सूचित करने का अधिकार (अनुच्छेद 22(1), BNSS धारा 47/48)।' },
        { en: 'Right to consult a lawyer of your choice or receive free legal aid (NALSA 15100 / Tele-Law 14454).', hi: 'अपनी पसंद के वकील से सलाह लेने या निःशुल्क कानूनी सहायता (नालसा 15100) पाने का अधिकार।' },
        { en: 'Right to be produced before a Magistrate within 24 hours if arrested (Article 22(2), BNSS § 58).', hi: 'गिरफ्तारी की स्थिति में 24 घंटे के भीतर मजिस्ट्रेट के सामने पेश किए जाने का अधिकार।' },
      ],
      doInNext30Mins: [
        { en: 'If anyone is injured, ensure emergency medical help (108 / 112) is called immediately.', hi: 'यदि कोई घायल है, तो तुरंत आपातकालीन चिकित्सा सहायता (108 / 112) बुलाएं।' },
        { en: 'Tap "Alert my family" below to send your location and police station details via WhatsApp.', hi: 'नीचे दिए "परिवार को सूचित करें" बटन से व्हाट्सएप द्वारा अपना स्थान और थाने का विवरण भेजें।' },
        { en: 'Call an advocate, NALSA (15100), or Tele-Law (14454) right now.', hi: 'तुरंत किसी वकील, नालसा (15100) या टेली-लॉ (14454) पर कॉल करें।' },
      ],
      doNotDo: [
        { en: 'Do NOT sign any confession, statement, or blank paper without your lawyer present.', hi: 'वकील की मौजूदगी के बिना किसी बयान, कबूलनामे या कोरे कागज़ पर हस्ताक्षर न करें।' },
        { en: 'Do NOT flee the scene if an accident occurred, or offer money to settle.', hi: 'दुर्घटना की स्थिति में मौके से न भागें और न ही किसी समझौते के लिए पैसे दें।' },
      ],
      askInWriting: [
        { en: 'Written Arrest Memo (BNSS § 36) / Inspection Memo and copy of FIR or DD entry if registered.', hi: 'लिखित अरेस्ट मेमो (BNSS धारा 36) और यदि एफआईआर या डीडी एंट्री दर्ज हुई हो तो उसकी प्रति।' },
        { en: 'Medical examination / MLC report copy if anyone was injured or detained.', hi: 'चोट या हिरासत की स्थिति में मेडिकल जांच (MLC) रिपोर्ट की प्रति।' },
      ],
    },
  },
  officialLinks: [
    {
      label: { en: 'Parivahan e-Challan Portal', hi: 'परिवहन ई-चालान पोर्टल' },
      url: 'https://echallan.parivahan.gov.in/',
      description: { en: 'Verify challan status, view photo proof, and submit grievances.', hi: 'चालान स्थिति जांचें, फोटो देखें और शिकायत दर्ज करें।' },
    },
    {
      label: { en: 'Virtual Courts (vcourts.gov.in)', hi: 'वर्चुअल कोर्ट (vcourts.gov.in)' },
      url: 'https://vcourts.gov.in/',
      description: { en: 'Check or contest traffic challans sent to Virtual Traffic Courts.', hi: 'वर्चुअल ट्रैफिक कोर्ट में भेजे गए चालान देखें या आपत्ति दर्ज करें।' },
    },
    {
      label: { en: 'NALSA / Digital Lok Adalat', hi: 'नालसा / डिजिटल लोक अदालत' },
      url: 'https://nalsa.gov.in/',
      description: { en: 'Check upcoming National Lok Adalat dates for compounding traffic challans.', hi: 'ट्रैफिक चालान निपटारे के लिए आगामी लोक अदालत की तिथियां देखें।' },
    },
  ],
  deadlines: [
    {
      id: 'challan-payment-window',
      label: { en: 'e-Challan Disposal / Virtual Court Transfer Window', hi: 'ई-चालान भुगतान / वर्चुअल कोर्ट स्थानांतरण अवधि' },
      dateAnswerKey: 'challan_date',
      baseDays: 60,
      stateOverrides: { DL: 60, MH: 60, KA: 60 },
      verified: false,
      reminderText: {
        en: 'Verify your e-challan status on echallan.parivahan.gov.in before the 60-day transfer window expires (confirm exact state deadline).',
        hi: '60-दिन की अवधि समाप्त होने से पहले echallan.parivahan.gov.in पर अपने ई-चालान की स्थिति जांचें (अपने राज्य की सटीक समय-सीमा की पुष्टि करें)।',
      },
    },
  ],
  documents: [
    {
      templateId: 'challan-contest-letter',
      name: { en: 'Challan Contest / Dispute Letter', hi: 'चालान आपत्ति / विवाद पत्र' },
      tier: 'SELF-SERVE',
      minSeverityAllowed: ['GREEN', 'AMBER'],
      requiredFields: ['applicantName', 'vehicleNumber', 'challanNumber', 'grounds'],
    },
    {
      templateId: 'echallan-grievance-text',
      name: { en: 'Parivahan e-Challan Grievance Text', hi: 'परिवहन ई-चालान पोर्टल शिकायत विवरण' },
      tier: 'SELF-SERVE',
      minSeverityAllowed: ['GREEN', 'AMBER'],
      requiredFields: ['vehicleNumber', 'challanNumber', 'grounds'],
    },
    {
      templateId: 'authority-letter-vehicle',
      name: { en: 'Authority Letter to Collect Vehicle / Documents', hi: 'वाहन / दस्तावेज़ लेने हेतु अधिकार पत्र' },
      tier: 'SELF-SERVE',
      minSeverityAllowed: ['GREEN', 'AMBER'],
      requiredFields: ['ownerName', 'authorisedPersonName', 'vehicleNumber'],
      stampPaperNote: {
        en: 'Usually plain paper with self-attested ID copy; some police stations ask for ₹10–₹100 non-judicial stamp or notarisation — verify locally.',
        hi: 'आमतौर पर सादे कागज़ और स्व-सत्यापित पहचान पत्र के साथ चलता है; कुछ थाने स्टाम्प पेपर या नोटरी मांग सकते हैं — स्थानीय रूप से पुष्टि करें।',
      },
    },
    {
      templateId: 'vehicle-release-request',
      name: { en: 'Application for Release of Seized Vehicle / Licence', hi: 'ज़ब्त वाहन / लाइसेंस छुड़वाने हेतु आवेदन' },
      tier: 'ADVOCATE REVIEW RECOMMENDED',
      minSeverityAllowed: ['AMBER'],
      requiredFields: ['applicantName', 'vehicleNumber', 'seizureMemoNo', 'courtOrStation'],
      stampPaperNote: {
        en: 'Court release (Superdari) applications often require court-fee stamps and indemnity bond — confirm exact value with an advocate.',
        hi: 'कोर्ट से वाहन छुड़वाने (सुपुर्दगी) के आवेदन में कोर्ट-फीस स्टाम्प और बॉन्ड लग सकता है — वकील से पुष्टि करें।',
      },
    },
    {
      templateId: 'undertaking-traffic',
      name: { en: 'Vehicle Custody & Production Undertaking', hi: 'वाहन सुरक्षा एवं प्रस्तुति वचनपत्र (Undertaking)' },
      tier: 'ADVOCATE REVIEW RECOMMENDED',
      minSeverityAllowed: ['AMBER'],
      requiredFields: ['applicantName', 'vehicleNumber'],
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
    { en: 'Original & photocopy of Registration Certificate (RC)', hi: 'वाहन पंजीकरण प्रमाणपत्र (RC) की मूल प्रति और फोटोकॉपी' },
    { en: 'Valid Driving Licence (DL) or DigiLocker printout', hi: 'वैध ड्राइविंग लाइसेंस (DL) या डिजिलॉकर प्रिंट' },
    { en: 'Valid Motor Insurance Policy copy', hi: 'वैध वाहन बीमा पॉलिसी की प्रति' },
    { en: 'Valid Pollution Under Control (PUC) certificate', hi: 'वैध प्रदूषण नियंत्रण (PUC) प्रमाणपत्र' },
    { en: 'Challan copy / SMS screenshot / Seizure memo', hi: 'चालान की प्रति / एसएमएस स्क्रीनशॉट / ज़ब्ती पर्ची' },
    { en: 'Government Photo ID (Aadhaar / Voter ID / Passport)', hi: 'सरकारी फोटो पहचान पत्र (आधार / वोटर आईडी / पासपोर्ट)' },
  ],
};

export const SITE_CONFIG = {
  siteName: (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SITE_NAME) || 'NyaySahayak',
  partnerName: 'Nyayflow',
  partnerUrl: 'https://nyayflow.com',
  supportEmail: 'help@nyaysahayak.example.in',
  helplines: [
    {
      id: 'tele-law',
      name: { en: 'Tele-Law Helpline (Govt. of India)', hi: 'टेली-लॉ हेल्पलाइन (भारत सरकार)' },
      number: '14454',
      actionType: 'tel' as const,
      actionValue: 'tel:14454',
      description: {
        en: 'Free pre-litigation legal advice from panel advocates.',
        hi: 'पैनल वकीलों से निःशुल्क प्रारंभिक कानूनी सलाह।',
      },
    },
    {
      id: 'nyaya-setu',
      name: { en: 'Nyaya Setu WhatsApp Aid', hi: 'न्याय सेतु व्हाट्सएप सहायता' },
      number: '7217711814',
      actionType: 'whatsapp' as const,
      actionValue: 'https://wa.me/917217711814',
      description: {
        en: 'Department of Justice WhatsApp legal assistance.',
        hi: 'न्याय विभाग की व्हाट्सएप कानूनी सहायता सेवा।',
      },
    },
    {
      id: 'nalsa',
      name: { en: 'NALSA Free Legal Aid Helpline', hi: 'नालसा निःशुल्क कानूनी सहायता' },
      number: '15100',
      actionType: 'tel' as const,
      actionValue: 'tel:15100',
      description: {
        en: 'National Legal Services Authority — free lawyer if eligible.',
        hi: 'राष्ट्रीय विधिक सेवा प्राधिकरण — पात्र होने पर निःशुल्क वकील।',
      },
      url: 'https://nalsa.gov.in',
    },
  ],
  disclaimer: {
    en: 'We provide legal information and document preparation tools. We are not a law firm and do not provide legal advice or representation. For serious matters, consult an advocate.',
    hi: 'हम केवल कानूनी जानकारी और दस्तावेज़ तैयार करने के उपकरण प्रदान करते हैं। हम कोई लॉ फर्म नहीं हैं और न ही कानूनी सलाह या पैरवी प्रदान करते हैं। गंभीर मामलों में कृपया वकील से परामर्श करें।',
  },
} as const;

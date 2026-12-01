import type { LegalModule, LocalizedText } from '../rules/types.ts';
import { noticeExplainerModule } from './notice-explainer.ts';
import { policeStopModule } from './police-stop.ts';
import { trafficChallanModule } from './traffic-challan.ts';

/**
 * Module Registry.
 * Adding a new module only requires creating one file in /content/modules/*.ts
 * and adding it to REGISTERED_MODULES below — no core engine or UI code changes needed.
 */
export const REGISTERED_MODULES: LegalModule[] = [
  trafficChallanModule,
  policeStopModule,
  noticeExplainerModule,
];

export const MODULES_BY_ID: Record<string, LegalModule> = Object.fromEntries(
  REGISTERED_MODULES.map((m) => [m.id, m])
);

export interface ComingSoonModule {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
}

export const COMING_SOON_MODULES: ComingSoonModule[] = [
  {
    id: 'cheque-bounce',
    title: { en: 'Cheque Bounce (NI Act § 138)', hi: 'चेक बाउंस (NI Act धारा 138)' },
    description: { en: 'Statutory demand notice deadlines and reply templates.', hi: 'नोटिस की समय-सीमा और जवाब का प्रारूप।' },
  },
  {
    id: 'cyber-fraud',
    title: { en: 'Cyber Fraud / UPI Scam (1930)', hi: 'साइबर धोखाधड़ी / UPI स्कैम (1930)' },
    description: { en: 'Immediate bank freeze steps and cybercrime.gov.in guide.', hi: 'बैंक खाता फ्रीज़ कराने और शिकायत दर्ज करने के कदम।' },
  },
  {
    id: 'rent-landlord',
    title: { en: 'Rent / Landlord Deposit Dispute', hi: 'किराया / मकान मालिक सिक्योरिटी विवाद' },
    description: { en: 'Security deposit recovery notice and rent agreement checks.', hi: 'सिक्योरिटी डिपॉजिट वापसी और किराया समझौता जांच।' },
  },
  {
    id: 'consumer-complaint',
    title: { en: 'Consumer Complaint (e-Daakhil)', hi: 'उपभोक्ता शिकायत (ई-दाखिल)' },
    description: { en: 'Defective goods or refund refusal escalation.', hi: 'खराब सामान या रिफंड न मिलने पर शिकायत।' },
  },
  {
    id: 'rti',
    title: { en: 'RTI Application Helper', hi: 'आरटीआई (सूचना का अधिकार) आवेदन' },
    description: { en: 'Draft a clear Section 6 RTI request to a public authority.', hi: 'सरकारी विभाग से जानकारी मांगने हेतु आरटीआई आवेदन।' },
  },
  {
    id: 'free-legal-aid-finder',
    title: { en: 'Free Legal Aid Finder (DLSA)', hi: 'निःशुल्क कानूनी सहायता खोजें (DLSA)' },
    description: { en: 'Check Section 12 eligibility and locate district legal aid clinics.', hi: 'निःशुल्क वकील की पात्रता और जिला केंद्र खोजें।' },
  },
];

import { NOTICE_RULES } from './notice-rules.ts';
import { POLICE_RULES } from './police-rules.ts';
import { TRAFFIC_RULES } from './traffic-rules.ts';
import type { LegalRule } from './types.ts';

export const ALL_RULES: LegalRule[] = [
  ...TRAFFIC_RULES,
  ...POLICE_RULES,
  ...NOTICE_RULES,
];

export const RULES_BY_ID: Record<string, LegalRule> = Object.fromEntries(
  ALL_RULES.map((r) => [r.id, r])
);

export function getRulesForModule(moduleId: string): LegalRule[] {
  return ALL_RULES.filter((r) => r.moduleId === moduleId);
}

export function getAllowedSectionTokens(moduleId?: string): string[] {
  const pool = moduleId ? getRulesForModule(moduleId) : ALL_RULES;
  const tokens = new Set<string>();
  for (const r of pool) {
    tokens.add(r.section.toLowerCase());
    if (r.legacySection) tokens.add(r.legacySection.toLowerCase());
    const matches = `${r.section} ${r.legacySection ?? ''}`.match(/\b\d+[A-Za-z]?\b/g);
    if (matches) {
      for (const m of matches) tokens.add(m.toLowerCase());
    }
  }
  return Array.from(tokens);
}

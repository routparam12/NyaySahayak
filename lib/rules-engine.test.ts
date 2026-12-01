import test from 'node:test';
import assert from 'node:assert/strict';
import { trafficChallanModule } from '../content/modules/traffic-challan.ts';
import { policeStopModule } from '../content/modules/police-stop.ts';
import {
  computeDeadlines,
  evaluateResult,
  evaluateSeverity,
  findNextUnansweredIndex,
} from './rules-engine.ts';

test('Module 1 Traffic Challan: minor first-time e-challan evaluates to GREEN', () => {
  const res = evaluateSeverity(trafficChallanModule, {
    what_happened: 'e_challan',
    anyone_injured: 'no',
    in_custody: 'no',
    state: 'MH',
    vehicle_type: 'car_lmv',
    first_or_repeat: 'first',
  });
  assert.equal(res.severity, 'GREEN');
  assert.equal(res.redFlagTriggered, false);
});

test('Module 1 Traffic Challan: vehicle seized or drink driving (first-time, no injury/custody) evaluates to AMBER', () => {
  const seized = evaluateSeverity(trafficChallanModule, {
    what_happened: 'vehicle_seized',
    anyone_injured: 'no',
    in_custody: 'no',
    state: 'DL',
    vehicle_type: 'two_wheeler',
    first_or_repeat: 'first',
  });
  assert.equal(seized.severity, 'AMBER');

  const drink = evaluateSeverity(trafficChallanModule, {
    what_happened: 'drink_driving',
    anyone_injured: 'no',
    in_custody: 'no',
    state: 'KA',
    vehicle_type: 'car_lmv',
    first_or_repeat: 'first',
  });
  assert.equal(drink.severity, 'AMBER');
});

test('Severity Gate: injury ALWAYS forces RED regardless of benign answers', () => {
  const res = evaluateSeverity(trafficChallanModule, {
    what_happened: 'e_challan',
    anyone_injured: 'yes',
    in_custody: 'no',
    first_or_repeat: 'first',
  });
  assert.equal(res.severity, 'RED');
  assert.equal(res.redFlagTriggered, true);
});

test('Severity Gate: in_custody ALWAYS forces RED regardless of benign answers', () => {
  const res = evaluateSeverity(trafficChallanModule, {
    what_happened: 'e_challan',
    anyone_injured: 'no',
    in_custody: 'yes',
    first_or_repeat: 'first',
  });
  assert.equal(res.severity, 'RED');
  assert.equal(res.redFlagTriggered, true);
});

test('Severity Gate: proctor red-flag override ALWAYS forces RED', () => {
  const res = evaluateSeverity(
    trafficChallanModule,
    {
      what_happened: 'e_challan',
      anyone_injured: 'no',
      in_custody: 'no',
      first_or_repeat: 'first',
    },
    true
  );
  assert.equal(res.severity, 'RED');
  assert.equal(res.redFlagTriggered, true);
});

test('RED result never exposes self-serve court filings (only Case Brief / Family Alert)', () => {
  const res = evaluateResult(trafficChallanModule, {
    what_happened: 'vehicle_seized',
    anyone_injured: 'yes',
    in_custody: 'no',
  });
  assert.equal(res.severity, 'RED');
  assert.ok(res.documents.every((d) => d.templateId === 'case-brief-advocate' || d.templateId === 'family-contact-message'));
  assert.ok(res.documents.some((d) => d.templateId === 'case-brief-advocate'));
});

test('Module 2 Police Stop: default questioning is AMBER, detention/serious/repeat is RED', () => {
  const questioned = evaluateSeverity(policeStopModule, {
    happening_now: 'yes',
    situation_type: 'questioned',
    anyone_injured: 'no',
    alleged_offence: 'minor',
    repeat_offence: 'first',
  });
  assert.equal(questioned.severity, 'AMBER');

  const detained = evaluateSeverity(policeStopModule, {
    happening_now: 'yes',
    situation_type: 'detained_or_arrested',
    anyone_injured: 'no',
    alleged_offence: 'minor',
    repeat_offence: 'first',
  });
  assert.equal(detained.severity, 'RED');

  const serious = evaluateSeverity(policeStopModule, {
    happening_now: 'yes',
    situation_type: 'questioned',
    anyone_injured: 'no',
    alleged_offence: 'serious',
    repeat_offence: 'first',
  });
  assert.equal(serious.severity, 'RED');
});

test('Deadline computation adds 60 days from challan_date and marks unverified state rule', () => {
  const refDate = new Date('2026-10-15T00:00:00Z');
  const deadlines = computeDeadlines(
    trafficChallanModule,
    { state: 'DL', challan_date: '2026-10-01' },
    refDate
  );
  assert.equal(deadlines.length, 1);
  assert.equal(deadlines[0].dueDateIso, '2026-11-30');
  assert.equal(deadlines[0].verified, false);
});

test('Flow skips questions already answered by extraction', () => {
  const nextIdx = findNextUnansweredIndex(trafficChallanModule, {
    what_happened: 'e_challan',
    anyone_injured: 'no',
  });
  // index 0 (what_happened) & index 1 (anyone_injured) answered -> next is index 2 (in_custody)
  assert.equal(nextIdx, 2);
});

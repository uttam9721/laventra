import test from 'node:test';
import assert from 'node:assert/strict';
import { emailRegisterSchema, emailLoginSchema, otpVerifySchema } from '../src/schemas/auth.schema.js';
import { calculateAge, getDobValidationError, parseDobToIso, formatDobDisplay } from '../src/utils/date.js';
import { calculateMatchPercentage, calculateProfileCompletion, heightToInches, inchesToHeightLabel } from '../src/utils/matching.js';

test('Registration normalizes email and requires a phone number and consent', () => {
  const form = { fullName: 'QA Member', email: '  QA@Example.test ', phone: '9999999999',
    password: 'LocalPass123', acceptedPrivacy: true };
  assert.equal(emailRegisterSchema.parse(form).email, 'qa@example.test');
  for (const field of [{ phone: '123' }, { acceptedPrivacy: false }, { fullName: '' }]) {
    assert.equal(emailRegisterSchema.safeParse({ ...form, ...field }).success, false);
  }
  assert.equal(emailLoginSchema.safeParse(form).success, true);
  assert.equal(emailLoginSchema.safeParse({ ...form, password: 'abc' }).success, false);
  assert.equal(otpVerifySchema.safeParse({ otp: '123456' }).success, true);
  assert.equal(otpVerifySchema.safeParse({ otp: 'abcdef' }).success, false);
});

test('Onboarding converts leap dates and enforces the minimum age on the birthday', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2027, 5, 15, 12) });
  assert.equal(parseDobToIso('29-02-2000'), '2000-02-29');
  assert.equal(formatDobDisplay('2000-02-29'), '29-02-2000');
  assert.equal(parseDobToIso('29-02-2001'), null);
  assert.equal(calculateAge('2009-06-15'), 18);
  assert.equal(getDobValidationError('2009-06-15'), null);
  assert.match(getDobValidationError('2009-06-16'), /18/);
  assert.match(getDobValidationError('2028-01-01'), /future/);
});

test('Matching rewards compatible city and age and bounds the displayed percentage', () => {
  const candidate = { id: 'qa-a', city: 'Delhi', education: 'BSc', age: 25, religion: 'Hindu' };
  const base = calculateMatchPercentage(candidate, {});
  assert.equal(calculateMatchPercentage(candidate, { partnerCity: 'DELHI', partnerAgeMin: 25,
    partnerAgeMax: 30 }), base + 17);
  assert.equal(calculateMatchPercentage({ ...candidate, verified: true }, { partnerCity: 'Delhi',
    partnerReligion: 'Hindu', partnerAgeMin: 25, partnerAgeMax: 25, partnerEducation: 'BSc' }), 98);
  assert.equal(calculateProfileCompletion({}), 0);
  assert.ok(calculateProfileCompletion({ fullName: 'QA', consentAccepted: true }) > 0);
  assert.equal(inchesToHeightLabel(heightToInches("5'11")), "5'11\"");
});

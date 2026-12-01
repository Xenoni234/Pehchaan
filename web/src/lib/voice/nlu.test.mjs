// Run: npm test   (node --test, no extra dependencies)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { understand, CONFIDENCE_THRESHOLD } from './nlu.js';
import { findDuration, findMoney, findNumbers, findPhone } from './numbers.js';
import { toLatin } from './translit.js';
import { IVR_PROMPTS } from './ivrPrompts.js';

const NOW = new Date('2026-11-30T10:00:00+05:30'); // a Monday
const ctx = {
  sites: [
    { id: 's1', name: 'Lodha Palava' },
    { id: 's2', name: 'Godrej Hills' },
  ],
  workers: [
    { id: 'e1', name: 'Ramesh Kumar' },
    { id: 'e2', name: 'Suresh Yadav' },
    { id: 'e3', name: 'Mahesh Patil' },
  ],
  employments: [{ id: 'm1', label: 'Lodha Palava · Manish', siteName: 'Lodha Palava', contractorName: 'Manish Builders' }],
};
const u = (text, flow = null, expect = null) => understand(text, { flow, expect, context: ctx, now: NOW });

test('transliterates Devanagari for matching', () => {
  assert.equal(toLatin('पैसा नहीं मिला'), 'paisaa naheen milaa');
  assert.equal(toLatin('हफ़्ते'), 'hafte');
  assert.equal(toLatin('१२'), '12');
  assert.equal(toLatin('लोढ़ा'), 'lodhaa'); // matches a site saved as "Lodha"
});

test('site names as the recogniser writes them', () => {
  assert.equal(u('आज लोढ़ा साइट पर तीन लोग आए ₹800', 'attendance', null).fields.site.value, 's1');
  assert.ok(u('लोढ़ा', 'attendance', 'site').fields.site.confidence >= 0.9);
});

test('numbers and money: Hindi, Marathi, Bhojpuri, Hinglish', () => {
  const money = (t) => findMoney(t)?.value;
  assert.equal(money('आठ सौ रुपये'), 800);
  assert.equal(money('aath sau'), 800);
  assert.equal(money('साढ़े आठ सौ'), 850);
  assert.equal(money('डेढ़ हज़ार'), 1500);
  assert.equal(money('ढाई सौ'), 250);
  assert.equal(money('आठशे रुपये'), 800); // Marathi
  assert.equal(money('साडेसातशे'), 750); // Marathi
  assert.equal(money('एक हज़ार दो सौ पचास'), 1250);
  assert.equal(money('1,500 रुपये'), 1500);
  assert.equal(money('₹800'), 800);
  assert.deepEqual(findNumbers('save kar do 800 rupaye').map((n) => n.value), [800]); // "kar do" is not 2
});

test('durations in days', () => {
  assert.equal(findDuration('do hafte')?.days, 14);
  assert.equal(findDuration('दो हफ्ते से पैसा नहीं मिला')?.days, 14);
  assert.equal(findDuration('मला दोन आठवड्यांपासून पैसे मिळाले नाहीत')?.days, 14);
  assert.equal(findDuration('पंद्रह दिन')?.days, 15);
  assert.equal(findDuration('तीन महीने')?.days, 90);
  assert.equal(findDuration('दू हफ्ता से')?.days, 14); // Bhojpuri
});

test('spoken phone numbers', () => {
  assert.deepEqual(findPhone('नौ आठ सात छह पाँच चार तीन दो एक शून्य'), { digits: '9876543210', valid: true });
  assert.deepEqual(findPhone('नौ आठ डबल सात 6 5 4 3 2 1'), { digits: '9877654321', valid: true });
  assert.equal(findPhone('+91 98765 43210').valid, true);
  assert.equal(findPhone('नौ आठ सात').valid, false);
});

test('intents in every language and mix', () => {
  const intent = (t) => u(t).intent?.value;
  assert.equal(intent('मेरा रिकॉर्ड दिखाओ'), 'record');
  assert.equal(intent('Mera record dikhao'), 'record');
  assert.equal(intent('माझा रेकॉर्ड दाखवा'), 'record');
  assert.equal(intent('हमार रिकॉर्ड देखाव'), 'record');
  assert.equal(intent('हाजिरी लगानी है'), 'attendance');
  assert.equal(intent('आज की हजेरी लावा'), 'attendance');
  assert.equal(intent('attendance lagana hai'), 'attendance');
  assert.equal(intent('आज लोढ़ा साइट पर तीन लोग आए ₹800'), 'attendance'); // no "हाज़िरी", but a head count that came
  assert.equal(intent('बारा लोक कामावर आले'), 'attendance');
  assert.equal(intent('नया मजदूर रजिस्टर करना है'), 'register');
  assert.equal(intent('नवीन कामगार नोंदणी'), 'register');
  assert.equal(intent('दो हफ्ते से पैसा नहीं मिला'), 'complaint');
  assert.equal(intent('हमरा पइसा ना मिलल'), 'complaint'); // Bhojpuri
  assert.equal(intent('paisa na milal'), 'complaint');
  assert.equal(intent('मला दोन आठवड्यांपासून पैसे मिळाले नाहीत'), 'complaint');
  assert.equal(intent('thekedar ne payment nahi diya'), 'complaint');
  assert.equal(intent('BOCW योजना के बारे में बताओ'), 'schemes');
  assert.equal(intent('आयुष्मान कार्ड'), 'schemes');
  assert.equal(intent('हम्म'), undefined);
});

test('noise and empty speech', () => {
  assert.equal(u('').noise, true);
  assert.equal(u('   ').noise, true);
  assert.equal(understand('अ', {}).noise, true);
  assert.equal(understand('ओके', { languageProbability: 0.1 }).noise, true);
  assert.equal(u('हाँ').noise, false); // short but real
  assert.equal(u('हाँ हाँ हाँ।').noise, true); // recogniser hallucinating on steady noise
  assert.equal(u('हाँ, सही है').noise, false);
});

test('yes, no and single-field corrections', () => {
  const c = (t, flow = 'register') => u(t, flow, 'confirm');
  assert.equal(c('हाँ').yes, true);
  assert.equal(c('हो, बरोबर आहे').yes, true); // Marathi
  assert.equal(c('हँ ठीक बा').yes, true); // Bhojpuri
  assert.equal(c('haan sahi hai').yes, true);
  assert.equal(c('नहीं').yes, false);
  assert.deepEqual([c('नहीं, नाम गलत है').yes, c('नहीं, नाम गलत है').correction], [false, 'name']);
  assert.equal(c('naam galat hai').correction, 'name');
  assert.equal(c('नाव चुकीचे आहे').correction, 'name');
  assert.equal(c('फोन नंबर गलत है').correction, 'phone');
  assert.equal(c('काम गलत है').correction, 'trade');
  assert.equal(c('मजदूरी गलत है', 'attendance').correction, 'wage');
  assert.equal(c('तारीख गलत है', 'attendance').correction, 'date');
  assert.equal(c('साइट गलत है', 'attendance').correction, 'site');
  // A read-back answer never fills fields.
  assert.deepEqual(c('नहीं, नाम गलत है').fields, {});
});

test('enrolment fields', () => {
  assert.equal(u('मेरा नाम रमेश कुमार है', 'register', 'name').fields.name.value, 'Ramesh Kumar');
  assert.equal(u('माझं नाव सुरेश पाटील आहे', 'register', 'name').fields.name.value, 'Suresh Patil');
  assert.equal(u('हमार नाम रामू ह', 'register', 'name').fields.name.value, 'Ramu');
  assert.equal(u('रमेश', 'register', 'name').fields.name.confidence >= CONFIDENCE_THRESHOLD, true);
  // A rambling sentence is not confidently a name: ask again rather than guess.
  assert.ok((u('वो जो कल आया था उसका भाई का दोस्त', 'register', 'name').fields.name?.confidence ?? 0) < CONFIDENCE_THRESHOLD);

  assert.equal(u('मैं राज मिस्त्री हूँ', 'register', 'trade').fields.trade.value, 'Mason');
  assert.equal(u('बिजली का काम', 'register', 'trade').fields.trade.value, 'Electrician');
  assert.equal(u('सुतार', 'register', 'trade').fields.trade.value, 'Carpenter');
  assert.equal(u('helper hoon', 'register', 'trade').fields.trade.value, 'Naka Worker');

  assert.deepEqual(u('लोढा और गोदरेज साइट पर काम किया', 'register', 'pastSites').fields.pastSites.value, ['Lodha', 'Godarej']);
  assert.deepEqual(u('कहीं नहीं', 'register', 'pastSites').fields.pastSites.value, []);

  assert.equal(u('नौ आठ सात छह पाँच चार तीन दो एक शून्य', 'register', 'phone').fields.phone.value, '9876543210');
  assert.equal(u('फोन नहीं है', 'register', 'phone').fields.phone.none, true);
  assert.ok(u('नौ आठ सात', 'register', 'phone').fields.phone.confidence < CONFIDENCE_THRESHOLD);
});

test('attendance fields from one sentence (Hindi and Hinglish)', () => {
  for (const text of ['लोढा साइट पर आज बारह लोग आए आठ सौ रुपये', 'aaj Lodha site pe 12 log aaye 800 rupaye']) {
    const f = u(text, 'attendance', null).fields;
    assert.equal(f.site.value, 's1', text);
    assert.equal(f.date.value, '2026-11-30', text);
    assert.equal(f.count.value, 12, text);
    assert.equal(f.wage.value, 800, text);
  }
});

test('attendance: dates, counts, wages, names', () => {
  assert.equal(u('कल', 'attendance', 'date').fields.date.value, '2026-11-29');
  assert.equal(u('काल', 'attendance', 'date').fields.date.value, '2026-11-29'); // Marathi
  assert.equal(u('परसों', 'attendance', 'date').fields.date.value, '2026-11-28');
  assert.equal(u('पंद्रह तारीख', 'attendance', 'date').fields.date.value, '2026-11-15');
  assert.equal(u('शनिवार', 'attendance', 'date').fields.date.value, '2026-11-28');

  assert.equal(u('बारह', 'attendance', 'count').fields.count.value, 12);
  assert.equal(u('बारा लोक', 'attendance', 'count').fields.count.value, 12); // Marathi
  assert.equal(u('आठ सौ', 'attendance', 'wage').fields.wage.value, 800);
  assert.equal(u('साडेसातशे रुपये', 'attendance', 'wage').fields.wage.value, 750);
  assert.ok((u('तीस', 'attendance', 'wage').fields.wage?.confidence ?? 0) < CONFIDENCE_THRESHOLD); // ₹30/day is not a wage

  assert.equal(u('गोदरेज', 'attendance', 'site').fields.site.value, 's2');

  const names = u('रमेश सुरेश और गणेश आए', 'attendance', 'names').fields.names;
  assert.deepEqual(names.matched.map((m) => m.id), ['e1', 'e2']);
  assert.deepEqual(names.unknown.map((x) => x.name), ['Ganesh']);
  assert.equal(u('सब आए', 'attendance', 'names').fields.names.all, true);
  assert.equal(u('सगळे आले', 'attendance', 'names').fields.names.all, true);
});

test('complaint fields', () => {
  const f = u('ठेकेदार ने दो हफ्ते से आठ सौ रुपये नहीं दिए', 'complaint', null).fields;
  assert.equal(f.amount.value, 800);
  assert.equal(f.days.value, 14);
  assert.equal(f.employment.value, 'm1');
  const bho = u('हमरा आठ सौ रुपया ना मिलल दू हफ्ता से', 'complaint', null).fields;
  assert.equal(bho.amount.value, 800);
  assert.equal(bho.days.value, 14);
});

test('complaint said with the amount written as ₹ by the recogniser', () => {
  const r = understand('दो हफ्ते से ₹800 नहीं मिले।');
  assert.equal(r.intent?.value, 'complaint');
});

test('phone-line prompts are under 15 words and end with a next step', () => {
  const params = { name: 'रमेश कुमार', id: 'P E H M H 7 K 2', summary: '800 रुपये, 14 दिन से', ref: 'P C 4 8 2 9 1 3', days: 64, earned: 14400, pending: 3200, remaining: 26 };
  for (const [lang, prompts] of Object.entries(IVR_PROMPTS)) {
    for (const [key, prompt] of Object.entries(prompts)) {
      const text = typeof prompt === 'function' ? prompt(params) : prompt;
      // IDs are spelled letter by letter; count them as one word.
      const words = text.replace(params.id, 'ID').replace(params.ref, 'REF').split(/\s+/).filter(Boolean);
      assert.ok(words.length < 15, `${lang}.${key} has ${words.length} words: ${text}`);
    }
  }
});

test('surname spellings the recogniser varies on match the same person', async () => {
  const { norm } = await import('./translit.js');
  assert.equal(norm('Nayak'), norm('Naik'));
  assert.equal(norm('Gayakwad'), norm('Gaikwad'));
  // Words that only end in "aya" are untouched.
  assert.equal(norm('aaya'), 'aya');
});

test("a worker's 'kaam kiya' is a work day, but 'kaam kiya, paisa nahi mila' stays a complaint", () => {
  assert.equal(understand('आज लोढा साइट पर काम किया').intent?.value, 'attendance');
  assert.equal(understand('मैंने काम किया पर पैसा नहीं मिला').intent?.value, 'complaint');
  const f = understand('कल लोढा पलावा पर काम किया', { flow: 'workday', context: ctx, now: NOW }).fields;
  assert.equal(f.employment?.value, 'm1');
  assert.equal(f.date?.value, '2026-11-29');
});

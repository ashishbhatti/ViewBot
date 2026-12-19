import test from 'node:test';
import assert from 'node:assert/strict';
import { STRINGS, detectLang, spokenLang } from '../public/live-text.mjs';

test('detectLang follows the script and words of the question', () => {
  assert.equal(detectLang('इंटरनेट की तार कहाँ लगेगी?'), 'hi');
  assert.equal(detectLang('WAN पोर्ट कहाँ है'), 'hi'); // an English label inside Hindi is still Hindi
  assert.equal(detectLang('internet ki taar kahan lagegi'), 'hinglish');
  assert.equal(detectLang('USB port kahan hai?'), 'hinglish');
  assert.equal(detectLang('Where do I plug in the internet cable?'), 'en');
  assert.equal(detectLang('LAN 2 port'), 'en');
  assert.equal(detectLang(' a '), null); // too little to tell: keep the current language
  assert.equal(detectLang(''), null);
});

test('every language has every piece of page text', () => {
  const keys = Object.keys(STRINGS.en).sort();
  for (const lang of ['hi', 'hinglish']) assert.deepEqual(Object.keys(STRINGS[lang]).sort(), keys);
  for (const lang of ['en', 'hi', 'hinglish']) {
    for (const k of keys) assert.equal(typeof STRINGS[lang][k], typeof STRINGS.en[k], `${lang}.${k}`);
    assert.match(STRINGS[lang].capped(40), /40/);
    assert.match(STRINGS[lang].requests(2, 40), /2.*40|40.*2/);
  }
});

test('spokenLang switches only between English and the Hindi side', () => {
  assert.equal(spokenLang('where is the wan port', 'hi'), 'en');
  assert.equal(spokenLang('where is the wan port', 'hinglish'), 'en');
  assert.equal(spokenLang('इंटरनेट की तार कहाँ लगेगी', 'en'), 'hi');
  assert.equal(spokenLang('wan port kahan hai', 'en'), 'hinglish');
  assert.equal(spokenLang('WAN पोर्ट कहाँ है', 'hinglish'), null); // spoken Hinglish written in Devanagari: stay
  assert.equal(spokenLang('wan port kahan hai', 'hi'), null);
  assert.equal(spokenLang('where is it', 'en'), null);
  assert.equal(spokenLang('', 'hi'), null);
});

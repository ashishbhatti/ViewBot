// Page text for Live mode in three languages, and a guess at which one a question is written in.

// Common Hindi words in Latin letters. A heuristic: one match makes the question Hinglish.
const HINGLISH = /\b(kahan|kahaan|kidhar|hai|hain|kya|kaise|kaun|konsa|kaunsa|mein|wala|wali|lagega|lagegi|lagana|dikhao|dikhaiye|batao|bataiye|nahi|nahin|yeh|woh|taar|dabao|dabana|chahiye|karna|karein|kholo|chalu)\b/i;

// 'hi' for Devanagari, 'hinglish' for Hindi in Latin letters, otherwise 'en'. null when there is too little to tell.
export function detectLang(text) {
  const t = (text || '').trim();
  if (t.length < 3) return null;
  if (/[\u0900-\u097F]/.test(t)) return 'hi';
  return HINGLISH.test(t) ? 'hinglish' : 'en';
}

export const STRINGS = {
  en: {
    hint: 'Point the camera and ask once. The ring updates when the view moves.',
    back: 'Back to photo mode',
    voice: 'Voice',
    holo: 'Hologram',
    start: 'Start camera',
    stop: 'Stop',
    placeholder: 'What should I find?',
    note: 'While Live is running, a frame is sent to Gemini each time the view or the question changes, and nothing is sent while the view is still. Each answer takes a few seconds. The live camera needs localhost or HTTPS.',
    stopped: 'Stopped',
    asking: 'Asking…',
    same: 'Same view: nothing sent',
    watching: 'Watching',
    unavailable: 'Guidance unavailable. Move the camera or change the question to try again.',
    noCamera: 'Camera unavailable. It needs camera permission, and localhost or HTTPS.',
    total: 'server total',
    unknown: 'unknown',
    noModel: 'no model',
    capped: (n) => `Stopped after ${n} requests.`,
    requests: (done, max) => `${done} of ${max} requests`,
  },
  hi: {
    hint: 'कैमरा दिखाइए और एक बार पूछिए। दृश्य बदलने पर निशान अपने आप बदलेगा।',
    back: 'फ़ोटो मोड पर वापस',
    voice: 'आवाज़',
    holo: 'होलोग्राम',
    start: 'कैमरा चालू करें',
    stop: 'रोकें',
    placeholder: 'कहाँ देखना है?',
    note: 'लाइव चलते समय, दृश्य या सवाल बदलने पर ही एक तस्वीर Gemini को भेजी जाती है। दृश्य स्थिर हो तो कुछ नहीं भेजा जाता। हर जवाब में कुछ सेकंड लगते हैं। लाइव कैमरा केवल localhost या HTTPS पर चलता है।',
    stopped: 'बंद',
    asking: 'पूछ रहे हैं…',
    same: 'वही दृश्य: कुछ नहीं भेजा',
    watching: 'देख रहे हैं',
    unavailable: 'अभी मदद नहीं मिल पाई। कैमरा हिलाइए या सवाल बदलकर फिर कोशिश कीजिए।',
    noCamera: 'कैमरा नहीं मिला। कैमरे की अनुमति और localhost या HTTPS चाहिए।',
    total: 'सर्वर का कुल खर्च',
    unknown: 'अज्ञात',
    noModel: 'कोई मॉडल नहीं',
    capped: (n) => `${n} अनुरोधों के बाद रुक गया।`,
    requests: (done, max) => `${max} में से ${done} अनुरोध`,
  },
  hinglish: {
    hint: 'Camera dikhaiye aur ek baar poochhiye. View badalne par nishaan apne aap badlega.',
    back: 'Photo mode par wapas',
    voice: 'Awaaz',
    holo: 'Hologram',
    start: 'Camera chalu karein',
    stop: 'Rokein',
    placeholder: 'Kahan dekhna hai?',
    note: 'Live chalte samay, view ya sawaal badalne par hi ek frame Gemini ko bheja jata hai. View sthir ho to kuch nahi bheja jata. Har jawab mein kuch second lagte hain. Live camera sirf localhost ya HTTPS par chalta hai.',
    stopped: 'Band',
    asking: 'Pooch rahe hain…',
    same: 'Wahi view: kuch nahi bheja',
    watching: 'Dekh rahe hain',
    unavailable: 'Abhi madad nahi mil paayi. Camera hilaiye ya sawaal badalkar phir koshish kijiye.',
    noCamera: 'Camera nahi mila. Camera ki permission aur localhost ya HTTPS chahiye.',
    total: 'server ka kul kharch',
    unknown: 'pata nahi',
    noModel: 'koi model nahi',
    capped: (n) => `${n} requests ke baad ruk gaya.`,
    requests: (done, max) => `${max} mein se ${done} requests`,
  },
};

// For a spoken question. Hindi and Hinglish sound the same and the recognizer picks the script,
// so speech only switches between English and the Hindi side. Returns the language to switch to, or null to stay.
export function spokenLang(text, current) {
  const found = detectLang(text);
  return found && (found === 'en') !== (current === 'en') ? found : null;
}

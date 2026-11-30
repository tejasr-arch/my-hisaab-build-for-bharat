(function (root) {
  'use strict';
  const en = {zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100,thousand:1000};
  const hi = {'शून्य':0,'एक':1,'दो':2,'तीन':3,'चार':4,'पांच':5,'पाँच':5,'छह':6,'छः':6,'सात':7,'आठ':8,'नौ':9,'दस':10,'बीस':20,'तीस':30,'चालीस':40,'पचास':50,'साठ':60,'सत्तर':70,'अस्सी':80,'नब्बे':90,'सौ':100,'हजार':1000,'हज़ार':1000};
  function wordNumber(phrase, dict) {
    let total = 0, group = 0;
    for (const word of phrase.toLowerCase().split(/[\s-]+/)) {
      if (word === 'and') continue;
      const value = dict[word];
      if (value === undefined) return phrase;
      if (value === 100) group = (group || 1) * 100;
      else if (value === 1000) { total += (group || 1) * 1000; group = 0; }
      else group += value;
    }
    return String(total + group);
  }
  function normalize(text) {
    let s = String(text).toLowerCase().replace(/[०-९]/g, c => String(c.charCodeAt(0) - 0x0966)).replace(/(\d),(?=\d)/g, '$1');
    const english = Object.keys(en).join('|');
    s = s.replace(new RegExp('\\b(?:'+english+')(?:[\\s-]+(?:'+english+'|and))*\\b','g'), p => wordNumber(p,en));
    const hindi = Object.keys(hi).join('|');
    s = s.replace(new RegExp('(?<![\\p{L}\\p{N}])(?:'+hindi+')(?:\\s+(?:'+hindi+'))*(?![\\p{L}\\p{N}])','gu'), p => wordNumber(p,hi));
    return s;
  }
  function moneyToPaise(value) {
    const s = String(value).trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(s)) throw new Error('Enter a positive rupee amount with at most two decimal places.');
    const [whole, decimal = ''] = s.split('.');
    const n = Number(whole) * 100 + Number(decimal.padEnd(2, '0'));
    if (!Number.isSafeInteger(n) || n > 100000000) throw new Error('Amount is too large for this prototype.');
    return n;
  }
  function localDate(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
  function parseSpeech(text, today = localDate()) {
    const s = normalize(text), amount = '(\\d+(?:\\.\\d{1,2})?)', currency = '(?:₹|rs\\.?|rupees?|rupaye|rupay|rupaiye|रुपये|रुपए|रुपया|रूपये|रूपए)?';
    function extract(label, preferSuffix = false) {
      const a = s.match(new RegExp('(?:'+label+')\\s*'+currency+'\\s*'+amount,'iu'));
      const b = s.match(new RegExp(amount+'\\s*'+currency+'\\s*(?:'+label+')','iu'));
      return preferSuffix ? (b ? b[1] : a ? a[1] : '') : (a ? a[1] : b ? b[1] : '');
    }
    // Hindi amounts normally precede the verb; English amounts follow it.
    let earned = extract('कमाये|कमाए|कमाया|कमाई|मजदूरी|मज़दूरी|kamaye|kamaaye|kamaya|kamai', true) || extract('earned|earnings');
    let received = extract('मिले|मिला|मिली|प्राप्त|mile|mila|mili|miley', true) || extract('received|was paid|got paid|got');
    const halfDay = /half\s*(?:a\s*)?day|आधा\s*दिन|आधे\s*दिन/.test(s);
    const warnings = [];
    if (/खरीद|bought|purchase|spent/i.test(s)) {
      earned = ''; received = '';
      warnings.push('यह खरीदारी या खर्च लगता है, मजदूरी नहीं। This sounds like a purchase/expense, which this work-and-pay diary does not record. For a work entry, say: “आज 500 रुपये कमाए, 200 रुपये मिले।”');
    }
    if (/ढाई|डेढ़|डेढ|सवा|पौने|पौना|half\s+(?:a\s+)?(?:hundred|thousand)|point\s+[a-z]|साढ़े|साढे/.test(s)) {
      earned = ''; received = '';
      warnings.push('This spoken number needs clarification. Please enter the exact earned and received amounts in digits.');
    }
    if (!earned) warnings.push('What was earned for this entry? Tell us “earned 500” or enter it below.');
    if (!received) warnings.push('How much did you receive? Enter 0 only if no payment was received.');
    if (/rate|दर|दिहाड़ी|दिहाड़ी|per day|प्रतिदिन/.test(s) && !earned) warnings.push('A rate is not an earned amount. Confirm the amount for this specific day; we will not guess or multiply it.');
    if (/advance|अग्रिम|एडवांस|खर्ची|खर्चा/.test(s)) warnings.push('An advance needs allocation to a job. This minimal version does not allocate advances; do not include an unallocated advance in a day’s payment.');
    if (/yesterday|कल/.test(s)) warnings.push('You mentioned another day. Check the date before confirming.');
    const siteMatch = s.match(/(?:site|साइट)\s+([\p{L}]+(?:\s+[\p{L}]+)?)/u);
    return {date:today, site:siteMatch ? siteMatch[1] : '', day:halfDay?'half':'full', earned, received, warnings};
  }
  function validateEntry(draft) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date || '')) throw new Error('Choose a valid date.');
    const date = new Date(draft.date + 'T12:00:00');
    if (Number.isNaN(date.getTime()) || localDate(date) !== draft.date) throw new Error('Choose a valid calendar date.');
    if (!['full','half','other'].includes(draft.day)) throw new Error('Choose a work-day type.');
    const earnedPaise = moneyToPaise(draft.earned), receivedPaise = moneyToPaise(draft.received);
    if (earnedPaise === 0 && receivedPaise === 0) throw new Error('Record some work earnings or a payment.');
    return {id:draft.id, date:draft.date, site:String(draft.site || 'My work').trim().slice(0,80), day:draft.day, earnedPaise, receivedPaise, transcript:String(draft.transcript || '').slice(0,3000)};
  }
  function appendEntry(entries, entry) {
    if (!entry.id || entries.some(x => x.id === entry.id)) throw new Error('This entry was already saved.');
    return [...entries, entry];
  }
  function summarize(entries, from = '', to = '9999-12-31') {
    const selected = entries.filter(e => e.date >= from && e.date <= to);
    const earnedPaise = selected.reduce((a,e)=>a+e.earnedPaise,0), receivedPaise = selected.reduce((a,e)=>a+e.receivedPaise,0);
    return {count:selected.length,earnedPaise,receivedPaise,balancePaise:earnedPaise-receivedPaise};
  }
  const api = {normalize,moneyToPaise,localDate,parseSpeech,validateEntry,appendEntry,summarize};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Hisaab = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

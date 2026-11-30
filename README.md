# My Hisaab — minimal working prototype

A voice-first personal work-and-pay diary for India. Speak in Hindi or English,
review extracted amounts, explicitly confirm, and see a summary calculated from
your own records. The app starts without API keys, accounts or package installs.

## Start now

Requirements: Python 3.10+ and current Google Chrome with a microphone.

```powershell
python serve.py
```

Open **http://localhost:8765** in Chrome. Select Hindi or English, tap **Tap to
speak**, and allow microphone access. Say:

> आज 500 रुपये कमाए, 200 रुपये मिले।

Or in English:

> Today I earned 500 rupees and received 200 rupees.

Check the draft, confirm the amounts are for this entry, tick the confirmation,
and save. Expected balance for that single entry: ₹300. **Try example** loads a
clearly fictional text example; it is not a recording or a live-speech demo.

You can ask “मेरा हिसाब” using **Ask for my summary**, or read it aloud using
the read-summary button. Record another entry to see totals update.

## Docker Compose

```sh
docker compose -f docker-compose.yml up --build
```

Open http://localhost:8765. No environment variables or secret keys are needed.
Docker needs to be running and may need internet to pull the Python base image.
Compose configuration was checked; container execution could not be tested on
the development machine because its Docker daemon was not running.

## What is implemented

- Browser Web Speech API input in Hindi/English, editable transcript and error messages.
- Deterministic extraction for a small vocabulary: earned/received, कमाए/मिले,
  digit amounts, some English/Hindi number words, and full/half-day labels.
- Editable date, site, day label and explicit earned/received amounts.
- Confirmation before saving, duplicate-save prevention, integer-paise arithmetic.
- All-time, this-week and today summaries; optional browser speech synthesis.
- Browser-local persistence, JSON export and user-confirmed deletion.
- Responsive layout; no frameworks, external fonts, analytics, or paid APIs.

## Important limits and data handling

This is a small prototype, not the complete Round 1 app-builder specification.
It does not use an LLM or support arbitrary natural language. Unrecognised or
missing amounts stay blank for manual correction. A half-day label never silently
halves an amount. Daily rates, job-specific advances, mixed rates, historical
corrections and legal wage rules are not automatically resolved. Enter a confirmed
amount for the particular record. No promise of legal proof or payment recovery.

Speech recognition depends on browser/language support and internet access.
Chrome may send audio to its recognition service. It is **not offline speech**.
The application does not record or persist raw audio. Recognised text and saved
entries remain in localStorage on the current browser/device/origin; they are not
sent to this Python server. Clearing browser data can erase them. There is no
authentication, multi-user separation, sync or encrypted database. Use fictional
data for the contest demo. Download a backup before deleting records.

The presenter confirmed that live microphone speech became text; extraction
was then checked against the actual purchase utterance and correctly kept wage
fields blank. The browser UI smoke test
used a labelled fictional example rather than fabricated audio.
If speech fails, the editable text fallback remains useful but does not establish
that live voice works. Show actual voice recognition in the submitted demo.

## Tests

Node.js 18+ is needed only for tests, not to run the app:

```sh
node tests/ledger.test.js
```

14 tests cover Hindi/English extraction, number words, half-day amounts,
ambiguous/missing rates, paise precision, invalid input, dates, duplicates and
summary filtering. UI smoke-tested: example → review → confirm → save → summary
and reload persistence. Test result: 14/14 passed on 30 November 2026.

## Architecture

Browser microphone → browser speech service → transcript → deterministic JS
parser → editable confirmation → browser localStorage → integer-paise summary.
Python serves only the app's static files; no transcript/audio API exists.

## Demo and submission

See docs/DEMO.md for a short walkthrough. Source is ready locally; no public
GitHub repository, YouTube upload, pitch PDF or contest submission has been
created by this build step. The source ZIP intentionally excludes private/runtime
files and the larger research archive.

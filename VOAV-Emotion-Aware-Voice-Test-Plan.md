# VOAV Emotion-Aware Voice System Test Plan

## Overview
This test plan validates the VOAV Emotion-Aware Voice System across five core features:

1. Groq Emotion Detection
2. Avatar Emotion Changes
3. Emotion-Aware TTS Speed
4. Smart Emotion Cache
5. Lip Sync Performance

The plan covers functional, integration, toggle, cache, and stress scenarios.

---

## 1. Emotion Detection

### Objective
Verify user messages are classified into the correct emotion labels and mapped to avatar expressions.

### Test Cases

| Message | Expected Groq JSON | Expected Avatar | Expected TTS Speed |
|---|---|---|---|
| "I finally completed my AI project!" | {"emotion":"excited"} | excited | 1.15x |
| "Thank you ❤️" | {"emotion":"love"} | love | 1.00x |
| "I'm feeling sad today." | {"emotion":"sad"} | sad | 0.90x |
| "I don't understand this code." | {"emotion":"confused"} | confused | 1.00x |
| "I think something is wrong with this medicine." | {"emotion":"warning"} | warning | 0.95x |

### Expected Output
- Emotion JSON must be valid JSON with only `emotion` and `confidence`.
- Confidence should be normalized to `[0,1]`.
- The detected emotion must drive avatar state and TTS speed.

---

## 2. Avatar Emotion Changes

### Objective
Confirm avatar expressions update immediately when emotion detection completes.

### Test Scenarios

- Happy message → avatar `happy`
- Excited message → avatar `excited`
- Love message → avatar `love`
- Sad message → avatar `sad`
- Confused message → avatar `confused`
- Warning message → avatar `warning`

### Validation Points
- Avatar state is set in the store when detection returns.
- Avatar expression remains stable until the next detected emotion or idle transition.
- Emotion-aware voice disabled does not prevent avatar state change.

---

## 3. Emotion-Aware TTS Speed

### Objective
Verify TTS playback rate follows defined emotion speed rules.

### Voice Speed Rules
- excited → 1.15x
- happy → 1.05x
- neutral → 1.00x
- thinking → 0.95x
- sad → 0.90x
- warning → 0.95x

### Additional Expected Behavior
- `love` and `confused` should use 1.00x speed.
- Any unspecified emotion uses 1.00x fallback.

### Test Scenarios

- `voiceEmotionEnabled = true`: emotion-based speeds apply
- `voiceEmotionEnabled = false`: all speeds remain 1.00x
- TTS speed changes even when avatar is not speaking yet

---

## 4. Smart Emotion Cache

### Objective
Verify the cache stores repeated emotion detection results and expires them correctly.

### Rules
- Cache identical messages only.
- Cache duration = 5 minutes.
- Hash-based cache key.
- Reuse cached emotion if same message appears within 5 minutes.
- Re-run emotion detection after cache expiry.

### Test Cases

1. Send `"Thank you"` → cache miss → Groq called
2. Send `"Thank you"` again within 5 minutes → cache hit → Groq not called
3. Move time forward past 5 minutes → send `"Thank you"` → cache expired → Groq called again
4. Send `"Thank you"` and `"thank you"` → case-sensitive cache keys → separate entries

---

## 5. Performance and Timing

### Objective
Validate UI responsiveness for emotion and lip sync updates.

### Acceptance Criteria
- Avatar emotion transition completes in under `200ms` after detection result.
- Lip sync begins within `300ms` after TTS starts.
- Emotion detection, avatar update, and TTS start flow in parallel whenever possible.
- No visible delay between emotion detection and avatar reaction in normal interactions.

### Notes
These performance tests are integration-level and may require browser automation or profiling tools.

---

## 6. Voice Toggle Tests

### Objective
Confirm toggling emotion-aware voice changes only TTS speed behavior, not avatar expressions.

### Scenarios
- Emotion-Aware Voice ON
  - `excited` → 1.15x
  - `thinking` → 0.95x
- Emotion-Aware Voice OFF
  - all messages → 1.00x
  - avatar expression still updates normally

---

## 7. Stress Tests

### Objective
Verify system stability under rapid user input.

### Criteria
- Send 100 messages rapidly
- No memory leaks or unhandled promise rejections
- No cache corruption
- No emotion state mismatch in the store
- No avatar desynchronization between emotion and speech

---

## Test Artifacts

### Existing automated coverage
- `backend/tests/emotionService.test.js` — Groq detection, fallback, batch processing, and cache basics
- `backend/tests/emotionCacheBehavior.test.js` — cache hit/miss, expiry, casing
- `frontend/src/store/avatarStore.test.js` — emotion-to-speech-rate mapping, voice toggle

### Planned additions
- Browser integration tests for lip sync timing and avatar reaction latency
- End-to-end validation for speech start + viseme sync
- Additional edge-case tests for ambiguous emotional messages and low-confidence fallback

---

## Expected Outputs for Requested Scenarios

### Emotion Detection Table
| Input | Expected Groq JSON | Avatar | TTS Rate |
|---|---|---|---|
| "I finally completed my AI project!" | `{"emotion":"excited"}` | `excited` | `1.15x` |
| "Thank you ❤️" | `{"emotion":"love"}` | `love` | `1.00x` |
| "I'm feeling sad today." | `{"emotion":"sad"}` | `sad` | `0.90x` |
| "I don't understand this code." | `{"emotion":"confused"}` | `confused` | `1.00x` |
| "I think something is wrong with this medicine."` | `{"emotion":"warning"}` | `warning` | `0.95x` |

---

## Test Execution

1. Run backend tests:
   - `cd backend`
   - `npm test`
2. Run frontend tests:
   - `cd frontend`
   - `npm test`

---

## Notes
- The cache is intentionally case-sensitive to preserve message-level semantics.
- Low-confidence Groq outputs should fall back to `neutral` and log uncertainty.
- Performance checks are best executed with real browser timing instrumentation.

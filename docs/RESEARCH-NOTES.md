# Implementation Research Notes

**Compiled for the Premsingh Padya Coventry Navigator prototype**

The project follows current official browser documentation available during development in June 2026.

- MDN, `SpeechSynthesisUtterance`: browser text-to-speech request objects, language, rate, pitch, volume, and voice selection.  
  https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance
- MDN, `SpeechSynthesis`: controlling available voices and speaking or cancelling utterances.  
  https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis
- MDN, Using Service Workers: install, activate, cache storage, and fetch handling.  
  https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers
- MDN, Web App Manifest: install metadata, start URL, icon definitions, and standalone display.  
  https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
- W3C WAI, ARIA19: live regions and `role=alert` for dynamically inserted validation errors.  
  https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA19
- W3C WAI, ARIA22: `role=status` for polite status announcements.  
  https://www.w3.org/WAI/WCAG21/Techniques/aria/ARIA22

The routing algorithm itself is implemented locally in `js/dijkstra.js`; no mapping or location API is called.

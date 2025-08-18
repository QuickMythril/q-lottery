# TODO

- [ ] **Enter** (Hub payment) in Active list + details panel.
- [ ] **Status mapping:** implement Open/Paying/Closed/Failed:
      - Open: isSleeping=true && !isFinished && !hadFatalError
      - Paying: awake (isSleeping=false) && !isFinished && !hadFatalError
      - Closed: isFinished && !hadFatalError
      - Failed: hadFatalError=true
- [ ] **Decimals:** show min with up to 8 decimals (strip trailing zeros).
- [ ] **Window/End time:** display window mins and computed end timestamp.
- [ ] **Auto‑rebuild** creation bytes on changes; disable Deploy until fresh.
- [ ] **Lists:** “Refresh” debounce; default hide Failed with count.
- [ ] **Docs to QDN** (SPEC, DISCOVERY, TESTING, CODE_HASH).
- [ ] **UI polish** pass (spacing, headings, dark mode checks).

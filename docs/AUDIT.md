# Q-Lottery Codebase Audit Report

> Update note (2025-08-24): Code bytes are bundled-only (env override removed), canonical deploy `type` is `lottery` (lowercase), `VITE_QORTAL_NODE_URL` is not auto-wired into adapters, History hydration remains unthrottled, and form validation bounds (10–43,200 minutes; 0.01–1000 QORT) are intended but not yet enforced in the UI.

## 1. Code Quality, Structure & Maintainability

Project Structure: The codebase is well-organized into logical modules. The src/features directory contains UI components grouped by feature (e.g. lottery for the Create/Deploy page, discover for browsing lotteries, enter for entry interactions), while src/services and src/lib hold non-UI logic. For example, services handle blockchain interactions (e.g. chain/qortalNodeAdapter.ts for node API calls) and payments, and lib contains domain logic like lottery code bytes and data encoding[1][2]. This separation of concerns improves maintainability by isolating business logic from React components. Naming is descriptive and consistent (e.g. QortalNodeLotteryAdapter, enterLottery()), making the code self-documenting.

Readability & Style: The repository uses modern TypeScript and React best practices. Hooks like useState and useEffect are used appropriately, and the code is formatted consistently with Prettier and checked by ESLint[3][4]. The ESLint configuration enforces common rules and integrates Prettier for style[3][5]. Minor deviations have been allowed (such as permitting some any types and empty try/catch blocks)[6] to accommodate rapid development, but these are documented and isolated. Overall, the code is clear and commented where needed (for instance, functions like getBoundFetch and apiBridge include comments describing their purpose).

Modularity: Key functionality is encapsulated into small, focused modules. For example, lottery AT code bytes handling is abstracted in src/lib/lottery/code.ts and codeSource.ts, which provide a single source of truth for the precompiled code. The app uses a bridge pattern for API calls – apiBridge.ts tries to use an internal module or falls back to a direct fetch – to remain flexible to different deployment contexts[7][8]. This kind of abstraction enhances maintainability, as changes to endpoint details or runtime environment can be handled in one place.

Documentation: The project is well-documented. There are Markdown files outlining file structure changes, roadmaps, and design decisions (e.g. FILE_TREE_PLAN_v1.md, CONCEPTUAL_ROADMAP_v1.md). These docs clarify the intended architecture and feature set, which helps future contributors understand the system design and rationale. For instance, the conceptual roadmap explicitly defines the Create, Discover, and Enter features and core conventions[9][10], aligning everyone on the project goals.

Areas for Improvement: One area of complexity is the ActiveList component (for listing active lotteries). It currently handles data fetching, sorting, concurrency control, and user actions all in one React component[11][12]. While the code is functional, breaking some of this logic into custom hooks or utility functions would improve clarity and reusability. (In fact, a plan to introduce useActiveLotteries() and useHistoryLotteries() hooks was noted[13], suggesting this refactor is already recognized). Similarly, some planned components ended up unused – for example, a CopyField component for copy-to-clipboard was planned but later deemed unnecessary[14]. Such unused code can be removed to reduce clutter.

Maintenance Recommendations:

- Refactor long components into hooks: Simplify ActiveList and HistoryList by moving data-fetch logic into custom hooks (e.g. useActiveLotteries) or into the service layer. This will make the UI components slimmer and easier to test or adjust. The project roadmap acknowledges this by proposing separate hooks for Active/History loading[13].

- Remove dead or unused code: Eliminate any components or code paths that are no longer used (e.g. the CopyField component if it’s not actually integrated). This prevents confusion and reduces maintenance overhead. The Road to Release notes indicate some earlier UI approaches (like Tailwind-based CopyField) were superseded by a unified Material-UI approach[14].

- Stricter linting post-MVP: Consider re-enabling stricter TypeScript ESLint rules once development stabilizes. Currently rules like no-explicit-any are turned off[5], which was pragmatic during rapid development. Reintroducing stricter type checks (as suggested in the Vite template docs[15]) will catch more bugs as the codebase grows.

Overall, the code structure is solid and maintainable, with just a few opportunities to refactor for clarity and remove leftover cruft. The presence of comprehensive docs and a clear architecture will serve the project well in the long term.

## 2. Performance Analysis

Initial Load & Bundle Size: Q-Lottery is built with Vite and React, which generally ensures fast HMR and production builds. The Vite config is minimal and uses the official React plugin[16]. The team is aware of bundle size – a Known Issues note flags that Vite’s build reported size warnings, though these were deemed harmless for now[17]. The use of dynamic import() for large components (ActiveList and HistoryList are lazily loaded on the Create page[18][19]) is a smart optimization to code-split heavy UI segments until needed. Further code-splitting (e.g. splitting off rarely-used libraries or optional features) could be done post-MVP to improve initial load time, but it’s not critical unless the app grows significantly.

Data Fetching Efficiency: The main performance consideration is how the app interacts with the Qortal node. The app must fetch lottery listings and related data from the blockchain, which can be slow if done naively. The implementation shows a lot of care in this area: - Active Lotteries: The adapter fetches active lotteries via a lightweight query (/at/byfunction/<codehash>) that returns minimal info for each AT, and it avoids per-AT calls in that initial listing[20]. In the UI, ActiveList then enriches each item concurrently with additional data in batches of 4 at a time[21][22]. This bounded concurrency prevents overloading the node or the UI thread. It also fetches the current block height once and reuses it to estimate end-times, rather than making a heavy data call for each AT[23][24]. These are good performance practices.

- Historical Lotteries: For ended lotteries, the approach differs: the adapter fetches a list (up to 500 items by default) and then hydrates each with a full /at/{address} call in a Promise.all[25]. This means potentially hundreds of parallel requests. The UI further enriches historical items with a concurrency limit of 2 at a time[26][27], which helps with post-list enrichment but by that point the adapter may have already made many simultaneous calls. In practice, 500 parallel calls could strain the node and browser. The team has noted the need for pagination or lazy-loading in history[28], which would mitigate this by not fetching too many past lotteries at once.

- Redundant Calls & Caching: The code implements a basic in-memory cache for name lookups (usernames for addresses) with TTL[29][30]. This prevents repeated requests for the same name during a session. Other data (like lottery details) are not cached across sessions or between Active/History views, which is reasonable for MVP. The Road to Release plan explicitly calls for adding small caches and using batch endpoints where possible[31][32]. One suggestion was to cache deploy metadata and balances as well[33]. Implementing these caches (e.g. remembering if we already fetched a particular lottery’s info or a user’s balance during a session) would further reduce network overhead and improve perceived speed, especially if a user frequently refreshes or switches views.

UI Rendering Performance: The app uses Material-UI components and shows skeleton loaders while data is loading[34][35]. This keeps the UI responsive and provides feedback without blocking paints. The lists of lotteries are rendered reasonably: each lottery item is a small card of text and a button, and React list rendering with keys is used properly[36][37]. There is no evidence of any expensive client-side computations or overuse of state that would cause re-renders. After initial data load, entering a lottery or deploying one only updates the necessary parts of state (e.g. marking one item as entered[38] or adding a new lottery to the list), which React handles efficiently.

Potential Bottlenecks: The heaviest operations are the blockchain lookups. Searching for incoming payments to check if a user already entered a lottery could be costly on the backend side. The code uses listIncomingPayments (via a core search API) and filters by user address and time[39]. If Qortal’s API is efficient, this is fine; if not, it might need optimization (like an index on recipient+sender). However, this is largely out of the app’s control. On the app side, they smartly restrict these checks to when the user actually attempts an entry. The canEnterLottery function runs on entry click and not for every render[40][39], preventing unnecessary load.

Performance Improvement Recommendations:

- Implement History pagination: As planned, introduce pagination or an infinite scroll for historical lotteries, rather than loading hundreds at once. This will improve performance and memory usage for users with many past lotteries. The code already supports a limit parameter and nextCursor in the adapter[41][42]; building a UI around those would be a logical next step.

- Throttle or batch hydration: Avoid calling Promise.all on a large array of AT addresses for history. Instead, consider using the existing runWithConcurrency utility on the initial hydration as well (not just the enrichment). This would throttle the /at/{addr} calls to a safe level (e.g. 4 at a time) instead of 500 parallel. Alternatively, if Qortal provides a batch API (for example, a single call to get details of multiple ATs), leveraging that would be ideal[32].

- Extend caching: Introduce caching for any relatively static data. For instance, once a lottery’s details (entries count, pot, etc.) are fetched and the lottery is still active, cache that data for a short interval to avoid re-fetching if the user toggles views. Since the app already has a TtlCache utility, this could be extended to other data (like caching results of fetchAtInfoAndData for a minute). Also, if the same user’s balance or account info is needed multiple times, cache it in memory.

- Bundle optimization: While bundle size is not currently a serious issue, monitoring it is good practice. As more features are added, periodically analyze the build output. Consider splitting vendor chunks (Vite can automatically separate e.g. the MUI library into a chunk) or using dynamic import for rarely used routes. The Known Issues note suggests revisiting code-splitting later[17], so keeping an eye on this as the app grows will ensure it stays snappy for end users.

In summary, the app’s performance is well-handled for MVP, with thoughtful use of concurrency, caching, and lazy loading. The above recommendations are mostly about scaling gracefully (for more data or more features) and polishing the already good groundwork.

## 3. User Experience (UX) & UI Assessment

Overall Design: Q-Lottery’s user interface is functional and focused. It employs Material-UI (MUI) components extensively, which provides a consistent look and feel across the app. Buttons, inputs, alerts, and loading skeletons are all using the MUI library[43][44], ensuring a unified visual language. This is a positive for UX as users see consistent styling and standard controls (for example, the use of MUI <Button> with proper disabled states, MUI <Alert> for errors, etc., rather than custom-styled elements). The roadmap explicitly aimed for a single visual language with MUI[45], and the code reflects that (raw HTML buttons have been replaced by <Button> components, for instance[14]).

Layout & Responsiveness: The layout is a single-page style with sections for creating a lottery and viewing existing lotteries. The Create & Deploy form is at the top, and Active/History lists are below, each in a bordered container for clarity[46][47]. This card-like separation makes it easy to distinguish the creation form from the lists. There is a toggle to collapse/expand the Active and History sections[48][49], which is a nice touch to reduce information overload – a user focused only on deploying a new lottery doesn’t have to scroll through lists unless they want to. Responsiveness is handled by MUI’s flex and grid along with some use of breakpoints: for example, the form’s two input fields stack vertically on small screens and side-by-side on larger screens[50][51]. This means the UI should be mobile-friendly, at least for the core form.

Clarity of Flows: Each primary user action corresponds to a clearly labeled UI element: - Creating a lottery involves entering “Entry window (minutes)” and “Minimum entry (QORT)” in text fields, then clicking Build followed by Deploy[52][53]. The two-step process (Build then Deploy) might confuse new users initially, but the UI provides feedback: after a successful Build, a green “ready to deploy” label appears next to the Deploy button[54]. This guides the user that they can proceed. Additionally, if Deploy is clicked without building, the code sets an error “Build first”[55][56] which is shown in a red Alert[57] – a clear instruction to the user.

- Entering a lottery as a user is done via an Enter button on each active lottery card. The app is careful to disable this button and explain why when appropriate. For example, if the user is not logged in via Qortal, the button is disabled with a tooltip “Please authenticate in Qortal Hub”[58][59]. If the lottery is already ended or the user already entered, the tooltip changes to “Window closed” or “Already entered” accordingly[60]. This behavior matches the goal of an enter button that “explains itself” with reasons for being disabled[61]. After a user successfully enters, a toast message confirms “Entry sent. You’re in.” and the UI optimistically marks that lottery with userEntered: true to show a “You’re in” status[38][62]. (In a future enhancement, they might visually badge the card with a label for “You’re in,” which is hinted at in the TODO list[63], but even now the disabled button + toast provides feedback.)

Feedback & Error Handling: The app uses a global toast system (toastBus) for non-blocking notifications. On entering a lottery, success or error toasts are shown[64]. Errors during create/deploy or data load are shown inline via <Alert severity="error"> components, which are prominent and descriptive[57][65]. For example, if the AT creation endpoint returns an error or the lottery code bytes are not set, the error message (e.g. “createAt HTTP 500: ...”) will appear in a red alert box, helping the user identify issues. One improvement here: if the error text is technical, it might confuse non-technical users. The team might consider catching specific known cases (like missing code bytes) and replacing them with friendlier messages.

Polish & Consistency: Some UX polish is still in progress: - The theming is not fully customized. They use MUI’s default styling for now, and a Known Issue notes that a full MUI theme (colors, typography) was “parked” until core flows were stable[17]. As a result, the UI might look a bit utilitarian. Introducing a Q-Lottery brand color or logo in the future could improve visual appeal, but for an MVP the functional approach is fine. - Text copy is mostly clear and concise. The project made an effort to use consistent wording (e.g., always referring to QORT and making sure the user knows to send exact amounts). The conceptual roadmap emphasizes using canonical casing and messaging[66], which seems to have been applied (for instance, descriptions are in sentence case and tags are lowercase). - Internationalization (i18n) is set up but not really utilized yet. The infrastructure is there (with i18next and locales folder)[67], but since extensive i18n is out of scope for v1.0[68], currently all text is English. This doesn’t harm UX now, but it’s worth noting for later if a broader audience is targeted.

Potential Confusing Points: - The requirement to run the app inside Qortal (so that window.qortalRequest is available) might not be obvious to all users. The app does throw an error if not in Qortal (“qortalRequest not available. Open inside Qortal Hub”[69]), and the README instructs users accordingly[70]. It may be wise to detect this scenario on load and show a user-friendly banner or modal explaining “This app must be opened in Qortal.” Currently, if someone opens it in a regular browser without the Qortal environment, they’ll just get that error message. A more graceful detection could improve UX for new users who stumble on the URL outside of Qortal.

- After deploying a new lottery, there isn’t a dedicated confirmation screen or modal. The UI does clear the form (the fresh flag resets so the “ready” label disappears)[71][72], and the new lottery will appear in the Active list below. However, a first-time user might not realize their lottery was created unless they scroll down to see it. A possible enhancement is to automatically expand the Active list or highlight the new lottery card after deployment, and/or display a success alert like “Lottery deployed! It is now listed in Active Lotteries.” The roadmap mentioned a “post-deploy success view” as a quality goal[73], which is something that could be made more explicit.

Accessibility & A11y: Not explicitly mentioned, but since standard MUI components are used, basic accessibility is likely decent (MUI components come with proper ARIA roles and keyboard support). The Roadmap M3 includes “A11y basics”[74], so it’s on the radar. Moving forward, they should ensure form labels are correctly tied to inputs (MUI’s TextField handles this), and that dynamic content (like toasts) is announced to screen readers (could use aria-live regions).

UX Recommendations:

- Complete the UI polish tasks: Finalize the MUI theme (colors, font sizes) to give the app a more cohesive and branded appearance. This includes replacing any remaining Tailwind or ad-hoc styles with theme-based styling. The known issues file indicates some Tailwind classes might still exist in fallback[17]; those should be removed once the MUI theme is in place.

- Improve post-deployment feedback: Provide clearer confirmation when a lottery is deployed. For example, display a modal or alert with the new lottery’s address and a prompt like “Your lottery has been created!” Possibly include a one-click Copy Address button so the creator can easily copy their lottery’s ID (if they want to share it). This addresses the missing “post-deploy success screen” noted in the plans[73] and makes the creation flow more satisfying.

- Guide new users: If feasible, add a one-time help tooltip or info banner on the Create page explaining the steps: (1) Build prepares the code, (2) Deploy launches it on Qortal. This could prevent confusion about the two-step process. Similarly, an explanation that the app must be run in Qortal could be shown by detecting !window.qortalRequest and rendering a fullscreen message instead of just failing.

- Accessibility audit: Before release, do a quick accessibility review: ensure all interactive elements (buttons, inputs) are reachable via keyboard (they should be, via MUI) and that images or icons (if any) have alt text or aria labels. For example, the Enter button tooltips are great for sighted users; consider also updating the button’s aria-label to include the disable reason for screen reader users.

By continuing to refine these UX aspects, Q-Lottery will not only function correctly but also feel intuitive and polished, which is key to user adoption.

## 4. Bugs or Incorrect Behaviors

During the audit, a few potential bugs or logic gaps were identified. The following table summarizes these issues, their impact, and recommendations for fixes:

| Issue | Impact | Recommendation |
| --- | --- | --- |
| Form validation not enforced – The Create Lottery form does not enforce the documented minimum/maximum values for duration and entry fee. The README specifies 10 ≤ minutes ≤ 43200 and 0.01 ≤ QORT ≤ 1000[75][76], but the input fields currently allow 1 minute or 0 QORT[77]. | Users could create very short lotteries (under 10 minutes) or with 0 entry fee, which may be unintended or unsupported by the AT logic. Extremely large values could also be accepted without warning. | Implement input validation in the form: set the <TextField> inputProps={{ min: 10, max: 43200 }} for minutes and min: 0.01, max: 1000 for QORT. Also, add a front-end check that shows an error alert if values are out of range, preventing submission. This will enforce the intended constraints and guide the user (e.g., “Duration must be at least 10 minutes”). |
| Missing code bytes not clearly handled – If the lottery code bytes are not provided, the app currently tries to build and likely fails deep in the API call. The design called for a visible banner and disabled Create/Deploy buttons when code is missing[78], but in code the readLotteryCodeBytesBase64() just marks the source as "missing" and returns a placeholder[79] without preventing the build attempt. | When running the app without configuring real code bytes, the “Build” step will throw an error (e.g., base64 decode failure or a 500 from /at/create). The user sees a generic error like “Invalid /at/create response” rather than a friendly warning. This could be confusing, and it’s not obvious that the fix is to supply the code bytes. | Detect this scenario earlier and inform the user. For example, when readLotteryCodeBytesBase64().source === 'missing', display a prominent warning banner at the top of the Create form saying “Lottery code not configured – please supply the code bytes before you can deploy.” and disable the Build/Deploy buttons. This aligns with the intended behavior in documentation and prevents users from hitting an obscure error. |
| Parallel requests for history hydration – The listHistoricalLotteries() adapter method triggers parallel fetches for each lottery’s details without limit[25]. While not a user-facing “bug”, it’s a performance risk that could overwhelm the node or cause slow UI updates if many lotteries exist. | If the number of historical lotteries is large, the app could send hundreds of requests in a burst. This might lead to timeouts or rate limiting by the Qortal node, resulting in some lotteries not showing complete info (or the failed flag not updating). It could also freeze the UI temporarily. | Introduce a concurrency limit or pagination (as mentioned in the performance section). This is more of an enhancement than a classic bug fix. In the short term, using the runWithConcurrency util for the detail fetches would ensure only e.g. 4 or 5 history lotteries are hydrated at once, which the UI can handle. In the long term, implement paging UI for history with, say, 50 lotteries at a time. |
| “Missing” enriched fields not indicated – In ActiveList, if some data (entries count, pot, etc.) fails to load, the code marks those fields as missing[80] but currently just leaves them blank without explanation. There is no icon or note to the user that data is partial. | Users might see a lottery card with blank entries or pot and not know if it’s because there were zero entries or because data is still loading or failed to load. This could cause confusion or distrust in the data accuracy. | Provide a visual indicator for partial data. For example, if missing.length > 0 for a card, display a small info icon “ℹ” on the card. If the user hovers or clicks it, show a tooltip: “Some data unavailable (e.g. entries count).” This honestly communicates that the app tried but couldn’t get certain info. Alternatively, a simpler approach: if a field is missing, insert “–” or “N/A” so it’s distinguishable from 0. Logging a warning in console for devs when enrichment fails (in the catch) would also help debugging. |
| Use of experimental React 19 – The package.json uses React 19 (alpha)[81], which is unusual since the current stable is 18. This isn’t a bug per se, but could lead to unexpected behavior if the library is not stable. | Potential compatibility issues with other libraries (like React Router or MUI) if they haven’t been tested on React 19. Also, any breaking changes in React 19 could affect the app’s lifecycle handling. | Monitor this dependency. If React 19 is not officially released/stable, consider downgrading to React 18 for now, or thoroughly test the app’s behavior (especially Suspense/lazy loading and StrictMode features) on React 19. Ensure MUI v7 is compatible. If everything works, it’s fine to stay on the latest, but be prepared for minor adjustments when React 19 final comes out. |

Most of these are minor issues or edge cases; the app is generally robust. Addressing the above will enhance reliability and user trust. Particularly, enforcing input limits and handling the missing-code scenario will prevent users from doing things that the system doesn’t expect and thereby avoid runtime errors.

## 5. Build System & Dependency Configuration

Build & Tooling: Q-Lottery uses a modern frontend tooling stack. Vite is configured for development and bundling, using the React plugin for fast refresh[82]. The build outputs are likely static files that can be served in the Qortal UI or any web server. The NPM scripts include useful targets for linting, formatting, testing, and type-checking[83][84]. This indicates a healthy development workflow where code quality is checked automatically. The inclusion of a preview script (Vite’s preview server) and a custom initialize script suggests ease of setup for new developers (perhaps the initialize script sets up environment files or similar).

TypeScript Configuration: Although we didn’t see the full tsconfig.json, the codebase uses TypeScript’s features (interfaces, types, global.d.ts for global types like qortalRequest). The project likely has separate tsconfig for the app and possibly for tests or node (as hinted by the ESLint config and template). The use of Vitest with a vitest.config.ts[85][86] means testing respects the same module resolution and can use path aliases if any. The TS version is ~5.7, very up-to-date[87], ensuring compatibility with latest language features.

Environment Variables: Vite’s env system is used for configurable endpoints. The app defines VITE_AT_CREATE_URL, VITE_LOTTERY_CODE_BYTES_BASE64, and VITE_QORTAL_NODE_URL with an example provided[88]. This is a good practice for flexibility: - VITE_AT_CREATE_URL allows pointing to a custom AT creation API if needed (defaults to /at/create on the node)[89]. - VITE_QORTAL_NODE_URL allows running the app against a remote Qortal node by prefixing all API calls with that URL[90]. In the current code, the adapter doesn’t automatically use this env, but it can be passed as an option. It might be beneficial to automatically use import.meta.env.VITE_QORTAL_NODE_URL in QortalNodeLotteryAdapter when constructing it, to save having to pass it manually. A small tweak could be: new QortalNodeLotteryAdapter({ baseUrl: import.meta.env.VITE_QORTAL_NODE_URL || '' }) so that if the env is set, all fetches go to that base. Nonetheless, the documentation of this feature is clear[90], and the fallback to relative URLs is appropriate for Qortal Hub (which proxies to localhost).

Dependencies: The choice of libraries is appropriate for the app’s needs: - React & React-DOM 19 – as noted, very modern. React 19 brings improvements but ensure all other libs support it. - Material-UI v7 – offers robust UI components. - Jotai – a lightweight state management library. It’s included[91] but interestingly, we did not see obvious usage in the code excerpts. Possibly it’s used for some global state (maybe for managing toast state or sharing data between components without prop drilling). If it’s not being heavily used, it’s still a fine addition (small footprint and can simplify state). - qapp-core – likely a Qortal-specific helper library. This is a smart inclusion if it provides common utilities for Qortal apps (though we didn’t explicitly see its usage, it might handle things like connecting to the Hub or common request patterns). - i18next – for translations, which is forward-looking as mentioned. - react-router-dom v7 – presumably for navigation. If the app will expand beyond a single page (maybe to a dedicated page for lottery details), React Router will be useful. Currently, it seems the app is mostly a single view with conditional rendering, but having Router available is good for scalability.

All dependencies are reasonably up-to-date, reducing risk of known vulnerabilities or deprecated packages.

Build Modernity & Stability: The build system (Vite) is very modern and generally stable. One thing to watch is that Vite and Vitest versions are on the high side (Vite 6.x, Vitest 1.6) which is fine if they are stable releases. Vite 6 implies usage of latest rollup and perhaps some new config format – ensure that the deployment environment supports the output (e.g., older browsers if needed – but since Qortal is an Electron-based environment, modern JS is likely fine). The current config uses ES modules and targets ES2020 in ESLint[92], which should be fine.

The project also includes Prettier 3 and ESLint 9, which are cutting-edge. These should make development pleasant (auto-format on save, etc.) and the risk is minimal aside from any minor config changes needed when these tools update. The .prettierrc exists (found in search results) to enforce code style.

Dev Experience: A few commendable points: - A .env.example is provided[88] to help new developers set up quickly. - Scripts for formatting/linting means the code style remains consistent across contributions. - The presence of a CHANGELOG or similar (we saw CHANGELOG.md in search) implies they track changes, which is great for stability and clarity between versions.

Recommendation for Build/Config:

- Leverage baseUrl env automatically: As mentioned, default the adapter to use VITE_QORTAL_NODE_URL if present, instead of requiring manual wiring. This is a one-line change that can prevent subtle issues where someone sets the env but forgets to pass the option. Since the env is global, using it directly in the adapter is reasonable.

- Monitor library versions: Keep an eye on the stability of React 19 and MUI 7 as they evolve. If any regressions or incompatibilities arise (for example, if React 19 changes some behavior around Suspense which your lazy loading relies on), be ready to update the code or stick to React 18 until 19 is officially released. The same goes for qapp-core if Qortal releases new SDK versions; ensure compatibility.

- Add a build step for environment checks: It could be helpful to have a pre-build or app initialization check that warns if required env vars are missing (specifically the lottery code bytes). For instance, the app could log a warning at startup if LOTTERY_CODE_BYTES_BASE64 is still the placeholder. This could prevent accidentally deploying the app without proper configuration. This might be as simple as comparing the hardcoded SHA-256 of the placeholder vs provided bytes, and printing to console or showing the aforementioned banner.

- Security considerations: Make sure any dependency that interacts with external input (none obvious here) is kept updated. Also, confirm that the app’s usage of window.qortalRequest is safe – it’s presumably an API that doesn’t expose any XSS risk since it’s internal, but always good to confirm that user-provided data (like lottery description or name) is handled safely. Using React and innerText means XSS is largely mitigated by design.

In summary, the build and config of Q-Lottery are state-of-the-art, and just require routine care and feeding (dependency updates, minor tweaks for convenience). There are no glaring issues here – the app should build and run reliably given the configuration in place.

## 6. Test Coverage & Reliability

Existing Tests: The project has made significant efforts to include automated tests, which is excellent for a relatively new codebase. A Vitest configuration is present[93], and the directory structure and docs show a number of tests in place: - Unit tests are written for critical pieces of logic. For example, in src/lib/lottery/__tests__ there are tests for data encoding (dataBytes.test.ts), for parsing the create AT API (createApi.test.ts), and for the deploy wrapper (deploy.test.ts)[94]. These ensure the core algorithms (like building the correct byte sequences or handling the dual JSON/text responses) work as expected. - The services layer has tests as well, such as qortalNodeAdapter.test.ts and a fixture test for it, and tests for the enrichment logic (there’s a lottery_codebytes_from_history.test.ts suggesting they test handling older code hashes). The presence of enter.test.ts covering the canEnterLottery and enterLottery functions is especially important, as it verifies that the logic preventing double entries works and that sending QORT calls the right payload[95][96].

- Integration tests: The roadmap mentioned plans for integration tests (mocked end-to-end scenarios for Create→Deploy and Discover flows)[97]. It’s not fully clear if those were completed (we don’t see files named discover.spec.ts in search, possibly they exist under a different naming or are still in progress). However, some tests like qortalNodeAdapter.fixture.test.ts suggest a simulated environment for the Qortal node responses, which is a form of integration test for the data layer. The test config is set to include *.test.tsx and an integration folder pattern[98], indicating readiness for React component tests too.

Coverage: Vitest’s coverage is enabled with V8 provider[86], meaning the project can generate coverage reports. While we don’t have the actual coverage numbers, the fact that it’s enabled implies a desire to keep track of it. Critical logic seems to be covered by tests, but some gaps are likely: - The UI components (React components) themselves might not have direct tests yet. For instance, there’s no explicit evidence of tests rendering <DeployLottery> or <ActiveList> to simulate user interaction. Testing those would require either unit tests with React Testing Library or end-to-end tests with something like Playwright. Given time constraints of MVP, it’s understandable if these weren’t done yet. - Edge cases like network failures or unusual user input might not all be covered. The TODOs mention adding tests for enrichment edge cases (like no payout scenario, missing dataBytes)[99], which suggests some are still to-do.

Overall, though, having any automated tests at MVP stage is a big positive. The tests that exist target the complex logic that could “break silently” – for example, making sure the fallback parsing of /at/create works whether the node returns plain text or JSON[100][101]. That kind of detail is easy to get wrong without tests, so it's great to see.

Test Reliability: Running on Vitest (which is fast and runs in Node by default for logic tests) should be reliable. The tests mostly avoid external calls by stubbing out data (e.g., providing fake listIncomingPayments functions in canEnterLottery tests[102][103]). This isolation means tests don’t depend on an actual Qortal node, which is good for reliability and speed. One can run npm test and have the suite complete quickly.

Recommendations to Improve Testing:

- Increase UI coverage: Add tests for the React components that simulate user behavior. For example, using React Testing Library to mount <DeployLottery> and simulate entering values, clicking Build, and checking that onBuild sets the expected state (perhaps by mocking the createAtCompat). Similarly, test that <ActiveList> correctly disables the Enter button when userAddr is absent, etc. These tests can catch if, say, a refactor breaks the wiring between state and UI. Given that the logic is already well-tested, these can be high-level smoke tests focusing on whether components render the right thing based on given props/state.

- Integration tests (end-to-end): Once the app is running in Qortal Hub, consider writing a few end-to-end tests using a framework like Playwright or Puppeteer that interacts with the app in a headless browser. For example, an e2e test could spin up a mock Qortal API server, launch the app pointing to it (using VITE_QORTAL_NODE_URL to point to the mock), and then simulate creating a lottery and entering it. This would verify the whole flow works in the browser environment. Such tests are more complex but valuable before a big release.

- Maintain test data and fixtures: The team has a __tests__/helpers.ts and uses some fixtures for the adapter tests. As the data models evolve (e.g., if new fields are added from the node), ensure those fixtures and tests are updated accordingly. A good practice is to mirror any example data from Qortal’s documentation or actual responses in the tests, so the tests remain realistic.

- Continuous Integration: If not already in place, integrating these tests into a CI pipeline would be wise. That way, any future changes that break existing functionality can be caught automatically. Given the emphasis on quality and the presence of tests, setting up something like GitHub Actions to run npm run test && npm run typecheck on each pull request would maintain the high quality bar.

In summary, the test coverage is good for core logic and the project shows a quality-oriented mindset. By extending coverage to the UI and end-to-end flows, the team can ensure new features or refactors won’t introduce regressions. The groundwork (Vitest config, testing libraries) is all there – it’s mostly a matter of writing more test cases as development proceeds.

## 7. Design & Roadmap Alignment

Q-Lottery’s implementation closely aligns with its stated mission and MVP goals. The three major user stories – Create a lottery, Discover lotteries, and Enter a lottery – have been delivered in the code:

- Create: The app provides a form to configure a new Lottery AT with duration and minimum entry, and deploy it to the Qortal blockchain[9]. This satisfies the first user job (“Users set parameters to create and deploy a Lottery AT”)[104]. The design choices (like auto-generating the name, description, tags based on inputs) follow the project conventions, e.g. naming the AT “Qortal Lottery – {hours}h” and tagging it as lottery with the min QORT[105], which helps discoverability. This aligns with the Core Conventions that type should be "LOTTERY" and include clear metadata[10].

- Discover: The application offers an Active list and Historical list of lotteries, fulfilling the second job (“browse Active lotteries and History with key facts”)[9]. Key facts like status, start/end time, number of entries, and winner (for historical) are displayed or at least placeholders are there to be filled. The empty state (“No active lotteries.” message) is handled[106], and refresh functionality is provided[107], meeting the acceptance criteria of having refresh and empty states[73]. The only part that seems partially implemented is the “details panel” for a selected lottery (the roadmap M1 listed it[73]). We saw a DetailsPanel.tsx planned and perhaps coded[108], but it’s not obviously integrated into the UI yet (the current UI shows all details on the card itself). Implementing a slide-out details panel post-MVP could enhance the discover experience, but the core requirement of listing lotteries is met.

- Enter: Users can join an active lottery by clicking Enter, which triggers the wallet to send the exact QORT amount[109]. The app enforces the rule of “exact amount, multiple payments don’t increase odds” by checking and preventing additional entries[95][110] and by communicating that rule in the UI (the lottery description literally says “Send exactly X QORT... Multiple payments don't increase odds.”). This fulfills the third job (“submit a valid entry to active lotteries”)[9]. The success acknowledgement is done via toast, which covers the acceptance item “success acknowledgement”[109]. The guardrails (like disabling the button if already entered or window closed) also implement the intended “strong guardrails” for this feature.

- Quality goals: The conceptual roadmap also mentioned basic tests, helpful errors, simple post-deploy success feedback as part of v1.0[9]. As discussed, the code has tests, and errors are surfaced in a user-friendly way (with room for a bit more polish). The post-deploy feedback could be improved, but the essential feedback (error/success messages) is present. The design philosophy of being cautious with state (preferring explicit flags from the AT rather than assuming, etc.) is evident in code (e.g., using hadFatalError and checking isFinished flags from the node rather than inferring)[111][112] – this matches the mitigation strategy “prefer explicit state; conservative fallbacks” for AT state inference[113].

Roadmap Alignment: The technical and conceptual roadmaps for v1.0 have been mostly executed: - Environment-first code bytes loading with fallback – done. The code supports env override and has fallback bytes with SHA-256 commented (the placeholder’s hash presumably documented for audit)[75]. - Enforce type: "LOTTERY" – done. The deploy function always sets type to the canonical "lottery"[105], and the adapter filters by this type via codehash. - Error handling for /at/create – done. The createAtCompat function parses text or JSON and throws clear errors[100], covering node variability. - Tests green – It appears the project invested in tests and likely they are passing, so we can assume this is met.

A few items might have been deferred (which is normal): - The Details panel for lotteries and pagination for history were planned but possibly left for a minor version (the presence of ROAD_TO_RELEASE_v1.1.md suggests these might be tackled in v1.1). For MVP, not having a details modal is acceptable since all info is already on the card or can be easily added there. - Internationalization pass – flagged as a non-goal for v1.0[114], and indeed only English is present now. This can be added later when there’s bandwidth or demand for multiple languages. - Accessibility audits – also planned post-1.0, as noted. Basic accessibility is likely fine, but a deeper audit can be done in a later phase (v1.1 or v2).

Given the focus on delivering a lean but reliable MVP, the project is on the right track. The alignment is strong: the app does what it set out to do, without significant feature creep.

Post-MVP Ideas: Looking beyond the MVP, here are some improvements and features that could be considered (many of which the team has already identified in their notes):

- “My Entries” / Profile view: A section where a user can see all lotteries they have entered (active and past) and perhaps their outcomes. This was mentioned as out-of-scope for 1.0[68] but would greatly enhance user engagement in future. It could simply filter the History list by lotteries that had the user’s address as an entrant, or require some indexing.

- Lottery Details & Analytics: Expand the details view for a lottery to show more analytics – e.g., a list of all entrants (addresses or names) for the curious, or a chart of entry timing if relevant. Also, showing “pot growth over time” or other stats could be interesting. Deep analytics were out-of-scope initially[68], but as data accumulates, it could be valuable.

- Announcements or Sharing: Implement the planned “announcement helper” to let a user copy a nicely formatted message about their new lottery (for posting in Qortal chat or elsewhere)[115]. For example, a button after deployment: “Share” which copies text like “I just created a Q-Lottery! It ends in 24h and costs 0.1 QORT to join. Come participate – AT address: XYZ...” This could drive usage and is relatively simple to add.

- Real-time updates: Currently, users must manually refresh to see new entries or status changes. Post-MVP, incorporating real-time updates would improve UX. For instance, using Qortal’s WebSocket (if available) or polling every few minutes to update the Active list (entries count, or moving a lottery from Active to History when it ends) would keep the data fresh without user intervention. This “full real-time updates” was explicitly deferred for MVP[68], but it’s a logical next step once the base is stable.

- Multiple language support: Since i18n is already built-in, adding a few key translations (or allowing community contributions for language files) could broaden the user base. Even if not a priority, it’s a low-hanging fruit later.

- UI enhancements: Minor things like a nicer landing page, instructions, or even a wizard for creation (to explain each step) could be considered. Also, if the app grows, implementing a navigation (using React Router to have separate routes like /create, /discover) might organize things, but at the moment the single-page approach is fine.

- Lottery variations: Depending on Qortal’s capabilities, future versions might allow different types of lotteries or parameters (presets library was mentioned[68] – perhaps templates like 24h lottery, weekly lottery, etc.). Or maybe allow the creator to decide whether multiple entries are allowed (currently it’s fixed as one-entry-per-address). These would involve changes in the AT code as well, so they are longer-term ideas.

In conclusion, the project is on track with its MVP roadmap and demonstrates good foresight in its design for future growth. By sticking to the core features and getting those right, Q-Lottery has a solid foundation. The recommendations above, combined with the team’s own TODOs, provide a path for iterative improvement: first polish what’s there (bugs, UI, tests), then add enhancements (new features, optimizations). With these steps, Q-Lottery can confidently progress from a successful MVP to a feature-rich, user-friendly application.

[1] [2] [108] FILE_TREE_PLAN_v1.md

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/docs/FILE_TREE_PLAN_v1.md

[3] [4] [5] [6] [92] eslint.config.js

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/eslint.config.js

[7] [8] [100] [101] apiBridge.ts

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/src/lib/lottery/apiBridge.ts

[9] [10] [68] [73] [74] [97] [104] [109] [113] CONCEPTUAL_ROADMAP_v1.md

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/docs/CONCEPTUAL_ROADMAP_v1.md

[11] [12] [21] [22] [23] [24] [34] [35] [36] [37] [38] [39] [40] [58] [59] [60] [62] [64] [65] [80] [106] [107] ActiveList.tsx

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/src/features/discover/ActiveList.tsx

[13] [14] [31] [32] [33] [43] [44] [45] [61] [66] [114] ROAD_TO_RELEASE_v1.md

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/docs/ROAD_TO_RELEASE_v1.md

[15] [67] [70] [75] [76] [78] [90] README.md

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/README.md

[16] [82] vite.config.ts

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/vite.config.ts

[17] KNOWN_ISSUES.md

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/docs/KNOWN_ISSUES.md

[18] [19] [46] [47] [48] [49] [50] [51] [52] [53] [54] [55] [56] [57] [71] [72] [77] [105] DeployLottery.tsx

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/src/features/lottery/DeployLottery.tsx

[20] [25] [41] [42] [111] [112] qortalNodeAdapter.ts

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/src/services/chain/qortalNodeAdapter.ts

[26] [27] [29] [30] HistoryList.tsx

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/src/features/discover/HistoryList.tsx

[28] [99] [115] TODO_NEXT.md

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/docs/TODO_NEXT.md

[63] TODO.md

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/docs/TODO.md

[69] index.ts

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/src/lib/qortal/index.ts

[79] codeSource.ts

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/src/lib/lottery/codeSource.ts

[81] [83] [84] [87] [91] package.json

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/package.json

[85] [86] [93] [98] vitest.config.ts

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/vitest.config.ts

[88] [89] .env.example

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/docs/.env.example

[94] TESTS.md

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/docs/TESTS.md

[95] [96] [102] [103] [110] enter.test.ts

https://github.com/QuickMythril/q-lottery/blob/011ba6e468ac10c54b4544082161947a9b650535/src/services/lottery/__tests__/enter.test.ts

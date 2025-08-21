# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default tseslint.config({
  extends: [
    // Remove ...tseslint.configs.recommended and replace with this
    ...tseslint.configs.recommendedTypeChecked,
    // Alternatively, use this for stricter rules
    ...tseslint.configs.strictTypeChecked,
    // Optionally, add this for stylistic rules
    ...tseslint.configs.stylisticTypeChecked,
  ],
  languageOptions: {
    // other options...
    parserOptions: {
      project: ['./tsconfig.node.json', './tsconfig.app.json'],
      tsconfigRootDir: import.meta.dirname,
    },
  },
});
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x';
import reactDom from 'eslint-plugin-react-dom';

export default tseslint.config({
  plugins: {
    // Add the react-x and react-dom plugins
    'react-x': reactX,
    'react-dom': reactDom,
  },
  rules: {
    // other rules...
    // Enable its recommended typescript rules
    ...reactX.configs['recommended-typescript'].rules,
    ...reactDom.configs.recommended.rules,
  },
});
```

## Internationalization of the app (I18N)

This template supports internationalization (i18n) using [i18next](https://www.i18next.com/), allowing seamless translation of UI text into multiple languages.
The setup includes modularized translation files (namespaces), language detection, context and runtime language switching.

Files with translation are in `src/i18n/locales/<locale>` folder.

`core` namespace is already present and active.

## Q-Lottery MVP Notes

1. Replace `LOTTERY_CODE_BYTES_BASE64` in `src/lib/lottery/code.ts` with your precompiled Lottery AT bytes (Base64). Keep its SHA-256 in the README for audit.
2. Configure AT creation endpoint via `VITE_AT_CREATE_URL` (defaults to `/at/create`).
3. Open inside Qortal so `window.qortalRequest` is available for `DEPLOY_AT`.
4. Form validates: 10 ≤ minutes ≤ 43200, 0.01 ≤ min QORT ≤ 1000.

### DEPLOY_AT fields (recommended defaults)

- **name** (≤200): default `Q-Lottery <duration>`.
- **description** (≤2000): short explanation of min entry & window.
- **tags** (≤200): `q-lottery, lottery, at` (comma-separated).
- **creationBytes**: from `/at/create` (text/plain or JSON).
- **amount**: QORT to fund the AT on creation (commonly `0.2`).
- **assetId**: `0` for QORT.
- **type** (≤200): canonical `lottery` (used for search/grouping).

API:

- **POST /at/create** → returns **text/plain** by default (creation bytes), app also accepts JSON `{ creationBytes: string }`.
  \n\n> Note: The app now prefers `VITE_LOTTERY_CODE_BYTES_BASE64`. If absent, a banner warns and Create/Deploy are disabled.\n

## Configuring Qortal Node URL

The app fetches lottery and transaction data from a Qortal node. By default it targets `http://localhost:12391`.

You can override this via an environment variable when running dev or build:

- `VITE_QORTAL_NODE_URL` (e.g. `VITE_QORTAL_NODE_URL=http://localhost:12391 npm run dev`)

At runtime, you can also define `window.QORTAL_NODE_URL` to point to a different node.

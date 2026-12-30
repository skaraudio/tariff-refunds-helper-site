import nextVitals from 'eslint-config-next/core-web-vitals';

const eslintConfig = [
   ...nextVitals,
   // Vendored, dependency-free prompt-improver tool — not repo source, and it makes paid Gemini calls.
   {ignores: ['test/0-ai/**']}
];

export default eslintConfig;

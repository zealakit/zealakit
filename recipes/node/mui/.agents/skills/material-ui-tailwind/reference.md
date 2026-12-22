# Material UI + Tailwind CSS: reference

## Layer order (v4)

```css
@layer theme, base, mui, components, utilities;
@import "tailwindcss";
```

Pages Router + GlobalStyles (first child of `AppCacheProvider`):

```jsx
<GlobalStyles styles="@layer theme, base, mui, components, utilities;" />
```

## VS Code `settings.json` (IntelliSense for `slotProps`)

```json
{
  "tailwindCSS.experimental.classRegex": [
    ["className\\s*:\\s*['\"]([^'\"]*)['\"]"]
  ]
}
```

From [Tailwind CSS v4 integration—Tailwind CSS IntelliSense for VS Code](https://mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4.md#tailwind-css-intellisense-for-vs-code).

## Tailwind v4 CSS-first configuration

```css
@import "tailwindcss";

@theme {
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-full: 9999px;
}
```

Use CSS-first `@theme`, `@custom-variant`, and `@layer` rules instead of legacy `tailwind.config.js` or `@tailwind base/components/utilities` directives. See [Interoperability—Tailwind CSS](https://mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4.md).

## Related skills

- material-ui-nextjs: `AppRouterCacheProvider`, `enableCssLayer`, Pages `emotionCache`
- material-ui-theming: `cssVariables: true` for `--mui-*` token bridging

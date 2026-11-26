import assert from "node:assert/strict";
import {
  defaultSiteSettings,
  normalizeSiteSettingsFromRows,
  siteThemeCssVariables,
} from "../src/services/siteSettings.js";
import {
  generateAccessiblePalette,
  generateContrastingColor,
} from "../src/utils/colorContrast.js";

const luminance = (hex) => {
  const channels = hex.slice(1).match(/.{2}/g)
    .map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return channels.reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
};

const contrastRatio = (foreground, background) => {
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  const [light, dark] = [foregroundLuminance, backgroundLuminance].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

const testBackgrounds = ["#f2e8d8", "#101010", "#777777", "#aa3377", "#18a69b"];
const brandPairs = [
  ["--site-on-primary", "--site-brand-primary"],
  ["--site-on-primary-light", "--site-brand-primary-light"],
  ["--site-on-secondary", "--site-brand-secondary"],
  ["--site-on-accent", "--site-brand-accent"],
];
const brandTextVariables = [
  "--site-brand-primary-text",
  "--site-brand-primary-light-text",
  "--site-brand-secondary-text",
  "--site-brand-accent-text",
];

for (const background of testBackgrounds) {
  const variables = siteThemeCssVariables({
    ...defaultSiteSettings.theme,
    dark: background,
    primary: "#123456",
    primaryLight: "#abcdef",
    secondary: "#123abc",
    accent: "#ffffff",
  });

  for (const textVariable of ["--site-text", "--site-text-muted", ...brandTextVariables]) {
    for (const surfaceVariable of ["--site-background", "--site-surface"]) {
      assert.ok(
        contrastRatio(variables[textVariable], variables[surfaceVariable]) >= 4.5,
        `${textVariable} must contrast with ${surfaceVariable} for ${background}`,
      );
    }
  }

  for (const [textVariable, colorVariable] of brandPairs) {
    assert.ok(
      contrastRatio(variables[textVariable], variables[colorVariable]) >= 4.5,
      `${textVariable} must contrast with ${colorVariable} for ${background}`,
    );
  }
}

const normalizedSettings = normalizeSiteSettingsFromRows({
  global: { theme_primary: "not-a-hex", theme_dark: "#12x" },
});
assert.equal(normalizedSettings.theme.primary, defaultSiteSettings.theme.primary);
assert.equal(normalizedSettings.theme.dark, defaultSiteSettings.theme.dark);
assert.equal(
  normalizeSiteSettingsFromRows({ global: { theme_dark: "#abc" } }).theme.dark,
  "#aabbcc",
);

const darkPalette = generateAccessiblePalette("#101827", "#b37dff");
const lightPalette = generateAccessiblePalette("#f5eee4", "#9d4edd");
for (const palette of [darkPalette, lightPalette]) {
  assert.ok(contrastRatio(palette.foreground, palette.background) >= 4.5);
  assert.ok(contrastRatio(palette.accent, palette.background) >= 4.5);
  assert.ok(contrastRatio(palette.accentForeground, palette.accent) >= 4.5);
}
const uiAccent = generateContrastingColor("#777777", "#888888", 3);
assert.ok(contrastRatio(uiAccent, "#777777") >= 3);

console.log("Example dark palette:", darkPalette);
console.log("Example light palette:", lightPalette);
console.log("Example 3:1 UI accent:", uiAccent);
console.log("Site theme contrast checks passed.");
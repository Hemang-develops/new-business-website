const HEX_COLOR_PATTERN = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;
const DARK_NEUTRAL = "#342a25";
const LIGHT_NEUTRAL = "#fffaf3";

export const normalizeHexColor = (value) => {
  if (typeof value !== "string" || !HEX_COLOR_PATTERN.test(value.trim())) {
    throw new TypeError(`Invalid hex color: ${value}`);
  }

  const hex = value.trim().toLowerCase();
  return hex.length === 4
    ? `#${[...hex.slice(1)].map((channel) => `${channel}${channel}`).join("")}`
    : hex;
};

const hexToRgb = (value) => {
  const hex = normalizeHexColor(value).slice(1);
  return [0, 2, 4].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
};

const rgbToHsl = ([red, green, blue]) => {
  const [r, g, b] = [red, green, blue].map((channel) => channel / 255);
  const maximum = Math.max(r, g, b);
  const minimum = Math.min(r, g, b);
  const delta = maximum - minimum;
  const lightness = (maximum + minimum) / 2;

  if (delta === 0) return [0, 0, lightness * 100];

  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue;
  if (maximum === r) hue = ((g - b) / delta) % 6;
  else if (maximum === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;

  return [((hue * 60) + 360) % 360, saturation * 100, lightness * 100];
};

const hslToHex = (hue, saturation, lightness) => {
  const normalizedSaturation = saturation / 100;
  const normalizedLightness = lightness / 100;
  const chroma = (1 - Math.abs(2 * normalizedLightness - 1)) * normalizedSaturation;
  const hueSection = hue / 60;
  const secondary = chroma * (1 - Math.abs((hueSection % 2) - 1));
  const offset = normalizedLightness - chroma / 2;
  const rgb = hueSection < 1 ? [chroma, secondary, 0]
    : hueSection < 2 ? [secondary, chroma, 0]
      : hueSection < 3 ? [0, chroma, secondary]
        : hueSection < 4 ? [0, secondary, chroma]
          : hueSection < 5 ? [secondary, 0, chroma]
            : [chroma, 0, secondary];

  return `#${rgb.map((channel) => Math.round((channel + offset) * 255).toString(16).padStart(2, "0")).join("")}`;
};

/** Calculates WCAG relative luminance for an sRGB hex color. */
export const relativeLuminance = (value) => hexToRgb(value)
  .map((channel) => channel / 255)
  .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);

/** Returns the WCAG contrast ratio between two sRGB hex colors. */
export const contrastRatio = (firstColor, secondColor) => {
  const firstLuminance = relativeLuminance(firstColor);
  const secondLuminance = relativeLuminance(secondColor);
  const [lighter, darker] = [firstLuminance, secondLuminance].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
};

const preferredNeutral = (background) => (
  contrastRatio(DARK_NEUTRAL, background) >= contrastRatio(LIGHT_NEUTRAL, background)
    ? DARK_NEUTRAL
    : LIGHT_NEUTRAL
);

/** Adjusts HSL lightness toward the nearest passing shade while preserving hue and saturation. */
export const generateContrastingColorForBackgrounds = (
  backgrounds,
  preferredColor,
  minimumRatio = 4.5,
) => {
  const normalizedBackgrounds = backgrounds.map(normalizeHexColor);
  const normalizedPreferred = normalizeHexColor(preferredColor);
  if (minimumRatio < 1 || minimumRatio > 21) {
    throw new RangeError("Contrast ratio must be between 1 and 21.");
  }

  const passes = (candidate) => normalizedBackgrounds.every(
    (background) => contrastRatio(candidate, background) >= minimumRatio,
  );
  if (passes(normalizedPreferred)) return normalizedPreferred;

  const [hue, saturation, currentLightness] = rgbToHsl(hexToRgb(normalizedPreferred));
  const searchLightness = (direction) => {
    let passingLightness = direction === "darker" ? 0 : 100;
    let failingLightness = currentLightness;
    if (!passes(hslToHex(hue, saturation, passingLightness))) return null;

    for (let iteration = 0; iteration < 28; iteration += 1) {
      const midpoint = (passingLightness + failingLightness) / 2;
      if (passes(hslToHex(hue, saturation, midpoint))) {
        passingLightness = midpoint;
      } else {
        failingLightness = midpoint;
      }
    }
    return hslToHex(hue, saturation, passingLightness);
  };

  const darkerColor = searchLightness("darker");
  const lighterColor = searchLightness("lighter");
  if (!darkerColor && !lighterColor) {
    throw new RangeError("No color can meet the requested contrast against all backgrounds.");
  }
  if (!darkerColor) return lighterColor;
  if (!lighterColor) return darkerColor;

  const darkerDistance = Math.abs(rgbToHsl(hexToRgb(darkerColor))[2] - currentLightness);
  const lighterDistance = Math.abs(rgbToHsl(hexToRgb(lighterColor))[2] - currentLightness);
  return darkerDistance <= lighterDistance ? darkerColor : lighterColor;
};

/** Generates a hue-preserving foreground that meets the requested WCAG contrast ratio. */
export const generateContrastingColor = (background, preferredColor, minimumRatio = 4.5) => (
  generateContrastingColorForBackgrounds([background], preferredColor, minimumRatio)
);

/** Generates a background, readable foreground, accessible accent, and accent foreground. */
export const generateAccessiblePalette = (backgroundHex, accentHex) => {
  const background = normalizeHexColor(backgroundHex);
  const accentSeed = normalizeHexColor(accentHex);
  const foreground = generateContrastingColor(background, preferredNeutral(background));
  const accent = generateContrastingColor(background, accentSeed);
  const accentForeground = generateContrastingColor(accent, preferredNeutral(accent));

  return { background, foreground, accent, accentForeground };
};
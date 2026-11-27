import { test, expect } from '@playwright/test';
import { siteThemeCssVariables } from '../../src/services/siteSettings.js';
import { contrastRatio } from '../../src/utils/colorContrast.js';

test('keyboard users can skip to the page content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');

  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});
test('page title describes the current route', async ({ page }) => {
  await page.goto('/sign-in');
  await expect(page).toHaveTitle('Sign in | Nehal Patel');
  await expect(page.locator('main')).toHaveCount(1);
});

test('generated theme text colors meet WCAG AA contrast', () => {
  const textColors = [
    '--site-text',
    '--site-text-muted',
    '--site-brand-primary-text',
    '--site-brand-primary-light-text',
    '--site-brand-secondary-text',
    '--site-brand-accent-text',
  ];
  const themeSeeds = Array.from({ length: 128 }, (_, index) => (
    ((index * 2654435761) >>> 0).toString(16).padStart(8, '0').slice(-6)
  ));

  for (let index = 0; index < themeSeeds.length; index += 1) {
    const color = (offset) => `#${themeSeeds[(index + offset) % themeSeeds.length]}`;
    const theme = siteThemeCssVariables({
      dark: color(0),
      primary: color(1),
      primaryLight: color(2),
      secondary: color(3),
      accent: color(4),
    });

    for (const foreground of textColors) {
      for (const background of ['--site-background', '--site-surface']) {
        expect(contrastRatio(theme[foreground], theme[background])).toBeGreaterThanOrEqual(4.5);
      }
    }

    for (const [foreground, background] of [
      ['--site-on-primary', '--site-brand-primary'],
      ['--site-on-primary-light', '--site-brand-primary-light'],
      ['--site-on-secondary', '--site-brand-secondary'],
      ['--site-on-accent', '--site-brand-accent'],
    ]) {
      expect(contrastRatio(theme[foreground], theme[background])).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('public and unauthenticated routes reflow at narrow and standard widths', async ({ page }) => {
  const routes = [
    '/',
    '/offerings/coaching',
    '/buy/become-a-new-you',
    '/sign-in',
    '/sign-up',
    '/admin',
    '/unsubscribe',
    '/thank-you',
    '/privacy-policy',
    '/terms-of-service',
    '/cookie-policy',
    '/courses/access/audit-token',
    '/route-audit-not-found',
  ];

  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await page.locator('main').first().waitFor({ state: 'visible' });
      const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(
        dimensions.scrollWidth,
        `${route} overflows horizontally at ${width}px`,
      ).toBeLessThanOrEqual(dimensions.clientWidth + 1);
    }
  }
});

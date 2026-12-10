import { expect, test } from '@playwright/test';

test.describe('HTML inicial sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('serve o título, o texto e o pôster dimensionado', async ({ page }) => {
    await page.goto('/?direto');
    await expect(page.getByRole('heading', { level: 1, name: 'Lua Arcana' })).toBeVisible();
    await expect(page.getByText('Acenda uma intenção.')).toBeVisible();
    const poster = page.locator('#hero img');
    await expect(poster).toHaveAttribute('width', '1600');
    await expect(poster).toHaveAttribute('height', '900');
    await expect(poster).toHaveAttribute('fetchpriority', 'high');
    await expect
      .poll(() => poster.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
    console.log(
      'h1=Lua Arcana; texto=Acenda uma intenção.; width=1600; height=900; fetchpriority=high; JavaScript desativado',
    );
  });

  test('preserva a visualização em moldura', async ({ page }) => {
    await page.goto('/mobile-preview.html');
    await expect(page.frameLocator('iframe').getByRole('heading', { level: 1 })).toHaveText(
      'Lua Arcana',
    );
  });
});

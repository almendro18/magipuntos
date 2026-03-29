const { test, expect } = require('@playwright/test');

test.describe('MagiPuntos - Pantalla de selección', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('muestra el título MagiPuntos', async ({ page }) => {
    await expect(page.locator('.logo-header')).toContainText('MagiPuntos');
  });

  test('muestra las tres tarjetas de dificultad', async ({ page }) => {
    await expect(page.locator('.diff-card')).toHaveCount(3);
    await expect(page.locator('.diff-card[data-diff="facil"]')).toBeVisible();
    await expect(page.locator('.diff-card[data-diff="medio"]')).toBeVisible();
    await expect(page.locator('.diff-card[data-diff="dificil"]')).toBeVisible();
  });

  test('la pantalla de selección está activa al inicio', async ({ page }) => {
    await expect(page.locator('#screen-select')).toHaveClass(/active/);
    await expect(page.locator('#screen-game')).not.toHaveClass(/active/);
  });
});

test.describe('MagiPuntos - Inicio de juego', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('button.diff-card[data-diff="facil"]').click();
    await expect(page.locator('#screen-game')).toHaveClass(/active/);
  });

  test('clic en Fácil abre la pantalla de juego', async ({ page }) => {
    await expect(page.locator('#screen-game')).toHaveClass(/active/);
  });

  test('muestra el canvas de juego', async ({ page }) => {
    await expect(page.locator('#gameCanvas')).toBeVisible();
  });

  test('muestra el nombre del nivel en el header', async ({ page }) => {
    await expect(page.locator('#level-name')).toContainText('Fácil');
  });

  test('muestra 3 estrellas en el header', async ({ page }) => {
    await expect(page.locator('#stars-display .star')).toHaveCount(3);
  });

  test('barra de progreso inicia al 0%', async ({ page }) => {
    const fill = page.locator('#progress-fill');
    const width = await fill.evaluate(el => el.style.width);
    expect(width).toBe('0%');
    await expect(page.locator('#progress-text')).toContainText('0');
  });

  test('botón de pista es visible', async ({ page }) => {
    await expect(page.locator('#btn-hint')).toBeVisible();
  });

  test('botón de borrar es visible', async ({ page }) => {
    await expect(page.locator('#btn-erase')).toBeVisible();
  });
});

test.describe('MagiPuntos - Sidebar de dificultad', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('button.diff-card[data-diff="facil"]').click();
    await expect(page.locator('#screen-game')).toHaveClass(/active/);
  });

  test('el sidebar muestra los tres niveles', async ({ page }) => {
    await expect(page.locator('.sidebar-btn')).toHaveCount(3);
  });

  test('cambiar a Medio desde el sidebar', async ({ page }) => {
    await page.locator('.sidebar-btn[data-diff="medio"]').click();
    await expect(page.locator('#level-name')).toContainText('Medio');
  });

  test('cambiar a Difícil desde el sidebar', async ({ page }) => {
    await page.locator('.sidebar-btn[data-diff="dificil"]').click();
    await expect(page.locator('#level-name')).toContainText('Difícil');
  });
});

test.describe('MagiPuntos - Responsive', () => {
  test('funciona en móvil (375×667)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await expect(page.locator('.logo-header')).toBeVisible();
    await page.locator('button.diff-card[data-diff="facil"]').click();
    await expect(page.locator('#screen-game')).toHaveClass(/active/);
    await expect(page.locator('#gameCanvas')).toBeVisible();
  });

  test('funciona en tablet (768×1024)', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await page.locator('button.diff-card[data-diff="medio"]').click();
    await expect(page.locator('#screen-game')).toHaveClass(/active/);
    await expect(page.locator('#gameCanvas')).toBeVisible();
  });
});

test.describe('MagiPuntos - Menú de regreso', () => {
  test('botón Menú lleva a la pantalla de selección', async ({ page }) => {
    await page.goto('/');
    await page.locator('button.diff-card[data-diff="facil"]').click();
    await expect(page.locator('#screen-game')).toHaveClass(/active/);
    await page.evaluate(() => {
      document.getElementById('screen-celebration').classList.add('active');
      document.getElementById('screen-game').classList.remove('active');
    });
    await page.locator('#btn-menu').click();
    await expect(page.locator('#screen-select')).toHaveClass(/active/);
  });
});

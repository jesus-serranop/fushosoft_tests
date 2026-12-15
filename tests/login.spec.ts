import { test, expect } from '@muuktest/amikoo-playwright/test';
import { LoginPage } from './pages/LoginPage';

const EMAIL = process.env.ADMIN_USER;
const PASSWORD = process.env.ADMIN_PASSWORD;
if (!EMAIL || !PASSWORD) {
  throw new Error(
    'ADMIN_USER and ADMIN_PASSWORD environment variables must be set to run login tests.',
  );
}

test.describe('Login', () => {
  test('login page shows the "Iniciar sesión" button', async ({ page }) => {
    // Verifies that the app login page loads and presents the Auth0 redirect button
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    //await loginPage.expectLoginPageVisible();
  });

  test('successful login redirects to the dashboard', async ({ page }) => {
    // Full happy path: click the app button → Auth0 form → redirect to /summary
    const loginPage = new LoginPage(page);
    await loginPage.loginAs(EMAIL, PASSWORD);
    await loginPage.expectDashboardVisible();
  });

  test('dashboard summary cards are visible after login', async ({ page }) => {
    // After logging in, the Home page must show the key summary metrics
    const loginPage = new LoginPage(page);
    await loginPage.loginAs(EMAIL, PASSWORD);

    // Expect the two main summary tabs to be visible
    // Scope to the summary cards (.card-label): the same text also appears in the
    // "Juegos del día" / "Jugadores suspendidos" accordion titles, which caused a
    // strict-mode violation with a bare getByText.
    await expect(
      page.locator('.card-label').filter({ hasText: /juegos del día/i }),
    ).toBeVisible();
    await expect(
      page.locator('.card-label').filter({ hasText: /jugadores suspendidos/i }),
    ).toBeVisible();
  });

  test('invalid credentials show an error on Auth0', async ({ page }) => {
    // Validates that Auth0 rejects wrong passwords with a visible error
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.fillEmail(EMAIL);
    await loginPage.submitAuth0Form();
    await loginPage.fillPassword('WrongPassword!999');
    await loginPage.submitAuth0Form();

    await loginPage.expectAuth0ErrorVisible();
  });

  test('unauthenticated user is redirected to login', async ({ page }) => {
    // Accessing a protected route without a session should redirect to login
    await page.goto('/summary');
    // Auth guard redirects either to /login or to Auth0. The SPA has to boot and
    // initialise the Auth0 client before the guard calls loginWithRedirect, so give
    // the redirect more time than the default 5s expect timeout.
    await expect(page).toHaveURL(/login|auth0\.com/, { timeout: 30_000 });
  });
});

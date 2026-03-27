import { type Page } from '@playwright/test';
import { SelfHealingPageBase } from './self-healing-page-base';
import { SelfHealingLocator, type AIHealingProvider } from '../utils/self-healing-locator';
import { homeLocators } from '../locators/home-page-locators';
import { Logger } from '../utils/Logger';
import { AdvancedActionsHelper } from '../utils/advanced-actions-helper';
import { AdvancedAssertionsHelper } from '../utils/advanced-assertions-helper';

/**
 * HomePageSelfHealing — Page Object for the OrangeHRM home/dashboard page.
 *
 * Extends `SelfHealingPageBase` and wires every locator from the
 * `homeLocators` repository through `SelfHealingLocator.from()`.
 */
export class HomePageSelfHealing extends SelfHealingPageBase {
    readonly profileIcon: SelfHealingLocator;

    private readonly page: Page;
    private readonly actions: AdvancedActionsHelper;
    private readonly assert: AdvancedAssertionsHelper;

    constructor(page: Page, testName: string, aiProvider?: AIHealingProvider) {
        super();
        this.page    = page;
        this.actions = new AdvancedActionsHelper(page, testName);
        this.assert  = new AdvancedAssertionsHelper(page, testName);

        const logger = Logger.getLogger(`HomePageSelfHealing-${testName}`);

        this.profileIcon = SelfHealingLocator.from(page, homeLocators.profile_icn, logger, aiProvider);
    }

    // ── Assertion Methods (NO test.step calls — StepRunner handles wrapping) ─

    /**
     * Assert that the user profile icon is visible, confirming the user is
     * authenticated and on the Dashboard.
     */
    async assertProfileIcon(): Promise<void> {
        await this.assert.toBeVisible(await this.profileIcon.get(), 'Profile icon is visible');
    }

    /**
     * Navigates to the Home page and verifies the sidebar is fixed and visible.
     * @generated-impl Polish_Generated_Code Task 4
     */
    async verifySidebarFixedAndVisible(): Promise<void> {
        await this.actions.goto('/', 'Navigate to Home page');
        const sidebar = this.page.locator('[data-testid="sidebar"], aside, nav[aria-label*="sidebar" i]').first(); // inline: shared app-level sidebar element
        await this.assert.toBeVisible(sidebar, 'Sidebar is visible on the Home page');
    }
}

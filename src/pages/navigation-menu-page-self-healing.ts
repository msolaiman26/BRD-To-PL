import { type Page } from '@playwright/test';
import { SelfHealingPageBase } from './self-healing-page-base';
import { SelfHealingLocator, type AIHealingProvider } from '../utils/self-healing-locator';
import { navigationMenuLocators } from '../locators/navigation-menu-page-locators';
import { Logger } from '../utils/Logger';
import { AdvancedActionsHelper } from '../utils/advanced-actions-helper';
import { AdvancedAssertionsHelper } from '../utils/advanced-assertions-helper';

/**
 * NavigationMenuPageSelfHealing — Page Object for the Navigation-Menu module.
 *
 * Extends `SelfHealingPageBase` and wires every locator from
 * `navigationMenuLocators` through `SelfHealingLocator.from()`.
 */
export class NavigationMenuPageSelfHealing extends SelfHealingPageBase {

    // ── Locator fields ─────────────────────────────────────────────────────────
    readonly pageContainer:              SelfHealingLocator;
    readonly sidebar:                    SelfHealingLocator;
    readonly sidebarInstruments:         SelfHealingLocator;
    readonly sidebarAuditTrail:          SelfHealingLocator;
    readonly sidebarReagents:            SelfHealingLocator;
    readonly sidebarBulkRegisterReagents:SelfHealingLocator;
    readonly sidebarPlateLayouts:        SelfHealingLocator;
    readonly sidebarProjects:            SelfHealingLocator;
    readonly sidebarReactionTemplates:   SelfHealingLocator;
    readonly sidebarLibraryManagement:   SelfHealingLocator;
    readonly sidebarProducts:            SelfHealingLocator;
    readonly sidebarUsers:               SelfHealingLocator;

    // ── Private helpers ────────────────────────────────────────────────────────
    private readonly page: Page;
    private readonly actions: AdvancedActionsHelper;
    private readonly assert: AdvancedAssertionsHelper;

    constructor(page: Page, testName: string, aiProvider?: AIHealingProvider) {
        super();
        this.page    = page;
        this.actions = new AdvancedActionsHelper(page, testName);
        this.assert  = new AdvancedAssertionsHelper(page, testName);
        const logger = Logger.getLogger(`NavigationMenuPageSelfHealing-${testName}`);

        this.pageContainer               = SelfHealingLocator.from(page, navigationMenuLocators.pageContainer,               logger, aiProvider);
        this.sidebar                     = SelfHealingLocator.from(page, navigationMenuLocators.sidebar,                     logger, aiProvider);
        this.sidebarInstruments          = SelfHealingLocator.from(page, navigationMenuLocators.sidebarInstruments,          logger, aiProvider);
        this.sidebarAuditTrail           = SelfHealingLocator.from(page, navigationMenuLocators.sidebarAuditTrail,           logger, aiProvider);
        this.sidebarReagents             = SelfHealingLocator.from(page, navigationMenuLocators.sidebarReagents,             logger, aiProvider);
        this.sidebarBulkRegisterReagents = SelfHealingLocator.from(page, navigationMenuLocators.sidebarBulkRegisterReagents, logger, aiProvider);
        this.sidebarPlateLayouts         = SelfHealingLocator.from(page, navigationMenuLocators.sidebarPlateLayouts,         logger, aiProvider);
        this.sidebarProjects             = SelfHealingLocator.from(page, navigationMenuLocators.sidebarProjects,             logger, aiProvider);
        this.sidebarReactionTemplates    = SelfHealingLocator.from(page, navigationMenuLocators.sidebarReactionTemplates,    logger, aiProvider);
        this.sidebarLibraryManagement    = SelfHealingLocator.from(page, navigationMenuLocators.sidebarLibraryManagement,    logger, aiProvider);
        this.sidebarProducts             = SelfHealingLocator.from(page, navigationMenuLocators.sidebarProducts,             logger, aiProvider);
        this.sidebarUsers                = SelfHealingLocator.from(page, navigationMenuLocators.sidebarUsers,                logger, aiProvider);
    }

    // ── Navigation ──────────────────────────────────────────────────────────

    /** Navigate to the Navigation-Menu page */
    async navigateTo(): Promise<void> {
        await this.actions.goto('/', 'Navigate to application home page');
    }

    // ── Action Methods (NO assertions, NO test.step calls) ──────────────────

    /**
     * Maps a page name string (as used in TC-3903) to the corresponding sidebar locator
     * and URL pattern, clicks it, then asserts navigation to the expected module.
     * @generated-impl Polish_Generated_Code Task 4
     */
    async clickSidebarItemAndVerifyNavigation(pageName: string): Promise<void> {
        const routeMap: Record<string, { locator: SelfHealingLocator; urlPattern: RegExp }> = {
            instruments:           { locator: this.sidebarInstruments,          urlPattern: /\/instruments/ },
            auditTrail:            { locator: this.sidebarAuditTrail,            urlPattern: /\/audit-trail/ },
            reagents:              { locator: this.sidebarReagents,              urlPattern: /\/reagents/ },
            bulkRegisterReagents:  { locator: this.sidebarBulkRegisterReagents,  urlPattern: /bulk-register|\/reagents/ },
            plateLayouts:          { locator: this.sidebarPlateLayouts,          urlPattern: /\/plate-layouts/ },
            projects:              { locator: this.sidebarProjects,              urlPattern: /\/projects/ },
            reactionTemplates:     { locator: this.sidebarReactionTemplates,     urlPattern: /\/reaction-templates/ },
            libraryManagement:     { locator: this.sidebarLibraryManagement,     urlPattern: /\/library-management/ },
            products:              { locator: this.sidebarProducts,              urlPattern: /\/products/ },
            users:                 { locator: this.sidebarUsers,                 urlPattern: /\/users/ },
        };

        const target = routeMap[pageName];
        if (!target) {
            throw new Error(`clickSidebarItemAndVerifyNavigation: unknown pageName "${pageName}"`);
        }

        await this.actions.click(await target.locator.get(), `Click sidebar item: ${pageName}`);
        await this.assert.toHaveURL(target.urlPattern, `Verify navigation to ${pageName} page`);
    }

    /** Click the Library Management sidebar link, wait for load, and verify navigation */
    async navigateToLibraryManagement(): Promise<void> {
        await this.actions.click(await this.sidebarLibraryManagement.get(), 'Click Library Management sidebar link');
        await this.page.waitForLoadState('networkidle');
        await this.assert.toHaveURL(/library-synthesis/, 'URL contains /library-synthesis');
    }

    /** Click the Reagents sidebar link, wait for load, and verify navigation */
    async navigateToReagents(): Promise<void> {
        await this.actions.click(await this.sidebarReagents.get(), 'Click Reagents sidebar link');
        await this.page.waitForLoadState('networkidle');
        await this.assert.toHaveURL(/\/reagents/, 'URL contains /reagents');
    }

    /** Click the Projects sidebar link, wait for load, and verify navigation */
    async navigateToProjects(): Promise<void> {
        await this.actions.click(await this.sidebarProjects.get(), 'Click Projects sidebar link');
        await this.page.waitForLoadState('networkidle');
        await this.assert.toHaveURL(/\/projects/, 'URL contains /projects');
    }
}

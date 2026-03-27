import { type Page } from '@playwright/test';
import { LoginPageSelfHealing } from './login-page-self-healing';
import { HomePageSelfHealing } from './home-page-self-healing';
import { NavigationMenuPageSelfHealing } from './navigation-menu-page-self-healing';
import { type AIHealingProvider } from '../utils/self-healing-locator';
export class POMLazySelfHealing {
    private readonly page: Page;
    private readonly _testName?: string;
    private readonly _aiProvider?: AIHealingProvider;

    private _loginPage?: LoginPageSelfHealing;
    private _homePage?: HomePageSelfHealing;

    /**
     * @param page       - Playwright Page instance from the test
     * @param testName   - Optional label for log file naming
     * @param aiProvider - Optional AI backend forwarded to every page's locators
     */
    private _navigationMenuPage?: NavigationMenuPageSelfHealing;
    constructor(page: Page, testName?: string, aiProvider?: AIHealingProvider) {
        this.page = page;
        this._testName = testName;
        this._aiProvider = aiProvider;
    }

    // ===================== Lazy Getters =====================

    /** Returns the LoginPageSelfHealing instance, creating it on first access */
    get loginPage(): LoginPageSelfHealing {
        if (!this._loginPage) {
            this._loginPage = new LoginPageSelfHealing(
                this.page,
                this._testName ?? '',
                this._aiProvider,
            );
        }
        return this._loginPage;
    }

    /** Returns the HomePageSelfHealing instance, creating it on first access */
    get homePage(): HomePageSelfHealing {
        if (!this._homePage) {
            this._homePage = new HomePageSelfHealing(
                this.page,
                this._testName ?? '',
                this._aiProvider,
            );
        }
        return this._homePage;
    }
    /** Returns the NavigationMenuPageSelfHealing instance, creating it on first access */
    get navigationMenuPage(): NavigationMenuPageSelfHealing {
        if (!this._navigationMenuPage) {
            this._navigationMenuPage = new NavigationMenuPageSelfHealing(
                this.page,
                this._testName ?? '',
                this._aiProvider,
            );
        }
        return this._navigationMenuPage;
    }

   
    // ===================== Healing Report =====================

    /**
     * Returns a combined healing report for every page object that was accessed
     * during the test. Pages that were never initialised are silently skipped.
     * The fixture calls this single method — it never inspects individual locators.
     */
    getHealingReport(): string {
        const pages = [
            this._loginPage,
            this._homePage,
            this._navigationMenuPage,
        ];

        const sections = pages
            .filter((p): p is NonNullable<typeof p> => p !== undefined)
            .map(p => p.getHealingReport())
            .filter(r => r.length > 0);

        return sections.length > 0
            ? sections.join('\n')
            : '(no locators were exercised during this test)';
    }
}

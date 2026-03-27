import type { LocatorDefinition } from '../utils/self-healing-locator';

/**
 * Locator repository for NavigationMenuPageSelfHealing.
 *
 * Contains only pure data (selector strings + semantic metadata).
 * No Playwright Page dependency — safe to import anywhere.
 */
export const navigationMenuLocators = {

    pageContainer: {
        selector: '[data-testid="navigation-menu-page"]',
        metadata: {
            description: 'Navigation-Menu page root container',
        },
    },

    sidebar: {
        selector: '[data-testid="sidebar"], aside, nav[aria-label*="sidebar" i]',
        metadata: {
            role: 'navigation',
            description: 'Application sidebar navigation container',
        },
    },

    sidebarInstruments: {
        selector: '[data-testid="sidebar-instruments"], a[href*="/instruments"], nav a:has-text("Instruments")',
        metadata: {
            role: 'link',
            name: 'Instruments',
            description: 'Sidebar navigation link to Instruments page',
        },
    },

    sidebarAuditTrail: {
        selector: '[data-testid="sidebar-audit-trail"], a[href*="/audit-trail"], nav a:has-text("Audit Trail")',
        metadata: {
            role: 'link',
            name: 'Audit Trail',
            description: 'Sidebar navigation link to Audit Trail page',
        },
    },

    sidebarReagents: {
        selector: '[data-testid="sidebar-reagents"], a[href*="/reagents"]:not([href*="bulk"]), nav a:has-text("Reagents")',
        metadata: {
            role: 'link',
            name: 'Reagents',
            description: 'Sidebar navigation link to Reagents page',
        },
    },

    sidebarBulkRegisterReagents: {
        selector: '[data-testid="sidebar-bulk-register-reagents"], a[href*="bulk-register"], nav a:has-text("Bulk Register")',
        metadata: {
            role: 'link',
            name: 'Bulk Register Reagents',
            description: 'Sidebar navigation link to Bulk Register Reagents page',
        },
    },

    sidebarPlateLayouts: {
        selector: '[data-testid="sidebar-plate-layouts"], a[href*="/plate-layouts"], nav a:has-text("Plate Layout")',
        metadata: {
            role: 'link',
            name: 'Plate Layouts',
            description: 'Sidebar navigation link to Plate Layouts page',
        },
    },

    sidebarProjects: {
        selector: '[data-testid="sidebar-projects"], a[href*="/projects"], nav a:has-text("Projects")',
        metadata: {
            role: 'link',
            name: 'Projects',
            description: 'Sidebar navigation link to Projects page',
        },
    },

    sidebarReactionTemplates: {
        selector: '[data-testid="sidebar-reaction-templates"], a[href*="/reaction-templates"], nav a:has-text("Reaction Template")',
        metadata: {
            role: 'link',
            name: 'Reaction Templates',
            description: 'Sidebar navigation link to Reaction Templates page',
        },
    },

    sidebarLibraryManagement: {
        selector: '[data-testid="sidebar-library-management"], a[href*="/library-management"], nav a:has-text("Library Management")',
        metadata: {
            role: 'link',
            name: 'Library Management',
            description: 'Sidebar navigation link to Library Management page',
        },
    },

    sidebarProducts: {
        selector: '[data-testid="sidebar-products"], a[href*="/products"], nav a:has-text("Products")',
        metadata: {
            role: 'link',
            name: 'Products',
            description: 'Sidebar navigation link to Products page',
        },
    },

    sidebarUsers: {
        selector: '[data-testid="sidebar-users"], a[href*="/users"], nav a:has-text("Users")',
        metadata: {
            role: 'link',
            name: 'Users',
            description: 'Sidebar navigation link to Users page',
        },
    },

} satisfies Record<string, LocatorDefinition>;

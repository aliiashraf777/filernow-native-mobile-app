// nativeApp\src\constants\expense-manager-icons.ts

// Expense Manager icon set (expense-manager-icons/), resized from 1024px to 256px transparent PNGs.
// "more" entries use the Filernow brand set, style PRIMARY-FILLED-3D (brand-icons/primary-filled-3d/more/).
// Four styles exist per icon (line-2d, primary-filled-3d, tertiary-filled-3d, primary-2d-filled); see docs/brand-icons.md.
export const emIcons = {
    // header
    gridMenu: require("@/assets/images/expense-manager/header/grid-menu.png"),
    wallet: require("@/assets/images/expense-manager/header/wallet.png"),
    // app header buttons (P4g): the crown is the one gold mark (TERTIARY-FULL-FILLED-3D), the rest PRIMARY-FILLED-3D
    headerCrown: require("@/assets/images/brand-icons/tertiary-full-filled-3d/home/crown.png"),
    headerBell: require("@/assets/images/brand-icons/primary-filled-3d/home/bell.png"),
    headerMore: require("@/assets/images/brand-icons/primary-filled-3d/home/grid-menu.png"),
    // home
    budget: require("@/assets/images/expense-manager/home/budget.png"),
    categories: require("@/assets/images/expense-manager/home/categories.png"),
    expenses: require("@/assets/images/expense-manager/home/expenses.png"),
    receipts: require("@/assets/images/expense-manager/home/receipts.png"),
    reports: require("@/assets/images/expense-manager/home/reports.png"),
    savings: require("@/assets/images/expense-manager/home/savings.png"),
    // advanced
    ai: require("@/assets/images/expense-manager/advanced/ai.png"),
    currency: require("@/assets/images/expense-manager/advanced/currency.png"),
    export: require("@/assets/images/expense-manager/advanced/export.png"),
    recurring: require("@/assets/images/expense-manager/advanced/recurring.png"),
    scan: require("@/assets/images/expense-manager/advanced/scan.png"),
    shared: require("@/assets/images/expense-manager/advanced/shared.png"),
    // more
    aboutUs: require("@/assets/images/brand-icons/primary-filled-3d/more/about-us.png"),
    addExpense: require("@/assets/images/brand-icons/primary-filled-3d/more/add-expense.png"),
    appLock: require("@/assets/images/brand-icons/primary-filled-3d/more/app-lock.png"),
    backup: require("@/assets/images/brand-icons/primary-filled-3d/more/backup.png"),
    bell: require("@/assets/images/brand-icons/primary-filled-3d/more/bell.png"),
    budgetAlert: require("@/assets/images/brand-icons/primary-filled-3d/more/budget-alert.png"),
    businessCurrency: require("@/assets/images/brand-icons/primary-filled-3d/more/business-currency.png"),
    calculator: require("@/assets/images/brand-icons/primary-filled-3d/more/calculator.png"),
    crown: require("@/assets/images/brand-icons/primary-filled-3d/more/crown.png"),
    darkMode: require("@/assets/images/brand-icons/primary-filled-3d/more/dark-mode.png"),
    deleteAccount: require("@/assets/images/brand-icons/primary-filled-3d/more/delete-account.png"),
    deleteBusiness: require("@/assets/images/brand-icons/primary-filled-3d/more/delete-business.png"),
    expenseCard: require("@/assets/images/brand-icons/primary-filled-3d/more/expense-card.png"),
    facebook: require("@/assets/images/expense-manager/more/facebook.png"),
    googleDrive: require("@/assets/images/expense-manager/more/google-drive.png"),
    helpSupport: require("@/assets/images/brand-icons/primary-filled-3d/more/help-support.png"),
    kyc: require("@/assets/images/brand-icons/primary-filled-3d/more/kyc.png"),
    language: require("@/assets/images/brand-icons/primary-filled-3d/more/language.png"),
    loginPin: require("@/assets/images/brand-icons/primary-filled-3d/more/login-pin.png"),
    logout: require("@/assets/images/brand-icons/primary-filled-3d/more/logout.png"),
    multiDevices: require("@/assets/images/brand-icons/primary-filled-3d/more/multi-devices.png"),
    quickNotification: require("@/assets/images/brand-icons/primary-filled-3d/more/quick-notification.png"),
    recycleBin: require("@/assets/images/brand-icons/primary-filled-3d/more/recycle-bin.png"),
    reportsBars: require("@/assets/images/brand-icons/primary-filled-3d/more/reports-bars.png"),
    settings: require("@/assets/images/brand-icons/primary-filled-3d/more/settings.png"),
    whatsapp: require("@/assets/images/expense-manager/more/whatsapp.png"),
    youtube: require("@/assets/images/expense-manager/more/youtube.png"),
    // nav (bottom tab bar), brand PRIMARY-FILLED-3D; "-inactive" = flat grey for unselected tabs. Ask AI keeps its orb.
    navHome: require("@/assets/images/brand-icons/primary-filled-3d/home/nav-home.png"),
    navHomeInactive: require("@/assets/images/brand-icons/primary-filled-3d/home/nav-home-inactive.png"),
    navKhata: require("@/assets/images/brand-icons/primary-filled-3d/home/nav-khata.png"),
    navKhataInactive: require("@/assets/images/brand-icons/primary-filled-3d/home/nav-khata-inactive.png"),
    navMyAdvocate: require("@/assets/images/brand-icons/primary-filled-3d/home/nav-my-advocate.png"),
    navMyAdvocateInactive: require("@/assets/images/brand-icons/primary-filled-3d/home/nav-my-advocate-inactive.png"),
    navTaxAdvisor: require("@/assets/images/brand-icons/primary-filled-3d/home/nav-tax-advisor.png"),
    navTaxAdvisorInactive: require("@/assets/images/brand-icons/primary-filled-3d/home/nav-tax-advisor-inactive.png"),
    navAiCircle: require("@/assets/images/expense-manager/nav/ai-circle.png"),
} as const;

export type EmIconName = keyof typeof emIcons;

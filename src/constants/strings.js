/**
 * Centralized application strings entry point.
 *
 * Re-exports legacy `APP_STRINGS` and `APP_CONFIG` from `./string.js` for
 * full backwards compatibility, and exposes a concise, standardized `STRINGS`
 * catalog for common buttons, navigation labels, placeholders, aria-labels,
 * and feedback messages found repeatedly across the app.
 */

export { APP_STRINGS, APP_CONFIG } from "./string";
import { APP_STRINGS } from "./string";

export const STRINGS = {
  common: {
    appName: APP_STRINGS.COMMON.APP_NAME,
    save: "Save",
    saveChanges: APP_STRINGS.COMMON.SAVE,
    cancel: APP_STRINGS.COMMON.CANCEL,
    edit: APP_STRINGS.COMMON.EDIT,
    delete: APP_STRINGS.COMMON.DELETE,
    remove: "Remove",
    submit: APP_STRINGS.COMMON.SUBMIT,
    confirm: APP_STRINGS.COMMON.CONFIRM,
    back: APP_STRINGS.COMMON.BACK,
    next: APP_STRINGS.COMMON.NEXT,
    close: APP_STRINGS.COMMON.CLOSE,
    retry: "Retry",
    verify: "Verify",
    download: "Download",
    search: "Search",
    searchPlaceholder: APP_STRINGS.COMMON.SEARCH_PLACEHOLDER,
    globalSearchPlaceholder: "Search for Clients, projects or freelancers..",
    loading: "Loading...",
    loadingWait: APP_STRINGS.COMMON.LOADING,
    noData: APP_STRINGS.COMMON.NO_DATA,
    viewAll: APP_STRINGS.COMMON.VIEW_ALL,
    skipForNow: "Skip for now",
    filters: "Filters",
    clearFilters: "Clear Filters",
    exportStatement: "Export Statement",
    downloadReceipt: "Download Receipt",
    payNow: "Pay Now",
    viewQuest: "View Quest",
    viewMilestone: "View Milestone",
    viewTasks: "View Tasks",
    backToTransactions: "Back to Transactions",
  },

  nav: {
    openMenu: "Open Menu",
    closeMenu: "Close Menu",
    notifications: "Notifications",
    messages: "Messages",
    profileSettings: "Profile & Settings",
    accountSecurity: "Account Security",
    signOut: "Sign Out",
    myAccount: "My Account",
    signedIn: "Signed in",
    settingsHeader: "SETTINGS",
    financeHeader: "FINANCE",
    roles: {
      admin: "Administrator",
      agency: "Agency",
      client: "Client",
      freelancer: "Freelancer",
    },
  },

  auth: {
    login: APP_STRINGS.AUTH.LOGIN.SUBMIT_BTN,
    logout: "Sign Out",
    signUp: APP_STRINGS.AUTH.LOGIN.FOOTER_LINK,
    email: APP_STRINGS.AUTH.LOGIN.EMAIL_LABEL,
    emailPlaceholder: "Enter your email address",
    password: APP_STRINGS.AUTH.LOGIN.PASSWORD_LABEL,
    passwordPlaceholder: APP_STRINGS.AUTH.LOGIN.PASSWORD_PLACEHOLDER,
    firstNamePlaceholder: "Enter your first name",
    lastNamePlaceholder: "Enter your last name",
    signedOut: "You have been signed out.",
  },

  placeholders: {
    email: "Enter your email address",
    password: "Enter your password",
    firstName: "Enter your first name",
    lastName: "Enter your last name",
    phone: "Enter your number",
    city: "e.g. Pune",
    country: "e.g. United States",
    date: "DD/MM/YYYY",
    cardExpiry: "MM/YY",
    website: "https://yourcompany.com",
    linkedin: "linkedin.com/company/yourcompany",
    github: "github.com/yourcompany",
    experience: "e.g. 3+ Years",
    employmentType: "e.g. Full-time",
    addServiceInterest: "+ Add service/interest",
  },

  aria: {
    goBack: "Go back",
    close: "Close",
    verified: "Verified",
    removeFile: "Remove file",
    dismissNotification: "Dismiss notification",
    notifications: "Notifications",
    messages: "Messages",
    openMenu: "Open Menu",
    closeMenu: "Close Menu",
    countryCode: "Country code",
    copyProfileLink: "Copy public profile link",
    saveQuest: "Save quest",
    breadcrumb: "Breadcrumb",
    onThisPage: "On this page",
  },

  messages: {
    saveSuccess: "Changes saved successfully.",
    deleteSuccess: "Deleted successfully.",
    somethingWentWrong: "Something went wrong.",
    signedOut: "You have been signed out.",
    loadingApp: "Loading TechGuild...",
  },

  // Full domain-specific catalog
  app: APP_STRINGS,
};

export default STRINGS;

import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

export const translations = {
  en: {
    // Common
    language: 'Language',
    english: 'English',
    amharic: 'አማርኛ',
    langCode: 'EN',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    search: 'Search...',
    settings: 'Settings',
    logout: 'Logout',
    signOut: 'Sign out of your account',
    profile: 'Profile',
    notifications: 'Notifications',
    manageAlerts: 'Manage alerts',
    appearance: 'Appearance',
    switchLight: 'Switch to Light Mode',
    switchDark: 'Switch to Dark Mode',
    profileSettings: 'Profile Settings',
    updatePhoto: 'Update photo and info',
    changePassword: 'Change Password',
    updatePassword: 'Update your password',
    managePreferences: 'Manage your preferences',
    manageAccountPrefs: 'Manage your account preferences',

    // Auth
    login: 'Login',
    register: 'Register',
    email: 'Email',
    password: 'Password',
    loginTitle: 'PowerLink Login',
    accessAccount: 'Access your account',
    quickLogin: 'Quick Login - Test Accounts',
    clickAutoFill: 'Click any role to auto-fill credentials',
    forgotPassword: 'Forgot Password?',
    noAccount: "Don't have an account?",
    loggingIn: 'Logging in...',
    emailRequired: 'Email required',
    passwordRequired: 'Password required',
    enterEmail: 'Enter your email',
    enterPassword: 'Enter your password',

    // Sidebar / Navigation
    dashboard: 'Dashboard',
    reportOutage: 'Report Outage',
    myTickets: 'My Tickets',
    payments: 'Payments',
    requestService: 'Request Service',
    history: 'History',
    manageAccounts: 'Manage Accounts',
    registerStaff: 'Register Staff',
    noticesAlerts: 'Notices & Alerts',
    reportsPage: 'Reports Page',
    chat: 'Chat',
    assignTasks: 'Assign Tasks',
    manageRequests: 'Manage Requests',
    validateDocuments: 'Validate Documents',
    tasks: 'My Tasks',
    map: 'Map',
    technicianProfile: 'Profile',
    customer: 'CUSTOMER',
    supervisor: 'SUPERVISOR',
    admin: 'ADMIN',
    technician: 'TECHNICIAN',
    smartAdmin: 'Smart Admin',
    updateProfilePhoto: 'Update Profile Photo',
    clickUpload: 'Click to upload photo',
    fileTypes: 'JPG, PNG or GIF (max 2MB)',
    removePhoto: 'Remove Current Photo',

    // Dashboard titles
    adminDashboard: 'Admin Dashboard',
    customerDashboard: 'Customer Dashboard',
    supervisorDashboard: 'Supervisor Dashboard',
    technicianDashboard: 'Technician Dashboard',

    // Customer pages
    trackTicket: 'Track Ticket',
    newConnection: 'New Connection',
    meterSeparation: 'Meter Separation',
    relocation: 'Relocation',
    tariffChange: 'Tariff Change',
    tariffUpgrade: 'Upgrade Tariff',
    paymentCallback: 'Payment Callback',
    outageMap: 'Live Outage Map',

    // Supervisor pages
    docValidation: 'Document Validation',
    supHistory: 'History',

    // Technician pages
    taskList: 'Task List',
    technicianMap: 'Technician Map',
    techHistory: 'History',
    techNotifications: 'Notifications',
  },
  am: {
    // Common
    language: 'ቋንቋ',
    english: 'English',
    amharic: 'አማርኛ',
    langCode: 'አማ',
    darkMode: 'ጨለማ ሁነታ',
    lightMode: 'ብርሃን ሁነታ',
    search: 'ፈልግ...',
    settings: 'ቅንብሮች',
    logout: 'ውጣ',
    signOut: 'ከመለያዎ ይውጡ',
    profile: 'መገለጫ',
    notifications: 'ማሳወቂያዎች',
    manageAlerts: 'ማንቂያዎችን አስተዳዳር',
    appearance: 'መልክ',
    switchLight: 'ወደ ብርሃን ሁነታ ቀይር',
    switchDark: 'ወደ ጨለማ ሁነታ ቀይር',
    profileSettings: 'የመገለጫ ቅንብሮች',
    updatePhoto: 'ፎቶ እና መረጃ አዘምን',
    changePassword: 'የይለፍ ቃል ቀይር',
    updatePassword: 'የይለፍ ቃልዎን ያዘምኑ',
    managePreferences: 'ምርጫዎችዎን ያስተዳዱ',
    manageAccountPrefs: 'የመለያ ምርጫዎችዎን ያስተዳዱ',

    // Auth
    login: 'ግባ',
    register: 'ተመዝገብ',
    email: 'ኢሜይል',
    password: 'የይለፍ ቃል',
    loginTitle: 'PowerLink መግቢያ',
    accessAccount: 'ወደ መለያዎ ይግቡ',
    quickLogin: 'ፈጣን መግቢያ - የሙከራ መለያዎች',
    clickAutoFill: 'ሚናን ጠቅ ያድርጉ ለራስ-ሙሌት',
    forgotPassword: 'የይለፍ ቃል ረሳዎ?',
    noAccount: 'መለያ የለዎትም?',
    loggingIn: 'በመግባት ላይ...',
    emailRequired: 'ኢሜይል ያስፈልጋል',
    passwordRequired: 'የይለፍ ቃል ያስፈልጋል',
    enterEmail: 'ኢሜይልዎን ያስገቡ',
    enterPassword: 'የይለፍ ቃልዎን ያስገቡ',

    // Sidebar / Navigation
    dashboard: 'ዳሽቦርድ',
    reportOutage: 'ብልሽት ሪፖርት',
    myTickets: 'ቲኬቶቼ',
    payments: 'ክፍያዎች',
    requestService: 'አገልግሎት ጠይቅ',
    history: 'ታሪክ',
    manageAccounts: 'መለያዎችን አስተዳዳር',
    registerStaff: 'ሰራተኛ ምዝገባ',
    noticesAlerts: 'ማስታወቂያዎችና ማንቂያዎች',
    reportsPage: 'ሪፖርቶች',
    chat: 'ውይይት',
    assignTasks: 'ስራዎች ምደባ',
    manageRequests: 'ጥያቄዎችን አስተዳዳር',
    validateDocuments: 'ሰነዶችን አረጋግጥ',
    tasks: 'ስራዎቼ',
    map: 'ካርታ',
    technicianProfile: 'መገለጫ',
    customer: 'ደንበኛ',
    supervisor: 'ተቆጣጣሪ',
    admin: 'አስተዳዳሪ',
    technician: 'ቴክኒሻን',
    smartAdmin: 'ስማርት አስተዳዳሪ',
    updateProfilePhoto: 'የመገለጫ ፎቶ አዘምን',
    clickUpload: 'ፎቶ ለመጫን ጠቅ ያድርጉ',
    fileTypes: 'JPG፣ PNG ወይም GIF (ከፍተኛ 2MB)',
    removePhoto: 'አሁን ያለውን ፎቶ አስወግድ',

    // Dashboard titles
    adminDashboard: 'የአስተዳዳሪ ዳሽቦርድ',
    customerDashboard: 'የደንበኛ ዳሽቦርድ',
    supervisorDashboard: 'የተቆጣጣሪ ዳሽቦርድ',
    technicianDashboard: 'የቴክኒሻን ዳሽቦርድ',

    // Customer pages
    trackTicket: 'ቲኬት ክትትል',
    newConnection: 'አዲስ ግንኙነት',
    meterSeparation: 'ሜትር መለያ',
    relocation: 'ቦታ ቀያይር',
    tariffChange: 'ታሪፍ ቀያይር',
    tariffUpgrade: 'ታሪፍ አሻሽል',
    paymentCallback: 'ክፍያ ምላሽ',
    outageMap: 'የቀጥታ ብልሽት ካርታ',

    // Supervisor pages
    docValidation: 'ሰነድ ማረጋገጥ',
    supHistory: 'ታሪክ',

    // Technician pages
    taskList: 'የስራ ዝርዝር',
    technicianMap: 'የቴክኒሻን ካርታ',
    techHistory: 'ታሪክ',
    techNotifications: 'ማሳወቂያዎች',
  }
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('lang') || 'en';
    } catch {
      return 'en';
    }
  });

  const toggleLang = () => {
    const next = lang === 'en' ? 'am' : 'en';
    setLang(next);
    try {
      localStorage.setItem('lang', next);
    } catch {}
  };

  const setLanguage = (l) => {
    setLang(l);
    try {
      localStorage.setItem('lang', l);
    } catch {}
  };

  const t = translations[lang] || translations.en;

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLang = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used within LanguageProvider');
  return ctx;
};

// Reusable Language Toggle Button component
export const LangToggleButton = ({ darkMode = false, className = '' }) => {
  const { lang, toggleLang, t } = useLang();
  return (
    <button
      onClick={toggleLang}
      title={t.language}
      aria-label="Toggle Language"
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold text-sm transition-all duration-200 ${
        darkMode
          ? 'border-gray-500 text-gray-200 hover:border-cyan-400 hover:text-cyan-400 bg-transparent'
          : 'border-blue-300 text-blue-700 hover:border-blue-600 hover:bg-blue-50 bg-white'
      } ${className}`}
    >
      <span className="text-base leading-none">🌐</span>
      <span>{lang === 'en' ? 'EN | አማ' : 'አማ | EN'}</span>
    </button>
  );
};

export default LanguageContext;

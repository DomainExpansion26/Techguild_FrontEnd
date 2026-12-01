export const BILLING_CYCLES = {
  MONTHLY: "monthly",
  YEARLY: "yearly",
};

export const HERO_BENEFITS = [
  { id: "ai-tools", label: "AI Tools", icon: "Sparkles", tone: "blue" },
  { id: "better-opportunities", label: "Better Opportunities", icon: "Star", tone: "purple" },
  { id: "higher-visibility", label: "Higher Visibility", icon: "Eye", tone: "indigo" },
];

export const BASIC_PLAN = {
  id: "basic",
  name: "Basic",
  badge: "Current Plan",
  description: "For getting started",
  icon: "User",
  monthlyPrice: 0,
  yearlyMonthlyPrice: 0,
  yearlyTotalPrice: 0,
  ctaLabel: "Your current plan",
  features: [
    "Create and complete quests",
    "Apply to unlimited quests",
    "Standard profile visibility",
    "Manage tasks and milestones",
    "Create or join parties",
    "Access Guild Hall community",
    "View earnings and transactions",
    "Basic notifications",
    "Standard support",
  ],
};

export const ADVANCED_PLAN = {
  id: "advanced",
  name: "Advanced",
  badge: "Most Popular",
  description: "For serious freelancers who want to grow",
  icon: "Crown",
  monthlyPrice: 499,
  yearlyMonthlyPrice: 399,
  yearlyTotalPrice: 4788,
  ctaLabel: "Upgrade to Advanced",
  features: [
    {
      title: "AI Resume Builder",
      description: "Create a refined and tailored resume in seconds",
      aiTag: true,
    },
    {
      title: "AI Task & Milestone Maker",
      description: "Get AI-suggested milestones and tasks for your projects",
      aiTag: true,
    },
    {
      title: "AI Assistant Chat",
      description: "Ask anything related to freelancing, quests, proposals and more",
      aiTag: true,
    },
    {
      title: "Higher Profile Visibility",
      description: "Get ranked higher in client searches and application lists",
    },
    {
      title: "Personalized Quest Recommendations",
      description: "Get quests that match your skills and interests",
    },
    {
      title: "Auto Apply to Quests",
      description: "Automatically apply to relevant quests based on your profile",
    },
    {
      title: "Advanced Analytics",
      description: "Track your performance, project trends and insights",
    },
    {
      title: "Priority Support",
      description: "Get faster, dedicated support",
    },
  ],
};

export const ADDONS_LIST = [
  {
    id: "ai-resume-builder",
    name: "AI Resume Builder",
    aiTag: true,
    description: "Create and optimize your resume with AI.",
    monthlyPrice: 99,
    yearlyMonthlyPrice: 79,
    yearlyTotalPrice: 948,
    icon: "FileText",
    tone: "blue",
  },
  {
    id: "ai-task-milestone-maker",
    name: "AI Task & Milestone Maker",
    aiTag: true,
    description: "Get AI-suggested milestones and tasks for your project.",
    monthlyPrice: 149,
    yearlyMonthlyPrice: 119,
    yearlyTotalPrice: 1428,
    icon: "WandSparkles",
    tone: "purple",
  },
  {
    id: "auto-apply",
    name: "Auto Apply",
    aiTag: true,
    description: "Automatically apply to relevant quests based on your profile.",
    monthlyPrice: 199,
    yearlyMonthlyPrice: 159,
    yearlyTotalPrice: 1908,
    icon: "Zap",
    tone: "green",
  },
  {
    id: "profile-visibility-boost",
    name: "Profile Visibility Boost",
    aiTag: false,
    description: "Appear higher in client searches and get highlighted profiles.",
    monthlyPrice: 149,
    yearlyMonthlyPrice: 119,
    yearlyTotalPrice: 1428,
    icon: "TrendingUp",
    tone: "amber",
  },
  {
    id: "advanced-analytics",
    name: "Advanced Analytics",
    aiTag: false,
    description: "Deeper insights, custom reports and extended history.",
    monthlyPrice: 199,
    yearlyMonthlyPrice: 159,
    yearlyTotalPrice: 1908,
    icon: "BarChart3",
    tone: "indigo",
  },
];

export const FEATURE_COMPARISON_GROUPS = [
  {
    category: "Profile & Visibility",
    icon: "User",
    tone: "purple",
    rows: [
      {
        feature: "Standard profile",
        basic: { type: "included" },
        advanced: { type: "included" },
      },
      {
        feature: "Higher visibility in client searches",
        basic: { type: "excluded" },
        advanced: { type: "highlight", label: "Highlighted profile" },
      },
      {
        feature: "Profile analytics (views, searches, profile clicks)",
        basic: { type: "excluded" },
        advanced: { type: "included" },
      },
    ],
  },
  {
    category: "AI Tools",
    icon: "Bot",
    tone: "blue",
    rows: [
      {
        feature: "AI Resume Builder",
        basic: { type: "excluded" },
        advanced: { type: "included" },
      },
      {
        feature: "AI Task & Milestone Maker",
        basic: { type: "excluded" },
        advanced: { type: "included" },
      },
      {
        feature: "AI Assistant Chat",
        basic: { type: "excluded" },
        advanced: { type: "included" },
      },
    ],
  },
  {
    category: "Quest Opportunities",
    icon: "Briefcase",
    tone: "green",
    rows: [
      {
        feature: "Apply to quests",
        basic: { type: "included" },
        advanced: { type: "included" },
      },
      {
        feature: "Auto apply to relevant quests",
        basic: { type: "excluded" },
        advanced: { type: "included" },
      },
      {
        feature: "Personalized quest recommendations",
        basic: { type: "text", label: "Standard" },
        advanced: { type: "highlight", label: "AI-powered" },
      },
    ],
  },
  {
    category: "Task Management",
    icon: "ClipboardList",
    tone: "amber",
    rows: [
      {
        feature: "Create and manage tasks",
        basic: { type: "included" },
        advanced: { type: "included" },
      },
      {
        feature: "AI-suggested milestones and task tracking",
        basic: { type: "excluded" },
        advanced: { type: "included" },
      },
    ],
  },
  {
    category: "Analytics",
    icon: "BarChart3",
    tone: "rose",
    rows: [
      {
        feature: "Basic performance overview",
        basic: { type: "included" },
        advanced: { type: "included" },
      },
      {
        feature: "Advanced analytics & custom reports",
        basic: { type: "excluded" },
        advanced: { type: "included" },
      },
    ],
  },
  {
    category: "Community & Networking",
    icon: "Users",
    tone: "violet",
    rows: [
      {
        feature: "Access Guild Hall",
        basic: { type: "included" },
        advanced: { type: "included" },
      },
      {
        feature: "Priority visibility in community",
        basic: { type: "excluded" },
        advanced: { type: "included" },
      },
    ],
  },
  {
    category: "Support",
    icon: "Headphones",
    tone: "sky",
    rows: [
      {
        feature: "Standard support",
        basic: { type: "included" },
        advanced: { type: "included" },
      },
      {
        feature: "Priority support",
        basic: { type: "excluded" },
        advanced: { type: "included" },
      },
    ],
  },
];

export const SUBSCRIPTION_FAQS = [
  {
    id: "cancel-anytime",
    column: "left",
    question: "Can I cancel anytime?",
    answer:
      "Yes. Once paid plans are active, you can cancel at any time from your Subscription or Billing settings. Your plan benefits remain active until the end of your current billing period.",
  },
  {
    id: "switch-plans",
    column: "left",
    question: "Can I switch plans later?",
    answer:
      "Yes. You can upgrade from Basic to Advanced whenever you need AI tools and higher visibility, or switch between Monthly and Yearly billing cycles.",
  },
  {
    id: "free-trial",
    column: "left",
    question: "Do you offer a free trial?",
    answer:
      "Our Basic plan is completely free forever so you can create quests, apply to opportunities, and collaborate in Guild Hall before deciding to upgrade or add individual tools.",
  },
  {
    id: "payment-methods",
    column: "left",
    question: "What payment methods do you accept?",
    answer:
      "Supported payment options (such as UPI, cards, and net banking) will be displayed at checkout once payment processing is enabled for your account.",
  },
  {
    id: "ai-tools-projects",
    column: "right",
    question: "Will the AI tools work for all types of projects?",
    answer:
      "Yes. The AI Resume Builder, AI Task & Milestone Maker, and AI Assistant Chat are designed to adapt across software engineering, design, content, and consulting quests.",
  },
  {
    id: "auto-apply-safe",
    column: "right",
    question: "Is Auto Apply safe to use?",
    answer:
      "Yes. Auto Apply only targets quests matching your verified profile skills, availability, and preferences, and you stay in full control of which applications are active.",
  },
  {
    id: "downgrade-data",
    column: "right",
    question: "What happens to my data if I downgrade?",
    answer:
      "Your profile, completed quests, milestones, and transaction history remain safely preserved. Only Advanced-exclusive features and higher search boosts are paused.",
  },
  {
    id: "individual-addons",
    column: "right",
    question: "Can I purchase individual add-ons without upgrading?",
    answer:
      "Yes. You can stay on the free Basic plan and pick only the specific add-ons you need—such as AI Resume Builder or Profile Visibility Boost.",
  },
  {
    id: "payment-secure",
    column: "right",
    question: "Is my payment secure?",
    answer:
      "Yes. All billing actions use encrypted transport and verified payment processing without storing raw card credentials on TechGuild servers.",
  },
];

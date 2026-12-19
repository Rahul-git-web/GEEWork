export type LegalDocSlug =
  | "terms-and-conditions"
  | "privacy-policy"
  | "cookie-policy"
  | "agreements";

export type LegalSection = {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type LegalDocument = {
  slug: LegalDocSlug;
  href: string;
  title: string;
  shortTitle: string;
  summary: string;
  effectiveDate: string;
  lastUpdated: string;
  contactEmail: string;
  callout?: {
    title: string;
    text: string;
  };
  sections: LegalSection[];
};

export const LEGAL_EFFECTIVE_DATE = "December 2026";
export const LEGAL_CONTACT_EMAIL = "legal@workcomposer.com";

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    slug: "terms-and-conditions",
    href: "/legal/terms-and-conditions",
    title: "Terms and Conditions",
    shortTitle: "Terms & Conditions",
    summary:
      "The terms governing access to and use of the WorkComposer web dashboard, desktop tracking agent, APIs, and related services.",
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    lastUpdated: LEGAL_EFFECTIVE_DATE,
    contactEmail: LEGAL_CONTACT_EMAIL,
    callout: {
      title: "Draft Policy Notice",
      text: "This template summarizes standard operational terms for WorkComposer workspaces. Organizations should have legal counsel review before finalizing customer agreements.",
    },
    sections: [
      {
        id: "acceptance",
        heading: "1. Acceptance of Terms",
        paragraphs: [
          "By creating a WorkComposer account, starting a free trial, installing the desktop application, or accessing any part of the platform, you agree to be bound by these Terms and Conditions on behalf of yourself and, if applicable, the organization you represent.",
          "If you do not agree to these terms, do not access or use WorkComposer services.",
        ],
      },
      {
        id: "accounts",
        heading: "2. Workspace Accounts & Responsibilities",
        paragraphs: [
          "Workspace owners and administrators are responsible for configuring tracking policies, inviting authorized team members, assigning role permissions, and ensuring employee monitoring complies with applicable local labor and privacy laws.",
        ],
        bullets: [
          "Maintain accurate registration information and protect account credentials, API keys, and OAuth tokens.",
          "Notify invited users about active time-tracking, screenshot capture, app/URL logging, or location policies configured in your organization.",
          "Immediately revoke access for former team members or compromised devices.",
        ],
      },
      {
        id: "trials-billing",
        heading: "3. Free Trials, Subscriptions & Cancellation",
        paragraphs: [
          "WorkComposer may offer free trials subject to seat, feature, or duration limits specified at signup. Paid plans renew automatically according to the selected billing cycle unless canceled prior to renewal.",
          "Fees are generally non-refundable except where required by applicable law or stated explicitly in a signed order form.",
        ],
      },
      {
        id: "intellectual-property",
        heading: "4. Intellectual Property & Workspace Data",
        paragraphs: [
          "WorkComposer retains all rights, title, and interest in the platform software, user interfaces, documentation, and trademarks. Your organization retains ownership of the workspace data, time logs, tasks, screenshots, and reports submitted to or generated within your account.",
        ],
      },
      {
        id: "limitation-of-liability",
        heading: "5. Availability, Disclaimers & Liability",
        paragraphs: [
          "WorkComposer is provided on an \"as is\" and \"as available\" basis. While we strive for continuous availability and accurate synchronization between desktop agents and the cloud dashboard, uninterrupted operation is not guaranteed.",
          "To the maximum extent permitted by law, WorkComposer is not liable for indirect, incidental, special, or consequential damages arising from use of the service.",
        ],
      },
      {
        id: "termination-contact",
        heading: "6. Changes, Termination & Contact",
        paragraphs: [
          "We may update these terms as the platform evolves. Continued use after updated terms take effect constitutes acceptance of the revised terms.",
          `For questions regarding these Terms and Conditions, contact us at ${LEGAL_CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
  {
    slug: "privacy-policy",
    href: "/legal/privacy-policy",
    title: "Privacy Policy",
    shortTitle: "Privacy Policy",
    summary:
      "How WorkComposer collects, uses, secures, and manages personal and workspace activity data across the web app and desktop agent.",
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    lastUpdated: LEGAL_EFFECTIVE_DATE,
    contactEmail: LEGAL_CONTACT_EMAIL,
    callout: {
      title: "Transparency First",
      text: "Workspace administrators control optional capture settings—such as screenshot capture, blurring, app/URL tracking, and IP/location logging—through organization and per-user settings.",
    },
    sections: [
      {
        id: "data-collected",
        heading: "1. Information We Collect",
        paragraphs: [
          "Depending on workspace configuration and how you interact with WorkComposer, we may process:",
        ],
        bullets: [
          "Account & profile details (name, work email, avatar, team, role, timezone).",
          "Time-tracking records (work sessions, breaks, manual time requests, project and task assignments).",
          "Desktop telemetry when enabled by your organization (keyboard/mouse activity scores, active application names, window titles, browser URLs, and optional screenshots with configurable blur levels).",
          "Device & security metadata (device identifier, OS platform, app version, IP address, login timestamps, and audit logs).",
        ],
      },
      {
        id: "how-we-use-data",
        heading: "2. How We Use Information",
        bullets: [
          "Provide accurate time tracking, attendance summaries, productivity reports, and project analytics.",
          "Authenticate sessions, enforce role-based access controls, prevent fraud, and maintain audit logs.",
          "Deliver requested email reports, task notifications, manual-time approval alerts, and desktop release updates.",
          "Operate, troubleshoot, and improve platform reliability and desktop agent synchronization.",
        ],
      },
      {
        id: "sharing-processors",
        heading: "3. Data Sharing & Subprocessors",
        paragraphs: [
          "We do not sell personal data. Information may be processed by vetted infrastructure providers strictly to deliver the service—such as cloud hosting, databases, media storage, transactional email delivery, payment billing, and optional third-party integrations you explicitly connect (e.g., Jira, Asana, BambooHR, or Keka).",
        ],
      },
      {
        id: "security-retention",
        heading: "4. Security & Data Retention",
        paragraphs: [
          "We apply technical and organizational safeguards including encrypted transport (TLS), hashed passwords, tenant-scoped access isolation, CSRF protection, and role-based permission checks. Workspace data is retained while the organization account remains active or as required by applicable law and customer retention requests.",
        ],
      },
      {
        id: "user-rights",
        heading: "5. Your Rights & Choices",
        paragraphs: [
          "Depending on your jurisdiction, you may request access to, correction of, export of, or deletion of personal data associated with your account. Organization members should first contact their workspace administrator for data governed by their employer's account.",
          `Privacy inquiries may be sent to ${LEGAL_CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
  {
    slug: "cookie-policy",
    href: "/legal/cookie-policy",
    title: "Cookie Policy",
    shortTitle: "Cookie Policy",
    summary:
      "Details on the cookies, local storage entries, and similar browser technologies used by WorkComposer to keep sessions secure and remember preferences.",
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    lastUpdated: LEGAL_EFFECTIVE_DATE,
    contactEmail: LEGAL_CONTACT_EMAIL,
    sections: [
      {
        id: "what-are-cookies",
        heading: "1. What Are Cookies & Local Storage?",
        paragraphs: [
          "Cookies are small text files stored by your browser when you visit a website. WorkComposer also uses browser local storage and secure desktop storage where needed to maintain reliable authentication and user interface preferences.",
        ],
      },
      {
        id: "cookie-categories",
        heading: "2. Categories of Cookies We Use",
        bullets: [
          "Strictly Necessary Cookies: Session authentication tokens (accessToken, refreshToken) and CSRF protection tokens (csrfToken) required to sign in securely and submit state-changing requests.",
          "Preference & Functional Storage: Light/dark theme choice, selected report timezone, active timer bar visual theme, sidebar/tab states, and UI filter preferences.",
          "Security & Anti-Abuse: Technologies used to protect signup, login, and password-reset endpoints against automated abuse (such as Google reCAPTCHA where enabled).",
        ],
      },
      {
        id: "managing-cookies",
        heading: "3. Managing Cookies",
        paragraphs: [
          "Most browsers allow you to block or delete cookies via privacy settings. Please note that disabling strictly necessary authentication or CSRF cookies will prevent signing in or saving changes inside the WorkComposer dashboard.",
        ],
      },
      {
        id: "cookie-contact",
        heading: "4. Updates & Contact",
        paragraphs: [
          "We may revise this Cookie Policy to reflect operational or regulatory changes.",
          `Questions about our cookie practices can be directed to ${LEGAL_CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
  {
    slug: "agreements",
    href: "/legal/agreements",
    title: "Agreements",
    shortTitle: "Agreements",
    summary:
      "Overview of WorkComposer's Data Processing Addendum (DPA), Acceptable Use Policy, and customer-side monitoring compliance commitments.",
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    lastUpdated: LEGAL_EFFECTIVE_DATE,
    contactEmail: LEGAL_CONTACT_EMAIL,
    callout: {
      title: "Enterprise & DPA Requests",
      text: `To request a countersigned Data Processing Addendum or custom security review documentation, contact ${LEGAL_CONTACT_EMAIL}.`,
    },
    sections: [
      {
        id: "dpa-overview",
        heading: "1. Data Processing Overview (DPA)",
        paragraphs: [
          "When an organization uses WorkComposer to process employee or contractor personal data, the organization acts as the data controller (or business) and WorkComposer acts as the data processor (or service provider) acting solely on documented instructions through workspace configuration and support requests.",
        ],
        bullets: [
          "Purpose Limitation: Personal data is processed only to deliver, secure, and support the WorkComposer platform.",
          "Confidentiality & Access Control: Access is restricted using strict organization tenant boundaries and role-based permissions.",
          "Breach Notification: WorkComposer will notify affected customers without undue delay after confirming a personal data breach impacting their workspace.",
        ],
      },
      {
        id: "acceptable-use",
        heading: "2. Acceptable Use Policy",
        paragraphs: [
          "Customers and end users agree not to misuse WorkComposer services. Prohibited activities include:",
        ],
        bullets: [
          "Installing monitoring agents on devices without proper authorization or required legal notice.",
          "Attempting to bypass authentication, tenant isolation, rate limits, or security controls.",
          "Reverse engineering, disrupting infrastructure stability, or using the API to transmit malicious payloads.",
          "Using the platform in violation of applicable employment, privacy, wiretapping, or data protection laws.",
        ],
      },
      {
        id: "third-party-integrations",
        heading: "3. Third-Party Integrations & Exports",
        paragraphs: [
          "When workspace administrators connect external integrations (such as project-management or HR systems) or export CSV/ZIP reports, data transferred to those destinations becomes subject to the third party's terms and the customer's own storage controls.",
        ],
      },
      {
        id: "agreements-contact",
        heading: "4. Contact Legal",
        paragraphs: [
          `For Data Processing Addendums, compliance questionnaires, or agreement inquiries, email ${LEGAL_CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
];

export function getLegalDocument(slug: LegalDocSlug): LegalDocument {
  const doc = LEGAL_DOCUMENTS.find((item) => item.slug === slug);
  if (!doc) {
    throw new Error(`Unknown legal document slug: ${slug}`);
  }
  return doc;
}

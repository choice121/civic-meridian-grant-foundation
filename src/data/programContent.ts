import type { FundingCategory } from '../types/grant';

export interface SupportedPurposeItem {
  index: string;
  title: FundingCategory;
  shortTitle: string;
  description: string;
  exampleUses: string;
}

export const SUPPORTED_PURPOSES: SupportedPurposeItem[] = [
  {
    index: '01',
    title: 'Housing Stability & Expenses',
    shortTitle: 'Housing Stability',
    description: 'Prevent displacement and establish steady housing with funds toward rent arrears, mortgage relief, deposits, or critical home repairs.',
    exampleUses: 'Past-due rent · Security deposits · Essential roof or heating repairs',
  },
  {
    index: '02',
    title: 'Outstanding Bills & Financial Relief',
    shortTitle: 'Outstanding Bills',
    description: 'Resolve accumulated utility balances, medical bills, or overdue household obligations that stand in the way of monthly recovery.',
    exampleUses: 'Electric & water arrears · Out-of-pocket medical bills · Past-due balances',
  },
  {
    index: '03',
    title: 'Transportation & Vehicle Needs',
    shortTitle: 'Transportation',
    description: 'Maintain dependable access to work, school, and healthcare through major vehicle repairs or replacement of essential commuting transit.',
    exampleUses: 'Transmission or brake repair · Reliable commuter vehicle · Insurance & registration',
  },
  {
    index: '04',
    title: 'Education, Training & Career',
    shortTitle: 'Education & Career',
    description: 'Invest in tuition, trade certifications, licensing exams, or study materials that expand long-term household earning power.',
    exampleUses: 'Trade school tuition · Nursing or CDL licensing · Course materials & childcare',
  },
  {
    index: '05',
    title: 'Small Business Launch or Expansion',
    shortTitle: 'Small Business',
    description: 'Equip an independent venture with essential tools, workspace stabilization, inventory, or licensing to sustain local income.',
    exampleUses: 'Commercial equipment · Storefront lease bridge · Permits & working capital',
  },
  {
    index: '06',
    title: 'Family & Household Needs',
    shortTitle: 'Family & Household',
    description: 'Support essential caretaking needs including childcare continuity, accessibility adaptations, and core household furnishings.',
    exampleUses: 'Childcare bridge · Mobility modifications · Essential appliances',
  },
  {
    index: '07',
    title: 'Emergency Financial Situation',
    shortTitle: 'Emergency Relief',
    description: 'Bridge sudden, unforeseen disruptions such as severe illness, bereavement expenses, loss of primary income, or property damage.',
    exampleUses: 'Unplanned medical leave · Emergency bridge funds · Urgent safety repairs',
  },
  {
    index: '08',
    title: 'Relocation & Rebuilding',
    shortTitle: 'Relocation & Rebuilding',
    description: 'Transition safely into a new residence or rebuild after severe weather, unsafe living conditions, or major life displacement.',
    exampleUses: 'Moving logistics · First months of rent · Utility setup & core furnishings',
  },
  {
    index: '09',
    title: 'Personal Development & Advancement',
    shortTitle: 'Life Advancement',
    description: 'Pursue concrete milestones that strengthen personal independence, long-term resilience, and economic mobility.',
    exampleUses: 'Accredited workshops · Assistive technology · Work-readiness tools',
  },
  {
    index: '10',
    title: 'Other Meaningful Purpose',
    shortTitle: 'Other Needs',
    description: 'Present a well-reasoned financial need or turning-point opportunity not captured above, explained directly in your own words.',
    exampleUses: 'Unique hardship circumstances · Multi-part stability plans',
  },
];

export const APPLICANT_JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Explore the Grant',
    summary: 'Review our single flagship funding program ($10,000–$50,000), eligible purposes, and straightforward documentation checklist.',
  },
  {
    step: '02',
    title: 'Create an Account',
    summary: 'Register securely in under two minutes so your application progress saves automatically and you can return anytime.',
  },
  {
    step: '03',
    title: 'Complete the Application',
    summary: 'Move through seven clear, mobile-friendly sections sharing your household circumstances, requested amount, and optional supporting files.',
  },
  {
    step: '04',
    title: 'Submit the Application',
    summary: 'Review every entry, certify accuracy, and receive your unique reference number immediately upon submission.',
  },
  {
    step: '05',
    title: 'Follow the Review Process',
    summary: 'Our program officers evaluate complete applications with a target decision or clear verification update within 24 hours.',
  },
  {
    step: '06',
    title: 'Receive a Decision',
    summary: 'You are notified by email and inside your Applicant Portal when your application is approved or if additional details are needed.',
  },
  {
    step: '07',
    title: 'Complete the Award Process',
    summary: 'If selected, sign your award agreement, confirm bank transfer or physical check delivery, and track disbursement through completion.',
  },
];

export interface FaqItem {
  id: string;
  category: 'Program Basics' | 'Eligibility' | 'Application & Review' | 'Payments & Awards';
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Program Basics',
    question: 'Is this a loan or a grant that has to be repaid?',
    answer: 'Civic Meridian awards direct cash grants, not loans. There are no interest charges, no credit score requirements, no application fees, and no repayment obligation.',
  },
  {
    id: 'faq-2',
    category: 'Program Basics',
    question: 'How much funding can an individual request?',
    answer: 'Applicants may request between $10,000 and $50,000 under our single national grant program. Your requested figure should reflect realistic, documented costs tied to your stability or advancement plan.',
  },
  {
    id: 'faq-3',
    category: 'Program Basics',
    question: 'Is the Civic Meridian grant open year-round?',
    answer: 'Yes. We accept applications throughout the calendar year across all 50 states and the District of Columbia. There are no seasonal lotteries or narrow cohort deadlines.',
  },
  {
    id: 'faq-4',
    category: 'Eligibility',
    question: 'Who is eligible to apply?',
    answer: 'Individuals aged 18 or older currently residing in the United States who are experiencing documented financial hardship or pursuing a concrete, meaningful advancement milestone may apply.',
  },
  {
    id: 'faq-5',
    category: 'Eligibility',
    question: 'Can self-employed individuals, students, or caregivers apply?',
    answer: 'Yes. Employment status does not disqualify applicants. You may document income via recent bank summaries, invoices, benefit letters, tax returns, or explain temporary loss of earnings.',
  },
  {
    id: 'faq-6',
    category: 'Eligibility',
    question: 'What purposes qualify for direct grant assistance?',
    answer: 'Eligible uses include housing stability, outstanding bills, transportation needs, education or career training, small business equipment or launch costs, family and household needs, emergencies, relocation, and other well-reasoned life improvements.',
  },
  {
    id: 'faq-7',
    category: 'Application & Review',
    question: 'Can I save my application and finish it later on my phone or computer?',
    answer: 'Yes. Every step of our seven-part application autosaves to your account. You can begin on a mobile phone, pause whenever needed, and resume seamlessly from any device without losing entered details.',
  },
  {
    id: 'faq-8',
    category: 'Application & Review',
    question: 'What supporting documents should I prepare?',
    answer: 'Helpful materials include a landlord rent ledger, past-due utility or medical statements, repair quotes, school bursar invoices, business equipment estimates, or brief hardship verification letters (PDF, PNG, or JPG up to 5 MB each).',
  },
  {
    id: 'faq-9',
    category: 'Application & Review',
    question: 'How long does the review process take?',
    answer: 'For complete and verifiable applications, our review team targets a decision or a clear verification update within 24 hours of submission. Complex requests needing follow-up documentation will show exact next steps inside your portal.',
  },
  {
    id: 'faq-10',
    category: 'Application & Review',
    question: 'How do I track my application status?',
    answer: 'Sign in to the Applicant Portal using your registered email address. Your dashboard displays your unique reference number (CMGF-2026-XXXXX), real-time status timeline, uploaded documents, messages, and any open information requests.',
  },
  {
    id: 'faq-11',
    category: 'Application & Review',
    question: 'If my application is not approved, can I reapply later?',
    answer: 'Yes. Applicants who are not approved may submit a fresh application after 90 days, particularly if household circumstances change or stronger supporting documentation becomes available.',
  },
  {
    id: 'faq-12',
    category: 'Payments & Awards',
    question: 'How are approved grant funds delivered?',
    answer: 'Approved recipients choose between direct bank transfer (ACH) to a U.S. checking or savings account, or a physical check mailed via tracked USPS Priority Mail to their verified residential address.',
  },
  {
    id: 'faq-13',
    category: 'Payments & Awards',
    question: 'How soon after approval is payment sent?',
    answer: 'Once you sign your electronic award agreement and submit verified payment details, ACH transfers typically settle within 2–3 business days, and physical checks arrive within 5–7 business days.',
  },
  {
    id: 'faq-14',
    category: 'Payments & Awards',
    question: 'Is there any fee to receive a grant or submit an application?',
    answer: 'Never. Civic Meridian Grant Foundation does not charge application fees, processing fees, release fees, or tax-withholding transfers to claim an approved award.',
  },
];

export interface PolicyPageContent {
  slug: string;
  eyebrow: string;
  title: string;
  updatedAt: string;
  summary: string;
  sections: { heading: string; body: string[] }[];
}

export const POLICY_PAGES: Record<string, PolicyPageContent> = {
  privacy: {
    slug: 'privacy',
    eyebrow: 'Legal & Privacy',
    title: 'Privacy Policy',
    updatedAt: 'December 2026',
    summary: 'How Civic Meridian Grant Foundation collects, safeguards, limits, and retains applicant information throughout the grant lifecycle.',
    sections: [
      {
        heading: 'Information We Collect',
        body: [
          'When you create an applicant account or submit a grant application, we collect only the details necessary to verify eligibility, evaluate your request, communicate decisions, and complete approved disbursements. This includes identity details, contact information, household financial disclosures, supporting documents you choose to upload, and payment routing details submitted after award approval.',
          'We never sell, rent, or trade personal applicant data to advertisers, data brokers, or third-party lenders.',
        ],
      },
      {
        heading: 'How Information Is Protected',
        body: [
          'All communication occurs over encrypted HTTPS connections. Access to applicant records inside our administration workspace is restricted to authorized program officers under role-based access controls, with every review and status change logged in an internal audit trail.',
          'Sensitive bank transfer details are masked in user interfaces so full routing and account numbers are never exposed in routine dashboard views or email notifications.',
        ],
      },
      {
        heading: 'Retention & Applicant Rights',
        body: [
          'You may inspect your submitted records inside the Applicant Portal at any time, update your contact preferences, or request deletion of unsubmitted draft applications. Awarded grant records are retained strictly as required for financial stewardship, audit verification, and regulatory compliance.',
        ],
      },
    ],
  },
  terms: {
    slug: 'terms',
    eyebrow: 'Legal & Terms',
    title: 'Terms and Conditions',
    updatedAt: 'December 2026',
    summary: 'Program participation terms governing website usage, application truthfulness, grant review discretion, and award disbursement.',
    sections: [
      {
        heading: 'Direct Grant Nature',
        body: [
          'Civic Meridian Grant Foundation administers one direct cash grant program ($10,000–$50,000). Submission of an application does not guarantee funding, and no application fee or purchase is ever required.',
        ],
      },
      {
        heading: 'Accuracy of Submissions',
        body: [
          'Applicants certify that all statements, financial disclosures, cost estimates, and uploaded supporting documents are truthful and accurate to the best of their knowledge. Material misrepresentation may result in disqualification or withdrawal of an uncommitted award.',
        ],
      },
      {
        heading: 'Award Acceptance & Disbursement',
        body: [
          'Approved applicants must accept the written award agreement in the Applicant Portal and supply verifiable bank transfer or physical check mailing details within 30 days of approval notification to prevent award expiration.',
        ],
      },
    ],
  },
  guidelines: {
    slug: 'guidelines',
    eyebrow: 'Program Standards',
    title: 'Grant Program Guidelines',
    updatedAt: 'December 2026',
    summary: 'Evaluation criteria, allowable expenditure principles, documentation expectations, and ethical stewardship standards for all applicants.',
    sections: [
      {
        heading: 'Single Flagship Program Structure',
        body: [
          'Every grant application is evaluated through one unified framework covering hardship recovery and life advancement requests ranging from $10,000 to $50,000. We do not rank applicants against crowdfunding popularity or credit scores.',
        ],
      },
      {
        heading: 'Evaluation Criteria',
        body: [
          'Program officers evaluate three balanced pillars: (1) Verified Eligibility — U.S. adult residency and truthful submission; (2) Demonstrated Need or Purpose — clear context explaining current challenges or advancement opportunity; and (3) Grounded Use of Funds — itemized cost estimates aligned with realistic, meaningful outcomes.',
        ],
      },
      {
        heading: 'Expected Review Timeline',
        body: [
          'Complete applications submitted with clear documentation are targeted for a decision or clear verification update within 24 hours. Applications requiring additional records pause the decision clock while the applicant replies inside the portal.',
        ],
      },
    ],
  },
  'application-info': {
    slug: 'application-info',
    eyebrow: 'Preparation Guide',
    title: 'Application Information',
    updatedAt: 'December 2026',
    summary: 'A practical overview of every section in our seven-step application so you can gather details calmly before you start.',
    sections: [
      {
        heading: 'Seven Clear Sections',
        body: [
          'The online application collects: (1) Personal Information, (2) Financial Circumstances, (3) Reason for Applying, (4) Funding Request with itemized estimates, (5) Supporting Information uploads, (6) Payment Preference (bank transfer or physical check), and (7) Final Review and Certification.',
        ],
      },
      {
        heading: 'Estimated Completion Time',
        body: [
          'Most applicants finish in 15 to 20 minutes. Every step autosaves to your account, allowing you to start on a mobile device, step away to locate a document, and pick up precisely where you left off.',
        ],
      },
      {
        heading: 'File Formats & Privacy',
        body: [
          'Supporting documents may be uploaded in PDF, PNG, JPG, or WebP format up to 5 MB per file. If you cannot locate a document right away, you may submit with available materials and respond promptly if a reviewer requests follow-up verification.',
        ],
      },
    ],
  },
  accessibility: {
    slug: 'accessibility',
    eyebrow: 'Commitment to Access',
    title: 'Accessibility Statement',
    updatedAt: 'December 2026',
    summary: 'Our standards and practical assistance channels ensuring every U.S. resident can read, navigate, and submit an application independently.',
    sections: [
      {
        heading: 'Digital Accessibility Standards',
        body: [
          'Civic Meridian Grant Foundation designs its public pages, application wizard, and applicant portal to align with WCAG 2.1 Level AA guidance—including high-contrast typography, clear keyboard focus indicators, descriptive form labels, semantic headings, and reduced-motion support.',
        ],
      },
      {
        heading: 'Direct Application Assistance',
        body: [
          'If you encounter any barrier using a screen reader, mobile device, or assistive technology, please reach our applicant support desk at (800) 555-0194 or grants@civicmeridian.org (Monday–Friday, 8:00 AM – 6:00 PM ET). Program specialists can assist with alternative formats or guided submission support.',
        ],
      },
    ],
  },
  support: {
    slug: 'support',
    eyebrow: 'Applicant Care',
    title: 'Contact and Support',
    updatedAt: 'December 2026',
    summary: 'Dedicated support channels for applicants preparing a submission, tracking a reference number, or finalizing an approved grant award.',
    sections: [
      {
        heading: 'Support Desk Hours',
        body: [
          'Our applicant assistance team operates Monday through Friday, 8:00 AM to 6:00 PM Eastern Time. Email inquiries submitted after hours receive a response on the next business day.',
        ],
      },
      {
        heading: 'Checking Status Faster',
        body: [
          'Before emailing or calling, please keep your application reference number (e.g., CMGF-2026-10482) handy so a specialist can locate your file immediately. The fastest way to inspect real-time updates or respond to document requests is directly inside your Applicant Portal.',
        ],
      },
      {
        heading: 'Mailing Address',
        body: [
          'Civic Meridian Grant Foundation · Attn: Applicant Support · 1420 Meridian Plaza, Suite 400 · Washington, DC 20005 · Toll-Free: (800) 555-0194 · Email: grants@civicmeridian.org',
        ],
      },
    ],
  },
};

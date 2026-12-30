// The partner type for consultancies, agencies and system integrators. It was called "Services" before; old rows and old links still work.
export const TYPE_CONSULTING = "Consulting and implementation";
export const OLD_TYPE_SERVICES = "Services";
export const normType = (t: string) => (t === OLD_TYPE_SERVICES ? TYPE_CONSULTING : t);
export const TYPES = ["Reseller", "Referral", "Technology", TYPE_CONSULTING, "MSP", "OEM or white label"];
export const CATEGORIES = [
  "Payments", "Billing and subscriptions", "Buy now, pay later", "Fraud, risk and compliance", "Identity and KYC",
  "Banking as a service and card issuing", "Core and digital banking", "Open banking and financial data",
  "Spend management and AP", "Finance and accounting software", "Payroll and HR",
  "Customer service and contact center", "Conversational and voice AI", "Sales and CRM",
  "Cloud and infrastructure", "Cybersecurity", "Data and analytics",
  "IT management and DevOps", "Low-code and collaboration", "Content and digital experience",
  "Marketing tech", "Ecommerce", "Construction, real estate and field operations", "Life sciences and healthcare",
  "Foundation models and APIs", "AI agents and automation", "AI infrastructure and MLOps",
  "Vector databases and data for AI", "AI security and governance", "AI integrators and consultancies",
];
export const ISSUES = [
  "The link is broken or wrong", "The terms are out of date", "The category or type is wrong",
  "The program no longer exists", "Something else",
];
export const FOUND_US = ["Google or other search", "An AI tool such as ChatGPT or Claude", "LinkedIn", "Someone recommended it", "Another directory or list", "Other"];
export const GOALS = ["Find more partners", "Get more visibility and leads", "See how our program compares", "Just to be listed", "Other"];
export type Kind = "submit" | "claim";

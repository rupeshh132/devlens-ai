import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { PublicLayout } from "@/layouts/PublicLayout";
import { cn } from "@/lib/utils";

const OFFICIAL_CONTACT_EMAIL = "preplens.in@gmail.com";

const POLICY_TABS = [
  { title: "Privacy Policy", label: "Privacy Policy", to: "/privacy" },
  { title: "Terms of Service", label: "Terms & Conditions", to: "/terms" },
  { title: "Refund & Cancellation Policy", label: "Refund Policy", to: "/refund" },
  { title: "Disclaimer", label: "Disclaimer", to: "/disclaimer" },
  { title: "Cookie Policy", label: "Cookie Policy", to: "/cookies" },
];

const privacyContent = `
# Privacy Policy

**Effective Date: ${new Date().toISOString().split("T")[0]}**

Your privacy is important to us. It is PrepLens's policy to respect your privacy regarding any information we may collect from you across our website, [https://preplens.in](https://preplens.in), including both **PrepLens Learn** (Student Portal) and the **PrepLens Developer Suite**.

## 1. Information We Collect

### Account & Profile Information
When you register for PrepLens Learn or the Developer Suite, we may collect:
- Name and email address (via email/OTP or Google/GitHub OAuth)
- Academic target class or exam goal (e.g., Class 9–12, NEET UG, JEE)
- Optional phone/WhatsApp number for study plan reminders and support

### GitHub Repository Analysis (Transient Processing)
When developers connect GitHub over OAuth for repository audits, PrepLens inspects code modularity and architecture **transiently in-memory**. We do not permanently store proprietary source code or use your private repositories to train external AI models.

### Usage & Learning Progress Data
We store quiz attempts, Mistake Locker items, streaks, leaderboard XP, and track completion progress strictly to power your personal study experience.

## 2. Payments & Security
All paid passes and Career Track enrollments are processed securely via **Razorpay**. PrepLens does not store full card numbers or UPI PINs on our servers.

## 3. Contact Us
If you have any questions regarding privacy or wish to request data deletion, please email us at [${OFFICIAL_CONTACT_EMAIL}](mailto:${OFFICIAL_CONTACT_EMAIL}).
`;

const termsContent = `
# Terms & Conditions

**Effective Date: ${new Date().toISOString().split("T")[0]}**

By accessing [https://preplens.in](https://preplens.in), you agree to be bound by these Terms & Conditions and all applicable laws of India.

## 1. Dual-Wing Platform Access
- **PrepLens Learn** provides structured CBSE/NCERT chapters, Smart PYQs, mock tests, Mistake Locker drills, and study plans for students.
- **Developer Suite** provides GitHub code audits, ATS resume matching, AI technical interviews, and 12 mentored Career Tracks.

## 2. Acceptable Use & Account Integrity
- Accounts are for individual learner use only; sharing paid accounts, scraping question banks, or automating leaderboard XP via bots is strictly prohibited.
- Verified leaderboard cash prizes (₹2,100 / ₹1,100 / ₹500) are subject to fair-play verification and active Premium eligibility rules.

## 3. Capstone Review & Certificates
Developer Virtual Internship certificates require genuine capstone repository submissions. Admin reviewers provide actionable feedback within 48 hours and reserve the right to reject plagiarized or incomplete submissions until corrected.

## 4. Contact
For account, billing, or compliance inquiries, reach out to [${OFFICIAL_CONTACT_EMAIL}](mailto:${OFFICIAL_CONTACT_EMAIL}).
`;

const refundContent = `
# Refund & Cancellation Policy

**Effective Date: ${new Date().toISOString().split("T")[0]}**

PrepLens offers free guest exploration and free tier access across both portals so learners can evaluate the platform thoroughly before purchasing any paid plan.

## 1. Paid Plans Covered
- **Student Annual Passes** (PrepLens Learn — ₹999 to ₹1,499 per academic year)
- **Developer Career Tracks** (₹999 per individual track)
- **Developer Pro Membership** (₹499/month or ₹3,999/year)

## 2. Eligibility for Refunds
Because digital study materials, Smart PYQ vaults, AI credits, and track modules unlock immediately upon payment, purchases are generally non-refundable once accessed. However, **full refunds are issued** in the following verified cases:
1. **Duplicate Payment / Accidental Double Charge**: Automatic or verified refund of the duplicate transaction.
2. **Failed Provisioning / Technical Defect**: If payment was deducted via Razorpay and access was not activated or a blocking platform defect cannot be resolved by our support team within 48 hours of reporting.
3. **Unaccessed Cancellation Request**: Requests raised within **48 hours of purchase** where paid modules, mock tests, or AI audits have not been consumed.

## 3. Subscription Cancellation
Monthly or annual plans do not auto-trap users with hidden cancellation fees. You may request cancellation anytime before renewal by writing to [${OFFICIAL_CONTACT_EMAIL}](mailto:${OFFICIAL_CONTACT_EMAIL}).

## 4. Refund Processing Timeline
Approved refunds are processed back to the original UPI/card/bank source via Razorpay within **5–7 business days**. To request a review, email your registered account email and Razorpay Payment ID to [${OFFICIAL_CONTACT_EMAIL}](mailto:${OFFICIAL_CONTACT_EMAIL}).
`;

const disclaimerContent = `
# Disclaimer

**Effective Date: ${new Date().toISOString().split("T")[0]}**

## 1. Educational Purpose & Official Examination Bodies
PrepLens Learn is an independent digital learning platform. **PrepLens is not affiliated with, endorsed by, or officially connected to CBSE, NCERT, NTA (National Testing Agency), NMC, or any IIT/AIIMS institution.** Previous Year Questions (PYQs), marking schemes, and syllabus maps are compiled strictly for educational practice and exam preparation.

## 2. Results, Scores & Career Outcomes
While PrepLens tools (Mistake Locker, Smart PYQs, Self-Healing Study Plans, GitHub Audits, and Career Tracks) are designed to improve preparation discipline and engineering quality, **PrepLens does not guarantee specific board percentages, NEET/JEE ranks, or job placements.** Outcomes depend on consistent individual effort.

## 3. AI-Assisted Explanations & Code Feedback
AI doubt explanations, ATS resume suggestions, and technical mock interview feedback are assistive tools. Students and developers should verify critical exam guidelines or production security decisions against official documentation and human review.

## 4. Questions or Corrections
Spotted an error in a question, answer key, or evaluation report? Please report it immediately to [${OFFICIAL_CONTACT_EMAIL}](mailto:${OFFICIAL_CONTACT_EMAIL}).
`;

const cookieContent = `
# Cookie Policy

**Effective Date: ${new Date().toISOString().split("T")[0]}**

We use cookies and local browser storage to keep your PrepLens workspace fast, secure, and personalized on [https://preplens.in](https://preplens.in).

## How We Use Cookies & Storage
- **Authentication & Security**: To keep you securely signed in across sessions and validate OAuth callbacks.
- **Exam Goal & Study Preferences**: To remember your selected class/exam goal (Class 9–12, NEET UG, JEE) and Focus Timer preferences.

## Managing Preferences
You can clear or restrict cookies anytime through your browser settings. Note that disabling essential session tokens may log you out of protected student or developer dashboards.

For questions, contact [${OFFICIAL_CONTACT_EMAIL}](mailto:${OFFICIAL_CONTACT_EMAIL}).
`;

export function LegalPage({ title }: { title: string }) {
  const content =
    title === "Privacy Policy"
      ? privacyContent
      : title === "Terms of Service"
        ? termsContent
        : title === "Refund & Cancellation Policy"
          ? refundContent
          : title === "Disclaimer"
            ? disclaimerContent
            : title === "Cookie Policy"
              ? cookieContent
              : `# ${title}\n\nFor assistance, contact [${OFFICIAL_CONTACT_EMAIL}](mailto:${OFFICIAL_CONTACT_EMAIL}).`;

  return (
    <PublicLayout>
      <div className="bg-[#FBF9F5] border-b border-[#E6E3DC] py-6">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
          <div className="flex flex-wrap items-center gap-2">
            {POLICY_TABS.map((tab) => {
              const isActive = tab.title === title;
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors",
                    isActive
                      ? "bg-[#16325C] text-white shadow-2xs"
                      : "bg-white border border-[#DCE5EC] text-[#16325C] hover:border-brand-coral hover:text-brand-coral"
                  )}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 py-12 md:py-16 max-w-4xl">
        <div className="bg-white rounded-3xl border border-[#DCE5EC] p-6 sm:p-10 shadow-2xs">
          <div className="prose prose-slate prose-brand prose-headings:font-serif prose-headings:text-brand-navy prose-headings:leading-[1.3] prose-p:leading-[1.7] prose-a:text-brand-coral hover:prose-a:text-brand-coral/80 max-w-none">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

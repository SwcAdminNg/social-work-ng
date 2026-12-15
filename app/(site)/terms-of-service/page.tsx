import { TermsHero } from "@/components/terms/TermsHero";
import { TermsContent } from "@/components/terms/TermsContent";

export const metadata = {
  title: "Terms and Conditions | Social Work Nigeria",
  description: "The terms that apply to the Social Work Consultancy Ltd learning platform, including refunds, acceptable use and academic integrity.",
};

export default function TermsOfServicePage() {
  return (
    <div className="w-full bg-white dark:bg-[#0a0a0a] flex flex-col">
      <TermsHero />
      <TermsContent />
    </div>
  );
}

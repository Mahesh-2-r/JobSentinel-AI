import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ShieldCheck } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Logo } from '@/components/common/Logo';
import { InfoModal } from '@/components/common/InfoModal';

const LEGAL_CONTENT = {
  privacy: {
    title: 'Privacy Policy (Demo Platform)',
    body: [
      'ScamShield AI currently operates as a client-side demonstration frontend. Submitted opportunity text, analysis history, and saved items are stored locally in your browser via localStorage.',
      'No personal credentials, resumes, or financial records are transmitted to external servers in this demo environment. Do not enter sensitive personal data such as Aadhaar, PAN, SSN, or banking credentials into any public form.',
    ],
  },
  terms: {
    title: 'Terms of Service (Demo Notice)',
    body: [
      'Risk scores and indicator cards produced by ScamShield AI are indicative heuristic signals intended to assist students and job seekers in spotting common recruitment fraud patterns.',
      'A low-risk score does not guarantee that an employer or job offer is genuine, nor does a high-risk score constitute legal proof of fraud. Always verify employers independently through official registries and career portals.',
    ],
  },
  contact: {
    title: 'Contact ScamShield AI',
    body: [
      'For hackathon demonstrations, security feedback, or academic collaboration inquiries, reach the team through our Support Center.',
      'Support Email (Demo): security-demo@scamshield-ai.example.org',
    ],
  },
};

export function Footer() {
  const [modalKey, setModalKey] = useState(null);
  const modalData = modalKey ? LEGAL_CONTENT[modalKey] : null;

  return (
    <footer className="border-t border-[#8F9FA6]/16 bg-[#06080B] text-[#F2F6F5] relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2 space-y-4">
            <Logo size="md" showTagline />
            <p className="text-sm text-[#8F9FA6] max-w-sm leading-relaxed">
              Your First Line of Defense Against Recruitment Fraud. Built to help students and
              job seekers evaluate suspicious opportunities with transparent risk indicators.
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-[#8F9FA6]">
              <ShieldCheck className="w-4 h-4 text-[#2EF2B8]" />
              <span>Indicative fraud detection — verify employers independently</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#F2F6F5] mb-4">
              Product
            </h4>
            <ul className="space-y-2.5 text-sm text-[#8F9FA6]">
              <li>
                <Link to="/dashboard" className="hover:text-[#2EF2B8] transition-colors">
                  Overview Dashboard
                </Link>
              </li>
              <li>
                <Link to="/analyze" className="hover:text-[#2EF2B8] transition-colors">
                  Check a Job
                </Link>
              </li>
              <li>
                <Link to="/history" className="hover:text-[#2EF2B8] transition-colors">
                  Scan History
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-[#2EF2B8] transition-colors">
                  Saved Jobs
                </Link>
              </li>
              <li>
                <Link to="/report" className="hover:text-[#2EF2B8] transition-colors">
                  Report a Scam
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#F2F6F5] mb-4">
              Resources
            </h4>
            <ul className="space-y-2.5 text-sm text-[#8F9FA6]">
              <li>
                <Link to="/awareness" className="hover:text-[#2EF2B8] transition-colors">
                  Scam Awareness Hub
                </Link>
              </li>
              <li>
                <Link to="/support" className="hover:text-[#2EF2B8] transition-colors">
                  Help &amp; Support Center
                </Link>
              </li>
              <li>
                <a href="/#features" className="hover:text-[#2EF2B8] transition-colors">
                  Detection Capabilities
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-[#2EF2B8] transition-colors">
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#F2F6F5] mb-4">
              Contact &amp; Legal
            </h4>
            <ul className="space-y-2.5 text-sm text-[#8F9FA6]">
              <li>
                <button
                  type="button"
                  onClick={() => setModalKey('contact')}
                  className="inline-flex items-center gap-1.5 hover:text-[#2EF2B8] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setModalKey('privacy')}
                  className="hover:text-[#2EF2B8] transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setModalKey('terms')}
                  className="hover:text-[#2EF2B8] transition-colors"
                >
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8 bg-[#8F9FA6]/16" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#586972]">
          <p>© {new Date().getFullYear()} ScamShield AI. Prototype Platform for Recruitment Safety.</p>
          <p>Midnight Mint Intelligence UI · FastAPI &amp; ML Ready</p>
        </div>
      </div>

      <InfoModal
        isOpen={Boolean(modalData)}
        onClose={() => setModalKey(null)}
        title={modalData?.title || ''}
      >
        <div className="space-y-3 text-sm text-[#8F9FA6] leading-relaxed">
          {modalData?.body.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </InfoModal>
    </footer>
  );
}

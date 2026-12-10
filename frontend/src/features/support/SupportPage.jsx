import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Flag, HelpCircle, LifeBuoy, Mail, Send, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { FormInput, FormTextarea } from '@/components/common/FormControls';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { SUPPORT_FAQS } from '@/domain/mockData';
import { useApp } from '@/app/providers/AppProvider';

export function SupportPage() {
  const { addReport } = useApp();
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [reportCompany, setReportCompany] = useState('');
  const [reportDetails, setReportDetails] = useState('');

  const handleSupportSubmit = (e) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportMessage.trim()) {
      toast.error('Please enter both a subject and message.');
      return;
    }
    setSupportSubject('');
    setSupportMessage('');
    toast.success('Support ticket logged (Demo UI preview).');
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportCompany.trim() || reportDetails.trim().length < 10) {
      toast.error('Please enter the company/sender and at least 10 characters of details.');
      return;
    }
    try {
      const saved = await addReport({
        companyName: reportCompany.trim(),
        jobTitle: 'Reported via Help & Support',
        jobUrl: '',
        recruiterName: '',
        contactInfo: reportCompany.trim(),
        description: reportDetails.trim(),
        evidenceNotes: '',
        attachmentName: '',
      });
      setReportCompany('');
      setReportDetails('');
      toast.success(`Report ${saved.id} saved to your Report a Scam log.`);
    } catch (err) {
      toast.error(err.message || 'Unable to submit scam report.');
    }
  };

  return (
    <DashboardLayout
      title="Help & Support"
      subtitle="Frequently asked questions, contact support, and suspicious listing reporting"
    >
      <div className="space-y-8">
        {/* FAQ Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-8 border-b border-border">
          <div className="lg:col-span-4 space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--brand-primary)]">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Documentation</span>
            </div>
            <h2 className="text-xl font-display font-bold text-foreground">
              Frequently Asked Questions
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Understand how ScamShield AI evaluates job postings and how to interpret scores.
            </p>
          </div>

          <div className="lg:col-span-8">
            <Accordion
              type="single"
              collapsible
              defaultValue="faq-0"
              className="border border-border rounded-lg bg-card divide-y divide-border"
            >
              {SUPPORT_FAQS.map((item, idx) => (
                <AccordionItem key={item.q} value={`faq-${idx}`} className="border-none px-5">
                  <AccordionTrigger className="hover:no-underline py-4 text-left text-sm font-medium text-foreground">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed pb-4">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>

        {/* Contact Support + Report Suspicious Opportunity */}
        <Reveal className="grid grid-cols-1 lg:grid-cols-2 border border-border rounded-lg bg-card shadow-[var(--shadow-card)] divide-y lg:divide-y-0 lg:divide-x divide-border">
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[var(--brand-primary)]" />
              <div>
                <h3 className="text-sm font-semibold text-foreground">Contact Support</h3>
                <p className="text-xs text-muted-foreground">Send feedback or ask a question (Demo UI)</p>
              </div>
            </div>

            <form onSubmit={handleSupportSubmit} className="space-y-3.5">
              <FormInput
                id="sup-subject"
                label="Subject"
                required
                placeholder="e.g., Question about recruiter email indicator"
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
              />
              <FormTextarea
                id="sup-msg"
                label="Message"
                required
                rows={4}
                maxLength={1000}
                placeholder="Describe your question or issue..."
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
              />
              <Button
                type="submit"
                className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
              >
                <Send className="w-4 h-4" />
                Submit Inquiry
              </Button>
            </form>
          </div>

          <div className="p-6 space-y-4 bg-secondary/55">
            <div className="flex items-center gap-2.5">
              <Flag className="w-4 h-4 text-[var(--risk-high)]" />
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Report a Suspicious Opportunity
                </h3>
                <p className="text-xs text-muted-foreground">
                  Flag deceptive job links or fee demands for review (Demo UI)
                </p>
              </div>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-3.5">
              <FormInput
                id="rep-company"
                label="Company / Recruiter Contact"
                required
                placeholder="e.g., hr.example@gmail.com or posting URL"
                value={reportCompany}
                onChange={(e) => setReportCompany(e.target.value)}
              />
              <FormTextarea
                id="rep-details"
                label="Incident Summary"
                required
                rows={4}
                maxLength={1000}
                placeholder="Describe what made the posting suspicious (fees, fake domain, PII request)..."
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="submit"
                  variant="destructive"
                  className="rounded-md bg-[var(--risk-high)]/18 hover:bg-[var(--risk-high)]/28 text-[var(--risk-high)] border border-[var(--risk-high-border)]"
                >
                  <Flag className="w-4 h-4" />
                  Submit Quick Report
                </Button>
                <Link
                  to="/report"
                  className="text-xs font-medium text-[var(--brand-primary)] hover:text-[var(--brand-secondary)] hover:underline"
                >
                  Open Full Report a Scam Form →
                </Link>
              </div>
            </form>
          </div>
        </Reveal>

        {/* Helpful Resources */}
        <Reveal className="border border-border rounded-lg bg-card shadow-[var(--shadow-card)] divide-y md:divide-y-0 md:divide-x divide-border grid grid-cols-1 md:grid-cols-3 text-xs">
          <Link
            to="/awareness"
            className="p-5 hover:bg-secondary/70 transition-colors space-y-1.5"
          >
            <BookOpen className="w-4 h-4 text-[var(--brand-primary)]" />
            <p className="font-semibold text-foreground">Scam Awareness Center</p>
            <p className="text-muted-foreground">Review red flags and real-world scam examples.</p>
          </Link>
          <Link
            to="/analyze"
            className="p-5 hover:bg-secondary/70 transition-colors space-y-1.5"
          >
            <ShieldCheck className="w-4 h-4 text-[var(--brand-secondary)]" />
            <p className="font-semibold text-foreground">Opportunity Analyzer</p>
            <p className="text-muted-foreground">Scan a job posting before sharing your resume.</p>
          </Link>
          <div className="p-5 space-y-1.5">
            <LifeBuoy className="w-4 h-4 text-[var(--risk-medium)]" />
            <p className="font-semibold text-foreground">Campus Placement Cell</p>
            <p className="text-muted-foreground">
              Always notify your university placement office if a campus offer asks for fees.
            </p>
          </div>
        </Reveal>
      </div>
    </DashboardLayout>
  );
}

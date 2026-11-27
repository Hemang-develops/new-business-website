import { useRef, useState } from "react";

import worldMap from "../assets/world.svg";
import { useToast } from "../context/ToastContext";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { useOfferingsData } from "../hooks/useOfferingsData";
import { useGsapReveal } from "../hooks/useGsapMotion";
import { supabase } from "../supabase-client";
import { Skeleton } from "./ui/skeleton";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import RichTextContent from "./ui/RichTextContent";

const initialFormState = {
  name: "",
  email: "",
  support: "",
  message: "",
};

const Contact = () => {
  const contactRef = useRef(null);
  const { getSection, getLinks } = useSiteSettings();
  const contactSection = getSection("contact");
  const { offeringSupportOptions, isLoading } = useOfferingsData();
  const toast = useToast();
  const [formValues, setFormValues] = useState(initialFormState);
  const [submissionState, setSubmissionState] = useState({ status: "idle", message: "" });
  const contactMethods = getLinks("contact");

  useGsapReveal(contactRef);

  const supportOptions = [...(offeringSupportOptions || []), "Custom collaboration"];

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormValues((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmissionState({ status: "submitting", message: "" });

    try {
      const { data, error } = await supabase.functions.invoke("contact-submit", {
        body: formValues,
      });
      if (error) throw new Error(data?.error || error.message || "We were unable to send your message. Please try again.");

      setSubmissionState({
        status: "success",
        message: data?.message || "Thank you for sharing. I will be in touch shortly.",
      });
      toast.success(data?.message || "Thank you for sharing. I will be in touch shortly.", "Message sent");
      setFormValues(initialFormState);
    } catch (error) {
      const message = error?.message || "We were unable to send your message. Please try again.";
      setSubmissionState({ status: "error", message });
      toast.error(message);
    }
  };

  return (
    <section
      ref={contactRef}
      id="contact"
      className="relative overflow-hidden py-20 lg:py-24"
      style={{
        background: "linear-gradient(145deg, var(--site-background), var(--site-surface))",
      }}
    >
      {/* Background Ambient Glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-[10%] right-[10%] h-[500px] w-[500px] rounded-full blur-[120px] opacity-10"
          style={{ backgroundColor: 'var(--site-brand-primary)' }}
        />
        <div
          className="absolute -bottom-[5%] left-[5%] h-[400px] w-[400px] rounded-full blur-[100px] opacity-10"
          style={{ backgroundColor: 'var(--site-brand-secondary)' }}
        />
      </div>

      <div className="relative mx-auto max-w-5xl px-6">
        <div className="flex flex-col gap-16 lg:flex-row lg:items-stretch">

          {/* Left Column: Intro & Interactive Map */}
          <div className="flex lg:w-[55%]" data-gsap-reveal>
            <div className="relative flex-1 overflow-hidden rounded-[2.5rem] border border-[var(--site-border)] bg-[var(--site-surface)]/[0.02] p-8 md:p-12 shadow-2xl backdrop-blur-xl">
              <div className="absolute inset-0 bg-gradient-to-br from-[var(--site-brand-primary)]/[0.03] to-transparent pointer-events-none" />

              <div className="relative">


                <h2 className="text-4xl font-bold tracking-tight text-[var(--site-text)] sm:text-5xl mb-8 leading-[1.1]">
                  {contactSection?.heading}
                </h2>

                <RichTextContent
                  value={contactSection?.description}
                  className="text-lg leading-relaxed text-[var(--site-text-muted)] max-w-xl font-medium mb-10"
                />

                <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-sm font-semibold text-[var(--site-text)] mb-12">
                  {contactMethods.map((method, index) => (
                    <div key={method.label} className="flex items-center gap-8">
                      <a
                        href={method.href}
                        className="transition-colors hover:text-[var(--site-brand-primary-text)] flex items-center gap-2"
                        target={method.href.startsWith("http") ? "_blank" : "_self"}
                        rel={method.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--site-brand-primary)]/40" />
                        {method.value}
                      </a>
                    </div>
                  ))}
                </div>

                {/* Localized Presence Map */}
                <div className="relative min-h-[380px] rounded-[2rem] border border-[var(--site-border)] bg-[var(--site-surface)] overflow-hidden shadow-inner group">
                  <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20">
                    <div className="rounded-full border border-[var(--site-brand-primary)]/30 bg-[var(--site-background)]/90 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[var(--site-brand-primary-text)] shadow-lg">
                      Current Presence
                    </div>
                    <div className="relative mt-4 h-16 w-px mx-auto bg-gradient-to-b from-transparent via-[var(--site-brand-primary)] to-transparent">
                      <span className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--site-brand-primary)] shadow-lg" />
                    </div>
                  </div>

                  <img
                    src={worldMap}
                    alt="presence map"
                    className="absolute inset-0 w-full h-full object-contain opacity-65 transition-opacity duration-500 group-hover:opacity-85 [filter:sepia(.3)_saturate(.7)_contrast(1.35)]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--site-surface)]/15 to-transparent pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="flex lg:flex-1" data-gsap-reveal delay="0.2">
            <div className="relative flex-1 overflow-hidden rounded-[2.5rem] border border-[var(--site-border)] bg-[var(--site-surface)]/[0.02] p-8 md:p-12 shadow-2xl backdrop-blur-xl">
              <h3 className="text-2xl font-bold text-[var(--site-text)] mb-3">
                {contactSection?.formHeading || "Share your intentions"}
              </h3>
              <RichTextContent
                value={contactSection?.formDescription || "This form lands directly in my inbox."}
                className="text-sm leading-relaxed text-[var(--site-text-muted)] mb-10 font-medium"
              />

              <form className="space-y-6" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <label htmlFor="contact-name" className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--site-text)] ml-1">Name</label>
                  <Input
                    id="contact-name"
                    type="text"
                    name="name"
                    required
                    value={formValues.name}
                    onChange={handleChange}
                    className="h-12 border-[var(--site-border)] bg-[var(--site-surface)]/[0.03] rounded-xl focus-visible:border-[var(--site-brand-primary)] focus-visible:ring-[var(--site-brand-primary)]/10 transition-all"
                    placeholder="Your name"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="contact-email" className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--site-text)] ml-1">Email</label>
                  <Input
                    id="contact-email"
                    type="email"
                    name="email"
                    required
                    value={formValues.email}
                    onChange={handleChange}
                    className="h-12 border-[var(--site-border)] bg-[var(--site-surface)]/[0.03] rounded-xl focus-visible:border-[var(--site-brand-primary)] focus-visible:ring-[var(--site-brand-primary)]/10 transition-all"
                    placeholder="you@example.com"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="contact-support" className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--site-text)] ml-1">Desired Support (optional)</label>
                  {isLoading ? (
                    <Skeleton className="h-12 w-full rounded-xl" />
                  ) : (
                    <select
                      id="contact-support"
                      name="support"
                      value={formValues.support}
                      onChange={handleChange}
                      className="h-12 w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.03] px-4 text-sm text-[var(--site-text-muted)] outline-none transition-all focus:border-[var(--site-brand-primary)] focus:ring-1 focus:ring-[var(--site-brand-primary)]/10 appearance-none"
                    >
                      <option value="" className="bg-[var(--site-surface)]">Select your path (optional)</option>
                      {supportOptions.map((option, index) => (
                        <option key={`${option}-${index}`} value={option} className="bg-[var(--site-surface)]">{option}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="contact-message" className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--site-text)] ml-1">Message</label>
                  <Textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    required
                    value={formValues.message}
                    onChange={handleChange}
                    className="border-[var(--site-border)] bg-[var(--site-surface)]/[0.03] rounded-2xl focus-visible:border-[var(--site-brand-primary)] focus-visible:ring-[var(--site-brand-primary)]/10 transition-all"
                    style={{ scrollMarginBottom: "9rem" }}
                    placeholder="Tell me about the future you are calling in."
                  />
                </div>

                <button
                  type="submit"
                  disabled={submissionState.status === "submitting"}
                  className="w-full h-14 rounded-2xl bg-[var(--site-brand-primary)] text-[var(--site-on-primary)] font-bold text-sm uppercase tracking-widest transition-all hover:bg-[var(--site-brand-primary)] hover:-translate-y-0.5 active:scale-95 disabled:bg-[var(--site-surface)]/10 disabled:text-[var(--site-text-muted)]/50 disabled:translate-y-0"
                >
                  {submissionState.status === "submitting" ? "Sending..." : contactSection?.formSubmitLabel || "Send message"}
                </button>
              </form>

              {submissionState.message && (
                <div role={submissionState.status === "error" ? "alert" : "status"} aria-live={submissionState.status === "error" ? "assertive" : "polite"} className={`mt-6 p-4 rounded-xl text-center text-xs font-bold uppercase tracking-wider ${
                  submissionState.status === 'success' ? 'bg-[var(--site-brand-primary)]/10 text-[var(--site-brand-primary-text)]' : 'bg-[var(--site-brand-accent)]/10 text-[var(--site-brand-accent-text)]'
                }`}>
                  {submissionState.message}
                </div>
              )}

              <RichTextContent
                value={contactSection?.formDisclaimer}
                className="mt-8 text-[11px] text-[var(--site-text-muted)] text-center leading-relaxed"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;

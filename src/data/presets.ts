import type { EmailLength, EmailTone, ScenarioPreset } from "../types";

export const RECIPIENT_TYPES: string[] = [
  "Colleague",
  "Manager",
  "Client",
  "Recruiter",
  "Professor",
  "Support Team",
  "Vendor",
  "Friend",
];

export const EMAIL_PURPOSES: string[] = [
  "Follow Up",
  "Schedule Meeting",
  "Thank You",
  "Apology",
  "Project Update",
  "Ask a Question",
  "Decline Politely",
  "Request Time Off",
  "Job Application",
  "Feedback",
];

export const EMAIL_TONES: EmailTone[] = [
  "Professional",
  "Warm",
  "Direct",
  "Formal",
  "Apologetic",
  "Persuasive",
];

export const EMAIL_LENGTHS: EmailLength[] = ["Short", "Medium", "Detailed"];

export const QUICK_POINTS: string[] = [
  "Ask for confirmation",
  "Offer flexible times",
  "Mention attached file",
  "Keep deadline polite",
  "Express appreciation",
  "Request reply this week",
  "Suggest next steps",
  "Keep it brief",
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "client-followup",
    category: "Clients & Sales",
    title: "Gentle Client Follow-Up",
    description: "Check in politely after sending a proposal or previous email without sounding pushy.",
    config: {
      recipientType: "Client",
      purpose: "Follow Up",
      tone: "Warm",
      length: "Short",
      quickPoints: ["Express appreciation", "Request reply this week", "Suggest next steps"],
    },
  },
  {
    id: "manager-meeting",
    category: "Work & Team",
    title: "Request a 1-on-1 Meeting",
    description: "Ask your manager for a quick sync to align on priorities or discuss progress.",
    config: {
      recipientType: "Manager",
      purpose: "Schedule Meeting",
      tone: "Professional",
      length: "Short",
      quickPoints: ["Offer flexible times", "Suggest next steps"],
    },
  },
  {
    id: "recruiter-thankyou",
    category: "Job & Career",
    title: "Post-Interview Thank You",
    description: "Send a memorable, appreciative follow-up after speaking with a recruiter or hiring team.",
    config: {
      recipientType: "Recruiter",
      purpose: "Thank You",
      tone: "Warm",
      length: "Medium",
      quickPoints: ["Express appreciation", "Suggest next steps"],
    },
  },
  {
    id: "project-status",
    category: "Work & Team",
    title: "Weekly Project Update",
    description: "Share clear milestones, current status, and upcoming deliverables with your team.",
    config: {
      recipientType: "Colleague",
      purpose: "Project Update",
      tone: "Direct",
      length: "Medium",
      quickPoints: ["Suggest next steps", "Ask for confirmation"],
    },
  },
  {
    id: "apology-delay",
    category: "Clients & Sales",
    title: "Apologize for a Late Reply",
    description: "Acknowledge a delayed response professionally and move the conversation forward.",
    config: {
      recipientType: "Client",
      purpose: "Apology",
      tone: "Apologetic",
      length: "Short",
      quickPoints: ["Express appreciation", "Suggest next steps"],
    },
  },
  {
    id: "decline-invitation",
    category: "Work & Team",
    title: "Politely Decline a Request",
    description: "Say no gracefully while keeping the relationship positive and respectful.",
    config: {
      recipientType: "Colleague",
      purpose: "Decline Politely",
      tone: "Warm",
      length: "Short",
      quickPoints: ["Express appreciation", "Keep it brief"],
    },
  },
  {
    id: "request-pto",
    category: "Work & Team",
    title: "Request Time Off",
    description: "Ask your manager for leave dates and confirm handoff coverage cleanly.",
    config: {
      recipientType: "Manager",
      purpose: "Request Time Off",
      tone: "Professional",
      length: "Short",
      quickPoints: ["Ask for confirmation", "Suggest next steps"],
    },
  },
  {
    id: "job-application",
    category: "Job & Career",
    title: "Job Application Note",
    description: "Introduce yourself concisely and highlight interest in an open role with your resume attached.",
    config: {
      recipientType: "Recruiter",
      purpose: "Job Application",
      tone: "Persuasive",
      length: "Medium",
      quickPoints: ["Mention attached file", "Express appreciation", "Request reply this week"],
    },
  },
  {
    id: "professor-question",
    category: "Academic",
    title: "Ask a Professor a Question",
    description: "Write a respectful, well-structured email regarding coursework, deadlines, or office hours.",
    config: {
      recipientType: "Professor",
      purpose: "Ask a Question",
      tone: "Formal",
      length: "Short",
      quickPoints: ["Offer flexible times", "Express appreciation"],
    },
  },
  {
    id: "professor-extension",
    category: "Academic",
    title: "Request Assignment Extension",
    description: "Politely explain a scheduling conflict and propose a concrete new submission date.",
    config: {
      recipientType: "Professor",
      purpose: "Apology",
      tone: "Formal",
      length: "Medium",
      quickPoints: ["Ask for confirmation", "Express appreciation"],
    },
  },
  {
    id: "support-issue",
    category: "Personal & Support",
    title: "Billing or Support Inquiry",
    description: "Explain an account or order issue clearly so customer support can resolve it fast.",
    config: {
      recipientType: "Support Team",
      purpose: "Ask a Question",
      tone: "Direct",
      length: "Medium",
      quickPoints: ["Ask for confirmation", "Mention attached file"],
    },
  },
  {
    id: "vendor-feedback",
    category: "Personal & Support",
    title: "Share Constructive Feedback",
    description: "Provide clear, balanced feedback to a vendor or service provider.",
    config: {
      recipientType: "Vendor",
      purpose: "Feedback",
      tone: "Professional",
      length: "Medium",
      quickPoints: ["Express appreciation", "Suggest next steps"],
    },
  },
];

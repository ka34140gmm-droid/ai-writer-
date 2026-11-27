export type EmailLength = "Short" | "Medium" | "Detailed";

export type EmailTone =
  | "Professional"
  | "Warm"
  | "Direct"
  | "Formal"
  | "Apologetic"
  | "Persuasive";

export type MessageStatus = "draft" | "edited" | "sent";

export type RefineAction =
  | "fix_mistakes"
  | "shorten"
  | "more_polite"
  | "more_direct"
  | "more_formal"
  | "expand";

export interface EmailConfig {
  recipientType: string;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  purpose: string;
  tone: EmailTone;
  length: EmailLength;
  quickPoints: string[];
  extraNote: string;
}

export interface EmailMessage {
  id: string;
  subject: string;
  body: string;
  originalAiSubject: string;
  originalAiBody: string;
  recipientName: string;
  recipientEmail: string;
  recipientType: string;
  purpose: string;
  tone: EmailTone;
  length: EmailLength;
  status: MessageStatus;
  wasEditedByUser: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScenarioPreset {
  id: string;
  category: "Work & Team" | "Clients & Sales" | "Job & Career" | "Academic" | "Personal & Support";
  title: string;
  description: string;
  config: Partial<EmailConfig> & {
    recipientType: string;
    purpose: string;
    tone: EmailTone;
    length: EmailLength;
    quickPoints: string[];
  };
}

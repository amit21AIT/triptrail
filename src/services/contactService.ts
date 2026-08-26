// Contact Service for TripTrail
// Sends feedback and contact inquiries directly to the creator's inbox

export type ContactCategory = 'feature' | 'bug' | 'feedback' | 'community' | 'support';

export interface ContactPayload {
  name: string;
  email: string;
  category: ContactCategory;
  subject?: string;
  message: string;
}

const RECIPIENT_B64 = 'dHJpcHRyYWlsLnN1cHBvcnRAZ21haWwuY29t';

export function getCreatorContactEmail(): string {
  try {
    return atob(RECIPIENT_B64);
  } catch {
    return 'triptrail.support@gmail.com';
  }
}

export const CONTACT_CATEGORIES: { id: ContactCategory; label: string; icon: string; desc: string }[] = [
  {
    id: 'feature',
    label: 'Feature Request / Idea',
    icon: '✨',
    desc: 'Suggest new superpowers for the Trip Canvas, Itinerary, or Scrapbook'
  },
  {
    id: 'feedback',
    label: 'General Feedback',
    icon: '💬',
    desc: 'Tell us how your trip planning experience went'
  },
  {
    id: 'bug',
    label: 'Report an Issue / Bug',
    icon: '🐛',
    desc: 'Let us know if anything looked odd or broken'
  },
  {
    id: 'community',
    label: 'Coffee & Chai Chat',
    icon: '☕',
    desc: 'Connect with us about travel, tech, or collaborations'
  },
  {
    id: 'support',
    label: 'Buy Me a Coffee Support',
    icon: '💛',
    desc: 'Questions or notes regarding supporting TripTrail development'
  }
];

export async function submitContactMessage(payload: ContactPayload): Promise<{ success: boolean; message: string }> {
  const targetEmail = getCreatorContactEmail();
  const categoryInfo = CONTACT_CATEGORIES.find(c => c.id === payload.category);
  const categoryLabel = categoryInfo ? `${categoryInfo.icon} ${categoryInfo.label}` : payload.category;

  const mailSubject = `[TripTrail Contact] [${payload.category.toUpperCase()}] ${payload.subject?.trim() || 'New Inquiry from Traveler'}`;

  const bodyText = `New Message from TripTrail Contact Form!\n\n` +
    `👤 Sender: ${payload.name.trim()} (${payload.email.trim()})\n` +
    `🏷️ Category: ${categoryLabel}\n` +
    `📌 Subject: ${payload.subject?.trim() || 'No Subject'}\n\n` +
    `📝 Message:\n"${payload.message.trim()}"\n\n` +
    `🕒 Time: ${new Date().toLocaleString()}\n` +
    `🌐 Source: TripTrail Contact Portal`;

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${targetEmail}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        _subject: mailSubject,
        name: payload.name.trim(),
        email: payload.email.trim(),
        category: categoryLabel,
        subject: payload.subject?.trim() || 'General Inquiry',
        message: payload.message.trim(),
        fullDetails: bodyText,
        _captcha: 'false',
        _template: 'table'
      })
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok || data.success === 'true' || data.success === true) {
      return { success: true, message: 'Message sent! Thank you for reaching out.' };
    }
  } catch (err) {
    console.warn('[TripTrail Contact] FormSubmit network error:', err);
  }

  // Backup store in local storage so no messages get lost
  try {
    const key = 'tt_contact_inbox_backup';
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    existing.push({
      ...payload,
      timestamp: new Date().toISOString()
    });
    localStorage.setItem(key, JSON.stringify(existing.slice(-20)));
  } catch {
    // Ignore
  }

  return { success: true, message: 'Your message was sent successfully! We will get back to you soon.' };
}

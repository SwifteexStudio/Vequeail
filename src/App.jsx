import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'
import './styles.css'
const Documentation = lazy(() => import('./Documentation'))

const demoAccountsSeed = [
  { id: 'demo-gmail', provider: 'google', email: 'ariyan.inbox@gmail.com', display_name: 'Personal Gmail', demo: true },
  { id: 'demo-outlook', provider: 'microsoft', email: 'ariyan@outlook.com', display_name: 'Outlook', demo: true },
]

const demoMessagesSeed = [
  { id: 'm01', accountId: 'demo-gmail', from: 'Maya Chen', fromEmail: 'maya@figma.com', initials: 'MC', color: 'lilac', subject: 'Your design team shared a new file', snippet: 'The updated VEQUEAIL dashboard concept is ready for your review. I added the notes from our last session.', body: 'Hi Ariyan,\n\nThe updated dashboard concept is ready for your review. I added the notes from our last session and organized the screens into a cleaner flow.\n\nTake a look when you have a moment and leave comments directly on the file.\n\nMaya', time: '9:42 AM', age: 1, date: 'Today, 9:42 AM', unread: true, starred: true, folder: 'inbox', category: 'Updates', attachments: 1 },
  { id: 'm02', accountId: 'demo-outlook', from: 'Microsoft 365', fromEmail: 'microsoft-noreply@microsoft.com', initials: 'M', color: 'blue', subject: 'Your monthly account summary', snippet: 'Your account activity and storage summary for this month is now available.', body: 'Hello,\n\nYour monthly account summary is ready. Review recent sign-in activity, storage usage, and your subscription details in your Microsoft account.\n\nMicrosoft account team', time: '8:16 AM', age: 2, date: 'Today, 8:16 AM', unread: true, starred: false, folder: 'inbox', category: 'Updates', attachments: 0 },
  { id: 'm03', accountId: 'demo-gmail', from: 'Noah Williams', fromEmail: 'noah@linear.app', initials: 'NW', color: 'peach', subject: 'A small update to your project', snippet: 'I moved the inbox polish tasks into the next milestone and added a couple of useful details.', body: 'Hey,\n\nI moved the inbox polish tasks into the next milestone and added a couple of useful details. The new priority view should make the next pass easier to navigate.\n\nLet me know what you think.\n\nNoah', time: 'Yesterday', age: 3, date: 'Yesterday, 4:28 PM', unread: false, starred: true, folder: 'inbox', category: 'Personal', attachments: 0 },
  { id: 'm04', accountId: 'demo-gmail', from: 'GitHub', fromEmail: 'notifications@github.com', initials: 'GH', color: 'ink', subject: '[vequeail] A new pull request is ready', snippet: 'A contributor opened a pull request that updates the account connection settings.', body: 'A new pull request is ready for review.\n\nThis is a sample notification for the Vequeail demo inbox.', time: 'Yesterday', age: 4, date: 'Yesterday, 2:06 PM', unread: false, starred: false, folder: 'inbox', category: 'Updates', attachments: 0 },
  { id: 'm05', accountId: 'demo-outlook', from: 'Ava Patel', fromEmail: 'ava@northstar.design', initials: 'AP', color: 'mint', subject: 'Re: Friday project notes', snippet: 'Perfect, that works for me. I will send over the final notes before the end of the day.', body: 'Hi,\n\nPerfect, that works for me. I will send over the final notes before the end of the day. Thanks for pulling everything together.\n\nAva', time: 'Tue', age: 5, date: 'Tuesday, 11:14 AM', unread: false, starred: false, folder: 'inbox', category: 'Personal', attachments: 1 },
  { id: 'm06', accountId: 'demo-gmail', from: 'Notion', fromEmail: 'team@makenotion.com', initials: 'N', color: 'ink', subject: 'Your week, all in one place', snippet: 'A quick look at what is happening across your workspace this week.', body: 'Your weekly workspace digest is ready. See recent updates, mentions, and activity across your pages.', time: 'Mon', age: 6, date: 'Monday, 8:30 AM', unread: false, starred: false, folder: 'inbox', category: 'Promotions', attachments: 0 },
  { id: 'm07', accountId: 'demo-gmail', from: 'Sam Rivera', fromEmail: 'sam@orbit.studio', initials: 'SR', color: 'blue', subject: 'Could you take a look at this?', snippet: 'I have attached the first draft. The overall structure is there, but the opening could use a little work.', body: 'Hey Ariyan,\n\nI have attached the first draft. The overall structure is there, but the opening could use a little work. I would love your thoughts on the direction before I polish the rest.\n\nThanks!\nSam', time: 'Mon', age: 7, date: 'Monday, 7:12 AM', unread: false, starred: false, folder: 'inbox', category: 'Personal', attachments: 1 },
  { id: 'm08', accountId: 'demo-outlook', from: 'GitHub', fromEmail: 'noreply@github.com', initials: 'GH', color: 'ink', subject: 'Security alert: new sign-in', snippet: 'A new sign-in to your sample developer account was detected. This is demo content.', body: 'A new sign-in to your sample developer account was detected. This email is demo content and does not represent a real security event.', time: 'Sun', age: 8, date: 'Sunday, 6:40 PM', unread: false, starred: false, folder: 'inbox', category: 'Updates', attachments: 0 },
  { id: 'm09', accountId: 'demo-gmail', from: 'Spotify', fromEmail: 'no-reply@spotify.com', initials: 'S', color: 'mint', subject: 'Made for your Monday', snippet: 'Your weekly listening picks are ready. Discover something new for the week ahead.', body: 'Your weekly listening picks are ready. Open Spotify to discover music selected for you.', time: 'Sun', age: 9, date: 'Sunday, 10:05 AM', unread: false, starred: false, folder: 'inbox', category: 'Promotions', attachments: 0 },
  { id: 'm10', accountId: 'demo-gmail', from: 'Vequeail', fromEmail: 'hello@vequeail.app', initials: 'V', color: 'violet', subject: 'A calmer inbox starts here', snippet: 'This is a sample email from your Vequeail demo workspace. Try searching, starring and composing.', body: 'Welcome to Vequeail.\n\nTry the search bar, switch between accounts, star a message, archive something, or compose a new email. This is sample content only.\n\nYour real Gmail and Outlook messages will appear after you configure and authorize the provider connections.', time: 'Sat', age: 10, date: 'Saturday, 9:00 AM', unread: false, starred: false, folder: 'inbox', category: 'Personal', attachments: 0 },
  { id: 'm11', accountId: 'demo-gmail', from: 'Ariyan Ahmed', fromEmail: 'ariyan.inbox@gmail.com', initials: 'AA', color: 'violet', subject: 'Quick notes for the next build', snippet: 'Remember to keep the navigation simple and make the reading pane feel spacious.', body: 'Keep the navigation simple. Make the reading pane feel spacious. Do not bury the account switcher.\n\nSent from the Vequeail demo.', time: 'Fri', age: 11, date: 'Friday, 5:20 PM', unread: false, starred: false, folder: 'sent', category: 'Personal', attachments: 0 },
  { id: 'm12', accountId: 'demo-outlook', from: 'The Vequeail team', fromEmail: 'team@vequeail.app', initials: 'V', color: 'violet', subject: 'Your inbox is looking tidy', snippet: 'Here is your weekly inbox overview and a few tips for staying on top of things.', body: 'Your weekly inbox overview is ready. This is a sample message in the demo workspace.', time: 'Thu', age: 12, date: 'Thursday, 12:30 PM', unread: false, starred: false, folder: 'archive', category: 'Updates', attachments: 0 },
  { id: 'm13', accountId: 'demo-gmail', from: 'Design Weekly', fromEmail: 'digest@designweekly.example', initials: 'DW', color: 'peach', subject: 'The latest ideas in product design', snippet: 'This week: thoughtful onboarding, calm interfaces, and a few clever details worth saving.', body: 'A roundup of product design ideas, interface patterns, and thoughtful details worth saving.', time: 'Wed', age: 13, date: 'Wednesday, 9:40 AM', unread: false, starred: false, folder: 'inbox', category: 'Promotions', attachments: 0 },
  { id: 'm14', accountId: 'demo-outlook', from: 'Jordan Lee', fromEmail: 'jordan@northstar.design', initials: 'JL', color: 'mint', subject: 'The assets are attached', snippet: 'I exported the latest versions in both SVG and PNG. Let me know if you need another format.', body: 'Hi,\n\nI exported the latest versions in both SVG and PNG. Let me know if you need another format.\n\nJordan', time: 'Tue', age: 14, date: 'Tuesday, 8:02 AM', unread: false, starred: false, folder: 'inbox', category: 'Personal', attachments: 2 },
  { id: 'm15', accountId: 'demo-gmail', from: 'Cloud Storage', fromEmail: 'updates@cloud.example', initials: 'C', color: 'blue', subject: 'Storage almost full', snippet: 'You are using most of the space in your sample account. Review your storage when convenient.', body: 'This is a sample storage notification. No real storage account is connected.', time: 'Mon', age: 15, date: 'Monday, 7:50 AM', unread: false, starred: false, folder: 'trash', category: 'Updates', attachments: 0 },
]

const iconPaths = {
  inbox: <><path d="M4 4h16v13h-5l-2 3h-2l-2-3H4z"/><path d="M4 13h5l2 3h2l2-3h5"/></>,
  send: <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>,
  archive: <><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/></>,
  trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6"/><path d="M10 11v5m4-5v5"/></>,
  spam: <><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/></>,
  draft: <><path d="M4 4h16v16H4z"/><path d="m8 15 1-3 7-7 3 3-7 7-3 1Z"/></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
  plus: <path d="M12 5v14m-7-7h14"/>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9a7 7 0 0 1 11.7-2L20 12M4 12l2.8 5a7 7 0 0 0 11.7-2"/></>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.5 2.6-1.7-.6a8 8 0 0 1-1.6.9l-.3 1.8h-3l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.6-1.5-2.6 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.1 1.5-2.6 1.7.6a8 8 0 0 1 1.6-.9l.3-1.8h3l.3 1.8a8 8 0 0 1 1.6.9l1.7-.6 1.5 2.6-1.4 1.1a7 7 0 0 1 0 1.9Z" transform="translate(-1 -1)"/></>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
  attach: <path d="m21 11.5-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.5-8.5"/>,
  reply: <><path d="m9 17-5-5 5-5"/><path d="M20 19v-2a5 5 0 0 0-5-5H4"/></>,
  forward: <><path d="m15 17 5-5-5-5"/><path d="M4 19v-2a5 5 0 0 1 5-5h11"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  grid: <><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></>,
  google: <><path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.8 3-4.3 3-7.4Z" fill="#4285F4" stroke="none"/><path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" fill="#34A853" stroke="none"/><path d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9Z" fill="#FBBC05" stroke="none"/><path d="M12 5.9c1.5 0 2.8.5 3.9 1.5l2.9-2.9A9.8 9.8 0 0 0 12 2a10 10 0 0 0-8.9 5.5l3.3 2.6C7.2 7.7 9.4 5.9 12 5.9Z" fill="#EA4335" stroke="none"/></>,
  outlook: <><rect x="2.5" y="5" width="19" height="14" rx="2" fill="#1674d1" stroke="none"/><path d="m2.5 7 9.5 6 9.5-6" stroke="#fff"/><path d="M8 9.5v5" stroke="#fff"/></>,
  bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20M8 7h8m-8 4h8"/></>,
  external: <><path d="M14 3h7v7m-1-6-9 9"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></>,
}

function Icon({ name, size = 18, strokeWidth = 1.8, className = '' }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name] || iconPaths.mail}</svg>
}

function Brand({ compact = false }) {
  return <div className={`brand-lockup ${compact ? 'brand-lockup--compact' : ''}`} aria-label="Vequeail"><img className="brand-logo-symbol" src="/vequeail-symbol.png" alt="" /><img className="brand-logo-wordmark" src="/vequeail-wordmark.png" alt="Vequeail" /></div>
}

function ProviderIcon({ provider, size = 'normal' }) {
  return <span className={`provider-mark provider-mark--${provider} provider-mark--${size}`}><Icon name={provider === 'google' ? 'google' : 'outlook'} size={size === 'large' ? 23 : 18} /></span>
}

function formatInitials(name = '') {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase() || '•'
}

function getTimeLabel(message) {
  if (message.time) return message.time
  const date = new Date(message.receivedAt || message.date || Date.now())
  const today = new Date()
  return date.toDateString() === today.toDateString()
    ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

const mailThemes = [
  { id: 'cloud', name: 'Cloud', note: 'Light and airy', swatches: ['#f7f8fc', '#ffffff', '#766fce'] },
  { id: 'midnight', name: 'Midnight', note: 'Deep navy, soft violet', swatches: ['#111827', '#1b2435', '#a99cff'] },
  { id: 'rose', name: 'Rosewater', note: 'Warm blush accents', swatches: ['#fff8f7', '#ffffff', '#d8758a'] },
  { id: 'ocean', name: 'Seaglass', note: 'Calm blue and teal', swatches: ['#f1f9fb', '#ffffff', '#318ca0'] },
  { id: 'grove', name: 'Grove', note: 'Quiet evergreen', swatches: ['#f3f8f4', '#ffffff', '#4f9676'] },
  { id: 'deepdark', name: 'Deepdark', note: 'OLED black and white', swatches: ['#000000', '#090909', '#ffffff'] },
]
const AUTH_REDIRECT_URL = 'https://vequeail.vercel.app'
const mailboxCache = new Map()

const policyContent = {
  terms: {
    title: 'Terms of Service',
    updated: 'Last updated: December 15, 2026',
    intro: 'These Terms govern your access to Vequeail and its email workspace. By creating an account or using the service, you agree to these Terms.',
    sections: [
      ['1. The service', 'Vequeail provides a workspace for viewing and organizing email accounts you choose to connect. Features may change as the service develops. Some features may be unavailable or interrupted.'],
      ['2. Your account', 'You must provide accurate account information, keep your sign-in credentials secure, and promptly tell us about unauthorized access. You are responsible for activity under your account. You must be legally able to agree to these Terms.'],
      ['3. Connected email accounts', 'When you connect Gmail or Outlook, you authorize Vequeail to access the provider data and perform actions you request, such as reading, organizing, or sending messages. Your provider’s terms and privacy policy also apply. You can disconnect an account through its provider or Vequeail settings.'],
      ['4. Your content and responsibilities', 'You retain your rights to your email and other content. You are responsible for having the rights and permissions needed to use content you send or store, and for complying with applicable law and your email provider’s rules. Do not misuse the service, interfere with its operation, or attempt unauthorized access.'],
      ['5. Privacy and security', 'Our handling of personal information is described in the Privacy Policy. We use third-party services to operate the product, including Supabase for authentication and configured email providers for mailbox access. No online service can guarantee absolute security or uninterrupted availability.'],
      ['6. Suspension and termination', 'You may stop using Vequeail and disconnect your accounts at any time. We may suspend or end access when reasonably necessary to protect the service, users, or comply with law. Where practical, we will provide notice.'],
      ['7. Disclaimers', 'To the extent permitted by law, Vequeail is provided “as is” and “as available,” without warranties of uninterrupted operation, error-free performance, or fitness for a particular purpose.'],
      ['8. Limitation of liability', 'To the extent permitted by law, Vequeail and its operators will not be liable for indirect, incidental, special, consequential, or punitive damages, or loss of data, profits, or goodwill arising from your use of the service. Nothing in these Terms limits liability that cannot legally be limited.'],
      ['9. Changes to these Terms', 'We may update these Terms as the service changes. We will update the date above and, for material changes, provide notice in the service or by email where reasonably possible. Continued use after the effective date means the updated Terms apply.'],
      ['10. Contact', 'For questions about these Terms, use the contact method provided in the Vequeail service or its official project listing.'],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 15, 2026',
    intro: 'This Policy explains what information Vequeail handles, why it is used, and the choices available to you when you use the email workspace.',
    sections: [
      ['1. Information we handle', 'Account information: your name, email address, and authentication details managed through Supabase. Connected mailbox information: message headers and content, recipient details, dates, labels, and attachment metadata needed to display and act on your email. Preferences: settings such as your selected theme. Support information: details you provide when asking for help.'],
      ['2. How information is used', 'We use this information to create and secure your account, connect and display the mailboxes you choose, carry out actions you request, remember preferences, troubleshoot problems, and protect the service from abuse.'],
      ['3. Email provider access', 'Connecting Gmail or Outlook uses the provider’s authorization flow. Vequeail accesses mailbox data only to provide the features you use. OAuth tokens are handled by the server-side application configuration. You can revoke access through your provider or disconnect the account in Vequeail. Provider policies govern their own handling of your information.'],
      ['4. Storage and service providers', 'Vequeail uses Supabase for authentication and may store account connection records and tokens in its configured backend. Email content is retrieved from your connected provider for display. The demo inbox uses sample data stored in your browser. Operational providers may process information on our behalf to deliver the service.'],
      ['5. Sharing', 'We do not sell personal information. Information may be processed by service providers that help operate Vequeail, disclosed when required by law, or used to protect the rights, safety, and security of users and the service. We do not use mailbox content for advertising.'],
      ['6. Retention and deletion', 'Account and connection information is retained while needed to provide the service and meet operational or legal requirements. Disconnecting a mailbox stops future access through Vequeail, but does not delete messages from your email provider. To request account deletion or ask about retained data, use the contact method provided in the Vequeail service.'],
      ['7. Security', 'We use technical and organizational safeguards appropriate to the service, including provider authorization flows. Internet transmission and storage are not risk-free, and we cannot promise absolute security.'],
      ['8. Your choices and rights', 'You may review or update account details, change preferences, disconnect email providers, and request access to or deletion of personal information, subject to applicable law. Depending on where you live, you may have additional privacy rights.'],
      ['9. Children', 'Vequeail is not intended for children who are under the age at which they may independently consent to online services in their location. We do not knowingly seek to collect children’s personal information.'],
      ['10. International processing', 'You understand that service providers may process information in countries other than your own, where privacy protections may differ. Where required, appropriate transfer safeguards should be used by the service operator.'],
      ['11. Policy changes and contact', 'We may update this Policy as the service changes and will revise the date above. For privacy questions or requests, use the contact method provided in the Vequeail service or its official project listing.'],
    ],
  },
}

function safeEmailDocument(html = '') {
  const safeMarkup = html
    .replace(/<\s*(script|form|object|embed|iframe|frame|frameset|applet|base)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|form|object|embed|iframe|frame|frameset|applet|base)\b[^>]*\/?\s*>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src|xlink:href)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '$1="#"')
  const frameStyles = '<meta name="viewport" content="width=device-width, initial-scale=1"><style>html{color-scheme:light}body{margin:0!important;padding:16px!important;max-width:100%;overflow-wrap:anywhere;font:14px/1.65 Arial,sans-serif}img,video{max-width:100%!important;height:auto!important}table{max-width:100%!important}pre{white-space:pre-wrap;overflow-wrap:anywhere}a{overflow-wrap:anywhere}</style>'
  if (/<html[\s>]/i.test(safeMarkup)) {
    return /<head[\s>]/i.test(safeMarkup)
      ? safeMarkup.replace(/<head([^>]*)>/i, `<head$1>${frameStyles}`)
      : safeMarkup.replace(/<html([^>]*)>/i, `<html$1><head>${frameStyles}</head>`)
  }
  return `<!doctype html><html><head>${frameStyles}</head><body>${safeMarkup}</body></html>`
}

function senderIcon(email = '') { const domain = email.split('@')[1]?.toLowerCase(); return domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64` : '' }

function formatFileSize(size = 0) {
  if (!size) return ''
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function App() {
  const [session, setSession] = useState(null)
  const [authMode, setAuthMode] = useState('login')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authName, setAuthName] = useState('')
  const [authConfirmPassword, setAuthConfirmPassword] = useState('')
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [authNotice, setAuthNotice] = useState('')
  const [demoMode, setDemoMode] = useState(false)
  const [accounts, setAccounts] = useState([])
  const [messages, setMessages] = useState([])
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [nextCursor, setNextCursor] = useState(null)
  const messagesRef = useRef(messages)
  const [backendStatus, setBackendStatus] = useState({ ready: false, providers: {} })
  const [folder, setFolder] = useState('inbox')
  const [activeAccount, setActiveAccount] = useState('all')
  const [filter, setFilter] = useState('all')
  const [category, setCategory] = useState('All mail')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [composeOpen, setComposeOpen] = useState(false)
  const [accountsOpen, setAccountsOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [busyAction, setBusyAction] = useState(false)
  const [compose, setCompose] = useState({ to: '', subject: '', body: '', accountId: '' })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [policyOpen, setPolicyOpen] = useState('')
  const [readerWidth, setReaderWidth] = useState(560)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('vequeail-theme') || 'cloud')
  const searchInputRef = useRef(null)
  messagesRef.current = messages

  useEffect(() => {
    localStorage.setItem('vequeail-theme', theme)
  }, [theme])

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    if (!supabase) return undefined
    let alive = true
    supabase.auth.getSession().then(({ data }) => { if (alive) setSession(data?.session || null) })
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!alive) return
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true)
      setSession(nextSession)
      if (!nextSession) setDemoMode(false)
    })
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    if (demoMode) {
      try {
        const storedMessages = JSON.parse(localStorage.getItem('vequeail-demo-messages') || 'null')
        const storedAccounts = JSON.parse(localStorage.getItem('vequeail-demo-accounts') || 'null')
        setAccounts(Array.isArray(storedAccounts) ? storedAccounts : demoAccountsSeed)
        setMessages(Array.isArray(storedMessages) ? storedMessages : demoMessagesSeed)
      } catch {
        localStorage.removeItem('vequeail-demo-messages')
        localStorage.removeItem('vequeail-demo-accounts')
        setAccounts(demoAccountsSeed)
        setMessages(demoMessagesSeed)
      }
      return
    }
    if (!session) return
    let alive = true
    const token = session.access_token
    async function load() {
      try {
        const callbackParams = new URLSearchParams(window.location.search)
        const composioId = callbackParams.get('connected_account_id')
        const composioSessionUri = callbackParams.get('session_uri')
        if (callbackParams.has('composio_outlook') || composioSessionUri) {
          // Redeem one-time callback data only once, then remove it from the URL.
          window.history.replaceState({}, '', window.location.pathname)
          if (composioSessionUri || (callbackParams.get('status') === 'success' && composioId)) {
            const completion = await fetch('/api/composio/outlook/complete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify(composioSessionUri ? { sessionUri: composioSessionUri } : { connectedAccountId: composioId }),
            })
            const completionData = await completion.json().catch(() => ({}))
            if (!completion.ok) {
              const detail = typeof completionData.error === 'string'
                ? completionData.error
                : completionData.error?.message || completionData.message
              throw new Error(detail || `Outlook connection verification failed (HTTP ${completion.status}).`)
            }
            setNotice(`Outlook connected: ${completionData.email}`)
          } else if (callbackParams.get('status') === 'failed') {
            setNotice('Outlook connection was cancelled or could not be completed. Please try again.')
          } else {
            throw new Error('Composio returned to Vequeail without a connection ID or identity-verification session. Check the Composio callback URL configuration.')
          }
          window.history.replaceState({}, '', window.location.pathname)
        }
        const [statusRes, accountRes] = await Promise.all([
          fetch('/api/status'),
          fetch('/api/accounts', { headers: { Authorization: `Bearer ${token}` } }),
        ])
        const status = statusRes.ok ? await statusRes.json() : { ready: false, providers: {} }
        if (!alive) return
        setBackendStatus(status)
        if (!accountRes.ok) {
          const err = await accountRes.json().catch(() => ({}))
          setAccounts([])
          setMessages([])
          if (accountRes.status !== 503) setNotice(err.error || 'Could not load your connected accounts.')
          return
        }
        const accountData = await accountRes.json()
        if (!alive) return
        setAccounts(accountData.accounts || [])
        if (accountData.accounts?.length) await loadMessages(token, { folder: 'inbox', accountId: 'all', search: '' })
        else setMessages([])
      } catch (error) {
        if (alive) {
          setBackendStatus({ ready: false, providers: {} })
          setAccounts([])
          setMessages([])
          setNotice(error?.message || 'Vequeail could not load your connected mailboxes. Please refresh and try again.')
        }
      }
    }
    load()
    const params = new URLSearchParams(window.location.search)
    const connected = params.get('connected')
    const connectError = params.get('connect_error')
    if (connected) {
      setNotice(`${connected === 'google' ? 'Gmail' : 'Outlook'} connected. Your inbox is ready to sync.`)
      window.history.replaceState({}, '', window.location.pathname)
    } else if (connectError) {
      setNotice(`Account connection did not finish: ${connectError}`)
      window.history.replaceState({}, '', window.location.pathname)
    }
    return () => { alive = false }
    // loadMessages is intentionally tied to the current authenticated session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, demoMode])

  const loadMessages = useCallback(async (token = session?.access_token, view = {}) => {
    if (!token) return
    const append = Boolean(view.append)
    const cursor = view.cursor ?? (append ? nextCursor : null)
    if (append && (!cursor || loadingMore)) return
    if (append) setLoadingMore(true)
    else setMessagesLoading(true)
    try {
    const params = new URLSearchParams({ folder: view.folder || folder || 'inbox' })
      const selectedAccount = view.accountId ?? activeAccount
      if (selectedAccount && selectedAccount !== 'all') params.set('accountId', selectedAccount)
      const activeSearch = view.search ?? search
      if (activeSearch) params.set('search', activeSearch)
      const cacheKey = `${session?.user?.id || 'demo'}:${params.toString()}`
      const storageKey = `vequeail-mail-cache:${cacheKey}`
      if (!append) {
        try {
          const cached = JSON.parse(localStorage.getItem(storageKey) || 'null')
          if (cached && Date.now() - cached.savedAt < 60_000) {
            setMessages(cached.messages || [])
            setNextCursor(cached.nextCursor || null)
            return
          }
        } catch { /* Ignore a stale or malformed local cache. */ }
      }
      if (cursor) params.set('cursor', cursor)
      const cached = mailboxCache.get(cacheKey)
      if (cached && !append && Date.now() - cached.savedAt < 60_000) { setMessages(cached.messages); setNextCursor(cached.nextCursor || null); return }
      const response = await fetch(`/api/messages?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Could not sync inbox.')
      const data = await response.json()
      const merged = append ? [...messagesRef.current, ...(data.messages || [])] : data.messages || []
      setMessages(merged)
      setNextCursor(data.nextCursor || null)
      if (!append) mailboxCache.set(cacheKey, { savedAt: Date.now(), messages: merged, nextCursor: data.nextCursor })
      try { localStorage.setItem(storageKey, JSON.stringify({ savedAt: Date.now(), messages: merged, nextCursor: data.nextCursor || null })) } catch { /* Storage may be full; in-memory caching still works. */ }
    } catch (error) {
      setNotice(error.message || 'Could not sync inbox.')
    } finally {
      setMessagesLoading(false)
      setLoadingMore(false)
    }
  }, [session?.access_token, session?.user?.id, folder, activeAccount, search, nextCursor, loadingMore])

  useEffect(() => {
    if (!session || demoMode || !accounts.length) return
    loadMessages(session.access_token, { folder, accountId: activeAccount, search })
    // loadMessages changes when cache/page state changes; the view inputs below determine when a fresh page is needed.
  }, [session, demoMode, accounts.length, folder, activeAccount, search])

  const saveDemo = useCallback((nextMessages, nextAccounts = accounts) => {
    setMessages(nextMessages)
    setAccounts(nextAccounts)
    localStorage.setItem('vequeail-demo-messages', JSON.stringify(nextMessages))
    localStorage.setItem('vequeail-demo-accounts', JSON.stringify(nextAccounts))
  }, [accounts])

  const allMessages = messages
  const unreadTotal = allMessages.filter((item) => item.unread).length
  const filteredMessages = useMemo(() => {
    let rows = allMessages.filter((item) => {
      const itemFolder = item.folder || 'inbox'
      if (folder === 'starred') return item.starred
      if (folder === 'all') return itemFolder !== 'trash' && itemFolder !== 'spam'
      if (folder === 'snoozed') return Boolean(item.snoozed)
      return itemFolder === folder
    })
    if (activeAccount !== 'all') rows = rows.filter((item) => item.accountId === activeAccount)
    if (filter === 'unread') rows = rows.filter((item) => item.unread)
    if (filter === 'attachments') rows = rows.filter((item) => item.attachments)
    if (category !== 'All mail' && folder !== 'sent' && folder !== 'trash') rows = rows.filter((item) => item.category === category)
    const needle = search.trim().toLowerCase()
    if (needle) rows = rows.filter((item) => [item.from, item.fromEmail, item.to, item.subject, item.snippet, item.body].join(' ').toLowerCase().includes(needle))
    return [...rows].sort((a, b) => new Date(b.receivedAt || b.date || 0).getTime() - new Date(a.receivedAt || a.date || 0).getTime() || (a.age || 0) - (b.age || 0))
  }, [allMessages, folder, activeAccount, filter, category, search])

  const selectedMessage = allMessages.find((item) => item.id === selectedId) || null
  const accountForMessage = (id) => accounts.find((item) => item.id === id)
  const folderTitle = ({ inbox: 'Inbox', all: 'All mail', starred: 'Starred', snoozed: 'Snoozed', sent: 'Sent', drafts: 'Drafts', archive: 'Archive', spam: 'Spam', trash: 'Trash' })[folder] || 'Inbox'

  async function refreshInbox() {
    setBusyAction(true)
    if (demoMode) {
      setNotice('Demo inbox refreshed. No real mailbox is connected in demo mode.')
    } else {
      await loadMessages()
      setNotice('Inbox sync complete.')
    }
    setBusyAction(false)
  }

  async function handleAuth(event) {
    event.preventDefault()
    setAuthNotice('')
    if (!supabase || !isSupabaseConfigured) {
      setAuthNotice('Supabase is not configured. You can still explore the demo inbox.')
      return
    }
    setAuthBusy(true)
    try {
      if (recoveryMode) {
        if (authPassword.length < 8) throw new Error('Use a password with at least 8 characters.')
        if (authPassword !== authConfirmPassword) throw new Error('Those passwords do not match yet.')
        const { error } = await supabase.auth.updateUser({ password: authPassword })
        if (error) throw error
        setRecoveryMode(false)
        setAuthPassword('')
        setAuthConfirmPassword('')
        setAuthNotice('Your password has been updated. You can continue to your inbox.')
        return
      }
      if (authMode === 'signup') {
        if (!termsAccepted) throw new Error('Please accept the Terms and Privacy Policy to continue.')
        if (authName.trim().length < 2) throw new Error('Please enter your name.')
        if (authPassword.length < 8) throw new Error('Use a password with at least 8 characters.')
        if (authPassword !== authConfirmPassword) throw new Error('Those passwords do not match yet.')
        const { data, error } = await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword, options: { data: { full_name: authName.trim() }, emailRedirectTo: AUTH_REDIRECT_URL } })
        if (error) throw error
        if (!data.session) setAuthNotice('Check your email to confirm your Vequeail account, then sign in.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword })
        if (error) throw error
      }
    } catch (error) { setAuthNotice(error.message || 'Something went wrong.') }
    finally { setAuthBusy(false) }
  }

  async function handleForgotPassword() {
    if (!supabase) { setAuthNotice('Supabase is not configured.'); return }
    if (!authEmail.trim()) { setAuthNotice('Enter your email address first.'); return }
    const { error } = await supabase.auth.resetPasswordForEmail(authEmail.trim(), { redirectTo: AUTH_REDIRECT_URL })
    setAuthNotice(error ? error.message : 'Password reset instructions have been sent, if an account exists.')
  }

  function enterDemo() {
    setDemoMode(true)
    setFolder('inbox')
    setActiveAccount('all')
    setFilter('all')
    setCategory('All mail')
    setSelectedId(null)
    setNotice('You are exploring sample data. Connect your own accounts to see real email.')
  }

  async function signOut() {
    if (demoMode) {
      setDemoMode(false)
      setAccounts([])
      setMessages([])
      return
    }
    await supabase?.auth.signOut()
    setAccounts([])
    setMessages([])
  }

  async function performAction(message, action) {
    if (!message) return
    if (demoMode) {
      let next = [...messages]
      if (action === 'delete') next = next.map((item) => item.id === message.id ? { ...item, folder: 'trash', unread: false } : item)
      else if (action === 'archive') next = next.map((item) => item.id === message.id ? { ...item, folder: 'archive' } : item)
      else if (action === 'read') next = next.map((item) => item.id === message.id ? { ...item, unread: false } : item)
      else if (action === 'unread') next = next.map((item) => item.id === message.id ? { ...item, unread: true } : item)
      else if (action === 'star') next = next.map((item) => item.id === message.id ? { ...item, starred: !item.starred } : item)
      else if (action === 'spam') next = next.map((item) => item.id === message.id ? { ...item, folder: 'spam' } : item)
      saveDemo(next)
      if (['delete', 'archive', 'spam'].includes(action)) setSelectedId(null)
      return
    }
    try {
      const response = await fetch('/api/messages/action', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ accountId: message.accountId, messageId: message.remoteId || message.id, action, value: action === 'star' ? !message.starred : undefined }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'That action could not be completed.')
      mailboxCache.clear()
      await loadMessages()
      if (['delete', 'archive', 'spam'].includes(action)) setSelectedId(null)
    } catch (error) { setNotice(error.message) }
  }

  function openMessage(message) {
    setSelectedId(message.id)
    if (message.unread) performAction(message, 'read')
  }

  async function connectProvider(provider) {
    if (demoMode) {
      const exists = accounts.some((account) => account.provider === provider && account.demo)
      if (exists) { setNotice(`A sample ${provider === 'google' ? 'Gmail' : 'Outlook'} account is already in this demo.`); return }
      const newAccount = { id: `demo-${provider}-${Date.now()}`, provider, email: provider === 'google' ? 'another.account@gmail.com' : 'another@outlook.com', display_name: `Sample ${provider === 'google' ? 'Gmail' : 'Outlook'}`, demo: true }
      saveDemo(messages.map((message) => message), [...accounts, newAccount])
      setNotice('Sample account added. Demo data only.')
      return
    }
    if (!session?.access_token) { setNotice('Sign in to Vequeail before connecting an email account.'); return }
    try {
      const response = await fetch(`/api/oauth/${provider}/start`, { headers: { Authorization: `Bearer ${session.access_token}` } })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || `Provider connection could not start (HTTP ${response.status}).`)
      if (!data.authorizationUrl) throw new Error('The provider did not return an authorization link. Refresh the page and try again.')
      window.location.assign(data.authorizationUrl)
    } catch (error) { setNotice(error.message) }
  }

  async function disconnectAccount(account) {
    if (demoMode) {
      const nextAccounts = accounts.filter((item) => item.id !== account.id)
      saveDemo(messages.filter((item) => item.accountId !== account.id), nextAccounts)
      if (activeAccount === account.id) setActiveAccount('all')
      setNotice('Sample account removed from this demo.')
      return
    }
    try {
      const response = await fetch(`/api/accounts/${account.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${session.access_token}` } })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not disconnect account.')
      setAccounts((items) => items.filter((item) => item.id !== account.id))
      setMessages((items) => items.filter((item) => item.accountId !== account.id))
      if (activeAccount === account.id) setActiveAccount('all')
    } catch (error) { setNotice(error.message) }
  }

  async function sendMessage(event) {
    event.preventDefault()
    if (!compose.to.trim() || !compose.subject.trim() || !compose.body.trim()) return
    const accountId = compose.accountId || accounts[0]?.id
    if (demoMode) {
      const account = accountForMessage(accountId) || accounts[0]
      const sent = { id: `sent-${Date.now()}`, accountId: account?.id, from: account?.email || 'You', fromEmail: account?.email || 'you@example.com', to: compose.to, initials: 'ME', color: 'violet', subject: compose.subject, snippet: compose.body.slice(0, 120), body: compose.body, time: 'Just now', date: new Date().toISOString(), receivedAt: new Date().toISOString(), unread: false, starred: false, folder: 'sent', category: 'Personal', attachments: compose.files?.length || 0 }
      saveDemo([sent, ...messages])
      setFolder('sent')
      setSelectedId(sent.id)
      setComposeOpen(false)
      setCompose({ to: '', subject: '', body: '', accountId: '' })
      setNotice('Sample message added to Sent. Nothing was actually emailed.')
      return
    }
    try {
      const attachments = await Promise.all((compose.files || []).map((file) => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve({ filename: file.name, mimeType: file.type || 'application/octet-stream', contentBase64: String(reader.result).split(',')[1] }); reader.onerror = reject; reader.readAsDataURL(file) })))
      const response = await fetch('/api/send', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ accountId, to: compose.to, subject: compose.subject, body: compose.body, attachments }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Message could not be sent.')
      mailboxCache.clear()
      setComposeOpen(false)
      setCompose({ to: '', subject: '', body: '', accountId: '' })
      setNotice('Email sent.')
      setFolder('sent')
      await loadMessages()
    } catch (error) { setNotice(error.message) }
  }

  function replyTo(message, forward = false) {
    const account = accountForMessage(message.accountId)
    const noReply = /(?:no[-_.]?reply|do[-_.]?not[-_.]?reply|donotreply)/i.test(message.fromEmail || '')
    if (!forward && noReply) setNotice('This sender appears not to accept replies. Your reply may not be delivered or read.')
    setCompose({
      to: forward ? '' : (message.fromEmail || message.from || ''),
      subject: `${forward ? 'Fwd' : 'Re'}: ${message.subject || '(no subject)'}`,
      body: `\n\n${forward ? '---------- Forwarded message ----------' : 'On ' + (message.date || message.time || 'earlier') + ', ' + message.from + ' wrote:'}\n${message.body || message.snippet || ''}`,
      accountId: account?.id || accounts[0]?.id || '',
    })
    setComposeOpen(true)
  }

  function navigate(nextFolder) {
    setFolder(nextFolder)
    setCategory('All mail')
    setFilter('all')
    setSelectedId(null)
    setMobileNavOpen(false)
  }

  const navItems = [
    ['inbox', 'Inbox', 'inbox', unreadTotal], ['starred', 'Starred', 'star', null], ['snoozed', 'Snoozed', 'clock', null],
    ['sent', 'Sent', 'send', null], ['drafts', 'Drafts', 'draft', null], ['archive', 'Archive', 'archive', null], ['spam', 'Spam', 'spam', null], ['trash', 'Trash', 'trash', null],
  ]

  const policyRoute = window.location.pathname === '/terms' ? 'terms' : window.location.pathname === '/privacy' ? 'privacy' : ''
  if (policyRoute) {
    const policy = policyContent[policyRoute]
    return <main className="legal-page"><header className="legal-header"><a href="/" className="legal-brand"><Brand /></a><a href="/" className="legal-back">Back to Vequeail</a></header><article className="legal-card"><div className="legal-eyebrow">VEQUEAIL · LEGAL</div><h1>{policy.title}</h1><p className="legal-updated">{policy.updated}</p><p className="legal-intro">{policy.intro}</p><nav className="legal-nav" aria-label="Legal documents"><a className={policyRoute === 'terms' ? 'current' : ''} href="/terms">Terms of Service</a><a className={policyRoute === 'privacy' ? 'current' : ''} href="/privacy">Privacy Policy</a></nav><div className="legal-sections">{policy.sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}</div><footer><span>Questions? Contact the Vequeail service operator through the official project listing.</span><a href="/">Return to sign in</a></footer></article></main>
  }

  const docsRoute = window.location.pathname === '/docs'
  if (docsRoute) return <Suspense fallback={<main className="documentation-loading">Loading documentation…</main>}><Documentation /></Suspense>

  if ((!session && !demoMode) || recoveryMode) {
    return <main className="auth-screen">
      <div className="auth-ambient auth-ambient-a" /><div className="auth-ambient auth-ambient-b" />
      <section className="auth-layout">
        <aside className="auth-story">
          <div className="auth-story-top"><Brand /><span className="early-pill"><i /> EARLY ACCESS</span></div>
          <div className="auth-story-copy"><div className="kicker"><span className="kicker-dot" /> A CLEARER WAY TO EMAIL</div><h1>All your email.<br />One <em>calm</em> place.</h1><p>Bring every inbox together. Find what matters. Keep moving.</p></div>
          <div className="auth-mini-window"><div className="mini-window-head"><span><i /> Your inbox, in sync</span><small>ONE VIEW</small></div><div className="mini-mail"><span className="mini-avatar mini-a">M</span><div><b>Maya Chen</b><small>Your design team shared a new file</small></div><time>9:42</time></div><div className="mini-mail"><span className="mini-avatar mini-b">O</span><div><b>Microsoft 365</b><small>Your monthly account summary</small></div><time>8:16</time></div><div className="mini-mail"><span className="mini-avatar mini-c">N</span><div><b>Noah Williams</b><small>A small update to your project</small></div><time>Yest.</time></div></div>
          <div className="auth-story-foot"><span><Icon name="shield" size={15} /> Your accounts stay yours.</span><span>ONE INBOX. EVERY ACCOUNT.</span></div>
        </aside>
        <section className="auth-form-panel">
          <div className="auth-mobile-brand"><Brand /></div>
          <div className="auth-form-inner">
            <div className="auth-symbol"><Icon name="mail" size={21} /></div>
            <div className="auth-kicker">YOUR EMAIL, IN ONE PLACE</div>
            <h2>{recoveryMode ? 'Choose a new password.' : authMode === 'signup' ? 'Create your space.' : 'Welcome back.'}</h2>
            <p className="auth-subtitle">{recoveryMode ? 'Make it strong, memorable, and yours.' : authMode === 'signup' ? 'A better home for all your inboxes starts here.' : 'Sign in to pick up right where you left off.'}</p>
            <form onSubmit={handleAuth} className="auth-fields">
              {recoveryMode ? <><label>New password<input type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} required autoComplete="new-password" /></label><label>Confirm new password<input type="password" value={authConfirmPassword} onChange={(e) => setAuthConfirmPassword(e.target.value)} placeholder="Enter it once more" required autoComplete="new-password" /></label></> : <>{authMode === 'signup' && <label>Your name<input value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="How should we call you?" required minLength={2} /></label>}<label>Email address<input type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email" /></label><label>Password<input type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} required autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} /></label>{authMode === 'signup' && <label>Confirm password<input type="password" value={authConfirmPassword} onChange={(e) => setAuthConfirmPassword(e.target.value)} placeholder="Enter your password again" required autoComplete="new-password" /></label>}</>}
              {!recoveryMode && authMode === 'signup' && <label className="policy-consent"><input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} required /><span>I agree to the <button type="button" onClick={(e) => { e.preventDefault(); window.location.assign('/terms') }}>Terms of Service</button> and acknowledge the <button type="button" onClick={(e) => { e.preventDefault(); window.location.assign('/privacy') }}>Privacy Policy</button>.</span></label>}
              {!recoveryMode && authMode === 'login' && <div className="auth-help"><span><Icon name="shield" size={13} /> Private by design</span><button type="button" onClick={handleForgotPassword}>Forgot password?</button></div>}
              {authNotice && <div className="auth-notice">{authNotice}</div>}
              <button className="primary-button auth-submit" disabled={authBusy}>{authBusy ? 'Please wait…' : recoveryMode ? 'Update password' : authMode === 'signup' ? 'Create account' : 'Sign in'} <Icon name="chevron" size={17} /></button>
            </form>
            {recoveryMode ? <div className="auth-switch"><button onClick={() => { setRecoveryMode(false); setAuthNotice('') }}>Back to sign in</button></div> : <div className="auth-switch">{authMode === 'signup' ? 'Already have an account?' : 'New to Vequeail?'} <button onClick={() => { setAuthMode(authMode === 'signup' ? 'login' : 'signup'); setAuthNotice('') }}>{authMode === 'signup' ? 'Sign in' : 'Create an account'}</button></div>}
            <div className="auth-divider"><span /> OR <span /></div>
            <button className="demo-entry" onClick={enterDemo}><span className="demo-entry-icon"><Icon name="grid" size={17} /></span><span><b>Explore the demo inbox</b><small>Try the workspace with sample emails. No sign-up needed.</small></span><Icon name="chevron" size={17} /></button>
            <div className="auth-trust"><span><Icon name="shield" size={14} /> Secure authentication</span><i /> <span>Powered by Supabase</span></div>
            <div className="policy-footer"><button type="button" onClick={() => window.location.assign('/terms')}>Terms of Service</button><span>·</span><button type="button" onClick={() => window.location.assign('/privacy')}>Privacy Policy</button></div>
          </div>
          <footer className="auth-footer"><span>© 2026 Vequeail</span><span>VEH-KWELL</span></footer>
        </section>
      </section>
      <div className="auth-bottomline">A LITTLE MORE ROOM TO THINK</div>
      {policyOpen && <div className="policy-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPolicyOpen('') }}><section className="policy-dialog" role="dialog" aria-modal="true" aria-labelledby="policy-title"><header><div><h2 id="policy-title">{policyContent[policyOpen].title}</h2><small>{policyContent[policyOpen].updated}</small></div><button type="button" className="icon-button" aria-label="Close policy" onClick={() => setPolicyOpen('')}>×</button></header><div className="policy-document"><p className="policy-intro">{policyContent[policyOpen].intro}</p>{policyContent[policyOpen].sections.map(([heading, body]) => <section key={heading}><h3>{heading}</h3><p>{body}</p></section>)}</div><footer>{policyOpen === 'terms' ? <button type="button" className="policy-switch" onClick={() => window.location.assign('/privacy')}>Read Privacy Policy</button> : <button type="button" className="policy-switch" onClick={() => window.location.assign('/terms')}>Read Terms of Service</button>}<button type="button" className="primary-button" onClick={() => setPolicyOpen('')}>Close</button></footer></section></div>}
    </main>
  }

  return <div className={`app-shell ${mobileNavOpen ? 'nav-open' : ''}`} data-theme={theme}>
    <div className="mobile-topbar"><button className="icon-button" onClick={() => setMobileNavOpen(!mobileNavOpen)} aria-label="Open navigation"><Icon name="menu" /></button><Brand compact /><button className="icon-button" onClick={() => setAccountsOpen(true)} aria-label="Manage accounts"><Icon name="plus" /></button></div>
    <aside className="sidebar">
      <div className="sidebar-brand-row"><Brand /><button className="icon-button sidebar-close" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation"><Icon name="close" /></button></div>
      <button className="compose-button" onClick={() => { setCompose({ to: '', subject: '', body: '', accountId: accounts[0]?.id || '' }); setComposeOpen(true) }}><Icon name="plus" size={19} /> Compose</button>
      <div className="nav-section-label">MAILBOX</div>
      <nav className="main-nav" aria-label="Mail folders">
        {navItems.map(([id, label, icon, count]) => <button key={id} className={`nav-item ${folder === id ? 'active' : ''}`} onClick={() => navigate(id)}><Icon name={icon} size={18} /><span>{label}</span>{count > 0 && <b className="nav-count">{count > 99 ? '99+' : count}</b>}</button>)}
        <button className={`nav-item ${folder === 'all' ? 'active' : ''}`} onClick={() => navigate('all')}><Icon name="grid" size={18} /><span>All mail</span></button>
      </nav>
      <div className="nav-section-label">RESOURCES</div>
      <nav className="main-nav" aria-label="Resources">
        <button className="nav-item" onClick={() => window.location.assign('/docs')}><Icon name="book" size={18} /><span>Documentation</span></button>
      </nav>
      <div className="sidebar-separator" />
      <div className="accounts-heading"><span>YOUR ACCOUNTS</span><button className="tiny-icon-button" onClick={() => setAccountsOpen(true)} aria-label="Add account"><Icon name="plus" size={16} /></button></div>
      <button className={`account-row ${activeAccount === 'all' ? 'account-row-active' : ''}`} onClick={() => { setActiveAccount('all'); setMobileNavOpen(false) }}><span className="account-stack"><ProviderIcon provider="google" /><ProviderIcon provider="microsoft" /></span><span>All inboxes</span><small>{accounts.length}</small></button>
      {accounts.map((account) => <button className={`account-row ${activeAccount === account.id ? 'account-row-active' : ''}`} key={account.id} onClick={() => { setActiveAccount(account.id); setMobileNavOpen(false) }}><ProviderIcon provider={account.provider} /><span className="account-email">{account.email}</span><i className="account-dot" /></button>)}
      <button className="add-account-link" onClick={() => setAccountsOpen(true)}><Icon name="plus" size={15} /> Add another account</button>
      <div className="sidebar-spacer" />
      <div className="privacy-card"><span className="privacy-icon"><Icon name="shield" size={16} /></span><div><b>Your inbox, your rules.</b><small>Account access stays under your control.</small></div></div>
      <div className="sidebar-bottom"><button className="nav-item" onClick={() => setSettingsOpen(true)}><Icon name="settings" size={18} /><span>Settings</span></button><div className="profile-row"><span className="profile-avatar">{session?.user?.user_metadata?.avatar_url || session?.user?.user_metadata?.picture ? <img src={session.user.user_metadata.avatar_url || session.user.user_metadata.picture} alt="" referrerPolicy="no-referrer" /> : formatInitials(session?.user?.user_metadata?.full_name || (demoMode ? 'Demo User' : 'Ariyan'))}</span><div><b>{session?.user?.user_metadata?.full_name || (demoMode ? 'Demo workspace' : session?.user?.email?.split('@')[0] || 'Your workspace')}</b><small>{demoMode ? 'Sample data' : session?.user?.email}</small></div><button className="tiny-icon-button" onClick={() => setProfileMenuOpen(!profileMenuOpen)} title="Account options" aria-label="Account options"><Icon name="more" size={17} /></button>{profileMenuOpen && <div className="profile-menu"><button className="profile-menu-link" onClick={() => { setProfileMenuOpen(false); window.location.assign('/terms') }}>Terms of Service</button><button className="profile-menu-link" onClick={() => { setProfileMenuOpen(false); window.location.assign('/privacy') }}>Privacy Policy</button><div className="profile-menu-divider" /><button className="profile-menu-signout" onClick={() => { setProfileMenuOpen(false); signOut() }}>{demoMode ? 'Exit demo workspace' : 'Sign out'}</button></div>}</div></div>
    </aside>
    {mobileNavOpen && <button className="nav-backdrop" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation" />}

    <main className="workspace">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><b>{folderTitle}</b></div><div className="topbar-actions"><label className="search-box"><Icon name="search" size={17} /><input ref={searchInputRef} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search all mail" /><kbd>⌘ K</kbd>{search && <button onClick={() => setSearch('')} aria-label="Clear search"><Icon name="close" size={14} /></button>}</label><button className={`icon-button ${busyAction ? 'is-loading' : ''}`} onClick={refreshInbox} title="Refresh inbox"><Icon name="refresh" /></button><span className="topbar-divider" /><button className="help-chip" onClick={() => setAccountsOpen(true)}><Icon name="plus" size={15} /> Add account</button><span className="top-avatar">{session?.user?.user_metadata?.avatar_url || session?.user?.user_metadata?.picture ? <img src={session.user.user_metadata.avatar_url || session.user.user_metadata.picture} alt="" referrerPolicy="no-referrer" /> : formatInitials(session?.user?.user_metadata?.full_name || 'Ariyan')}</span></div></header>
      <section className={`mail-workspace ${selectedMessage ? 'reader-visible' : ''}`} style={{ '--reader-width': `${readerWidth}px` }}>
        <div className="mail-main-column">
          <div className="mail-heading"><div><div className="page-eyebrow">YOUR MAIL</div><h1>{folderTitle}<span className="heading-count">{filteredMessages.length}</span></h1><p>{folder === 'inbox' ? `${unreadTotal} unread messages across ${accounts.length} account${accounts.length === 1 ? '' : 's'}` : `Messages in ${folderTitle.toLowerCase()}`}</p></div><div className="heading-actions"><button className="icon-button desktop-only" onClick={refreshInbox} title="Refresh"><Icon name="refresh" /></button><button className="filter-button" onClick={() => setFilter(filter === 'unread' ? 'all' : 'unread')}><Icon name="grid" size={15} /> {filter === 'unread' ? 'Unread only' : 'Filters'} <Icon name="down" size={13} /></button></div></div>
          {!demoMode && !accounts.length ? <div className="empty-connect-card"><div className="empty-connect-art"><span className="empty-art-circle"><Icon name="mail" size={27} /></span><span className="empty-art-plus">+</span></div><h2>Bring your inboxes together.</h2><p>Connect Gmail or Outlook to see your real messages here. Your account stays separate and you can disconnect it whenever you like.</p><div className="empty-connect-actions"><button className="provider-connect-button" onClick={() => setAccountsOpen(true)}><ProviderIcon provider="google" /> Connect Gmail</button><button className="provider-connect-button" onClick={() => setAccountsOpen(true)}><ProviderIcon provider="microsoft" /> Connect Outlook</button></div><small>{backendStatus.ready ? 'Your mailbox connection service is ready.' : 'One-time server setup is needed before provider sign-in can begin.'}</small></div> : <>
            <div className="list-controls"><div className="list-tabs"><button className={category === 'All mail' ? 'selected' : ''} onClick={() => setCategory('All mail')}>All mail</button><button className={category === 'Personal' ? 'selected' : ''} onClick={() => setCategory('Personal')}>Personal</button><button className={category === 'Updates' ? 'selected' : ''} onClick={() => setCategory('Updates')}>Updates</button><button className={category === 'Promotions' ? 'selected' : ''} onClick={() => setCategory('Promotions')}>Promotions</button></div><div className="list-filter-pills"><button className={filter === 'unread' ? 'pill-active' : ''} onClick={() => setFilter(filter === 'unread' ? 'all' : 'unread')}>Unread</button><button className={filter === 'attachments' ? 'pill-active' : ''} onClick={() => setFilter(filter === 'attachments' ? 'all' : 'attachments')}>Attachments</button></div></div>
            <div className="message-list" role="list" aria-label="Email messages" onScroll={(event) => { const box = event.currentTarget; if (nextCursor && !loadingMore && box.scrollHeight - box.scrollTop - box.clientHeight < 180) loadMessages(session?.access_token, { append: true, cursor: nextCursor }) }}>
              {filteredMessages.map((message) => <article role="listitem" key={message.id} className={`message-row ${message.unread ? 'message-unread' : ''} ${selectedId === message.id ? 'message-selected' : ''}`}>
                <button className="message-open" onClick={() => openMessage(message)} aria-label={`Open ${message.subject}`}>
                  <span className={`sender-avatar avatar-${message.color || 'violet'}`}><img src={senderIcon(message.fromEmail)} onError={(e) => { e.currentTarget.replaceWith(Object.assign(document.createElement('span'), { textContent: formatInitials(message.from) })) }} alt="" /></span>
                  <span className="message-row-main"><span className="message-sender-line"><b className="message-sender">{message.from || message.fromEmail}</b><small className="message-account">{accountForMessage(message.accountId)?.email || ''}</small></span><span className="message-subject-line"><b>{message.subject || '(no subject)'}</b><span> · {message.snippet}</span></span><span className="message-mobile-meta">{getTimeLabel(message)}</span></span>
                  <span className="message-meta"><time>{getTimeLabel(message)}</time><span className="message-indicators">{message.attachments > 0 && <Icon name="attach" size={14} />}{message.starred && <Icon name="star" size={14} className="star-filled" />}{message.unread && <i className="unread-dot" />}</span></span>
                </button>
                <button className={`row-star ${message.starred ? 'is-starred' : ''}`} onClick={() => performAction(message, 'star')} aria-label={message.starred ? 'Remove star' : 'Add star'}><Icon name="star" size={16} /></button>
              </article>)}
              {!filteredMessages.length && <div className="empty-list" role="status" aria-live="polite"><span className="empty-list-icon">{messagesLoading ? <span className="loading-spinner" aria-hidden="true" /> : <Icon name={search ? 'search' : folder === 'starred' ? 'star' : 'inbox'} size={23} />}</span><b>{messagesLoading ? 'Loading your mail…' : search ? 'No matching messages' : 'Nothing here yet'}</b><p>{messagesLoading ? 'Syncing messages from your connected accounts.' : search ? 'Try a different search term or clear your filters.' : 'When a message lands here, you will see it in this space.'}</p>{search && !messagesLoading && <button className="text-action" onClick={() => { setSearch(''); setCategory('All mail'); setFilter('all') }}>Clear search and filters</button>}</div>}
            </div>
          </>}
          <div className="list-footer"><span>{filteredMessages.length ? `Showing ${filteredMessages.length} message${filteredMessages.length === 1 ? '' : 's'}` : 'Your inbox is up to date'}</span><span>{loadingMore ? 'LOADING MORE…' : demoMode ? 'DEMO DATA' : 'SYNCED MAILBOXES'}</span></div>
        </div>

        <aside className={`reading-pane ${selectedMessage ? 'reading-pane-open' : ''}`}>
          {selectedMessage ? <>
            <div className="reader-toolbar"><button className="icon-button reader-close" onClick={() => setSelectedId(null)} aria-label="Close reading space" title="Close reading space"><Icon name="close" /></button><div className="reader-tools"><button className="icon-button" onClick={() => performAction(selectedMessage, selectedMessage.unread ? 'read' : 'unread')} title={selectedMessage.unread ? 'Mark as read' : 'Mark as unread'}><Icon name="mail" /></button><button className="icon-button" onClick={() => performAction(selectedMessage, 'archive')} title="Archive"><Icon name="archive" /></button><button className="icon-button" onClick={() => performAction(selectedMessage, 'delete')} title="Delete"><Icon name="trash" /></button><button className="icon-button" onClick={() => performAction(selectedMessage, 'spam')} title="Report spam"><Icon name="spam" /></button></div><label className="reader-size" title="Resize reading space"><span>Width</span><input type="range" min="380" max="820" step="20" value={readerWidth} onChange={(e) => setReaderWidth(Number(e.target.value))} aria-label="Reading space width" /></label><button className="icon-button" onClick={() => setSelectedId(null)} title="Close reading space" aria-label="Close reading space"><Icon name="close" /></button></div>
            <div className="reader-content"><div className="reader-subject-row"><h2>{selectedMessage.subject || '(no subject)'}</h2><button className={`reader-star ${selectedMessage.starred ? 'is-starred' : ''}`} onClick={() => performAction(selectedMessage, 'star')}><Icon name="star" size={18} /></button></div><div className="reader-labels"><span className="reader-label">{selectedMessage.category || 'Inbox'}</span><span className="reader-label reader-label-account">{accountForMessage(selectedMessage.accountId)?.email || 'Connected account'}</span></div><div className="reader-sender"><span className={`sender-avatar avatar-${selectedMessage.color || 'violet'}`}><Icon name="mail" size={16} /></span><div><b>{selectedMessage.from || selectedMessage.fromEmail}</b><span>{selectedMessage.fromEmail || ''}</span><small>to {selectedMessage.to || 'you'}</small>{selectedMessage.cc && <small>cc {selectedMessage.cc}</small>}{selectedMessage.bcc && <small>bcc {selectedMessage.bcc}</small>}</div><time>{selectedMessage.date || getTimeLabel(selectedMessage)}</time></div>{selectedMessage.htmlBody ? <iframe className="reader-html" title={`Email content: ${selectedMessage.subject || 'message'}`} sandbox="" referrerPolicy="no-referrer" srcDoc={safeEmailDocument(selectedMessage.htmlBody)} /> : <div className="reader-body">{selectedMessage.body || selectedMessage.snippet || 'This message does not include a text preview.'}</div>}{selectedMessage.attachmentDetails?.length ? <div className="attachment-list"><h3>Attachments <span>{selectedMessage.attachmentDetails.length}</span></h3>{selectedMessage.attachmentDetails.map((attachment, index) => <div className="attachment-card" key={`${attachment.filename}-${index}`}><span className="attachment-icon"><Icon name="attach" size={17} /></span><div><b>{attachment.filename || `Attachment ${index + 1}`}</b><small>{attachment.mimeType || 'File'}{attachment.size ? ` · ${formatFileSize(attachment.size)}` : ''}{attachment.isInline ? ' · Inline image' : ''}</small></div></div>)}</div> : selectedMessage.attachments > 0 && <div className="attachment-card"><span className="attachment-icon"><Icon name="attach" size={17} /></span><div><b>{selectedMessage.attachments} attachment{selectedMessage.attachments === 1 ? '' : 's'}</b><small>File details are not available for this message.</small></div></div>}<div className="reader-reply-actions"><button className="secondary-button" onClick={() => replyTo(selectedMessage)}><Icon name="reply" size={16} /> Reply</button><button className="secondary-button" onClick={() => replyTo(selectedMessage, true)}><Icon name="forward" size={16} /> Forward</button></div></div>
          </> : <div className="reader-empty"><span className="reader-empty-graphic"><Icon name="mail" size={28} /></span><b>Your reading space</b><p>Select a message to read it here. No rush, your inbox can wait.</p><span className="reader-empty-foot"><Icon name="shield" size={13} /> Your messages stay yours</span></div>}
        </aside>
      </section>
      {notice && <div className="toast-notice" role="status"><Icon name="check" size={16} /><span>{notice}</span><button onClick={() => setNotice('')}><Icon name="close" size={14} /></button></div>}
    </main>

    {composeOpen && <div className="modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) setComposeOpen(false) }}><form className="compose-modal" onSubmit={sendMessage}><div className="modal-header"><div><b>New message</b><small>Write something worth opening.</small></div><button type="button" className="icon-button" onClick={() => setComposeOpen(false)}><Icon name="close" /></button></div><div className="compose-from"><span>From</span><select value={compose.accountId || accounts[0]?.id || ''} onChange={(e) => setCompose({ ...compose, accountId: e.target.value })}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.email}</option>)}</select></div><input className="compose-input" placeholder="To" type="email" value={compose.to} onChange={(e) => setCompose({ ...compose, to: e.target.value })} required /><input className="compose-input compose-subject" placeholder="Subject" value={compose.subject} onChange={(e) => setCompose({ ...compose, subject: e.target.value })} required /><textarea className="compose-body" placeholder="Write your message…" value={compose.body} onChange={(e) => setCompose({ ...compose, body: e.target.value })} required /><div className="compose-attachments"><label className="attachment-picker"><Icon name="attach" size={16} /> Attach files<input type="file" multiple onChange={(e) => setCompose({ ...compose, files: Array.from(e.target.files || []) })} /></label><span>{(compose.files || []).map((file) => file.name).join(" · ") || "Up to 10 MB per file"}</span></div><div className="compose-footer"><span><Icon name="shield" size={14} /> {demoMode ? 'Demo only. Nothing will be sent.' : 'Sent through the selected account.'}</span><button className="primary-button" type="submit"><Icon name="send" size={15} /> Send message</button></div></form></div>}

    {accountsOpen && <div className="modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) setAccountsOpen(false) }}><section className="account-modal"><div className="modal-header"><div><b>Manage accounts</b><small>Bring your email providers together.</small></div><button type="button" className="icon-button" onClick={() => setAccountsOpen(false)}><Icon name="close" /></button></div><div className="connected-list"><div className="modal-section-label">CONNECTED ACCOUNTS <span>{accounts.length}</span></div>{accounts.length ? accounts.map((account) => <div className="connected-account" key={account.id}><ProviderIcon provider={account.provider} size="large" /><div><b>{account.display_name || (account.provider === 'google' ? 'Gmail' : 'Outlook')}</b><small>{account.email}</small></div><span className="connected-status"><i /> Connected</span><button className="disconnect-button" onClick={() => disconnectAccount(account)}>Remove</button></div>) : <div className="no-accounts-yet">No email accounts connected yet.</div>}</div><div className="modal-section-label connect-label">ADD AN ACCOUNT</div><button className="provider-option" onClick={() => connectProvider('google')}><ProviderIcon provider="google" size="large" /><span><b>Google Gmail</b><small>{backendStatus.providers?.google ? 'Secure Google sign-in is configured' : 'Connect a personal or Workspace Gmail inbox'}</small></span><Icon name="chevron" size={17} /></button><button className="provider-option" onClick={() => connectProvider('microsoft')}><ProviderIcon provider="microsoft" size="large" /><span><b>Microsoft Outlook</b><small>{backendStatus.providers?.microsoft ? 'Microsoft sign-in is configured' : 'Connect Outlook.com or Microsoft 365'}</small></span><Icon name="chevron" size={17} /></button><div className="modal-security"><Icon name="shield" size={16} /><p>Vequeail never asks for your email password. Provider access uses official OAuth consent and can be revoked at any time.</p></div>{!demoMode && (!backendStatus.ready || !backendStatus.providers?.google || !backendStatus.providers?.microsoft) && <div className="setup-hint">Real connections need the server credentials in <code>.env</code> and the SQL migration in <code>supabase/</code>. See <b>SETUP-REAL-ACCOUNTS.md</b> in this ZIP.</div>}</section></div>}

    {settingsOpen && <div className="modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) setSettingsOpen(false) }}><section className="account-modal settings-modal"><div className="modal-header"><div><b>Settings</b><small>Your Vequeail workspace preferences.</small></div><button className="icon-button" onClick={() => setSettingsOpen(false)}><Icon name="close" /></button></div><div className="settings-row"><span><b>Appearance</b><small>Choose a comfortable color theme for your inbox.</small></span></div><div className="theme-picker">{mailThemes.map((item) => <button type="button" key={item.id} className={`theme-card ${theme === item.id ? 'theme-card-active' : ''}`} onClick={() => setTheme(item.id)} aria-pressed={theme === item.id}><span className={`theme-preview theme-preview-${item.id}`}><i /><i /><i /></span><span className="theme-copy"><b>{item.name}</b><small>{item.note}</small></span>{theme === item.id && <Icon name="check" size={16} />}</button>)}</div><div className="settings-row"><span><b>Workspace mode</b><small>{demoMode ? 'Sample inbox with local-only changes' : 'Connected account workspace'}</small></span><span className="settings-value">{demoMode ? 'DEMO' : 'LIVE'}</span></div><div className="settings-row"><span><b>Connected accounts</b><small>Manage provider permissions and connections.</small></span><button className="secondary-button" onClick={() => { setSettingsOpen(false); setAccountsOpen(true) }}>Manage</button></div><div className="settings-row"><span><b>Privacy & security</b><small>OAuth tokens are stored server-side and encrypted when configured.</small></span><Icon name="shield" size={19} /></div><button className="signout-button" onClick={signOut}>{demoMode ? 'Exit demo workspace' : 'Sign out of Vequeail'}</button></section></div>}
  </div>
}

export default App

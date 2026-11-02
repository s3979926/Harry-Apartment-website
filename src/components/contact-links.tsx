import { Mail, MessageCircle, Phone } from 'lucide-react';
import { contact, whatsappUrl } from '@/lib/contact';
import styles from './contact-links.module.css';

function Instagram({ size, strokeWidth }: { size: number; strokeWidth: number }) { return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>; }
function Facebook({ size }: { size: number; strokeWidth: number }) { return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z"/></svg>; }

export function ContactLinks({ property }: { property?: string }) {
  const links = [
    { label: 'WhatsApp', text: contact.phoneDisplay, href: whatsappUrl(property), icon: MessageCircle, external: true },
    { label: 'Instagram', text: contact.instagramName, href: contact.instagramUrl, icon: Instagram, external: true },
    { label: 'Facebook', text: contact.facebookName, href: contact.facebookUrl, icon: Facebook, external: true },
    { label: 'Phone', text: contact.phoneDisplay, href: contact.phoneHref, icon: Phone, external: false },
    { label: 'Email', text: contact.email, href: `mailto:${contact.email}`, icon: Mail, external: false },
  ];
  return <ul className={styles.links}>{links.map(({ label, text, href, icon: Icon, external }) => <li key={label}><a href={href} aria-label={`${label}: ${text}`} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}><Icon aria-hidden="true" size={19} strokeWidth={1.8}/><span><span className={styles.label}>{label}: </span>{text}</span></a></li>)}</ul>;
}

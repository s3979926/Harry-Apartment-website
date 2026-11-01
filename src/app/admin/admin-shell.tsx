'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Building2, Plus, LogOut } from 'lucide-react';
import { logout } from './login/actions';
import styles from './admin.module.css';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const links = [{ href:'/admin', label:'Dashboard', icon:LayoutDashboard }, { href:'/admin/properties', label:'All Properties', icon:Building2 }, { href:'/admin/properties/new', label:'Add Property', icon:Plus }];
  const navigation = <><nav aria-label="Admin navigation">{links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={pathname === href || (href === '/admin/properties' && pathname.includes('/edit')) ? styles.active : ''}><Icon size={18}/>{label}</Link>)}</nav><form action={logout}><button className={styles.signout}><LogOut size={18}/> Sign out</button></form></>;
  return <div className={styles.shell}><aside className={styles.sidebar}><div className={styles.logo}>HARRY <span>APARTMENTS</span><small>PROPERTY MANAGEMENT</small></div>{navigation}</aside><details className={styles.mobileNav}><summary>☰ <span>Admin navigation</span></summary>{navigation}</details><div className={styles.content}>{children}</div></div>;
}

'use client';
import { useAuth } from '@/context/AuthContext';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import styles from './Sidebar.module.css';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: '◫' },
  { href: '/documents', label: 'Documents', icon: '📄' },
  { href: '/shared', label: 'Shared', icon: '🤝' },
  { href: '/audit', label: 'Audit Logs', icon: '📋' },
];

export default function Sidebar({ isOpen, onToggle }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  return (
    <>
      {isOpen && <div className={styles.overlay} onClick={onToggle} />}
      <aside className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect x="2" y="2" width="24" height="24" rx="6" fill="url(#grad)" />
              <path d="M8 9h12M8 14h8M8 19h10" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <defs>
                <linearGradient id="grad" x1="2" y1="2" x2="26" y2="26">
                  <stop stopColor="#6366f1" />
                  <stop offset="1" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span className={styles.logoText}>DocVault</span>
        </div>

        <nav className={styles.nav}>
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navItem} ${pathname === item.href ? styles.active : ''}`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span className={styles.navLabel}>{item.label}</span>
              {pathname === item.href && <div className={styles.activeIndicator} />}
            </Link>
          ))}
        </nav>

        <div className={styles.bottomSection}>
          <div className={styles.storageInfo}>
            <div className={styles.storageBar}>
              <div className={styles.storageFill} style={{ width: '35%' }} />
            </div>
            <p className={styles.storageText}>Storage: 3.5 GB / 10 GB</p>
          </div>

          <div className={styles.userCard}>
            <div className={styles.avatar} style={{ background: user?.avatar_color || '#6366f1' }}>
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{user?.username}</span>
              <span className={styles.userRole}>{user?.role}</span>
            </div>
            <button className="btn-icon" onClick={logout} title="Logout">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

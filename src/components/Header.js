'use client';
import styles from './Header.module.css';

export default function Header({ title, subtitle, onMenuToggle, children }) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button className={`${styles.menuBtn} btn-icon`} onClick={onMenuToggle}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <div>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
      </div>
      <div className={styles.right}>
        {children}
      </div>
    </header>
  );
}

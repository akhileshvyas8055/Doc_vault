'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider, useToast } from '@/context/ToastContext';
import styles from './page.module.css';

function LoginPage() {
  const { login, register, user, loading } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isLogin) {
        await login(email, password);
        toast.success('Welcome back!');
      } else {
        if (!username) {
          toast.error('Username is required');
          setSubmitting(false);
          return;
        }
        await register(username, email, password);
        toast.success('Account created!');
      }
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingScreen}>
        <div className="loading-spinner" />
      </div>
    );
  }

  if (user) return null;

  return (
    <div className={styles.authPage}>
      <div className={styles.authBackground}>
        <div className={styles.bgOrb1} />
        <div className={styles.bgOrb2} />
        <div className={styles.bgOrb3} />
      </div>

      <div className={styles.authContainer}>
        <div className={styles.authLeft}>
          <div className={styles.brandSection}>
            <div className={styles.brandLogo}>
              <svg width="48" height="48" viewBox="0 0 28 28" fill="none">
                <rect x="2" y="2" width="24" height="24" rx="6" fill="url(#gradAuth)" />
                <path d="M8 9h12M8 14h8M8 19h10" stroke="white" strokeWidth="2" strokeLinecap="round" />
                <defs>
                  <linearGradient id="gradAuth" x1="2" y1="2" x2="26" y2="26">
                    <stop stopColor="#6366f1" />
                    <stop offset="1" stopColor="#a78bfa" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <h1 className={styles.brandName}>DocVault</h1>
            <p className={styles.brandTagline}>Cloud-Based Document Management System</p>

            <div className={styles.features}>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>🔐</span>
                <div>
                  <strong>AES-256 Encryption</strong>
                  <p>Military-grade file encryption</p>
                </div>
              </div>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>📂</span>
                <div>
                  <strong>Version Control</strong>
                  <p>Track every change with full history</p>
                </div>
              </div>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>🤝</span>
                <div>
                  <strong>Real-time Collaboration</strong>
                  <p>Share and collaborate securely</p>
                </div>
              </div>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>🔍</span>
                <div>
                  <strong>Advanced Search</strong>
                  <p>Find files with tags and filters</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.authRight}>
          <div className={styles.authCard}>
            <div className={styles.authTabs}>
              <button
                className={`${styles.authTab} ${isLogin ? styles.activeAuthTab : ''}`}
                onClick={() => setIsLogin(true)}
              >
                Sign In
              </button>
              <button
                className={`${styles.authTab} ${!isLogin ? styles.activeAuthTab : ''}`}
                onClick={() => setIsLogin(false)}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.authForm}>
              {!isLogin && (
                <div className="input-group animate-fadeIn">
                  <label className="input-label" htmlFor="auth-username">Username</label>
                  <input
                    id="auth-username"
                    className="input-field"
                    type="text"
                    placeholder="Choose a username"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    required={!isLogin}
                  />
                </div>
              )}
              <div className="input-group">
                <label className="input-label" htmlFor="auth-email">Email</label>
                <input
                  id="auth-email"
                  className="input-field"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="input-group">
                <label className="input-label" htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  className="input-field"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
                style={{ width: '100%', marginTop: 8, padding: '14px 20px', fontSize: 15 }}
              >
                {submitting ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
              </button>
            </form>


          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <ToastProvider>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </ToastProvider>
  );
}

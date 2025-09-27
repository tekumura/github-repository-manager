'use client';

import React, { useState } from 'react';
import { Key, Eye, EyeOff } from 'lucide-react';
import styles from './TokenInput.module.scss';

interface TokenInputProps {
  onTokenSubmit: (token: string) => void;
  loading: boolean;
}

export default function TokenInput({ onTokenSubmit, loading }: TokenInputProps) {
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token.trim()) {
      setError('Please enter a GitHub token');
      return;
    }

    const tokenPattern = /^(ghp_|gho_|ghu_|ghs_|ghr_)[a-zA-Z0-9]{36}$/;
    if (!tokenPattern.test(token)) {
      setError('Invalid GitHub token format. Token should start with ghp_, gho_, ghu_, ghs_, or ghr_ followed by 36 characters');
      return;
    }
    onTokenSubmit(token.trim());
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Key className={styles.icon} />
        <h1>GitHub Repository Manager</h1>
        <p>Enter your GitHub Personal Access Token to get started</p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.inputGroup}>
          <label htmlFor="token" className={styles.label}>
            Personal Access Token
          </label>
          <div className={styles.inputWrapper}>
            <input
              id="token"
              type={showToken ? 'text' : 'password'}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
              className={styles.input}
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowToken(!showToken)}
              className={styles.toggleButton}
              disabled={loading}
            >
              {showToken ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          {error && <p className={styles.error}>{error}</p>}
        </div>

        <button
          type="submit"
          className={styles.submitButton}
          disabled={loading || !token.trim()}
        >
          {loading ? 'Loading...' : 'Connect to GitHub'}
        </button>
      </form>

      <div className={styles.help}>
        <h3>How to get your token:</h3>
        <ol>
          <li>Go to GitHub Settings → Developer settings → Personal access tokens</li>
          <li>Click "Generate new token (classic)"</li>
          <li>Select scopes: <code>repo</code>, <code>workflow</code></li>
          <li>Copy the generated token and paste it above</li>
        </ol>
      </div>
    </div>
  );
}

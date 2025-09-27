'use client';

import React, { Component, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import styles from './ErrorBoundary.module.scss';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className={styles.container}>
        <div className={styles.errorContent}>
          <AlertCircle size={48} className={styles.errorIcon} />
          <h2 className={styles.title}>Something went wrong</h2>
          <p className={styles.description}>An unexpected error occurred. Please try refreshing the page.</p>
          
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <details className={styles.errorDetails}>
              <summary className={styles.summary}>Error Details</summary>
              <pre className={styles.pre}>{this.state.error.message}</pre>
              <pre className={styles.pre}>{this.state.error.stack}</pre>
            </details>
          )}
            
            <button onClick={this.handleRetry} className={styles.retryButton}>
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

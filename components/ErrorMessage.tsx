'use client';

import React from 'react';
import { AlertCircle, X } from 'lucide-react';
import styles from './ErrorMessage.module.scss';

interface ErrorMessageProps {
  error: string | null;
  onDismiss?: () => void;
  variant?: 'error' | 'warning' | 'info';
}

export default function ErrorMessage({ 
  error, 
  onDismiss, 
  variant = 'error' 
}: ErrorMessageProps) {
  if (!error) return null;

  const getVariantStyles = () => {
    switch (variant) {
      case 'warning':
        return {
          container: styles.warningContainer,
          icon: styles.warningIcon,
          text: styles.warningText,
        };
      case 'info':
        return {
          container: styles.infoContainer,
          icon: styles.infoIcon,
          text: styles.infoText,
        };
      default:
        return {
          container: styles.errorContainer,
          icon: styles.errorIcon,
          text: styles.errorText,
        };
    }
  };

  const variantStyles = getVariantStyles();

  return (
    <div className={`${styles.container} ${variantStyles.container}`}>
      <div className={styles.content}>
        <AlertCircle size={16} className={variantStyles.icon} />
        <span className={variantStyles.text}>{error}</span>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className={styles.dismissButton}
          aria-label="Dismiss error"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

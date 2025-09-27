'use client';

import React, { useState } from 'react';
import { 
  GitCommit, 
  MessageSquare, 
  Send, 
  AlertCircle,
  Loader2
} from 'lucide-react';
import { FileReplacement } from '@/types';
import styles from './CommitPanel.module.scss';

interface CommitPanelProps {
  fileReplacements: FileReplacement[];
  onCommit: (message: string) => Promise<void>;
  loading: boolean;
  error: string | null;
}

export default function CommitPanel({
  fileReplacements,
  onCommit,
  loading,
  error,
}: CommitPanelProps) {
  const [message, setMessage] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim()) {
      return;
    }

    try {
      await onCommit(message.trim());
      setMessage('');
      setIsExpanded(false);
    } catch (error) {
      console.error('Commit failed:', error);
    }
  };

  const getCommitSummary = () => {
    const repoCount = new Set(fileReplacements.map(r => r.repository.full_name)).size;
    const fileCount = fileReplacements.length;
    
    if (repoCount === 1) {
      return `${fileCount} file(s) in 1 repository`;
    } else {
      return `${fileCount} file(s) in ${repoCount} repositories`;
    }
  };

  const getFileSummary = () => {
    return fileReplacements.map(replacement => ({
      repo: replacement.repository.name,
      file: replacement.newFileName || replacement.file.name,
      path: replacement.file.path,
    }));
  };

  if (fileReplacements.length === 0) {
    return null;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.summary}>
          <GitCommit size={20} />
          <div>
            <h3>Ready to Commit</h3>
            <p>{getCommitSummary()}</p>
          </div>
        </div>
        
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={styles.toggleButton}
          disabled={loading}
        >
          {isExpanded ? 'Collapse' : 'Expand'}
        </button>
      </div>

      {isExpanded && (
        <div className={styles.content}>
          <div className={styles.fileList}>
            <h4>Files to be updated:</h4>
            <div className={styles.files}>
              {getFileSummary().map((item, index) => (
                <div key={index} className={styles.fileItem}>
                  <span className={styles.repoName}>{item.repo}</span>
                  <span className={styles.fileName}>{item.file}</span>
                  <span className={styles.filePath}>{item.path}</span>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className={styles.commitForm}>
            <div className={styles.inputGroup}>
              <label htmlFor="commit-message" className={styles.label}>
                <MessageSquare size={16} />
                Commit Message
              </label>
              <textarea
                id="commit-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your changes..."
                className={styles.textarea}
                rows={3}
                disabled={loading}
                required
              />
            </div>

            {error && (
              <div className={styles.error}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className={styles.actions}>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className={styles.cancelButton}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={styles.commitButton}
                disabled={loading || !message.trim()}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className={styles.spinner} />
                    Committing...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Commit Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {!isExpanded && (
        <div className={styles.quickCommit}>
          <button
            onClick={() => setIsExpanded(true)}
            className={styles.quickButton}
            disabled={loading}
          >
            <GitCommit size={16} />
            Write commit message
          </button>
        </div>
      )}
    </div>
  );
}

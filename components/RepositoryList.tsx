'use client';

import React from 'react';
import { 
  Github, 
  Lock, 
  Unlock, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { GitHubRepository } from '@/types';
import styles from './RepositoryList.module.scss';

interface RepositoryListProps {
  repositories: GitHubRepository[];
  selectedRepository: GitHubRepository | null;
  onSelectRepository: (repository: GitHubRepository) => void;
  loading: boolean;
  error: string | null;
}

export default function RepositoryList({
  repositories,
  selectedRepository,
  onSelectRepository,
  loading,
  error,
}: RepositoryListProps) {
  if (error) {
    return (
      <div className={styles.error}>
        <AlertCircle size={20} />
        <span>{error}</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.loading}>
        <Loader2 size={24} className={styles.spinner} />
        <span>Loading repositories...</span>
      </div>
    );
  }

  if (repositories.length === 0) {
    return (
      <div className={styles.empty}>
        <Github size={48} />
        <h3>No repositories found</h3>
        <p>You don't have any repositories or the token doesn't have access</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3>Your Repositories</h3>
        <p>{repositories.length} repository(ies) found</p>
      </div>

      <div className={styles.list}>
        {repositories.map((repository) => (
          <div
            key={repository.id}
            className={`${styles.repositoryItem} ${
              selectedRepository?.id === repository.id ? styles.selected : ''
            }`}
            onClick={() => onSelectRepository(repository)}
          >
            <div className={styles.repositoryHeader}>
              <div className={styles.nameSection}>
                <Github size={20} />
                <div className={styles.nameInfo}>
                  <h4 className={styles.name}>{repository.name}</h4>
                  <p className={styles.fullName}>{repository.full_name}</p>
                </div>
              </div>
              
              <div className={styles.visibility}>
                {repository.private ? (
                  <span title="Private"><Lock size={16} /></span>
                ) : (
                  <span title="Public"><Unlock size={16} /></span>
                )}
              </div>
            </div>

            {repository.description && (
              <p className={styles.description}>{repository.description}</p>
            )}

            <div className={styles.repositoryFooter}>
              <div className={styles.meta}>
                <span className={styles.branch}>
                  Branch: {repository.default_branch}
                </span>
              </div>
              
              <div className={styles.actions}>
                <a
                  href={repository.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.linkButton}
                  onClick={(e) => e.stopPropagation()}
                >
                  View on GitHub
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { GitHubFile, GitHubRepository } from '@/types';
import { useApp } from '@/contexts/AppContext';
import styles from './CodePreview.module.scss';
import { Loader2, FileCode2, X } from 'lucide-react';

interface CodePreviewProps {
  repository: GitHubRepository;
  file: GitHubFile;
  onClose?: () => void;
}

export default function CodePreview({ repository, file, onClose }: CodePreviewProps) {
  const { githubService } = useApp();
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!githubService) return;
      setLoading(true);
      setError(null);
      try {
        const text = await githubService.getFileContent(
          repository.owner.login,
          repository.name,
          file.path
        );
        if (mounted) setContent(text);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load content');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [githubService, repository.owner.login, repository.name, file.path]);

  const lines = useMemo(() => content.split('\n'), [content]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleWrap}>
          <FileCode2 size={18} />
          <div className={styles.meta}>
            <div className={styles.name}>{file.name}</div>
            <div className={styles.path}>{repository.name} · {file.path}</div>
          </div>
        </div>
        {onClose && (
          <button className={styles.close} onClick={onClose} aria-label="Close preview">
            <X size={16} />
          </button>
        )}
      </div>

      {loading ? (
        <div className={styles.loading}>
          <Loader2 size={18} className={styles.spinner} />
          <span>Loading file...</span>
        </div>
      ) : error ? (
        <div className={styles.error}>{error}</div>
      ) : (
        <div className={styles.codeWrap}>
          <pre className={styles.pre}>
            <code>
              {lines.map((l, i) => (
                <div key={i} className={styles.line}>
                  <span className={styles.gutter}>{i + 1}</span>
                  <span className={styles.code}>{l}</span>
                </div>
              ))}
            </code>
          </pre>
        </div>
      )}
    </div>
  );
}

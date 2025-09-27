'use client';

import React, { useEffect } from 'react';
import { AppProvider, useApp } from '@/contexts/AppContext';
import { GitHubRepository } from '@/types';
import TokenInput from '@/components/TokenInput';
import RepositoryList from '@/components/RepositoryList';
import RepositoryTree from '@/components/RepositoryTree';
import FileSelector from '@/components/FileSelector';
import CommitPanel from '@/components/CommitPanel';
import Breadcrumbs from '@/components/Breadcrumbs';
import ErrorBoundary from '@/components/ErrorBoundary';
import ErrorMessage from '@/components/ErrorMessage';
import ToastProvider from '@/components/ToastProvider';
import { useToast } from '@/components/ToastProvider';
import CodePreview from '@/components/CodePreview';
import styles from './page.module.scss';

function MainContent() {
  const {
    state,
    setToken,
    loadRepositories,
    selectRepository,
    navigateToPath,
    loadDirectoryContents,
    toggleFileSelection,
    addFileReplacement,
    removeFileReplacement,
    clearFileReplacements,
    commitChanges,
    setError,
  } = useApp();

  const [previewFile, setPreviewFile] = React.useState<any | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    if (state.token && !state.repositoriesLoaded) {
      loadRepositories();
    }
  }, [state.token, state.repositoriesLoaded, loadRepositories]);

  useEffect(() => {
    if (state.selectedRepository && state.currentPath === '' && !state.filesLoaded) {
      loadDirectoryContents('');
    }
  }, [state.selectedRepository, state.filesLoaded, loadDirectoryContents]);

  const handleTokenSubmit = (token: string) => {
    try {
      if (!token || typeof token !== 'string' || !token.trim()) {
        console.warn('Invalid token provided:', token);
        return;
      }
      
      setToken(token);
    } catch (error) {
      console.error('Error handling token submission:', error);
    }
  };

  const handleRepositorySelect = (repository: GitHubRepository) => {
    try {
      if (!repository || !repository.id || !repository.name) {
        console.warn('Invalid repository object:', repository);
        return;
      }
      
      selectRepository(repository);
    } catch (error) {
      console.error('Error handling repository selection:', error);
    }
  };

  const handleFileSelect = (file: any) => {
    try {
      if (!file || !file.path) {
        console.warn('Invalid file object:', file);
        return;
      }
      
      if (file.type === 'file' && state.selectedRepository) {
        toggleFileSelection(file, state.selectedRepository);
      }
    } catch (error) {
      console.error('Error handling file selection:', error);
    }
  };

  const handlePreviewFile = (file: any) => {
    try {
      if (!file || !file.path || file.type !== 'file' || !state.selectedRepository) return;
      setPreviewFile(file);
    } catch (e) {}
  };

  const handleDirectorySelect = (path: string) => {
    try {
      if (!path || typeof path !== 'string') {
        console.warn('Invalid path for directory selection:', path);
        return;
      }
      
      navigateToPath(path);
      loadDirectoryContents(path);
    } catch (error) {
      console.error('Error handling directory selection:', error);
    }
  };

  const handleBreadcrumbNavigate = (path: string) => {
    try {
      if (typeof path !== 'string') {
        console.warn('Invalid path for breadcrumb navigation:', path);
        return;
      }
      
      navigateToPath(path);
      loadDirectoryContents(path);
    } catch (error) {
      console.error('Error handling breadcrumb navigation:', error);
    }
  };


  const handleRefresh = () => {
    try {
      if (state.selectedRepository) {
        loadDirectoryContents(state.currentPath);
      }
    } catch (error) {
      console.error('Error refreshing files:', error);
    }
  };

  const handleCommit = async (message: string) => {
    try {
      if (!message || typeof message !== 'string' || !message.trim()) {
        console.warn('Invalid commit message:', message);
        return;
      }
      showToast({ type: 'info', title: 'Committing…', message: 'Applying changes across repositories' });
      await commitChanges(message);
      if (state.fileReplacements.length === 0) {
        showToast({ type: 'success', title: 'Commit complete', message: 'All changes have been pushed' });
      } else if (state.error) {
        showToast({ type: 'error', title: 'Commit issues', message: state.error });
      }
    } catch (error) {
      console.error('Error handling commit:', error);
      showToast({ type: 'error', title: 'Commit failed', message: (error as any)?.message || 'Unknown error' });
    }
  };

  if (!state.token) {
    return (
      <div className={styles.container}>
        {state.loading && <div className={styles.topProgress} />}
        <TokenInput
          onTokenSubmit={handleTokenSubmit}
          loading={state.loading}
        />
        {state.error && (
          <ErrorMessage
            error={state.error}
            onDismiss={() => setError(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {state.loading && <div className={styles.topProgress} />}
      <div className={styles.header}>
        <h1>GitHub Repository Manager</h1>
        <p>Manage and replace files across your repositories</p>
      </div>

      {state.error && (
        <ErrorMessage
          error={state.error}
          onDismiss={() => setError(null)}
        />
      )}

      <div className={styles.layout}>
        <div className={styles.sidebar}>
          <RepositoryList
            repositories={state.repositories}
            selectedRepository={state.selectedRepository}
            onSelectRepository={handleRepositorySelect}
            loading={state.loading}
            error={state.error}
          />
        </div>

        <div className={styles.main}>
          {state.selectedRepository ? (
            <>
              <div className={styles.toolbar}>
                <Breadcrumbs
                  items={state.breadcrumbs}
                  onNavigate={handleBreadcrumbNavigate}
                />
              </div>

              <div className={styles.content}>
                <div className={styles.leftPanel}>
                  <RepositoryTree
                    repository={state.selectedRepository}
                    currentPath={state.currentPath}
                    files={state.currentFiles}
                    selectedFiles={state.selectedFiles}
                    onFileSelect={handleFileSelect}
                    onDirectorySelect={handleDirectorySelect}
                    onFileToggle={toggleFileSelection}
                    onPreviewFile={handlePreviewFile}
                    onRefresh={handleRefresh}
                    loading={state.loading}
                    error={state.error}
                  />
                </div>

                <div className={styles.rightPanel}>
                  {previewFile && (
                    <div style={{ marginBottom: '12px' }}>
                      <CodePreview
                        repository={state.selectedRepository}
                        file={previewFile}
                        onClose={() => setPreviewFile(null)}
                      />
                    </div>
                  )}
                  <FileSelector
                    selectedFiles={state.selectedFiles}
                    fileReplacements={state.fileReplacements}
                    onAddReplacement={addFileReplacement}
                    onRemoveReplacement={removeFileReplacement}
                    onClearReplacements={clearFileReplacements}
                    onUnselectSelectedFile={(sf) => toggleFileSelection(sf.file, sf.repository)}
                    repository={state.selectedRepository}
                    loading={state.loading}
                  />
                </div>
              </div>

              <div className={styles.footer}>
                <CommitPanel
                  fileReplacements={state.fileReplacements}
                  onCommit={handleCommit}
                  loading={state.loading}
                  error={state.error}
                />
              </div>
            </>
          ) : (
            <div className={styles.empty}>
              <h3>Select a Repository</h3>
              <p>Choose a repository from the sidebar to start managing files</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppProvider>
          <MainContent />
        </AppProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
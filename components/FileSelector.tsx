'use client';

import React, { useState, useRef } from 'react';
import { 
  Upload, 
  File, 
  X, 
  AlertCircle,
  CheckCircle,
  Loader2
} from 'lucide-react';
import { FileReplacement, GitHubFile, GitHubRepository, SelectedFile } from '@/types';
import styles from './FileSelector.module.scss';

interface FileSelectorProps {
  selectedFiles: SelectedFile[];
  fileReplacements: FileReplacement[];
  onAddReplacement: (replacement: FileReplacement) => void;
  onRemoveReplacement: (repositoryId: number, filePath: string) => void;
  onClearReplacements: () => void;
  onUnselectSelectedFile?: (selectedFile: SelectedFile) => void;
  repository: GitHubRepository | null;
  loading: boolean;
}

export default function FileSelector({
  selectedFiles,
  fileReplacements,
  onAddReplacement,
  onRemoveReplacement,
  onClearReplacements,
  onUnselectSelectedFile,
  repository,
  loading,
}: FileSelectorProps) {
  const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addNewFileInputRef = useRef<HTMLInputElement>(null);
  const [newFilePath, setNewFilePath] = useState('');
  const [activeTab, setActiveTab] = useState<'replace' | 'add'>('replace');
  
  const safeSelectedFiles: SelectedFile[] = Array.isArray(selectedFiles) ? selectedFiles : [];
  const safeFileReplacements: FileReplacement[] = Array.isArray(fileReplacements) ? fileReplacements : [];

  const selectedForReplace = React.useMemo(() => {
    if (!repository) return [] as SelectedFile[];
    return safeSelectedFiles.filter(sf => sf.repository.id === repository.id);
  }, [safeSelectedFiles, repository]);

  const handleFileUpload = async (files: FileList) => {
    if (!repository) {
      return;
    }
    
    if (selectedForReplace.length === 0) {
      return;
    }

    setUploading(true);
    setUploadErrors([]);
    
    try {
      const uploadResults: Array<{ success: boolean; file: string; error?: any }> = [];

      const incoming = Array.from(files);
      for (const f of incoming) {
        if (f.size > MAX_UPLOAD_BYTES) {
          uploadResults.push({ success: false, file: f.name, error: `File too large (> ${Math.floor(MAX_UPLOAD_BYTES/1024/1024)}MB)` });
        }
      }
      const validFiles = incoming.filter(f => f.size <= MAX_UPLOAD_BYTES);
      if (validFiles.length === 0) {
        const errs = uploadResults.filter(u => !u.success).map(u => `${u.file}: ${u.error}`);
        if (errs.length) setUploadErrors(errs);
        return;
      }

      const fileContents: string[] = await Promise.all(validFiles.map(async (file) => await readFileAsText(file)));

      const uploadedCount = validFiles.length;

      selectedForReplace.forEach((targetFile, index) => {
        const fileIndex = uploadedCount === 1 ? 0 : index % uploadedCount;
        const sourceFile = validFiles[fileIndex];
        const content = fileContents[fileIndex];

        const exists = safeFileReplacements.some(
          (r) => r.repository.id === targetFile.repository.id && r.file.path === targetFile.file.path
        );
        if (exists) {
          onRemoveReplacement(targetFile.repository.id, targetFile.file.path);
        }

        const replacement: FileReplacement = {
          repository: targetFile.repository,
          file: targetFile.file,
          newContent: content,
          newFileName: sourceFile.name !== targetFile.file.name ? sourceFile.name : undefined,
        };

        onAddReplacement(replacement);
        uploadResults.push({ success: true, file: sourceFile.name });
      });

      const failedUploads = uploadResults.filter(r => !r.success);
      if (failedUploads.length > 0) {
        const errs = failedUploads.map(u => `${u.file}: ${u.error || 'failed'}`);
        setUploadErrors(prev => [...prev, ...errs]);
      }
    } catch (error) {
      
    } finally {
      setUploading(false);
    }
  };

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result;
        if (typeof result === 'string') {
          resolve(result);
        } else {
          reject(new Error('Failed to read file as text'));
        }
      };
      reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
      reader.onabort = () => reject(new Error(`File read aborted: ${file.name}`));
      
      try {
        reader.readAsText(file, 'UTF-8');
      } catch (error) {
        reject(new Error(`Failed to start reading file: ${file.name}`));
      }
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files);
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  const buildFileForPath = (path: string): GitHubFile => ({
    name: path.split('/').pop() || path,
    path,
    sha: '',
    size: 0,
    url: '',
    html_url: null,
    git_url: null,
    download_url: null,
    type: 'file',
  });

  const handleAddNewFileUpload = async (files: FileList) => {
    try {
      setUploadErrors([]);
      if (!files || files.length === 0) return;
      if (!repository) return;
      const file = files[0];
      if (file.size > MAX_UPLOAD_BYTES) {
        setUploadErrors([`${file.name}: File too large (> ${Math.floor(MAX_UPLOAD_BYTES/1024/1024)}MB)`]);
        return;
      }
      const content = await readFileAsText(file);

      const targetPath = newFilePath?.trim() || file.name;
      if (!targetPath) return;

      const repo = repository;
      const fileObj = buildFileForPath(targetPath);
      const exists = safeFileReplacements.some(r => r.repository.id === repo.id && r.file.path === targetPath);
      if (!exists) {
        onAddReplacement({ repository: repo, file: fileObj, newContent: content });
        setUploadErrors([]);
      }
    } catch (e) {
      setUploadErrors([`Failed to read file`]);
    }
  };

  const openAddNewFileDialog = () => {
    setUploadErrors([]);
    addNewFileInputRef.current?.click();
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3>File Actions</h3>
        <div className={styles.tabs} role="tablist">
          <button role="tab" aria-selected={activeTab==='replace'} className={`${styles.tab} ${activeTab==='replace' ? styles.activeTab : ''}`} onClick={() => setActiveTab('replace')}>Replace</button>
          <button role="tab" aria-selected={activeTab==='add'} className={`${styles.tab} ${activeTab==='add' ? styles.activeTab : ''}`} onClick={() => setActiveTab('add')}>Add</button>
        </div>
        {activeTab === 'replace' && (
          <p className={styles.subtitle}>Select files in the left tree (current repository). Dropping a file will stage replacements for those selections.</p>
        )}
        {activeTab === 'add' && (
          <p className={styles.subtitle}>Upload one file and optionally specify a target path. The file will be created in the current repository.</p>
        )}
      </div>

      {activeTab === 'replace' && (
      <div
        className={`${styles.uploadArea} ${dragOver ? styles.dragOver : ''}`}
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onClick={openFileDialog}
      >
        {uploadErrors.length > 0 && (
          <div className={styles.warning}>
            {uploadErrors.map((msg, i) => (
              <div key={i}>{msg}</div>
            ))}
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileInput}
          style={{ display: 'none' }}
        />
        
        {uploading ? (
          <div className={styles.uploading}>
            <Loader2 size={24} className={styles.spinner} />
            <span>Uploading files...</span>
          </div>
        ) : (
          <div className={styles.uploadContent}>
            <Upload size={32} />
            <h4>Drop files here or click to upload</h4>
            <p>Upload replacement files for the selected files</p>
          </div>
        )}
      </div>
      )}

      {activeTab === 'replace' && (
        <div className={styles.selectedFiles}>
          <div className={styles.scopeRow}>
            <p className={styles.scopeInfo}>{selectedForReplace.length} file(s) selected · {new Set(selectedForReplace.map(sf => sf.repository.name)).size} repo(s)</p>
            {safeFileReplacements.length > 0 && (
              <button onClick={onClearReplacements} className={styles.clearButton} disabled={loading}>Clear All</button>
            )}
          </div>
          <h4>Selected Files (for Replace)</h4>
          <div className={styles.fileList}>
            {selectedForReplace.map((selectedFile) => (
              <div key={`${selectedFile.repository.id}-${selectedFile.file.path}`} className={styles.selectedFileItem}>
                <div className={styles.fileInfo}>
                  <File size={16} />
                  <div className={styles.details}>
                    <span className={styles.repositoryName}>{selectedFile.repository.name}</span>
                    <span className={styles.fileName}>{selectedFile.file.name}</span>
                    <span className={styles.filePath}>{selectedFile.file.path}</span>
                  </div>
                </div>
                {onUnselectSelectedFile && (
                  <div className={styles.actions}>
                    <button className={styles.actionButton} title="Remove from selection" onClick={() => onUnselectSelectedFile(selectedFile)}>
                      <X size={16} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'add' && (
      <div className={styles.addNewSection}>
        <h4>Add New File (current repository)</h4>
        {uploadErrors.length > 0 && (
          <div className={styles.warning}>
            {uploadErrors.map((msg, i) => (
              <div key={i}>{msg}</div>
            ))}
          </div>
        )}
        <div className={styles.addNewControls}>
          <input
            type="text"
            className={styles.textInput}
            placeholder="Target path e.g. docs/CONTRIBUTING.md (optional)"
            value={newFilePath}
            onChange={(e) => setNewFilePath(e.target.value)}
          />
          <div className={styles.addNewActions}>
            <input
              ref={addNewFileInputRef}
              type="file"
              onChange={(e) => e.target.files && handleAddNewFileUpload(e.target.files)}
              style={{ display: 'none' }}
            />
            <button className={styles.primaryButton} onClick={openAddNewFileDialog} disabled={!repository || loading}>
              Upload & Add
            </button>
          </div>
        </div>
        {!repository && (
          <div className={styles.helperText}>Select a repository to add a new file into.</div>
        )}
      </div>
      )}

      {activeTab === 'replace' && (() => {
        const missing = selectedForReplace.filter(sf => !safeFileReplacements.some(r => r.repository.id === sf.repository.id && r.file.path === sf.file.path)).length;
        return missing > 0 ? (
          <div className={styles.warning}>
            <AlertCircle size={16} />
            <span>{missing} file(s) in scope still need replacement files</span>
          </div>
        ) : null;
      })()}

      {activeTab === 'replace' && (() => {
        const missing = selectedForReplace.filter(sf => !safeFileReplacements.some(r => r.repository.id === sf.repository.id && r.file.path === sf.file.path)).length;
        return missing === 0 && selectedForReplace.length > 0 ? (
          <div className={styles.ready}>
            <CheckCircle size={16} />
            <span>All files in scope ready for commit</span>
          </div>
        ) : null;
      })()}

      {safeFileReplacements.length > 0 && (
        <div className={styles.replacements}>
          <h4>Pending Replacements</h4>
          <div className={styles.replacementList}>
            {safeFileReplacements.map((replacement, index) => (
              <div key={index} className={styles.replacementItem}>
                <div className={styles.fileInfo}>
                  <File size={16} />
                  <div className={styles.details}>
                    <span className={styles.repositoryName}>{replacement.repository.name}</span>
                    <span className={styles.fileName}>{replacement.newFileName || replacement.file.name}</span>
                    <span className={styles.filePath}>{replacement.file.path}</span>
                  </div>
                </div>
                <div className={styles.actions}>
                  <button
                    className={styles.actionButton}
                    title="Remove from pending"
                    onClick={() => onRemoveReplacement(replacement.repository.id, replacement.file.path)}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

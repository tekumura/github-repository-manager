'use client';

import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  FolderOpen, 
  File, 
  ChevronRight, 
  ChevronDown,
  Loader2,
  AlertCircle,
  RefreshCw,
  FileCode2
} from 'lucide-react';
import { GitHubRepository, GitHubFile, SelectedFile } from '@/types';
import styles from './RepositoryTree.module.scss';

interface RepositoryTreeProps {
  repository: GitHubRepository;
  currentPath: string;
  files: GitHubFile[];
  selectedFiles: SelectedFile[];
  onFileSelect: (file: GitHubFile) => void;
  onDirectorySelect: (path: string) => void;
  onFileToggle: (file: GitHubFile, repository: GitHubRepository) => void;
  onRefresh?: () => void;
  onPreviewFile?: (file: GitHubFile) => void;
  loading: boolean;
  error: string | null;
}

interface TreeNode {
  name: string;
  path: string;
  type: 'file' | 'dir';
  children?: TreeNode[];
  expanded?: boolean;
  loading?: boolean;
}

export default function RepositoryTree({
  repository,
  currentPath,
  files,
  selectedFiles,
  onFileSelect,
  onDirectorySelect,
  onFileToggle,
  onRefresh,
  onPreviewFile,
  loading,
  error,
}: RepositoryTreeProps) {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set());
  
  const safeSelectedFiles: SelectedFile[] = Array.isArray(selectedFiles) ? selectedFiles : [];

  const handleSelectAllVisible = () => {
    files
      .filter(f => f.type === 'file')
      .forEach(f => onFileToggle(f, repository));
  };

  const handleClearSelectedVisible = () => {
    const visibleSelected = files
      .filter(f => f.type === 'file')
      .filter(f => safeSelectedFiles.some(sf => sf.repository.id === repository.id && sf.file.path === f.path));
    visibleSelected.forEach(f => onFileToggle(f, repository));
  };

  useEffect(() => {
    buildTree();
  }, [files, currentPath]);

  const buildTree = () => {
    try {
      const treeData: TreeNode[] = [];
      const pathMap = new Map<string, TreeNode>();

      if (!Array.isArray(files)) {
        console.warn('Files is not an array:', files);
        setTree([]);
        return;
      }

      files.forEach((file, fileIndex) => {
        try {
          if (!file || !file.path) {
            console.warn(`Invalid file at index ${fileIndex}:`, file);
            return;
          }

          const pathParts = file.path.split('/').filter(part => part.length > 0);
          if (pathParts.length === 0) {
            console.warn(`Empty path for file at index ${fileIndex}:`, file);
            return;
          }

          let currentLevel = treeData;
          let currentPath = '';

          pathParts.forEach((part, index) => {
            currentPath = currentPath ? `${currentPath}/${part}` : part;
            
            let node = pathMap.get(currentPath);
            if (!node) {
              node = {
                name: part,
                path: currentPath,
                type: index === pathParts.length - 1 ? file.type : 'dir',
                children: [],
                expanded: expandedDirs.has(currentPath),
              };
              pathMap.set(currentPath, node);
              currentLevel.push(node);
            }
            
            if (node.children) {
              currentLevel = node.children;
            }
          });
        } catch (fileError) {
          console.error(`Error processing file at index ${fileIndex}:`, fileError, file);
        }
      });

      setTree(treeData);
    } catch (error) {
      console.error('Error building tree:', error);
      setTree([]);
    }
  };

  const toggleDirectory = (path: string) => {
    const newExpanded = new Set(expandedDirs);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedDirs(newExpanded);
    
    setTree(prevTree => updateTreeExpanded(prevTree, path, newExpanded.has(path)));
  };

  const updateTreeExpanded = (nodes: TreeNode[], path: string, expanded: boolean): TreeNode[] => {
    return nodes.map(node => {
      if (node.path === path) {
        return { ...node, expanded };
      }
      if (node.children) {
        return { ...node, children: updateTreeExpanded(node.children, path, expanded) };
      }
      return node;
    });
  };

  const renderTreeNode = (node: TreeNode, level: number = 0) => {
    const isSelected = safeSelectedFiles.some(
      sf => sf.repository.id === repository.id && sf.file.path === node.path
    );
    const isExpanded = node.expanded;
    const hasChildren = node.children && node.children.length > 0;

    return (
      <div key={node.path} className={styles.treeNode}>
        <div
          className={`${styles.nodeContent} ${isSelected ? styles.selected : ''}`}
          style={{ paddingLeft: `${level * 20 + 8}px` }}
          onClick={() => {
            if (node.type === 'dir') {
              toggleDirectory(node.path);
              onDirectorySelect(node.path);
            } else {
              const file: GitHubFile = {
                name: node.name,
                path: node.path,
                sha: '',
                size: 0,
                url: '',
                html_url: null,
                git_url: null,
                download_url: null,
                type: 'file',
              };
              onFileSelect(file);
            }
          }}
        >
          <div className={styles.nodeInfo}>
            {node.type === 'dir' ? (
              <button
                className={styles.expandButton}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleDirectory(node.path);
                }}
                disabled={!hasChildren}
              >
                {hasChildren ? (
                  isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />
                ) : null}
              </button>
            ) : (
              <div className={styles.fileSpacer} />
            )}
            
            <div className={styles.icon}>
              {node.type === 'dir' ? (
                isExpanded ? <FolderOpen size={16} /> : <Folder size={16} />
              ) : (
                <File size={16} />
              )}
            </div>
            
            <span className={styles.name}>{node.name}</span>
          </div>
          
          {node.type === 'file' && (
            <button
              className={`${styles.selectButton} ${isSelected ? styles.selected : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                const file: GitHubFile = {
                  name: node.name,
                  path: node.path,
                  sha: '',
                  size: 0,
                  url: '',
                  html_url: null,
                  git_url: null,
                  download_url: null,
                  type: 'file',
                };
                onFileToggle(file, repository);
              }}
            >
              {isSelected ? '✓' : '○'}
            </button>
          )}
          {node.type === 'file' && onPreviewFile && (
            <button
              className={styles.previewButton}
              title="Preview file"
              onClick={(e) => {
                e.stopPropagation();
                const file: GitHubFile = {
                  name: node.name,
                  path: node.path,
                  sha: '',
                  size: 0,
                  url: '',
                  html_url: null,
                  git_url: null,
                  download_url: null,
                  type: 'file',
                };
                onPreviewFile(file);
              }}
            >
              <FileCode2 size={16} />
            </button>
          )}
        </div>
        
        {node.type === 'dir' && isExpanded && node.children && (
          <div className={styles.children}>
            {node.children.map(child => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  if (error) {
    return (
      <div className={styles.error}>
        <AlertCircle size={20} />
        <span>{error}</span>
      </div>
    );
  }
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h3>{repository.name}</h3>
          <p className={styles.path}>{currentPath || '/'}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            className={styles.refreshButton}
            title="Select all files in this folder"
            onClick={handleSelectAllVisible}
            disabled={loading || (files || []).filter(f => f.type === 'file').length === 0}
          >
            Select all
          </button>
          <button
            className={styles.refreshButton}
            title="Clear selected files in this folder"
            onClick={handleClearSelectedVisible}
            disabled={loading}
          >
            Clear selected
          </button>
          <button
            className={styles.refreshButton}
            onClick={onRefresh}
            disabled={loading}
            title="Refresh"
          >
            <RefreshCw size={16} className={loading ? styles.spinning : ''} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>
          <Loader2 size={20} className={styles.spinner} />
          <span>Loading files…</span>
        </div>
      ) : tree.length === 0 ? (
        <div className={styles.empty}>
          <Folder size={32} />
          <p>No files found</p>
        </div>
      ) : (
        <div className={styles.tree}>
          {tree.map(n => renderTreeNode(n))}
        </div>
      )}
    </div>
  );
}

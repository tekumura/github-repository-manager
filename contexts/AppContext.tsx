'use client';

import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { AppState, GitHubRepository, GitHubFile, FileReplacement, BreadcrumbItem } from '@/types';
import { GitHubService } from '@/services/github';

interface AppContextType {
  state: AppState;
  githubService: GitHubService | null;
  setToken: (token: string) => void;
  loadRepositories: () => Promise<void>;
  selectRepository: (repository: GitHubRepository) => void;
  navigateToPath: (path: string) => void;
  loadDirectoryContents: (path: string) => Promise<void>;
  toggleFileSelection: (file: GitHubFile, repository: GitHubRepository) => void;
  addFileReplacement: (replacement: FileReplacement) => void;
  removeFileReplacement: (repositoryId: number, filePath: string) => void;
  clearFileReplacements: () => void;
  commitChanges: (message: string) => Promise<void>;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

type AppAction =
  | { type: 'SET_TOKEN'; payload: string }
  | { type: 'SET_REPOSITORIES'; payload: GitHubRepository[] }
  | { type: 'SELECT_REPOSITORY'; payload: GitHubRepository }
  | { type: 'SET_CURRENT_PATH'; payload: string }
  | { type: 'SET_CURRENT_FILES'; payload: GitHubFile[] }
  | { type: 'TOGGLE_FILE_SELECTION'; payload: { file: GitHubFile; repository: GitHubRepository } }
  | { type: 'ADD_FILE_REPLACEMENT'; payload: FileReplacement }
  | { type: 'REMOVE_FILE_REPLACEMENT'; payload: { repositoryId: number; filePath: string } }
  | { type: 'CLEAR_FILE_REPLACEMENTS' }
  | { type: 'SET_BREADCRUMBS'; payload: BreadcrumbItem[] }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_REPOSITORIES_LOADED'; payload: boolean }
  | { type: 'SET_FILES_LOADED'; payload: boolean };

const initialState: AppState = {
  token: null,
  repositories: [],
  selectedRepository: null,
  currentPath: '',
  currentFiles: [],
  selectedFiles: [],
  fileReplacements: [],
  breadcrumbs: [],
  loading: false,
  error: null,
  repositoriesLoaded: false,
  filesLoaded: false,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_TOKEN':
      return {
        ...state,
        token: action.payload,
        error: null,
      };
    case 'SET_REPOSITORIES':
      return {
        ...state,
        repositories: action.payload,
        repositoriesLoaded: true,
        loading: false,
        error: null,
      };
    case 'SELECT_REPOSITORY':
      return {
        ...state,
        selectedRepository: action.payload,
        currentPath: '',
        currentFiles: [],
        filesLoaded: false,
        breadcrumbs: [{
          name: action.payload.name,
          path: '',
          type: 'repository',
        }],
        error: null,
      };
    case 'SET_CURRENT_PATH':
      return {
        ...state,
        currentPath: action.payload,
        filesLoaded: false,
      };
    case 'SET_CURRENT_FILES':
      return {
        ...state,
        currentFiles: action.payload,
        filesLoaded: true,
        loading: false,
        error: null,
      };
    case 'TOGGLE_FILE_SELECTION':
      const { file, repository } = action.payload;
      const fileKey = `${repository.id}:${file.path}`;
      
      const existingIndex = state.selectedFiles.findIndex(
        sf => sf.repository.id === repository.id && sf.file.path === file.path
      );
      
      let newSelectedFiles;
      if (existingIndex >= 0) {
        newSelectedFiles = state.selectedFiles.filter((_, index) => index !== existingIndex);
      } else {
        newSelectedFiles = [...state.selectedFiles, { path: file.path, repository, file }];
      }
      
      return {
        ...state,
        selectedFiles: newSelectedFiles,
      };
    case 'ADD_FILE_REPLACEMENT':
      return {
        ...state,
        fileReplacements: [...state.fileReplacements, action.payload],
      };
    case 'REMOVE_FILE_REPLACEMENT':
      return {
        ...state,
        fileReplacements: state.fileReplacements.filter(
          replacement => !(replacement.repository.id === action.payload.repositoryId && replacement.file.path === action.payload.filePath)
        ),
      };
    case 'CLEAR_FILE_REPLACEMENTS':
      return {
        ...state,
        fileReplacements: [],
        selectedFiles: [],
      };
    case 'SET_BREADCRUMBS':
      return {
        ...state,
        breadcrumbs: action.payload,
      };
    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload,
      };
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        loading: false,
      };
    case 'SET_REPOSITORIES_LOADED':
      return {
        ...state,
        repositoriesLoaded: action.payload,
      };
    case 'SET_FILES_LOADED':
      return {
        ...state,
        filesLoaded: action.payload,
      };
    default:
      return state;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [githubService, setGithubService] = React.useState<GitHubService | null>(null);

  const setToken = (token: string) => {
    dispatch({ type: 'SET_TOKEN', payload: token });
    setGithubService(new GitHubService(token));
  };

  const loadRepositories = React.useCallback(async () => {
    if (!githubService) {
      dispatch({ type: 'SET_ERROR', payload: 'GitHub service not initialized' });
      return;
    }
    
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    
    try {
      const repositories = await githubService.getUserRepositories();
      dispatch({ type: 'SET_REPOSITORIES', payload: repositories });
    } catch (error: any) {
      const errorMessage = error?.message || 'Failed to load repositories';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
    }
  }, [githubService]);

  const selectRepository = (repository: GitHubRepository) => {
    dispatch({ type: 'SELECT_REPOSITORY', payload: repository });
  };

  const navigateToPath = (path: string) => {
    dispatch({ type: 'SET_CURRENT_PATH', payload: path });
  };

  const loadDirectoryContents = React.useCallback(async (path: string) => {
    if (!githubService || !state.selectedRepository) {
      return;
    }
    
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    
    try {
      const files = await githubService.getRepositoryContents(
        state.selectedRepository.owner.login,
        state.selectedRepository.name,
        path
      );
      dispatch({ type: 'SET_CURRENT_FILES', payload: files });
      
      const pathParts = path.split('/').filter(Boolean);
      const breadcrumbs: BreadcrumbItem[] = [
        {
          name: state.selectedRepository.name,
          path: '',
          type: 'repository',
        },
      ];
      
      let currentPath = '';
      for (const part of pathParts) {
        currentPath += (currentPath ? '/' : '') + part;
        breadcrumbs.push({
          name: part,
          path: currentPath,
          type: part.includes('.') ? 'file' : 'directory',
        });
      }
      
      dispatch({ type: 'SET_BREADCRUMBS', payload: breadcrumbs });
    } catch (error: any) {
      const errorMessage = error?.message || 'Failed to load directory contents';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
    }
  }, [githubService, state.selectedRepository]);

  const toggleFileSelection = (file: GitHubFile, repository: GitHubRepository) => {
    dispatch({ type: 'TOGGLE_FILE_SELECTION', payload: { file, repository } });
  };

  const addFileReplacement = (replacement: FileReplacement) => {
    dispatch({ type: 'ADD_FILE_REPLACEMENT', payload: replacement });
  };

  const removeFileReplacement = (repositoryId: number, filePath: string) => {
    dispatch({ type: 'REMOVE_FILE_REPLACEMENT', payload: { repositoryId, filePath } });
  };


  const clearFileReplacements = () => {
    dispatch({ type: 'CLEAR_FILE_REPLACEMENTS' });
  };

  const commitChanges = async (message: string) => {
    if (!githubService) {
      dispatch({ type: 'SET_ERROR', payload: 'GitHub service not initialized' });
      return;
    }
    
    if (state.fileReplacements.length === 0) {
      dispatch({ type: 'SET_ERROR', payload: 'No files to commit' });
      return;
    }
    
    if (!message.trim()) {
      dispatch({ type: 'SET_ERROR', payload: 'Commit message is required' });
      return;
    }
    
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    
    try {
      const results = [];
      for (const replacement of state.fileReplacements) {
        try {
          await githubService.createOrUpdateFile(
            replacement.repository.owner.login,
            replacement.repository.name,
            replacement.newFileName || replacement.file.path,
            replacement.newContent,
            message,
            replacement.file.sha
          );
          results.push({ success: true, file: replacement.file.path });
        } catch (fileError: any) {
          console.error(`Failed to update file ${replacement.file.path}:`, fileError);
          
          let errorMessage = fileError?.message || 'Unknown error';
          
          if (fileError?.status === 409) {
            errorMessage = 'File was modified by another process. Please refresh and try again.';
          } else if (fileError?.status === 403) {
            errorMessage = 'Permission denied. Check your token permissions.';
          } else if (fileError?.status === 404) {
            errorMessage = 'Repository or file not found.';
          } else if (fileError?.status === 422) {
            errorMessage = 'Invalid file content or path.';
          }
          
          results.push({ 
            success: false, 
            file: replacement.file.path, 
            error: errorMessage 
          });
        }
      }
      
      const failedFiles = results.filter(r => !r.success);
      if (failedFiles.length > 0) {
        const errorMessage = `Failed to update ${failedFiles.length} file(s): ${failedFiles.map(f => f.file).join(', ')}`;
        dispatch({ type: 'SET_ERROR', payload: errorMessage });
      } else {
        dispatch({ type: 'CLEAR_FILE_REPLACEMENTS' });
        
        if (state.selectedRepository && state.currentPath !== undefined) {
          try {
            await loadDirectoryContents(state.currentPath);
          } catch (refreshError) {
            
          }
        }
      }
      
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      const errorMessage = error?.message || 'Failed to commit changes';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const setLoading = (loading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  };

  const setError = (error: string | null) => {
    dispatch({ type: 'SET_ERROR', payload: error });
  };

  return (
    <AppContext.Provider
      value={{
        state,
        githubService,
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
        setLoading,
        setError,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

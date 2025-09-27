export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  description: string | null;
  default_branch: string;
  owner: {
    login: string;
    avatar_url: string;
  };
}

export interface GitHubFile {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string | null;
  git_url: string | null;
  download_url: string | null;
  type: 'file' | 'dir';
  content?: string;
  encoding?: string;
}

export interface FileReplacement {
  repository: GitHubRepository;
  file: GitHubFile;
  newContent: string;
  newFileName?: string;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
  type: 'repository' | 'directory' | 'file';
}

export interface SelectedFile {
  path: string;
  repository: GitHubRepository;
  file: GitHubFile;
}

export interface AppState {
  token: string | null;
  repositories: GitHubRepository[];
  selectedRepository: GitHubRepository | null;
  currentPath: string;
  currentFiles: GitHubFile[];
  selectedFiles: SelectedFile[];
  fileReplacements: FileReplacement[];
  breadcrumbs: BreadcrumbItem[];
  loading: boolean;
  error: string | null;
  repositoriesLoaded: boolean;
  filesLoaded: boolean;
}

export interface GitHubApiError {
  message: string;
  status: number;
  documentation_url?: string;
}

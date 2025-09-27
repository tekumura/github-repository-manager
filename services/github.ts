import { Octokit } from '@octokit/rest';
import { GitHubRepository, GitHubFile, GitHubApiError } from '@/types';

export class GitHubService {
  private octokit: Octokit | null = null;

  constructor(token: string) {
    this.octokit = new Octokit({
      auth: token,
    });
  }

  async getUserRepositories(): Promise<GitHubRepository[]> {
    if (!this.octokit) {
      throw new Error('GitHub service not initialized');
    }

    try {
      const { data } = await this.octokit.repos.listForAuthenticatedUser({
        per_page: 100,
        sort: 'updated',
        direction: 'desc',
      });

      return data.map(repo => ({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        private: repo.private,
        html_url: repo.html_url,
        description: repo.description,
        default_branch: repo.default_branch,
        owner: {
          login: repo.owner.login,
          avatar_url: repo.owner.avatar_url,
        },
      }));
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getRepositoryContents(
    owner: string,
    repo: string,
    path: string = ''
  ): Promise<GitHubFile[]> {
    if (!this.octokit) {
      throw new Error('GitHub service not initialized');
    }

    try {
      const { data } = await this.octokit.repos.getContent({
        owner,
        repo,
        path,
      });

      if (Array.isArray(data)) {
        return data.map(item => ({
          name: item.name,
          path: item.path,
          sha: item.sha,
          size: item.size,
          url: item.url,
          html_url: item.html_url,
          git_url: item.git_url,
          download_url: item.download_url,
          type: item.type as 'file' | 'dir',
        }));
      } else {
        return [{
          name: data.name,
          path: data.path,
          sha: data.sha,
          size: data.size,
          url: data.url,
          html_url: data.html_url,
          git_url: data.git_url,
          download_url: data.download_url,
          type: data.type as 'file' | 'dir',
          content: 'content' in data ? data.content : undefined,
          encoding: 'encoding' in data ? data.encoding : undefined,
        }];
      }
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async getFileContent(
    owner: string,
    repo: string,
    path: string
  ): Promise<string> {
    if (!this.octokit) {
      throw new Error('GitHub service not initialized');
    }

    try {
      const { data } = await this.octokit.repos.getContent({
        owner,
        repo,
        path,
      });

      if (Array.isArray(data)) {
        throw new Error('Path is a directory, not a file');
      }

      if ('content' in data && data.content && 'encoding' in data && data.encoding === 'base64') {
        try {
          return atob(data.content);
        } catch (decodeError) {
          throw new Error('Failed to decode base64 content');
        }
      }

      throw new Error('Unable to decode file content');
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  async createOrUpdateFile(
    owner: string,
    repo: string,
    path: string,
    content: string,
    message: string,
    sha?: string
  ): Promise<void> {
    if (!this.octokit) {
      throw new Error('GitHub service not initialized');
    }

    try {
      let contentBase64: string;
      try {
        contentBase64 = btoa(unescape(encodeURIComponent(content)));
      } catch (encodeError) {
        contentBase64 = btoa(content);
      }

      let currentSha = sha;
      if (!currentSha) {
        try {
          const { data } = await this.octokit.repos.getContent({
            owner,
            repo,
            path,
          });
          
          if (Array.isArray(data)) {
            throw new Error('Path is a directory, not a file');
          }
          
          currentSha = data.sha;
        } catch (getContentError: any) {
          if (getContentError.status !== 404) {
            throw getContentError;
          }
        }
      }

      await this.octokit.repos.createOrUpdateFileContents({
        owner,
        repo,
        path,
        message,
        content: contentBase64,
        sha: currentSha,
      });
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  private handleError(error: any): GitHubApiError {
    if (error.status) {
      return {
        message: error.message || 'GitHub API error',
        status: error.status,
        documentation_url: error.documentation_url,
      };
    }

    return {
      message: error.message || 'Unknown error occurred',
      status: 0,
    };
  }
}

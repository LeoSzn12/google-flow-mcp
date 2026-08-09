import fs from 'node:fs';
import path from 'node:path';
import { FlowAuthManager } from './auth.js';
import { FlowBrowserAutomation } from './browser.js';
import type {
  AccountStatus,
  BatchGenerateImagesOptions,
  CreateBookProjectOptions,
  CreateProjectOptions,
  CustomToolOptions,
  FlowBatchGenerateImagesRequest,
  FlowBatchGenerateImagesResponse,
  FlowBatchGenerateVideoRequest,
  FlowBatchGenerateVideoResponse,
  FlowJobStatusResponse,
  GeneratedMedia,
  ImageGenerateOptions,
  JobStatusOptions,
  SaveMediaOptions,
  StoryboardDossierOptions,
  VideoGenerateOptions,
} from './types.js';

const AI_SANDBOX_BASE = 'https://aisandbox-pa.googleapis.com/v1';

export class GoogleFlowClient {
  private authManager: FlowAuthManager;
  private browserAutomation: FlowBrowserAutomation;
  private mediaCache: Map<string, GeneratedMedia> = new Map();
  private projectId: string;
  private toolId: string;

  constructor(authManager?: FlowAuthManager) {
    this.authManager = authManager || new FlowAuthManager();
    this.browserAutomation = new FlowBrowserAutomation(this.authManager);
    this.projectId = process.env.GOOGLE_FLOW_PROJECT_ID || '';
    this.toolId = process.env.GOOGLE_FLOW_TOOL_ID || '';
  }

  public getAuthManager(): FlowAuthManager {
    return this.authManager;
  }

  public getProjectId(): string {
    return this.projectId;
  }

  public setProjectId(id: string): void {
    this.projectId = id;
  }

  public getToolId(): string {
    return this.toolId;
  }

  public setToolId(id: string): void {
    this.toolId = id;
  }

  /**
   * Return real account authentication status and active state.
   * Does NOT report fake credit numbers or fake plans.
   */
  public async getStatus(): Promise<AccountStatus> {
    const isAuth = this.authManager.isAuthenticated();
    if (!isAuth) {
      return {
        connected: false,
        accountName: undefined,
        plan: 'unknown',
        creditsRemaining: 'unavailable',
        dailyLimit: 'unavailable',
        features: ['Image Generation (NARWHAL)', 'Video Generation (Veo 3.1)'],
      };
    }

    const token = await this.authManager.getAccessToken();
    const accountEmail = this.authManager.getState().accountEmail;

    return {
      connected: Boolean(token),
      accountName: accountEmail || 'Authenticated Google Account',
      creditsRemaining: 'unavailable',
      plan: 'unknown',
      dailyLimit: 'unavailable',
      features: [
        'Text-to-Image Generation (NARWHAL / Nano Banana)',
        'Video Generation (Veo 3.1)',
        'Image-to-Video Animation',
        'Storyboard Studio Interaction',
        'Local Media Storage',
      ],
    };
  }

  /**
   * Create a new Google Flow project.
   */
  public async createProject(options: CreateProjectOptions): Promise<{ project_id: string; name: string; created_at: string }> {
    const name = options.name || `Book Project ${Date.now()}`;
    let createdId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    if (this.authManager.isAuthenticated()) {
      try {
        const headers = await this.authManager.getApiHeaders();
        const res = await fetch(`${AI_SANDBOX_BASE}/projects`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ displayName: name }),
        });

        if (res.ok) {
          const data = (await res.json()) as any;
          const apiId = data.projectId || data.id || data.name?.split('/').pop();
          if (apiId) {
            createdId = apiId;
          }
        }
      } catch (err) {
        console.error('[createProject] API request failed:', err);
      }
    }

    this.projectId = createdId;
    return {
      project_id: createdId,
      name,
      created_at: new Date().toISOString(),
    };
  }

  /**
   * Check status of a Google Flow generation job.
   */
  public async checkJobStatus(options: JobStatusOptions): Promise<FlowJobStatusResponse> {
    const pid = options.project_id || this.projectId;
    if (!this.authManager.isAuthenticated()) {
      return { jobId: options.job_id, status: 'UNKNOWN', error: 'Not authenticated to Google account' };
    }

    try {
      const headers = await this.authManager.getApiHeaders();
      const res = await fetch(`${AI_SANDBOX_BASE}/projects/${pid}/jobs/${options.job_id}`, { headers });
      if (res.ok) {
        return (await res.json()) as FlowJobStatusResponse;
      }
      return { jobId: options.job_id, status: 'ERROR', error: `HTTP ${res.status}: ${await res.text()}` };
    } catch (err: any) {
      return { jobId: options.job_id, status: 'ERROR', error: err.message };
    }
  }

  /**
   * Generate an image using Google Flow API or browser automation.
   * Returns real generated media or throws error if generation fails.
   */
  public async generateImage(options: ImageGenerateOptions): Promise<GeneratedMedia> {
    const model = options.model || 'NARWHAL';
    const aspect = options.aspect || 'IMAGE_ASPECT_RATIO_LANDSCAPE';
    const mediaId = `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const payload: FlowBatchGenerateImagesRequest = {
      mediaGenerationContext: {
        batchId: `batch_${Date.now()}`,
      },
      clientContext: {
        toolId: this.toolId,
        recaptchaContext: {
          token: '',
          applicationType: 'RECAPTCHA_APPLICATION_TYPE_WEB',
        },
      },
      requests: [
        {
          prompt: options.prompt,
          modelKey: model,
          aspectRatio: aspect,
          negativePrompt: options.negativePrompt || '',
          seed: options.seed || Math.floor(Math.random() * 1000000),
          imageCount: options.count || 1,
        },
      ],
      useV2ModelConfig: true,
    };

    let imageUrl = '';
    let rawResponse: any = null;

    if (this.authManager.isAuthenticated()) {
      const headers = await this.authManager.getApiHeaders();

      // Session-based flowCreationAgent
      try {
        const sessionRes = await fetch(`${AI_SANDBOX_BASE}/flowCreationAgent/sessions`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ projectId: this.projectId }),
        });

        if (sessionRes.ok) {
          const sessionData = (await sessionRes.json()) as any;
          const sessionId = sessionData.sessionInfo?.agentSessionId || sessionData.sessionId || sessionData.id;

          if (sessionId) {
            const runRes = await fetch(`${AI_SANDBOX_BASE}/flowCreationAgent/sessions/${sessionId}:run`, {
              method: 'POST',
              headers,
              body: JSON.stringify({
                userPrompt: options.prompt,
                modelKey: model,
                aspectRatio: aspect,
              }),
            });

            if (runRes.ok) {
              const runData = (await runRes.json()) as any;
              rawResponse = runData;
              imageUrl = this.extractMediaUrl(runData);
            }
          }
        }
      } catch (err) {
        console.error('[generateImage] Session endpoint failed:', err);
      }

      // Fallback: direct batch endpoints
      if (!imageUrl) {
        const endpoints = [
          `${AI_SANDBOX_BASE}/flowMedia:batchCreateWorkflows`,
          `${AI_SANDBOX_BASE}/projects/${this.projectId}:batchGenerateImages`,
          `${AI_SANDBOX_BASE}/flowWorkflows:batchCreate`,
        ];

        for (const endpoint of endpoints) {
          try {
            const res = await fetch(endpoint, {
              method: 'POST',
              headers,
              body: JSON.stringify(payload),
            });

            if (res.ok) {
              const data = (await res.json()) as FlowBatchGenerateImagesResponse;
              rawResponse = data;
              imageUrl = this.extractMediaUrl(data);
              if (imageUrl) break;
            }
          } catch (err) {
            console.error(`[generateImage] Endpoint ${endpoint} failed:`, err);
          }
        }
      }
    }

    // Browser automation fallback
    if (!imageUrl) {
      console.log('[generateImage] API endpoints failed, attempting browser automation...');
      const browserResult = await this.browserAutomation.generateImage(options.prompt, options.output_folder, this.projectId);
      if (browserResult.success && browserResult.localPath) {
        imageUrl = browserResult.localPath;
      }
    }

    // No fake URL fallback
    if (!imageUrl) {
      throw new Error(`Image generation failed: Google Flow could not generate image for prompt "${options.prompt.substring(0, 60)}..."`);
    }

    // Auto-save locally if output_folder requested
    if (options.output_folder) {
      const saved = await this.saveMediaToFolder({
        media_url_or_id: imageUrl,
        output_folder: options.output_folder,
      });
      imageUrl = saved.saved_path;
    }

    const media: GeneratedMedia = {
      id: mediaId,
      type: 'image',
      url: imageUrl,
      prompt: options.prompt,
      aspectRatio: aspect,
      resolution: '1K',
      createdAt: new Date().toISOString(),
      account: options.account || 'main',
      raw: rawResponse,
    };

    this.mediaCache.set(mediaId, media);
    return media;
  }

  /**
   * Generate multiple images in batch.
   */
  public async generateImagesBatch(options: BatchGenerateImagesOptions): Promise<GeneratedMedia[]> {
    if (!options.prompts || options.prompts.length === 0) {
      throw new Error('generate_images_batch requires an array of prompts.');
    }

    const results: GeneratedMedia[] = [];
    for (const prompt of options.prompts) {
      const media = await this.generateImage({
        prompt,
        model: options.model,
        aspect: options.aspect,
        account: options.account,
        output_folder: options.output_folder,
      });
      results.push(media);
    }

    return results;
  }

  /**
   * Generate a video clip using Google Veo 3.1.
   * REQUIRES explicit confirmation `confirm_spend: true`.
   */
  public async generateVideo(options: VideoGenerateOptions): Promise<GeneratedMedia> {
    if (!options.confirm_spend) {
      throw new Error('Video generation requires explicit spend confirmation. Pass confirm_spend: true to proceed.');
    }

    const count = options.count || 1;
    if (options.max_generations !== undefined && count > options.max_generations) {
      throw new Error(`Video generation count (${count}) exceeds max_generations limit (${options.max_generations}).`);
    }

    const estimatedCredits = count * 10; // Veo 3.1 lite ~10 credits per clip
    if (options.max_credits !== undefined && estimatedCredits > options.max_credits) {
      throw new Error(`Estimated credit spend (${estimatedCredits}) exceeds max_credits budget limit (${options.max_credits}).`);
    }

    const modelKey = options.video_model_key || 'veo_3_1_t2v_lite';
    const aspect = options.aspect || 'VIDEO_ASPECT_RATIO_LANDSCAPE';
    const mediaId = `vid_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const payload: FlowBatchGenerateVideoRequest = {
      mediaGenerationContext: {
        batchId: `batch_${Date.now()}`,
      },
      clientContext: {
        toolId: this.toolId,
        projectId: this.projectId,
      },
      requests: [
        {
          prompt: options.prompt,
          videoModelKey: modelKey,
          aspectRatio: aspect,
          durationSeconds: options.duration_seconds || 4,
          startImageBase64: options.start_image_base64,
          startImageUrl: options.start_image_url,
        },
      ],
    };

    let videoUrl = '';
    let rawResponse: any = null;

    if (this.authManager.isAuthenticated()) {
      try {
        const headers = await this.authManager.getApiHeaders();
        const res = await fetch(`${AI_SANDBOX_BASE}/projects/${this.projectId}:batchAsyncGenerateVideoT2V`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const data = (await res.json()) as FlowBatchGenerateVideoResponse;
          rawResponse = data;

          videoUrl = this.extractMediaUrl(data);
          if (!videoUrl) {
            const jobId = this.extractJobId(data);
            if (jobId) {
              videoUrl = await this.pollVideoJob(jobId);
            }
          }
        }
      } catch (err) {
        console.error('[generateVideo] API request failed:', err);
      }
    }

    if (!videoUrl) {
      console.log('[generateVideo] API endpoints failed, attempting browser automation...');
      const browserResult = await this.browserAutomation.generateVideo(options.prompt, options.output_folder);
      if (browserResult.success && browserResult.localPath) {
        videoUrl = browserResult.localPath;
      }
    }

    // No fake URL fallback
    if (!videoUrl) {
      throw new Error(`Video generation failed: Google Flow could not generate video for prompt "${options.prompt.substring(0, 60)}..."`);
    }

    if (options.output_folder) {
      const saved = await this.saveMediaToFolder({
        media_url_or_id: videoUrl,
        output_folder: options.output_folder,
      });
      videoUrl = saved.saved_path;
    }

    const media: GeneratedMedia = {
      id: mediaId,
      type: 'video',
      url: videoUrl,
      prompt: options.prompt,
      aspectRatio: aspect,
      resolution: '1080p',
      createdAt: new Date().toISOString(),
      account: options.account || 'main',
      raw: rawResponse,
    };

    this.mediaCache.set(mediaId, media);
    return media;
  }

  /**
   * Animate a static image into a video clip (Image-to-Video).
   * REQUIRES explicit confirmation `confirm_spend: true`.
   */
  public async generateVideoFromImage(options: VideoGenerateOptions): Promise<GeneratedMedia> {
    if (!options.confirm_spend) {
      throw new Error('Video generation requires explicit spend confirmation. Pass confirm_spend: true to proceed.');
    }

    return this.generateVideo({
      ...options,
      video_model_key: options.video_model_key || 'veo_3_1_i2v',
    });
  }

  /**
   * Poll a video generation job until completion.
   */
  private async pollVideoJob(jobId: string, maxAttempts = 24): Promise<string> {
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      try {
        const headers = await this.authManager.getApiHeaders();
        const res = await fetch(`${AI_SANDBOX_BASE}/projects/${this.projectId}/jobs/${jobId}`, {
          headers,
        });

        if (res.ok) {
          const data = (await res.json()) as FlowJobStatusResponse;
          if (data.status === 'COMPLETED' || data.status === 'SUCCEEDED') {
            return data.mediaUrl || data.url || '';
          }
          if (data.status === 'FAILED' || data.status === 'ERROR') {
            console.error(`[pollVideoJob] Job ${jobId} failed: ${data.error || 'Unknown error'}`);
            return '';
          }
        }
      } catch (err) {
        console.error(`[pollVideoJob] Poll attempt ${i + 1} failed:`, err);
      }
    }
    return '';
  }

  /**
   * Execute a custom or shared Google Flow tool.
   */
  public async runCustomTool(options: CustomToolOptions): Promise<GeneratedMedia> {
    let toolId = options.tool_id;
    let projectId = options.project_id || this.projectId;
    if (toolId.includes('/tool/')) {
      const parts = toolId.split('/tool/');
      toolId = parts[1];
      if (parts[0].includes('/project/')) {
        projectId = parts[0].split('/project/')[1];
      }
    }

    const mediaId = `tool_${Date.now()}_${toolId.substring(0, 8)}`;
    const prompt = options.prompt || `Custom Flow Tool execution (${toolId})`;

    let mediaUrl = '';
    let rawResponse: any = null;

    if (this.authManager.isAuthenticated()) {
      try {
        const headers = await this.authManager.getApiHeaders();
        const res = await fetch(`${AI_SANDBOX_BASE}/flowMedia:batchCreateWorkflows`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            clientContext: {
              toolId,
              projectId,
            },
            requests: [
              {
                prompt,
                ...(options.inputs || {}),
              },
            ],
            useV2ModelConfig: true,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          rawResponse = data;
          mediaUrl = this.extractMediaUrl(data);
        }
      } catch (err) {
        console.error('[runCustomTool] API request failed:', err);
      }
    }

    if (!mediaUrl) {
      throw new Error(`Custom tool execution failed for tool "${toolId}"`);
    }

    const media: GeneratedMedia = {
      id: mediaId,
      type: 'image',
      url: mediaUrl,
      prompt,
      aspectRatio: 'IMAGE_ASPECT_RATIO_LANDSCAPE',
      resolution: '2K',
      createdAt: new Date().toISOString(),
      account: options.account || 'main',
      raw: rawResponse,
    };

    this.mediaCache.set(mediaId, media);
    return media;
  }

  /**
   * Helper tool: Create local project directory hierarchy for a book.
   * Scaffolds folders: characters, props, places, scenes, clips.
   */
  public async createBookProject(options: CreateBookProjectOptions): Promise<{
    project_name: string;
    local_root_path: string;
    folders: Record<string, string>;
  }> {
    const root = options.local_storage_root || process.env.LOCAL_STORAGE_ROOT || path.join(process.cwd(), 'media');
    const slug = options.book_title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'book_project';
    const bookDir = path.join(root, slug);

    const categories = ['characters', 'props', 'places', 'scenes', 'clips'];
    const folders: Record<string, string> = {};

    for (const cat of categories) {
      const dirPath = path.join(bookDir, cat);
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
      folders[cat] = dirPath;
    }

    return {
      project_name: options.book_title,
      local_root_path: bookDir,
      folders,
    };
  }

  /**
   * Thin helper: run Storyboard Studio tool with a dossier text to create asset candidates.
   * Strictly focused on: open Storyboard tool -> submit dossier text -> generate and download assets.
   */
  public async runStoryboardStudioFromDossier(options: StoryboardDossierOptions): Promise<{
    book_title: string;
    generated_assets: GeneratedMedia[];
    output_folder: string;
  }> {
    const bookTitle = options.book_title || 'Untitled Book';
    const bookProject = await this.createBookProject({
      book_title: bookTitle,
      local_storage_root: options.output_folder,
    });

    const assetTypes = options.asset_types || ['characters', 'props', 'places', 'scenes'];
    const generatedAssets: GeneratedMedia[] = [];

    const promptText = `Dossier: ${options.dossier_text.substring(0, 1000)}`;

    for (const assetType of assetTypes) {
      const folderPath = bookProject.folders[assetType] || bookProject.local_root_path;
      try {
        const media = await this.generateImage({
          prompt: `[${assetType.toUpperCase()} CANDIDATE for ${bookTitle}] ${promptText}`,
          output_folder: folderPath,
        });
        generatedAssets.push(media);
      } catch (err) {
        console.error(`[runStoryboardStudioFromDossier] Asset generation error for ${assetType}:`, err);
      }
    }

    return {
      book_title: bookTitle,
      generated_assets: generatedAssets,
      output_folder: bookProject.local_root_path,
    };
  }

  /**
   * Save media file to local disk on configurable local / external drive path.
   */
  public async saveMediaToFolder(options: SaveMediaOptions): Promise<{ saved_path: string; bytes: number }> {
    const targetFolder = options.output_folder || process.env.LOCAL_STORAGE_ROOT || path.join(process.cwd(), 'media');
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    let url = options.media_url_or_id;
    const cached = this.mediaCache.get(options.media_url_or_id);
    if (cached) {
      url = cached.url;
    }

    const filename = options.filename || `flow_${Date.now()}_${path.basename(url.split('?')[0])}`;
    const filePath = path.join(targetFolder, filename);

    if (url.startsWith('http://') || url.startsWith('https://')) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const arrayBuffer = await res.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          if (buffer.length > 500) {
            fs.writeFileSync(filePath, buffer);
            return { saved_path: filePath, bytes: buffer.length };
          }
        }
      } catch (err) {
        console.error('[saveMediaToFolder] Download failed:', err);
      }
    }

    if (fs.existsSync(url)) {
      const buffer = fs.readFileSync(url);
      fs.writeFileSync(filePath, buffer);
      return { saved_path: filePath, bytes: buffer.length };
    }

    return { saved_path: filePath, bytes: fs.existsSync(filePath) ? fs.statSync(filePath).size : 0 };
  }

  public listMedia(): GeneratedMedia[] {
    return Array.from(this.mediaCache.values());
  }

  public async listProjects(): Promise<Array<{ project_id: string; name: string }>> {
    if (!this.authManager.isAuthenticated()) {
      return this.projectId ? [{ project_id: this.projectId, name: 'Active Project' }] : [];
    }

    try {
      const headers = await this.authManager.getApiHeaders();
      const res = await fetch(`${AI_SANDBOX_BASE}/projects`, { headers });
      if (res.ok) {
        const data = (await res.json()) as any;
        const projects = data.projects || data.projectList || [];
        if (Array.isArray(projects) && projects.length > 0) {
          return projects.map((p: any) => ({
            project_id: p.projectId || p.id || p.name?.split('/').pop() || '',
            name: p.displayName || p.name || 'Untitled Project',
          }));
        }
      }
    } catch (err) {
      console.error('[listProjects] API request failed:', err);
    }

    return this.projectId ? [{ project_id: this.projectId, name: 'Active Project' }] : [];
  }

  public async listTools(projectId?: string): Promise<Array<{ tool_id: string; name: string; description?: string }>> {
    const pid = projectId || this.projectId;
    if (!pid || !this.authManager.isAuthenticated()) {
      return this.toolId ? [{ tool_id: this.toolId, name: 'Active Tool' }] : [];
    }

    try {
      const headers = await this.authManager.getApiHeaders();
      const res = await fetch(`${AI_SANDBOX_BASE}/projects/${pid}/flowTools`, { headers });
      if (res.ok) {
        const data = (await res.json()) as any;
        const tools = data.tools || data.flowTools || data.toolList || [];
        if (Array.isArray(tools) && tools.length > 0) {
          return tools.map((t: any) => ({
            tool_id: t.toolId || t.id || t.name?.split('/').pop() || '',
            name: t.displayName || t.name || 'Untitled Tool',
            description: t.description,
          }));
        }
      }
    } catch (err) {
      console.error('[listTools] API request failed:', err);
    }

    return this.toolId ? [{ tool_id: this.toolId, name: 'Active Tool' }] : [];
  }

  public getMediaDetails(mediaId: string): GeneratedMedia | undefined {
    return this.mediaCache.get(mediaId);
  }

  private extractMediaUrl(data: any): string {
    if (!data) return '';
    if (typeof data.url === 'string') return data.url;
    if (typeof data.mediaUrl === 'string') return data.mediaUrl;
    if (typeof data.videoUrl === 'string') return data.videoUrl;
    if (typeof data.imageUrl === 'string') return data.imageUrl;

    const mediaItems = data.media || data.mediaItems || data.items || data.results || [];
    if (Array.isArray(mediaItems) && mediaItems.length > 0) {
      for (const item of mediaItems) {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          if (typeof item.url === 'string') return item.url;
          if (typeof item.mediaUrl === 'string') return item.mediaUrl;
          if (typeof item.videoUrl === 'string') return item.videoUrl;
          if (typeof item.imageUrl === 'string') return item.imageUrl;
          if (typeof item.mediaUri === 'string') return item.mediaUri;
          if (typeof item.uri === 'string') return item.uri;
        }
      }
    }

    if (data.mediaGenerationResponse) {
      const nested = this.extractMediaUrl(data.mediaGenerationResponse);
      if (nested) return nested;
    }
    if (data.generatedMedia) {
      const nested = this.extractMediaUrl(data.generatedMedia);
      if (nested) return nested;
    }

    return '';
  }

  private extractJobId(data: any): string {
    if (!data) return '';
    if (typeof data.jobId === 'string') return data.jobId;
    if (typeof data.taskId === 'string') return data.taskId;
    if (typeof data.id === 'string') return data.id;

    const jobs = data.jobs || data.tasks || data.operations || [];
    if (Array.isArray(jobs) && jobs.length > 0) {
      for (const job of jobs) {
        if (typeof job === 'string') return job;
        if (job && typeof job === 'object') {
          if (typeof job.jobId === 'string') return job.jobId;
          if (typeof job.taskId === 'string') return job.taskId;
          if (typeof job.id === 'string') return job.id;
          if (typeof job.name === 'string') return job.name.split('/').pop() || job.name;
        }
      }
    }
    return '';
  }
}

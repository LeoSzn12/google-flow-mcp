export type ImageModel = 'NARWHAL' | 'NARWHAL_PRO' | 'GEMMA_2' | 'DEFAULT';

export type VideoModel =
  | 'veo_3_1_t2v_lite'
  | 'veo_3_1_t2v'
  | 'veo_3_1_i2v'
  | 'gemini_omni'
  | 'VEO_3_1_T2V_12STEP_VISIBLE_WATERMARK'
  | 'VEO_3_1_T2V_12STEP_NO_WATERMARK'
  | 'VEO_3_1_T2V_8STEP_VISIBLE_WATERMARK'
  | 'VEO_3_1_T2V_8STEP_NO_WATERMARK';

export type ImageAspectRatio =
  | 'IMAGE_ASPECT_RATIO_LANDSCAPE'
  | 'IMAGE_ASPECT_RATIO_PORTRAIT'
  | 'IMAGE_ASPECT_RATIO_SQUARE'
  | 'IMAGE_ASPECT_RATIO_4_3'
  | 'IMAGE_ASPECT_RATIO_3_4';

export type VideoAspectRatio =
  | 'VIDEO_ASPECT_RATIO_LANDSCAPE'
  | 'VIDEO_ASPECT_RATIO_PORTRAIT'
  | 'VIDEO_ASPECT_RATIO_SQUARE';

export interface ImageGenerateOptions {
  prompt: string;
  model?: ImageModel;
  aspect?: ImageAspectRatio;
  negativePrompt?: string;
  seed?: number;
  account?: string;
  count?: number;
  output_folder?: string;
}

export interface VideoGenerateOptions {
  prompt: string;
  video_model_key?: VideoModel;
  aspect?: VideoAspectRatio;
  start_image_base64?: string;
  start_image_url?: string;
  duration_seconds?: number;
  account?: string;
  count?: number;
  /** Explicit confirmation required before triggering video generation */
  confirm_spend?: boolean;
  /** Maximum allowed credit spend limit for video generation */
  max_credits?: number;
  /** Maximum number of video generations allowed in this call */
  max_generations?: number;
  output_folder?: string;
}

export interface CreateProjectOptions {
  name?: string;
}

export interface JobStatusOptions {
  job_id: string;
  project_id?: string;
}

export interface BatchGenerateImagesOptions {
  prompts: string[];
  model?: ImageModel;
  aspect?: ImageAspectRatio;
  account?: string;
  output_folder?: string;
}

export interface CustomToolOptions {
  tool_id: string;
  project_id?: string;
  inputs?: Record<string, any>;
  prompt?: string;
  account?: string;
}

export interface SaveMediaOptions {
  media_url_or_id: string;
  output_folder?: string;
  filename?: string;
}

export interface CreateBookProjectOptions {
  book_title: string;
  local_storage_root?: string;
}

export interface StoryboardDossierOptions {
  dossier_text: string;
  book_title?: string;
  project_id?: string;
  tool_id?: string;
  output_folder?: string;
  asset_types?: string[];
}

export interface GeneratedMedia {
  id: string;
  type: 'image' | 'video';
  url: string;
  prompt: string;
  aspectRatio: string;
  resolution?: string;
  createdAt: string;
  account: string;
  raw?: any;
}

export interface AccountStatus {
  connected: boolean;
  accountName?: string;
  creditsRemaining?: number | 'unavailable';
  plan?: string;
  dailyLimit?: number | 'unavailable';
  features?: string[];
}

/** Real Google Flow AI Sandbox API response types */
export interface FlowBatchGenerateImagesRequest {
  clientContext?: {
    projectId?: string;
    toolId?: string;
    sessionId?: string;
    recaptchaContext?: {
      token?: string;
      applicationType?: string;
    };
  };
  mediaGenerationContext?: {
    batchId?: string;
  };
  requests: Array<{
    prompt: string;
    modelKey?: string;
    aspectRatio?: string;
    negativePrompt?: string;
    seed?: number;
    imageCount?: number;
  }>;
  useV2ModelConfig?: boolean;
}

export interface FlowBatchGenerateImagesResponse {
  media?: Array<{
    mediaId?: string;
    mediaUrl?: string;
    url?: string;
    status?: string;
    [key: string]: any;
  }>;
  mediaItems?: Array<{
    mediaId?: string;
    mediaUrl?: string;
    url?: string;
    status?: string;
    [key: string]: any;
  }>;
  [key: string]: any;
}

export interface FlowBatchGenerateVideoRequest {
  clientContext?: {
    projectId?: string;
    toolId?: string;
    sessionId?: string;
  };
  mediaGenerationContext?: {
    batchId?: string;
  };
  requests: Array<{
    prompt: string;
    videoModelKey?: string;
    aspectRatio?: string;
    durationSeconds?: number;
    startImageBase64?: string;
    startImageUrl?: string;
    [key: string]: any;
  }>;
}

export interface FlowBatchGenerateVideoResponse {
  jobs?: Array<{
    jobId?: string;
    status?: string;
    mediaUrl?: string;
    url?: string;
    [key: string]: any;
  }>;
  media?: Array<{
    mediaId?: string;
    mediaUrl?: string;
    url?: string;
    status?: string;
    [key: string]: any;
  }>;
  [key: string]: any;
}

export interface FlowJobStatusResponse {
  jobId?: string;
  status?: string;
  mediaUrl?: string;
  url?: string;
  error?: string;
  [key: string]: any;
}

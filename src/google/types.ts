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

export type Resolution = '1K' | '2K' | '4K' | '1080p';

export interface ImageGenerateOptions {
  prompt: string;
  model?: ImageModel;
  aspect?: ImageAspectRatio;
  negativePrompt?: string;
  seed?: number;
  account?: string;
  /** Number of images to generate in one batch (1-4) */
  count?: number;
}

export interface VideoGenerateOptions {
  prompt: string;
  video_model_key?: VideoModel;
  aspect?: VideoAspectRatio;
  start_image_base64?: string;
  start_image_url?: string;
  duration_seconds?: number;
  account?: string;
  /** Number of videos to generate in one batch (1-4) */
  count?: number;
}

export interface UpscaleOptions {
  media_id: string;
  target_resolution: Resolution;
  account?: string;
}

export interface CharacterOptions {
  name: string;
  description: string;
  model?: ImageModel;
  account?: string;
}

export interface CharacterWithFaceOptions {
  character: string;
  prompt: string;
  aspect?: ImageAspectRatio;
  account?: string;
}

export interface CustomToolOptions {
  tool_id: string;
  project_id?: string;
  inputs?: Record<string, any>;
  prompt?: string;
  account?: string;
}

export interface DossierOptions {
  title: string;
  content: Record<string, any> | string;
  tool_id?: string;
  account?: string;
  /** Path to a local dossier file to read and upload */
  dossier_path?: string;
}

export interface GenerateFromDossierOptions {
  dossier_id?: string;
  character?: string;
  scene?: string;
  prompt?: string;
  aspect?: ImageAspectRatio;
  account?: string;
}

export interface StoryboardOptions {
  scenes: Array<{
    shot_number: number;
    prompt: string;
    camera_movement?: string;
    aspect?: ImageAspectRatio;
  }>;
  title?: string;
  account?: string;
}

export interface SaveMediaOptions {
  media_url_or_id: string;
  output_folder?: string;
  filename?: string;
}

export interface UpdateToolOptions {
  tool_id: string;
  project_id?: string;
  name?: string;
  description?: string;
  code_or_prompt?: string;
  inputs_schema?: Record<string, any>;
  account?: string;
}

export interface TrailerShot {
  shot_number: number;
  timecode: string;
  duration_seconds: number;
  character?: string;
  location?: string;
  action_prompt: string;
  camera_movement: string;
  audio_voiceover_hook: string;
}

export interface TrailerPipelineOptions {
  dossier_title: string;
  book_title: string;
  target_platform?: 'tiktok' | 'reels' | 'youtube_shorts' | 'cinematic';
  target_duration_seconds?: number;
  scenes?: TrailerShot[];
  account?: string;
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
  /** Raw API response for debugging */
  raw?: any;
}

export interface AccountStatus {
  connected: boolean;
  accountName?: string;
  creditsRemaining?: number;
  plan?: 'FREE' | 'PLUS' | 'PRO' | 'ULTRA';
  dailyLimit?: number;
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

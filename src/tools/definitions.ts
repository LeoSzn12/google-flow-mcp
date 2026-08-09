import { Tool } from '@modelcontextprotocol/sdk/types.js';

export const TOOLS: Tool[] = [
  {
    name: 'flow_status',
    description: 'Check Google Flow account authentication status, account email, and available generation features.',
    inputSchema: {
      type: 'object',
      properties: {
        account: {
          type: 'string',
          description: 'Optional account key or email to check status for.',
        },
      },
    },
  },
  {
    name: 'connect_google_account',
    description: 'Connect or update Google account credentials (cookies or OAuth bearer token) for Google Flow.',
    inputSchema: {
      type: 'object',
      properties: {
        cookies: {
          type: 'string',
          description: 'Google authentication cookies string (SAPISID, __Secure-1PSID, __Secure-3PSID).',
        },
        bearerToken: {
          type: 'string',
          description: 'Google Authorization Bearer Token.',
        },
      },
    },
  },
  {
    name: 'list_projects',
    description: 'List all Google Flow projects available on your account.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'create_project',
    description: 'Create a new Google Flow project for a book or story asset pipeline.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the new project (e.g. "Dune Book 1 Storyboard").',
        },
      },
    },
  },
  {
    name: 'list_tools',
    description: 'List all custom tools available in a Google Flow project.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Optional Google Flow project ID. Defaults to active project.',
        },
      },
    },
  },
  {
    name: 'run_custom_tool',
    description: 'Execute a custom or shared Google Flow tool (e.g. Storyboard Studio, Shader FX, etc.) by tool ID or URL.',
    inputSchema: {
      type: 'object',
      properties: {
        tool_id: {
          type: 'string',
          description: 'Custom tool ID or full Google Flow tool URL.',
        },
        project_id: {
          type: 'string',
          description: 'Optional Google Flow project ID.',
        },
        prompt: {
          type: 'string',
          description: 'Prompt or instructions for the custom tool execution.',
        },
        inputs: {
          type: 'object',
          description: 'Optional input parameters key-value map for the tool.',
        },
      },
      required: ['tool_id'],
    },
  },
  {
    name: 'generate_image',
    description: 'Generate a high-fidelity AI image using Google Flow (NARWHAL / Nano Banana models).',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Detailed prompt describing the image to generate.',
        },
        model: {
          type: 'string',
          enum: ['NARWHAL', 'NARWHAL_PRO', 'GEMMA_2', 'DEFAULT'],
          description: 'Image model to use. Default is NARWHAL.',
        },
        aspect: {
          type: 'string',
          enum: [
            'IMAGE_ASPECT_RATIO_LANDSCAPE',
            'IMAGE_ASPECT_RATIO_PORTRAIT',
            'IMAGE_ASPECT_RATIO_SQUARE',
            'IMAGE_ASPECT_RATIO_4_3',
            'IMAGE_ASPECT_RATIO_3_4',
          ],
          description: 'Aspect ratio for the generated image.',
        },
        negativePrompt: {
          type: 'string',
          description: 'Optional concepts or elements to exclude.',
        },
        seed: {
          type: 'number',
          description: 'Optional random seed for reproducibility.',
        },
        output_folder: {
          type: 'string',
          description: 'Optional local folder path to automatically save the generated image.',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'generate_images_batch',
    description: 'Generate multiple images in a single batch call using Google Flow. Efficient for candidates.',
    inputSchema: {
      type: 'object',
      properties: {
        prompts: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of prompts to generate images for.',
        },
        model: {
          type: 'string',
          enum: ['NARWHAL', 'NARWHAL_PRO', 'GEMMA_2', 'DEFAULT'],
          description: 'Image model for all prompts.',
        },
        aspect: {
          type: 'string',
          enum: [
            'IMAGE_ASPECT_RATIO_LANDSCAPE',
            'IMAGE_ASPECT_RATIO_PORTRAIT',
            'IMAGE_ASPECT_RATIO_SQUARE',
          ],
          description: 'Aspect ratio.',
        },
        output_folder: {
          type: 'string',
          description: 'Optional target folder to save all generated batch images.',
        },
      },
      required: ['prompts'],
    },
  },
  {
    name: 'generate_video',
    description: 'Generate an AI video from text using Google Flow (Veo 3.1). Requires explicit spend confirmation parameter.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Motion prompt describing camera action, subject movement, and visual style.',
        },
        confirm_spend: {
          type: 'boolean',
          description: 'MANDATORY: Must be set to true to authorize credit spend for video generation.',
        },
        max_credits: {
          type: 'number',
          description: 'Optional maximum credit budget limit for video generation.',
        },
        max_generations: {
          type: 'number',
          description: 'Optional maximum generation count limit for video generation.',
        },
        video_model_key: {
          type: 'string',
          enum: ['veo_3_1_t2v_lite', 'veo_3_1_t2v', 'gemini_omni'],
          description: 'Video generation model key.',
        },
        aspect: {
          type: 'string',
          enum: [
            'VIDEO_ASPECT_RATIO_LANDSCAPE',
            'VIDEO_ASPECT_RATIO_PORTRAIT',
            'VIDEO_ASPECT_RATIO_SQUARE',
          ],
          description: 'Video aspect ratio.',
        },
        duration_seconds: {
          type: 'number',
          description: 'Video duration in seconds (4-8 seconds).',
        },
        output_folder: {
          type: 'string',
          description: 'Optional local folder to save generated video file.',
        },
      },
      required: ['prompt', 'confirm_spend'],
    },
  },
  {
    name: 'generate_video_from_image',
    description: 'Animate a static keyframe image into a video clip (Image-to-Video) using Google Veo 3.1. Requires explicit spend confirmation parameter.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Motion prompt describing how the starting image should animate.',
        },
        confirm_spend: {
          type: 'boolean',
          description: 'MANDATORY: Must be set to true to authorize credit spend for video generation.',
        },
        max_credits: {
          type: 'number',
          description: 'Optional maximum credit budget limit for video generation.',
        },
        max_generations: {
          type: 'number',
          description: 'Optional maximum generation count limit for video generation.',
        },
        start_image_url: {
          type: 'string',
          description: 'URL or local path of the starting keyframe image.',
        },
        start_image_base64: {
          type: 'string',
          description: 'Base64 string of starting image.',
        },
        video_model_key: {
          type: 'string',
          enum: ['veo_3_1_i2v', 'veo_3_1_t2v_lite'],
          description: 'Image-to-video model key.',
        },
        aspect: {
          type: 'string',
          enum: [
            'VIDEO_ASPECT_RATIO_LANDSCAPE',
            'VIDEO_ASPECT_RATIO_PORTRAIT',
            'VIDEO_ASPECT_RATIO_SQUARE',
          ],
          description: 'Output video aspect ratio.',
        },
        output_folder: {
          type: 'string',
          description: 'Optional target folder to save generated video.',
        },
      },
      required: ['prompt', 'confirm_spend'],
    },
  },
  {
    name: 'check_job_status',
    description: 'Check generation job status for async Google Flow video/image operations.',
    inputSchema: {
      type: 'object',
      properties: {
        job_id: {
          type: 'string',
          description: 'The job ID returned from an async generation operation.',
        },
        project_id: {
          type: 'string',
          description: 'Optional Google Flow project ID.',
        },
      },
      required: ['job_id'],
    },
  },
  {
    name: 'save_media_to_local_folder',
    description: 'Save/download a generated image or video URL to a local folder (supports external drive paths like /Volumes/Xstorage/...).',
    inputSchema: {
      type: 'object',
      properties: {
        media_url_or_id: {
          type: 'string',
          description: 'Media URL or media ID from a previous generation call.',
        },
        output_folder: {
          type: 'string',
          description: 'Target local folder path.',
        },
        filename: {
          type: 'string',
          description: 'Optional custom filename for the saved file.',
        },
      },
      required: ['media_url_or_id'],
    },
  },
  {
    name: 'list_media',
    description: 'List all generated images and videos in the current session memory.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_media_details',
    description: 'Get detailed information about a specific generated media item by ID.',
    inputSchema: {
      type: 'object',
      properties: {
        media_id: {
          type: 'string',
          description: 'Media ID from a previous generation call.',
        },
      },
      required: ['media_id'],
    },
  },
  {
    name: 'create_book_project',
    description: 'Thin helper: Create local project directory hierarchy for a book on disk (characters, props, places, scenes, clips).',
    inputSchema: {
      type: 'object',
      properties: {
        book_title: {
          type: 'string',
          description: 'Title of the book.',
        },
        local_storage_root: {
          type: 'string',
          description: 'Optional root storage path (e.g. /Volumes/Xstorage/Media). Defaults to ./media.',
        },
      },
      required: ['book_title'],
    },
  },
  {
    name: 'run_storyboard_studio_from_dossier',
    description: 'Thin helper: Run Storyboard Studio with an approved dossier to generate and save character, prop, place, and scene candidates.',
    inputSchema: {
      type: 'object',
      properties: {
        dossier_text: {
          type: 'string',
          description: 'Approved dossier text containing character, world, and scene specifications.',
        },
        book_title: {
          type: 'string',
          description: 'Title of the book.',
        },
        project_id: {
          type: 'string',
          description: 'Optional Google Flow project ID.',
        },
        tool_id: {
          type: 'string',
          description: 'Optional Storyboard Studio or custom tool ID.',
        },
        output_folder: {
          type: 'string',
          description: 'Optional custom local storage root directory.',
        },
        asset_types: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional list of asset categories to generate (e.g. ["characters", "props", "places", "scenes"]).',
        },
      },
      required: ['dossier_text', 'book_title'],
    },
  },
];

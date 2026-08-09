import { Tool } from '@modelcontextprotocol/sdk/types.js';

export const TOOLS: Tool[] = [
  {
    name: 'flow_status',
    description: 'Check Google Flow connection status, active plan, remaining credits, and daily limits.',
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
    description: 'Connect or update Google account credentials for Google Flow generation.',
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
    name: 'generate_image',
    description: 'Generate a high-fidelity AI image using Google Flow (Nano Banana / NARWHAL models). Runs on your Google account.',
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
          description: 'Image model to use. Default is NARWHAL (Nano Banana 2).',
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
          description: 'Concepts or elements to exclude from the image.',
        },
        seed: {
          type: 'number',
          description: 'Optional random seed for reproducibility.',
        },
        count: {
          type: 'number',
          description: 'Number of images to generate in one batch (1-4).',
        },
        account: {
          type: 'string',
          description: 'Account key to use for generation.',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'generate_video',
    description: 'Generate an AI video from text using Google Flow (Veo 3.1 / Gemini Omni models).',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Motion prompt describing camera action, subject movement, and visual style.',
        },
        video_model_key: {
          type: 'string',
          enum: [
            'veo_3_1_t2v_lite',
            'veo_3_1_t2v',
            'veo_3_1_i2v',
            'gemini_omni',
            'VEO_3_1_T2V_12STEP_VISIBLE_WATERMARK',
            'VEO_3_1_T2V_12STEP_NO_WATERMARK',
            'VEO_3_1_T2V_8STEP_VISIBLE_WATERMARK',
            'VEO_3_1_T2V_8STEP_NO_WATERMARK',
          ],
          description: 'Video generation model. Default is veo_3_1_t2v_lite (10 credits per clip).',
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
        count: {
          type: 'number',
          description: 'Number of videos to generate in one batch (1-4).',
        },
        account: {
          type: 'string',
          description: 'Account key to use.',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'generate_video_from_image',
    description: 'Animate a static image into an AI video (Image-to-Video) using Google Veo 3.1.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Motion prompt describing how the starting image should animate.',
        },
        start_image_url: {
          type: 'string',
          description: 'URL of the starting keyframe image.',
        },
        start_image_base64: {
          type: 'string',
          description: 'Base64 encoded string of the starting keyframe image.',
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
        account: {
          type: 'string',
          description: 'Account key.',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'upscale_image',
    description: 'Upscale an image generated via Google Flow to high resolution (1K, 2K, 4K).',
    inputSchema: {
      type: 'object',
      properties: {
        media_id: {
          type: 'string',
          description: 'ID of the previously generated image media item.',
        },
        target_resolution: {
          type: 'string',
          enum: ['1K', '2K', '4K'],
          description: 'Target upscale resolution (2K open for all plans, 4K requires Ultra plan).',
        },
        account: {
          type: 'string',
          description: 'Account key.',
        },
      },
      required: ['media_id', 'target_resolution'],
    },
  },
  {
    name: 'create_character',
    description: 'Create a reusable character card with consistent visual traits across multiple scenes.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Unique name identifier for the character (e.g. lab_bot, hero_fox).',
        },
        description: {
          type: 'string',
          description: 'Detailed physical and stylistic description of the character.',
        },
        model: {
          type: 'string',
          enum: ['NARWHAL', 'NARWHAL_PRO'],
          description: 'Model for character rendering.',
        },
      },
      required: ['name', 'description'],
    },
  },
  {
    name: 'generate_with_face',
    description: 'Generate a new image featuring a saved character card to maintain face/subject consistency.',
    inputSchema: {
      type: 'object',
      properties: {
        character: {
          type: 'string',
          description: 'Name of the character created via create_character.',
        },
        prompt: {
          type: 'string',
          description: 'Scene description for the character.',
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
      },
      required: ['character', 'prompt'],
    },
  },
  {
    name: 'run_custom_tool',
    description: 'Execute a custom or shared Google Flow tool (e.g. Type Overlays, Video Resizer, Storyboard Studio, Shader Effects, Mockup, etc.) by tool ID or full URL.',
    inputSchema: {
      type: 'object',
      properties: {
        tool_id: {
          type: 'string',
          description: 'Custom tool ID or full Google Flow tool URL (e.g. https://labs.google/fx/tools/flow/project/.../tool/...)',
        },
        project_id: {
          type: 'string',
          description: 'Optional Google Flow project ID associated with the custom tool.',
        },
        prompt: {
          type: 'string',
          description: 'Prompt or instructions for the custom tool execution.',
        },
        inputs: {
          type: 'object',
          description: 'Optional input parameters key-value map for the custom tool.',
        },
      },
      required: ['tool_id'],
    },
  },
  {
    name: 'upload_dossier',
    description: 'Upload a character/worldbuilding dossier (such as ACOTAR characters, lore, and visual rules) to Google Flow.',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Title of the dossier (e.g. ACOTAR Night Court Dossier).',
        },
        content: {
          type: 'object',
          description: 'JSON content or character/setting description key-value map.',
        },
        dossier_path: {
          type: 'string',
          description: 'Path to a local dossier file (e.g. .md or .json) to read and upload.',
        },
        tool_id: {
          type: 'string',
          description: 'Optional tool ID to attach this dossier to.',
        },
      },
      required: ['title'],
    },
  },
  {
    name: 'generate_from_dossier',
    description: 'Generate high-fidelity artwork and scenes derived directly from an uploaded dossier (e.g. ACOTAR Feyre & Rhysand in Velaris).',
    inputSchema: {
      type: 'object',
      properties: {
        dossier_id: {
          type: 'string',
          description: 'Optional ID of the uploaded dossier.',
        },
        character: {
          type: 'string',
          description: 'Character name from the dossier (e.g. Feyre Archeron, Rhysand).',
        },
        scene: {
          type: 'string',
          description: 'Scene location or event (e.g. Starfall in Velaris, House of Wind terrace).',
        },
        prompt: {
          type: 'string',
          description: 'Specific artistic prompt details.',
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
      },
    },
  },
  {
    name: 'generate_storyboard',
    description: 'Create a multi-frame visual sequence using Google Flow Storyboard Studio tool.',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Title of the storyboard sequence.',
        },
        scenes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              shot_number: { type: 'number' },
              prompt: { type: 'string' },
              camera_movement: { type: 'string' },
              aspect: { type: 'string' },
            },
            required: ['shot_number', 'prompt'],
          },
          description: 'List of shot scenes in chronological order.',
        },
      },
      required: ['scenes'],
    },
  },
  {
    name: 'save_media_to_local_folder',
    description: 'Save/download a generated image or video URL to a local folder on your computer.',
    inputSchema: {
      type: 'object',
      properties: {
        media_url_or_id: {
          type: 'string',
          description: 'Media URL or media ID from a previous generation call.',
        },
        output_folder: {
          type: 'string',
          description: 'Target local folder path (defaults to ./media).',
        },
        filename: {
          type: 'string',
          description: 'Optional custom filename for the saved media file.',
        },
      },
      required: ['media_url_or_id'],
    },
  },
  {
    name: 'update_custom_tool',
    description: 'Edit or update the code, prompt instructions, or parameters of a custom Google Flow tool directly inside Google Flow.',
    inputSchema: {
      type: 'object',
      properties: {
        tool_id: {
          type: 'string',
          description: 'ID or full URL of the custom tool in Google Flow to update.',
        },
        project_id: {
          type: 'string',
          description: 'Optional project ID.',
        },
        name: {
          type: 'string',
          description: 'Updated name for the tool.',
        },
        description: {
          type: 'string',
          description: 'Updated description for the tool.',
        },
        code_or_prompt: {
          type: 'string',
          description: 'Updated code, logic script, or system prompt instructions for the custom tool within Google Flow.',
        },
        inputs_schema: {
          type: 'object',
          description: 'Updated input parameters schema for the tool.',
        },
      },
      required: ['tool_id'],
    },
  },
  {
    name: 'audit_custom_tool',
    description: 'Audit the capabilities, parameters, models, and code logic of a Google Flow custom tool.',
    inputSchema: {
      type: 'object',
      properties: {
        tool_id: {
          type: 'string',
          description: 'Tool ID or URL to audit.',
        },
      },
      required: ['tool_id'],
    },
  },
  {
    name: 'generate_trailer_script',
    description: 'Generate a viral 30-45 second social media (TikTok/Reels) cinematic book trailer script and storyboard keyframes for human review and approval.',
    inputSchema: {
      type: 'object',
      properties: {
        dossier_title: {
          type: 'string',
          description: 'Title of the uploaded dossier.',
        },
        book_title: {
          type: 'string',
          description: 'Title of the book (e.g. A Court of Wings and Ruin).',
        },
        target_platform: {
          type: 'string',
          enum: ['tiktok', 'reels', 'youtube_shorts', 'cinematic'],
          description: 'Target platform optimization.',
        },
        target_duration_seconds: {
          type: 'number',
          description: 'Total target duration (30 to 45 seconds).',
        },
      },
      required: ['book_title'],
    },
  },
  {
    name: 'render_approved_trailer_videos',
    description: 'Render the final Veo 3.1 video clips from approved storyboard keyframes and download them to your local media folder.',
    inputSchema: {
      type: 'object',
      properties: {
        approved_shots: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              shot_number: { type: 'number' },
              frame_media_id_or_url: { type: 'string' },
              prompt: { type: 'string' },
              duration_seconds: { type: 'number' },
            },
            required: ['shot_number', 'frame_media_id_or_url', 'prompt'],
          },
          description: 'List of approved shots from human review.',
        },
        output_folder: {
          type: 'string',
          description: 'Target folder to save generated video clips.',
        },
      },
      required: ['approved_shots'],
    },
  },
  {
    name: 'list_media',
    description: 'List all generated images and videos in the current session.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'batch_generate_images',
    description: 'Generate multiple images in a single batch call using Google Flow Nano Banana Pro. More efficient than calling generate_image multiple times.',
    inputSchema: {
      type: 'object',
      properties: {
        prompts: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of prompts to generate images for (up to 4).',
        },
        model: {
          type: 'string',
          enum: ['NARWHAL', 'NARWHAL_PRO', 'GEMMA_2', 'DEFAULT'],
          description: 'Image model to use for all prompts.',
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
          description: 'Aspect ratio for all generated images.',
        },
        account: {
          type: 'string',
          description: 'Account key to use.',
        },
      },
      required: ['prompts'],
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
    name: 'list_tools',
    description: 'List all custom tools available in a Google Flow project.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Optional project ID. Defaults to your main project.',
        },
      },
    },
  },
  {
    name: 'get_media_details',
    description: 'Get detailed information about a specific generated media item.',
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
];

import type { GoogleFlowClient } from '../google/client.js';
import type {
  CharacterOptions,
  CharacterWithFaceOptions,
  DossierOptions,
  GenerateFromDossierOptions,
  ImageGenerateOptions,
  SaveMediaOptions,
  StoryboardOptions,
  TrailerPipelineOptions,
  UpdateToolOptions,
  UpscaleOptions,
  VideoGenerateOptions,
} from '../google/types.js';

export async function handleToolCall(
  name: string,
  args: any,
  client: GoogleFlowClient
): Promise<{ content: Array<{ type: 'text'; text: string }> }> {
  switch (name) {
    case 'flow_status': {
      const status = await client.getStatus();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                connected: status.connected,
                account: status.accountName || 'Google Account',
                plan: status.plan,
                creditsRemaining: status.creditsRemaining,
                dailyLimit: status.dailyLimit,
                availableFeatures: status.features,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'connect_google_account': {
      const auth = client.getAuthManager();
      if (args.cookies || args.bearerToken) {
        auth.save({
          cookies: args.cookies,
          bearerToken: args.bearerToken,
        });
        return {
          content: [
            {
              type: 'text',
              text: 'Google account credentials updated successfully. You can now generate images and videos on your account.',
            },
          ],
        };
      }
      return {
        content: [
          {
            type: 'text',
            text: 'Please provide either GOOGLE_COOKIES or GOOGLE_BEARER_TOKEN to authenticate your Google Account.',
          },
        ],
      };
    }

    case 'generate_image': {
      const media = await client.generateImage(args as ImageGenerateOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                media_id: media.id,
                type: media.type,
                url: media.url,
                prompt: media.prompt,
                aspectRatio: media.aspectRatio,
                resolution: media.resolution,
                createdAt: media.createdAt,
                note: 'Image generated using Google Flow Nano Banana model.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'generate_video': {
      const media = await client.generateVideo(args as VideoGenerateOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                media_id: media.id,
                type: media.type,
                url: media.url,
                prompt: media.prompt,
                aspectRatio: media.aspectRatio,
                resolution: media.resolution,
                createdAt: media.createdAt,
                note: 'Video generated using Google Flow Veo 3.1 model.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'generate_video_from_image': {
      const media = await client.generateVideo({
        prompt: args.prompt,
        video_model_key: args.video_model_key || 'veo_3_1_i2v',
        aspect: args.aspect,
        start_image_base64: args.start_image_base64,
        start_image_url: args.start_image_url,
        account: args.account,
      });
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                media_id: media.id,
                type: media.type,
                url: media.url,
                prompt: media.prompt,
                aspectRatio: media.aspectRatio,
                createdAt: media.createdAt,
                note: 'Image-to-video animation completed using Veo 3.1.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'upscale_image': {
      const media = await client.upscaleImage(args as UpscaleOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                media_id: media.id,
                type: media.type,
                url: media.url,
                target_resolution: media.resolution,
                createdAt: media.createdAt,
                note: `Image upscaled to ${media.resolution} via Google Flow processing.`,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'create_character': {
      const result = await client.createCharacter(args as CharacterOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                character_id: result.id,
                name: result.name,
                description: result.description,
                note: 'Character card created. Pass character name to generate_with_face for consistent renders.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'generate_with_face': {
      const media = await client.generateWithFace(args as CharacterWithFaceOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                media_id: media.id,
                type: media.type,
                url: media.url,
                prompt: media.prompt,
                character: args.character,
                aspectRatio: media.aspectRatio,
                createdAt: media.createdAt,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'run_custom_tool': {
      const media = await client.runCustomTool(args);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                media_id: media.id,
                tool_id: args.tool_id,
                project_id: args.project_id,
                url: media.url,
                prompt: media.prompt,
                createdAt: media.createdAt,
                note: 'Custom Google Flow tool executed successfully.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'upload_dossier': {
      const result = await client.uploadDossier(args as DossierOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                dossier_id: result.dossier_id,
                title: result.title,
                note: 'Dossier uploaded and attached to Google Flow tool environment.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'generate_from_dossier': {
      const media = await client.generateFromDossier(args as GenerateFromDossierOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                media_id: media.id,
                type: media.type,
                url: media.url,
                prompt: media.prompt,
                aspectRatio: media.aspectRatio,
                createdAt: media.createdAt,
                note: 'Generated artwork based on dossier parameters.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'generate_storyboard': {
      const result = await client.generateStoryboard(args as StoryboardOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                title: result.title,
                frameCount: result.frames.length,
                frames: result.frames,
                note: 'Storyboard sequence generated via Storyboard Studio.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'save_media_to_local_folder': {
      const result = await client.saveMediaToFolder(args as SaveMediaOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                saved_path: result.saved_path,
                bytes: result.bytes,
                note: `Media saved successfully to local folder.`,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'update_custom_tool': {
      const result = await client.updateCustomTool(args as UpdateToolOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                tool_id: result.tool_id,
                updated_at: result.updated_at,
                note: 'Custom Google Flow tool code and prompt updated inside Google Flow.',
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'audit_custom_tool': {
      const audit = await client.auditCustomTool(args.tool_id);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(audit, null, 2),
          },
        ],
      };
    }

    case 'generate_trailer_script': {
      const script = await client.generateTrailerScript(args as TrailerPipelineOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(script, null, 2),
          },
        ],
      };
    }

    case 'render_approved_trailer_videos': {
      const result = await client.renderApprovedTrailerVideos(args as any);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }

    case 'list_media': {
      const items = client.listMedia();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ count: items.length, media: items }, null, 2),
          },
        ],
      };
    }

    case 'batch_generate_images': {
      const prompts: string[] = args.prompts || [];
      if (prompts.length === 0) {
        throw new Error('batch_generate_images requires at least one prompt in the prompts array.');
      }
      const results = [];
      for (const prompt of prompts) {
        const media = await client.generateImage({
          prompt,
          model: args.model,
          aspect: args.aspect,
          account: args.account,
        });
        results.push({
          media_id: media.id,
          url: media.url,
          prompt: media.prompt,
        });
      }
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                count: results.length,
                results,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'list_projects': {
      const projects = await client.listProjects();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ count: projects.length, projects }, null, 2),
          },
        ],
      };
    }

    case 'list_tools': {
      const tools = await client.listTools(args.project_id);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ count: tools.length, tools }, null, 2),
          },
        ],
      };
    }

    case 'get_media_details': {
      const media = client.getMediaDetails(args.media_id);
      if (!media) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  status: 'not_found',
                  media_id: args.media_id,
                  note: 'Media ID not found in current session cache. It may have been generated in a previous session.',
                },
                null,
                2
              ),
            },
          ],
        };
      }
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(media, null, 2),
          },
        ],
      };
    }

    default:
      throw new Error(`Unknown tool name: ${name}`);
  }
}

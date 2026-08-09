import type { GoogleFlowClient } from '../google/client.js';
import type {
  BatchGenerateImagesOptions,
  CreateBookProjectOptions,
  CreateProjectOptions,
  CustomToolOptions,
  ImageGenerateOptions,
  JobStatusOptions,
  SaveMediaOptions,
  StoryboardDossierOptions,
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
              text: 'Google account credentials updated successfully. Saved with strict file permissions (0600).',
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

    case 'create_project': {
      const project = await client.createProject(args as CreateProjectOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                project_id: project.project_id,
                name: project.name,
                created_at: project.created_at,
              },
              null,
              2
            ),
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

    case 'run_custom_tool': {
      const media = await client.runCustomTool(args as CustomToolOptions);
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
              },
              null,
              2
            ),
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
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'generate_images_batch': {
      const results = await client.generateImagesBatch(args as BatchGenerateImagesOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                count: results.length,
                results: results.map((m) => ({
                  media_id: m.id,
                  url: m.url,
                  prompt: m.prompt,
                })),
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
                createdAt: media.createdAt,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'generate_video_from_image': {
      const media = await client.generateVideoFromImage(args as VideoGenerateOptions);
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
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'check_job_status': {
      const res = await client.checkJobStatus(args as JobStatusOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(res, null, 2),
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
              },
              null,
              2
            ),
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

    case 'create_book_project': {
      const bookProject = await client.createBookProject(args as CreateBookProjectOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                ...bookProject,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    case 'run_storyboard_studio_from_dossier': {
      const result = await client.runStoryboardStudioFromDossier(args as StoryboardDossierOptions);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'success',
                ...result,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    default:
      throw new Error(`Unknown tool name: ${name}`);
  }
}

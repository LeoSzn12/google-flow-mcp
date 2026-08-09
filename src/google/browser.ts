import puppeteer, { Browser, Page } from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { FlowAuthManager } from './auth.js';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export interface BrowserRenderResult {
  success: boolean;
  mediaUrl?: string;
  localPath?: string;
  error?: string;
}

/**
 * Browser automation for Google Flow web UI.
 * This is the most reliable way to generate real media since the
 * direct API endpoints may not be publicly accessible.
 */
export class FlowBrowserAutomation {
  private authManager: FlowAuthManager;

  constructor(authManager: FlowAuthManager) {
    this.authManager = authManager;
  }

  private async launchBrowser(): Promise<Browser> {
    return puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1440,900', '--disable-dev-shm-usage'],
    });
  }

  private async setupPage(browser: Browser): Promise<Page> {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    const cookies = this.authManager.getState().cookies;
    if (cookies) {
      const cookiePairs = cookies.split(';').map((c: string) => c.trim()).filter(Boolean);
      const puppeteerCookies = cookiePairs.map((pair: string) => {
        const [name, ...valParts] = pair.split('=');
        return {
          name: name.trim(),
          value: valParts.join('=').trim(),
          url: 'https://labs.google',
        };
      });
      await page.setCookie(...puppeteerCookies);
    }

    return page;
  }

  /**
   * Generate an image by automating the Google Flow web UI.
   * Navigates to the Flow tool, types the prompt, clicks generate,
   * intercepts the media API response to get the real media URL,
   * and downloads the actual generated image.
   */
  public async generateImage(prompt: string, outputDir?: string, projectId?: string): Promise<BrowserRenderResult> {
    const browser = await this.launchBrowser();
    try {
      const page = await this.setupPage(browser);

      // Intercept network responses to capture media URLs (only after prompt submission)
      const mediaUrls: string[] = [];
      let isGenerating = false;

      page.on('response', async (response) => {
        if (!isGenerating) return;
        const url = response.url();
        const contentType = response.headers()['content-type'] || '';
        
        // Exclude website static banners, icons, showcase assets
        if (
          url.includes('gstatic.com/aitestkitchen/website/flow/') ||
          url.includes('banners/') ||
          url.includes('showcase/') ||
          url.includes('avatar') ||
          url.includes('logo') ||
          url.includes('icon')
        ) {
          return;
        }

        if (contentType.includes('image/') || url.includes('media') || url.includes('generated') || url.includes('output') || url.includes('getMediaUrlRedirect')) {
          try {
            const body = await response.text();
            // Look for media URLs in JSON responses
            const urlMatches = body.match(/https:\/\/[^"\\\s]+\.(?:jpg|jpeg|png|webp|mp4|gif)/g);
            if (urlMatches) {
              for (const m of urlMatches) {
                if (!mediaUrls.includes(m) && !m.includes('gstatic.com/aitestkitchen/website/flow/')) {
                  mediaUrls.push(m);
                  console.log(`[browser] Captured media URL: ${m.substring(0, 100)}...`);
                }
              }
            }
          } catch (err) {}
        }
      });

      // Navigate to Google Flow project canvas or home
      console.log('[browser] Navigating to Google Flow UI...');
      const targetUrl = projectId
        ? `https://labs.google/fx/tools/flow/project/${projectId}`
        : 'https://labs.google/fx/tools/flow';

      await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 45000 }).catch(async () => {
        console.log('[browser] Direct project URL failed, falling back to main flow page...');
        await page.goto('https://labs.google/fx/tools/flow', { waitUntil: 'networkidle2' });
      });

      await new Promise((r) => setTimeout(r, 4000));
      console.log('[browser] Page title:', await page.title());
      console.log('[browser] Current URL:', page.url());

      // If we are on the homepage dashboard, click "+ New project" to enter canvas
      if (page.url() === 'https://labs.google/fx/tools/flow' || page.url() === 'https://labs.google/fx/tools/flow/') {
        console.log('[browser] On homepage dashboard, clicking + New project...');
        await page.evaluate(() => {
          const doc = (globalThis as any).document;
          const elements = Array.from(doc.querySelectorAll('div, button, span'));
          const target = elements.find((el: any) => el.textContent && el.textContent.trim().includes('New project'));
          if (target) (target as any).click();
        });
        await new Promise((r) => setTimeout(r, 4000));
        console.log('[browser] Canvas URL after click:', page.url());
      }

      // Capture pre-existing img sources to exclude them
      const initialImgSrcs: string[] = await page.evaluate(() => {
        const doc = (globalThis as any).document;
        return Array.from(doc.querySelectorAll('img')).map((img: any) => img.src || '').filter(Boolean);
      });

      // Find prompt input - try multiple strategies
      const selectors = [
        'textarea',
        'input[type="text"]',
        'input[type="search"]',
        '[contenteditable="true"]',
        '[role="textbox"]',
        '.ql-editor',
        '[data-testid*="prompt"]',
        '[data-testid*="input"]',
        '[placeholder*="prompt" i]',
        '[placeholder*="describe" i]',
        '[placeholder*="generate" i]',
        '[placeholder*="type" i]',
      ];

      let promptEl: any = null;
      for (const sel of selectors) {
        try {
          promptEl = await page.$(sel);
          if (promptEl) {
            console.log(`[browser] Found prompt input with selector: ${sel}`);
            break;
          }
        } catch (err) {}
      }

      if (!promptEl) {
        // Try to find any visible input/textarea via JS
        const allInputs = await page.$$('textarea, input[type="text"], [contenteditable="true"], [role="textbox"]');
        for (const el of allInputs) {
          const box = await el.boundingBox();
          if (box && box.width > 100 && box.height > 20) {
            promptEl = el;
            console.log('[browser] Found prompt input via bounding box check');
            break;
          }
        }
      }

      if (!promptEl) {
        return { success: false, error: 'Could not find prompt input on Google Flow page' };
      }

      // Mark generation phase start
      isGenerating = true;

      // Type the prompt
      try {
        await promptEl.click();
        await page.keyboard.type(prompt, { delay: 10 });
        console.log('[browser] Typed prompt');
      } catch (err) {
        try {
          await page.evaluate((el: any) => {
            el.value = '';
            el.focus();
          }, promptEl);
          await page.keyboard.type(prompt, { delay: 10 });
          console.log('[browser] Typed prompt via keyboard');
        } catch (err2) {
          return { success: false, error: `Could not type prompt: ${err2}` };
        }
      }

      // Find and click generate button
      const buttons = await page.$$('button');
      let clicked = false;
      for (const btn of buttons) {
        const text = await page.evaluate((el: any) => el.innerText || el.ariaLabel || '', btn);
        if (text.toLowerCase().includes('generate') || text.toLowerCase().includes('create') || text.toLowerCase().includes('run')) {
          console.log(`[browser] Clicking button: "${text}"`);
          await btn.click();
          clicked = true;
          break;
        }
      }

      if (!clicked) {
        // Try pressing Enter
        await page.keyboard.press('Enter');
        console.log('[browser] Pressed Enter to submit');
      }

      // Wait for generation
      console.log('[browser] Waiting 25s for image generation...');
      await new Promise((r) => setTimeout(r, 25000));

      // Try to extract newly added generated image URL from the DOM
      let generatedUrl = '';
      try {
        generatedUrl = await page.evaluate((existing: string[]) => {
          const doc = (globalThis as any).document;
          const imgs = doc.querySelectorAll('img');
          for (const img of Array.from(imgs) as any[]) {
            const src = img.src || '';
            if (
              src &&
              src.length > 50 &&
              !existing.includes(src) &&
              !src.includes('avatar') &&
              !src.includes('icon') &&
              !src.includes('logo') &&
              !src.includes('gstatic.com/aitestkitchen/website/flow/') &&
              !src.includes('data:image/svg')
            ) {
              return src;
            }
          }
          return '';
        }, initialImgSrcs);
        if (generatedUrl) {
          console.log(`[browser] Found newly generated image in DOM: ${generatedUrl.substring(0, 100)}...`);
          mediaUrls.unshift(generatedUrl);
        }
      } catch (err) {}

      // If we found a real media URL, try to download it
      const targetDir = outputDir || path.join(process.cwd(), 'media');
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      let localPath = '';
      let finalUrl = '';

      if (mediaUrls.length > 0) {
        finalUrl = mediaUrls[0];
        try {
          // For redirect URLs (like media.getMediaUrlRedirect), follow the redirect
          // Include auth cookies since the media endpoint requires authentication
          const authHeaders: Record<string, string> = {};
          const cookies = this.authManager.getState().cookies;
          if (cookies) {
            authHeaders['Cookie'] = cookies;
          }
          const token = await this.authManager.getAccessToken();
          if (token) {
            authHeaders['Authorization'] = `Bearer ${token}`;
          }
          const res = await fetch(finalUrl, { redirect: 'follow', headers: authHeaders });
          if (res.ok) {
            const buffer = Buffer.from(await res.arrayBuffer());
            if (buffer.length > 1000) {
              // Determine extension from content-type or URL
              const contentType = res.headers.get('content-type') || '';
              let ext = 'png';
              if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = 'jpg';
              else if (contentType.includes('webp')) ext = 'webp';
              else if (contentType.includes('mp4')) ext = 'mp4';
              else if (contentType.includes('gif')) ext = 'gif';
              else if (finalUrl.includes('.mp4')) ext = 'mp4';
              else if (finalUrl.includes('.jpg') || finalUrl.includes('.jpeg')) ext = 'jpg';
              else if (finalUrl.includes('.webp')) ext = 'webp';
              else if (finalUrl.includes('.gif')) ext = 'gif';

              const filename = `flow_media_${Date.now()}.${ext}`;
              localPath = path.join(targetDir, filename);
              fs.writeFileSync(localPath, buffer);
              console.log(`[browser] Downloaded generated media (${buffer.length} bytes, ${ext}) to ${localPath}`);
            }
          }
        } catch (err) {
          console.error('[browser] Failed to download media:', err);
        }
      }

      if (!localPath || !fs.existsSync(localPath) || fs.statSync(localPath).size < 1000) {
        return {
          success: false,
          error: 'Browser automation finished, but could not capture or download generated media asset.',
        };
      }

      return {
        success: true,
        localPath,
        mediaUrl: finalUrl || `file://${localPath}`,
      };
    } catch (err: any) {
      return { success: false, error: err.message };
    } finally {
      await browser.close();
    }
  }

  /**
   * Generate a video by automating the Google Flow web UI.
   */
  public async generateVideo(prompt: string, outputDir?: string): Promise<BrowserRenderResult> {
    const browser = await this.launchBrowser();
    try {
      const page = await this.setupPage(browser);

      console.log('[browser] Navigating to Google Flow for video generation...');
      await page.goto('https://labs.google/fx/tools/flow', { waitUntil: 'networkidle2', timeout: 30000 });

      // Find prompt input
      const selectors = ['textarea', 'input[type="text"]', '[contenteditable="true"]'];
      let promptEl: any = null;
      for (const sel of selectors) {
        promptEl = await page.$(sel);
        if (promptEl) break;
      }

      if (!promptEl) {
        return { success: false, error: 'Could not find prompt input on Google Flow page' };
      }

      // Type the prompt
      await page.evaluate((el: any) => (el.value = ''), promptEl);
      await promptEl.type(prompt);

      // Find and click generate button
      const buttons = await page.$$('button');
      let clicked = false;
      for (const btn of buttons) {
        const text = await page.evaluate((el: any) => el.innerText || el.ariaLabel || '', btn);
        if (text.toLowerCase().includes('generate') || text.toLowerCase().includes('create')) {
          await btn.click();
          clicked = true;
          break;
        }
      }

      if (!clicked) {
        return { success: false, error: 'Could not find generate button on Google Flow page' };
      }

      // Intercept video URLs
      const mediaUrls: string[] = [];
      page.on('response', async (response) => {
        const url = response.url();
        const contentType = response.headers()['content-type'] || '';
        if (contentType.includes('video/') || url.includes('.mp4')) {
          if (!mediaUrls.includes(url)) mediaUrls.push(url);
        }
      });

      // Wait for video generation
      console.log('[browser] Waiting up to 35s for video generation response...');
      await new Promise((r) => setTimeout(r, 35000));

      if (mediaUrls.length === 0) {
        return { success: false, error: 'Could not capture generated video file from browser session.' };
      }

      const targetDir = outputDir || path.join(process.cwd(), 'media');
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const videoUrl = mediaUrls[0];
      const filename = `flow_video_${Date.now()}.mp4`;
      const localPath = path.join(targetDir, filename);

      try {
        const res = await fetch(videoUrl);
        if (res.ok) {
          const buffer = Buffer.from(await res.arrayBuffer());
          fs.writeFileSync(localPath, buffer);
          return {
            success: true,
            localPath,
            mediaUrl: videoUrl,
          };
        }
      } catch (err) {}

      return {
        success: false,
        error: 'Failed to download captured video file.',
      };
    } catch (err: any) {
      return { success: false, error: err.message };
    } finally {
      await browser.close();
    }
  }
}

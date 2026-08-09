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

      page.on('console', (msg) => {
        console.log(`[browser-console] ${msg.text()}`);
      });

      // Setup network response listener to capture generated artwork URLs from Google Flow RPC responses
      const capturedArtworkUrls: string[] = [];
      const isArtworkUrl = (url: string): boolean => {
        if (!url || url.length < 30) return false;
        if (url.includes('google-analytics') || url.includes('gtm') || url.includes('feedback-pa') || url.includes('apis.google.com')) return false;
        if (url.includes('googleusercontent.com/a/')) return false;
        if (url.includes('=s96-c') || url.includes('=s32-c') || url.includes('=s64-c')) return false;
        if (url.includes('avatar') || url.includes('logo') || url.includes('icon') || url.includes('zero_states')) return false;

        if (
          url.includes('media.getMediaUrlRedirect') ||
          url.includes('ai-sandbox-internal/flow/') ||
          url.includes('getMediaUrlRedirect') ||
          url.includes('flowMedia') ||
          url.includes('googleusercontent.com/gg/')
        ) {
          return true;
        }
        return false;
      };

      page.on('response', async (res) => {
        const url = res.url();
        if (url.includes('flowCreationAgent') || url.includes('flowAppletAgent') || url.includes('getMediaUrl') || url.includes('trpc')) {
          try {
            const text = await res.text();
            const matches = text.match(/https:\/\/[^\s"'\\]+/g);
            if (matches) {
              for (const m of matches) {
                if (isArtworkUrl(m) && !capturedArtworkUrls.includes(m)) {
                  capturedArtworkUrls.push(m);
                  console.log(`[browser] Intercepted artwork URL from RPC payload: ${m.substring(0, 90)}...`);
                }
              }
            }
          } catch (err) {}
        } else if (isArtworkUrl(url)) {
          if (!capturedArtworkUrls.includes(url)) {
            capturedArtworkUrls.push(url);
            console.log(`[browser] Intercepted artwork media request: ${url.substring(0, 90)}...`);
          }
        }
      });

      // Navigate to Google Flow UI dashboard and open a fresh project canvas
      console.log('[browser] Navigating to Google Flow UI...');
      await page.goto('https://labs.google/fx/tools/flow', { waitUntil: 'domcontentloaded', timeout: 45000 });
      await new Promise((r) => setTimeout(r, 4000));
      console.log('[browser] Page title:', await page.title());
      console.log('[browser] Current URL:', page.url());

      console.log('[browser] On homepage dashboard, clicking + New project...');
      const clickedNew = await page.evaluate(() => {
        const doc = (globalThis as any).document;
        const buttons = Array.from(doc.querySelectorAll('button, div[role="button"], span')) as any[];
        const target = buttons.find((el) => (el.innerText || el.textContent || '').includes('New project'));
        if (target) {
          target.click();
          return true;
        }
        return false;
      });

      if (clickedNew) {
        await new Promise((r) => setTimeout(r, 5000));
        console.log('[browser] Canvas URL after New Project click:', page.url());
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

      // Focus prompt input and type prompt
      try {
        await page.evaluate((el: any) => el.focus(), promptEl);
        await page.keyboard.type(prompt, { delay: 10 });
        await new Promise((r) => setTimeout(r, 1500));
        console.log('[browser] Typed prompt into Google Flow composer');
      } catch (err) {
        return { success: false, error: `Could not type prompt: ${err}` };
      }

      // Find and click the Google Flow Submit button ("arrow_forward Create", "Create", "Generate")
      const attemptedSelectors: string[] = [
        'button-with-arrow_forward-or-create',
        'button[type="submit"]',
        'button[aria-label*="Generate" i]',
        'button[aria-label*="Create" i]',
        'button[aria-label*="Submit" i]',
      ];

      const candidateButtonsInfo: Array<{ ariaLabel: string; text: string; disabled: boolean; visible: boolean }> = [];
      let clickSuccess = false;
      let usedSelector = '';

      try {
        const clickResult = await page.evaluate(() => {
          const doc = (globalThis as any).document;
          const buttons = Array.from(doc.querySelectorAll('button')) as any[];
          const btn = buttons.find((b) => (b.innerText || b.textContent || '').includes('arrow_forward'));
          if (btn) {
            btn.removeAttribute('aria-disabled');
            btn.disabled = false;
            btn.click();
            return { clicked: true, text: (btn.innerText || btn.textContent || '').trim().replace(/\s+/g, ' ') };
          }
          return { clicked: false };
        });

        if (clickResult.clicked) {
          clickSuccess = true;
          capturedArtworkUrls.length = 0; // Clear pre-existing initial project thumbnail URLs
          usedSelector = `google-flow-submit-button (${clickResult.text})`;
          console.log(`[browser] Clicked Google Flow Generate button (${usedSelector})`);

          try {
            const currentImgs: string[] = await page.evaluate(() => {
              const doc = (globalThis as any).document;
              return Array.from(doc.querySelectorAll('img')).map((img: any) => img.src || '').filter(Boolean);
            });
            for (const src of currentImgs) {
              if (!initialImgSrcs.includes(src)) initialImgSrcs.push(src);
            }
          } catch (err) {}
        } else {
          console.error('[browser] Submit button matching failed: No button containing arrow_forward found.');
        }
      } catch (err) {
        console.error('[browser] Click error:', err);
      }

      if (!clickSuccess) {
        const diagnostics = {
          attemptedSelectors,
          candidateButtonsFound: candidateButtonsInfo,
          submittedSelector: 'none',
          generationStarted: false,
        };
        console.error('[browser] Generation failed diagnostic report:', JSON.stringify(diagnostics, null, 2));
        return {
          success: false,
          error: `Browser automation failed to find or click Google Flow submit button. Diagnostics: ${JSON.stringify(diagnostics)}`,
        };
      }

      // Intelligent completion wait & artwork media URL extraction
      console.log('[browser] Waiting for Google Flow generation completion and artwork URL extraction...');
      let finalMediaUrl = '';
      const pollStartTime = Date.now();
      const maxPollMs = 40000;

      while (Date.now() - pollStartTime < maxPollMs) {
        if (capturedArtworkUrls.length > 0) {
          finalMediaUrl = capturedArtworkUrls[capturedArtworkUrls.length - 1];
          console.log(`[browser] Found generated artwork URL: ${finalMediaUrl}`);
          break;
        }

        // Poll DOM for newly rendered image elements
        try {
          const domUrl = await page.evaluate((existing: string[]) => {
            const doc = (globalThis as any).document;
            const imgs = Array.from(doc.querySelectorAll('img')) as any[];
            for (const img of imgs) {
              const src = img.src || '';
              if (
                src &&
                src.length > 50 &&
                !existing.includes(src) &&
                !src.includes('googleusercontent.com/a/') &&
                !src.includes('=s96-c') &&
                !src.includes('avatar') &&
                !src.includes('logo') &&
                !src.includes('icon') &&
                !src.includes('gstatic.com/aitestkitchen/website/flow/')
              ) {
                return src;
              }
            }
            return '';
          }, initialImgSrcs);

          if (domUrl) {
            finalMediaUrl = domUrl;
            capturedArtworkUrls.push(domUrl);
            console.log(`[browser] Found generated artwork DOM image URL: ${finalMediaUrl}`);
            break;
          }
        } catch (err) {}

        await new Promise((r) => setTimeout(r, 2000));
      }

      console.log(`[browser] Total captured artwork URLs count: ${capturedArtworkUrls.length}`);
      if (capturedArtworkUrls.length === 0) {
        // Inspect DOM images
        const domImgs = await page.evaluate(() => {
          const doc = (globalThis as any).document;
          return Array.from(doc.querySelectorAll('img')).map((i: any) => ({ src: i.src, w: i.width, h: i.height }));
        });
        console.log('[browser] DOM images at poll timeout:', JSON.stringify(domImgs, null, 2));
      }

      // Download original generated image binary
      const targetDir = outputDir || path.join(process.cwd(), 'media');
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      let localPath = '';

      if (finalMediaUrl) {
        try {
          const authHeaders: Record<string, string> = {};
          const cookies = this.authManager.getState().cookies;
          if (cookies) {
            authHeaders['Cookie'] = cookies;
          }
          const token = await this.authManager.getAccessToken();
          if (token) {
            authHeaders['Authorization'] = `Bearer ${token}`;
          }
          const res = await fetch(finalMediaUrl, { redirect: 'follow', headers: authHeaders });
          if (res.ok) {
            const buffer = Buffer.from(await res.arrayBuffer());
            if (buffer.length > 1000) {
              const contentType = res.headers.get('content-type') || '';
              let ext = 'png';
              if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = 'jpg';
              else if (contentType.includes('webp')) ext = 'webp';
              else if (finalMediaUrl.includes('.jpg') || finalMediaUrl.includes('.jpeg')) ext = 'jpg';
              else if (finalMediaUrl.includes('.webp')) ext = 'webp';

              const filename = `flow_media_${Date.now()}.${ext}`;
              localPath = path.join(targetDir, filename);
              fs.writeFileSync(localPath, buffer);
              console.log(`[browser] Downloaded original generated media (${buffer.length} bytes, ${ext}) to ${localPath}`);
            }
          }
        } catch (err) {
          console.error('[browser] Failed to download generated media:', err);
        }
      }

      if (!localPath || !fs.existsSync(localPath) || fs.statSync(localPath).size < 1000) {
        const diagnostics = {
          attemptedSelectors,
          submittedSelector: usedSelector,
          generationStarted: true,
          capturedArtworkUrlsCount: capturedArtworkUrls.length,
        };

        return {
          success: false,
          error: `Google Flow generation submitted via browser automation, but could not capture or download the original generated image asset. Diagnostics: ${JSON.stringify(diagnostics)}`,
        };
      }

      return {
        success: true,
        localPath,
        mediaUrl: finalMediaUrl || `file://${localPath}`,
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

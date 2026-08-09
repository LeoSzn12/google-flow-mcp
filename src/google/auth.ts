import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const CONFIG_DIR = path.join(os.homedir(), '.config', 'mcp-flow-google');
const AUTH_FILE = path.join(CONFIG_DIR, 'auth.json');

export interface AuthState {
  cookies?: string;
  bearerToken?: string;
  accountEmail?: string;
  updatedAt?: string;
}

interface SessionResponse {
  access_token?: string;
  email?: string;
  expires_in?: number;
  [key: string]: any;
}

export class FlowAuthManager {
  private state: AuthState = {};
  private cachedAccessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor() {
    this.load();
  }

  private ensureConfigDir() {
    if (!fs.existsSync(CONFIG_DIR)) {
      fs.mkdirSync(CONFIG_DIR, { recursive: true });
    }
  }

  public load(): AuthState {
    // 1. Check environment variables
    if (process.env.GOOGLE_COOKIES) {
      this.state.cookies = process.env.GOOGLE_COOKIES;
    }
    if (process.env.GOOGLE_BEARER_TOKEN) {
      this.state.bearerToken = process.env.GOOGLE_BEARER_TOKEN;
    }

    // 2. Check local auth file if present
    if (fs.existsSync(AUTH_FILE)) {
      try {
        const fileData = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf-8'));
        this.state = { ...fileData, ...this.state };
      } catch (err) {
        // ignore parse error
      }
    }

    return this.state;
  }

  public save(newState: Partial<AuthState>): void {
    this.ensureConfigDir();
    this.state = { ...this.state, ...newState, updatedAt: new Date().toISOString() };
    // Save auth credentials with strict permissions (0600: owner read/write only)
    // Note: Future versions can migrate to macOS Keychain integration (e.g. keytar/security CLI).
    fs.writeFileSync(AUTH_FILE, JSON.stringify(this.state, null, 2), { mode: 0o600 });
    try {
      fs.chmodSync(AUTH_FILE, 0o600);
    } catch (e) {}
    // Invalidate cached token on credential change
    this.cachedAccessToken = null;
    this.tokenExpiry = 0;
  }

  public isAuthenticated(): boolean {
    return Boolean(this.state.cookies || this.state.bearerToken);
  }

  /**
   * Get a fresh OAuth access token by exchanging the session cookies
   * with the labs.google session endpoint. This is the key to the real API.
   */
  public async getAccessToken(): Promise<string | null> {
    // Return cached token if still valid
    if (this.cachedAccessToken && Date.now() < this.tokenExpiry) {
      return this.cachedAccessToken;
    }

    // If explicit bearer token provided, use it directly
    if (this.state.bearerToken && !this.state.cookies) {
      this.cachedAccessToken = this.state.bearerToken;
      this.tokenExpiry = Date.now() + 55 * 60 * 1000; // 55 min
      return this.cachedAccessToken;
    }

    if (!this.state.cookies) {
      return null;
    }

    try {
      const res = await fetch('https://labs.google/fx/api/auth/session', {
        headers: {
          'Cookie': this.state.cookies,
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'application/json, text/plain, */*',
          'Origin': 'https://labs.google',
          'Referer': 'https://labs.google/fx/tools/flow',
        },
      });

      if (!res.ok) {
        console.error(`[auth] Session endpoint returned ${res.status}`);
        return null;
      }

      const data = (await res.json()) as SessionResponse;
      if (data.access_token) {
        this.cachedAccessToken = data.access_token;
        // Default expiry 1 hour, refresh 5 min early
        const expiresIn = data.expires_in || 3600;
        this.tokenExpiry = Date.now() + (expiresIn - 300) * 1000;

        // Update account email if available
        if (data.email && data.email !== this.state.accountEmail) {
          this.state.accountEmail = data.email;
          this.save({ accountEmail: data.email });
        }

        return this.cachedAccessToken;
      }
    } catch (err) {
      console.error('[auth] Failed to refresh access token:', err);
    }

    return null;
  }

  /**
   * Get headers for the real Google Flow AI Sandbox API.
   * Uses OAuth Bearer token + cookies for maximum compatibility.
   */
  public async getApiHeaders(): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/plain, */*',
      'Origin': 'https://labs.google',
      'Referer': 'https://labs.google/fx/tools/flow',
      'Content-Type': 'application/json',
    };

    const token = await this.getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (this.state.cookies) {
      headers['Cookie'] = this.state.cookies;
    }

    return headers;
  }

  public getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/plain, */*',
      'Origin': 'https://labs.google',
      'Referer': 'https://labs.google/fx/tools/flow',
    };

    if (this.state.bearerToken) {
      headers['Authorization'] = `Bearer ${this.state.bearerToken}`;
    }

    if (this.state.cookies) {
      headers['Cookie'] = this.state.cookies;
    }

    return headers;
  }

  public getState(): AuthState {
    return { ...this.state };
  }
}

/**
 * PIVT MCP Authentication Middleware
 * Enterprise-grade authentication with API keys and JWT
 */

import jwt from 'jsonwebtoken';
import crypto from 'crypto';

interface User {
  id: string;
  email: string;
  organizationId: string;
  roles: string[];
  permissions: string[];
}

interface ApiKey {
  id: string;
  key: string;
  organizationId: string;
  permissions: string[];
  rateLimit: number;
  expiresAt: Date | null;
}

export class AuthMiddleware {
  private jwtSecret: string;
  private apiKeys: Map<string, ApiKey> = new Map();

  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'pivt-mcp-secret-key-change-in-production';
    this.initializeDemoApiKeys();
  }

  private initializeDemoApiKeys() {
    // Demo API key for testing
    const demoKey: ApiKey = {
      id: 'demo-key-001',
      key: 'pivt_demo_key_abc123xyz789',
      organizationId: 'org-001',
      permissions: ['read:deals', 'write:deals', 'read:stakeholders', 'write:stakeholders', 'read:documents', 'write:documents', 'calculate:waterfall', 'admin:all'],
      rateLimit: 1000,
      expiresAt: null
    };
    this.apiKeys.set(demoKey.key, demoKey);
  }

  /**
   * Validate API key
   */
  validateApiKey(apiKey: string): ApiKey | null {
    const key = this.apiKeys.get(apiKey);
    if (!key) return null;
    if (key.expiresAt && new Date() > key.expiresAt) return null;
    return key;
  }

  /**
   * Validate JWT token
   */
  validateJwt(token: string): User | null {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as User;
      return decoded;
    } catch {
      return null;
    }
  }

  /**
   * Generate JWT token for user
   */
  generateJwt(user: User, expiresIn: string = '24h'): string {
    return jwt.sign(user as object, this.jwtSecret, { expiresIn: expiresIn } as jwt.SignOptions);
  }

  /**
   * Check if user has required permission
   */
  hasPermission(permissions: string[], required: string): boolean {
    if (permissions.includes('admin:all')) return true;
    return permissions.includes(required);
  }

  /**
   * Generate new API key
   */
  generateApiKey(organizationId: string, permissions: string[]): ApiKey {
    const key: ApiKey = {
      id: crypto.randomUUID(),
      key: `pivt_${crypto.randomBytes(32).toString('hex')}`,
      organizationId,
      permissions,
      rateLimit: 1000,
      expiresAt: null
    };
    this.apiKeys.set(key.key, key);
    return key;
  }

  /**
   * Revoke API key
   */
  revokeApiKey(keyId: string): boolean {
    for (const [key, value] of this.apiKeys.entries()) {
      if (value.id === keyId) {
        this.apiKeys.delete(key);
        return true;
      }
    }
    return false;
  }

  /**
   * Hash sensitive data (for wire instructions, etc.)
   */
  hashSensitiveData(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Encrypt sensitive data (AES-256-GCM)
   */
  encryptData(data: string, key?: string): { encrypted: string; iv: string; tag: string } {
    const encryptionKey = key || process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(encryptionKey.slice(0, 32)), iv);
    
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const tag = cipher.getAuthTag().toString('hex');
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      tag
    };
  }

  /**
   * Decrypt sensitive data
   */
  decryptData(encrypted: string, iv: string, tag: string, key?: string): string {
    const encryptionKey = key || process.env.ENCRYPTION_KEY || '';
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      Buffer.from(encryptionKey.slice(0, 32)),
      Buffer.from(iv, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tag, 'hex'));
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}

export default AuthMiddleware;

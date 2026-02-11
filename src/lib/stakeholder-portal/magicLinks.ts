/**
 * Magic Link System for Stakeholder Portal
 * Generates secure, time-limited links for stakeholder data collection
 */

import { v4 as uuidv4 } from 'uuid';

// Magic link configuration
export interface MagicLinkConfig {
  dealId: string;
  dealName: string;
  stakeholderId: string;
  stakeholderName: string;
  stakeholderEmail: string;
  expiresInHours?: number;
  prefilledData?: Partial<StakeholderPrefill>;
}

// Prefilled data for stakeholder
export interface StakeholderPrefill {
  legalName: string;
  email: string;
  phone?: string;
  ownershipPercentage?: number;
  paymentAmount?: number;
  entityType?: 'individual' | 'entity' | 'trust';
}

// Generated magic link
export interface MagicLink {
  id: string;
  token: string;
  url: string;
  dealId: string;
  dealName: string;
  stakeholderId: string;
  stakeholderName: string;
  stakeholderEmail: string;
  prefilledData?: Partial<StakeholderPrefill>;
  createdAt: Date;
  expiresAt: Date;
  usedAt?: Date;
  status: 'active' | 'used' | 'expired' | 'revoked';
}

// Magic link store (in production, this would be a database)
const magicLinkStore = new Map<string, MagicLink>();

// Generate a secure token
function generateSecureToken(): string {
  // In production, use crypto.randomBytes or similar
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 64; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// Generate a magic link
export function generateMagicLink(config: MagicLinkConfig): MagicLink {
  const id = uuidv4();
  const token = generateSecureToken();
  const expiresInHours = config.expiresInHours || 72; // Default 72 hours
  
  const baseUrl = typeof window !== 'undefined' 
    ? window.location.origin 
    : 'https://pivt-flow.vercel.app';
  
  const url = `${baseUrl}/collect?token=${token}&deal=${encodeURIComponent(config.dealName)}`;
  
  const magicLink: MagicLink = {
    id,
    token,
    url,
    dealId: config.dealId,
    dealName: config.dealName,
    stakeholderId: config.stakeholderId,
    stakeholderName: config.stakeholderName,
    stakeholderEmail: config.stakeholderEmail,
    prefilledData: config.prefilledData,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + expiresInHours * 60 * 60 * 1000),
    status: 'active',
  };
  
  magicLinkStore.set(token, magicLink);
  
  return magicLink;
}

// Validate a magic link token
export function validateMagicLink(token: string): { valid: boolean; link?: MagicLink; error?: string } {
  const link = magicLinkStore.get(token);
  
  if (!link) {
    return { valid: false, error: 'Invalid or expired link' };
  }
  
  if (link.status === 'revoked') {
    return { valid: false, error: 'This link has been revoked' };
  }
  
  if (link.status === 'used') {
    return { valid: false, error: 'This link has already been used' };
  }
  
  if (new Date() > link.expiresAt) {
    link.status = 'expired';
    return { valid: false, error: 'This link has expired' };
  }
  
  return { valid: true, link };
}

// Mark a magic link as used
export function markLinkUsed(token: string): boolean {
  const link = magicLinkStore.get(token);
  if (link && link.status === 'active') {
    link.status = 'used';
    link.usedAt = new Date();
    return true;
  }
  return false;
}

// Revoke a magic link
export function revokeMagicLink(token: string): boolean {
  const link = magicLinkStore.get(token);
  if (link) {
    link.status = 'revoked';
    return true;
  }
  return false;
}

// Get all links for a deal
export function getLinksForDeal(dealId: string): MagicLink[] {
  return Array.from(magicLinkStore.values()).filter(link => link.dealId === dealId);
}

// Generate bulk magic links for all stakeholders
export function generateBulkMagicLinks(
  dealId: string,
  dealName: string,
  stakeholders: Array<{
    id: string;
    name: string;
    email: string;
    ownershipPercentage?: number;
    paymentAmount?: number;
    entityType?: 'individual' | 'entity' | 'trust';
  }>
): MagicLink[] {
  return stakeholders.map(stakeholder => 
    generateMagicLink({
      dealId,
      dealName,
      stakeholderId: stakeholder.id,
      stakeholderName: stakeholder.name,
      stakeholderEmail: stakeholder.email,
      prefilledData: {
        legalName: stakeholder.name,
        email: stakeholder.email,
        ownershipPercentage: stakeholder.ownershipPercentage,
        paymentAmount: stakeholder.paymentAmount,
        entityType: stakeholder.entityType,
      },
    })
  );
}

// Email template for magic link
export function generateMagicLinkEmail(link: MagicLink): {
  subject: string;
  html: string;
  text: string;
} {
  const paymentAmount = link.prefilledData?.paymentAmount;
  const formattedAmount = paymentAmount 
    ? `$${paymentAmount.toLocaleString()}` 
    : 'your proceeds';
  
  return {
    subject: `Action Required: Submit Your Wire Instructions for ${link.dealName}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #18181b; margin: 0;">PIVT</h1>
          <p style="color: #71717a; margin: 5px 0 0 0;">Secure Payment Platform</p>
        </div>
        
        <div style="background: #f4f4f5; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
          <h2 style="color: #18181b; margin: 0 0 16px 0;">Hello ${link.stakeholderName},</h2>
          <p style="color: #3f3f46; line-height: 1.6; margin: 0 0 16px 0;">
            You are receiving ${formattedAmount} from the <strong>${link.dealName}</strong> transaction.
            To receive your payment, please submit your wire instructions using the secure link below.
          </p>
        </div>
        
        <div style="text-align: center; margin-bottom: 24px;">
          <a href="${link.url}" style="display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600;">
            Submit Wire Instructions
          </a>
        </div>
        
        <div style="background: #fef3c7; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <p style="color: #92400e; margin: 0; font-size: 14px;">
            <strong>⏰ This link expires:</strong> ${link.expiresAt.toLocaleDateString()} at ${link.expiresAt.toLocaleTimeString()}
          </p>
        </div>
        
        <div style="border-top: 1px solid #e4e4e7; padding-top: 24px;">
          <p style="color: #71717a; font-size: 12px; line-height: 1.6; margin: 0;">
            This is a secure link generated specifically for you. Do not share this link with anyone.
            If you did not expect this email or have questions, please contact the deal administrator.
          </p>
        </div>
      </div>
    `,
    text: `
Hello ${link.stakeholderName},

You are receiving ${formattedAmount} from the ${link.dealName} transaction.

To receive your payment, please submit your wire instructions using this secure link:
${link.url}

This link expires: ${link.expiresAt.toLocaleDateString()} at ${link.expiresAt.toLocaleTimeString()}

This is a secure link generated specifically for you. Do not share this link with anyone.
    `.trim(),
  };
}

export default {
  generateMagicLink,
  validateMagicLink,
  markLinkUsed,
  revokeMagicLink,
  getLinksForDeal,
  generateBulkMagicLinks,
  generateMagicLinkEmail,
};

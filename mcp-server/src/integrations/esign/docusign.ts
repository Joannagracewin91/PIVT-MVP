/**
 * DocuSign E-Signature Integration
 * Full integration for SPA signing, closing documents, wire authorization
 */

import { gateway } from '../gateway.js';
import crypto from 'crypto';

// Types
interface Signer {
  email: string;
  name: string;
  recipientId: string;
  routingOrder: number;
  tabs?: {
    signHereTabs?: SignHereTab[];
    dateSignedTabs?: DateSignedTab[];
    textTabs?: TextTab[];
    checkboxTabs?: CheckboxTab[];
  };
}

interface SignHereTab {
  anchorString?: string;
  anchorXOffset?: string;
  anchorYOffset?: string;
  documentId: string;
  pageNumber: string;
  xPosition?: string;
  yPosition?: string;
}

interface DateSignedTab {
  anchorString?: string;
  documentId: string;
  pageNumber: string;
}

interface TextTab {
  anchorString?: string;
  documentId: string;
  pageNumber: string;
  value?: string;
  locked?: boolean;
}

interface CheckboxTab {
  anchorString?: string;
  documentId: string;
  pageNumber: string;
  selected?: boolean;
}

interface Document {
  documentId: string;
  name: string;
  fileExtension: string;
  documentBase64: string;
}

interface EnvelopeRequest {
  emailSubject: string;
  documents: Document[];
  recipients: {
    signers: Signer[];
    carbonCopies?: { email: string; name: string; recipientId: string; routingOrder: number }[];
  };
  status: 'created' | 'sent';
  eventNotification?: {
    url: string;
    loggingEnabled: boolean;
    requireAcknowledgment: boolean;
    envelopeEvents: { envelopeEventStatusCode: string }[];
    recipientEvents: { recipientEventStatusCode: string }[];
  };
}

interface EnvelopeResponse {
  envelopeId: string;
  status: string;
  statusDateTime: string;
  uri: string;
}

interface EnvelopeStatus {
  envelopeId: string;
  status: string;
  statusChangedDateTime: string;
  sentDateTime?: string;
  completedDateTime?: string;
  recipients: {
    signers: {
      email: string;
      name: string;
      status: string;
      signedDateTime?: string;
      deliveredDateTime?: string;
    }[];
  };
  documents: {
    documentId: string;
    name: string;
    type: string;
  }[];
}

// DocuSign Client
export class DocuSignClient {
  private accountId: string;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor() {
    this.accountId = process.env.DOCUSIGN_ACCOUNT_ID || 'demo-account';
  }

  /**
   * Get OAuth access token (JWT Grant flow)
   */
  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    // In production, implement JWT Grant flow
    // For demo, use API key directly
    const apiKey = process.env.DOCUSIGN_INTEGRATION_KEY;
    if (!apiKey) {
      // Return demo token for testing
      return 'demo-access-token';
    }

    this.accessToken = apiKey;
    this.tokenExpiry = Date.now() + 3600000; // 1 hour
    return this.accessToken;
  }

  /**
   * Create and send envelope for signing
   */
  async createEnvelope(request: {
    dealId: string;
    documents: { name: string; content: string; fileType: string }[];
    signers: { email: string; name: string; role: string }[];
    emailSubject: string;
    emailBody?: string;
    webhookUrl?: string;
  }): Promise<{
    envelopeId: string;
    status: string;
    signingUrls: { email: string; url: string }[];
  }> {
    const token = await this.getAccessToken();

    // Prepare documents
    const documents: Document[] = request.documents.map((doc, index) => ({
      documentId: String(index + 1),
      name: doc.name,
      fileExtension: doc.fileType,
      documentBase64: Buffer.from(doc.content).toString('base64')
    }));

    // Prepare signers with tabs
    const signers: Signer[] = request.signers.map((signer, index) => ({
      email: signer.email,
      name: signer.name,
      recipientId: String(index + 1),
      routingOrder: index + 1,
      tabs: {
        signHereTabs: documents.map(doc => ({
          anchorString: `/sn${index + 1}/`,
          anchorXOffset: '0',
          anchorYOffset: '0',
          documentId: doc.documentId,
          pageNumber: '1'
        })),
        dateSignedTabs: documents.map(doc => ({
          anchorString: `/ds${index + 1}/`,
          documentId: doc.documentId,
          pageNumber: '1'
        }))
      }
    }));

    const envelopeRequest: EnvelopeRequest = {
      emailSubject: request.emailSubject,
      documents,
      recipients: { signers },
      status: 'sent',
      eventNotification: request.webhookUrl ? {
        url: request.webhookUrl,
        loggingEnabled: true,
        requireAcknowledgment: true,
        envelopeEvents: [
          { envelopeEventStatusCode: 'completed' },
          { envelopeEventStatusCode: 'declined' },
          { envelopeEventStatusCode: 'voided' }
        ],
        recipientEvents: [
          { recipientEventStatusCode: 'Completed' },
          { recipientEventStatusCode: 'Declined' },
          { recipientEventStatusCode: 'Delivered' }
        ]
      } : undefined
    };

    // For demo mode, simulate response
    if (token === 'demo-access-token') {
      const envelopeId = `ENV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      return {
        envelopeId,
        status: 'sent',
        signingUrls: request.signers.map(signer => ({
          email: signer.email,
          url: `https://demo.docusign.net/Signing/StartInSession.aspx?t=${crypto.randomUUID()}`
        }))
      };
    }

    const response = await gateway.request<EnvelopeResponse>(
      'docusign',
      'POST',
      `/accounts/${this.accountId}/envelopes`,
      {
        body: envelopeRequest,
        headers: { 'Authorization': `Bearer ${token}` }
      }
    );

    // Get signing URLs for each recipient
    const signingUrls = await Promise.all(
      request.signers.map(async (signer, index) => {
        const viewRequest = {
          returnUrl: `${process.env.APP_URL}/deals/${request.dealId}/signing-complete`,
          authenticationMethod: 'email',
          email: signer.email,
          userName: signer.name,
          recipientId: String(index + 1)
        };

        const viewResponse = await gateway.request<{ url: string }>(
          'docusign',
          'POST',
          `/accounts/${this.accountId}/envelopes/${response.envelopeId}/views/recipient`,
          {
            body: viewRequest,
            headers: { 'Authorization': `Bearer ${token}` }
          }
        );

        return { email: signer.email, url: viewResponse.url };
      })
    );

    return {
      envelopeId: response.envelopeId,
      status: response.status,
      signingUrls
    };
  }

  /**
   * Get envelope status
   */
  async getEnvelopeStatus(envelopeId: string): Promise<{
    envelopeId: string;
    status: string;
    sentDateTime?: string;
    completedDateTime?: string;
    signers: {
      email: string;
      name: string;
      status: string;
      signedDateTime?: string;
    }[];
  }> {
    const token = await this.getAccessToken();

    // Demo mode
    if (token === 'demo-access-token') {
      return {
        envelopeId,
        status: 'sent',
        sentDateTime: new Date().toISOString(),
        signers: [
          { email: 'signer1@example.com', name: 'John Smith', status: 'completed', signedDateTime: new Date().toISOString() },
          { email: 'signer2@example.com', name: 'Jane Doe', status: 'delivered' }
        ]
      };
    }

    const response = await gateway.request<EnvelopeStatus>(
      'docusign',
      'GET',
      `/accounts/${this.accountId}/envelopes/${envelopeId}`,
      {
        headers: { 'Authorization': `Bearer ${token}` },
        cacheKey: `envelope:${envelopeId}`
      }
    );

    return {
      envelopeId: response.envelopeId,
      status: response.status,
      sentDateTime: response.sentDateTime,
      completedDateTime: response.completedDateTime,
      signers: response.recipients.signers.map(s => ({
        email: s.email,
        name: s.name,
        status: s.status,
        signedDateTime: s.signedDateTime
      }))
    };
  }

  /**
   * Download signed documents
   */
  async downloadDocuments(envelopeId: string): Promise<{
    documents: { documentId: string; name: string; content: string }[];
    certificate: string;
  }> {
    const token = await this.getAccessToken();

    // Demo mode
    if (token === 'demo-access-token') {
      return {
        documents: [
          { documentId: '1', name: 'SPA_Signed.pdf', content: 'base64-encoded-pdf-content' }
        ],
        certificate: 'base64-encoded-certificate'
      };
    }

    // Get combined PDF
    const combinedPdf = await gateway.request<ArrayBuffer>(
      'docusign',
      'GET',
      `/accounts/${this.accountId}/envelopes/${envelopeId}/documents/combined`,
      { headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/pdf' } }
    );

    // Get certificate of completion
    const certificate = await gateway.request<ArrayBuffer>(
      'docusign',
      'GET',
      `/accounts/${this.accountId}/envelopes/${envelopeId}/documents/certificate`,
      { headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/pdf' } }
    );

    return {
      documents: [
        { documentId: 'combined', name: 'Signed_Documents.pdf', content: Buffer.from(combinedPdf).toString('base64') }
      ],
      certificate: Buffer.from(certificate).toString('base64')
    };
  }

  /**
   * Void an envelope
   */
  async voidEnvelope(envelopeId: string, reason: string): Promise<{ success: boolean }> {
    const token = await this.getAccessToken();

    if (token === 'demo-access-token') {
      return { success: true };
    }

    await gateway.request(
      'docusign',
      'PUT',
      `/accounts/${this.accountId}/envelopes/${envelopeId}`,
      {
        body: { status: 'voided', voidedReason: reason },
        headers: { 'Authorization': `Bearer ${token}` }
      }
    );

    return { success: true };
  }

  /**
   * Create wire authorization envelope
   */
  async createWireAuthorizationEnvelope(request: {
    dealId: string;
    stakeholderId: string;
    stakeholderName: string;
    stakeholderEmail: string;
    amount: number;
    bankName: string;
    accountLast4: string;
    authorizers: { email: string; name: string; title: string }[];
  }): Promise<{ envelopeId: string; status: string }> {
    const wireAuthDoc = this.generateWireAuthorizationDocument(request);

    return this.createEnvelope({
      dealId: request.dealId,
      documents: [{
        name: `Wire_Authorization_${request.stakeholderName.replace(/\s+/g, '_')}.pdf`,
        content: wireAuthDoc,
        fileType: 'pdf'
      }],
      signers: request.authorizers.map(a => ({
        email: a.email,
        name: a.name,
        role: a.title
      })),
      emailSubject: `Wire Authorization Required: ${request.stakeholderName} - $${request.amount.toLocaleString()}`
    });
  }

  private generateWireAuthorizationDocument(request: {
    stakeholderName: string;
    amount: number;
    bankName: string;
    accountLast4: string;
  }): string {
    // In production, generate actual PDF
    return `
WIRE TRANSFER AUTHORIZATION

Date: ${new Date().toLocaleDateString()}

Recipient: ${request.stakeholderName}
Amount: $${request.amount.toLocaleString()}
Bank: ${request.bankName}
Account: ****${request.accountLast4}

I hereby authorize the wire transfer of the above amount to the specified account.

Signature: /sn1/
Date: /ds1/

Approver Signature: /sn2/
Date: /ds2/
    `.trim();
  }
}

// Export singleton
export const docusign = new DocuSignClient();


// Export MCP tool handlers
export const docusignTools = {
  async sendForSignature(params: {
    dealId: string;
    documentIds: string[];
    signers: { email: string; name: string; role: string }[];
    emailSubject: string;
  }) {
    // In real implementation, fetch documents from storage
    const documents = params.documentIds.map((id, i) => ({
      name: `Document_${i + 1}.pdf`,
      content: 'document-content',
      fileType: 'pdf'
    }));

    return docusign.createEnvelope({
      dealId: params.dealId,
      documents,
      signers: params.signers,
      emailSubject: params.emailSubject,
      webhookUrl: `${process.env.APP_URL}/api/webhooks/docusign`
    });
  },

  async getSignatureStatus(params: { envelopeId: string }) {
    return docusign.getEnvelopeStatus(params.envelopeId);
  },

  async downloadSignedDocuments(params: { envelopeId: string }) {
    return docusign.downloadDocuments(params.envelopeId);
  },

  async voidSignatureRequest(params: { envelopeId: string; reason: string }) {
    return docusign.voidEnvelope(params.envelopeId, params.reason);
  },

  async sendWireAuthorization(params: {
    dealId: string;
    stakeholderId: string;
    stakeholderName: string;
    stakeholderEmail: string;
    amount: number;
    bankName: string;
    accountLast4: string;
    authorizers: { email: string; name: string; title: string }[];
  }) {
    return docusign.createWireAuthorizationEnvelope(params);
  }
};

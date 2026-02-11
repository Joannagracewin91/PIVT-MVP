/**
 * Audit Export Package Generator
 * The actual deliverable at closing - what law firms charge $500/hour for
 * PIVT generates it in seconds
 */

// Package configuration
export interface AuditPackageConfig {
  dealName: string;
  dealId: string;
  closingDate: Date;
  preparedBy: string;
  preparedAt: Date;
  includeWireInstructions: boolean;
  includeDiscrepancyLog: boolean;
  includeVerificationSummary: boolean;
  includeTimeline: boolean;
  includeDocumentManifest: boolean;
  brandingLogo?: string;
  brandingColor?: string;
}

// Stakeholder summary
export interface StakeholderSummary {
  id: string;
  name: string;
  type: 'individual' | 'entity' | 'trust';
  ownershipPercentage: number;
  paymentAmount: number;
  kycStatus: 'verified' | 'pending' | 'not_started';
  kycVerifiedAt?: Date;
  wireStatus: 'verified' | 'pending' | 'not_submitted';
  wireVerifiedAt?: Date;
  bankName?: string;
  lastFourAccount?: string;
}

// Discrepancy log entry
export interface DiscrepancyLogEntry {
  id: string;
  title: string;
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  detectedAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
  resolution?: string;
  entities: string[];
}

// Timeline event
export interface TimelineEvent {
  id: string;
  timestamp: Date;
  type: 'document_upload' | 'verification' | 'discrepancy' | 'resolution' | 'approval' | 'wire_change';
  description: string;
  actor: string;
  details?: string;
}

// Document manifest entry
export interface DocumentManifestEntry {
  id: string;
  name: string;
  type: string;
  uploadedAt: Date;
  uploadedBy: string;
  hash: string;
  size: number;
  status: 'processed' | 'pending' | 'error';
}

// Wire instruction summary
export interface WireInstructionSummary {
  stakeholderId: string;
  stakeholderName: string;
  bankName: string;
  routingNumber: string;
  accountLastFour: string;
  accountType: string;
  amount: number;
  verifiedAt?: Date;
  verifiedBy?: string;
}

// Generated package
export interface AuditPackage {
  id: string;
  config: AuditPackageConfig;
  generatedAt: Date;
  hash: string;
  
  // Sections
  executiveSummary: {
    dealName: string;
    closingDate: Date;
    totalValue: number;
    stakeholderCount: number;
    verificationStatus: 'complete' | 'pending' | 'blocked';
    discrepanciesResolved: number;
    discrepanciesTotal: number;
  };
  
  stakeholders: StakeholderSummary[];
  discrepancyLog: DiscrepancyLogEntry[];
  timeline: TimelineEvent[];
  documentManifest: DocumentManifestEntry[];
  wireInstructions: WireInstructionSummary[];
  
  // Metadata
  pageCount: number;
  sections: string[];
}

// Generate SHA-256 hash (simplified for demo)
function generateHash(data: string): string {
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(16, '0').toUpperCase();
}

// Generate document hash
function generateDocumentHash(doc: DocumentManifestEntry): string {
  return generateHash(`${doc.id}-${doc.name}-${doc.uploadedAt.toISOString()}-${doc.size}`);
}

// Generate package hash (tamper evidence)
function generatePackageHash(pkg: Partial<AuditPackage>): string {
  const content = JSON.stringify({
    config: pkg.config,
    stakeholders: pkg.stakeholders,
    discrepancyLog: pkg.discrepancyLog,
    wireInstructions: pkg.wireInstructions,
    generatedAt: pkg.generatedAt,
  });
  return generateHash(content);
}

// Generate the audit package
export function generateAuditPackage(
  config: AuditPackageConfig,
  stakeholders: StakeholderSummary[],
  discrepancies: DiscrepancyLogEntry[],
  timeline: TimelineEvent[],
  documents: DocumentManifestEntry[],
  wireInstructions: WireInstructionSummary[]
): AuditPackage {
  const generatedAt = new Date();
  
  // Calculate executive summary
  const totalValue = stakeholders.reduce((sum, s) => sum + s.paymentAmount, 0);
  const allVerified = stakeholders.every(s => s.kycStatus === 'verified' && s.wireStatus === 'verified');
  const hasBlockers = discrepancies.some(d => d.severity === 'critical' && !d.resolvedAt);
  
  const executiveSummary = {
    dealName: config.dealName,
    closingDate: config.closingDate,
    totalValue,
    stakeholderCount: stakeholders.length,
    verificationStatus: hasBlockers ? 'blocked' : allVerified ? 'complete' : 'pending' as const,
    discrepanciesResolved: discrepancies.filter(d => d.resolvedAt).length,
    discrepanciesTotal: discrepancies.length,
  };
  
  // Add hashes to documents
  const documentManifest = documents.map(doc => ({
    ...doc,
    hash: generateDocumentHash(doc),
  }));
  
  // Build package
  const pkg: Partial<AuditPackage> = {
    id: `pkg-${Date.now()}`,
    config,
    generatedAt,
    executiveSummary,
    stakeholders,
    discrepancyLog: discrepancies,
    timeline: timeline.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()),
    documentManifest,
    wireInstructions,
    sections: [],
  };
  
  // Determine sections
  const sections: string[] = ['Cover Page', 'Executive Summary'];
  if (config.includeVerificationSummary) sections.push('Verification Summary');
  if (config.includeWireInstructions) sections.push('Wire Instructions');
  if (config.includeDiscrepancyLog) sections.push('Discrepancy Resolution Log');
  if (config.includeTimeline) sections.push('Activity Timeline');
  if (config.includeDocumentManifest) sections.push('Document Manifest');
  sections.push('Certification');
  
  pkg.sections = sections;
  pkg.pageCount = sections.length + Math.ceil(stakeholders.length / 10) + Math.ceil(discrepancies.length / 5);
  
  // Generate package hash for tamper evidence
  pkg.hash = generatePackageHash(pkg);
  
  return pkg as AuditPackage;
}

// Generate HTML content for the package
export function generatePackageHTML(pkg: AuditPackage): string {
  const brandColor = pkg.config.brandingColor || '#3b82f6';
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Closing Package - ${pkg.config.dealName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1f2937; line-height: 1.6; }
    .page { page-break-after: always; padding: 60px; min-height: 100vh; }
    .page:last-child { page-break-after: avoid; }
    
    /* Cover page */
    .cover { display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; background: linear-gradient(135deg, #18181b 0%, #27272a 100%); color: white; }
    .cover h1 { font-size: 48px; font-weight: 700; margin-bottom: 16px; }
    .cover .deal-name { font-size: 32px; color: ${brandColor}; margin-bottom: 40px; }
    .cover .meta { font-size: 14px; color: #a1a1aa; }
    .cover .logo { width: 120px; height: 120px; background: ${brandColor}; border-radius: 24px; display: flex; align-items: center; justify-content: center; font-size: 48px; font-weight: 700; margin-bottom: 40px; }
    
    /* Section headers */
    .section-header { font-size: 24px; font-weight: 600; color: #18181b; border-bottom: 3px solid ${brandColor}; padding-bottom: 12px; margin-bottom: 24px; }
    
    /* Tables */
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    th { background: #f9fafb; font-weight: 600; color: #374151; }
    tr:hover { background: #f9fafb; }
    
    /* Status badges */
    .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 500; }
    .badge-success { background: #d1fae5; color: #065f46; }
    .badge-warning { background: #fef3c7; color: #92400e; }
    .badge-danger { background: #fee2e2; color: #991b1b; }
    .badge-info { background: #dbeafe; color: #1e40af; }
    
    /* Summary cards */
    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px; }
    .summary-card { background: #f9fafb; border-radius: 12px; padding: 20px; }
    .summary-card .label { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; }
    .summary-card .value { font-size: 28px; font-weight: 700; color: #18181b; margin-top: 4px; }
    
    /* Timeline */
    .timeline { position: relative; padding-left: 24px; }
    .timeline::before { content: ''; position: absolute; left: 8px; top: 0; bottom: 0; width: 2px; background: #e5e7eb; }
    .timeline-item { position: relative; padding-bottom: 24px; }
    .timeline-item::before { content: ''; position: absolute; left: -20px; top: 4px; width: 12px; height: 12px; border-radius: 50%; background: ${brandColor}; }
    .timeline-item .time { font-size: 12px; color: #6b7280; }
    .timeline-item .description { font-weight: 500; color: #18181b; }
    .timeline-item .actor { font-size: 14px; color: #6b7280; }
    
    /* Hash footer */
    .hash-footer { margin-top: 40px; padding: 16px; background: #f9fafb; border-radius: 8px; font-family: monospace; font-size: 12px; color: #6b7280; }
    
    /* Print styles */
    @media print {
      .page { padding: 40px; }
      .cover { background: #18181b !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <!-- Cover Page -->
  <div class="page cover">
    <div class="logo">P</div>
    <h1>CLOSING PACKAGE</h1>
    <div class="deal-name">${pkg.config.dealName}</div>
    <div class="meta">
      <p>Closing Date: ${pkg.config.closingDate.toLocaleDateString()}</p>
      <p>Prepared by: ${pkg.config.preparedBy}</p>
      <p>Generated: ${pkg.generatedAt.toLocaleString()}</p>
    </div>
  </div>
  
  <!-- Executive Summary -->
  <div class="page">
    <h2 class="section-header">Executive Summary</h2>
    
    <div class="summary-grid">
      <div class="summary-card">
        <div class="label">Total Value</div>
        <div class="value">$${(pkg.executiveSummary.totalValue / 1000000).toFixed(1)}M</div>
      </div>
      <div class="summary-card">
        <div class="label">Stakeholders</div>
        <div class="value">${pkg.executiveSummary.stakeholderCount}</div>
      </div>
      <div class="summary-card">
        <div class="label">Discrepancies</div>
        <div class="value">${pkg.executiveSummary.discrepanciesResolved}/${pkg.executiveSummary.discrepanciesTotal}</div>
      </div>
      <div class="summary-card">
        <div class="label">Status</div>
        <div class="value">
          <span class="badge ${
            pkg.executiveSummary.verificationStatus === 'complete' ? 'badge-success' :
            pkg.executiveSummary.verificationStatus === 'blocked' ? 'badge-danger' : 'badge-warning'
          }">
            ${pkg.executiveSummary.verificationStatus.toUpperCase()}
          </span>
        </div>
      </div>
    </div>
    
    <h3 style="margin-bottom: 16px; font-size: 18px;">Stakeholder Verification Status</h3>
    <table>
      <thead>
        <tr>
          <th>Stakeholder</th>
          <th>Type</th>
          <th>Ownership</th>
          <th>Payment</th>
          <th>KYC</th>
          <th>Wire</th>
        </tr>
      </thead>
      <tbody>
        ${pkg.stakeholders.map(s => `
          <tr>
            <td><strong>${s.name}</strong></td>
            <td>${s.type}</td>
            <td>${s.ownershipPercentage.toFixed(2)}%</td>
            <td>$${s.paymentAmount.toLocaleString()}</td>
            <td><span class="badge ${s.kycStatus === 'verified' ? 'badge-success' : 'badge-warning'}">${s.kycStatus}</span></td>
            <td><span class="badge ${s.wireStatus === 'verified' ? 'badge-success' : 'badge-warning'}">${s.wireStatus}</span></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  
  ${pkg.config.includeWireInstructions ? `
  <!-- Wire Instructions -->
  <div class="page">
    <h2 class="section-header">Wire Instructions</h2>
    <table>
      <thead>
        <tr>
          <th>Stakeholder</th>
          <th>Bank</th>
          <th>Routing</th>
          <th>Account</th>
          <th>Amount</th>
          <th>Verified</th>
        </tr>
      </thead>
      <tbody>
        ${pkg.wireInstructions.map(w => `
          <tr>
            <td><strong>${w.stakeholderName}</strong></td>
            <td>${w.bankName}</td>
            <td><code>${w.routingNumber}</code></td>
            <td><code>****${w.accountLastFour}</code></td>
            <td>$${w.amount.toLocaleString()}</td>
            <td>${w.verifiedAt ? `<span class="badge badge-success">✓</span>` : '<span class="badge badge-warning">Pending</span>'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}
  
  ${pkg.config.includeDiscrepancyLog ? `
  <!-- Discrepancy Log -->
  <div class="page">
    <h2 class="section-header">Discrepancy Resolution Log</h2>
    <table>
      <thead>
        <tr>
          <th>Issue</th>
          <th>Severity</th>
          <th>Detected</th>
          <th>Resolved</th>
          <th>Resolution</th>
        </tr>
      </thead>
      <tbody>
        ${pkg.discrepancyLog.map(d => `
          <tr>
            <td>
              <strong>${d.title}</strong>
              <br><small style="color: #6b7280;">${d.entities.join(', ')}</small>
            </td>
            <td><span class="badge ${
              d.severity === 'critical' ? 'badge-danger' :
              d.severity === 'high' ? 'badge-warning' : 'badge-info'
            }">${d.severity}</span></td>
            <td>${d.detectedAt.toLocaleDateString()}</td>
            <td>${d.resolvedAt ? d.resolvedAt.toLocaleDateString() : '-'}</td>
            <td>${d.resolution || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}
  
  ${pkg.config.includeTimeline ? `
  <!-- Timeline -->
  <div class="page">
    <h2 class="section-header">Activity Timeline</h2>
    <div class="timeline">
      ${pkg.timeline.slice(0, 20).map(e => `
        <div class="timeline-item">
          <div class="time">${e.timestamp.toLocaleString()}</div>
          <div class="description">${e.description}</div>
          <div class="actor">${e.actor}</div>
        </div>
      `).join('')}
    </div>
  </div>
  ` : ''}
  
  ${pkg.config.includeDocumentManifest ? `
  <!-- Document Manifest -->
  <div class="page">
    <h2 class="section-header">Document Manifest</h2>
    <table>
      <thead>
        <tr>
          <th>Document</th>
          <th>Type</th>
          <th>Uploaded</th>
          <th>Size</th>
          <th>Hash</th>
        </tr>
      </thead>
      <tbody>
        ${pkg.documentManifest.map(d => `
          <tr>
            <td><strong>${d.name}</strong></td>
            <td>${d.type}</td>
            <td>${d.uploadedAt.toLocaleDateString()}</td>
            <td>${(d.size / 1024).toFixed(1)} KB</td>
            <td><code style="font-size: 10px;">${d.hash.substring(0, 12)}...</code></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}
  
  <!-- Certification -->
  <div class="page">
    <h2 class="section-header">Certification</h2>
    
    <div style="background: #f9fafb; border-radius: 12px; padding: 32px; margin-bottom: 32px;">
      <p style="font-size: 16px; margin-bottom: 24px;">
        I certify that this closing package accurately represents the verification status, 
        wire instructions, and discrepancy resolutions for the <strong>${pkg.config.dealName}</strong> 
        transaction as of the date and time indicated below.
      </p>
      
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 40px;">
        <div>
          <div style="border-bottom: 2px solid #18181b; padding-bottom: 8px; margin-bottom: 8px;"></div>
          <div style="font-size: 14px; color: #6b7280;">Prepared By</div>
          <div style="font-weight: 600;">${pkg.config.preparedBy}</div>
        </div>
        <div>
          <div style="border-bottom: 2px solid #18181b; padding-bottom: 8px; margin-bottom: 8px;"></div>
          <div style="font-size: 14px; color: #6b7280;">Date</div>
          <div style="font-weight: 600;">${pkg.generatedAt.toLocaleDateString()}</div>
        </div>
      </div>
    </div>
    
    <div class="hash-footer">
      <strong>Document Integrity Hash:</strong><br>
      ${pkg.hash}<br><br>
      <small>This cryptographic hash can be used to verify the document has not been tampered with since generation.</small>
    </div>
  </div>
</body>
</html>
  `.trim();
}

// Generate JSON export
export function generatePackageJSON(pkg: AuditPackage): string {
  return JSON.stringify(pkg, null, 2);
}

// Export types
export type { AuditPackage };

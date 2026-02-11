/**
 * Ontology Auto-Population from Extracted Data
 * Automatically builds knowledge graph from document extraction results
 */

import { create } from 'zustand';
import { ExtractedEntity, BatchExtractionResult } from './advancedExtractor';
import { ResolvedEntity, EntityCluster } from './entityResolver';

// ============================================================================
// ONTOLOGY TYPES
// ============================================================================

export interface OntologyNode {
  id: string;
  type: 'deal' | 'stakeholder' | 'payment' | 'document' | 'tranche' | 'wire_instruction' | 'company' | 'discrepancy';
  label: string;
  properties: Record<string, unknown>;
  metadata: {
    sources: string[];
    confidence: number;
    extractedAt: string;
    lastUpdated: string;
    needsReview: boolean;
    reviewReasons: string[];
  };
  position?: { x: number; y: number };
  status: 'verified' | 'pending' | 'problem' | 'blocked';
}

export interface OntologyEdge {
  id: string;
  source: string;
  target: string;
  type: 'owns' | 'receives' | 'verified_by' | 'flagged_in' | 'references' | 'blocks' | 'belongs_to' | 'part_of';
  label: string;
  properties: Record<string, unknown>;
  confidence: number;
  bidirectional: boolean;
}

export interface OntologyGraph {
  id: string;
  name: string;
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  metadata: {
    createdAt: string;
    lastUpdated: string;
    sourceDocuments: string[];
    totalEntities: number;
    totalRelationships: number;
    averageConfidence: number;
  };
}

export interface PopulationResult {
  graph: OntologyGraph;
  nodesCreated: number;
  edgesCreated: number;
  nodesUpdated: number;
  conflicts: Array<{
    nodeId: string;
    field: string;
    existingValue: unknown;
    newValue: unknown;
    resolution: 'kept_existing' | 'updated' | 'manual_required';
  }>;
  warnings: string[];
}

// ============================================================================
// RELATIONSHIP INFERENCE
// ============================================================================

interface RelationshipRule {
  sourceType: OntologyNode['type'];
  targetType: OntologyNode['type'];
  edgeType: OntologyEdge['type'];
  label: string;
  condition: (source: ExtractedEntity, target: ExtractedEntity) => boolean;
  confidence: (source: ExtractedEntity, target: ExtractedEntity) => number;
}

const RELATIONSHIP_RULES: RelationshipRule[] = [
  // Stakeholder receives Payment
  {
    sourceType: 'stakeholder',
    targetType: 'payment',
    edgeType: 'receives',
    label: 'receives payment',
    condition: (source, target) => {
      if (!source.fields.name || !target.fields.name) return false;
      const sourceName = String(source.fields.name.value).toLowerCase();
      const targetName = String(target.fields.name.value).toLowerCase();
      return calculateSimilarity(sourceName, targetName) > 0.8;
    },
    confidence: (source, target) => {
      const sourceName = String(source.fields.name?.value || '').toLowerCase();
      const targetName = String(target.fields.name?.value || '').toLowerCase();
      return calculateSimilarity(sourceName, targetName);
    },
  },

  // Stakeholder owns Wire Instruction
  {
    sourceType: 'stakeholder',
    targetType: 'wire_instruction',
    edgeType: 'owns',
    label: 'owns wire instructions',
    condition: (source, target) => {
      if (!source.fields.name || !target.fields.name) return false;
      const sourceName = String(source.fields.name.value).toLowerCase();
      const targetName = String(target.fields.name.value).toLowerCase();
      return calculateSimilarity(sourceName, targetName) > 0.8;
    },
    confidence: (source, target) => {
      const sourceName = String(source.fields.name?.value || '').toLowerCase();
      const targetName = String(target.fields.name?.value || '').toLowerCase();
      return calculateSimilarity(sourceName, targetName);
    },
  },

  // Payment verified by Document
  {
    sourceType: 'payment',
    targetType: 'document',
    edgeType: 'verified_by',
    label: 'verified by',
    condition: (source, target) => {
      // Payment is verified by document if they share the same source
      return source.sources.some(s => target.sources.includes(s));
    },
    confidence: () => 0.9,
  },

  // Tranche part of Waterfall (Deal)
  {
    sourceType: 'tranche',
    targetType: 'deal',
    edgeType: 'part_of',
    label: 'part of waterfall',
    condition: () => true, // All tranches belong to the deal
    confidence: () => 1.0,
  },

  // Stakeholder belongs to Company
  {
    sourceType: 'stakeholder',
    targetType: 'company',
    edgeType: 'belongs_to',
    label: 'affiliated with',
    condition: (source, target) => {
      const stakeholderName = String(source.fields.name?.value || '').toLowerCase();
      const companyName = String(target.fields.name?.value || '').toLowerCase();
      // Check if stakeholder name contains company name or vice versa
      return stakeholderName.includes(companyName) || companyName.includes(stakeholderName);
    },
    confidence: () => 0.7,
  },
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function calculateSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length === 0 || b.length === 0) return 0;

  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return 1 - matrix[b.length][a.length] / Math.max(a.length, b.length);
}

function generateNodeId(type: string, entity: ExtractedEntity): string {
  const nameField = entity.fields.name?.value || entity.id;
  const hash = String(nameField).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
  return `${type}-${hash}-${Date.now().toString(36)}`;
}

function entityTypeToNodeType(entityType: ExtractedEntity['type']): OntologyNode['type'] {
  const mapping: Record<ExtractedEntity['type'], OntologyNode['type']> = {
    stakeholder: 'stakeholder',
    payment: 'payment',
    document: 'document',
    tranche: 'tranche',
    wire_instruction: 'wire_instruction',
    company: 'company',
    bank_account: 'wire_instruction',
  };
  return mapping[entityType] || 'stakeholder';
}

function determineNodeStatus(entity: ExtractedEntity): OntologyNode['status'] {
  if (entity.needsReview) return 'pending';
  if (entity.confidence < 0.5) return 'problem';
  if (entity.confidence < 0.8) return 'pending';
  return 'verified';
}

// ============================================================================
// LAYOUT ALGORITHMS
// ============================================================================

interface LayoutConfig {
  width: number;
  height: number;
  nodeSpacing: number;
  layerSpacing: number;
}

const DEFAULT_LAYOUT_CONFIG: LayoutConfig = {
  width: 1200,
  height: 800,
  nodeSpacing: 150,
  layerSpacing: 200,
};

function calculateHierarchicalLayout(
  nodes: OntologyNode[],
  edges: OntologyEdge[],
  config: LayoutConfig = DEFAULT_LAYOUT_CONFIG
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  
  // Group nodes by type for layered layout
  const layers: Record<OntologyNode['type'], OntologyNode[]> = {
    deal: [],
    stakeholder: [],
    payment: [],
    wire_instruction: [],
    document: [],
    tranche: [],
    company: [],
    discrepancy: [],
  };

  nodes.forEach(node => {
    layers[node.type].push(node);
  });

  // Layer order (top to bottom)
  const layerOrder: OntologyNode['type'][] = [
    'deal',
    'stakeholder',
    'payment',
    'wire_instruction',
    'document',
    'tranche',
    'discrepancy',
    'company',
  ];

  let currentY = 50;

  for (const layerType of layerOrder) {
    const layerNodes = layers[layerType];
    if (layerNodes.length === 0) continue;

    const totalWidth = layerNodes.length * config.nodeSpacing;
    const startX = (config.width - totalWidth) / 2 + config.nodeSpacing / 2;

    layerNodes.forEach((node, index) => {
      positions.set(node.id, {
        x: startX + index * config.nodeSpacing,
        y: currentY,
      });
    });

    currentY += config.layerSpacing;
  }

  return positions;
}

function calculateForceDirectedLayout(
  nodes: OntologyNode[],
  edges: OntologyEdge[],
  config: LayoutConfig = DEFAULT_LAYOUT_CONFIG,
  iterations: number = 100
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  const velocities = new Map<string, { vx: number; vy: number }>();

  // Initialize random positions
  nodes.forEach(node => {
    positions.set(node.id, {
      x: Math.random() * config.width,
      y: Math.random() * config.height,
    });
    velocities.set(node.id, { vx: 0, vy: 0 });
  });

  const k = Math.sqrt((config.width * config.height) / nodes.length);
  const temperature = config.width / 10;

  for (let iter = 0; iter < iterations; iter++) {
    const cooling = 1 - iter / iterations;

    // Repulsive forces between all nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const pos1 = positions.get(nodes[i].id)!;
        const pos2 = positions.get(nodes[j].id)!;
        const vel1 = velocities.get(nodes[i].id)!;
        const vel2 = velocities.get(nodes[j].id)!;

        const dx = pos2.x - pos1.x;
        const dy = pos2.y - pos1.y;
        const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));

        const force = (k * k) / dist;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        vel1.vx -= fx;
        vel1.vy -= fy;
        vel2.vx += fx;
        vel2.vy += fy;
      }
    }

    // Attractive forces along edges
    for (const edge of edges) {
      const pos1 = positions.get(edge.source);
      const pos2 = positions.get(edge.target);
      if (!pos1 || !pos2) continue;

      const vel1 = velocities.get(edge.source)!;
      const vel2 = velocities.get(edge.target)!;

      const dx = pos2.x - pos1.x;
      const dy = pos2.y - pos1.y;
      const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));

      const force = (dist * dist) / k;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;

      vel1.vx += fx;
      vel1.vy += fy;
      vel2.vx -= fx;
      vel2.vy -= fy;
    }

    // Apply velocities with cooling
    nodes.forEach(node => {
      const pos = positions.get(node.id)!;
      const vel = velocities.get(node.id)!;

      const speed = Math.sqrt(vel.vx * vel.vx + vel.vy * vel.vy);
      if (speed > 0) {
        const maxMove = temperature * cooling;
        const scale = Math.min(maxMove / speed, 1);
        
        pos.x += vel.vx * scale;
        pos.y += vel.vy * scale;

        // Keep within bounds
        pos.x = Math.max(50, Math.min(config.width - 50, pos.x));
        pos.y = Math.max(50, Math.min(config.height - 50, pos.y));
      }

      // Reset velocity
      vel.vx = 0;
      vel.vy = 0;
    });
  }

  return positions;
}

// ============================================================================
// ONTOLOGY POPULATOR CLASS
// ============================================================================

export class OntologyPopulator {
  private existingGraph: OntologyGraph | null = null;

  /**
   * Create ontology graph from extraction results
   */
  populateFromExtraction(
    batchResult: BatchExtractionResult,
    dealName: string = 'Untitled Deal',
    layoutType: 'hierarchical' | 'force' = 'hierarchical'
  ): PopulationResult {
    const nodes: OntologyNode[] = [];
    const edges: OntologyEdge[] = [];
    const warnings: string[] = [];
    const conflicts: PopulationResult['conflicts'] = [];

    // Create deal node
    const dealNode: OntologyNode = {
      id: `deal-${Date.now()}`,
      type: 'deal',
      label: dealName,
      properties: {
        totalValue: 0,
        stakeholderCount: 0,
        documentCount: batchResult.documents.length,
      },
      metadata: {
        sources: batchResult.documents.map(d => d.documentName),
        confidence: batchResult.averageConfidence,
        extractedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        needsReview: batchResult.averageConfidence < 0.8,
        reviewReasons: [],
      },
      status: batchResult.averageConfidence >= 0.8 ? 'verified' : 'pending',
    };
    nodes.push(dealNode);

    // Create document nodes
    const documentNodes = new Map<string, OntologyNode>();
    for (const doc of batchResult.documents) {
      const docNode: OntologyNode = {
        id: `doc-${doc.documentId}`,
        type: 'document',
        label: doc.documentName,
        properties: {
          documentType: doc.documentType,
          entityCount: doc.entities.length,
          processingTime: doc.processingTime,
        },
        metadata: {
          sources: [doc.documentName],
          confidence: doc.totalConfidence,
          extractedAt: doc.metadata.extractedAt,
          lastUpdated: new Date().toISOString(),
          needsReview: doc.warnings.length > 0,
          reviewReasons: doc.warnings,
        },
        status: doc.errors.length > 0 ? 'problem' : 
                doc.warnings.length > 0 ? 'pending' : 'verified',
      };
      nodes.push(docNode);
      documentNodes.set(doc.documentName, docNode);

      // Link document to deal
      edges.push({
        id: `edge-${docNode.id}-${dealNode.id}`,
        source: docNode.id,
        target: dealNode.id,
        type: 'references',
        label: 'part of deal',
        properties: {},
        confidence: 1.0,
        bidirectional: false,
      });
    }

    // Create entity nodes
    const entityNodes = new Map<string, OntologyNode>();
    const allEntities = batchResult.documents.flatMap(d => 
      d.entities.map(e => ({ ...e, documentName: d.documentName }))
    );

    for (const entity of allEntities) {
      const nodeType = entityTypeToNodeType(entity.type);
      const label = String(entity.fields.name?.value || entity.id);

      // Check for existing node with same name
      const existingNode = [...entityNodes.values()].find(n => 
        n.type === nodeType && n.label.toLowerCase() === label.toLowerCase()
      );

      if (existingNode) {
        // Merge properties
        existingNode.metadata.sources.push((entity as any).documentName);
        existingNode.metadata.confidence = Math.max(
          existingNode.metadata.confidence,
          entity.confidence
        );
        continue;
      }

      const node: OntologyNode = {
        id: generateNodeId(nodeType, entity),
        type: nodeType,
        label,
        properties: {
          ...Object.fromEntries(
            Object.entries(entity.fields).map(([k, v]) => [k, v.value])
          ),
        },
        metadata: {
          sources: [(entity as any).documentName],
          confidence: entity.confidence,
          extractedAt: new Date().toISOString(),
          lastUpdated: new Date().toISOString(),
          needsReview: entity.needsReview,
          reviewReasons: entity.reviewReasons,
        },
        status: determineNodeStatus(entity),
      };

      nodes.push(node);
      entityNodes.set(entity.id, node);

      // Link to source document
      const docNode = documentNodes.get((entity as any).documentName);
      if (docNode) {
        edges.push({
          id: `edge-${node.id}-${docNode.id}`,
          source: node.id,
          target: docNode.id,
          type: 'references',
          label: 'extracted from',
          properties: {},
          confidence: entity.confidence,
          bidirectional: false,
        });
      }

      // Update deal stats
      if (nodeType === 'stakeholder') {
        (dealNode.properties.stakeholderCount as number)++;
      }
      if (nodeType === 'payment' && entity.fields.amount) {
        (dealNode.properties.totalValue as number) += Number(entity.fields.amount.value);
      }
    }

    // Infer relationships using rules
    const nodeList = [...entityNodes.values()];
    const entityList = allEntities;

    for (const rule of RELATIONSHIP_RULES) {
      const sourceNodes = nodeList.filter(n => n.type === rule.sourceType);
      const targetNodes = nodeList.filter(n => n.type === rule.targetType);

      for (const sourceNode of sourceNodes) {
        const sourceEntity = entityList.find(e => 
          entityNodes.get(e.id)?.id === sourceNode.id
        );
        if (!sourceEntity) continue;

        for (const targetNode of targetNodes) {
          const targetEntity = entityList.find(e => 
            entityNodes.get(e.id)?.id === targetNode.id
          );
          if (!targetEntity) continue;

          if (rule.condition(sourceEntity, targetEntity)) {
            const confidence = rule.confidence(sourceEntity, targetEntity);
            
            // Check for duplicate edge
            const existingEdge = edges.find(e => 
              e.source === sourceNode.id && 
              e.target === targetNode.id && 
              e.type === rule.edgeType
            );
            
            if (!existingEdge) {
              edges.push({
                id: `edge-${sourceNode.id}-${targetNode.id}-${rule.edgeType}`,
                source: sourceNode.id,
                target: targetNode.id,
                type: rule.edgeType,
                label: rule.label,
                properties: {},
                confidence,
                bidirectional: false,
              });
            }
          }
        }
      }
    }

    // Add discrepancy nodes
    for (const discrepancy of batchResult.crossDocumentValidation.discrepancies) {
      const discNode: OntologyNode = {
        id: `disc-${discrepancy.id}`,
        type: 'discrepancy',
        label: discrepancy.description.slice(0, 50) + '...',
        properties: {
          type: discrepancy.type,
          severity: discrepancy.severity,
          description: discrepancy.description,
          suggestedResolution: discrepancy.suggestedResolution,
        },
        metadata: {
          sources: discrepancy.documents,
          confidence: 1.0,
          extractedAt: new Date().toISOString(),
          lastUpdated: new Date().toISOString(),
          needsReview: true,
          reviewReasons: ['Discrepancy requires resolution'],
        },
        status: discrepancy.severity === 'critical' ? 'blocked' : 'problem',
      };
      nodes.push(discNode);

      // Link discrepancy to affected entities
      for (const entityId of discrepancy.entities) {
        const entityNode = entityNodes.get(entityId);
        if (entityNode) {
          edges.push({
            id: `edge-${discNode.id}-${entityNode.id}`,
            source: discNode.id,
            target: entityNode.id,
            type: 'flagged_in',
            label: 'flags issue with',
            properties: { severity: discrepancy.severity },
            confidence: 1.0,
            bidirectional: false,
          });

          // If critical, add blocking edge
          if (discrepancy.severity === 'critical') {
            edges.push({
              id: `edge-${discNode.id}-${entityNode.id}-blocks`,
              source: discNode.id,
              target: entityNode.id,
              type: 'blocks',
              label: 'blocks',
              properties: {},
              confidence: 1.0,
              bidirectional: false,
            });
          }
        }
      }
    }

    // Calculate layout
    const layoutFunc = layoutType === 'hierarchical' 
      ? calculateHierarchicalLayout 
      : calculateForceDirectedLayout;
    
    const positions = layoutFunc(nodes, edges);
    
    nodes.forEach(node => {
      const pos = positions.get(node.id);
      if (pos) {
        node.position = pos;
      }
    });

    // Create graph
    const graph: OntologyGraph = {
      id: `graph-${Date.now()}`,
      name: dealName,
      nodes,
      edges,
      metadata: {
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        sourceDocuments: batchResult.documents.map(d => d.documentName),
        totalEntities: nodes.length,
        totalRelationships: edges.length,
        averageConfidence: batchResult.averageConfidence,
      },
    };

    return {
      graph,
      nodesCreated: nodes.length,
      edgesCreated: edges.length,
      nodesUpdated: 0,
      conflicts,
      warnings,
    };
  }

  /**
   * Update existing graph with new extraction results
   */
  updateGraph(
    existingGraph: OntologyGraph,
    newEntities: ExtractedEntity[],
    documentName: string
  ): PopulationResult {
    const nodes = [...existingGraph.nodes];
    const edges = [...existingGraph.edges];
    const conflicts: PopulationResult['conflicts'] = [];
    const warnings: string[] = [];
    let nodesCreated = 0;
    let nodesUpdated = 0;

    for (const entity of newEntities) {
      const nodeType = entityTypeToNodeType(entity.type);
      const label = String(entity.fields.name?.value || entity.id);

      // Find existing node
      const existingNode = nodes.find(n => 
        n.type === nodeType && n.label.toLowerCase() === label.toLowerCase()
      );

      if (existingNode) {
        // Update existing node
        nodesUpdated++;
        existingNode.metadata.sources.push(documentName);
        existingNode.metadata.lastUpdated = new Date().toISOString();

        // Check for conflicts
        for (const [fieldName, field] of Object.entries(entity.fields)) {
          const existingValue = existingNode.properties[fieldName];
          if (existingValue !== undefined && existingValue !== field.value) {
            conflicts.push({
              nodeId: existingNode.id,
              field: fieldName,
              existingValue,
              newValue: field.value,
              resolution: field.confidence > 0.9 ? 'updated' : 'manual_required',
            });

            if (field.confidence > 0.9) {
              existingNode.properties[fieldName] = field.value;
            }
          } else if (existingValue === undefined) {
            existingNode.properties[fieldName] = field.value;
          }
        }
      } else {
        // Create new node
        nodesCreated++;
        const newNode: OntologyNode = {
          id: generateNodeId(nodeType, entity),
          type: nodeType,
          label,
          properties: Object.fromEntries(
            Object.entries(entity.fields).map(([k, v]) => [k, v.value])
          ),
          metadata: {
            sources: [documentName],
            confidence: entity.confidence,
            extractedAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
            needsReview: entity.needsReview,
            reviewReasons: entity.reviewReasons,
          },
          status: determineNodeStatus(entity),
        };
        nodes.push(newNode);
      }
    }

    // Recalculate layout
    const positions = calculateHierarchicalLayout(nodes, edges);
    nodes.forEach(node => {
      const pos = positions.get(node.id);
      if (pos) node.position = pos;
    });

    const graph: OntologyGraph = {
      ...existingGraph,
      nodes,
      edges,
      metadata: {
        ...existingGraph.metadata,
        lastUpdated: new Date().toISOString(),
        sourceDocuments: [...existingGraph.metadata.sourceDocuments, documentName],
        totalEntities: nodes.length,
        totalRelationships: edges.length,
      },
    };

    return {
      graph,
      nodesCreated,
      edgesCreated: 0,
      nodesUpdated,
      conflicts,
      warnings,
    };
  }
}

// ============================================================================
// ONTOLOGY STORE
// ============================================================================

interface OntologyStoreState {
  graph: OntologyGraph | null;
  isPopulating: boolean;
  populationProgress: number;
  lastPopulationResult: PopulationResult | null;
  
  // Actions
  populateFromBatch: (batch: BatchExtractionResult, dealName?: string) => Promise<PopulationResult>;
  updateWithEntities: (entities: ExtractedEntity[], documentName: string) => Promise<PopulationResult>;
  clearGraph: () => void;
  updateNodeStatus: (nodeId: string, status: OntologyNode['status']) => void;
  addManualNode: (node: Omit<OntologyNode, 'id' | 'metadata'>) => void;
  addManualEdge: (edge: Omit<OntologyEdge, 'id'>) => void;
  removeNode: (nodeId: string) => void;
  removeEdge: (edgeId: string) => void;
}

export const useOntologyStore = create<OntologyStoreState>((set, get) => {
  const populator = new OntologyPopulator();

  return {
    graph: null,
    isPopulating: false,
    populationProgress: 0,
    lastPopulationResult: null,

    populateFromBatch: async (batch, dealName = 'Untitled Deal') => {
      set({ isPopulating: true, populationProgress: 0 });

      // Simulate progress
      const progressInterval = setInterval(() => {
        set(state => ({
          populationProgress: Math.min(state.populationProgress + 10, 90),
        }));
      }, 100);

      try {
        const result = populator.populateFromExtraction(batch, dealName);
        
        clearInterval(progressInterval);
        set({
          graph: result.graph,
          isPopulating: false,
          populationProgress: 100,
          lastPopulationResult: result,
        });

        return result;
      } catch (error) {
        clearInterval(progressInterval);
        set({ isPopulating: false, populationProgress: 0 });
        throw error;
      }
    },

    updateWithEntities: async (entities, documentName) => {
      const currentGraph = get().graph;
      if (!currentGraph) {
        throw new Error('No existing graph to update');
      }

      set({ isPopulating: true });

      try {
        const result = populator.updateGraph(currentGraph, entities, documentName);
        
        set({
          graph: result.graph,
          isPopulating: false,
          lastPopulationResult: result,
        });

        return result;
      } catch (error) {
        set({ isPopulating: false });
        throw error;
      }
    },

    clearGraph: () => {
      set({
        graph: null,
        lastPopulationResult: null,
        populationProgress: 0,
      });
    },

    updateNodeStatus: (nodeId, status) => {
      set(state => {
        if (!state.graph) return state;

        return {
          graph: {
            ...state.graph,
            nodes: state.graph.nodes.map(node =>
              node.id === nodeId ? { ...node, status } : node
            ),
          },
        };
      });
    },

    addManualNode: (nodeData) => {
      set(state => {
        if (!state.graph) return state;

        const newNode: OntologyNode = {
          ...nodeData,
          id: `manual-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          metadata: {
            sources: ['manual'],
            confidence: 1.0,
            extractedAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
            needsReview: false,
            reviewReasons: [],
          },
        };

        return {
          graph: {
            ...state.graph,
            nodes: [...state.graph.nodes, newNode],
            metadata: {
              ...state.graph.metadata,
              totalEntities: state.graph.metadata.totalEntities + 1,
              lastUpdated: new Date().toISOString(),
            },
          },
        };
      });
    },

    addManualEdge: (edgeData) => {
      set(state => {
        if (!state.graph) return state;

        const newEdge: OntologyEdge = {
          ...edgeData,
          id: `edge-manual-${Date.now()}`,
        };

        return {
          graph: {
            ...state.graph,
            edges: [...state.graph.edges, newEdge],
            metadata: {
              ...state.graph.metadata,
              totalRelationships: state.graph.metadata.totalRelationships + 1,
              lastUpdated: new Date().toISOString(),
            },
          },
        };
      });
    },

    removeNode: (nodeId) => {
      set(state => {
        if (!state.graph) return state;

        return {
          graph: {
            ...state.graph,
            nodes: state.graph.nodes.filter(n => n.id !== nodeId),
            edges: state.graph.edges.filter(e => 
              e.source !== nodeId && e.target !== nodeId
            ),
            metadata: {
              ...state.graph.metadata,
              lastUpdated: new Date().toISOString(),
            },
          },
        };
      });
    },

    removeEdge: (edgeId) => {
      set(state => {
        if (!state.graph) return state;

        return {
          graph: {
            ...state.graph,
            edges: state.graph.edges.filter(e => e.id !== edgeId),
            metadata: {
              ...state.graph.metadata,
              lastUpdated: new Date().toISOString(),
            },
          },
        };
      });
    },
  };
});

// Export singleton
export const ontologyPopulator = new OntologyPopulator();

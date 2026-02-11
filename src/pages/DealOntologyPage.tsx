/**
 * Deal Ontology Page - The "God View"
 * Full-page interactive knowledge graph for deal relationships
 */

import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { DealOntologyView } from '../components/deal-graph/DealOntologyView';
import { ArrowLeft, Sparkles } from 'lucide-react';

const DealOntologyPage: React.FC = () => {
  const { dealId } = useParams<{ dealId?: string }>();
  
  return (
    <div className="h-screen flex flex-col bg-zinc-950">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center gap-4">
          <Link
            to={dealId ? `/deal-command/${dealId}` : '/deal-command'}
            className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            <span className="text-lg font-semibold text-zinc-100">Deal Ontology</span>
          </div>
          <span className="text-sm text-zinc-500">The God View</span>
        </div>
        
        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-500">
            Click any node to explore • Hover for relationships • Filter by type
          </span>
        </div>
      </div>
      
      {/* Graph */}
      <div className="flex-1">
        <DealOntologyView dealId={dealId} />
      </div>
    </div>
  );
};

export default DealOntologyPage;

import React from 'react';
import { DealOntologyKnowledgeGraph } from './DealOntologyKnowledgeGraph';

interface DealOntologyCoverProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onNavigate?: (section: string) => void;
}

export const DealOntologyCover: React.FC<DealOntologyCoverProps> = (props) => {
  return <DealOntologyKnowledgeGraph {...props} />;
};

export default DealOntologyCover;

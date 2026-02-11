/**
 * Stakeholder Portal Page
 * Public-facing page for stakeholders to submit wire instructions
 */

import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { StakeholderCollectionPortal } from '@/components/stakeholder-portal';

const StakeholderPortalPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  
  // Get parameters from URL
  const dealName = searchParams.get('deal') || 'Deal';
  const stakeholderName = searchParams.get('name') || '';
  const token = searchParams.get('token'); // For secure access
  
  const handleSubmit = async (data: any) => {
    // In production, this would send to your API
    console.log('Submitting wire instructions:', data);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // The portal component handles success state internally
  };
  
  return (
    <StakeholderCollectionPortal
      dealName={dealName}
      stakeholderName={stakeholderName}
      onSubmit={handleSubmit}
    />
  );
};

export default StakeholderPortalPage;

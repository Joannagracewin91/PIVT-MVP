/**
 * PIVT Collection Page
 * Premium stakeholder-facing wire instruction collection
 */

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PremiumCollectionForm } from '../components/stakeholder-portal/StakeholderPortalPremium';

const CollectPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [isValidToken, setIsValidToken] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [dealInfo, setDealInfo] = useState({
    dealName: 'TechCorp Acquisition',
    stakeholderName: '',
  });
  
  const token = searchParams.get('token');
  const dealName = searchParams.get('deal');
  const name = searchParams.get('name');
  
  useEffect(() => {
    // Simulate token validation
    const validateToken = async () => {
      setIsLoading(true);
      
      // In production, this would validate against backend
      await new Promise(resolve => setTimeout(resolve, 500));
      
      if (token) {
        // Token exists - validate it
        setIsValidToken(true);
        setDealInfo({
          dealName: dealName || 'TechCorp Acquisition',
          stakeholderName: name || '',
        });
      } else if (dealName) {
        // No token but deal name provided (demo mode)
        setIsValidToken(true);
        setDealInfo({
          dealName,
          stakeholderName: name || '',
        });
      } else {
        // Demo mode - allow access
        setIsValidToken(true);
      }
      
      setIsLoading(false);
    };
    
    validateToken();
  }, [token, dealName, name]);
  
  const handleSubmit = async (data: any) => {
    console.log('Submission data:', data);
    // In production, this would POST to backend
    await new Promise(resolve => setTimeout(resolve, 1500));
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }
  
  if (!isValidToken) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-zinc-900 rounded-2xl border border-zinc-800 p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-zinc-100 mb-2">Link Expired or Invalid</h1>
          <p className="text-zinc-400 mb-6">
            This collection link has expired or is no longer valid. Please contact your deal administrator for a new link.
          </p>
          <a
            href="/"
            className="inline-block px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium transition-colors"
          >
            Return Home
          </a>
        </div>
      </div>
    );
  }
  
  return (
    <PremiumCollectionForm
      dealName={dealInfo.dealName}
      stakeholderName={dealInfo.stakeholderName}
      token={token || undefined}
      onSubmit={handleSubmit}
    />
  );
};

export default CollectPage;

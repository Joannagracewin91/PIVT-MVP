/**
 * PIVT 2.0 Ontology Page
 * The main ontology-first interface with back navigation to PIVT Complete
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';

// Simple fallback component for debugging
const SimpleFallback: React.FC = () => {
  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      background: '#0A0A0B',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      color: 'white',
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      <h1 style={{ fontSize: 32, marginBottom: 16 }}>PIVT 2.0 Ontology</h1>
      <p style={{ color: '#888', marginBottom: 24 }}>Loading graph interface...</p>
      <div style={{
        width: 200,
        height: 4,
        background: '#222',
        borderRadius: 2,
        overflow: 'hidden',
      }}>
        <div style={{
          width: '60%',
          height: '100%',
          background: 'linear-gradient(90deg, #3B82F6, #8B5CF6)',
          animation: 'pulse 1.5s ease-in-out infinite',
        }} />
      </div>
    </div>
  );
};

// Back button component
const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  return (
    <button
      onClick={onClick}
      style={{
        position: 'fixed',
        top: 16,
        left: 16,
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '10px 16px',
        background: 'rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.15)',
        borderRadius: 12,
        color: '#fff',
        fontSize: 14,
        fontWeight: 500,
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.25)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
      }}
    >
      <ArrowLeft size={18} />
      <span>Back to PIVT</span>
    </button>
  );
};

// Mode indicator showing current view
const ModeIndicator: React.FC = () => {
  return (
    <div
      style={{
        position: 'fixed',
        top: 16,
        right: 16,
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 14px',
        background: 'rgba(5, 244, 183, 0.1)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(5, 244, 183, 0.2)',
        borderRadius: 10,
        color: '#05F4B7',
        fontSize: 12,
        fontWeight: 500,
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <Layers size={14} />
      <span>Full Ontology View</span>
    </div>
  );
};

// Lazy load the heavy OntologyCanvas component
const OntologyCanvas = React.lazy(() => 
  import('@/lib/ontology-ui').then(module => ({ default: module.OntologyCanvas }))
);

const Ontology: React.FC = () => {
  const navigate = useNavigate();
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Handle back navigation - go to PIVT with glass mode
  const handleBack = () => {
    navigate('/pivt?mode=glass');
  };

  // Keyboard shortcut for back navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape key to go back
      if (e.key === 'Escape') {
        handleBack();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    // Add error boundary effect
    const handleError = (event: ErrorEvent) => {
      console.error('Ontology page error:', event.error);
      setHasError(true);
      setErrorMessage(event.message || 'Unknown error');
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  if (hasError) {
    return (
      <div style={{
        width: '100vw',
        height: '100vh',
        background: '#0A0A0B',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        color: 'white',
        fontFamily: 'Inter, system-ui, sans-serif',
        padding: 40,
      }}>
        <h1 style={{ fontSize: 32, marginBottom: 16, color: '#EF4444' }}>Error Loading Ontology</h1>
        <p style={{ color: '#888', marginBottom: 24, textAlign: 'center', maxWidth: 500 }}>
          {errorMessage}
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button 
            onClick={handleBack}
            style={{
              padding: '12px 24px',
              background: 'transparent',
              color: 'white',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            ← Back to PIVT
          </button>
          <button 
            onClick={() => window.location.reload()}
            style={{
              padding: '12px 24px',
              background: '#3B82F6',
              color: 'white',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <BackButton onClick={handleBack} />
      <ModeIndicator />
      <React.Suspense fallback={<SimpleFallback />}>
        <OntologyCanvas />
      </React.Suspense>
    </div>
  );
};

export default Ontology;

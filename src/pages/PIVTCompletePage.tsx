import React from 'react';
import { ViewModeProvider } from '@/contexts/ViewModeContext';
import { PIVTCompleteUnified } from '@/components/pivt-complete';

/**
 * PIVT Complete Page
 * 
 * Full-featured disbursement platform with unified dual-mode interface.
 * Cover Mode and Glass Mode are now ONE connected system with:
 * - Single source of truth (Zustand store)
 * - Seamless toggle transition with context preservation
 * - Navigation sync between modes
 * - Entity selection sync
 * - URL structure preserves mode AND context
 * 
 * Keyboard shortcuts:
 * - ⌘K / Ctrl+K: Global search
 * - ⌘G / Ctrl+G: Toggle Cover/Glass mode
 * - ⌘O / Ctrl+O: Open full ontology view
 */
const PIVTCompletePage: React.FC = () => {
  return (
    <ViewModeProvider>
      <PIVTCompleteUnified />
    </ViewModeProvider>
  );
};

export default PIVTCompletePage;

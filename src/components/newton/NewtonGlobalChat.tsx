/**
 * NEWTON Global Chat Integration
 * Adds NEWTON AI chat to any page with a floating button
 */

import React, { useState, useEffect } from 'react';
import { NewtonChatPanel, NewtonChatButton } from './NewtonChatPanel';

interface NewtonGlobalChatProps {
  defaultOpen?: boolean;
}

export const NewtonGlobalChat: React.FC<NewtonGlobalChatProps> = ({
  defaultOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isMinimized, setIsMinimized] = useState(false);

  // Keyboard shortcut to toggle chat (Cmd/Ctrl + J)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'j') {
        e.preventDefault();
        setIsOpen(prev => !prev);
        setIsMinimized(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      {!isOpen && (
        <NewtonChatButton 
          onClick={() => {
            setIsOpen(true);
            setIsMinimized(false);
          }}
        />
      )}
      
      <NewtonChatPanel
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onMinimize={() => setIsMinimized(!isMinimized)}
        isMinimized={isMinimized}
      />
    </>
  );
};

export default NewtonGlobalChat;

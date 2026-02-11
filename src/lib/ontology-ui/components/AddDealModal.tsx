/**
 * Add Deal Modal
 * 
 * Educational interface for creating new deals with KYC and Waterfall setup
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Building2, Users, FileCheck, Workflow, ArrowRight, Check } from 'lucide-react';
import { useOntologyGraphStore, StakeholderRole } from '../ontology-graph-store';
import { colors, typography, effects } from '../design-tokens';

interface AddDealModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Step = 'deal' | 'stakeholders' | 'kyc' | 'waterfall' | 'review';

interface StakeholderInput {
  name: string;
  role: StakeholderRole;
}

export const AddDealModal: React.FC<AddDealModalProps> = ({ isOpen, onClose }) => {
  const [step, setStep] = useState<Step>('deal');
  const [dealName, setDealName] = useState('');
  const [dealValue, setDealValue] = useState('');
  const [stakeholders, setStakeholders] = useState<StakeholderInput[]>([
    { name: '', role: 'buyer' },
    { name: '', role: 'seller' },
  ]);
  const [enableKYC, setEnableKYC] = useState(true);
  const [enableWaterfall, setEnableWaterfall] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  
  const { addNewDeal, addStakeholderToDeal, initializeKYCForStakeholder, createWaterfallForDeal } = useOntologyGraphStore();
  
  const steps: { key: Step; label: string; icon: React.ReactNode }[] = [
    { key: 'deal', label: 'Deal Info', icon: <Building2 size={16} /> },
    { key: 'stakeholders', label: 'Stakeholders', icon: <Users size={16} /> },
    { key: 'kyc', label: 'KYC Setup', icon: <FileCheck size={16} /> },
    { key: 'waterfall', label: 'Waterfall', icon: <Workflow size={16} /> },
    { key: 'review', label: 'Review', icon: <Check size={16} /> },
  ];
  
  const currentStepIndex = steps.findIndex(s => s.key === step);
  
  const addStakeholder = () => {
    setStakeholders([...stakeholders, { name: '', role: 'investor' }]);
  };
  
  const updateStakeholder = (index: number, field: 'name' | 'role', value: string) => {
    const updated = [...stakeholders];
    if (field === 'role') {
      updated[index].role = value as StakeholderRole;
    } else {
      updated[index].name = value;
    }
    setStakeholders(updated);
  };
  
  const removeStakeholder = (index: number) => {
    if (stakeholders.length > 2) {
      setStakeholders(stakeholders.filter((_, i) => i !== index));
    }
  };
  
  const handleCreate = async () => {
    setIsCreating(true);
    
    try {
      // Create deal
      const dealId = addNewDeal(dealName, parseFloat(dealValue) * 1000000);
      
      // Add stakeholders
      const stakeholderIds: string[] = [];
      for (const s of stakeholders.filter(s => s.name)) {
        const id = addStakeholderToDeal(dealId, s.name, s.role);
        stakeholderIds.push(id);
      }
      
      // Initialize KYC for each stakeholder
      if (enableKYC) {
        for (const id of stakeholderIds) {
          initializeKYCForStakeholder(id);
        }
      }
      
      // Create waterfall
      if (enableWaterfall) {
        createWaterfallForDeal(dealId);
      }
      
      // Close modal
      setTimeout(() => {
        setIsCreating(false);
        onClose();
        // Reset form
        setStep('deal');
        setDealName('');
        setDealValue('');
        setStakeholders([{ name: '', role: 'buyer' }, { name: '', role: 'seller' }]);
      }, 500);
    } catch (error) {
      console.error('Error creating deal:', error);
      setIsCreating(false);
    }
  };
  
  const canProceed = () => {
    switch (step) {
      case 'deal':
        return dealName.length > 0 && dealValue.length > 0;
      case 'stakeholders':
        return stakeholders.filter(s => s.name).length >= 2;
      case 'kyc':
      case 'waterfall':
      case 'review':
        return true;
      default:
        return false;
    }
  };
  
  const nextStep = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setStep(steps[nextIndex].key);
    }
  };
  
  const prevStep = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setStep(steps[prevIndex].key);
    }
  };
  
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.8)',
              backdropFilter: 'blur(8px)',
              zIndex: 100,
            }}
          />
          
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '90%',
              maxWidth: 600,
              maxHeight: '90vh',
              background: colors.surface.card,
              borderRadius: 16,
              border: `1px solid ${colors.border.subtle}`,
              boxShadow: effects.shadows.xl,
              zIndex: 101,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: `1px solid ${colors.border.subtle}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <div>
                <h2 style={{ ...typography.headline, color: colors.text.primary, margin: 0 }}>
                  Create New Deal
                </h2>
                <p style={{ ...typography.caption, color: colors.text.tertiary, margin: '4px 0 0' }}>
                  Set up deal structure with KYC and waterfall
                </p>
              </div>
              <button
                onClick={onClose}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: colors.text.secondary,
                  cursor: 'pointer',
                  padding: 8,
                  borderRadius: 8,
                }}
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Progress Steps */}
            <div style={{
              padding: '16px 24px',
              borderBottom: `1px solid ${colors.border.subtle}`,
              display: 'flex',
              gap: 8,
            }}>
              {steps.map((s, i) => (
                <div
                  key={s.key}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: i <= currentStepIndex ? colors.accent.blue : colors.surface.elevated,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: i <= currentStepIndex ? '#fff' : colors.text.tertiary,
                    fontSize: 12,
                    fontWeight: 600,
                  }}>
                    {i < currentStepIndex ? <Check size={14} /> : s.icon}
                  </div>
                  <span style={{
                    ...typography.caption,
                    color: i <= currentStepIndex ? colors.text.primary : colors.text.tertiary,
                    display: i === currentStepIndex ? 'block' : 'none',
                  }}>
                    {s.label}
                  </span>
                  {i < steps.length - 1 && (
                    <div style={{
                      flex: 1,
                      height: 2,
                      background: i < currentStepIndex ? colors.accent.blue : colors.border.subtle,
                      marginLeft: 8,
                    }} />
                  )}
                </div>
              ))}
            </div>
            
            {/* Content */}
            <div style={{
              flex: 1,
              padding: 24,
              overflowY: 'auto',
            }}>
              <AnimatePresence mode="wait">
                {step === 'deal' && (
                  <motion.div
                    key="deal"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div style={{ marginBottom: 24 }}>
                      <label style={{ ...typography.footnote, color: colors.text.secondary, display: 'block', marginBottom: 8 }}>
                        DEAL NAME
                      </label>
                      <input
                        type="text"
                        value={dealName}
                        onChange={(e) => setDealName(e.target.value)}
                        placeholder="e.g., TechCorp Acquisition"
                        style={{
                          width: '100%',
                          padding: '12px 16px',
                          background: colors.surface.elevated,
                          border: `1px solid ${colors.border.subtle}`,
                          borderRadius: 8,
                          color: colors.text.primary,
                          fontSize: 16,
                          outline: 'none',
                        }}
                      />
                    </div>
                    
                    <div>
                      <label style={{ ...typography.footnote, color: colors.text.secondary, display: 'block', marginBottom: 8 }}>
                        DEAL VALUE (MILLIONS USD)
                      </label>
                      <div style={{ position: 'relative' }}>
                        <span style={{
                          position: 'absolute',
                          left: 16,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: colors.text.tertiary,
                        }}>$</span>
                        <input
                          type="number"
                          value={dealValue}
                          onChange={(e) => setDealValue(e.target.value)}
                          placeholder="50"
                          style={{
                            width: '100%',
                            padding: '12px 16px 12px 32px',
                            background: colors.surface.elevated,
                            border: `1px solid ${colors.border.subtle}`,
                            borderRadius: 8,
                            color: colors.text.primary,
                            fontSize: 16,
                            outline: 'none',
                          }}
                        />
                        <span style={{
                          position: 'absolute',
                          right: 16,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: colors.text.tertiary,
                        }}>M</span>
                      </div>
                    </div>
                    
                    <div style={{
                      marginTop: 24,
                      padding: 16,
                      background: `${colors.accent.blue}10`,
                      borderRadius: 8,
                      border: `1px solid ${colors.accent.blue}30`,
                    }}>
                      <p style={{ ...typography.caption, color: colors.accent.blue, margin: 0 }}>
                        💡 The deal will be created as the central node in the ontology graph, with all stakeholders, KYC bundles, and waterfall tranches connected to it.
                      </p>
                    </div>
                  </motion.div>
                )}
                
                {step === 'stakeholders' && (
                  <motion.div
                    key="stakeholders"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <p style={{ ...typography.body, color: colors.text.secondary, marginBottom: 16 }}>
                      Add the parties involved in this deal. Each stakeholder will have their own KYC verification flow.
                    </p>
                    
                    {stakeholders.map((s, i) => (
                      <div key={i} style={{
                        display: 'flex',
                        gap: 12,
                        marginBottom: 12,
                      }}>
                        <input
                          type="text"
                          value={s.name}
                          onChange={(e) => updateStakeholder(i, 'name', e.target.value)}
                          placeholder="Stakeholder name"
                          style={{
                            flex: 1,
                            padding: '10px 14px',
                            background: colors.surface.elevated,
                            border: `1px solid ${colors.border.subtle}`,
                            borderRadius: 8,
                            color: colors.text.primary,
                            fontSize: 14,
                            outline: 'none',
                          }}
                        />
                        <select
                          value={s.role}
                          onChange={(e) => updateStakeholder(i, 'role', e.target.value)}
                          style={{
                            width: 140,
                            padding: '10px 14px',
                            background: colors.surface.elevated,
                            border: `1px solid ${colors.border.subtle}`,
                            borderRadius: 8,
                            color: colors.text.primary,
                            fontSize: 14,
                            outline: 'none',
                          }}
                        >
                          <option value="buyer">Buyer</option>
                          <option value="seller">Seller</option>
                          <option value="lender">Lender</option>
                          <option value="investor">Investor</option>
                          <option value="escrow_agent">Escrow Agent</option>
                          <option value="counsel">Counsel</option>
                          <option value="advisor">Advisor</option>
                        </select>
                        {stakeholders.length > 2 && (
                          <button
                            onClick={() => removeStakeholder(i)}
                            style={{
                              padding: '10px',
                              background: 'transparent',
                              border: `1px solid ${colors.border.subtle}`,
                              borderRadius: 8,
                              color: colors.text.tertiary,
                              cursor: 'pointer',
                            }}
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                    
                    <button
                      onClick={addStakeholder}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 16px',
                        background: 'transparent',
                        border: `1px dashed ${colors.border.subtle}`,
                        borderRadius: 8,
                        color: colors.text.secondary,
                        cursor: 'pointer',
                        width: '100%',
                        justifyContent: 'center',
                        marginTop: 8,
                      }}
                    >
                      <Plus size={16} />
                      Add Stakeholder
                    </button>
                  </motion.div>
                )}
                
                {step === 'kyc' && (
                  <motion.div
                    key="kyc"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div style={{
                      padding: 20,
                      background: colors.surface.elevated,
                      borderRadius: 12,
                      border: `1px solid ${colors.border.subtle}`,
                      marginBottom: 16,
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <FileCheck size={24} color={colors.accent.amber} />
                          <div>
                            <h3 style={{ ...typography.subheadline, color: colors.text.primary, margin: 0 }}>
                              KYC Verification
                            </h3>
                            <p style={{ ...typography.caption, color: colors.text.tertiary, margin: 0 }}>
                              Know Your Customer compliance checks
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setEnableKYC(!enableKYC)}
                          style={{
                            width: 48,
                            height: 28,
                            borderRadius: 14,
                            background: enableKYC ? colors.accent.green : colors.surface.card,
                            border: `1px solid ${enableKYC ? colors.accent.green : colors.border.subtle}`,
                            cursor: 'pointer',
                            position: 'relative',
                            transition: 'all 0.2s',
                          }}
                        >
                          <div style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: '#fff',
                            position: 'absolute',
                            top: 2,
                            left: enableKYC ? 23 : 2,
                            transition: 'left 0.2s',
                          }} />
                        </button>
                      </div>
                      
                      {enableKYC && (
                        <div style={{
                          marginTop: 16,
                          padding: 12,
                          background: colors.surface.card,
                          borderRadius: 8,
                        }}>
                          <p style={{ ...typography.caption, color: colors.text.secondary, margin: '0 0 8px' }}>
                            Each stakeholder will receive a KYC bundle with:
                          </p>
                          <ul style={{ margin: 0, paddingLeft: 20, color: colors.text.tertiary, fontSize: 13 }}>
                            <li>ID Verification</li>
                            <li>Accreditation Check</li>
                            <li>OFAC Screening</li>
                            <li>Bank Verification</li>
                          </ul>
                        </div>
                      )}
                    </div>
                    
                    <div style={{
                      padding: 16,
                      background: `${colors.accent.amber}10`,
                      borderRadius: 8,
                      border: `1px solid ${colors.accent.amber}30`,
                    }}>
                      <p style={{ ...typography.caption, color: colors.accent.amber, margin: 0 }}>
                        🔗 KYC completion will automatically unlock payment eligibility in the waterfall distribution.
                      </p>
                    </div>
                  </motion.div>
                )}
                
                {step === 'waterfall' && (
                  <motion.div
                    key="waterfall"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div style={{
                      padding: 20,
                      background: colors.surface.elevated,
                      borderRadius: 12,
                      border: `1px solid ${colors.border.subtle}`,
                      marginBottom: 16,
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <Workflow size={24} color={colors.accent.purple} />
                          <div>
                            <h3 style={{ ...typography.subheadline, color: colors.text.primary, margin: 0 }}>
                              Payment Waterfall
                            </h3>
                            <p style={{ ...typography.caption, color: colors.text.tertiary, margin: 0 }}>
                              Priority-based fund distribution
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setEnableWaterfall(!enableWaterfall)}
                          style={{
                            width: 48,
                            height: 28,
                            borderRadius: 14,
                            background: enableWaterfall ? colors.accent.green : colors.surface.card,
                            border: `1px solid ${enableWaterfall ? colors.accent.green : colors.border.subtle}`,
                            cursor: 'pointer',
                            position: 'relative',
                            transition: 'all 0.2s',
                          }}
                        >
                          <div style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: '#fff',
                            position: 'absolute',
                            top: 2,
                            left: enableWaterfall ? 23 : 2,
                            transition: 'left 0.2s',
                          }} />
                        </button>
                      </div>
                      
                      {enableWaterfall && (
                        <div style={{
                          marginTop: 16,
                          padding: 12,
                          background: colors.surface.card,
                          borderRadius: 8,
                        }}>
                          <p style={{ ...typography.caption, color: colors.text.secondary, margin: '0 0 8px' }}>
                            Default waterfall structure:
                          </p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {[
                              { priority: 1, name: 'Transaction Expenses', percent: '1%' },
                              { priority: 2, name: 'Secured Debt', percent: '40%' },
                              { priority: 3, name: 'Seller Payment', percent: '50%' },
                              { priority: 4, name: 'Investor Returns', percent: '9%' },
                            ].map((t) => (
                              <div key={t.priority} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                padding: '8px 12px',
                                background: colors.surface.elevated,
                                borderRadius: 6,
                              }}>
                                <span style={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: '50%',
                                  background: colors.accent.purple,
                                  color: '#fff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 12,
                                  fontWeight: 600,
                                }}>
                                  {t.priority}
                                </span>
                                <span style={{ flex: 1, ...typography.caption, color: colors.text.primary }}>
                                  {t.name}
                                </span>
                                <span style={{ ...typography.caption, color: colors.text.tertiary }}>
                                  {t.percent}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
                
                {step === 'review' && (
                  <motion.div
                    key="review"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <h3 style={{ ...typography.subheadline, color: colors.text.primary, marginBottom: 16 }}>
                      Review Deal Structure
                    </h3>
                    
                    <div style={{
                      padding: 16,
                      background: colors.surface.elevated,
                      borderRadius: 12,
                      marginBottom: 16,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                        <span style={{ ...typography.caption, color: colors.text.tertiary }}>Deal Name</span>
                        <span style={{ ...typography.body, color: colors.text.primary }}>{dealName}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                        <span style={{ ...typography.caption, color: colors.text.tertiary }}>Deal Value</span>
                        <span style={{ ...typography.body, color: colors.accent.green }}>${dealValue}M</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                        <span style={{ ...typography.caption, color: colors.text.tertiary }}>Stakeholders</span>
                        <span style={{ ...typography.body, color: colors.text.primary }}>{stakeholders.filter(s => s.name).length}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                        <span style={{ ...typography.caption, color: colors.text.tertiary }}>KYC Verification</span>
                        <span style={{ ...typography.body, color: enableKYC ? colors.accent.green : colors.text.tertiary }}>
                          {enableKYC ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ ...typography.caption, color: colors.text.tertiary }}>Payment Waterfall</span>
                        <span style={{ ...typography.body, color: enableWaterfall ? colors.accent.green : colors.text.tertiary }}>
                          {enableWaterfall ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                    
                    <div style={{
                      padding: 16,
                      background: `${colors.accent.green}10`,
                      borderRadius: 8,
                      border: `1px solid ${colors.accent.green}30`,
                    }}>
                      <p style={{ ...typography.caption, color: colors.accent.green, margin: 0 }}>
                        ✓ Ready to create. The deal will appear in the ontology graph with all connected entities.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            {/* Footer */}
            <div style={{
              padding: '16px 24px',
              borderTop: `1px solid ${colors.border.subtle}`,
              display: 'flex',
              justifyContent: 'space-between',
            }}>
              <button
                onClick={prevStep}
                disabled={currentStepIndex === 0}
                style={{
                  padding: '10px 20px',
                  background: 'transparent',
                  border: `1px solid ${colors.border.subtle}`,
                  borderRadius: 8,
                  color: currentStepIndex === 0 ? colors.text.tertiary : colors.text.secondary,
                  cursor: currentStepIndex === 0 ? 'not-allowed' : 'pointer',
                  fontSize: 14,
                  fontWeight: 500,
                }}
              >
                Back
              </button>
              
              {step === 'review' ? (
                <button
                  onClick={handleCreate}
                  disabled={isCreating}
                  style={{
                    padding: '10px 24px',
                    background: colors.accent.green,
                    border: 'none',
                    borderRadius: 8,
                    color: '#fff',
                    cursor: isCreating ? 'not-allowed' : 'pointer',
                    fontSize: 14,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    opacity: isCreating ? 0.7 : 1,
                  }}
                >
                  {isCreating ? 'Creating...' : 'Create Deal'}
                  {!isCreating && <Check size={16} />}
                </button>
              ) : (
                <button
                  onClick={nextStep}
                  disabled={!canProceed()}
                  style={{
                    padding: '10px 24px',
                    background: canProceed() ? colors.accent.blue : colors.surface.elevated,
                    border: 'none',
                    borderRadius: 8,
                    color: canProceed() ? '#fff' : colors.text.tertiary,
                    cursor: canProceed() ? 'pointer' : 'not-allowed',
                    fontSize: 14,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  Continue
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default AddDealModal;

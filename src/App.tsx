import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppModeProvider } from "@/contexts/AppModeContext";
import { DealProvider } from "@/contexts/DealContext";
import { DemoProvider } from "@/contexts/DemoContext";

// Loading component for Suspense fallback
const PageLoader = () => (
  <div className="min-h-screen bg-black flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      <span className="text-gray-400 text-sm">Loading...</span>
    </div>
  </div>
);

// Core shell - loaded immediately (small)
const AppShell = lazy(() => import("@/components/shell/AppShell").then(m => ({ default: m.AppShell })));

// Critical path - Main platform page (loaded first) with error handling
const PIVTCompletePage = lazy(() => 
  import("./pages/PIVTCompletePage").catch((error) => {
    console.error('[PIVT] Failed to load PIVTCompletePage:', error);
    return import("./pages/NotFound");
  })
);
const PIVTGlass2 = lazy(() => 
  import("./pages/PIVTGlass2").catch((error) => {
    console.error('[PIVT] Failed to load PIVTGlass2:', error);
    return import("./pages/NotFound");
  })
);

// Auth pages - small, load quickly
const Auth = lazy(() => import("./pages/Auth"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const InviteAccept = lazy(() => import("./pages/InviteAccept"));

// Landing & Marketing
const LandingPage = lazy(() => import("./pages/LandingPage"));

// Trial & Onboarding
const TrialSignup = lazy(() => import("./pages/trial/TrialSignup"));
const TrialWizard = lazy(() => import("./pages/trial/TrialWizard"));
const TrialDemo = lazy(() => import("./pages/trial/TrialDemo"));
const KYCOnboarding = lazy(() => import("./pages/KYCOnboarding"));
const SetupDemo = lazy(() => import("./pages/SetupDemo"));
const CollectPage = lazy(() => import("./pages/CollectPage"));
const CollectionAdminPage = lazy(() => import("./pages/CollectionAdminPage"));

// SMB Edition
const SMBLanding = lazy(() => import("./pages/smb").then(m => ({ default: m.SMBLanding })));
const SMBDashboard = lazy(() => import("./pages/smb").then(m => ({ default: m.SMBDashboard })));
const SMBDealDetail = lazy(() => import("./pages/smb").then(m => ({ default: m.SMBDealDetail })));
const SMBAuth = lazy(() => import("./pages/smb").then(m => ({ default: m.SMBAuth })));

// Demo pages
const Demo = lazy(() => import("./pages/Demo"));
const DemoMode = lazy(() => import("./pages/DemoMode"));
const LiveDemo = lazy(() => import("./pages/demo/LiveDemo").then(m => ({ default: m.LiveDemo })));
const DemoDashboard = lazy(() => import("./pages/DemoDashboard").then(m => ({ default: m.DemoDashboard })));
const DemoLiveRealtime = lazy(() => import("./pages/DemoLive"));

// Core app pages
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Deals = lazy(() => import("./pages/Deals"));
const NewDeal = lazy(() => import("./pages/NewDeal"));
const DealDetail = lazy(() => import("./pages/DealDetail"));
const Waterfall = lazy(() => import("./pages/Waterfall"));
const Payments = lazy(() => import("./pages/Payments"));
const PaymentExecution = lazy(() => import("./pages/PaymentExecution"));
const PaymentAnalytics = lazy(() => import("./pages/PaymentAnalytics"));
const KYC = lazy(() => import("./pages/KYC"));
const DealKYC = lazy(() => import("./pages/DealKYC"));
const Liquidity = lazy(() => import("./pages/Liquidity"));
const Audit = lazy(() => import("./pages/Audit"));
const Messages = lazy(() => import("./pages/Messages"));
const RecipientDashboard = lazy(() => import("./pages/RecipientDashboard"));
const Disbursement = lazy(() => import("./pages/Disbursement"));

// Heavy pages - load on demand
const Newton = lazy(() => import("./pages/Newton"));
const Agents = lazy(() => import("./pages/Agents"));
const AgentBuilder = lazy(() => import("./pages/AgentBuilder"));
const DocumentIngestion = lazy(() => import("./pages/DocumentIngestion"));
const CommandCenter = lazy(() => import("./pages/CommandCenter"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Closing OS
const ClosingOS = lazy(() => import("./pages/ClosingOS").then(m => ({ default: m.ClosingOS })));
const ClosingOSDealView = lazy(() => import("./pages/ClosingOSDealView").then(m => ({ default: m.ClosingOSDealView })));
const ClosingCenter = lazy(() => import("./pages/ClosingCenter"));
const ClosingCenterV2 = lazy(() => import("./pages/ClosingCenterV2"));
const ClosingCommandCenter = lazy(() => import("./pages/ClosingCommandCenter"));

// Intelligence & Ontology (heavy visualization)
const DealIntelligence = lazy(() => import("./pages/DealIntelligence"));
const Ontology = lazy(() => import("./pages/Ontology"));
const OntologyEnhanced = lazy(() => import("./pages/OntologyEnhanced"));
const FullOntology = lazy(() => import("./pages/FullOntology"));
const DealOntologyPage = lazy(() => import("./pages/DealOntologyPage"));
const DealCommandCenterPage = lazy(() => import("./pages/DealCommandCenterPage"));
const ExtractionResults = lazy(() => import("./pages/ExtractionResults"));

// Portfolio & Reports
const Portfolio = lazy(() => import("./pages/Portfolio"));
const LPReports = lazy(() => import("./pages/LPReports"));
const Reports = lazy(() => import("./pages/Reports"));
const CompanyXRay = lazy(() => import("./pages/CompanyXRay"));
const InsightsBuilder = lazy(() => import("./pages/InsightsBuilder"));

// Platform pages
const UnifiedPlatform = lazy(() => import("./pages/UnifiedPlatform"));
const OperationsDashboard = lazy(() => import("./pages/OperationsDashboard"));
const TreasuryOrchestration = lazy(() => import("./pages/TreasuryOrchestration"));
const PlatformDashboard = lazy(() => import("./pages/PlatformDashboard"));
const DealManagement = lazy(() => import("./pages/DealManagement"));
const PlaceholderPage = lazy(() => import("./pages/PlaceholderPage"));

// Integrations & Compliance
const Integrations = lazy(() => import("./pages/Integrations").then(m => ({ default: m.Integrations })));
const ComplianceAudit = lazy(() => import("./pages/ComplianceAudit").then(m => ({ default: m.ComplianceAudit })));
const AlertCenter = lazy(() => import("./pages/AlertCenter"));
const StatusPage = lazy(() => import("./pages/StatusPage"));

// Credit module
const CreditDashboard = lazy(() => import("./pages/credit/CreditDashboard"));
const CreditFacilities = lazy(() => import("./pages/credit/CreditFacilities"));
const CreditFacilityDetail = lazy(() => import("./pages/credit/CreditFacilityDetail"));
const CovenantMonitoring = lazy(() => import("./pages/credit/CovenantMonitoring"));
const CreditImportWizard = lazy(() => import("./pages/credit/import/CreditImportWizard"));
const CreditAnalytics = lazy(() => import("./pages/credit/analytics/CreditAnalytics"));

// Treasury module
const LPPortal = lazy(() => import("./pages/treasury/LPPortal"));
const TreasuryDashboard = lazy(() => import("./pages/treasury/TreasuryDashboard"));
const TreasuryImportWizard = lazy(() => import("./pages/treasury/import/TreasuryImportWizard"));
const TreasuryAnalytics = lazy(() => import("./pages/treasury/analytics/TreasuryAnalytics"));

// Stakeholder portals
const StakeholderPortalPage = lazy(() => import("./pages/StakeholderPortalPage"));
const StakeholderPortalV2 = lazy(() => import("./pages/StakeholderPortalV2"));

// Testing pages
const StressTestPage = lazy(() => import("./pages/StressTestPage"));
const ScaleTestDashboard = lazy(() => import("./pages/ScaleTestDashboard"));

// Advanced tools (heavy)
const EnterpriseCommandCenter = lazy(() => import("./pages/EnterpriseCommandCenter"));
const DocumentIngestionPage = lazy(() => import("./pages/DocumentIngestionPage"));
const CapTableViewer = lazy(() => import("./pages/CapTableViewer"));
const WaterfallCalculatorPage = lazy(() => import("./pages/WaterfallCalculatorPage"));
const DealWorkspace = lazy(() => import("./pages/DealWorkspace"));
const PIVTGlass = lazy(() => import("./pages/PIVTGlass"));

// Admin pages
const AdminDashboard = lazy(() => import("./pages/admin").then(m => ({ default: m.AdminDashboard })));
const AdminIntegrations = lazy(() => import("./pages/admin").then(m => ({ default: m.AdminIntegrations })));
const AdminAPIKeys = lazy(() => import("./pages/admin").then(m => ({ default: m.AdminAPIKeys })));
const AdminWebhooks = lazy(() => import("./pages/admin").then(m => ({ default: m.AdminWebhooks })));
const AdminLogs = lazy(() => import("./pages/admin").then(m => ({ default: m.AdminLogs })));
const AdminSettings = lazy(() => import("./pages/admin").then(m => ({ default: m.AdminSettings })));

// App Layout
const AppLayout = lazy(() => import("./components/AppLayout").then(m => ({ default: m.AppLayout })));

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="dark">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppModeProvider>
          <DealProvider>
            <DemoProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    {/* Landing/Marketing page */}
                    <Route path="/landing" element={<LandingPage />} />
                    
                    {/* Auth & onboarding */}
                    <Route path="/auth" element={<Auth />} />
                    <Route path="/auth/callback" element={<AuthCallback />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/invite/:token" element={<InviteAccept />} />
                    <Route path="/setup" element={<SetupDemo />} />
                    <Route path="/kyc-onboarding" element={<KYCOnboarding />} />
                    <Route path="/collect" element={<CollectPage />} />
                    <Route path="/collect/admin" element={<CollectionAdminPage />} />
                    <Route path="/collection-admin" element={<CollectionAdminPage />} />
                    <Route path="/demo" element={<DemoMode />} />
                    <Route path="/recipient" element={<RecipientDashboard />} />
                    
                    {/* Trial routes */}
                    <Route path="/trial" element={<TrialSignup />} />
                    <Route path="/trial/new" element={<TrialWizard />} />
                    <Route path="/trial/demo" element={<TrialDemo />} />
                    
                    {/* SMB Edition */}
                    <Route path="/smb" element={<SMBLanding />} />
                    <Route path="/smb/login" element={<SMBAuth />} />
                    <Route path="/smb/signup" element={<SMBAuth />} />
                    <Route path="/smb/dashboard" element={<SMBDashboard />} />
                    <Route path="/smb/deal/:dealId" element={<SMBDealDetail />} />
                    
                    {/* Live Demo */}
                    <Route path="/demo/live" element={<LiveDemo />} />
                    <Route path="/demo/dashboard" element={<DemoDashboard />} />
                    <Route path="/demo/integrations" element={<Integrations />} />
                    <Route path="/demo/realtime" element={<DemoLiveRealtime />} />
                    <Route path="/demo/audit" element={<ComplianceAudit />} />
                    
                    {/* Platform Dashboard */}
                    <Route path="/platform" element={<PlatformDashboard />} />
                    
                    {/* Newton (standalone) */}
                    <Route path="/newton" element={<Newton />} />
                    
                    {/* Document flows (standalone) */}
                    <Route path="/new-deal" element={<NewDeal />} />
                    <Route path="/document-upload" element={<Navigate to="/new-deal" replace />} />
                    <Route path="/agent-builder" element={<AgentBuilder />} />
                    <Route path="/deal-intelligence" element={<DealIntelligence />} />
                    <Route path="/ontology" element={<Ontology />} />
                    <Route path="/ontology-enhanced" element={<OntologyEnhanced />} />
                    <Route path="/full-ontology" element={<FullOntology />} />
                    <Route path="/deal-command" element={<DealCommandCenterPage />} />
                    <Route path="/deal-command/:dealId" element={<DealCommandCenterPage />} />
                    <Route path="/deal-ontology" element={<DealOntologyPage />} />
                    <Route path="/deal-ontology/:dealId" element={<DealOntologyPage />} />
                    <Route path="/stress-test" element={<StressTestPage />} />
                    <Route path="/scale-test" element={<ScaleTestDashboard />} />
                    <Route path="/enterprise" element={<EnterpriseCommandCenter />} />
                    <Route path="/unified" element={<UnifiedPlatform />} />
                    <Route path="/unified/:dealId" element={<UnifiedPlatform />} />
                    <Route path="/enterprise/:dealId" element={<EnterpriseCommandCenter />} />
                    <Route path="/ingest" element={<DocumentIngestionPage />} />
                    <Route path="/cap-table" element={<CapTableViewer />} />
                    <Route path="/waterfall-calc" element={<WaterfallCalculatorPage />} />
                    <Route path="/workspace" element={<DealWorkspace />} />
                    <Route path="/glass" element={<PIVTGlass />} />
                    <Route path="/glass2" element={<PIVTGlass2 />} />
                    <Route path="/workspace/:dealId" element={<DealWorkspace />} />
                    <Route path="/ontology-graph" element={<Ontology />} />
                    <Route path="/extraction-results" element={<ExtractionResults />} />
                    <Route path="/deal-intelligence/:dealId" element={<DealIntelligence />} />
                    <Route path="/company-xray" element={<CompanyXRay />} />
                    <Route path="/company-xray/:fundId" element={<CompanyXRay />} />
                    <Route path="/insights-builder" element={<InsightsBuilder />} />
                    <Route path="/status" element={<StatusPage />} />
                    <Route path="/command" element={<CommandCenter />} />
                    <Route path="/command/:dealId" element={<CommandCenter />} />
                    <Route path="/closing/:dealId" element={<ClosingCenter />} />
                    <Route path="/closing-v2/:dealId" element={<ClosingCenterV2 />} />
                    <Route path="/command-center" element={<ClosingCommandCenter />} />
                    <Route path="/command-center/:dealId" element={<ClosingCommandCenter />} />
                    <Route path="/portal" element={<StakeholderPortalV2 />} />
                    <Route path="/portal/:token" element={<StakeholderPortalV2 />} />
                    <Route path="/disbursement" element={<Disbursement />} />
                    
                    {/* PIVT Complete - Full Disbursement Platform */}
                    <Route path="/pivt" element={<PIVTCompletePage />} />
                    <Route path="/pivt/:section" element={<PIVTCompletePage />} />
                    
                    {/* Closing OS routes */}
                    <Route path="/closing-os" element={<ClosingOS />} />
                    <Route path="/closing-os/:dealId" element={<ClosingOSDealView />} />
                    <Route path="/closing-os/:dealId/:tab" element={<ClosingOSDealView />} />
                    
                    {/* Redirects for old routes */}
                    <Route path="/lineage" element={<Navigate to="/deal-intelligence" replace />} />
                    <Route path="/lineage/:dealId" element={<Navigate to="/deal-intelligence" replace />} />
                    <Route path="/palantir" element={<Navigate to="/deal-intelligence" replace />} />
                    
                    {/* PIVT Complete - Full unified platform */}
                    <Route path="/" element={<PIVTCompletePage />} />
                    
                    {/* Main app with shell */}
                    <Route element={<AppShell />}>
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/deals" element={<Deals />} />
                      <Route path="/deals/:dealId" element={<DealDetail />} />
                      <Route path="/waterfall" element={<Waterfall />} />
                      <Route path="/waterfall/:dealId" element={<Waterfall />} />
                      <Route path="/payments" element={<Payments />} />
                      <Route path="/payments/:dealId" element={<Payments />} />
                      <Route path="/payment-execution" element={<PaymentExecution />} />
                      <Route path="/payment-execution/:dealId" element={<PaymentExecution />} />
                      <Route path="/payment-analytics" element={<PaymentAnalytics />} />
                      <Route path="/kyc" element={<KYC />} />
                      <Route path="/kyc/:dealId" element={<DealKYC />} />
                      <Route path="/liquidity" element={<Liquidity />} />
                      <Route path="/audit" element={<Audit />} />
                      <Route path="/messages" element={<Messages />} />
                      <Route path="/agents" element={<Agents />} />
                      <Route path="/document-ingestion" element={<DocumentIngestion />} />
                      <Route path="/portfolio" element={<Portfolio />} />
                      <Route path="/lp-reports" element={<LPReports />} />
                      <Route path="/operations" element={<OperationsDashboard />} />
                      <Route path="/treasury-orchestration" element={<TreasuryOrchestration />} />
                      <Route path="/deal-management" element={<DealManagement />} />
                      <Route path="/alerts" element={<AlertCenter />} />
                      <Route path="/reports" element={<Reports />} />
                      <Route path="/stakeholder-portal" element={<StakeholderPortalPage />} />
                      <Route path="/stakeholder-portal-v2" element={<StakeholderPortalV2 />} />
                      
                      {/* Credit Module */}
                      <Route path="/credit" element={<CreditDashboard />} />
                      <Route path="/credit/facilities" element={<CreditFacilities />} />
                      <Route path="/credit/facilities/:facilityId" element={<CreditFacilityDetail />} />
                      <Route path="/credit/covenants" element={<CovenantMonitoring />} />
                      <Route path="/credit/import" element={<CreditImportWizard />} />
                      <Route path="/credit/analytics" element={<CreditAnalytics />} />
                      
                      {/* Treasury Module */}
                      <Route path="/treasury" element={<TreasuryDashboard />} />
                      <Route path="/treasury/lp-portal" element={<LPPortal />} />
                      <Route path="/treasury/import" element={<TreasuryImportWizard />} />
                      <Route path="/treasury/analytics" element={<TreasuryAnalytics />} />
                      
                      {/* Admin routes */}
                      <Route path="/admin" element={<AdminDashboard />} />
                      <Route path="/admin/integrations" element={<AdminIntegrations />} />
                      <Route path="/admin/api-keys" element={<AdminAPIKeys />} />
                      <Route path="/admin/webhooks" element={<AdminWebhooks />} />
                      <Route path="/admin/logs" element={<AdminLogs />} />
                      <Route path="/admin/settings" element={<AdminSettings />} />
                      
                      {/* Placeholder routes */}
                      <Route path="/settings" element={<PlaceholderPage />} />
                      <Route path="/help" element={<PlaceholderPage />} />
                    </Route>
                    
                    {/* 404 */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </DemoProvider>
          </DealProvider>
        </AppModeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;

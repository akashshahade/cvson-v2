
import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Settings as SettingsIcon, 
  Moon,
  Sun,
  Menu,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  X,
  ShieldCheck,
  Cpu,
  Clock,
  BarChart3,
  Network,
  LogOut,
  Bell,
  Globe,
  Monitor,
  Database,
  // Added AlertCircle to fix the missing name error in the batch analysis modal
  AlertCircle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Label } from 'recharts';
import { SpoutMetadata, PipelineStep, Metric } from './types';
import { PIPELINE_STEPS, generateRandomMetrics } from './constants';
import MetadataForm from './components/MetadataForm';
import ImageUpload from './components/ImageUpload';
import ProcessingStepper from './components/ProcessingStepper';
import ResultsDashboard from './components/ResultsDashboard';
import Sidebar from './components/Sidebar';
import { exportToPDF, exportToExcel } from './services/exportService';
import { getGeminiInsight } from './services/geminiService';

const BATCH_TREND_DATA = [
  { day: 'Mon', yield: 94.2 },
  { day: 'Tue', yield: 95.8 },
  { day: 'Wed', yield: 97.1 },
  { day: 'Thu', yield: 96.4 },
  { day: 'Fri', yield: 98.2 },
  { day: 'Sat', yield: 96.8 },
  { day: 'Sun', yield: 97.5 },
];

const App: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [stage, setStage] = useState<'form' | 'upload' | 'processing' | 'results'>('form');
  const [activeModal, setActiveModal] = useState<'none' | 'thresholds' | 'releaseNotes' | 'modelHealth' | 'settings' | 'batchAnalysis'>('none');
  const [metadata, setMetadata] = useState<SpoutMetadata>({
    serialNo: '',
    batchId: '',
    operator: 'Akash Shahade',
    scanDate: new Date().toISOString().split('T')[0]
  });
  const [files, setFiles] = useState<{ xray: File | null; ct: File | null }>({ xray: null, ct: null });
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[]>(PIPELINE_STEPS);
  const [activeStep, setActiveStep] = useState(0);
  const [aiInsight, setAiInsight] = useState<string>('');
  const [currentMetrics, setCurrentMetrics] = useState<Metric[]>(generateRandomMetrics());
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleMetadataSubmit = (data: SpoutMetadata, isDemo: boolean = false) => {
    setMetadata(data);
    setIsDemoMode(isDemo);
    setStage('upload');
  };

  const handleFileUpload = (type: 'xray' | 'ct', file: File | null) => {
    setFiles(prev => ({ ...prev, [type]: file }));
  };

  const startAnalysis = () => {
    setStage('processing');
    const newMetrics = generateRandomMetrics();
    setCurrentMetrics(newMetrics);
    let currentStep = 0;
    
    const interval = setInterval(() => {
      setPipelineSteps(prev => prev.map((step, idx) => {
        if (idx === currentStep) return { ...step, status: 'processing' };
        if (idx < currentStep) return { ...step, status: 'completed' };
        return step;
      }));
      
      setActiveStep(currentStep);
      
      if (currentStep >= PIPELINE_STEPS.length) {
        clearInterval(interval);
        setTimeout(() => {
          setStage('results');
          fetchGeminiInsight(newMetrics);
        }, 500);
      }
      currentStep++;
    }, 800);
  };

  const fetchGeminiInsight = async (metrics: Metric[]) => {
    const insight = await getGeminiInsight(metrics);
    setAiInsight(insight);
  };

  const resetApp = () => {
    setStage('form');
    setIsDemoMode(false);
    setFiles({ xray: null, ct: null });
    setPipelineSteps(PIPELINE_STEPS.map(s => ({ ...s, status: 'pending' })));
    setAiInsight('');
  };

  const handleExportPDF = async () => {
    // This is now triggered from ResultsDashboard to capture Plotly images
    const event = new CustomEvent('request-pdf-export');
    window.dispatchEvent(event);
  };

  const handleExportExcel = async () => {
    const event = new CustomEvent('request-excel-export');
    window.dispatchEvent(event);
  };

  return (
    <div className={`h-screen overflow-hidden flex transition-colors duration-300 ${isDarkMode ? 'bg-dark text-white' : 'bg-gray-50 text-gray-900'}`}>
      <Sidebar 
        isOpen={isSidebarOpen} 
        toggle={() => setIsSidebarOpen(!isSidebarOpen)}
        isDemoMode={isDemoMode}
        currentStage={stage}
        onReset={resetApp}
        onOpenThresholds={() => setActiveModal('thresholds')}
        onOpenReleaseNotes={() => setActiveModal('releaseNotes')}
        onOpenModelHealth={() => setActiveModal('modelHealth')}
        onOpenSettings={() => setActiveModal('settings')}
        onOpenBatchAnalysis={() => setActiveModal('batchAnalysis')}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className={`sticky top-0 z-30 px-6 py-4 flex items-center justify-between border-b ${isDarkMode ? 'bg-dark-lighter border-gray-800' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors md:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="bg-brand p-1.5 rounded-lg">
                <Activity className="text-white" size={24} />
              </div>
              <h1 className="text-xl font-bold tracking-tight dark:text-white">SpoutAI</h1>
            </div>
            <div className="hidden md:flex h-6 w-px bg-gray-300 dark:bg-gray-700 mx-4" />
            <span className="hidden md:inline text-sm font-medium text-gray-500 dark:text-gray-300">
              {stage === 'form' && 'Metadata Configuration'}
              {stage === 'upload' && 'Resource Ingestion'}
              {stage === 'processing' && 'AI Pipeline Execution'}
              {stage === 'results' && 'Inspection Intelligence'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              {isDarkMode ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-gray-600" />}
            </button>
            {stage === 'results' && (
              <div className="flex gap-2">
                <button 
                  onClick={handleExportExcel}
                  className="flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium transition-colors"
                >
                  <FileSpreadsheet size={16} /> <span className="hidden sm:inline">Excel</span>
                </button>
                <button 
                  onClick={handleExportPDF}
                  className="flex items-center gap-2 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md text-sm font-medium transition-colors"
                >
                  <FileText size={16} /> <span className="hidden sm:inline">PDF</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 lg:p-10">
          <div className="max-w-7xl mx-auto w-full">
            {stage === 'form' && (
              <div className="max-w-2xl mx-auto animate-fadeIn">
                <div className="mb-8 text-center">
                  <h2 className="text-3xl font-bold mb-2 dark:text-white">Welcome to SpoutAI</h2>
                  <p className="text-gray-500 dark:text-gray-300">Please enter the inspection metadata to begin the QC process.</p>
                </div>
                <MetadataForm initialData={metadata} onSubmit={handleMetadataSubmit} />
              </div>
            )}

            {stage === 'upload' && (
              <div className="max-w-4xl mx-auto animate-fadeIn">
                <div className="mb-8">
                  <button 
                    onClick={() => setStage('form')} 
                    className="text-brand flex items-center gap-1 text-sm font-medium hover:underline mb-4"
                  >
                    ← Back to Metadata
                  </button>
                  <h2 className="text-2xl font-bold dark:text-white">Upload Scan Data</h2>
                  <p className="text-gray-500 dark:text-gray-300">Provide high-resolution X-ray and CT scans for analysis.</p>
                </div>
                <ImageUpload 
                  onUpload={handleFileUpload} 
                  files={files} 
                  onStartAnalysis={startAnalysis} 
                />
              </div>
            )}

            {stage === 'processing' && (
              <div className="max-w-3xl mx-auto animate-fadeIn">
                <div className="mb-12 text-center">
                  <FlaskConical className="mx-auto text-brand mb-4 animate-bounce" size={48} />
                  <h2 className="text-2xl font-bold dark:text-white">Analyzing Spout Data...</h2>
                  <p className="text-gray-500 dark:text-gray-300">Executing machine learning models and computer vision pipelines.</p>
                </div>
                <ProcessingStepper steps={pipelineSteps} activeIndex={activeStep} />
              </div>
            )}

            {stage === 'results' && (
              <div className="animate-fadeIn">
                <ResultsDashboard 
                  metadata={metadata} 
                  metrics={currentMetrics} 
                  aiInsight={aiInsight}
                  onNext={resetApp}
                />
              </div>
            )}
          </div>
        </main>

        <footer className={`py-4 px-10 text-center text-[10px] ${isDarkMode ? 'text-gray-400 bg-dark-lighter border-t border-gray-800' : 'text-gray-400 bg-white border-t border-gray-100'}`}>
          <div className="flex flex-col md:flex-row justify-between items-center gap-2">
            <p>© 2026 SpoutAI. All rights reserved.</p>
            <div className="flex gap-4">
              <span className="flex items-center gap-1">Developed by <b>Akash Shahade</b> & <b>Nikhil Pingale</b></span>
            </div>
          </div>
        </footer>
      </div>

      {activeModal !== 'none' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
          <div className={`w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden ${isDarkMode ? 'bg-dark-lighter border border-gray-800 text-white' : 'bg-white'}`}>
            <div className="flex items-center justify-between p-6 border-b dark:border-gray-800">
              <h3 className="text-xl font-bold">
                {activeModal === 'thresholds' ? 'Threshold Configuration' : 
                 activeModal === 'releaseNotes' ? 'Release Notes' : 
                 activeModal === 'modelHealth' ? 'Model Health Diagnostics' : 
                 activeModal === 'batchAnalysis' ? 'Batch Analytics' : 'User Settings'}
              </h3>
              <button onClick={() => setActiveModal('none')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 max-h-[70vh] overflow-y-auto">
              {activeModal === 'thresholds' ? (
                <div className="space-y-4">
                  <p className="text-sm text-gray-500 dark:text-gray-300 mb-4">Set global PASS/FAIL thresholds for inspection parameters.</p>
                  {[
                    { label: 'Max Crack Length', value: '2.0', unit: 'mm' },
                    { label: 'Max Crack Width', value: '0.25', unit: 'mm' },
                    { label: 'Porosity Volume Fraction', value: '2.0', unit: '%' },
                    { label: 'Max Pore Diameter', value: '0.50', unit: 'mm' },
                    { label: 'Mesh Axis Tilt', value: '3.0', unit: '°' },
                    { label: 'Confidence Score', value: '80.0', unit: '%' },
                  ].map((t) => (
                    <div key={t.label} className="flex items-center justify-between gap-4">
                      <label className="text-sm font-medium">{t.label}</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="number" 
                          defaultValue={t.value} 
                          className="w-24 px-3 py-1.5 border rounded-lg dark:bg-gray-800 dark:border-gray-700 text-sm dark:text-white outline-none focus:border-brand"
                        />
                        <span className="text-xs text-gray-400 w-8">{t.unit}</span>
                      </div>
                    </div>
                  ))}
                  <button onClick={() => setActiveModal('none')} className="w-full mt-6 py-3 bg-brand text-white rounded-xl font-bold hover:bg-blue-600 transition-colors">
                    Save Changes
                  </button>
                </div>
              ) : activeModal === 'modelHealth' ? (
                <div className="space-y-6">
                   <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border dark:border-gray-700">
                         <div className="flex items-center gap-2 text-brand mb-2">
                            <Clock size={16} />
                            <span className="text-xs font-bold uppercase">Latency</span>
                         </div>
                         <p className="text-2xl font-black">42ms</p>
                         <p className="text-[10px] text-green-500 font-bold mt-1 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" /> Optimal
                         </p>
                      </div>
                      <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border dark:border-gray-700">
                         <div className="flex items-center gap-2 text-brand mb-2">
                            <Cpu size={16} />
                            <span className="text-xs font-bold uppercase">GPU Load</span>
                         </div>
                         <p className="text-2xl font-black">14%</p>
                         <p className="text-[10px] text-green-500 font-bold mt-1">Idle / Ready</p>
                      </div>
                      <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border dark:border-gray-700">
                         <div className="flex items-center gap-2 text-brand mb-2">
                            <Network size={16} />
                            <span className="text-xs font-bold uppercase">Drift</span>
                         </div>
                         <p className="text-2xl font-black">0.02%</p>
                         <p className="text-[10px] text-blue-500 font-bold mt-1">Negligible</p>
                      </div>
                      <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border dark:border-gray-700">
                         <div className="flex items-center gap-2 text-brand mb-2">
                            <ShieldCheck size={16} />
                            <span className="text-xs font-bold uppercase">Uptime</span>
                         </div>
                         <p className="text-2xl font-black">99.9%</p>
                         <p className="text-[10px] text-green-500 font-bold mt-1">Service Online</p>
                      </div>
                   </div>
                   <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-900/30">
                      <div className="flex items-center gap-2 mb-2 font-bold text-sm">
                         <BarChart3 size={16} /> Inference Statistics
                      </div>
                      <div className="space-y-2 text-xs">
                         <div className="flex justify-between"><span>Total Scans Today</span><span>142</span></div>
                         <div className="flex justify-between"><span>False Positive Rate</span><span>0.12%</span></div>
                         {/* Updated model version as per guidelines */}
                         <div className="flex justify-between"><span>Model Version</span><span>gemini-3-flash-preview</span></div>
                      </div>
                   </div>
                </div>
              ) : activeModal === 'batchAnalysis' ? (
                <div className="space-y-6">
                   <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border dark:border-gray-700">
                      <h4 className="font-bold mb-4 flex items-center gap-2"><Database size={18} className="text-brand"/> Current Batch: FEB-2026-X</h4>
                      <div className="space-y-3">
                         <div className="flex justify-between items-center text-sm">
                            <span className="text-gray-500">Total Inspected</span>
                            <span className="font-bold">428</span>
                         </div>
                         <div className="flex justify-between items-center text-sm">
                            <span className="text-gray-500">Yield Rate</span>
                            <span className="font-bold text-green-500">97.5%</span>
                         </div>
                         <div className="flex justify-between items-center text-sm">
                            <span className="text-gray-500">Critical Failures</span>
                            <div className="flex flex-col items-end">
                              <span className="font-bold text-red-500">11</span>
                              <span className="text-[10px] text-gray-400">1 failed from last 40 samples</span>
                            </div>
                         </div>
                      </div>
                   </div>
                   <div className="h-56 bg-white dark:bg-dark-lighter rounded-xl border dark:border-gray-700 p-4 shadow-inner">
                      <div className="flex justify-between items-center mb-4">
                        <h5 className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">7-Day Yield Trend (%)</h5>
                        <div className="flex gap-2 text-[8px] font-bold text-gray-400 uppercase">
                           <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-brand"></span> Pass %</span>
                        </div>
                      </div>
                      <div className="h-36">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={BATCH_TREND_DATA}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#334155' : '#e2e8f0'} />
                            <XAxis 
                              dataKey="day" 
                              axisLine={false} 
                              tickLine={false} 
                              tick={{fontSize: 10, fill: '#94a3b8'}}
                            />
                            <YAxis 
                              domain={[90, 100]} 
                              axisLine={false} 
                              tickLine={false} 
                              tick={{fontSize: 9, fill: '#94a3b8'}}
                              width={30}
                            />
                            <RechartsTooltip 
                              contentStyle={{ 
                                backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', 
                                border: 'none', 
                                borderRadius: '8px', 
                                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                                fontSize: '10px'
                              }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="yield" 
                              stroke="#007AC2" 
                              strokeWidth={3} 
                              dot={{ r: 4, fill: '#007AC2', strokeWidth: 2, stroke: '#fff' }}
                              activeDot={{ r: 6 }}
                              animationDuration={1500}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                   </div>
                   <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100 dark:border-red-900/20">
                     {/* Fixed: AlertCircle is now imported */}
                     <AlertCircle size={16} className="text-red-500" />
                     <p className="text-xs text-red-600 dark:text-red-400">Yield alert: Batch FEB-2026-X dipped to 94.2% on Monday. Recent correction observed.</p>
                   </div>
                </div>
              ) : activeModal === 'settings' ? (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Bell className="text-gray-400" size={18} />
                        <div>
                          <p className="text-sm font-semibold">Email Notifications</p>
                          <p className="text-xs text-gray-500">Receive summaries after each batch</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-brand"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Monitor className="text-gray-400" size={18} />
                        <div>
                          <p className="text-sm font-semibold">Auto-Save Inspection</p>
                          <p className="text-xs text-gray-500">Store results to history automatically</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-brand"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Globe className="text-gray-400" size={18} />
                        <div>
                          <p className="text-sm font-semibold">Unit System</p>
                          <p className="text-xs text-gray-500">Global measurement preference</p>
                        </div>
                      </div>
                      <select className="bg-gray-50 dark:bg-gray-800 border dark:border-gray-700 text-sm rounded-lg p-1 px-2 outline-none">
                        <option>Metric (mm)</option>
                        <option>Imperial (in)</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t dark:border-gray-800">
                      <div className="flex items-center gap-3">
                        <FileText className="text-gray-400" size={18} />
                        <p className="text-sm font-semibold">Default Export Format</p>
                      </div>
                      <div className="flex gap-2">
                        <button className="px-3 py-1 bg-brand text-white rounded text-xs">PDF</button>
                        <button className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs">Excel</button>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setActiveModal('none')} className="w-full py-3 mt-4 bg-gray-100 dark:bg-gray-800 hover:bg-brand hover:text-white transition-colors rounded-xl font-bold">
                    Update Preferences
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="border-l-4 border-brand pl-4">
                    <h4 className="font-bold text-lg">v1.0 MVP Launch</h4>
                    <p className="text-xs text-gray-400">February 2026</p>
                    <ul className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-300">
                      <li>• Automated 3D Porosity Analysis pipeline</li>
                      <li>• Dual-modality image ingestion (X-ray + CT)</li>
                      <li>• Real-time AI processing stepper</li>
                      <li>• Interactive results dashboard with Plotly.js</li>
                      <li>• Multi-format report export (PDF & Excel)</li>
                      <li>• Dark mode UI architecture</li>
                    </ul>
                    <div className="mt-6 pt-4 border-t dark:border-gray-800">
                      <p className="text-xs text-gray-400">Developed by:</p>
                      <p className="text-sm font-bold text-brand">Akash Shahade & Nikhil Pingale</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;

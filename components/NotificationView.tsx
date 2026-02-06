import React, { useState } from 'react';
import { Send, MessageSquare, Sparkles, AlertTriangle, Check, Clock, History, Smartphone, Mail, Bell, Calendar, X, ShieldCheck } from 'lucide-react';
import { draftParentNotification } from '../services/aiAssistService';
import toast from 'react-hot-toast';
import { Student } from '../types';

// Mock Data
const TEMPLATES = [
  { id: 't1', label: 'Bus Breakdown', type: 'emergency', text: 'Bus [BUS_ID] has experienced a mechanical failure near [LOCATION]. A replacement bus has been dispatched. ETA: [TIME].' },
  { id: 't2', label: 'Heavy Traffic', type: 'delay', text: 'Due to heavy congestion on [ROAD_NAME], Route [ROUTE_ID] is running approximately [MINUTES] late.' },
  { id: 't3', label: 'Weather Alert', type: 'emergency', text: 'Due to severe weather conditions, school will be [ACTION] today. Please check your email for details.' },
  { id: 't4', label: 'Event Reminder', type: 'reminder', text: 'Reminder: [EVENT_NAME] is scheduled for tomorrow at [TIME].' },
];

const MOCK_HISTORY = [
  { id: 1, type: 'delay', message: 'Route 101 is delayed by 15 mins due to traffic.', target: 'Route 101', sentAt: '10 mins ago', status: 'Delivered', channels: ['SMS', 'Push'] },
  { id: 2, type: 'emergency', message: 'School closing early at 1 PM today due to power outage.', target: 'All Parents', sentAt: '2 hours ago', status: 'Delivered', channels: ['SMS', 'Email', 'Push'] },
  { id: 3, type: 'reminder', message: 'Parent-Teacher meeting tomorrow at 9 AM.', target: 'Grade 5', sentAt: 'Yesterday', status: 'Delivered', channels: ['Email'] },
];

interface NotificationViewProps {
    students: Student[];
}

const NotificationView: React.FC<NotificationViewProps> = ({ students }) => {
  const [type, setType] = useState<'delay' | 'emergency' | 'reminder'>('delay');
  const [route, setRoute] = useState('All Parents');
  const [details, setDetails] = useState('');
  const [generatedMessage, setGeneratedMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [channels, setChannels] = useState({ sms: true, push: true, email: false });
  const [history, setHistory] = useState(MOCK_HISTORY);

  const handleGenerate = async () => {
    if (!details) {
        toast.error("Please enter some details or select a template.");
        return;
    }
    setIsGenerating(true);
    const draft = await draftParentNotification(type, route, details);
    setGeneratedMessage(draft || details); // Fallback to details if API fails or returns empty
    setIsGenerating(false);
    toast.success("AI Draft generated!");
  };

  const handleSend = () => {
    if (!generatedMessage) return;
    
    const activeChannels = Object.entries(channels).filter(([_, active]) => active).map(([name]) => name.toUpperCase());
    
    if (activeChannels.length === 0) {
        toast.error("Please select at least one delivery channel.");
        return;
    }

    // Simulate API Call
    toast.promise(
        new Promise((resolve) => {
            setTimeout(() => {
                const newLog = {
                    id: Date.now(),
                    type,
                    message: generatedMessage,
                    target: route,
                    sentAt: 'Just now',
                    status: 'Queued',
                    channels: activeChannels
                };
                setHistory([newLog, ...history]);
                resolve(true);
            }, 1500);
        }),
        {
            loading: 'Broadcasting alert...',
            success: 'Alert queued for delivery!',
            error: 'Failed to send.',
        }
    );
  };

  const applyTemplate = (template: typeof TEMPLATES[0]) => {
      setType(template.type as any);
      setDetails(template.text);
      setGeneratedMessage(''); // Clear previous generation to force re-drafting or manual edit
      toast('Template applied. Edit details before generating.', { icon: '📝' });
  };

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-6rem)] flex flex-col">
      <div className="mb-6 flex justify-between items-end">
        <div>
            <h1 className="text-2xl font-bold text-slate-800">Broadcast Command Center</h1>
            <p className="text-slate-500">Manage emergency alerts and parent communications.</p>
        </div>
        <div className="flex gap-2 text-sm">
            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-medium flex items-center gap-1">
                <Smartphone size={14} /> SMS Gateway: Online
            </span>
            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-medium flex items-center gap-1">
                <Mail size={14} /> SMTP: Connected
            </span>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* LEFT COLUMN: COMPOSE (Span 5) */}
        <div className="lg:col-span-5 bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <MessageSquare size={18} className="text-blue-500" />
                    Compose New Alert
                </h3>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
                
                {/* 1. Audience & Type */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Alert Priority</label>
                        <select 
                            className="w-full p-2.5 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                            value={type}
                            onChange={(e) => setType(e.target.value as any)}
                        >
                            <option value="delay">⚠️ Delay / Traffic</option>
                            <option value="emergency">🚨 Emergency / Critical</option>
                            <option value="reminder">📅 General Reminder</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Recipient Group</label>
                        <select 
                            className="w-full p-2.5 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                            value={route}
                            onChange={(e) => setRoute(e.target.value)}
                        >
                            <option>All Parents</option>
                            <option>Route 101 (North)</option>
                            <option>Route 102 (South)</option>
                            <option>Route 103 (East)</option>
                            <option>Grade 5 Only</option>
                            
                            <optgroup label="Individual Students">
                                {students.map(s => (
                                    <option key={s.id} value={`Parent of ${s.name}`}>
                                        {s.name} ({s.id})
                                    </option>
                                ))}
                            </optgroup>
                        </select>
                    </div>
                </div>

                {/* 2. Quick Templates */}
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Quick Templates</label>
                    <div className="flex flex-wrap gap-2">
                        {TEMPLATES.map(t => (
                            <button 
                                key={t.id}
                                onClick={() => applyTemplate(t)}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-medium transition-colors border border-slate-200"
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* 3. Details Input */}
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                        Message Context <span className="text-slate-400 font-normal normal-case">(AI will refine this)</span>
                    </label>
                    <textarea 
                        className="w-full p-4 rounded-xl border border-slate-200 h-40 focus:ring-2 focus:ring-blue-500 outline-none resize-none text-sm leading-relaxed"
                        placeholder="Enter key details here (e.g., 'Bus 5 broke down at Main St, waiting for mechanic')..."
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                    ></textarea>
                </div>

                {/* 4. Action */}
                <button 
                    onClick={handleGenerate}
                    disabled={isGenerating || !details}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-blue-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {isGenerating ? (
                        <>
                            <Sparkles size={18} className="animate-spin" /> Optimizing Message...
                        </>
                    ) : (
                        <>
                            <Sparkles size={18} /> Generate AI Draft
                        </>
                    )}
                </button>
            </div>
        </div>

        {/* MIDDLE COLUMN: PREVIEW & CHANNELS (Span 4) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Live Preview Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col flex-1 overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Smartphone size={18} className="text-slate-500" />
                        Live Preview
                    </h3>
                </div>
                <div className="p-6 flex-1 bg-slate-100 flex flex-col items-center justify-center">
                    {!generatedMessage ? (
                         <div className="text-center text-slate-400 max-w-xs">
                             <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border border-slate-200">
                                 <MessageSquare size={24} className="opacity-50"/>
                             </div>
                             <p className="text-sm">Content pending. Use the compose tool to generate a message.</p>
                         </div>
                    ) : (
                        <div className="w-full max-w-xs bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-300">
                             <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex items-center gap-2">
                                <div className="w-6 h-6 rounded-md bg-blue-600 flex items-center justify-center text-white">
                                    <ShieldCheck size={14} />
                                </div>
                                <span className="text-xs font-bold text-slate-700">SafeRoute Alert</span>
                                <span className="text-[10px] text-slate-400 ml-auto">Now</span>
                             </div>
                             <div className="p-4">
                                 <p className="text-sm text-slate-800 leading-relaxed font-medium">
                                     {generatedMessage}
                                 </p>
                             </div>
                        </div>
                    )}
                </div>
                
                {/* Controls */}
                <div className="p-4 bg-white border-t border-slate-100">
                     <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Delivery Channels</label>
                        <div className="flex gap-2">
                            <button 
                                onClick={() => setChannels({...channels, sms: !channels.sms})}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-2 ${channels.sms ? 'bg-green-50 border-green-200 text-green-700' : 'bg-white border-slate-200 text-slate-400'}`}
                            >
                                <Smartphone size={14} /> SMS
                            </button>
                            <button 
                                onClick={() => setChannels({...channels, push: !channels.push})}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-2 ${channels.push ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-400'}`}
                            >
                                <Bell size={14} /> Push
                            </button>
                            <button 
                                onClick={() => setChannels({...channels, email: !channels.email})}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-2 ${channels.email ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-400'}`}
                            >
                                <Mail size={14} /> Email
                            </button>
                        </div>
                     </div>

                     <div className="flex gap-3">
                         <button 
                            onClick={() => { setGeneratedMessage(''); setDetails(''); }}
                            className="px-4 py-2 text-slate-500 hover:text-slate-700 font-medium text-sm"
                         >
                            Discard
                         </button>
                         <button 
                            onClick={handleSend}
                            disabled={!generatedMessage}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg py-2 font-bold shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none"
                         >
                             <Send size={16} /> Broadcast Now
                         </button>
                     </div>
                </div>
            </div>
        </div>

        {/* RIGHT COLUMN: HISTORY (Span 3) */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <History size={18} className="text-slate-500" />
                    Broadcast History
                </h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {history.map((item) => (
                    <div key={item.id} className="p-3 rounded-lg border border-slate-100 bg-white hover:border-blue-100 transition-colors group">
                        <div className="flex justify-between items-start mb-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                                item.type === 'emergency' ? 'bg-red-100 text-red-700' : 
                                item.type === 'delay' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                                {item.type}
                            </span>
                            <span className="text-[10px] text-slate-400">{item.sentAt}</span>
                        </div>
                        <p className="text-xs text-slate-700 line-clamp-2 mb-2 font-medium">{item.message}</p>
                        <div className="flex justify-between items-center pt-2 border-t border-slate-50">
                            <div className="flex gap-1">
                                {item.channels.map(c => (
                                    <span key={c} title={c} className="w-5 h-5 rounded bg-slate-100 flex items-center justify-center text-slate-500 text-[10px] font-bold">
                                        {c.charAt(0)}
                                    </span>
                                ))}
                            </div>
                            <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                                <Check size={10} /> {item.status}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>

      </div>
    </div>
  );
};

export default NotificationView;
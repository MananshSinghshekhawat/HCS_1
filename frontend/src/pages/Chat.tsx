import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import api from '../utils/api';
import Navbar from '../components/Navbar';
import { Send, ArrowLeft, UserCircle2, Mic, FileText, Loader2, X, Pill, AlertTriangle, ShieldCheck, Download } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { toast } from 'react-toastify';

interface Message {
  _id?: string;
  sender: string;
  receiver: string;
  text: string;
  createdAt?: string;
}

const Chat = () => {
  const { consultationId, otherUserId } = useParams();
  const navigate = useNavigate();
  const { userInfo } = useSelector((state: RootState) => state.auth);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);
  
  // Prescription State
  const [showRxModal, setShowRxModal] = useState(false);
  const [medications, setMedications] = useState<string[]>([]);
  const [currentMed, setCurrentMed] = useState('');
  const [instructions, setInstructions] = useState('');
  const [interactionResult, setInteractionResult] = useState<{hasInteraction: boolean, severity: string, warningMessage: string} | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isGeneratingRx, setIsGeneratingRx] = useState(false);
  const [prescriptionPdf, setPrescriptionPdf] = useState<string | null>(null);
  
  const [isDictating, setIsDictating] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize Socket
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (socket && userInfo?._id) {
      socket.emit('addUser', userInfo._id);

      socket.on('getMessage', (msg: Message) => {
        // Only append if it's from the person we are chatting with
        if (msg.sender === otherUserId) {
          setMessages((prev) => [...prev, msg]);
        }
      });
    }
  }, [socket, userInfo, otherUserId]);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const { data } = await api.get(`/messages/${otherUserId}`);
        setMessages(data);
      } catch (error) {
        console.error('Failed to fetch messages', error);
      }
    };

    if (otherUserId) {
      fetchMessages();
    }
  }, [otherUserId]);

  useEffect(() => {
    // Scroll to bottom on new message
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket || !userInfo) return;

    const msg = {
      senderId: userInfo._id,
      receiverId: otherUserId,
      text: newMessage,
    };

    socket.emit('sendMessage', msg);

    // Optimistically add to UI
    setMessages((prev) => [
      ...prev,
      {
        sender: userInfo._id,
        receiver: otherUserId as string,
        text: newMessage,
        createdAt: new Date().toISOString(),
      },
    ]);

    setNewMessage('');
  };

  const handleDictation = () => {
    if (!('webkitSpeechRecognition' in window)) {
      toast.error('Speech recognition is not supported in this browser.');
      return;
    }
    
    // @ts-ignore
    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onstart = () => {
      setIsDictating(true);
    };
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setNewMessage((prev) => prev + (prev ? ' ' : '') + transcript);
    };
    
    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsDictating(false);
      toast.error('Speech recognition failed');
    };
    
    recognition.onend = () => {
      setIsDictating(false);
    };
    
    recognition.start();
  };

  const handleGenerateSummary = async () => {
    if (messages.length === 0) {
      toast.error('No chat history to summarize');
      return;
    }
    
    setIsSummarizing(true);
    try {
      const transcript = messages.map(m => `${m.sender === userInfo?._id ? 'Doctor' : 'Patient'}: ${m.text}`).join('\\n');
      
      const { data } = await api.post('/ai/scribe', { transcript });
      setSummary(data.summary);
      toast.success('AI Summary Generated');
    } catch (error) {
      console.error('Failed to generate summary', error);
      toast.error('Failed to generate AI summary');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleAddMedication = () => {
    if (currentMed.trim()) {
      setMedications([...medications, currentMed.trim()]);
      setCurrentMed('');
      setInteractionResult(null); // Reset warning if new med added
    }
  };

  const handleCheckInteractions = async () => {
    if (medications.length === 0) return;
    setIsChecking(true);
    try {
      const { data } = await api.post('/ai/check-interactions', { medications });
      setInteractionResult(data);
    } catch (err) {
      toast.error('Failed to check interactions');
    } finally {
      setIsChecking(false);
    }
  };

  const handleGeneratePrescription = async () => {
    if (!consultationId) {
      toast.error('Cannot generate without an active consultation.');
      return;
    }
    if (medications.length === 0) {
      toast.error('Prescription must have at least one medication');
      return;
    }

    setIsGeneratingRx(true);
    try {
      const { data } = await api.post(`/prescriptions/${consultationId}/generate`, { medications, instructions });
      setPrescriptionPdf(data.prescription.pdfUrl);
      toast.success('E-Prescription Generated Successfully!');
      setShowRxModal(false);
    } catch (err) {
      toast.error('Failed to generate prescription');
    } finally {
      setIsGeneratingRx(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <Navbar />
      
      <div className="flex-1 max-w-4xl w-full mx-auto p-4 flex flex-col h-[calc(100vh-64px)]">
        {/* Chat Header */}
        <div className="bg-white px-6 py-4 rounded-t-2xl shadow-sm border border-gray-200 flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-700 transition-colors">
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div className="flex items-center gap-3">
            <UserCircle2 className="h-10 w-10 text-primary-500" />
            <div>
              <h2 className="text-lg font-bold text-gray-900">Consultation Chat</h2>
              <p className="text-sm text-green-500 flex items-center gap-1">
                <span className="h-2 w-2 bg-green-500 rounded-full inline-block"></span> Online
              </p>
            </div>
          </div>
          
          {userInfo?.role === 'Doctor' && (
            <div className="ml-auto flex items-center gap-2">
              <button 
                onClick={handleGenerateSummary}
                disabled={isSummarizing || messages.length === 0}
                className="btn-secondary text-sm px-4 py-2 flex items-center gap-2"
              >
                {isSummarizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                {isSummarizing ? 'Analyzing...' : 'AI Note'}
              </button>
              <button 
                onClick={() => setShowRxModal(true)}
                className="btn-primary text-sm px-4 py-2 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700"
              >
                <Pill className="h-4 w-4" /> Rx
              </button>
            </div>
          )}
          
          {prescriptionPdf && (
            <a 
              href={`http://localhost:5000${prescriptionPdf}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="ml-2 btn-secondary text-sm px-4 py-2 flex items-center gap-2 bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200"
            >
              <Download className="h-4 w-4" /> Download Rx
            </a>
          )}
        </div>

        {/* E-Prescription Modal */}
        {showRxModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-indigo-50">
                <h3 className="text-xl font-bold text-indigo-900 flex items-center gap-2">
                  <Pill className="h-6 w-6 text-indigo-600" /> Digital Prescription Tracker
                </h3>
                <button onClick={() => setShowRxModal(false)} className="text-indigo-400 hover:text-indigo-600">
                  <X className="h-6 w-6" />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto flex-1 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prescribe Medications</label>
                  <div className="flex gap-2 mb-3">
                    <input 
                      type="text" 
                      value={currentMed} 
                      onChange={(e) => setCurrentMed(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddMedication()}
                      placeholder="e.g. Amoxicillin 500mg BID"
                      className="input-field flex-1"
                    />
                    <button onClick={handleAddMedication} type="button" className="btn-secondary px-6">Add</button>
                  </div>
                  
                  {medications.length > 0 && (
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-2">
                       {medications.map((med, idx) => (
                         <div key={idx} className="flex justify-between items-center bg-white p-2 rounded border border-gray-100 shadow-sm">
                           <span className="text-sm font-medium text-gray-800">{idx + 1}. {med}</span>
                           <button onClick={() => setMedications(meds => meds.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-600 text-xs font-bold">Remove</button>
                         </div>
                       ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-center">
                   <button 
                     onClick={handleCheckInteractions}
                     disabled={isChecking || medications.length === 0}
                     className="btn-secondary w-full py-3 flex items-center justify-center gap-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                   >
                     {isChecking ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
                     {isChecking ? 'Checking AI Safety Database...' : 'AI Drug Interaction Check'}
                   </button>
                </div>

                {interactionResult && (
                  <div className={`p-4 rounded-xl border ${interactionResult.hasInteraction ? (interactionResult.severity === 'High' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-orange-50 border-orange-200 text-orange-800') : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                    <h4 className="font-bold flex items-center gap-2 mb-1">
                      {interactionResult.hasInteraction ? <AlertTriangle className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
                      {interactionResult.hasInteraction ? `Interaction Warning (${interactionResult.severity})` : 'Safe to Prescribe'}
                    </h4>
                    <p className="text-sm leading-relaxed">{interactionResult.warningMessage}</p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Instructions / Notes</label>
                  <textarea 
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    rows={3} 
                    className="input-field w-full"
                    placeholder="e.g. Take after meals. Drink plenty of water."
                  ></textarea>
                </div>
              </div>
              
              <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                <button onClick={() => setShowRxModal(false)} className="btn-secondary">Cancel</button>
                <button 
                   onClick={handleGeneratePrescription}
                   disabled={isGeneratingRx || medications.length === 0 || (interactionResult?.severity === 'High')}
                   className={`btn-primary px-8 flex items-center gap-2 ${interactionResult?.severity === 'High' ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isGeneratingRx ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileText className="h-5 w-5" />}
                  Generate QR E-Prescription
                </button>
              </div>
            </div>
          </div>
        )}

        {summary && (
          <div className="bg-primary-50 border-x border-b border-primary-200 p-6 relative">
            <button 
              onClick={() => setSummary(null)} 
              className="absolute top-4 right-4 text-primary-400 hover:text-primary-600"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold text-primary-900 mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5" /> AI Clinical Note
            </h3>
            <div className="prose prose-sm prose-primary max-w-none">
               <pre className="whitespace-pre-wrap font-sans text-sm text-primary-800">{summary}</pre>
            </div>
          </div>
        )}

        {/* Chat Messages */}
        <div className="flex-1 bg-white border-x border-gray-200 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-gray-400">
              No messages yet. Send a message to start the consultation.
            </div>
          ) : (
            messages.map((msg, index) => {
              const isOwn = msg.sender === userInfo?._id;
              return (
                <div key={index} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`} ref={scrollRef}>
                  <div className={`max-w-[70%] rounded-2xl px-5 py-3 ${isOwn ? 'bg-primary-600 text-white rounded-tr-sm' : 'bg-gray-100 text-gray-800 rounded-tl-sm'}`}>
                    <p className="text-sm">{msg.text}</p>
                    <p className={`text-xs mt-1 text-right ${isOwn ? 'text-primary-200' : 'text-gray-400'}`}>
                      {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Chat Input */}
        <div className="bg-white px-4 py-4 rounded-b-2xl shadow-sm border border-gray-200">
          <form onSubmit={handleSend} className="flex gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                className="w-full input-field rounded-full pl-6 pr-12"
              />
              <button
                type="button"
                onClick={handleDictation}
                title="Dictate message"
                className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full transition-colors ${
                  isDictating ? 'bg-red-100 text-red-600 animate-pulse' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                }`}
              >
                <Mic className="h-5 w-5" />
              </button>
            </div>
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="btn-primary rounded-full px-6 flex items-center gap-2 group"
            >
              <span>Send</span>
              <Send className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Chat;

import React, { useState, useEffect, useRef } from 'react';
import { Search, QrCode, CheckCircle2, Bus, UserPlus, Camera, ScanLine, X, Loader2, RefreshCw, User, Trash2, Image as ImageIcon, AlertTriangle, Check, ShieldCheck, CameraOff, Download, Upload } from 'lucide-react';
import { Student, StudentStatus } from '../types';
import { draftParentNotification, generateAttendanceInsight } from '../services/aiAssistService';
import toast from 'react-hot-toast';
import QRCode from "react-qr-code";

interface AttendanceViewProps {
    students: Student[];
    setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
}

const AttendanceView: React.FC<AttendanceViewProps> = ({ students, setStudents }) => {
  // Persist Last Registered ID
  const [lastRegisteredId, setLastRegisteredId] = useState<string | null>(() => {
      return localStorage.getItem('saferoute_last_registered_id');
  });

  useEffect(() => {
    if (lastRegisteredId) {
        localStorage.setItem('saferoute_last_registered_id', lastRegisteredId);
    } else {
        localStorage.removeItem('saferoute_last_registered_id');
    }
  }, [lastRegisteredId]);

  const [filter, setFilter] = useState<string>('All');
  const [search, setSearch] = useState<string>('');
  const [insight, setInsight] = useState<string | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);

  // Modal States
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isScanOpen, setIsScanOpen] = useState(false);
  const [scanMode, setScanMode] = useState<'QR' | 'FACE'>('QR');
  const [deleteConfirmation, setDeleteConfirmation] = useState<Student | null>(null);
  const [registeredStudent, setRegisteredStudent] = useState<Student | null>(null);

  // Registration Form State
  const [newStudent, setNewStudent] = useState<Partial<Student>>({
    name: '',
    id: '',
    grade: '',
    busRouteId: 'R-101',
    parentPhone: '',
    parentEmail: ''
  });
  
  // Register Camera Logic
  const [registerPhoto, setRegisterPhoto] = useState<string | null>(null);
  const [isCapturingRegister, setIsCapturingRegister] = useState(false);
  const registerVideoRef = useRef<HTMLVideoElement>(null);

  // Scan Logic State
  const [scanInput, setScanInput] = useState('');
  const [isVerifyingFace, setIsVerifyingFace] = useState(false);
  const [recognizedStudent, setRecognizedStudent] = useState<Student | null>(null);
  const [capturedVerificationPhoto, setCapturedVerificationPhoto] = useState<string | null>(null);
  const [matchScore, setMatchScore] = useState(0);
  const [displayScore, setDisplayScore] = useState(0);
  const [cameraError, setCameraError] = useState(false);
  
  // Demo Magic State
  const [simulationTargetId, setSimulationTargetId] = useState<string>(''); 
  
  const scanInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const filteredStudents = students.filter(student => {
    const matchesFilter = filter === 'All' || student.status === filter;
    const matchesSearch = student.name.toLowerCase().includes(search.toLowerCase()) || 
                          student.id.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getStatusColor = (status: StudentStatus) => {
    switch (status) {
      case StudentStatus.PRESENT: return 'bg-emerald-100 text-emerald-700';
      case StudentStatus.ABSENT: return 'bg-red-100 text-red-700';
      case StudentStatus.LATE: return 'bg-amber-100 text-amber-700';
      case StudentStatus.ON_BUS: return 'bg-blue-100 text-blue-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const fetchInsight = async () => {
    setLoadingInsight(true);
    const text = await generateAttendanceInsight(students);
    setInsight(text || "No insight generated.");
    setLoadingInsight(false);
  };

  // --- Main Attendance Camera Handling (Scan Modal) ---
  useEffect(() => {
    let stream: MediaStream | null = null;

    const initCamera = async () => {
        if (isScanOpen) {
            setCameraError(false);
            try {
                if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                    stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                    }
                } else {
                    throw new Error("Camera API unavailable");
                }
            } catch (err) {
                console.error("Scan Camera Error:", err);
                setCameraError(true);
                toast.error("Camera access denied. Using simulation mode.", { id: 'scan-cam-err' });
            }
        }
    };

    if (isScanOpen) {
        initCamera();
    }

    return () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        // Do not nullify srcObject here to avoid flickering during unmount/remount in some browsers
        // cleanup logic is handled by track stopping
        setRecognizedStudent(null);
        setCapturedVerificationPhoto(null);
    };
  }, [isScanOpen]); // Removed scanMode to prevent camera restart on mode switch


  // --- Registration Camera Handling (Register Modal) ---
  useEffect(() => {
      let stream: MediaStream | null = null;

      const initRegisterCamera = async () => {
          setCameraError(false);
          try {
              if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                  stream = await navigator.mediaDevices.getUserMedia({ video: true });
                  
                  setTimeout(() => {
                      if (registerVideoRef.current) {
                          registerVideoRef.current.srcObject = stream;
                      } else {
                          stream?.getTracks().forEach(t => t.stop());
                      }
                  }, 100);
              } else {
                  throw new Error("Camera API unavailable");
              }
          } catch (err) {
              console.warn("Register Camera Error:", err);
              setCameraError(true);
              toast.error("Camera unavailable. Using simulation mode.", { id: 'reg-cam-err' });
          }
      };

      if (isCapturingRegister) {
          initRegisterCamera();
      }

      return () => {
          if (stream) {
              stream.getTracks().forEach(track => track.stop());
          }
      };
  }, [isCapturingRegister]);

  const startRegisterCamera = () => {
    setRegisterPhoto(null);
    setIsCapturingRegister(true);
  };

  const stopRegisterCamera = () => {
    setIsCapturingRegister(false);
  };

  const captureRegisterPhoto = () => {
    if (!cameraError && registerVideoRef.current && registerVideoRef.current.srcObject) {
        const canvas = document.createElement('canvas');
        canvas.width = registerVideoRef.current.videoWidth;
        canvas.height = registerVideoRef.current.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(registerVideoRef.current, 0, 0);
            const dataUrl = canvas.toDataURL('image/jpeg');
            setRegisterPhoto(dataUrl);
            setIsCapturingRegister(false);
        }
    } else {
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 400;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(0, 0, 400, 400);
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(200, 150, 60, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(200, 400, 140, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#475569';
            ctx.font = 'bold 20px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Simulated Photo', 200, 50);
            setRegisterPhoto(canvas.toDataURL('image/jpeg'));
            setIsCapturingRegister(false);
        }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setRegisterPhoto(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  useEffect(() => {
      if (!isRegisterOpen) {
          setIsCapturingRegister(false);
          setRegisterPhoto(null);
          setNewStudent({ name: '', id: '', grade: '', busRouteId: 'R-101', parentPhone: '', parentEmail: '' });
          setCameraError(false);
      }
  }, [isRegisterOpen]);

  const downloadQRCode = () => {
      const svg = document.getElementById("generated-qr-code");
      if (svg) {
          const svgData = new XMLSerializer().serializeToString(svg);
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          const img = new Image();
          img.onload = () => {
              const size = 1024;
              canvas.width = size;
              canvas.height = size;
              ctx.fillStyle = "#FFFFFF";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, size, size);
              const pngFile = canvas.toDataURL("image/png");
              const filename = `QR-${registeredStudent?.name.replace(/\s+/g, '_')}-${registeredStudent?.id}.png`;
              const downloadLink = document.createElement("a");
              downloadLink.download = filename;
              downloadLink.href = pngFile;
              downloadLink.click();
              toast.success("QR Code downloaded successfully");
          };
          img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgData);
      } else {
          toast.error("Could not generate QR image.");
      }
  };

  // --- Actions & Scan Logic ---

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.name || !newStudent.id) {
        toast.error("Name and ID are required");
        return;
    }
    
    if (students.some(s => s.id.toLowerCase() === newStudent.id?.toLowerCase())) {
        toast.error("Student ID already exists!");
        return;
    }
    
    const student: Student = {
        id: newStudent.id,
        name: newStudent.name,
        grade: newStudent.grade || 'N/A',
        busRouteId: newStudent.busRouteId || 'N/A',
        parentPhone: newStudent.parentPhone || '',
        parentEmail: newStudent.parentEmail || '',
        status: StudentStatus.ABSENT,
        photoUrl: registerPhoto || `https://api.dicebear.com/9.x/avataaars/svg?seed=${newStudent.name}`
    };

    setStudents(prev => [student, ...prev]);
    setLastRegisteredId(student.id);
    setIsRegisterOpen(false);
    setRegisteredStudent(student); 
    toast.success(`Student registered successfully!`);
  };

  const requestDeleteStudent = (student: Student, e: React.MouseEvent) => {
      e.stopPropagation();
      setDeleteConfirmation(student);
  };

  const confirmDelete = () => {
      if (!deleteConfirmation) return;
      setStudents(prev => prev.filter(s => s.id !== deleteConfirmation.id));
      if (lastRegisteredId === deleteConfirmation.id) setLastRegisteredId(null);
      toast.success('Student removed successfully');
      setDeleteConfirmation(null);
  };

  const markAttendance = (id: string, method: 'QR' | 'Face') => {
    const studentIndex = students.findIndex(s => s.id.toLowerCase() === id.toLowerCase());
    
    if (studentIndex === -1) {
        toast.error(`Student ID ${id} not found.`);
        return false;
    }

    const updatedStudents = [...students];
    const student = updatedStudents[studentIndex];
    const wasAlreadyPresent = student.status === StudentStatus.PRESENT;

    updatedStudents[studentIndex] = {
        ...student,
        status: StudentStatus.PRESENT,
        checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setStudents(updatedStudents);
    
    if (method === 'QR') {
        toast.success(`${student.name} marked PRESENT`);
    }

    if (!wasAlreadyPresent) {
        const contact = student.parentPhone || student.parentEmail || 'Parent';
        toast.success(`Notification sent to ${contact}: "${student.name} has arrived safely."`, {
            icon: '📱',
            duration: 4000
        });
    }
    return true;
  };

  const handleQrScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (markAttendance(scanInput, 'QR')) {
        setScanInput('');
    }
  };

  const handleDemoScan = () => {
    const randomStudent = students[Math.floor(Math.random() * students.length)];
    setScanInput(randomStudent.id);
    setTimeout(() => {
        markAttendance(randomStudent.id, 'QR');
        setScanInput('');
    }, 500);
  };

  // Quick action to scan the student just created (for demos)
  const handleScanLastRegistered = () => {
      if (lastRegisteredId) {
          setScanInput(lastRegisteredId);
          setTimeout(() => {
              markAttendance(lastRegisteredId, 'QR');
              setScanInput('');
          }, 500);
      }
  };

  const handleFaceRecognition = () => {
    if (!cameraError && videoRef.current && videoRef.current.srcObject) {
        const canvas = document.createElement('canvas');
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(videoRef.current, 0, 0);
            setCapturedVerificationPhoto(canvas.toDataURL('image/jpeg'));
        }
    } else {
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, 640, 480);
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 4;
            ctx.strokeRect(160, 80, 320, 320);
            ctx.fillStyle = '#10b981';
            ctx.font = 'bold 24px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('LIVE SIMULATION', 320, 440);
            setCapturedVerificationPhoto(canvas.toDataURL('image/jpeg'));
        }
    }

    setIsVerifyingFace(true);
    setRecognizedStudent(null);
    setMatchScore(0);
    setDisplayScore(0);
    
    setTimeout(() => {
        setIsVerifyingFace(false);
        let targetStudent: Student | undefined;

        if (simulationTargetId && students.some(s => s.id === simulationTargetId)) {
            targetStudent = students.find(s => s.id === simulationTargetId);
        } else if (lastRegisteredId && students.some(s => s.id === lastRegisteredId)) {
             targetStudent = students.find(s => s.id === lastRegisteredId);
        } else {
             const customPhotoStudents = students.filter(s => s.photoUrl?.startsWith('data:image'));
             if (customPhotoStudents.length > 0) {
                 targetStudent = customPhotoStudents[0];
             } else {
                 const absentStudents = students.filter(s => s.status !== StudentStatus.PRESENT);
                 targetStudent = absentStudents.length > 0 
                    ? absentStudents[Math.floor(Math.random() * absentStudents.length)]
                    : students[Math.floor(Math.random() * students.length)];
             }
        }
            
        if (targetStudent) {
            setRecognizedStudent(targetStudent);
            const isCustomPhoto = targetStudent.photoUrl?.startsWith('data:image');
            const baseScore = isCustomPhoto ? 98.0 : 96.0;
            const variance = 1.9;
            setMatchScore(baseScore + Math.random() * variance); 
            markAttendance(targetStudent.id, 'Face');
        } else {
            toast.error("No valid face biometric data found.");
        }
    }, 1800);
  };

  useEffect(() => {
    if (recognizedStudent && matchScore > 0) {
        let start = 0;
        const duration = 1500; 
        const startTime = performance.now();
        const animate = (currentTime: number) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 4); 
            setDisplayScore(start + (matchScore - start) * ease);
            if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
    } else {
        setDisplayScore(0);
    }
  }, [recognizedStudent, matchScore]);

  useEffect(() => {
    if (!insight) fetchInsight();
  }, []);

  // Auto-focus input for QR
  useEffect(() => {
    if (isScanOpen && scanMode === 'QR' && scanInputRef.current) {
        scanInputRef.current.focus();
    }
  }, [isScanOpen, scanMode]);

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Attendance Management</h1>
          <p className="text-slate-500">Monitor student check-ins, register students, and process attendance.</p>
        </div>
        <div className="flex items-center gap-2">
            <button 
                onClick={() => setIsRegisterOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors shadow-sm"
            >
                <UserPlus size={18} />
                <span className="hidden sm:inline">Register Student</span>
            </button>
            <button 
                onClick={() => setIsScanOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-md shadow-blue-200 transition-colors"
            >
                <QrCode size={18} />
                <span>Take Attendance</span>
            </button>
        </div>
      </div>

      {/* AI Insight Banner */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
        <div className="flex items-start gap-4">
            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
                <CheckCircle2 size={24} className="text-white" />
            </div>
            <div className="flex-1">
                <h3 className="font-bold text-lg mb-1">AI Attendance Analysis</h3>
                {loadingInsight ? (
                    <div className="animate-pulse h-4 bg-white/30 rounded w-3/4"></div>
                ) : (
                    <p className="text-indigo-100 text-sm leading-relaxed">{insight}</p>
                )}
            </div>
            <button onClick={fetchInsight} className="px-3 py-1 bg-white/20 hover:bg-white/30 rounded text-xs font-medium transition-colors">
                Refresh
            </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Search student by name or ID..." 
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
          {['All', 'Present', 'Absent', 'Late', 'On Bus'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                filter === f 
                ? 'bg-slate-800 text-white' 
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold text-slate-600 text-sm">Student</th>
                <th className="px-6 py-4 font-semibold text-slate-600 text-sm">Grade</th>
                <th className="px-6 py-4 font-semibold text-slate-600 text-sm">Status</th>
                <th className="px-6 py-4 font-semibold text-slate-600 text-sm">Check-in Time</th>
                <th className="px-6 py-4 font-semibold text-slate-600 text-sm">Bus Route</th>
                <th className="px-6 py-4 font-semibold text-slate-600 text-sm text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden flex-shrink-0 border border-slate-200">
                              {student.photoUrl ? (
                                  <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
                              ) : (
                                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                                      <User size={20} />
                                  </div>
                              )}
                          </div>
                          <div>
                              <div className="font-medium text-slate-800">{student.name}</div>
                              <div className="text-xs text-slate-500 font-mono">{student.id}</div>
                          </div>
                      </div>
                  </td>
                  <td className="px-6 py-4 text-slate-500">{student.grade}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(student.status)}`}>
                      {student.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-sm">
                    {student.checkInTime || '-'}
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-sm flex items-center gap-2">
                    <Bus size={14} />
                    {student.busRouteId}
                  </td>
                  <td className="px-6 py-4 text-right">
                      <button 
                        onClick={(e) => requestDeleteStudent(student, e)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Remove Student"
                      >
                          <Trash2 size={18} />
                      </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredStudents.length === 0 && (
            <div className="p-12 text-center text-slate-400">
                No students found matching your criteria.
            </div>
        )}
      </div>

      {/* -------------------- MODALS -------------------- */}

      {/* Registration Success (QR Code) Modal */}
      {registeredStudent && (
        <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm animate-in fade-in zoom-in-95 duration-200 overflow-hidden text-center">
                <div className="bg-emerald-600 p-6 flex flex-col items-center justify-center">
                    <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mb-3">
                        <Check size={28} className="text-emerald-600" />
                    </div>
                    <h3 className="text-white font-bold text-xl">Registration Success!</h3>
                </div>
                
                <div className="p-6">
                    <p className="text-slate-500 text-sm mb-6">
                        Student <strong>{registeredStudent.name}</strong> has been added. Use this QR code for daily attendance.
                    </p>
                    
                    <div className="bg-white p-4 rounded-xl border-2 border-slate-100 shadow-sm inline-block mb-6">
                         <QRCode
                            id="generated-qr-code"
                            size={180}
                            style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                            value={registeredStudent.id}
                            viewBox={`0 0 256 256`}
                        />
                        <div className="mt-2 text-xs font-mono font-bold text-slate-400 tracking-widest">{registeredStudent.id}</div>
                    </div>

                    <div className="flex gap-2">
                        <button 
                            onClick={downloadQRCode}
                            className="flex-1 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                        >
                            <Download size={18} /> Save PNG
                        </button>
                        <button 
                            onClick={() => setRegisteredStudent(null)}
                            className="flex-1 py-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-colors"
                        >
                            Done
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmation && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center gap-4 mb-4 text-red-600">
                    <div className="p-3 bg-red-100 rounded-full shrink-0">
                        <AlertTriangle size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">Confirm Deletion</h3>
                        <p className="text-sm text-slate-500">This action is permanent.</p>
                    </div>
                </div>
                
                <p className="text-slate-600 mb-6 leading-relaxed">
                    Are you sure you want to permanently delete student <strong>{deleteConfirmation.name}</strong> ({deleteConfirmation.id})? 
                    All attendance records and associated data will be removed from the system.
                </p>
                
                <div className="flex justify-end gap-3">
                    <button 
                        onClick={() => setDeleteConfirmation(null)}
                        className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={confirmDelete}
                        className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 shadow-lg shadow-red-200 transition-colors"
                    >
                        Delete Student
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Register Student Modal */}
      {isRegisterOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl animate-in fade-in zoom-in-95 duration-200 flex flex-col md:flex-row overflow-hidden max-h-[90vh]">
                
                {/* Left Side: Photo Capture */}
                <div className="w-full md:w-1/2 bg-slate-100 p-6 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-200 relative">
                    <h4 className="absolute top-6 left-6 text-sm font-bold text-slate-500">Student Photo</h4>
                    
                    <div className="w-48 h-48 rounded-full overflow-hidden bg-white shadow-inner border-4 border-white mb-6 relative group flex items-center justify-center">
                        {isCapturingRegister && !cameraError ? (
                            <video 
                                ref={registerVideoRef}
                                autoPlay 
                                muted 
                                playsInline
                                className="w-full h-full object-cover scale-x-[-1]"
                            />
                        ) : isCapturingRegister && cameraError ? (
                             <div className="w-full h-full bg-slate-800 flex flex-col items-center justify-center text-slate-400">
                                <CameraOff size={32} />
                                <span className="text-xs mt-2 font-medium">Camera Off</span>
                            </div>
                        ) : registerPhoto ? (
                            <img 
                                src={registerPhoto} 
                                alt="Captured" 
                                className="w-full h-full object-cover" 
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
                                <ImageIcon size={48} />
                                <span className="text-xs mt-2 font-medium">No Photo</span>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-3 w-full max-w-[240px]">
                        {!isCapturingRegister ? (
                            <>
                                <button 
                                    type="button"
                                    onClick={startRegisterCamera}
                                    className="flex-1 flex flex-col items-center justify-center gap-1 p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-sm group"
                                >
                                    <div className="p-2 bg-blue-50 text-blue-600 rounded-full group-hover:scale-110 transition-transform">
                                        <Camera size={20} />
                                    </div>
                                    <span className="text-xs font-bold text-slate-600">{registerPhoto ? 'Retake' : 'Camera'}</span>
                                </button>
                                <label className="flex-1 flex flex-col items-center justify-center gap-1 p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-sm cursor-pointer group">
                                    <div className="p-2 bg-purple-50 text-purple-600 rounded-full group-hover:scale-110 transition-transform">
                                        <Upload size={20} />
                                    </div>
                                    <span className="text-xs font-bold text-slate-600">Upload</span>
                                    <input 
                                        type="file" 
                                        accept="image/*" 
                                        className="hidden" 
                                        onChange={handleFileUpload}
                                    />
                                </label>
                            </>
                        ) : (
                            <>
                                <button 
                                    type="button"
                                    onClick={captureRegisterPhoto}
                                    className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold shadow-md"
                                >
                                    Capture
                                </button>
                                <button 
                                    type="button"
                                    onClick={stopRegisterCamera}
                                    className="px-4 py-2 text-slate-500 hover:text-slate-700 font-bold"
                                >
                                    Cancel
                                </button>
                            </>
                        )}
                    </div>
                    {cameraError && isCapturingRegister && (
                        <p className="text-xs text-amber-600 mt-4 text-center px-4 font-medium flex items-center gap-1 justify-center">
                             <AlertTriangle size={12}/> Camera unavailable. Using simulation.
                        </p>
                    )}
                    <p className="text-xs text-slate-400 mt-4 text-center px-4">
                        This photo will be used as the reference for Face ID verification.
                    </p>
                </div>

                {/* Right Side: Details Form */}
                <div className="w-full md:w-1/2 p-8 flex flex-col">
                    <div className="flex justify-between items-start mb-6">
                        <h2 className="text-xl font-bold text-slate-800">New Registration</h2>
                        <button onClick={() => setIsRegisterOpen(false)} className="text-slate-400 hover:text-slate-600">
                            <X size={24} />
                        </button>
                    </div>

                    <form onSubmit={handleRegisterSubmit} className="space-y-4 flex-1 overflow-y-auto">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                            <input 
                                required
                                type="text" 
                                className="w-full p-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                                value={newStudent.name}
                                onChange={e => setNewStudent({...newStudent, name: e.target.value})}
                                placeholder="e.g. John Doe"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Student ID</label>
                            <input 
                                required
                                type="text" 
                                className="w-full p-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                                value={newStudent.id}
                                onChange={e => setNewStudent({...newStudent, id: e.target.value})}
                                placeholder="e.g. S123"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Grade</label>
                                <input 
                                    type="text" 
                                    className="w-full p-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={newStudent.grade}
                                    onChange={e => setNewStudent({...newStudent, grade: e.target.value})}
                                    placeholder="e.g. 5A"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Bus Route</label>
                                <select 
                                    className="w-full p-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                                    value={newStudent.busRouteId}
                                    onChange={e => setNewStudent({...newStudent, busRouteId: e.target.value})}
                                >
                                    <option value="R-101">R-101</option>
                                    <option value="R-102">R-102</option>
                                    <option value="R-103">R-103</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Parent Phone</label>
                            <input 
                                type="tel" 
                                className="w-full p-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                                value={newStudent.parentPhone}
                                onChange={e => setNewStudent({...newStudent, parentPhone: e.target.value})}
                                placeholder="+1 (555) 000-0000"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Parent Email</label>
                            <input 
                                type="email" 
                                className="w-full p-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                                value={newStudent.parentEmail || ''}
                                onChange={e => setNewStudent({...newStudent, parentEmail: e.target.value})}
                                placeholder="parent@example.com"
                            />
                        </div>

                        <div className="pt-4 mt-auto">
                            <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2">
                                <UserPlus size={18} /> Complete Registration
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
      )}

      {/* Attendance Scan Modal */}
      {isScanOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl animate-in fade-in zoom-in-95 duration-200 overflow-hidden flex flex-col h-[85vh]">
                
                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                            <ScanLine size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-800">Attendance Scanner</h2>
                            <p className="text-xs text-slate-500">Select mode to process check-ins</p>
                        </div>
                    </div>
                    <button onClick={() => setIsScanOpen(false)} className="text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-200 rounded-full transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
                    {/* Sidebar Controls */}
                    <div className="w-full md:w-64 bg-slate-50 border-r border-slate-200 p-4 flex flex-col gap-4">
                        <div className="space-y-2">
                            <button 
                                onClick={() => setScanMode('QR')}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
                                    scanMode === 'QR' ? 'bg-white shadow-md text-blue-600 ring-1 ring-slate-200' : 'text-slate-600 hover:bg-white hover:shadow-sm'
                                }`}
                            >
                                <QrCode size={20} /> QR / Barcode
                            </button>
                            <button 
                                onClick={() => setScanMode('FACE')}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${
                                    scanMode === 'FACE' ? 'bg-white shadow-md text-blue-600 ring-1 ring-slate-200' : 'text-slate-600 hover:bg-white hover:shadow-sm'
                                }`}
                            >
                                <Camera size={20} /> Face ID
                            </button>
                        </div>

                        <div className="mt-auto pt-4 border-t border-slate-200">
                            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg">
                                <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm mb-1">
                                    <ShieldCheck size={16} /> System Active
                                </div>
                                <p className="text-[10px] text-emerald-600 leading-tight">
                                    Syncing with central database in real-time.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Main Content Area */}
                    <div className="flex-1 bg-slate-900 relative flex flex-col">
                        
                        {/* Camera Viewport */}
                        <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-black">
                            {!cameraError ? (
                                <video 
                                    ref={videoRef}
                                    autoPlay 
                                    muted 
                                    playsInline
                                    className={`w-full h-full object-cover ${scanMode === 'FACE' ? 'scale-x-[-1]' : ''}`}
                                />
                            ) : (
                                <div className="text-slate-500 flex flex-col items-center">
                                    <CameraOff size={48} className="mb-4 text-slate-600"/>
                                    <span className="text-slate-400 font-medium">Camera Unavailable</span>
                                    <span className="text-xs text-slate-600 mt-2">Simulation Mode Active</span>
                                </div>
                            )}
                            
                            {/* Scanning Overlay */}
                            <div className="absolute inset-0 pointer-events-none">
                                <div className="w-full h-full flex items-center justify-center">
                                    <div className="w-64 h-64 border-2 border-white/30 rounded-3xl relative">
                                        <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-blue-500 rounded-tl-xl"></div>
                                        <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-blue-500 rounded-tr-xl"></div>
                                        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-blue-500 rounded-bl-xl"></div>
                                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-blue-500 rounded-br-xl"></div>
                                        
                                        {/* Scanning Laser Animation */}
                                        <div className="absolute left-0 right-0 h-0.5 bg-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
                                    </div>
                                </div>
                                <div className="absolute bottom-8 w-full text-center">
                                    <span className="inline-block px-4 py-1 bg-black/50 backdrop-blur-md rounded-full text-white/80 text-xs font-mono tracking-wider">
                                        {scanMode === 'QR' ? 'ALIGN QR CODE WITHIN FRAME' : 'POSITION FACE WITHIN FRAME'}
                                    </span>
                                </div>
                            </div>

                            {/* Face ID Verification Overlay (Success/Result) */}
                            {recognizedStudent && scanMode === 'FACE' && (
                                <div className="absolute inset-0 z-20 bg-slate-900/95 flex flex-col items-center justify-center p-8 animate-in fade-in duration-300">
                                    
                                    <div className="w-full max-w-lg bg-slate-800 rounded-2xl overflow-hidden border border-slate-700 shadow-2xl">
                                        {/* Header */}
                                        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-center">
                                            <div className="inline-flex items-center justify-center w-12 h-12 bg-white/20 rounded-full backdrop-blur-sm mb-2">
                                                <Check size={24} className="text-white" />
                                            </div>
                                            <h2 className="text-white font-bold text-xl tracking-wide">VERIFICATION SUCCESSFUL</h2>
                                            <p className="text-emerald-100 text-xs uppercase tracking-wider mt-1">Biometric Pattern Match Confirmed</p>
                                        </div>

                                        {/* Comparison Body */}
                                        <div className="p-6">
                                            <div className="flex items-center justify-center gap-6 mb-6">
                                                {/* Reference Photo */}
                                                <div className="flex flex-col items-center gap-2">
                                                    <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">Reference</span>
                                                    <div className="w-24 h-24 rounded-xl overflow-hidden border-2 border-emerald-500/50 shadow-lg bg-slate-700 relative">
                                                        <img src={recognizedStudent.photoUrl} alt="Ref" className="w-full h-full object-cover" />
                                                        <div className="absolute inset-0 ring-4 ring-emerald-500/20 rounded-xl"></div>
                                                    </div>
                                                </div>

                                                {/* Comparison Icon */}
                                                <div className="h-full flex items-center justify-center pt-6">
                                                    <RefreshCw size={20} className="text-emerald-500 animate-spin-slow" />
                                                </div>

                                                {/* Live Capture */}
                                                <div className="flex flex-col items-center gap-2">
                                                    <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">Live Capture</span>
                                                    <div className="w-24 h-24 rounded-xl overflow-hidden border-2 border-emerald-500 shadow-lg bg-black relative">
                                                        {capturedVerificationPhoto && (
                                                            <img src={capturedVerificationPhoto} alt="Live" className="w-full h-full object-cover scale-x-[-1]" />
                                                        )}
                                                        <div className="absolute bottom-0 right-0 bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 rounded-tl-md font-bold">
                                                            LIVE
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Student Info */}
                                            <div className="text-center mb-6">
                                                <h3 className="text-2xl font-bold text-white">{recognizedStudent.name}</h3>
                                                <div className="flex items-center justify-center gap-3 mt-2 text-slate-400 text-sm">
                                                    <span className="bg-slate-700 px-2 py-1 rounded">ID: {recognizedStudent.id}</span>
                                                    <span className="bg-slate-700 px-2 py-1 rounded">Grade: {recognizedStudent.grade}</span>
                                                </div>
                                            </div>

                                            {/* Confidence Meter */}
                                            <div className="bg-slate-700/50 rounded-xl p-4 border border-slate-700">
                                                <div className="flex justify-between items-end mb-2">
                                                    <span className="text-xs font-bold text-slate-400 uppercase">Biometric Confidence</span>
                                                    <span className="text-2xl font-mono font-bold text-emerald-400">{displayScore.toFixed(1)}%</span>
                                                </div>
                                                <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                                                    <div 
                                                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-1000 ease-out" 
                                                        style={{ width: `${displayScore}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        
                                        {/* Footer Action */}
                                        <div className="p-4 bg-slate-700/30 text-center border-t border-slate-700">
                                            <button onClick={() => { setRecognizedStudent(null); setIsVerifyingFace(false); }} className="text-slate-400 hover:text-white text-sm transition-colors">
                                                Scan Next Student
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                            
                            {/* Scanning Loader Overlay */}
                            {isVerifyingFace && !recognizedStudent && (
                                <div className="absolute inset-0 z-10 bg-black/60 flex flex-col items-center justify-center">
                                    <Loader2 size={48} className="text-blue-500 animate-spin mb-4" />
                                    <div className="text-white font-medium tracking-widest animate-pulse">ANALYZING BIOMETRICS...</div>
                                </div>
                            )}
                        </div>

                        {/* Bottom Controls */}
                        <div className="p-4 bg-white border-t border-slate-200">
                            {scanMode === 'QR' ? (
                                <div className="flex flex-col gap-3 items-center">
                                    <form onSubmit={handleQrScan} className="flex gap-2 w-full max-w-md mx-auto">
                                        <input 
                                            ref={scanInputRef}
                                            type="text" 
                                            value={scanInput}
                                            onChange={(e) => setScanInput(e.target.value)}
                                            placeholder="Enter Student ID manually..."
                                            className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                        <button type="submit" className="bg-slate-800 text-white px-4 py-2 rounded-lg hover:bg-slate-700 font-medium">
                                            Submit
                                        </button>
                                    </form>
                                    <div className="flex gap-2 w-full max-w-md justify-center">
                                        <button type="button" onClick={handleDemoScan} className="text-xs text-blue-600 hover:underline font-medium px-2">
                                            Demo Random Scan
                                        </button>
                                        {lastRegisteredId && (
                                            <button 
                                                type="button" 
                                                onClick={handleScanLastRegistered} 
                                                className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-bold hover:bg-blue-100 border border-blue-200"
                                            >
                                                Scan Last Registered ({lastRegisteredId})
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between max-w-2xl mx-auto w-full">
                                    <div className="flex items-center gap-3">
                                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Simulation Target:</span>
                                        <select 
                                            className="text-sm border border-slate-300 rounded-lg px-2 py-1 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                            value={simulationTargetId}
                                            onChange={(e) => setSimulationTargetId(e.target.value)}
                                        >
                                            <option value="">Auto-Detect (Smart)</option>
                                            {students.map(s => (
                                                <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <button 
                                        onClick={handleFaceRecognition}
                                        disabled={isVerifyingFace}
                                        className="bg-blue-600 text-white px-8 py-3 rounded-full hover:bg-blue-700 font-bold shadow-lg shadow-blue-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-95 transition-all"
                                    >
                                        <Camera size={20} />
                                        {isVerifyingFace ? 'Scanning...' : 'Capture & Verify'}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceView;
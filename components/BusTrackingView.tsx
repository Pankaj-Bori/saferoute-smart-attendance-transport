
import React, { useState, useEffect, useRef } from 'react';
import { Bus, MapPin, Navigation, AlertCircle, Fuel, Clock, Users, Phone, Video, Search, Gauge, MoreVertical, X, MessageSquare, Send, Edit, UserCog, Save, Share2 } from 'lucide-react';
import { MOCK_BUSES } from '../constants';
import { BusData, BusStatus } from '../types';
import toast from 'react-hot-toast';

const BusTrackingView: React.FC = () => {
  const [buses, setBuses] = useState<BusData[]>(MOCK_BUSES);
  const [selectedBus, setSelectedBus] = useState<BusData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Contact Modal State
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [messageText, setMessageText] = useState('');

  // Edit Driver Modal State
  const [isEditDriverOpen, setIsEditDriverOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({ name: '', contact: '' });
  
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<{ [key: string]: any }>({});
  const routesRef = useRef<{ [key: string]: any }>({});

  // --- Bus Movement Simulation ---
  useEffect(() => {
    const interval = setInterval(() => {
      setBuses(currentBuses => currentBuses.map(bus => {
        if (bus.status === BusStatus.MOVING) {
          // Randomized movement logic to simulate driving
          const dx = (Math.random() - 0.5) * 1.5;
          const dy = (Math.random() - 0.5) * 1.5;
          
          // Update Speed randomly based on status
          const newSpeed = Math.max(0, Math.min(80, bus.speed + (Math.random() - 0.5) * 10));

          return {
            ...bus,
            speed: Math.floor(newSpeed),
            coordinates: {
              x: Math.max(5, Math.min(95, bus.coordinates.x + dx)),
              y: Math.max(5, Math.min(95, bus.coordinates.y + dy))
            }
          };
        }
        return bus;
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // --- Leaflet Map Logic ---
  useEffect(() => {
      const L = (window as any).L;
      if (!L || !mapContainerRef.current) return;

      if (!mapInstanceRef.current) {
          // Init Map: Centered on a simulated city area
          mapInstanceRef.current = L.map(mapContainerRef.current).setView([51.505, -0.10], 12);
          
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              attribution: '&copy; OpenStreetMap contributors',
              className: 'map-tiles'
          }).addTo(mapInstanceRef.current);

          // Force resize to prevent gray box
          setTimeout(() => mapInstanceRef.current.invalidateSize(), 100);
      }

      return () => {
          if (mapInstanceRef.current) {
              mapInstanceRef.current.remove();
              mapInstanceRef.current = null;
          }
      };
  }, []);

  // --- Update Markers & Routes ---
  useEffect(() => {
      const L = (window as any).L;
      if (!L || !mapInstanceRef.current) return;

      const BASE_LAT = 51.53;
      const BASE_LNG = -0.18;
      const LAT_SPAN = -0.06;
      const LNG_SPAN = 0.16;

      buses.forEach(bus => {
          const lat = BASE_LAT + (bus.coordinates.y / 100) * LAT_SPAN;
          const lng = BASE_LNG + (bus.coordinates.x / 100) * LNG_SPAN;

          // 1. Manage Marker
          let marker = markersRef.current[bus.id];

          if (!marker) {
              const colorClass = bus.status === BusStatus.MOVING ? 'bg-emerald-500' : 
                                 bus.status === BusStatus.DELAYED ? 'bg-amber-500' : 'bg-slate-500';
              
              const iconHtml = `
                  <div class="relative w-10 h-10 rounded-full shadow-xl border-4 border-white flex items-center justify-center text-white ${colorClass} transition-all duration-300 transform hover:scale-110">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="17" cy="18" r="2"/></svg>
                  </div>
              `;

              const icon = L.divIcon({
                  className: 'custom-bus-marker-lg',
                  html: iconHtml,
                  iconSize: [40, 40],
                  iconAnchor: [20, 40],
              });

              marker = L.marker([lat, lng], { icon }).addTo(mapInstanceRef.current);
              marker.on('click', () => {
                  setSelectedBus(bus);
                  mapInstanceRef.current.flyTo([lat, lng], 14, { duration: 1.5 });
              });
              markersRef.current[bus.id] = marker;

              // 2. Initialize Planned Route (Polyline) - Created only once
              if (!routesRef.current[bus.id]) {
                   // Map 0-100 grid route points to LatLng
                   const routeLatLngs = bus.routeCoordinates.map(pt => [
                        BASE_LAT + (pt.y / 100) * LAT_SPAN,
                        BASE_LNG + (pt.x / 100) * LNG_SPAN
                   ]);
                   
                   const polyline = L.polyline(routeLatLngs, { 
                       color: '#3b82f6', 
                       weight: 5, 
                       opacity: 0, // Hidden by default until selected
                       lineCap: 'round',
                       lineJoin: 'round'
                   }).addTo(mapInstanceRef.current);
                   
                   routesRef.current[bus.id] = polyline;
              }

          } else {
              // Smoothly move marker
              marker.setLatLng([lat, lng]);
              
              // Update marker click closure to reference latest bus data
              marker.off('click');
              marker.on('click', () => {
                   setSelectedBus(bus);
                   mapInstanceRef.current.flyTo([lat, lng], 14, { duration: 1.5 });
              });
          }
      });

      // Sync selected bus data state if it's currently open
      if (selectedBus) {
          const updated = buses.find(b => b.id === selectedBus.id);
          // Only update telemetry fields to avoid overwriting transient UI state if needed
          if (updated) {
               // We need to keep the "selected" state in sync with the "buses" state for things like speed/fuel
               // However, if we are editing, we don't want to overwrite local modal state.
               // Since editFormData is separate, this is safe.
               setSelectedBus(updated);
          }
      }

  }, [buses]);

  // --- Effect: Handle Selection / Route Visibility ---
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    
    // Iterate through all initialized routes
    Object.keys(routesRef.current).forEach(busId => {
        const polyline = routesRef.current[busId];
        
        if (selectedBus && selectedBus.id === busId) {
            // Highlight selected route
            polyline.setStyle({ opacity: 0.8, weight: 6, color: '#3b82f6' });
            polyline.bringToBack(); // Keep markers on top
            
            // Optional: Fit bounds to route
            // mapInstanceRef.current.fitBounds(polyline.getBounds(), { padding: [50, 50], maxZoom: 14 });
        } else {
            // Hide others
            polyline.setStyle({ opacity: 0 }); 
        }
    });

  }, [selectedBus]);

  const handleSendMessage = (e: React.FormEvent) => {
      e.preventDefault();
      if (!messageText.trim()) return;
      
      toast.success(`Message sent to ${selectedBus?.driverName}`);
      setMessageText('');
      setIsContactOpen(false);
  };
  
  const handleShareTracking = () => {
    if (!selectedBus) return;
    
    // Simulate API call to send SMS
    const mockLink = `https://saferoute.app/track/${selectedBus.id.replace(/\s/g, '')}`;
    toast.promise(
        new Promise((resolve) => setTimeout(resolve, 1500)),
        {
            loading: 'Generating secure tracking link...',
            success: `SMS sent to parents: "Track ${selectedBus.id} live at ${mockLink}"`,
            error: 'Failed to share location.'
        }
    );
  };

  const handleOpenEditDriver = () => {
      if (selectedBus) {
          setEditFormData({
              name: selectedBus.driverName,
              contact: selectedBus.driverContact
          });
          setIsEditDriverOpen(true);
      }
  };

  const handleSaveDriver = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedBus) return;

      // Use functional update to ensure we don't overwrite recent position updates from the simulation loop
      setBuses(currentBuses => currentBuses.map(b => {
          if (b.id === selectedBus.id) {
              return { 
                  ...b, 
                  driverName: editFormData.name,
                  driverContact: editFormData.contact
              };
          }
          return b;
      }));

      // Update selectedBus immediately for UI responsiveness
      setSelectedBus(prev => prev ? ({
          ...prev,
          driverName: editFormData.name,
          driverContact: editFormData.contact
      }) : null);
      
      setIsEditDriverOpen(false);
      toast.success("Driver details updated successfully");
  };

  const getStatusColor = (status: BusStatus) => {
    switch (status) {
        case BusStatus.MOVING: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
        case BusStatus.DELAYED: return 'bg-amber-100 text-amber-700 border-amber-200';
        case BusStatus.STOPPED: return 'bg-slate-100 text-slate-700 border-slate-200';
        case BusStatus.OFFLINE: return 'bg-red-100 text-red-700 border-red-200';
    }
  };

  const filteredBuses = buses.filter(b => 
      b.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
      b.driverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.route.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col gap-6 relative">
      
      {/* Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100">
          <div>
              <h1 className="text-xl font-bold text-slate-800">Fleet Operations</h1>
              <p className="text-sm text-slate-500">Real-time GPS tracking and telemetry</p>
          </div>
          <div className="flex gap-3">
              <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                      type="text" 
                      placeholder="Search fleet..." 
                      className="pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                  />
              </div>
              <button className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
                  Filter Map
              </button>
          </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
          
          {/* Sidebar List */}
          <div className="w-full lg:w-80 flex flex-col bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
             <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                 <span className="font-bold text-slate-700 text-sm">Active Units ({filteredBuses.length})</span>
                 <MoreVertical size={16} className="text-slate-400 cursor-pointer" />
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                 {filteredBuses.map(bus => (
                     <div 
                        key={bus.id}
                        onClick={() => setSelectedBus(bus)}
                        className={`p-3 rounded-lg border transition-all cursor-pointer ${
                            selectedBus?.id === bus.id 
                            ? 'bg-blue-50 border-blue-200 shadow-sm' 
                            : 'bg-white border-slate-100 hover:border-blue-200 hover:bg-slate-50'
                        }`}
                     >
                         <div className="flex justify-between items-center mb-2">
                             <div className="flex items-center gap-2">
                                 <div className={`w-2 h-2 rounded-full ${bus.status === BusStatus.MOVING ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
                                 <span className="font-bold text-slate-800 text-sm">{bus.id}</span>
                             </div>
                             <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusColor(bus.status)}`}>
                                 {bus.status.toUpperCase()}
                             </span>
                         </div>
                         
                         <div className="text-xs text-slate-500 space-y-1">
                             <div className="flex items-center gap-1.5">
                                 <Navigation size={12} className="text-slate-400"/>
                                 <span className="truncate">{bus.route}</span>
                             </div>
                             <div className="flex items-center justify-between">
                                 <div className="flex items-center gap-1.5">
                                    <Clock size={12} className="text-slate-400"/>
                                    <span>ETA: {bus.eta}</span>
                                 </div>
                                 <div className="font-medium text-slate-700">
                                     {bus.passengers}/{bus.capacity} Pax
                                 </div>
                             </div>
                         </div>
                     </div>
                 ))}
             </div>
          </div>

          {/* Map & Command Center Panel */}
          <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden relative flex flex-col">
              
              {/* Leaflet Map Container */}
              <div ref={mapContainerRef} className="absolute inset-0 z-0 bg-slate-100" />

              {/* Map Controls Overlay (Simulated) */}
              <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
                  <button className="p-2 bg-white rounded-lg shadow-md border border-slate-200 text-slate-600 hover:bg-slate-50">
                      <Navigation size={20} />
                  </button>
                  <button className="p-2 bg-white rounded-lg shadow-md border border-slate-200 text-slate-600 hover:bg-slate-50">
                      <MapPin size={20} />
                  </button>
              </div>

              {/* Selected Bus Command Center (Slide-up Panel) */}
              {selectedBus && (
                  <div className="absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] z-[500] animate-in slide-in-from-bottom-10 duration-300 flex flex-col md:flex-row h-auto md:h-64">
                      
                      {/* Close Button Mobile */}
                      <button 
                        onClick={() => setSelectedBus(null)} 
                        className="absolute top-2 right-2 md:hidden p-1 bg-slate-100 rounded-full"
                      >
                          <X size={16} />
                      </button>

                      {/* 1. Live Feed & Map Context */}
                      <div className="w-full md:w-1/3 p-4 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col gap-3">
                          <div className="flex justify-between items-center mb-1">
                              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                  <Video size={16} className="text-red-500 animate-pulse" /> Live Cabin Feed
                              </h3>
                              <span className="text-[10px] font-mono bg-black text-red-500 px-1.5 rounded">REC</span>
                          </div>
                          <div className="flex-1 bg-black rounded-lg relative overflow-hidden group">
                              {/* Simulated CCTV Overlay */}
                              <div className="absolute top-2 left-2 text-[10px] text-white/70 font-mono">CAM-01 • {new Date().toLocaleTimeString()}</div>
                              <div className="w-full h-full opacity-60 bg-[url('https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&q=80&w=800')] bg-cover bg-center grayscale hover:grayscale-0 transition-all duration-500"></div>
                              
                              {/* Scanlines Effect */}
                              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-10 bg-[length:100%_2px,3px_100%] pointer-events-none"></div>
                          </div>
                      </div>

                      {/* 2. Telemetry Dashboard */}
                      <div className="flex-1 p-6 grid grid-cols-2 lg:grid-cols-4 gap-6 content-center">
                          
                          {/* Speed */}
                          <div className="flex flex-col items-center justify-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                              <div className="relative mb-2">
                                  <Gauge size={32} className={selectedBus.speed > 60 ? 'text-amber-500' : 'text-blue-500'} />
                                  <span className="absolute -bottom-1 -right-1 flex h-2 w-2">
                                      {selectedBus.status === BusStatus.MOVING && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
                                      <span className={`relative inline-flex rounded-full h-2 w-2 ${selectedBus.status === BusStatus.MOVING ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                                  </span>
                              </div>
                              <span className="text-2xl font-bold text-slate-800">{selectedBus.speed}</span>
                              <span className="text-xs text-slate-400 uppercase font-bold">km/h</span>
                          </div>

                          {/* Fuel */}
                          <div className="flex flex-col items-center justify-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                              <Fuel size={32} className={`mb-2 ${selectedBus.fuelLevel < 20 ? 'text-red-500' : 'text-emerald-500'}`} />
                              <span className="text-2xl font-bold text-slate-800">{selectedBus.fuelLevel}%</span>
                              <span className="text-xs text-slate-400 uppercase font-bold">Fuel Level</span>
                          </div>

                          {/* Next Stop */}
                          <div className="flex flex-col items-center justify-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                              <MapPin size={32} className="mb-2 text-indigo-500" />
                              <span className="text-lg font-bold text-slate-800 text-center leading-tight truncate w-full">{selectedBus.nextStop}</span>
                              <span className="text-xs text-slate-400 uppercase font-bold mt-1">Next Stop</span>
                          </div>

                          {/* Occupancy */}
                          <div className="flex flex-col items-center justify-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                              <Users size={32} className="mb-2 text-violet-500" />
                              <span className="text-2xl font-bold text-slate-800">{selectedBus.passengers}/{selectedBus.capacity}</span>
                              <span className="text-xs text-slate-400 uppercase font-bold">Occupancy</span>
                          </div>

                      </div>

                      {/* 3. Driver & Actions */}
                      <div className="w-full md:w-64 p-4 border-t md:border-t-0 md:border-l border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                          <div className="relative group/driver">
                              <div className="flex items-center gap-3 mb-4">
                                  <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
                                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedBus.driverName}`} alt="Driver" />
                                  </div>
                                  <div>
                                      <h4 className="font-bold text-slate-800 text-sm truncate max-w-[120px]" title={selectedBus.driverName}>{selectedBus.driverName}</h4>
                                      <p className="text-xs text-slate-500">ID: DRV-{selectedBus.id.split('-')[1]}</p>
                                  </div>
                                  {/* Edit Button */}
                                  <button 
                                      onClick={handleOpenEditDriver}
                                      className="ml-auto p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                      title="Edit Driver Details"
                                  >
                                      <Edit size={14} />
                                  </button>
                              </div>
                              <div className="space-y-2">
                                  <div className="flex justify-between text-xs">
                                      <span className="text-slate-500">Route Status</span>
                                      <span className={`font-bold ${
                                          selectedBus.status === BusStatus.DELAYED ? 'text-amber-600' : 'text-emerald-600'
                                      }`}>{selectedBus.status}</span>
                                  </div>
                                  <div className="flex justify-between text-xs">
                                      <span className="text-slate-500">ETA Next Stop</span>
                                      <span className="font-bold text-slate-700">{selectedBus.eta}</span>
                                  </div>
                              </div>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-2">
                              <button 
                                onClick={() => setIsContactOpen(true)}
                                className="flex items-center justify-center gap-1 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-sm transition-colors"
                              >
                                  <Phone size={14} /> Contact
                              </button>
                              <button 
                                onClick={handleShareTracking}
                                className="flex items-center justify-center gap-1 py-2 bg-blue-600 rounded-lg text-xs font-bold text-white hover:bg-blue-700 shadow-md shadow-blue-200 transition-colors"
                              >
                                  <Share2 size={14} /> Share Live
                              </button>
                          </div>
                      </div>
                  </div>
              )}
          </div>
      </div>

      {/* Contact Driver Modal */}
      {isContactOpen && selectedBus && (
        <div className="fixed inset-0 bg-black/50 z-[600] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
                <div className="bg-slate-800 p-6 text-center relative">
                    <button 
                        onClick={() => setIsContactOpen(false)}
                        className="absolute top-4 right-4 text-white/50 hover:text-white"
                    >
                        <X size={20} />
                    </button>
                    <div className="w-20 h-20 rounded-full border-4 border-white/10 mx-auto mb-4 overflow-hidden">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedBus.driverName}`} alt="Driver" className="w-full h-full bg-slate-700"/>
                    </div>
                    <h3 className="text-xl font-bold text-white">{selectedBus.driverName}</h3>
                    <p className="text-slate-400 text-sm">Bus {selectedBus.id} • {selectedBus.route}</p>
                </div>
                
                <div className="p-6">
                    <div className="flex gap-4 mb-6">
                        <a href={`tel:${selectedBus.driverContact}`} className="flex-1 flex flex-col items-center gap-2 p-4 rounded-xl bg-green-50 text-green-700 hover:bg-green-100 transition-colors border border-green-200">
                            <div className="w-10 h-10 rounded-full bg-green-200 flex items-center justify-center">
                                <Phone size={20} />
                            </div>
                            <span className="font-bold text-sm">Call Now</span>
                        </a>
                        <div className="flex-1 flex flex-col items-center gap-2 p-4 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
                            <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center">
                                <MessageSquare size={20} />
                            </div>
                            <span className="font-bold text-sm">Message</span>
                        </div>
                    </div>

                    <form onSubmit={handleSendMessage}>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Send Dispatch Note</label>
                        <div className="relative">
                            <textarea 
                                value={messageText}
                                onChange={(e) => setMessageText(e.target.value)}
                                placeholder="Type a message to the driver..."
                                className="w-full p-3 pr-10 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm resize-none h-24"
                            ></textarea>
                            <button 
                                type="submit"
                                className="absolute bottom-2 right-2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-md disabled:opacity-50"
                                disabled={!messageText.trim()}
                            >
                                <Send size={16} />
                            </button>
                        </div>
                    </form>
                    
                    <div className="mt-4 text-center">
                        <p className="text-xs text-slate-400">Driver Phone: <span className="font-mono text-slate-500">{selectedBus.driverContact}</span></p>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Edit Driver Modal */}
      {isEditDriverOpen && selectedBus && (
          <div className="fixed inset-0 bg-black/50 z-[600] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
                <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50 rounded-t-xl">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                            <UserCog size={20} />
                        </div>
                        <h2 className="font-bold text-slate-800">Edit Driver Profile</h2>
                    </div>
                    <button onClick={() => setIsEditDriverOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={20} />
                    </button>
                </div>
                
                <form onSubmit={handleSaveDriver} className="p-6 space-y-4">
                    <div className="flex justify-center mb-6">
                         <div className="w-24 h-24 rounded-full border-4 border-slate-100 overflow-hidden relative group cursor-pointer">
                            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${editFormData.name}`} alt="Driver" className="w-full h-full bg-slate-50"/>
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="text-xs text-white font-medium">Change</span>
                            </div>
                         </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                             <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Full Name</label>
                             <input 
                                type="text" 
                                required
                                value={editFormData.name}
                                onChange={(e) => setEditFormData({...editFormData, name: e.target.value})}
                                className="w-full p-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                             />
                        </div>
                        <div>
                             <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Employee ID</label>
                             <input 
                                type="text" 
                                disabled
                                value={`DRV-${selectedBus.id.split('-')[1]}`}
                                className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-500"
                             />
                        </div>
                        <div>
                             <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vehicle ID</label>
                             <input 
                                type="text" 
                                disabled
                                value={selectedBus.id}
                                className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-500"
                             />
                        </div>
                        <div className="col-span-2">
                             <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Contact Number</label>
                             <div className="relative">
                                 <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                 <input 
                                    type="tel" 
                                    required
                                    value={editFormData.contact}
                                    onChange={(e) => setEditFormData({...editFormData, contact: e.target.value})}
                                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                                 />
                             </div>
                        </div>
                    </div>

                    <div className="pt-4 flex justify-end gap-3">
                        <button 
                            type="button"
                            onClick={() => setIsEditDriverOpen(false)}
                            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit"
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-colors flex items-center gap-2"
                        >
                            <Save size={18} /> Save Changes
                        </button>
                    </div>
                </form>
            </div>
          </div>
      )}
    </div>
  );
};

export default BusTrackingView;

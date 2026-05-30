import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
    MapPin,
    Navigation,
    Layers,
    RefreshCw,
    AlertTriangle,
    CheckCircle,
    Clock,
    Wrench,
    User,
    Phone
} from 'lucide-react';
import API_BASE_URL from '../../config/api';

// Fix leaflet default icons (broken in webpack/vite builds)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Addis Ababa neighborhood coordinates lookup
const neighborhoodCoords = {
    'bole': [9.0105, 38.7907],
    'megenagna': [9.0235, 38.7956],
    'kirkos': [9.0128, 38.7473],
    'gurd shola': [9.0264, 38.7819],
    'addis ketema': [9.0355, 38.7343],
    'arada': [9.0364, 38.7532],
    'kolfe keranio': [9.0107, 38.7003],
    'nifas silk lafto': [8.9885, 38.7597],
    'yeka': [9.0484, 38.8140],
    'lideta': [9.0129, 38.7381],
    'akaki kaliti': [8.9359, 38.7980],
    'gulele': [9.0584, 38.7341],
    'subcity': [9.0300, 38.7600],
    'default': [9.0300, 38.7600], // Addis Ababa center
};

// Build a colored SVG marker icon
const createColoredMarker = (color, status) => {
    const statusColors = {
        pending: '#f59e0b',
        assigned: '#3b82f6',
        in_progress: '#8b5cf6',
        completed: '#10b981',
        rejected: '#ef4444',
    };
    const fill = statusColors[status] || '#3b82f6';

    return L.divIcon({
        className: '',
        html: `<div style="
            width:36px;height:36px;border-radius:50% 50% 50% 0;
            background:${fill};border:3px solid white;
            box-shadow:0 2px 8px rgba(0,0,0,0.35);
            transform:rotate(-45deg);
            display:flex;align-items:center;justify-content:center;
        ">
            <div style="
                transform:rotate(45deg);color:white;font-size:14px;
                display:flex;align-items:center;justify-content:center;
                width:100%;height:100%;
            ">⚡</div>
        </div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -38],
    });
};

const myLocationIcon = L.divIcon({
    className: '',
    html: `<div style="
        width:20px;height:20px;border-radius:50%;
        background:#2563eb;border:3px solid white;
        box-shadow:0 0 0 4px rgba(37,99,235,0.3);
    "></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
});

// Component to fly to a marker when selected
function FlyToMarker({ coords }) {
    const map = useMap();
    useEffect(() => {
        if (coords) map.flyTo(coords, 15, { animate: true, duration: 1.2 });
    }, [coords, map]);
    return null;
}

const getStatusColor = (status) => {
    switch (status) {
        case 'completed': return 'text-green-600 bg-green-50 border-green-200';
        case 'in_progress': return 'text-purple-600 bg-purple-50 border-purple-200';
        case 'pending':
        case 'assigned': return 'text-blue-600 bg-blue-50 border-blue-200';
        case 'rejected': return 'text-red-600 bg-red-50 border-red-200';
        default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
};

const getStatusIcon = (status) => {
    switch (status) {
        case 'completed': return <CheckCircle size={14} />;
        case 'in_progress': return <Wrench size={14} />;
        case 'rejected': return <AlertTriangle size={14} />;
        default: return <Clock size={14} />;
    }
};

// Resolve coordinates from task location string
const resolveCoords = (location) => {
    if (!location) return neighborhoodCoords['default'];
    const lower = location.toLowerCase().trim();
    for (const [key, coords] of Object.entries(neighborhoodCoords)) {
        if (lower.includes(key)) return coords;
    }
    // Add a small random offset so tasks at same location don't stack
    const base = neighborhoodCoords['default'];
    return [base[0] + (Math.random() - 0.5) * 0.05, base[1] + (Math.random() - 0.5) * 0.05];
};

const TechnicianMap = () => {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTask, setSelectedTask] = useState(null);
    const [myLocation, setMyLocation] = useState(null);
    const [flyTo, setFlyTo] = useState(null);
    const [filterStatus, setFilterStatus] = useState('all');
    const [refreshing, setRefreshing] = useState(false);

    const fetchTasks = async () => {
        try {
            setRefreshing(true);
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            const userId = user?.id || user?.userID;
            if (!userId) return;

            const [srRes, outRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/service-requests`),
                fetch(`${API_BASE_URL}/api/outages`),
            ]);
            const [srData, outData] = await Promise.all([srRes.json(), outRes.json()]);

            const allTasks = [];

            if (srData.success) {
                const techSR = srData.requests.filter(r => String(r.assigned_to) === String(userId));
                techSR.forEach(r => allTasks.push({
                    id: r.ticket_id || r.id,
                    realId: r.id,
                    type: r.service_type?.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Service Request',
                    location: r.subcity || r.city || r.woreda || 'Addis Ababa',
                    fullAddress: [r.full_address, r.kebele, r.woreda, r.city].filter(Boolean).join(', ') || 'Addis Ababa',
                    customer: r.full_name || r.requested_by_name || 'Unknown Customer',
                    phone: r.phone || '',
                    status: r.status || 'pending',
                    priority: r.priority || 'medium',
                    date: new Date(r.created_at).toLocaleDateString(),
                    coords: resolveCoords(r.subcity || r.city || r.woreda),
                    isOutage: false,
                }));
            }

            if (outData.success) {
                const techOut = outData.outages.filter(o => String(o.assigned_to) === String(userId));
                techOut.forEach(o => allTasks.push({
                    id: o.ticket_id || o.id,
                    realId: o.id,
                    type: '⚡ Outage Report',
                    location: o.subcity || o.location || 'Addis Ababa',
                    fullAddress: o.location || o.subcity || 'Addis Ababa',
                    customer: o.reported_by_name || 'Customer',
                    phone: o.phone || '',
                    status: o.status || 'pending',
                    priority: 'high',
                    date: new Date(o.created_at).toLocaleDateString(),
                    coords: resolveCoords(o.subcity || o.location),
                    isOutage: true,
                }));
            }

            setTasks(allTasks);
        } catch (err) {
            console.error('Failed to load tasks for map:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchTasks();
        // Get current GPS location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                pos => setMyLocation([pos.coords.latitude, pos.coords.longitude]),
                () => setMyLocation(neighborhoodCoords['default'])
            );
        }
    }, []);

    const filteredTasks = filterStatus === 'all' ? tasks : tasks.filter(t => t.status === filterStatus);
    const statusCounts = {
        all: tasks.length,
        pending: tasks.filter(t => t.status === 'pending' || t.status === 'assigned').length,
        in_progress: tasks.filter(t => t.status === 'in_progress').length,
        completed: tasks.filter(t => t.status === 'completed').length,
    };

    return (
        <div className="flex h-[calc(100vh-120px)] bg-gray-50 rounded-xl overflow-hidden shadow-lg">
            {/* Sidebar */}
            <div className="w-80 bg-white flex flex-col border-r border-gray-200 z-10 shadow-sm">
                {/* Header */}
                <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-indigo-600 to-blue-500 text-white">
                    <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2 font-bold text-lg">
                            <MapPin size={20} />
                            Task Map View
                        </div>
                        <button
                            onClick={fetchTasks}
                            disabled={refreshing}
                            className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition"
                            title="Refresh tasks"
                        >
                            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                        </button>
                    </div>
                    <p className="text-indigo-100 text-xs">{tasks.length} task{tasks.length !== 1 ? 's' : ''} assigned to you</p>
                </div>

                {/* Status Filter Pills */}
                <div className="p-3 border-b border-gray-100">
                    <div className="flex flex-wrap gap-1.5">
                        {[
                            { key: 'all', label: 'All', color: 'bg-gray-700 text-white' },
                            { key: 'pending', label: 'Pending', color: 'bg-blue-600 text-white' },
                            { key: 'in_progress', label: 'In Progress', color: 'bg-purple-600 text-white' },
                            { key: 'completed', label: 'Done', color: 'bg-green-600 text-white' },
                        ].map(f => (
                            <button
                                key={f.key}
                                onClick={() => setFilterStatus(f.key)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold transition ${filterStatus === f.key ? f.color : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                            >
                                {f.label} ({statusCounts[f.key] ?? 0})
                            </button>
                        ))}
                    </div>
                </div>

                {/* Task List */}
                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="flex items-center justify-center h-40 text-gray-400">
                            <div className="text-center">
                                <RefreshCw className="mx-auto mb-2 animate-spin" size={28} />
                                <p className="text-sm">Loading tasks...</p>
                            </div>
                        </div>
                    ) : filteredTasks.length === 0 ? (
                        <div className="flex items-center justify-center h-40 text-gray-400 p-4 text-center">
                            <div>
                                <MapPin className="mx-auto mb-2 text-gray-300" size={36} />
                                <p className="font-medium text-gray-500">No tasks found</p>
                                <p className="text-xs mt-1">Tasks assigned by your supervisor will appear here</p>
                            </div>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-50">
                            {filteredTasks.map(task => (
                                <div
                                    key={task.id}
                                    onClick={() => {
                                        setSelectedTask(task);
                                        setFlyTo(task.coords);
                                    }}
                                    className={`p-4 cursor-pointer hover:bg-indigo-50 transition-colors ${selectedTask?.id === task.id ? 'bg-indigo-50 border-l-4 border-indigo-500' : 'border-l-4 border-transparent'}`}
                                >
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-gray-800 text-sm truncate">{task.type}</p>
                                            <p className="text-xs text-gray-500 font-mono mt-0.5">{task.id}</p>
                                        </div>
                                        <span className={`ml-2 flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(task.status)}`}>
                                            {getStatusIcon(task.status)}
                                            {task.status.replace('_', ' ')}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-gray-500 mb-1">
                                        <MapPin size={12} className="flex-shrink-0" />
                                        <span className="truncate">{task.location}</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-gray-500">
                                        <User size={12} />
                                        <span className="truncate">{task.customer}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* My Location Button */}
                {myLocation && (
                    <div className="p-3 border-t border-gray-100">
                        <button
                            onClick={() => setFlyTo(myLocation)}
                            className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition"
                        >
                            <Navigation size={16} />
                            Center on My Location
                        </button>
                    </div>
                )}
            </div>

            {/* Map */}
            <div className="flex-1 relative">
                <MapContainer
                    center={neighborhoodCoords['default']}
                    zoom={13}
                    style={{ width: '100%', height: '100%' }}
                    zoomControl={true}
                >
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />

                    {/* Fly to handler */}
                    {flyTo && <FlyToMarker coords={flyTo} />}

                    {/* My location marker */}
                    {myLocation && (
                        <Marker position={myLocation} icon={myLocationIcon}>
                            <Popup>
                                <div className="text-center font-semibold text-blue-700">📍 You are here</div>
                            </Popup>
                        </Marker>
                    )}

                    {/* Task markers */}
                    {filteredTasks.map(task => (
                        <Marker
                            key={task.id}
                            position={task.coords}
                            icon={createColoredMarker(null, task.status)}
                            eventHandlers={{
                                click: () => {
                                    setSelectedTask(task);
                                    setFlyTo(task.coords);
                                }
                            }}
                        >
                            <Popup minWidth={240} maxWidth={280}>
                                <div className="p-1">
                                    <div className="font-bold text-gray-800 text-sm mb-1">{task.type}</div>
                                    <div className="text-xs text-indigo-600 font-mono mb-2">{task.id}</div>
                                    <div className="space-y-1.5">
                                        <div className="flex items-start gap-2 text-xs text-gray-600">
                                            <MapPin size={12} className="mt-0.5 text-indigo-400 flex-shrink-0" />
                                            <span>{task.fullAddress}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-gray-600">
                                            <User size={12} className="text-indigo-400" />
                                            <span>{task.customer}</span>
                                        </div>
                                        {task.phone && (
                                            <div className="flex items-center gap-2 text-xs text-gray-600">
                                                <Phone size={12} className="text-indigo-400" />
                                                <a href={`tel:${task.phone}`} className="text-blue-600 hover:underline">{task.phone}</a>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2 text-xs">
                                            <Layers size={12} className="text-indigo-400" />
                                            <span className={`px-2 py-0.5 rounded-full font-medium border ${getStatusColor(task.status)}`}>
                                                {task.status.replace('_', ' ').toUpperCase()}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="mt-3 pt-2 border-t border-gray-100">
                                        <a
                                            href={`https://www.google.com/maps/dir/?api=1&destination=${task.coords[0]},${task.coords[1]}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center justify-center gap-1 w-full py-1.5 bg-indigo-600 text-white rounded text-xs font-semibold hover:bg-indigo-700 transition"
                                        >
                                            <Navigation size={12} />
                                            Navigate in Google Maps
                                        </a>
                                    </div>
                                </div>
                            </Popup>
                        </Marker>
                    ))}
                </MapContainer>

                {/* Legend */}
                <div className="absolute bottom-4 right-4 bg-white rounded-xl shadow-lg p-3 z-[1000] text-xs">
                    <p className="font-bold text-gray-700 mb-2 flex items-center gap-1"><Layers size={12} /> Legend</p>
                    <div className="space-y-1.5">
                        {[
                            { color: '#3b82f6', label: 'Assigned / Pending' },
                            { color: '#8b5cf6', label: 'In Progress' },
                            { color: '#10b981', label: 'Completed' },
                            { color: '#ef4444', label: 'Cannot Complete' },
                            { color: '#2563eb', label: 'My Location', round: true },
                        ].map(l => (
                            <div key={l.label} className="flex items-center gap-2">
                                <div
                                    className={l.round ? 'rounded-full border-2 border-white shadow' : 'rounded-sm'}
                                    style={{ width: 12, height: 12, background: l.color, flexShrink: 0 }}
                                />
                                <span className="text-gray-600">{l.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Task count badge */}
                <div className="absolute top-4 left-4 bg-white rounded-xl shadow-md px-3 py-2 z-[1000] flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <MapPin size={16} className="text-indigo-500" />
                    Showing {filteredTasks.length} task location{filteredTasks.length !== 1 ? 's' : ''}
                </div>
            </div>
        </div>
    );
};

export default TechnicianMap;

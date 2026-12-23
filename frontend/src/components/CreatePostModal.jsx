import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { useToast } from '../ToastContext';
import { requestUploadPermission, getMe } from '../api';
import {
    X,
    Smile,
    MapPin,
    ChevronLeft,
    UploadCloud,
    Shield,
    Lock,
    Clock,
    RefreshCw
} from 'lucide-react';

const FILTERS = [
    { id: 'filter-normal', name: 'Normal', previewStyle: 'filter-normal' },
    { id: 'filter-clarendon', name: 'Clarendon', previewStyle: 'filter-clarendon' },
    { id: 'filter-warm', name: 'Warm', previewStyle: 'filter-warm' },
    { id: 'filter-vintage', name: 'Vintage', previewStyle: 'filter-vintage' },
    { id: 'filter-vivid', name: 'Vivid', previewStyle: 'filter-vivid' },
    { id: 'filter-noir', name: 'Noir', previewStyle: 'filter-noir' },
];

const ASPECT_RATIOS = [
    { label: '1:1 Square', value: 'aspect-square' },
    { label: '4:5 Portrait', value: 'aspect-[4/5]' },
    { label: '16:9 Wide', value: 'aspect-video' },
];

const QUICK_EMOJIS = ['✨', '🔥', '❤️', '📸', '🌅', '🌴', '☕', '🚀'];

export default function CreatePostModal({ isOpen, onClose, onSubmit, posting, error }) {
    const { session, updatePermissionStatus } = useAuth();
    const { showToast } = useToast();

    const [caption, setCaption] = useState('');
    const [imageFile, setImageFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [selectedFilter, setSelectedFilter] = useState('filter-normal');
    const [aspectRatio, setAspectRatio] = useState('aspect-square');
    const [location, setLocation] = useState('');
    const [step, setStep] = useState(1); // 1 = select image, 2 = filter & edit details
    const [requestingPermission, setRequestingPermission] = useState(false);
    const [checkingStatus, setCheckingStatus] = useState(false);
    const fileInputRef = useRef(null);

    const hasUploadPermission = Boolean(session?.canUpload || session?.isSuperuser);
    const permissionStatus = session?.isSuperuser ? 'approved' : (session?.uploadPermissionStatus || 'none');

    // Sync latest permission status on modal open
    useEffect(() => {
        if (isOpen && session?.token) {
            getMe()
                .then((user) => {
                    if (user && updatePermissionStatus) {
                        updatePermissionStatus(user.can_upload, user.upload_permission_status);
                    }
                })
                .catch(() => null);
        }
    }, [isOpen, session?.token, updatePermissionStatus]);

    async function handleRequestPermission() {
        try {
            setRequestingPermission(true);
            const res = await requestUploadPermission();
            showToast(res.message || 'Permission request sent to Admin Console!', 'success');
            if (updatePermissionStatus) {
                updatePermissionStatus(res.can_upload, res.upload_permission_status);
            }
        } catch (err) {
            showToast('Failed to submit request: ' + (err.response?.data?.detail || err.message), 'error');
        } finally {
            setRequestingPermission(false);
        }
    }

    async function handleCheckStatus() {
        try {
            setCheckingStatus(true);
            const user = await getMe();
            if (user && updatePermissionStatus) {
                updatePermissionStatus(user.can_upload, user.upload_permission_status);
                if (user.can_upload) {
                    showToast('🎉 Congratulations! Admin approved your upload permission!', 'success');
                } else if (user.upload_permission_status === 'pending') {
                    showToast('Your upload permission request is currently pending admin review.', 'info');
                } else {
                    showToast('Status: ' + user.upload_permission_status, 'info');
                }
            }
        } catch (err) {
            showToast('Could not fetch status: ' + err.message, 'error');
        } finally {
            setCheckingStatus(false);
        }
    }

    function handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            setPreview(URL.createObjectURL(file));
            setStep(2);
        }
    }

    function handleDrop(e) {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            setImageFile(file);
            setPreview(URL.createObjectURL(file));
            setStep(2);
        }
    }

    function handleAddEmoji(emoji) {
        setCaption((prev) => prev + emoji);
    }

    function handleSubmit(e) {
        e.preventDefault();
        if (!imageFile) return;
        const finalCaption = location.trim()
            ? `${caption.trim()} \n📍 ${location.trim()}`
            : caption.trim();
        onSubmit(finalCaption, imageFile);
    }

    function resetModal() {
        setCaption('');
        setImageFile(null);
        setPreview(null);
        setSelectedFilter('filter-normal');
        setLocation('');
        setStep(1);
        onClose();
    }

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
            {/* Modal Card */}
            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden w-full max-w-3xl shadow-2xl transition-all">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                    {step === 2 && hasUploadPermission ? (
                        <button
                            onClick={() => setStep(1)}
                            className="text-xs font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                            Back
                        </button>
                    ) : (
                        <div className="w-10" />
                    )}

                    <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        {!hasUploadPermission ? (
                            <>
                                <Shield className="w-4 h-4 text-amber-500" />
                                <span>Upload Permission Required</span>
                            </>
                        ) : step === 1 ? (
                            'Create new post'
                        ) : (
                            'Edit & Caption'
                        )}
                    </h2>

                    {step === 2 && hasUploadPermission ? (
                        <button
                            onClick={handleSubmit}
                            disabled={posting || !imageFile}
                            className="text-xs font-bold text-sky-600 hover:text-sky-700 disabled:opacity-50 transition flex items-center gap-1 cursor-pointer"
                        >
                            {posting ? (
                                <span className="flex items-center gap-1">
                                    <span className="w-3 h-3 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
                                    Submitting...
                                </span>
                            ) : (
                                'Share to Feed'
                            )}
                        </button>
                    ) : (
                        <button
                            onClick={resetModal}
                            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    )}
                </div>

                {error && (
                    <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                        {error}
                    </div>
                )}

                {/* SCENARIO A: User does NOT have upload permission yet */}
                {!hasUploadPermission ? (
                    <div className="p-8 sm:p-12 text-center flex flex-col items-center max-w-lg mx-auto">
                        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mb-5 shadow-xs">
                            {permissionStatus === 'pending' ? (
                                <Clock className="w-8 h-8 stroke-[1.8] animate-pulse" />
                            ) : (
                                <Lock className="w-8 h-8 stroke-[1.8]" />
                            )}
                        </div>

                        <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 bg-amber-500/15 text-amber-600 border border-amber-500/30">
                            {permissionStatus === 'pending'
                                ? 'Permission Request Pending'
                                : 'Admin Authorization Required'}
                        </span>

                        <h3 className="text-lg font-bold text-slate-900 mb-2">
                            {permissionStatus === 'pending'
                                ? 'Waiting for Admin Permission'
                                : 'Take Permission from Admin to Upload'}
                        </h3>

                        <p className="text-xs text-slate-500 leading-relaxed mb-6">
                            {permissionStatus === 'pending'
                                ? 'You have submitted a request to the administrator. Once the admin grants permission in the Admin Console, you can upload pictures and stories to the public feed.'
                                : 'Before uploading any photographs or stories to the feed, you must take permission from an administrator. After taking permission, your uploads will be authorized for feed moderation.'}
                        </p>

                        <div className="flex flex-col sm:flex-row items-center gap-3 w-full justify-center">
                            {permissionStatus === 'pending' ? (
                                <button
                                    type="button"
                                    onClick={handleCheckStatus}
                                    disabled={checkingStatus}
                                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer hover:bg-black"
                                >
                                    <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
                                    <span>{checkingStatus ? 'Checking...' : 'Check Status Now'}</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleRequestPermission}
                                    disabled={requestingPermission}
                                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl insta-gradient-btn font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <Shield className="w-4 h-4" />
                                    <span>{requestingPermission ? 'Submitting Request...' : 'Take Permission from Admin'}</span>
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={resetModal}
                                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* SCENARIO B: User HAS upload permission */}
                        {/* Step 1: Upload Image Area */}
                        {step === 1 && (
                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={handleDrop}
                                onClick={() => fileInputRef.current?.click()}
                                className="p-12 sm:p-16 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-slate-50 transition border-2 border-dashed border-slate-200 m-6 rounded-2xl group"
                            >
                                <div className="w-18 h-18 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:scale-105 group-hover:text-slate-900 transition duration-300 mb-4 shadow-xs">
                                    <UploadCloud className="w-9 h-9 stroke-[1.5]" />
                                </div>
                                <h3 className="text-base font-bold text-slate-900 mb-1">
                                    Drag photos and stories here
                                </h3>
                                <p className="text-xs text-slate-500 mb-5">
                                    High resolution JPG, PNG, WEBP supported
                                </p>
                                <button
                                    type="button"
                                    className="insta-gradient-btn px-5 py-2.5 rounded-xl text-xs font-bold shadow-md cursor-pointer"
                                >
                                    Select from computer
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleFileSelect}
                                />
                            </div>
                        )}

                        {/* Step 2: Preview, Aspect Ratio, Filters & Caption */}
                        {step === 2 && preview && (
                            <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                                {/* Left: Image preview with aspect ratio and selected filter */}
                                <div className="p-4 bg-slate-50 flex flex-col items-center justify-center relative min-h-[360px] max-h-[460px] overflow-hidden">
                                    <img
                                        src={preview}
                                        alt="Post Preview"
                                        className={`w-full max-h-[400px] object-cover rounded-xl ${aspectRatio} ${selectedFilter} transition-all duration-300 shadow-sm`}
                                    />

                                    {/* Aspect Ratio pills overlay */}
                                    <div className="absolute bottom-4 left-4 flex gap-1.5 bg-black/60 backdrop-blur-md p-1 rounded-xl">
                                        {ASPECT_RATIOS.map((ar) => (
                                            <button
                                                key={ar.value}
                                                type="button"
                                                onClick={() => setAspectRatio(ar.value)}
                                                className={`px-2 py-1 text-[10px] font-semibold rounded-lg transition cursor-pointer ${
                                                    aspectRatio === ar.value
                                                        ? 'bg-white text-black'
                                                        : 'text-white/70 hover:text-white'
                                                }`}
                                            >
                                                {ar.label.split(' ')[0]}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Right: Caption, Filters & Location Details */}
                                <div className="p-5 flex flex-col justify-between space-y-4 max-h-[460px] overflow-y-auto">
                                    {/* Filter Presets Carousel */}
                                    <div>
                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                                            Photo Filters
                                        </label>
                                        <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
                                            {FILTERS.map((f) => (
                                                <button
                                                    key={f.id}
                                                    type="button"
                                                    onClick={() => setSelectedFilter(f.id)}
                                                    className={`shrink-0 flex flex-col items-center gap-1 p-1 rounded-xl transition cursor-pointer ${
                                                        selectedFilter === f.id
                                                            ? 'ring-2 ring-sky-500 scale-105'
                                                            : 'opacity-70 hover:opacity-100'
                                                    }`}
                                                >
                                                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100">
                                                        <img
                                                            src={preview}
                                                            alt={f.name}
                                                            className={`w-full h-full object-cover ${f.previewStyle}`}
                                                        />
                                                    </div>
                                                    <span className="text-[10px] font-semibold text-slate-700">
                                                        {f.name}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Caption Textarea */}
                                    <div>
                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                                            Caption
                                        </label>
                                        <textarea
                                            rows="4"
                                            value={caption}
                                            onChange={(e) => setCaption(e.target.value)}
                                            maxLength={2200}
                                            placeholder="Write a caption... #photography #vibes"
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition resize-none"
                                        />

                                        {/* Quick Emojis & Character Counter */}
                                        <div className="flex items-center justify-between mt-1 text-[11px]">
                                            <div className="flex items-center gap-1 text-slate-500">
                                                <Smile className="w-3.5 h-3.5 mr-0.5" />
                                                {QUICK_EMOJIS.map((e) => (
                                                    <button
                                                        key={e}
                                                        type="button"
                                                        onClick={() => handleAddEmoji(e)}
                                                        className="hover:scale-125 transition-transform cursor-pointer"
                                                    >
                                                        {e}
                                                    </button>
                                                ))}
                                            </div>
                                            <span className="text-slate-400 font-mono">
                                                {caption.length}/2200
                                            </span>
                                        </div>
                                    </div>

                                    {/* Location Field */}
                                    <div>
                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                                            Add Location
                                        </label>
                                        <div className="relative">
                                            <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={location}
                                                onChange={(e) => setLocation(e.target.value)}
                                                placeholder="e.g. Kyoto, Japan or Amalfi Coast"
                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

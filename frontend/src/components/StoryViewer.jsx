import { useState, useEffect, useCallback } from 'react';
import { X, Play, Pause, Volume2, VolumeX, Send, ArrowLeft, ArrowRight } from 'lucide-react';

export default function StoryViewer({ story, allStories = [], onClose, onSelectStory }) {
    const [paused, setPaused] = useState(false);
    const [progress, setProgress] = useState(0);
    const [muted, setMuted] = useState(false);
    const [replyText, setReplyText] = useState('');
    const [floatingReactions, setFloatingReactions] = useState([]);
    const [reactionCounter, setReactionCounter] = useState(0);

    const currentIndex = allStories?.findIndex((s) => s?.id === story?.id) ?? -1;

    const handleNext = useCallback(() => {
        if (currentIndex < allStories.length - 1) {
            onSelectStory(allStories[currentIndex + 1]);
        } else {
            onClose();
        }
    }, [currentIndex, allStories, onSelectStory, onClose]);

    // Auto-advance timer (5 seconds)
    useEffect(() => {
        if (paused || !story) return;

        const interval = 50; // update every 50ms
        const step = 100 / (5000 / interval);

        const timer = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 100) {
                    clearInterval(timer);
                    handleNext();
                    return 100;
                }
                return prev + step;
            });
        }, interval);

        return () => clearInterval(timer);
    }, [story, paused, handleNext]);

    function handlePrev() {
        if (currentIndex > 0) {
            onSelectStory(allStories[currentIndex - 1]);
        }
    }

    function triggerReaction(emoji) {
        const id = reactionCounter;
        setReactionCounter((c) => c + 1);
        const xOffset = ((id % 5) - 2) * 18;
        setFloatingReactions((prev) => [...prev, { id, emoji, xOffset }]);
        setTimeout(() => {
            setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
        }, 1200);
    }

    function handleSendReply(e) {
        e.preventDefault();
        if (!replyText.trim()) return;
        triggerReaction('💌');
        setReplyText('');
    }

    if (!story) return null;

    // Default sample image if story doesn't have custom image
    const storyImage = story.image || (
        story.id === 'me'
            ? 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=1080&auto=format&fit=crop&q=80'
            : story.username === 'sofia'
                ? 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=1080&auto=format&fit=crop&q=80'
                : story.username === 'admin'
                    ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1080&auto=format&fit=crop&q=80'
                    : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1080&auto=format&fit=crop&q=80'
    );

    return (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center select-none">
            {/* Top Close Button for entire modal */}
            <button
                onClick={onClose}
                className="absolute top-5 right-5 z-30 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                title="Close Stories (Esc)"
            >
                <X className="w-6 h-6" />
            </button>

            {/* Left Prev Arrow Button */}
            {currentIndex > 0 && (
                <button
                    onClick={handlePrev}
                    className="hidden md:flex absolute left-8 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-white/15 hover:bg-white/30 text-white transition"
                    title="Previous story"
                >
                    <ArrowLeft className="w-6 h-6" />
                </button>
            )}

            {/* Right Next Arrow Button */}
            {currentIndex < allStories.length - 1 && (
                <button
                    onClick={handleNext}
                    className="hidden md:flex absolute right-8 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-white/15 hover:bg-white/30 text-white transition"
                    title="Next story"
                >
                    <ArrowRight className="w-6 h-6" />
                </button>
            )}

            {/* Story Card Container (Phone aspect ratio) */}
            <div
                className="relative w-full max-w-[420px] h-[92vh] max-h-[820px] rounded-3xl overflow-hidden bg-zinc-900 shadow-2xl flex flex-col justify-between"
                onMouseDown={() => setPaused(true)}
                onMouseUp={() => setPaused(false)}
                onTouchStart={() => setPaused(true)}
                onTouchEnd={() => setPaused(false)}
            >
                {/* Background Story Image */}
                <img
                    src={storyImage}
                    alt={story.username}
                    className="absolute inset-0 w-full h-full object-cover"
                />

                {/* Subtle gradient vignette overlays for readable controls */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/85 pointer-events-none" />

                {/* Tap navigation zones */}
                <div
                    onClick={handlePrev}
                    className="absolute inset-y-16 left-0 w-1/3 z-10 cursor-pointer"
                    title="Tap previous"
                />
                <div
                    onClick={handleNext}
                    className="absolute inset-y-16 right-0 w-1/3 z-10 cursor-pointer"
                    title="Tap next"
                />

                {/* Top Controls Bar */}
                <div className="relative z-20 p-4 space-y-3">
                    {/* Progress Bar */}
                    <div className="w-full bg-white/30 h-1 rounded-full overflow-hidden flex">
                        <div
                            className="bg-white h-full transition-all ease-linear"
                            style={{ width: `${progress}%` }}
                        />
                    </div>

                    {/* Creator Info & Action Controls */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="story-ring rounded-full p-[2px]">
                                <div className="w-8 h-8 rounded-full bg-zinc-800 text-white flex items-center justify-center font-bold text-xs overflow-hidden">
                                    {story.avatar ? (
                                        <img src={story.avatar} alt={story.username} className="w-full h-full object-cover" />
                                    ) : (
                                        story.username[0]?.toUpperCase()
                                    )}
                                </div>
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-white text-xs font-bold tracking-tight">
                                        @{story.username}
                                    </span>
                                    {story.isSuper && (
                                        <span className="text-[10px] bg-blue-500 text-white px-1.5 py-0.2 rounded-full font-bold">✓</span>
                                    )}
                                </div>
                                <span className="text-white/70 text-[10px]">
                                    {story.time || '2h ago'}
                                </span>
                            </div>
                        </div>

                        {/* Pause & Mute controls */}
                        <div className="flex items-center gap-2">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setPaused(!paused);
                                }}
                                className="p-1.5 rounded-full bg-black/40 text-white/90 hover:text-white"
                            >
                                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setMuted(!muted);
                                }}
                                className="p-1.5 rounded-full bg-black/40 text-white/90 hover:text-white"
                            >
                                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onClose();
                                }}
                                className="md:hidden p-1.5 rounded-full bg-black/40 text-white"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Floating Reactions Overlay */}
                <div className="absolute inset-0 pointer-events-none z-25 overflow-hidden">
                    {floatingReactions.map((r) => (
                        <div
                            key={r.id}
                            className="absolute bottom-24 left-1/2 -translate-x-1/2 text-4xl animate-float-reaction"
                            style={{ marginLeft: `${r.xOffset}px` }}
                        >
                            {r.emoji}
                        </div>
                    ))}
                </div>

                {/* Bottom Interaction Tray */}
                <div className="relative z-20 p-4 space-y-3">
                    {/* Quick Reactions Bar */}
                    <div className="flex items-center justify-around bg-black/40 backdrop-blur-md py-1.5 px-3 rounded-full border border-white/10">
                        {['❤️', '🔥', '👏', '😂', '😍', '✨'].map((emoji) => (
                            <button
                                key={emoji}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    triggerReaction(emoji);
                                }}
                                className="text-xl hover:scale-125 active:scale-95 transition-transform cursor-pointer"
                            >
                                {emoji}
                            </button>
                        ))}
                    </div>

                    {/* Reply Input Box */}
                    <form onSubmit={handleSendReply} className="flex items-center gap-2">
                        <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={`Reply to @${story.username}...`}
                            className="flex-1 bg-black/50 border border-white/20 rounded-full px-4 py-2 text-xs text-white placeholder-white/60 focus:outline-none focus:border-white transition"
                        />
                        <button
                            type="submit"
                            className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition active:scale-95"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

import { useState } from 'react';
import { imageUrl } from '../api';
import { useAuth } from '../AuthContext';
import { useToast } from '../ToastContext';
import {
    Heart,
    MessageCircle,
    Send,
    Bookmark,
    MoreHorizontal,
    Edit3,
    Trash2,
    CheckCircle2,
    Clock,
    Share2
} from 'lucide-react';

function formatDate(iso) {
    if (!iso) return '';
    try {
        const date = new Date(iso);
        const now = new Date();
        const diffHours = Math.floor((now - date) / (1000 * 60 * 60));
        if (diffHours < 1) return 'Just now';
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffHours < 48) return 'Yesterday';
        return date.toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
        });
    } catch {
        return '';
    }
}

const QUICK_COMMENT_EMOJIS = ['❤️', '🔥', '👏', '😍', '🙌', '✨'];

export default function PostCard({
    post,
    mode, // "mine" | "others" | "admin"
    onDelete,
    onUpdate,
    onLike,
    onComment,
    onDeleteComment,
}) {
    const { session } = useAuth();
    const { showToast } = useToast();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(post.caption || '');
    const [showComments, setShowComments] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [saved, setSaved] = useState(false);
    const [showHeartBurst, setShowHeartBurst] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [likedComments, setLikedComments] = useState({});
    const [expandedCaption, setExpandedCaption] = useState(false);

    // Double tap / double click to like
    function handleImageDoubleClick() {
        setShowHeartBurst(true);
        setTimeout(() => setShowHeartBurst(false), 850);
        if (!post.liked_by_me && onLike) {
            onLike(post.id);
        }
    }

    function saveEdit() {
        if (onUpdate) {
            onUpdate(post.id, draft);
            showToast('Caption updated');
        }
        setEditing(false);
    }

    function submitComment(e) {
        e.preventDefault();
        if (!commentText.trim()) return;
        onComment(post.id, commentText.trim());
        setCommentText('');
        showToast('Comment posted');
    }

    function addEmojiToComment(emoji) {
        setCommentText((prev) => prev + emoji);
    }

    function toggleCommentLike(commentId) {
        setLikedComments((prev) => ({
            ...prev,
            [commentId]: !prev[commentId],
        }));
    }

    function handleShare() {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(`${window.location.origin}/feed#post-${post.id}`);
            showToast('Post link copied to clipboard!');
        } else {
            showToast('Post link copied');
        }
        setShowMenu(false);
    }

    function toggleSave() {
        setSaved(!saved);
        showToast(saved ? 'Removed from saved' : 'Saved to your collection');
    }

    // Format captions with highlighted hashtags and location tags
    function renderCaption(text) {
        if (!text) return null;
        const words = text.split(/(\s+)/);
        return words.map((word, i) => {
            if (word.startsWith('#')) {
                return (
                    <span
                        key={i}
                        className="font-semibold text-sky-600 hover:underline cursor-pointer"
                    >
                        {word}
                    </span>
                );
            }
            if (word.startsWith('@')) {
                return (
                    <span
                        key={i}
                        className="font-semibold text-purple-600 hover:underline cursor-pointer"
                    >
                        {word}
                    </span>
                );
            }
            return word;
        });
    }

    const isLongCaption = post.caption && post.caption.length > 120;
    const authorInitial = post.owner?.username ? post.owner.username[0]?.toUpperCase() : 'U';

    return (
        <article
            id={`post-${post.id}`}
            className="bg-white border border-slate-200/80 rounded-2xl mb-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden transition-all duration-200"
        >
            {/* Post Header */}
            <header className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                    <div className="story-ring rounded-full p-[1.5px] cursor-pointer hover:scale-105 transition-transform">
                        <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                            {authorInitial}
                        </div>
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 hover:underline cursor-pointer">
                                {post.owner?.username || 'creator'}
                            </span>
                            {post.owner?.is_superuser && (
                                <span
                                    className="text-[10px] bg-sky-500 text-white px-1.2 py-0.2 rounded-full font-bold shadow-2xs"
                                    title="Verified Superuser"
                                >
                                    ✓
                                </span>
                            )}
                            <span className="text-[11px] text-slate-400">
                                • {formatDate(post.created_at)}
                            </span>
                        </div>

                        {/* Location / Status info */}
                        {post.caption?.includes('📍') ? (
                            <div className="flex items-center gap-1 text-[10px] text-slate-500 font-medium">
                                <span>{post.caption.split('📍')[1]?.trim()}</span>
                            </div>
                        ) : (
                            <span className="text-[10px] text-slate-400 font-medium">
                                Visual Creator
                            </span>
                        )}
                    </div>
                </div>

                {/* Right Header Options & Badges */}
                <div className="flex items-center gap-2">
                    {/* Moderation Status Badge for creator's own posts */}
                    {mode === 'mine' && (
                        <div className="flex items-center">
                            {post.is_approved ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full" title="Admin approved: visible to all users in feed">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Live on Feed
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full" title="Waiting for admin permission to appear in feed for other users">
                                    <Clock className="w-3 h-3" />
                                    Awaiting Admin Approval
                                </span>
                            )}
                        </div>
                    )}

                    <div className="relative">
                        <button
                            onClick={() => setShowMenu(!showMenu)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition cursor-pointer"
                            title="More options"
                        >
                            <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {/* Options Dropdown Menu */}
                        {showMenu && (
                            <div className="absolute right-0 top-8 z-30 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1 text-xs divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-150">
                                <button
                                    onClick={handleShare}
                                    className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    <Share2 className="w-3.5 h-3.5" />
                                    <span>Copy link</span>
                                </button>
                                <button
                                    onClick={() => {
                                        toggleSave();
                                        setShowMenu(false);
                                    }}
                                    className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    <Bookmark className="w-3.5 h-3.5" />
                                    <span>{saved ? 'Unsave post' : 'Save post'}</span>
                                </button>

                                {mode === 'mine' && (
                                    <>
                                        <button
                                            onClick={() => {
                                                setEditing(true);
                                                setShowMenu(false);
                                            }}
                                            className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                                        >
                                            <Edit3 className="w-3.5 h-3.5" />
                                            <span>Edit caption</span>
                                        </button>
                                        <button
                                            onClick={() => {
                                                setShowMenu(false);
                                                onDelete(post.id);
                                            }}
                                            className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-rose-600 hover:bg-rose-50 cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>Delete post</span>
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Post Media Display with double-tap like gesture */}
            <div
                className="relative bg-slate-50 flex items-center justify-center overflow-hidden cursor-pointer select-none group min-h-[300px]"
                onDoubleClick={handleImageDoubleClick}
            >
                <img
                    src={imageUrl(post.image_path)}
                    alt={post.caption || 'InstaFeed Post'}
                    className="w-full max-h-[640px] object-cover transition-transform duration-300 group-hover:scale-[1.008]"
                    loading="lazy"
                />

                {/* Heart Burst Animation */}
                {showHeartBurst && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20">
                        <Heart className="w-24 h-24 text-rose-500 fill-rose-500 drop-shadow-2xl animate-heart-burst" />
                    </div>
                )}
            </div>

            {/* Interactive Action Bar */}
            <div className="px-4 pt-3 pb-3">
                <div className="flex items-center justify-between mb-2.5">
                    {/* Left Actions: Like, Comment, Share */}
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => onLike && onLike(post.id)}
                            className="group transition-transform active:scale-75 cursor-pointer"
                            title={post.liked_by_me ? 'Unlike' : 'Like'}
                        >
                            <Heart
                                className={`w-6 h-6 stroke-[1.8] transition-all duration-200 ${
                                    post.liked_by_me
                                        ? 'text-rose-500 fill-rose-500 scale-110'
                                        : 'text-slate-800 hover:text-rose-500 hover:scale-105'
                                }`}
                            />
                        </button>

                        <button
                            onClick={() => setShowComments(!showComments)}
                            className="text-slate-800 hover:text-slate-900 hover:scale-105 transition-transform active:scale-90 cursor-pointer"
                            title="Comments"
                        >
                            <MessageCircle className="w-6 h-6 stroke-[1.8]" />
                        </button>

                        <button
                            onClick={handleShare}
                            className="text-slate-800 hover:text-slate-900 hover:scale-105 transition-transform active:scale-90 cursor-pointer"
                            title="Share"
                        >
                            <Send className="w-5 h-5 stroke-[1.8]" />
                        </button>
                    </div>

                    {/* Right Action: Bookmark */}
                    <button
                        onClick={toggleSave}
                        className="text-slate-800 hover:text-slate-900 hover:scale-105 transition-transform active:scale-90 cursor-pointer"
                        title={saved ? 'Remove Bookmark' : 'Save'}
                    >
                        <Bookmark
                            className={`w-6 h-6 stroke-[1.8] ${
                                saved ? 'text-slate-900 fill-current' : ''
                            }`}
                        />
                    </button>
                </div>

                {/* Likes Counter & Social Proof */}
                <div className="mb-2">
                    <p className="text-xs font-bold text-slate-900">
                        {post.like_count === 1 ? '1 like' : `${post.like_count || 0} likes`}
                    </p>
                </div>

                {/* Caption Section */}
                {editing ? (
                    <div className="space-y-2 mb-2">
                        <textarea
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            rows="2"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={saveEdit}
                                className="px-3 py-1 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-black cursor-pointer"
                            >
                                Save
                            </button>
                            <button
                                onClick={() => setEditing(false)}
                                className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs hover:bg-slate-200 cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                ) : (
                    post.caption && (
                        <div className="text-xs text-slate-900 leading-relaxed mb-2">
                            <span className="font-bold text-slate-900 mr-1.5">
                                {post.owner?.username}
                            </span>
                            <span>
                                {isLongCaption && !expandedCaption
                                    ? renderCaption(post.caption.slice(0, 110) + '...')
                                    : renderCaption(post.caption)}
                            </span>
                            {isLongCaption && (
                                <button
                                    onClick={() => setExpandedCaption(!expandedCaption)}
                                    className="ml-1 text-slate-400 hover:text-slate-600 font-medium cursor-pointer"
                                >
                                    {expandedCaption ? 'less' : 'more'}
                                </button>
                            )}
                        </div>
                    )
                )}

                {/* View Comments Toggle */}
                {post.comments?.length > 0 && (
                    <button
                        onClick={() => setShowComments(!showComments)}
                        className="text-xs text-slate-400 hover:text-slate-600 block mb-2 cursor-pointer font-medium"
                    >
                        {showComments
                            ? 'Hide comments'
                            : `View all ${post.comments.length} ${
                                  post.comments.length === 1 ? 'comment' : 'comments'
                              }`}
                    </button>
                )}

                {/* Expanded Comments Drawer */}
                {showComments && post.comments?.length > 0 && (
                    <div className="space-y-2 mb-3 pt-2.5 border-t border-slate-100 max-h-52 overflow-y-auto">
                        {post.comments.map((c) => {
                            const isLiked = likedComments[c.id];
                            return (
                                <div
                                    key={c.id}
                                    className="flex items-start justify-between text-xs py-1 group/comment"
                                >
                                    <div className="flex-1 pr-2">
                                        <span className="font-bold text-slate-900 mr-1.5">
                                            {c.author?.username || 'user'}
                                        </span>
                                        <span className="text-slate-700">
                                            {c.content}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                        {onDeleteComment &&
                                            (session?.isSuperuser ||
                                                session?.username === c.author?.username ||
                                                session?.username === post.owner?.username) && (
                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteComment(post.id, c.id)}
                                                    title="Delete comment"
                                                    className="p-1 text-slate-300 hover:text-rose-500 opacity-0 group-hover/comment:opacity-100 transition cursor-pointer"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            )}
                                        <button
                                            type="button"
                                            onClick={() => toggleCommentLike(c.id)}
                                            className="p-1 text-slate-400 hover:text-rose-500 transition active:scale-75 cursor-pointer"
                                        >
                                            <Heart
                                                className={`w-3.5 h-3.5 ${
                                                    isLiked ? 'text-rose-500 fill-rose-500' : ''
                                                }`}
                                            />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Inline Comment Input Box with Quick Emoji Tray */}
                <form
                    onSubmit={submitComment}
                    className="flex items-center gap-2 pt-2.5 border-t border-slate-100"
                >
                    <div className="flex items-center gap-1 text-slate-400">
                        {QUICK_COMMENT_EMOJIS.slice(0, 3).map((emoji) => (
                            <button
                                key={emoji}
                                type="button"
                                onClick={() => addEmojiToComment(emoji)}
                                className="hover:scale-125 transition-transform text-sm cursor-pointer"
                            >
                                {emoji}
                            </button>
                        ))}
                    </div>

                    <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Add a comment..."
                        className="flex-1 bg-transparent border-none text-xs text-slate-900 placeholder-slate-400 focus:outline-none"
                    />

                    <button
                        type="submit"
                        disabled={!commentText.trim()}
                        className="text-xs font-bold text-sky-600 hover:text-sky-700 disabled:opacity-30 transition cursor-pointer"
                    >
                        Post
                    </button>
                </form>
            </div>
        </article>
    );
}

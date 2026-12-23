import { imageUrl } from '../api';
import { Heart, MessageCircle, Clock } from 'lucide-react';

export default function PostGridItem({ post, onClick }) {
    const src = post.image_url || post.image_path;

    return (
        <button
            type="button"
            onClick={onClick}
            className="relative aspect-square group overflow-hidden rounded-2xl bg-slate-100 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 transition cursor-pointer text-left"
        >
            <img
                src={imageUrl(src)}
                alt={post.caption || 'Post image'}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
            />

            {/* Pending Badge */}
            {!post.is_approved && (
                <span className="absolute top-2.5 right-2.5 text-[10px] font-semibold bg-amber-500 text-white rounded-md px-1.5 py-0.5 shadow-xs flex items-center gap-1 z-10">
                    <Clock className="w-2.5 h-2.5" />
                    Reviewing
                </span>
            )}

            {/* Hover Backdrop Overlay */}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-6 text-white font-bold text-sm">
                <div className="flex items-center gap-1.5 drop-shadow-md">
                    <Heart className="w-4 h-4 fill-white" />
                    <span>{post.like_count || 0}</span>
                </div>
                <div className="flex items-center gap-1.5 drop-shadow-md">
                    <MessageCircle className="w-4 h-4 fill-white" />
                    <span>{post.comments?.length || 0}</span>
                </div>
            </div>
        </button>
    );
}
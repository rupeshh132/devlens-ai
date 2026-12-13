import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { PlayCircle, Sparkles, Trophy, X, File, FileText, CheckCircle, ArrowLeft, BrainCircuit, Loader2, Video , Lightbulb, Clock, ThumbsUp, ThumbsDown, ArrowRight, ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  learnApi,
  readLocalLearnSubscriptionStatus,
  resolveLearnSubscriptionStatus,
  syncLearnSubscriptionStorage,
} from '../../../lib/learn-api';
import { toast } from 'sonner';
import { DetailStudySkeleton } from '@/components/ui/PageSkeletons';
import { TopicAiNotesView } from '../../../components/learn/TopicAiNotesView';
import { findTopicMetadata } from '../../../data/curriculumData';

interface ContentItem {
  id: string;
  title: string;
  type: 'VIDEO' | 'NOTES_PDF' | 'ARTICLE';
  contentUrl: string | null;
  previewUrl?: string | null;
  isFree: boolean;
  durationSeconds?: number | null;
  locked?: boolean;
  requiresSignedUrl?: boolean;
}

function resolveContentUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/api/')) {
    const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8081/api/v1').replace(/\/+$/, '');
    const origin = rawApiUrl.replace(/\/api\/v1.*$/, '');
    return `${origin}${url}`;
  }
  return url;
}

function getYoutubeId(url: string): string | null {
  if (!url) return null;
  const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
  if (shortMatch) return shortMatch[1];
  const longMatch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/);
  if (longMatch) return longMatch[1];
  const embedMatch = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]+)/);
  if (embedMatch) return embedMatch[1];
  return null;
}

export function getYoutubeStartTime(url: string): number {
  if (!url) return 0;
  // matches ?t=120 or &t=120s or &t=1h15m20s or &t=18m45s or ?start=120
  const match = url.match(/[?&](?:t|start)=([0-9hms]+)/i);
  if (!match) return 0;
  const val = match[1];
  if (/^\d+$/.test(val)) return parseInt(val, 10);
  if (/^\d+s$/i.test(val)) return parseInt(val, 10);
  let total = 0;
  const hours = val.match(/(\d+)h/i);
  const mins = val.match(/(\d+)m/i);
  const secs = val.match(/(\d+)s/i);
  if (hours) total += parseInt(hours[1], 10) * 3600;
  if (mins) total += parseInt(mins[1], 10) * 60;
  if (secs) total += parseInt(secs[1], 10);
  return total;
}

export function getYoutubeEndTime(url: string): number {
  if (!url) return 0;
  // matches ?end=120 or &end=120s or &end=1h15m20s or &end=47m04s
  const match = url.match(/[?&]end=([0-9hms]+)/i);
  if (!match) return 0;
  const val = match[1];
  if (/^\d+$/.test(val)) return parseInt(val, 10);
  if (/^\d+s$/i.test(val)) return parseInt(val, 10);
  let total = 0;
  const hours = val.match(/(\d+)h/i);
  const mins = val.match(/(\d+)m/i);
  const secs = val.match(/(\d+)s/i);
  if (hours) total += parseInt(hours[1], 10) * 3600;
  if (mins) total += parseInt(mins[1], 10) * 60;
  if (secs) total += parseInt(secs[1], 10);
  return total;
}

export function formatTimestamp(seconds: number): string {
  if (!seconds || seconds <= 0) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// Smart VideoPlayer - uses a facade for YouTube, and native player for direct MP4s with timestamp jumping support
interface VideoPlayerProps {
  video: ContentItem;
  seekTime?: number | null;
  onSeek?: (seconds: number) => void;
  topicTitle?: string;
  chapterTitle?: string;
  subjectName?: string;
  nextTopic?: { id: string; title: string } | null;
  onOpenQuiz?: () => void;
  onOpenNotes?: () => void;
}

function VideoPlayer({ 
  video, 
  seekTime = null, 
  onSeek, 
  topicTitle,
  chapterTitle,
  subjectName,
  nextTopic,
  onOpenQuiz,
  onOpenNotes
}: VideoPlayerProps) {
  const navigate = useNavigate();
  const [lazyVideoUrl, setLazyVideoUrl] = useState<string>(video.contentUrl || '');
  useEffect(() => {
    let mounted = true;
    if (video.contentUrl) {
      setLazyVideoUrl(video.contentUrl);
      return;
    }
    if (video.requiresSignedUrl && !video.locked) {
      learnApi.get(`/content/items/${video.id}/access-url`)
        .then(res => {
          if (mounted && res.data?.url) setLazyVideoUrl(res.data.url);
        })
        .catch(() => {});
    }
    return () => { mounted = false; };
  }, [video.id, video.contentUrl, video.requiresSignedUrl, video.locked]);

  const effectiveVideoUrl = lazyVideoUrl || video.contentUrl || '';
  const initialStartTime = useMemo(() => getYoutubeStartTime(effectiveVideoUrl), [effectiveVideoUrl]);
  const initialEndTime = useMemo(() => getYoutubeEndTime(effectiveVideoUrl), [effectiveVideoUrl]);
  const [isPlaying, setIsPlaying] = useState(() => (seekTime !== null && seekTime >= 0) || initialStartTime > 0);
  const [currentSeek, setCurrentSeek] = useState<number | null>(() => seekTime !== null && seekTime >= 0 ? seekTime : (initialStartTime > 0 ? initialStartTime : null));
  const [playbackSeconds, setPlaybackSeconds] = useState<number>(() => initialStartTime > 0 ? initialStartTime : 0);
  const [isSegmentCompleted, setIsSegmentCompleted] = useState(false);
  const [embedError, setEmbedError] = useState(false);
  const [isWatched, setIsWatched] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  
  // Anti-Cheat Gamification States
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [reactions, setReactions] = useState<{id: number, emoji: string, left: string}[]>([]);
  const [realSecondsWatched, setRealSecondsWatched] = useState(0);
  let reactionIdCounter = useRef(0);
  
  const REQUIRED_SECONDS = 3 * 60; // Require 3 minutes of real-time watching
  
  const videoId = getYoutubeId(effectiveVideoUrl);
  const isNativeVideo = !videoId && (effectiveVideoUrl.toLowerCase().endsWith('.mp4') || effectiveVideoUrl.includes('supabase.co'));

  // Load YouTube IFrame API script dynamically
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!(window as any).YT) {
      const existing = document.getElementById('youtube-iframe-api');
      if (!existing) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
    }
  }, []);

  // PostMessage helper to control YouTube iframe
  const sendIframeCommand = (func: string, args: any[] = []) => {
    try {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func,
            args
          }),
          '*'
        );
      }
    } catch (err) {
      console.error('Error posting message to YouTube iframe:', err);
    }
  };

  const handleIframeLoad = () => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({
          event: 'listening',
          id: 1,
          channel: 'widget'
        }),
        '*'
      );
    } catch (e) {}
  };

  // Sync external seek time requests or initial start time
  useEffect(() => {
    if (seekTime !== null && seekTime >= 0) {
      setCurrentSeek(seekTime);
      setPlaybackSeconds(seekTime);
      setIsPlaying(true);
      setIsSegmentCompleted(false);
      sendIframeCommand('seekTo', [seekTime, true]);
      sendIframeCommand('playVideo');
      if (isNativeVideo && videoRef.current) {
        videoRef.current.currentTime = seekTime;
        videoRef.current.play().catch(() => {});
      }
    } else if (initialStartTime > 0 && (currentSeek === null || currentSeek === 0)) {
      setCurrentSeek(initialStartTime);
      setPlaybackSeconds(initialStartTime);
      if (isNativeVideo && videoRef.current) {
        videoRef.current.currentTime = initialStartTime;
      }
    }
  }, [seekTime, initialStartTime, isNativeVideo]);

  const handleSeekInternal = (seconds: number) => {
    setCurrentSeek(seconds);
    setPlaybackSeconds(seconds);
    setIsPlaying(true);
    setIsSegmentCompleted(false);
    sendIframeCommand('seekTo', [seconds, true]);
    sendIframeCommand('playVideo');
    if (isNativeVideo && videoRef.current) {
      videoRef.current.currentTime = seconds;
      videoRef.current.play().catch(() => {});
    }
    if (onSeek) {
      onSeek(seconds);
    }
  };

  // Replay this concept from its start timestamp
  const handleReplaySegment = () => {
    setIsSegmentCompleted(false);
    setPlaybackSeconds(initialStartTime);
    setCurrentSeek(initialStartTime);
    setIsPlaying(true);
    sendIframeCommand('seekTo', [initialStartTime, true]);
    sendIframeCommand('playVideo');
    if (videoRef.current) {
      videoRef.current.currentTime = initialStartTime;
      videoRef.current.play().catch(() => {});
    }
  };

  // Active YouTube postMessage listener & Boundary Guard
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      try {
        let data = event.data;
        if (typeof data === 'string') {
          try {
            data = JSON.parse(data);
          } catch {
            return;
          }
        }
        if (!data || typeof data !== 'object') return;

        // Handle YouTube infoDelivery events (contains real-time currentTime)
        if (data.event === 'infoDelivery' && data.info) {
          const currentTime = data.info.currentTime;
          if (typeof currentTime === 'number') {
            setPlaybackSeconds(currentTime);

            // HARD-STOP & CLAMP AT TOPIC END:
            // Prevents student from playing or scrubbing past topic boundary into next topic
            if (initialEndTime > 0 && currentTime >= initialEndTime) {
              sendIframeCommand('pauseVideo');
              sendIframeCommand('seekTo', [initialEndTime, true]);
              setIsPlaying(false);
              setIsSegmentCompleted(true);
              if (!isWatched) {
                handleMarkAsWatched();
              }
            }
            // CLAMP AT TOPIC START:
            // Prevents student from scrubbing backward into previous topic
            else if (initialStartTime > 0 && currentTime < initialStartTime - 4 && isPlaying) {
              sendIframeCommand('seekTo', [initialStartTime, true]);
              toast.info(`This concept begins at ${formatTimestamp(initialStartTime)}.`, {
                id: 'start-time-clamped'
              });
            }
          }

          // When YouTube video state changes to ENDED (0)
          if (data.info.playerState === 0) {
            setIsPlaying(false);
            setIsSegmentCompleted(true);
          }
        }

        // Handle onStateChange
        if (data.event === 'onStateChange') {
          if (data.info === 0) { // ENDED
            setIsPlaying(false);
            setIsSegmentCompleted(true);
          } else if (data.info === 1) { // PLAYING
            setIsPlaying(true);
          } else if (data.info === 2) { // PAUSED
            setIsPlaying(false);
          }
        }
      } catch (e) {
        // Ignore non-youtube messages safely
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [initialStartTime, initialEndTime, isPlaying, isWatched]);

  // Periodic ping to YouTube iframe to keep infoDelivery flowing
  useEffect(() => {
    if (!isPlaying || !videoId) return;

    const pingInterval = setInterval(() => {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({
            event: 'listening',
            id: 1,
            channel: 'widget'
          }),
          '*'
        );
      } catch (e) {}
    }, 1000);

    return () => clearInterval(pingInterval);
  }, [isPlaying, videoId]);

  const effectiveSeek = currentSeek !== null && currentSeek > 0 ? currentSeek : (initialStartTime > 0 ? initialStartTime : 0);
  const startParam = effectiveSeek > 0 ? `&start=${Math.floor(effectiveSeek)}` : '';
  const endParam = initialEndTime > 0 && initialEndTime > effectiveSeek ? `&end=${Math.floor(initialEndTime)}` : '';
  const originParam = typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
  const embedUrl = videoId ? `https://www.youtube.com/embed/${videoId}?enablejsapi=1&autoplay=1&rel=0&modestbranding=1&color=white&iv_load_policy=3${startParam}${endParam}${originParam}` : null;
  const thumbnailUrl = videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null;

  // Real-time Anti-Cheat Tracker
  useEffect(() => {
    let interval: any;
    const tick = () => {
      if (isPlaying && !document.hidden) {
        setRealSecondsWatched(prev => prev + 1);
      }
    };
    interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Cleanup old reactions
  useEffect(() => {
    if (reactions.length > 0) {
      const timer = setTimeout(() => {
        setReactions(prev => prev.slice(1));
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [reactions]);

  const addReaction = (emoji: string) => {
    const id = reactionIdCounter.current++;
    const left = `${Math.floor(Math.random() * 20) + 75}%`;
    setReactions(prev => [...prev, { id, emoji, left }]);
  };

  const handleMarkAsWatched = async () => {
    if (isWatched || realSecondsWatched < REQUIRED_SECONDS) return;
    setIsWatched(true);
    
    // Confetti burst
    for(let i=0; i<30; i++) {
        setTimeout(() => addReaction('🎉'), i * 50);
    }
    
    toast.success('Lecture Completed! +50 XP 🎉', {
      style: { background: '#22c55e', color: 'white', border: 'none' }
    });
    
    try {
        await learnApi.post('/analytics/session/log', {
            durationMinutes: 50,
            sessionType: 'LECTURE',
            wasStrict: true
        });
        window.dispatchEvent(new Event('study_session_logged'));
    } catch (e) {
        console.error("Failed to log XP for video");
    }
  };
  
  const canMarkWatched = realSecondsWatched >= REQUIRED_SECONDS;
  const minutesLeft = Math.ceil((REQUIRED_SECONDS - realSecondsWatched) / 60);

  const segmentDurationSeconds = initialEndTime > initialStartTime ? (initialEndTime - initialStartTime) : 0;
  const segmentElapsedSeconds = segmentDurationSeconds > 0
    ? Math.max(0, Math.min(segmentDurationSeconds, playbackSeconds - initialStartTime))
    : 0;
  const segmentProgressPct = segmentDurationSeconds > 0
    ? Math.min(100, Math.max(0, (segmentElapsedSeconds / segmentDurationSeconds) * 100))
    : 0;

  return (
    <>
      {isTheaterMode && (
        <div className="fixed inset-0 bg-slate-950/90 z-40 transition-opacity duration-300 backdrop-blur-sm" onClick={() => setIsTheaterMode(false)} />
      )}
      
      <div className={`space-y-3 transition-all duration-300 ${isTheaterMode ? 'relative z-50 max-w-5xl mx-auto shadow-2xl rounded-2xl' : ''}`}>
        {/* Unified Studio Cinema Frame + Dock + Control Bar */}
        <div className={`rounded-2xl overflow-hidden border shadow-sm transition-colors ${isTheaterMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-[#C9DAE6]'}`}>
          <div className="aspect-video w-full bg-slate-950 relative group overflow-hidden">
            
            <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
              {reactions.map(r => (
                <div 
                  key={r.id} 
                  className="absolute bottom-0 text-5xl animate-float-up opacity-0"
                  style={{ left: r.left }}
                >
                  {r.emoji}
                </div>
              ))}
            </div>

            {isNativeVideo ? (
              <video 
                ref={videoRef}
                src={effectiveVideoUrl || undefined} 
                controls 
                controlsList="nodownload"
                className="w-full h-full bg-black object-contain relative z-10"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={() => {
                  if (!videoRef.current) return;
                  const current = videoRef.current.currentTime;
                  setPlaybackSeconds(current);
                  if (initialEndTime > 0 && current >= initialEndTime) {
                    videoRef.current.pause();
                    videoRef.current.currentTime = initialEndTime;
                    setIsPlaying(false);
                    setIsSegmentCompleted(true);
                    if (!isWatched) handleMarkAsWatched();
                  } else if (initialStartTime > 0 && current < initialStartTime - 4 && isPlaying) {
                    videoRef.current.currentTime = initialStartTime;
                  }
                }}
                poster={`https://placehold.co/1280x720/16325C/ffffff?text=${encodeURIComponent(video.title)}`}
              />
            ) : (embedError || !embedUrl) ? (
              <div className="flex flex-col items-center justify-center h-full text-white space-y-4 bg-slate-900 p-8 relative z-10">
                <div className="w-14 h-14 bg-[#16325C] border border-[#4A7B9D]/50 rounded-2xl flex items-center justify-center">
                  <PlayCircle className="w-7 h-7 text-white" />
                </div>
                <div className="text-center">
                  <p className="text-base font-bold">{video.title}</p>
                  <p className="text-slate-400 text-xs mt-1">Embedded playback unavailable for this lecture.</p>
                </div>
                <a
                  href={effectiveVideoUrl || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2 bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold rounded-xl border border-[#4A7B9D]/40 transition-colors flex items-center gap-2"
                >
                  Open Lecture Video
                </a>
              </div>
            ) : 
            !isPlaying ? (
              <div className="absolute inset-0 cursor-pointer z-10" onClick={() => setIsPlaying(true)}>
                {thumbnailUrl && (
                  <img
                    src={thumbnailUrl}
                    alt={video.title}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (!img.dataset.fallback && videoId) {
                        img.dataset.fallback = '1';
                        img.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                      }
                    }}
                    className="w-full h-full object-cover opacity-85 group-hover:opacity-95 transition-opacity duration-300"
                  />
                )}
                {/* Calm studio scrim to tone down noisy YouTube thumbnails */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/45" />

                {/* Top-Left Concept Badge */}
                <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-sm border border-white/15 text-[11px] font-bold text-white flex items-center gap-1.5">
                    <PlayCircle className="w-3.5 h-3.5 text-[#8DB4C9]" />
                    {segmentDurationSeconds > 0
                      ? `Concept Segment • ${formatTimestamp(segmentDurationSeconds)}`
                      : 'Video Lecture'}
                  </span>
                </div>

                {/* Centered Academic Navy Play Trigger */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="w-16 h-16 bg-[#16325C]/95 group-hover:bg-[#0F2445] rounded-full flex items-center justify-center border-2 border-white/85 shadow-2xl transition-colors duration-200">
                    <svg className="w-7 h-7 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z"/>
                    </svg>
                  </div>
                </div>

                {/* Clean Bottom Caption */}
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 pt-12">
                  <h3 className="text-white text-base sm:text-lg font-bold truncate">{video.title}</h3>
                  <p className="text-slate-200/85 text-xs mt-0.5 font-medium">
                    Click to start lesson{segmentDurationSeconds > 0 ? ` (${formatTimestamp(initialStartTime)} – ${formatTimestamp(initialEndTime)})` : ''}
                  </p>
                </div>
              </div>
            ) : (
              <iframe
                ref={iframeRef}
                id={`youtube-iframe-${videoId}`}
                key={`${videoId}-${currentSeek || 0}`}
                width="100%"
                height="100%"
                src={embedUrl}
                title={video.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                onLoad={handleIframeLoad}
                className="absolute inset-0 w-full h-full z-10 bg-black"
              ></iframe>
            )}

            {/* Topic Concept Completed Celebration Overlay (Hard-Stop Lock) */}
            {isSegmentCompleted && (
              <div className="absolute inset-0 z-30 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mb-3 shadow-lg">
                  <Trophy className="w-7 h-7 text-emerald-400" />
                </div>

                <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-2">
                  Topic Concept Completed
                </span>

                <h2 className="text-xl sm:text-2xl font-bold text-white max-w-lg">
                  {topicTitle || video.title}
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-md">
                  You completed this concept segment (<span className="text-emerald-400 font-mono font-bold">{formatTimestamp(initialStartTime)} → {formatTimestamp(initialEndTime)}</span>).
                </p>

                <div className="flex items-center gap-2 mt-4 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-amber-300 text-xs font-bold">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>+50 XP Earned for this Lecture</span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
                  <button
                    type="button"
                    onClick={handleReplaySegment}
                    className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <span>↺ Replay Segment ({formatTimestamp(initialStartTime)})</span>
                  </button>

                  {nextTopic ? (
                    <button
                      type="button"
                      onClick={() => {
                        navigate(`/learn/topic/${nextTopic.id}`, {
                          state: {
                            topicTitle: nextTopic.title,
                            chapterTitle: chapterTitle,
                            subjectName: subjectName
                          }
                        });
                      }}
                      className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#16325C] hover:bg-[#0F2445] text-white border border-[#4A7B9D]/50 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <span>Next: {nextTopic.title}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate('/learn/syllabus')}
                      className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#16325C] hover:bg-[#0F2445] text-white border border-[#4A7B9D]/50 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <span>Return to Syllabus</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  {onOpenQuiz && (
                    <button
                      type="button"
                      onClick={onOpenQuiz}
                      className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <BrainCircuit className="w-4 h-4 text-[#8DB4C9]" />
                      <span>Practice AI Quiz</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Attached Seamless Segment Progress Dock */}
          {segmentDurationSeconds > 0 && (
            <div className="bg-slate-950 px-4 py-2.5 border-t border-slate-800 text-white">
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full bg-[#4A7B9D] transition-all duration-300"
                  style={{ width: `${segmentProgressPct}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2 font-semibold text-slate-200">
                  <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                  <span>Concept Progress:</span>
                  <span className="font-mono text-white tabular-nums bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {formatTimestamp(segmentElapsedSeconds)} / {formatTimestamp(segmentDurationSeconds)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <span>
                    Segment <strong className="text-slate-200 font-mono">{formatTimestamp(initialStartTime)}</strong> → <strong className="text-slate-200 font-mono">{formatTimestamp(initialEndTime)}</strong>
                  </span>
                  <span className="bg-amber-500/15 text-amber-300 font-bold px-2 py-0.5 rounded text-[10px] border border-amber-400/25">
                    Auto-Stop Guard
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Clean Attached Control Bar */}
          <div className={`px-4 sm:px-5 py-3.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isTheaterMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-[#DCE5EC]'}`}>
            <div className="min-w-0 flex-1">
              <h3 className={`text-sm sm:text-base font-bold truncate ${isTheaterMode ? 'text-white' : 'text-[#16325C]'}`}>
                {video.title}
              </h3>
              <div className="flex flex-wrap items-center gap-2.5 mt-1">
                {initialStartTime > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSeekInternal(initialStartTime)}
                    className={`text-[11px] font-bold hover:underline flex items-center gap-1 cursor-pointer ${isTheaterMode ? 'text-[#8DB4C9]' : 'text-[#4A7B9D] hover:text-[#16325C]'}`}
                  >
                    <span>↺ Jump to Start ({formatTimestamp(initialStartTime)})</span>
                  </button>
                )}
                {isPlaying && videoId && (
                  <button
                    type="button"
                    onClick={() => setEmbedError(true)}
                    className="text-[11px] text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    Playback issue? Switch player
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button 
                type="button"
                onClick={() => setIsTheaterMode(!isTheaterMode)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  isTheaterMode 
                    ? 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700' 
                    : 'bg-[#F4F7FA] text-[#16325C] border-[#C9DAE6] hover:bg-[#EAF1F6]'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {isTheaterMode ? 'Exit Theater' : 'Theater Mode'}
              </button>

              <button 
                type="button"
                onClick={handleMarkAsWatched}
                disabled={isWatched || !canMarkWatched}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  isWatched 
                    ? 'bg-emerald-600 text-white' 
                    : canMarkWatched
                        ? 'bg-[#16325C] hover:bg-[#0F2445] text-white cursor-pointer shadow-xs'
                        : isTheaterMode
                          ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                          : 'bg-[#F4F7FA] text-slate-500 border border-[#DCE5EC] cursor-not-allowed'
                }`}
              >
                {isWatched ? (
                  <><CheckCircle className="w-3.5 h-3.5" /> Watched (+50 XP)</>
                ) : canMarkWatched ? (
                  <><CheckCircle className="w-3.5 h-3.5" /> Claim +50 XP</>
                ) : (
                  <><Clock className="w-3.5 h-3.5" /> Focus {minutesLeft}m to unlock XP</>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Clean Study Companion Utility Strip */}
        <div className={`flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-xl border text-xs ${isTheaterMode ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-[#F4F7FA] border-[#DCE5EC] text-slate-600'}`}>
          <div className="flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span>
              Active Watch Tracking <span className={`font-bold ${isTheaterMode ? 'text-white' : 'text-[#16325C]'}`}>({Math.floor(realSecondsWatched / 60)}m tracked)</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onOpenNotes && (
              <button
                type="button"
                onClick={onOpenNotes}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition-colors cursor-pointer ${isTheaterMode ? 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700' : 'bg-white border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6]'}`}
              >
                <Sparkles className="w-3 h-3 text-[#4A7B9D]" />
                Smart Notes
              </button>
            )}
            {onOpenQuiz && (
              <button
                type="button"
                onClick={onOpenQuiz}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition-colors cursor-pointer ${isTheaterMode ? 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700' : 'bg-white border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6]'}`}
              >
                <BrainCircuit className="w-3 h-3 text-[#4A7B9D]" />
                AI Quiz
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function ContentRatingWidget({ contentId }: { contentId: string }) {
  const [rated, setRated] = useState(false);
  const [isHelpful, setIsHelpful] = useState<boolean | null>(null);
  const [showFeedbackBox, setShowFeedbackBox] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [helpfulCount, setHelpfulCount] = useState<number>(0);
  const [doubtCount, setDoubtCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    learnApi.get(`/content/items/${contentId}/rating`)
      .then(res => {
        if (!isMounted) return;
        if (res.data) {
          setRated(res.data.rated);
          setIsHelpful(res.data.userRating);
          setFeedbackText(res.data.feedbackText || '');
          setHelpfulCount(res.data.helpfulCount || 0);
          setDoubtCount(res.data.doubtCount || 0);
        }
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, [contentId]);

  const handleRate = async (helpful: boolean) => {
    if (helpful) {
      setSubmitting(true);
      try {
        await learnApi.post(`/content/items/${contentId}/rating`, {
          isHelpful: true,
          feedbackText: feedbackText || null
        });
        setRated(true);
        setIsHelpful(true);
        setShowFeedbackBox(false);
        setHelpfulCount(prev => prev + 1);
        toast.success('Marked as helpful 👍 Thanks for the feedback!');
      } catch (e) {
        toast.error('Failed to submit feedback');
      } finally {
        setSubmitting(false);
      }
    } else {
      setIsHelpful(false);
      setShowFeedbackBox(true);
    }
  };

  const submitDoubtFeedback = async () => {
    setSubmitting(true);
    try {
      await learnApi.post(`/content/items/${contentId}/rating`, {
        isHelpful: false,
        feedbackText: feedbackText.trim() || 'Had doubts with this concept'
      });
      setRated(true);
      setShowFeedbackBox(false);
      setDoubtCount(prev => prev + 1);
      toast.success('Feedback recorded! Our instructors will review this lesson.');
    } catch (e) {
      toast.error('Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-[#F4F7FA] border border-[#DCE5EC] text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-[#16325C]">Was this lesson clear and helpful?</p>
          <p className="text-[11px] text-slate-600 mt-0.5">Your feedback helps us continuously improve lesson quality.</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleRate(true)}
            disabled={submitting}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-colors border whitespace-nowrap shrink-0 cursor-pointer ${
              rated && isHelpful === true
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                : 'bg-white text-[#16325C] border-[#C9DAE6] hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200'
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5 shrink-0" />
            <span>Helpful</span>
            {helpfulCount > 0 && <span className="text-[10px] opacity-75 font-normal">({helpfulCount})</span>}
          </button>

          <button
            type="button"
            onClick={() => handleRate(false)}
            disabled={submitting}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-colors border whitespace-nowrap shrink-0 cursor-pointer ${
              rated && isHelpful === false
                ? 'bg-amber-100 text-amber-800 border-amber-300'
                : 'bg-white text-[#16325C] border-[#C9DAE6] hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200'
            }`}
          >
            <ThumbsDown className="w-3.5 h-3.5 shrink-0" />
            <span>Had Doubts</span>
            {doubtCount > 0 && <span className="text-[10px] opacity-75 font-normal">({doubtCount})</span>}
          </button>
        </div>
      </div>

      {showFeedbackBox && (
        <div className="mt-3 pt-3 border-t border-slate-200/80 space-y-2 animate-in fade-in">
          <label className="text-[11px] font-semibold text-slate-600 block">
            What was confusing or needs improvement? (Optional)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={feedbackText}
              onChange={e => setFeedbackText(e.target.value)}
              placeholder="e.g. Explanation was too fast, needed formula derivation..."
              className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={submitDoubtFeedback}
              disabled={submitting}
              className="px-3.5 py-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface QuizQuestion {
  id: string;
  questionText: string;
  optionsJson: string;
  correctAnswer: string;
  explanation: string;
}

interface TopicQuizProps {
  topicId: string;
  topicTitle: string;
  chapterTitle: string;
  subjectName: string;
}

function generateTopicQuestions(topicTitle: string, chapterTitle: string, subjectName: string): QuizQuestion[] {
  return [
    {
      id: `${topicTitle}-q1`,
      questionText: `Which of the following statements is scientifically accurate regarding "${topicTitle}" in ${chapterTitle}?`,
      optionsJson: JSON.stringify({
        A: `The governing principle remains valid across all standard reference frames when expressed in SI units.`,
        B: `The core quantities are non-measurable and violate the principle of conservation.`,
        C: `All dimensional formulas for the parameters cancel out to yield zero magnitude.`,
        D: `It only applies to macroscopic objects at absolute zero without any energy transfer.`
      }),
      correctAnswer: 'A',
      explanation: `In standard curriculum studies, "${topicTitle}" represents a verified physical or mathematical principle that obeys dimensional homogeneity and conservation laws under consistent SI units.`
    },
    {
      id: `${topicTitle}-q2`,
      questionText: `In numerical and analytical problem-solving for ${topicTitle}, what is the essential first step to avoid step-marking penalties?`,
      optionsJson: JSON.stringify({
        A: `Directly multiply raw values without writing down standard governing formulas.`,
        B: `Convert all given parameters into standard SI units and verify sign conventions.`,
        C: `Ignore significant figures and assume all decimal constants are integers.`,
        D: `Omit units in the final numerical answer to avoid losing marks.`
      }),
      correctAnswer: 'B',
      explanation: `CBSE and entrance exam guidelines strictly award step marks for converting all given quantities into SI units, stating the standard formula, and appending proper units with the final result.`
    },
    {
      id: `${topicTitle}-q3`,
      questionText: `Which fundamental principle directly governs the behavior of ${topicTitle} within ${chapterTitle}?`,
      optionsJson: JSON.stringify({
        A: `Arbitrary non-standard empirical rules without dimensional consistency.`,
        B: `Newtonian / Classical and Conservation Principles applicable to ${subjectName}.`,
        C: `Linear scaling with zero boundary conditions at all thermal states.`,
        D: `Discontinuous variation dependent exclusively on the observer's location.`
      }),
      correctAnswer: 'B',
      explanation: `Concepts within ${chapterTitle} are derived from foundational conservation laws (energy, momentum, mass, or charge) established in ${subjectName}.`
    }
  ];
}

function TopicQuiz({ topicId, topicTitle, chapterTitle, subjectName }: TopicQuizProps) {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [quizLocked, setQuizLocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [quizStartTime, setQuizStartTime] = useState<number>(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [numericDraft, setNumericDraft] = useState('');

  const startQuiz = async () => {
    setLoading(true);
    setQuizStartTime(Date.now());
    try {
      const res = await learnApi.get(`/content/topics/${topicId}/questions`, {
        params: { topicTitle, chapterTitle, subjectName }
      });
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        if (res.data.some((q: any) => q.locked)) {
          setQuizLocked(true);
          setStarted(true);
          setLoading(false);
          return;
        }
        setQuizLocked(false);
        setQuestions(res.data);
        setStarted(true);
        setLoading(false);
        return;
      }
    } catch (err: any) {
      if (err?.response?.status === 403) {
        setQuizLocked(true);
        setStarted(true);
        setLoading(false);
        return;
      }
    }

    // Try AI generation endpoint
    try {
      const aiRes = await learnApi.post('/ai/generate-practice', { topic: `${topicTitle} (${chapterTitle})` });
      if (aiRes.data && aiRes.data.practiceSet) {
        const raw = aiRes.data.practiceSet;
        const match = raw.match(/\[[\s\S]*\]/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const formatted: QuizQuestion[] = parsed.map((item: any, idx: number) => ({
              id: `ai-q-${idx}`,
              questionText: item.question || item.questionText || `Question on ${topicTitle}`,
              optionsJson: typeof item.options === 'string' ? item.options : JSON.stringify(item.options || { A: '', B: '', C: '', D: '' }),
              correctAnswer: item.correct_answer || item.correctAnswer || 'A',
              explanation: item.explanation || `Derived from core principles of ${topicTitle}.`
            }));
            setQuestions(formatted);
            setStarted(true);
            setLoading(false);
            return;
          }
        }
      }
    } catch (e) {
      // AI practice endpoint offline or limit reached - use high-yield fallback
    }

    // High-yield topic generator fallback: guarantees 100% quiz uptime
    const fallbackQuestions = generateTopicQuestions(topicTitle, chapterTitle, subjectName);
    setQuestions(fallbackQuestions);
    setStarted(true);
    setLoading(false);
  };

  const handleFinish = async (finalScore: number) => {
    setFinished(true);
    
    // Log XP (10 XP per correct answer)
    const earnedXp = finalScore * 10;
    const realElapsedMinutes = quizStartTime > 0 
      ? Math.max(1, Math.round((Date.now() - quizStartTime) / 60000))
      : 2;

    if (earnedXp > 0) {
        import('sonner').then(({ toast }) => {
            toast.success(`Quiz Completed! +${earnedXp} XP (${realElapsedMinutes} min study) 🎉`, {
              style: { background: '#22c55e', color: 'white', border: 'none' }
            });
        });
        try {
            await learnApi.post('/analytics/session/log', {
                durationMinutes: realElapsedMinutes, // Authentic elapsed study duration
                sessionType: 'ACTIVE',
                wasStrict: true
            });
            window.dispatchEvent(new Event('study_session_logged'));
        } catch (e) {
            console.error("Failed to log study session for quiz");
        }
    }
  };

  if (!started) {
    return (
      <div className="flex flex-col items-center justify-center text-center max-w-xl mx-auto py-12">
        <div className="relative mb-6">
          <div className="w-24 h-24 bg-[#EAF1F6] border border-[#C9DAE6] rounded-2xl flex items-center justify-center">
            <BrainCircuit className="w-11 h-11 text-[#16325C]" />
          </div>
          <div className="absolute -bottom-2 -right-2 bg-amber-100 text-amber-900 text-[11px] font-bold px-2.5 py-0.5 rounded-lg border border-amber-300 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-700" /> Practice Quiz
          </div>
        </div>
        
        <h3 className="text-2xl sm:text-3xl font-extrabold text-[#16325C] mb-3">
          Topic Mastery Quiz
        </h3>
        <p className="text-slate-600 text-sm sm:text-base mb-8 max-w-md leading-relaxed">
          Check your understanding with targeted practice questions and earn up to <strong className="text-[#16325C]">10 XP per question</strong>.
        </p>
        
        <button 
          onClick={startQuiz}
          disabled={loading}
          className="inline-flex items-center justify-center px-8 py-3.5 font-bold text-white transition-colors bg-[#16325C] hover:bg-[#0F2445] rounded-xl shadow-xs disabled:opacity-70 cursor-pointer"
        >
          {loading ? (
            <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Loading Quiz...</>
          ) : (
            <>Start Challenge <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg></>
          )}
        </button>
      </div>
    );
  }

  if (quizLocked) {
    return (
      <div className="text-center py-16 px-6 bg-[#F4F7FA] rounded-2xl border border-[#C9DAE6] max-w-lg mx-auto">
        <BrainCircuit className="w-12 h-12 text-[#16325C] mx-auto mb-3" />
        <h3 className="text-xl font-bold text-[#16325C]">Pro Topic Quiz</h3>
        <p className="text-slate-600 text-sm mt-2 mb-5">
          This topic's practice bank is part of PrepLens Pro. Upgrade to unlock all topic quizzes and verified solutions.
        </p>
        <button
          onClick={() => navigate('/learn/pricing')}
          className="px-6 py-3 bg-[#16325C] hover:bg-[#0F2445] text-white rounded-xl font-bold text-sm cursor-pointer"
        >
          Upgrade to Pro
        </button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="text-center py-24 bg-[#F4F7FA] rounded-2xl border-2 border-dashed border-[#DCE5EC]">
        <BrainCircuit className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-[#16325C]">No Questions Found</h3>
        <p className="text-slate-500 mt-2">Topic practice questions are being prepared. Please check back later.</p>
      </div>
    );
  }

  if (finished) {
    const percentage = Math.round((score / questions.length) * 100);
    let message = "Keep practicing!";
    let badgeTone = "bg-[#EAF1F6] text-[#16325C] border-[#C9DAE6]";
    if (percentage >= 80) { message = "Strong mastery achieved!"; badgeTone = "bg-emerald-50 text-emerald-800 border-emerald-200"; }
    else if (percentage >= 50) { message = "Good effort — review any missed points."; badgeTone = "bg-amber-50 text-amber-900 border-amber-200"; }
    
    return (
      <div className="flex flex-col items-center justify-center text-center max-w-lg mx-auto py-12">
        <div className={`w-28 h-28 rounded-2xl border flex flex-col items-center justify-center mb-6 ${badgeTone}`}>
          <Trophy className="w-8 h-8 mb-1" />
          <span className="text-3xl font-extrabold">{percentage}%</span>
        </div>
        
        <h3 className="text-2xl sm:text-3xl font-extrabold text-[#16325C] mb-2">Quiz Completed</h3>
        <p className="text-slate-600 text-base mb-4 font-medium">{message}</p>
        <div className="bg-[#F4F7FA] border border-[#DCE5EC] rounded-xl px-6 py-3 mb-8 flex items-center gap-6">
           <div className="text-center">
              <span className="block text-2xl font-bold text-[#16325C]">{score}</span>
              <span className="text-xs font-bold text-slate-500 uppercase">Correct</span>
           </div>
           <div className="w-px h-10 bg-[#DCE5EC]"></div>
           <div className="text-center">
              <span className="block text-2xl font-bold text-emerald-700">+{score * 10}</span>
              <span className="text-xs font-bold text-slate-500 uppercase">XP Earned</span>
           </div>
        </div>
        
        <button 
          onClick={() => { setStarted(false); setFinished(false); setScore(0); setCurrentIndex(0); }}
          className="px-8 py-3.5 bg-slate-900 text-white rounded-xl font-bold shadow-lg shadow-slate-900/20 hover:bg-slate-800 hover:-translate-y-1 transition-all"
        >
          Try Another Quiz
        </button>
      </div>
    );
  }

  const q = questions[currentIndex];
  let options: Record<string, string> = {};
  try {
    options = typeof q.optionsJson === 'string' ? JSON.parse(q.optionsJson) : (q.optionsJson || {});
  } catch(e) {}
  const hasQuizOptions = options && Object.keys(options).length > 0;

  const isAnswerMatch = (submitted: string | null, expected: string) => {
    if (!submitted) return false;
    const s = submitted.trim();
    const ex = (expected || '').trim();
    if (!s || !ex) return false;
    const n1 = Number(s);
    const n2 = Number(ex);
    if (!Number.isNaN(n1) && !Number.isNaN(n2)) return Math.abs(n1 - n2) < 1e-6;
    return s.toLowerCase() === ex.toLowerCase();
  };

  const handleOptionSelect = (key: string) => {
    if (showExplanation) return;
    setSelectedOption(key);
    setShowExplanation(true);
    if (isAnswerMatch(key, q.correctAnswer)) {
      setScore(s => s + 1);
    }
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(i => i + 1);
      setSelectedOption(null);
      setNumericDraft('');
      setShowExplanation(false);
    } else {
      handleFinish(score);
    }
  };

  const progressPercentage = ((currentIndex) / questions.length) * 100;

  return (
    <div className="max-w-3xl mx-auto py-8">
      {/* Progress Header */}
      <div className="mb-8">
        <div className="flex justify-between items-end mb-3">
          <div>
            <span className="text-xs font-bold text-[#4A7B9D] uppercase tracking-wider">Question {currentIndex + 1}</span>
            <span className="text-xs font-bold text-slate-400 ml-1">of {questions.length}</span>
          </div>
          <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1 rounded-lg text-xs font-bold">
             <Trophy className="w-3.5 h-3.5 text-amber-600" /> Score: {score * 10}
          </div>
        </div>
        <div className="h-2 w-full bg-[#EAF1F6] rounded-full overflow-hidden">
          <div 
            className="h-full bg-[#16325C] rounded-full transition-all duration-500 ease-out" 
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>
      
      {/* Question Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/50 border border-slate-100 mb-6">
        <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mb-8 leading-relaxed">
          {q.questionText}
        </h3>
        
        {hasQuizOptions ? (
          <div className="space-y-3">
            {Object.entries(options).map(([key, value]) => {
              const isCorrect = isAnswerMatch(key, q.correctAnswer);
              const isSelected = key === selectedOption;
              
              let btnClass = "w-full flex items-center text-left p-4 rounded-2xl border-2 transition-all duration-300 relative overflow-hidden group ";
              let icon = null;
              
              if (!showExplanation) {
                btnClass += "border-slate-100 bg-white hover:border-purple-300 hover:bg-purple-50 hover:shadow-md hover:-translate-y-0.5 cursor-pointer text-slate-700";
              } else {
                if (isCorrect) {
                  btnClass += "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-md";
                  icon = <CheckCircle className="w-6 h-6 text-emerald-500 shrink-0 ml-3 animate-in zoom-in" />;
                } else if (isSelected) {
                  btnClass += "border-red-400 bg-red-50 text-red-900";
                  icon = <X className="w-6 h-6 text-red-500 shrink-0 ml-3 animate-in zoom-in" />;
                } else {
                  btnClass += "border-slate-100 bg-slate-50 opacity-60 text-slate-500 cursor-default";
                }
              }

              return (
                <button 
                  key={key} 
                  onClick={() => handleOptionSelect(key)}
                  className={btnClass}
                  disabled={showExplanation}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mr-4 shrink-0 transition-colors ${showExplanation && isCorrect ? 'bg-emerald-200 text-emerald-800' : showExplanation && isSelected ? 'bg-red-200 text-red-800' : 'bg-slate-100 text-slate-500 group-hover:bg-purple-200 group-hover:text-purple-800'}`}>
                    {key}
                  </div>
                  <span className="font-medium text-lg flex-1 pr-2">{value}</span>
                  {icon}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Enter Numerical Answer
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                inputMode="decimal"
                disabled={showExplanation}
                value={showExplanation ? (selectedOption || '') : numericDraft}
                onChange={(e) => setNumericDraft(e.target.value.replace(/[^0-9.-]/g, ''))}
                placeholder="Type number (e.g. 12 or 2.5)"
                className="flex-1 px-4 py-3 text-lg font-mono font-bold rounded-2xl border-2 border-slate-200 focus:border-purple-500 outline-hidden"
              />
              {!showExplanation && (
                <button
                  type="button"
                  disabled={!numericDraft.trim()}
                  onClick={() => handleOptionSelect(numericDraft.trim())}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold rounded-2xl transition-colors"
                >
                  Check Answer
                </button>
              )}
            </div>
            {showExplanation && (
              <p className="text-sm font-bold text-emerald-700">
                Official Answer Key: <span className="font-mono">{q.correctAnswer}</span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* AI Explanation */}
      {showExplanation && (
        <div className="animate-in fade-in slide-in-from-bottom-4 zoom-in-95 duration-300">
          <div className={`relative overflow-hidden p-6 rounded-3xl mb-6 border ${isAnswerMatch(selectedOption, q.correctAnswer) ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
            {/* Sparkles Decoration */}
            <div className="absolute -top-4 -right-4 opacity-10">
              <Sparkles className={`w-32 h-32 ${isAnswerMatch(selectedOption, q.correctAnswer) ? 'text-emerald-500' : 'text-red-500'}`} />
            </div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                 {selectedOption === q.correctAnswer 
                   ? <div className="bg-emerald-200/50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-1"><Sparkles className="w-3 h-3" /> Excellent!</div>
                   : <div className="bg-red-200/50 text-red-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-1"><BrainCircuit className="w-3 h-3" /> AI Insight</div>
                 }
              </div>
              <p className={`text-base leading-relaxed ${selectedOption === q.correctAnswer ? 'text-emerald-900' : 'text-red-900'}`}>
                <span className="font-bold opacity-80 mr-2">Explanation:</span>
                {q.explanation || 'The correct option clearly addresses the core concept of the topic.'}
              </p>
            </div>
          </div>
          
          <button 
            onClick={nextQuestion}
            className="w-full flex items-center justify-center bg-slate-900 text-white font-bold py-4 px-6 rounded-2xl shadow-xl hover:bg-slate-800 hover:-translate-y-1 transition-all"
          >
            {currentIndex < questions.length - 1 ? 'Next Question' : 'View Results'} <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}


// --- AI Tutor Widget ---
function AITutorWidget({ topicName }: { topicId?: string, topicName: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [isPro, setIsPro] = useState<boolean>(() => {
    return readLocalLearnSubscriptionStatus().isPaid;
  });
  const [quota, setQuota] = useState<{ doubtsUsedToday: number; dailyLimit: number; doubtsRemaining: number; isPro: boolean } | null>(null);
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'ai', text: string}[]>([
    { role: 'ai', text: `Hi! I'm your PrepLens Tutor for ${topicName || 'this topic'}. What do you need help with?` }
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Sync latest subscription status from backend profile
    learnApi.get('/profile').then(res => {
      if (res.data) {
        const resolved = resolveLearnSubscriptionStatus(res.data);
        syncLearnSubscriptionStorage(resolved);
        setIsPro(resolved.isPaid);
      }
    }).catch(() => {});

    // Fetch live doubt quota on mount
    learnApi.get('/ai/doubt-quota').then(res => {
      if (res.data) {
        setQuota(res.data);
        setIsPro(Boolean(res.data.isPro));
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isOpen]);

  useEffect(() => {
    if (topicName && topicName !== 'this topic' && chatHistory.length === 1 && chatHistory[0].text.includes('this topic')) {
      setChatHistory([{ role: 'ai', text: `Hi! I'm your PrepLens Tutor for ${topicName}. What do you need help with?` }]);
    }
  }, [topicName]);


  const handleAsk = async () => {
    if (!question.trim()) return;
    const q = question;
    setQuestion('');
    setChatHistory(prev => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    try {
      const res = await learnApi.post('/ai/ask-doubt', { topic: topicName, question: q });
      setChatHistory(prev => [...prev, { role: 'ai', text: res.data.answer }]);
      if (res.data && res.data.doubtsRemaining !== undefined) {
        setQuota({
          doubtsUsedToday: res.data.doubtsUsedToday,
          dailyLimit: res.data.dailyLimit,
          doubtsRemaining: res.data.doubtsRemaining,
          isPro: Boolean(res.data.isPro),
        });
      }
    } catch (e: any) {
      if (e.response?.status === 403) {
        setChatHistory(prev => [...prev, { role: 'ai', text: "🔒 " + e.response.data.error }]);
      } else {
        setChatHistory(prev => [...prev, { role: 'ai', text: "Sorry, I'm having trouble thinking right now." }]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 bg-[#16325C] hover:bg-[#0F2445] text-white p-3 sm:p-3.5 rounded-full shadow-lg border border-[#8DB4C9]/40 hover:scale-105 transition-all z-40 flex items-center justify-center group cursor-pointer"
        aria-label="Ask AI Tutor"
      >
        <Sparkles className="w-5 h-5 text-amber-300" />
        <span className="hidden sm:inline-block absolute right-full mr-3 bg-[#16325C] text-white text-xs font-semibold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-sm">
          Ask Study Tutor
        </span>
      </button>

      {isOpen && (
        <div className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[440px] h-[78dvh] sm:h-[580px] max-h-[85vh] bg-white shadow-2xl border border-[#DCE5EC] rounded-2xl z-[60] flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
          <div className="bg-[#EAF1F6] border-b border-[#C9DAE6] p-4 flex justify-between items-center text-[#16325C]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#16325C] text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight">PrepLens Study Tutor</h3>
                <p className="text-[11px] text-slate-600">Instant doubt clearing & concept explanations</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-slate-500 hover:text-[#16325C] p-1.5 hover:bg-white rounded-lg transition-colors cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
            {chatHistory.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'user' ? (
                  <div className="max-w-[85%] rounded-2xl p-3 text-sm shadow-sm bg-indigo-600 text-white rounded-tr-sm whitespace-pre-wrap leading-relaxed font-medium">
                    {msg.text}
                  </div>
                ) : (
                  <div className="max-w-[92%] rounded-2xl p-3.5 text-sm shadow-sm bg-white border border-slate-200 text-slate-800 rounded-tl-sm overflow-hidden">
                    <div className="prose prose-sm prose-slate max-w-none text-slate-800 leading-relaxed font-sans [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-indigo-950 [&_h1]:mt-3 [&_h1]:mb-1.5 [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-indigo-900 [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-xs [&_h3]:font-bold [&_h3]:text-indigo-800 [&_h3]:mt-2.5 [&_h3]:mb-1 [&_p]:my-1.5 [&_p]:text-slate-700 [&_ul]:my-1.5 [&_ul]:pl-5 [&_ul]:list-disc [&_ol]:my-1.5 [&_ol]:pl-5 [&_ol]:list-decimal [&_li]:my-0.5 [&_li]:text-slate-700 [&_strong]:text-slate-900 [&_strong]:font-semibold [&_code]:bg-slate-100 [&_code]:text-indigo-600 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_hr]:my-2.5 [&_hr]:border-slate-200">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          table: ({node, ...props}) => (
                            <div className="my-2.5 overflow-x-auto rounded-lg border border-slate-200 shadow-xs">
                              <table className="min-w-full divide-y divide-slate-200 text-xs text-left" {...props} />
                            </div>
                          ),
                          thead: ({node, ...props}) => (
                            <thead className="bg-slate-100 font-semibold text-slate-900" {...props} />
                          ),
                          th: ({node, ...props}) => (
                            <th className="px-2.5 py-1.5 font-bold whitespace-nowrap text-[11px] text-slate-800" {...props} />
                          ),
                          td: ({node, ...props}) => (
                            <td className="px-2.5 py-1.5 border-t border-slate-100 text-slate-700 text-[11px] align-top" {...props} />
                          ),
                          blockquote: ({node, ...props}) => (
                            <blockquote className="border-l-4 border-indigo-400 bg-indigo-50/50 pl-3 py-1.5 my-2 italic text-slate-700 text-xs rounded-r" {...props} />
                          )
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 text-slate-500 rounded-2xl rounded-tl-sm p-4 shadow-sm flex gap-1">
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-white border-t border-slate-200">
            <div className="flex gap-2">
              <input 
                type="text" 
                value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAsk()}
                placeholder="Ask a doubt..."
                className="flex-1 bg-slate-100 border-none rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500"
              />
              <button 
                onClick={handleAsk}
                disabled={loading || !question.trim()}
                className="bg-indigo-600 text-white p-2.5 rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-2 text-center">
              {isPro ? (
                <p className="text-[11px] font-semibold text-indigo-600 flex items-center justify-center gap-1.5 bg-indigo-50/70 py-1 px-2.5 rounded-lg border border-indigo-100">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                  <span>
                    Pro Member · {quota ? `${quota.doubtsRemaining} of ${quota.dailyLimit} doubts left today` : '20 Doubts/day Active'}
                  </span>
                </p>
              ) : (
                <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1.5">
                  <span>
                    ⚡ {quota ? `${quota.doubtsRemaining} of ${quota.dailyLimit} free doubts left today` : '3 free doubts per day'}
                  </span>
                  <a href="/learn/pricing" className="text-indigo-600 font-bold hover:underline">Upgrade</a>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
// --- End AI Tutor Widget ---


export function TopicStudyPage() {
  const [activePdf, setActivePdf] = useState<ContentItem | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfLoadError, setPdfLoadError] = useState<string | null>(null);
  const [pdfReadTime, setPdfReadTime] = useState(0);
  const [pdfWatched, setPdfWatched] = useState<Record<string, boolean>>({});

  // Preload Chapter PDF as an in-memory Blob URL so cross-origin localhost/Vercel iframes always render cleanly
  useEffect(() => {
    if (!activePdf?.contentUrl) {
      setPdfBlobUrl(null);
      setPdfLoadError(null);
      return;
    }
    const targetUrl = resolveContentUrl(activePdf.contentUrl);
    let cancelled = false;
    let objectUrl: string | null = null;
    setPdfLoadError(null);
    setPdfBlobUrl(null);

    if (targetUrl.includes('/api/')) {
      fetch(targetUrl)
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.blob();
        })
        .then((blob) => {
          if (cancelled) return;
          objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
          setPdfBlobUrl(objectUrl);
        })
        .catch(() => {
          if (!cancelled) {
            setPdfBlobUrl(targetUrl);
          }
        });
    } else {
      setPdfBlobUrl(targetUrl);
    }

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [activePdf]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (activePdf && !document.hidden) {
      interval = setInterval(() => {
        setPdfReadTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activePdf]);

  const REQUIRED_PDF_SECONDS = 1 * 60; // 1 minute for testing (can be increased to 2 or 5)

  const handleClaimPdfXp = async () => {
    if (!activePdf) return;
    setPdfWatched(prev => ({...prev, [activePdf.id]: true}));
    
    // Confetti
    import('sonner').then(({ toast }) => {
      toast.success('Notes Reading Completed! +20 XP 🎉', {
        style: { background: '#22c55e', color: 'white', border: 'none' }
      });
    });

    try {
        await learnApi.post('/analytics/session/log', {
            durationMinutes: 20, // 20 XP
            sessionType: 'NOTES',
            wasStrict: true
        });
        window.dispatchEvent(new Event('study_session_logged'));
    } catch (e) {
        console.error("Failed to log XP for PDF");
    }
  };

  const { topicId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState<'video' | 'notes' | 'quiz' | 'ai-notes'>('video');
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [videoSeekSeconds, setVideoSeekSeconds] = useState<number | null>(null);

  // Resolve authentic metadata from global curriculum (resilient to F5 refresh / direct navigation)
  const resolvedMeta = topicId ? findTopicMetadata(topicId) : null;

  const topicTitle = (location.state as any)?.topicTitle || resolvedMeta?.topicTitle || contentItems[0]?.title || 'Study Topic';
  const chapterTitle = (location.state as any)?.chapterTitle || resolvedMeta?.chapterTitle || 'High-Yield Engine';
  const subjectName = resolvedMeta?.subjectName || (location.state as any)?.subjectName || 'Science';
  const classLevel = resolvedMeta?.classLevel || (location.state as any)?.classLevel || 'Class 11';
  const chapterId = (location.state as any)?.chapterId || resolvedMeta?.chapterId;

  // Sibling & Next Topic Calculation for Seamless Journey
  const allTopicsFromState = (location.state as any)?.allTopics as any[] | undefined;
  const [chapterTopics, setChapterTopics] = useState<any[]>(allTopicsFromState || []);

  useEffect(() => {
    if (allTopicsFromState && allTopicsFromState.length > 0) {
      setChapterTopics(allTopicsFromState);
      return;
    }
    if (!chapterId) return;
    learnApi.get(`/content/chapters/${chapterId}/topics`, {
      params: { chapterTitle, subjectName, classLevel }
    })
      .then(res => {
        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          setChapterTopics(res.data);
        }
      })
      .catch(() => {});
  }, [chapterId, allTopicsFromState, chapterTitle, subjectName, classLevel]);

  const effectiveNextTopic = useMemo(() => {
    if (chapterTopics.length > 0 && topicId) {
      const idx = chapterTopics.findIndex((t: any) => t.id?.toLowerCase() === topicId.toLowerCase());
      if (idx !== -1 && idx < chapterTopics.length - 1) {
        return {
          id: chapterTopics[idx + 1].id,
          title: chapterTopics[idx + 1].title
        };
      }
    }
    return null;
  }, [chapterTopics, topicId]);

  const handleSeekVideo = (seconds: number) => {
    setVideoSeekSeconds(seconds);
    setActiveTab('video');

    setTimeout(() => {
      const el = document.getElementById('lecture-video-player');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    toast.success(`Jumping lecture to ${timeFormatted} ⏱️`);
  };

  useEffect(() => {
    if (!topicId) return;
    const fetchContent = async () => {
      setLoading(true);
      try {
        const res = await learnApi.get(`/content/topics/${topicId}/items`, {
          params: {
            topicTitle,
            chapterTitle,
            subjectName,
            classLevel,
          },
        });
        setContentItems(res.data || []);
      } catch (err) {
        console.error('Failed to fetch content items', err);
        setContentItems([]);
      }
      setLoading(false);
    };
    fetchContent();
  }, [topicId, topicTitle, chapterTitle, subjectName, classLevel]);

  const videos = contentItems.filter(i => i.type === 'VIDEO');
  const pdfs = contentItems.filter(i => i.type === 'NOTES_PDF');

  return (
    <div className="w-full space-y-6">
      <button
        onClick={() => navigate('/learn/syllabus')}
        className="flex items-center text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Syllabus
      </button>

      <div className="bg-white rounded-2xl border border-[#DCE5EC] shadow-xs overflow-hidden">
        <div className="border-b border-[#DCE5EC] bg-[#EAF1F6]/65 px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-[#16325C] truncate">{topicTitle}</h1>
            <p className="text-slate-600 mt-0.5 text-xs font-medium truncate">
              {chapterTitle} • PrepLens Learn Study Studio
            </p>
          </div>
          <button
            onClick={() => setActiveTab('ai-notes')}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-[#C9DAE6] text-[#16325C] text-xs font-bold hover:bg-[#F4F7FA] transition-colors cursor-pointer shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#4A7B9D]" />
            <span>Smart Notes Ready</span>
          </button>
        </div>

        {/* Studio Navigation Tabs (Unified Brand Navy Theme) */}
        <div className="flex border-b border-[#DCE5EC] bg-[#F4F7FA]/50 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`flex-1 min-h-[44px] min-w-[115px] sm:min-w-[140px] py-3 sm:py-3.5 px-2.5 sm:px-3 text-center text-xs sm:text-sm border-b-2 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4A7B9D] ${
              activeTab === 'video' ? 'border-[#16325C] text-[#16325C] bg-white font-bold' : 'border-transparent text-slate-600 hover:bg-white/60 font-medium'
            }`}
          >
            <PlayCircle className="w-4 h-4 shrink-0" />
            <span>Video Lecture</span>
            {videos.length > 0 && (
              <span className={`text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center ${activeTab === 'video' ? 'bg-[#16325C] text-white' : 'bg-[#DCE5EC] text-[#16325C]'}`}>
                {videos.length}
              </span>
            )}
          </button>

          {/* AI Smart Notes Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('ai-notes')}
            className={`flex-1 min-h-[44px] min-w-[130px] sm:min-w-[170px] py-3 sm:py-3.5 px-2.5 sm:px-3 text-center text-xs sm:text-sm border-b-2 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4A7B9D] ${
              activeTab === 'ai-notes' 
                ? 'border-[#16325C] text-[#16325C] bg-white font-bold' 
                : 'border-transparent text-slate-600 hover:bg-white/60 font-medium'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#4A7B9D] shrink-0" /> 
            <span>Smart Notes</span>
            <span className="hidden sm:inline-block bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6] text-[9px] font-bold uppercase px-1.5 py-0.5 rounded">
              Fast Revision
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notes')}
            className={`flex-1 min-h-[44px] min-w-[140px] sm:min-w-[170px] py-3 sm:py-3.5 px-2.5 sm:px-3 text-center text-xs sm:text-sm border-b-2 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4A7B9D] ${
              activeTab === 'notes' ? 'border-[#16325C] text-[#16325C] bg-white font-bold' : 'border-transparent text-slate-600 hover:bg-white/60 font-medium'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Notes (PDF)</span>
            <span className="hidden sm:inline">Full Chapter Notes (PDF)</span>
            {pdfs.length > 0 && (
              <span className={`text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center ${activeTab === 'notes' ? 'bg-[#16325C] text-white' : 'bg-[#DCE5EC] text-[#16325C]'}`}>
                {pdfs.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('quiz')}
            className={`flex-1 min-h-[44px] min-w-[95px] sm:min-w-[120px] py-3 sm:py-3.5 px-2.5 sm:px-3 text-center text-xs sm:text-sm border-b-2 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4A7B9D] ${
              activeTab === 'quiz' ? 'border-[#16325C] text-[#16325C] bg-white font-bold' : 'border-transparent text-slate-600 hover:bg-white/60 font-medium'
            }`}
          >
            <BrainCircuit className="w-4 h-4 shrink-0" />
            <span>AI Quiz</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-3.5 sm:p-6 min-h-[320px] sm:min-h-[480px]">
          {loading ? (
            <DetailStudySkeleton />
          ) : (
            <>
              {/* VIDEO TAB */}
              {activeTab === 'video' && (
                <div className="space-y-5 w-full">
                  {videos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-14 text-center bg-[#F4F7FA] border border-dashed border-[#C9DAE6] rounded-2xl p-8">
                      <div className="w-14 h-14 rounded-2xl bg-[#EAF1F6] border border-[#C9DAE6] flex items-center justify-center mb-3">
                        <Video className="w-7 h-7 text-[#16325C]" />
                      </div>
                      <h3 className="text-lg font-bold text-[#16325C]">No Video Lecture Recorded Yet</h3>
                      <p className="text-slate-600 mt-1 text-xs max-w-md leading-relaxed">
                        Video lecture for "{topicTitle}" is being prepared. You can study with Smart Notes or practice with the AI Quiz right now.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
                        <button
                          onClick={() => setActiveTab('ai-notes')}
                          className="px-4 py-2 bg-[#16325C] hover:bg-[#0F2445] text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Study Smart Notes</span>
                        </button>
                        <button
                          onClick={() => setActiveTab('quiz')}
                          className="px-4 py-2 bg-white hover:bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6] rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <BrainCircuit className="w-3.5 h-3.5 text-[#4A7B9D]" />
                          <span>Take AI Quiz</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    videos.map((video) => (
                      video.locked ? (
                        <div key={video.id} className="p-6 rounded-2xl bg-[#F4F7FA] border border-[#C9DAE6] text-center space-y-3">
                          <h4 className="font-bold text-[#16325C]">{video.title}</h4>
                          <p className="text-xs text-slate-600">Pro video lecture — upgrade to PrepLens Pro to watch.</p>
                          <button
                            onClick={() => navigate('/learn/pricing')}
                            className="px-4 py-2 bg-[#16325C] hover:bg-[#0F2445] text-white rounded-xl text-xs font-bold cursor-pointer"
                          >
                            Upgrade to Pro
                          </button>
                        </div>
                      ) : (
                      <div key={video.id} id="lecture-video-player" className="space-y-4">
                        <VideoPlayer 
                          video={video} 
                          seekTime={videoSeekSeconds}
                          onSeek={handleSeekVideo}
                          topicTitle={topicTitle}
                          chapterTitle={chapterTitle}
                          subjectName={subjectName}
                          nextTopic={effectiveNextTopic}
                          onOpenQuiz={() => setActiveTab('quiz')}
                          onOpenNotes={() => setActiveTab('ai-notes')}
                        />
                        <ContentRatingWidget contentId={video.id} />
                      </div>
                      )
                    ))
                  )}

                  {/* Fast Revision AI Notes Callout Banner */}
                  <div className="p-5 rounded-2xl bg-[#EAF1F6] border border-[#C9DAE6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="h-11 w-11 rounded-xl bg-[#16325C] text-white flex items-center justify-center shrink-0">
                        <Sparkles className="h-5 w-5 text-amber-300" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#16325C]">Don't have 45 mins to re-watch this lecture?</h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Read extracted video timestamps, key definitions, formulas & model exam answers in 3 minutes.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveTab('ai-notes')}
                      className="px-4 py-2.5 bg-[#16325C] hover:bg-[#0F2445] text-white rounded-xl text-xs font-bold transition-colors shrink-0 flex items-center gap-2 cursor-pointer"
                    >
                      <span>Read Smart Notes</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* NOTES TAB */}
              {activeTab === 'notes' && (
                <div className="space-y-5 w-full">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#EAF1F6] p-5 rounded-2xl border border-[#C9DAE6]">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-white border border-[#C9DAE6] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-[#16325C]" />
                      </div>
                      <div>
                        <h2 className="text-lg sm:text-xl font-bold text-[#16325C]">
                          Full Chapter Study Notes
                        </h2>
                        <p className="text-slate-600 mt-0.5 font-medium text-xs sm:text-sm">
                          Read the complete chapter notes directly in our focus-reader to earn XP.
                        </p>
                      </div>
                    </div>
                    <div className="bg-white px-3.5 py-2 rounded-xl border border-[#DCE5EC] flex items-center gap-2 shrink-0">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="text-xs font-bold text-[#16325C]">Focus Reader Active</span>
                    </div>
                  </div>

                  {pdfs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center bg-[#F4F7FA] border border-dashed border-[#C9DAE6] rounded-2xl p-8">
                      <div className="w-16 h-16 bg-white border border-[#DCE5EC] rounded-2xl flex items-center justify-center mb-4">
                        <FileText className="w-8 h-8 text-[#4A7B9D]" />
                      </div>
                      <h3 className="text-lg font-bold text-[#16325C]">No Chapter Notes Uploaded Yet</h3>
                      <p className="text-slate-600 mt-1 text-xs sm:text-sm max-w-sm">
                        Complete chapter PDF notes will be uploaded soon. Meanwhile, use Smart Notes for fast revision!
                      </p>
                    </div>
                  ) : (
                    <div className={`grid gap-5 ${pdfs.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
                      {pdfs.map((pdf) => {
                        const isSingle = pdfs.length === 1;
                        return (
                          <div
                            key={pdf.id}
                            className="flex flex-col bg-white border border-[#DCE5EC] hover:border-[#8DB4C9] rounded-2xl p-5 shadow-xs transition-colors space-y-4"
                          >
                            <div className={`flex flex-col ${isSingle ? 'sm:flex-row sm:items-center' : ''} gap-4`}>
                              {/* Document Badge */}
                              <div className="flex items-start gap-4 flex-1 min-w-0">
                                <div className="w-20 h-24 bg-[#EAF1F6] rounded-xl border border-[#C9DAE6] flex flex-col items-center justify-center shrink-0 relative overflow-hidden">
                                  <div className="w-full h-1.5 bg-[#16325C] absolute top-0 left-0 right-0" />
                                  <File className="w-8 h-8 text-[#16325C] mb-1.5" />
                                  <span className="text-[10px] font-bold text-[#4A7B9D] uppercase tracking-widest">PDF</span>
                                </div>

                                {/* Title & Metadata */}
                                <div className="flex-1 min-w-0 py-0.5">
                                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6]">
                                      Full Chapter Notes
                                    </span>
                                    {pdf.durationSeconds != null && pdf.durationSeconds > 0 && (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                                        <Clock className="w-3 h-3 text-[#4A7B9D]" />
                                        {Math.max(1, Math.round(pdf.durationSeconds / 60))} min read
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="font-bold text-[#16325C] text-base sm:text-lg leading-snug">
                                    {pdf.title}
                                  </h3>
                                  <p className="text-xs text-slate-500 mt-1">
                                    Formatted printable chapter notes with key definitions, formulas & solved examples.
                                  </p>
                                </div>
                              </div>

                              {/* Primary & Download Actions */}
                              <div className={`flex items-center gap-2.5 ${isSingle ? 'sm:shrink-0 sm:self-center' : 'pt-1'}`}>
                                {pdf.locked || !pdf.contentUrl ? (
                                  <button
                                    type="button"
                                    onClick={() => navigate('/learn/pricing')}
                                    className={`${isSingle ? 'px-5' : 'flex-1 px-4'} py-2.5 inline-flex items-center justify-center gap-2 bg-[#16325C] hover:bg-[#0F2445] text-white rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shadow-xs`}
                                  >
                                    <span>Upgrade to Pro to Unlock PDF</span>
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => { setActivePdf(pdf); setPdfReadTime(0); }}
                                      className={`${isSingle ? 'px-5' : 'flex-1 px-4'} py-2.5 inline-flex items-center justify-center gap-2 bg-[#16325C] hover:bg-[#0F2445] text-white rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shadow-xs`}
                                    >
                                      <PlayCircle className="w-4 h-4 shrink-0" />
                                      <span>Read & Earn XP</span>
                                    </button>
                                    <a
                                      href={resolveContentUrl(pdf.contentUrl)}
                                      download
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-[#F4F7FA] hover:bg-[#EAF1F6] text-[#16325C] rounded-xl border border-[#C9DAE6] text-xs font-bold transition-colors whitespace-nowrap"
                                      title="Download PDF"
                                    >
                                      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                      {isSingle && <span>Download</span>}
                                    </a>
                                  </>
                                )}
                              </div>
                            </div>

                            <ContentRatingWidget contentId={pdf.id} />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* PDF READER MODAL */}
              {activePdf && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex flex-col animate-in fade-in zoom-in-95 duration-200">
                  {/* Reader Header */}
                  <div className="h-16 bg-[#16325C] border-b border-[#0F2445] flex items-center justify-between px-4 sm:px-6 shadow-xl">
                     <div className="flex items-center gap-4 overflow-hidden">
                       <div className="w-10 h-10 bg-white/10 border border-white/20 rounded-lg flex items-center justify-center shrink-0">
                         <FileText className="w-5 h-5 text-white" />
                       </div>
                       <div className="min-w-0">
                         <h2 className="font-bold text-white truncate">{activePdf.title}</h2>
                         <div className="flex items-center gap-2 mt-0.5">
                            <span className="inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                            <p className="text-xs text-slate-300 font-medium">
                              {pdfWatched[activePdf.id] ? (
                                <span className="text-green-400">XP Claimed! You can close now.</span>
                              ) : (
                                <span>Reading Session: Stay focused for {Math.max(0, Math.ceil((REQUIRED_PDF_SECONDS - pdfReadTime)/60))} more mins</span>
                              )}
                            </p>
                         </div>
                       </div>
                     </div>
                     <div className="flex items-center gap-3 shrink-0 ml-4">
                       <button 
                         disabled={pdfWatched[activePdf.id] || pdfReadTime < REQUIRED_PDF_SECONDS} 
                         onClick={handleClaimPdfXp}
                         className={`hidden sm:flex items-center px-4 py-2 rounded-xl font-bold transition-colors ${
                           pdfWatched[activePdf.id]
                             ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                             : pdfReadTime >= REQUIRED_PDF_SECONDS
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                         }`}
                       >
                          {pdfWatched[activePdf.id] ? (
                            <><CheckCircle className="w-4 h-4 mr-2" /> +20 XP Earned</>
                          ) : pdfReadTime >= REQUIRED_PDF_SECONDS ? (
                            <><CheckCircle className="w-4 h-4 mr-2" /> Claim 20 XP</>
                          ) : (
                            <><Clock className="w-4 h-4 mr-2" /> Focus to unlock</>
                          )}
                       </button>
                       <a
                         href={resolveContentUrl(activePdf.contentUrl || '')}
                         target="_blank"
                         rel="noopener noreferrer"
                         className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-colors"
                       >
                         <ExternalLink className="w-3.5 h-3.5" /> Open Tab
                       </a>
                       <button 
                         onClick={() => { setActivePdf(null); setPdfReadTime(0); }}
                         className="w-10 h-10 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl flex items-center justify-center transition-colors border border-slate-700 hover:border-slate-500"
                       >
                         <X className="w-5 h-5" />
                       </button>
                     </div>
                  </div>
                  
                  {/* Mobile Claim Button (only shows on small screens if ready) */}
                  {(!pdfWatched[activePdf.id] && pdfReadTime >= REQUIRED_PDF_SECONDS) && (
                    <div className="sm:hidden bg-slate-900 p-3 border-b border-slate-800">
                       <button 
                         onClick={handleClaimPdfXp}
                         className="w-full flex items-center justify-center px-4 py-3 rounded-xl font-bold transition-colors bg-emerald-600 hover:bg-emerald-500 text-white"
                       >
                          <CheckCircle className="w-5 h-5 mr-2" /> Claim 20 XP
                       </button>
                    </div>
                  )}

                  {/* Reader Iframe */}
                  <div className="flex-1 p-2 sm:p-6 pb-0 flex justify-center overflow-hidden">
                     <div className="w-full max-w-5xl h-full bg-white rounded-t-xl overflow-hidden shadow-2xl relative">
                        {!pdfBlobUrl && !pdfLoadError && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 z-20">
                             <Loader2 className="w-8 h-8 animate-spin text-[#16325C] mb-4" />
                             <p className="text-slate-500 font-medium">Loading Document...</p>
                          </div>
                        )}
                        {pdfLoadError ? (
                          <div className="relative z-10 flex flex-col items-center justify-center h-full p-6 text-center bg-white">
                            <p className="text-sm font-semibold text-rose-600 mb-3">{pdfLoadError}</p>
                            <a
                              href={resolveContentUrl(activePdf.contentUrl || '')}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl"
                            >
                              Open PDF Directly
                            </a>
                          </div>
                        ) : pdfBlobUrl ? (
                          <iframe 
                            src={pdfBlobUrl} 
                            className="relative z-10 w-full h-full border-0 bg-white" 
                            title={activePdf.title}
                          />
                        ) : null}
                     </div>
                  </div>
                </div>
              )}

              {/* QUIZ TAB */}
              {activeTab === 'quiz' && (
                <TopicQuiz 
                  topicId={topicId || ''} 
                  topicTitle={topicTitle}
                  chapterTitle={chapterTitle}
                  subjectName={subjectName}
                />
              )}

              {/* AI SMART NOTES TAB */}
              {activeTab === 'ai-notes' && (
                <TopicAiNotesView
                  topicTitle={topicTitle}
                  chapterTitle={chapterTitle}
                  subjectName={subjectName}
                  classLevel={classLevel}
                  hasVideo={videos.length > 0}
                  onSeekVideo={handleSeekVideo}
                />
              )}
            </>
          )}
        </div>
      </div>

      <AITutorWidget topicName={topicTitle} />
    </div>
  );
}

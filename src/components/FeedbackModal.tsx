import React, { useState } from 'react';
import { soundManager } from '../services/audio';
import { X, Mail, Share2, Copy, Check, MessageSquare, AlertCircle, HeartHandshake, Send } from 'lucide-react';

interface FeedbackModalProps {
  highScore?: number;
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ highScore = 0, onClose }) => {
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'feedback' | 'share'>('feedback');

  const [feedbackCategory, setFeedbackCategory] = useState<'Complaint' | 'Feedback' | 'Bug Report' | 'Other'>('Feedback');
  const [userMessage, setUserMessage] = useState<string>('');

  const CONTACT_EMAIL = 'lovervibescat@gmail.com';

  const handleCopyEmail = () => {
    soundManager.playClick();
    navigator.clipboard.writeText(CONTACT_EMAIL);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  const handleShareGame = async () => {
    soundManager.playClick();
    const shareData = {
      title: 'Galaxy Balls 3D Runner',
      text: `🚀 Play Galaxy Balls 3D Runner with me! My High Score is ${highScore.toLocaleString()}! Can you beat me?`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        // User cancelled or share failed, fallback to copy
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleSendEmail = () => {
    soundManager.playClick();
    const subject = encodeURIComponent(`Galaxy Balls [${feedbackCategory}]`);
    const body = encodeURIComponent(
      `Hi Galaxy Balls Team,\n\nCategory: ${feedbackCategory}\n\nDetails:\n${userMessage || 'I would like to share my feedback.'}\n\nSent from Galaxy Balls App`
    );
    window.open(`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xl flex items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-purple-500/30 rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl shadow-purple-950/90 overflow-hidden relative">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-950/80 border border-purple-500/40 text-purple-300 shadow">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-100 uppercase tracking-wide">
                REACH US & SHARE
              </h2>
              <p className="text-[11px] text-slate-400">
                Complaints, Feedback & Community Sharing
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 p-2 gap-2">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('feedback');
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
              activeTab === 'feedback'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-cyan-300" />
            <span>Complaints & Feedback</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('share');
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
              activeTab === 'share'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Share2 className="w-4 h-4 text-cyan-300" />
            <span>Share Game</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {activeTab === 'feedback' ? (
            /* Feedback & Complaints Section */
            <div className="space-y-5">
              {/* Official Contact Box */}
              <div className="p-4 bg-gradient-to-r from-slate-950 via-purple-950/50 to-slate-950 border border-purple-500/30 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-inner">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-900/60 border border-purple-500/40 flex items-center justify-center text-purple-300 shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-purple-400 uppercase font-black tracking-wider block">
                      OFFICIAL GMAIL SUPPORT
                    </span>
                    <span className="text-sm font-extrabold text-white font-mono select-all">
                      {CONTACT_EMAIL}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleCopyEmail}
                  className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-all border border-slate-700 cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-cyan-400" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>

              {/* Feedback Category Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Topic / Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['Complaint', 'Feedback', 'Bug Report', 'Other'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFeedbackCategory(cat)}
                      className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all border ${
                        feedbackCategory === cat
                          ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Input */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Your Message or Issue Details
                </label>
                <textarea
                  rows={4}
                  value={userMessage}
                  onChange={(e) => setUserMessage(e.target.value)}
                  placeholder="Describe your complaint, bug, idea, or feedback here..."
                  className="w-full p-3.5 bg-slate-950 border border-slate-800 focus:border-purple-500 rounded-2xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-1">
                <button
                  onClick={handleSendEmail}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-purple-950/80 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4 text-cyan-300" />
                  <span>Send via Gmail ({CONTACT_EMAIL})</span>
                </button>
              </div>
            </div>
          ) : (
            /* Share Game Section */
            <div className="space-y-6 text-center py-2">
              <div className="w-16 h-16 rounded-3xl bg-cyan-950/80 border-2 border-cyan-500/50 text-cyan-400 flex items-center justify-center mx-auto shadow-xl shadow-cyan-950/80 animate-pulse">
                <Share2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-purple-300 to-pink-300 uppercase tracking-wide">
                  INVITE FRIENDS TO PLAY
                </h3>
                <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
                  Share Galaxy Balls 3D Runner with your friends and challenge them to beat your high score of{' '}
                  <strong className="text-amber-300">{highScore.toLocaleString()}</strong>!
                </p>
              </div>

              <div className="space-y-3 max-w-xs mx-auto">
                <button
                  onClick={handleShareGame}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-cyan-950/80 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share via Apps & Social</span>
                </button>

                <button
                  onClick={handleCopyLink}
                  className="w-full py-3 px-4 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs uppercase tracking-wider rounded-2xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400">Game Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-cyan-400" />
                      <span>Copy Game Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 text-center text-[10px] text-slate-500 flex items-center justify-center gap-1.5">
          <HeartHandshake className="w-3.5 h-3.5 text-purple-400" />
          <span>We respond to all complaints and feedback at lovervibescat@gmail.com</span>
        </div>
      </div>
    </div>
  );
};

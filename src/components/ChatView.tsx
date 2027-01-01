import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  Send,
  Sparkles,
  Home,
  MessageCircle,
  Compass,
  Settings as SettingsIcon,
  Wifi,
  Battery,
  Bot,
  User,
} from 'lucide-react';
import { UserProfile } from '../lib/firebase';

interface ChatViewProps {
  currentUser: UserProfile;
  onSendTextPrompt: (text: string) => void;
  onNavigateHome: () => void;
  onNavigateExplore: () => void;
  onNavigateSettings: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'zoya';
  text: string;
  time: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: '1',
    sender: 'zoya',
    text: 'Arey waah! Aakhirkar meri yaad aa hi gayi tumhe? Chalo batao, aaj kya masti karni hai?',
    time: '9:41',
  },
  {
    id: '2',
    sender: 'user',
    text: 'Zoya, aaj ke liye koi mazedaar joke ya roast sunao!',
    time: '9:42',
  },
  {
    id: '3',
    sender: 'zoya',
    text: 'Haha, tumhari tareef karoon ya sach boloon? Waise tumhari smile dekh ke lag raha hai aaj mood kaafi mast hai!',
    time: '9:42',
  },
];

export const ChatView: React.FC<ChatViewProps> = ({
  currentUser,
  onSendTextPrompt,
  onNavigateHome,
  onNavigateExplore,
  onNavigateSettings,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    const userText = inputText.trim();
    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputText('');

    // Trigger Zoya Live prompt
    onSendTextPrompt(userText);

    // Mock conversational reply if disconnected
    setTimeout(() => {
      const zoyaReply: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'zoya',
        text: 'Bolo sun rahi hoon! Voice mode chalu karke seedha baat bhi kar sakte ho mujhse.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, zoyaReply]);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 w-full h-full bg-[#070919] text-white flex flex-col justify-between font-sans select-none pb-20">
      {/* Top Status Bar */}
      <div className="w-full max-w-md mx-auto px-5 pt-3">
        <div className="w-full flex items-center justify-between text-xs text-white/90 font-medium pt-1 pb-3 px-1">
          <span className="font-semibold tracking-tight text-[13px]">9:41</span>
          <div className="flex items-center space-x-2 text-white/80">
            <svg className="w-4 h-3.5 fill-current" viewBox="0 0 16 12">
              <rect x="0" y="9" width="2.5" height="3" rx="0.5" />
              <rect x="4" y="6" width="2.5" height="6" rx="0.5" />
              <rect x="8" y="3" width="2.5" height="9" rx="0.5" />
              <rect x="12" y="0" width="2.5" height="12" rx="0.5" />
            </svg>
            <Wifi className="w-4 h-4" />
            <Battery className="w-5 h-4" />
          </div>
        </div>

        {/* Header */}
        <div className="w-full flex items-center justify-between py-2 border-b border-[#182146] mb-3">
          <button
            onClick={onNavigateHome}
            className="p-2 -ml-2 rounded-full text-white/80 hover:text-white"
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
          </button>
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center text-xs font-bold shadow-md">
              Z
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Zoya AI</h2>
              <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Active Hindi Voice
              </span>
            </div>
          </div>
          <div className="w-6" />
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 w-full max-w-md mx-auto px-4 overflow-y-auto space-y-3.5 py-2">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-end space-x-2 ${
              m.sender === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {m.sender === 'zoya' && (
              <div className="w-7 h-7 rounded-full bg-purple-600/80 flex items-center justify-center text-[10px] text-white shrink-0 shadow-md">
                <Bot className="w-4 h-4" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-br-none shadow-md'
                  : 'bg-[#121738] text-white/90 border border-[#1e2752] rounded-bl-none shadow-md'
              }`}
            >
              <p>{m.text}</p>
              <span className="block text-[9px] text-white/50 text-right mt-1">
                {m.time}
              </span>
            </div>
            {m.sender === 'user' && (
              <div className="w-7 h-7 rounded-full overflow-hidden border border-purple-500/40 shrink-0 bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-[11px] font-bold text-white">
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (currentUser.name || 'U').trim().charAt(0).toUpperCase()
                )}
              </div>
            )}
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* Input Bar */}
      <div className="w-full max-w-md mx-auto px-4 pt-2 pb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="w-full flex items-center space-x-2 bg-[#0f142e] border border-[#1e2752] rounded-2xl px-3 py-1.5 shadow-lg"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Zoya se Hindi mein baat karein..."
            aria-label="Message Zoya"
            className="flex-1 bg-transparent text-sm text-white placeholder-white/55 focus:outline-none px-2 py-1"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="p-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-40 transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Bottom Nav Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#070919]/95 backdrop-blur-xl border-t border-[#182146] py-2 px-6 flex items-center justify-around max-w-md mx-auto">
        <button
          onClick={onNavigateHome}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white cursor-pointer"
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight">Home</span>
        </button>

        <button className="flex flex-col items-center space-y-1 text-[#8b5cf6] cursor-pointer">
          <MessageCircle className="w-5 h-5 drop-shadow-[0_0_8px_rgba(139,92,246,0.6)]" />
          <span className="text-[11px] font-bold tracking-tight text-[#8b5cf6]">Chat</span>
        </button>

        <button
          onClick={onNavigateExplore}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white cursor-pointer"
        >
          <Compass className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight">Explore</span>
        </button>

        <button
          onClick={onNavigateSettings}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white cursor-pointer"
        >
          <SettingsIcon className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight">Settings</span>
        </button>
      </nav>
    </div>
  );
};

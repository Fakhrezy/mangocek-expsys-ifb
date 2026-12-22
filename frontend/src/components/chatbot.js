import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LoaderCircle, MessageCircle, Send, X } from 'lucide-react';
import API_BASE from '../config';
import { cn } from '../lib/utils';
import { Button } from './ui/button';
import { Textarea } from './ui/input';

const API_URL = `${API_BASE}/chatbot`;

export default function FloatingChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'model', text: 'Halo! Saya MangoBot, asisten ahli pertanian tanaman mangga. Silakan tanyakan apa saja seputar tanaman mangga, penyakit, perawatan, atau cara budidaya!' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const buildHistory = () =>
    messages.slice(1).map((m) => ({ role: m.role, parts: [{ text: m.text }] }));

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: buildHistory() }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: 'model', text: data.reply || data.error || 'Terjadi kesalahan.' }]);
    } catch {
      setMessages((prev) => [...prev, { role: 'model', text: 'Gagal terhubung ke server. Coba lagi nanti.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, isOpen]);

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            key="chat"
            aria-label="MangoBot"
            className="flex h-[min(500px,calc(100vh-120px))] w-[min(360px,calc(100vw-40px))] origin-bottom-right flex-col overflow-hidden rounded-lg border bg-background shadow-lg"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <header className="flex items-center justify-between border-b py-2 pl-4 pr-2">
              <div>
                <p className="text-sm font-semibold">MangoBot</p>
                <p className="text-xs text-muted-foreground">Asisten tanaman mangga</p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Tutup MangoBot" onClick={() => setIsOpen(false)}><X /></Button>
            </header>

            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
              {messages.map((msg, i) => (
                <p key={i} className={cn('max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm leading-relaxed', msg.role === 'user' ? 'self-end bg-primary text-primary-foreground' : 'self-start bg-accent')}>
                  {msg.text}
                </p>
              ))}
              {loading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Menulis jawaban...</p>}
              <div ref={bottomRef} />
            </div>

            <div className="flex items-end gap-2 border-t p-3">
              <Textarea
                aria-label="Pesan untuk MangoBot"
                placeholder="Tanyakan seputar mangga"
                className="min-h-10 resize-none"
                rows={1}
                maxLength={1000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
              />
              <Button size="icon" aria-label="Kirim pesan" onClick={sendMessage} disabled={loading || !input.trim()}><Send /></Button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <Button size="icon" className="size-12 rounded-full shadow-md [&_svg]:size-5" aria-label={isOpen ? 'Tutup MangoBot' : 'Buka MangoBot'} aria-expanded={isOpen} onClick={() => setIsOpen((prev) => !prev)}>
        <MessageCircle />
      </Button>
    </div>
  );
}

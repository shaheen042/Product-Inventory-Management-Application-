import React, { useRef, useState } from 'react';
import {
  Check,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  confirmAgentAction,
  sendAgentMessage,
  sendAgentVoice,
} from '../services/agentService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

const QUICK_PROMPTS = [
  'Show low-stock items and their vendors',
  'What is my total stock value?',
  'Add 15 units to Dettol Original Soap',
];

export default function AiAssistantDrawer() {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: 'Hi! Ask me about inventory, vendors, or invoices—or tell me to restock items or create an invoice.',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [confirmingId, setConfirmingId] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  function buildHistory(msgs) {
    return msgs
      .filter((m) => m.role === 'user' || m.role === 'model')
      .map((m) => ({ role: m.role, text: m.text }));
  }

  async function handleSend(textOverride) {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: 'user', text }];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const res = await sendAgentMessage(text, buildHistory(messages));
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: res.reply,
          pendingAction: res.pendingAction || null,
        },
      ]);
    } catch (err) {
      const msg = getErrorMessage(err, 'AI request failed.');
      setMessages((prev) => [...prev, { role: 'model', text: msg, isError: true }]);
    } finally {
      setLoading(false);
    }
  }

  async function toggleVoice() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Microphone recording is not supported in this browser.', 'error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (blob.size === 0) return;

        setLoading(true);
        try {
          const res = await sendAgentVoice(blob, buildHistory(messages));
          setMessages((prev) => [
            ...prev,
            { role: 'user', text: res.transcript, isVoice: true },
            {
              role: 'model',
              text: res.reply,
              pendingAction: res.pendingAction || null,
            },
          ]);
        } catch (err) {
          const msg = getErrorMessage(err, 'Voice command failed.');
          setMessages((prev) => [
            ...prev,
            { role: 'model', text: msg, isError: true },
          ]);
        } finally {
          setLoading(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      showToast('Microphone permission denied.', 'error');
    }
  }

  async function handleApprove(actionId, msgIndex) {
    setConfirmingId(actionId);
    try {
      const res = await confirmAgentAction(actionId);
      showToast(res.message);
      setMessages((prev) =>
        prev.map((m, idx) =>
          idx === msgIndex
            ? { ...m, pendingAction: { ...m.pendingAction, status: 'APPLIED' } }
            : m
        )
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not apply action.'), 'error');
    } finally {
      setConfirmingId('');
    }
  }

  function handleCancelAction(msgIndex) {
    setMessages((prev) =>
      prev.map((m, idx) =>
        idx === msgIndex
          ? { ...m, pendingAction: { ...m.pendingAction, status: 'CANCELLED' } }
          : m
      )
    );
  }

  return (
    <>
      {/* Floating AI Assistant Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg transition-all print:hidden"
        >
          <Sparkles className="w-4 h-4" />
          <span>AI Assistant</span>
        </button>
      )}

      {/* Slide-over Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end print:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setOpen(false)}
          />
          <aside className="relative z-10 w-full max-w-md bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Stock Pilot AI Assistant
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Connected to Supabase · Voice &amp; Tools
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                aria-label="Close assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : msg.isError
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-white text-slate-800 border border-slate-200 shadow-sm'
                    }`}
                  >
                    {msg.isVoice && (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider opacity-80 block mb-0.5">
                        <Mic className="w-3 h-3" /> Voice command
                      </span>
                    )}
                    {msg.text}
                  </div>

                  {/* Action Preview Card */}
                  {msg.pendingAction && (
                    <div className="mt-2 w-full max-w-[92%] bg-white border border-blue-200 rounded-xl p-3.5 shadow-sm space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                          Action Preview
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">
                          {msg.pendingAction.title}
                        </span>
                      </div>

                      <ul className="space-y-1 text-xs text-slate-700 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                        {msg.pendingAction.lines.map((line, i) => (
                          <li key={i}>• {line}</li>
                        ))}
                      </ul>

                      {msg.pendingAction.status === 'APPLIED' ? (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <Check className="w-4 h-4" /> Applied to Supabase
                        </div>
                      ) : msg.pendingAction.status === 'CANCELLED' ? (
                        <p className="text-xs text-slate-500">Cancelled</p>
                      ) : (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={confirmingId === msg.pendingAction.id}
                            onClick={() => handleApprove(msg.pendingAction.id, idx)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
                          >
                            {confirmingId === msg.pendingAction.id
                              ? 'Applying...'
                              : 'Approve & Apply'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelAction(idx)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                  Thinking...
                </div>
              )}
            </div>

            {/* Quick Prompts */}
            <div className="px-3 py-2 border-t border-slate-200 bg-white flex gap-1.5 overflow-x-auto">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full whitespace-nowrap"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input & Mic */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
            >
              <button
                type="button"
                onClick={toggleVoice}
                disabled={loading}
                className={`p-2 rounded-lg border transition-colors shrink-0 ${
                  recording
                    ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                    : 'bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100'
                }`}
                title={recording ? 'Stop recording' : 'Speak command'}
              >
                {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  recording
                    ? 'Listening... click mic to send'
                    : 'Ask or give an inventory task...'
                }
                disabled={loading || recording}
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />

              <button
                type="submit"
                disabled={loading || recording || !input.trim()}
                className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 shrink-0"
                aria-label="Send"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
